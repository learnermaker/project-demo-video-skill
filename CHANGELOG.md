# Changelog

## 1.2.0 (unreleased)

- Storytelling: new Phase B2 with a story brief (`templates/story/brief.md`): protagonist, stakes, the product as guide, journey beats tied to the proof map, five acts, and tests (stranger retell, feature-tour smell, mute test). `references/storytelling.md`.
- Virtual brainstorming panels (P1 story concept, P2 hook and story shots, P3 close, P4 rescue) and review gates G1-G4 with fixed reviewer forms and a two-round limit. `references/panels.md`.
- Optional Veo story shots from the Gemini app: `kind: "veo"` scenes, `veo-prompts.mjs` writes `video/veo/PROMPTS.md`, `scenes/veo.mjs` ingests clips (1080p, 30 fps, audio dropped, fitted to narration), covers the bottom-right watermark with an opaque "Dramatization · AI-generated" chip, keeps captions clear of it, saves corner crops for checking, and builds with placeholder cards (marked NOT DELIVERABLE) until clips arrive. `references/veo.md`.
- Story shots follow the Gemini app's current model (Gemini Omni, 10-second clips; Veo 3.1 still via Flow and the API). Realism-first prompting: documentary camera language, motivated light, lived-in detail, real-time motion, subjects unaware of the camera, no "cinematic/8K" buzzwords, and a take-rejection checklist; light film grain added at ingest (`grain`, 0 = off).
- Story shots are made in Google Flow (Omni Flash 1.2) by default: `PROMPTS.md` gives Flow settings per shot, a reference-still prompt per person (Ingredients), a credit estimate for a Google AI Pro plan, 1080p upscale and Frames to Video for joins. Shots may run 4-15 s. Notes that Veo 3.1 Fast/Quality retire in Flow on 5 Dec 2026 and that the visible watermark stays on AI Pro in India.
- Removed an AI coding tool's name from template on-screen and narration text (AGENTS.md rule); `SKILL.md` description now in the third person (Anthropic authoring guidance).
- `contact-sheet.mjs`: labelled frame grid for the review gates, including start/middle/end of every Veo scene.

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
