/* San Francisco listening demo — real audio, transcript chunks, inline context. */
(() => {
  const EPISODE_URL = '../content/san_francisco_rebuild_demo.episode.json';
  const RATES = [1, 1.25, 1.5, 2, 0.75];
  const TYPE_KEYS = ['characters', 'images', 'maps'];

  const $ = (id) => document.getElementById(id);
  const els = {
    audio: $('audio'),
    player: document.querySelector('.listen-player'),
    title: $('episodeTitle'),
    summary: $('episodeSummary'),
    kicker: $('episodeKicker'),
    chunkLabel: $('chunkLabel'),
    playButton: $('playButton'),
    backButton: $('backButton'),
    forwardButton: $('forwardButton'),
    speedButton: $('speedButton'),
    track: $('progressTrack'),
    fill: $('progressFill'),
    thumb: $('progressThumb'),
    currentTime: $('currentTime'),
    duration: $('duration'),
    timeLabel: $('timeLabel'),
    playingLabel: $('playingLabel'),
    chunkList: $('chunkList'),
    chunkStatus: $('chunkStatus'),
    stage: $('contextStage'),
    loadError: $('loadError'),
  };

  const state = {
    data: null,
    byId: new Map(),
    chunks: [],
    activeChunkId: null,
    rateIndex: 0,
    duration: 0,
    contextOpen: false,
  };

  const fmt = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = text;
    return element;
  }

  function showError(message) {
    els.loadError.textContent = message;
    els.loadError.classList.remove('hidden');
  }

  function resolveAudio(url) {
    if (!url) return '';
    if (/^(https?:|blob:|data:)/.test(url)) return url;
    return `../${String(url).replace(/^\.?\//, '')}`;
  }

  function chunkAt(seconds) {
    if (!state.chunks.length) return null;
    const inside = state.chunks.find((chunk) => chunk.start_sec <= seconds && seconds <= chunk.end_sec);
    if (inside) return inside;
    return state.chunks.reduce((best, chunk) => {
      const distance = Math.min(Math.abs(chunk.start_sec - seconds), Math.abs(chunk.end_sec - seconds));
      const bestDistance = Math.min(Math.abs(best.start_sec - seconds), Math.abs(best.end_sec - seconds));
      return distance < bestDistance ? chunk : best;
    }, state.chunks[0]);
  }

  function itemsFor(chunk) {
    if (!chunk) return [];
    const seen = new Set();
    const items = [];
    for (const key of TYPE_KEYS) {
      for (const id of chunk.entities?.[key] || []) {
        if (seen.has(id)) continue;
        const entity = state.byId.get(id);
        if (entity) {
          seen.add(id);
          items.push(entity);
        }
      }
    }
    return items;
  }

  function countsFor(chunk) {
    if (!chunk) return [];
    return [
      { type: 'character', key: 'characters', one: 'person', many: 'people' },
      { type: 'image', key: 'images', one: 'image', many: 'images' },
      { type: 'map', key: 'maps', one: 'map', many: 'maps' },
    ]
      .map(({ type, key, one, many }) => {
        const count = chunk.entities?.[key]?.length || 0;
        return count ? { type, label: `${count} ${count === 1 ? one : many}` } : null;
      })
      .filter(Boolean);
  }

  function renderChunks() {
    els.chunkList.replaceChildren();
    for (const chunk of state.chunks) {
      const item = node('li');
      const button = node('button', 'listen-chunk');
      button.type = 'button';
      button.dataset.chunkId = chunk.id;

      const top = node('div', 'listen-chunk-top');
      top.append(
        node('span', 'listen-chunk-time', `${fmt(chunk.start_sec)} – ${fmt(chunk.end_sec)}`),
        node('span', 'listen-chunk-duration', `${Math.round(chunk.end_sec - chunk.start_sec)}s`),
        node('span', 'listen-chunk-index', `CHUNK ${String(chunk.index + 1).padStart(2, '0')}`),
      );

      const text = node('p', 'listen-chunk-text', chunk.text);
      const context = node('div', 'listen-chunk-context');
      const counts = countsFor(chunk);
      if (counts.length) {
        for (const count of counts) {
          const pill = node('span', `listen-pill is-${count.type}`);
          pill.append(node('span', 'listen-pill-dot'), document.createTextNode(count.label));
          context.append(pill);
        }
      } else {
        context.append(node('span', 'listen-chunk-none', 'NO CONTEXT MAPPED'));
      }

      button.append(top, text, context);
      button.setAttribute('aria-label', `Chunk ${chunk.index + 1}, ${fmt(chunk.start_sec)} to ${fmt(chunk.end_sec)}. ${counts.map((count) => count.label).join(', ') || 'No context'}`);
      button.addEventListener('click', () => selectChunk(chunk));
      item.append(button);
      els.chunkList.append(item);
    }
    els.chunkStatus.textContent = `${state.chunks.length} chunks`;
    els.chunkLabel.textContent = `${state.chunks.length} transcript chunks`;
  }

  function updateChunkStates() {
    for (const button of els.chunkList.querySelectorAll('.listen-chunk')) {
      const isActive = button.dataset.chunkId === state.activeChunkId;
      button.classList.toggle('is-active', isActive);
      if (isActive) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
  }

  function scrollChunkIntoView(chunk) {
    const row = els.chunkList.querySelector(`.listen-chunk[data-chunk-id="${chunk.id}"]`);
    if (!row) return;
    const listRect = els.chunkList.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    if (rowRect.top < listRect.top) {
      els.chunkList.scrollBy({ top: rowRect.top - listRect.top - 4, behavior: 'smooth' });
    } else if (rowRect.bottom > listRect.bottom) {
      els.chunkList.scrollBy({ top: rowRect.bottom - listRect.bottom + 4, behavior: 'smooth' });
    }
  }

  function setActive(chunk, options = {}) {
    if (!chunk) return;
    const changed = state.activeChunkId !== chunk.id;
    state.activeChunkId = chunk.id;

    if (changed && !options.keepContext) els.stage.close(true);
    els.stage.setContext(chunk, itemsFor(chunk));

    if (changed) {
      const stageHost = els.stage.closest('.stage-column');
      if (stageHost) stageHost.scrollTop = 0;
    }

    updateChunkStates();
    els.chunkStatus.textContent = `Chunk ${chunk.index + 1} of ${state.chunks.length} · ${fmt(chunk.start_sec)} – ${fmt(chunk.end_sec)}`;

    if (options.scroll) scrollChunkIntoView(chunk);
  }

  function selectChunk(chunk) {
    els.audio.pause();
    try {
      els.audio.currentTime = chunk.start_sec + 0.01;
    } catch { /* metadata may not be ready */ }
    state.contextOpen = false;
    updateTimeLabel();
    setActive(chunk, { scroll: true });
  }

  function updateProgress() {
    const time = els.audio.currentTime || 0;
    const duration = state.duration || Number(els.audio.duration) || 0;
    const pct = duration ? clamp(time / duration, 0, 1) * 100 : 0;
    els.fill.style.width = `${pct}%`;
    els.thumb.style.left = `${pct}%`;
    els.currentTime.textContent = fmt(time);
    els.track.setAttribute('aria-valuenow', String(Math.round(time)));
    els.track.setAttribute('aria-valuemax', String(Math.round(duration)));
    els.track.setAttribute('aria-valuetext', `${fmt(time)} of ${fmt(duration)}`);
  }

  function syncToAudio(options = {}) {
    const chunk = chunkAt(els.audio.currentTime || 0);
    if (chunk && (chunk.id !== state.activeChunkId || options.force)) {
      setActive(chunk, { scroll: options.scroll ?? !els.audio.paused, keepContext: options.keepContext });
    }
  }

  function setPlaying(playing) {
    els.player.classList.toggle('playing', playing);
    els.playButton.setAttribute('aria-label', playing ? 'Pause episode' : 'Play episode');
    els.playingLabel.textContent = playing ? 'NOW PLAYING' : (els.audio.currentTime ? 'PAUSED' : 'READY WHEN YOU ARE');
  }

  function updateTimeLabel() {
    if (els.audio.ended) {
      els.timeLabel.textContent = 'EPISODE FINISHED';
    } else if (!els.audio.paused) {
      els.timeLabel.textContent = state.contextOpen ? 'PLAYING · CONTEXT STILL OPEN' : 'CONTEXT FOLLOWS THE TRANSCRIPT';
    } else if (state.contextOpen) {
      els.timeLabel.textContent = 'EPISODE PAUSED · CONTEXT OPEN';
    } else {
      els.timeLabel.textContent = els.audio.currentTime ? 'PAUSED · PRESS PLAY' : 'CONTEXT FOLLOWS THE TRANSCRIPT';
    }
  }

  function wirePlayer() {
    els.playButton.addEventListener('click', () => {
      if (els.audio.paused) {
        els.audio.play().catch(() => {});
      } else {
        els.audio.pause();
      }
    });
    els.backButton.addEventListener('click', () => {
      els.audio.currentTime = clamp((els.audio.currentTime || 0) - 15, 0, state.duration || 0);
      syncToAudio({ force: true, scroll: true, keepContext: true });
    });
    els.forwardButton.addEventListener('click', () => {
      els.audio.currentTime = clamp((els.audio.currentTime || 0) + 15, 0, state.duration || 0);
      syncToAudio({ force: true, scroll: true, keepContext: true });
    });
    els.speedButton.addEventListener('click', () => {
      state.rateIndex = (state.rateIndex + 1) % RATES.length;
      els.audio.playbackRate = RATES[state.rateIndex];
      els.speedButton.textContent = `${RATES[state.rateIndex]}×`;
    });

    els.track.addEventListener('click', (event) => {
      const rect = els.track.getBoundingClientRect();
      const ratio = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      els.audio.currentTime = ratio * (state.duration || 0);
      syncToAudio({ force: true, scroll: true, keepContext: true });
    });
    els.track.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === 'ArrowLeft' ? -5 : event.key === 'ArrowRight' ? 5 : 0;
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? state.duration : (els.audio.currentTime || 0) + step;
      els.audio.currentTime = clamp(target, 0, state.duration || 0);
      syncToAudio({ force: true, scroll: true, keepContext: true });
    });

    els.audio.addEventListener('play', () => {
      setPlaying(true);
      updateTimeLabel();
    });
    els.audio.addEventListener('pause', () => {
      setPlaying(false);
      updateTimeLabel();
    });
    els.audio.addEventListener('timeupdate', () => {
      updateProgress();
      if (els.audio.paused) return;
      syncToAudio();
    });
    els.audio.addEventListener('loadedmetadata', () => {
      state.duration = Number.isFinite(els.audio.duration) ? els.audio.duration : Number(state.data?.episode?.duration_sec) || 0;
      els.duration.textContent = fmt(state.duration);
      updateProgress();
    });
    els.audio.addEventListener('ended', () => {
      setPlaying(false);
      els.playingLabel.textContent = 'FINISHED';
      updateTimeLabel();
    });
    els.audio.addEventListener('error', () => {
      if (!els.audio.src) return;
      showError('The episode audio could not be loaded. Check podcasts/san_francisco_rebuild_demo.mp3 and reload.');
    });
  }

  function wireStage() {
    els.stage.addEventListener('context-open', () => {
      state.contextOpen = true;
      els.audio.pause();
      updateTimeLabel();
    });
    els.stage.addEventListener('context-close', () => {
      state.contextOpen = false;
      updateTimeLabel();
    });
  }

  function normalise(data) {
    data.chunks ||= [];
    data.entities ||= {};
    for (const key of TYPE_KEYS) data.entities[key] ||= [];
    data.chunks.forEach((chunk, index) => {
      chunk.index = Number.isInteger(chunk.index) ? chunk.index : index;
      chunk.entities ||= {};
      for (const key of TYPE_KEYS) chunk.entities[key] ||= [];
    });
    return data;
  }

  async function init() {
    wirePlayer();
    wireStage();

    try {
      const response = await fetch(EPISODE_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const data = normalise(await response.json());
      state.data = data;
      state.chunks = data.chunks;

      for (const key of TYPE_KEYS) {
        for (const entity of data.entities[key] || []) {
          state.byId.set(entity.id, { ...entity, type: entity.type || key.slice(0, -1) });
        }
      }

      const episode = data.episode || {};
      document.title = `${episode.title || 'Episode'} — Fieldnotes`;
      els.title.textContent = episode.title || 'Untitled episode';
      els.summary.textContent = episode.summary || '';
      els.kicker.textContent = episode.source_episode ? 'HISTORY · DEMO CUT' : 'HISTORY · EPISODE';

      const audioUrl = resolveAudio(episode.audio_url);
      if (audioUrl) els.audio.src = audioUrl;
      state.duration = Number(episode.duration_sec) || data.chunks.at(-1)?.end_sec || 0;
      els.duration.textContent = fmt(state.duration);

      renderChunks();
      setActive(state.chunks[0], { scroll: false });
      updateProgress();
      els.audio.load();
      els.timeLabel.textContent = 'CONTEXT FOLLOWS THE TRANSCRIPT';
    } catch (error) {
      showError(`Could not load the mapped episode (${error.message}). Start a server from the repo root with “python3 scripts/serve.sh”.`);
      els.stage.innerHTML = '';
      els.chunkStatus.textContent = 'Not loaded';
      els.summary.textContent = 'Episode data could not be loaded.';
    }
  }

  init();
})();
