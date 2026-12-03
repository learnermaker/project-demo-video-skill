# Plan: storytelling, Veo story shots, virtual panels and reviewers

Status: implemented in 1.2.0. Decisions: clips come from the Gemini app; Veo audio is dropped; panels run only where needed (P1-P4); all four gates are on. Changed during implementation: the crop-zoom fallback was dropped. The skill never crops or edits the watermark away; it only covers it with the disclosure chip. Later in 1.2.0: Veo was replaced by Gemini Omni Flash 1.2 only, the scene kind and files were renamed to `ai-video`, AI video became an explicit user choice (none, flow, api-key, gcloud), and `ai-video-generate.mjs` was added. File names below are the original plan's.

## 1. Where the skill stands today

| Area | Today | Gap |
|---|---|---|
| Story | Phase A builds a proof map; Phase D picks scenes from a reference list; one "done when" says "reads as a story a stranger understands". | No protagonist, conflict or arc. The reference scene list pushes agents toward a feature tour. Nothing checks the story before recording. |
| Footage | Everything is real capture: app, terminal, code, HTML cards. | No way to show the human moment that makes a viewer care (the parent in the rain, the nurse at 3 am). HTML cards can only hint at it. |
| Review | The agent checks its own work: frames, audio, grep. | The author reviews the author. There is no independent "would a judge or user buy this?" check at the points where changing course is cheap. |

## 2. Goals and non-goals

Goals
1. Every video has an explicit story: a person, a problem they feel, the product as the guide, proof as their journey, a changed world, a call to action.
2. Optionally, the skill writes ready-to-paste Veo prompts for the story moments. The user generates the clips and drops them in a folder, and the pipeline picks them up without any other change.
3. The Veo watermark (bottom right) is always covered by a planned super. That super is our own on-screen disclosure ("Dramatization · AI-generated"), so the video stays honest.
4. A virtual brainstorming panel generates competing story concepts when the story isn't obvious.
5. Virtual reviewers sign off at four gates, before the expensive steps.

Non-goals
- No calls to Veo or any paid API from the skill. The user generates the clips; the skill never needs a key.
- Veo never shows the product UI, terminal, code or results. Those stay real captures (rule 2 of the skill). Veo is only for the story world.
- No watermark *removal*. We cover the mark with a visible disclosure label. SynthID (invisible) and C2PA metadata stay untouched.

## 3. Storytelling: the new Phase A2 "Story"

Runs after the proof map (A) and before the workspace (B). It produces `video/story/brief.md`.

### 3.1 Story brief (template in `templates/story/brief.md`)

| Field | Example |
|---|---|
| Logline (one sentence) | When a parent can't drive on Saturday, THREAD moves the ride, the refill and dinner without anyone dropping a ball. |
| Protagonist | Maya, a working parent coordinating a family of four |
| World before | Commitments live in heads and group chats |
| Inciting change | "I can't drive Saturday morning" plus incoming rain |
| Stakes | Leo misses his tournament; Grandma's refill lapses |
| Guide (the product) | THREAD: knows what a change affects and who can take it |
| Proof journey | The 8-10 demo beats, each one a step Maya takes |
| Trust beat | Code, architecture, real vs simulated: "why you can believe it" |
| World after | Everything resolved, nobody overloaded |
| Call to action | Repo link, try it with one command |
| Emotional curve | calm → worry → relief → confidence |

### 3.2 Structure for a 3-minute demo

| Act | Share | Purpose | Footage |
|---|---|---|---|
| 1. Hook | 0-15 s | The problem as a person feels it | Veo story shot(s) or HTML card |
| 2. Turn | 15-25 s | The product enters as the guide; one command starts it | Real terminal |
| 3. Journey | 25-120 s | The protagonist's steps = the demo beats, each with visible proof | Real app capture |
| 4. Trust | 120-155 s | Why you can believe it: official client, auth, code, architecture, honesty table | Real terminal, code, diagram |
| 5. Resolution | 155-170 s | World after + call to action | Veo shot (optional) + close card |

### 3.3 Rules and tests added to the skill

- Narrate the protagonist's want on every beat, not the feature name ("Maya needs someone else to drive" rather than "the handoff feature").
- **Feature-tour smell:** if three beats in a row start with "and then you can…", rewrite.
- **Stranger retell test:** a reviewer who reads only the script retells the story in three sentences. If the retelling misses the problem or the change, the script fails.
- **Mute test:** the captions-only cut must tell the whole story.
- **Proof on every promise:** each claim in the logline maps to a proof-map row (Phase A).
- The reference scene table in Phase D becomes "an example". The story brief drives scene choice.

## 4. Veo story shots (optional path)

### 4.1 When to use

Only when the brief has a real-world moment that the product UI can't show (acts 1 and 5, occasionally a short cutaway in act 3). Default budget: at most 20% of runtime, usually 2-4 shots of 4-8 s. Never for proof. Check the contest rules (Phase A) for AI-content rules; some contests require disclosure, and some forbid generated footage.

### 4.2 Declared in the narration

A scene gets `kind: "veo"` and one or more shots. Narration stays the timing source, as for every other scene.

```js
{ id: "hook", title: "Hook", kind: "veo",
  shots: [{ id: "hook-rain", seconds: 8, prompt: "...", negative: "text, captions, logo", reference: "maya" }],
  segs: [{ id: "hook1", text: "One family, one weekend..." }] }
```

### 4.3 Prompt pack for the user: `node video/veo-prompts.mjs`

Writes `video/out/VEO_PROMPTS.md` and `video/veo/README.md`. For every shot it gives:
- the file name to save (`video/veo/<shot id>.mp4`), aspect 16:9, duration (4, 6 or 8 s), resolution 1080p if available;
- the prompt, built from Google's structure: subject (pasted unchanged from a **character bible** so people stay consistent), one action, setting, framing and camera move, lens, lighting and style, and an audio sentence (ambience only);
- a negative prompt (`text, subtitles, captions, logos, watermark-like graphics, UI screens`), written as nouns, as Google advises;
- no dialogue by default, since narration carries the words. If a shot needs a spoken line, use `Speaker says: line` with no quotes, which Google says avoids rendered text;
- consistency tips: the same reference images (up to 3) for the protagonist, the same seed for retakes, first/last-frame images when two shots must join.

The skill asks the user once, plainly: "Generate these N clips and save them in `video/veo/`. I'll carry on; the video uses placeholders until they arrive."

### 4.4 Drop folder and ingest: `scenes/veo.mjs`

- Reads `video/veo/<shot id>.mp4` (also accepts `.mov` and `.webm`).
- Normalizes with ffmpeg-static: scale to 1920x1080 (`lanczos`; 720p upscales), 24 to 30 fps (`fps=30`, frame repeat; no interpolation, which smears), crop 9:16 to 16:9 if needed, trim or chain shots to the narration segment length. If the narration is longer than the footage, slow it by up to 10% (`setpts`), then hold the last frame; warn above that.
- Drops Veo's own audio by default. Optional `--veo-ambience` mixes it 18 dB under the narration.
- Adds the watermark cover (4.5), then writes `<scene>.mp4` and `<scene>.marks.json` like every other recorder, so `final.mjs` assembly is unchanged.
- **Missing clip:** renders a placeholder card ("Story shot `hook-rain` pending: see VEO_PROMPTS.md") so the whole video still builds. `final.mjs` prints a warning, and QA fails while any placeholder remains.
- Records file name, duration, resolution and SHA-256 of each clip in `video/out/veo-manifest.json` for the report.

### 4.5 Watermark cover, planned from the start

- **Zone:** bottom-right corner. Exact size isn't published, so the skill **measures** it. On ingest it saves the last frame of each clip, enlarged on the bottom-right 480x200 px, to `video/out/veo-corner-<id>.png`. The agent looks at it and records the mark's box in the manifest. Planning default before measuring: x ≥ 1500, y ≥ 960 at 1080p (to be confirmed on real files).
- **Cover:** a rendered chip PNG (HTML via Playwright, same design system as the other cards), overlaid with ffmpeg at a fixed position. It extends 16 px beyond the measured box on every side and has an opaque background. Text: "Dramatization · AI-generated" (wording is the user's choice; see section 7). The cover is visible for the clip's full duration, including the first frame.
- **Captions:** during Veo scenes the ASS style switches to `VeoCap` with `MarginR` widened, so captions never sit under or beside the chip. QA checks for overlap.
- **Alternative supers:** a lower-third title ("Saturday, 7:05 am") or a location super may sit in that corner instead, as long as it covers the mark and the disclosure appears somewhere on screen in the same shot.
- **Crop-zoom fallback:** scaling 108% and cropping can push the mark out of frame. Use it only when the chip doesn't fit the composition, and the disclosure chip still appears elsewhere.
- If the user turned off the visible watermark in their Gemini or Flow settings, the disclosure chip still stays.
- QA: frame grabs at the start, middle and end of each Veo scene, cropped on the corner. The mark must not show and the disclosure must be readable.

### 4.6 Story continuity checklist (in `references/veo.md`)

Character bible, wardrobe, location, time of day, palette matched to the product's palette, screen direction (the vector law: a shot that exits left is answered by one that enters from the right), and a match cut or deliberate transition between a Veo shot and the first real UI shot.

## 5. Virtual brainstorming panel

**When:** Phase A2, when the README has no storyline, the user asks, or the first story brief fails gate G1.

**Who** (personas in `references/panels.md`):

| Persona | Brings |
|---|---|
| Target user | What actually hurts in daily life |
| Contest judge | Scoring criteria, what wins rooms |
| Story director | Arc, character, emotional curve |
| Skeptical engineer | What can really be proven on screen |
| Brand / visual designer | Look, tone, one memorable image |

**How:**
1. **Diverge.** Each persona proposes one story concept independently: logline, protagonist, hook image, proof journey, and the Veo shots it would need. When the agent can start subagents, each persona is its own subagent, so ideas don't anchor on each other. Otherwise the agent writes each persona in sequence without reading the others first.
2. **Score.** Each concept is scored 1-5 on clarity, emotional pull, provability, fit to rules and time, and production cost.
3. **Converge.** Keep the top concept, and borrow at most one idea from the runner-up.
4. Output `video/story/panel.md`. The chosen concept fills `brief.md`.
5. **Ask the user** only if two concepts tie, or the choice changes what is claimed.

## 6. Virtual reviewers at key gates

Each reviewer gets only the artifacts listed, never the author's reasoning, and returns a fixed form: **verdict** (pass or revise), **top 3 issues** with evidence (line id, timestamp or frame), and **severity** (blocking or minor). Blocking issues are limited to honesty, contest rules, a broken story or illegible proof. At most 2 revision rounds per gate; after that the agent records the disagreement in REPORT.md and moves on. Reviewers run as separate subagents when available.

| Gate | When | Reviewers | Inputs | Passes when |
|---|---|---|---|---|
| G1 Story | after Phase A2 | Story director, Contest judge, Target user | brief.md, proof map, rules | retell test passes; every logline claim is provable |
| G2 Script and shots | after Phase D (+ Veo prompts) | Story director, Skeptical engineer, Veo director | narration.mjs, storyboard, VEO_PROMPTS.md, watermark plan | no feature-tour smell; every claim has proof; prompts consistent; cover planned for every Veo shot |
| G3 Rough cut | after the first full render | Editor (pacing), Accessibility reviewer, Contest judge | contact sheet, timeline.json, SRT, audio-qa report | holds of 2 s or more on key frames; no reading-speed warnings; no dead space; story reads in the mute cut |
| G4 Final | before deliverables | Compliance reviewer, Fresh-eyes viewer | final contact sheet, SRT, REPORT draft, grep results, veo-manifest | rules met, under the limit, no secrets or vendor mentions, disclosure present on every Veo frame, retell test passes |

New helper: `templates/contact-sheet.mjs`. It renders one frame per narration line, plus the start, middle and end of each Veo scene, into a labelled grid PNG, so reviewers can "watch" the video. Reviewers can't hear audio: the report always says so, and asks the user to listen once.

## 7. Decisions for the user

1. **Veo access route:** Gemini app, Flow or the Vertex AI API. This affects resolution (1080p/4K availability) and whether the watermark appears at all.
2. **Disclosure wording** for the corner chip: "Dramatization · AI-generated" is the proposal.
3. **Veo audio:** drop it (default) or keep a quiet ambience bed.
4. **Reviewers:** always run all four gates (proposed), or only G1 and G4 for small videos.

## 8. Implementation order

| Step | Deliverable | Checks |
|---|---|---|
| M1 | Phase A2 Story, `references/storytelling.md`, `templates/story/brief.md`, Phase D rewritten around the brief | validate; dry-read by a subagent against an existing README |
| M2 | `references/panels.md` (panel + reviewer personas, forms, gates) wired into the phases; `contact-sheet.mjs` | contact sheet rendered from the scratch test video |
| M3 | `kind: "veo"` in narration, `veo-prompts.mjs`, `scenes/veo.mjs` (normalize, placeholder, chip overlay, corner crops), VeoCap caption style, `references/veo.md` | test with a generated 720p 24 fps clip with a fake corner mark: upscale, fps, trim, cover covers the mark, captions don't overlap, placeholder path, QA failure while a placeholder remains |
| M4 | Evals for story, Veo and reviewer flows; README, CHANGELOG, version 1.2.0 | validate; full assemble of the scratch project |

Each milestone is committed on `main` separately.

## 9. Risks

| Risk | Mitigation |
|---|---|
| Veo footage reads as a claim about the product | Never show UI in Veo shots; disclosure chip on every Veo frame; narration over Veo describes the person, not the product's results |
| Watermark size or position differs by route or version | Measured per clip from corner crops, not assumed |
| 24 to 30 fps judder on pans | Prompt for slow or locked camera moves; frame repeat, not interpolation |
| Characters drift between clips | Character bible pasted verbatim, reference images, same seed for retakes |
| Reviewer loops never end | Fixed forms, blocking only on four categories, 2 rounds per gate |
| Agent without subagents anchors on its own ideas | Write each persona before reading the others; score in a separate step |
