# project-demo-video: an Agent Skill that makes demo videos

[![validate](https://github.com/learnermaker/project-demo-video-skill/actions/workflows/validate.yml/badge.svg)](https://github.com/learnermaker/project-demo-video-skill/actions/workflows/validate.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![agent skill](https://img.shields.io/badge/Agent%20Skill-SKILL.md-37cdbe)

Give any coding agent this skill and it can produce a **narrated, captioned 1080p demo video of 3 minutes or less** for your project, hackathon entry or product. The video is built **as code** with Playwright and ffmpeg, so you can re-render it in minutes after any change.

Everything on screen is real: your app running, real command output replayed in a terminal, real source code excerpts, and diagrams. Nothing is a mock-up, and anything simulated is labelled as simulated.

Works with **Claude Code, Codex CLI, Cursor, Gemini CLI, GitHub Copilot, Windsurf and any agent that reads `SKILL.md` or `AGENTS.md`**.

> Extracted from a real hackathon submission. Example output: [the THREAD demo video](https://www.youtube.com/watch?v=SVKYPkIxvBg) (2:48, 1080p, voiced, captioned).

## What the agent will do

1. Read the contest rules, identify the audience and differentiators, and map every claim a judge must believe to a scene.
2. Plan a **story**: a protagonist, what's at stake, the demo as their journey. Virtual brainstorming panels propose options when needed, and virtual reviewers sign off at four gates (story, script, rough cut, final).
3. Work in a **copy** of your repo (never touching the original) and run the app the way a judge would.
4. Find and fix real bugs the video would expose, in the copy, and list them for you to copy back.
5. Write a narration script and a storyboard that fit the time limit.
6. Capture real proof output (official client or CLI, auth checks, boot output).
7. Only if you want it, add **AI story shots** with Gemini Omni Flash 1.2: you make them in Google Flow from a prompt pack (Google AI plan), or the agent generates them with your Gemini API key or Google Cloud project after showing you the cost; any Gemini watermark is covered by an on-screen "Dramatization · AI-generated" label.
8. Record every scene at 1920x1080 / 30 fps, with a visible cursor, zooms and a live "last request" strip.
9. Make speech (the OS built-in voice by default on Windows, macOS or Linux; local Piper/Kokoro or **ElevenLabs optional**), normalize loudness and burn in captions (optionally word-by-word).
10. Deliver two cuts (with voice, and captions-only), `.srt`, thumbnail, shot list, QA frames and a report.
11. Optionally measure integrated loudness, true peak and loudness range with the local EBU R128 audio QA script.

## Install

Pick one. All methods install the same folder: [`skills/project-demo-video/`](skills/project-demo-video/).

```bash
# Any agent (Vercel "skills" CLI): installs for the agents you choose
npx skills add learnermaker/project-demo-video-skill
```

```text
# Claude Code plugin marketplace
/plugin marketplace add learnermaker/project-demo-video-skill
/plugin install project-demo-video@demo-video-skills
```

```bash
# Manual copy (personal skills; use your agent's skills folder)
git clone https://github.com/learnermaker/project-demo-video-skill.git
cp -r project-demo-video-skill/skills/project-demo-video ~/.claude/skills/        # Claude Code
cp -r project-demo-video-skill/skills/project-demo-video ~/.codex/skills/         # Codex CLI
cp -r project-demo-video-skill/skills/project-demo-video <your-project>/.cursor/skills/   # Cursor (project)
```

No skills folder? Open your project with the agent and say: *"Read `skills/project-demo-video/SKILL.md` from https://github.com/learnermaker/project-demo-video-skill and follow it to make a demo video of this project."*

## Use it

Ask your agent, in plain words:

> Make a demo video (under 3 minutes) of this project for our hackathon submission. Use the project-demo-video skill. Work in a copy, don't change the repo.

Optional extras you can ask for: *"use ElevenLabs voice <id>"*, *"use a local Piper voice"*, *"word-by-word captions"*, *"captions only"*, *"also give me a thumbnail"*.

## Requirements

- Node.js 22 or newer.
- In the project copy: `@playwright/test` with Chromium, and `ffmpeg-static` (the skill explains how to add them without changing your repo's dependencies).
- Speech: the OS built-in voice by default (Windows `System.Speech`, macOS `say`, Linux `espeak-ng`). Optional local neural voices (Piper, Kokoro) or any CLI via `--tts command`; see `references/voices.md`. The optional audio QA script uses the existing `ffmpeg-static` dependency.
- ElevenLabs (optional): an account and API key. The free plan works with the built-in premade voices only (see `references/elevenlabs.md` in the skill).

## What is inside

```
skills/project-demo-video/
  SKILL.md                 the skill: rules, phases A-J with "done when" checks, story and review gates, QA checklist
  references/              opened on demand: pipeline, voices, captions, ElevenLabs, pitfalls, reference run
  evals/evals.json         test prompts for checking the skill with an agent
  templates/               a working pipeline to copy into the project
    final.mjs              orchestrator: speech, proofs, record all scenes, assemble both cuts
    audio-qa.mjs          optional EBU R128 loudness and true-peak measurement
    narration.mjs          the script (one line = one spoken line = one caption)
    lib/                   recorder (screencast), director (timing), overlay (cursor, camera), tts
    pages/                 title, terminal, code tour, architecture and closing cards
    scenes/                scene recorders (app, terminal, code, diagrams)
    proofs.mjs, proof-auth.mjs   capture real command output
    align-words.mjs        optional: forced-alignment output to word-timed captions
    ai-video-prompts.mjs   optional: prompt pack for AI story shots (Google Flow)
    ai-video-generate.mjs  optional: generate them via Gemini API key or gcloud (scenes/ai-video.mjs ingests the clips)
    contact-sheet.mjs      frame grid for the virtual review gates
    story/brief.md         story brief and review-gate log
    docs.mjs, thumbnail.mjs      narration.md, shotlist.md, thumbnail
    elevenlabs/            optional human-voice renderer
scripts/validate.mjs       checks the skill and manifests (also runs in CI)
.claude-plugin/            Claude Code plugin and marketplace manifests
AGENTS.md  llms.txt        guidance for agents and LLM crawlers
```

See [Production quality workflow](docs/PRODUCTION_QUALITY.md) for the audio QA gate, optional speech alignment and motion-renderer boundaries. The [HyperFrames evaluation](docs/HYPERFRAMES_EVALUATION.md) documents the optional renderer decision and its proof-of-concept gates.

## Design principles

- **Honest by construction.** Simulated parts are labelled; real output is replayed, never typed by hand.
- **Narration sets the pace.** Every spoken line is a segment; audio is placed at the moments the picture recorded, so voice and picture cannot drift.
- **Fail loudly.** The build refuses a video that is 3:00 or longer.
- **Safe by default.** Work on a copy, never print keys, free tier only, no deploys.
- **Weak-agent friendly.** Small steps, copy-paste templates, a pitfalls table from a real build.

## Contributing

Issues and pull requests are welcome, especially reports from macOS/Linux voice engines and new scene templates. See [CONTRIBUTING.md](CONTRIBUTING.md). Run `node scripts/validate.mjs` before you open a PR.

## License

[MIT](LICENSE)

<sub>Keywords: agent skill, SKILL.md, AGENTS.md, Claude Code skill, Codex skill, Cursor skill, demo video generator, hackathon submission video, Playwright screen recording, ffmpeg captions, text to speech, ElevenLabs, MCP server demo.</sub>
