/* Awalé — deux joueurs face à face sur le même téléphone, ou contre l'ordinateur. Règles abapa. */
(function () {
  const C = '#c9782e';
  const NB = 4; // graines par trou au départ
  const STALL = 60; // coups sans prise avant le partage

  App.register({
    id: 'awale', nom: 'Awalé', couleur: C, icone: 'grip-horizontal', cats: ['plateau'],
    resume: 'Le jeu de graines de chez nous : sème, compte et ramasse.',
    accroche: 'Douze trous, quarante-huit graines et deux joueurs face à face. Pose le téléphone entre vous : chacun joue la rangée de son côté. Celui qui ramasse plus de 24 graines gagne.',
    joueurs: [2, 2], duree: '10 à 20 min',
    regles: [
      'Chacun a la rangée de six trous de son côté, avec quatre graines dans chaque trou.',
      'À ton tour, touche un de tes trous : ses graines sont semées une à une dans les trous suivants, en tournant vers la droite.',
      'Si la dernière graine tombe chez l’adversaire et fait 2 ou 3 graines dans ce trou, tu les ramasses. Tu ramasses aussi les trous d’avant qui ont 2 ou 3 graines, tant qu’ils se suivent chez lui.',
      'Un trou de 12 graines ou plus fait le tour complet : on saute le trou de départ.',
      'Si l’adversaire n’a plus de graines, tu dois jouer un coup qui lui en donne. Et tu ne peux pas lui prendre toutes ses graines d’un coup : ce coup-là ne ramasse rien.',
      'Le premier à plus de 24 graines gagne. Si personne ne ramasse rien pendant 30 tours chacun, chacun garde les graines de son côté.',
    ],
    options: [
      { id: 'debut', label: 'Qui commence', def: 'hasard', values: [{ v: 'hasard', label: 'Au hasard' }, { v: 'premier', label: 'Le premier de la liste' }] },
    ],
    run,
    solo: {
      texte: 'Toi contre l’ordinateur, qui calcule plusieurs coups d’avance. Gagne avec le plus de graines possible.',
      label: 'Graines ramassées', mieux: 'plus', icone: 'grip-horizontal',
      fmt: (v) => `${v} graines`,
      run: solo,
    },
  });

  App.css(`
  .awale .body{display:flex;flex-direction:column;justify-content:center;gap:12px;padding-top:6px}
  .aw-seat{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:18px;padding:10px 14px;border:2px solid transparent;opacity:.45;transition:opacity .2s,border-color .2s}
  .aw-seat.top{transform:rotate(180deg)}
  .aw-seat.on{opacity:1;border-color:var(--c)}
  .aw-who{flex:1;min-width:0}
  .aw-who b{display:block;font-family:var(--disp);font-size:17px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .aw-who small{display:block;color:var(--tx2);font-size:13px;line-height:1.3;margin-top:3px;min-height:17px}
  .aw-store{flex:none;text-align:center;min-width:64px}
  .aw-store b{display:block;font-family:var(--disp);font-size:30px;font-weight:800;line-height:1;color:var(--c)}
  .aw-store small{font-size:11.5px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em}
  .aw-board{position:relative;border-radius:26px;padding:12px 10px;background:linear-gradient(160deg,#9a5a24,#6d3a12 55%,#5a2f0e);box-shadow:inset 0 2px 0 rgba(255,255,255,.18),inset 0 -6px 14px rgba(0,0,0,.35),0 14px 30px rgba(0,0,0,.45)}
  .aw-board::before{content:'';position:absolute;inset:0;border-radius:inherit;background:repeating-linear-gradient(100deg,rgba(255,255,255,.035) 0 3px,transparent 3px 11px);pointer-events:none}
  .aw-row{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
  .aw-row+.aw-row{margin-top:10px}
  .aw-hole{position:relative;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 38%,#3f210a,#2a1505 70%);box-shadow:inset 0 5px 9px rgba(0,0,0,.6),0 1px 0 rgba(255,255,255,.16);border:0;padding:0;transition:box-shadow .2s,transform .15s}
  .aw-hole.can{box-shadow:inset 0 5px 9px rgba(0,0,0,.6),0 0 0 3px #ffd28a}
  .aw-hole.can:active{transform:scale(.94)}
  .aw-hole.hit{box-shadow:inset 0 5px 9px rgba(0,0,0,.6),0 0 0 3px #7ee0a3}
  .aw-hole.last{box-shadow:inset 0 5px 9px rgba(0,0,0,.6),0 0 0 2px rgba(255,255,255,.55)}
  .aw-seed{position:absolute;width:24%;height:19%;border-radius:50%;background:radial-gradient(ellipse at 35% 30%,#f4e3c1,#c7a273 55%,#8d6a40);box-shadow:0 1px 1px rgba(0,0,0,.5);translate:-50% -50%}
  .aw-n{position:absolute;left:50%;bottom:-7px;translate:-50% 0;min-width:22px;height:18px;padding:0 5px;border-radius:9px;background:#1d1108;color:#f2dcb6;font-size:11.5px;font-weight:700;line-height:18px;text-align:center}
  .aw-row.top .aw-n{bottom:auto;top:-7px;transform:rotate(180deg)}
  .awale.flat .aw-seat.top,.awale.flat .aw-row.top .aw-n{transform:none}
  `);

  // Positions des graines dans un trou (spirale régulière, stable)
  const SPOTS = [];
  for (let k = 0; k < 16; k++) {
    const a = k * 2.39996 + 0.6; const r = k === 0 ? 0 : 13 + Math.sqrt(k) * 7.2;
    SPOTS.push([50 + Math.cos(a) * Math.min(r, 31), 50 + Math.sin(a) * Math.min(r, 31), (k * 47) % 180]);
  }
  const seedsHtml = (n) => SPOTS.slice(0, Math.min(n, 16)).map(([x, y, r]) => `<i class="aw-seed" style="left:${x}%;top:${y}%;rotate:${r}deg"></i>`).join('');

  /* ---------- règles ---------- */
  const own = (p, i) => (p === 0 ? i < 6 : i >= 6);
  const sideSum = (b, p) => b.slice(p === 0 ? 0 : 6, p === 0 ? 6 : 12).reduce((a, x) => a + x, 0);
  function sow(b, i) {
    b = b.slice(); let n = b[i]; b[i] = 0; let j = i; const path = [];
    while (n > 0) { j = (j + 1) % 12; if (j === i) continue; b[j]++; n--; path.push(j); }
    return { b, last: j, path };
  }
  function captures(b, last, p) {
    const caps = [];
    let k = last;
    while (!own(p, k) && (b[k] === 2 || b[k] === 3)) { caps.push(k); k = (k + 11) % 12; if (own(p, k)) break; }
    if (!caps.length) return [];
    const taken = caps.reduce((a, x) => a + b[x], 0);
    if (taken === sideSum(b, 1 - p)) return []; // pas le droit d'affamer l'adversaire d'un seul coup
    return caps;
  }
  function legal(b, p) {
    const mine = []; for (let i = 0; i < 12; i++) if (own(p, i) && b[i] > 0) mine.push(i);
    if (sideSum(b, 1 - p) > 0) return mine;
    return mine.filter((i) => sideSum(sow(b, i).b, 1 - p) > 0);
  }
  function play(st, i) {
    const p = st.turn; const s = sow(st.b, i); const caps = captures(s.b, s.last, p);
    const b = s.b.slice(); let got = 0; caps.forEach((k) => { got += b[k]; b[k] = 0; });
    const store = st.store.slice(); store[p] += got;
    return { b, store, turn: 1 - p, still: got ? 0 : st.still + 1, path: s.path, caps, last: s.last };
  }
  // Fin de partie : renvoie null ou le state final (graines restantes réparties)
  function ended(st) {
    if (st.store[0] > 24 || st.store[1] > 24 || (st.store[0] === 24 && st.store[1] === 24)) return { st, why: 'score' };
    const stuck = !legal(st.b, st.turn).length;
    if (stuck || st.still >= STALL) {
      const store = [st.store[0] + sideSum(st.b, 0), st.store[1] + sideSum(st.b, 1)];
      return { st: Object.assign({}, st, { b: Array(12).fill(0), store }), why: stuck ? 'stuck' : 'stall', left: [sideSum(st.b, 0), sideSum(st.b, 1)] };
    }
    return null;
  }

  /* ---------- ordinateur : minimax alpha-bêta ---------- */
  function search(st, depth, alpha, beta, me) {
    const e = ended(st);
    if (e) { const d = e.st.store[me] - e.st.store[1 - me]; return d > 0 ? 1000 + d : d < 0 ? -1000 + d : 0; }
    if (depth === 0) return st.store[me] - st.store[1 - me] + 0.05 * (sideSum(st.b, me) - sideSum(st.b, 1 - me));
    const mv = legal(st.b, st.turn);
    if (st.turn === me) {
      let v = -1e9;
      for (const i of mv) { v = Math.max(v, search(play(st, i), depth - 1, alpha, beta, me)); alpha = Math.max(alpha, v); if (alpha >= beta) break; }
      return v;
    }
    let v = 1e9;
    for (const i of mv) { v = Math.min(v, search(play(st, i), depth - 1, alpha, beta, me)); beta = Math.min(beta, v); if (alpha >= beta) break; }
    return v;
  }
  function botMove(st, depth) {
    const me = st.turn; let best = null; let bv = -1e9;
    App.shuffle(legal(st.b, me)).forEach((i) => { const v = search(play(st, i), depth - 1, -1e9, 1e9, me); if (v > bv) { bv = v; best = i; } });
    return best;
  }

  /* ---------- une partie ---------- */
  // players : [{ nom, bot }] — le joueur 0 est en bas, le joueur 1 en haut (texte retourné)
  function game(o) {
    return new Promise((done) => {
      const PL = o.players;
      let st = { b: Array(12).fill(NB), store: [0, 0], turn: o.first || 0, still: 0 };
      let busy = false; let moves = 0;
      const hole = (i) => `<button class="aw-hole" data-act="hole" data-arg="${i}" id="ah${i}" aria-label="Trou ${i + 1}"></button>`;
      const seat = (p) => `<div class="aw-seat ${p === 1 ? 'top' : ''}" id="as${p}"><div class="aw-who"><b>${App.esc(PL[p].nom)}</b><small id="am${p}"></small></div><div class="aw-store"><b id="ag${p}">0</b><small>graines</small></div></div>`;
      const el = App.screen({
        color: C, cls: `awale ${o.flat ? 'flat' : ''}`, title: o.title || 'Awalé', sub: o.sub || 'Chacun joue la rangée de son côté', back: o.back,
        body: `${seat(1)}<div class="aw-board"><div class="aw-row top">${[11, 10, 9, 8, 7, 6].map(hole).join('')}</div><div class="aw-row">${[0, 1, 2, 3, 4, 5].map(hole).join('')}</div></div>${seat(0)}`,
      }, {
        hole: (i) => { i = +i; if (busy || PL[st.turn].bot || !own(st.turn, i)) return; if (!legal(st.b, st.turn).includes(i)) { App.sfx('bad'); msg(st.b[i] ? 'Ce coup ne lui donne aucune graine' : 'Ce trou est vide'); return; } go(i); },
      });
      const q = (s) => el.q(s);
      const sleep = async (ms) => { await App.wait(ms); while (el.alive() && document.querySelector('.sheet-bg')) await App.wait(200); return el.alive(); };
      function msg(t, p) { p = p == null ? st.turn : p; [0, 1].forEach((k) => { q(`#am${k}`).textContent = k === p ? t : ''; }); }
      function drawHole(i, n) { q(`#ah${i}`).innerHTML = `${seedsHtml(n)}<span class="aw-n">${n}</span>`; }
      function drawAll() {
        for (let i = 0; i < 12; i++) drawHole(i, st.b[i]);
        [0, 1].forEach((p) => { q(`#ag${p}`).textContent = st.store[p]; q(`#as${p}`).classList.toggle('on', p === st.turn); });
      }
      function marks() {
        const can = PL[st.turn].bot ? [] : legal(st.b, st.turn);
        el.qa('.aw-hole').forEach((h) => h.classList.toggle('can', can.includes(+h.dataset.arg)));
      }
      function turn() {
        if (!el.alive()) return;
        const e = ended(st);
        if (e) return finish(e);
        drawAll(); marks();
        const p = PL[st.turn];
        msg(p.bot ? 'L’ordinateur réfléchit…' : sideSum(st.b, 1 - st.turn) === 0 ? 'Il n’a plus rien : donne-lui des graines' : 'À toi : touche un de tes trous');
        if (p.bot) {
          busy = true;
          sleep(650).then((ok) => { if (ok) go(botMove(st, o.depth || 6)); });
        }
      }
      async function go(i) {
        busy = true; el.qa('.aw-hole').forEach((h) => h.classList.remove('can', 'last'));
        const before = st.b.slice(); const p = st.turn;
        const nx = play(st, i); moves++;
        // Semis animé, graine par graine
        const cur = before.slice(); cur[i] = 0; drawHole(i, 0); App.sfx('pop');
        q(`#ah${i}`).classList.add('last');
        if (!(await sleep(220))) return;
        const step = nx.path.length > 14 ? 90 : 150;
        for (const j of nx.path) { cur[j]++; drawHole(j, cur[j]); App.sfx('tap'); if (!(await sleep(step))) return; }
        q(`#ah${i}`).classList.remove('last');
        if (nx.caps.length) {
          nx.caps.forEach((k) => q(`#ah${k}`).classList.add('hit'));
          const got = nx.caps.reduce((a, k) => a + cur[k], 0);
          msg(`${PL[p].nom} ramasse ${got} graines`, p); App.sfx('good'); App.vibe(40);
          if (!(await sleep(800))) return;
          nx.caps.forEach((k) => q(`#ah${k}`).classList.remove('hit'));
        } else if (!(await sleep(200))) return;
        st = { b: nx.b, store: nx.store, turn: nx.turn, still: nx.still };
        busy = false; turn();
      }
      async function finish(e) {
        busy = true; el.qa('.aw-hole').forEach((h) => h.classList.remove('can'));
        st = e.st; drawAll(); el.qa('.aw-seat').forEach((s) => s.classList.add('on'));
        const w = st.store[0] > st.store[1] ? 0 : st.store[1] > st.store[0] ? 1 : -1;
        const why = e.why === 'stuck' ? 'Plus de coup possible : chacun garde les graines de son côté.' : e.why === 'stall' ? 'Trop longtemps sans prise : chacun garde les graines de son côté.' : '';
        msg(w < 0 ? 'Égalité' : 'Gagné !', w < 0 ? 0 : w); if (w < 0) msg('Égalité', 1);
        App.sfx(w < 0 ? 'end' : 'win');
        if (!(await sleep(1600))) return;
        done({ winner: w, store: st.store, why, moves });
      }
      turn();
    });
  }

  async function run(ctx) {
    const P = ctx.players.slice(0, 2);
    const first = ctx.opts.debut === 'premier' ? 0 : App.rand(0, 1);
    const players = [{ nom: P[0], bot: false }, { nom: P[1], bot: false }];
    const r = await game({ players, first });
    App.results({
      title: r.winner < 0 ? 'Égalité !' : `${players[r.winner].nom}\u00a0gagne\u00a0!`,
      sub: r.why || `En ${r.moves} coups.`,
      scores: players.map((p, i) => ({ nom: p.nom, pts: r.store[i] })),
      unit: 'graines', icon: 'grip-horizontal',
    });
  }

  async function solo() {
    const players = [{ nom: 'Toi', bot: false }, { nom: 'Ordinateur', bot: true }];
    const r = await game({ players, first: App.rand(0, 1), depth: 7, title: 'Awalé · solo', flat: true });
    const won = r.winner === 0;
    App.soloResult({
      valeur: won ? r.store[0] : null, valide: won,
      titre: won ? 'Graines ramassées' : r.winner < 0 ? 'Égalité' : 'Perdu cette fois',
      sub: won ? `Contre ${r.store[1]} pour l’ordinateur. ${r.why}` : `L’ordinateur a ${r.store[1]} graines, toi ${r.store[0]}.`,
    });
  }

  App.awaleRules = { sow, captures, legal, play, ended }; // pour les tests
  App.awaleGame = game;
})();
