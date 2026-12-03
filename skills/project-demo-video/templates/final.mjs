// npm run video:final: the submission video, end to end.
//   1. narration audio (OS built-in voice by default, see lib/tts.mjs) + measured line lengths
//   2. real proof commands captured (Inspector CLI, OAuth checks)      -> video/out/proofs.json
//   3. every scene recorded at 1080p (simulator, terminals, code, diagrams)
//   4. two cuts: with voice, and captions only (no voice), plus the .srt
// Usage: node video/final.mjs [--scenes sim,close] [--reuse-tts] [--reuse-proofs] [--out <dir>]
//          [--tts windows|say|espeak|piper|command] [--voice <name or model.onnx>] [--tts-cmd "<cli> {text} {out}"] [--rate n] [--karaoke]
//          [--music <file> [--music-lufs -30]]
import { chromium } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import { scenes } from "./narration.mjs";
import { synthAll } from "./lib/tts.mjs";
import { startServer } from "./lib/server.mjs";
import { recorders } from "./scenes/index.mjs";
import { recordAiVideo, chipRect } from "./scenes/ai-video.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);
const repo = fileURLToPath(new URL("../", import.meta.url));
const outDir = fileURLToPath(new URL("./out/", import.meta.url));
const finalDir = arg("out", `${outDir}final/`).replace(/\\/g, "/").replace(/\/?$/, "/");
mkdirSync(finalDir, { recursive: true });
const only = arg("scenes", "") ? arg("scenes").split(",") : scenes.map((s) => s.id);
const LIMIT = 180; // seconds: the rules say "less than three minutes"
const APP_SCENES = ["sim"]; // scenes that drive the running app: the server starts only when one of them records

const assembleOnly = flag("assemble-only"); // re-mux from the existing scene recordings
// 1. narration
const ttsDir = arg("tts-dir", `${outDir}tts/`).replace(/\\/g, "/").replace(/\/?$/, "/"); // narration audio: Windows speech by default, or a pre-rendered folder (WAV per line + durations.json)
const NAME = arg("name", "thread-final"); // output base name
const single = flag("single"); // write only <name>.mp4 (with voice)
const durations = assembleOnly || flag("reuse-tts") || arg("tts-dir") && existsSync(`${ttsDir}durations.json`)
  ? JSON.parse(readFileSync(`${ttsDir}durations.json`, "utf8"))
  : synthAll(ttsDir, { engine: arg("tts"), voice: arg("voice"), rate: Number(arg("rate", "1")), cmd: arg("tts-cmd") });
const texts = Object.fromEntries(scenes.flatMap((s) => s.segs).map((g) => [g.id, g.text]));
console.log(`narration: ${Object.values(durations).reduce((a, b) => a + b, 0).toFixed(1)} s of speech`);

// 2. proofs
if (!assembleOnly && (!flag("reuse-proofs") || !existsSync(`${outDir}proofs.json`))) {
  const r = spawnSync(process.execPath, ["video/proofs.mjs"], { cwd: repo, stdio: "inherit" });
  if (r.status !== 0) throw new Error("proofs failed");
}

// 3. scenes
const browser = assembleOnly ? undefined : await chromium.launch();
const server = !assembleOnly && only.some((id) => APP_SCENES.includes(id)) ? await startServer({ port: 8787, dataDir: ".data-video-final" }) : undefined;
try {
  for (const id of assembleOnly ? [] : only) {
    const scene = scenes.find((s) => s.id === id);
    const record = scene?.kind === "ai-video" ? recordAiVideo : recorders[id]; // AI story footage from video/ai-video/, or a recorded scene
    if (!record) throw new Error(`no recorder for scene "${id}" (scenes/index.mjs) and it is not kind "ai-video"`);
    const stats = await record({ browser, base: server?.base, durations, texts, outDir, workDir: `${outDir}frames-${id}/`, scene });
    console.log(`scene ${id}: ${stats.seconds.toFixed(1)} s, ${stats.frames} frames`);
  }
} finally {
  await browser?.close();
  await server?.stop();
}

// 4. assemble
const run = (args, label) => {
  const r = spawnSync(ffmpegPath, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg ${label} failed:\n${(r.stderr ?? "").split("\n").slice(-15).join("\n")}`);
};
let offset = 0;
const timeline = [];
const stale = [];
for (const s of scenes) {
  if (!existsSync(`${outDir}${s.id}.marks.json`)) throw new Error(`scene ${s.id} was never recorded; run with --scenes ${s.id}`);
  const m = JSON.parse(readFileSync(`${outDir}${s.id}.marks.json`, "utf8"));
  // a scene recorded with other narration lengths would drift out of sync with the voice
  if (m.marks.some((k) => Math.abs(k.end - k.start - (durations[k.id] ?? -1)) > 0.05)) stale.push(s.id);
  timeline.push({ scene: s.id, title: s.title, kind: s.kind ?? "recorded", start: offset, seconds: m.seconds, marks: m.marks.map((k) => ({ ...k, gStart: offset + k.start, gEnd: offset + k.end })) });
  offset += m.seconds;
}
if (stale.length) throw new Error(`narration changed since these scenes were recorded: ${stale.join(", ")}. Re-record them: --scenes ${stale.join(",")} --reuse-tts`);
const total = offset;
console.log(`total runtime ${total.toFixed(1)} s`);
if (total >= LIMIT) throw new Error(`video is ${total.toFixed(1)} s; the limit is ${LIMIT} s`);
writeFileSync(`${outDir}${single ? "timeline-" + NAME : "timeline"}.json`, JSON.stringify({ total, timeline }, null, 2));
// AI story shots still missing: the video builds with placeholder cards, but it is not deliverable
const aiManifest = existsSync(`${outDir}ai-video-manifest.json`) ? JSON.parse(readFileSync(`${outDir}ai-video-manifest.json`, "utf8")) : {};
const pending = scenes.filter((s) => s.kind === "ai-video").flatMap((s) => (aiManifest[s.id]?.shots ?? []).filter((x) => x.placeholder).map((x) => x.id));
if (pending.length) console.warn(`\n*** NOT DELIVERABLE: AI shot(s) still pending: ${pending.join(", ")}. See video/ai-video/PROMPTS.md. ***\n`);

// captions: the narration text itself, split at sentence/clause breaks.
// Word timing comes from <tts-dir>/words.json when present (forced alignment, see align-words.mjs);
// otherwise it is estimated from text length. Lines whose aligned word count differs fall back to the estimate.
const chunks = (text, max = 82) => {
  const out = [];
  for (const sentence of text.replace(/(\d)\.(\d)/g, "$1<DOT>$2").match(/[^.?!]+[.?!]?/g).map((x) => x.trim().replace(/<DOT>/g, ".")).filter(Boolean)) {
    if (sentence.length <= max) { out.push(sentence); continue; }
    let cur = "";
    for (const part of sentence.split(/(?<=[,:;])\s+/)) {
      if (cur && (cur + " " + part).length > max) { out.push(cur); cur = part; } else cur = cur ? `${cur} ${part}` : part;
    }
    if (cur) out.push(cur);
  }
  return out;
};
const aligned = existsSync(`${ttsDir}words.json`) ? JSON.parse(readFileSync(`${ttsDir}words.json`, "utf8")) : {};
const cues = []; // { start, end, text, words: [{ w, s, e }] } in global seconds
for (const t of timeline) for (const k of t.marks) {
  const parts = chunks(k.text).map((p) => p.split(/\s+/));
  const nWords = parts.reduce((a, p) => a + p.length, 0);
  const al = aligned[k.id];
  // word counts differ when the speech hints spell things out ("MCP" -> "M C P"): keep the aligned speech span, estimate inside it
  if (al && al.length !== nWords) console.warn(`captions: ${k.id} has ${al.length} aligned words for ${nWords} caption words; word timing estimated`);
  const from = al?.length ? k.gStart + al[0].start : k.gStart, to = al?.length ? k.gStart + al.at(-1).end : k.gEnd;
  let i = 0, at = from;
  const weight = parts.flat().reduce((a, w) => a + w.length + 1, 0), per = (to - from) / weight;
  for (const p of parts) {
    const words = p.map((w) => {
      if (al?.length === nWords) { const x = al[i++]; return { w, s: k.gStart + x.start, e: k.gStart + x.end }; }
      const s = at; at += (w.length + 1) * per; return { w, s, e: at };
    });
    // over AI footage the caption stays left of the disclosure chip that covers the watermark
    const chip = t.kind === "ai-video" ? (aiManifest[t.scene]?.chip ?? chipRect()) : null;
    cues.push({ start: words[0].s, end: words.at(-1).e, text: p.join(" "), words, marginR: chip ? 1920 - chip.x + 24 : 0 });
  }
}
// close tiny gaps so a cue stays up until the next one starts within the same line of speech
for (let j = 0; j + 1 < cues.length; j++) if (cues[j + 1].start - cues[j].end < 0.25) cues[j].end = cues[j + 1].start;
// reading speed: subtitle guidelines cap adult reading at about 20 characters per second
for (const c of cues) { const cps = c.text.length / (c.end - c.start); if (cps > 20) console.warn(`captions: "${c.text.slice(0, 40)}..." reads at ${cps.toFixed(0)} chars/s (over 20); shorten the line or slow the voice`); }
const stamp = (sec) => {
  const ms = Math.round(sec * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor((ms % 3600000) / 60000))}:${p(Math.floor((ms % 60000) / 1000))},${p(ms % 1000, 3)}`;
};
writeFileSync(`${finalDir}${NAME}.srt`, cues.map((c, j) => `${j + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join("\n"));

// burned-in captions use a native 1080p ASS file (the .srt above carries the same cues).
// --karaoke highlights each word as it is spoken (accent colour), the rest of the cue stays white.
const karaoke = flag("karaoke");
const assTime = (sec) => {
  const cs = Math.round(sec * 100);
  const p = (n) => String(n).padStart(2, "0");
  return `${Math.floor(cs / 360000)}:${p(Math.floor((cs % 360000) / 6000))}:${p(Math.floor((cs % 6000) / 100))}.${p(cs % 100)}`;
};
const cs = (sec) => Math.max(0, Math.round(sec * 100));
const assText = (c) => !karaoke ? c.text
  : `{\\k${cs(c.words[0].s - c.start)}}` + c.words.map((x, j) => `{\\k${cs((c.words[j + 1]?.s ?? c.end) - x.s)}}${x.w}`).join(" ");
// karaoke: PrimaryColour = spoken (accent #37cdbe as BGR), SecondaryColour = not yet spoken (white)
const primary = karaoke ? "&H00BECD37" : "&H00FFFFFF";
const ass = [
  "[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 2", "",
  "[V4+ Styles]", "Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding",
  `Style: Default,${({ win32: "Segoe UI Semibold", darwin: "Helvetica Neue" })[process.platform] ?? "DejaVu Sans"},36,${primary},&H00FFFFFF,&HB0101010,&HB0101010,0,0,0,0,100,100,0,0,3,10,0,2,120,120,38,1`, "",
  "[Events]", "Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text",
  ...cues.map((c) => `Dialogue: 0,${assTime(c.start)},${assTime(c.end)},Default,,0,${c.marginR},0,,${assText(c)}`),
];
writeFileSync(`${outDir}captions.ass`, ass.join("\n") + "\n");

// video: scenes are all H.264 1080p30, so they concatenate without re-encoding
const list = scenes.map((s) => `file '${`${outDir}${s.id}.mp4`.replace(/\\/g, "/")}'`).join("\n");
writeFileSync(`${outDir}scenes.txt`, `${list}\n`);
run(["-y", "-f", "concat", "-safe", "0", "-i", `${outDir}scenes.txt`, "-c", "copy", `${outDir}_all.mp4`], "concat");

// audio: each line placed at the moment its scene recorded it
const wavs = timeline.flatMap((t) => t.marks);
const inputs = wavs.flatMap((k) => ["-i", `${ttsDir}${k.id}.wav`]);
const filters = wavs.map((k, i) => `[${i}:a]aresample=48000,adelay=${Math.round(k.gStart * 1000)}|${Math.round(k.gStart * 1000)}[a${i}]`);
const filter = `${filters.join(";")};${wavs.map((_, i) => `[a${i}]`).join("")}amix=inputs=${wavs.length}:normalize=0,apad=whole_dur=${total.toFixed(3)}[aout]`;
run(["-y", ...inputs, "-filter_complex", filter, "-map", "[aout]", "-t", total.toFixed(3), "-c:a", "pcm_s16le", `${outDir}_mix.wav`], "voice mix");
// loudness: gain toward -16 LUFS (EBU R128) with a peak limiter (true peak about -1.5 dBTP after AAC), re-measured
// because the limiter eats some of the gain. A limiter alone left TTS near -20 LUFS with true peaks above 0 dBTP;
// one-pass loudnorm undershot by about 2 LU on speech with pauses.
const lufs = (f) => Number(JSON.parse(/\{\s*"input_i"[\s\S]*?\}/.exec(spawnSync(ffmpegPath, ["-hide_banner", "-nostats", "-i", f, "-af", "loudnorm=print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr ?? "")?.[0] ?? "{}").input_i);
const mix = `${outDir}_mix.wav`, leveled = `${outDir}_leveled.wav`;
let gain = 0, loud = lufs(mix);
const level = () => run(["-y", "-i", mix, "-af", `volume=${gain.toFixed(2)}dB,alimiter=limit=0.8:level=false`, "-c:a", "pcm_s16le", leveled], "loudness");
for (let pass = 0; pass < 3 && Number.isFinite(loud) && Math.abs(-16 - loud) > 0.5; pass++) { gain = Math.min(20, gain + (-16 - loud)); level(); loud = lufs(leveled); }
if (gain === 0) level(); // already on target, or silent: copy through the limiter unchanged in level
console.log(`voice loudness ${Number.isFinite(loud) ? loud.toFixed(1) : "n/a"} LUFS after ${gain.toFixed(1)} dB gain`);
// optional music bed (--music <file>; its licence is the user's job): about 14 LU under the voice (--music-lufs),
// pushed down further while someone speaks (sidechain), faded in and out, then the same peak limiter.
let voiceTrack = leveled;
const music = arg("music");
if (music) {
  if (!existsSync(music)) throw new Error(`--music ${music} not found`);
  const bed = Number(arg("music-lufs", "-30")) - lufs(music), withMusic = `${outDir}_music.wav`;
  if (!Number.isFinite(bed)) throw new Error(`--music ${music}: could not measure its loudness`);
  const st = "aformat=sample_rates=48000:channel_layouts=stereo";
  run(["-y", "-i", leveled, "-stream_loop", "-1", "-i", music, "-filter_complex",
    `[0:a]${st},asplit[v][key];[1:a]${st},volume=${bed.toFixed(2)}dB,afade=t=in:d=2,afade=t=out:st=${Math.max(0, total - 3).toFixed(2)}:d=3[m];` +
    "[m][key]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=500[d];[v][d]amix=inputs=2:normalize=0,alimiter=limit=0.8:level=false[o]",
    "-map", "[o]", "-t", total.toFixed(3), "-c:a", "pcm_s16le", withMusic], "music bed");
  voiceTrack = withMusic;
  console.log(`music bed: about ${arg("music-lufs", "-30")} LUFS under the voice, ducked while speaking`);
}
run(["-y", "-i", voiceTrack, "-c:a", "aac", "-b:a", "192k", `${outDir}_voice.m4a`], "voice encode");

const assEsc = `${outDir}captions.ass`.replace(/\\/g, "/").replace(/:/g, "\\:");
const vf = `ass='${assEsc}'`;
const enc = ["-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart"];
run(["-y", "-i", `${outDir}_all.mp4`, "-i", `${outDir}_voice.m4a`, "-vf", vf, ...enc, "-map", "0:v:0", "-map", "1:a:0", "-c:a", "copy", "-shortest", `${finalDir}${single ? NAME : NAME + "-voiced"}.mp4`], "voiced cut");
if (!single) run(["-y", "-i", `${outDir}_all.mp4`, "-f", "lavfi", "-t", total.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo", "-vf", vf, ...enc, "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "64k", "-shortest", `${finalDir}${NAME}-captions-only.mp4`], "captions-only cut");
console.log(`done: ${finalDir}${single ? NAME + ".mp4" : NAME + "-voiced.mp4 and " + NAME + "-captions-only.mp4"} (${total.toFixed(1)} s)`);
