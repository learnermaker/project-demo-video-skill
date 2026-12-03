# Direction interview (grilling the user)

The creative choices are the user's; the facts are yours. Before writing the story, run a short interview in the style of Matt Pocock's `grilling` skill ([skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md), [write-up](https://aihero.dev/skills-grilling)): map the choices as a tree, ask every question whose prerequisites are settled in one round, give your recommended answer on each, and wait.

## Rules

1. **Facts first, yourself.** Read the README, the rules page and the code (Phase A) and look at the app running (Phase B first look) before asking anything. Never ask what you can find out: the length limit, the required technology, whether a sign-in exists, what the app can show.
2. **Rounds, not a quiz.** A round holds every open decision whose prerequisites are answered (the frontier). Ask the whole round, then stop and wait. Typically 2-3 rounds for a video. If the user asks for one question at a time, do that.
3. **A recommendation on every question**, worded so that "yes" accepts it, with a one-line reason grounded in what you found ("the rules say judges may not run the app, so the video must show the sign-in working").
4. **Directions are concrete.** When you offer story directions, write each as a one-line logline plus its opening shot, built from this project's real screens, never generic.
5. **Disagreement is the point.** If the user only says "agreed" to everything, ask the one question you are least sure of again, sharper.
6. **Record every decision** in `video/story/brief.md` under "Decisions" (question, answer, why). Later phases follow it; do not re-ask.
7. **Stop** when the frontier is empty and the user confirms the summary you play back in three lines. Then decide everything else yourself (rule 7 in SKILL.md).

## Round format

```
❓ **Q1 - Who is it for?** The rules page says judges score impact and technical depth and are not required to run the app.
➡ Judges of <contest>, watching on a laptop with sound off half the time; so captions on and the product on screen by 0:20. Yes?

---

❓ **Q2 - Which story?**
  A. "<protagonist> loses <thing> when <event>; <product> catches it in one tap" - opens on <real screen>
  B. "Race: the old way vs <product>, side by side" - opens on a split screen of both
  C. "Builder's proof: one command, three real calls, all shown" - opens on the terminal
➡ A: the judges' rubric weights impact, and A shows a person's problem solved on the real app. Yes?
```

## The decision tree for a demo video

Round 1 (no prerequisites):

| Question | Options | Default recommendation |
|---|---|---|
| Audience and where it is watched | contest judges / launch page / investors / internal | from the rules page or README |
| Story direction | 2-3 concrete directions from panel P1 (person-first, before/after race, builder's proof) | person-first unless the product has no human user |
| Voice | the user's own recording / ElevenLabs / local neural (Piper, Kokoro) / OS voice | a human or neural voice for the final cut; the OS voice is a draft |
| AI story shots | none / flow / api-key / gcloud (see ai-video.md) | none, unless act 1 needs a world the app cannot show |
| Length | the limit minus 10 s / a shorter cut too (60-90 s teaser) | limit minus 10 s; offer the teaser only if the launch channel needs it |

Round 2 (needs the story and the audience):

| Question | Options | Default recommendation |
|---|---|---|
| The 3-5 beats to record | from the proof map | the beats that prove the rubric's top criteria, the sponsor technology among them |
| Data on screen | seeded demo data / a real account the user signs in to | seeded throwaway data (Phase C); never real personal data |
| Slow calls (model, build) | cut out with `d.cut()` / show sped up with a chip / show in real time | cut, and say "cut for time" in the label if the wait is the point |
| Captions | plain / word-by-word (`--karaoke`) | plain for dense technical lines, karaoke for a short punchy cut |
| Music | none / a track the user supplies and has rights to (`--music`) | a quiet licensed bed under the voice if the user has one |
| Pace | calm (about 2.2 words/s) / brisk (about 2.6) | about 2.4 |

Round 3 (needs the beats):

| Question | Options | Default recommendation |
|---|---|---|
| What is simulated and how it is labelled | from the project's own real vs simulated table | label on screen and in the closing footer |
| Call to action | try the live app / run one command / star the repo / vote | the one link a judge can act on in 10 seconds |
| Anything the user must do | sign in on a deployed site, record their voice, generate clips in Flow | list each with the exact command or file name |

Credentials are never part of the interview: a deployed site that needs a password is signed in to by the user, or recorded locally with a throwaway test account (Phase C).
