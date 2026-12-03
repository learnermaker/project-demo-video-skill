// Scene kind "ai-video": story footage made with Gemini Omni Flash 1.2 (by the user in Google Flow, or by ai-video-generate.mjs) from video/ai-video/PROMPTS.md.
// Clips are dropped in video/ai-video/<shot id>.mp4 (.mov/.webm also read). This recorder:
//   - normalizes them to the pipeline's format (1920x1080, 30 fps, H.264, no audio: the clip's own audio is dropped),
//   - fits the footage to the scene's narration (trim, or slow by up to 10%, then hold the last frame),
//   - covers the bottom-right Gemini watermark with an opaque disclosure chip ("Dramatization · AI-generated"),
//   - saves an enlarged crop of each clip's bottom-right corner so the agent can check the watermark box,
//   - renders a placeholder card for any missing clip, so the video still builds (QA fails until it is replaced).
// AI footage never shows the product, its UI or results: those stay real captures.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const clipDir = fileURLToPath(new URL("../ai-video/", import.meta.url));
// Measured from the user's clips (see references/ai-video.md); the chip covers this box plus 16 px on every side.
export const DEFAULT_WATERMARK = { x: 1600, y: 990, w: 290, h: 60 };
export const DISCLOSURE = "Dramatization · AI-generated";

const ff = (args, label) => {
  const r = spawnSync(ffmpegPath, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg ${label} failed:\n${(r.stderr ?? "").split("\n").slice(-12).join("\n")}`);
  return r;
};
/** width, height and duration from ffmpeg's own banner (ffmpeg-static ships no ffprobe) */
export function probe(file) {
  const e = spawnSync(ffmpegPath, ["-hide_banner", "-i", file], { encoding: "utf8" }).stderr ?? "";
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(e), v = /Video: .*?(\d{2,5})x(\d{2,5})/.exec(e), fps = /([\d.]+) fps/.exec(e);
  return { seconds: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, width: v ? +v[1] : 0, height: v ? +v[2] : 0, fps: fps ? +fps[1] : 0 };
}

/** Chip rectangle (right-anchored, at least 380 px wide) that covers `box` with a 16 px margin. */
export function chipRect(box = DEFAULT_WATERMARK) {
  const right = Math.min(1920, box.x + box.w + 16), bottom = Math.min(1080, box.y + box.h + 16);
  const w = Math.max(380, box.w + 32), h = Math.max(64, box.h + 32);
  return { x: right - w, y: bottom - h, w, h };
}

async function png(browser, html, path, size, transparent) {
  const page = await browser.newPage({ viewport: size });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:${transparent ? "transparent" : "#0b0f14"}}</style>${html}`);
  await page.screenshot({ path, omitBackground: transparent });
  await page.close();
}

export async function recordAiVideo({ browser, durations, texts, outDir, workDir, scene }) {
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });
  // narration timing, same rules as the director: 0.4 s lead, tail 0.7 * 0.45 between lines, 0.6 s at the end
  const marks = [];
  let t = 0.4;
  for (const g of scene.segs) {
    const dur = durations[g.id];
    if (dur === undefined) throw new Error(`no narration duration for ${g.id}`);
    marks.push({ id: g.id, start: t, end: t + dur, text: texts[g.id] });
    t += dur + (g.tail ?? 0.7) * 0.45;
  }
  const total = marks.at(-1).end + 0.6;

  // 1. every shot to 1920x1080, 30 fps, no audio (or a placeholder card when the clip is not there yet)
  const shots = [];
  for (const shot of scene.shots ?? []) {
    const src = ["mp4", "mov", "webm"].map((x) => `${clipDir}${shot.id}.${x}`).find(existsSync);
    const out = `${workDir}${shot.id}.mp4`;
    if (src) {
      // light temporal grain (scene.grain, 0 = off) breaks up the over-smooth "AI look" and matches clips to each other
      ff(["-y", "-i", src, "-an", "-vf", `scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,fps=30,setsar=1${(scene.grain ?? 4) ? `,noise=alls=${scene.grain ?? 4}:allf=t` : ""},format=yuv420p`,
        "-c:v", "libx264", "-preset", "medium", "-crf", "16", out], `normalize ${shot.id}`);
      // enlarged bottom-right corner of the last frame: check the watermark box against the chip
      ff(["-y", "-sseof", "-0.1", "-i", out, "-frames:v", "1", "-vf", "crop=480:200:1440:880,scale=960:400:flags=neighbor", `${outDir}ai-corner-${shot.id}.png`], `corner ${shot.id}`);
      shots.push({ id: shot.id, file: out, placeholder: false, source: { file: src.slice(clipDir.length), sha256: createHash("sha256").update(readFileSync(src)).digest("hex"), ...probe(src) } });
    } else {
      const card = `${workDir}${shot.id}.png`;
      await png(browser, `<div style="width:1920px;height:1080px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'Segoe UI',system-ui,sans-serif;color:#9aa7b4;border:6px dashed #2a3a4a;box-sizing:border-box">
        <div style="font-size:30px;letter-spacing:.12em;color:#37cdbe">STORY SHOT PENDING</div><div style="font-size:64px;color:#e8edf2;margin:24px 0">${shot.id}</div>
        <div style="font-size:30px">Generate it from video/ai-video/PROMPTS.md and save it as video/ai-video/${shot.id}.mp4</div></div>`, card, { width: 1920, height: 1080 }, false);
      ff(["-y", "-loop", "1", "-t", String(shot.seconds ?? 8), "-i", card, "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "16", out], `placeholder ${shot.id}`);
      shots.push({ id: shot.id, file: out, placeholder: true });
      console.warn(`ai-video: ${shot.id} missing, placeholder used (save it as video/ai-video/${shot.id}.mp4)`);
    }
  }
  if (!shots.length) throw new Error(`scene ${scene.id} is kind "ai-video" but has no shots`);

  // 2. join, fit to the narration, cover the watermark with the disclosure chip
  writeFileSync(`${workDir}list.txt`, shots.map((s) => `file '${s.file.replace(/\\/g, "/")}'`).join("\n") + "\n");
  ff(["-y", "-f", "concat", "-safe", "0", "-i", `${workDir}list.txt`, "-c", "copy", `${workDir}footage.mp4`], "join shots");
  const have = probe(`${workDir}footage.mp4`).seconds;
  const slow = have >= total ? 1 : Math.min(1.1, total / have), hold = Math.max(0, total - have * slow);
  if (hold > 0.3) console.warn(`ai-video: scene ${scene.id} needs ${total.toFixed(1)} s but has ${have.toFixed(1)} s of footage; last frame held ${hold.toFixed(1)} s (add a shot or shorten the lines)`);
  const chip = chipRect(scene.watermark), chipPng = `${workDir}chip.png`;
  await png(browser, `<div style="position:absolute;left:0;top:0;width:${chip.w}px;height:${chip.h}px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#0b0f14;border:2px solid #37cdbe;border-radius:12px;font:600 22px 'Segoe UI',system-ui,sans-serif;color:#e8edf2;letter-spacing:.02em">${scene.disclosure ?? DISCLOSURE}</div>`,
    chipPng, { width: chip.w, height: chip.h }, true);
  const fit = `setpts=PTS*${slow.toFixed(4)},tpad=stop_mode=clone:stop_duration=${(hold + 1).toFixed(3)},trim=duration=${total.toFixed(3)},setpts=PTS-STARTPTS`;
  ff(["-y", "-i", `${workDir}footage.mp4`, "-i", chipPng, "-filter_complex", `[0:v]${fit}[v];[v][1:v]overlay=${chip.x}:${chip.y},fps=30,format=yuv420p[o]`, "-map", "[o]", "-an",
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-t", total.toFixed(3), `${outDir}${scene.id}.mp4`], `scene ${scene.id}`);

  // 3. marks (same format as the director) and the AI video manifest for QA and the report
  writeFileSync(`${outDir}${scene.id}.marks.json`, JSON.stringify({ scene: scene.id, seconds: Number(total.toFixed(3)), marks }, null, 2));
  const manifestFile = `${outDir}ai-video-manifest.json`;
  const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : {};
  manifest[scene.id] = { chip, disclosure: scene.disclosure ?? DISCLOSURE, slow: Number(slow.toFixed(3)), held: Number(hold.toFixed(2)), shots: shots.map(({ file, ...s }) => s) };
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
  rmSync(workDir, { recursive: true, force: true });
  return { frames: Math.round(total * 30), seconds: total };
}
