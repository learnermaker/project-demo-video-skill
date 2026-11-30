// Writes video/veo/PROMPTS.md: one ready-to-paste Veo prompt per story shot (scenes with kind "veo" in narration.mjs),
// for the user to generate in the Gemini app and save into video/veo/. Nothing here calls Veo or any paid service.
// Usage: node video/veo-prompts.mjs
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { scenes, veo } from "./narration.mjs";

const dir = fileURLToPath(new URL("./veo/", import.meta.url));
mkdirSync(dir, { recursive: true });
const shots = scenes.filter((s) => s.kind === "veo").flatMap((s) => (s.shots ?? []).map((sh) => ({ scene: s, ...sh })));
if (!shots.length) { console.log("veo-prompts: no scene has kind \"veo\"; nothing to write"); process.exit(0); }

// Veo renders what it reads; describe a clean frame instead of listing "no ..." words (Google's prompt guidance)
const CLEAN = "The frame shows only the scene itself: clean picture, without on-screen text, subtitles, captions, logos, screens or interface graphics.";
const prompt = (sh) => {
  for (const c of sh.cast ?? []) if (!veo.cast?.[c]) throw new Error(`shot ${sh.id}: cast "${c}" is not described in veo.cast (narration.mjs)`);
  return [...(sh.cast ?? []).map((c) => `${veo.cast[c]}.`), sh.prompt, veo.style, CLEAN].filter(Boolean).join(" ");
};
const words = (sc) => sc.segs.map((g) => g.text).join(" ");

const md = [
  "# Veo story shots", "",
  `${shots.length} shot(s). For each one: open the Gemini app, choose video generation (Veo), set **16:9 landscape**, paste the prompt, generate, then download the clip and save it **exactly** as the file name shown, in this folder.`, "",
  "- The video pipeline drops Veo's audio (the narration carries the words), so ignore how it sounds.",
  "- Gemini app clips are short (8 seconds); the narration over each scene is written to fit. If a take looks wrong, regenerate rather than editing the prompt's cast description, which must stay identical across shots.",
  "- The Gemini watermark in the bottom-right corner is covered by the video's own \"Dramatization · AI-generated\" label. Do not crop or edit the clip.",
  "- Missing clips show a \"story shot pending\" card in the video until you add them; run `node video/final.mjs --scenes <scene id> --reuse-tts --reuse-proofs` after saving.", "",
  ...shots.flatMap((sh, i) => [
    `## ${i + 1}. ${sh.id}  →  save as \`video/veo/${sh.id}.mp4\`${existsSync(`${dir}${sh.id}.mp4`) ? "  (received)" : ""}`, "",
    `Scene: ${sh.scene.title} · about ${sh.seconds ?? 8} s · narration over it: "${words(sh.scene)}"`, "",
    "```text", prompt(sh), "```", "",
  ]),
];
writeFileSync(`${dir}PROMPTS.md`, md.join("\n"));
console.log(`veo-prompts: ${shots.length} shot(s) -> ${dir}PROMPTS.md`);
