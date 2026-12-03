# Virtual panels and reviewers

Two tools, used at fixed points so they cost little and catch problems while changes are cheap:

- **Panels** generate options (diverge, score, converge). Used only where there is a real creative choice.
- **Reviewers** judge finished work at four gates and return a fixed form.

Both work best when each persona runs as **its own subagent** with only the inputs listed, so it is not anchored by the author's reasoning or by the other personas. If your agent cannot start subagents, write each persona's output in turn **without reading the others first**, and score in a separate step. Record every panel and gate result in `video/story/brief.md` (gate log) or `video/story/panel-<name>.md`.

## Personas

| Persona | Cares about | Typical question |
|---|---|---|
| Target user | Whether the problem is real and the fix fits a normal day | "Would I actually do this on a Saturday morning?" |
| Contest judge | The scoring criteria, required technology, originality, polish | "Where exactly do I see the required technology working?" |
| Story director | Protagonist, stakes, arc, emotional curve, the hook | "Why should I care in the first ten seconds?" |
| Skeptical engineer | Every claim is proven on screen; nothing faked | "Is that output real, or typed for the video?" |
| Visual designer | One memorable image, legibility, consistent look, AI shot continuity | "What frame will people remember?" |
| Editor | Pacing, holds, cuts, dead time, the time limit | "Where does attention drop?" |
| Accessibility reviewer | Captions, reading speed, contrast, text size, color-only signals | "Can someone watching muted on a phone follow it?" |
| Compliance reviewer | Contest rules, honesty labels, AI disclosure, secrets, vendor mentions | "Would this get disqualified or embarrass the team?" |
| Fresh-eyes viewer | Knows nothing about the project | "What was that about, in three sentences?" |

## Panels (only where needed)

| Panel | When | Personas | Each proposes | Output |
|---|---|---|---|---|
| P1 Story concept | Phase B1 (to offer story directions), when the README has no clear story, the user asks, or G1 fails twice | Target user, Contest judge, Story director, Skeptical engineer, Visual designer | logline, protagonist, inciting change, 3-5 journey beats, hook image, AI shots needed (if any) | the chosen concept fills `brief.md` |
| P2 Hook and story shots | Phase D2, when the video uses AI story shots or the hook card is weak | Story director, Visual designer, Target user | 2 hook openings (first 10 s) and the AI shot list with one-line prompts | shot list in `narration.mjs` |
| P3 Close and call to action | Phase D, when the ending is flat | Story director, Contest judge, Fresh-eyes viewer | closing line, tagline, call to action | close scene lines |
| P4 Rescue | Any gate fails its second round | the two personas who blocked, plus Story director | the smallest change that clears the blocking issues | revised script or plan |

Panel steps:
1. **Diverge.** Each persona writes one proposal independently, in the format above.
2. **Score** each proposal 1-5 on clarity, emotional pull, provability (can every claim be shown for real?), fit to rules and time, and production cost (AI shots, new scenes). Provability below 4 rules a proposal out.
3. **Converge.** Take the highest total; borrow at most one idea from the runner-up. Write why in two lines.
4. **Ask the user** only if two proposals tie, or the choice changes what the video claims.

## Review gates

Reviewers get only the inputs listed, never the author's notes. Each returns this form:

```text
Reviewer: <persona>   Gate: <G1-G4>   Round: <1 or 2>
Verdict: pass | revise
Issues (most important first, at most 3):
1. [blocking|minor] <what is wrong> — evidence: <line id, timestamp or frame> — suggested fix: <one line>
Retell (Fresh-eyes and Story director only): <three sentences>
```

**Blocking** is allowed only for: honesty (something fake or unlabelled, AI footage without disclosure), contest rules (time limit, required technology not shown), a broken story (retell test fails), or illegible proof. Everything else is minor: fix it if cheap, otherwise note it in REPORT.md. At most **two rounds** per gate; after that run panel P4 once, then record any remaining disagreement in REPORT.md and move on.

| Gate | When | Reviewers | Inputs | Pass when |
|---|---|---|---|---|
| G1 Story | end of Phase B2 | Story director, Contest judge, Target user | `brief.md`, proof map, contest rules | retell test passes; every logline claim has a proof-map row; stakes are honest |
| G2 Script and shots | end of Phase D (and D2) | Story director, Skeptical engineer, Visual designer | `narration.mjs`, storyboard, `video/ai-video/PROMPTS.md`, watermark plan | no feature-tour smell; want on every journey beat; each claim proven; AI shots show no product UI; cast text identical across prompts; every AI video scene has the disclosure chip |
| G3 Rough cut | after the first full render, before QA | Editor, Accessibility reviewer, Contest judge | contact sheet (`node video/contact-sheet.mjs`), `timeline.json`, `.srt`, audio QA report | key frames held 2 s or more; no reading-speed warnings; no dead or empty screens; the mute test passes; the required technology is visible |
| G4 Final | after Phase I QA, before deliverables | Compliance reviewer, Fresh-eyes viewer | final contact sheet, `.srt`, REPORT draft, grep results, `ai-video-manifest.json` | rules met; under the limit; no secrets or vendor mentions; no Veo placeholder; disclosure readable on every AI video frame; the retell matches the logline |

Reviewers cannot hear audio. Every gate report and REPORT.md must say so, and ask the user to listen once.
