/* Le Compte à rebours — un thème, un mot chacun avant zéro, et le temps raccourcit à chaque tour de table. */
(function () {
  const C = '#2f8fd6';
  const REPLI = ['Un fruit', 'Un animal d’Afrique', 'Un plat ivoirien', 'Un pays d’Afrique', 'Un métier', 'Quelque chose qu’on trouve au marché', 'Un objet de la cuisine', 'Un footballeur', 'Un artiste ivoirien', 'Une couleur', 'Un moyen de transport', 'Une partie du corps', 'Un vêtement', 'Un sport', 'Une ville de Côte d’Ivoire'];
  const themes = () => (window.DATA && DATA.bombe && Array.isArray(DATA.bombe.themes) && DATA.bombe.themes.length ? DATA.bombe.themes : REPLI);

  App.register({
    id: 'rebours', nom: 'Le Compte à rebours', couleur: C, icone: 'timer-reset', cats: ['ambiance'],
    resume: 'Un mot chacun avant zéro, et ça va de plus en plus vite.',
    accroche: 'Un thème s’affiche. Chacun dit un mot qui colle, à son tour, avant la fin de son compte à rebours. À chaque tour de table, on perd une seconde. Qui craquera le premier ?',
    joueurs: [2, 20], duree: '5 à 15 min',
    regles: [
      'Mettez-vous en cercle, dans l’ordre de la liste des joueurs.',
      'Un thème s’affiche, par exemple « Un fruit ». Le joueur affiché dit un mot du thème avant que son compte à rebours arrive à zéro.',
      'Le groupe juge. Mot accepté : on touche « Mot dit » et c’est au voisin.',
      'Un mot déjà dit, hors thème ou pas de mot à temps : le joueur perd une vie. On touche « Raté » s’il le faut.',
      'À chaque tour de table complet, le temps pour répondre baisse d’une seconde.',
      'Après une vie perdue, un nouveau thème part et le temps revient au départ. Le dernier qui a encore des vies gagne.',
    ],
    options: [
      { id: 'depart', label: 'Temps au départ', def: 8, values: [{ v: 6, label: '6 s' }, { v: 8, label: '8 s' }, { v: 10, label: '10 s' }, { v: 12, label: '12 s' }] },
      { id: 'min', label: 'Temps minimum', def: 3, values: [{ v: 2, label: '2 s' }, { v: 3, label: '3 s' }, { v: 4, label: '4 s' }] },
      { id: 'vies', label: 'Vies', def: 2, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }] },
    ],
    run,
  });

  App.css(`
  .rb .body{display:flex;flex-direction:column;align-items:center;text-align:center}
  .rb-lab{font-size:12.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--tx3)}
  .rb-theme{margin-top:6px;font-family:var(--disp);font-weight:800;font-size:clamp(24px,7.4vw,32px);line-height:1.12;color:var(--tx)}
  .rb-meta{display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap}
  .rb-meta span{display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:10px;background:var(--card);font-size:13px;font-weight:600;color:var(--tx2)}
  .rb-meta span b{color:var(--c)}
  .rb-who{display:flex;align-items:center;gap:10px;margin:18px 0 6px;font-family:var(--disp);font-weight:800;font-size:26px}
  .rb-num{font-family:var(--disp);font-weight:800;font-size:min(42vw,190px);line-height:1;color:var(--c);font-variant-numeric:tabular-nums;margin-top:4px}
  .rb-num.low{color:#ff6b6f;animation:pulse .5s infinite alternate}
  @keyframes pulse{to{transform:scale(1.06)}}
  .rb-bar{width:100%;max-width:340px;margin-top:6px}
  .rb-bar .tbar i{background:var(--c)}
  .rb-lives{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:auto;padding-top:14px}
  .rb-lives span{display:flex;align-items:center;gap:5px;padding:5px 9px;border-radius:10px;background:var(--card);font-size:13px;font-weight:600;color:var(--tx2)}
  .rb-lives span.cur{box-shadow:inset 0 0 0 2px var(--c);color:var(--tx)}
  .rb-lives span.out{opacity:.35;text-decoration:line-through}
  .rb-lives svg{color:#e5484d}
  .rb-foot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px;width:100%}
  .rb-foot .btn{min-width:0}
  .rb-foot .primary{height:68px;font-size:19px}
  .rb-foot .ghost{height:68px}
  .rb-lap{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:20;padding:14px 20px;border-radius:18px;background:var(--c);color:var(--c-ink);font-family:var(--disp);font-weight:800;font-size:22px;display:flex;align-items:center;gap:8px;animation:pop .3s;pointer-events:none;white-space:nowrap}
  `);

  async function run(ctx) {
    const P = ctx.players.slice(); const o = ctx.opts;
    const lives = P.map(() => +o.vies); const said = P.map(() => 0);
    const alive = () => P.map((_, i) => i).filter((i) => lives[i] > 0);
    const nextOf = (i) => { for (let k = 1; k <= P.length; k++) { const j = (i + k) % P.length; if (lives[j] > 0) return j; } return i; };
    let cur = App.rand(0, P.length - 1); let best = { n: 0, theme: '' };

    while (alive().length > 1) {
      if (lives[cur] <= 0) cur = nextOf(cur);
      const theme = App.draw('rebours', themes());
      // Annonce du thème
      await new Promise((res) => App.screen({
        color: C, cls: 'rb', title: 'Le Compte à rebours', sub: `${alive().length} joueurs en jeu`, center: true,
        body: `<span class="rb-lab">Nouveau thème</span><div class="rb-theme" style="margin-top:10px">${App.esc(theme)}</div><div class="rb-who" style="margin-top:26px">${App.avatar(P[cur], 40)}${App.esc(P[cur])}</div><p class="muted">commence, avec ${o.depart} secondes</p>`,
        footer: App.btn('Lancer le chrono', 'go', { cls: 'primary huge wide', icon: 'play' }),
      }, { go: res }));

      const r = await lap(theme, cur);
      best = r.words > best.n ? { n: r.words, theme } : best;
      lives[r.loser]--; App.sfx('boom'); App.vibe([120, 60, 200]);
      const out = lives[r.loser] === 0;
      const left = alive().length;
      await new Promise((res) => {
        const el = App.screen({
          color: C, cls: 'rb', title: 'Le Compte à rebours', center: true,
          body: `<div class="center pop">${out ? App.icon('skull', 56) : App.icon('alarm-clock', 56)}<h1 style="margin-top:14px">${App.esc(P[r.loser])}</h1><p class="mid mt">${r.why === 'time' ? 'Temps écoulé !' : 'Raté !'}</p><p class="muted mt">${out ? 'Plus de vie : éliminé.' : `Il reste ${lives[r.loser]} vie${lives[r.loser] > 1 ? 's' : ''}.`}</p><p class="muted mt">${r.words} mot${r.words > 1 ? 's' : ''} sur « ${App.esc(theme)} », jusqu’à ${r.secs} s par mot.</p></div>`,
          footer: App.btn(left > 1 ? 'Thème suivant' : 'Voir le gagnant', 'ok', { cls: 'primary huge wide', icon: left > 1 ? 'arrow-right' : 'trophy', disabled: true, id: 'rb-ok' }),
        }, { ok: res });
        setTimeout(() => { if (el.alive()) el.q('#rb-ok').disabled = false; }, 1100);
      });
      cur = nextOf(r.loser);
    }

    const w = alive()[0];
    App.results({
      title: `${P[w]}\u00a0gagne\u00a0!`,
      sub: best.n ? `Plus longue série : ${best.n} mots sur « ${best.theme} ».` : '',
      scores: P.map((p, i) => ({ nom: p, pts: said[i], sub: lives[i] ? `${lives[i]} vie${lives[i] > 1 ? 's' : ''} restante${lives[i] > 1 ? 's' : ''}` : 'Éliminé' })).sort((a, b) => (b.sub !== 'Éliminé') - (a.sub !== 'Éliminé') || b.pts - a.pts),
      unit: 'mots', noRank: true,
    });

    /** Un thème joué jusqu'au raté. Résout avec { loser, why, words, secs } */
    function lap(theme, first) {
      return new Promise((resolve) => {
        let who = first; let secs = +o.depart; let words = 0; let done = 0; let over = false; let t = null; let shownAt = 0;
        const lapSize = () => alive().length;
        const el = App.screen({
          color: C, cls: 'rb', title: 'Le Compte à rebours', sub: theme,
          body: `<span class="rb-lab">Thème</span><div class="rb-theme">${App.esc(theme)}</div><div class="rb-meta"><span>${App.icon('timer', 15)}<b id="sec"></b> par mot</span><span>${App.icon('list-ordered', 15)}<b id="nw">0</b> mot</span></div><div class="rb-who" id="who"></div><div class="rb-num" id="num"></div><div class="rb-bar" id="tb"></div><div class="rb-lives" id="lv"></div>`,
          footer: `<div class="rb-foot">${App.btn('Raté', 'miss', { cls: 'ghost', icon: 'x' })}${App.btn('Mot dit', 'ok', { cls: 'primary', icon: 'check' })}</div>`,
        }, {
          ok: () => { if (over || Date.now() - shownAt < 300) return; said[who]++; words++; done++; App.sfx('tap'); App.vibe(15); next(); },
          miss: () => lose('miss'),
        });
        function paintStatic() {
          el.q('#sec').textContent = `${secs} s`;
          el.q('#nw').parentNode.innerHTML = `${App.icon('list-ordered', 15)}<b id="nw">${words}</b> mot${words > 1 ? 's' : ''}`;
          el.q('#who').innerHTML = `${App.avatar(P[who], 40)}${App.esc(P[who])}`;
          el.q('#lv').innerHTML = P.map((p, i) => `<span class="${i === who ? 'cur' : ''} ${lives[i] ? '' : 'out'}">${App.esc(p)} ${lives[i] ? App.icon('heart', 13).repeat(lives[i]) : ''}</span>`).join('');
        }
        function startTimer() {
          if (t) t.stop();
          const num = el.q('#num');
          num.textContent = secs; num.classList.remove('low');
          t = App.timer(el.q('#tb'), secs, {
            bar: true, warn: 3,
            onTick: (s) => { num.textContent = Math.max(0, s); num.classList.toggle('low', s <= 2); },
            onEnd: () => lose('time'),
          });
          shownAt = Date.now();
        }
        function next() {
          who = nextOf(who);
          if (done >= lapSize()) {
            done = 0;
            if (secs > +o.min) {
              secs--;
              const b = document.createElement('div'); b.className = 'rb-lap'; b.innerHTML = `${App.icon('timer-reset', 22)}<span>Plus que ${secs} s</span>`;
              document.body.appendChild(b); setTimeout(() => b.remove(), 1100);
            }
          }
          paintStatic(); startTimer();
        }
        function lose(why) {
          if (over) return; over = true; if (t) t.stop();
          resolve({ loser: who, why, words, secs });
        }
        paintStatic(); startTimer();
      });
    }
  }
})();
