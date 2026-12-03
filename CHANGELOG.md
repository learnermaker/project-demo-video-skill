# Changelog

## 1.2.0 (unreleased)

- Order of work: full repo context first (Phase A), workspace and a first look at the running app (Phase B), then the direction interview (Phase B1), then the story.
- Direction interview (Phase B1, `references/directions.md`): the agent grills the user in rounds with a recommended answer per question (audience, story directions, voice, AI video, length, beats, data, slow calls, captions, music, pace, honesty, call to action) and records decisions in the brief.
- Capture hardening: `overlayEveryPage` re-installs the overlay after navigations; `clickEl` waits for its target and scrolls to it; `scrollTo`; scroll-aware camera; request strip only with `wire`; recorder writes frames to disk, supports `pause`/`resume` and `d.cut()` for slow calls, and reports page/console errors and HTTP 5xx seen during a take; static cards wait for web fonts.
- Tested on a real FastAPI app: `clickEl` re-aims after layout shifts, `selectEl` for form selects, zoom clamped to the page with the page's own background, cursor follows zooms, `labelTop`, instant label clear, `startRecorder({ ignore })` for expected errors.
- `lib/server.mjs`: `APP` config (start command, health URL, env), refuses a busy port, kills the whole process tree, fails fast if the app exits.
- `final.mjs`: refuses scenes recorded with other narration lengths; `APP_SCENES`; optional `--music` bed ducked under the voice.
- "What judges reward" in storytelling.md; new pitfalls rows; evals for the interview and deployed-app sign-ins.
- Storytelling: new Phase B2 with a story brief (`templates/story/brief.md`): protagonist, stakes, the product as guide, journey beats tied to the proof map, five acts, and tests (stranger retell, feature-tour smell, mute test). `references/storytelling.md`.
- Virtual brainstorming panels (P1 story concept, P2 hook and story shots, P3 close, P4 rescue) and review gates G1-G4 with fixed reviewer forms and a two-round limit. `references/panels.md`.
- Optional AI story shots (`kind: "ai-video"`), off by default: the user chooses none, flow (by hand in Google Flow), api-key (Gemini API) or gcloud (Google Cloud) in Phase B2. Only Gemini Omni Flash 1.2 (`gemini-omni-1.2-flash`); no Veo or retiring models. `ai-video-prompts.mjs` writes `video/ai-video/PROMPTS.md` (Flow settings, reference-still prompts, credit estimate); new `ai-video-generate.mjs` generates through the Interactions API with built-in fetch (dry run with estimate first, `--yes` after the user agrees, key read from the environment only, reference stills sent inline with an API key); `scenes/ai-video.mjs` ingests clips (1080p, 30 fps, audio dropped, light grain, fitted to narration), covers the watermark corner with an opaque "Dramatization · AI-generated" chip, keeps captions clear of it, saves corner crops, renders placeholders and makes `final.mjs` print NOT DELIVERABLE until every clip is in.
- Realism-first prompting for story shots: documentary camera language, motivated light, lived-in detail, real-time motion, a take-rejection checklist and 2-3 takes per shot in Flow.
- Removed an AI coding tool's name from template on-screen and narration text (AGENTS.md rule); `SKILL.md` description now in the third person (Anthropic authoring guidance).
- `contact-sheet.mjs`: labelled frame grid for the review gates, including start/middle/end of every AI video scene.

## 1.1.0

- Voices on every OS: `--tts windows|say|espeak|piper|command` (default follows the OS, no download). Non-Windows engines are trimmed, paced with `--rate` and converted to 48 kHz WAV through ffmpeg-static. Kokoro and edge-tts work through `--tts command`.
- Word-timed captions: optional `--karaoke` highlight; `align-words.mjs` turns WhisperX output into `words.json`, used automatically when present; estimated timing stays the fallback.
- Larger overlay cursor (about twice real size) with a click tap.
- Voice mix is levelled to about -16 LUFS with a measured gain and a peak limiter (true peak about -1.5 dBTP), re-measured up to three times. The old limiter-only mix measured about -20 LUFS with true peaks above 0 dBTP; tested at -16.5 LUFS / -1.5 dBTP with two voices. The voiced cut no longer re-encodes the audio a second time.
- Captions warn when a cue reads faster than 20 characters per second; the caption font follows the OS.
- Overlay: its own styles (cursor, ticker, label, camera origin) now live in `installOverlay`, so rewriting the app-specific `SIM_CSS` can no longer break them (found by a real Chromium recording); the ticker's honesty label is an argument (no reference-project text in `lib/`); the ticker hides until a request arrives; default camera zoom capped at 2x.
- Guidance from popular projects: pronunciation rules, verbatim commands as visible causes, fixture seeding, steady camera, labelled speed-ups, a leftovers grep in QA, Playwright screencast note.
- Validator checks relative Markdown links and JSON files inside the skill.
- Progressive disclosure: pipeline, pitfalls, ElevenLabs and the reference run moved from `SKILL.md` to `references/`; new `voices.md` and `captions.md`; broader trigger description; `evals/evals.json`.
- Document the HyperFrames evaluation, isolated-renderer architecture and proof-of-concept acceptance gates; no renderer dependency added.

- Add an optional local EBU R128 audio measurement script for integrated loudness, true peak and loudness range.
- Add creative-direction guidance and a production-quality workflow covering speech alignment, motion-renderer boundaries and local-first integration principles.
- Preserve the Playwright/FFmpeg baseline; no new runtime dependency is introduced.

## 1.0.0 (2026-10-23)

First public release, extracted from a real hackathon submission video.

- `project-demo-video` skill: rules, phases A to J with "done when" checks, pipeline explanation, pitfalls table, QA checklist.
- Templates: screencast recorder, narration-driven director, cursor/camera overlay, terminal replay, code tour, architecture pages, captions (SRT and 1080p ASS), two-cut assembly, thumbnail, docs generator.
- Optional ElevenLabs renderer with caching and free-plan notes.
- Claude Code plugin and marketplace manifests; validation script and CI.
