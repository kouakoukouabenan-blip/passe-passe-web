/* Dames — jeu de dames international (10 x 10) en duel sur le même écran, ou contre l'ordinateur. */
(function () {
  const C = '#b0472f';
  const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const DRAW = 50; // coups de dames sans prise ni pion avancé avant la nulle

  App.register({
    id: 'dames', nom: 'Dames', couleur: C, icone: 'grid-3x3', cats: ['plateau'],
    resume: 'Le damier de 100 cases, en duel sur un seul écran.',
    accroche: 'Le jeu de dames comme sous l’apatam : damier de 100 cases, 20 pions chacun, prise obligatoire et dames qui volent. Pose le téléphone entre vous deux.',
    joueurs: [2, 2], duree: '15 à 40 min',
    regles: [
      'Les blancs sont en bas, les noirs en haut. Les blancs commencent.',
      'Un pion avance d’une case en diagonale. Touche le pion, puis la case où il va.',
      'Prendre est obligatoire, en avant comme en arrière. S’il y a plusieurs prises possibles, il faut jouer celle qui prend le plus de pions. Les pièces jouables brillent.',
      'Une prise peut continuer : le pion saute encore tant qu’il peut prendre.',
      'Un pion qui finit son coup sur la dernière rangée devient dame. La dame avance et prend de loin, sur toute la diagonale.',
      'Celui qui n’a plus de pièce ou ne peut plus bouger perd. Après 25 coups chacun sans prise et sans pion avancé, la partie est nulle.',
    ],
    options: [
      { id: 'debut', label: 'Les blancs', def: 'premier', values: [{ v: 'premier', label: 'Le premier de la liste' }, { v: 'hasard', label: 'Au hasard' }] },
    ],
    run,
    solo: {
      texte: 'Toi avec les blancs contre l’ordinateur. Gagne en gardant le plus de pièces possible.',
      label: 'Pièces gardées', mieux: 'plus', icone: 'grid-3x3',
      fmt: (v) => `${v} pièce${v > 1 ? 's' : ''}`,
      run: solo,
    },
  });

  App.css(`
  .dames .body{display:flex;flex-direction:column;justify-content:center;gap:10px;padding-top:4px}
  .dm-seat{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:18px;padding:9px 14px;border:2px solid transparent;opacity:.45;transition:opacity .2s,border-color .2s}
  .dm-seat.top{transform:rotate(180deg)}
  .dames.flat .dm-seat.top{transform:none}
  .dm-seat.on{opacity:1;border-color:var(--c)}
  .dm-chip{width:26px;height:26px;border-radius:50%;flex:none;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}
  .dm-chip.w{background:radial-gradient(circle at 40% 35%,#fffaf0,#e6d8bd)}
  .dm-chip.b{background:radial-gradient(circle at 40% 35%,#5c4434,#2a1c13)}
  .dm-who{flex:1;min-width:0}
  .dm-who b{display:block;font-family:var(--disp);font-size:17px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dm-who small{display:block;color:var(--tx2);font-size:13px;line-height:1.3;margin-top:3px;min-height:17px}
  .dm-count{text-align:center;min-width:54px}
  .dm-count b{display:block;font-family:var(--disp);font-size:26px;font-weight:800;line-height:1;color:var(--c)}
  .dm-count small{font-size:11px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em}
  .dm-board{display:grid;grid-template-columns:repeat(10,1fr);width:min(100%,calc(100vh - 290px));aspect-ratio:1;margin:0 auto;border-radius:8px;overflow:hidden;border:6px solid #4a2a16;box-shadow:0 12px 28px rgba(0,0,0,.5)}
  .dm-sq{position:relative;border:0;padding:0;background:#efe0c2}
  .dm-sq.d{background:#8c5a36}
  .dm-sq.sel{background:#b07a3c}
  .dm-sq.from{background:#a26e44}
  .dm-sq.to::after{content:'';position:absolute;inset:32%;border-radius:50%;background:rgba(255,226,160,.85)}
  .dm-p{position:absolute;inset:9%;border-radius:50%;display:grid;place-items:center;transition:transform .12s}
  .dm-p.w{background:radial-gradient(circle at 40% 32%,#fffdf6,#eadcc0 60%,#cbb994);box-shadow:inset 0 -3px 0 rgba(0,0,0,.18),0 2px 3px rgba(0,0,0,.45)}
  .dm-p.b{background:radial-gradient(circle at 40% 32%,#6b5040,#33231a 60%,#1c130d);box-shadow:inset 0 -3px 0 rgba(0,0,0,.4),0 2px 3px rgba(0,0,0,.5)}
  .dm-p::before{content:'';position:absolute;inset:18%;border-radius:50%;border:1.5px solid rgba(0,0,0,.14)}
  .dm-p.b::before{border-color:rgba(255,255,255,.12)}
  .dm-p svg{width:58%;height:58%;position:relative}
  .dm-p.w svg{color:#b0472f}
  .dm-p.b svg{color:#f2c46b}
  .dm-sq.can .dm-p{box-shadow:0 0 0 2.5px #ffd28a,0 2px 3px rgba(0,0,0,.45)}
  .dm-sq.sel .dm-p{transform:scale(1.1)}
  .dm-sq.gone .dm-p{opacity:.35}
  `);

  /* ---------- règles ---------- */
  // Case : r * 10 + c. Pièces : 1 pion blanc, 2 dame blanche, -1 pion noir, -2 dame noire.
  const rc = (i) => [Math.floor(i / 10), i % 10];
  const at = (r, c) => (r >= 0 && r < 10 && c >= 0 && c < 10 ? r * 10 + c : -1);
  const side = (v) => (v > 0 ? 0 : v < 0 ? 1 : -1);
  function start() {
    const b = Array(100).fill(0);
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if ((r + c) % 2 === 1) { if (r < 4) b[at(r, c)] = -1; else if (r > 5) b[at(r, c)] = 1; }
    return b;
  }
  function caps(b, from) {
    const v = b[from]; const me = side(v); const king = Math.abs(v) === 2; const out = [];
    const free = (i) => i >= 0 && (b[i] === 0 || i === from);
    (function dfs(pos, taken, path) {
      let more = false; const [r, c] = rc(pos);
      for (const [dr, dc] of DIRS) {
        let k = 1; let mid = at(r + dr, c + dc);
        if (king) while (mid >= 0 && free(mid)) { k++; mid = at(r + dr * k, c + dc * k); }
        if (mid < 0 || b[mid] === 0 || side(b[mid]) === me || taken.includes(mid)) continue;
        if (mid === from) continue;
        let j = k + 1; let land = at(r + dr * j, c + dc * j);
        while (land >= 0 && free(land)) {
          more = true;
          dfs(land, taken.concat(mid), path.concat(land));
          if (!king) break;
          j++; land = at(r + dr * j, c + dc * j);
        }
      }
      if (!more && taken.length) out.push({ from, to: pos, path, taken });
    })(from, [], []);
    return out;
  }
  function moves(b, p) {
    let all = []; let best = 0;
    for (let i = 0; i < 100; i++) if (b[i] && side(b[i]) === p) caps(b, i).forEach((m) => { if (m.taken.length > best) { best = m.taken.length; all = []; } if (m.taken.length === best) all.push(m); });
    if (best) return all;
    const out = [];
    for (let i = 0; i < 100; i++) {
      const v = b[i]; if (!v || side(v) !== p) continue;
      const [r, c] = rc(i); const king = Math.abs(v) === 2;
      for (const [dr, dc] of DIRS) {
        if (!king && dr !== (p === 0 ? -1 : 1)) continue;
        let k = 1; let t = at(r + dr, c + dc);
        while (t >= 0 && b[t] === 0) { out.push({ from: i, to: t, path: [t], taken: [] }); if (!king) break; k++; t = at(r + dr * k, c + dc * k); }
      }
    }
    return out;
  }
  function apply(b, m) {
    b = b.slice(); const v = b[m.from]; b[m.from] = 0; m.taken.forEach((t) => { b[t] = 0; }); let nv = v;
    const r = Math.floor(m.to / 10);
    if (v === 1 && r === 0) nv = 2; if (v === -1 && r === 9) nv = -2;
    b[m.to] = nv; return b;
  }
  const count = (b, p) => b.filter((v) => side(v) === p).length;

  /* ---------- ordinateur ---------- */
  function evalB(b, me) {
    let s = 0;
    for (let i = 0; i < 100; i++) {
      const v = b[i]; if (!v) continue; const p = side(v); const [r, c] = rc(i);
      let x = Math.abs(v) === 2 ? 3.2 : 1 + 0.03 * (p === 0 ? 9 - r : r);
      if (c > 2 && c < 7 && r > 2 && r < 7) x += 0.05;
      if (Math.abs(v) === 1 && (p === 0 ? r === 9 : r === 0)) x += 0.04; // garder la base
      s += p === me ? x : -x;
    }
    return s;
  }
  function ab(b, turn, depth, a, z, me) {
    const mv = moves(b, turn);
    if (!mv.length) return turn === me ? -500 - depth : 500 + depth;
    if (depth <= 0 && !mv[0].taken.length) return evalB(b, me);
    if (depth <= -3) return evalB(b, me);
    if (turn === me) { let v = -1e9; for (const m of mv) { v = Math.max(v, ab(apply(b, m), 1 - turn, depth - 1, a, z, me)); a = Math.max(a, v); if (a >= z) break; } return v; }
    let v = 1e9; for (const m of mv) { v = Math.min(v, ab(apply(b, m), 1 - turn, depth - 1, a, z, me)); z = Math.min(z, v); if (a >= z) break; } return v;
  }
  function botMove(b, p, depth) {
    const mv = App.shuffle(moves(b, p)); if (mv.length === 1) return mv[0];
    let best = mv[0]; let bv = -1e9;
    mv.forEach((m) => { const v = ab(apply(b, m), 1 - p, depth - 1, -1e9, 1e9, p); if (v > bv) { bv = v; best = m; } });
    return best;
  }

  /* ---------- une partie ---------- */
  // players[0] : blancs en bas ; players[1] : noirs en haut (texte retourné)
  function game(o) {
    return new Promise((done) => {
      const PL = o.players;
      let b = start(); let turn = 0; let sel = -1; let legal = []; let busy = false; let quiet = 0; let n = 0; let marks = { from: -1, to: -1 };
      const crown = App.icon('crown', 16);
      const seat = (p) => `<div class="dm-seat ${p === 1 ? 'top' : ''}" id="ds${p}"><span class="dm-chip ${p ? 'b' : 'w'}"></span><div class="dm-who"><b>${App.esc(PL[p].nom)}</b><small id="dmm${p}"></small></div><div class="dm-count"><b id="dc${p}">20</b><small>pièces</small></div></div>`;
      const el = App.screen({
        color: C, cls: `dames ${o.flat ? 'flat' : ''}`, title: o.title || 'Dames', sub: o.sub || 'Blancs en bas, noirs en haut', back: o.back,
        body: `${seat(1)}<div class="dm-board" id="dboard"></div>${seat(0)}`,
      }, { sq: (i) => tap(+i) });
      const q = (s) => el.q(s);
      const sleep = async (ms) => { await App.wait(ms); while (el.alive() && document.querySelector('.sheet-bg')) await App.wait(200); return el.alive(); };
      const msg = (t, p) => { p = p == null ? turn : p; [0, 1].forEach((k) => { q(`#dmm${k}`).textContent = k === p ? t : ''; }); };

      function draw(gone) {
        gone = gone || [];
        const canFrom = new Set(PL[turn].bot || busy ? [] : legal.map((m) => m.from));
        const to = new Set(sel >= 0 ? legal.filter((m) => m.from === sel).map((m) => m.to) : []);
        let h = '';
        for (let i = 0; i < 100; i++) {
          const [r, c] = rc(i); const d = (r + c) % 2 === 1; const v = b[i];
          const cls = ['dm-sq', d ? 'd' : '', i === sel ? 'sel' : '', canFrom.has(i) ? 'can' : '', to.has(i) ? 'to' : '', (i === marks.from || i === marks.to) && sel < 0 ? 'from' : '', gone.includes(i) ? 'gone' : ''].join(' ');
          const pc = v ? `<span class="dm-p ${v > 0 ? 'w' : 'b'}">${Math.abs(v) === 2 ? crown : ''}</span>` : '';
          h += d ? `<button class="${cls}" data-act="sq" data-arg="${i}">${pc}</button>` : `<span class="${cls}"></span>`;
        }
        q('#dboard').innerHTML = h;
        [0, 1].forEach((p) => { q(`#dc${p}`).textContent = count(b, p); q(`#ds${p}`).classList.toggle('on', p === turn); });
      }

      function startTurn() {
        if (!el.alive()) return;
        legal = moves(b, turn); sel = -1;
        if (!legal.length) return finish(1 - turn, count(b, turn) ? 'bloqué' : 'plus de pièce');
        if (quiet >= DRAW) return finish(-1, 'nulle');
        draw();
        const p = PL[turn]; const k = legal[0].taken.length;
        msg(p.bot ? 'L’ordinateur réfléchit…' : k ? `Prise obligatoire : ${k} pion${k > 1 ? 's' : ''} à prendre` : 'À toi de jouer');
        if (p.bot) { busy = true; draw(); sleep(500).then((ok) => { if (ok) play(botMove(b, turn, o.depth || 4)); }); }
      }

      function tap(i) {
        if (busy || PL[turn].bot) return;
        if (sel >= 0) {
          const m = legal.filter((x) => x.from === sel && x.to === i);
          if (m.length) return play(m[0]);
        }
        if (legal.some((x) => x.from === i)) { sel = i; App.sfx('tap'); draw(); return; }
        if (b[i] && side(b[i]) === turn && legal[0].taken.length) { App.sfx('bad'); msg('Tu dois prendre : choisis une pièce qui brille'); }
        sel = -1; draw();
      }

      async function play(m) {
        busy = true; sel = -1; const v = b[m.from]; const b0 = b.slice();
        // Saut par saut
        let pos = m.from; const gone = [];
        for (let s = 0; s < m.path.length; s++) {
          const nb = b.slice(); nb[pos] = 0; nb[m.path[s]] = v; b = nb; pos = m.path[s];
          if (m.taken[s] != null) { gone.push(m.taken[s]); App.sfx('pop'); App.vibe(25); } else App.sfx('tap');
          marks = { from: m.from, to: pos }; draw(gone);
          if (!(await sleep(m.taken.length ? 320 : 120))) return;
        }
        const prom = (v === 1 && Math.floor(m.to / 10) === 0) || (v === -1 && Math.floor(m.to / 10) === 9);
        b = apply(b0, m);
        if (m.taken.length) { App.sfx(m.taken.length > 1 ? 'good' : 'skip'); }
        if (prom) { App.sfx('win'); msg('Nouvelle dame !'); }
        quiet = m.taken.length || Math.abs(v) === 1 ? 0 : quiet + 1;
        n++; draw();
        if (prom && !(await sleep(700))) return;
        turn = 1 - turn; busy = false; startTurn();
      }

      async function finish(w, why) {
        busy = true; legal = []; draw(); el.qa('.dm-seat').forEach((s) => s.classList.add('on'));
        if (w < 0) { msg('Partie nulle', 0); msg('Partie nulle', 1); } else { [0, 1].forEach((k) => { q(`#dmm${k}`).textContent = k === w ? 'Gagné !' : ''; }); }
        App.sfx(w < 0 ? 'end' : 'win');
        if (!(await sleep(1700))) return;
        done({ winner: w, why, left: [count(b, 0), count(b, 1)], moves: n });
      }

      startTurn();
    });
  }

  async function run(ctx) {
    let P = ctx.players.slice(0, 2);
    if (ctx.opts.debut === 'hasard' && Math.random() < 0.5) P = [P[1], P[0]];
    const players = [{ nom: P[0], bot: false }, { nom: P[1], bot: false }];
    const r = await game({ players });
    const why = r.why === 'nulle' ? '25 coups chacun sans prise : partie nulle.' : r.why === 'bloqué' ? `${players[1 - r.winner].nom} ne pouvait plus bouger.` : `${players[1 - r.winner].nom} n’a plus de pièce.`;
    App.results({
      title: r.winner < 0 ? 'Partie nulle' : `${players[r.winner].nom}\u00a0gagne\u00a0!`,
      sub: `${why} ${Math.ceil(r.moves / 2)} coups chacun.`,
      scores: players.map((p, i) => ({ nom: p.nom, pts: r.left[i], sub: i ? 'Noirs' : 'Blancs' })),
      unit: 'pièces', icon: 'grid-3x3', noRank: r.winner < 0,
    });
  }

  async function solo() {
    const players = [{ nom: 'Toi', bot: false }, { nom: 'Ordinateur', bot: true }];
    const r = await game({ players, depth: 4, title: 'Dames · solo', flat: true });
    const won = r.winner === 0;
    App.soloResult({
      valeur: won ? r.left[0] : null, valide: won,
      titre: won ? 'Pièces gardées' : r.winner < 0 ? 'Partie nulle' : 'Perdu cette fois',
      sub: won ? `Gagné en ${Math.ceil(r.moves / 2)} coups.` : `Il te restait ${r.left[0]} pièce${r.left[0] > 1 ? 's' : ''}, l’ordinateur ${r.left[1]}.`,
    });
  }

  App.damesRules = { start, moves, apply, caps, count }; // pour les tests
  App.damesGame = game;
})();
