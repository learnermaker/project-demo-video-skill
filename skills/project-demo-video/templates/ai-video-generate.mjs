// Generates the story shots (scenes with kind "ai-video") with Gemini Omni Flash 1.2 and saves them as
// video/ai-video/<shot id>.mp4, so the user does not have to use Flow by hand. Paid: run without --yes first to see the
// plan and estimate, get the user's go-ahead, then add --yes. Uses only built-in fetch (Node 18+); no SDK.
//
//   node video/ai-video-generate.mjs --via api-key            # Gemini API, key from GEMINI_API_KEY (or GOOGLE_API_KEY)
//   node video/ai-video-generate.mjs --via gcloud             # Google Cloud (Gemini Enterprise Agent Platform / Vertex AI),
//                                                             # gcloud CLI login, project from --project or gcloud config
//   options: --shots a,b  --takes 2  --resolution 720p|1080p  --project ID  --force  --yes
//
// The key is read from the environment only; it is never printed or written. Extra takes are saved as <id>.take2.mp4.
// Docs (Dec 2026): ai.google.dev/gemini-api/docs/omni, docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini/omni-1-2-flash
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { MODEL, dir, shots, prompt, secs } from "./ai-video-prompts.mjs";

const { values: o } = parseArgs({ options: {
  via: { type: "string" }, shots: { type: "string" }, takes: { type: "string", default: "1" },
  resolution: { type: "string", default: "720p" }, project: { type: "string" }, location: { type: "string", default: "global" },
  force: { type: "boolean" }, yes: { type: "boolean" },
} });
if (!["api-key", "gcloud"].includes(o.via)) throw new Error("--via api-key or --via gcloud");
if (!["720p", "1080p"].includes(o.resolution)) throw new Error("--resolution 720p or 1080p");
const takes = Math.max(1, Number(o.takes) || 1);
const want = o.shots ? o.shots.split(",") : null;
const todo = shots.filter((sh) => (!want || want.includes(sh.id)) && (o.force || !existsSync(`${dir}${sh.id}.mp4`)));
if (!todo.length) { console.log("ai-video-generate: nothing to generate (all clips present; --force to redo)"); process.exit(0); }

// Gemini API list price, Dec 2026: $12 per 1M output video tokens, 5,792 tokens/s at 720p (1080p is upscaled, about 1.5x).
// Google Cloud bills its own rate (cloud.google.com/model-garden/pricing); treat this as an estimate for both.
const perSec = o.resolution === "1080p" ? 0.104 : 0.07;
const seconds = todo.reduce((n, sh) => n + secs(sh) * takes, 0);
console.log(`ai-video-generate: ${todo.length} shot(s) x ${takes} take(s), ${seconds} s at ${o.resolution} via ${o.via}, model ${MODEL}; about US$${(seconds * perSec).toFixed(2)}`);
for (const sh of todo) console.log(`  ${sh.id}: ${secs(sh)} s${(sh.cast ?? []).length ? `, cast ${sh.cast.join(", ")}` : ""}`);
if (!o.yes) { console.log("Dry run. Show this to the user; after their go-ahead, run again with --yes."); process.exit(0); }

// --- auth and endpoints (AI_VIDEO_BASE and AI_VIDEO_TOKEN exist for local tests only)
const gcloud = (args) => {
  // gcloud is a .cmd on Windows, which needs a shell; every argument here is fixed or a validated project id
  const r = spawnSync("gcloud", args, { encoding: "utf8", shell: process.platform === "win32" });
  if (r.status !== 0) throw new Error(`gcloud ${args.slice(0, 2).join(" ")} failed: ${(r.stderr || "").trim().split("\n").at(-1)}`);
  return r.stdout.trim();
};
let base, headers;
if (o.via === "api-key") {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) throw new Error("set GEMINI_API_KEY in the environment (never paste it into a file or the chat)");
  base = `${process.env.AI_VIDEO_BASE ?? "https://generativelanguage.googleapis.com"}/v1beta/interactions`;
  headers = () => ({ "x-goog-api-key": key, "content-type": "application/json" });
} else {
  const project = o.project || process.env.GOOGLE_CLOUD_PROJECT || gcloud(["config", "get-value", "project"]);
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(project)) throw new Error(`no valid Google Cloud project ("${project}"); pass --project or run gcloud config set project`);
  if (!/^[a-z0-9-]+$/.test(o.location)) throw new Error("bad --location");
  base = `${process.env.AI_VIDEO_BASE ?? "https://aiplatform.googleapis.com"}/v1beta1/projects/${project}/locations/${o.location}/interactions`;
  headers = () => ({ authorization: `Bearer ${process.env.AI_VIDEO_TOKEN ?? gcloud(["auth", "print-access-token"])}`, "content-type": "application/json; charset=utf-8" });
}

// --- request body (field names from the Omni docs; Cloud takes response_format as a list and a task)
const castImages = (sh) => (sh.cast ?? []).map((c) => ["png", "jpg", "jpeg", "webp"].map((x) => [`${dir}cast/${c}.${x}`, x]).find(([f]) => existsSync(f)))
  .filter(Boolean).map(([f, x]) => ({ type: "image", data: readFileSync(f).toString("base64"), mime_type: `image/${x === "jpg" ? "jpeg" : x}` }));
function body(sh) {
  // reference stills go inline with an API key; Google Cloud documents gs:// references only, so it stays text to video
  const refs = o.via === "api-key" ? castImages(sh) : [];
  const text = prompt(sh) + (refs.length ? " Use the image(s) as references for the people's appearance." : "");
  const format = { type: "video", aspect_ratio: "16:9", resolution: o.resolution, duration: `${secs(sh)}s` };
  return o.via === "api-key"
    ? { model: MODEL, background: true, input: [{ type: "text", text }, ...refs], response_format: format }
    : { model: MODEL, store: false, background: true, input: [{ type: "text", text }], response_format: [{ ...format, delivery: "inline" }],
        generation_config: { video_config: { task: "text_to_video" } } };
}

// the finished interaction holds the clip somewhere in its outputs/steps: find the first video part
function findVideo(x) {
  if (!x || typeof x !== "object") return null;
  if ((x.type === "video" || String(x.mime_type ?? "").startsWith("video/")) && (x.data || x.uri)) return x;
  for (const v of Object.values(x)) { const f = findVideo(v); if (f) return f; }
  return null;
}

async function call(url, init) {
  const r = await fetch(url, { ...init, headers: headers() });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${text.slice(0, 400)}`);
  return JSON.parse(text);
}

async function generate(sh, out) {
  let it = await call(base, { method: "POST", body: JSON.stringify(body(sh)) });
  for (let waited = 0; !findVideo(it) && it.status !== "failed" && it.status !== "cancelled"; waited += 10) {
    if (!it.id) throw new Error(`no video and no interaction id in the response: ${JSON.stringify(it).slice(0, 300)}`);
    if (waited > 900) throw new Error(`still ${it.status} after 15 min (interaction ${it.id})`);
    await new Promise((ok) => setTimeout(ok, 10_000));
    it = await call(`${base}/${it.id}`, { method: "GET" });
  }
  const v = findVideo(it);
  if (!v) throw new Error(`generation ${it.status}: ${JSON.stringify(it.error ?? it).slice(0, 400)}`);
  if (v.data) writeFileSync(out, Buffer.from(v.data, "base64"));
  else if (/^https:\/\//.test(v.uri)) writeFileSync(out, Buffer.from(await (await fetch(v.uri, { headers: headers() })).arrayBuffer()));
  else throw new Error(`clip delivered to ${v.uri}; copy it with: gcloud storage cp ${v.uri} "${out}"`);
  return it.id;
}

mkdirSync(dir, { recursive: true });
const logFile = `${dir}generated.json`, log = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : {};
let failed = 0;
for (const sh of todo) for (let t = 1; t <= takes; t++) {
  const out = `${dir}${sh.id}${t === 1 ? "" : `.take${t}`}.mp4`;
  process.stdout.write(`  ${sh.id} take ${t}... `);
  try {
    const id = await generate(sh, out);
    log[`${sh.id}${t === 1 ? "" : `.take${t}`}`] = { model: MODEL, via: o.via, resolution: o.resolution, seconds: secs(sh), interaction: id ?? null, at: new Date().toISOString() };
    writeFileSync(logFile, JSON.stringify(log, null, 2));
    console.log("saved");
  } catch (e) { failed++; console.log(`failed: ${e.message}`); }
}
console.log(failed ? `ai-video-generate: ${failed} failed; fix and re-run (saved clips are skipped)` : `ai-video-generate: done. Review every take (references/ai-video.md), rename the keeper to <id>.mp4, then record the scene.`);
process.exitCode = failed ? 1 : 0;
