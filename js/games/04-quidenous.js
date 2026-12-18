/* Qui de nous ? — une question, tout le monde pointe quelqu’un. */
(function () {
  const C = '#3e9bff';
  // Espaces insécables devant ? ! : ; pour éviter une ponctuation seule en début de ligne.
  const T = (s) => App.esc(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const FB = [
    'Qui de nous est le plus susceptible de rater son réveil le jour d’un examen ?',
    'Qui de nous finirait le premier ses unités en début de mois ?',
    'Qui de nous mange le plus vite au maquis ?',
    'Qui de nous raconte les histoires les plus exagérées ?',
    'Qui de nous deviendrait célèbre sur TikTok ?',
    'Qui de nous arrive toujours en retard, même à son propre anniversaire ?',
    'Qui de nous négocie le mieux au marché ?',
    'Qui de nous dort le plus pendant les longs trajets en car ?',
    'Qui de nous a le plus de contacts dans son téléphone ?',
    'Qui de nous danserait le premier au mariage ?',
    'Qui de nous oublie toujours de rendre ce qu’on lui prête ?',
    'Qui de nous survivrait le plus longtemps sans réseau ?',
  ];
  const Q = Array.isArray(window.DATA.quiDeNous) && window.DATA.quiDeNous.length ? window.DATA.quiDeNous : FB;
  const TITRES = ['la star incontestée du groupe', 'le suspect numéro un de la bande', 'la légende vivante du grin', 'la personne qu’on voit venir de loin', 'le dossier le plus épais du groupe', 'la célébrité du quartier'];

  App.css(`
.quidenous-q{font-family:var(--disp);font-weight:800;font-size:29px;line-height:1.15;letter-spacing:-.01em;word-break:break-word}
.quidenous-qs{font-family:var(--disp);font-weight:700;font-size:18px;line-height:1.25;color:var(--tx)}
.quidenous-box{background:var(--soft);border-radius:24px;padding:22px 20px}
.quidenous-box .label{display:block;margin-bottom:10px}
.quidenous-count{height:170px;display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:120px;line-height:1;color:var(--c)}
.quidenous-count span{animation:quidenousPop .45s cubic-bezier(.2,1.5,.4,1)}
.quidenous-count .go{font-size:56px;letter-spacing:-.02em;color:var(--tx)}
@keyframes quidenousPop{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}
.quidenous-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.quidenous-p{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:var(--card);text-align:left;min-height:58px;min-width:0}
.quidenous-p:active{background:var(--card2);transform:scale(.97)}
.quidenous-p span:last-child{font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.quidenous-win .av{margin:0 auto}
.quidenous-bars{display:flex;flex-direction:column;gap:10px}
.quidenous-bar{display:flex;align-items:center;gap:10px}
.quidenous-bar .nm{width:92px;flex:none;font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.quidenous-bar .tr{flex:1;height:34px;border-radius:11px;background:var(--card);overflow:hidden}
.quidenous-bar .tr i{display:block;height:100%;border-radius:11px;background:var(--c-soft);box-shadow:inset 0 0 0 1.5px var(--c);transform-origin:left;animation:quidenousGrow .6s ease both}
.quidenous-bar.top .tr i{background:var(--c);box-shadow:none}
.quidenous-bar .n{width:26px;text-align:right;font-family:var(--disp);font-weight:800;font-size:20px}
@keyframes quidenousGrow{from{transform:scaleX(0)}}
`);

  App.register({
    id: 'quidenous', nom: 'Qui de nous ?', couleur: C, icone: 'pointer', cats: ['ambiance'],
    resume: 'Une question, tout le monde pointe quelqu’un.',
    accroche: 'Qui de nous rate toujours son réveil ? Au signal, chacun pointe du doigt. Le plus désigné prend le point… et les moqueries.',
    joueurs: [3, 20], duree: '10 à 20 min',
    regles: [
      'Une question s’affiche : lisez-la à voix haute.',
      'À voix haute : au signal « Pointez ! », chacun montre quelqu’un du doigt en même temps.',
      'Vote secret : le téléphone passe et chacun choisit un nom sans que les autres voient.',
      'Le plus désigné prend un point. À la fin, celui qui a le plus de points reçoit son titre.',
    ],
    options: [
      { id: 'mode', label: 'Mode', def: 'voix', values: [{ v: 'voix', label: 'À voix haute' }, { v: 'secret', label: 'Vote secret' }] },
      { id: 'nb', label: 'Questions', def: 10, values: [{ v: 10, label: '10' }, { v: 20, label: '20' }, { v: 30, label: '30' }] },
    ],
    run,
  });

  const et = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}` : a.join(''));

  async function run(ctx) {
    const P = ctx.players; const pts = {}; P.forEach((p) => (pts[p] = 0));
    const qs = App.drawN('quidenous', Q, ctx.opts.nb);
    const N = qs.length;
    for (let i = 0; i < N; i++) {
      const q = qs[i]; const tag = `Question ${i + 1} sur ${N}`;
      if (ctx.opts.mode === 'secret') {
        await new Promise((res) => App.screen({ color: C, title: tag, sub: 'Vote secret', center: true, body: `<div class="quidenous-box pop"><span class="label">Qui de nous\u00a0?</span><p class="quidenous-q">${T(q)}</p></div><p class="muted center mt">Lisez la question à voix haute. Ensuite, chacun vote en secret.</p>`, footer: App.btn('Commencer le vote', 'ok', { cls: 'primary huge wide', icon: 'vote' }) }, { ok: res }));
        const votes = {}; P.forEach((p) => (votes[p] = 0));
        for (const p of P) {
          await App.pass(p, { color: C, note: 'Pour voter en secret' });
          const v = await App.choose({ color: C, title: `${p}, ton vote`, sub: 'Personne ne regarde ?', html: `<div class="card mb"><p class="quidenous-qs">${T(q)}</p></div>`, items: P.map((x) => ({ v: x, label: x, avatar: x, sub: x === p ? 'Toi-même' : '' })) });
          votes[v]++;
          App.vibe(15);
        }
        const max = Math.max(...P.map((p) => votes[p]));
        const top = P.filter((p) => votes[p] === max);
        top.forEach((p) => pts[p]++);
        App.sfx('good');
        const ranked = P.filter((p) => votes[p] > 0).sort((a, b) => votes[b] - votes[a]);
        const zero = P.filter((p) => !votes[p]);
        await new Promise((res) => App.screen({ color: C, title: tag, sub: 'Résultat du vote', body: `<div class="card mb"><p class="quidenous-qs">${T(q)}</p></div><div class="center pop mb quidenous-win">${top.length === 1 ? `${App.avatar(top[0], 64)}<p class="mid" style="margin-top:8px">${App.esc(top[0])}</p><p class="muted">prend le point</p>` : `<p class="mid">Égalité</p><p class="muted">${App.esc(et(top))} prennent chacun un point</p>`}</div><div class="quidenous-bars">${ranked.map((p) => `<div class="quidenous-bar ${votes[p] === max ? 'top' : ''}"><span class="nm">${App.esc(p)}</span><span class="tr"><i style="width:${Math.round((100 * votes[p]) / max)}%"></i></span><span class="n">${votes[p]}</span></div>`).join('')}</div>${zero.length ? `<p class="hint mt">Aucune voix : ${zero.map(App.esc).join(', ')}</p>` : ''}`, footer: App.btn(i + 1 < N ? 'Question suivante' : 'Voir le classement', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) }, { ok: res }));
      } else {
        // Question + compte à rebours
        await new Promise((res) => {
          let started = false;
          const el = App.screen({ color: C, title: tag, sub: 'À voix haute', center: true, body: `<div class="quidenous-box pop"><span class="label">Qui de nous\u00a0?</span><p class="quidenous-q">${T(q)}</p></div><div class="quidenous-count" id="quidenous-cd"></div>`, footer: App.btn('3, 2, 1… pointez !', 'go', { cls: 'primary huge wide', icon: 'pointer', id: 'quidenous-go' }) }, {
            go: async () => {
              if (started) return; started = true;
              el.q('#quidenous-go').disabled = true;
              const cd = el.q('#quidenous-cd');
              for (const n of ['3', '2', '1']) {
                if (!el.alive()) return;
                cd.innerHTML = `<span>${n}</span>`; App.sfx('tock'); App.vibe(20);
                await App.wait(800);
              }
              if (!el.alive()) return;
              cd.innerHTML = '<span class="go">Pointez\u00a0!</span>'; App.sfx('bell'); App.vibe([60, 40, 120]);
              await App.wait(1400);
              if (el.alive()) res();
            },
          });
        });
        const who = await new Promise((res) => App.screen({ color: C, title: 'Qui est le plus désigné\u00a0?', sub: tag, body: `<div class="card mb"><p class="quidenous-qs">${T(q)}</p></div><p class="hint" style="margin:0 2px 10px">Comptez les doigts, puis touchez le gagnant de la honte.</p><div class="quidenous-grid">${P.map((p) => `<button class="quidenous-p" data-act="pick" data-arg="${App.esc(p)}">${App.avatar(p)}<span>${App.esc(p)}</span></button>`).join('')}</div>`, footer: App.btn('Égalité, on passe', 'skip', { cls: 'ghost wide', icon: 'skip-forward' }) }, { pick: (p) => res(p), skip: () => res(null) }));
        if (who) { pts[who]++; App.sfx('good'); if (i + 1 < N) App.toast(`Un point pour ${who}`, 1400); } else App.sfx('skip');
      }
    }

    const sorted = P.slice().sort((a, b) => pts[b] - pts[a]);
    const best = pts[sorted[0]];
    const top = P.filter((p) => pts[p] === best);
    const titre = App.pick(TITRES);
    let title, sub;
    if (!best) { title = 'Personne en tête'; sub = 'Vous avez tout passé. Prudents, hein.'; }
    else if (top.length === 1) { title = `${top[0]}, ${titre}\u00a0!`; sub = `En tête ${best} fois sur ${N} questions. C’est officiel.`; }
    else { title = 'Égalité au sommet'; sub = `${et(top)} se partagent le titre : ${titre}.`; }
    App.results({ title, sub, icon: 'crown', scores: P.map((p) => ({ nom: p, pts: pts[p] })), unit: 'fois' });
  }
})();
