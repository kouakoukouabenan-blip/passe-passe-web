/* La Bombe — dis un mot, passe le téléphone, et prie pour qu’il n’explose pas chez toi. */
(function () {
  const C = '#ff6a3d';
  // Espaces insécables devant ? ! : ; pour éviter une ponctuation seule en début de ligne.
  const T = (s) => App.esc(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const D = window.DATA.bombe || {};
  const THEMES = Array.isArray(D.themes) && D.themes.length ? D.themes : ['Des fruits', 'Des pays d’Afrique', 'Des marques de téléphone', 'Des plats ivoiriens', 'Des métiers', 'Des animaux de la savane', 'Des choses qu’on trouve au marché', 'Des villes de Côte d’Ivoire', 'Des joueurs de foot', 'Des moyens de transport', 'Des parties du corps', 'Des couleurs'];
  const SYLL = Array.isArray(D.syllabes) && D.syllabes.length ? D.syllabes : ['MA', 'TA', 'OU', 'AN', 'BA', 'CHE', 'TRA', 'PO', 'LI', 'CON', 'IN', 'RE', 'TON', 'GO', 'PI'];
  const MECHE = { courte: [10, 25], normale: [20, 45], longue: [35, 70] };

  App.css(`
.bombe-play .body{display:flex;flex-direction:column;gap:14px;padding-top:2px}
.bombe-topic{background:var(--soft);border-radius:24px;padding:16px 18px 20px;text-align:center}
.bombe-topic .label{display:block;margin-bottom:8px}
.bombe-topic .big{font-size:32px;word-break:break-word}
.bombe-topic.syl .big{font-size:68px;letter-spacing:.04em;color:var(--c)}
.bombe-turn{display:flex;align-items:center;justify-content:center;gap:12px;min-height:56px}
.bombe-turn .av{width:48px;height:48px;font-size:19px}
.bombe-turn small{display:block;color:var(--tx3);font-size:13px;font-weight:600}
.bombe-turn b{display:block;font-family:var(--disp);font-weight:800;font-size:28px;line-height:1.05;word-break:break-word}
.bombe-pass{flex:1;min-height:210px;width:100%;border-radius:32px;background:var(--c);color:var(--c-ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-family:var(--disp);font-weight:800;font-size:46px;letter-spacing:-.02em;box-shadow:0 10px 40px -12px var(--c);transition:transform .08s}
.bombe-pass:active{transform:scale(.97)}
.bombe-pass .ic{opacity:.9}
.bombe-pass.beat .ic{animation:bombeBeat .16s ease}
@keyframes bombeBeat{50%{transform:scale(1.16)}}
.bombe-next{color:var(--tx3);font-size:14px;text-align:center;margin:0}
.bombe-hearts{display:inline-flex;gap:3px;color:var(--c);flex:none}
.bombe-hearts .on svg{fill:currentColor}
.bombe-hearts .off{color:var(--tx3);opacity:.45}
.bombe-row{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:16px;background:var(--card)}
.bombe-row .tx{flex:1;min-width:0}
.bombe-row .tx b{display:block;font-weight:600}
.bombe-row .tx small{display:block;color:var(--tx3);font-size:13px}
.bombe-row.lead{box-shadow:inset 0 0 0 2px var(--c);background:var(--soft)}
.bombe-row.out{opacity:.45}
.scr.bombe-boom{background:#c0171f!important;color:#fff}
.bombe-boom .rbtn{background:rgba(0,0,0,.18);color:#fff}
.bombe-boom .body{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px}
.bombe-boom .bombe-bang{font-family:var(--disp);font-weight:800;font-size:76px;letter-spacing:-.03em;line-height:1;animation:bombeBang .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes bombeBang{0%{transform:scale(.3);opacity:0}100%{transform:none;opacity:1}}
.bombe-boom .who{font-family:var(--disp);font-weight:800;font-size:34px;line-height:1.1;word-break:break-word}
.bombe-boom .msg{font-size:17px;opacity:.85}
.bombe-boom .av{width:88px;height:88px;font-size:34px;box-shadow:0 0 0 4px rgba(255,255,255,.35)}
.bombe-boom .bombe-hearts{color:#fff}
.bombe-boom .bombe-hearts .off{color:#fff;opacity:.35}
.bombe-boom .btn{background:#fff;color:#8a0f15}
.bombe-shake{animation:bombeShake .5s}
@keyframes bombeShake{10%,50%,90%{transform:translate(-8px,3px)}30%,70%{transform:translate(8px,-3px)}}
`);

  App.register({
    id: 'bombe', nom: 'La Bombe', couleur: C, icone: 'bomb', cats: ['ambiance'],
    resume: 'Dis un mot et passe avant que ça pète.',
    accroche: 'Un thème, une bombe à retardement. Dis un mot qui colle, passe le téléphone, et vite : personne ne sait quand elle explose.',
    joueurs: [2, 20], duree: '5 à 15 min',
    regles: [
      'Asseyez-vous en cercle, dans l’ordre de la liste des joueurs.',
      'Celui qui tient le téléphone dit un mot qui colle au thème, puis appuie sur « Passe ».',
      'Pas de répétition, pas d’hésitation trop longue : les autres jugent.',
      'Quand la bombe explose, celui qui la tient perd une vie.',
      'Le dernier encore en vie gagne la partie.',
    ],
    options: [
      { id: 'mode', label: 'Mode', def: 'themes', values: [{ v: 'themes', label: 'Thèmes' }, { v: 'syllabes', label: 'Syllabes' }], hint: 'Thèmes : un mot du thème. Syllabes : un mot qui contient la syllabe.' },
      { id: 'meche', label: 'Mèche', def: 'normale', values: [{ v: 'courte', label: 'Courte' }, { v: 'normale', label: 'Normale' }, { v: 'longue', label: 'Longue' }], hint: 'La durée exacte est tirée au hasard et reste secrète.' },
      { id: 'vies', label: 'Vies', def: 2, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }] },
    ],
    run,
  });

  function hearts(n, max, size) {
    let h = '';
    for (let i = 0; i < max; i++) h += `<span class="${i < n ? 'on' : 'off'}">${App.icon('heart', size || 16)}</span>`;
    return `<span class="bombe-hearts">${h}</span>`;
  }

  async function run(ctx) {
    const P = ctx.players; const V = ctx.opts.vies; const syl = ctx.opts.mode === 'syllabes';
    const range = MECHE[ctx.opts.meche] || MECHE.normale;
    const lives = {}, surv = {}, outAt = {};
    P.forEach((p) => { lives[p] = V; surv[p] = 0; });
    const nextAlive = (i) => { for (let k = 1; k <= P.length; k++) { const j = (i + k) % P.length; if (lives[P[j]] > 0) return j; } return i; };
    let cur = App.rand(0, P.length - 1);
    let manche = 0;

    while (P.filter((p) => lives[p] > 0).length > 1) {
      manche++;
      if (lives[P[cur]] <= 0) cur = nextAlive(cur);
      const alive = P.filter((p) => lives[p] > 0);
      // Avant la manche
      await new Promise((res) => App.screen({
        color: C, title: `Manche ${manche}`, sub: `${alive.length} joueurs en jeu`,
        body: `<div class="card mb"><p class="label">La mèche est cachée</p><p class="muted" style="margin-top:6px">Personne ne sait quand ça explose. Mettez-vous en cercle, dans cet ordre.</p></div><div class="list">${P.map((p) => { const out = lives[p] <= 0; const first = P[cur] === p; return `<div class="bombe-row ${first ? 'lead' : ''} ${out ? 'out' : ''}">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b>${first ? '<small>Commence</small>' : out ? `<small>Éliminé à la manche ${outAt[p]}</small>` : ''}</span>${out ? App.icon('skull', 20, 'dim') : hearts(lives[p], V)}</div>`; }).join('')}</div>`,
        footer: App.btn('Allumer la mèche', 'go', { cls: 'primary huge wide', icon: 'flame' }),
      }, { go: res }));

      const topic = syl ? App.draw('bombe-syllabes', SYLL) : App.draw('bombe-themes', THEMES);
      const dur = (range[0] + Math.random() * (range[1] - range[0])) * 1000;
      const loser = await play(topic, dur);
      const lp = P[loser];
      P.forEach((p) => { if (lives[p] > 0 && p !== lp) surv[p]++; });
      lives[lp]--;
      if (lives[lp] <= 0) outAt[lp] = manche;
      cur = loser;
      const left = P.filter((p) => lives[p] > 0).length;

      // L'explosion
      await new Promise((res) => {
        const el = App.screen({
          cls: 'bombe-boom', color: C, title: '', center: true,
          body: `<div class="bombe-bang">BOUM\u00a0!</div>${App.avatar(lp)}<div class="who">${App.esc(lp)}</div><p class="msg">${lives[lp] > 0 ? `perd une vie. Il en reste ${lives[lp]}.` : 'est éliminé.'}</p>${hearts(lives[lp], V, 26)}<p class="msg" style="margin-top:8px">${syl ? 'Syllabe' : 'Thème'}\u00a0: ${T(topic)}</p>`,
          footer: left > 1 ? App.btn('Manche suivante', 'ok', { cls: 'huge wide', icon: 'arrow-right', disabled: true, id: 'bombe-ok' }) : App.btn('Voir le survivant', 'ok', { cls: 'huge wide', icon: 'trophy', disabled: true, id: 'bombe-ok' }),
        }, { ok: res });
        el.classList.add('bombe-shake');
        // Bouton bloqué un instant : celui qui martelait « Passe » ne zappe pas l'écran.
        setTimeout(() => { if (el.alive()) el.q('#bombe-ok').disabled = false; }, 1300);
      });
    }

    const winner = P.find((p) => lives[p] > 0) || P[cur];
    const order = P.slice().sort((a, b) => (lives[b] > 0) - (lives[a] > 0) || surv[b] - surv[a] || (outAt[b] || 0) - (outAt[a] || 0));
    const rows = order.map((p, i) => `<div class="bombe-row ${i === 0 ? 'lead' : ''}"><span class="dim" style="width:20px;text-align:center;font-family:var(--disp);font-weight:800">${i + 1}</span>${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b><small>${surv[p]} manche${surv[p] > 1 ? 's' : ''} survécue${surv[p] > 1 ? 's' : ''}${lives[p] > 0 ? '' : ` · éliminé à la manche ${outAt[p]}`}</small></span>${lives[p] > 0 ? hearts(lives[p], V) : App.icon('skull', 20, 'dim')}</div>`).join('');
    App.results({ title: `${winner} a survécu\u00a0!`, icon: 'bomb', sub: `${manche} manche${manche > 1 ? 's' : ''} jouée${manche > 1 ? 's' : ''}. Le reste a sauté.`, html: `<div class="list">${rows}</div>`, scores: [] });

    function play(topic, dur) {
      return new Promise((res) => {
        const who = () => `${App.avatar(P[cur])}<div><small>À toi</small><b>${App.esc(P[cur])}</b></div>`;
        const nxt = () => { const n = nextAlive(cur); return n === cur ? '' : `Ensuite\u00a0: ${App.esc(P[n])}`; };
        const el = App.screen({
          cls: 'bombe-play', color: C, title: `Manche ${manche}`, sub: syl ? 'Un mot qui contient la syllabe' : 'Un mot qui colle au thème',
          body: `<div class="bombe-topic ${syl ? 'syl' : ''}"><span class="label">${syl ? 'Syllabe' : 'Thème'}</span><div class="big">${T(topic)}</div></div><div class="bombe-turn pop" id="bombe-who">${who()}</div><button class="bombe-pass" data-act="pass" id="bombe-btn">${App.icon('bomb', 58)}<span>Passe</span></button><p class="bombe-next" id="bombe-nx">${nxt()}</p>`,
        }, {
          pass: () => {
            cur = nextAlive(cur);
            const w = el.q('#bombe-who'); w.innerHTML = who(); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop');
            el.q('#bombe-nx').innerHTML = nxt();
            App.vibe(12);
          },
        });
        const btn = el.q('#bombe-btn');
        let t0 = performance.now(); let n = 0; let lastNow = t0;
        // Tic-tac enregistré en boucle, qui accélère ; sinon tic-tac synthétisé à chaque battement
        let loop = null;
        const stopLoop = () => { if (loop) { loop.stop(); loop = null; } };
        (function step() {
          if (!el.alive()) return stopLoop();
          const now = performance.now();
          // Pause tant que la feuille « Quitter la partie ? » est ouverte
          if (document.querySelector('.sheet-bg')) { stopLoop(); t0 += now - lastNow; lastNow = now; setTimeout(step, 150); return; }
          lastNow = now;
          const el2 = now - t0; const f = el2 / dur;
          if (f >= 1) {
            stopLoop();
            App.sfx('boom'); App.vibe([400, 80, 500]);
            return res(cur);
          }
          if (!loop && App.hasSound('bombe')) loop = App.sfxLoop('bombe');
          if (loop) loop.rate(1 + 0.9 * Math.pow(f, 1.35));
          else App.sfx(n++ % 2 ? 'tock' : 'tick');
          btn.classList.remove('beat'); void btn.offsetWidth; btn.classList.add('beat');
          const iv = Math.max(110, 900 - 790 * Math.pow(f, 1.35));
          setTimeout(step, Math.min(iv, dur - el2 + 5));
        })();
      });
    }
  }
})();
