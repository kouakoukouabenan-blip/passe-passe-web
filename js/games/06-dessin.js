/* Dessine et passe — un mot devient un dessin, qui devient un mot, qui devient un dessin… */
(function () {
  const C = '#2ec27e';
  const REPLI = ['Girafe', 'Maquis', 'Pirogue', 'Baobab', 'Ventilateur', 'Footballeur', 'Taxi rouge', 'Plat d’attiéké', 'Cocotier', 'Moustiquaire', 'Tam-tam', 'Pluie', 'Chef du village', 'Moto', 'Hippopotame', 'Ananas', 'Marché', 'Avion', 'Lunettes', 'Escargot'];
  const mots = () => (Array.isArray(window.DATA.dessin) && window.DATA.dessin.length ? window.DATA.dessin : REPLI);
  const COLORS = ['#1d1a22', '#e5383b', '#2f6fdf', '#2a9d55', '#f4a300', '#8a5a2b'];
  const SIZES = [0.011, 0.03];
  const ERASER = 0.07;

  App.css(`
  .dessin-draw .body{display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:0;padding-bottom:8px}
  .dessin-top{width:100%;display:flex;align-items:center;gap:12px;margin-bottom:8px}
  .dessin-top .tx{flex:1;min-width:0}
  .dessin-top .tx small{display:block;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--c)}
  .dessin-top .tx b{display:block;font-family:var(--disp);font-size:21px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dessin-sec{font-family:var(--disp);font-weight:800;font-size:24px;min-width:42px;text-align:right}
  .dessin-sec.low{color:var(--red)}
  .dessin-tb{width:100%;margin-bottom:10px}
  .dessin-paper{background:#fbf8f1;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.35);overflow:hidden;flex:none}
  .dessin-paper canvas{display:block;width:100%;height:100%}
  .dessin-tools{width:100%;display:flex;align-items:center;justify-content:space-between;margin-top:12px;gap:6px}
  .dessin-sw{width:38px;height:38px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22)}
  .dessin-sw.on{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22),0 0 0 2.5px var(--bg),0 0 0 5px #fff}
  .dessin-tb2{width:100%;display:flex;gap:8px;margin-top:10px}
  .dessin-t{flex:1;height:46px;border-radius:13px;background:var(--card);color:var(--tx2);display:grid;place-items:center}
  .dessin-t.on{background:var(--c);color:var(--c-ink)}
  .dessin-t i{display:block;border-radius:50%;background:currentColor}
  .dessin-t:active{transform:scale(.95)}
  .dessin-img{display:block;width:100%;max-width:340px;margin:0 auto;aspect-ratio:1;border-radius:14px;background:#fbf8f1}
  .dessin-img.q{max-height:42vh;width:auto;max-width:100%;margin-bottom:14px}
  .dessin-step{background:var(--card);border-radius:20px;padding:14px;margin-bottom:12px}
  .dessin-step .who{display:flex;align-items:center;gap:10px;margin-bottom:10px;font-size:14px;color:var(--tx2)}
  .dessin-step .who .av{width:30px;height:30px;font-size:12px}
  .dessin-step .who b{color:var(--tx)}
  .dessin-step .txt{font-family:var(--disp);font-weight:800;font-size:30px;line-height:1.1;padding:4px 2px 6px;overflow-wrap:anywhere}
  .dessin-step.start{background:var(--soft);box-shadow:inset 0 0 0 2px var(--c)}
  .dessin-step.last{box-shadow:inset 0 0 0 2px var(--c)}
  .dessin-sum{display:flex;flex-direction:column;gap:10px;margin-bottom:14px}
  .dessin-sum .row1{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:16px;padding:10px 12px}
  .dessin-sum .row1 .fi{width:56px;height:56px;border-radius:12px;background:var(--c-soft);color:var(--c);display:grid;place-items:center;flex:none}
  .dessin-sum .row1 img{width:56px;height:56px;border-radius:12px;background:#fbf8f1;flex:none}
  .dessin-sum .row1 .tx{flex:1;min-width:0}
  .dessin-sum .row1 small{display:block;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3)}
  .dessin-sum .row1 b{display:block;font-family:var(--disp);font-size:19px;line-height:1.2;overflow-wrap:anywhere}
  .dessin-sum .row1 span{display:flex;align-items:center;gap:6px;color:var(--tx2);font-size:14.5px;margin-top:2px;overflow-wrap:anywhere}
  .dessin-sum .row1 span .ic{color:var(--c)}
  `);

  App.register({
    id: 'dessin', nom: 'Dessine et passe', couleur: C, icone: 'brush', cats: ['creatif'],
    resume: 'Le mot se déforme de dessin en dessin.',
    accroche: 'Un mot devient un dessin, le dessin devient un mot, puis un autre dessin… À la fin, on découvre ce qu’il est devenu.',
    joueurs: [3, 12], duree: '10 à 25 min',
    regles: [
      'Le premier joueur découvre un mot et le dessine, sans lettres ni chiffres.',
      'Le suivant ne voit que le dessin et écrit ce qu’il devine.',
      'Le suivant ne voit que ce texte et le dessine à son tour, et ainsi de suite.',
      'Quand tout le monde a joué, on découvre toute la chaîne, étape par étape.',
    ],
    options: [
      { id: 'temps', label: 'Temps de dessin', def: 60, values: [{ v: 45, label: '45 s' }, { v: 60, label: '60 s' }, { v: 90, label: '90 s' }] },
      { id: 'chaines', label: 'Chaînes', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }], hint: 'Chaque chaîne commence par un joueur différent.' },
    ],
    run,
  });

  async function run(ctx) {
    const P = ctx.players; const n = P.length; const nb = ctx.opts.chaines;
    const first = App.rand(0, n - 1);
    const chains = [];
    for (let c = 0; c < nb; c++) {
      const order = []; for (let i = 0; i < n; i++) order.push(P[(first + c + i) % n]);
      const mot = App.draw('dessin', mots());
      const steps = [];
      for (let k = 0; k < n; k++) {
        const p = order[k];
        const sub = `Chaîne ${c + 1} sur ${nb} · étape ${k + 1} sur ${n}`;
        await App.pass(p, { color: C, note: k === 0 ? 'Tu commences la chaîne' : '' });
        if (k % 2 === 0) {
          const prompt = k === 0 ? mot : steps[k - 1].txt;
          await intro(prompt, k === 0, sub);
          const img = await draw(prompt, ctx.opts.temps, sub);
          steps.push({ who: p, img });
        } else {
          const txt = await App.ask({ color: C, title: 'Qu’est-ce que c’est ?', sub, html: `<img class="dessin-img q" src="${steps[k - 1].img}" alt="">`, placeholder: 'Écris ce que tu vois', max: 50, ok: 'Valider' });
          steps.push({ who: p, txt });
        }
      }
      chains.push({ mot, steps });
      await reveal(mot, steps, c, nb);
    }
    const sum = chains.map((ch, i) => { const last = ch.steps[ch.steps.length - 1]; return `<div class="row1">${last.img ? `<img src="${last.img}" alt="">` : `<span class="fi">${App.icon('flag', 24)}</span>`}<div class="tx"><small>${nb > 1 ? `Chaîne ${i + 1}` : 'La chaîne'}</small><b>${App.esc(ch.mot)}</b><span>${App.icon('arrow-right', 16)}${last.img ? `dessin de ${App.esc(last.who)}` : `« ${App.esc(last.txt)} »`}</span></div></div>`; }).join('');
    App.results({ noRank: true, icon: 'palette', title: 'Quelle galerie !', sub: 'Merci à tous les artistes.', html: `<div class="dessin-sum">${sum}</div>`, scores: [] });
  }

  function intro(prompt, isWord, sub) {
    return new Promise((res) => App.screen({ color: C, title: 'À toi de dessiner', sub, center: true, body: `<div class="secret shown center"><span class="label">${isWord ? 'Ton mot' : 'Dessine ceci'}</span><div class="big" style="overflow-wrap:anywhere">${App.esc(prompt)}</div><p class="muted">Pas de lettres ni de chiffres. Les autres ne regardent pas.</p></div>`, footer: App.btn('Je dessine', 'ok', { cls: 'primary huge wide', icon: 'brush' }) }, { ok: res }));
  }

  /** Écran de dessin. Résout avec l’image (data URL). */
  function draw(prompt, secs, sub) {
    return new Promise((resolve) => {
      const sw = COLORS.map((c, i) => `<button class="dessin-sw ${i === 0 ? 'on' : ''}" data-act="col" data-arg="${i}" style="background:${c}" aria-label="Couleur"></button>`).join('');
      const el = App.screen({ color: C, cls: 'dessin-draw', title: 'Dessine', sub, body: `<div class="dessin-top"><div class="tx"><small>À dessiner</small><b>${App.esc(prompt)}</b></div><div class="dessin-sec" id="sec">${secs}</div></div><div class="dessin-tb" id="tb"></div><div class="dessin-paper" id="paper"><canvas id="cv"></canvas></div><div class="dessin-tools">${sw}</div><div class="dessin-tb2"><button class="dessin-t on" data-act="size" data-arg="0" aria-label="Trait fin"><i style="width:7px;height:7px"></i></button><button class="dessin-t" data-act="size" data-arg="1" aria-label="Trait épais"><i style="width:16px;height:16px"></i></button><button class="dessin-t" data-act="era" aria-label="Gomme">${App.icon('eraser', 21)}</button><button class="dessin-t" data-act="undo" aria-label="Annuler">${App.icon('undo-2', 21)}</button><button class="dessin-t" data-act="clear" aria-label="Tout effacer">${App.icon('trash-2', 21)}</button></div>`, footer: App.btn('J’ai fini', 'done', { cls: 'primary huge wide', icon: 'check' }) }, {
        col: (i, b) => { color = COLORS[+i]; eraser = false; el.qa('.dessin-sw').forEach((x) => x.classList.toggle('on', x === b)); el.q('[data-act=era]').classList.remove('on'); App.sfx('tap'); },
        size: (i, b) => { size = SIZES[+i]; eraser = false; el.qa('[data-act=size]').forEach((x) => x.classList.toggle('on', x === b)); el.q('[data-act=era]').classList.remove('on'); App.sfx('tap'); },
        era: (a, b) => { eraser = !eraser; b.classList.toggle('on', eraser); App.sfx('tap'); },
        undo: () => { if (!strokes.length) return; strokes.pop(); redraw(); App.sfx('tap'); },
        clear: () => { if (!visible().length) return; strokes.push({ clear: true }); redraw(); App.sfx('skip'); App.vibe(15); },
        done: () => finish(),
      });
      let color = COLORS[0]; let size = SIZES[0]; let eraser = false; let done = false;
      const strokes = []; let cur = null; let pid = null;
      const paper = el.q('#paper'); const cv = el.q('#cv'); const g = cv.getContext('2d');
      // Taille de la toile : carré le plus grand possible
      const body = el.q('.body');
      const used = el.q('.dessin-top').offsetHeight + el.q('.dessin-tb').offsetHeight + el.q('.dessin-tools').offsetHeight + el.q('.dessin-tb2').offsetHeight + 40;
      const side = Math.max(200, Math.floor(Math.min(body.clientWidth - 36, body.clientHeight - used)));
      paper.style.width = side + 'px'; paper.style.height = side + 'px';
      el.q('.dessin-tools').style.maxWidth = Math.max(side, 300) + 'px'; el.q('.dessin-tb2').style.maxWidth = Math.max(side, 300) + 'px';
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const px = Math.round(side * dpr); cv.width = px; cv.height = px;
      g.lineCap = 'round'; g.lineJoin = 'round';
      function bg() { g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, px, px); }
      bg();

      const visible = () => { let i = strokes.length - 1; while (i >= 0 && !strokes[i].clear) i--; return strokes.slice(i + 1); };
      const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      function setPen(s) { g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = s.w * px; }
      function dot(s, p) { setPen(s); g.beginPath(); g.arc(p.x * px, p.y * px, (s.w * px) / 2, 0, Math.PI * 2); g.fill(); }
      function seg(s, a, b, c) { // courbe lissée de mid(a,b) à mid(b,c) contrôlée par b
        setPen(s); const m1 = mid(a, b), m2 = mid(b, c);
        g.beginPath(); g.moveTo(m1.x * px, m1.y * px); g.quadraticCurveTo(b.x * px, b.y * px, m2.x * px, m2.y * px); g.stroke();
      }
      function full(s) {
        const p = s.pts; if (!p.length) return;
        dot(s, p[0]); if (p.length < 2) return;
        setPen(s); g.beginPath(); g.moveTo(p[0].x * px, p[0].y * px);
        const m = mid(p[0], p[1]); g.lineTo(m.x * px, m.y * px);
        for (let i = 1; i < p.length - 1; i++) { const m2 = mid(p[i], p[i + 1]); g.quadraticCurveTo(p[i].x * px, p[i].y * px, m2.x * px, m2.y * px); }
        const l = p[p.length - 1]; g.lineTo(l.x * px, l.y * px); g.stroke();
      }
      function redraw() { bg(); visible().forEach(full); }
      function pos(e) { const r = cv.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; }
      function add(p) {
        const pts = cur.pts; const l = pts[pts.length - 1];
        if (l && Math.abs(l.x - p.x) + Math.abs(l.y - p.y) < 0.0015) return;
        pts.push(p);
        const k = pts.length;
        if (k === 2) { setPen(cur); const m = mid(pts[0], pts[1]); g.beginPath(); g.moveTo(pts[0].x * px, pts[0].y * px); g.lineTo(m.x * px, m.y * px); g.stroke(); }
        else if (k > 2) seg(cur, pts[k - 3], pts[k - 2], pts[k - 1]);
      }
      cv.addEventListener('pointerdown', (e) => {
        if (done || pid !== null) return;
        e.preventDefault(); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {}
        cur = { color: eraser ? '#fbf8f1' : color, w: eraser ? ERASER : size, pts: [pos(e)] };
        strokes.push(cur); dot(cur, cur.pts[0]);
      });
      cv.addEventListener('pointermove', (e) => {
        if (e.pointerId !== pid || !cur) return;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        (evs.length ? evs : [e]).forEach((x) => add(pos(x)));
      });
      const up = (e) => {
        if (e.pointerId !== pid) return;
        if (cur && cur.pts.length > 1) { const p = cur.pts; const a = mid(p[p.length - 2], p[p.length - 1]); const l = p[p.length - 1]; setPen(cur); g.beginPath(); g.moveTo(a.x * px, a.y * px); g.lineTo(l.x * px, l.y * px); g.stroke(); }
        cur = null; pid = null;
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

      const secEl = el.q('#sec');
      App.timer(el.q('#tb'), secs, { bar: true, warn: 10, onTick: (s) => { secEl.textContent = s; secEl.classList.toggle('low', s <= 10); }, onEnd: () => { if (!done) { App.toast('Temps écoulé, on passe !'); finish(); } } });

      function finish() {
        if (done || !el.alive()) return;
        done = true; cur = null; pid = null;
        // Export réduit pour garder la mémoire légère
        const out = document.createElement('canvas'); const o = Math.min(px, 720); out.width = o; out.height = o;
        out.getContext('2d').drawImage(cv, 0, 0, o, o);
        let url; try { url = out.toDataURL('image/jpeg', 0.85); } catch (x) { url = cv.toDataURL(); }
        App.sfx('good');
        resolve(url);
      }
    });
  }

  function reveal(mot, steps, c, nb) {
    return new Promise((res) => {
      let shown = 0; let el;
      const card = (i) => {
        const s = steps[i]; const last = i === steps.length - 1;
        if (s.img) return `<div class="dessin-step pop ${last ? 'last' : ''}"><div class="who">${App.avatar(s.who)}<span><b>${App.esc(s.who)}</b> a dessiné</span></div><img class="dessin-img" src="${s.img}" alt=""></div>`;
        return `<div class="dessin-step pop ${last ? 'last' : ''}"><div class="who">${App.avatar(s.who)}<span><b>${App.esc(s.who)}</b> a deviné</span></div><div class="txt">${App.esc(s.txt)}</div></div>`;
      };
      function render() {
        const end = shown >= steps.length;
        const foot = !end ? App.btn('Voir la suite', 'more', { cls: 'primary huge wide', icon: 'eye' }) : c + 1 < nb ? App.btn('Chaîne suivante', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) : App.btn('Terminer', 'ok', { cls: 'primary huge wide', icon: 'flag' });
        el = App.screen({ color: C, title: nb > 1 ? `Chaîne ${c + 1} sur ${nb}` : 'La chaîne', sub: end ? 'Et voilà ce que c’est devenu' : `Étape ${shown} sur ${steps.length}`, body: `<div class="dessin-step start"><div class="who">${App.icon('flag', 18)}<span>Le mot de départ</span></div><div class="txt">${App.esc(mot)}</div></div>${steps.slice(0, shown).map((_, i) => card(i)).join('')}`, footer: foot }, {
          more: () => { shown++; App.sfx(shown >= steps.length ? 'bell' : 'pop'); render(); },
          ok: () => res(),
        });
        const b = el.q('.body');
        if (shown) { const lastCard = el.qa('.dessin-step').pop(); const img = lastCard.querySelector('img'); const go = () => { b.scrollTop = b.scrollHeight; }; go(); if (img && !img.complete) img.addEventListener('load', go); }
      }
      render();
    });
  }
})();
