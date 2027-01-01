/* Bataille navale — chacun place sa flotte en secret, puis on tire chacun son tour en se passant le téléphone. */
(function () {
  const C = '#2b7bb9';
  const FLEETS = {
    10: [{ nom: 'Porte-avions', n: 5 }, { nom: 'Croiseur', n: 4 }, { nom: 'Contre-torpilleur', n: 3 }, { nom: 'Sous-marin', n: 3 }, { nom: 'Torpilleur', n: 2 }],
    8: [{ nom: 'Croiseur', n: 4 }, { nom: 'Contre-torpilleur', n: 3 }, { nom: 'Sous-marin', n: 3 }, { nom: 'Torpilleur', n: 2 }],
  };
  const COLS = 'ABCDEFGHIJ';

  App.register({
    id: 'bataille', nom: 'Bataille navale', couleur: C, icone: 'ship', cats: ['plateau'],
    resume: 'Cache ta flotte, devine où est la sienne, coule tout.',
    accroche: 'Chacun cache ses bateaux sur sa mer, en secret. Ensuite on tire chacun son tour, case par case, en se passant le téléphone. Le premier qui coule toute la flotte d’en face gagne.',
    joueurs: [2, 2], duree: '15 à 25 min',
    regles: [
      'Chacun à son tour place ses bateaux sur sa grille, sans que l’autre regarde. Choisis un bateau, son sens, puis touche une case. « Au hasard » les place tout seul.',
      'Ensuite, à ton tour, touche une case de la mer d’en face pour tirer.',
      'À l’eau : rien. Touché : tu as trouvé un bout de bateau. Coulé : toutes ses cases sont touchées.',
      'Après chaque tir, passe le téléphone. Ta propre flotte reste cachée : touche « Voir ma flotte » pour regarder tes bateaux et les tirs reçus, puis touche encore pour la cacher.',
      'Le premier qui coule toute la flotte adverse gagne.',
    ],
    options: [
      { id: 'grille', label: 'Mer', def: 10, values: [{ v: 10, label: '10 x 10, cinq bateaux' }, { v: 8, label: '8 x 8, plus court' }] },
      { id: 'rejoue', label: 'Après un tir touché', def: 'non', values: [{ v: 'non', label: 'On passe' }, { v: 'oui', label: 'On rejoue' }] },
    ],
    run,
    solo: {
      texte: 'Ta flotte contre celle de l’ordinateur, qui tire aussi. Coule tout avec le moins de tirs possible.',
      label: 'Tirs pour gagner', mieux: 'moins', icone: 'crosshair',
      fmt: (v) => `${v} tirs`,
      run: solo,
    },
  });

  App.css(`
  .bn .body{padding-top:6px}
  .bn-grid{display:grid;gap:3px;width:min(100%,calc(100vh - 340px));margin:0 auto;padding:6px;border-radius:14px;background:linear-gradient(170deg,#123a5c,#0b2640);box-shadow:0 10px 24px rgba(0,0,0,.4)}
  .bn-grid.sm{width:min(62%,30vh);gap:2px;padding:4px;border-radius:10px}
  .bn-c{position:relative;aspect-ratio:1;border:0;padding:0;border-radius:4px;background:rgba(120,190,240,.13);display:grid;place-items:center;color:#fff}
  .bn-grid.sm .bn-c{border-radius:2px}
  .bn-c.ship{background:#9aa7b4;box-shadow:inset 0 -2px 0 rgba(0,0,0,.25)}
  .bn-c.ship.pre{background:rgba(255,210,138,.55)}
  .bn-c.bad{background:rgba(229,72,77,.5)}
  .bn-c.miss::after{content:'';width:26%;height:26%;border-radius:50%;background:rgba(220,240,255,.75)}
  .bn-c.hit{background:#e5484d}
  .bn-c.sunk{background:#7a1d21}
  .bn-c.hit svg,.bn-c.sunk svg{width:62%;height:62%}
  .bn-c.last{outline:2px solid #ffd28a;outline-offset:-2px}
  .bn-grid.aim .bn-c:not(.miss):not(.hit):not(.sunk):active{background:rgba(255,210,138,.5)}
  .bn-head{display:flex;justify-content:space-between;align-items:baseline;margin:2px 2px 8px}
  .bn-head b{font-family:var(--disp);font-size:16px}
  .bn-head small{color:var(--tx2);font-size:13px}
  .bn-msg{min-height:30px;text-align:center;font-family:var(--disp);font-size:21px;font-weight:800;margin:10px 0 6px}
  .bn-msg.hit{color:#ff7b7f}.bn-msg.miss{color:#8fc7f0}
  .bn-ships{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
  .bn-ship{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:11px;background:var(--card);border:2px solid transparent;font-size:13.5px;font-weight:600;color:var(--tx2)}
  .bn-ship i{display:flex;gap:2px}.bn-ship i span{width:8px;height:8px;border-radius:2px;background:#9aa7b4}
  .bn-ship.on{border-color:var(--c);color:var(--tx)}
  .bn-ship.done{opacity:.4}
  .bn-ship.sunk{text-decoration:line-through;opacity:.5}
  .bn-tools{display:flex;gap:8px;margin-top:4px}
  .bn-tools .btn{flex:1}
  .bn-own{margin-top:12px}.bn-own:empty{display:none}
  `);

  const flame = () => App.icon('flame', 16);

  /* ---------- flotte ---------- */
  function fits(N, ships, cells, skip) {
    const used = new Set(); ships.forEach((s, k) => { if (k !== skip && s.cells) s.cells.forEach((c) => used.add(c)); });
    return cells.every((c) => c >= 0 && !used.has(c));
  }
  function cellsOf(N, at, n, vert) {
    const r = Math.floor(at / N); const c = at % N; const out = [];
    for (let k = 0; k < n; k++) { const rr = vert ? r + k : r; const cc = vert ? c : c + k; out.push(rr < N && cc < N ? rr * N + cc : -1); }
    return out;
  }
  function randomFleet(N) {
    for (let tries = 0; tries < 500; tries++) {
      const ships = FLEETS[N].map((s) => ({ nom: s.nom, n: s.n, cells: null }));
      let ok = true;
      for (const s of ships) {
        let placed = false;
        for (let t = 0; t < 300 && !placed; t++) {
          const cells = cellsOf(N, App.rand(0, N * N - 1), s.n, Math.random() < 0.5);
          if (!fits(N, ships, cells)) continue;
          // pas collés, pour que le hasard soit lisible
          const near = new Set(); ships.forEach((o) => o.cells && o.cells.forEach((x) => { const r = Math.floor(x / N), c = x % N; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) near.add(rr * N + cc); } }));
          if (cells.some((x) => near.has(x))) continue;
          s.cells = cells; placed = true;
        }
        if (!placed) { ok = false; break; }
      }
      if (ok) return ships;
    }
    return null;
  }

  /* ---------- placement ---------- */
  function placement(name, N, o) {
    return new Promise((res) => {
      const ships = FLEETS[N].map((s) => ({ nom: s.nom, n: s.n, cells: null }));
      let cur = 0; let vert = false;
      const el = App.screen({
        color: C, cls: 'bn', title: o.title || name, sub: 'Place ta flotte en secret',
        body: `<div class="bn-grid" id="pg" style="grid-template-columns:repeat(${N},1fr)"></div><div class="bn-ships" id="ps"></div><div class="bn-tools">${App.btn('Tourner', 'rot', { cls: 'ghost', icon: 'rotate-cw', id: 'brot' })}${App.btn('Au hasard', 'rnd', { cls: 'ghost', icon: 'shuffle' })}</div>`,
        footer: App.btn('Ma flotte est prête', 'ok', { cls: 'primary huge wide', icon: 'check', id: 'pok', disabled: true }),
      }, {
        cell: (i) => {
          i = +i;
          const k = ships.findIndex((s) => s.cells && s.cells.includes(i));
          if (k >= 0) { ships[k].cells = null; cur = k; App.sfx('tap'); return draw(); }
          if (cur < 0) return;
          const cells = cellsOf(N, i, ships[cur].n, vert);
          if (!fits(N, ships, cells, cur)) { App.sfx('bad'); App.vibe(30); return; }
          ships[cur].cells = cells; App.sfx('pop');
          cur = ships.findIndex((s) => !s.cells); draw();
        },
        ship: (k) => { cur = +k; ships[cur].cells = null; App.sfx('tap'); draw(); },
        rot: () => { vert = !vert; App.sfx('tap'); draw(); },
        rnd: () => { const f = randomFleet(N); f.forEach((s, k) => { ships[k].cells = s.cells; }); cur = -1; App.sfx('skip'); draw(); },
        ok: () => { if (ships.every((s) => s.cells)) res(ships); },
      });
      function draw() {
        const own = new Set(); ships.forEach((s) => s.cells && s.cells.forEach((c) => own.add(c)));
        let h = ''; for (let i = 0; i < N * N; i++) h += `<button class="bn-c ${own.has(i) ? 'ship' : ''}" data-act="cell" data-arg="${i}" aria-label="${COLS[i % N]}${Math.floor(i / N) + 1}"></button>`;
        el.q('#pg').innerHTML = h;
        el.q('#ps').innerHTML = ships.map((s, k) => `<button class="bn-ship ${k === cur ? 'on' : ''} ${s.cells ? 'done' : ''}" data-act="ship" data-arg="${k}"><i>${'<span></span>'.repeat(s.n)}</i>${App.esc(s.nom)}</button>`).join('');
        el.q('#brot span').textContent = vert ? 'Vertical' : 'Horizontal';
        el.q('#pok').disabled = !ships.every((s) => s.cells);
      }
      draw();
    });
  }

  /* ---------- tirs ---------- */
  function fire(fleet, shots, i) {
    if (shots.has(i)) return null;
    shots.add(i);
    const s = fleet.find((x) => x.cells.includes(i));
    if (!s) return { r: 'miss' };
    const sunk = s.cells.every((c) => shots.has(c));
    const all = fleet.every((x) => x.cells.every((c) => shots.has(c)));
    return { r: sunk ? 'sunk' : 'hit', ship: s, all };
  }
  // Grille vue par le tireur : seulement ses tirs
  function targetHtml(N, fleet, shots, last, aim) {
    let h = '';
    for (let i = 0; i < N * N; i++) {
      let cls = ''; let in_ = '';
      if (shots.has(i)) {
        const s = fleet.find((x) => x.cells.includes(i));
        if (!s) cls = 'miss'; else { cls = s.cells.every((c) => shots.has(c)) ? 'sunk' : 'hit'; in_ = flame(); }
      }
      h += `<button class="bn-c ${cls} ${i === last ? 'last' : ''}" ${aim ? 'data-act="shoot"' : ''} data-arg="${i}">${in_}</button>`;
    }
    return `<div class="bn-grid ${aim ? 'aim' : ''}" style="grid-template-columns:repeat(${N},1fr)">${h}</div>`;
  }
  // Sa propre mer : ses bateaux et les tirs reçus
  function ownHtml(N, fleet, shots, last) {
    const own = new Set(); fleet.forEach((s) => s.cells.forEach((c) => own.add(c)));
    let h = '';
    for (let i = 0; i < N * N; i++) {
      const hit = shots.has(i); const sh = own.has(i);
      const cls = hit ? (sh ? (fleet.find((x) => x.cells.includes(i)).cells.every((c) => shots.has(c)) ? 'sunk' : 'hit') : 'miss') : sh ? 'ship' : '';
      h += `<span class="bn-c ${cls} ${i === last ? 'last' : ''}"></span>`;
    }
    return `<div class="bn-grid sm" style="grid-template-columns:repeat(${N},1fr)">${h}</div>`;
  }
  const fleetList = (fleet, shots) => `<div class="bn-ships">${fleet.map((s) => `<span class="bn-ship ${s.cells.every((c) => shots.has(c)) ? 'sunk' : ''}"><i>${'<span></span>'.repeat(s.n)}</i>${App.esc(s.nom)}</span>`).join('')}</div>`;
  const RES = { miss: 'À l’eau', hit: 'Touché !', sunk: 'Coulé !' };

  /** Un tir du joueur sur la mer d'en face. Renvoie le résultat. */
  function shootScreen(o) {
    return new Promise((res) => {
      let done = false;
      const body = () => `<div class="bn-head"><b>Mer de ${App.esc(o.foe)}</b><small>${o.count} tir${o.count > 1 ? 's' : ''}</small></div>${targetHtml(o.N, o.foeFleet, o.foeShots, o.last, !done)}<p class="bn-msg ${o.cls || ''}" id="bm">${App.esc(o.msg || 'Touche une case pour tirer')}</p>${fleetList(o.foeFleet, o.foeShots)}<div class="bn-own" id="bown"></div>`;
      // Sa propre flotte n'est dans la page que pendant qu'on la regarde : cachée à chaque nouveau tour et dès qu'on tire.
      let shown = false;
      const own = () => {
        el.q('#bown').innerHTML = shown ? `<div class="bn-head"><b>Ta flotte</b><small>${o.myLast != null ? `Son dernier tir : ${COLS[o.myLast % o.N]}${Math.floor(o.myLast / o.N) + 1}` : ''}</small></div>${ownHtml(o.N, o.myFleet, o.myShots, o.myLast)}` : '';
        el.q('.foot').innerHTML = App.btn(shown ? 'Cacher ma flotte' : 'Voir ma flotte', 'fleet', { cls: 'ghost wide', icon: shown ? 'eye-off' : 'eye', disabled: done });
      };
      const el = App.screen({ color: C, cls: 'bn', title: o.title || o.me, sub: o.sub || `À ${o.me} de tirer`, body: body() }, {
        fleet: () => {
          if (done) return;
          shown = !shown; App.sfx('tap'); own();
          const b = el.q('.body'); b.scrollTop = shown ? b.scrollHeight : 0;
        },
        shoot: (i) => {
          if (done) return; i = +i;
          const r = fire(o.foeFleet, o.foeShots, i); if (!r) return;
          done = true; o.last = i; o.count++;
          o.msg = r.r === 'sunk' ? `Coulé ! ${r.ship.nom}` : RES[r.r]; o.cls = r.r === 'miss' ? 'miss' : 'hit';
          App.sfx(r.r === 'miss' ? 'skip' : 'boom'); if (r.r !== 'miss') App.vibe(r.r === 'sunk' ? [60, 40, 120] : 50);
          if (r.r === 'sunk') setTimeout(() => App.sfx('good'), 450);
          shown = false; el.q('.body').innerHTML = body(); own();
          setTimeout(() => { if (el.alive()) res(r); }, o.fast ? 250 : 1300);
        },
      });
      own();
    });
  }

  async function run(ctx) {
    const N = +ctx.opts.grille; const again = ctx.opts.rejoue === 'oui';
    const P = ctx.players.slice(0, 2);
    const fleets = [];
    for (const p of P) { await App.pass(p, { color: C, msg: 'Place ta flotte. Passe le téléphone à', note: 'L’autre ne doit pas regarder.' }); fleets.push(await placement(p, N, {})); App.sfx('start'); }
    const shots = [new Set(), new Set()]; const count = [0, 0]; const last = [null, null];
    let t = 0;
    for (;;) {
      await App.pass(P[t], { color: C, msg: 'À toi de tirer. Passe le téléphone à', label: `C’est moi, ${P[t]}` });
      let r;
      do {
        r = await shootScreen({ N, me: P[t], foe: P[1 - t], foeFleet: fleets[1 - t], foeShots: shots[1 - t], myFleet: fleets[t], myShots: shots[t], myLast: last[1 - t], last: null, count: count[t] });
        count[t]++;
        last[t] = [...shots[1 - t]].pop();
        if (r.all) break;
      } while (again && r.r !== 'miss');
      if (r.all) {
        const sunk = (k) => fleets[k].filter((s) => s.cells.every((c) => shots[k].has(c))).length;
        App.results({
          title: `${P[t]}\u00a0gagne\u00a0!`, sub: `Toute la flotte de ${P[1 - t]} est coulée, en ${count[t]} tirs.`,
          scores: [0, 1].map((k) => ({ nom: P[k], pts: sunk(1 - k), sub: `${count[k]} tirs` })), unit: 'bateaux coulés', icon: 'ship',
        });
        return;
      }
      t = 1 - t;
    }
  }

  /* ---------- solo : l'ordinateur tire aussi ---------- */
  function botShot(N, fleet, shots) {
    const hitOpen = [...shots].filter((i) => { const s = fleet.find((x) => x.cells.includes(i)); return s && !s.cells.every((c) => shots.has(c)); });
    const free = (r, c) => r >= 0 && r < N && c >= 0 && c < N && !shots.has(r * N + c);
    if (hitOpen.length) {
      // Prolonger une ligne de touchés, sinon tirer autour
      const cand = [];
      hitOpen.forEach((i) => {
        const r = Math.floor(i / N), c = i % N;
        [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([dr, dc]) => {
          const inLine = hitOpen.includes((r - dr) * N + (c - dc)) && r - dr >= 0 && c - dc >= 0 && r - dr < N && c - dc < N;
          if (free(r + dr, c + dc)) cand.push({ i: (r + dr) * N + c + dc, w: inLine ? 3 : 1 });
        });
      });
      if (cand.length) { const m = Math.max(...cand.map((x) => x.w)); return App.pick(cand.filter((x) => x.w === m)).i; }
    }
    const open = []; for (let i = 0; i < N * N; i++) if (!shots.has(i) && (Math.floor(i / N) + (i % N)) % 2 === 0) open.push(i);
    if (open.length) return App.pick(open);
    for (let i = 0; i < N * N; i++) if (!shots.has(i)) return i;
    return 0;
  }

  async function solo() {
    const N = 10;
    const mine = await placement('Ta flotte', N, { title: 'Ta flotte' });
    const bot = randomFleet(N);
    const shotsOnBot = new Set(); const shotsOnMe = new Set(); let count = 0; let lastBot = null;
    App.sfx('start');
    for (;;) {
      const r = await shootScreen({ N, me: 'Toi', foe: 'l’ordinateur', title: 'Bataille navale · solo', sub: 'À toi de tirer', foeFleet: bot, foeShots: shotsOnBot, myFleet: mine, myShots: shotsOnMe, myLast: lastBot, last: null, count, fast: true });
      count++;
      if (r.all) {
        return App.soloResult({ valeur: count, valide: true, titre: 'Tirs pour gagner', sub: `Toute la flotte de l’ordinateur est coulée. Il avait touché ${[...shotsOnMe].filter((i) => mine.some((s) => s.cells.includes(i))).length} cases chez toi.` });
      }
      await App.wait(900);
      const i = botShot(N, mine, shotsOnMe); const br = fire(mine, shotsOnMe, i); lastBot = i;
      if (br.all) {
        App.sfx('boom');
        return App.soloResult({ valeur: null, valide: false, titre: 'Ta flotte est coulée', sub: `Tu as coulé ${((n) => `${n} bateau${n > 1 ? 'x' : ''}`)(bot.filter((s) => s.cells.every((c) => shotsOnBot.has(c))).length)} sur ${bot.length} en ${count} tirs.` });
      }
      if (br.r !== 'miss') App.vibe(40);
    }
  }

  App.navaleRules = { randomFleet, fire, botShot }; // pour les tests
})();
