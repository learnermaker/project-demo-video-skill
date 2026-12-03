# Storytelling

A demo that wins is a story about a person, not a tour of features. The viewer should care about someone's problem in the first 15 seconds, watch the product help them through it with proof on screen, and leave knowing why to believe it.

## The story brief

Fill `video/story/brief.md` (template: `templates/story/brief.md`) before writing narration. Every field must be concrete.

| Field | Question it answers |
|---|---|
| Logline | One sentence: who, what changes, how the product helps, what is at stake |
| Protagonist | A real kind of user with a name and a situation (not "the user") |
| World before | How they cope today, and why that hurts |
| Inciting change | The specific event that starts the story |
| Stakes | What goes wrong if nothing helps |
| Guide | The product's role: it helps the protagonist win; the protagonist stays the hero |
| Journey beats | The demo steps, each phrased as something the protagonist needs |
| Trust beat | Why a skeptic should believe it: real client, auth, code, architecture, honesty table |
| World after | What is different when the story ends |
| Call to action | One thing for the viewer to do: run it, star it, vote for it |
| Emotional curve | Three or four words, for example calm → worry → relief → confidence |

## Five acts for a demo of 3 minutes or less

| Act | Share | Purpose | Footage |
|---|---|---|---|
| 1. Hook | first 10-15 s | The problem as the protagonist feels it | AI story shot or an HTML card |
| 2. Turn | about 10 s | The product enters; the one command that starts it | Real terminal |
| 3. Journey | about 50% | The protagonist's steps = the demo beats, each with visible proof | Real app capture |
| 4. Trust | about 20% | Why it is real: official client, auth checks, code, diagram, real vs simulated | Real terminal, code, cards |
| 5. Resolution | last 10-15 s | World after + call to action | AI story shot (optional) + close card |

Shorter videos keep the acts and shrink them; never drop act 4 when the contest asks for proof of a technology.

## What judges reward (2025-2026 hackathon guidance)

- Judges often decide from the video alone and stop at the limit: the payoff must land before 2:50 ([Devpost rules example](https://web5.devpost.com/rules)).
- The first 30 seconds say what it is and for whom, and the real product is on screen within about 20 seconds; cut backstory first, never the proof ([judging notes](https://dev.to/kurbaitaev/what-judges-actually-score-notes-from-a-year-of-hackathon-judging-3p4l)).
- One memorable point, not a feature list; 3-5 features that visibly work, no slides ([Product Hunt](https://www.producthunt.com/stories/5-pro-tips-for-making-a-great-product-demo-video), [AI Tinkerers guide](https://aitinkerers.org/docs/public/video_production_guide.md?markdown=1)).
- The sponsor or required technology is shown working, prominently, not just named.
- Audio quality and readable text matter more than effects: a clear voice, captions for muted viewing, zooms on small UI ([Loom](https://www.atlassian.com/blog/loom/product-launch-video)).
- Polish does not rescue a demo that fails on screen; a clean real run does.

## Writing rules

- Every journey line says what the protagonist wants or gets ("Maya needs someone else to drive"), then the screen shows the product doing it. Name a feature only after showing what it did.
- One protagonist through the whole video. A second character only when the story needs a handoff.
- Concrete beats specifics: "Saturday 7:05, rain" beats "an unexpected event".
- Keep stakes honest: never invent users, numbers or outcomes the project cannot show.
- The close repeats the logline's promise in new words and ends on the call to action.

## Tests (run them at gate G1 and G2, see panels.md)

| Test | Pass when |
|---|---|
| Stranger retell | A reviewer who reads only the script retells it in three sentences and names the problem, the change and the outcome |
| Feature-tour smell | No three journey lines in a row start with "and then", "you can" or a feature name |
| Mute test | The captions-only cut tells the whole story |
| Proof on every promise | Each claim in the logline maps to a proof-map row and a scene |
| Want on every beat | Each journey line names a want or result of the protagonist |

## When the story is not obvious

Run the brainstorming panel in [panels.md](panels.md): five personas propose different stories, they are scored, and the best one fills the brief.
