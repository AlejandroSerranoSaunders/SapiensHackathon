# Audio Companion

Audio Companion is a synchronized visual layer for long-form audio. The product app lives at the repository root. `exploratory-audio/` is a separate interaction prototype; `studio/` is a local review/edit view for podcast-to-content mappings. See [`docs/PRD.md`](docs/PRD.md) for the product brief.

## What is in the repo

| Path | What it is |
| --- | --- |
| Root app | Next.js product app for the listening room. |
| `exploratory-audio/` | Static listening prototype (illustrative Hannibal episode). |
| `studio/` | Local review/edit view for podcast-to-content mappings. |
| `content/` | Episode metadata (`*.content.json`) and generated mappings (`*.episode.json`). |
| `podcasts/` | Episode audio and timestamped transcripts. |
| `scripts/ingest_podcast.py` | Builds transcript chunks and maps characters/images/maps onto them. |
| `scripts/serve.sh` | Serves the static apps locally. |

## Run the product app

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Upload an MP3 to enter the listening room. A timestamped WebVTT transcript and episode metadata JSON are optional. Files are read locally in the browser for this UI build; there is no backend, transcript generation, visual generation, or AI agent connected yet. The canvas stays empty until real visual moments are supplied by that integration.

The optional metadata JSON accepts `title`, `creator`, `language`, and `chapters`. Each chapter has a numeric `start` time in seconds and a `title`.

## Run the static prototype and studio

```sh
python3 scripts/ingest_podcast.py content/san_francisco_rebuild_demo.content.json
python3 scripts/serve.sh
```

- Studio: <http://127.0.0.1:8000/studio/>
- Prototype: <http://127.0.0.1:8000/exploratory-audio/>

To add another podcast, follow [`docs/CONTENT_PIPELINE.md`](docs/CONTENT_PIPELINE.md).
