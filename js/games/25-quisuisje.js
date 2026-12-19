/* Qui suis-je ? — un nom sur ton front, tu le trouves en posant des questions auxquelles on répond par oui ou non. */
(function () {
  const C = '#c04f8a';
  const LISTES = [
    { cat: 'Célébrités d’ici', noms: ['Didier Drogba', 'Yaya Touré', 'Sébastien Haller', 'Laurent Pokou', 'Alpha Blondy', 'Tiken Jah Fakoly', 'Magic System', 'DJ Arafat', 'Josey', 'Serge Beynaud', 'Marie-Josée Ta Lou', 'Murielle Ahouré', 'Félix Houphouët-Boigny', 'Bernard Dadié', 'Ahmadou Kourouma', 'Les Guignols d’Abidjan', 'Gohou Michel', 'Kerozen', 'Safarel Obiang'] },
    { cat: 'Célébrités d’Afrique et du monde', noms: ['Nelson Mandela', 'Thomas Sankara', 'Samuel Eto’o', 'Sadio Mané', 'Mohamed Salah', 'Salif Keïta', 'Youssou N’Dour', 'Angélique Kidjo', 'Fally Ipupa', 'Koffi Olomidé', 'Aya Nakamura', 'Barack Obama', 'Michael Jackson', 'Bob Marley', 'Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappé', 'Usain Bolt', 'Serena Williams', 'Mohamed Ali', 'Albert Einstein', 'Martin Luther King', 'Beyoncé', 'Rihanna', 'Zinédine Zidane'] },
    { cat: 'Contes et histoire', noms: ['Kacou Ananzè', 'La reine Abla Pokou', 'Soundjata Keïta', 'Samory Touré', 'Kankou Moussa', 'Shaka Zoulou', 'Toussaint Louverture', 'Mami Wata', 'Leuk le lièvre', 'Le Père Noël', 'Cendrillon', 'Le Petit Chaperon rouge', 'Pinocchio', 'Blanche-Neige', 'Hercule', 'Le roi Salomon', 'La reine de Saba', 'Napoléon', 'Cléopâtre', 'Tarzan'] },
    { cat: 'Animaux', noms: ['Lion', 'Éléphant', 'Crocodile', 'Girafe', 'Chimpanzé', 'Serpent', 'Margouillat', 'Poule', 'Chèvre', 'Chat', 'Chien', 'Mouton', 'Hippopotame', 'Tortue', 'Moustique', 'Abeille', 'Requin', 'Dauphin', 'Chameau', 'Cheval', 'Panthère', 'Perroquet', 'Hibou', 'Escargot', 'Araignée', 'Cafard', 'Vache', 'Cochon', 'Lapin', 'Aigle'] },
    { cat: 'Métiers', noms: ['Médecin', 'Enseignant', 'Policier', 'Chauffeur de gbaka', 'Coiffeuse', 'Couturier', 'Mécanicien', 'Cuisinière', 'Pilote d’avion', 'Footballeur', 'Chanteur', 'Boulanger', 'Pêcheur', 'Planteur de cacao', 'Infirmière', 'Avocat', 'Juge', 'Pompier', 'Maçon', 'Vendeuse au marché', 'Journaliste', 'Photographe', 'Plombier', 'Électricien', 'Militaire', 'Cordonnier', 'Boucher', 'DJ', 'Griot', 'Gardien de but'] },
    { cat: 'Objets', noms: ['Téléphone', 'Ventilateur', 'Marmite', 'Moustiquaire', 'Parapluie', 'Brosse à dents', 'Télévision', 'Réfrigérateur', 'Ballon', 'Pagne', 'Cuillère', 'Ciseaux', 'Lunettes', 'Montre', 'Vélo', 'Moto', 'Chaise', 'Lampe torche', 'Savon', 'Peigne', 'Clé', 'Cadenas', 'Bougie', 'Valise', 'Casque', 'Miroir', 'Balai', 'Fer à repasser', 'Radio', 'Calebasse'] },
  ];

  App.register({
    id: 'quisuisje', nom: 'Qui suis-je ?', couleur: C, icone: 'user-round-search', cats: ['ambiance'],
    resume: 'Un nom sur ton front, des questions par oui ou non.',
    accroche: 'Tu poses le téléphone sur ton front, les autres lisent qui tu es. À toi de le trouver en posant des questions auxquelles on ne répond que par oui ou par non. Plus tu trouves vite, plus tu marques.',
    joueurs: [2, 20], duree: '10 à 20 min',
    regles: [
      'Le joueur dont c’est le tour tient le téléphone sur son front, écran tourné vers les autres.',
      'Il pose des questions : « Suis-je une personne ? », « Est-ce que je chante ? ». Les autres répondent seulement par oui, non, ou « on ne sait pas ».',
      'Quand il donne la bonne réponse, les autres touchent la droite de l’écran : trouvé.',
      'S’il donne sa langue au chat, ils touchent deux fois la gauche de l’écran.',
      'Trouvé dans le premier tiers du temps : 3 points. Dans le deuxième : 2 points. À la fin : 1 point.',
      'Chacun passe à son tour. Le plus de points gagne.',
    ],
    options: [
      { id: 'cat', label: 'Thème', def: 'tous', values: [{ v: 'tous', label: 'Tous' }].concat(LISTES.map((l) => ({ v: l.cat, label: l.cat }))) },
      { id: 'duree', label: 'Temps pour trouver', def: 120, values: [{ v: 90, label: '1 min 30' }, { v: 120, label: '2 min' }, { v: 180, label: '3 min' }] },
      { id: 'tours', label: 'Passages par joueur', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }] },
    ],
    run,
  });

  App.css(`
  .qs-play{background:#140d16}
  .qs-play .body{padding:0;overflow:hidden;position:relative}
  .qs-rot{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(90deg);display:flex;flex-direction:column;overflow:hidden}
  .qs-rot.flip{transform:translate(-50%,-50%) rotate(-90deg)}
  .qs-zone{position:absolute;top:0;bottom:0;width:50%;display:flex;align-items:flex-end;padding:0 22px 18px;color:rgba(255,255,255,.3);font-weight:600;font-size:14px;gap:7px;z-index:1}
  .qs-zone.l{left:0}.qs-zone.r{right:0;justify-content:flex-end}
  .qs-zone:active{background:rgba(255,255,255,.04)}
  .qs-top{position:relative;z-index:2;display:flex;align-items:center;gap:14px;padding:16px 18px 0;pointer-events:none}
  .qs-top .tbar i{background:${C}}
  .qs-pts{font-family:var(--disp);font-weight:800;font-size:17px;color:var(--tx2);white-space:nowrap}
  .qs-flip{pointer-events:auto;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.07);color:var(--tx2)}
  .qs-mid{position:relative;z-index:0;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 36px 34px;pointer-events:none}
  .qs-cat{font-size:15px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:${C};margin-bottom:10px}
  .qs-name{font-family:var(--disp);font-weight:800;letter-spacing:-.02em;line-height:1.02;color:#fff;width:100%;overflow-wrap:anywhere}
  .qs-cd{font-family:var(--disp);font-weight:800;font-size:150px;line-height:1;color:${C}}
  .qs-fb{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:var(--disp);font-weight:800;font-size:56px;color:#fff;pointer-events:none;animation:fade .12s;text-align:center;padding:0 20px}
  .qs-fb.ok{background:#2ec27e;color:#06210f}
  .qs-fb.no{background:#3a2440}
  .qs-fb.warn{background:rgba(20,13,22,.86);font-size:30px}
  .qs-prep .ill{width:110px;height:110px;border-radius:32px;background:var(--c-soft);color:var(--c);display:grid;place-items:center;margin:0 auto 18px}
  .qs-tips{display:flex;flex-direction:column;gap:10px;margin-top:22px;text-align:left}
  .qs-tips div{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:16px;padding:12px 14px;font-size:15px;color:var(--tx2)}
  .qs-tips b{color:var(--tx)}
  .qs-tips svg{color:var(--c);flex:none}
  `);

  function pool(cat) {
    const out = [];
    LISTES.forEach((l) => { if (cat === 'tous' || l.cat === cat) l.noms.forEach((n) => out.push({ cat: l.cat, nom: n })); });
    return out;
  }

  function prep(p, n, total) {
    return new Promise((res) => App.screen({
      color: C, cls: 'qs-prep', title: p, sub: `Tour ${n} sur ${total}`, center: true,
      body: `<div class="center"><div class="ill">${App.icon('user-round-search', 54)}</div><p class="mid">Mets le téléphone sur ton front, écran vers les autres</p><div class="qs-tips"><div>${App.icon('circle-help', 22)}<span>Pose des questions : on ne te répond que par <b>oui</b> ou <b>non</b></span></div><div>${App.icon('circle-check', 22)}<span>Les autres touchent la <b>droite</b> quand tu as trouvé</span></div><div>${App.icon('flag', 22)}<span>Deux fois à <b>gauche</b> si tu abandonnes</span></div></div></div>`,
      footer: App.btn('Je suis prêt', 'go', { cls: 'primary huge wide', icon: 'play' }),
    }, { go: res }));
  }

  /** Résout avec { ok, pts, item, secs } */
  function play(item, duree) {
    return new Promise((resolve) => {
      const S = App.S; S.qsj = S.qsj || {};
      const el = App.screen({ color: C, cls: 'qs-play', noBar: true, body: `<div class="qs-rot ${S.qsj.flip ? 'flip' : ''}" id="rot"><div class="qs-zone l" data-z="no">${App.icon('flag', 16)}<span>Abandon</span></div><div class="qs-zone r" data-z="ok"><span>Trouvé</span>${App.icon('check', 16)}</div><div class="qs-top"><div id="tb" style="flex:1"></div><span class="qs-pts" id="pts"></span><button class="qs-flip" data-act="flip" aria-label="Retourner le texte">${App.icon('arrow-up-down', 20)}</button></div><div class="qs-mid" id="mid"></div></div>` }, {
        flip: () => { S.qsj.flip = !S.qsj.flip; App.save(); rot.classList.toggle('flip', !!S.qsj.flip); },
      });
      const rot = el.q('#rot'); const mid = el.q('#mid'); const body = el.q('.body');
      const W = body.clientWidth, H = body.clientHeight;
      rot.style.width = H + 'px'; rot.style.height = W + 'px';
      let live = false; let over = false; let t = null; let warnAt = 0; let warnEl = null;
      const ptsNow = () => { const left = t ? t.left() : duree; const used = duree - left; return used < duree / 3 ? 3 : used < (2 * duree) / 3 ? 2 : 1; };
      const showPts = () => { if (live && !over) el.q('#pts').textContent = `${ptsNow()} pt${ptsNow() > 1 ? 's' : ''} en jeu`; };

      function fb(cls, html, ms) { const f = document.createElement('div'); f.className = 'qs-fb ' + cls; f.innerHTML = html; rot.appendChild(f); if (ms) setTimeout(() => f.remove(), ms); return f; }
      function end(ok) {
        if (over) return; over = true; if (t) t.stop();
        const secs = Math.round(duree - (t ? t.left() : duree));
        const pts = ok ? ptsNow() : 0;
        App.sfx(ok ? 'good' : 'end'); App.vibe(ok ? [40, 40, 80] : [80, 60, 160]);
        fb(ok ? 'ok' : 'no', ok ? `${App.icon('check', 76)}<span>Trouvé !</span>` : `${App.icon('hourglass', 64)}<span>${App.esc(item.nom)}</span>`, 0);
        setTimeout(() => { if (el.alive()) resolve({ ok, pts, item, secs }); }, ok ? 900 : 1800);
      }
      el.qa('.qs-zone').forEach((z) => z.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (!live || over) return;
        if (z.dataset.z === 'ok') return end(true);
        const now = Date.now();
        if (now - warnAt < 2500) { if (warnEl) warnEl.remove(); return end(false); }
        warnAt = now; App.vibe(20); if (warnEl) warnEl.remove();
        warnEl = fb('warn', `${App.icon('flag', 44)}<span>Touche encore à gauche pour abandonner</span>`, 2400);
      }));

      let k = 3;
      const cd = () => {
        if (!el.alive()) return;
        if (k > 0) { mid.innerHTML = `<div class="qs-cat">Sur ton front !</div><div class="qs-cd pop">${k}</div>`; App.sfx('tock'); App.vibe(15); k--; setTimeout(cd, 900); return; }
        App.sfx('start');
        mid.innerHTML = `<div class="qs-cat">${App.esc(item.cat)}</div><div class="qs-name" id="nm">${App.esc(item.nom)}</div>`;
        const nm = el.q('#nm'); const maxW = H - 80, maxH = W - 160; let s = 104; nm.style.fontSize = s + 'px';
        while (s > 28 && (nm.scrollWidth > maxW || nm.offsetHeight > maxH)) { s -= 4; nm.style.fontSize = s + 'px'; }
        live = true;
        t = App.timer(el.q('#tb'), duree, { bar: true, warn: 10, onEnd: () => end(false), onTick: showPts });
        showPts();
      };
      cd();
    });
  }

  function recap(p, r, last) {
    return new Promise((res) => App.screen({
      color: C, title: p, sub: 'Fin du tour', center: true,
      body: `<div class="center pop">${App.avatar(p, 72)}<p class="label" style="margin-top:16px">${App.esc(r.item.cat)}</p><h1 style="margin-top:6px">${App.esc(r.item.nom)}</h1><p class="big mt" style="color:var(--c)">${r.ok ? `+${r.pts}` : '0'}</p><p class="muted">${r.ok ? `Trouvé en ${r.secs} s` : 'Pas trouvé cette fois'}</p></div>`,
      footer: App.btn(last ? 'Voir les résultats' : 'Joueur suivant', 'ok', { cls: 'primary huge wide', icon: last ? 'trophy' : 'arrow-right' }),
    }, { ok: res }));
  }

  async function run(ctx) {
    const P = ctx.players; const o = ctx.opts; const S = {}; const F = {}; P.forEach((p) => { S[p] = 0; F[p] = 0; });
    const items = pool(o.cat); const total = P.length * o.tours; let n = 0;
    for (let r = 0; r < o.tours; r++) {
      for (const p of P) {
        n++;
        await App.pass(p, { color: C, msg: 'À toi de deviner qui tu es', label: `C’est moi, ${p}` });
        await prep(p, n, total);
        const res = await play(App.draw('qsj-' + o.cat, items), +o.duree);
        S[p] += res.pts; if (res.ok) F[p]++;
        await recap(p, res, n === total);
      }
    }
    App.results({ scores: P.map((p) => ({ nom: p, pts: S[p], sub: `${F[p]} trouvé${F[p] > 1 ? 's' : ''} sur ${o.tours}` })), unit: 'pts' });
  }
})();
