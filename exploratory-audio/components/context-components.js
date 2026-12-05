/*
 * Reusable listening-context components.
 *
 *   <context-stage>  chips for the current transcript chunk + one inline detail
 *   <bio-card>       editorial biography for a character
 *   <media-card>     image or map detail
 *
 * No overlays, drawers, or popups: everything renders in normal document flow
 * inside the host that owns <context-stage>. Playback control belongs to the
 * page; the stage announces intent with these events:
 *
 *   context-open    detail { entity, chunk }
 *   context-close   detail { entity, chunk }
 *
 * Usage:
 *   const stage = document.querySelector('context-stage');
 *   stage.chunk = { id, start_sec, end_sec };
 *   stage.items = [character, image, map];
 *   stage.addEventListener('context-open', () => audio.pause());
 */
(() => {
  if (window.FieldnotesContext) return;

  const TYPES = {
    character: { label: 'People', one: 'Person', card: 'bio-card' },
    image: { label: 'Images', one: 'Image', card: 'media-card' },
    map: { label: 'Maps', one: 'Map', card: 'media-card' },
  };
  const TYPE_ORDER = ['character', 'image', 'map'];
  let uid = 0;

  const fmt = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  };

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = text;
    return element;
  };

  const imageUrl = (entity) => entity.image?.thumb || entity.thumb || null;
  const initials = (name) =>
    String(name || '?')
      .replace(/['‘’"“”]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();

  function thumb(entity, className = '') {
    const holder = node('span', `ctx-thumb ${className}`.trim());
    const src = imageUrl(entity);
    if (src) {
      const image = node('img');
      image.src = src;
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => {
        image.remove();
        holder.textContent = entity.type === 'character' ? initials(entity.display) : entity.type.toUpperCase();
      });
      holder.append(image);
    } else {
      holder.textContent = entity.type === 'character' ? initials(entity.display) : entity.type.toUpperCase();
    }
    if (entity.type === 'character') holder.classList.add('is-round');
    return holder;
  }

  function typeKicker(entity) {
    const meta = TYPES[entity.type] || TYPES.image;
    let suffix = '';
    if (entity.type === 'character' && entity.era) suffix = ` · ${entity.era}`;
    if (entity.type === 'image' && entity.beat) suffix = ` · ${entity.beat}`;
    if (entity.type === 'map' && entity.covers) suffix = ` · ${entity.covers}`;
    return `${meta.one.toUpperCase()}${suffix}`;
  }

  // -------------------------------------------------------------------------
  // <bio-card>
  // -------------------------------------------------------------------------

  class BioCard extends HTMLElement {
    static get observedAttributes() { return ['entity']; }

    constructor() {
      super();
      this._entity = null;
    }

    set entity(value) {
      this._entity = value || null;
      if (this.isConnected) this.render();
    }

    get entity() { return this._entity; }

    attributeChangedCallback(name, oldValue, newValue) {
      if (name !== 'entity' || !newValue) return;
      try { this.entity = JSON.parse(newValue); } catch { /* ignore malformed attribute */ }
    }

    connectedCallback() { this.render(); }

    render() {
      this.replaceChildren();
      const entity = this._entity;
      if (!entity) return;

      const article = node('article', 'ctx-card ctx-bio');
      article.tabIndex = -1;

      const portrait = node('div', 'ctx-portrait');
      const src = imageUrl(entity);
      if (src) {
        const image = node('img');
        image.src = src;
        image.alt = `Portrait of ${entity.display || entity.name || 'this person'}`;
        image.loading = 'lazy';
        image.addEventListener('error', () => {
          image.remove();
          portrait.textContent = initials(entity.display);
        });
        portrait.append(image);
      } else {
        portrait.textContent = initials(entity.display);
      }

      const body = node('div', 'ctx-card-body');
      const kicker = node('div', 'ctx-kicker', typeKicker(entity));
      const heading = node('h3', 'ctx-card-title', entity.display || entity.name || entity.id);
      heading.id = `bio-${++uid}`;
      article.setAttribute('aria-labelledby', heading.id);
      body.append(kicker, heading);

      if (entity.role) body.append(node('p', 'ctx-role', entity.role));
      if (entity.why_here) {
        const why = node('p', 'ctx-why');
        why.append(node('span', 'ctx-why-label', 'Why here'), document.createTextNode(entity.why_here));
        body.append(why);
      }
      if (entity.bio) body.append(node('p', 'ctx-bio-text', entity.bio));

      article.append(portrait, body);
      this.append(article);
    }
  }

  // -------------------------------------------------------------------------
  // <media-card>
  // -------------------------------------------------------------------------

  class MediaCard extends HTMLElement {
    static get observedAttributes() { return ['entity']; }

    constructor() {
      super();
      this._entity = null;
    }

    set entity(value) {
      this._entity = value || null;
      if (this.isConnected) this.render();
    }

    get entity() { return this._entity; }

    attributeChangedCallback(name, oldValue, newValue) {
      if (name !== 'entity' || !newValue) return;
      try { this.entity = JSON.parse(newValue); } catch { /* ignore malformed attribute */ }
    }

    connectedCallback() { this.render(); }

    render() {
      this.replaceChildren();
      const entity = this._entity;
      if (!entity) return;

      const article = node('article', `ctx-card ctx-media is-${entity.type}`);
      article.tabIndex = -1;

      const figure = node('figure', 'ctx-figure');
      const src = imageUrl(entity);
      if (src) {
        const image = node('img');
        image.src = src;
        image.alt = entity.title || entity.display || '';
        image.loading = 'lazy';
        image.addEventListener('error', () => {
          image.remove();
          figure.append(node('div', 'ctx-figure-empty', entity.type === 'map' ? 'Map image unavailable' : 'Image unavailable'));
        });
        figure.append(image);
      } else {
        const empty = node('div', 'ctx-figure-empty');
        empty.append(
          node('span', 'ctx-figure-empty-mark', entity.type === 'map' ? 'MAP' : 'IMG'),
          node('span', null, entity.type === 'map' ? 'No image sourced yet' : 'Image unavailable'),
        );
        figure.append(empty);
      }

      const body = node('div', 'ctx-card-body');
      const kicker = node('div', 'ctx-kicker', typeKicker(entity));
      const heading = node('h3', 'ctx-card-title', entity.title || entity.display || entity.id);
      heading.id = `media-${++uid}`;
      article.setAttribute('aria-labelledby', heading.id);
      body.append(kicker, heading);

      const caption = entity.type === 'map'
        ? entity.what_it_shows || entity.caption
        : entity.caption;
      if (caption) body.append(node('p', 'ctx-caption', caption));
      if (entity.type === 'map' && entity.source) {
        body.append(node('p', 'ctx-source-note', entity.source));
      }

      article.append(figure, body);
      this.append(article);
    }
  }

  // -------------------------------------------------------------------------
  // <context-stage>
  // -------------------------------------------------------------------------

  class ContextStage extends HTMLElement {
    static get observedAttributes() { return ['heading', 'compact']; }

    constructor() {
      super();
      this._items = [];
      this._chunk = null;
      this._activeId = null;
      this._wired = false;
      this._detailId = `ctx-detail-${++uid}`;
    }

    set items(value) {
      this._items = Array.isArray(value) ? value.filter(Boolean) : [];
      if (this._activeId && !this._items.some((entity) => entity.id === this._activeId)) {
        this._activeId = null;
      }
      this.render();
    }

    get items() { return this._items; }

    set chunk(value) {
      this._chunk = value || null;
      this.render();
    }

    get chunk() { return this._chunk; }

    setContext(chunk, items) {
      this._chunk = chunk || null;
      this._items = Array.isArray(items) ? items.filter(Boolean) : [];
      if (this._activeId && !this._items.some((entity) => entity.id === this._activeId)) {
        this._activeId = null;
      }
      this.render();
    }

    get heading() {
      return this.getAttribute('heading') || 'Explore the context';
    }

    connectedCallback() {
      if (!this._wired) {
        this.addEventListener('click', (event) => this.handleClick(event));
        this._wired = true;
      }
      this.render();
    }

    attributeChangedCallback() {
      if (this.isConnected && this._wired) this.render();
    }

    activeEntity() {
      return this._items.find((entity) => entity.id === this._activeId) || null;
    }

    open(id) {
      const entity = this._items.find((candidate) => candidate.id === id);
      if (!entity) return;
      this._activeId = id;
      this.render();
      this.focusCard();
      this.dispatchEvent(new CustomEvent('context-open', {
        bubbles: true,
        composed: true,
        detail: { entity, chunk: this._chunk },
      }));
    }

    close(silent = false) {
      const entity = this.activeEntity();
      const closedId = this._activeId;
      if (!closedId) return;
      this._activeId = null;
      this.render();
      if (!silent) {
        this.dispatchEvent(new CustomEvent('context-close', {
          bubbles: true,
          composed: true,
          detail: { entity, chunk: this._chunk },
        }));
        this.focusChip(closedId);
      }
    }

    focusCard() {
      const card = this.querySelector('bio-card, media-card, .ctx-card');
      if (card) card.focus({ preventScroll: true });
    }

    focusChip(id) {
      const chip = [...this.querySelectorAll('.ctx-chip')].find((item) => item.dataset.entityId === id);
      if (chip) chip.focus({ preventScroll: true });
    }

    handleClick(event) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const chip = target.closest('.ctx-chip');
      if (chip && this.contains(chip)) {
        const id = chip.dataset.entityId;
        if (id === this._activeId) {
          this.close();
        } else {
          this.open(id);
        }
        return;
      }

      if (target.closest('[data-ctx-close]')) {
        this.close();
        return;
      }

    }

    counts() {
      return TYPE_ORDER.map((type) => {
        const count = this._items.filter((entity) => entity.type === type).length;
        return count ? { type, count } : null;
      }).filter(Boolean);
    }

    countLabel() {
      const meta = { character: ['person', 'people'], image: ['image', 'images'], map: ['map', 'maps'] };
      return this.counts()
        .map(({ type, count }) => `${count} ${meta[type][count === 1 ? 0 : 1]}`)
        .join(' · ');
    }

    timeLabel() {
      if (!this._chunk) return '';
      return `${fmt(this._chunk.start_sec)} – ${fmt(this._chunk.end_sec)}`;
    }

    render() {
      this.replaceChildren();
      const stage = node('section', 'ctx-stage');

      const active = this.activeEntity();
      const head = node('header', 'ctx-head');
      const headText = node('div', 'ctx-head-text');
      const eyebrow = node('div', 'ctx-eyebrow');
      eyebrow.append(document.createTextNode('IN THIS MOMENT'));
      if (this._chunk) {
        eyebrow.append(node('span', 'ctx-eyebrow-sep', '·'), node('span', 'ctx-time', this.timeLabel()));
      }
      headText.append(eyebrow, node('h2', 'ctx-title', this.heading));
      head.append(headText);

      const headActions = node('div', 'ctx-head-actions');
      if (this._items.length) headActions.append(node('span', 'ctx-count', this.countLabel()));
      if (active) {
        const closeButton = node('button', 'ctx-close', '×');
        closeButton.type = 'button';
        closeButton.dataset.ctxClose = '';
        closeButton.setAttribute('aria-label', 'Close this context');
        headActions.append(closeButton);
      }
      if (headActions.childNodes.length) head.append(headActions);

      stage.append(head);

      if (!this._items.length) {
        const empty = node('div', 'ctx-empty');
        empty.append(
          node('span', 'ctx-empty-mark', 'NO CONTEXT YET'),
          node('p', null, 'When characters, images, or maps are mapped to this transcript chunk, they appear here as chips.'),
        );
        stage.append(empty);
        this.append(stage);
        return;
      }

      const groups = node('div', 'ctx-groups');
      for (const type of TYPE_ORDER) {
        const items = this._items.filter((entity) => entity.type === type);
        if (!items.length) continue;
        const group = node('div', `ctx-group is-${type}`);
        group.append(node('div', 'ctx-group-label', TYPES[type].label));
        const chips = node('div', 'ctx-chips');
        for (const entity of items) {
          const isActive = entity.id === this._activeId;
          const chip = node('button', `ctx-chip is-${type}`);
          chip.type = 'button';
          chip.dataset.entityId = entity.id;
          chip.setAttribute('aria-expanded', isActive ? 'true' : 'false');
          chip.setAttribute('aria-controls', this._detailId);
          chip.title = entity.display || entity.title || entity.id;
          chip.append(
            thumb(entity, 'ctx-chip-thumb'),
            node('span', 'ctx-chip-label', entity.display || entity.title || entity.id),
            node('span', 'ctx-chip-state', isActive ? 'OPEN' : ''),
          );
          chips.append(chip);
        }
        group.append(chips);
        groups.append(group);
      }
      stage.append(groups);

      const detail = node('div', 'ctx-detail');
      detail.id = this._detailId;
      detail.setAttribute('aria-live', 'polite');
      if (active) {
        const card = document.createElement(TYPES[active.type].card);
        card.entity = active;
        detail.append(card);
        detail.classList.add('is-open');
      } else {
        detail.append(node('p', 'ctx-detail-hint', 'Select a chip to open its card here.'));
      }
      stage.append(detail);
      this.append(stage);
    }
  }

  customElements.define('bio-card', BioCard);
  customElements.define('media-card', MediaCard);
  customElements.define('context-stage', ContextStage);

  window.FieldnotesContext = { BioCard, MediaCard, ContextStage };
})();
