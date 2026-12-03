// Contact sheet for review gates: one labelled frame near the end of every narration line, plus start/middle/end
// of each AI video scene (where the watermark cover must be visible). Reviewers "watch" the video through this sheet.
// Usage: node video/contact-sheet.mjs <final.mp4> [out.png] [timeline.json]
import { chromium } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const outDir = fileURLToPath(new URL("./out/", import.meta.url));
const [video, dest = `${outDir}contact-sheet.png`, tl = `${outDir}timeline.json`] = process.argv.slice(2);
if (!video) { console.error("usage: node video/contact-sheet.mjs <final.mp4> [out.png] [timeline.json]"); process.exit(2); }
const { total, timeline } = JSON.parse(readFileSync(tl, "utf8"));

const picks = [];
for (const s of timeline) {
  for (const k of s.marks) picks.push({ t: Math.max(s.start, k.gEnd - 0.3), scene: s.title, note: k.text });
  if (s.kind === "ai-video") for (const [f, name] of [[0.05, "start"], [0.5, "middle"], [0.95, "end"]]) picks.push({ t: s.start + s.seconds * f, scene: s.title, note: `AI video ${name}: watermark covered? disclosure readable?` });
}
picks.sort((a, b) => a.t - b.t);
const tmp = `${outDir}_sheet/`;
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const mmss = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, "0")}`;
const cells = picks.map((p, i) => {
  const jpg = `${tmp}${i}.jpg`;
  const r = spawnSync(ffmpegPath, ["-y", "-ss", Math.min(p.t, total - 0.05).toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=640:360", "-q:v", "3", jpg]);
  if (r.status !== 0) throw new Error(`frame at ${p.t}s failed`);
  return `<figure><img src="data:image/jpeg;base64,${readFileSync(jpg).toString("base64")}"><figcaption><b>${mmss(p.t)} · ${esc(p.scene)}</b>${esc(p.note)}</figcaption></figure>`;
});
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 800 } });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#0b0f14;color:#e8edf2;font:16px 'Segoe UI',system-ui,sans-serif}
h1{font-size:22px;margin:0 0 16px}main{display:grid;grid-template-columns:repeat(3,640px);gap:20px}figure{margin:0}img{display:block;width:640px;height:360px}
figcaption{padding:6px 2px;color:#9aa7b4;line-height:1.35}figcaption b{display:block;color:#37cdbe}</style>
<h1>Contact sheet · ${esc(video.split(/[\\/]/).pop())} · ${mmss(total)} · ${picks.length} frames</h1><main>${cells.join("")}</main>`);
await page.screenshot({ path: dest, fullPage: true });
await browser.close();
rmSync(tmp, { recursive: true, force: true });
console.log(`contact sheet: ${dest} (${picks.length} frames)`);
