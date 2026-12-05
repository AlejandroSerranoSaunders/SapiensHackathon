# Audio Companion — Product Requirements (Draft)

## Summary

Audio Companion adds a synchronized visual layer to long-form audio. As someone listens to a podcast, lecture, or audiobook, it surfaces relevant maps, diagrams, images, and short interactive explanations at the right moments. The audio remains the primary experience; visuals help listeners build and retain a mental model without requiring them to stop and search.

## Problem

Audio is convenient and expressive, but some ideas are difficult to understand from sound alone. A listener following Roman military campaigns, for example, may need to see geography, borders, and movement over time. Today they must imagine those details or interrupt listening to find them.

## Users and use cases

- Curious listeners who want to understand educational podcasts and audiobooks more deeply.
- Learners using lectures or recorded lessons who benefit from visual context.
- First use case: follow a history episode and see a map or timeline when places, events, and movements are discussed.

## Product goal

Help listeners understand and remember complex audio content by showing useful, trustworthy visual context synchronized to playback.

## Proposed experience

1. A listener adds an audio file or a supported episode link.
2. The system transcribes or imports a transcript and identifies meaningful topics and time ranges.
3. It prepares a sequence of visual moments: for example, a map, timeline, labeled image, or simple animated diagram, with links among related concepts.
4. During playback, a full-screen canvas automatically changes and evolves its visuals in step with the podcast's topics and pacing.
5. If the listener clicks a visual to explore it, playback pauses. The listener can describe what they want to know, and the system generates a deeper visual exploration connected to that moment. “Return to episode” resumes playback at the paused timestamp.
6. The listener can dismiss a visual or switch to transcript-only listening.

Visuals should clarify a point, not compete with the speaker. The system should distinguish sourced facts from generated explanations and show sources for factual imagery and claims.

## MVP scope

- A responsive web experience for desktop and mobile browsers, with a full-screen visual canvas as the primary listening view.
- Prototype with one history episode and a user-provided audio file.
- Accept one complete MP3 file as the MVP playback input. The original audio does not need to be edited or augmented with visuals.
- Accept an optional timestamped WebVTT transcript sidecar (`.vtt`). If no transcript is supplied, transcribe the audio and generate timestamps. A plain text transcript can help with names and wording but cannot synchronize visuals by itself.
- Generate a timestamped transcript and prepare a limited sequence of visual moments before playback so the canvas can evolve with the episode's pacing.
- Show one large focused visual at a time on a zoomable canvas, with related concepts nearby. Let the AI choose a layout suited to each visual (for example, geographic for a map, chronological for a timeline, or clustered for related concepts).
- Synchronize the canvas with playback using a highlighted current visual and a timeline marker.
- During normal playback, automatically move between or evolve visuals in sync with the current passage and topic; do not require interaction for the visual experience to progress.
- Let listeners click a visual element or related-concept link to start an intentional exploration. Pause audio immediately, accept a text description or question about what to explore, and generate a deeper visual branch connected to the current moment.
- Add generated exploration visuals to the canvas with a path back. “Return to episode” resumes at the paused timestamp. A listener may also prompt for a different visual type while exploring.
- Use a suitable mix of structured visuals, attributed web imagery, and clearly labeled generated illustrations. Keep the canvas clean and show explanation and source details only when requested.
- Keep basic audio controls and a transcript available, with a way to hide visuals and return to audio-only listening.

## Out of scope for the first version

- Replacing podcast apps or building a full audio catalog.
- Live, frame-by-frame generation while audio plays.
- Automatically producing a complete polished video.
- Broad support for every podcast platform, private feed, or DRM-protected source.
- Treating generated imagery as documentary evidence.

## Functional requirements

- Audio playback controls and a visible current timestamp.
- Timestamped transcript and visual moments that follow playback and seeking.
- A processing state for transcription and visual preparation, with useful failure messages.
- Each visual moment has a time range, a short explanation, a visual type, and provenance/source metadata where applicable.
- Listener controls to pan and zoom the canvas, click visual elements and related concepts to explore details, ask a typed question, return to the paused episode timestamp, hide visuals, and return to audio-only mode.
- During playback, advance or evolve visuals automatically in sync with the transcript's current topic and the episode's pacing. Indicate the audio's current moment with both a visual highlight and a timeline marker.
- Clicking a visual or related-concept link pauses playback and starts an interactive detour. Accept a listener prompt describing what to explore, then generate a deeper visual branch in the same canvas with a path back to the episode moment.
- The AI chooses the initial visual type. The listener can request a different visual type or treatment with a text prompt during an exploration.
- Visuals may combine structured diagrams/maps/timelines, attributed web imagery, and clearly labeled generated illustrations, chosen to fit the content. Keep the canvas clean; make explanations and source details available on request.
- Visual controls should fit the content (for example, map zoom/layers or timeline selection). An exploration prompt uses the current visual/topic and the transcript passage currently being discussed as context. The response primarily reorients or updates the canvas, with supporting text when useful.
- Related concepts are initially explored through clickable links on the current visual.
- Interactive exploration pauses audio. The canvas keeps the episode's current moment visible alongside the detour; generated answers join the canvas. A “Return to episode” action resumes playback from the paused timestamp.

## MVP audio input contract

**Required:** one complete, non-DRM audio file, preferably MP3 for a simple upload and broad browser playback. Use a normal podcast export (44.1 or 48 kHz; mono or stereo is fine). Clear speech matters more than lossless quality. Keep the file as one continuous episode with its first audible moment at timestamp 0; do not add silence, splice sections, or change the speed after making transcript timestamps. The app can create a smaller speech-processing copy behind the scenes, so the user does not need to provide a second audio format. MP3 is a practical web playback choice, though browser media support varies by format and codec. [MDN: Web audio codec guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_codecs)

**Strongly recommended when available:** a separate WebVTT transcript file with cues aligned to the exact audio file. Each cue needs a start time, end time, and spoken words; sentence- or thought-sized cues are enough for the MVP. Word-level timestamps are not required. Keep timestamps relative to the start of this audio file. WebVTT is designed to carry text or data aligned to media time. [W3C: WebVTT](https://www.w3.org/TR/webvtt1/)

Example sidecar:

```vtt
WEBVTT

00:00:00.000 --> 00:00:04.600
In 218 BCE, Hannibal began his campaign against Rome.

00:00:04.600 --> 00:00:10.200
His army crossed the Alps into northern Italy.
```

**If only an untimed transcript is available:** accept it as plain text for spelling and content context, but still transcribe or align it against the audio to create timestamps. Do not use untimed text alone to drive synchronized visuals.

**Optional episode metadata:** title, speaker or creator, language, and chapter markers. These can be supplied as a small metadata form or JSON file, but they are not prerequisites for the first prototype.

**Processing output:** normalize the transcript into timed segments (`start`, `end`, `text`, and optional speaker), then have the visual pipeline group those segments into visual moments with their own time ranges. The playback audio stays the source of truth; transcript or visual timing should never alter the audio itself.

## Quality requirements

- Playback remains usable while visuals load or fail.
- Automatically changing visuals follow meaningful topic boundaries and pacing rather than flickering with every sentence.
- Generated material is clearly labeled; factual claims and external assets link to their sources.
- Provide keyboard-accessible playback and readable captions/transcript. Respect reduced-motion preferences.
- Handle copyrighted audio and image sources carefully; only process audio the user is permitted to use, and use appropriately licensed or user-provided visual assets.

## Technical recommendation

**Start with a web app.** It is the fastest way to validate the core behavior, supports a shared audio-and-visual layout, and is easy to demo and distribute. A native mobile app can follow if listening behavior, background playback, or platform integrations become central. A browser extension could later add a companion layer to existing players, but it brings player compatibility and platform-policy complexity before the core value is proven.

**Suggested first stack:**

- **UI and playback:** Next.js + React + TypeScript. Use the browser's HTML audio element for playback and read its current time to synchronize the transcript and visual timeline. Add Web Audio only if later needs require audio analysis or processing. The browser audio element is the simpler playback primitive; Web Audio complements it for more involved processing. [MDN: Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Using_Web_Audio_API)
- **Backend:** a small API plus a background processing worker. Use TypeScript end-to-end for a small MVP, or Python for the worker if the team expects to use Python-based transcription, media, or vision tooling.
- **Data and files:** Postgres for episodes, transcript segments, visual moments, and source records; object storage for uploaded audio and generated assets. Supabase is a reasonable way to reduce setup for a prototype, but can be swapped for equivalent managed services.
- **AI pipeline:** transcribe audio with word- or segment-level timestamps; divide the transcript into coherent visual beats; produce structured scene briefs (time range, key entities, visual type, proposed caption, and sources); then render or retrieve the visual. Validate timestamps and attach provenance before the player displays results.
- **Visual generation:** prepare the base sequence asynchronously before playback so visuals can evolve without interrupting normal listening. Use deterministic templates for maps, timelines, and diagrams where possible; retrieve images only from sources with clear usage rights and preserve attribution. Use image generation for illustrative scenes, clearly labeled as generated, rather than as a substitute for evidence. Generate deeper branches on demand after a listener clicks to explore and playback is paused.

The scene brief should be a structured object rather than free-form agent output. An agent can propose scenes and sources, while ordinary application code validates timestamps, rights metadata, asset URLs, and schema before saving them. This makes the experience easier to inspect and correct.

## Engineering workstreams for a three-engineer MVP

The MVP can be implemented in parallel by assigning one engineer to each workstream below. The boundaries separate playback timing, transcript-aware visual generation, and the user-facing orchestration. The team should agree on the data contracts below before implementation so each workstream can use mocks while the others are in progress.

### 1. Playback and transcript

**Ownership:** audio input and playback state, transcript timing, and the current passage.

**High-level requirements:**

- Load the selected episode audio and expose play, pause, seek, current time, duration, and playback completion.
- Accept a timestamped WebVTT sidecar or provide a normalized timestamped transcript from the processing pipeline. Keep the audio clock as the source of truth.
- At any playback time, provide the active passage and its neighboring passages, with start time, end time, text, and optional speaker.
- Emit a consistent time or passage update when playback advances or the listener seeks. Support commands from the player integration to pause and resume at an exact timestamp.
- Keep playback usable if transcript or visual preparation is delayed or fails.

**Owned output:** a playback controller and normalized transcript interface. This workstream does not decide which visual should accompany a passage.

### 2. Transcript-to-visual engine

**Ownership:** interpret transcript passages and episode context, select an appropriate visual form, and produce renderable visual moments and exploration branches.

**High-level requirements:**

- Prepare an episode sequence by grouping transcript passages into coherent visual moments. Choose a form that suits the content, such as a map, timeline, comparison, labeled illustration, or tactical/causal diagram. The engine must not assume one artifact type or one hand-authored sequence per episode.
- For each visual moment, return a validated structured description with its time range, visual type, data/content, title or caption, accessible description, provenance, and any interactive targets.
- Provide renderer modules or a renderer contract so the player can display different visual types through a common interface. Renderers must receive structured, validated data rather than arbitrary executable markup.
- On an exploration request, use the current passage, current visual, episode context, and listener prompt to return a connected visual branch with a path back to its source moment.
- Attach source and rights metadata to factual claims and retrieved imagery. Clearly label generated illustrative material, and return a useful fallback when a visual cannot be prepared.
- Support asynchronous episode preparation before playback and on-demand branch generation while playback is paused.

**Owned output:** the visual-moment/branch schema, preparation and exploration operations, and visual renderers. This workstream does not control audio playback or own the player layout.

For a broader menu of candidate artifact templates and suggested interactions,
see the [visual template catalog](visual-template-catalog.md). The catalog is a
design backlog: each type still needs a compatible structured data contract,
renderer, and evidence/source requirements before the visual engine can emit it.

### 3. Player integration and exploration experience

**Ownership:** connect playback/transcript state to the visual engine and implement the shared listening and exploration flow.

**High-level requirements:**

- Request the episode's visual sequence and select the active visual moment using the current playback time. Update visuals at meaningful topic boundaries and keep the transcript, visual highlight, and timeline position aligned.
- Render visual moments through the visual engine's renderer contract, including loading, unavailable, and error states that do not block audio playback.
- When a listener activates a visual target, pause immediately and send the engine the target, current passage, current visual, timestamp, and prompt.
- Show the returned branch alongside a clear route back. “Return to episode” restores the exact paused timestamp and resumes playback.
- Present the basic player, timeline, chapter navigation, transcript, exploration prompt, branch path, source details, and visual/audio-only controls in a responsive and accessible interface.
- Keep the integration layer independent of any particular artifact type. It should handle a new renderer through the shared contract without requiring playback logic to change.

**Owned output:** the player shell, orchestration, and exploration UI. It consumes the playback/transcript interface and visual-engine operations; it does not implement transcription or decide visual content itself.

### Shared interface contracts

- **Playback to integration:** current time and duration, playback state, seek/pause/resume commands, and the active timed passage (including neighboring context when requested).
- **Integration to visual engine:** episode metadata, current passage and timestamp, preparation request or listener prompt, current visual context, and any activated target ID.
- **Visual engine to integration:** one or more visual moments with stable IDs, time ranges, visual type, renderer data, caption, accessible description, source/provenance metadata, and interactive target IDs. Exploration returns a branch linked to its originating moment.
- **Isolation for parallel work:** each workstream should be able to build and review against mock inputs and outputs that follow these contracts. Changes to the shared contracts require coordination; internal implementation and files should otherwise remain within the owning workstream.

## Success signals

- Listeners can explain or correctly recall key concepts better with the visual companion than with audio alone in a small usability study.
- Listeners complete more of an episode or return to continue it.
- Most generated visual moments are judged relevant and correctly timed by listeners.
- Low rate of reported misleading visuals or unusable sources.
- Time from adding an episode to a usable first playback is acceptable for the target experience.

## Key risks and questions

- **Timing:** transcript timestamps may not map cleanly to conceptual boundaries. Group multiple utterances into a stable visual beat and allow seeking/replay.
- **Trust:** AI may misidentify entities or invent context. Show sources, label generated content, and allow dismissal/correction.
- **Rights and access:** podcast links may be unavailable, protected, or restricted from processing. Begin with user-provided files and clearly supported sources.
- **Attention:** frequent or animated visuals can distract. Default to sparse, calm cards and let listeners control visual density.
- **First audience:** determine whether the initial wedge is history podcasts, education lectures, or another content category; this will shape which visual types matter most.

## Initial product decision

Prototype a web player for one history episode. During playback, evolve visuals automatically with the episode. Make clicks an intentional interruption that pauses playback and lets listeners prompt a deeper visual branch, with a clear path back to the paused moment. Test whether this combination helps listeners understand the episode and whether visuals appear at useful moments. Use that feedback to decide whether to invest next in richer animation, more source integrations, or a mobile listening experience.

## Deferred decisions

- Whether changing visual type replaces the current visual, keeps both, or previews an alternate.
- Whether the AI should ask a clarifying question when a visual prompt is ambiguous.
- The exact UI for source and explanation details.
- Whether to expand from the initial history use case into other content categories, more audio sources, or native mobile apps.
