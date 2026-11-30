# Voices

`lib/tts.mjs` makes one WAV per narration line and writes `durations.json`. Pick the engine with `--tts`; without it the OS built-in voice is used, so a video can always be finished with no account and no download.

| `--tts` | Voice quality | Needs | `--voice` | Text sent |
|---|---|---|---|---|
| `windows` (default on Windows) | robotic but clear | nothing | `Microsoft Zira`, `Microsoft David` | `spoken()` |
| `say` (default on macOS) | fair | nothing | `Samantha`, `Daniel` (`say -v '?'` lists them) | `spoken()` |
| `espeak` (default on Linux) | robotic | `espeak-ng` | `en-us`, `en-gb` | `spoken()` |
| `piper` | natural, local, fast on CPU | `piper` binary + a `.onnx` voice | path to the `.onnx` file | `spokenHuman()` |
| `command` | whatever the CLI makes | any local CLI | passed as `{voice}` | `spokenHuman()` |

All engines except `windows` go through ffmpeg: leading and trailing silence trimmed (the safe `areverse` way, never `stop_periods`), speed set by `--rate` with pitch kept (each step about 6%), 48 kHz mono WAV. `--rate` uses the Windows scale, so `--rate 2` means about the same pace everywhere.

Installing a voice engine is installing software: ask the user first and say what it is. If they decline, use the default engine.

## Piper (local neural, MIT, about 11k GitHub stars)

1. Get the `piper` binary for the OS from the Piper releases page, and one voice (`.onnx` plus its `.onnx.json`), for example `en_US-lessac-medium`.
2. `node video/final.mjs --tts piper --voice C:/voices/en_US-lessac-medium.onnx --rate 1`

The engine runs `piper --model <voice> --output_file <out>` with the text on stdin. Newer Piper packages (`pip install piper-tts`) may use different flags; if the call fails, use the `command` engine with the syntax that version's `--help` shows.

## Kokoro (local neural, Apache-2.0, about 10k GitHub stars)

Kokoro is a Python library, so wrap it in a small script **outside the user's repo** (for example in the tools folder), after `pip install kokoro soundfile`:

```python
# kokoro_line.py <text> <out.wav> [voice]
import sys, numpy as np, soundfile as sf
from kokoro import KPipeline
pipe = KPipeline(lang_code="a")  # "a" = American English
audio = [a for _, _, a in pipe(sys.argv[1], voice=sys.argv[3] if len(sys.argv) > 3 else "af_heart")]
sf.write(sys.argv[2], np.concatenate(audio), 24000)
```

`node video/final.mjs --tts command --tts-cmd "python C:/tools/kokoro_line.py {text} {out} {voice}" --voice af_heart`

## Any other CLI (`--tts command`)

The template is split on spaces **before** `{text}`, `{out}` and `{voice}` are filled in, so the narration stays one argument and no shell is involved. Paths in the template must not contain spaces. The CLI may write WAV or MP3 to `{out}`; ffmpeg reads either.

edge-tts is free and sounds natural, but it is an **online** service: the narration text is sent to Microsoft. Use it only if the user agrees. `--tts command --tts-cmd "edge-tts --voice en-US-AriaNeural --text {text} --write-media {out}"`

## ElevenLabs

Needs an account; see [elevenlabs.md](elevenlabs.md). It writes its own folder, used with `--tts-dir`.

## After changing the voice

Durations change, so every scene must be re-recorded: run without `--reuse-tts` and without `--scenes`. You cannot listen to the result: say so in the report and ask the user to listen once.
