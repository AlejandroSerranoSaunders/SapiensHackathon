# Context components

Three vanilla custom elements, no build step and no Shadow DOM:

| Element | Purpose |
| --- | --- |
| `<context-stage>` | Chips for the current transcript chunk plus one inline detail. |
| `<bio-card>` | Editorial biography for a character. |
| `<media-card>` | Image or map detail with caption. |

The stage renders in normal document flow. There are no drawers, popups, or
overlays: expanding an item grows the host column and the page stays scrollable.
The host page owns playback and decides what "open" means; the stage only emits
events.

## Load

```html
<link rel="stylesheet" href="components/context-components.css">
<script src="components/context-components.js"></script>
```

## Use

```html
<context-stage id="contextStage" heading="Explore this moment"></context-stage>
```

```js
const stage = document.getElementById('contextStage');

stage.setContext(
  { id: 'chunk-003', start_sec: 97, end_sec: 138 },
  [character, image, map] // entities from *.episode.json
);

stage.addEventListener('context-open', () => audio.pause());
```

### Events

| Event | `detail` | When |
| --- | --- | --- |
| `context-open` | `{ entity, chunk }` | A chip opens a card. |
| `context-close` | `{ entity, chunk }` | The close button is used. |


### Context stage API

| Member | Description |
| --- | --- |
| `items` | Array of character/image/map entities to show as chips. |
| `chunk` | `{ start_sec, end_sec }`; shown in the eyebrow. |
| `setContext(chunk, items)` | Set both and render once. |
| `open(id)` | Open an entity by id. |
| `close(silent)` | Close the detail; `silent` skips the event. |
| `heading` attribute | Overrides "Explore the context". |

### Standalone cards

The cards can be used without a stage:

```html
<bio-card id="bio"></bio-card>
<media-card id="media"></media-card>

<script>
  bio.entity = characterEntity;
  media.entity = mapEntity;
</script>
```

Each card also accepts a JSON `entity` attribute for declarative markup.

## Entity fields used

- All: `id`, `type` (`character` | `image` | `map`), `display` or `title`,
  `audio_ts_sec`, `image.thumb` (or `thumb`)
- Characters: `name`, `role`, `era`, `why_here`, `bio`
- Images: `title`, `caption`, `beat`
- Maps: `title`, `covers`, `what_it_shows`, `source`, `url`, `thumb`, `status`

The generated `*.episode.json` already includes these fields, so entities can
be passed straight from `chunk.entities.*` (resolve ids through
`entities.characters/images/maps`).

## Styling

All component styles are prefixed `ctx-` and consume CSS variables with
fallbacks (`--paper`, `--ink`, `--serif`, `--sans`, `--mono`), so an app can
theme them by setting those variables on an ancestor.
