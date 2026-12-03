# How the pipeline works

Read this before you change `lib/recorder.mjs`, `lib/director.mjs`, `lib/overlay.mjs` or the assembly in `final.mjs`.

The optional `templates/audio-qa.mjs` script measures the final media audio stream using FFmpeg EBU R128 loudness analysis. It does not rewrite the file. See `docs/PRODUCTION_QUALITY.md` for optional speech-alignment and motion-renderer guidance.

**Recorder** (`lib/recorder.mjs`). Playwright's own `recordVideo` caps bitrate and blurs small text, so this uses Chromium screencast: JPEG frames (quality 92) are stamped when they arrive, written to disk and encoded at a constant 30 fps with libx264 crf 17. Static screens produce few frames; the last frame is held. Timestamps come from one clock (`performance.timeOrigin + performance.now()`), the same one the director uses. Recent Playwright releases add an `fps` option and an eased action cursor to `recordVideo` and `page.screencast`; they write VP9 WebM and have not been compared with this recorder, so keep this one unless a side-by-side frame check shows small text is just as sharp.

Frames are written to the scene's work folder as they arrive (no gigabytes in memory). `rec.pause()`/`rec.resume()` drop footage and stop the clock between them; `d.cut(fn)` wraps them around a slow wait, so the video jumps over it and narration timing stays right. The recorder collects page errors, console errors and HTTP 5xx responses during the take and prints them at `stop()`: a take with errors is a failed take.

**Director** (`lib/director.mjs`). Each narration line is a *segment*. `d.seg(id, actions, {tail})` records the start time, runs the on-screen actions, then holds until the line has finished playing plus `tail * 0.45` seconds (tails are trimmed globally to fit the limit). The marks (`id`, start, end, text) are saved to `video/out/<scene>.marks.json`. Because audio is later placed **at the recorded marks**, picture and voice cannot drift. Rule for a beat: do the action inside the segment and make sure the action finishes before the narration does; if the line is shorter than the action, split it into two lines (this is why one story beat became `sim9` and `sim10`).

Wait on the element that proves a step (`clickEl` waits up to 15 s for its target, `page.waitForSelector` for a result), never on fixed sleeps: a slower machine or a cold server otherwise records the wrong moment.

**Audio** (`final.mjs`). Each WAV is delayed to its global start with `adelay`, mixed with `amix=normalize=0` and padded with `apad=whole_dur=<total>` (without the pad, `-shortest` cuts the end of the video). The mix is then brought to about -16 LUFS with a measured gain and a peak limiter (true peak about -1.5 dBTP after AAC), re-measured up to three times because the limiter eats some gain. A limiter alone left TTS mixes near -20 LUFS with true peaks above 0 dBTP; one-pass `loudnorm` undershot by about 2 LU. The voiced cut copies this audio without encoding it a second time.

**Captions.** Cues are the narration text split at sentence ends (decimals such as "2.0" are protected) and at commas when over 82 characters. Word times come from `<tts-dir>/words.json` when present, otherwise they are estimated from length; `--karaoke` highlights the spoken word (see [captions.md](captions.md)). The `.srt` is shipped. Cues read faster than 20 characters per second print a warning. The burned-in version uses a generated **ASS file with `PlayResX: 1920, PlayResY: 1080`** and font size 36. Do not burn an SRT with `force_style`: libass scales it against a 288-pixel-high canvas and the text comes out about four times too big.

**Overlay** (`lib/overlay.mjs`), injected into the recorded app page only (the app itself is not edited):
- a 1920x1080 layout override (`SIM_CSS`);
- installed with `overlayEveryPage(ctx, { ticker, wire, css })` before `page.goto`, as an init script, so it is re-installed after every navigation, sign-in redirect or reload (the cursor keeps its last position); `css` is the app layout (`SIM_CSS`);
- the zoom never shows an empty edge (clamped to the page), edges take the page's own background, and the cursor rides along with every zoom so it stays on the same content; `labelTop` moves the step label;
- the page can still scroll programmatically: `scrollTo(page, sel)` resets the camera and smooth-scrolls the element to the middle; `clickEl` scrolls first when its target is off screen or under the caption band; the camera math accounts for the scroll offset;
- a visible cursor, drawn about twice real size so it reads at video scale, glides to each target, taps, and a ring shows the click; wait about 0.5 s for the glide before clicking, and wait for a camera move to finish before aiming (coordinates are measured on screen);
- a step label chip (top left) naming the beat in at most 12 words;
- a ticker strip showing the last real request (method, tool, status, ms, who): live proof on every beat;
  (only when `wire` names the app's request-log URL; without it there is no strip and no polling)
- a camera: `__focus(selector, {crop, maxZoom, dim})` is a CSS transform on `body`, so text re-renders crisp; `dim` fades everything else; `__reset()` returns to full view;
- transcript auto-scroll.

**Pages** (`pages/*.html`) are static cards driven by tiny APIs (`window.step(n)`, `window.T.type/out/mark`, `window.C.show`, `window.A.view/rows`), recorded the same way as the app.

**Code tour.** Excerpts are read from the real files at record time by regex on the first line, so line numbers are always correct. At most about 14-16 lines per screen (fonts 25 px, line height 38 px); long lines wrap; highlight lines with regexes. Never include a line that holds a secret.

**Wire log (optional, recommended).** If the project has a server, add a small `onWire` hook that records method, tool, status, ms, caller identity (never the token) and the JSON bodies, and serve it at `GET /api/wire`. The drawer and the ticker read it. This is the cheapest honest way to show "a real call happened".
