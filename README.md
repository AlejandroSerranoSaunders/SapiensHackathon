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

Open <http://localhost:3000>. Upload an MP3 to enter the listening room. A timestamped WebVTT transcript and episode metadata JSON are optional. Files are read locally in the browser for this UI build; there is no backend, transcript generation, visual generation, or AI agent connected yet. The included San Francisco examples are the exception: when their transcript cues are present, the app matches those cues to the authored visual moments described below.

The optional metadata JSON accepts `title`, `creator`, `language`, and `chapters`. Each chapter has a numeric `start` time in seconds and a `title`.

## Add an authored visual template

The product app renders visual moments from a small, typed registry. The current
registry and data contract live in
[`src/lib/visual-template-moments.ts`](src/lib/visual-template-moments.ts):
every moment has an `id`, `title`, `start`, `end`, a `templateId`, and
template-specific `data`. The `VisualMoment` union is the contract between the
moment builder and the renderer. The renderer dispatches each `templateId` in
[`src/components/visual-template-renderer.tsx`](src/components/visual-template-renderer.tsx).

To add a template:

1. Define the template's data shape and add a corresponding member to the
   `VisualMoment` union in `src/lib/visual-template-moments.ts`.
2. Add a React component under `src/components/visual-templates/`. It receives
   the typed moment, the current playback time, and an `onSeek` callback. Keep
   progressive display tied to the moment's timestamps and make interactive
   targets seekable.
3. Add a `case` for the new `templateId` in `VisualTemplateRenderer`.
4. Add or extend a moment builder. Match stable phrases in the parsed VTT cues,
   use cue start times for `start`, `end`, and data milestones, and return no
   moments when the required transcript evidence is absent. Wire the builder
   into `src/app/page.tsx` if it is for an additional episode.

The included biography and regional-map moments are manually authored HTML/SVG
templates with claims and timing anchored to the bundled San Francisco
transcript. They are transcript-matched examples, not AI-generated visuals.
Prompt generation and a visual-generation service are not connected yet.

## Run the static prototype and studio

```sh
python3 scripts/ingest_podcast.py content/san_francisco_rebuild_demo.content.json
python3 scripts/serve.sh
```

- Studio: <http://127.0.0.1:8000/studio/>
- Prototype: <http://127.0.0.1:8000/exploratory-audio/>

To add another podcast, follow [`docs/CONTENT_PIPELINE.md`](docs/CONTENT_PIPELINE.md).
