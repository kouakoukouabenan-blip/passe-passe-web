/* Le Grin en duel — vrai ou faux, équipe contre équipe. */
(function () {
  const C = '#d9a13b';
  // Espaces insécables devant ? ! : ; pour éviter une ponctuation seule en début de ligne.
  const T = (s) => App.esc(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const FB = [
    { q: 'Yamoussoukro est la capitale politique de la Côte d’Ivoire.', vrai: true, exp: 'Yamoussoukro est la capitale officielle depuis 1983, même si Abidjan reste la capitale économique.', theme: 'Géographie' },
    { q: 'Le Burkina Faso s’appelait autrefois la Haute-Volta.', vrai: true, exp: 'Le pays a pris le nom de Burkina Faso en 1984.', theme: 'Histoire' },
    { q: 'L’attiéké est préparé à partir du maïs.', vrai: false, exp: 'L’attiéké est fait à partir de manioc fermenté et râpé.', theme: 'Cuisine' },
    { q: 'Le Sénégal a une frontière commune avec la Côte d’Ivoire.', vrai: false, exp: 'Les voisins de la Côte d’Ivoire sont le Liberia, la Guinée, le Mali, le Burkina Faso et le Ghana.', theme: 'Afrique de l’Ouest' },
    { q: 'La Côte d’Ivoire a remporté la CAN qu’elle a organisée en 2024.', vrai: true, exp: 'Les Éléphants ont battu le Nigeria en finale, à Abidjan.', theme: 'Sport' },
    { q: 'Le fleuve Niger prend sa source en Guinée.', vrai: true, exp: 'Il naît dans les monts de la dorsale guinéenne, près de la frontière avec la Sierra Leone.', theme: 'Géographie' },
  ];
  const G = Array.isArray(window.DATA.grin) && window.DATA.grin.length ? window.DATA.grin : FB;
  const THEMES = Array.from(new Set(G.map((q) => q.theme).filter(Boolean)));

  App.css(`
.grin-ts{margin-bottom:14px}
.grin-ts div{transition:box-shadow .2s,background .2s}
.grin-ts div.act{background:var(--soft)}
.grin-ts small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.grin-ready{text-align:center;padding:10px 0}
.grin-ready .mid{margin-top:6px;word-break:break-word}
.grin-ready .resp{display:inline-flex;align-items:center;gap:10px;margin-top:18px;padding:8px 18px 8px 8px;border-radius:40px;background:var(--card);text-align:left;max-width:100%}
.grin-ready .resp span{min-width:0}
.grin-ready .resp b{display:block;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.grin-ready .resp small{display:block;color:var(--tx3);font-size:13px}
.grin-q{font-family:var(--disp);font-weight:700;font-size:26px;line-height:1.2;margin:12px 0 22px;word-break:break-word}
.grin-meta{display:flex;align-items:center;justify-content:space-between;gap:10px}
.grin-meta .who{display:flex;align-items:center;gap:8px;color:var(--tx2);font-size:14px;font-weight:600;min-width:0}
.grin-meta .who .av{width:28px;height:28px;font-size:12px}
.grin-time{display:flex;align-items:center;gap:10px}
.grin-time .tbar{flex:1}
.grin-time b{font-family:var(--disp);font-weight:800;font-size:20px;min-width:30px;text-align:right}
.grin-ans .btn{height:84px;font-size:22px}
.grin-res{text-align:center;padding:4px 0 14px}
.grin-res .ok{color:var(--green)}.grin-res .ko{color:var(--red)}.grin-res .to{color:#ffb86b}
.grin-res h2{font-size:30px;font-weight:800;margin-top:8px}
.grin-res .ans{margin-top:6px;color:var(--tx2);font-size:16px}
.grin-res .ans b{font-family:var(--disp);font-weight:800;letter-spacing:.04em}
.grin-plus{display:inline-block;margin-top:10px;padding:5px 12px;border-radius:10px;background:var(--c);color:var(--c-ink);font-weight:700;font-size:14px}
.grin-exp{display:flex;gap:12px}
.grin-exp .ic{color:var(--c);margin-top:2px}
.grin-exp p{color:var(--tx);font-size:15.5px}
`);

  App.register({
    id: 'grin', nom: 'Le Grin en duel', couleur: C, icone: 'swords', cats: ["savoir", "equipes"],
    resume: 'Vrai ou faux ? Deux équipes s’affrontent.',
    accroche: 'Une affirmation sur l’Afrique de l’Ouest, deux équipes, un seul téléphone. Vrai ou faux ? Le grin tranche.',
    joueurs: [2, 30], equipes: true, minParEquipe: 1, duree: '10 à 20 min',
    regles: [
      'Les deux équipes jouent chacune leur tour.',
      'Une affirmation s’affiche : l’équipe se concerte et répond Vrai ou Faux avant la fin du temps.',
      'Bonne réponse : un point. Mauvaise réponse ou temps écoulé : rien.',
      'Après chaque question, on lit l’explication. On apprend en s’amusant.',
      'L’équipe qui a le plus de points à la fin gagne le duel.',
    ],
    options: [
      { id: 'nb', label: 'Questions par équipe', def: 10, values: [{ v: 5, label: '5' }, { v: 10, label: '10' }, { v: 15, label: '15' }] },
      { id: 'temps', label: 'Temps pour répondre', def: 20, values: [{ v: 10, label: '10 s' }, { v: 20, label: '20 s' }, { v: 0, label: 'Sans limite' }] },
      { id: 'theme', label: 'Thème', def: 'tous', values: [{ v: 'tous', label: 'Tous' }].concat(THEMES.map((t) => ({ v: t, label: t }))) },
    ],
    run,
    solo: {
      texte: 'Seul contre le grin : réponds vite, trois erreurs et c’est fini. Combien de bonnes réponses d’affilée\u00a0?',
      label: 'Bonnes réponses', mieux: 'plus', icone: 'swords',
      fmt: (v) => String(v),
      run: solo,
    },
  });

  const lives = (n) => `<span class="lives">${[0, 1, 2].map((i) => App.icon('heart', 20, i < n ? '' : 'off')).join('')}</span>`;

  async function solo() {
    const TEMPS = 12; let vies = 3; let bons = 0; let n = 0;
    while (vies > 0) {
      const q = App.draw('grin-solo', G); n++;
      const head = `<div class="grin-meta" style="margin-bottom:6px"><span class="label">Score ${bons}</span>${lives(vies)}</div>`;
      const ans = await new Promise((res) => {
        let done = false; let tm = null;
        const fin = (v) => { if (done) return; done = true; if (tm) tm.stop(); res(v); };
        const el = App.screen({
          color: C, title: 'Le Grin', sub: `Défi solo · question ${n}`,
          body: `${head}<span class="label">Vrai ou faux\u00a0?</span><p class="grin-q pop">${T(q.q)}</p><div class="grin-time"><div id="grin-tm" style="flex:1"></div><b id="grin-s">${TEMPS}</b></div>`,
          footer: `<div class="row grin-ans" style="width:100%">${App.btn('Faux', 'ans', { cls: 'bad', icon: 'x', arg: '0' })}${App.btn('Vrai', 'ans', { cls: 'good', icon: 'check', arg: '1' })}</div>`,
        }, { ans: (a) => fin(a === '1') });
        tm = App.timer(el.q('#grin-tm'), TEMPS, { bar: true, onTick: (s) => { const b = el.q('#grin-s'); if (b) b.textContent = s; }, onEnd: () => fin(null) });
      });
      if (!App.game) return;
      const ok = ans !== null && ans === !!q.vrai;
      if (ok) { bons++; App.sfx('good'); App.vibe(30); } else { vies--; App.sfx('bad'); App.vibe([60, 40, 60]); }
      if (ok && !q.exp) continue;
      const st = ans === null ? { cls: 'to', ic: App.icon('hourglass', 48), h: 'Temps écoulé' } : ok ? { cls: 'ok', ic: App.icon('circle-check', 48), h: 'Bonne réponse\u00a0!' } : { cls: 'ko', ic: App.icon('circle-x', 48), h: 'Mauvaise réponse' };
      await new Promise((res) => App.screen({
        color: C, title: 'Le Grin', sub: `Défi solo · question ${n}`,
        body: `<div class="grin-meta" style="margin-bottom:6px"><span class="label">Score ${bons}</span>${lives(vies)}</div><div class="grin-res pop"><span class="${st.cls}">${st.ic}</span><h2>${st.h}</h2><p class="ans">C’était <b style="color:${q.vrai ? 'var(--green)' : 'var(--red)'}">${q.vrai ? 'VRAI' : 'FAUX'}</b></p></div>${q.exp ? `<div class="card grin-exp">${App.icon('lightbulb', 22)}<p>${T(q.exp)}</p></div>` : ''}`,
        footer: vies > 0 ? App.btn('Suivant', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) : App.btn('Voir mon score', 'ok', { cls: 'primary huge wide', icon: 'trophy' }),
      }, { ok: res }));
    }
    App.soloResult({ valeur: bons, sub: `${n} question${n > 1 ? 's' : ''} jouée${n > 1 ? 's' : ''}` });
  }

  async function run(ctx) {
    const teams = ctx.teams; const temps = ctx.opts.temps;
    let pool = G.filter((q) => ctx.opts.theme === 'tous' || q.theme === ctx.opts.theme);
    if (!pool.length) pool = G;
    const per = Math.max(1, Math.min(ctx.opts.nb, Math.floor(pool.length / 2)));
    const key = 'grin-' + ctx.opts.theme;
    const qs = App.drawN(key, pool, per * 2);
    while (qs.length < per * 2) qs.push(App.draw(key, pool));
    const score = [0, 0]; const turn = [0, 0];
    const first = App.rand(0, 1);
    const head = (t) => `<div class="teamscore grin-ts">${teams.map((tm, i) => `<div class="${i === t ? 'act' : ''}"><b>${score[i]}</b><small>${App.esc(tm.nom)}</small></div>`).join('')}</div>`;

    for (let k = 0; k < per * 2; k++) {
      const t = (first + k) % 2; const team = teams[t]; const q = qs[k];
      const qn = Math.floor(k / 2) + 1;
      const resp = team.joueurs[turn[t]++ % team.joueurs.length];
      const multi = team.joueurs.length > 1;
      const tag = `Question ${qn} sur ${per}`;

      // Au tour de…
      await new Promise((res) => App.screen({
        color: C, title: 'Le Grin en duel', sub: tag,
        body: `${head(t)}<div class="grin-ready pop"><span class="label">Au tour de</span><p class="mid">${App.esc(team.nom)}</p><div class="resp">${App.avatar(resp, 34)}<span><b>${App.esc(resp)}</b><small>${multi ? 'répond, l’équipe peut aider' : 'répond'}</small></span></div><p class="hint center mt">${temps ? `${temps} secondes pour répondre dès que l’affirmation s’affiche.` : 'Prenez votre temps, pas de chrono.'}</p></div>`,
        footer: App.btn('Afficher l’affirmation', 'ok', { cls: 'primary huge wide', icon: 'eye' }),
      }, { ok: res }));

      // L'affirmation
      const ans = await new Promise((res) => {
        let done = false; let tm = null;
        const fin = (v) => { if (done) return; done = true; if (tm) tm.stop(); res(v); };
        const el = App.screen({
          color: C, title: team.nom, sub: tag,
          body: `${head(t)}<div class="grin-meta"><span class="label">Vrai ou faux\u00a0?</span><span class="who">${App.avatar(resp)}${App.esc(resp)}</span></div><p class="grin-q pop">${T(q.q)}</p>${temps ? `<div class="grin-time"><div id="grin-tm" style="flex:1"></div><b id="grin-s">${temps}</b></div>` : ''}`,
          footer: `<div class="row grin-ans" style="width:100%">${App.btn('Faux', 'ans', { cls: 'bad', icon: 'x', arg: '0' })}${App.btn('Vrai', 'ans', { cls: 'good', icon: 'check', arg: '1' })}</div>`,
        }, { ans: (a) => fin(a === '1') });
        if (temps) tm = App.timer(el.q('#grin-tm'), temps, { bar: true, onTick: (s) => { const b = el.q('#grin-s'); if (b) b.textContent = s; }, onEnd: () => fin(null) });
      });

      // Réponse
      const ok = ans !== null && ans === !!q.vrai;
      if (ok) { score[t]++; App.sfx('good'); App.vibe(30); } else if (ans !== null) { App.sfx('bad'); App.vibe([60, 40, 60]); }
      const last = k === per * 2 - 1;
      const st = ans === null ? { cls: 'to', ic: App.icon('hourglass', 56), h: 'Temps écoulé' } : ok ? { cls: 'ok', ic: App.icon('circle-check', 56), h: 'Bonne réponse\u00a0!' } : { cls: 'ko', ic: App.icon('circle-x', 56), h: 'Mauvaise réponse' };
      await new Promise((res) => App.screen({
        color: C, title: team.nom, sub: tag,
        body: `${head(t)}<div class="grin-res pop"><span class="${st.cls}">${st.ic}</span><h2>${st.h}</h2><p class="ans">C’était <b style="color:${q.vrai ? 'var(--green)' : 'var(--red)'}">${q.vrai ? 'VRAI' : 'FAUX'}</b></p>${ok ? `<span class="grin-plus">+1 pour ${App.esc(team.nom)}</span>` : ''}</div><div class="card mb"><p class="dim" style="font-size:14.5px">${T(q.q)}</p></div>${q.exp ? `<div class="card grin-exp">${App.icon('lightbulb', 22)}<p>${T(q.exp)}</p></div>` : ''}`,
        footer: last ? App.btn('Voir les résultats', 'ok', { cls: 'primary huge wide', icon: 'trophy' }) : App.btn('Suivant', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }),
      }, { ok: res }));
    }

    const win = score[0] === score[1] ? null : score[0] > score[1] ? teams[0] : teams[1];
    App.results({
      title: win ? `Victoire pour ${win.nom}\u00a0!` : 'Égalité\u00a0!',
      sub: `${per} question${per > 1 ? 's' : ''} par équipe${ctx.opts.theme !== 'tous' ? ` · ${ctx.opts.theme}` : ''}`,
      icon: 'swords',
      scores: teams.map((tm, i) => ({ nom: tm.nom, pts: score[i], sub: tm.joueurs.join(', ') })),
      unit: 'pts',
    });
  }
})();
