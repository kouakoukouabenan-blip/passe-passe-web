/* Memory — retourne les cartes deux par deux et retrouve les paires. */
(function () {
  const C = '#e0566f';
  const ICS = [{ ic: 'sun', col: '#ffb020' }, { ic: 'moon', col: '#9fb6ff' }, { ic: 'fish', col: '#4cc3d9' }, { ic: 'bird', col: '#7fd36a' }, { ic: 'leaf', col: '#4caf6a' }, { ic: 'flame', col: '#ff6a3d' }, { ic: 'music', col: '#c78bff' }, { ic: 'anchor', col: '#5b9dff' }, { ic: 'bike', col: '#ff8a2a' }, { ic: 'car', col: '#ef4d56' }, { ic: 'plane', col: '#6ec6ff' }, { ic: 'umbrella', col: '#f25f8a' }, { ic: 'key', col: '#e7c15a' }, { ic: 'bell', col: '#ffd23f' }, { ic: 'gift', col: '#ff5d8f' }, { ic: 'cloud', col: '#bcd4ff' }, { ic: 'apple', col: '#e5484d' }, { ic: 'coffee', col: '#c58b5a' }, { ic: 'crown', col: '#ffc53d' }, { ic: 'gem', col: '#4fd1c5' }, { ic: 'rocket', col: '#ff7b54' }, { ic: 'tree-palm', col: '#5cc46e' }, { ic: 'drum', col: '#d98b4a' }, { ic: 'camera', col: '#a3a3ff' }, { ic: 'cat', col: '#f0a35e' }, { ic: 'turtle', col: '#6fcf7a' }, { ic: 'snail', col: '#d9a066' }, { ic: 'cherry', col: '#e5486a' }, { ic: 'guitar', col: '#c9803c' }, { ic: 'feather', col: '#8fd0ff' }, { ic: 'ship', col: '#4a8fe0' }, { ic: 'tractor', col: '#e0b23a' }];
  const LV = [{ p: 4, c: 4 }, { p: 6, c: 4 }, { p: 8, c: 4 }, { p: 10, c: 4 }, { p: 12, c: 4 }, { p: 15, c: 5 }, { p: 18, c: 6 }, { p: 21, c: 6 }];

  App.registerSolo({
    id: 'memory', nom: 'Memory', couleur: C, icone: 'layers', resume: 'Retrouve les paires de cartes.',
    niveaux: LV.length, mieux: 'moins', fmt: (v) => `${v} erreur${v > 1 ? 's' : ''}`,
    regles: [
      'Toutes les cartes sont face cachée. Retourne-en deux.',
      'Si elles sont pareilles, elles restent visibles. Sinon, elles se cachent de nouveau : retiens bien où elles étaient.',
      'Retrouve toutes les paires. Moins tu fais d’erreurs, plus tu gagnes d’étoiles.',
    ],
    niveau: (k) => { const l = LV[k - 1]; return { but: `Retrouve les ${l.p} paires`, detail: `${l.p * 2} cartes.`, etoiles: ['Toutes les paires', `${Math.round(l.p * 1.2)} erreurs au plus`, `${Math.floor(l.p * 0.5)} erreurs au plus`] }; },
    jouer,
  });

  App.css(`
  .me .body{display:flex;flex-direction:column}
  .me-grid{display:grid;gap:8px;width:100%;max-width:calc((100vh - 250px) * var(--ar));margin:6px auto 0}
  .me-k{aspect-ratio:3/4;perspective:600px;border:0;padding:0;background:none}
  .me-in{display:block;position:relative;width:100%;height:100%;transition:transform .28s;transform-style:preserve-3d}
  .me-k.up .me-in,.me-k.ok .me-in{transform:rotateY(180deg)}
  .me-f,.me-b{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center}
  .me-b{background:repeating-linear-gradient(135deg,#c4405a 0 6px,#a83650 6px 12px);box-shadow:inset 0 0 0 2px rgba(255,255,255,.18)}
  .me-f{background:#2a2236;transform:rotateY(180deg);box-shadow:inset 0 0 0 2px rgba(255,255,255,.08)}
  .me-k.ok .me-f{box-shadow:inset 0 0 0 2px #2ec27e}
  .me-f .ic{width:52%;height:52%}
  `);

  function jouer(k, ctx) {
    return new Promise((resolve) => {
      const L = LV[k - 1]; const picks = App.sample(ICS, L.p); const cards = App.shuffle(picks.concat(picks).map((x, i) => ({ ic: x.ic, col: x.col, id: i % L.p })));
      const rows = Math.ceil(cards.length / L.c);
      let open = []; let misses = 0; let pairs = 0; let busy = false; let over = false;
      const el = App.screen({
        color: C, cls: 'me', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['x', '<b id="ms">0 erreur</b>'], ['layers', `<b id="pr">0</b> / ${L.p} paires`], ['timer', '<b id="tm">0 s</b>']])}<div class="me-grid" style="grid-template-columns:repeat(${L.c},1fr);--ar:${(L.c * 3) / (rows * 4)}">${cards.map((c, i) => `<button class="me-k" data-i="${i}"><span class="me-in"><span class="me-b"></span><span class="me-f" style="color:${c.col}">${App.icon(c.ic, 40)}</span></span></button>`).join('')}</div>`,
      });
      const tm = App.chrono(el.q('#tm'));
      const ks = el.qa('.me-k');
      function flip(i) {
        if (busy || over) return; const k2 = ks[i]; if (k2.classList.contains('up') || k2.classList.contains('ok')) return;
        k2.classList.add('up'); App.vibe(8); open.push(i);
        if (open.length < 2) return;
        const [a, b] = open; open = [];
        if (cards[a].id === cards[b].id) {
          pairs++; App.sfx('good'); setTimeout(() => { ks[a].classList.add('ok'); ks[b].classList.add('ok'); }, 200);
          el.q('#pr').textContent = pairs;
          if (pairs === L.p) {
            over = true; const t = tm.stop();
            setTimeout(() => resolve({ ok: true, stars: misses <= Math.floor(L.p * 0.5) ? 3 : misses <= Math.round(L.p * 1.2) ? 2 : 1, valeur: misses, detail: `${L.p} paires, ${misses} erreur${misses > 1 ? 's' : ''}, en ${App.fmtTime(t)}.`, conseil: 'Retourne d’abord des cartes que tu n’as jamais vues.' }), 800);
          }
        } else {
          misses++; busy = true; el.q('#ms').textContent = App.plur(misses, 'erreur');
          setTimeout(() => { ks[a].classList.remove('up'); ks[b].classList.remove('up'); busy = false; }, 750);
        }
      }
      el.q('.me-grid').addEventListener('click', (e) => { const c = e.target.closest('.me-k'); if (c) flip(+c.dataset.i); });
      el.cards = cards; el.flip = flip; // tests
    });
  }
})();
