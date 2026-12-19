/* Sudoku — grilles générées, de plus en plus difficiles. */
(function () {
  const C = '#5b8def';
  const GIVENS = [46, 44, 42, 40, 38, 36, 34, 33, 32, 31, 30, 29, 28, 27, 26];

  App.registerSolo({
    id: 'sudoku', nom: 'Sudoku', couleur: C, icone: 'hash', resume: 'Remplis la grille sans te tromper.',
    niveaux: GIVENS.length, mieux: 'moins', fmt: (v) => App.fmtTime(v),
    regles: [
      'Chaque ligne, chaque colonne et chaque carré de 3 x 3 doit contenir les chiffres de 1 à 9, une seule fois.',
      'Touche une case, puis un chiffre. Le crayon sert à noter des chiffres possibles, sans risque.',
      'Un chiffre faux compte comme une erreur. À la troisième, le niveau est perdu.',
      'Plus on avance, moins il y a de chiffres de départ.',
    ],
    niveau: (n) => ({ but: 'Remplis toute la grille', detail: `${GIVENS[n - 1]} chiffres de départ, 3 erreurs au plus.`, etoiles: ['Grille finie', 'Une erreur au plus', 'Aucune erreur'] }),
    jouer,
  });

  App.css(`
  .sd .body{display:flex;flex-direction:column;padding-top:2px}
  .sd-grid{display:grid;grid-template-columns:repeat(9,1fr);width:min(100%,calc(100vh - 330px));margin:0 auto;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#3a3150;gap:1px;padding:2px}
  .sd-c{background:#201a2b;display:grid;place-items:center;font-family:var(--disp);font-weight:700;font-size:clamp(17px,5.6vw,25px);color:#9fc1ff;position:relative;border:0;padding:0}
  .sd-c.g{color:var(--tx);font-weight:800}
  .sd-c.bx{box-shadow:inset 2px 0 0 #6a5d86}.sd-c.by{box-shadow:inset 0 2px 0 #6a5d86}.sd-c.bx.by{box-shadow:inset 2px 2px 0 #6a5d86}
  .sd-c.zone{background:#272038}
  .sd-c.same{background:#33405f}
  .sd-c.sel{background:#3d5590}
  .sd-c.err{color:#ff6b6f}
  .sd-c .nt{position:absolute;inset:2px;display:grid;grid-template-columns:repeat(3,1fr);font-size:clamp(8px,2.3vw,10.5px);font-weight:700;color:var(--tx3);line-height:1}
  .sd-c .nt i{font-style:normal;display:grid;place-items:center}
  .sd-pad{display:grid;grid-template-columns:repeat(9,1fr);gap:5px;margin-top:14px}
  .sd-pad button{height:54px;border-radius:12px;background:var(--card2);font-family:var(--disp);font-weight:800;font-size:23px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
  .sd-pad button small{font-family:var(--body);font-size:10px;color:var(--tx3);font-weight:600;margin-top:2px}
  .sd-pad button.done{opacity:.25}
  .sd-tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
  .sd-tools .btn{height:46px;font-size:15px}
  .sd-tools .btn.on{background:var(--c-soft);color:var(--c);box-shadow:inset 0 0 0 1.5px var(--c)}
  `);

  /* ---------- génération ---------- */
  function candidates(g, i) {
    const r = Math.floor(i / 9), c = i % 9, br = r - (r % 3), bc = c - (c % 3); const used = new Set();
    for (let k = 0; k < 9; k++) { used.add(g[r * 9 + k]); used.add(g[k * 9 + c]); used.add(g[(br + Math.floor(k / 3)) * 9 + bc + (k % 3)]); }
    const out = []; for (let d = 1; d <= 9; d++) if (!used.has(d)) out.push(d); return out;
  }
  function solveCount(g, limit) {
    let best = -1, bc = null;
    for (let i = 0; i < 81; i++) if (!g[i]) { const c = candidates(g, i); if (!c.length) return 0; if (best < 0 || c.length < bc.length) { best = i; bc = c; if (c.length === 1) break; } }
    if (best < 0) return 1;
    let n = 0; for (const d of bc) { g[best] = d; n += solveCount(g, limit - n); if (n >= limit) break; } g[best] = 0; return n;
  }
  function fill(g) {
    const i = g.indexOf(0); if (i < 0) return true;
    for (const d of App.shuffle(candidates(g, i))) { g[i] = d; if (fill(g)) return true; } g[i] = 0; return false;
  }
  function generate(givens) {
    const sol = new Array(81).fill(0); fill(sol);
    const puz = sol.slice(); let count = 81;
    for (const i of App.shuffle([...Array(81).keys()])) {
      if (count <= givens) break;
      const keep = puz[i]; puz[i] = 0;
      if (solveCount(puz.slice(), 2) !== 1) puz[i] = keep; else count--;
    }
    return { sol, puz };
  }
  App.sudokuGen = generate; // tests

  function jouer(n, ctx) {
    return new Promise((resolve) => {
      const { sol, puz } = generate(GIVENS[n - 1]);
      const val = puz.slice(); const notes = Array.from({ length: 81 }, () => new Set());
      let sel = -1; let pen = false; let errs = 0; let over = false;
      const el = App.screen({
        color: C, cls: 'sd', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['timer', '<b id="tm">0 s</b>'], ['heart', '<b id="er">3 vies</b>', '', 'erw']])}<div class="sd-grid" id="g"></div><div class="sd-pad" id="pad"></div><div class="sd-tools">${App.btn('Crayon', 'pen', { cls: 'ghost', icon: 'pencil', id: 'penb' })}${App.btn('Effacer', 'del', { cls: 'ghost', icon: 'eraser' })}</div>`,
      }, {
        cell: (i) => { if (over) return; sel = +i; paint(); },
        d: (d) => put(+d),
        pen: () => { pen = !pen; el.q('#penb').classList.toggle('on', pen); },
        del: () => { if (over || sel < 0 || puz[sel]) return; if (val[sel] && val[sel] !== sol[sel]) val[sel] = 0; notes[sel].clear(); paint(); },
      });
      const tm = App.chrono(el.q('#tm'));
      function put(d) {
        if (over || sel < 0 || puz[sel] || val[sel] === sol[sel]) return;
        if (pen) { const s = notes[sel]; s.has(d) ? s.delete(d) : s.add(d); App.vibe(8); return paint(); }
        val[sel] = d; notes[sel].clear();
        if (d !== sol[sel]) {
          errs++; App.sfx('bad'); App.vibe([40, 40, 40]);
          if (errs >= 3) { over = true; paint(); tm.stop(); return setTimeout(() => resolve({ ok: false, titre: 'Trois erreurs', detail: 'Une nouvelle grille t’attend.' }), 900); }
        } else {
          App.sfx('tap');
          // efface ce chiffre des notes voisines
          const r = Math.floor(sel / 9), c = sel % 9;
          for (let i = 0; i < 81; i++) { const rr = Math.floor(i / 9), cc = i % 9; if (rr === r || cc === c || (Math.floor(rr / 3) === Math.floor(r / 3) && Math.floor(cc / 3) === Math.floor(c / 3))) notes[i].delete(d); }
          if (val.every((v, i) => v === sol[i])) {
            over = true; const t = tm.stop(); paint(); App.sfx('good');
            return setTimeout(() => resolve({ ok: true, stars: errs === 0 ? 3 : errs === 1 ? 2 : 1, valeur: Math.round(t), detail: `Grille finie en ${App.fmtTime(t)}, ${errs} erreur${errs > 1 ? 's' : ''}.`, conseil: 'Le crayon aide à éviter les erreurs.' }), 700);
          }
        }
        paint();
      }
      function paint() {
        const sr = sel >= 0 ? Math.floor(sel / 9) : -1, sc = sel >= 0 ? sel % 9 : -1; const sv = sel >= 0 ? val[sel] : 0;
        el.q('#g').innerHTML = val.map((v, i) => {
          const r = Math.floor(i / 9), c = i % 9;
          const cls = ['sd-c']; if (puz[i]) cls.push('g'); if (c && c % 3 === 0) cls.push('bx'); if (r && r % 3 === 0) cls.push('by');
          if (sel >= 0 && (r === sr || c === sc || (Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3)))) cls.push('zone');
          if (sv && v === sv && v === sol[i]) cls.push('same'); if (i === sel) cls.push('sel'); if (v && v !== sol[i]) cls.push('err');
          const inner = v ? v : notes[i].size ? `<span class="nt">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<i>${notes[i].has(d) ? d : ''}</i>`).join('')}</span>` : '';
          return `<button class="${cls.join(' ')}" data-act="cell" data-arg="${i}">${inner}</button>`;
        }).join('');
        el.q('#pad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => { const left = 9 - val.filter((v, i) => v === d && v === sol[i]).length; return `<button data-act="d" data-arg="${d}" class="${left ? '' : 'done'}">${d}<small>${left || ''}</small></button>`; }).join('');
        el.q('#er').textContent = App.plur(3 - errs, 'vie'); el.q('#erw').classList.toggle('bad', errs > 0);
      }
      sel = puz.indexOf(0); paint();
    });
  }
})();
