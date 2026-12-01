// Writes video/veo/PROMPTS.md: one ready-to-paste video prompt per story shot (scenes with kind "veo" in narration.mjs),
// for the user to generate in the Gemini app and save into video/veo/. Nothing here calls Veo or any paid service.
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

const md = [
  "# Story shots (Gemini app video)", "",
  `${shots.length} shot(s). For each one: open the Gemini app, start a video, ask for **16:9 landscape**, paste the prompt, generate, then download the clip and save it **exactly** as the file name shown, in this folder. (The Gemini app's video model is Gemini Omni; Veo 3.1 in Flow works the same way.)`, "",
  "- Make 2-3 takes of each shot and keep the most natural one. Reject a take with warping hands or faces, objects that morph, readable text or screens, waxy skin, floaty slow-motion movement, or a person looking into the camera.",
  "- If a take is close but not right, ask Gemini to adjust that clip (for example \"same shot, slower and calmer\") instead of rewriting the cast description, which must stay identical across shots.",
  "- The video pipeline drops the clip's audio (the narration carries the words), so ignore how it sounds.",
  "- Clips can be up to 10 seconds; extra length is trimmed to the narration, so a longer take is fine.",
  "- Any Gemini watermark in the bottom-right corner is covered by the video's own \"Dramatization · AI-generated\" label. Do not crop or edit the clip.",
  "- Missing clips show a \"story shot pending\" card in the video until you add them; run `node video/final.mjs --scenes <scene id> --reuse-tts --reuse-proofs` after saving.", "",
  ...shots.flatMap((sh, i) => [
    `## ${i + 1}. ${sh.id}  →  save as \`video/veo/${sh.id}.mp4\`${existsSync(`${dir}${sh.id}.mp4`) ? "  (received)" : ""}`, "",
    `Scene: ${sh.scene.title} · about ${sh.seconds ?? 8} s · narration over it: "${words(sh.scene)}"`, "",
    "```text", prompt(sh), "```", "",
  ]),
];
writeFileSync(`${dir}PROMPTS.md`, md.join("\n"));
console.log(`veo-prompts: ${shots.length} shot(s) -> ${dir}PROMPTS.md`);
