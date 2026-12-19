/* Mots mêlés — retrouve les mots cachés dans la grille. */
(function () {
  const C = '#d9734e';
  const THEMES = [
    { nom: 'Cuisine d’ici', mots: ['ATTIEKE', 'ALLOCO', 'GARBA', 'FOUTOU', 'PLACALI', 'KEDJENOU', 'BISSAP', 'GOMBO', 'IGNAME', 'MANIOC', 'PIMENT', 'MANGUE', 'PAPAYE', 'BANANE', 'ARACHIDE', 'CLACLO', 'AKPESSI'] },
    { nom: 'Villes de Côte d’Ivoire', mots: ['ABIDJAN', 'BOUAKE', 'KORHOGO', 'DALOA', 'MAN', 'GAGNOA', 'ODIENNE', 'BONDOUKOU', 'ABENGOUROU', 'DIMBOKRO', 'SASSANDRA', 'TOUBA', 'DIVO', 'SEGUELA', 'BOUNDIALI', 'AGBOVILLE', 'LATAHA'] },
    { nom: 'Animaux', mots: ['ELEPHANT', 'LION', 'PANTHERE', 'GIRAFE', 'ZEBRE', 'HYENE', 'SINGE', 'TORTUE', 'SERPENT', 'CROCODILE', 'HIBOU', 'PERROQUET', 'AGOUTI', 'ANTILOPE', 'CHACAL', 'CABRI', 'PINTADE'] },
    { nom: 'À l’école', mots: ['CAHIER', 'STYLO', 'CRAIE', 'TABLEAU', 'REGLE', 'GOMME', 'CARTABLE', 'ELEVE', 'MAITRE', 'LECON', 'DICTEE', 'CLASSE', 'BUREAU', 'LIVRE', 'COMPAS', 'EXAMEN', 'RECREATION'] },
    { nom: 'Musique et fête', mots: ['BALAFON', 'DJEMBE', 'TAMBOUR', 'GUITARE', 'ZOUGLOU', 'REGGAE', 'CHORALE', 'DANSE', 'RYTHME', 'CHANSON', 'GRIOT', 'KORA', 'FLUTE', 'PIANO', 'MICRO', 'MASQUE', 'PAGNE'] },
    { nom: 'Nature', mots: ['BAOBAB', 'FROMAGER', 'PALMIER', 'SAVANE', 'FORET', 'RIVIERE', 'LAGUNE', 'COLLINE', 'PLAGE', 'NUAGE', 'SOLEIL', 'PLUIE', 'ORAGE', 'CACAO', 'COTON', 'HARMATTAN', 'BROUSSE'] },
    { nom: 'Football', mots: ['BALLON', 'GARDIEN', 'ARBITRE', 'PENALTY', 'CORNER', 'STADE', 'MAILLOT', 'COUPE', 'EQUIPE', 'BUTEUR', 'DRIBBLE', 'TRIBUNE', 'SIFFLET', 'CARTON', 'PELOUSE', 'FILET', 'TACLE'] },
  ];
  const D4 = [[0, 1], [1, 0]]; const D6 = [[0, 1], [1, 0], [1, 1], [-1, 1]]; const D8 = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
  const LV = [
    { n: 8, w: 5, d: D4, t: 'droite ou bas' }, { n: 8, w: 6, d: D4, t: 'droite ou bas' }, { n: 9, w: 7, d: D6, t: 'aussi en diagonale' }, { n: 9, w: 8, d: D6, t: 'aussi en diagonale' },
    { n: 10, w: 8, d: D8, t: 'dans tous les sens, même à l’envers' }, { n: 10, w: 9, d: D8, t: 'dans tous les sens' }, { n: 11, w: 10, d: D8, t: 'dans tous les sens' }, { n: 11, w: 11, d: D8, t: 'dans tous les sens' },
    { n: 12, w: 12, d: D8, t: 'dans tous les sens' }, { n: 12, w: 14, d: D8, t: 'dans tous les sens' },
  ];
  const par = (l) => l.w * 12;
  const HUES = ['#ff9f5a', '#5bc0ff', '#7fe3a1', '#f58ad1', '#ffd45a', '#b49bff', '#6ee0d0', '#ff7b7f', '#c8e06e', '#ffb3a1', '#8fb4ff', '#e3a56e', '#9ee6ff', '#f2c4ff'];

  App.registerSolo({
    id: 'motsmeles', nom: 'Mots mêlés', couleur: C, icone: 'search', resume: 'Retrouve tous les mots cachés.',
    niveaux: LV.length, mieux: 'moins', fmt: (v) => App.fmtTime(v),
    regles: [
      'Les mots de la liste sont cachés dans la grille, en ligne droite.',
      'Glisse le doigt de la première à la dernière lettre d’un mot. Tu peux aussi toucher la première lettre, puis la dernière.',
      'Au début, les mots se lisent vers la droite ou vers le bas. Plus loin, en diagonale, puis à l’envers.',
      'Trouve tous les mots. Plus tu vas vite, plus tu gagnes d’étoiles.',
    ],
    niveau: (k) => { const l = LV[k - 1]; return { but: `Trouve les ${l.w} mots`, detail: `Grille de ${l.n} x ${l.n}, mots ${l.t}. Le thème change à chaque partie.`, etoiles: ['Tous les mots trouvés', `En moins de ${App.fmtTime(par(l) * 2)}`, `En moins de ${App.fmtTime(par(l))}`] }; },
    jouer,
  });

  App.css(`
  .mm .body{display:flex;flex-direction:column}
  .mm-theme{text-align:center;font-family:var(--disp);font-weight:800;font-size:18px;margin-bottom:8px}
  .mm-grid{display:grid;gap:2px;width:min(100%,calc(100vh - 330px));margin:0 auto;touch-action:none;user-select:none}
  .mm-c{aspect-ratio:1;border-radius:6px;background:var(--card);display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:clamp(13px,4.3vw,20px);color:var(--tx)}
  .mm-c.f{color:#1a1206}
  .mm-c.cur{background:var(--c);color:var(--c-ink)}
  .mm-c.start{box-shadow:inset 0 0 0 2px var(--c)}
  .mm-list{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 7px;margin-top:12px}
  .mm-list span{padding:4px 9px;border-radius:9px;background:var(--card);font-size:13px;font-weight:700;letter-spacing:.03em;color:var(--tx2)}
  .mm-list span.ok{text-decoration:line-through;opacity:.55}
  `);

  function build(l, words) {
    for (let tries = 0; tries < 60; tries++) {
      const n = l.n; const g = new Array(n * n).fill(''); const placed = [];
      let okAll = true;
      for (const w of words) {
        let ok = false;
        for (let a = 0; a < 300 && !ok; a++) {
          const [dr, dc] = App.pick(l.d); const r0 = App.rand(0, n - 1), c0 = App.rand(0, n - 1);
          const re = r0 + dr * (w.length - 1), ce = c0 + dc * (w.length - 1);
          if (re < 0 || re >= n || ce < 0 || ce >= n) continue;
          const cells = []; let fit = true;
          for (let k = 0; k < w.length; k++) { const i = (r0 + dr * k) * n + c0 + dc * k; if (g[i] && g[i] !== w[k]) { fit = false; break; } cells.push(i); }
          if (!fit) continue;
          cells.forEach((i, k) => (g[i] = w[k])); placed.push({ w, cells }); ok = true;
        }
        if (!ok) { okAll = false; break; }
      }
      if (!okAll) continue;
      const AL = 'AAAEEEEIIOOUURRSSTTNNLLMMCCDPBGFKYZJHV';
      for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = AL[App.rand(0, AL.length - 1)];
      return { g, placed };
    }
    return null;
  }
  App.mmBuild = build;

  function jouer(k, ctx) {
    return new Promise((resolve) => {
      const l = LV[k - 1]; let built = null; let theme;
      while (!built) { theme = App.pick(THEMES); const words = App.sample(theme.mots.filter((w) => w.length <= l.n), l.w).sort((a, b) => b.length - a.length); if (words.length === l.w) built = build(l, words); }
      const { g, placed } = built; const n = l.n; const found = new Map(); let over = false;
      const el = App.screen({
        color: C, cls: 'mm', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['timer', '<b id="tm">0 s</b>'], ['search', `<b id="nf">0</b> / ${placed.length} mots`], ['star', `<b>${App.fmtTime(par(l))}</b> pour 3 étoiles`]])}<div class="mm-theme">${App.esc(theme.nom)}</div><div class="mm-grid" id="g" style="grid-template-columns:repeat(${n},1fr)">${g.map((ch, i) => `<div class="mm-c" data-i="${i}">${ch}</div>`).join('')}</div><div class="mm-list" id="ls"></div>`,
      });
      const tm = App.chrono(el.q('#tm'));
      const cells = el.qa('.mm-c');
      function line(a, b) {
        const ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n; const dr = Math.sign(rb - ra), dc = Math.sign(cb - ca);
        const len = Math.max(Math.abs(rb - ra), Math.abs(cb - ca));
        if (!(ra === rb || ca === cb || Math.abs(rb - ra) === Math.abs(cb - ca))) return null;
        return Array.from({ length: len + 1 }, (_, k) => (ra + dr * k) * n + ca + dc * k);
      }
      function paint(cur) {
        cells.forEach((c, i) => { c.className = 'mm-c'; c.style.background = ''; });
        found.forEach((hue, w) => { placed.find((p) => p.w === w).cells.forEach((i) => { cells[i].classList.add('f'); cells[i].style.background = hue; }); });
        if (cur) cur.forEach((i) => { cells[i].classList.add('cur'); cells[i].style.background = ''; });
        if (pend != null && !cur) cells[pend].classList.add('start');
        el.q('#ls').innerHTML = placed.map((p) => `<span class="${found.has(p.w) ? 'ok' : ''}">${p.w}</span>`).join('');
        el.q('#nf').textContent = found.size;
      }
      function attempt(a, b) {
        const ln = line(a, b); if (!ln) return false;
        const hit = placed.find((p) => !found.has(p.w) && p.cells.length === ln.length && (p.cells.every((c, i) => c === ln[i]) || p.cells.every((c, i) => c === ln[ln.length - 1 - i])));
        if (!hit) { App.sfx('bad'); App.vibe(20); return false; }
        found.set(hit.w, HUES[found.size % HUES.length]); App.sfx('good'); App.vibe(25);
        if (found.size === placed.length) {
          over = true; const t = tm.stop(); paint();
          setTimeout(() => resolve({ ok: true, stars: t <= par(l) ? 3 : t <= par(l) * 2 ? 2 : 1, valeur: Math.round(t), detail: `${placed.length} mots trouvés en ${App.fmtTime(t)}.`, conseil: 'Cherche d’abord les lettres rares, comme K, Z ou J.' }), 700);
        }
        return true;
      }
      let start = null; let pend = null; let last = null; let moved = false;
      const idxAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const c = t && t.closest && t.closest('.mm-c'); return c ? +c.dataset.i : null; };
      const gr = el.q('#g');
      gr.addEventListener('pointerdown', (e) => { if (over) return; const i = idxAt(e); if (i == null) return; e.preventDefault(); start = i; last = i; moved = false; paint([i]); });
      gr.addEventListener('pointermove', (e) => { if (start == null || over) return; const i = idxAt(e); if (i == null || i === last) return; last = i; moved = true; const ln = line(start, i); paint(ln || [start]); });
      const up = () => {
        if (start == null || over) return; const a = start; const b = last; start = null;
        if (!moved || a === b) {
          if (pend != null && pend !== a) { const p = pend; pend = null; attempt(p, a); paint(); return; }
          pend = pend === a ? null : a; paint(); return;
        }
        pend = null; attempt(a, b); paint();
      };
      gr.addEventListener('pointerup', up); gr.addEventListener('pointercancel', () => { start = null; paint(); });
      el.attempt = (a, b) => { const r = attempt(a, b); paint(); return r; }; el.placed = placed; // tests
      paint();
    });
  }
})();
