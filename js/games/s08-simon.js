/* Simon — regarde la suite de couleurs, puis répète-la. Elle s'allonge à chaque tour. */
(function () {
  const C = '#e8b53a';
  const LV = [{ t: 5, v: 700 }, { t: 6, v: 650 }, { t: 8, v: 600 }, { t: 9, v: 550 }, { t: 10, v: 500 }, { t: 12, v: 460 }, { t: 14, v: 420 }, { t: 16, v: 380 }, { t: 18, v: 350 }, { t: 20, v: 320 }];
  const PADS = [{ c: '#2ec27e', f: 330 }, { c: '#ef4d56', f: 262 }, { c: '#ffd23f', f: 392 }, { c: '#4a8fe0', f: 196 }];

  App.registerSolo({
    id: 'simon', nom: 'Simon', couleur: C, icone: 'brain', resume: 'Retiens la suite de couleurs.',
    niveaux: LV.length, mieux: 'plus', fmt: (v) => `${v} vie${v > 1 ? 's' : ''} gardée${v > 1 ? 's' : ''}`,
    regles: [
      'Le téléphone allume les couleurs, une par une, avec un son.',
      'Ensuite, touche les mêmes couleurs dans le même ordre.',
      'À chaque tour, la suite s’allonge d’une couleur. Plus loin, elle va plus vite.',
      'Une erreur coûte une vie, et la suite est rejouée. Tu as trois vies. Les vies gardées donnent les étoiles.',
    ],
    niveau: (k) => { const l = LV[k - 1]; return { but: `Retiens une suite de ${l.t} couleurs`, detail: 'Trois vies.', etoiles: ['Suite retenue', 'En gardant 2 vies', 'Sans aucune erreur'] }; },
    jouer,
  });

  App.css(`
  .sm .body{display:flex;flex-direction:column;align-items:center}
  .sm-msg{min-height:30px;margin:6px 0 10px;font-family:var(--disp);font-weight:800;font-size:21px;text-align:center}
  .sm-board{position:relative;width:min(86vw,calc(100vh - 330px));aspect-ratio:1;display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:4px}
  .sm-p{border:0;border-radius:28px;opacity:.45;transition:opacity .08s,transform .08s,filter .08s}
  .sm-p:nth-child(1){border-top-left-radius:50%}.sm-p:nth-child(2){border-top-right-radius:50%}.sm-p:nth-child(3){border-bottom-left-radius:50%}.sm-p:nth-child(4){border-bottom-right-radius:50%}
  .sm-p.on{opacity:1;filter:brightness(1.15);transform:scale(.97)}
  .sm-mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:30%;aspect-ratio:1;border-radius:50%;background:var(--bg);display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:28px;pointer-events:none}
  .sm-mid small{display:block;font-size:11px;color:var(--tx3);font-family:var(--body);font-weight:700;text-align:center;margin-top:-6px}
  `);

  let actx = null;
  function beep(f, ms) {
    if (!App.S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(); const g = actx.createGain(); o.type = 'triangle'; o.frequency.value = f;
      const t = actx.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + ms / 1000 + 0.05);
    } catch (e) {}
  }

  function jouer(k, ctx) {
    return new Promise((resolve) => {
      const L = LV[k - 1]; const seq = [App.rand(0, 3)]; let lives = 3; let pos = 0; let listening = false; let over = false;
      const el = App.screen({
        color: C, cls: 'sm', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['heart', '<b id="lv">3 vies</b>'], ['target', `Objectif <b>${L.t}</b>`]])}<div class="sm-msg" id="msg">Regarde bien</div><div class="sm-board" id="bd">${PADS.map((p, i) => `<button class="sm-p" data-i="${i}" style="background:${p.c}"></button>`).join('')}<div class="sm-mid" id="mid"><span>0<small>sur ${L.t}</small></span></div></div>`,
      });
      const pads = el.qa('.sm-p');
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const msg = (t) => { el.q('#msg').textContent = t; };
      const mid = (n) => { el.q('#mid').innerHTML = `<span>${n}<small>sur ${L.t}</small></span>`; };
      function light(i, ms) { pads[i].classList.add('on'); beep(PADS[i].f, ms); setTimeout(() => pads[i].classList.remove('on'), ms * 0.8); }
      async function show() {
        listening = false; msg('Regarde bien'); await sleep(600);
        for (const i of seq) { if (!el.alive()) return; light(i, L.v); await sleep(L.v + 90); }
        if (!el.alive()) return; pos = 0; listening = true; msg('À toi');
      }
      async function press(i) {
        if (!listening || over) return;
        light(i, 260); App.vibe(10);
        if (i !== seq[pos]) {
          listening = false; lives--; el.q('#lv').textContent = App.plur(lives, 'vie'); App.sfx('bad'); App.vibe([60, 40, 60]);
          if (!lives) { over = true; msg('Plus de vie'); return setTimeout(() => resolve({ ok: false, titre: 'Suite perdue', detail: `Tu es allé jusqu’à ${seq.length - 1} couleur${seq.length > 2 ? 's' : ''} sur ${L.t}.` }), 900); }
          msg('Raté, on recommence cette suite'); await sleep(1100); return show();
        }
        pos++;
        if (pos === seq.length) {
          listening = false; mid(seq.length);
          if (seq.length >= L.t) { over = true; msg('Bravo !'); App.sfx('good'); return setTimeout(() => resolve({ ok: true, stars: lives, valeur: lives, detail: `Suite de ${L.t} couleurs retenue avec ${lives} vie${lives > 1 ? 's' : ''}.`, conseil: 'Répète la suite à voix basse : vert, rouge, bleu…' }), 900); }
          msg('Bien'); seq.push(App.rand(0, 3)); await sleep(700); show();
        }
      }
      el.q('#bd').addEventListener('pointerdown', (e) => { const p = e.target.closest('.sm-p'); if (p) { e.preventDefault(); press(+p.dataset.i); } });
      el.api = { seq, press, get listening() { return listening; } }; // tests
      show();
    });
  }
})();
