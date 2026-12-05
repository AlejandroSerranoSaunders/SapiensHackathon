# Visual template catalog

This catalog is a menu for matching a visual form to the question a listener is trying to answer. It complements the [PRD](PRD.md), which calls for a renderer contract that can handle different visual types.

## Template is not sourcing

An **artifact template** defines the visual structure and its interactions: for example, a map with selectable layers or a timeline with expandable events. **Data sourcing** supplies and verifies the places, dates, claims, images, and other content placed into that structure. A template does not make its contents true. Attach provenance to factual claims and sourced media; label generated illustrations as illustrative. If suitable data or sources are unavailable, choose a different template or show the limitation instead of filling gaps with guesses.

Examples below span possible podcast subjects. San Francisco examples are limited to people, events, and themes explicitly mentioned in `podcasts/san_francisco_rebuild_demo.vtt`; they are ideas for possible visuals, not claims that the demo currently contains these artifacts.

## Current renderer coverage

The player renders biography and regional-map components, plus six layouts for
episode preparation: a timeline with a playhead, an SVG relationship diagram,
a split comparison, a connected process flow, an evidence board, and a sourced
photo with passage annotations. Preparation considers the eligible layouts for
each moment and favors a varied sequence. Photos depend on a suitable Commons
result. The San Francisco VTT has authored biography, map, timeline,
comparison, and concept-map through the Abe Ruef profile, annexation map, 1911
cultural-revival timeline, two-purpose exposition comparison, 1906–1915 recovery
timeline, and fairground lifecycle concept map. Other entries in this catalog
are candidates; each needs its own data contract, renderer, and evidence rules
before it can be emitted safely.

## Where and how did it happen?

| Visual type | Example concept or episode topic | Suggested interaction |
| --- | --- | --- |
| Geographic map | A campaign, migration, expedition, or (VTT-grounded) the city rebuilding after the 1906 earthquake | Pan and zoom; select a place to reveal its transcript passage and source details |
| Route map | A journey, supply route, or evacuation discussed in an episode | Scrub a route reveal; select a stop to jump to its mention |
| Layered map | How a city or region changes across eras; only add layers when sourced | Toggle layers and compare their legend and dates |
| Place locator | A rapid succession of unfamiliar locations in a travel or history episode | Select a label for pronunciation, context, and the related passage |
| Scale / nested-location diagram | How a neighborhood fits in a city, region, or country | Zoom between levels; keep a breadcrumb to return |

## When did it happen, and what changed?

| Visual type | Example concept or episode topic | Suggested interaction |
| --- | --- | --- |
| Timeline | A trial sequence (the VTT mentions the Graff trials and a June 1907 verdict) | Scrub or select an event to seek to its discussion |
| Parallel timelines | Reconstruction decisions alongside an investigation, where dated evidence supports both tracks | Toggle tracks; select a point to hear the passage |
| Before / after comparison | A documented change in a city, technology, or policy | Drag a comparison slider or switch views; disclose image dates and sources |
| Process stages | A documented sequence such as investigation, trial, and sentencing mentioned in the VTT | Step through stages; reveal a short explanation and its source |
| Change-over-time chart | A measurable trend in a science, business, or history episode | Adjust the time window; inspect a data point and its source |

## Who was involved, and how were they connected?

| Visual type | Example concept or episode topic | Suggested interaction |
| --- | --- | --- |
| Character / entity cards | People named in a biography or (VTT-grounded) the investigation: Phelan, Spreckels, Older, Heine, Schmitz, Taylor, and Ruef | Select a card for the relevant passage and sourced details |
| Relationship network | Alliances, institutions, or roles discussed in an episode | Highlight one person or group and inspect only evidenced links |
| Organization chart | A government, company, team, or court structure when roles are established | Expand levels; select a role to hear its explanation |
| Stakeholder map | Groups affected by a policy or event; the VTT mentions refugees waiting in bread lines and architects dealing with blueprints and eminent domain | Select a group to see the passage describing it; avoid implying unsupported relationships |
| Argument map | Competing claims in a debate or interview | Select a claim to hear its support and counterpoint; distinguish speaker claims from verified facts |

## How does it work, and why?

| Visual type | Example concept or episode topic | Suggested interaction |
| --- | --- | --- |
| Flowchart | A workflow, legal procedure, or decision sequence | Follow a path; select a step for its passage and explanation |
| Causal diagram | Proposed causes and effects, such as the VTT's account connecting skimmed rebuilding contracts to difficulty rebuilding | Expand a link to see its supporting passage and mark inference clearly |
| System diagram | Feedback loops in climate, economics, infrastructure, or institutions | Toggle one component or connection at a time |
| Sankey / resource flow | Money, energy, materials, or people moving between stages when quantities are available | Hover or select a flow for amount, unit, period, and source |
| Cross-section / labeled schematic | How a machine, building, body, or natural system is arranged | Select a component for a concise explanation; zoom for detail |
| Branching decision tree | A policy choice, diagnostic path, or alternate scenario | Choose a branch to explore consequences; label hypothetical branches |

## What evidence, quantity, or comparison supports the point?

| Visual type | Example concept or episode topic | Suggested interaction |
| --- | --- | --- |
| Bar or dot comparison | Comparing quantities, outcomes, or categories named in an episode | Select a mark to hear context and inspect the underlying source |
| Line chart | A measured trend over time | Scrub the time axis; show units, dates, and source on selection |
| Small multiples | Comparing the same measure across places, groups, or periods | Select a panel to focus it; use a shared scale where valid |
| Evidence board | Documents, photographs, or quotations discussed in an investigative or archival episode | Open an item with attribution and a link to the relevant passage |
| Quote / claim cards | Distinct claims made by speakers or historical sources | Select a card to hear it in context and inspect attribution |

## What does it look or sound like?

| Visual type | Example concept or episode topic | Suggested interaction |
| --- | --- | --- |
| Sourced image with annotations | A person, artifact, place, or document referenced in an episode | Select an annotation for context; reveal creator, date, and rights information |
| Generated illustrative scene | An inaccessible past setting or abstract concept that needs atmosphere, not evidentiary detail | Keep a persistent “AI-generated illustration” label; offer a short prompt-based variation |
| Labeled image gallery | Several objects, species, artworks, or locations introduced in an episode | Swipe or select an item; sync each item to its mention |
| Sound-to-visual waveform / spectrogram | An episode explaining a sound, music, or audio phenomenon | Scrub or select a feature to replay that region and show an explanation |

## Choosing and combining templates

- Start with the listener's question and the available evidence, then choose the smallest useful visual. A transcript mention can support a topic cue, but it does not supply missing measurements, coordinates, historical imagery, or causal proof.
- Keep the artifact data-driven and renderer-specific: a map needs sourced features and coordinates; a chart needs values, units, and time basis; a relationship graph needs evidenced edges. Missing fields should not be silently invented.
- Combine forms only when the listener benefits. For example, a timeline can link to a map or a character card; each component should retain its own source details and accessible description.
- Provide a useful fallback when a form cannot be supported: a sourced text card, a transcript highlight, or no visual is better than a fabricated artifact.
- Make interaction optional during playback. Keep the audio primary, synchronize selection with the transcript, and pause only when the listener deliberately explores, as described in the PRD.
