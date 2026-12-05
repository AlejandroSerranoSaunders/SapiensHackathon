# Fieldnotes: Audio, made visible

Two HTML/CSS/JavaScript surfaces for pairing an audio episode with a visual
story thread:

- `index.html` — the simulated Hannibal interaction study: route map, Alpine
  elevation profile, Cannae formation, prewritten cues and exploration answers.
- `episode.html` — the data-driven San Francisco demo: real `san_francisco_rebuild_demo.mp3`,
  its 179-cue transcript grouped into 18 chunks, and the characters, images, and
  maps mapped to each chunk.

## Run locally

From the repo root:

```sh
python3 scripts/serve.sh
```

- Listening demo: <http://127.0.0.1:8000/exploratory-audio/episode.html>
- Hannibal prototype: <http://127.0.0.1:8000/exploratory-audio/>
- Mapping studio: <http://127.0.0.1:8000/studio/>

Opening the files with `file://` will not work for `episode.html` because it
fetches the episode JSON and audio.

## Episode controls

- Play/pause, 15-second skips, timeline seeking, and speed control.
- The current transcript chunk is highlighted and the context stage shows what
  is available for that passage: people, images, and maps.
- Click a chip to open its card inline. Playback pauses; use the play button in
  the sticky player to continue.
- Click any transcript chunk to jump there. Context updates to that chunk.
- "Hear this moment" inside a card seeks to the entity's mapped timestamp.

## Reusable components

`components/context-components.js` and `components/context-components.css`
define `<context-stage>`, `<bio-card>`, and `<media-card>`. See
[`components/README.md`](components/README.md) for the API and usage.

The Hannibal prototype is an interaction study; its audio, visuals, and example
responses are simulated. The San Francisco demo uses the real episode audio and
transcript, but its mapped content is illustrative and needs source review
before publication.
