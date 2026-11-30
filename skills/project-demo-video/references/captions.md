# Captions

Captions are the narration `text` itself, never a transcription. `final.mjs` writes `<name>.srt` and a burned-in 1080p ASS file from the same cues.

## Default: estimated timing

Each line is split at sentence ends (decimals like "2.0" protected) and at commas when over 82 characters. Each word's time is estimated from its length within the line's recorded span. This is close enough for sentence-level cues. Never describe it as word-level sync.

## Word-by-word highlight (`--karaoke`)

`node video/final.mjs --assemble-only --karaoke` highlights each word in the accent colour as it is spoken; the rest of the cue stays white. Use it for social or muted viewing; leave it off when it distracts from dense UI. It works with estimated timing, but looks right only with aligned timing (below).

## Aligned word timing (optional, local)

Forced alignment gives real word start and end times. [WhisperX](https://github.com/m-bain/whisperX) (about 26k GitHub stars) runs locally but needs Python and downloads a model, so ask the user before installing it.

```bash
whisperx video/out/tts/*.wav --language en --output_format json --output_dir video/out/align
node video/align-words.mjs video/out/align video/out/tts/
node video/final.mjs --assemble-only --karaoke
```

`align-words.mjs` writes `<tts-dir>/words.json`. `final.mjs` uses it automatically when present:

- same word count as the caption line: each word gets its aligned time;
- different count (speech hints spell out "MCP" as "M C P"): the line's real start and end are kept and the words inside are estimated; a warning names the line;
- missing line: estimated as before.

The caption text is never changed to match what the aligner heard.

## Layout rules

- Keep the bottom 100 px free of UI you need to show; captions sit there. Real app footage must not be covered.
- ASS with `PlayResX: 1920, PlayResY: 1080`, font size 36. Never burn an SRT with `force_style` (text comes out about four times too big).
