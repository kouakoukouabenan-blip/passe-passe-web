/* Action ou Vérité — le classique, version grin. */
(function () {
  const C = '#e8467c';
  // Espaces insécables devant ? ! : ; pour éviter une ponctuation seule en début de ligne.
  const T = (s) => App.esc(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const FB = {
    soft: {
      actions: ['Imite la démarche de {joueur} pendant dix secondes.', 'Chante le refrain d’un coupé-décalé que tout le monde connaît.', 'Fais trois pompes, tout de suite.', 'Parle comme un présentateur du journal de 20 h jusqu’à ton prochain tour.', 'Fais un compliment sincère à chaque joueur.'],
      verites: ['Quelle est la dernière chose que tu as cherchée sur internet ?', 'Quel est ton plat préféré, et qui le prépare le mieux ?', 'Quelle excuse as-tu déjà inventée pour ne pas venir quelque part ?', 'Qui dans ce groupe te fait le plus rire ?', 'Quelle est ta plus grosse honte à l’école ?'],
    },
    piquant: {
      actions: ['Laisse {joueur} écrire ton statut WhatsApp du jour.', 'Montre la dernière photo de ta galerie.', 'Lis à voix haute ton dernier message envoyé.', 'Appelle quelqu’un et chante-lui joyeux anniversaire.'],
      verites: ['Qui était ton premier crush ?', 'As-tu déjà lu les messages de quelqu’un en cachette ?', 'Quel est le plus gros mensonge que tu as dit cette année ?', 'À qui dans ce groupe tu confierais un secret, et à qui jamais ?'],
    },
  };
  const AV = window.DATA.actionVerite || {};
  function pool(level, type) {
    const k = type === 'action' ? 'actions' : 'verites';
    const arr = AV[level] && AV[level][k];
    if (Array.isArray(arr) && arr.length) return arr;
    const soft = AV.soft && AV.soft[k];
    if (level !== 'soft' && Array.isArray(soft) && soft.length) return soft; // repli sur le niveau soft
    return FB[level] ? FB[level][k] : FB.soft[k];
  }

  App.css(`
.actionverite-ask{text-align:center;padding-top:6px}
.actionverite-ask .av{margin:0 auto}
.actionverite-ask .who{font-family:var(--disp);font-weight:800;font-size:34px;line-height:1.05;margin-top:12px;word-break:break-word}
.actionverite-ask .q{font-size:18px;color:var(--tx2);margin-top:4px}
.actionverite-pick{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:22px}
.actionverite-pick button{height:168px;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-family:var(--disp);font-weight:800;font-size:24px;letter-spacing:-.01em}
.actionverite-pick button:active{transform:scale(.97)}
.actionverite-pick .a{background:var(--c);color:var(--c-ink)}
.actionverite-pick .v{background:var(--soft);color:var(--tx);box-shadow:inset 0 0 0 2px var(--c)}
.actionverite-pick .v .ic{color:var(--c)}
.actionverite-card{border-radius:26px;padding:24px 22px 26px;background:var(--soft);box-shadow:inset 0 0 0 2px var(--c-soft);min-height:250px;display:flex;flex-direction:column;gap:16px}
.actionverite-card.is-a{background:var(--c);color:var(--c-ink);box-shadow:none}
.actionverite-card.is-a .label{color:var(--c-ink);opacity:.75}
.actionverite-card .top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.actionverite-card .lvl{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;padding:5px 9px;border-radius:8px;background:rgba(0,0,0,.2)}
.actionverite-card .txt{font-family:var(--disp);font-weight:700;font-size:27px;line-height:1.2;flex:1;display:flex;align-items:center;word-break:break-word}
.actionverite-for{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.actionverite-for b{font-weight:700;font-size:17px}
.actionverite-for small{display:block;color:var(--tx3);font-size:13px}
`);

  App.register({
    id: 'actionverite', nom: 'Action ou Vérité', couleur: C, icone: 'flame', cats: ['ambiance'],
    resume: 'Le classique : un défi ou une vérité.',
    accroche: 'Chacun son tour : action ou vérité ? Relève le défi pour marquer, ou dégonfle-toi devant tout le monde.',
    joueurs: [2, 20], duree: '15 à 30 min',
    regles: [
      'À ton tour, choisis Action ou Vérité, ou laisse le hasard décider.',
      'Lis la carte à voix haute et fais-la devant tout le monde.',
      'Si tu le fais vraiment, tu gagnes un point. Si tu te dégonfles, zéro.',
      'Le groupe juge : une vérité à moitié dite ne compte pas.',
    ],
    options: [
      { id: 'niveau', label: 'Niveau', def: 'soft', values: [{ v: 'soft', label: 'Soft' }, { v: 'piquant', label: 'Piquant' }, { v: 'mix', label: 'Mélange' }] },
      { id: 'tours', label: 'Tours', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }], hint: 'Nombre de passages pour chaque joueur.' },
    ],
    run,
  });

  async function run(ctx) {
    const P = ctx.players; const NT = ctx.opts.tours; const pts = {}, dodge = {};
    P.forEach((p) => { pts[p] = 0; dodge[p] = 0; });
    for (let t = 1; t <= NT; t++) {
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        const sub = NT > 1 ? `Tour ${t} sur ${NT} · joueur ${i + 1} sur ${P.length}` : `Joueur ${i + 1} sur ${P.length}`;
        let type = await new Promise((res) => App.screen({
          color: C, title: 'Action ou Vérité', sub,
          body: `<div class="actionverite-ask pop">${App.avatar(p, 76)}<div class="who">${App.esc(p)},</div><p class="q">action ou vérité\u00a0?</p></div><div class="actionverite-pick"><button class="a" data-act="pick" data-arg="action">${App.icon('zap', 38)}<span>Action</span></button><button class="v" data-act="pick" data-arg="verite">${App.icon('message-circle-question', 38)}<span>Vérité</span></button></div>`,
          footer: App.btn('Au hasard', 'pick', { cls: 'ghost wide', icon: 'dices', arg: 'hasard' }),
        }, { pick: (v) => res(v) }));
        if (type === 'hasard') type = Math.random() < 0.5 ? 'action' : 'verite';
        const level = ctx.opts.niveau === 'mix' ? (Math.random() < 0.5 ? 'soft' : 'piquant') : ctx.opts.niveau;
        const raw = App.draw(`actionverite-${level}-${type}`, pool(level, type));
        const txt = App.fill(raw, P, p);
        App.sfx('pop');
        const done = await new Promise((res) => App.screen({
          color: C, title: type === 'action' ? 'Action' : 'Vérité', sub,
          body: `<div class="actionverite-for">${App.avatar(p)}<div><b>${App.esc(p)}</b><small>${pts[p]} point${pts[p] > 1 ? 's' : ''}</small></div></div><div class="actionverite-card pop ${type === 'action' ? 'is-a' : ''}"><div class="top"><span class="label">${type === 'action' ? 'Action' : 'Vérité'}</span><span class="lvl">${level === 'piquant' ? 'Piquant' : 'Soft'}</span></div><p class="txt">${T(txt)}</p></div>`,
          footer: App.btn('Je me dégonfle', 'no', { cls: 'ghost', icon: 'thumbs-down' }) + App.btn('Fait', 'yes', { cls: 'good', icon: 'check' }),
        }, { yes: () => res(true), no: () => res(false) }));
        if (done) { pts[p]++; App.sfx('good'); App.vibe(25); } else { dodge[p]++; App.sfx('bad'); if (!(t === NT && i === P.length - 1)) App.toast(`${p} se dégonfle…`, 1300); }
      }
    }
    const tot = NT;
    App.results({ sub: `${tot} passage${tot > 1 ? 's' : ''} chacun. Un point par défi relevé.`, scores: P.map((p) => ({ nom: p, pts: pts[p], sub: dodge[p] ? `${dodge[p]} dégonflage${dodge[p] > 1 ? 's' : ''}` : 'Jamais dégonflé' })), unit: 'pts' });
  }
})();
