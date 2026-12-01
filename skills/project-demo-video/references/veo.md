# Story shots from the Gemini app (Gemini Omni or Veo)

Model note (checked December 2026): the Gemini app now generates video with **Gemini Omni** (10-second clips, native audio, video-to-video edits, up to 5 photos as input), which replaced Veo 3.1 there; Veo 3.1 is still in Flow, the Gemini API and Vertex AI (4, 6 or 8-second clips). The workflow below works with either. The skill calls these "Veo" scenes (`kind: "veo"`) for historical reasons. Re-check the model and the watermark when you start: [Gemini video overview](https://gemini.google/us/overview/video-generation/?hl=en), [Veo prompt guide](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/video-gen-prompt-guide).

Optional. Use generated footage only for the story world the product UI cannot show: the person, the place, the moment of trouble or relief (usually acts 1 and 5, see storytelling.md). Never for the product, its screens, terminal output, code or results; those stay real captures. Keep Veo at or under about 20% of runtime (typically 2-4 shots).

Check the contest rules first: some require AI-generated content to be disclosed, some forbid it. The disclosure chip below satisfies the first; the second means no Veo.

## Flow

1. **Plan the shots** (Phase D2, panel P2 in panels.md). In `video/narration.mjs` give the scene `kind: "veo"` and a `shots` list; describe each person once in `veo.cast` and the look once in `veo.style`.
2. **Write the prompt pack:** `node video/veo-prompts.mjs` writes `video/veo/PROMPTS.md`.
3. **Ask the user once:** "Please generate these N clips in the Gemini app (16:9) and save them in `video/veo/` with the file names shown. I'll carry on; the video shows placeholders until they arrive." Then continue with every other phase.
4. **Ingest** happens when the scene is recorded (`final.mjs`, or `--scenes <id> --reuse-tts --reuse-proofs` once the files arrive). Narration timing is unaffected, so other scenes do not need re-recording.
5. **Check the corner** of every clip (below), then gates G3 and G4.

## Writing the shots

| Rule | Why |
|---|---|
| One shot = one moment, one action, 4-10 s | Google's guidance: one focused moment per prompt; Gemini app clips are up to 10 s, extra length is trimmed |
| Order: cast description, framing and camera, action, setting, style | Matches Google's prompt elements (subject, action, scene, camera, lens, style) |
| Paste the `veo.cast` text unchanged in every shot | Characters stay consistent only when the description is identical |
| Slow or locked camera moves | Generated clips are often 24 fps and the video is 30 fps; fast pans judder after conversion |
| No dialogue | Narration carries the words and Veo's audio is dropped |
| Describe a clean frame (the prompt pack adds this) | Avoids rendered text, subtitles, logos and fake UI |
| Leave the bottom-right corner unimportant ("subject on the left two thirds") | The disclosure chip covers it |
| Match the product's palette in `veo.style` | Story shots and real UI feel like one film |
| Screen direction: if a shot exits left, the next enters from the right | Keeps momentum across the cut into the real app |

If a take is wrong, regenerate it or ask Gemini to edit that clip; do not change the cast text. For two shots that must join, the user can generate the second from a still of the first (photo to video), or use scene extension. For a recurring person, a reference photo (for example made once with Gemini's image model) keeps the face stable across shots.

## Realism: footage that does not look generated

Generated video gives itself away through gloss: flawless skin, perfect symmetry, glowing "cinematic" light, slow floating motion, empty showroom rooms, people posing for the camera. Prompt for ordinary real footage instead. `veo.style` in `narration.mjs` carries most of this once; each shot adds the specifics.

| Do | Instead of |
|---|---|
| Name a real way of filming: "observational documentary footage", "handheld at eye level, slight natural sway", "35mm lens" | "cinematic", "epic", "8K", "hyperrealistic", "masterpiece", "ultra-detailed" (these pull toward the glossy AI look) |
| Motivated light with a source and time: "grey morning light from the kitchen window", "warm lamp light, rest of the room dim" | "perfect lighting", "dramatic lighting", "golden hour glow" everywhere |
| Lived-in detail: "mugs in the sink, school bag on a chair, slightly untidy" | clean, empty, catalogue-perfect rooms |
| Texture and grade: "natural skin texture", "muted colors, soft contrast, subtle film grain" | "vibrant", "flawless", "smooth", "4K sharp" |
| Small, ordinary actions at real speed: "rubs her eyes, checks the clock, sighs" | big gestures, "slow motion", several actions in one shot |
| People busy and unaware: "absorbed in the moment, does not look at the camera" | smiling or posing toward the lens |
| Medium and wide shots; hands relaxed or out of frame | extreme close-ups of hands handling small objects, readable screens, crowds, text on signs (the most common failure points) |
| Short, simple physics: walking, sitting, looking out of a window | pouring, juggling, fast sport, complex interactions between people |

Review every take before saving it (and again at gate G2 or G3): reject warping hands or faces, objects that morph or vanish, readable or garbled text, waxy skin, background people frozen or moving in loops, floaty motion, and anyone looking into the camera. Make 2-3 takes per shot and keep the most natural. The pipeline adds light film grain at ingest (`grain` on the scene, default 4, 0 turns it off) so the clips sit together and look less plastic.

## What the pipeline does with a clip (`scenes/veo.mjs`)

- Reads `video/veo/<shot id>.mp4` (or `.mov`, `.webm`); records its file name, SHA-256, size, length and frame rate in `video/out/veo-manifest.json`.
- Scales to 1920x1080 (cover and center crop, Lanczos; 720p clips are upscaled), converts to 30 fps by repeating frames (no interpolation smear), adds light film grain, **drops the clip's audio**.
- Joins the scene's shots in order and fits them to the narration: trims extra footage; if short, slows by up to 10%, then holds the last frame and warns. Fix a warning by adding a shot or shortening the lines.
- Covers the watermark with the disclosure chip for the whole scene, and moves captions left of it.
- Missing clip: a "STORY SHOT PENDING" card with the file name. `final.mjs` prints **NOT DELIVERABLE** until every placeholder is replaced; gate G4 fails while one remains.

## The watermark and the disclosure chip

Gemini app videos have carried a visible watermark in the **bottom-right corner** (Google's current page does not describe it, so check each clip), plus an invisible SynthID mark, which stays. The pipeline never removes or blurs it: it places an **opaque chip** over it that is itself the disclosure, "Dramatization · AI-generated". So the viewer is told the footage is AI-made, and the corner looks designed rather than branded.

- Default watermark box at 1080p: `{ x: 1600, y: 990, w: 290, h: 60 }` (`DEFAULT_WATERMARK` in `scenes/veo.mjs`). The chip covers it with a 16 px margin and is at least 380 px wide, right-aligned.
- **Measure, don't trust the default:** after ingest, open `video/out/veo-corner-<shot id>.png` (the bottom-right 480x200 px of the last frame, enlarged twice; it is taken before the chip is added). If the mark reaches outside the default box, set `watermark: { x, y, w, h }` on the scene in `narration.mjs` (1080p coordinates) and re-record the scene.
- Change the wording with `disclosure: "..."` on the scene; keep it a clear AI disclosure.
- Captions over a Veo scene get a right margin so they never touch the chip.
- QA (Phase I and gate G4): the contact sheet shows the start, middle and end of every Veo scene; in each, no part of the watermark is visible and the chip text is readable.
- If the user turned off the visible watermark in Gemini settings, keep the chip anyway: it is the disclosure.
- Do not crop or zoom clips to push the watermark out of frame, and do not use any watermark-removal tool.

## Report

List every Veo shot in REPORT.md and the shot list: file, SHA-256, where it appears, and that it is labelled AI-generated on screen.
