// High-quality 1080p capture: Chromium screencast frames (JPEG q92) stamped on arrival, then encoded at a
// constant 30 fps with ffmpeg-static. (Playwright's own recordVideo caps bitrate and blurs small text.)
// Frames go to disk as they arrive, so a long scene does not hold gigabytes of JPEGs in memory.
// pause()/resume() cut dead time (a slow build or model call) out of the footage: the director's clock skips it too.
// Page errors, console errors and HTTP 5xx responses seen while recording are returned, so a red error toast
// that slipped into the take is reported instead of shipped.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

const now = () => performance.timeOrigin + performance.now(); // ms, wall clock

/** `ignore`: a RegExp for errors this take expects (for example the login page's own 401: /401 \(Unauthorized\)/). */
export async function startRecorder(page, workDir, { ignore } = {}) {
  if (!workDir) throw new Error("startRecorder(page, workDir): workDir is required (frames are written there)");
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = []; // { t (ms, pauses removed), name }
  let pausedMs = 0, pausedAt = null, stopped = false;
  const add = (data) => {
    if (pausedAt !== null || stopped) return; // footage during a pause, or arriving after stop(), is dropped
    const name = `f${String(frames.length).padStart(6, "0")}.jpg`;
    writeFileSync(`${workDir}${name}`, data);
    frames.push({ t: now() - pausedMs, name });
  };
  const errors = [];
  const note = (e) => { if (!ignore?.test(e)) errors.push(e); };
  const onPageError = (e) => note(`page error: ${e.message}`);
  const onConsole = (m) => { if (m.type() === "error") note(`console: ${m.text().slice(0, 160)}`); };
  const onResponse = (r) => { if (r.status() >= 500) note(`HTTP ${r.status()} ${r.url().slice(0, 120)}`); };
  page.on("pageerror", onPageError); page.on("console", onConsole); page.on("response", onResponse);
  cdp.on("Page.screencastFrame", ({ data, sessionId }) => {
    add(Buffer.from(data, "base64"));
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  const shot = async () => add(await page.screenshot({ type: "jpeg", quality: 92 }));
  await shot();
  const t0 = frames[0].t;
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  return {
    t0,
    errors,
    /** seconds of kept footage since the first frame, on the same clock the director uses for marks */
    elapsed: () => ((pausedAt ?? now()) - pausedMs - t0) / 1000,
    /** stop keeping footage (the viewer sees a cut); call resume() when the result is on screen */
    pause() { if (pausedAt === null) pausedAt = now(); },
    async resume() {
      if (pausedAt === null) return;
      pausedMs += now() - pausedAt; pausedAt = null;
      await shot(); // the first frame after the cut, even if nothing animates
    },
    async stop(outMp4) {
      await this.resume();
      await shot();
      await cdp.send("Page.stopScreencast").catch(() => {});
      stopped = true; // frames still in flight must not write into the folder we are about to encode and delete
      page.off("pageerror", onPageError); page.off("console", onConsole); page.off("response", onResponse);
      const end = frames[frames.length - 1].t;
      const list = [];
      frames.forEach((f, i) => {
        const next = i + 1 < frames.length ? frames[i + 1].t : end;
        list.push(`file '${f.name}'`, `duration ${Math.max(0.001, (next - f.t) / 1000).toFixed(4)}`);
      });
      list.push(`file '${frames.at(-1).name}'`);
      writeFileSync(`${workDir}list.txt`, list.join("\n") + "\n");
      const r = spawnSync(ffmpegPath, ["-y", "-f", "concat", "-safe", "0", "-i", `${workDir}list.txt`,
        "-vf", "fps=30,scale=1920:1080,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-an", outMp4], { encoding: "utf8" });
      if (r.status !== 0) throw new Error(`encode failed: ${(r.stderr ?? "").split("\n").slice(-12).join("\n")}`);
      rmSync(workDir, { recursive: true, force: true });
      if (errors.length) console.warn(`recorder: ${errors.length} error(s) while recording ${outMp4}; check the take:\n  ${[...new Set(errors)].slice(0, 8).join("\n  ")}`);
      return { frames: frames.length, seconds: (end - t0) / 1000, errors: errors.length };
    },
  };
}
