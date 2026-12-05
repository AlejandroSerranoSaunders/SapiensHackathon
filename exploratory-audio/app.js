(() => {
  const DURATION = 1060;
  const SCENES = [
    { start: 0, end: 380, name: 'THE ROUTE TO ITALY', kicker: 'THE DEPARTURE · 218 BCE', title: 'A route Rome didn’t expect.', text: 'From Carthago Nova, Hannibal turns north, crosses the Rhône, and heads for the Alpine passes.', transcript: 'Hannibal sets out from Carthago Nova and follows the coast north. After crossing the Rhône, the army turns toward the Alps and the road into Italy.' },
    { start: 380, end: 720, name: 'THE ALPINE CROSSING', kicker: 'THE CROSSING · AUTUMN 218 BCE', title: 'The mountain crossing takes fifteen days.', text: 'The army climbs through steep, exposed terrain, crosses a high pass, then descends into the Po valley.', transcript: 'The ascent begins after ten days along the Isère. The crossing takes fifteen days in Polybius’s account; the exact pass Hannibal used is still debated.' },
    { start: 720, end: DURATION, name: 'CANNAE · DOUBLE ENVELOPMENT', kicker: 'TWO YEARS LATER · 216 BCE', title: 'The center yields. The wings close in.', text: 'At Cannae, the Roman line presses into Hannibal’s center. Carthaginian wings and cavalry turn inward around it.', transcript: 'Two years later at Cannae, the Carthaginian center gives ground as the Roman infantry advances. The wings hold, then cavalry circles behind the Roman line.' }
  ];
  const answers = {
    'Why did Hannibal start in Iberia?': {
      eyebrow: 'THE ROAD TO ROME', title: 'A base built far from Rome.',
      body: 'Carthage had secured much of Iberia for its silver, ports, and soldiers. Hannibal inherited that foothold and used it to gather the force he would lead toward Italy.',
      stat: '9 years', label: 'HANNIBAL’S CAMPAIGN IN IBERIA BEFORE THE CROSSING', source: 'FIELDNOTE · CARTHAGINIAN STRATEGY', prompts: ['Why was Iberia valuable?', 'How large was his army?']
    },
    'What made crossing the Alps so difficult?': {
      eyebrow: 'THE HIGH PASSES', title: 'A mountain crossing with no easy path.',
      body: 'Steep trails, sudden attacks, cold weather, and rockfalls slowed the march. The army also had to keep its elephants moving on terrain made for neither men nor animals.',
      stat: '15 days', label: 'THE ALPINE CROSSING, ACCORDING TO POLYBIUS', source: 'FIELDNOTE · THE MARCH', prompts: ['Did the elephants survive?', 'How many soldiers arrived?']
    },
    'Why was the Battle of Cannae such a turning point?': {
      eyebrow: 'THE BATTLE OF CANNAE', title: 'A smaller army surrounded a larger one.',
      body: 'Hannibal’s center yielded while his flanks held. As Roman soldiers pressed inward, Carthaginian cavalry closed behind them, turning the Roman formation into a trap.',
      stat: '216 BCE', label: 'THE YEAR OF THE BATTLE', source: 'FIELDNOTE · THE DOUBLE ENVELOPMENT', prompts: ['How did Rome respond?', 'What is a double envelopment?']
    }
  };
  const followups = {
    'Why was Iberia valuable?': 'Iberia offered mines, coastal supply routes, and a large pool of experienced recruits. It gave Carthage a strong western base for the campaign.',
    'How large was his army?': 'Ancient accounts vary, but Hannibal began the march with tens of thousands of infantry, cavalry, and a small number of elephants.',
    'Did the elephants survive?': 'Some elephants survived the crossing and continued south. They were a striking part of the army, though not the key to its victories.',
    'How many soldiers arrived?': 'The sources disagree on the exact number. The force that emerged in Italy was much smaller than the one that had begun the journey.',
    'How did Rome respond?': 'Rome rebuilt its forces and avoided another battle on Cannae’s terms. It eventually carried the war to Carthage itself.',
    'What is a double envelopment?': 'It is a maneuver in which both wings move around the enemy’s flanks and attack from behind, enclosing the opposing force.'
  };
  const $ = (id) => document.getElementById(id);
  const player = document.querySelector('.player-card');
  const playButton = $('playButton'), track = $('progressTrack'), fill = $('progressFill'), thumb = $('progressThumb');
  const branch = $('branchCard'), branchContent = $('branchContent');
  let time = 0, speed = 1, playing = false, timer = null, branchOrigin = null, zoom = 1, lastArtifactScene = -1;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const fmt = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(Math.floor(n % 60)).padStart(2, '0')}`;

  function sceneAt(t) { return SCENES.findIndex((s) => t < s.end) < 0 ? 2 : SCENES.findIndex((s) => t < s.end); }
  function render() {
    time = clamp(time, 0, DURATION);
    const pct = time / DURATION * 100, sceneIndex = sceneAt(time), scene = SCENES[sceneIndex];
    $('mapArtifact').hidden = sceneIndex !== 0;
    $('artifactStage').hidden = sceneIndex === 0;
    if (sceneIndex !== lastArtifactScene) {
      if (sceneIndex > 0) window.VisualArtifacts.render(sceneIndex, $('artifactStage'));
      lastArtifactScene = sceneIndex;
    }
    fill.style.width = `${pct}%`; thumb.style.left = `${pct}%`;
    track.setAttribute('aria-valuenow', Math.round(time));
    track.setAttribute('aria-valuetext', `${fmt(time)} of ${fmt(DURATION)}`);
    $('currentTime').textContent = fmt(time);
    $('playingLabel').textContent = playing ? 'NOW PLAYING' : (time ? 'PAUSED' : 'READY WHEN YOU ARE');
    player.classList.toggle('playing', playing);
    playButton.setAttribute('aria-label', playing ? 'Pause episode' : 'Play episode');
    $('captionIndex').innerHTML = `0${sceneIndex + 1} <span>/ 03</span>`;
    $('captionKicker').textContent = scene.kicker;
    $('captionTitle').textContent = scene.title;
    $('captionText').textContent = scene.text;
    $('momentTime').textContent = `${fmt(scene.start)} — ${fmt(scene.end)}`;
    $('momentName').textContent = scene.name;
    $('transcriptRange').textContent = `${fmt(scene.start)}–${fmt(scene.end)} · ${scene.name}`;
    $('sceneProgressFill').style.width = `${(time - scene.start) / (scene.end - scene.start) * 100}%`;
    $('transcriptCurrent').textContent = scene.transcript;
    document.querySelectorAll('.scene-dot').forEach((dot, i) => dot.classList.toggle('active', i === sceneIndex));
    // Follow the route's actual SVG geometry so the marker travels smoothly between places.
    const route = $('routeLine');
    const progress = clamp(time / SCENES[0].end, 0, 1);
    if (route && route.getTotalLength) {
      const p = route.getPointAtLength(route.getTotalLength() * progress);
      $('activeMarker').setAttribute('transform', `translate(${p.x} ${p.y})`);
      $('routeLine').style.strokeDashoffset = String(740 * (1 - progress));
    }
  }
  function pause() { if (timer) clearInterval(timer); timer = null; playing = false; render(); }
  function play() {
    if (time >= DURATION) time = 0;
    if (playing) return;
    playing = true; render();
    timer = setInterval(() => { time += 0.25 * speed; if (time >= DURATION) { time = DURATION; pause(); } else render(); }, 250);
  }
  function seek(t) { time = clamp(t, 0, DURATION); render(); }
  function positionFromPointer(event) {
    const r = track.getBoundingClientRect();
    seek(((event.clientX - r.left) / r.width) * DURATION);
  }

  playButton.addEventListener('click', () => playing ? pause() : play());
  $('backButton').addEventListener('click', () => seek(time - 15));
  $('forwardButton').addEventListener('click', () => seek(time + 15));
  track.addEventListener('click', positionFromPointer);
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); seek(time + (e.key === 'ArrowLeft' ? -5 : 5)); }
    if (e.key === 'Home') seek(0); if (e.key === 'End') seek(DURATION);
  });
  $('speedButton').addEventListener('click', () => { const speeds = [1, 1.25, 1.5, 2, 0.75]; speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length]; $('speedButton').textContent = `${speed}×`; });
  document.querySelectorAll('.scene-dot').forEach((dot) => dot.addEventListener('click', () => { const s = SCENES[Number(dot.dataset.scene)]; seek(s.start); }));
  document.querySelectorAll('[data-seek]').forEach((button) => button.addEventListener('click', () => { seek(Number(button.dataset.seek)); $('chapters').classList.add('hidden'); }));

  function togglePanel(id, open) { $(id).classList.toggle('hidden', open === undefined ? !$(id).classList.contains('hidden') : !open); }
  $('transcriptButton').addEventListener('click', () => togglePanel('transcriptPanel'));
  $('closeTranscript').addEventListener('click', () => togglePanel('transcriptPanel', false));
  $('chapterButton').addEventListener('click', () => togglePanel('chapters'));
  $('zoomIn').addEventListener('click', () => setZoom(zoom + 0.15));
  $('zoomOut').addEventListener('click', () => setZoom(zoom - 0.15));
  $('resetMap').addEventListener('click', () => setZoom(1));
  function setZoom(value) { zoom = clamp(value, 1, 1.6); document.querySelector('.route-map').style.transform = `scale(${zoom})`; $('zoomLevel').textContent = `${Math.round(zoom * 100)}%`; }

  function showBranch(question) {
    const data = answers[question]; if (!data) return;
    if (branch.classList.contains('hidden')) { branchOrigin = { time, playing }; pause(); }
    if (branchOrigin) { branchOrigin.question = question; }
    $('returnTime').textContent = fmt(branchOrigin.time);
    branchContent.innerHTML = `<div class="branch-eyebrow">${data.eyebrow}</div><h3>What would you like to explore?</h3><p>Ask a question about this place. The episode will stay paused while you explore.</p><form class="branch-form" id="branchForm"><label class="branch-eyebrow" for="branchPrompt">YOUR QUESTION</label><input id="branchPrompt" name="prompt" type="text" maxlength="120" required value="${question}" autocomplete="off"><button class="branch-prompt" type="submit">Explore this question <span>↗</span></button></form><div class="branch-prompts" aria-label="Suggested questions"></div>`;
    const list = branchContent.querySelector('.branch-prompts');
    data.prompts.forEach((prompt) => { const button = document.createElement('button'); button.type = 'button'; button.className = 'branch-prompt'; button.textContent = prompt; button.addEventListener('click', () => submitPrompt(prompt)); list.append(button); });
    branchContent.querySelector('#branchForm').addEventListener('submit', (event) => { event.preventDefault(); submitPrompt(branchContent.querySelector('#branchPrompt').value); });
    branch.classList.remove('hidden'); $('exploreNudge').classList.add('hidden'); $('visualMode').textContent = 'EXPLORING A CLOSER LOOK';
    branchContent.querySelector('#branchPrompt').focus();
  }
  function submitPrompt(rawPrompt) {
    const prompt = rawPrompt.trim(); if (!prompt || !branchOrigin) return;
    const key = Object.keys(answers).find((candidate) => candidate.toLocaleLowerCase() === prompt.toLocaleLowerCase());
    const followup = Object.keys(followups).find((candidate) => candidate.toLocaleLowerCase() === prompt.toLocaleLowerCase());
    if (key) {
      const data = answers[key];
      branchContent.innerHTML = `<div class="branch-eyebrow">${data.eyebrow}</div><h3>${data.title}</h3><p>${data.body}</p><div class="branch-stat"><strong>${data.stat}</strong><span>${data.label}</span></div><div class="branch-source">${data.source}</div>`;
    } else {
      const response = followup ? followups[followup] : `${branchOrigin.answerBody} Here's a little more context: ${prompt} is one of the questions historians consider when tracing Hannibal’s campaign. This prototype offers a short sample response; the episode itself remains at the same moment.`;
      branchContent.replaceChildren();
      const eyebrow = document.createElement('div'); eyebrow.className = 'branch-eyebrow'; eyebrow.textContent = 'A QUICK FOLLOW-UP';
      const heading = document.createElement('h3'); heading.textContent = prompt;
      const body = document.createElement('p'); body.textContent = response;
      const source = document.createElement('div'); source.className = 'branch-source'; source.textContent = 'FIELDNOTE · EXPLORATION PREVIEW';
      branchContent.append(eyebrow, heading, body, source);
    }
    const again = document.createElement('button'); again.type = 'button'; again.className = 'branch-prompt'; again.textContent = '← Ask another question';
    again.addEventListener('click', () => showBranch(branchOrigin.question)); branchContent.append(again);
  }
  function activateExploration(place) {
    const question = place.dataset.explore;
    showBranch(question);
    if (branchOrigin) branchOrigin.answerBody = answers[question]?.body || 'The illustration highlights a key moment in the campaign. Ask a question to see a short, prewritten example response.';
  }
  document.addEventListener('click', (event) => {
    const place = event.target.closest?.('[data-explore]');
    if (place) activateExploration(place);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const place = event.target.closest?.('[data-explore]');
    if (place) { event.preventDefault(); activateExploration(place); }
  });
  function closeBranch(resume) {
    if (branch.classList.contains('hidden')) return;
    branch.classList.add('hidden'); $('visualMode').textContent = 'SIMULATED VISUALS · FOLLOWING THE STORY'; $('exploreNudge').classList.remove('hidden');
    if (resume && branchOrigin) { time = branchOrigin.time; render(); play(); }
    branchOrigin = null;
  }
  $('branchClose').addEventListener('click', () => closeBranch(false));
  $('returnButton').addEventListener('click', () => closeBranch(true));

  const about = $('aboutDialog');
  $('aboutButton').addEventListener('click', () => about.showModal());
  $('closeAbout').addEventListener('click', () => about.close());
  $('gotIt').addEventListener('click', () => about.close());
  about.addEventListener('click', (e) => { if (e.target === about) about.close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (about.open) { about.close(); return; }
    if (!branch.classList.contains('hidden')) { closeBranch(false); return; }
    if (!$('transcriptPanel').classList.contains('hidden')) togglePanel('transcriptPanel', false);
    if (!$('chapters').classList.contains('hidden')) togglePanel('chapters', false);
  });
  $('exploreNudge').addEventListener('click', () => $('exploreNudge').classList.add('hidden'));
  render();
})();
