---
name: project-demo-video
description: Produce a narrated, captioned 1080p demo video (3 minutes or less) for any software project, hackathon entry or product, as code, with Playwright and ffmpeg-static. Records the real running app, replays real terminal proof output, tours real source code, draws diagrams, adds a voice (the OS built-in voice by default on Windows, macOS or Linux; local neural voices such as Piper or Kokoro, or ElevenLabs, optional) and burns in captions, optionally word-by-word. Use whenever the user wants a demo, walkthrough, screencast, product tour, launch, pitch or hackathon submission video, wants an existing demo video redone, re-timed or re-voiced, or wants to prove on video that a project really works, even if they do not say "video" (for example "record the app for the judges").
license: MIT
compatibility: Needs Node.js 22+ with @playwright/test (Chromium) and ffmpeg-static in the project copy. The default voice uses what the OS ships (Windows System.Speech, macOS say, Linux espeak-ng). Piper, Kokoro, WhisperX and ElevenLabs are optional and never required.
metadata:
  version: "1.1.0"
  category: video-production
  tags: demo-video hackathon playwright ffmpeg captions text-to-speech
---

# project-demo-video

Build the demo video **as code** so it can be re-rendered in minutes after any change. Everything on screen is the real thing: the running app, the real command output, the real source files. Nothing is a mock-up.

This skill is written so a less capable coding agent can follow it step by step. Follow the phases in order. Each phase has a **Done when** line: do not move on until it is true. Copy files from `templates/` instead of writing them again.

Install: copy this whole folder (SKILL.md, `references/` and `templates/`) to the agent's skills folder, for example `~/.claude/skills/project-demo-video/`, or just point the agent at `SKILL.md`.

## What you produce

| Output | Notes |
|---|---|
| `<name>-voiced.mp4` | 1920x1080, 30 fps, H.264 + AAC, captions burned in, with voice |
| `<name>-captions-only.mp4` | same picture, silent audio track (the user may pick this or record their own voice) |
| `<name>.srt` | captions as a file, same text as the narration |
| `thumbnail.png` | 1280x720 |
| `narration.md`, `shotlist.md` | script with real timestamps; each scene with its source |
| `frames/` | the QA frames you actually looked at |
| `repo/` | changed or new project files, mirrored at their repo paths |
| `COPY_LIST.md`, `README-snippet.md`, `REPORT.md` | what to copy where, a "See it work" README section, what is done and what is risky |

## 0. Rules you must not break

1. **Read-only source.** Never write to, commit in or push from the user's real repos. Work in a copy (`robocopy`/`cp`, excluding `node_modules`, `.git`, build output), then `npm ci` there. Keep changes worth keeping under the output folder, mirroring repo paths, plus `COPY_LIST.md`. Another tool or person does the git work.
2. **Be honest on screen.** Anything simulated (a device, a connector, a payment, a model) is labelled as simulated in the video. Never imply hardware, deployments or users that do not exist. Copy the project's own "real vs simulated" table; if the README is wrong, say so in the report and do not repeat the claim.
3. **No secrets on screen or in files you ship:** tokens, API keys, `.env` contents, private keys, real emails. Dev tokens that the project documents (for example `Bearer dev-alice`) are fine. When you show code, pick line ranges that exclude secrets.
4. **No mention of the AI tool that wrote the code, or its vendor,** in frames, narration, captions or shipped docs, unless the user says otherwise. A runtime model id that is part of the product config may appear as a model name. Check with `grep -ri` before you finish.
5. **Respect the contest rules.** Read the length limit (usually "less than 3:00"; aim for 2:50) and the required-technology rule. The video must show the required technology really running, not only mention it.
6. **Free tier, no deploys, no purchases.** Do not deploy, create cloud resources or spend money. If a step needs a credential or a recording from the user, ask once, plainly, and continue with everything else.
7. **Ask the user only for** credentials, their own recordings, or a choice that is really theirs (for example which voice). Decide everything else yourself and say what you decided.

## 1. Prerequisites (check, do not assume)

```bash
node --version          # 22+ (24 recommended; .mjs files must be plain JavaScript, no TypeScript casts)
```
- In the project copy: `@playwright/test` (with Chromium installed) and `ffmpeg-static` must exist. Check: `node -e "import('@playwright/test').then(async m=>{const b=await m.chromium.launch();console.log(b.version());await b.close()})"` and `node -e "import('ffmpeg-static').then(m=>console.log(m.default))"`. If missing and the project forbids new dependencies, put them in a separate tools folder and point to it.
- Speech: the default engine follows the OS and needs no download: Windows `System.Speech` (built in), macOS `say` (built in), Linux `espeak-ng` (`apt install espeak-ng`). For a more natural local voice see [references/voices.md](references/voices.md).
- No `ffprobe` ships with ffmpeg-static: measure durations from WAV headers (`wavSeconds` in `templates/lib/tts.mjs`) and from the recorder's own timing.
- Windows shell notes: prefer the Write and Edit tools for any file that contains backslashes, regexes or `$`. Inline `python -c`/heredoc rewriting of JS silently corrupts escapes. Foreground `sleep` is blocked in some agents: wait with `until grep -q "done" log; do sleep 10; done`.

## 2. Phases

### Phase A: Requirements and proof map
Read the rules page, the README, the project's own docs and any storyline notes. Identify the audience, viewing context, one-sentence product promise and three strongest differentiators. Choose a visual direction that fits the product rather than applying effects indiscriminately. Write a table in your notes:

| Judge must be convinced that | Where the video proves it | Scene |
|---|---|---|
| the required technology is called in code | real call visible: request log, terminal, code excerpt | ... |
| the experience works | app running in a browser | ... |
| what is real vs simulated | the project's own table | ... |

**Done when** every row has a scene.

### Phase B: Workspace
1. Copy the repo into a scratch folder, then install: `npm ci`.
2. Copy `templates/` into the copy as `video/` (keep the structure: `video/lib`, `video/pages`, `video/scenes`, `video/final.mjs`, `video/narration.mjs`, ...). Add to `package.json` scripts: `"video:final": "node video/final.mjs"`. Add no dependencies.
3. Add `video/out/` to `.gitignore` in the copy.

### Phase C: Dry-run the real app and hunt bugs (do this before recording anything)
Start the app the way a judge would (`npm run demo` or the README command) on its documented default port, so every command shown on screen is literal. Drive it with a small Playwright script, take screenshots at 1920x1080 after every step of the story, and look at them. Check:
- sign-in, empty panels, red error banners, console errors;
- every state the story needs actually renders (the first run of the reference project showed a failed sign-in, an empty inbox and a missing key view, all hidden by an old draft video);
- text duplicated or cut off.

Fix real bugs **in the copy**, minimally, run the project's own checks (`npm run verify`, tests, typecheck) and record each fix for `COPY_LIST.md`. If the app has no way to show the wire traffic, add a small optional hook (a request log) rather than faking one. Make every run start from the same state: seed a throwaway data folder or fixture before recording and delete it afterwards (`lib/server.mjs` does this with a fresh `DATA_DIR`), never record against data the user cares about.
**Done when** the whole story runs clean twice in a row and the project's checks pass.

### Phase D: Storyboard and narration
1. Pick scenes. Reference story (about 2:50):

| Scene | Length | Shows |
|---|---|---|
| hook | 12 s | one change ripples through several commitments (animated card) |
| boot | 6 s | the one command that starts everything, real output |
| sim (the app) | 60 s | 8-10 beats; request log opened on 2 beats |
| proof terminal(s) | 17-30 s | official client or CLI against the same server; auth checks |
| code tour | 16 s | 3-4 real excerpts that prove the required technology |
| architecture, cloud stack, real vs simulated | 30 s | diagram, stack source, honesty table, open-source card |
| close | 12 s | tagline, repo links, build credits, "X is simulated" footer |

2. Write `video/narration.mjs`: `scenes = [{ id, title, segs: [{ id, text }] }]`. Every `seg` is one spoken line and one caption (`text` is shown verbatim). Rules: about 2.4 words per second; total spoken words 330-380; one idea per line; no more than about 12 words on any on-screen card; sentence case; no hype.
3. Add pronunciation hints in the `say` table for the speech engine only; never change the caption text. True initialisms are spaced capitals ("C L I", "A P I"); words said as words are respelled ("JSON" as "jay-son", "OAuth" as "oh-auth"); symbols become words ("Alexa+" as "Alexa plus"). Do not speak hashes, file extensions or version numbers unless the number itself is the proof (for example a protocol version); rephrase instead. Use commas and dashes for pauses, never ellipses or capitals.
4. A one-line command that triggers a feature is said verbatim and shown being typed: the command is the visible cause of the result.
**Done when** the narration reads as a story a stranger understands and every proof-map row is spoken or shown.

### Phase E: Adapt the templates
Edit only what is project-specific:

| File | Edit |
|---|---|
| `video/narration.mjs` | your scenes and lines |
| `video/scenes/sim.mjs` | your app's steps: what to type or click, selectors, the camera zooms (`lens(...)`, `zoomWire`) |
| `video/scenes/static.mjs` | terminal commands (`CMD`), `codeBlocks` (file + regex of the first line + line count + highlight regexes), hook/close page calls |
| `video/proofs.mjs`, `video/proof-auth.mjs` | the real commands that prove your claims; they print status codes and error names only |
| `video/pages/*.html` | text, colours, tiles, diagram boxes, table rows, links |
| `video/lib/overlay.mjs` | `SIM_CSS` selectors for your app's layout (see Layout rules), the ticker's data source; the ticker's honesty label is the `ticker` argument in `scenes/sim.mjs` |
| `video/final.mjs` | the `LIMIT` constant and scene order (order comes from `narration.mjs`) |
| `video/thumbnail.mjs`, `video/docs.mjs` | titles and the `SHOT` table |
| `video/audio-qa.mjs` | optional final audio loudness measurement |
| `video/align-words.mjs` | optional: converts forced-alignment output to word timings for captions |

Do not edit `lib/recorder.mjs`, `lib/director.mjs`, `lib/tts.*` unless something is broken; read [references/pipeline.md](references/pipeline.md) first if you must.

**Optional motion-renderer path:** use HyperFrames only for designed title cards, transitions and explanatory diagrams when the existing HTML cards are insufficient. It must never replace Playwright footage of the real app, terminal proof or source-code evidence. Keep it in a disposable sidecar workspace, pin its CLI version, use local assets, and export silent intermediate clips for the existing FFmpeg assembler. Do not add it to the user's app dependencies or make it a prerequisite. HyperFrames' local CLI requires system FFmpeg; the existing `ffmpeg-static` package may not satisfy that prerequisite. If the CLI doctor fails, skip this path rather than installing software or changing PATH without approval. Follow the renderer evaluation and proof-of-concept gates in `docs/HYPERFRAMES_EVALUATION.md` of the skill's repository (https://github.com/learnermaker/project-demo-video-skill). This path is optional and has not been validated on every platform.

### Phase F: Capture real proof output
`node video/proofs.mjs` starts a fresh server, runs the real commands (official inspector or client CLI, auth checks, install/boot output) and saves what they printed to `video/out/proofs.json`. The terminal scenes **replay this captured output** in an HTML terminal at a readable size. Rules: show the real command text (shorten only the package path); truncate very long output visibly (a dim "... N lines ..." line) and put "Recorded run" in the chip; never print tokens; pretty-print JSON and say so if you do.

### Phase G: Narration audio
Default (no account, no download): `node video/final.mjs --rate 2` makes one WAV per line with the OS built-in voice (`--tts windows|say|espeak`, chosen automatically) and measures each length. On Windows, rate 1 is about 150 s of speech for the reference script, rate 2 about 139 s, rate 3 is too fast; other engines use the same scale (each step is about 6% faster). Pick the slowest rate that keeps the whole video under the limit.
Optional natural voice: local and free with Piper or Kokoro (`--tts piper` or `--tts command`), or ElevenLabs with an account. See [references/voices.md](references/voices.md). Everything below works the same with any voice.

### Phase H: Record and assemble
```bash
node video/final.mjs --rate 2                   # everything: tts, proofs, record all scenes, assemble both cuts
node video/final.mjs --rate 2 --reuse-proofs    # skip re-running proofs
node video/final.mjs --scenes sim,close --reuse-tts --reuse-proofs   # re-record some scenes only
node video/final.mjs --assemble-only            # re-mux (captions, audio) without re-recording
node video/final.mjs --tts-dir video/out/tts-human --name my_video --single    # build from another audio folder
```
A full run takes 6-10 minutes; run it in the background and poll the log. The script **fails if the total is 180 s or more**. Aim for 170 s.
Important: if you change narration text or the voice, durations change, so **every** scene must be re-recorded (the marks come from the durations). Changing only visuals of one scene means `--scenes <id> --reuse-tts`.

### Phase I: QA (never skip, never trust the log)
1. Extract frames at the end of each narration line from the final MP4: `ffmpeg -ss <markEnd-0.3> -i final.mp4 -frames:v 1 frame.png` (the timeline is in `video/out/timeline.json`). With `--karaoke`, also check that the highlighted word matches the voice. View them. Check legibility at 1080p, empty space, clipped text, caption position and size, sync (the caption's event is on screen), no secret, no vendor mention, honesty labels present.
2. Run `node video/audio-qa.mjs <final-video.mp4>` to measure integrated loudness, true peak and loudness range with FFmpeg EBU R128. Review warnings and listen to the mix; the script measures only. `final.mjs` already normalizes the voice mix to about -16 LUFS and -1.5 dBTP, so warnings usually mean a voice file is clipped or nearly silent. Keep `volumedetect` as a quick peak/mean diagnostic if useful.
3. Duration under the limit in both cuts; both files have a video and an audio stream.
4. `grep -ril "<vendor words>" video/pages video/narration.mjs <output docs>` returns nothing except an allowed model id.
5. No leftovers from the reference project: `grep -rilE "THREAD|Alexa|Maya|Sam's|thread-core|dev-maya" video/ --include=*.mjs --include=*.html` returns nothing (unless your project really uses those words).
6. `final.mjs` printed no caption reading-speed warning (over 20 characters per second); if it did, shorten the line or slow the voice.
7. Run the project's checks again (`npm run verify`; e2e if the UI changed).
8. Fix and re-render until all pass.

### Phase J: Deliverables
Generate `narration.md` and `shotlist.md` with `node video/docs.mjs <outdir>` (real timestamps). Copy the MP4s, SRT, thumbnail (`node video/thumbnail.mjs <png>`), the QA frames, and the changed repo files (all differing files between the original and your copy, at their repo paths). Write `COPY_LIST.md` (bug fixes first, then new files, suggested commit messages, "run build and verify after copying"), `README-snippet.md` (run command, entry-point file:line, client file:line, skill file, video link placeholder) and `REPORT.md` (done, what the user must do, risks). Say plainly what you could not check (for example, you could not listen to the voice).

## 3. Layout and design rules

- Canvas 1920x1080. Keep the **bottom 100 px free** for captions. Fonts at least 25 px for code and terminal text, 30+ for card text.
- **No dead space.** If a screen is more than a quarter empty, enlarge, add a real element (ticker, second panel) or zoom. Re-check every screen at full size.
- One palette: dark background `#0b0f14`, one accent colour, red/green only for status. Cards at most about 12 words, sentence case.
- Hold each important frame at least 2 seconds. Zoom into the region that matters instead of showing 10 px text.
- Camera: zoom once per beat to a stable region (about 1.5-2x), hold steady through the action, then pull back; never follow the cursor. Aim the cursor only after the camera has settled.
- Long waits (a build, an AI call): never fake a fast result. Cut the wait out between segments, or, if you speed it up, show a chip that says so (for example "sped up 4x").
- Drawers/overlays that open on top of the UI start below the part of the UI you need visible.
- Chips label scenes ("Recorded run", "AWS CDK stack: synthesized, not deployed"); the footer of the closing card states what is simulated.
- Thumbnail: render with `page.setContent` and a base64 data-URL image (`file://` images are blocked from `about:blank`); use a frame without captions.

## 4. Time budget (reference numbers)

| Item | Seconds |
|---|---|
| Speech at Windows rate 2 | about 139 |
| Same script, a natural neural voice at 1.12x | about 142 |
| Total video | 168-172 |
| Limit | under 180 (aim 170) |

Levers, in order: shorten lines; reduce `tail` values; raise speech rate (not above +3 for Windows, 1.15x for neural); cut a scene's hold times; merge scenes. Never cut the proof scenes.

## 5. Quality bar (self-check before you report)

- [ ] Every claim in the proof map is visible or audible in a specific scene.
- [ ] The app was run from the documented command; shown commands are literal.
- [ ] Real vs simulated is stated on screen.
- [ ] No empty screens, no clipped text, captions legible and matching the voice.
- [ ] Audio loudness and true peak measured; any warnings reviewed and documented.
- [ ] Runtime under the limit in every cut; audio present in both cuts.
- [ ] No secrets, no vendor mentions, no real personal data.
- [ ] The project's own checks pass with your fixes applied in the copy.
- [ ] REPORT lists what you could not verify.

## 6. References (open only when needed)

| File | Open it when |
|---|---|
| [references/pipeline.md](references/pipeline.md) | you need to understand or change the recorder, director, audio mix, captions or overlay |
| [references/voices.md](references/voices.md) | the user wants a different or more natural voice, or you are not on Windows |
| [references/captions.md](references/captions.md) | the user wants word-by-word captions or more precise caption timing |
| [references/elevenlabs.md](references/elevenlabs.md) | the user asks for ElevenLabs specifically |
| [references/pitfalls.md](references/pitfalls.md) | something on the video looks wrong (symptom → cause → fix table) |
| [references/reference-run.md](references/reference-run.md) | you want to sanity-check numbers, or need the command cheat-sheet |
