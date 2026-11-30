# Changelog

## 1.1.0 (unreleased)

- Voices on every OS: `--tts windows|say|espeak|piper|command` (default follows the OS, no download). Non-Windows engines are trimmed, paced with `--rate` and converted to 48 kHz WAV through ffmpeg-static. Kokoro and edge-tts work through `--tts command`.
- Word-timed captions: optional `--karaoke` highlight; `align-words.mjs` turns WhisperX output into `words.json`, used automatically when present; estimated timing stays the fallback.
- Larger overlay cursor (about twice real size) with a click tap.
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
