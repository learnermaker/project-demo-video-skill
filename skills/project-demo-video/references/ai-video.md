# AI story shots (Gemini Omni Flash 1.2)

Optional and **off by default**: the user chooses whether the video has generated footage at all, and how it is made. The scene kind is `kind: "ai-video"` and clips live in `video/ai-video/`.

**Model policy:** only **Gemini Omni Flash 1.2** (`gemini-omni-1.2-flash`). Do not use any Veo model or a model announced for retirement: Veo 3.1 Fast, Veo 3.1 Quality and Omni Flash 1.1 retire in Flow on 5 December 2026, and `gemini-omni-1.1-flash` in the Gemini API routes to 1.2 from 3 December 2026. Re-check the model pages when you start; this changes often.

## Ask the user first (Phase B1 direction interview)

Ask it in the first round of the direction interview (directions.md) with your recommendation, and record the answer in the story brief (`AI video:`):

| Answer | Who makes the clips | Billed to | Needs |
|---|---|---|---|
| **none** (default) | nobody; acts 1 and 5 use HTML cards or real capture | nothing | nothing |
| **flow** | the user, by hand in Google Flow from `PROMPTS.md` | Flow credits from their Google AI plan (AI Pro: 1,000 a month + 50 a day) | a Google AI Plus, Pro or Ultra plan |
| **api-key** | the agent: `node video/ai-video-generate.mjs --via api-key` | the Gemini API key's project (about US$0.07 per second at 720p) | `GEMINI_API_KEY` set in the environment by the user, billing on its project |
| **gcloud** | the agent: `node video/ai-video-generate.mjs --via gcloud` | the Google Cloud project (Gemini Enterprise Agent Platform, formerly Vertex AI) | `gcloud auth login`, a project with the Agent Platform / Vertex AI API and billing on |

- Flow credits and API billing are separate: an AI Pro plan pays for Flow, not for the API. AI Pro and Ultra do include a monthly Google Cloud and GenAI developer credit through the Google Developer Program (activate it there; Gemini API billing asks for a small prepayment first), which can cover the API routes.
- Never ask the user to paste a key into the chat or a file; they set the environment variable themselves. The script never prints it.
- Generating through the API spends money: run the script once **without `--yes`** (it prints shots, seconds and an estimate), show that to the user, and add `--yes` only after they agree. Default is one take per shot; `--takes 2` doubles the cost.
- Check the contest rules too: some require AI-generated content to be disclosed (the chip below does that), some forbid it (then the answer is none).

Sources: [Omni in the Gemini API](https://ai.google.dev/gemini-api/docs/omni), [Omni Flash 1.2 on Google Cloud](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini/omni-1-2-flash), [Flow models](https://support.google.com/flow/answer/16352836?hl=en), [Flow credits](https://support.google.com/flow/answer/16526234), [developer credits in AI Pro](https://blog.google/innovation-and-ai/technology/developers-tools/gdp-premium-ai-pro-ultra/), [Gemini video overview](https://gemini.google/us/overview/video-generation/?hl=en).

## Where it may appear, and the steps

Use generated footage only for the story world the product UI cannot show: the person, the place, the moment of trouble or relief (usually acts 1 and 5, see storytelling.md). Never for the product, its screens, terminal output, code or results; those stay real captures. Keep it at or under about 20% of runtime (typically 2-4 shots).

1. **Plan the shots** (Phase D2, panel P2 in panels.md). In `video/narration.mjs` give the scene `kind: "ai-video"` and a `shots` list; describe each person once in `aiVideo.cast` and the look once in `aiVideo.style`.
2. **Write the prompt pack:** `node video/ai-video-prompts.mjs` writes `video/ai-video/PROMPTS.md` (reviewed at gate G2 whatever the route).
3. **Get the clips:** route flow: ask the user once to generate them as `PROMPTS.md` describes and save them under the names shown, then carry on; the video shows placeholders until they arrive. Routes api-key and gcloud: dry run, the user's go-ahead on the estimate, then `--yes`.
4. **Review every take** (realism checklist below) and keep the most natural as `<shot id>.mp4`.
5. **Ingest** happens when the scene is recorded (`final.mjs`, or `--scenes <id> --reuse-tts --reuse-proofs`). Narration timing is unaffected, so other scenes need no re-recording.
6. **Check the corner** of every clip (below), then gates G3 and G4.

## Route "flow": by hand in Google Flow

| | Flow ([flow.google](https://flow.google)) | Gemini app (Video) |
|---|---|---|
| Budget on AI Pro | 1,000 Flow credits a month + 50 a day, separate from chat. Omni 720p: 3 credits/s up to 10 s, 6/s for 11-15 s; 360p a third of that | shares Gemini's usage limits with chat |
| Length | 3-15 s on Plus/Pro/Ultra; extend by 3-10 s | up to 10 s |
| Consistency | reference stills as **Ingredients**, **Frames to Video** (first and last frame), edit a clip, Scenebuilder | photos as input, edit by chat |
| Delivery | upscale to 1080p, free for clips up to 10 s | as generated |

Use Flow for more than one shot or a recurring person; the Gemini app is fine for one quick clip. A typical video (3 shots of 8 s, 3 takes each) costs about 216 credits; `ai-video-prompts.mjs` prints the estimate.

**India and the watermark:** Google made the visible watermark optional (Settings → Media watermark) in August 2026, but reports say the toggle is limited to AI Ultra in India, South Korea and Vietnam ([report](https://www.how2shout.com/ai/remove-gemini-watermark-media-setting.html)). On AI Pro in India, expect the visible mark on every Flow or Gemini app clip; the disclosure chip covers it.

## Routes "api-key" and "gcloud": the agent generates

`ai-video-generate.mjs` sends the same prompts as `PROMPTS.md` to Omni Flash 1.2 through the Interactions API (16:9, 720p by default or `--resolution 1080p`, the shot's `seconds`), waits for each clip and saves it as `video/ai-video/<shot id>.mp4` (extra takes as `<id>.take2.mp4`), with `generated.json` recording model, route and interaction id. Clips already present are skipped (`--force` redoes them, `--shots a,b` picks some).

- **Reference stills:** with `--via api-key`, `video/ai-video/cast/<name>.png` (or .jpg/.webp) is sent with every shot that lists that person. Make it in Flow or the Gemini app from the still prompt in `PROMPTS.md`, or use a real photo the person agreed to. With `--via gcloud`, Google documents reference images only as `gs://` files, so shots go as text to video; use the api-key route when a face must stay identical.
- API clips carry SynthID; no visible watermark is documented. The chip stays anyway: it is the disclosure.
- For edits the script does not do (extend a clip, first-and-last-frame transitions, video-to-video), the coding agent can install Google's own skill: `npx skills add google-gemini/gemini-skills --skill gemini-omni-flash-api` (Python, `google-genai`). Save results under the same file names.

## Writing the shots

| Rule | Why |
|---|---|
| One shot = one moment, one action, 4-10 s (Omni allows up to 15 s) | Google's guidance: one focused moment per prompt; over 10 s costs double per second and is not upscaled free; extra length is trimmed |
| Order: cast description, framing and camera, action, setting, style | Matches Google's prompt elements (subject, action, scene, camera, lens, style) |
| Paste the `aiVideo.cast` text unchanged in every shot | Characters stay consistent only when the description is identical |
| Slow or locked camera moves | Omni clips are 24 fps and the video is 30 fps; fast pans judder after conversion |
| No dialogue | Narration carries the words and the clip's audio is dropped |
| Describe a clean frame (the prompt pack adds this) | Avoids rendered text, subtitles, logos and fake UI |
| Leave the bottom-right corner unimportant ("subject on the left two thirds") | The disclosure chip covers it |
| Match the product's palette in `aiVideo.style` | Story shots and real UI feel like one film |
| Screen direction: if a shot exits left, the next enters from the right | Keeps momentum across the cut into the real app |

If a take is wrong, regenerate it or edit that clip in Flow; do not change the cast text. For two shots that must join, use Frames to Video with the last frame of the first shot, or Extend. For a recurring person, the prompt pack writes one reference-still prompt per cast member (made once in Flow with Nano Banana) to add as an Ingredient to every shot with that person; this keeps the face and clothes stable.

## Realism: footage that does not look generated

Generated video gives itself away through gloss: flawless skin, perfect symmetry, glowing "cinematic" light, slow floating motion, empty showroom rooms, people posing for the camera. Prompt for ordinary real footage instead. `aiVideo.style` in `narration.mjs` carries most of this once; each shot adds the specifics.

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

## What the pipeline does with a clip (`scenes/ai-video.mjs`)

- Reads `video/ai-video/<shot id>.mp4` (or `.mov`, `.webm`); records its file name, SHA-256, size, length and frame rate in `video/out/ai-video-manifest.json`.
- Scales to 1920x1080 (cover and center crop, Lanczos; 720p clips are upscaled), converts to 30 fps by repeating frames (no interpolation smear), adds light film grain, **drops the clip's audio**.
- Joins the scene's shots in order and fits them to the narration: trims extra footage; if short, slows by up to 10%, then holds the last frame and warns. Fix a warning by adding a shot or shortening the lines.
- Covers the watermark with the disclosure chip for the whole scene, and moves captions left of it.
- Missing clip: a "STORY SHOT PENDING" card with the file name. `final.mjs` prints **NOT DELIVERABLE** until every placeholder is replaced; gate G4 fails while one remains.

## The watermark and the disclosure chip

Gemini and Flow videos carry a visible watermark in the **bottom-right corner** unless the user's plan and country allow turning it off (see India above; Google's pages do not give its size, so check each clip), plus an invisible SynthID mark, which stays. The pipeline never removes or blurs it: it places an **opaque chip** over it that is itself the disclosure, "Dramatization · AI-generated". So the viewer is told the footage is AI-made, and the corner looks designed rather than branded.

- Default watermark box at 1080p: `{ x: 1600, y: 990, w: 290, h: 60 }` (`DEFAULT_WATERMARK` in `scenes/ai-video.mjs`). The chip covers it with a 16 px margin and is at least 380 px wide, right-aligned.
- **Measure, don't trust the default:** after ingest, open `video/out/ai-corner-<shot id>.png` (the bottom-right 480x200 px of the last frame, enlarged twice; it is taken before the chip is added). If the mark reaches outside the default box, set `watermark: { x, y, w, h }` on the scene in `narration.mjs` (1080p coordinates) and re-record the scene.
- Change the wording with `disclosure: "..."` on the scene; keep it a clear AI disclosure.
- Captions over a AI video scene get a right margin so they never touch the chip.
- QA (Phase I and gate G4): the contact sheet shows the start, middle and end of every AI video scene; in each, no part of the watermark is visible and the chip text is readable.
- If the user turned off the visible watermark in Gemini settings, keep the chip anyway: it is the disclosure.
- Do not crop or zoom clips to push the watermark out of frame, and do not use any watermark-removal tool.

## Report

List every AI shot in REPORT.md and the shot list: file, SHA-256, where it appears, and that it is labelled AI-generated on screen.
