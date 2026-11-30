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
