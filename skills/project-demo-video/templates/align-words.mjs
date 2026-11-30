// Optional: turn forced-alignment output into <tts-dir>/words.json for word-timed (karaoke) captions.
// 1. Align each narration WAV locally, e.g. with WhisperX (Python, not a dependency of this project):
//      whisperx video/out/tts/*.wav --language en --output_format json --output_dir video/out/align
// 2. node video/align-words.mjs video/out/align video/out/tts/
// Writes { "<seg id>": [{ word, start, end }] } (seconds from the start of that line's WAV).
// Lines with a word the aligner could not time are left out, so final.mjs estimates them instead.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { scenes } from "./narration.mjs";

const [alignDir, ttsDir] = process.argv.slice(2);
if (!alignDir || !ttsDir) { console.error("usage: node video/align-words.mjs <whisperx-json-dir> <tts-dir>"); process.exit(1); }
const out = {};
for (const g of scenes.flatMap((s) => s.segs)) {
  const f = `${alignDir}/${g.id}.json`;
  if (!existsSync(f)) { console.warn(`${g.id}: no ${f}`); continue; }
  const words = JSON.parse(readFileSync(f, "utf8")).segments.flatMap((s) => s.words ?? []);
  if (words.some((w) => typeof w.start !== "number" || typeof w.end !== "number")) { console.warn(`${g.id}: untimed word, skipped`); continue; }
  out[g.id] = words.map((w) => ({ word: w.word.trim(), start: w.start, end: w.end }));
  const n = g.text.split(/\s+/).length;
  if (out[g.id].length !== n) console.warn(`${g.id}: ${out[g.id].length} spoken words vs ${n} caption words; final.mjs keeps the line's timed span and estimates words inside it`);
}
writeFileSync(`${ttsDir.replace(/\/?$/, "/")}words.json`, JSON.stringify(out, null, 2));
console.log(`words.json: ${Object.keys(out).length} lines aligned`);
