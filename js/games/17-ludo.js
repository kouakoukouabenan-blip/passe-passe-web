/* Ludo — 2 à 4 joueurs sur le même téléphone, dé en 3D, ordinateur pour compléter ou jouer seul. */
(function () {
  const C = '#e5484d';

  // Couleurs des 4 camps, dans le sens des aiguilles d'une montre
  const CAMPS = [
    { id: 'rouge', nom: 'Rouge', c: '#e5484d', d: '#9e2429', l: '#fbd5d6' },
    { id: 'vert', nom: 'Vert', c: '#2ea56b', d: '#17643f', l: '#cdeedd' },
    { id: 'jaune', nom: 'Jaune', c: '#f2b51d', d: '#9a6d00', l: '#fcecc0' },
    { id: 'bleu', nom: 'Bleu', c: '#3b7ddd', d: '#1d4c91', l: '#d3e3fa' },
  ];

  // Parcours de 52 cases (x, y) sur une grille 15 x 15, en partant de la case de départ du rouge
  const TRACK = [];
  const seg = (a) => a.forEach((p) => TRACK.push(p));
  for (let x = 1; x <= 5; x++) TRACK.push([x, 6]);
  for (let y = 5; y >= 0; y--) TRACK.push([6, y]);
  TRACK.push([7, 0]);
  for (let y = 0; y <= 5; y++) TRACK.push([8, y]);
  for (let x = 9; x <= 14; x++) TRACK.push([x, 6]);
  TRACK.push([14, 7]);
  for (let x = 14; x >= 9; x--) TRACK.push([x, 8]);
  for (let y = 9; y <= 14; y++) TRACK.push([8, y]);
  TRACK.push([7, 14]);
  for (let y = 14; y >= 9; y--) TRACK.push([6, y]);
  for (let x = 5; x >= 0; x--) TRACK.push([x, 8]);
  seg([[0, 7], [0, 6]]);
  const START = [0, 13, 26, 39];
  const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  // Couloir d'arrivée de chaque camp (5 cases) puis le centre
  const LANE = [
    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
    [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  ];
  const CENTER = [[6.85, 7.5], [7.5, 6.85], [8.15, 7.5], [7.5, 8.15]];
  const YARD = [[0, 0], [9, 0], [9, 9], [0, 9]];
  const YSPOT = [[1.9, 1.9], [4.1, 1.9], [1.9, 4.1], [4.1, 4.1]];
  const END = 56; // progression : -1 au camp, 0..50 sur le parcours, 51..55 couloir, 56 arrivé

  App.register({
    id: 'ludo', nom: 'Ludo', couleur: C, icone: 'dice-5', cats: ['plateau', 'ambiance'],
    resume: 'Le grand classique : sors tes pions, fais le tour, rentre à la maison.',
    accroche: 'Le jeu de plateau de toujours, sur le téléphone posé au milieu. Lance le dé en 3D, sors tes pions avec un 6, mange ceux des autres et ramène les tiens à la maison.',
    joueurs: [2, 4], duree: '15 à 30 min',
    regles: [
      'Chacun son tour, touche le dé pour le lancer.',
      'Il faut un 6 pour sortir un pion de son camp.',
      'Un 6 donne droit à un nouveau lancer. Trois 6 de suite, et le tour passe.',
      'Tomber sur un pion adverse le renvoie dans son camp, et tu rejoues. Les cases avec une étoile et les cases de départ protègent.',
      'Pour rentrer au centre, il faut le chiffre exact. Le premier qui rentre tous ses pions gagne.',
    ],
    options: [
      { id: 'pions', label: 'Pions par joueur', def: 4, values: [{ v: 4, label: '4' }, { v: 2, label: '2 (plus court)' }] },
      { id: 'ordi', label: 'Ordinateur', def: 'non', values: [{ v: 'non', label: 'Non' }, { v: 'oui', label: 'Compléter à 4' }], hint: 'L’ordinateur joue les camps libres.' },
    ],
    run,
    solo: {
      texte: 'Toi contre trois joueurs de l’ordinateur. Gagne la partie avec le moins de tours possible.',
      label: 'Tours pour gagner', mieux: 'moins', icone: 'crown',
      fmt: (v) => `${v} tours`,
      run: solo,
    },
  });

  App.css(`
  .ludo .body{padding-top:4px}
  .ludo-board{width:min(100%,calc(100vh - 330px),58vh);margin:0 auto;aspect-ratio:1;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.45);background:#f6f1e7}
  .ludo-board svg{display:block;width:100%;height:100%}
  .ludo-pawn{transition:transform .14s ease-out;cursor:pointer}
  .ludo-pawn .ring{opacity:0}
  .ludo-pawn.can .ring{opacity:1;animation:ludoRing .8s ease-in-out infinite alternate}
  @keyframes ludoRing{from{stroke-width:.06}to{stroke-width:.16}}
  .ludo-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;width:min(100%,calc(100vh - 330px),58vh);margin:0 auto}
  .ludo-row.top{margin-bottom:10px}
  .ludo-row.bot{margin-top:10px}
  .ludo-seat{min-width:0;display:flex;align-items:center;gap:6px;min-height:92px;background:var(--card);border-radius:18px;padding:8px 8px 8px 12px;border:2px solid transparent;opacity:.4;transition:opacity .2s,border-color .2s}
  .ludo-row.top .ludo-seat{transform:rotate(180deg)}
  .ludo.flat .ludo-row.top .ludo-seat{transform:none}
  .ludo-seat.on{opacity:1;border-color:var(--sc)}
  .ludo-seat.free{visibility:hidden}
  .ludo-who{flex:1;min-width:0}
  .ludo-who b{display:flex;align-items:center;gap:6px;font-family:var(--disp);font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ludo-who b i{width:11px;height:11px;border-radius:50%;flex:none;background:var(--sc)}
  .ludo-who small{display:block;color:var(--tx2);font-size:13px;line-height:1.3;margin-top:4px}
  .ludo-dslot{flex:none;width:70px;height:72px}
  .ludo-seat:not(.on) .ludo-dslot{width:0}
  .ludo-dice{width:70px;height:72px;flex:none;perspective:420px;border:0;background:none;padding:0;position:relative}
  .ludo-dice:disabled{cursor:default}
  .ludo-dice::after{content:'';position:absolute;left:12px;right:12px;bottom:-4px;height:10px;border-radius:50%;background:rgba(0,0,0,.35);filter:blur(4px)}
  .ludo-cube{position:absolute;left:9px;top:8px;width:52px;height:52px;transform-style:preserve-3d;transition:transform 1s cubic-bezier(.2,.75,.25,1)}
  .ludo-face{position:absolute;inset:0;border-radius:11px;background:linear-gradient(145deg,#ffffff,#e9e4da);box-shadow:inset 0 0 0 1px rgba(0,0,0,.08),inset -3px -4px 8px rgba(0,0,0,.08);display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:7px;backface-visibility:hidden}
  .ludo-face i{width:9px;height:9px;border-radius:50%;background:#1d1820;place-self:center;box-shadow:inset 0 1px 1px rgba(255,255,255,.25)}
  .ludo-face.f1 i{background:var(--c,#e5484d);width:12px;height:12px}
  .ludo-dice.wait .ludo-cube{animation:ludoHint 1.1s ease-in-out infinite}
  @keyframes ludoHint{50%{translate:0 -4px}}
  .ludo-res .list{margin-top:6px}
  `);

  // Faces du dé : position des points dans une grille 3 x 3
  const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  // Orientation du cube pour montrer chaque face devant
  const FACE_TF = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 2: 'rotateY(90deg)', 5: 'rotateY(-90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)' };
  const SHOW = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
  function diceHtml() {
    const faces = [1, 2, 3, 4, 5, 6].map((n) => `<div class="ludo-face f${n}" style="transform:${FACE_TF[n]} translateZ(26px)">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => (PIPS[n].includes(k) ? `<i style="grid-area:${Math.ceil(k / 3)}/${((k - 1) % 3) + 1}"></i>` : '')).join('')}</div>`).join('');
    return `<button class="ludo-dice" data-act="roll" id="ldice" aria-label="Lancer le dé"><div class="ludo-cube" id="lcube">${faces}</div></button>`;
  }

  const ic = (name, x, y, s, col) => `<g transform="translate(${x},${y}) scale(${s / 24})" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(window.ICONS || {})[name] || ''}</g>`;

  function boardSvg(seats) {
    let s = '';
    // Cases du parcours
    TRACK.forEach(([x, y], i) => {
      const st = START.indexOf(i);
      const fill = st >= 0 ? CAMPS[st].c : '#fffdf8';
      s += `<rect x="${x + 0.03}" y="${y + 0.03}" width=".94" height=".94" rx=".12" fill="${fill}" stroke="#d9d0c1" stroke-width=".04"/>`;
      if (SAFE.has(i) && st < 0) s += ic('star', x + 0.18, y + 0.18, 0.64, '#b9ab93');
      if (st >= 0) s += ic('star', x + 0.18, y + 0.18, 0.64, 'rgba(255,255,255,.85)');
    });
    // Couloirs d'arrivée
    LANE.forEach((l, k) => l.forEach(([x, y]) => { s += `<rect x="${x + 0.03}" y="${y + 0.03}" width=".94" height=".94" rx=".12" fill="${CAMPS[k].c}" stroke="${CAMPS[k].d}" stroke-opacity=".25" stroke-width=".04"/>`; }));
    // Camps
    YARD.forEach(([x, y], k) => {
      const on = seats.includes(k);
      s += `<rect x="${x + 0.12}" y="${y + 0.12}" width="5.76" height="5.76" rx=".55" fill="${CAMPS[k].c}" opacity="${on ? 1 : 0.35}"/>`;
      s += `<rect x="${x + 0.8}" y="${y + 0.8}" width="4.4" height="4.4" rx=".5" fill="#fffdf8"/>`;
      YSPOT.forEach(([a, b]) => { s += `<circle cx="${x + a}" cy="${y + b}" r=".62" fill="${CAMPS[k].l}" stroke="${CAMPS[k].c}" stroke-width=".08"/>`; });
    });
    // Centre : quatre triangles
    const tri = [[[6, 6], [6, 9], [7.5, 7.5]], [[6, 6], [9, 6], [7.5, 7.5]], [[9, 6], [9, 9], [7.5, 7.5]], [[6, 9], [9, 9], [7.5, 7.5]]];
    tri.forEach((t, k) => { s += `<polygon points="${t.map((p) => p.join(',')).join(' ')}" fill="${CAMPS[k].c}" stroke="#fffdf8" stroke-width=".06"/>`; });
    return s;
  }

  function cellOf(camp, prog, slot) {
    if (prog < 0) { const [x, y] = YARD[camp]; const [a, b] = YSPOT[slot]; return [x + a, y + b]; }
    if (prog <= 50) { const [x, y] = TRACK[(START[camp] + prog) % 52]; return [x + 0.5, y + 0.5]; }
    if (prog < END) { const [x, y] = LANE[camp][prog - 51]; return [x + 0.5, y + 0.5]; }
    return CENTER[camp];
  }
  const trackIdx = (camp, prog) => (prog >= 0 && prog <= 50 ? (START[camp] + prog) % 52 : -1);

  /** Une partie. players : [{ nom, camp, bot }] */
  function game(o) {
    return new Promise((done) => {
      const N = o.pions; const PL = o.players;
      const seats = PL.map((p) => p.camp);
      const pawns = []; // { pl, camp, k, prog }
      PL.forEach((p, i) => { for (let k = 0; k < N; k++) pawns.push({ pl: i, camp: p.camp, k, prog: -1 }); });
      let cur = 0; let sixes = 0; let phase = 'roll'; let val = 0; let turns = [1, 0, 0, 0]; let rot = [0, 0];
      let movable = [];

      // Un coin par joueur : ceux du haut lisent à l'envers, le dé vient devant celui qui joue
      const seatHtml = (camp) => {
        const i = PL.findIndex((p) => p.camp === camp);
        if (i < 0) return `<div class="ludo-seat free"></div>`;
        return `<div class="ludo-seat" id="ls${camp}" style="--sc:${CAMPS[camp].c}"><div class="ludo-who"><b><i></i>${App.esc(PL[i].nom)}</b><small id="lm${camp}"></small></div><div class="ludo-dslot" id="ld${camp}"></div></div>`;
      };
      const el = App.screen({
        color: C, cls: `ludo ${o.flat ? 'flat' : ''}`, title: o.title || 'Ludo', sub: 'Le dé roule devant le joueur',
        body: `<div class="ludo-row top">${seatHtml(0)}${seatHtml(1)}</div><div class="ludo-board"><svg viewBox="0 0 15 15" id="lsvg">${boardSvg(seats)}<g id="lpawns">${pawns.map((p, i) => `<g class="ludo-pawn" data-act="pawn" data-arg="${i}" id="lp${i}"><circle class="ring" r=".52" fill="none" stroke="#1d1820"/><circle r=".4" cy=".07" fill="rgba(0,0,0,.28)"/><circle r=".38" fill="${CAMPS[p.camp].c}" stroke="#fff" stroke-width=".09"/><circle r=".17" fill="${CAMPS[p.camp].d}" opacity=".55"/></g>`).join('')}</g></svg></div><div class="ludo-row bot">${seatHtml(3)}${seatHtml(2)}</div><div hidden id="lstash">${diceHtml()}</div>`,
      }, {
        roll: () => { if (phase === 'roll' && !PL[cur].bot) roll(); },
        pawn: (i) => { if (phase === 'move' && !PL[cur].bot && movable.includes(+i)) move(+i); },
      });
      const q = (s) => el.q(s);
      const sleep = async (ms) => { await App.wait(ms); while (el.alive() && document.querySelector('.sheet-bg')) await App.wait(200); return el.alive(); };

      function place(animate) {
        // Empilement : décale les pions sur une même case
        const groups = {};
        pawns.forEach((p, i) => { const key = p.prog < 0 ? `y${p.camp}${p.k}` : p.prog >= END ? `c${p.camp}` : p.prog <= 50 ? `t${trackIdx(p.camp, p.prog)}` : `l${p.camp}${p.prog}`; (groups[key] = groups[key] || []).push(i); });
        Object.values(groups).forEach((g) => g.forEach((i, j) => {
          const p = pawns[i]; let [x, y] = cellOf(p.camp, p.prog, p.k);
          let sc = 1;
          if (g.length > 1) { sc = 0.72; const a = (j / g.length) * Math.PI * 2; x += Math.cos(a) * 0.2; y += Math.sin(a) * 0.2; }
          const n = q(`#lp${i}`); if (!animate) n.style.transition = 'none';
          n.style.transform = `translate(${x}px,${y}px) scale(${sc})`;
          if (!animate) { void n.getBoundingClientRect(); n.style.transition = ''; }
        }));
      }

      function header(msg) {
        const p = PL[cur]; const cp = CAMPS[p.camp];
        el.qa('.ludo-seat').forEach((n) => n.classList.toggle('on', n.id === `ls${p.camp}`));
        PL.forEach((x) => { const m = q(`#lm${x.camp}`); if (m) m.textContent = x === p ? msg || '' : ''; });
        const d = q('#ldice'); const slot = q(`#ld${p.camp}`);
        if (d.parentNode !== slot) slot.appendChild(d);
        d.style.setProperty('--c', cp.c);
      }

      function setDice(n) {
        const [rx, ry] = SHOW[n];
        rot[0] += 360 * (2 + Math.floor(Math.random() * 2)); rot[1] += 360 * (1 + Math.floor(Math.random() * 2));
        const bx = rot[0] - (rot[0] % 360) + rx; const by = rot[1] - (rot[1] % 360) + ry;
        rot = [bx, by];
        q('#lcube').style.transform = `rotateX(${bx}deg) rotateY(${by}deg)`;
      }

      function canMove(p, v) {
        if (p.prog >= END) return false;
        if (p.prog < 0) return v === 6;
        return p.prog + v <= END;
      }

      function turnStart() {
        if (!el.alive()) return;
        phase = 'roll'; movable = [];
        pawns.forEach((p, i) => q(`#lp${i}`).classList.remove('can'));
        const p = PL[cur];
        header(p.bot ? 'L’ordinateur lance le dé…' : sixes ? 'Encore à toi : lance le dé' : 'Touche le dé pour le lancer');
        const d = q('#ldice'); d.disabled = !!p.bot; d.classList.toggle('wait', !p.bot);
        if (p.bot) sleep(700).then((ok) => ok && phase === 'roll' && roll());
      }

      async function roll() {
        phase = 'anim'; q('#ldice').classList.remove('wait');
        val = 1 + Math.floor(Math.random() * 6);
        setDice(val); diceSound();
        if (!(await sleep(1050))) return;
        if (val === 6) sixes++;
        if (sixes === 3) { header('Trois 6 de suite : le tour passe'); App.sfx('bad'); sixes = 0; if (!(await sleep(1300))) return; return next(); }
        const mine = pawns.map((p, i) => i).filter((i) => pawns[i].pl === cur && canMove(pawns[i], val));
        if (!mine.length) {
          header(`${val} : aucun pion ne peut bouger`);
          if (!(await sleep(1200))) return;
          return val === 6 ? turnStart() : next();
        }
        // Un seul coup distinct : on le joue directement
        const distinct = [...new Map(mine.map((i) => [`${pawns[i].prog}`, i])).values()];
        if (distinct.length === 1 || PL[cur].bot) {
          header(`${val}`);
          if (!(await sleep(PL[cur].bot ? 650 : 350))) return;
          return move(PL[cur].bot ? botPick(mine) : distinct[0]);
        }
        movable = mine; phase = 'move';
        mine.forEach((i) => q(`#lp${i}`).classList.add('can'));
        header(`${val} : touche le pion à avancer`);
      }

      async function move(i) {
        phase = 'anim'; movable = [];
        pawns.forEach((p, j) => q(`#lp${j}`).classList.remove('can'));
        const p = pawns[i];
        if (p.prog < 0) { p.prog = 0; App.sfx('pop'); place(true); if (!(await sleep(260))) return; }
        else {
          for (let s = 0; s < val; s++) { p.prog++; App.sfx('tap'); place(true); if (!(await sleep(150))) return; }
        }
        let bonus = val === 6;
        // Prise
        const ti = trackIdx(p.camp, p.prog);
        if (ti >= 0 && !SAFE.has(ti)) {
          const hit = pawns.filter((x) => x.pl !== p.pl && trackIdx(x.camp, x.prog) === ti);
          if (hit.length) {
            hit.forEach((x) => { x.prog = -1; });
            App.sfx('boom'); App.vibe([60, 40, 90]); place(true); bonus = true;
            header(`${PL[cur].nom} mange ${hit.length > 1 ? 'des pions' : 'un pion'} ${CAMPS[hit[0].camp].nom.toLowerCase()} !`);
            if (!(await sleep(1100))) return;
          }
        }
        if (p.prog >= END) {
          App.sfx('good'); bonus = true;
          if (pawns.filter((x) => x.pl === cur).every((x) => x.prog >= END)) return finish(cur);
          header('Un pion à la maison !');
          if (!(await sleep(800))) return;
        }
        if (bonus) { if (val !== 6) sixes = 0; turnStart(); } else next();
      }

      function next() { sixes = 0; cur = (cur + 1) % PL.length; turns[cur]++; turnStart(); }

      function botPick(opts) {
        let best = opts[0]; let bs = -1e9;
        opts.forEach((i) => {
          const p = pawns[i]; const np = p.prog < 0 ? 0 : p.prog + val; let sc = np * 0.2;
          if (np >= END) sc += 100;
          if (p.prog < 0) sc += 45;
          const ti = trackIdx(p.camp, np);
          if (ti >= 0 && !SAFE.has(ti) && pawns.some((x) => x.pl !== p.pl && trackIdx(x.camp, x.prog) === ti)) sc += 70;
          if (ti >= 0 && SAFE.has(ti)) sc += 14;
          if (np > 50) sc += 18;
          // Danger : un adversaire à 1 à 6 cases derrière
          const danger = (t) => t >= 0 && !SAFE.has(t) && pawns.some((x) => x.pl !== p.pl && x.prog >= 0 && x.prog <= 50 && ((t - trackIdx(x.camp, x.prog) + 52) % 52) >= 1 && ((t - trackIdx(x.camp, x.prog) + 52) % 52) <= 6);
          if (danger(ti)) sc -= 22;
          if (p.prog >= 0 && danger(trackIdx(p.camp, p.prog))) sc += 12;
          sc += Math.random() * 2;
          if (sc > bs) { bs = sc; best = i; }
        });
        return best;
      }

      function finish(w) {
        phase = 'over';
        App.sfx('win');
        header(`${PL[w].nom} a ramené tous ses pions !`);
        setTimeout(() => { if (el.alive()) done({ winner: w, turns: turns[w], home: PL.map((_, i) => pawns.filter((x) => x.pl === i && x.prog >= END).length) }); }, 1400);
      }

      place(false);
      setDice(1);
      turnStart();
    });
  }

  // Bruit de dé : quelques chocs courts
  function diceSound() {
    if (!App.S.settings.sound) return;
    [0, 120, 260, 430, 620].forEach((t, i) => setTimeout(() => App.sfx(i % 2 ? 'tap' : 'tick'), t));
  }

  function seatsFor(n, fill) {
    if (fill) return [0, 1, 2, 3];
    return n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
  }

  async function run(ctx) {
    const P = ctx.players; const fill = ctx.opts.ordi === 'oui' && P.length < 4;
    const seats = seatsFor(P.length, fill);
    // Placement des humains : face à face à deux, puis dans l'ordre
    const humanSeats = P.length === 2 ? [0, 2] : P.length === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    let bots = 0;
    const players = seats.map((camp) => {
      const h = humanSeats.indexOf(camp);
      if (h >= 0 && h < P.length) return { nom: P[h], camp, bot: false };
      bots++; return { nom: `Ordinateur ${bots}`, camp, bot: true };
    });
    const r = await game({ players, pions: ctx.opts.pions });
    App.results({
      title: `${players[r.winner].nom} gagne\u00a0!`,
      sub: `En ${r.turns} tours, avec les ${CAMPS[players[r.winner].camp].nom.toLowerCase()}s.`,
      scores: players.map((p, i) => ({ nom: p.nom, pts: r.home[i], sub: CAMPS[p.camp].nom })),
      unit: 'à la maison', icon: 'crown',
    });
  }

  async function solo() {
    const players = [
      // Ton camp est en bas à gauche, devant toi ; tout se lit à l'endroit
      { nom: 'Toi', camp: 3, bot: false },
      { nom: 'Ordinateur 1', camp: 0, bot: true },
      { nom: 'Ordinateur 2', camp: 1, bot: true },
      { nom: 'Ordinateur 3', camp: 2, bot: true },
    ];
    const r = await game({ players, pions: 4, title: 'Ludo · solo', flat: true });
    const won = r.winner === 0;
    App.soloResult({
      valeur: won ? r.turns : null, valide: won,
      titre: won ? 'Tours pour gagner' : 'Perdu cette fois',
      sub: won ? 'Tous tes pions sont rentrés.' : `${players[r.winner].nom} a gagné. Tu avais ${r.home[0]} pion${r.home[0] > 1 ? 's' : ''} à la maison.`,
    });
  }
})();
