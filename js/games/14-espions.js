/* Les Espions — tout le monde connaît le lieu, sauf l’espion. */
(function () {
  const C = '#4cc3d9';

  App.css(`
  .espions-start{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:18px;padding:12px 14px;margin-top:18px}
  .espions-start .tx{flex:1;min-width:0}
  .espions-start .tx b{display:block;font-family:var(--disp);font-size:20px;font-weight:700}
  .espions-foot{display:flex;flex-direction:column;gap:8px;width:100%}
  .espions-foot .btn{height:54px;font-size:16.5px}
  .espions-ov{position:absolute;inset:0;z-index:5;background:var(--bg);display:flex;flex-direction:column;animation:scrIn .18s ease both}
  .espions-ov .bar .tt small{color:var(--tx3)}
  .espions-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .espions-grid>*{display:flex;align-items:center;gap:8px;min-height:52px;padding:10px 12px;border-radius:14px;background:var(--card);font-weight:600;font-size:14.5px;line-height:1.25;text-align:left;word-break:break-word}
  .espions-grid>* .ic{color:var(--c);flex:none}
  .espions-grid button:active{background:var(--card2)}
  .espions-grid .ok{box-shadow:inset 0 0 0 2px var(--green);background:rgba(46,194,126,.12)}
  .espions-grid .ko{box-shadow:inset 0 0 0 2px var(--red);background:rgba(239,77,86,.12)}
  .espions-c .av{margin:0 auto}
  .espions-sum{background:var(--card);border-radius:20px;padding:16px;margin-bottom:14px}
  .espions-sum p+p{margin-top:6px}
  `);

  App.register({
    id: 'espions', nom: 'Les Espions', couleur: C, icone: 'glasses', cats: ['bluff'],
    resume: 'Tous connaissent le lieu, sauf l’espion.',
    accroche: 'Chacun connaît le lieu secret, sauf l’espion. Questions, réponses, regards en coin : démasquez-le avant qu’il ne devine où vous êtes.',
    joueurs: [3, 12], duree: '5 à 10 min par manche',
    regles: [
      'Chacun découvre en secret le lieu et son rôle. L’espion, lui, ne sait pas où il est.',
      'À tour de rôle, posez une question à quelqu’un sur le lieu. Restez flous pour ne pas aider l’espion.',
      'À tout moment, vous pouvez accuser quelqu’un d’un commun accord. L’espion peut aussi se dévoiler et deviner le lieu.',
      'Quand le temps est écoulé, le vote est obligatoire.',
      'Espion démasqué : un point pour chaque autre joueur. Espion qui s’en sort ou trouve le lieu : deux points, quatre s’il s’est dévoilé lui-même et a trouvé.',
    ],
    options: [
      { id: 'espions', label: 'Espions', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }], hint: 'Deux espions à partir de 7 joueurs.' },
      { id: 'duree', label: 'Durée', def: 8, values: [{ v: 5, label: '5 min' }, { v: 8, label: '8 min' }, { v: 10, label: '10 min' }] },
      { id: 'manches', label: 'Manches', def: 3, values: [{ v: 1, label: '1' }, { v: 3, label: '3' }, { v: 5, label: '5' }] },
    ],
    run,
  });

  const lieuxGrid = (names, act, mark) => `<div class="espions-grid">${names.map((n, i) => act ? `<button data-act="${act}" data-arg="${i}">${App.icon('map-pin', 17)}<span>${App.esc(n)}</span></button>` : `<div class="${mark ? mark(n) : ''}">${App.icon('map-pin', 17)}<span>${App.esc(n)}</span></div>`).join('')}</div>`;

  async function run(ctx) {
    const P = ctx.players; const score = {}; P.forEach((p) => (score[p] = 0));
    const all = window.DATA.espions || [];
    if (!all.length) { App.toast('Les lieux ne sont pas encore là.'); App.home(); return; }
    const names = Array.from(new Set(all.map((l) => l.lieu))).sort((a, b) => a.localeCompare(b, 'fr'));
    const M = ctx.opts.manches;
    let starter = App.rand(0, P.length - 1);

    for (let m = 1; m <= M; m++) {
      const L = App.draw('espions', all);
      const nb = ctx.opts.espions === 2 && P.length >= 7 ? 2 : 1;
      const spies = App.sample(P, nb);
      const roles = App.shuffle(L.roles || []);
      let k = 0;
      for (const p of P) {
        let html;
        if (spies.includes(p)) {
          html = `<span class="label">Ton rôle</span><div class="big" style="color:var(--c)">Tu es l’espion</div><p class="muted">Tu ne connais pas le lieu. Écoute bien, reste vague et essaie de deviner où vous êtes.</p>${nb > 1 ? '<p class="dim">Un deuxième espion est parmi vous, mais tu ne sais pas qui.</p>' : ''}`;
        } else {
          const role = roles.length ? roles[k++ % roles.length] : '';
          html = `<span class="label">Le lieu</span><div class="big">${App.esc(L.lieu)}</div>${role ? `<span class="label" style="margin-top:10px">Ton rôle</span><div class="mid">${App.esc(role)}</div>` : ''}<p class="dim" style="margin-top:6px">Ne le dis surtout pas : l’espion écoute.</p>`;
        }
        await App.reveal(p, html, { color: C, sub: `Manche ${m} sur ${M}` });
      }

      const first = P[starter % P.length];
      const out = await playScreen({ m, M, nb, first, P, spies, names, duree: ctx.opts.duree });

      // Résolution
      const non = P.filter((p) => !spies.includes(p));
      let txt; let caught = false;
      if (out.type === 'reveal') {
        const ok = out.lieu === L.lieu;
        await new Promise((res) => App.screen({ color: C, title: `Manche ${m}`, center: true, body: `<div class="center pop espions-c">${App.avatar(out.spy, 84)}<p class="mid mt">${App.esc(out.spy)} se dévoile</p><p class="muted" style="margin-top:6px">et pense que vous êtes :</p><p class="big" style="margin-top:4px">${App.esc(out.lieu)}</p><p class="mid mt" style="color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? 'C’est juste !' : `Raté, c’était : ${App.esc(L.lieu)}`}</p></div>`, footer: App.btn('Continuer', 'ok', { cls: 'primary huge wide' }) }, { ok: res }));
        App.sfx(ok ? 'win' : 'good');
        if (ok) { score[out.spy] += 4; txt = `Dévoilement réussi, lieu trouvé : +4 pour ${out.spy}`; } else { non.forEach((p) => (score[p] += 1)); txt = 'L’espion s’est trompé de lieu : +1 pour chaque autre joueur'; caught = true; }
      } else {
        const who = out.who;
        if (out.type === 'vote') App.vibe([80, 60, 160]);
        const isSpy = spies.includes(who);
        App.sfx(isSpy ? 'good' : 'bad'); App.vibe(isSpy ? 40 : [60, 40, 60]);
        await new Promise((res) => App.screen({ color: C, title: `Manche ${m}`, center: true, body: `<div class="center pop espions-c">${App.avatar(who, 84)}<p class="mid mt">${App.esc(who)}</p><p class="muted" style="margin-top:6px">était</p><p class="big" style="color:${isSpy ? 'var(--green)' : 'var(--red)'}">${isSpy ? 'Espion' : 'Innocent'}</p><p class="muted mt">${isSpy ? 'Bien joué ! Mais il lui reste une chance : deviner le lieu.' : 'Raté. L’espion s’en sort.'}</p></div>`, footer: App.btn('Continuer', 'ok', { cls: 'primary huge wide' }) }, { ok: res }));
        if (isSpy) {
          const g = await new Promise((res) => App.screen({ color: C, title: 'Dernière chance', sub: `${who}, où sommes-nous ?`, body: `<p class="muted" style="margin:0 2px 12px">Touche le lieu que tu crois être le bon.</p>${lieuxGrid(names, 'g')}` }, { g: (i) => res(names[+i]) }));
          const ok = g === L.lieu;
          App.sfx(ok ? 'win' : 'good');
          await new Promise((res) => App.screen({ color: C, title: 'Dernière chance', center: true, body: `<div class="center pop"><p class="muted">${App.esc(who)} répond</p><p class="big" style="margin-top:4px">${App.esc(g)}</p><p class="mid mt" style="color:${ok ? 'var(--red)' : 'var(--green)'}">${ok ? 'C’est juste ! L’espion sauve sa peau.' : `Raté, c’était : ${App.esc(L.lieu)}`}</p></div>`, footer: App.btn('Continuer', 'ok', { cls: 'primary huge wide' }) }, { ok: res }));
          if (ok) { score[who] += 2; txt = `Démasqué, mais lieu trouvé : +2 pour ${who}`; } else { non.forEach((p) => (score[p] += 1)); txt = 'Espion démasqué : +1 pour chaque autre joueur'; caught = true; }
        } else {
          spies.forEach((s) => (score[s] += 2));
          txt = `${spies.length > 1 ? 'Les espions s’en sortent' : 'L’espion s’en sort'} : +2 pour ${spies.join(' et ')}`;
        }
      }

      starter++;
      const sorted = P.slice().sort((a, b) => score[b] - score[a]);
      const summary = `<div class="espions-sum"><p class="label">${caught ? 'Victoire des enquêteurs' : 'Victoire de l’espion'}</p><p class="mid" style="margin-top:6px">${App.esc(txt)}</p><p class="muted mt" style="margin-top:10px">Lieu : <b style="color:var(--tx)">${App.esc(L.lieu)}</b><br>${spies.length > 1 ? 'Espions' : 'Espion'} : <b style="color:var(--tx)">${spies.map(App.esc).join(' et ')}</b></p></div>`;
      if (m < M) {
        await new Promise((res) => App.screen({ color: C, title: `Fin de la manche ${m}`, sub: `${M - m} manche${M - m > 1 ? 's' : ''} encore`, body: `${summary}<div class="list">${sorted.map((p) => `<div class="score">${App.avatar(p)}<span class="nm">${App.esc(p)}</span><span class="pt">${score[p]}</span></div>`).join('')}</div>`, footer: App.btn('Manche suivante', 'ok', { cls: 'primary huge wide', icon: 'play' }) }, { ok: res }));
      } else {
        App.results({ sub: `${M} manche${M > 1 ? 's' : ''} jouée${M > 1 ? 's' : ''}`, html: summary, scores: P.map((p) => ({ nom: p, pts: score[p] })), unit: 'pts' });
      }
    }
  }

  function playScreen(o) {
    return new Promise((res) => {
      let tm = null; let done = false; let ov = null; let pausedByOv = false; let revSpy = null;
      const end = (v) => { if (done) return; done = true; if (tm) tm.stop(); res(v); };
      const el = App.screen({
        color: C, title: `Manche ${o.m} sur ${o.M}`, sub: o.nb > 1 ? 'Deux espions parmi vous' : 'Un espion parmi vous',
        back: async () => { if (ov) return closeOv(); if (tm) tm.pause(); await App.quitGame(); if (el.alive() && tm) tm.resume(); },
        body: `<div id="tm" style="margin-top:6px"></div><div class="espions-start">${App.avatar(o.first)}<span class="tx"><small class="dim">Commence</small><b>${App.esc(o.first)}</b></span></div><p class="hint" style="margin-top:12px">Posez-vous des questions à tour de rôle sur le lieu. Celui qui répond pose la question suivante.</p><div class="mt">${App.btn('Voir les lieux possibles', 'lieux', { cls: 'ghost wide small', icon: 'map' })}</div>`,
        footer: `<div class="espions-foot">${App.btn('Accuser', 'accuse', { cls: 'primary', icon: 'user-search' })}${App.btn('L’espion se dévoile', 'reveal', { icon: 'glasses' })}</div>`,
      }, {
        lieux: () => openOv('Lieux possibles', 'Tous les lieux du jeu', lieuxGrid(o.names), false),
        accuse: () => openOv('Accuser', 'Touche le joueur que vous accusez, d’un commun accord', `<div class="list">${o.P.map((p) => `<button class="item" data-act="acc" data-arg="${App.esc(p)}">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b></span>${App.icon('chevron-right', 20, 'dim')}</button>`).join('')}</div>`, true),
        reveal: () => {
          if (o.nb > 1) openOv('L’espion se dévoile', 'Qui se dévoile ?', `<div class="list">${o.P.map((p) => `<button class="item" data-act="who" data-arg="${App.esc(p)}">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b></span>${App.icon('chevron-right', 20, 'dim')}</button>`).join('')}</div>`, true);
          else { revSpy = o.spies[0]; openOv('L’espion se dévoile', 'Espion, touche le lieu où vous êtes', lieuxGrid(o.names, 'guess'), true); }
        },
        who: (p) => {
          if (!o.spies.includes(p)) { App.toast(`${p} n’est pas un espion. On continue !`); App.sfx('bad'); closeOv(); return; }
          revSpy = p; closeOv(); openOv('L’espion se dévoile', `${p}, touche le lieu où vous êtes`, lieuxGrid(o.names, 'guess'), true);
        },
        acc: async (p) => { if (await App.confirm({ title: `Accuser ${p} ?`, text: 'Tout le monde est d’accord ? On découvre alors son rôle.', ok: 'Accuser', color: C })) end({ type: 'accuse', who: p }); },
        guess: async (i) => { const n = o.names[+i]; if (await App.confirm({ title: `Tu choisis « ${n} » ?`, text: 'Si c’est juste, tu gagnes gros. Sinon, tu perds la manche.', ok: 'Je choisis', color: C })) end({ type: 'reveal', spy: revSpy, lieu: n }); },
        close: () => closeOv(),
      });
      function openOv(title, sub, html, pause) {
        closeOv();
        ov = document.createElement('div'); ov.className = 'espions-ov';
        ov.innerHTML = `<header class="bar"><button class="rbtn" data-act="close" aria-label="Fermer">${App.icon('x', 22)}</button><div class="tt"><h2>${App.esc(title)}</h2><small>${App.esc(sub)}</small></div></header><main class="body">${html}</main>`;
        el.appendChild(ov);
        if (pause && tm) { tm.pause(); pausedByOv = true; }
      }
      function closeOv() {
        if (ov) { ov.remove(); ov = null; }
        if (pausedByOv && tm && !done) { tm.resume(); pausedByOv = false; }
      }
      tm = App.timer(el.q('#tm'), o.duree * 60, { warn: 10, onEnd: async () => {
        closeOv();
        if (done) return;
        done = true;
        const who = await App.pickPlayer({ color: C, title: 'Le temps est écoulé', sub: 'Vote obligatoire : qui est l’espion ?', players: o.P });
        res({ type: 'vote', who });
      } });
    });
  }
})();
