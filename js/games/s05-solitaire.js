/* Solitaire (Klondike) — monte les quatre familles de l'As au Roi. */
(function () {
  const C = '#2f9e75';
  const LV = [{ d: 1, a: 180, b: 130 }, { d: 1, a: 160, b: 120 }, { d: 1, a: 140, b: 110 }, { d: 1, a: 125, b: 100 }, { d: 3, a: 200, b: 150 }, { d: 3, a: 180, b: 135 }, { d: 3, a: 160, b: 120 }, { d: 3, a: 140, b: 110 }];
  const SUITS = ['spade', 'heart', 'diamond', 'club']; /* icônes : spade, heart, diamond, club */
  const RK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'];
  const red = (c) => c.s === 1 || c.s === 2;

  App.registerSolo({
    id: 'solitaire', nom: 'Solitaire', couleur: C, icone: 'spade', resume: 'Range les quatre familles, de l’As au Roi.',
    niveaux: LV.length, mieux: 'moins', fmt: (v) => `${v} coup${v > 1 ? 's' : ''}`,
    regles: [
      'Monte les quatre familles en haut à droite, de l’As jusqu’au Roi.',
      'Dans les colonnes, pose une carte sur une carte d’une unité plus forte et de l’autre couleur : un 6 rouge sur un 7 noir.',
      'Touche une carte : elle part toute seule à la meilleure place possible, avec les cartes posées sur elle.',
      'Seul un Roi peut aller dans une colonne vide. Touche la pioche pour tirer des cartes.',
      'Au niveau 5 et après, on tire trois cartes à la fois. Moins tu fais de coups, plus tu gagnes d’étoiles.',
    ],
    niveau: (k) => { const l = LV[k - 1]; return { but: 'Termine la partie', detail: l.d === 1 ? 'On tire une carte à la fois.' : 'On tire trois cartes à la fois.', etoiles: ['Partie gagnée', `En ${l.a} coups au plus`, `En ${l.b} coups au plus`] }; },
    jouer,
  });

  App.css(`
  .sol .body{padding:4px 10px 10px;position:relative;overflow-y:auto}
  .sol-area{position:relative}
  .sol-k{position:absolute;border-radius:6px;background:#fbf7ef;color:#1d1a22;box-shadow:0 1px 2px rgba(0,0,0,.45);overflow:hidden;transition:top .12s,left .12s}
  .sol-k.r{color:#d13b3b}
  .sol-k .rk{position:absolute;left:3px;top:1px;font-family:var(--disp);font-weight:800;font-size:var(--fs);line-height:1;letter-spacing:-.04em}
  .sol-k .s1{position:absolute;right:2px;top:2px}
  .sol-k .s2{position:absolute;left:50%;bottom:8%;transform:translateX(-50%);opacity:.92}
  .sol-k .ic{fill:currentColor;stroke:none}
  .sol-k.back{background:repeating-linear-gradient(45deg,#2f9e75 0 5px,#268560 5px 10px);box-shadow:inset 0 0 0 2px #fbf7ef,0 1px 2px rgba(0,0,0,.45)}
  .sol-k.sel{outline:3px solid #ffd23f;outline-offset:-1px}
  .sol-slot{position:absolute;border-radius:6px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14);display:grid;place-items:center;color:rgba(255,255,255,.22)}
  .sol-k.shake{animation:shake .35s}
  .sol-foot{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}
  .sol-foot .btn{height:48px;font-size:15px;min-width:0}
  `);

  function deal() {
    const deck = App.shuffle([].concat(...[0, 1, 2, 3].map((s) => Array.from({ length: 13 }, (_, i) => ({ s, r: i + 1, up: false })))));
    const tab = [[], [], [], [], [], [], []];
    for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) tab[j].push(deck.pop());
    tab.forEach((col) => (col[col.length - 1].up = true));
    return { stock: deck, waste: [], found: [[], [], [], []], tab };
  }
  const canFound = (st, c) => { const f = st.found[c.s]; return f.length ? f[f.length - 1].r === c.r - 1 : c.r === 1; };
  const canTab = (col, c) => (col.length ? (() => { const t = col[col.length - 1]; return t.up && red(t) !== red(c) && t.r === c.r + 1; })() : c.r === 13);

  function jouer(k, ctx) {
    return new Promise((resolve) => {
      const L = LV[k - 1]; let st = deal(); let moves = 0; let over = false; const hist = [];
      const el = App.screen({
        color: C, cls: 'sol', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['move', '<b id="mv">0 coup</b>'], ['timer', '<b id="tm">0 s</b>'], ['star', `<b>${L.b}</b> pour 3 étoiles`]])}<div class="sol-area" id="ar"></div>`,
        footer: `<div class="sol-foot">${App.btn('Annuler', 'undo', { cls: 'ghost', icon: 'undo-2' })}${App.btn('Nouvelle donne', 'give', { cls: 'ghost', icon: 'shuffle' })}</div>`,
      }, {
        undo: () => { if (over || !hist.length) return; st = JSON.parse(hist.pop()); App.sfx('tap'); render(); },
        give: async () => { if (over) return; const ok = await App.confirm({ title: 'Abandonner cette donne ?', text: 'Le niveau sera à refaire avec une nouvelle donne.', ok: 'Abandonner', color: C }); if (ok) { over = true; tm.stop(); resolve({ ok: false, titre: 'Donne abandonnée', detail: 'Certaines donnes sont impossibles. Une nouvelle t’attend.' }); } },
      });
      const tm = App.chrono(el.q('#tm'));
      const ar = el.q('#ar'); const W = ar.clientWidth; const gap = 5; const cw = Math.floor((W - gap * 6) / 7); const ch = Math.round(cw * 1.42);
      const fs = Math.round(cw * 0.36) + 'px';
      const x = (i) => i * (cw + gap);
      const save = () => { hist.push(JSON.stringify(st)); if (hist.length > 60) hist.shift(); };

      function cardHtml(c, left, top, data, extra) {
        if (!c.up) return `<div class="sol-k back" style="left:${left}px;top:${top}px;width:${cw}px;height:${ch}px" ${data}></div>`;
        const s = SUITS[c.s];
        return `<div class="sol-k ${red(c) ? 'r' : ''} ${extra || ''}" style="left:${left}px;top:${top}px;width:${cw}px;height:${ch}px;--fs:${fs}" ${data}><span class="rk">${RK[c.r]}</span><span class="s1">${App.icon(s, Math.round(cw * 0.26))}</span><span class="s2">${App.icon(s, Math.round(cw * 0.52))}</span></div>`;
      }
      function render() {
        const avail = Math.max(window.innerHeight - 250, 300);
        let h = '';
        // pioche
        h += `<div class="sol-slot" data-z="stock" style="left:0;top:0;width:${cw}px;height:${ch}px">${App.icon('rotate-ccw', 20)}</div>`;
        if (st.stock.length) h += cardHtml({ up: false }, 0, 0, 'data-z="stock"');
        // défausse : jusqu'à 3 cartes en éventail
        const ws = st.waste.slice(L.d === 3 ? -3 : -1);
        ws.forEach((c, i) => { const top = i === ws.length - 1; h += cardHtml(Object.assign({}, c, { up: true }), x(1) + i * Math.round(cw * 0.36), 0, top ? 'data-z="waste"' : ''); });
        // familles
        st.found.forEach((f, s) => { h += `<div class="sol-slot" style="left:${x(3 + s)}px;top:0;width:${cw}px;height:${ch}px">${App.icon(SUITS[s], Math.round(cw * 0.45))}</div>`; if (f.length) h += cardHtml(f[f.length - 1], x(3 + s), 0, `data-z="found" data-i="${s}"`); });
        // colonnes
        const top0 = ch + 12; let maxH = top0 + ch;
        st.tab.forEach((col, ci) => {
          h += `<div class="sol-slot" data-z="tab" data-i="${ci}" data-j="-1" style="left:${x(ci)}px;top:${top0}px;width:${cw}px;height:${ch}px"></div>`;
          const nUp = col.filter((c) => c.up).length; const nDown = col.length - nUp;
          let du = Math.round(ch * 0.3), dd = Math.round(ch * 0.13);
          const need = nDown * dd + Math.max(0, nUp - 1) * du + ch;
          if (top0 + need > avail) du = Math.max(Math.round(ch * 0.2), Math.floor((avail - top0 - ch - nDown * dd) / Math.max(1, nUp - 1)));
          let y = top0;
          col.forEach((c, j) => { h += cardHtml(c, x(ci), y, `data-z="tab" data-i="${ci}" data-j="${j}"`); y += c.up ? du : dd; });
          maxH = Math.max(maxH, y - (col.length ? (col[col.length - 1].up ? du : dd) : 0) + ch);
        });
        ar.innerHTML = h; ar.style.height = maxH + 10 + 'px';
        el.q('#mv').textContent = App.plur(moves, 'coup');
      }
      function flipTops() { st.tab.forEach((col) => { const t = col[col.length - 1]; if (t && !t.up) t.up = true; }); }
      function done() {
        flipTops(); moves++; render();
        if (st.found.every((f) => f.length === 13)) {
          over = true; const t = tm.stop(); App.sfx('good');
          return setTimeout(() => resolve({ ok: true, stars: moves <= L.b ? 3 : moves <= L.a ? 2 : 1, valeur: moves, detail: `Gagné en ${App.plur(moves, 'coup')} et ${App.fmtTime(t)}.`, conseil: 'Libère d’abord les colonnes qui cachent le plus de cartes.' }), 700);
        }
        // fin automatique quand tout est visible
        if (!st.stock.length && !st.waste.length && st.tab.every((col) => col.every((c) => c.up))) setTimeout(autoFinish, 250);
      }
      function autoFinish() {
        if (over || !el.alive()) return;
        for (let ci = 0; ci < 7; ci++) { const col = st.tab[ci]; const c = col[col.length - 1]; if (c && canFound(st, c)) { st.found[c.s].push(col.pop()); App.sfx('tap'); done(); return; } }
      }
      function shake(node) { if (!node) return; node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); App.vibe(20); }
      function moveFromTab(ci, j, node) {
        const col = st.tab[ci]; const c = col[j]; if (!c.up) return shake(node);
        const run = col.slice(j);
        if (run.length === 1 && canFound(st, c)) { save(); st.found[c.s].push(col.pop()); App.sfx('tap'); return done(); }
        const order = [...Array(7).keys()].filter((d) => d !== ci).sort((a, b) => (st.tab[a].length ? 0 : 1) - (st.tab[b].length ? 0 : 1));
        for (const d of order) {
          if (!st.tab[d].length && j === 0) continue; // un Roi déjà au fond ne change pas de colonne vide
          if (canTab(st.tab[d], c)) { save(); st.tab[d].push(...col.splice(j)); App.sfx('tap'); return done(); }
        }
        shake(node);
      }
      function moveFromWaste(node) {
        const c = st.waste[st.waste.length - 1]; if (!c) return;
        if (canFound(st, c)) { save(); st.found[c.s].push(st.waste.pop()); App.sfx('tap'); return done(); }
        const order = [...Array(7).keys()].sort((a, b) => (st.tab[a].length ? 0 : 1) - (st.tab[b].length ? 0 : 1));
        for (const d of order) if (canTab(st.tab[d], c)) { save(); const w = st.waste.pop(); w.up = true; st.tab[d].push(w); App.sfx('tap'); return done(); }
        shake(node);
      }
      function moveFromFound(s, node) {
        const f = st.found[s]; const c = f[f.length - 1]; if (!c) return;
        for (let d = 0; d < 7; d++) if (canTab(st.tab[d], c)) { save(); st.tab[d].push(f.pop()); App.sfx('tap'); return done(); }
        shake(node);
      }
      function draw() {
        save();
        if (!st.stock.length) { if (!st.waste.length) { hist.pop(); return; } st.stock = st.waste.reverse().map((c) => Object.assign(c, { up: false })); st.waste = []; }
        else { for (let i = 0; i < L.d && st.stock.length; i++) { const c = st.stock.pop(); c.up = true; st.waste.push(c); } }
        App.sfx('tap'); done();
      }
      ar.addEventListener('click', (e) => {
        if (over) return; const n = e.target.closest('[data-z]'); if (!n) return;
        const z = n.dataset.z;
        if (z === 'stock') return draw();
        if (z === 'waste') return moveFromWaste(n);
        if (z === 'found') return moveFromFound(+n.dataset.i, n);
        if (z === 'tab' && +n.dataset.j >= 0) return moveFromTab(+n.dataset.i, +n.dataset.j, n);
      });
      el.api = { get st() { return st; }, set st(v) { st = v; render(); }, draw, moveFromTab, moveFromWaste, done, canFound, canTab }; // tests
      render();
    });
  }
})();
