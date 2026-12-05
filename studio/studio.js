/* Fieldnotes Studio — local podcast/transcript content mapper. */
(() => {
  const DEFAULT_EPISODE = '../content/san_francisco_rebuild_demo.episode.json';

  const GROUPS = [
    { key: 'characters', label: 'Characters', type: 'character' },
    { key: 'images', label: 'Images', type: 'image' },
    { key: 'maps', label: 'Maps', type: 'map' },
  ];
  const PLURAL = { character: 'characters', image: 'images', map: 'maps' };
  const TARGET_CHUNK_SEC = 30;
  const MAX_CHUNK_SEC = 50;
  const MIN_CHUNK_SEC = 8;
  const RATES = [1, 1.25, 1.5, 2, 0.75];

  const STOPWORDS = new Set([
    'the', 'a', 'an', 'and', 'of', 'at', 'in', 'on', 'for', 'to', 'from',
    'with', 'by', 'night', 'day', 'map', 'image', 'photo', 'postcard',
  ]);

  const state = {
    data: null,
    pinned: false,
    activeChunkId: null,
    rateIndex: 0,
    objectUrl: null,
    audioName: '',
  };

  const $ = (sel) => document.querySelector(sel);
  const els = {
    topEpisode: $('#topEpisode'),
    banner: $('#banner'),
    kicker: $('#episodeKicker'),
    title: $('#episodeTitle'),
    summary: $('#episodeSummary'),
    playButton: $('#playButton'),
    timeNow: $('#timeNow'),
    timeTotal: $('#timeTotal'),
    seek: $('#seek'),
    rateButton: $('#rateButton'),
    audio: $('#audio'),
    statusDot: $('#statusDot'),
    statusText: $('#statusText'),
    chunkCount: $('#chunkCount'),
    transcript: $('#transcript'),
    momentTime: $('#momentTime'),
    momentText: $('#momentText'),
    momentCount: $('#momentCount'),
    pinnedFlag: $('#pinnedFlag'),
    groups: $('#groups'),
    addButton: $('#addButton'),
    openDialog: $('#openDialog'),
    addDialog: $('#addDialog'),
    aboutDialog: $('#aboutDialog'),
    loadForm: $('#loadForm'),
    loadError: $('#loadError'),
    audioFile: $('#audioFile'),
    vttFile: $('#vttFile'),
    contentFile: $('#contentFile'),
    addDialogContext: $('#addDialogContext'),
    entitySearch: $('#entitySearch'),
    pickList: $('#pickList'),
  };

  // -------------------------------------------------------------------------
  // Small DOM / format helpers
  // -------------------------------------------------------------------------

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function fmt(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function slug(value) {
    return String(value || 'episode')
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'episode';
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function showBanner(message) {
    els.banner.textContent = message;
    els.banner.classList.remove('hidden');
  }

  function hideBanner() {
    els.banner.classList.add('hidden');
  }

  function allEntities(data = state.data) {
    if (!data) return [];
    return GROUPS.flatMap((group) => data.entities?.[group.key] || []);
  }

  // -------------------------------------------------------------------------
  // WebVTT -> chunks
  // -------------------------------------------------------------------------

  const TIMESTAMP_RE = /(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})/;
  const CUE_LINE_RE = /^(\S+)\s+-->\s+(\S+)/;

  function parseTimestamp(value) {
    const match = value.match(TIMESTAMP_RE);
    if (!match) throw new Error(`Bad WebVTT timestamp: ${value}`);
    return (
      Number(match[1] || 0) * 3600 +
      Number(match[2]) * 60 +
      Number(match[3]) +
      Number(match[4]) / 1000
    );
  }

  function cleanCue(text) {
    return text
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseVTT(raw) {
    const lines = raw.replace(/\r\n?/g, '\n').split('\n');
    const cues = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();
      if (!line) { i += 1; continue; }
      if (line.startsWith('WEBVTT')) { i += 1; continue; }
      if (/^(NOTE|STYLE|REGION)/.test(line)) {
        while (i < lines.length && lines[i].trim()) i += 1;
        continue;
      }
      const match = CUE_LINE_RE.exec(line);
      if (!match) { i += 1; continue; }
      const start = parseTimestamp(match[1]);
      const end = parseTimestamp(match[2]);
      i += 1;
      const textLines = [];
      while (i < lines.length && lines[i].trim()) {
        textLines.push(lines[i].trim());
        i += 1;
      }
      const text = cleanCue(textLines.join(' '));
      if (text) cues.push({ index: cues.length, start, end, text });
    }
    cues.sort((a, b) => a.start - b.start || a.end - b.end);
    cues.forEach((cue, index) => { cue.index = index; });
    return cues;
  }

  function chunkCues(cues) {
    const chunks = [];
    let buffer = [];
    let start = cues.length ? cues[0].start : 0;

    const make = () => ({
      id: `chunk-${String(chunks.length).padStart(3, '0')}`,
      index: chunks.length,
      start_sec: Math.round(start * 1000) / 1000,
      end_sec: Math.round(buffer[buffer.length - 1].end * 1000) / 1000,
      text: buffer.map((cue) => cue.text).join(' ').trim(),
      cue_ids: buffer.map((cue) => cue.index),
      entities: { characters: [], images: [], maps: [] },
      matches: [],
    });

    for (const cue of cues) {
      if (!buffer.length) start = cue.start;
      buffer.push(cue);
      const duration = cue.end - start;
      const atBoundary = /[.!?…]["'”’)]?$/.test(cue.text);
      if (duration >= TARGET_CHUNK_SEC && (atBoundary || duration >= MAX_CHUNK_SEC)) {
        chunks.push(make());
        buffer = [];
      }
    }
    if (buffer.length) {
      const duration = buffer[buffer.length - 1].end - start;
      if (duration >= MIN_CHUNK_SEC || !chunks.length) chunks.push(make());
    }
    return chunks;
  }

  // -------------------------------------------------------------------------
  // Entity terms + mapping (mirrors scripts/ingest_podcast.py)
  // -------------------------------------------------------------------------

  function baseTerms(name) {
    name = String(name || '').trim();
    if (!name) return [];
    const terms = new Set([name]);
    const unquoted = name.replace(/['‘’"“”]([^'‘’"“”]+)['‘’"“”]/g, '$1');
    terms.add(unquoted);
    for (const match of name.matchAll(/['‘’"“”]([^'‘’"“”]+)['‘’"“”]/g)) terms.add(match[1]);
    for (const part of name.split(/[,()]| — | – /)) {
      const cleaned = part.trim().replace(/^[ .]+|[ .]+$/g, '');
      if (cleaned.length >= 4) terms.add(cleaned);
    }
    terms.add(name.replace(/\s+(at|in|on|from)\s+.*$/i, '').trim());
    const words = unquoted.match(/[A-Za-z][A-Za-z'’-]+/g) || [];
    if (words.length >= 2) {
      terms.add(words.slice(-2).join(' '));
      const surname = words[words.length - 1];
      if (surname.length >= 4 && !STOPWORDS.has(surname.toLowerCase())) terms.add(surname);
    }
    return [...terms]
      .map((term) => term.replace(/^[ .,]+|[ .,]+$/g, ''))
      .filter((term) => term.length >= 4 && !STOPWORDS.has(term.toLowerCase()))
      .sort((a, b) => b.length - a.length);
  }

  function nameTokens(value) {
    return new Set(
      String(value || '')
        .toLowerCase()
        .match(/[a-z][a-z'-]{2,}/g)
        ?.filter((word) => !['the', 'and', 'for', 'from', 'with'].includes(word)) || [],
    );
  }

  function intersects(a, b) {
    for (const value of a) if (b.has(value)) return true;
    return false;
  }

  function buildEntities(content) {
    const entities = [];
    for (const group of GROUPS) {
      for (const item of content[group.key] || []) {
        const display = item.name || item.title || item.id || '';
        entities.push({
          ...item,
          type: group.type,
          display,
          terms: [...baseTerms(display), ...(item.aliases || [])],
        });
      }
    }
    const corrections = content.episode?.asr_corrections || [];
    for (const correction of corrections) {
      const heard = String(correction.heard || '').trim();
      const actual = String(correction.actual || '').trim();
      if (!heard || !actual) continue;
      const actualTokens = nameTokens(actual);
      for (const entity of entities) {
        if (intersects(actualTokens, nameTokens(entity.display)) && !entity.terms.includes(heard)) {
          entity.terms.push(heard);
        }
      }
    }
    return entities;
  }

  function escapeRe(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function mentionScore(text, terms) {
    let score = 0;
    const hits = [];
    for (const term of terms) {
      if (term.length < 4) continue;
      const re = new RegExp(`(?<![\\w])${escapeRe(term)}(?![\\w])`, 'i');
      if (!re.test(text)) continue;
      hits.push(term);
      score += term.includes(' ') ? 1 : 0.6;
    }
    return { score: Math.min(score, 3), hits };
  }

  function chunkForTime(chunks, seconds) {
    if (!chunks.length) return null;
    const inside = chunks.find((chunk) => chunk.start_sec <= seconds && seconds <= chunk.end_sec);
    if (inside) return inside;
    return chunks.reduce((best, chunk) => {
      const distance = Math.min(Math.abs(chunk.start_sec - seconds), Math.abs(chunk.end_sec - seconds));
      const bestDistance = Math.min(Math.abs(best.start_sec - seconds), Math.abs(best.end_sec - seconds));
      return distance < bestDistance ? chunk : best;
    }, chunks[0]);
  }

  function addMatch(chunk, entity, score, reason, detail) {
    let match = chunk.matches.find((candidate) => candidate.id === entity.id);
    if (!match) {
      match = {
        id: entity.id,
        type: entity.type,
        name: entity.display,
        score: 0,
        reasons: [],
      };
      chunk.matches.push(match);
    }
    if (!match.reasons.includes(reason)) match.reasons.push(reason);
    match.score = Math.round((match.score + score) * 100) / 100;
    if (detail) match.detail = detail;
  }

  function mapEntities(chunks, entities) {
    for (const chunk of chunks) {
      chunk.entities = { characters: [], images: [], maps: [] };
      chunk.matches = [];
    }
    for (const entity of entities) {
      if (typeof entity.audio_ts_sec === 'number') {
        const chunk = chunkForTime(chunks, entity.audio_ts_sec);
        if (chunk) addMatch(chunk, entity, 3, 'timestamp');
      }
      for (const chunk of chunks) {
        const { score, hits } = mentionScore(chunk.text, entity.terms || []);
        if (score > 0) addMatch(chunk, entity, score, 'mention', hits.slice(0, 3).join(', '));
      }
    }
    for (const chunk of chunks) {
      chunk.matches.sort((a, b) => b.score - a.score || a.type.localeCompare(b.type) || a.id.localeCompare(b.id));
      for (const match of chunk.matches) chunk.entities[PLURAL[match.type]].push(match.id);
    }
    indexEntityChunks(chunks, entities);
  }

  function indexEntityChunks(chunks, entities) {
    const byId = new Map(entities.map((entity) => [entity.id, entity]));
    for (const entity of entities) {
      entity.chunks = [];
      entity.primary_chunk = null;
    }
    for (const chunk of chunks) {
      for (const group of GROUPS) {
        chunk.entities[group.key] = [...new Set(chunk.entities[group.key] || [])];
        for (const id of chunk.entities[group.key]) {
          const entity = byId.get(id);
          if (entity) entity.chunks.push(chunk.id);
        }
      }
    }
    for (const entity of entities) entity.primary_chunk = entity.chunks[0] || null;
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  function activeChunk() {
    if (!state.data?.chunks?.length) return null;
    return state.data.chunks.find((chunk) => chunk.id === state.activeChunkId) || state.data.chunks[0];
  }

  function entityLink(entity) {
    return entity.page || entity.url || entity.image?.page || null;
  }

  function entityMeta(entity) {
    if (entity.type === 'character') {
      return [entity.role, entity.era].filter(Boolean).join(' · ');
    }
    if (entity.type === 'map') {
      return entity.covers || entity.what_it_shows || 'Map';
    }
    return entity.caption || entity.beat || 'Image';
  }

  function entityThumb(entity) {
    const thumb = el('div', 'thumb');
    if (entity.type === 'map') thumb.classList.add('map-thumb');
    const src = entity.image?.thumb || entity.thumb || null;
    if (src) {
      const img = el('img');
      img.src = src;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        img.remove();
        thumb.textContent = entity.type === 'map' ? 'MAP' : (entity.display || '?').slice(0, 1);
      });
      thumb.append(img);
    } else {
      thumb.textContent = entity.type === 'map' ? 'MAP' : entity.type === 'image' ? 'IMG' : (entity.display || '?').slice(0, 1);
    }
    return thumb;
  }

  function renderTranscript() {
    els.transcript.replaceChildren();
    for (const chunk of state.data.chunks) {
      const item = el('li');
      const button = el('button', 'chunk');
      button.type = 'button';
      button.dataset.chunkId = chunk.id;
      button.setAttribute('aria-label', `Chunk ${chunk.index + 1}: ${fmt(chunk.start_sec)} to ${fmt(chunk.end_sec)}`);

      const top = el('div', 'chunk-top');
      top.append(
        el('span', 'chunk-time', `${fmt(chunk.start_sec)} – ${fmt(chunk.end_sec)}`),
        el('span', 'chunk-length', `${Math.round(chunk.end_sec - chunk.start_sec)}s`),
        el('span', 'chunk-beat', `CHUNK ${String(chunk.index + 1).padStart(2, '0')}`),
      );

      const text = el('p', 'chunk-text', chunk.text);
      const chips = el('div', 'chunk-chips');
      button.append(top, text, chips);
      button.addEventListener('click', () => selectChunk(chunk));
      item.append(button);
      els.transcript.append(item);
      renderChips(chips, chunk);
    }
    updateChunkStates();
  }

  function renderChips(container, chunk) {
    container.replaceChildren();
    for (const group of GROUPS) {
      const ids = chunk.entities[group.key] || [];
      const byId = new Map((state.data.entities?.[group.key] || []).map((entity) => [entity.id, entity]));
      for (const id of ids) {
        const entity = byId.get(id);
        container.append(el('span', `chip ${group.type}`, entity?.display || id));
      }
    }
  }

  function refreshChips() {
    for (const button of els.transcript.querySelectorAll('.chunk')) {
      const chunk = state.data.chunks.find((candidate) => candidate.id === button.dataset.chunkId);
      if (chunk) renderChips(button.querySelector('.chunk-chips'), chunk);
    }
  }

  function updateChunkStates() {
    const currentId = state.activeChunkId;
    for (const item of els.transcript.querySelectorAll('.chunk')) {
      const isActive = item.dataset.chunkId === currentId;
      item.classList.toggle('is-active', isActive);
      if (isActive) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
  }

  function renderGroups() {
    const chunk = activeChunk();
    els.groups.replaceChildren();
    if (!chunk) return;
    for (const group of GROUPS) {
      const all = state.data.entities?.[group.key] || [];
      const mapped = new Set(chunk.entities[group.key] || []);
      const section = el('section', 'group');
      const head = el('div', 'group-head');
      const label = el('h3', null, group.label);
      const count = el('span', 'group-count');
      count.append(el('b', null, String(mapped.size)), document.createTextNode(` / ${all.length} in this moment`));
      head.append(label, count);
      section.append(head);

      const grid = el('div', 'entity-grid');
      const sorted = [...all].sort((a, b) => {
        const mappedDiff = Number(mapped.has(b.id)) - Number(mapped.has(a.id));
        return mappedDiff || String(a.display).localeCompare(String(b.display));
      });
      for (const entity of sorted) {
        grid.append(entityCard(entity, mapped.has(entity.id)));
      }
      if (!all.length) grid.append(el('p', 'entity-meta', 'None in the content JSON yet.'));
      section.append(grid);
      els.groups.append(section);
    }
  }

  function entityCard(entity, isMapped) {
    const card = el('div', `entity-card${isMapped ? ' mapped' : ''}`);
    const hit = el('button', 'entity-hit');
    hit.type = 'button';
    hit.setAttribute('aria-pressed', isMapped ? 'true' : 'false');
    hit.setAttribute('aria-label', `${isMapped ? 'Remove' : 'Map'} ${entity.display} ${isMapped ? 'from' : 'to'} this moment`);

    const body = el('div', 'entity-body');
    body.append(
      el('span', 'entity-name', entity.display || entity.id),
      el('span', 'entity-meta', entityMeta(entity)),
    );
    hit.append(entityThumb(entity), body, el('span', 'entity-state', isMapped ? 'Mapped' : 'Map'));
    hit.addEventListener('click', () => toggleEntity(entity.type, entity.id));
    card.append(hit);

    const link = entityLink(entity);
    if (link) {
      const source = el('a', 'entity-source', '↗');
      source.href = link;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.title = 'Open source';
      card.append(source);
    }
    return card;
  }

  function updateActive(options = {}) {
    const chunk = activeChunk();
    if (!chunk) return;
    state.activeChunkId = chunk.id;
    updateChunkStates();

    els.momentTime.textContent = `${fmt(chunk.start_sec)} – ${fmt(chunk.end_sec)}`;
    els.momentText.textContent = chunk.text;
    const total = GROUPS.reduce((sum, group) => sum + (chunk.entities[group.key] || []).length, 0);
    els.momentCount.textContent = `${total} item${total === 1 ? '' : 's'} mapped`;
    els.pinnedFlag.classList.toggle('hidden', !state.pinned);
    renderGroups();

    if (options.scroll) {
      const item = els.transcript.querySelector(`.chunk[data-chunk-id="${chunk.id}"]`);
      item?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  // -------------------------------------------------------------------------
  // Interaction
  // -------------------------------------------------------------------------

  function selectChunk(chunk) {
    state.pinned = true;
    state.activeChunkId = chunk.id;
    els.audio.pause();
    try {
      els.audio.currentTime = chunk.start_sec + 0.01;
    } catch { /* metadata may not be loaded yet */ }
    updateActive();
  }

  function toggleEntity(type, id) {
    const chunk = activeChunk();
    if (!chunk) return;
    const key = PLURAL[type];
    const list = chunk.entities[key];
    const index = list.indexOf(id);
    if (index >= 0) list.splice(index, 1);
    else list.push(id);
    indexEntityChunks(state.data.chunks, allEntities());
    refreshChips();
    updateActive();
  }

  function syncActiveToTime() {
    if (state.pinned || !state.data?.chunks?.length) return;
    const chunk = chunkForTime(state.data.chunks, els.audio.currentTime || 0);
    if (chunk && chunk.id !== state.activeChunkId) {
      state.activeChunkId = chunk.id;
      updateActive({ scroll: !els.audio.paused });
    }
  }

  function updateClock() {
    const current = els.audio.currentTime || 0;
    els.timeNow.textContent = fmt(current);
    els.seek.value = String(current);
  }

  // -------------------------------------------------------------------------
  // Loading episodes
  // -------------------------------------------------------------------------

  function resolveAudio(url) {
    if (!url) return '';
    if (/^(https?:|blob:|data:)/.test(url)) return url;
    return `../${String(url).replace(/^\.?\//, '')}`;
  }

  function normaliseData(data) {
    data.chunks ||= [];
    data.entities ||= {};
    for (const group of GROUPS) data.entities[group.key] ||= [];
    for (const chunk of data.chunks) {
      chunk.entities ||= {};
      for (const group of GROUPS) chunk.entities[group.key] ||= [];
      chunk.matches ||= [];
    }
    return data;
  }

  function loadEpisode(data, audioSrc) {
    state.data = normaliseData(data);
    state.pinned = false;
    state.activeChunkId = state.data.chunks[0]?.id || null;

    const episode = state.data.episode || {};
    els.title.textContent = episode.title || 'Untitled episode';
    els.summary.textContent = episode.summary || 'No episode summary yet.';
    els.kicker.textContent = episode.source_episode ? 'DEMO CUT · CONTENT MAPPING' : 'CONTENT MAPPING';
    els.topEpisode.textContent = episode.title || 'Untitled episode';
    els.chunkCount.textContent = `${state.data.chunks.length} chunk${state.data.chunks.length === 1 ? '' : 's'}`;

    els.statusDot.className = 'status-dot ready';
    els.statusText.textContent = audioSrc ? 'Audio ready · click a chunk or press play' : 'No audio loaded';
    els.audio.src = audioSrc || '';

    const duration = Number(episode.duration_sec) || state.data.chunks.at(-1)?.end_sec || 0;
    els.seek.max = String(duration);
    els.timeTotal.textContent = fmt(duration);
    els.timeNow.textContent = '00:00';
    els.seek.value = '0';

    renderTranscript();
    updateActive();
    hideBanner();
  }

  async function loadDefault() {
    try {
      const response = await fetch(DEFAULT_EPISODE, { cache: 'no-store' });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const data = await response.json();
      loadEpisode(data, resolveAudio(data.episode?.audio_url));
      try { els.audio.load(); } catch { /* ignore */ }
    } catch (error) {
      els.statusDot.className = 'status-dot error';
      els.statusText.textContent = 'Could not load the episode JSON';
      showBanner(
        `Could not load ${DEFAULT_EPISODE} (${error.message}). Start a server from the repo root: ` +
        `python3 scripts/serve.sh — or use “Add podcast” to load local files.`,
      );
    }
  }

  function fileToText(file) {
    return file.text();
  }

  async function handleLoad(event) {
    event.preventDefault();
    els.loadError.classList.add('hidden');
    const audioFile = els.audioFile.files?.[0];
    const vttFile = els.vttFile.files?.[0];
    const contentFile = els.contentFile.files?.[0];
    if (!audioFile || !vttFile) {
      els.loadError.textContent = 'Audio and a .vtt transcript are both required.';
      els.loadError.classList.remove('hidden');
      return;
    }

    try {
      const [vttText, contentText] = await Promise.all([
        fileToText(vttFile),
        contentFile ? fileToText(contentFile) : Promise.resolve(null),
      ]);
      let content = { episode: {}, characters: [], images: [], maps: [] };
      if (contentText) {
        content = JSON.parse(contentText);
        content.episode ||= {};
      }

      const cues = parseVTT(vttText);
      if (!cues.length) throw new Error('No transcript cues found in the .vtt file.');
      const chunks = chunkCues(cues);
      const entities = buildEntities(content);
      mapEntities(chunks, entities);

      const duration = Number(content.episode.duration_sec) || cues[cues.length - 1].end;
      const episodeId = content.episode.id || slug(audioFile.name);
      const data = {
        schema_version: '1.0',
        episode: {
          ...content.episode,
          id: episodeId,
          title: content.episode.title || audioFile.name.replace(/\.[a-z0-9]+$/i, ''),
          duration_sec: Math.round(duration * 1000) / 1000,
          audio_url: audioFile.name,
          transcript_url: vttFile.name,
        },
        chunking: {
          target_sec: TARGET_CHUNK_SEC,
          cue_count: cues.length,
          chunk_count: chunks.length,
        },
        chunks,
        entities: {
          characters: entities.filter((entity) => entity.type === 'character'),
          images: entities.filter((entity) => entity.type === 'image'),
          maps: entities.filter((entity) => entity.type === 'map'),
        },
      };

      if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
      state.objectUrl = URL.createObjectURL(audioFile);
      state.audioName = audioFile.name;
      loadEpisode(data, state.objectUrl);
      els.audio.load();
      els.openDialog.close();
      els.loadForm.reset();
    } catch (error) {
      els.loadError.textContent = `Could not build the mapping: ${error.message}`;
      els.loadError.classList.remove('hidden');
    }
  }

  function exportMapping() {
    if (!state.data) return;
    const data = JSON.parse(JSON.stringify(state.data));
    indexEntityChunks(data.chunks, allEntities(data));
    data.schema_version ||= '1.0';
    data.chunking = {
      ...(data.chunking || {}),
      target_sec: data.chunking?.target_sec || TARGET_CHUNK_SEC,
      chunk_count: data.chunks.length,
    };
    const name = `${data.episode?.id || 'episode'}.episode.json`;
    const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = el('a');
    anchor.href = url;
    anchor.download = name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // -------------------------------------------------------------------------
  // Add-item dialog
  // -------------------------------------------------------------------------

  function renderPickList() {
    const chunk = activeChunk();
    if (!chunk) return;
    const query = els.entitySearch.value.trim().toLowerCase();
    els.pickList.replaceChildren();
    for (const group of GROUPS) {
      const mapped = new Set(chunk.entities[group.key] || []);
      const items = (state.data.entities?.[group.key] || [])
        .filter((entity) => !query || `${entity.display} ${entityMeta(entity)}`.toLowerCase().includes(query))
        .sort((a, b) => Number(mapped.has(b.id)) - Number(mapped.has(a.id)) || String(a.display).localeCompare(String(b.display)));
      if (!items.length) continue;
      const groupHead = el('div', 'group-head');
      groupHead.append(el('h3', null, group.label));
      els.pickList.append(groupHead);
      for (const entity of items) {
        const on = mapped.has(entity.id);
        const pick = el('button', `pick${on ? ' on' : ''}`);
        pick.type = 'button';
        pick.append(entityThumb(entity));
        const body = el('span');
        body.append(el('span', 'pick-name', entity.display || entity.id), el('br'), el('span', 'pick-meta', entityMeta(entity)));
        pick.append(body, el('span', 'pick-check', on ? '✓ mapped' : '+'));
        pick.addEventListener('click', () => {
          toggleEntity(entity.type, entity.id);
          renderPickList();
        });
        els.pickList.append(pick);
      }
    }
    if (!els.pickList.children.length) els.pickList.append(el('p', 'entity-meta', 'Nothing matches that filter.'));
  }

  function openAddDialog() {
    const chunk = activeChunk();
    if (!chunk) return;
    els.addDialogContext.textContent = `Adding to chunk ${chunk.index + 1}: ${fmt(chunk.start_sec)} – ${fmt(chunk.end_sec)}. Click an item to toggle it.`;
    els.entitySearch.value = '';
    renderPickList();
    els.addDialog.showModal();
    els.entitySearch.focus();
  }

  // -------------------------------------------------------------------------
  // Wiring
  // -------------------------------------------------------------------------

  function wire() {
    els.playButton.addEventListener('click', () => {
      if (els.audio.paused) {
        state.pinned = false;
        els.audio.play().catch(() => {});
      } else {
        els.audio.pause();
      }
    });
    els.audio.addEventListener('play', () => {
      document.body.classList.add('playing');
      els.playButton.setAttribute('aria-label', 'Pause episode');
      els.statusText.textContent = 'Playing · visuals follow the transcript';
      state.pinned = false;
      els.pinnedFlag.classList.add('hidden');
    });
    els.audio.addEventListener('pause', () => {
      document.body.classList.remove('playing');
      els.playButton.setAttribute('aria-label', 'Play episode');
      if (!state.pinned) els.statusText.textContent = 'Paused';
    });
    els.audio.addEventListener('timeupdate', () => {
      updateClock();
      syncActiveToTime();
    });
    els.audio.addEventListener('loadedmetadata', () => {
      const duration = Number.isFinite(els.audio.duration) && els.audio.duration > 0
        ? els.audio.duration
        : Number(state.data?.episode?.duration_sec) || 0;
      els.seek.max = String(duration);
      els.timeTotal.textContent = fmt(duration);
      els.statusDot.className = 'status-dot ready';
      els.statusText.textContent = 'Audio ready · click a chunk or press play';
    });
    els.audio.addEventListener('error', () => {
      if (!els.audio.src) return;
      els.statusDot.className = 'status-dot error';
      els.statusText.textContent = 'Audio could not be loaded';
      showBanner('The audio file could not be loaded. Check the path in the episode JSON or re-add the podcast.');
    });
    els.audio.addEventListener('ended', () => {
      document.body.classList.remove('playing');
      els.statusText.textContent = 'Finished';
    });

    els.seek.addEventListener('input', () => {
      const target = clamp(Number(els.seek.value) || 0, 0, Number(els.seek.max) || 0);
      state.pinned = false;
      try { els.audio.currentTime = target; } catch { /* ignore */ }
      els.timeNow.textContent = fmt(target);
      syncActiveToTime();
    });

    els.rateButton.addEventListener('click', () => {
      state.rateIndex = (state.rateIndex + 1) % RATES.length;
      els.audio.playbackRate = RATES[state.rateIndex];
      els.rateButton.textContent = `${RATES[state.rateIndex]}×`;
    });

    $('#openButton').addEventListener('click', () => {
      els.loadError.classList.add('hidden');
      els.openDialog.showModal();
    });
    $('#closeOpen').addEventListener('click', () => els.openDialog.close());
    $('#cancelOpen').addEventListener('click', () => els.openDialog.close());
    els.loadForm.addEventListener('submit', handleLoad);

    $('#exportButton').addEventListener('click', exportMapping);

    els.addButton.addEventListener('click', openAddDialog);
    $('#closeAdd').addEventListener('click', () => els.addDialog.close());
    els.entitySearch.addEventListener('input', renderPickList);

    $('#aboutButton').addEventListener('click', () => els.aboutDialog.showModal());
    $('#closeAbout').addEventListener('click', () => els.aboutDialog.close());
    $('#gotIt').addEventListener('click', () => els.aboutDialog.close());

    for (const dialog of [els.openDialog, els.addDialog, els.aboutDialog]) {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
      });
    }

    document.addEventListener('keydown', (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (event.key === ' ' && !['input', 'textarea', 'select', 'button'].includes(tag) && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        els.playButton.click();
      }
    });
  }

  wire();
  loadDefault();
})();
