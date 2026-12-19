/* Taquin — remets les numéros dans l'ordre en faisant glisser les pièces. */
(function () {
  const C = '#b86bd6';
  const LV = [{ n: 3, k: 12 }, { n: 3, k: 20 }, { n: 3, k: 30 }, { n: 3, k: 60 }, { n: 4, k: 30 }, { n: 4, k: 50 }, { n: 4, k: 80 }, { n: 4, k: 150 }, { n: 5, k: 60 }, { n: 5, k: 150 }];
  const par = (l) => (l.n === 3 && l.k >= 30 ? 30 : l.k);

  App.registerSolo({
    id: 'taquin', nom: 'Taquin', couleur: C, icone: 'puzzle', resume: 'Fais glisser les pièces dans l’ordre.',
    niveaux: LV.length, mieux: 'moins', fmt: (v) => `${v} coup${v > 1 ? 's' : ''}`,
    regles: [
      'Les pièces numérotées sont mélangées. Une case est vide.',
      'Touche une pièce sur la même ligne ou la même colonne que la case vide : elle glisse, avec celles qui sont entre les deux.',
      'Remets les numéros dans l’ordre, de gauche à droite et de haut en bas, la case vide à la fin.',
      'Moins tu fais de coups, plus tu gagnes d’étoiles.',
    ],
    niveau: (k) => { const l = LV[k - 1]; const p = par(l); return { but: `Range les ${l.n * l.n - 1} pièces`, detail: `Taquin de ${l.n} x ${l.n}.`, etoiles: ['Pièces rangées', `En ${p * 2} coups au plus`, `En ${p} coups au plus`] }; },
    jouer,
  });

  App.css(`
  .tq .body{display:flex;flex-direction:column}
  .tq-board{position:relative;width:min(100%,calc(100vh - 300px));margin:14px auto 0;aspect-ratio:1;border-radius:18px;background:#2b2238;padding:8px}
  .tq-t{position:absolute;border:0;border-radius:12px;background:linear-gradient(160deg,#c98ae3,#9a52bd);color:#fff;font-family:var(--disp);font-weight:800;display:grid;place-items:center;transition:transform .12s ease;box-shadow:inset 0 -4px 0 rgba(0,0,0,.2)}
  .tq-t.ok{background:linear-gradient(160deg,#6fd59c,#2f9e63)}
  .tq-mini{display:grid;gap:3px;width:84px;margin:12px auto 0;opacity:.7}
  .tq-mini i{aspect-ratio:1;border-radius:3px;background:var(--card2);font-style:normal;font-size:9px;display:grid;place-items:center;color:var(--tx3);font-weight:700}
  `);

  function scramble(n, k) {
    const b = [...Array(n * n).keys()].map((i) => (i + 1) % (n * n)); let e = n * n - 1; let prev = -1;
    for (let s = 0; s < k; s++) {
      const r = Math.floor(e / n), c = e % n; const opts = [];
      if (r > 0) opts.push(e - n); if (r < n - 1) opts.push(e + n); if (c > 0) opts.push(e - 1); if (c < n - 1) opts.push(e + 1);
      const ch = App.pick(opts.filter((x) => x !== prev)); b[e] = b[ch]; b[ch] = 0; prev = e; e = ch;
    }
    if (b.every((v, i) => v === (i + 1) % (n * n))) return scramble(n, k);
    return b;
  }

  function jouer(k, ctx) {
    return new Promise((resolve) => {
      const L = LV[k - 1]; const n = L.n; const b = scramble(n, L.k); let moves = 0; let over = false;
      const el = App.screen({
        color: C, cls: 'tq', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['move', '<b id="mv">0 coup</b>'], ['timer', '<b id="tm">0 s</b>'], ['star', `<b>${par(L)}</b> pour 3 étoiles`]])}<div class="tq-board" id="bd"></div><div class="tq-mini" style="grid-template-columns:repeat(${n},1fr)">${Array.from({ length: n * n }, (_, i) => `<i>${i < n * n - 1 ? i + 1 : ''}</i>`).join('')}</div>`,
      });
      const tm = App.chrono(el.q('#tm'));
      const bd = el.q('#bd'); const W = bd.clientWidth - 16; const gap = 6; const cs = (W - gap * (n - 1)) / n;
      const at = (i) => `translate(${(i % n) * (cs + gap)}px,${Math.floor(i / n) * (cs + gap)}px)`;
      const els = {};
      b.forEach((v, i) => { if (!v) return; const t = document.createElement('button'); t.className = 'tq-t'; t.textContent = v; Object.assign(t.style, { width: cs + 'px', height: cs + 'px', left: '8px', top: '8px', fontSize: cs * 0.42 + 'px', transform: at(i) }); t.dataset.v = v; bd.appendChild(t); els[v] = t; });
      function paint() { b.forEach((v, i) => { if (v) { els[v].style.transform = at(i); els[v].classList.toggle('ok', v === i + 1); } }); el.q('#mv').textContent = App.plur(moves, 'coup'); }
      function tap(v) {
        if (over) return; const i = b.indexOf(v); const e = b.indexOf(0);
        const ri = Math.floor(i / n), ci = i % n, re = Math.floor(e / n), ce = e % n;
        if (ri !== re && ci !== ce) return;
        const step = ri === re ? (ci < ce ? -1 : 1) : (ri < re ? -n : n);
        let cur = e; while (cur !== i) { const nx = cur + step; b[cur] = b[nx]; b[nx] = 0; cur = nx; moves++; }
        App.vibe(6); App.sfx('tap'); paint();
        if (b.every((x, j) => x === (j + 1) % (n * n))) {
          over = true; const t = tm.stop(); App.sfx('good'); const p = par(L);
          setTimeout(() => resolve({ ok: true, stars: moves <= p ? 3 : moves <= p * 2 ? 2 : 1, valeur: moves, detail: `Rangé en ${moves} coup${moves > 1 ? 's' : ''} et ${App.fmtTime(t)}.`, conseil: 'Range d’abord la première ligne, puis la première colonne.' }), 700);
        }
      }
      bd.addEventListener('click', (e) => { const t = e.target.closest('.tq-t'); if (t) tap(+t.dataset.v); });
      el.tap = tap; el.board = b; // tests
      paint();
    });
  }
})();
