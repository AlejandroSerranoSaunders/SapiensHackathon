# Audio Companion

Audio Companion is a synchronized visual layer for long-form audio. The product app lives at the repository root. `exploratory-audio/` is a separate interaction prototype; `studio/` is a local review/edit view for podcast-to-content mappings. See [`docs/PRD.md`](docs/PRD.md) for the product brief.

## What is in the repo

| Path | What it is |
| --- | --- |
| Root app | Next.js product app for the listening room. |
| `exploratory-audio/` | Static listening prototype (illustrative Hannibal episode). |
| `studio/` | Local review/edit view for podcast-to-content mappings. |
| `content/` | Episode metadata (`*.content.json`), generated mappings (`*.episode.json`), and tables of contents (`*.toc.json`). |
| `podcasts/` | Episode audio and timestamped transcripts. |
| `scripts/ingest_podcast.py` | Builds transcript chunks and maps characters/images/maps onto them. |
| `scripts/build_toc.py` | Groups those chunks into a hierarchical table of contents. |
| `scripts/serve.sh` | Serves the static apps locally. |

## How an episode is built

| Step | Tool | In → out |
| --- | --- | --- |
| Transcribe | `whisper-cli` (whisper.cpp, `ggml-large-v3-turbo`) | mp3 → word-level timestamps + `.vtt` |
| Chunk | `scripts/ingest_podcast.py` | `.vtt` → ~30 s chunks, entity links |
| TOC | `scripts/build_toc.py` | chunk ranges → parts / sections |
| Cards | Wikimedia Commons API | people, maps, images with `audio_ts_sec` |

Every step refers to the same chunk ids, so captions, TOC sections and highlight cards stay in sync. Transcription runs locally: no API key, no per-minute cost, nothing leaves the machine. Full instructions in [`docs/CONTENT_PIPELINE.md`](docs/CONTENT_PIPELINE.md).

## Run the product app

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Upload an MP3 to enter the listening room. A timestamped WebVTT transcript enables AI visual preparation and exploration; metadata JSON is optional. Playback audio stays in the browser. When an AI key is configured, the transcript is sent to the app's server route and then to the OpenAI Responses API to prepare structured visuals. Without a VTT file, the listener can explicitly choose to send the MP3 for timestamped transcription first. The app does not persist uploaded audio or need a database or separate backend service for this prototype.

To enable AI visuals, copy `.env.example` to `.env.local`, set `OPENAI_API_KEY`, and restart the dev server. `OPENAI_MODEL` can override the default model. Timestamped audio transcription currently uses `whisper-1` because the documented segment-timestamp option is supported by that model; OpenAI currently marks it for shutdown on February 26, 2027, so use a VTT sidecar or replace the transcription adapter before then. `OPENAI_TRANSCRIPTION_MODEL` can override it with a compatible model. Without a key, the player continues to show the authored San Francisco templates and displays an AI setup message. Preparing visuals and generating an exploration branch each make an API request.

The optional metadata JSON accepts `title`, `creator`, `language`, and `chapters`. Each chapter has a numeric `start` time in seconds and a `title`.

## Add an authored visual template

The product app renders visual moments from a small, typed registry. The current
registry and data contract live in
[`src/lib/visual-template-moments.ts`](src/lib/visual-template-moments.ts):
every moment has an `id`, `title`, `start`, `end`, a `templateId`, and
template-specific `data`. The `VisualMoment` union is the contract between the
moment builder and the renderer. The renderer dispatches each `templateId` in
[`src/components/visual-templates/visual-template-renderer.tsx`](src/components/visual-templates/visual-template-renderer.tsx).

To add a template:

1. Define the template's data shape and add a corresponding member to the
   `VisualMoment` union in `src/lib/visual-template-moments.ts`.
2. Add a React component under `src/components/visual-templates/`. It receives
   the typed moment, the current playback time, and an `onSelectTarget` callback.
   Keep progressive display tied to the moment's timestamps and make interactive
   targets inspectable and explorable.
3. Add a `case` for the new `templateId` in `VisualTemplateRenderer`.
4. Add or extend a moment builder. Match stable phrases in the parsed VTT cues,
   use cue start times for `start`, `end`, and data milestones, and return no
   moments when the required transcript evidence is absent. Wire the builder
   into `src/app/page.tsx` if it is for an additional episode.
5. If the AI may emit the new layout, add its guidance to
   `AI_SUPPORTED_VISUAL_LAYOUTS` in `src/lib/visual-template-moments.ts`, then
   update validation and the preparation/exploration instructions in
   `src/lib/ai-visuals.ts`.

The included biography and regional-map moments are manually authored HTML/SVG
templates with claims and timing anchored to the bundled San Francisco
transcript. Additional transcript-grounded examples use timeline, concept-map,
and comparison layouts for the 1911 cultural revival, 1906–1915 recovery arc,
1915 exposition, and fairground-to-Marina land use. The broader
[visual template catalog](docs/visual-template-catalog.md) lists other forms
that may fit future episodes; it is a design menu, not a claim that every type
is implemented. With AI configured, the player also prepares a timestamped
sequence of structured timelines, concept maps, comparisons, processes, or
evidence boards from the
transcript. Selecting an element pauses playback and shows its details;
**Explore this idea** creates a connected branch in the same canvas. **Return to
episode** restores the paused timestamp and resumes audio.
AI output is validated structured data rendered by app components, never markup
or code. Transcript-backed points show their evidence; points without transcript
evidence are marked as AI-generated explanations.

## Run the static prototype and studio

```sh
python3 scripts/ingest_podcast.py content/san_francisco_rebuild_demo.content.json
python3 scripts/serve.sh
```

- Studio: <http://127.0.0.1:8000/studio/>
- Prototype: <http://127.0.0.1:8000/exploratory-audio/>

To add another podcast, follow [`docs/CONTENT_PIPELINE.md`](docs/CONTENT_PIPELINE.md).

## Research chat

Open an episode and expand Research chat. Each question sends the episode title, current transcript cue, and recent conversation to the server. Set `OPENAI_API_KEY` in `.env.local`. `RESEARCH_MODEL` defaults to `gpt-4.1-mini`. Questions use OpenAI web search and may incur API charges.
