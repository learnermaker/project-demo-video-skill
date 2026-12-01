// Writes video/veo/PROMPTS.md: one ready-to-paste video prompt per story shot (scenes with kind "veo" in narration.mjs),
// for the user to generate in Google Flow (or the Gemini app) and save into video/veo/. Nothing here calls any paid service.
// Usage: node video/veo-prompts.mjs
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { scenes, veo } from "./narration.mjs";

const dir = fileURLToPath(new URL("./veo/", import.meta.url));
mkdirSync(dir, { recursive: true });
const shots = scenes.filter((s) => s.kind === "veo").flatMap((s) => (s.shots ?? []).map((sh) => ({ scene: s, ...sh })));
if (!shots.length) { console.log("veo-prompts: no scene has kind \"veo\"; nothing to write"); process.exit(0); }

// The model renders what it reads: describe a clean frame positively rather than listing "no ..." words (Google's prompt guidance)
const CLEAN = "The frame shows only the real scene: a clean picture free of on-screen text, subtitles, logos and interface graphics, with any phone or screen turned away from the camera.";
const prompt = (sh) => {
  for (const c of sh.cast ?? []) if (!veo.cast?.[c]) throw new Error(`shot ${sh.id}: cast "${c}" is not described in veo.cast (narration.mjs)`);
  return [...(sh.cast ?? []).map((c) => `${veo.cast[c]}.`), sh.prompt, veo.style, CLEAN].filter(Boolean).join(" ");
};
const words = (sc) => sc.segs.map((g) => g.text).join(" ");
// Omni Flash 1.2 at 720p in Flow (support.google.com/flow/answer/16526234, Dec 2026): 3 credits/s up to 10 s, 6 per extra second to 15 s
const secs = (sh) => Math.min(15, Math.max(4, Math.round(sh.seconds ?? 8)));
const credits = (sh) => 3 * Math.min(10, secs(sh)) + 6 * Math.max(0, secs(sh) - 10);
const TAKES = 3;
const total = shots.reduce((n, sh) => n + credits(sh) * TAKES, 0);
const castIds = [...new Set(shots.flatMap((sh) => sh.cast ?? []))];
const still = (c) => `Reference photo of ${veo.cast[c]}. Full body, standing, neutral expression, plain soft daylight, plain light-grey background, natural skin texture, realistic photograph. ${CLEAN}`;

const md = [
  "# Story shots", "",
  `${shots.length} shot(s), ${TAKES} takes each: about **${total} Flow credits** at 720p (Google AI Pro includes 1,000 a month plus 50 a day; check the cost Flow shows under the prompt box before you generate).`, "",
  "## Where to make them: Google Flow (recommended)", "",
  "Open **flow.google** with your Google AI Pro account and create one project for this video. Settings for every shot:", "",
  "- Model **Omni Flash 1.2** (Veo 3.1 Lite also works, 4/6/8 s only; Veo 3.1 Fast and Quality retire on 5 Dec 2026).",
  "- Aspect ratio **16:9 landscape**, quality **720p**, length as shown on each shot.",
  "- Prefer a quick look first? 360p costs a third as much; generate the keeper again at 720p.",
  "- Download the chosen take **upscaled to 1080p** (free on Google AI Pro for clips up to 10 s) and save it in this folder under **exactly** the file name shown.", "",
  "The Gemini app (Video, also Omni) is fine for a single quick clip; it shares your chat usage limits and has no reference stills, frames or Scenebuilder, so Flow is better for more than one shot.", "",
  "## Takes", "",
  `- Make ${TAKES} takes of each shot and keep the most natural one. Reject a take with warping hands or faces, objects that morph, readable text or screens, waxy skin, floaty slow-motion movement, or a person looking into the camera.`,
  "- If a take is close, use Flow's edit on that clip (for example \"same shot, slower and calmer\") instead of rewriting the cast description, which must stay identical across shots.",
  "- To join two shots seamlessly, use **Frames to Video** with the last frame of the earlier shot as the first frame.",
  "- Audio is dropped by the video pipeline (the narration carries the words), so ignore how it sounds.",
  "- The bottom-right Gemini watermark is covered by the video's own \"Dramatization · AI-generated\" label. Do not crop or edit the clip.",
  "- Missing clips show a \"story shot pending\" card in the video; after saving, run `node video/final.mjs --scenes <scene id> --reuse-tts --reuse-proofs`.", "",
  ...(castIds.length ? [
    "## 0. Reference stills (once, before the shots)", "",
    "In the same Flow project, make one image per person (image model Nano Banana, 16:9), keep the most natural, and add it as an **Ingredient** to every shot that lists that person. This keeps the face and clothes stable across shots.", "",
    ...castIds.flatMap((c) => [`**${c}** (save in Flow as \`${c}\`)`, "", "```text", still(c), "```", ""]),
  ] : []),
  ...shots.flatMap((sh, i) => [
    `## ${i + 1}. ${sh.id}  →  save as \`video/veo/${sh.id}.mp4\`${existsSync(`${dir}${sh.id}.mp4`) ? "  (received)" : ""}`, "",
    `Flow: Omni Flash 1.2 · 16:9 · 720p · **${secs(sh)} s** · ${(sh.cast ?? []).length ? `Ingredients: ${sh.cast.join(", ")}` : "Text to Video"} · about ${credits(sh)} credits a take`, "",
    `Scene: ${sh.scene.title} · narration over it: "${words(sh.scene)}"`, "",
    "```text", prompt(sh), "```", "",
  ]),
];
writeFileSync(`${dir}PROMPTS.md`, md.join("\n"));
console.log(`veo-prompts: ${shots.length} shot(s), about ${total} Flow credits for ${TAKES} takes each -> ${dir}PROMPTS.md`);
