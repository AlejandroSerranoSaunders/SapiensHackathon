# SapiensHackathon

Audio Companion: a synchronized visual layer for long-form audio. See
[`docs/PRD.md`](docs/PRD.md) for the product brief.

## What is in the repo

| Path | What it is |
| --- | --- |
| `exploratory-audio/` | Static listening prototype (illustrative Hannibal episode). |
| `studio/` | Local review/edit view for podcast-to-content mappings. |
| `content/` | Episode metadata (`*.content.json`) and generated mappings (`*.episode.json`). |
| `podcasts/` | Episode audio (`.mp3`) and timestamped transcripts (`.vtt`). |
| `scripts/ingest_podcast.py` | Builds transcript chunks and maps characters/images/maps onto them. |
| `scripts/serve.sh` | Serves the repo locally for both static apps. |

## Quick start

```sh
python3 scripts/ingest_podcast.py content/san_francisco_rebuild_demo.content.json
python3 scripts/serve.sh
```

- Studio: <http://127.0.0.1:8000/studio/>
- Prototype: <http://127.0.0.1:8000/exploratory-audio/>

To add another podcast, follow [`docs/CONTENT_PIPELINE.md`](docs/CONTENT_PIPELINE.md).
