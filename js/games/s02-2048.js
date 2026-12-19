/* 2048 — fais glisser les tuiles, fusionne les mêmes nombres, atteins la tuile visée. */
(function () {
  const C = '#e0a03a';
  const LV = [
    { n: 4, t: 64 }, { n: 4, t: 128 }, { n: 4, t: 256 }, { n: 3, t: 64 }, { n: 4, t: 512 },
    { n: 3, t: 128 }, { n: 4, t: 1024 }, { n: 3, t: 256 }, { n: 4, t: 2048 },
  ];
  const par = (l) => Math.round(l.t * 0.62);

  App.registerSolo({
    id: '2048', nom: '2048', couleur: C, icone: 'grid-2x2', resume: 'Fusionne les tuiles jusqu’au nombre visé.',
    niveaux: LV.length, mieux: 'moins', fmt: (v) => `${v} coup${v > 1 ? 's' : ''}`,
    regles: [
      'Glisse le doigt vers le haut, le bas, la gauche ou la droite : toutes les tuiles partent dans ce sens.',
      'Deux tuiles du même nombre qui se touchent fusionnent en une seule, qui vaut leur somme.',
      'Après chaque coup, une nouvelle tuile 2 ou 4 apparaît.',
      'Atteins la tuile visée avant que la grille soit bloquée. Moins tu fais de coups, plus tu gagnes d’étoiles.',
    ],
    niveau: (k) => { const l = LV[k - 1]; return { but: `Atteins la tuile ${l.t}`, detail: `Grille de ${l.n} x ${l.n}.`, etoiles: ['Tuile atteinte', `En ${Math.round(par(l) * 1.25)} coups au plus`, `En ${par(l)} coups au plus`] }; },
    jouer,
  });

  const COL = { 2: ['#efe4d6', '#3b2f22'], 4: ['#ecd9bd', '#3b2f22'], 8: ['#f2a65a', '#fff'], 16: ['#f08a4b', '#fff'], 32: ['#ef6c4a', '#fff'], 64: ['#e9503a', '#fff'], 128: ['#edcf72', '#fff'], 256: ['#edcb5f', '#fff'], 512: ['#edc850', '#fff'], 1024: ['#e8bb3a', '#fff'], 2048: ['#e6b12c', '#fff'], 4096: ['#4fb8a4', '#fff'] };
  App.css(`
  .g2 .body{display:flex;flex-direction:column;touch-action:none}
  .g2-board{position:relative;width:min(100%,calc(100vh - 290px));margin:10px auto 0;aspect-ratio:1;border-radius:16px;background:#3a3046;padding:var(--gp);touch-action:none}
  .g2-cell{position:absolute;border-radius:10px;background:rgba(255,255,255,.06)}
  .g2-t{position:absolute;border-radius:10px;display:grid;place-items:center;font-family:var(--disp);font-weight:800;transition:transform .11s ease;will-change:transform}
  .g2-t.new{animation:g2new .16s ease}
  .g2-t.mg{animation:g2mg .16s ease}
  @keyframes g2new{from{opacity:0;scale:.4}to{opacity:1;scale:1}}
  @keyframes g2mg{50%{scale:1.14}}
  .g2-goal{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:4px;color:var(--tx2);font-size:14px}
  .g2-goal b{display:inline-grid;place-items:center;min-width:44px;height:30px;padding:0 8px;border-radius:8px;font-family:var(--disp);font-size:16px}
  .g2-hint{text-align:center;color:var(--tx3);font-size:13px;margin-top:auto;padding-top:12px}
  `);

  function slide(grid, n, dir) {
    // dir : 0 gauche, 1 droite, 2 haut, 3 bas. Renvoie { grid, moved, merged: [idx], gain, moves: [{from,to}] }
    const out = new Array(n * n).fill(0); let moved = false; const merged = []; const moves = []; let gain = 0;
    for (let a = 0; a < n; a++) {
      const idx = []; for (let b = 0; b < n; b++) { const k = dir < 2 ? b : b; let r, c; if (dir === 0) { r = a; c = k; } else if (dir === 1) { r = a; c = n - 1 - k; } else if (dir === 2) { r = k; c = a; } else { r = n - 1 - k; c = a; } idx.push(r * n + c); }
      let pos = 0; let last = -1; // last : position dans idx de la dernière tuile posée non fusionnée
      for (let b = 0; b < n; b++) {
        const v = grid[idx[b]]; if (!v) continue;
        if (last >= 0 && out[idx[last]] === v) { out[idx[last]] = v * 2; gain += v * 2; merged.push(idx[last]); moves.push({ from: idx[b], to: idx[last] }); last = -1; moved = true; continue; }
        out[idx[pos]] = v; moves.push({ from: idx[b], to: idx[pos] }); if (pos !== b) moved = true; last = pos; pos++;
      }
    }
    return { grid: out, moved, merged, moves, gain };
  }
  const canMove = (g, n) => [0, 1, 2, 3].some((d) => slide(g, n, d).moved);
  App.g2slide = slide;

  function jouer(k, ctx) {
    return new Promise((resolve) => {
      const L = LV[k - 1]; const n = L.n; const gap = n === 5 ? 6 : 8;
      let grid = new Array(n * n).fill(0); let moves = 0; let over = false; let busy = false;
      const el = App.screen({
        color: C, cls: 'g2', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['move', '<b id="mv">0 coup</b>'], ['trophy', `<b id="mx">2</b>`, '', ''], ['star', `<b>${par(L)}</b> pour 3 étoiles`]])}<div class="g2-goal">Objectif ${tileHtml(L.t, 'b')}</div><div class="g2-board" id="bd" style="--gp:${gap}px"></div><p class="g2-hint">Glisse le doigt sur la grille</p>`,
      });
      const bd = el.q('#bd');
      const W = bd.clientWidth - 2 * gap; const cs = (W - gap * (n - 1)) / n;
      const at = (i) => `translate(${(i % n) * (cs + gap)}px,${Math.floor(i / n) * (cs + gap)}px)`;
      bd.innerHTML = Array.from({ length: n * n }, (_, i) => `<div class="g2-cell" style="width:${cs}px;height:${cs}px;left:${gap}px;top:${gap}px;transform:${at(i)}"></div>`).join('');
      let tiles = {}; // index -> element
      function tileHtml(v, tag) { const [bg, fg] = COL[v] || ['#3c3a3a', '#fff']; return `<${tag} style="background:${bg};color:${fg}">${v}</${tag}>`; }
      function mk(i, v, cls) {
        const t = document.createElement('div'); t.className = 'g2-t ' + (cls || '');
        const [bg, fg] = COL[v] || ['#2b2b2b', '#fff'];
        Object.assign(t.style, { width: cs + 'px', height: cs + 'px', left: gap + 'px', top: gap + 'px', transform: at(i), background: bg, color: fg, fontSize: `${cs * (v >= 1000 ? 0.3 : v >= 100 ? 0.36 : 0.44)}px` });
        t.textContent = v; bd.appendChild(t); return t;
      }
      function spawn() {
        const free = grid.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (!free.length) return;
        const i = App.pick(free); grid[i] = Math.random() < 0.9 ? 2 : 4; tiles[i] = mk(i, grid[i], 'new');
      }
      function move(dir) {
        if (over || busy) return;
        const r = slide(grid, n, dir); if (!r.moved) return;
        busy = true; moves++;
        const old = tiles; tiles = {};
        r.moves.forEach(({ from, to }) => { const t = old[from]; if (t) { t.style.transform = at(to); t.dataset.to = to; } });
        App.vibe(6);
        setTimeout(() => {
          Object.values(old).forEach((t) => t.remove());
          grid = r.grid;
          grid.forEach((v, i) => { if (v) tiles[i] = mk(i, v, r.merged.includes(i) ? 'mg' : ''); });
          if (r.merged.length) App.sfx('tap');
          spawn();
          const mx = Math.max(...grid);
          el.q('#mv').textContent = App.plur(moves, 'coup'); el.q('#mx').textContent = mx;
          busy = false;
          if (mx >= L.t) { over = true; App.sfx('good'); const p = par(L); return setTimeout(() => resolve({ ok: true, stars: moves <= p ? 3 : moves <= Math.round(p * 1.25) ? 2 : 1, valeur: moves, detail: `Tuile ${L.t} atteinte en ${App.plur(moves, 'coup')}.`, conseil: 'Garde ta plus grosse tuile dans un coin.' }), 600); }
          if (!canMove(grid, n)) { over = true; return setTimeout(() => resolve({ ok: false, titre: 'Grille bloquée', detail: `Ta plus grosse tuile : ${mx}. Il fallait ${L.t}.` }), 800); }
        }, 120);
      }
      // gestes
      let sx = 0, sy = 0, act = false;
      el.q('.body').addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; act = true; });
      el.q('.body').addEventListener('pointerup', (e) => {
        if (!act) return; act = false; const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 0 : 1); else move(dy < 0 ? 2 : 3);
      });
      const key = (e) => { if (!el.alive()) return window.removeEventListener('keydown', key); const m = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 }[e.key]; if (m != null) { e.preventDefault(); move(m); } };
      window.addEventListener('keydown', key);
      el.move = move; // tests
      spawn(); spawn();
      el.q('#mx').textContent = Math.max(...grid);
    });
  }
})();
