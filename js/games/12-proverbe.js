/* Le Proverbe coupé — on lit le début, qui connaît la fin ? */
(function () {
  const C = '#c58b5a';
  // Espaces insécables devant ? ! : ; pour éviter une ponctuation seule en début de ligne.
  const T = (s) => App.esc(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const FB = [
    { debut: 'Le bois qui flotte sur l’eau', fin: 'ne deviendra jamais crocodile.', sens: 'On ne change pas de nature en changeant de milieu.', origine: 'Proverbe africain' },
    { debut: 'Quand les éléphants se battent,', fin: 'c’est l’herbe qui souffre.', sens: 'Les conflits des puissants retombent sur les petits.', origine: 'Proverbe africain' },
    { debut: 'Si tu veux aller vite, marche seul ;', fin: 'si tu veux aller loin, marchons ensemble.', sens: 'L’union rend plus fort sur la durée.', origine: 'Proverbe africain' },
    { debut: 'Petit à petit,', fin: 'l’oiseau fait son nid.', sens: 'Avec de la patience, on finit par arriver au bout.', origine: 'Proverbe français' },
    { debut: 'Le mensonge donne des fleurs,', fin: 'mais pas de fruits.', sens: 'Un mensonge peut séduire, mais il ne mène à rien de bon.', origine: 'Proverbe africain' },
  ];
  const PV = (Array.isArray(window.DATA.proverbes) ? window.DATA.proverbes : []).filter((p) => p && p.debut && p.fin);
  const LIST = PV.length ? PV : FB;

  App.css(`
.proverbe-box{background:var(--soft);border-radius:26px;padding:22px 20px 26px;position:relative}
.proverbe-box>.ic{color:var(--c);opacity:.9}
.proverbe-debut{font-family:var(--disp);font-weight:800;font-size:30px;line-height:1.15;letter-spacing:-.01em;margin-top:10px;word-break:break-word}
.proverbe-debut .dots{color:var(--c)}
.proverbe-hint{margin-top:14px;padding:12px 14px;border-radius:14px;background:var(--card);display:flex;align-items:center;gap:10px;color:var(--tx2);font-size:15px}
.proverbe-hint .ic{color:var(--c)}
.proverbe-hint b{color:var(--tx);font-family:var(--disp);font-size:19px}
.proverbe-full{font-family:var(--disp);font-weight:700;font-size:24px;line-height:1.22;margin-top:10px;word-break:break-word}
.proverbe-full .fin{color:var(--c)}
.proverbe-orig{display:inline-flex;align-items:center;gap:6px;margin-top:14px;padding:5px 10px;border-radius:9px;background:rgba(0,0,0,.22);font-size:13px;font-weight:600;color:var(--tx2)}
.proverbe-sens .label{display:block;margin-bottom:6px}
.proverbe-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.proverbe-p{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:var(--card);text-align:left;min-height:58px;min-width:0}
.proverbe-p:active{background:var(--card2);transform:scale(.97)}
.proverbe-p .nm{flex:1;min-width:0;font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.proverbe-p .nm small{display:block;color:var(--tx3);font-size:12px;font-weight:500}
`);

  App.register({
    id: 'proverbe', nom: 'Le Proverbe coupé', couleur: C, icone: 'quote', cats: ['savoir'],
    resume: 'Le début s’affiche. Qui connaît la fin ?',
    accroche: 'Les anciens le disaient bien… mais comment finit le proverbe ? Le premier qui trouve la suite marque le point.',
    joueurs: [2, 30], duree: '10 à 15 min',
    regles: [
      'Le début d’un proverbe s’affiche : lisez-le à voix haute.',
      'Le premier qui dit la bonne fin, à voix haute, gagne le point.',
      'Personne ne trouve ? Demandez un indice : le premier mot de la fin.',
      'On révèle ensuite le proverbe complet, son sens et son origine.',
    ],
    options: [
      { id: 'nb', label: 'Proverbes', def: 10, values: [{ v: 10, label: '10' }, { v: 15, label: '15' }, { v: 20, label: '20' }] },
    ],
    run,
    solo: {
      texte: 'Le début s’affiche, choisis la bonne fin parmi quatre. Trois erreurs et c’est fini.',
      label: 'Proverbes trouvés', mieux: 'plus', icone: 'quote',
      fmt: (v) => String(v),
      run: solo,
    },
  });

  App.css(`
.pv-ch{display:flex;flex-direction:column;gap:8px;width:100%}
.pv-ch .btn{height:auto;min-height:58px;padding:12px 16px;justify-content:flex-start;text-align:left;font-size:16px;font-weight:600;line-height:1.3;white-space:normal}
.pv-ch .btn.good,.pv-ch .btn.bad{opacity:1}
`);

  async function solo() {
    const TEMPS = 20; let vies = 3; let bons = 0; let n = 0;
    const lives = () => `<span class="lives">${[0, 1, 2].map((i) => App.icon('heart', 20, i < vies ? '' : 'off')).join('')}</span>`;
    while (vies > 0) {
      const pv = App.draw('proverbe-solo', LIST); n++;
      const autres = App.sample(LIST.filter((x) => x !== pv && clean(x.fin) !== clean(pv.fin)), 3);
      const ch = App.shuffle([pv].concat(autres));
      const top = () => `<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="label">Score ${bons}</span>${lives()}</div>`;
      const pick = await new Promise((res) => {
        let done = false; let tm = null;
        const fin = (v) => { if (done) return; done = true; if (tm) tm.stop(); res(v); };
        const el = App.screen({
          color: C, title: 'Le Proverbe coupé', sub: `Défi solo · proverbe ${n}`,
          body: `${top()}<div class="proverbe-box pop">${App.icon('quote', 28)}<p class="proverbe-debut">${T(clean(pv.debut))}<span class="dots">…</span></p></div><div id="pv-tm" class="mt"></div><div class="pv-ch mt">${ch.map((x, i) => App.btn(String(x.fin).trim(), 'ch', { arg: String(i) })).join('')}</div>`,
        }, { ch: (i) => fin(+i) });
        tm = App.timer(el.q('#pv-tm'), TEMPS, { bar: true, onEnd: () => fin(null) });
      });
      if (!App.game) return;
      const ok = pick !== null && ch[pick] === pv;
      if (ok) { bons++; App.sfx('good'); App.vibe(25); } else { vies--; App.sfx('bad'); App.vibe([60, 40, 60]); }
      await new Promise((res) => App.screen({
        color: C, title: 'Le Proverbe coupé', sub: `Défi solo · proverbe ${n}`,
        body: `${top()}<p class="center mb" style="font-weight:700;color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? 'Bien trouvé\u00a0!' : pick === null ? 'Temps écoulé' : 'Ce n’était pas ça'}</p><div class="proverbe-box pop">${App.icon('quote', 28)}<p class="proverbe-full">${T(String(pv.debut).trim())} <span class="fin">${T(String(pv.fin).trim())}</span></p>${pv.origine ? `<span class="proverbe-orig">${App.icon('map-pin', 14)}${App.esc(pv.origine)}</span>` : ''}</div>${pv.sens ? `<div class="card mt proverbe-sens"><span class="label">Ce que ça veut dire</span><p>${T(pv.sens)}</p></div>` : ''}`,
        footer: vies > 0 ? App.btn('Suivant', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) : App.btn('Voir mon score', 'ok', { cls: 'primary huge wide', icon: 'trophy' }),
      }, { ok: res }));
    }
    App.soloResult({ valeur: bons, sub: `${n} proverbe${n > 1 ? 's' : ''} joué${n > 1 ? 's' : ''}` });
  }

  const clean = (s) => String(s).trim().replace(/[\s.…,;:]+$/, '');
  const firstWord = (s) => (String(s).trim().split(/\s+/)[0] || '').replace(/[.,;:!?…]+$/, '');

  async function run(ctx) {
    const P = ctx.players; const pts = {}; P.forEach((p) => (pts[p] = 0));
    const list = App.drawN('proverbe', LIST, ctx.opts.nb);
    const N = list.length;
    for (let i = 0; i < N; i++) {
      const pv = list[i]; const tag = `Proverbe ${i + 1} sur ${N}`;
      let hint = false;
      await new Promise((res) => {
        const el = App.screen({
          color: C, title: 'Le Proverbe coupé', sub: tag, center: true,
          body: `<div class="proverbe-box pop">${App.icon('quote', 34)}<p class="proverbe-debut">${T(clean(pv.debut))}<span class="dots">…</span></p><div id="proverbe-h"></div></div><p class="muted center mt">Qui connaît la suite ? Le premier qui la dit à voix haute marque.</p>`,
          footer: App.btn('Indice', 'hint', { cls: 'ghost', icon: 'lightbulb', id: 'proverbe-hb' }) + App.btn('Voir la fin', 'show', { cls: 'primary', icon: 'eye' }),
        }, {
          hint: () => {
            if (hint) return; hint = true;
            el.q('#proverbe-hb').disabled = true;
            el.q('#proverbe-h').innerHTML = `<div class="proverbe-hint pop">${App.icon('lightbulb', 20)}<span>La fin commence par <b>${App.esc(firstWord(pv.fin))}</b></span></div>`;
            App.sfx('tap');
          },
          show: res,
        });
      });
      App.sfx('bell');
      const who = await new Promise((res) => App.screen({
        color: C, title: 'Le Proverbe coupé', sub: tag,
        body: `<div class="proverbe-box pop">${App.icon('quote', 28)}<p class="proverbe-full">${T(String(pv.debut).trim())} <span class="fin">${T(String(pv.fin).trim())}</span></p>${pv.origine ? `<span class="proverbe-orig">${App.icon('map-pin', 14)}${App.esc(pv.origine)}</span>` : ''}</div>${pv.sens ? `<div class="card mt proverbe-sens"><span class="label">Ce que ça veut dire</span><p>${T(pv.sens)}</p></div>` : ''}<div class="sect">Qui a trouvé\u00a0?</div><div class="proverbe-grid">${P.map((p) => `<button class="proverbe-p" data-act="pick" data-arg="${App.esc(p)}">${App.avatar(p)}<span class="nm">${App.esc(p)}<small>${pts[p]} pt${pts[p] > 1 ? 's' : ''}</small></span></button>`).join('')}</div>`,
        footer: App.btn('Personne', 'none', { cls: 'ghost wide', icon: 'x' }),
      }, { pick: (p) => res(p), none: () => res(null) }));
      if (who) { pts[who]++; App.sfx('good'); App.vibe(25); if (i + 1 < N) App.toast(`Un point pour ${who}`, 1400); } else App.sfx('skip');
    }
    App.results({ sub: `${N} proverbe${N > 1 ? 's' : ''}. Les anciens seraient fiers.`, icon: 'quote', scores: P.map((p) => ({ nom: p, pts: pts[p] })), unit: 'pts' });
  }
})();
