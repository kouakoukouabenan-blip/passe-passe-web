/* Devine la tête — le téléphone sur le front, les autres font deviner le mot. */
(function () {
  const C = '#f5a524';
  const REPLI = [
    { cat: 'Divers', mots: ['Attiéké', 'Garba', 'Gbaka', 'Maquis', 'Alloco', 'Woro-woro', 'Pagne', 'Djembé', 'Coupé-décalé', 'Bissap', 'Kédjénou', 'Taxi', 'Marché', 'Football', 'Éléphant', 'Mangue', 'Moustique', 'Ballon', 'Téléphone', 'Plage', 'Instituteur', 'Coiffeur', 'Mariage', 'Baptême', 'Lion', 'Moto', 'Avion', 'Hôpital', 'Église', 'Chef du village'] },
  ];
  const data = () => (Array.isArray(window.DATA.devine) && window.DATA.devine.length ? window.DATA.devine : REPLI);
  const cats = data().map((c) => c.cat);

  App.css(`
  .devine-play{background:#120e18}
  .devine-play .body{padding:0;overflow:hidden;position:relative}
  .devine-rot{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(90deg);display:flex;flex-direction:column;overflow:hidden}
  .devine-rot.flip{transform:translate(-50%,-50%) rotate(-90deg)}
  .devine-zone{position:absolute;top:0;bottom:0;width:50%;display:flex;align-items:flex-end;padding:0 22px 18px;color:rgba(255,255,255,.28);font-weight:600;font-size:14px;gap:7px}
  .devine-zone.l{left:0}
  .devine-zone.r{right:0;justify-content:flex-end}
  .devine-zone:active{background:rgba(255,255,255,.03)}
  .devine-top{position:relative;z-index:2;display:flex;align-items:center;gap:14px;padding:16px 18px 0;pointer-events:none}
  .devine-top .tbar{flex:1}
  .devine-top .tbar i{background:${C}}
  .devine-count{font-family:var(--disp);font-weight:800;font-size:18px;color:var(--tx2);display:flex;align-items:center;gap:6px;white-space:nowrap}
  .devine-flip{pointer-events:auto;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.07);color:var(--tx2)}
  .devine-mid{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 36px 30px;pointer-events:none}
  .devine-cat{font-size:15px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:${C};margin-bottom:10px}
  .devine-word{font-family:var(--disp);font-weight:800;letter-spacing:-.02em;line-height:1.02;color:#fff;width:100%;overflow:hidden}
  .devine-word.brk{overflow-wrap:anywhere}
  .devine-cd{font-family:var(--disp);font-weight:800;font-size:150px;line-height:1;color:${C}}
  .devine-fb{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:var(--disp);font-weight:800;font-size:64px;color:#fff;pointer-events:none;animation:fade .12s}
  .devine-fb.ok{background:#2ec27e;color:#06210f}
  .devine-fb.pass{background:#ff8a2a;color:#2a1302}
  .devine-fb.end{background:#231c2e}
  .devine-prep .ill{width:110px;height:110px;border-radius:32px;background:var(--c-soft);color:var(--c);display:grid;place-items:center;margin:0 auto 18px}
  .devine-tips{display:flex;flex-direction:column;gap:10px;margin-top:22px;text-align:left}
  .devine-tips div{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:16px;padding:12px 14px;font-size:15px;color:var(--tx2)}
  .devine-tips b{color:var(--tx)}
  .devine-tips .ic{color:var(--c)}
  .devine-res .pop .av{margin:0 auto}
  .devine-res .item .ic.ok{color:var(--green)}
  .devine-res .item .ic.no{color:var(--tx3)}
  .devine-res .item.no b{color:var(--tx3);font-weight:500}
  `);

  App.register({
    id: 'devine', nom: 'Devine la tête', couleur: C, icone: 'scan-face', cats: ['ambiance'],
    resume: 'Le mot sur ton front, les autres t’aident.',
    accroche: 'Tu poses le téléphone sur ton front. Les autres voient le mot et te le font deviner, sans le dire. Penche l’écran pour valider ou passer.',
    joueurs: [2, 30], duree: '5 à 15 min',
    regles: [
      'Le devineur tient le téléphone sur son front, écran tourné vers les autres.',
      'Les autres le font deviner en mimant ou en expliquant, sans jamais dire le mot.',
      'Écran vers le sol : trouvé. Écran vers le plafond : on passe.',
      'Sans capteur, touche la droite de l’écran pour trouvé, la gauche pour passer.',
      'Chaque mot trouvé rapporte un point. Le plus fort gagne.',
    ],
    options: [
      { id: 'cat', label: 'Thème', def: 'tous', values: [{ v: 'tous', label: 'Tous' }].concat(cats.map((c) => ({ v: c, label: c }))) },
      { id: 'duree', label: 'Durée d’un tour', def: 60, values: [{ v: 60, label: '60 s' }, { v: 90, label: '90 s' }] },
      { id: 'tours', label: 'Passages par joueur', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }] },
    ],
    run,
  });

  function pool(cat) {
    const out = [];
    data().forEach((c) => { if (cat === 'tous' || c.cat === cat) (c.mots || []).forEach((m) => out.push({ cat: c.cat, mot: m })); });
    if (!out.length) data().forEach((c) => (c.mots || []).forEach((m) => out.push({ cat: c.cat, mot: m })));
    return out;
  }

  async function askMotion() {
    try {
      if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') await DeviceMotionEvent.requestPermission();
    } catch (e) {}
  }

  async function run(ctx) {
    const P = ctx.players; const score = {}; P.forEach((p) => (score[p] = 0));
    const words = pool(ctx.opts.cat);
    const total = P.length * ctx.opts.tours;
    let n = 0;
    for (let r = 0; r < ctx.opts.tours; r++) {
      for (const p of P) {
        n++;
        await App.pass(p, { color: C, msg: 'Au tour de deviner', label: `C’est moi, ${p}` });
        await prep(p, n, total);
        const res = await play(ctx, words);
        score[p] += res.filter((x) => x.ok).length;
        await recap(p, res, n === total);
      }
    }
    const sum = P.reduce((s, p) => s + score[p], 0);
    App.results({ scores: P.map((p) => ({ nom: p, pts: score[p] })), unit: 'pts', sub: `${sum} mot${sum > 1 ? 's' : ''} trouvé${sum > 1 ? 's' : ''} en tout.` });
  }

  function prep(p, n, total) {
    return new Promise((res) => {
      App.screen({ color: C, cls: 'devine-prep', title: p, sub: `Tour ${n} sur ${total}`, center: true, body: `<div class="center"><div class="ill">${App.icon('scan-face', 54)}</div><p class="mid">Mets le téléphone sur ton front, écran vers les autres</p><div class="devine-tips"><div>${App.icon('arrow-down', 22)}<span>Écran vers le sol : <b>trouvé</b></span></div><div>${App.icon('arrow-up', 22)}<span>Écran vers le plafond : <b>on passe</b></span></div><div>${App.icon('hand', 22)}<span>Ou touche la <b>droite</b> pour trouvé, la <b>gauche</b> pour passer</span></div></div></div>`, footer: App.btn('Je suis prêt', 'go', { cls: 'primary huge wide', icon: 'play' }) }, {
        go: async (a, b) => { b.disabled = true; await askMotion(); res(); },
      });
    });
  }

  /** Un tour de jeu. Résout avec la liste [{ mot, ok }]. */
  function play(ctx, words) {
    return new Promise((resolve) => {
      const S = App.S; S.devine = S.devine || {};
      const el = App.screen({ color: C, cls: 'devine-play', noBar: true, body: `<div class="devine-rot ${S.devine.flip ? 'flip' : ''}" id="rot"><div class="devine-zone l" data-z="pass">${App.icon('skip-forward', 16)}<span>Passer</span></div><div class="devine-zone r" data-z="ok"><span>Trouvé</span>${App.icon('check', 16)}</div><div class="devine-top"><div id="tb" style="flex:1"></div><span class="devine-count" id="cnt"></span><button class="devine-flip" data-act="flip" aria-label="Retourner le texte">${App.icon('arrow-up-down', 20)}</button></div><div class="devine-mid" id="mid"></div></div>` }, {
        flip: () => { S.devine.flip = !S.devine.flip; App.save(); rot.classList.toggle('flip', !!S.devine.flip); },
      });
      const rot = el.q('#rot'); const mid = el.q('#mid'); const cnt = el.q('#cnt');
      const body = el.q('.body');
      const W = body.clientWidth, H = body.clientHeight;
      rot.style.width = H + 'px'; rot.style.height = W + 'px';
      const list = []; let cur = null; let busy = true; let armed = false; let over = false;

      function onMotion(e) {
        if (!el.alive()) return stop();
        const a = e.accelerationIncludingGravity; if (!a || a.z == null) return;
        const z = a.z;
        if (Math.abs(z) < 3.5) { armed = true; return; }
        if (!armed || busy || over) return;
        if (z < -6.5) { armed = false; answer(true); } else if (z > 6.5) { armed = false; answer(false); }
      }
      function stop() { window.removeEventListener('devicemotion', onMotion); }
      window.addEventListener('devicemotion', onMotion);

      el.qa('.devine-zone').forEach((z) => z.addEventListener('pointerdown', (e) => { e.preventDefault(); if (busy || over) return; answer(z.dataset.z === 'ok'); }));

      function fit(w) {
        const maxW = H - 72, maxH = W - 150;
        let s = 112; w.style.fontSize = s + 'px';
        while (s > 30 && (w.scrollWidth > w.clientWidth + 1 || w.scrollWidth > maxW || w.offsetHeight > maxH)) { s -= 4; w.style.fontSize = s + 'px'; }
        if (w.scrollWidth > w.clientWidth + 1) w.classList.add('brk');
      }
      function count() { const k = list.filter((x) => x.ok).length; cnt.innerHTML = `${App.icon('check', 18)}${k}`; }
      function next() {
        if (!el.alive() || over) return;
        cur = App.draw('devine-' + ctx.opts.cat, words) || { cat: '', mot: '?' };
        mid.innerHTML = `<div class="devine-cat">${App.esc(cur.cat)}</div><div class="devine-word" id="w">${App.esc(cur.mot)}</div>`;
        fit(mid.querySelector('#w'));
        busy = false;
      }
      function feedback(cls, html, ms) {
        const f = document.createElement('div'); f.className = 'devine-fb ' + cls; f.innerHTML = html; rot.appendChild(f);
        setTimeout(() => f.remove(), ms);
      }
      function answer(ok) {
        if (busy || over || !cur) return;
        busy = true;
        list.push({ mot: cur.mot, ok });
        count();
        App.sfx(ok ? 'good' : 'skip'); App.vibe(ok ? 40 : [20, 40, 20]);
        if (ok) feedback('ok', `${App.icon('check', 76)}<span>Trouvé !</span>`, 600);
        else feedback('pass', `${App.icon('skip-forward', 70)}<span>On passe</span>`, 600);
        setTimeout(() => { if (el.alive()) next(); }, 600);
      }
      function end() {
        over = true; stop();
        if (cur && !busy) list.push({ mot: cur.mot, ok: false, temps: true });
        feedback('end', `${App.icon('hourglass', 64)}<span>Temps écoulé</span>`, 1600);
        setTimeout(() => { if (el.alive()) resolve(list); }, 1500);
      }

      // Compte à rebours 3-2-1
      count();
      let k = 3;
      const cd = () => {
        if (!el.alive()) return stop();
        if (k > 0) { mid.innerHTML = `<div class="devine-cat">Sur ton front !</div><div class="devine-cd pop">${k}</div>`; App.sfx('tock'); App.vibe(15); k--; setTimeout(cd, 900); return; }
        App.sfx('start');
        App.timer(el.q('#tb'), ctx.opts.duree, { bar: true, onEnd: end });
        next();
      };
      cd();
    });
  }

  function recap(p, list, last) {
    const ok = list.filter((x) => x.ok).length;
    return new Promise((res) => App.screen({ color: C, cls: 'devine-res', title: p, sub: 'Fin du tour', body: `<div class="center pop" style="padding:8px 0 18px">${App.avatar(p, 72)}<p class="big mt" style="color:var(--c)">${ok}</p><p class="muted">mot${ok > 1 ? 's' : ''} trouvé${ok > 1 ? 's' : ''}</p></div><div class="list">${list.map((x) => `<div class="item ${x.ok ? '' : 'no'}">${x.ok ? App.icon('circle-check', 22, 'ok') : App.icon('circle-x', 22, 'no')}<span class="tx"><b>${App.esc(x.mot)}</b>${x.temps ? '<small>Temps écoulé</small>' : !x.ok ? '<small>Passé</small>' : ''}</span></div>`).join('') || '<p class="hint center">Aucun mot cette fois.</p>'}</div>`, footer: last ? App.btn('Voir les résultats', 'ok', { cls: 'primary huge wide', icon: 'trophy' }) : App.btn('Joueur suivant', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) }, { ok: res }));
  }
})();
