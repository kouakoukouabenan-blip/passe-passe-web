/* Le Mime chrono — les mêmes mots, trois manches : décrire, un seul mot, mimer. */
(function () {
  const C = '#f07c2e';

  App.css(`
  .mime-top{display:flex;align-items:center;gap:14px;margin-bottom:14px}
  .mime-top .tt{flex:1;min-width:0}
  .mime-top .n{font-family:var(--disp);font-weight:800;font-size:30px;line-height:1}
  .mime-card{background:var(--card);border-radius:24px;min-height:220px;padding:24px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px}
  .mime-card.flash{animation:flash .4s}
  .mime-word{font-family:var(--disp);font-weight:800;font-size:40px;line-height:1.05;letter-spacing:-.02em;word-break:break-word}
  .mime-rule{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:11px;background:var(--c-soft);color:var(--c);font-weight:700;font-size:14px}
  .mime-num{width:84px;height:84px;border-radius:26px;background:var(--c);color:var(--c-ink);display:grid;place-items:center;margin:0 auto 16px}
  .mime-tab{width:100%;border-collapse:collapse;background:var(--card);border-radius:16px;overflow:hidden;font-size:15px}
  .mime-tab th,.mime-tab td{padding:10px 8px;text-align:center}
  .mime-tab th{color:var(--tx3);font-weight:600;font-size:13px}
  .mime-tab td:first-child,.mime-tab th:first-child{text-align:left;padding-left:14px}
  .mime-tab tr+tr td{border-top:1px solid var(--line)}
  .mime-tab .tot{font-family:var(--disp);font-weight:800;font-size:18px;color:var(--c)}
  .mime-found{display:flex;flex-wrap:wrap;gap:8px}
  .mime-found span{padding:7px 12px;border-radius:12px;background:var(--card);font-weight:600;font-size:15px}
  `);

  const MANCHES = [
    { nom: 'Décris comme tu veux', icone: 'message-circle', txt: 'Fais deviner le mot avec autant de mots que tu veux. Interdit de dire le mot lui-même ou de l’épeler.' },
    { nom: 'Un seul mot', icone: 'quote', txt: 'Les mêmes mots reviennent. Cette fois, tu n’as droit qu’à un seul mot pour faire deviner. Souvenez-vous de la manche 1 !' },
    { nom: 'Mime, sans parler', icone: 'hand', txt: 'Toujours les mêmes mots. Plus un son : tu mimes. Gestes, mimiques, tout est permis sauf la parole.' },
  ];

  App.register({
    id: 'mime', nom: 'Le Mime chrono', couleur: C, icone: 'hourglass', cats: ['equipes'],
    resume: 'Décrire, un mot, puis mimer. Mêmes mots.',
    accroche: 'Une pile de mots, trois manches : on décrit librement, puis en un seul mot, puis on mime. Ce sont toujours les mêmes mots.',
    joueurs: [4, 30], equipes: true, minParEquipe: 2, duree: '30 à 45 min',
    regles: [
      'Les équipes jouent chacune leur tour contre la montre, avec un orateur différent à chaque fois.',
      'Manche 1 : décris le mot comme tu veux. Manche 2 : un seul mot. Manche 3 : mime, sans parler.',
      'Ce sont les mêmes mots dans les trois manches : retenez-les bien.',
      'Un mot trouvé rapporte un point. Un mot passé retourne dans la pile.',
      'La manche s’arrête quand la pile est vide. Après trois manches, l’équipe qui a le plus de points gagne.',
    ],
    options: [
      { id: 'mots', label: 'Nombre de mots', def: 40, values: [{ v: 30, label: '30' }, { v: 40, label: '40' }, { v: 50, label: '50' }] },
      { id: 'duree', label: 'Durée du tour', def: 45, values: [{ v: 30, label: '30 s' }, { v: 45, label: '45 s' }, { v: 60, label: '60 s' }] },
    ],
    run,
  });

  function board(T, sc, upTo) {
    const head = `<tr><th>Équipe</th>${[0, 1, 2].slice(0, upTo).map((m) => `<th>M${m + 1}</th>`).join('')}<th>Total</th></tr>`;
    const rows = T.map((t, i) => `<tr><td><b>${App.esc(t.nom)}</b></td>${[0, 1, 2].slice(0, upTo).map((m) => `<td>${sc[i][m]}</td>`).join('')}<td class="tot">${sc[i].reduce((a, b) => a + b, 0)}</td></tr>`).join('');
    return `<table class="mime-tab">${head}${rows}</table>`;
  }

  async function run(ctx) {
    const src = window.DATA.mime || [];
    if (!src.length) { App.toast('Les mots ne sont pas encore là.'); App.home(); return; }
    const words = App.drawN('mime', src, ctx.opts.mots);
    const T = ctx.teams; const sc = [[0, 0, 0], [0, 0, 0]]; const idx = [0, 0];
    const duree = ctx.opts.duree;
    let t = 0;

    for (let m = 0; m < 3; m++) {
      const M = MANCHES[m];
      // Annonce de la manche
      await new Promise((res) => App.screen({ color: C, title: `Manche ${m + 1} sur 3`, body: `<div class="center pop" style="padding:10px 0 6px"><div class="mime-num">${m === 0 ? App.icon('message-circle', 38) : m === 1 ? App.icon('quote', 38) : App.icon('hand', 38)}</div><p class="label">Manche ${m + 1}</p><p class="big" style="margin-top:6px">${M.nom}</p><p class="muted mt">${M.txt}</p><p class="dim" style="margin-top:10px">${words.length} mots dans la pile.</p></div>${m ? `<div class="mt2">${board(T, sc, m)}</div>` : ''}`, footer: App.btn('On y va', 'ok', { cls: 'primary huge wide', icon: 'play' }) }, { ok: res }));

      let pile = App.shuffle(words);
      while (pile.length) {
        const team = T[t];
        const orateur = team.joueurs[idx[t] % team.joueurs.length]; idx[t]++;
        await App.pass(orateur, { color: C, note: `Orateur de l’équipe « ${team.nom} »` });
        await new Promise((res) => App.screen({ color: C, title: `Manche ${m + 1} · ${M.nom}`, sub: team.nom, body: `<div class="teamscore">${T.map((x, i) => `<div class="${i === t ? 'act' : ''}"><small>${App.esc(x.nom)}</small><b>${sc[i].reduce((a, b) => a + b, 0)}</b></div>`).join('')}</div><div class="card mt"><p class="label">${App.esc(orateur)}, c’est toi</p><p class="muted" style="margin-top:8px">${M.txt}</p><p class="dim" style="margin-top:12px">${pile.length} mot${pile.length > 1 ? 's' : ''} encore dans la pile · ${duree} secondes.</p></div>`, footer: App.btn('C’est parti', 'go', { cls: 'primary huge wide', icon: 'play' }) }, { go: res }));

        const r = await playTurn(orateur, team, m, pile, duree);
        pile = r.pile;
        sc[t][m] += r.found.length;
        const empty = !pile.length;
        await new Promise((res) => App.screen({ color: C, title: empty ? 'Pile vide !' : 'Temps écoulé', sub: `${team.nom} · ${orateur}`, body: `<div class="center pop" style="padding:4px 0 16px"><p class="label">Mots trouvés</p><p class="big" style="color:var(--c)">${r.found.length}</p>${empty ? `<p class="muted" style="margin-top:6px">Tous les mots sont passés : fin de la manche ${m + 1}.</p>` : ''}</div>${r.found.length ? `<div class="mime-found">${r.found.map((w) => `<span>${App.esc(w)}</span>`).join('')}</div>` : '<p class="dim center">Aucun mot cette fois.</p>'}<div class="mt2">${board(T, sc, m + 1)}</div>`, footer: App.btn(empty ? (m < 2 ? 'Manche suivante' : 'Voir les résultats') : 'Équipe suivante', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) }, { ok: res }));
        t = 1 - t;
      }
    }

    const tot = sc.map((s) => s.reduce((a, b) => a + b, 0));
    const top = tot[0] === tot[1] ? null : tot[0] > tot[1] ? T[0] : T[1];
    App.results({ title: top ? `Bravo, ${top.nom} !` : 'Égalité !', sub: `${words.length} mots, trois manches`, html: `<div class="mb">${board(T, sc, 3)}</div>`, scores: T.map((tm, i) => ({ nom: tm.nom, pts: tot[i], sub: tm.joueurs.join(', ') })), unit: 'pts' });
  }

  function playTurn(orateur, team, m, pile, duree) {
    pile = pile.slice();
    return new Promise((res) => {
      const found = []; let cur = null; let done = false; let tm = null;
      const finish = () => { if (done) return; done = true; if (tm) tm.stop(); if (cur != null) pile.push(cur); res({ found, pile: App.shuffle(pile) }); };
      const el = App.screen({
        color: C, title: orateur, sub: `Manche ${m + 1} · ${MANCHES[m].nom}`,
        back: async () => { if (tm) tm.pause(); await App.quitGame(); if (el.alive() && tm) tm.resume(); },
        body: `<div class="mime-top"><div id="tm"></div><div class="tt"><p class="label">Trouvés</p><p class="n" id="nf">0</p><p class="dim" style="font-size:13.5px;margin-top:4px" id="np"></p></div></div><div class="mime-card" id="card"></div>`,
        footer: App.btn('Passer', 'pass', { icon: 'skip-forward' }) + App.btn('Trouvé', 'ok', { cls: 'good', icon: 'check' }),
      }, {
        ok: () => {
          if (done || cur == null) return;
          found.push(cur); cur = null; App.sfx('good'); App.vibe(18);
          el.q('#nf').textContent = found.length;
          if (!pile.length) return finish();
          next();
        },
        pass: () => {
          if (done || cur == null) return;
          App.sfx('skip'); pile.push(cur); cur = null; next();
        },
      });
      function next() {
        cur = pile.shift();
        el.q('#np').textContent = `${pile.length + 1} dans la pile`;
        const card = el.q('#card');
        card.innerHTML = `<span class="mime-rule">${m === 0 ? App.icon('message-circle', 16) : m === 1 ? App.icon('quote', 16) : App.icon('hand', 16)}${MANCHES[m].nom}</span><div class="mime-word">${App.esc(cur)}</div>`;
        card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      }
      next();
      tm = App.timer(el.q('#tm'), duree, { small: true, onEnd: finish });
    });
  }
})();
