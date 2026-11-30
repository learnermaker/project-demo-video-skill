# Reference run and command cheat-sheet

## Reference run (so you can sanity-check your numbers)

Project: an MCP server plus a simulated assistant UI. Scenes and lengths (seconds): hook 12.5, boot 5.4, sim 60, inspector 17-22, auth 11, code 15.5, architecture 9, cloud stack 11, honesty 12, close 12.7; total 168-172. Frames per scene 20-1600. Narration 28 lines, 2,100 characters. Full render about 7 minutes on a laptop; final encode with `-preset slow` takes about 2 minutes per cut.

## Command cheat-sheet

```bash
# workspace
robocopy <repo> <scratch>\<copy> /E /XD node_modules .git cdk.out test-results   # Windows
cd <scratch>\<copy> && npm ci
# run the app and look (dry run)
npm run demo            # or the README command, default port
# build the video
node video/final.mjs --rate 2
# check the result (plain `ffmpeg` is usually not installed: use the bundled binary,
# node -e "import('ffmpeg-static').then(m=>console.log(m.default))" prints its path; call it instead of `ffmpeg`)
ffmpeg -i out.mp4                                        # duration, streams
ffmpeg -ss 45.2 -i out.mp4 -frames:v 1 frame.png         # one frame
ffmpeg -i out.mp4 -af volumedetect -f null -             # loudness
# project checks (in the copy)
npm run verify && npm test
```
