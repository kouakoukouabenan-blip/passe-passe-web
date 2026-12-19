/* Devine le nombre — l'appli cache un nombre, chacun propose à son tour, l'appli répond « plus grand » ou « plus petit ». */
(function () {
  const C = '#e0693a';

  App.register({
    id: 'nombre', nom: 'Devine le nombre', couleur: C, icone: 'binary', cats: ['ambiance'],
    resume: 'Plus grand, plus petit… qui tombe dessus ?',
    accroche: 'L’appli cache un nombre. Chacun propose le sien à son tour, et l’appli répond « plus grand » ou « plus petit ». La zone se resserre jusqu’à ce que quelqu’un tombe pile dessus.',
    joueurs: [2, 20], duree: '5 à 10 min',
    regles: [
      'L’appli cache un nombre, par exemple entre 1 et 100.',
      'Chacun son tour, tape un nombre et valide. L’appli dit s’il faut chercher plus grand ou plus petit, et la zone possible se resserre.',
      'Passe le téléphone au voisin après chaque essai.',
      'Mode classique : celui qui tombe pile sur le nombre gagne la manche.',
      'Mode nombre piégé : celui qui tombe dessus perd, et tous les autres marquent un point. Chacun essaie de resserrer la zone sans tomber dans le piège.',
      'Après les manches prévues, le plus de points gagne.',
    ],
    options: [
      { id: 'mode', label: 'Le nombre', def: 'trouve', values: [{ v: 'trouve', label: 'Celui qui le trouve gagne' }, { v: 'piege', label: 'Piégé : celui qui tombe dessus perd' }] },
      { id: 'max', label: 'Entre 1 et', def: 100, values: [{ v: 50, label: '50' }, { v: 100, label: '100' }, { v: 500, label: '500' }, { v: 1000, label: '1 000' }] },
      { id: 'manches', label: 'Manches', def: 3, values: [{ v: 1, label: '1' }, { v: 3, label: '3' }, { v: 5, label: '5' }] },
    ],
    run,
    solo: {
      texte: 'L’appli cache un nombre entre 1 et 1 000. Trouve-le avec le moins d’essais possible.',
      label: 'Essais pour trouver', mieux: 'moins', icone: 'binary',
      fmt: (v) => `${v} essai${v > 1 ? 's' : ''}`,
      run: solo,
    },
  });

  App.css(`
  .nb .body{display:flex;flex-direction:column;padding-top:4px}
  .nb-range{display:flex;align-items:center;justify-content:center;gap:12px;font-family:var(--disp);font-weight:800;font-size:26px}
  .nb-range small{font-family:var(--body);font-size:14px;font-weight:600;color:var(--tx3)}
  .nb-bar{position:relative;height:12px;border-radius:12px;background:rgba(255,255,255,.07);margin:10px 4px 0;overflow:hidden}
  .nb-bar i{position:absolute;top:0;bottom:0;background:var(--c);border-radius:12px;transition:left .35s,width .35s}
  .nb-who{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:16px;font-family:var(--disp);font-weight:800;font-size:21px}
  .nb-fb{min-height:62px;display:flex;align-items:center;justify-content:center;gap:8px;font-family:var(--disp);font-weight:800;font-size:22px;margin-top:4px}
  .nb-fb.up{color:#7fd1ff}.nb-fb.down{color:#ffb86b}.nb-fb.bad{color:#ff7b7f;font-size:16px}
  .nb-fb.pop{animation:pop .3s}
  .nb-in{margin:2px auto 8px;min-width:60%;height:66px;border-radius:18px;background:var(--card);display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:40px;letter-spacing:.02em}
  .nb-in.ph{color:var(--tx3);font-size:20px;font-weight:600}
  .nb-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:auto}
  .nb-pad button{height:58px;border:0;border-radius:14px;background:var(--card2);color:var(--tx);font-family:var(--disp);font-weight:800;font-size:24px;display:grid;place-items:center}
  .nb-pad button:active{transform:scale(.96)}
  .nb-pad .ok{background:var(--c);color:var(--c-ink)}
  .nb-hist{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-top:10px;max-height:64px;overflow:hidden}
  .nb-hist span{display:flex;align-items:center;gap:2px;padding:3px 8px;border-radius:9px;background:var(--card);font-size:13px;font-weight:700;color:var(--tx2)}
  .nb-hist svg{opacity:.7}
  .nb-score{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:8px}
  .nb-score span{padding:4px 9px;border-radius:10px;background:var(--card);font-size:12.5px;font-weight:600;color:var(--tx2)}
  `);

  /**
   * Une manche. o : { max, players (ordre de jeu), mode, title, sub, scores, solo }
   * Résout avec { by (celui qui est tombé dessus), tries }
   */
  function round(o) {
    return new Promise((resolve) => {
      const secret = App.rand(1, o.max);
      let lo = 1; let hi = o.max; let turn = 0; let tries = 0; let entry = ''; let fb = ''; let fbCls = ''; const hist = [];
      const cur = () => o.players[turn % o.players.length];
      const el = App.screen({
        color: C, cls: 'nb', title: o.title, sub: o.sub,
        body: `<div class="nb-range" id="rg"></div><div class="nb-bar"><i id="bar"></i></div>${o.solo ? '' : '<div class="nb-who" id="who"></div>'}<div class="nb-fb" id="fb"></div><div class="nb-in" id="in"></div><div class="nb-hist" id="hist"></div>${o.scores ? '<div class="nb-score" id="sc"></div>' : ''}<div class="nb-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-act="d" data-arg="${d}">${d}</button>`).join('')}<button data-act="del" aria-label="Effacer">${App.icon('delete', 24)}</button><button data-act="d" data-arg="0">0</button><button class="ok" data-act="ok" aria-label="Valider">${App.icon('check', 26)}</button></div>`,
      }, {
        d: (d) => { if (busy) return; if (entry.length >= String(o.max).length) return; entry = (entry + d).replace(/^0+/, ''); App.vibe(8); paint(); },
        del: () => { if (busy) return; entry = entry.slice(0, -1); paint(); },
        ok: () => submit(),
      });
      let busy = false;
      function paint() {
        el.q('#rg').innerHTML = `${lo}<small>à</small>${hi}`;
        const b = el.q('#bar'); b.style.left = `${(100 * (lo - 1)) / o.max}%`; b.style.width = `${Math.max(1.5, (100 * (hi - lo + 1)) / o.max)}%`;
        if (!o.solo) el.q('#who').innerHTML = `${App.avatar(cur(), 32)}${App.esc(cur())}`;
        const f = el.q('#fb'); f.className = `nb-fb ${fbCls}`; f.innerHTML = fb;
        const i = el.q('#in'); i.className = `nb-in ${entry ? '' : 'ph'}`; i.textContent = entry || 'Ton nombre';
        el.q('#hist').innerHTML = hist.slice(-12).map((h) => `<span>${h.v}${App.icon(h.up ? 'arrow-up' : 'arrow-down', 13)}</span>`).join('');
        if (o.scores) el.q('#sc').innerHTML = Object.keys(o.scores).map((p) => `<span>${App.esc(p)} · ${o.scores[p]}</span>`).join('');
      }
      function submit() {
        if (busy) return;
        const v = parseInt(entry, 10);
        if (!entry || isNaN(v) || v < lo || v > hi) {
          fb = `Choisis entre ${lo} et ${hi}`; fbCls = 'bad'; App.sfx('bad'); paint();
          const i = el.q('#in'); i.classList.add('shake'); setTimeout(() => i.classList.remove('shake'), 400); return;
        }
        tries++; entry = '';
        if (v === secret) {
          busy = true; const who = cur();
          fb = `${o.mode === 'piege' ? App.icon('bomb', 26) : App.icon('target', 26)}<span>${v}, c’est le nombre !</span>`; fbCls = 'pop'; lo = hi = v;
          App.sfx(o.mode === 'piege' ? 'boom' : 'good'); App.vibe(o.mode === 'piege' ? [120, 60, 200] : [40, 40, 80]); paint();
          setTimeout(() => resolve({ by: who, tries, secret }), 1100); return;
        }
        const up = v < secret;
        if (up) lo = v + 1; else hi = v - 1;
        hist.push({ v, up });
        fb = `${up ? App.icon('arrow-big-up', 30) : App.icon('arrow-big-down', 30)}<span>${up ? 'Plus grand' : 'Plus petit'} que ${v}</span>`; fbCls = `${up ? 'up' : 'down'} pop`;
        App.sfx('tap'); App.vibe(15);
        turn++;
        paint();
      }
      paint();
    });
  }

  function endRound(o) {
    return new Promise((res) => App.screen({
      color: C, title: 'Devine le nombre', sub: o.sub, center: true,
      body: `<div class="center pop">${o.icon === 'bomb' ? App.icon('bomb', 54) : App.icon('target', 54)}<p class="big mt" style="color:var(--c)">${o.secret}</p><h1 style="margin-top:10px">${App.esc(o.head)}</h1><p class="muted mt">${App.esc(o.line)}</p></div>`,
      footer: App.btn(o.last ? 'Voir les résultats' : 'Manche suivante', 'ok', { cls: 'primary huge wide', icon: o.last ? 'trophy' : 'arrow-right' }),
    }, { ok: res }));
  }

  async function run(ctx) {
    const P = ctx.players; const o = ctx.opts; const S = {}; P.forEach((p) => (S[p] = 0));
    const piege = o.mode === 'piege';
    for (let m = 0; m < o.manches; m++) {
      const k = m % P.length; const order = P.slice(k).concat(P.slice(0, k));
      await App.pass(order[0], { color: C, msg: `Manche ${m + 1} : le premier à proposer`, label: 'On commence' });
      const r = await round({ max: +o.max, players: order, mode: o.mode, scores: S, title: 'Devine le nombre', sub: `Manche ${m + 1} sur ${o.manches} · ${piege ? 'nombre piégé' : 'trouve-le'}` });
      if (piege) P.forEach((p) => { if (p !== r.by) S[p]++; }); else S[r.by]++;
      await endRound({ secret: r.secret, sub: `Manche ${m + 1} sur ${o.manches}`, last: m === o.manches - 1, icon: piege ? 'bomb' : 'target', head: piege ? `${r.by} tombe dans le piège` : `${r.by} trouve !`, line: piege ? `Tous les autres marquent un point. ${r.tries} essai${r.tries > 1 ? 's' : ''} dans la manche.` : `Trouvé au bout de ${r.tries} essai${r.tries > 1 ? 's' : ''} pour le groupe.` });
    }
    App.results({ scores: P.map((p) => ({ nom: p, pts: S[p] })), unit: 'pts' });
  }

  async function solo() {
    const r = await round({ max: 1000, players: ['Toi'], mode: 'trouve', solo: true, title: 'Devine le nombre · solo', sub: 'Entre 1 et 1 000' });
    App.soloResult({ valeur: r.tries, sub: `Le nombre était ${r.secret}.` });
  }
})();
