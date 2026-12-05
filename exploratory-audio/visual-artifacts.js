(() => {
  const alpine = `
    <section class="artifact-frame artifact-alpine" aria-label="Alpine crossing elevation profile">
      <svg class="artifact-chart" viewBox="0 0 920 430" role="img" aria-labelledby="artifact-alpine-title artifact-alpine-desc" preserveAspectRatio="xMidYMid meet">
        <title id="artifact-alpine-title">Across the Alps: an elevation profile</title>
        <desc id="artifact-alpine-desc">A schematic fifteen day journey from the Rhone valley, over a high pass with an illustrative elevation near 2,500 metres, then down into Italy. The exact pass is debated.</desc>
        <defs>
          <linearGradient id="artifact-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dce7df"/><stop offset="1" stop-color="#f0ebdc"/></linearGradient>
          <linearGradient id="artifact-slope" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#aab49b"/><stop offset="1" stop-color="#cdd0b7"/></linearGradient>
          <marker id="artifact-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8z" fill="#b86f48"/></marker>
        </defs>
        <style>
          .artifact-alpine .artifact-label{font:500 13px 'DM Mono',monospace;letter-spacing:1px;fill:#626b5e}
          .artifact-alpine .artifact-small{font:11px 'DM Mono',monospace;letter-spacing:.5px;fill:#828678}
          .artifact-alpine .artifact-strong{font:600 14px 'DM Sans',Arial,sans-serif;fill:#39483b}
          .artifact-alpine .artifact-axis{stroke:#9b9d8d;stroke-width:1}
          .artifact-alpine .artifact-grid{stroke:#fffdf5;stroke-width:1;opacity:.72}
          .artifact-alpine .artifact-marker{fill:#f6f1e4;stroke:#ae6d49;stroke-width:2}
          .artifact-alpine .artifact-route{fill:none;stroke:#b86f48;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
          .artifact-alpine .artifact-terrain{fill:url(#artifact-slope)}
          .artifact-alpine .artifact-hotspot{cursor:pointer;outline:none}
          .artifact-alpine .artifact-hotspot:focus .artifact-hotspot-ring,.artifact-alpine .artifact-hotspot:hover .artifact-hotspot-ring{stroke:#536a54;stroke-width:3;fill:#f6f1e4}
          .artifact-alpine .artifact-hotspot-ring{fill:transparent;stroke:transparent;stroke-width:2}
        </style>
        <rect x="0" y="0" width="920" height="430" rx="12" fill="url(#artifact-sky)"/>
        <path d="M0 212 85 175 142 197 222 116 276 174 347 77 406 141 480 52 538 115 596 84 668 172 722 135 785 205 850 162 920 193V330H0Z" fill="#d3d7c6" opacity=".56"/>
        <path d="m222 116 22 25 18-6m85-58 25 29 19-5m89-49 25 28 20-7m73 35 23 25 21-8" fill="none" stroke="#f7f4e8" stroke-width="4" opacity=".8"/>
        <path class="artifact-grid" d="M72 286H868M72 234H868M72 182H868"/>
        <path class="artifact-terrain" d="M72 295 166 280 270 249 370 193 474 120 529 96 581 138 657 204 752 249 868 280V316H72Z"/>
        <path class="artifact-route" d="M72 295 166 280 270 249 370 193 474 120 529 96 581 138 657 204 752 249 868 280"/>
        <path d="M529 79v-27h76" fill="none" stroke="#8b8c7b" stroke-width="1.2"/>
        <text x="612" y="55" class="artifact-strong">PASS · ~2,500 m*</text>
        <text x="612" y="73" class="artifact-small">illustrative elevation</text>
        <g>
          <circle class="artifact-marker" cx="72" cy="295" r="7"/><circle class="artifact-marker" cx="270" cy="249" r="7"/><circle class="artifact-marker" cx="474" cy="120" r="7"/><circle class="artifact-marker" cx="657" cy="204" r="7"/><circle class="artifact-marker" cx="868" cy="280" r="7"/>
          <text x="72" y="326" text-anchor="start" class="artifact-strong">RHONE</text><text x="72" y="344" class="artifact-small">valley · day 1</text>
          <text x="270" y="279" text-anchor="middle" class="artifact-strong">ASCENT</text><text x="270" y="297" text-anchor="middle" class="artifact-small">rock · rain</text>
          <text x="474" y="153" text-anchor="middle" class="artifact-strong">THE PASS</text><text x="474" y="171" text-anchor="middle" class="artifact-small">day 9–10</text>
          <text x="657" y="235" text-anchor="middle" class="artifact-strong">DESCENT</text><text x="657" y="253" text-anchor="middle" class="artifact-small">ice · landslides</text>
          <text x="868" y="311" text-anchor="end" class="artifact-strong">ITALY</text><text x="868" y="329" text-anchor="end" class="artifact-small">day 15</text>
        </g>
        <path class="artifact-axis" d="M72 359H868"/><path d="M72 355v8m796-8v8" class="artifact-axis"/>
        <text x="470" y="387" text-anchor="middle" class="artifact-label">15 DAYS · SCHEMATIC PROFILE</text>
        <text x="28" y="202" transform="rotate(-90 28 202)" text-anchor="middle" class="artifact-small">ELEVATION</text>
        <g class="artifact-hotspot" role="button" tabindex="0" data-explore="What made crossing the Alps so difficult?" aria-label="Explore what made crossing the Alps so difficult">
          <circle class="artifact-hotspot-ring" cx="529" cy="96" r="20"/><circle cx="529" cy="96" r="5" fill="#ae6d49"/>
        </g>
      </svg>
      <div class="artifact-mobile" aria-label="Schematic Alpine crossing: ascent, pass, and descent">
        <div class="artifact-mobile-head"><span>ALPINE CROSSING · 218 BCE</span><strong>15 days over the mountains</strong></div>
        <div class="artifact-steps" aria-label="Four stages of the crossing">
          <div><b>01 · VALLEY</b><span>Rhone</span></div><i aria-hidden="true">↗</i>
          <div><b>02 · ASCENT</b><span>Rock and rain</span></div><i aria-hidden="true">↗</i>
          <div class="artifact-pass"><b>03 · HIGH PASS</b><span>~2,500 m*</span></div><i aria-hidden="true">↘</i>
          <div><b>04 · DESCENT</b><span>Into Italy</span></div>
        </div>
        <p class="artifact-mobile-caveat">*Illustrative elevation. Exact pass is debated.</p>
        <button class="artifact-explore" type="button" data-explore="What made crossing the Alps so difficult?" aria-label="Explore what made crossing the Alps so difficult">Explore the crossing <span aria-hidden="true">↗</span></button>
      </div>
      <div class="artifact-note"><span class="artifact-kicker">THE CROSSING · 218 BCE</span><span>Pass location debated; elevation is illustrative. Polybius, Histories 3.50–56.</span></div>
      <style>
        .artifact-frame{position:absolute;inset:0;z-index:0;overflow:hidden;background:#e8e6d9;color:#39483b}
        .artifact-chart{display:block;width:100%;height:100%;padding:18px 18px 75px}
        .artifact-note{position:absolute;left:26px;bottom:22px;display:grid;gap:5px;max-width:75%;font:12px/1.4 'DM Sans',Arial,sans-serif;color:#697165}
        .artifact-kicker{font:500 9px 'DM Mono',monospace;letter-spacing:1.3px;color:#848879}
        .artifact-mobile{display:none}
        .artifact-explore{border:1px solid #aeb8a2;border-radius:5px;background:#f4f3e9;color:#405343;padding:9px 11px;font:600 12px 'DM Sans',Arial,sans-serif;text-align:left;cursor:pointer}
        .artifact-explore span{float:right}
        @media(max-width:600px){.artifact-chart{display:none}.artifact-mobile{display:grid;gap:10px;position:absolute;inset:0 0 65px;padding:14px 17px 10px;align-content:center;background:linear-gradient(155deg,#dce7df,#f0ebdc 66%,#d3d7c6);color:#39483b}.artifact-mobile-head{display:grid;gap:6px}.artifact-mobile-head span{font:500 9px 'DM Mono',monospace;letter-spacing:1.2px;color:#798273}.artifact-mobile-head strong{font:600 18px/1.2 'DM Sans',Arial,sans-serif}.artifact-steps{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:7px}.artifact-steps>div{display:grid;gap:4px;padding:10px 9px;border:1px solid #c6cbbb;border-radius:6px;background:#f6f4e9d9;min-height:57px}.artifact-steps>i{display:none}.artifact-steps b{font:600 9px 'DM Mono',monospace;letter-spacing:.5px;color:#56644e}.artifact-steps span{font:12px 'DM Sans',Arial,sans-serif;color:#4b5348}.artifact-steps .artifact-pass{border-color:#b98661;background:#f8efe3}.artifact-mobile-caveat{margin:0;font:11px/1.35 'DM Sans',Arial,sans-serif;color:#697165}.artifact-frame .artifact-note{left:16px;bottom:10px;font-size:9px;max-width:calc(100% - 30px);gap:2px}.artifact-frame .artifact-kicker{font-size:8px}.artifact-explore{padding:8px 10px}}
      </style>
    </section>`;

  const cannae = `
    <section class="artifact-frame artifact-cannae" aria-label="Battle of Cannae tactical formation">
      <svg class="artifact-chart" viewBox="0 0 920 430" role="img" aria-labelledby="artifact-cannae-title artifact-cannae-desc" preserveAspectRatio="xMidYMid meet">
        <title id="artifact-cannae-title">Cannae: the double envelopment</title>
        <desc id="artifact-cannae-desc">The Iberian and Celtic crescent center yields as African infantry on both wings attacks the Roman flanks. After routing opposing cavalry, Hasdrubal's cavalry moves behind the Roman force to complete the encirclement.</desc>
        <defs>
          <marker id="artifact-red-arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0 9 4.5 0 9z" fill="#a95645"/></marker>
          <marker id="artifact-green-arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0 9 4.5 0 9z" fill="#647455"/></marker>
        </defs>
        <style>
          .artifact-cannae .artifact-label{font:500 12px 'DM Mono',monospace;letter-spacing:1px;fill:#666c5d}
          .artifact-cannae .artifact-small{font:10px 'DM Mono',monospace;letter-spacing:.5px;fill:#868879}
          .artifact-cannae .artifact-title{font:600 14px 'DM Sans',Arial,sans-serif;fill:#41483c}
          .artifact-cannae .artifact-roman{fill:#b56b57;stroke:#8f4e40;stroke-width:1}
          .artifact-cannae .artifact-center{fill:#87916e;stroke:#66714f;stroke-width:1}
          .artifact-cannae .artifact-wing{fill:#c79a63;stroke:#987447;stroke-width:1}
          .artifact-cannae .artifact-arrow-red{fill:none;stroke:#a95645;stroke-width:3;stroke-dasharray:7 5;marker-end:url(#artifact-red-arrow)}
          .artifact-cannae .artifact-arrow-green{fill:none;stroke:#647455;stroke-width:3;marker-end:url(#artifact-green-arrow)}
          .artifact-cannae .artifact-hotspot{cursor:pointer;outline:none}
          .artifact-cannae .artifact-hotspot:focus .artifact-hotspot-ring,.artifact-cannae .artifact-hotspot:hover .artifact-hotspot-ring{stroke:#536a54;stroke-width:3;fill:#f6f1e4}
          .artifact-cannae .artifact-hotspot-ring{fill:transparent;stroke:transparent;stroke-width:2}
        </style>
        <rect width="920" height="430" rx="12" fill="#ece9dc"/>
        <path d="M44 68H876M44 362H876" stroke="#d7d2c1" stroke-width="1" stroke-dasharray="2 7"/>
        <text x="460" y="38" text-anchor="middle" class="artifact-small">NORTH · AUFIDUS RIVER</text>
        <text x="460" y="408" text-anchor="middle" class="artifact-small">SOUTH · OPEN PLAIN</text>
        <text x="460" y="92" text-anchor="middle" class="artifact-label">CARTHAGINIAN LINE</text>
        <!-- The crescent bends back at both shoulders. -->
        <path d="M201 158 Q350 117 460 145 Q570 117 719 158" fill="none" stroke="#87916e" stroke-width="34" stroke-linecap="round"/>
        <path d="M201 158 Q350 117 460 145 Q570 117 719 158" fill="none" stroke="#e1e4d4" stroke-width="2" stroke-dasharray="5 7" opacity=".8"/>
        <text x="460" y="137" text-anchor="middle" class="artifact-title">IBERIAN + CELTIC CENTER</text>
        <text x="460" y="174" text-anchor="middle" class="artifact-small">crescent bends back as Romans press</text>
        <!-- Roman blocks press into the center. -->
        <g class="artifact-roman">
          <rect x="330" y="248" width="260" height="44" rx="5"/><path d="M352 248v44m26-44v44m26-44v44m26-44v44m26-44v44m26-44v44m26-44v44m26-44v44" stroke="#f1dfd7" stroke-width="2" opacity=".75"/>
          <rect x="359" y="303" width="202" height="32" rx="4" opacity=".82"/><path d="M380 303v32m26-32v32m26-32v32m26-32v32m26-32v32m26-32v32m26-32v32" stroke="#f1dfd7" stroke-width="2" opacity=".75"/>
        </g>
        <text x="460" y="361" text-anchor="middle" class="artifact-title">ROMAN LEGIONS · DENSE CENTER</text>
        <path class="artifact-arrow-red" d="M460 235v-37"/><text x="478" y="224" class="artifact-small">advance</text>
        <!-- African infantry wings strike the advancing Roman flanks. -->
        <g class="artifact-wing"><rect x="224" y="174" width="88" height="32" rx="5"/><path d="M241 174v32m20-32v32m20-32v32m20-32v32" stroke="#f3e5c9" stroke-width="2"/><rect x="608" y="174" width="88" height="32" rx="5"/><path d="M625 174v32m20-32v32m20-32v32m20-32v32" stroke="#f3e5c9" stroke-width="2"/></g>
        <text x="268" y="164" text-anchor="middle" class="artifact-small">AFRICAN WING</text><text x="652" y="164" text-anchor="middle" class="artifact-small">AFRICAN WING</text>
        <path class="artifact-arrow-green" d="M279 208 Q300 232 333 264"/><path class="artifact-arrow-green" d="M641 208 Q620 232 587 264"/>
        <text x="460" y="238" text-anchor="middle" class="artifact-small">INFANTRY ATTACKS ROMAN FLANKS</text>
        <!-- Cavalry sit beyond the line; Hasdrubal's force closes from behind. -->
        <g class="artifact-wing"><rect x="96" y="142" width="76" height="34" rx="6"/><path d="M109 142v34m19-34v34m19-34v34" stroke="#f3e5c9" stroke-width="2"/><rect x="748" y="142" width="76" height="34" rx="6"/><path d="M761 142v34m19-34v34m19-34v34" stroke="#f3e5c9" stroke-width="2"/></g>
        <text x="134" y="126" text-anchor="middle" class="artifact-title">CAVALRY</text><text x="786" y="126" text-anchor="middle" class="artifact-title">HASDRUBAL'S CAVALRY</text>
        <path class="artifact-arrow-red" d="M133 183 C78 247 112 324 227 346"/><path class="artifact-arrow-red" d="M787 183 C842 247 808 324 693 346"/>
        <path class="artifact-arrow-red" d="M228 346 Q460 374 692 346"/>
        <text x="460" y="386" text-anchor="middle" class="artifact-label">INFANTRY WINGS STRIKE · CAVALRY CLOSES REAR · 216 BCE</text>
        <g class="artifact-hotspot" role="button" tabindex="0" data-explore="Why was the Battle of Cannae such a turning point?" aria-label="Explore why the Battle of Cannae was such a turning point">
          <circle class="artifact-hotspot-ring" cx="460" cy="206" r="17"/><circle cx="460" cy="206" r="5" fill="#647455"/>
        </g>
      </svg>
      <div class="artifact-mobile" aria-label="Cannae battle sequence">
        <div class="artifact-mobile-head"><span>CANNAE · 216 BCE</span><strong>Three moves, one trap</strong></div>
        <div class="artifact-battle-steps">
          <div><b>1 · CENTER YIELDS</b><span>Iberian + Celtic crescent bends back</span></div>
          <i aria-hidden="true">↓</i>
          <div><b>2 · WINGS ATTACK</b><span>African infantry strikes Roman flanks</span></div>
          <i aria-hidden="true">↓</i>
          <div><b>3 · CAVALRY CLOSES</b><span>Hasdrubal's cavalry moves behind</span></div>
        </div>
        <button class="artifact-explore" type="button" data-explore="Why was the Battle of Cannae such a turning point?" aria-label="Explore why the Battle of Cannae was such a turning point">Explore why Cannae mattered <span aria-hidden="true">↗</span></button>
      </div>
      <div class="artifact-note"><span class="artifact-kicker">CANNAE · 216 BCE</span><span>African infantry strikes the flanks; Hasdrubal's cavalry closes behind. Polybius, Histories 3.115–116.</span></div>
      <style>
        .artifact-frame{position:absolute;inset:0;z-index:0;overflow:hidden;background:#e8e6d9;color:#39483b}
        .artifact-chart{display:block;width:100%;height:100%;padding:18px 18px 75px}
        .artifact-note{position:absolute;left:26px;bottom:22px;display:grid;gap:5px;max-width:75%;font:12px/1.4 'DM Sans',Arial,sans-serif;color:#697165}
        .artifact-kicker{font:500 9px 'DM Mono',monospace;letter-spacing:1.3px;color:#848879}
        .artifact-mobile{display:none}
        .artifact-battle-steps{display:grid;justify-items:center;gap:3px}
        .artifact-battle-steps>div{width:100%;display:grid;gap:4px;padding:9px 10px;border-left:3px solid #87916e;background:#f6f4e9d9;border-radius:0 5px 5px 0}
        .artifact-battle-steps b{font:600 10px 'DM Mono',monospace;letter-spacing:.6px;color:#56644e}
        .artifact-battle-steps span{font:12px/1.3 'DM Sans',Arial,sans-serif;color:#4b5348}
        .artifact-battle-steps i{font:18px 'DM Sans',Arial,sans-serif;line-height:1;color:#a95645}
        .artifact-explore{border:1px solid #aeb8a2;border-radius:5px;background:#f4f3e9;color:#405343;padding:9px 11px;font:600 12px 'DM Sans',Arial,sans-serif;text-align:left;cursor:pointer}
        .artifact-explore span{float:right}
        @media(max-width:600px){.artifact-chart{display:none}.artifact-mobile{display:grid;gap:8px;position:absolute;inset:0 0 65px;padding:12px 17px 8px;align-content:center;background:linear-gradient(160deg,#ece9dc,#e3e2d3 65%,#d8d9c9);color:#39483b}.artifact-mobile-head{display:grid;gap:5px}.artifact-mobile-head span{font:500 9px 'DM Mono',monospace;letter-spacing:1.2px;color:#798273}.artifact-mobile-head strong{font:600 18px/1.2 'DM Sans',Arial,sans-serif}.artifact-battle-steps{gap:1px}.artifact-battle-steps>div{padding:7px 9px}.artifact-battle-steps span{font-size:12px}.artifact-frame .artifact-note{left:16px;bottom:10px;font-size:9px;max-width:calc(100% - 30px);gap:2px}.artifact-frame .artifact-kicker{font-size:8px}.artifact-explore{padding:8px 10px}}
      </style>
    </section>`;

  window.VisualArtifacts = {
    render(sceneIndex, host) {
      if (!host || (sceneIndex !== 1 && sceneIndex !== 2)) return;
      host.innerHTML = sceneIndex === 1 ? alpine : cannae;
    }
  };
})();
