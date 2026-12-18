/* L'Imposteur — tout le monde a le même mot sauf un (ou deux) joueurs. */
(function () {
  const C = '#ef4d56';
  const cats = (window.DATA.imposteur || []).map((c) => c.cat);

  App.register({
    id: 'imposteur', nom: 'L’Imposteur', couleur: C, icone: 'venetian-mask', cats: ['bluff'],
    resume: 'Un seul n’a pas le bon mot. Démasquez-le.',
    accroche: 'Tout le monde reçoit le même mot, sauf l’imposteur. Chacun le décrit en un mot, puis on vote.',
    joueurs: [3, 20], duree: '10 à 20 min',
    regles: [
      'Chaque joueur regarde son mot en secret, puis passe le téléphone.',
      'À tour de rôle, chacun dit un seul mot pour décrire son mot secret, sans être trop clair.',
      'Après le tour, discutez et votez pour éliminer celui que vous soupçonnez.',
      'Les citoyens gagnent quand tous les imposteurs sont éliminés. Les imposteurs gagnent s’ils restent aussi nombreux que les citoyens.',
      'Un imposteur démasqué peut encore voler la victoire en devinant le mot des citoyens.',
    ],
    options: [
      { id: 'mode', label: 'L’imposteur…', def: 'sans', values: [{ v: 'sans', label: 'sait qu’il est l’imposteur' }, { v: 'proche', label: 'a un mot proche, sans le savoir' }] },
      { id: 'nb', label: 'Imposteurs', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }], hint: 'Deux imposteurs à partir de 6 joueurs.' },
      { id: 'cat', label: 'Thème', def: 'tous', values: [{ v: 'tous', label: 'Tous' }].concat(cats.map((c) => ({ v: c, label: c }))) },
      { id: 'manches', label: 'Manches', def: 3, values: [{ v: 1, label: '1' }, { v: 3, label: '3' }, { v: 5, label: '5' }] },
    ],
    run,
  });

  async function run(ctx) {
    const P = ctx.players; const score = {}; P.forEach((p) => (score[p] = 0));
    let starter = App.rand(0, P.length - 1);
    for (let m = 1; m <= ctx.opts.manches; m++) {
      const pool = (window.DATA.imposteur || []).filter((c) => ctx.opts.cat === 'tous' || c.cat === ctx.opts.cat);
      const all = []; pool.forEach((c) => c.paires.forEach((p) => all.push({ cat: c.cat, p })));
      const pair = App.draw('imposteur-' + ctx.opts.cat, all);
      const flip = Math.random() < 0.5; const civil = flip ? pair.p[1] : pair.p[0]; const close = flip ? pair.p[0] : pair.p[1];
      const nb = ctx.opts.nb === 2 && P.length >= 6 ? 2 : 1;
      const imps = App.sample(P, nb);
      // Distribution des mots
      for (const p of P) {
        const isImp = imps.includes(p);
        let html;
        if (isImp && ctx.opts.mode === 'sans') html = `<span class="label">Ton rôle</span><div class="big" style="color:var(--c)">Imposteur</div><p class="muted">Tu n’as pas de mot. Écoute les autres et fais semblant.</p><p class="dim">Thème : ${App.esc(pair.cat)}</p>`;
        else html = `<span class="label">Ton mot</span><div class="big">${App.esc(isImp ? close : civil)}</div><p class="dim">Thème : ${App.esc(pair.cat)}</p>`;
        await App.reveal(p, html, { color: C, sub: `Manche ${m} sur ${ctx.opts.manches}` });
      }
      // Tours de parole et votes
      let alive = P.slice(); let impAlive = imps.slice(); let winner = null; let tour = 1;
      while (!winner) {
        const order = []; for (let i = 0; i < P.length; i++) { const p = P[(starter + i) % P.length]; if (alive.includes(p)) order.push(p); }
        await new Promise((res) => {
          const el = App.screen({ color: C, title: `Manche ${m} · tour ${tour}`, sub: `${alive.length} joueurs en jeu`, body: `<div class="card mb"><p class="label">À vous de parler</p><p class="muted" style="margin-top:6px">Chacun dit un mot pour décrire son mot secret, dans cet ordre. Ensuite, discutez.</p></div><div class="list">${order.map((p, i) => `<div class="item">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b>${i === 0 ? '<small>Commence</small>' : ''}</span><span class="dim" style="font-family:var(--disp);font-weight:800">${i + 1}</span></div>`).join('')}</div><div class="mt2" id="tm"></div>`, footer: App.btn('Discussion 2 min', 'tm', { cls: 'ghost', icon: 'timer' }) + App.btn('Voter', 'vote', { cls: 'primary', icon: 'check' }) }, {
            tm: (a, b) => { b.disabled = true; App.timer(el.q('#tm'), 120, { small: true }); },
            vote: () => res(),
          });
        });
        const out = await App.pickPlayer({ color: C, title: 'Qui est éliminé ?', sub: 'Mettez-vous d’accord, puis touchez le joueur', players: alive });
        alive = alive.filter((p) => p !== out);
        const wasImp = imps.includes(out);
        await App.suspense({ color: C, title: `Manche ${m}`, text: `${out} était…` });
        if (wasImp) impAlive = impAlive.filter((p) => p !== out);
        App.sfx(wasImp ? 'good' : 'bad'); App.vibe(wasImp ? 40 : [60, 40, 60]);
        const citizensLeft = alive.length - impAlive.length;
        if (!impAlive.length) winner = 'cit'; else if (impAlive.length >= citizensLeft) winner = 'imp';
        const role = wasImp ? 'Imposteur' : 'Citoyen';
        await new Promise((res) => App.screen({ color: C, title: `Manche ${m}`, center: true, body: `<div class="center pop">${App.avatar(out, 84)}<p class="mid mt">${App.esc(out)}</p><p class="muted" style="margin-top:6px">était</p><p class="big" style="color:${wasImp ? 'var(--green)' : 'var(--red)'}">${role}</p><p class="muted mt">${wasImp ? (impAlive.length ? 'Bien vu. Mais il en reste un.' : 'Bien vu !') : 'Raté, c’était un innocent.'}</p></div>`, footer: App.btn('Continuer', 'ok', { cls: 'primary huge wide' }) }, { ok: res }));
        tour++;
        // Dernière chance de l'imposteur démasqué
        if (winner === 'cit') {
          const guess = await new Promise((res) => App.screen({ color: C, title: 'Dernière chance', center: true, body: `<div class="center"><p class="mid">${App.esc(out)}, quel est le mot des citoyens ?</p><p class="muted mt">Dis-le à voix haute. S’il est juste, les imposteurs volent la victoire.</p><div class="secret tap mt2" style="min-height:150px"><span class="label">Le mot était</span><div class="big">${App.esc(civil)}</div><div class="cover">${App.icon('eye', 34)}<span>Appuie pour voir la réponse</span></div></div></div>`, footer: App.btn('Raté', 'no', { cls: 'bad' }) + App.btn('Trouvé', 'yes', { cls: 'good' }) }, { yes: () => res(true), no: () => res(false) }));
          if (guess) winner = 'vol';
        }
      }
      // Points
      if (winner === 'cit') P.filter((p) => !imps.includes(p)).forEach((p) => (score[p] += 1));
      if (winner === 'imp') imps.forEach((p) => (score[p] += 3));
      if (winner === 'vol') imps.forEach((p) => (score[p] += 2));
      starter = (starter + 1) % P.length;
      const txt = winner === 'cit' ? 'Les citoyens gagnent la manche' : winner === 'imp' ? 'L’imposteur gagne la manche' : 'Démasqué, mais il a trouvé le mot';
      const sorted = P.slice().sort((a, b) => score[b] - score[a]);
      if (m < ctx.opts.manches) {
        await new Promise((res) => App.screen({ color: C, title: `Fin de la manche ${m}`, body: `<div class="card mb center"><p class="mid">${txt}</p><p class="muted mt" style="margin-top:8px">Mot des citoyens : <b style="color:var(--tx)">${App.esc(civil)}</b>${ctx.opts.mode === 'proche' ? `<br>Mot de l’imposteur : <b style="color:var(--tx)">${App.esc(close)}</b>` : ''}<br>${imps.length > 1 ? 'Imposteurs' : 'Imposteur'} : <b style="color:var(--tx)">${imps.map(App.esc).join(' et ')}</b></p></div><div class="list">${sorted.map((p) => `<div class="score">${App.avatar(p)}<span class="nm">${App.esc(p)}</span><span class="pt">${score[p]}</span></div>`).join('')}</div>`, footer: App.btn('Manche suivante', 'ok', { cls: 'primary huge wide', icon: 'play' }) }, { ok: res }));
      } else {
        App.results({ sub: `${txt}. Le mot était « ${civil} ».`, scores: P.map((p) => ({ nom: p, pts: score[p] })), unit: 'pts' });
      }
    }
  }
})();
