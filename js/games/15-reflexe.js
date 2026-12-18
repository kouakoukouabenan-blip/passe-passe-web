/* Réflexe — le téléphone à plat au milieu, chacun sa zone, le plus rapide marque. */
(function () {
  const C = '#ffd23f';
  const GREEN = '#2ec27e';
  const FAKES = ['#ef4d56', '#4d8dff', '#ffd23f', '#a06bff', '#ff8a2a', '#4cc3d9'];
  const WORDS = [['ROUGE', '#ef4d56'], ['VERT', '#2ec27e'], ['BLEU', '#4d8dff'], ['JAUNE', '#ffd23f'], ['VIOLET', '#b07cff'], ['ORANGE', '#ff8a2a']];

  App.css(`
  .reflexe-play{background:#100c15}
  .reflexe-play .body{padding:0;overflow:hidden;position:relative}
  .reflexe-arena{position:absolute;inset:0;touch-action:none}
  .reflexe-z{position:absolute;inset:0;background:var(--zc);transition:background .25s}
  .reflexe-z.good{background:rgba(46,194,126,.55);transition:none}
  .reflexe-z.bad{background:rgba(239,77,86,.5);transition:none}
  .reflexe-z.lock{background:rgba(255,255,255,.015)}
  .reflexe-line{position:absolute;inset:0;pointer-events:none}
  .reflexe-lab{position:absolute;left:0;top:0;width:150px;display:flex;flex-direction:column;align-items:center;pointer-events:none;transition:opacity .2s}
  .reflexe-lab b{font-family:var(--disp);font-weight:800;font-size:52px;line-height:1;color:#fff}
  .reflexe-lab span{font-weight:700;font-size:16px;margin-top:2px;color:var(--pc);max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .reflexe-lab small{height:16px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3)}
  .reflexe-lab em{position:absolute;top:-34px;font-style:normal;font-family:var(--disp);font-weight:800;font-size:30px;animation:reflexeUp .8s ease forwards}
  .reflexe-lab em.p{color:#7cf0b4}.reflexe-lab em.m{color:#ff8b92}
  @keyframes reflexeUp{from{opacity:1;transform:translateY(10px)}to{opacity:0;transform:translateY(-14px)}}
  .reflexe-z.lock+.reflexe-lab{opacity:.45}
  .reflexe-sig{position:absolute;border-radius:50%;pointer-events:none;background:#2c2439;box-shadow:0 0 0 6px rgba(255,255,255,.04),0 10px 40px rgba(0,0,0,.5);transition:background .05s}
  .reflexe-sig.go{box-shadow:0 0 0 8px rgba(46,194,126,.25),0 0 60px rgba(46,194,126,.55)}
  .reflexe-box{position:absolute;pointer-events:none;border-radius:28px;background:#1b1624;box-shadow:0 0 0 2px rgba(255,255,255,.06),0 10px 40px rgba(0,0,0,.5)}
  .reflexe-w{position:absolute;left:50%;top:50%;font-family:var(--disp);font-weight:800;letter-spacing:.02em;white-space:nowrap;line-height:1}
  .reflexe-msg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;font-family:var(--disp);font-weight:800;color:#fff;text-align:center;white-space:nowrap}
  .reflexe-intro .ill{width:110px;height:110px;border-radius:32px;background:var(--c-soft);color:var(--c);display:grid;place-items:center;margin:0 auto 18px}
  `);

  App.register({
    id: 'reflexe', nom: 'Réflexe', couleur: C, icone: 'zap', cats: ['ambiance'],
    resume: 'Le plus rapide à toucher sa zone marque.',
    accroche: 'Le téléphone à plat au milieu, chacun sa zone. Au bon signal, touche la tienne avant les autres. Mais attention aux pièges.',
    joueurs: [2, 4], duree: '3 à 5 min',
    regles: [
      'Posez le téléphone à plat au milieu. Chacun a sa zone, tournée vers lui.',
      'Mode « Le vert » : touche ta zone dès que le rond devient vert, pas avant.',
      'Mode « Couleur et mot » : touche quand le mot est écrit dans sa propre couleur.',
      'Le premier qui touche au bon moment marque un point. Trop tôt, tu perds un point et ta zone est bloquée.',
      'Le premier au score visé gagne.',
    ],
    options: [
      { id: 'mode', label: 'Mode', def: 'vert', values: [{ v: 'vert', label: 'Le vert' }, { v: 'mot', label: 'Couleur et mot' }] },
      { id: 'but', label: 'Points pour gagner', def: 7, values: [{ v: 5, label: '5' }, { v: 7, label: '7' }, { v: 10, label: '10' }] },
    ],
    run,
    solo: {
      texte: 'Seul face au rond : touche l’écran dès qu’il devient vert, pas avant. Cinq essais, on garde ta moyenne.',
      label: 'Temps moyen', mieux: 'moins', icone: 'zap',
      fmt: (v) => `${v} ms`,
      run: solo,
    },
  });

  App.css(`
  .reflexe-solo .body{padding:0;overflow:hidden;position:relative}
  .rs-arena{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;touch-action:none;user-select:none;-webkit-user-select:none}
  .rs-top{position:absolute;top:calc(14px + var(--safe-t));left:0;right:0;display:flex;justify-content:center;gap:8px}
  .rs-top i{width:28px;height:6px;border-radius:3px;background:var(--card2)}
  .rs-top i.on{background:var(--c)}
  .rs-sig{width:min(62vw,240px);height:min(62vw,240px);border-radius:50%;background:#2c2439;box-shadow:0 0 0 8px rgba(255,255,255,.04),0 10px 40px rgba(0,0,0,.5);transition:background .05s}
  .rs-sig.go{box-shadow:0 0 0 10px rgba(46,194,126,.25),0 0 70px rgba(46,194,126,.6)}
  .rs-msg{font-family:var(--disp);font-weight:800;font-size:30px;text-align:center;min-height:76px;padding:0 20px}
  .rs-msg small{display:block;font-family:var(--body,inherit);font-weight:500;font-size:15px;color:var(--tx3);margin-top:6px}
  .rs-list{display:flex;flex-direction:column;gap:6px}
  `);

  async function solo() {
    const TOURS = 5; const temps = []; let faux = 0;
    const el = App.screen({ color: C, cls: 'reflexe-play reflexe-solo', noBar: true, body: `<div class="rs-arena" id="ra"><div class="rs-top" id="rt">${Array.from({ length: TOURS }, () => '<i></i>').join('')}</div><div class="rs-sig" id="rsig"></div><div class="rs-msg" id="rm"></div></div>` });
    const ar = el.q('#ra'); const sig = el.q('#rsig'); const msg = el.q('#rm');
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const live = () => el.alive();
    const say = (t, sub) => { msg.innerHTML = `${App.esc(t)}${sub ? `<small>${App.esc(sub)}</small>` : ''}`; };
    const idle = () => { sig.style.background = '#2c2439'; sig.classList.remove('go'); };
    const bars = () => el.q('#rt').querySelectorAll('i').forEach((b, i) => b.classList.toggle('on', i < temps.length));
    let phase = 'pause'; let t0 = 0; let tap = null;
    ar.addEventListener('pointerdown', (e) => { e.preventDefault(); if (tap) tap(performance.now()); });
    const waitTap = () => new Promise((r) => { tap = (t) => { tap = null; r(t); }; });

    say('Touche l’écran pour commencer', 'Garde le doigt prêt, pas posé.');
    await waitTap(); if (!live()) return;
    while (temps.length < TOURS && live()) {
      idle(); say('Attends le vert…'); phase = 'wait';
      let early = false;
      const go = new Promise(async (res) => {
        const tg = App.rand(1500, 5000); let t = 0;
        while (phase === 'wait') {
          const rest = tg - t;
          if (rest > 1400 && Math.random() < 0.5) {
            const w = App.rand(300, Math.min(1200, rest - 1100)); await sleep(w); t += w; if (phase !== 'wait') return res();
            sig.style.background = App.pick(FAKES); const d = App.rand(400, 750); await sleep(d); t += d; if (phase !== 'wait') return res();
            idle();
          } else { await sleep(Math.max(0, rest)); if (phase !== 'wait') return res(); break; }
        }
        sig.style.background = GREEN; sig.classList.add('go'); t0 = performance.now(); phase = 'go'; App.sfx('tick'); res();
      });
      const t = await waitTap(); if (!live()) return;
      if (phase === 'wait') { early = true; phase = 'pause'; }
      await go;
      if (early) { faux++; idle(); App.sfx('bad'); App.vibe([30, 30, 30]); say('Trop tôt\u00a0!', 'Cet essai ne compte pas. On recommence.'); await sleep(1500); continue; }
      phase = 'pause';
      const ms = Math.round(t - t0); temps.push(ms); bars(); idle();
      App.sfx('good'); App.vibe(30);
      say(`${ms} ms`, ms < 250 ? 'Éclair\u00a0!' : ms < 350 ? 'Rapide.' : 'Tu peux faire mieux.');
      await sleep(1300);
    }
    if (!live()) return;
    const moy = Math.round(temps.reduce((a, b) => a + b, 0) / temps.length);
    const html = `<div class="list">${temps.map((v, i) => `<div class="score"><span class="rk">${i + 1}</span><span class="nm">Essai ${i + 1}</span><span class="pt">${v}<small class="dim" style="font-size:13px;font-weight:600"> ms</small></span></div>`).join('')}</div>`;
    App.soloResult({ valeur: moy, sub: faux ? `${faux} faux départ${faux > 1 ? 's' : ''}` : 'Aucun faux départ', html });
  }

  async function run(ctx) {
    await new Promise((res) => App.screen({ color: C, cls: 'reflexe-intro', title: 'Réflexe', sub: ctx.opts.mode === 'vert' ? 'Mode « Le vert »' : 'Mode « Couleur et mot »', center: true, body: `<div class="center"><div class="ill">${App.icon('zap', 54)}</div><p class="mid">Posez le téléphone à plat au milieu</p><p class="muted mt">${ctx.opts.mode === 'vert' ? 'Touchez votre zone dès que le rond devient vert. Les autres couleurs sont des pièges.' : 'Touchez votre zone quand le mot est écrit dans sa propre couleur, comme VERT écrit en vert.'}</p><p class="dim mt">Premier à ${ctx.opts.but} points.</p></div>`, footer: App.btn('On y va', 'ok', { cls: 'primary huge wide', icon: 'play' }) }, { ok: res }));
    arena(ctx);
  }

  function arena(ctx) {
    const P = ctx.players; const n = P.length; const mode = ctx.opts.mode; const goal = ctx.opts.but;
    const score = P.map(() => 0);
    const el = App.screen({ color: C, cls: 'reflexe-play', noBar: true, body: '<div class="reflexe-arena" id="ar"></div>' });
    const ar = el.q('#ar');
    const W = ar.clientWidth, H = ar.clientHeight, cx = W / 2, cy = H / 2;

    // Zones : 2 = bas / haut ; 3 = bas / gauche / droite ; 4 = bas / haut / gauche / droite
    const SIDES = (n === 2 ? 'b t' : n === 3 ? 'b l r' : 'b t l r').split(' ');
    const ROT = { b: 0, t: 180, l: 90, r: -90 };
    const clip = n === 2
      ? { b: 'inset(50% 0 0 0)', t: 'inset(0 0 50% 0)' }
      : n === 3
        ? { b: 'polygon(0 100%,100% 100%,50% 50%)', l: 'polygon(0 0,50% 0,50% 50%,0 100%)', r: 'polygon(50% 0,100% 0,100% 100%,50% 50%)' }
        : { b: 'polygon(0 100%,100% 100%,50% 50%)', t: 'polygon(0 0,100% 0,50% 50%)', l: 'polygon(0 0,50% 50%,0 100%)', r: 'polygon(100% 0,100% 100%,50% 50%)' };
    const labPos = n === 2
      ? { b: [cx, H * 0.8], t: [cx, H * 0.2] }
      : n === 3
        ? { b: [cx, H * 0.86], l: [W * 0.17, H * 0.25], r: [W * 0.83, H * 0.25] }
        : { b: [cx, H * 0.87], t: [cx, H * 0.13], l: [W * 0.13, cy], r: [W * 0.87, cy] };
    function zoneAt(x, y) {
      if (n === 2) return y < cy ? 1 : 0;
      const nx = (x - cx) / W, ny = (y - cy) / H;
      if (n === 3) return ny > 0 && Math.abs(ny) >= Math.abs(nx) ? 0 : x < cx ? 1 : 2;
      if (Math.abs(ny) >= Math.abs(nx)) return ny > 0 ? 0 : 1;
      return x < cx ? 2 : 3;
    }

    let html = '';
    P.forEach((p, i) => {
      const s = SIDES[i]; const col = App.avColor(p); const [x, y] = labPos[s];
      html += `<div class="reflexe-z" id="z${i}" style="clip-path:${clip[s]};-webkit-clip-path:${clip[s]};--zc:${col}1c"></div><div class="reflexe-lab" id="l${i}" style="--pc:${col};transform:translate(${x - 75}px,${y - 44}px) rotate(${ROT[s]}deg)"><b>0</b><span>${App.esc(p)}</span><small></small></div>`;
    });
    // lignes de séparation
    const lines = n === 2 ? `<line x1="0" y1="${cy}" x2="${W}" y2="${cy}"/>` : n === 3 ? `<line x1="0" y1="${H}" x2="${cx}" y2="${cy}"/><line x1="${W}" y1="${H}" x2="${cx}" y2="${cy}"/><line x1="${cx}" y1="0" x2="${cx}" y2="${cy}"/>` : `<line x1="0" y1="0" x2="${W}" y2="${H}"/><line x1="${W}" y1="0" x2="0" y2="${H}"/>`;
    html += `<svg class="reflexe-line" width="${W}" height="${H}" stroke="rgba(255,255,255,.09)" stroke-width="1.5">${lines}</svg>`;
    // signal
    const isMot = mode === 'mot';
    const D = isMot ? (n === 2 ? Math.min(W * 0.7, 250) : n === 3 ? Math.min(W * 0.56, 220) : Math.min(W * 0.5, 200)) : Math.min(W * 0.42, 160);
    const BH = isMot && n === 2 ? D * 0.72 : D;
    html += isMot
      ? `<div class="reflexe-box" id="sig" style="left:${cx - D / 2}px;top:${cy - BH / 2}px;width:${D}px;height:${BH}px"></div>`
      : `<div class="reflexe-sig" id="sig" style="left:${cx - D / 2}px;top:${cy - D / 2}px;width:${D}px;height:${D}px"></div>`;
    html += `<div class="reflexe-msg" id="msg"></div>`;
    ar.innerHTML = html;
    const sig = el.q('#sig'); const msg = el.q('#msg');
    const fs = n === 2 ? 34 : 24;
    const off = n === 2 ? BH / 2 - fs * 0.85 : D / 2 - fs * 0.85;
    const wordPos = { b: `translate(-50%,-50%) translateY(${off}px)`, t: `translate(-50%,-50%) translateY(${-off}px) rotate(180deg)`, l: `translate(-50%,-50%) translateX(${-off}px) rotate(90deg)`, r: `translate(-50%,-50%) translateX(${off}px) rotate(-90deg)` };

    const locked = new Set(); let phase = 'pause'; let cur = null; let finished = false;
    const live = () => el.alive() && !finished;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function setLab(i, pop) {
      const l = el.q('#l' + i); l.querySelector('b').textContent = score[i];
      l.querySelector('small').textContent = locked.has(i) ? 'Bloqué' : '';
      if (pop) { const e = document.createElement('em'); e.className = pop > 0 ? 'p' : 'm'; e.textContent = pop > 0 ? '+1' : '−1'; l.appendChild(e); setTimeout(() => e.remove(), 800); }
    }
    function flash(i, cls) { const z = el.q('#z' + i); z.classList.remove('good', 'bad'); void z.offsetWidth; z.classList.add(cls); setTimeout(() => { z.classList.remove(cls); z.classList.toggle('lock', locked.has(i)); }, 450); }
    function say(t, size) { msg.style.fontSize = (size || 30) + 'px'; msg.textContent = t; }
    function sigIdle() { if (isMot) sig.innerHTML = ''; else { sig.style.background = '#2c2439'; sig.classList.remove('go'); } }
    function showColor(c, go) { sig.style.background = c; sig.classList.toggle('go', !!go); }
    function showWord(w, ink) { sig.innerHTML = SIDES.slice(0, n).map((s) => `<div class="reflexe-w" style="font-size:${fs}px;color:${ink};transform:${wordPos[s]}">${w}</div>`).join(''); }

    ar.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!live() || !cur || cur.over) return;
      const r = ar.getBoundingClientRect(); const i = zoneAt(e.clientX - r.left, e.clientY - r.top);
      if (locked.has(i)) return;
      if (phase === 'go') {
        score[i]++; setLab(i, 1); flash(i, 'good'); App.sfx('good'); App.vibe(40);
        resolve(cur, { win: i });
      } else if (phase === 'wait') {
        score[i] = Math.max(0, score[i] - 1); locked.add(i); setLab(i, -1); flash(i, 'bad'); App.sfx('bad'); App.vibe([30, 30, 30]);
        if (locked.size >= n) resolve(cur, { all: true });
      }
    });
    function resolve(s, r) { if (s.over) return; s.over = true; phase = 'pause'; s.res(r); }

    async function runVert(s) {
      const tg = App.rand(1500, 6000); let t = 0;
      while (true) {
        const rest = tg - t;
        if (rest > 1400 && Math.random() < 0.6) {
          const w = App.rand(300, Math.min(1200, rest - 1100)); await sleep(w); t += w; if (s.over || !live()) return;
          showColor(App.pick(FAKES)); const d = App.rand(450, 800); await sleep(d); t += d; if (s.over || !live()) return;
          sigIdle();
        } else { await sleep(Math.max(0, rest)); if (s.over || !live()) return; break; }
      }
      showColor(GREEN, true); phase = 'go';
      await sleep(2600); if (s.over || !live()) return;
      resolve(s, { slow: true });
    }
    async function runMot(s) {
      const k = App.rand(1, 5);
      await sleep(App.rand(500, 1200)); if (s.over || !live()) return;
      for (let j = 0; j < k; j++) {
        const a = App.pick(WORDS); let b; do b = App.pick(WORDS); while (b === a);
        showWord(a[0], b[1]); await sleep(App.rand(850, 1350)); if (s.over || !live()) return;
        sig.innerHTML = ''; await sleep(110); if (s.over || !live()) return;
      }
      const m = App.pick(WORDS); showWord(m[0], m[1]); phase = 'go';
      await sleep(2400); if (s.over || !live()) return;
      resolve(s, { slow: true });
    }

    async function loop() {
      P.forEach((_, i) => setLab(i));
      for (const t of ['3', '2', '1']) { say(t, 64); App.sfx('tock'); await sleep(700); if (!live()) return; }
      say('');
      while (live()) {
        locked.clear(); P.forEach((_, i) => { el.q('#z' + i).classList.remove('lock'); setLab(i); });
        sigIdle(); say('');
        const s = { over: false }; const done = new Promise((r) => (s.res = r)); cur = s;
        phase = 'wait';
        (mode === 'vert' ? runVert : runMot)(s);
        const r = await done; if (!live()) return;
        if (r.slow) { App.sfx('skip'); sigIdle(); say('Trop lents !', 26); }
        else if (r.all) { sigIdle(); say('Tout le monde bloqué', 22); }
        if (r.win != null && score[r.win] >= goal) {
          finished = true;
          await sleep(1200); if (!el.alive()) return;
          App.results({ scores: P.map((p, i) => ({ nom: p, pts: score[i] })), unit: 'pts', sub: `Premier à ${goal} points.` });
          return;
        }
        await sleep(1200);
      }
    }
    loop();
  }
})();
