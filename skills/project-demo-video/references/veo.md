# Veo story shots (Gemini app)

Optional. Use Veo only for the story world the product UI cannot show: the person, the place, the moment of trouble or relief (usually acts 1 and 5, see storytelling.md). Never for the product, its screens, terminal output, code or results; those stay real captures. Keep Veo at or under about 20% of runtime (typically 2-4 shots).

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
| One shot = one moment, one action, 4-8 s | Google's guidance: one focused moment per prompt; Gemini app clips are short (8 s) |
| Order: cast description, framing and camera, action, setting, style | Matches Google's prompt elements (subject, action, scene, camera, lens, style) |
| Paste the `veo.cast` text unchanged in every shot | Characters stay consistent only when the description is identical |
| Slow or locked camera moves | Gemini clips are typically 24 fps and the video is 30 fps; fast pans judder after conversion |
| No dialogue | Narration carries the words and Veo's audio is dropped |
| Describe a clean frame (the prompt pack adds this) | Avoids rendered text, subtitles, logos and fake UI |
| Leave the bottom-right corner unimportant ("subject on the left two thirds") | The disclosure chip covers it |
| Match the product's palette in `veo.style` | Story shots and real UI feel like one film |
| Screen direction: if a shot exits left, the next enters from the right | Keeps momentum across the cut into the real app |

If a take is wrong, regenerate it; do not change the cast text. For two shots that must join, the user can generate the second from the last frame of the first (image to video) in the Gemini app.

## What the pipeline does with a clip (`scenes/veo.mjs`)

- Reads `video/veo/<shot id>.mp4` (or `.mov`, `.webm`); records its file name, SHA-256, size, length and frame rate in `video/out/veo-manifest.json`.
- Scales to 1920x1080 (cover and center crop, Lanczos; 720p clips are upscaled), converts to 30 fps by repeating frames (no interpolation smear), **drops Veo's audio**.
- Joins the scene's shots in order and fits them to the narration: trims extra footage; if short, slows by up to 10%, then holds the last frame and warns. Fix a warning by adding a shot or shortening the lines.
- Covers the watermark with the disclosure chip for the whole scene, and moves captions left of it.
- Missing clip: a "STORY SHOT PENDING" card with the file name. `final.mjs` prints **NOT DELIVERABLE** until every placeholder is replaced; gate G4 fails while one remains.

## The watermark and the disclosure chip

Gemini app videos carry a visible watermark in the **bottom-right corner** (plus an invisible SynthID mark, which stays). The pipeline never removes or blurs it: it places an **opaque chip** over it that is itself the disclosure, "Dramatization · AI-generated". So the viewer is told the footage is AI-made, and the corner looks designed rather than branded.

- Default watermark box at 1080p: `{ x: 1600, y: 990, w: 290, h: 60 }` (`DEFAULT_WATERMARK` in `scenes/veo.mjs`). The chip covers it with a 16 px margin and is at least 380 px wide, right-aligned.
- **Measure, don't trust the default:** after ingest, open `video/out/veo-corner-<shot id>.png` (the bottom-right 480x200 px of the last frame, enlarged twice; it is taken before the chip is added). If the mark reaches outside the default box, set `watermark: { x, y, w, h }` on the scene in `narration.mjs` (1080p coordinates) and re-record the scene.
- Change the wording with `disclosure: "..."` on the scene; keep it a clear AI disclosure.
- Captions over a Veo scene get a right margin so they never touch the chip.
- QA (Phase I and gate G4): the contact sheet shows the start, middle and end of every Veo scene; in each, no part of the watermark is visible and the chip text is readable.
- If the user turned off the visible watermark in Gemini settings, keep the chip anyway: it is the disclosure.
- Do not crop or zoom clips to push the watermark out of frame, and do not use any watermark-removal tool.

## Report

List every Veo shot in REPORT.md and the shot list: file, SHA-256, where it appears, and that it is labelled AI-generated on screen.
