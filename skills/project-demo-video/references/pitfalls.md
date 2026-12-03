# Pitfalls and fixes

Symptoms seen in real builds. Look here first when something on the video is wrong.

| Symptom | Cause and fix |
|---|---|
| Captions huge | burned an SRT with `force_style`; use the generated ASS with PlayRes 1920x1080 |
| Video ends 1 s early | audio shorter than video and `-shortest`; add `apad=whole_dur` |
| Terminal command still typing when the narration ends | typing too slow; type per animation frame (`per = round(cps/60)` characters) |
| Click lands in the wrong place | camera still moving; wait for the transition before measuring |
| Beat narrated before the result appears | action longer than the line; split into two lines or shorten the action |
| Caption cuts "2.0" into "2." and "0" | protect decimal points before sentence splitting |
| Text clipped at the right edge of a code block | use `pre-wrap` with `overflow-wrap:anywhere`, fewer lines |
| Blurry text | used `recordVideo`; use the screencast recorder |
| Browser sign-in shows a red banner | `fetch(..., {redirect:"manual"})` hides `Location` in browsers; follow the redirect and read the code from `res.url` |
| Panel empty although the server has data | UI reads a different response field than the API returns; fix the UI mapping |
| Python/sed edit corrupted a regex or a newline | use the Edit tool; never rewrite JS with shell one-liners on Windows |
| `.mjs` fails with "Unexpected token" | TypeScript syntax (`as`, `!`) in a plain JS file |
| `curl` fails "CRYPT_E_REVOCATION_OFFLINE" | add `--ssl-no-revoke` for a public file; extract archives with PowerShell `tar`, not Git Bash `tar` |
| Long command "moved to background" | normal; poll its log with an `until` loop instead of sleeping |
| Frame count tiny for static scenes | expected; frames are only produced when the screen changes |
| Narration changed but video looks out of sync | scenes were not re-recorded; re-run without `--reuse-tts` and without `--scenes` |
| `audio-qa.mjs` warns: about -20 LUFS, true peak above 0 dBTP | old templates used only a limiter; current `final.mjs` levels to about -16 LUFS. Re-run `--assemble-only`; if it still warns, a voice file is clipped or nearly silent |
| "ALEXA+" or "Maya" appears in your video | reference-project text left in a template; run the leftovers grep in Phase I and edit `ticker`, pages, `docs.mjs`, `thumbnail.mjs` |
| Caption reading-speed warning | line too long for its spoken time; shorten the text or lower `--rate` |
| `final.mjs` prints NOT DELIVERABLE | a AI shot is still a placeholder; save the clip as `video/ai-video/<shot id>.mp4` and re-record that scene |
| Part of the Gemini watermark shows next to the chip | the mark is outside the default box; measure it on `video/out/ai-corner-<shot>.png` and set `watermark` on the scene |
| AI video scene holds its last frame | footage shorter than the narration; add a shot or shorten the lines over it |
| Cursor, zoom or labels vanish after a click | the click navigated to a new page; install with `overlayEveryPage(ctx, ...)` before `page.goto`, not `page.evaluate(installOverlay)` |
| `clickEl: ... not found within 15000 ms` | wrong selector, the element is hidden, or the step before it failed; look at the last frame and the recorder's error list |
| Recording shows old data | a server from an earlier run still held the port; `startServer` now refuses a busy port: stop the old process |
| Dead air while the app thinks | wrap the wait in `d.cut(() => page.waitForSelector(result))` |
| `narration changed since these scenes were recorded` | durations changed after recording; re-record the named scenes with `--reuse-tts` |
| `recorder: N error(s) while recording` | an error toast or failed request may be in the take; look at the frames, fix the cause, record again |
| Music drowns the voice | lower `--music-lufs` (default -30) or pick a calmer track |
| Click lands next to the button | the layout shifted while the cursor glided; `clickEl` now re-measures and re-aims (up to 3 times); wait for the shifting element first if it still misses |
| Unstyled page (a bare login form) turns dark | old overlay forced a dark page background; the overlay now copies the page's own background |
| Step label covers the app's header or alert | pass `labelTop` to `overlayEveryPage` |
| The app's own bottom bar sits under the captions | move it up in `SIM_CSS` (keep the bottom 100 px free) |
| A take shows "already running" or leftover state | server-side state from an earlier try; record from a fresh `startServer` (new data folder) every time |
| Expected errors (the login page's own 401) flagged as failures | `startRecorder(page, dir, { ignore: /401/ })` |
