/* Le Mot interdit — faire deviner un mot sans prononcer les mots interdits. */
(function () {
  const C = '#12a8a0';

  App.css(`
  .motinterdit-top{display:flex;align-items:center;gap:14px;margin-bottom:14px}
  .motinterdit-top .tt{flex:1;min-width:0}
  .motinterdit-pts{font-family:var(--disp);font-weight:800;font-size:34px;line-height:1}
  .motinterdit-card{background:var(--card);border-radius:24px;padding:22px 18px 18px;text-align:center}
  .motinterdit-card.flash{animation:flash .4s}
  .motinterdit-word{font-family:var(--disp);font-weight:800;font-size:36px;line-height:1.05;letter-spacing:-.02em;word-break:break-word;color:var(--c)}
  .motinterdit-ban{list-style:none;margin:16px 0 0;padding:14px 0 0;border-top:1.5px dashed var(--line2);display:flex;flex-direction:column;gap:9px}
  .motinterdit-ban li{display:flex;align-items:center;justify-content:center;gap:9px;font-size:20px;font-weight:600;color:var(--tx)}
  .motinterdit-ban li .ic{color:var(--red);opacity:.85}
  .motinterdit-acts{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:8px;width:100%}
  .motinterdit-acts .btn{height:70px;flex-direction:column;gap:3px;font-size:14.5px;padding:0 6px}
  .motinterdit-rec{display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:14px;background:var(--card);width:100%;text-align:left}
  .motinterdit-rec b{flex:1;font-weight:600;font-size:16px;min-width:0;word-break:break-word}
  .motinterdit-rec .v{font-family:var(--disp);font-weight:800;font-size:15px;display:flex;align-items:center;gap:6px;flex:none}
  .motinterdit-rec.ok .v{color:var(--green)}
  .motinterdit-rec.ko .v{color:var(--red)}
  .motinterdit-rec.pass .v{color:var(--tx3)}
  .motinterdit-who{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  .motinterdit-who span{display:inline-flex;align-items:center;gap:7px;padding:5px 10px 5px 5px;border-radius:12px;background:var(--card2);font-size:14.5px;font-weight:600}
  .motinterdit-who .av{width:26px;height:26px;font-size:11px}
  `);

  App.register({
    id: 'motinterdit', nom: 'Le Mot interdit', couleur: C, icone: 'ban', cats: ['equipes'],
    resume: 'Fais deviner sans dire les mots interdits.',
    accroche: 'Fais deviner un maximum de mots à ton équipe, sans jamais prononcer les quatre mots interdits de la carte.',
    joueurs: [4, 30], equipes: true, minParEquipe: 2, duree: '15 à 30 min',
    regles: [
      'Les deux équipes jouent chacune leur tour. À chaque tour, un orateur différent prend le téléphone.',
      'L’orateur fait deviner le mot du haut à son équipe, sans dire aucun des mots interdits ni une partie du mot.',
      'L’équipe adverse surveille : un mot interdit prononcé, c’est « Interdit » et un point de moins.',
      'Mot trouvé : un point. Trop dur ? « Passer » ne coûte rien.',
      'Après le nombre de tours choisi, l’équipe qui a le plus de points gagne.',
    ],
    options: [
      { id: 'duree', label: 'Durée du tour', def: 60, values: [{ v: 45, label: '45 s' }, { v: 60, label: '60 s' }, { v: 90, label: '90 s' }] },
      { id: 'tours', label: 'Tours par équipe', def: 3, values: [{ v: 2, label: '2' }, { v: 3, label: '3' }, { v: 4, label: '4' }] },
    ],
    run,
  });

  const LBL = { ok: 'Trouvé', ko: 'Interdit', pass: 'Passé' };
  const VAL = { ok: 1, ko: -1, pass: 0 };

  function teamBoard(teams, score, act) {
    return `<div class="teamscore">${teams.map((t, i) => `<div class="${i === act ? 'act' : ''}"><small>${App.esc(t.nom)}</small><b>${score[i]}</b></div>`).join('')}</div>`;
  }

  async function run(ctx) {
    const deck = window.DATA.motInterdit || [];
    if (!deck.length) { App.toast('Les cartes ne sont pas encore là.'); App.home(); return; }
    const T = ctx.teams; const score = [0, 0]; const idx = [0, 0];
    const tours = ctx.opts.tours; const duree = ctx.opts.duree;

    for (let r = 1; r <= tours; r++) {
      for (let t = 0; t < 2; t++) {
        const team = T[t]; const other = T[1 - t];
        const orateur = team.joueurs[idx[t] % team.joueurs.length]; idx[t]++;
        const devins = team.joueurs.filter((p) => p !== orateur);
        await App.pass(orateur, { color: C, note: `Orateur de l’équipe « ${team.nom} »` });

        // Écran prêt
        await new Promise((res) => App.screen({ color: C, title: `Tour ${r} sur ${tours}`, sub: team.nom, body: `${teamBoard(T, score, t)}<div class="card mt"><p class="label">${App.esc(orateur)}, à toi de faire deviner</p><p class="muted" style="margin-top:8px">Tu as ${duree} secondes. Ne dis jamais les mots interdits, ni un morceau du mot.</p><p class="dim" style="margin-top:12px;font-size:14px">Ils devinent :</p><div class="motinterdit-who">${devins.map((p) => `<span>${App.avatar(p)}${App.esc(p)}</span>`).join('')}</div><p class="dim" style="margin-top:14px;font-size:14px">L’équipe « ${App.esc(other.nom)} » surveille les mots interdits.</p></div>`, footer: App.btn('C’est parti', 'go', { cls: 'primary huge wide', icon: 'play' }) }, { go: res }));

        // Le tour
        const rec = await playTurn(orateur, team, duree);

        // Récapitulatif (on peut corriger en touchant une ligne)
        await new Promise((res) => {
          let el;
          const pts = () => rec.reduce((s, c) => s + VAL[c.res], 0);
          function render() {
            const p = pts();
            el = App.screen({ color: C, title: 'Fin du tour', sub: `${team.nom} · ${orateur}`, body: `<div class="center pop" style="padding:4px 0 14px"><p class="label">Ce tour</p><p class="big" style="color:${p < 0 ? 'var(--red)' : 'var(--c)'}">${p > 0 ? '+' : ''}${p} pt${Math.abs(p) > 1 ? 's' : ''}</p></div><div class="list">${rec.map((c, i) => `<button class="motinterdit-rec ${c.res}" data-act="tog" data-arg="${i}"><b>${App.esc(c.mot)}</b><span class="v">${c.res === 'ok' ? App.icon('check', 18) : c.res === 'ko' ? App.icon('ban', 18) : App.icon('skip-forward', 18)}${LBL[c.res]}</span></button>`).join('') || '<p class="dim center">Aucune carte jouée.</p>'}</div>${rec.length ? '<p class="hint center">Une erreur ? Touche une carte pour la corriger.</p>' : ''}<div class="mt2">${teamBoard(T, [t === 0 ? score[0] + p : score[0], t === 1 ? score[1] + p : score[1]], t)}</div>`, footer: App.btn(r === tours && t === 1 ? 'Voir les résultats' : 'Équipe suivante', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) }, {
              tog: (i) => { const c = rec[+i]; c.res = c.res === 'ok' ? 'pass' : c.res === 'pass' ? 'ko' : 'ok'; App.sfx('tap'); const st = el.q('.body').scrollTop; render(); el.q('.body').scrollTop = st; },
              ok: () => { score[t] += pts(); res(); },
            });
          }
          render();
        });
      }
    }

    const top = score[0] === score[1] ? null : score[0] > score[1] ? T[0] : T[1];
    App.results({ title: top ? `Bravo, ${top.nom} !` : 'Égalité !', sub: `${tours} tours par équipe`, scores: T.map((tm, i) => ({ nom: tm.nom, pts: score[i], sub: tm.joueurs.join(', ') })), unit: 'pts' });
  }

  function playTurn(orateur, team, duree) {
    return new Promise((res) => {
      const rec = []; let cur = null; let pts = 0; let done = false; let tm = null;
      const finish = () => { if (done) return; done = true; if (tm) tm.stop(); res(rec); };
      const el = App.screen({
        color: C, title: orateur, sub: team.nom,
        back: async () => { if (tm) tm.pause(); await App.quitGame(); if (el.alive() && tm) tm.resume(); },
        body: `<div class="motinterdit-top"><div id="tm"></div><div class="tt"><p class="label">Points du tour</p><p class="motinterdit-pts" id="pts">0</p></div></div><div class="motinterdit-card" id="card"></div>`,
        footer: `<div class="motinterdit-acts">${App.btn('Interdit', 'ko', { cls: 'bad', icon: 'ban' })}${App.btn('Passer', 'pass', { icon: 'skip-forward' })}${App.btn('Trouvé', 'ok', { cls: 'good', icon: 'check' })}</div>`,
      }, {
        ok: () => mark('ok'), ko: () => mark('ko'), pass: () => mark('pass'),
      });
      function next() {
        cur = App.draw('motinterdit', window.DATA.motInterdit);
        const card = el.q('#card');
        card.innerHTML = `<p class="label" style="margin-bottom:8px">Fais deviner</p><div class="motinterdit-word">${App.esc(cur.mot)}</div><ul class="motinterdit-ban">${(cur.interdits || []).map((w) => `<li>${App.icon('ban', 17)}${App.esc(w)}</li>`).join('')}</ul>`;
        card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      }
      function mark(r) {
        if (done || !cur) return;
        rec.push({ mot: cur.mot, res: r }); pts += VAL[r];
        el.q('#pts').textContent = (pts > 0 ? '+' : '') + pts;
        App.sfx(r === 'ok' ? 'good' : r === 'ko' ? 'bad' : 'skip'); App.vibe(r === 'ko' ? [50, 40, 50] : 18);
        next();
      }
      next();
      tm = App.timer(el.q('#tm'), duree, { small: true, onEnd: finish });
    });
  }
})();
