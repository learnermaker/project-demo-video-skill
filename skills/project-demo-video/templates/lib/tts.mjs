// Narration audio: one WAV per line, plus measured durations.
// Engines (pick with --tts; the default follows the OS, so no account or download is needed):
//   windows  Windows built-in speech (System.Speech)            default on Windows
//   say      macOS built-in `say`                               default on macOS
//   espeak   `espeak-ng` (apt install espeak-ng)                default elsewhere
//   piper    local neural voice: `piper` + a .onnx voice model (--voice <model.onnx>)
//   command  any local CLI, e.g. Kokoro or edge-tts:  --tts-cmd "edge-tts --text {text} --write-media {out}"
// Every engine except `windows` is normalized through ffmpeg: leading/trailing silence trimmed,
// speed set by `rate` (pitch kept), 48 kHz mono WAV.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import { scenes, spoken, spokenHuman } from "../narration.mjs";

/** Duration in seconds of a PCM WAV file, from its header. */
export function wavSeconds(path) {
  const b = readFileSync(path);
  let o = 12, byteRate = 0;
  while (o + 8 <= b.length) {
    const id = b.toString("ascii", o, o + 4), size = b.readUInt32LE(o + 4);
    if (id === "fmt ") byteRate = b.readUInt32LE(o + 16);
    if (id === "data") return byteRate ? size / byteRate : 0;
    o += 8 + size + (size & 1);
  }
  return 0;
}

export const defaultEngine = () => ({ win32: "windows", darwin: "say" })[process.platform] ?? "espeak";
const DEFAULT_VOICE = { windows: "Microsoft Zira", say: "Samantha", espeak: "en-us" };

const run = (cmd, args, label, input) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", input });
  if (r.error) throw new Error(`${label}: cannot run "${cmd}" (${r.error.code}). Install it or pick another --tts engine.`);
  if (r.status !== 0) throw new Error(`${label} failed: ${(r.stderr || r.stdout || "").slice(-400)}`);
};

/** Raw speech for one line at the engine's natural speed, any format ffmpeg reads. */
function rawLine(engine, { text, raw, voice, cmd }) {
  if (engine === "say") return run("say", ["-v", voice, "-o", raw, "--data-format=LEI16@22050", text], "say");
  if (engine === "espeak") return run("espeak-ng", ["-v", voice, "-w", raw, text], "espeak-ng");
  if (engine === "piper") {
    if (!voice?.endsWith(".onnx")) throw new Error("piper needs --voice <path to a .onnx voice model>");
    return run("piper", ["--model", voice, "--output_file", raw], "piper", text);
  }
  if (engine === "command") {
    if (!cmd) throw new Error('the command engine needs --tts-cmd "<program> ... {text} ... {out}"');
    // split the template first, then substitute, so the text stays one argument and no shell is involved
    const [prog, ...args] = cmd.trim().split(/\s+/).map((a) => a.replace("{text}", text).replace("{out}", raw).replace("{voice}", voice ?? ""));
    return run(prog, args, prog);
  }
  throw new Error(`unknown --tts engine "${engine}" (windows, say, espeak, piper, command)`);
}

export function synthAll(outDir, { engine = defaultEngine(), voice, rate = 0, cmd } = {}) {
  mkdirSync(outDir, { recursive: true });
  voice ??= DEFAULT_VOICE[engine];
  const segs = scenes.flatMap((s) => s.segs);
  if (engine === "windows") {
    const items = segs.map((g) => ({ path: `${outDir}${g.id}.wav`, text: spoken(g) }));
    const json = `${outDir}items.json`;
    writeFileSync(json, JSON.stringify(items));
    const ps1 = fileURLToPath(new URL("./tts.ps1", import.meta.url));
    run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps1, "-Json", json, "-Voice", voice, "-Rate", String(rate)], "Windows speech");
  } else {
    // rate uses the Windows scale (-10..10): each step is about 6% faster
    const tempo = Math.min(2, Math.max(0.5, 1 + 0.06 * rate));
    const trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse";
    const neural = engine === "piper" || engine === "command";
    for (const g of segs) {
      const raw = `${outDir}${g.id}.raw.wav`; // ffmpeg probes the content, so an MP3 written here still converts
      rawLine(engine, { text: neural ? spokenHuman(g) : spoken(g), raw, voice, cmd });
      run(ffmpegPath, ["-y", "-i", raw, "-af", `${trim},atempo=${tempo},aresample=48000`, "-ac", "1", "-c:a", "pcm_s16le", `${outDir}${g.id}.wav`], `convert ${g.id}`);
    }
  }
  const durations = Object.fromEntries(segs.map((g) => [g.id, Number(wavSeconds(`${outDir}${g.id}.wav`).toFixed(3))]));
  writeFileSync(`${outDir}durations.json`, JSON.stringify(durations, null, 2));
  return durations;
}
