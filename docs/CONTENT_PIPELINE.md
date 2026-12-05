# Adding a podcast and mapping its content

The Studio turns an audio file + a timestamped WebVTT transcript into readable
transcript chunks, then maps characters, images, and maps onto those chunks.
Everything runs locally; no files leave the machine.

```
content/    <id>.content.json   source-of-truth metadata (people, images, maps)
            <id>.episode.json   generated chunks + mappings (what the apps read)
            <id>.toc.json       table of contents, defined as chunk ranges
podcasts/   <id>.mp3            audio for playback
            <id>.vtt            timestamped transcript
scripts/    ingest_podcast.py   builds <id>.episode.json from the three inputs
            build_toc.py        fills timings into <id>.toc.json, patches the episode
            serve.sh            local static server
studio/     index.html          review/edit mappings in the browser
```

## 0. Get a transcript (if you don't have a VTT)

The pipeline starts from an `.mp3` plus a `.vtt`. If you only have audio,
transcribe it locally with whisper.cpp — no API key, roughly 15–20× realtime on
Apple silicon:

```sh
ffmpeg -i source.m4a -ac 1 -ar 16000 /tmp/episode.wav
whisper-cli -m ~/.cache/whisper.cpp/ggml-large-v3-turbo.bin \
  -f /tmp/episode.wav -l en -t 8 -sow -ml 70 -oj -ovtt -of /tmp/episode
```

`-ovtt` writes a usable transcript directly. `-oj` writes word-level offsets if
you want to rebuild the cues yourself — worth it when you care about caption
line length (two lines of ≤42 characters, ≤7 s per cue, split on sentences).

Convert `.m4a` to WAV first; `whisper-cli` is unreliable on compressed input.
Leave misheard words in the audio and record them under `asr_corrections`
instead of editing the transcript by hand.

## 1. Add the files

Put the episode audio and its transcript in `podcasts/`, for example:

```
podcasts/my_episode.mp3
podcasts/my_episode.vtt
```

The `.vtt` must be aligned to the exact audio file and start at `00:00:00.000`.
Word-level timing is not required; sentence-sized cues are ideal.

## 2. Describe the content

Create `content/my_episode.content.json`. Only `episode` is required; the three
entity arrays can be empty at first.

```json
{
  "episode": {
    "id": "my_episode",
    "title": "My episode",
    "duration_sec": 1234.5,
    "audio": { "mp3": "podcasts/my_episode.mp3" },
    "transcript": { "vtt": "podcasts/my_episode.vtt" },
    "summary": "One sentence about the episode.",
    "asr_corrections": [
      { "heard": "Abe Roof", "actual": "Abraham 'Abe' Ruef" }
    ]
  },
  "characters": [
    {
      "id": "abe-ruef",
      "name": "Abraham 'Abe' Ruef",
      "role": "Political boss",
      "era": "1864–1936",
      "bio": "…",
      "why_here": "…",
      "audio_ts_sec": 43.8,
      "image": {
        "page": "https://commons.wikimedia.org/wiki/File:…",
        "thumb": "https://upload.wikimedia.org/…/Abe_Ruef.jpg",
        "credit": "Unknown",
        "license": "Public domain"
      }
    }
  ],
  "images": [
    {
      "id": "cort-theatre",
      "title": "Cort Theatre, 64 Ellis Street",
      "caption": "…",
      "audio_ts_sec": 241.8,
      "image": { "page": "…", "thumb": "…", "credit": "…", "license": "…" }
    }
  ],
  "maps": [
    {
      "id": "ppie-1915",
      "title": "Panama-Pacific Exposition ground plan, 1915",
      "covers": "1915 · the victory lap",
      "what_it_shows": "…",
      "url": "https://…",
      "thumb": "https://…",
      "audio_ts_sec": 477.8
    }
  ]
}
```

Paths in `audio`, `transcript`, and `image` are relative to the repo root.

`asr_corrections` is optional but useful: the transcript may say “Abe Roof”
while the content says “Abe Ruef”. Adding the correction lets the matcher find
the misheard mention. You can also put extra search spellings in an entity's
`aliases` array.

## 3. Build the mapping

From the repo root:

```sh
python3 scripts/ingest_podcast.py content/my_episode.content.json
```

This writes `content/my_episode.episode.json` and prints a summary plus
warnings (missing files, timestamps outside the episode, entities that were not
mapped).

Each chunk is roughly 30 seconds long, snapped to sentence boundaries. An
entity is mapped to a chunk when either:

1. its `audio_ts_sec` falls inside that chunk (strongest signal), or
2. its name/title (or an alias / ASR correction) appears in the chunk text.

## 4. Review and correct

```sh
sh scripts/serve.sh          # http://127.0.0.1:8000/studio/
```

In Studio:

- Click a transcript chunk to jump there and pin it for editing.
- Click any card on the right to add/remove it from the selected chunk.
- Use **Map another item** to search all characters/images/maps.
- **Export mapping** downloads the corrected `*.episode.json`. Move it into
  `content/` (replacing the generated file) to keep the change.

The player follows the transcript while it plays. Pressing play releases the
pin so the highlight tracks the audio again.

Uploaded files work too: **Add podcast** accepts a local audio file, `.vtt`,
and optional content JSON and runs the same chunking/mapping in the browser.
That path is for quick checks — the Python build is what you commit.

## 5. Add a table of contents

Chunks are a flat grid; a TOC groups them into parts and sections without
inventing new timestamps.

```sh
python3 scripts/build_toc.py content/my_episode.toc.json
```

The input holds only titles, summaries and chunk ranges:

```json
{
  "episode_id": "my_episode",
  "parts": [
    {
      "id": "origins",
      "title": "Part I — Origins",
      "sections": [
        { "id": "genoa", "title": "Genoa", "summary": "…",
          "chunk_start": 0, "chunk_end": 1 }
      ]
    }
  ]
}
```

The script fills in `start_sec`, `end_sec`, `chunk_ids`, `cue_range` and the
cards whose `audio_ts_sec` falls inside each section, then patches a compact
`toc` block into `<id>.episode.json`.

Because a section is a range of chunk indices, sections tile the episode exactly
once and cannot drift from the cue timing. Edit titles in `<id>.toc.json`, not in
the generated output — re-running the script rewrites both files.

## Notes

- `.m4a` source audio is git-ignored. Ship the `.mp3` for browser playback.
- If the content JSON lists `.srt` / `.txt` files that don't exist, ingest warns
  but still builds. Remove those keys if you don't plan to add them.
- Re-running ingest overwrites the generated `.episode.json` but keeps its `toc`
  block. Manual edits made in Studio should be exported and committed if you
  want them preserved.
