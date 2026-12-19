/* Le Pendu — un mot caché, on propose des lettres chacun son tour, chaque erreur ajoute un trait au dessin. */
(function () {
  const C = '#3f9e8f';
  const MOTS = [
    { cat: 'Cuisine d’ici', mots: ['attiéké', 'alloco', 'garba', 'foutou', 'placali', 'kédjénou', 'bissap', 'gnamakoudji', 'claclo', 'gombo', 'arachide', 'igname', 'manioc', 'banane plantain', 'poisson braisé', 'sauce graine', 'riz gras', 'couscous', 'beignet', 'galette', 'tchapalo', 'mangue', 'papaye', 'ananas', 'avocat', 'piment', 'oignon', 'tomate', 'aubergine', 'cube', 'marmite', 'calebasse', 'mortier', 'pilon'] },
    { cat: 'Animaux', mots: ['éléphant', 'hippopotame', 'crocodile', 'panthère', 'girafe', 'chimpanzé', 'tortue', 'serpent', 'margouillat', 'agouti', 'pintade', 'mouton', 'cabri', 'lapin', 'hibou', 'perroquet', 'moustique', 'fourmi', 'araignée', 'papillon', 'escargot', 'requin', 'baleine', 'dauphin', 'chameau', 'zèbre', 'rhinocéros', 'gorille', 'antilope', 'phacochère'] },
    { cat: 'À la maison', mots: ['tabouret', 'moustiquaire', 'ventilateur', 'réfrigérateur', 'télévision', 'téléphone', 'chargeur', 'balai', 'seau', 'cuvette', 'natte', 'oreiller', 'couverture', 'armoire', 'fenêtre', 'escalier', 'robinet', 'lampe', 'bougie', 'ciseaux', 'aiguille', 'miroir', 'peigne', 'savon', 'éponge', 'cadenas', 'clé', 'radio', 'horloge', 'parapluie'] },
    { cat: 'En ville', mots: ['gbaka', 'woro-woro', 'taxi', 'maquis', 'marché', 'boutique', 'pharmacie', 'hôpital', 'mosquée', 'église', 'école', 'université', 'commissariat', 'mairie', 'carrefour', 'feu rouge', 'trottoir', 'garage', 'station', 'banque', 'cinéma', 'stade', 'gare routière', 'aéroport', 'lagune', 'pont', 'immeuble', 'supermarché', 'cabine', 'kiosque'] },
    { cat: 'Métiers', mots: ['couturier', 'coiffeuse', 'mécanicien', 'menuisier', 'maçon', 'forgeron', 'pêcheur', 'planteur', 'chauffeur', 'apprenti', 'infirmière', 'médecin', 'pharmacien', 'instituteur', 'professeur', 'journaliste', 'policier', 'gendarme', 'boulanger', 'cuisinier', 'commerçante', 'électricien', 'plombier', 'photographe', 'musicien', 'griot', 'tailleur', 'vendeuse', 'avocat', 'architecte'] },
    { cat: 'Nature', mots: ['baobab', 'fromager', 'palmier', 'cocotier', 'savane', 'forêt', 'rivière', 'cascade', 'montagne', 'colline', 'plage', 'océan', 'orage', 'tonnerre', 'éclair', 'arc-en-ciel', 'harmattan', 'saison', 'soleil', 'étoile', 'nuage', 'brousse', 'champ', 'récolte', 'cacao', 'café', 'hévéa', 'coton', 'termitière', 'rosée'] },
    { cat: 'Fête et musique', mots: ['balafon', 'djembé', 'tambour', 'guitare', 'coupé-décalé', 'zouglou', 'reggae', 'mariage', 'baptême', 'anniversaire', 'funérailles', 'carnaval', 'masque', 'danseur', 'chorale', 'concert', 'pagne', 'boubou', 'collier', 'bracelet', 'sandale', 'chapeau', 'cadeau', 'gâteau', 'ballon', 'football', 'arbitre', 'gardien', 'coupe', 'médaille'] },
  ];
  const ROWS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];
  const PARTS = 10;

  App.register({
    id: 'pendu', nom: 'Le Pendu', couleur: C, icone: 'whole-word', cats: ['savoir', 'ambiance'],
    resume: 'Une lettre chacun, avant que le dessin soit fini.',
    accroche: 'Un mot est caché, on ne voit que ses tirets. Chacun propose une lettre à son tour. Une bonne lettre rapporte un point, une mauvaise ajoute un trait au dessin. Trouvez le mot avant d’être pendus.',
    joueurs: [2, 12], duree: '5 à 20 min',
    regles: [
      'Un joueur cache un mot en secret (ou l’appli le choisit). Les autres ne voient que des tirets.',
      'Chacun son tour, touche une lettre. Si elle est dans le mot, elle s’affiche partout où elle est et tu gagnes un point.',
      'Si elle n’y est pas, un trait s’ajoute au dessin. Quand le dessin est fini, le mot a gagné.',
      'Tu crois savoir ? Touche « Proposer le mot ». Juste : 3 points. Faux : un trait de plus.',
      'Celui qui complète le mot gagne 3 points. Si le dessin se termine, c’est celui qui a caché le mot qui gagne 3 points.',
      'Les accents ne comptent pas : le E trouve aussi le é et le è.',
    ],
    options: [
      { id: 'qui', label: 'Le mot', def: 'joueur', values: [{ v: 'joueur', label: 'Un joueur le cache, chacun son tour' }, { v: 'appli', label: 'L’appli le choisit' }] },
      { id: 'err', label: 'Erreurs permises', def: 8, values: [{ v: 6, label: '6' }, { v: 8, label: '8' }, { v: 10, label: '10' }] },
      { id: 'tours', label: 'Mots par joueur', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }] },
    ],
    run,
    solo: {
      texte: 'L’appli cache les mots, tu as 8 erreurs pour chacun. Trouve le plus de mots d’affilée.',
      label: 'Mots trouvés d’affilée', mieux: 'plus', icone: 'whole-word',
      fmt: (v) => `${v} mot${v > 1 ? 's' : ''}`,
      run: solo,
    },
  });

  App.css(`
  .pd .body{display:flex;flex-direction:column;padding-top:4px}
  .pd-top{display:flex;align-items:center;gap:14px}
  .pd-draw{width:112px;height:118px;flex:none;border-radius:18px;background:var(--card);padding:6px}
  .pd-draw svg{width:100%;height:100%}
  .pd-draw line,.pd-draw circle{stroke:var(--tx);stroke-width:4;stroke-linecap:round;fill:none;opacity:0;transition:opacity .25s}
  .pd-draw .on{opacity:1}
  .pd-draw .last{stroke:#e5484d;animation:fade .35s}
  .pd-info{flex:1;min-width:0}
  .pd-cat{font-size:12.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--c)}
  .pd-err{margin-top:6px;font-size:14px;color:var(--tx2)}
  .pd-err b{color:var(--tx);font-family:var(--disp);font-size:20px}
  .pd-who{display:flex;align-items:center;gap:9px;margin-top:8px;font-family:var(--disp);font-weight:800;font-size:19px}
  .pd-word{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 14px;margin:20px 0 12px}
  .pd-w{display:flex;gap:5px}
  .pd-l{width:clamp(22px,7.4vw,32px);height:42px;display:grid;place-items:end center;border-bottom:3px solid var(--tx3);font-family:var(--disp);font-weight:800;font-size:clamp(20px,6.6vw,28px);line-height:1;padding-bottom:4px;text-transform:uppercase}
  .pd-l.sym{border-color:transparent;width:auto;min-width:10px}
  .pd-l.new{color:var(--c);animation:pop .3s}
  .pd-l.miss{color:#e5484d}
  .pd-msg{min-height:26px;text-align:center;font-family:var(--disp);font-weight:800;font-size:19px}
  .pd-msg.ok{color:#2ec27e}.pd-msg.no{color:#ff7b7f}
  .pd-kb{margin-top:auto;display:flex;flex-direction:column;gap:6px;padding-top:10px}
  .pd-row{display:flex;justify-content:center;gap:5px}
  .pd-k{flex:1;max-width:38px;height:48px;border:0;border-radius:10px;background:var(--card2);color:var(--tx);font-family:var(--disp);font-weight:800;font-size:18px;padding:0}
  .pd-k:active{transform:scale(.94)}
  .pd-k.ok{background:rgba(46,194,126,.25);color:#7fe3b1}
  .pd-k.no{background:transparent;color:var(--tx3);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  .pd-scores{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:10px}
  .pd-scores span{padding:4px 9px;border-radius:10px;background:var(--card);font-size:12.5px;font-weight:600;color:var(--tx2)}
  .pd-scores span.cur{box-shadow:inset 0 0 0 2px var(--c);color:var(--tx)}
  .pd-end .pd-word{margin:18px 0}
  .pd-sec{-webkit-text-security:disc}
  .pd-hint{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:12px}
  `);

  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/Æ/g, 'AE');
  const isL = (ch) => /[A-Z]/.test(norm(ch));
  const cleanWord = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const lettersOf = (w) => new Set(norm(w).replace(/[^A-Z]/g, '').split(''));

  /* Dessin : potence puis bonhomme, 10 traits. Avec moins d'erreurs permises, les premiers traits sont déjà là. */
  function drawing(shown, lastRed) {
    const els = [
      '<line x1="10" y1="112" x2="70" y2="112"/>', '<line x1="26" y1="112" x2="26" y2="10"/>', '<line x1="24" y1="10" x2="76" y2="10"/>', '<line x1="76" y1="10" x2="76" y2="26"/>',
      '<circle cx="76" cy="36" r="10"/>', '<line x1="76" y1="46" x2="76" y2="76"/>', '<line x1="76" y1="54" x2="62" y2="66"/>', '<line x1="76" y1="54" x2="90" y2="66"/>', '<line x1="76" y1="76" x2="64" y2="96"/>', '<line x1="76" y1="76" x2="88" y2="96"/>',
    ];
    return `<svg viewBox="0 0 100 120">${els.map((e, i) => e.replace('/>', ` class="${i < shown ? 'on' : ''} ${lastRed && i === shown - 1 ? 'last' : ''}"/>`)).join('')}</svg>`;
  }
  function wordHtml(w, found, opts) {
    opts = opts || {};
    return `<div class="pd-word">${cleanWord(w).split(' ').map((part) => `<div class="pd-w">${Array.from(part).map((ch) => {
      if (!isL(ch)) return `<span class="pd-l sym">${App.esc(ch)}</span>`;
      const L = norm(ch); const seen = found.has(L);
      if (seen) return `<span class="pd-l ${opts.fresh === L ? 'new' : ''}">${App.esc(ch)}</span>`;
      return `<span class="pd-l ${opts.all ? 'miss' : ''}">${opts.all ? App.esc(ch) : ''}</span>`;
    }).join('')}</div>`).join('')}</div>`;
  }

  /** Une manche : résout avec { won, by, pts: {nom: points} } */
  function round(o) {
    // o : { mot, cat, guessers, maxErr, scores (pour l'affichage), title, sub, onePlayer }
    return new Promise((resolve) => {
      const need = lettersOf(o.mot); const found = new Set(); const tried = new Set();
      let err = 0; let turn = 0; let msg = ''; let msgCls = ''; let fresh = ''; let lastRed = false;
      const pts = {}; o.guessers.forEach((p) => (pts[p] = 0));
      const pre = PARTS - o.maxErr;
      let el; let busy = false;
      const cur = () => o.guessers[turn % o.guessers.length];
      function build() {
        const kb = ROWS.map((r) => `<div class="pd-row">${Array.from(r).map((L) => `<button class="pd-k" data-act="k" data-arg="${L}">${L}</button>`).join('')}</div>`).join('');
        el = App.screen({
          color: C, cls: 'pd', title: o.title, sub: o.sub,
          body: `<div class="pd-top"><div class="pd-draw" id="pdd"></div><div class="pd-info"><div class="pd-cat">${App.esc(o.cat || 'Mot caché')}</div><div class="pd-err" id="pde"></div>${o.onePlayer ? '' : '<div class="pd-who" id="pdw"></div>'}</div></div><div id="pdword"></div><div class="pd-msg" id="pdm"></div>${o.onePlayer ? '' : '<div class="pd-scores" id="pds"></div>'}<div class="pd-kb">${kb}</div>`,
          footer: App.btn('Proposer le mot', 'guess', { cls: 'ghost wide', icon: 'spell-check' }),
        }, { k: (L) => letter(L), guess: () => guessWord() });
        render();
      }
      function render() {
        el.q('#pdd').innerHTML = drawing(pre + err, lastRed);
        el.q('#pde').innerHTML = `Erreurs : <b>${err}</b> / ${o.maxErr}`;
        if (!o.onePlayer) {
          el.q('#pdw').innerHTML = `${App.avatar(cur(), 30)}${App.esc(cur())}`;
          el.q('#pds').innerHTML = o.guessers.map((p) => `<span class="${p === cur() ? 'cur' : ''}">${App.esc(p)} · ${(o.scores[p] || 0) + pts[p]}</span>`).join('');
        }
        el.q('#pdword').innerHTML = wordHtml(o.mot, found, { fresh });
        const m = el.q('#pdm'); m.className = `pd-msg ${msgCls}`; m.textContent = msg;
        el.qa('.pd-k').forEach((k) => { const L = k.dataset.arg; const t = tried.has(L); k.disabled = t; k.className = `pd-k ${t ? (need.has(L) ? 'ok' : 'no') : ''}`; });
      }
      function done() { return [...need].every((L) => found.has(L)); }
      function finish(won, by) {
        if (won && by) pts[by] += 3;
        setTimeout(() => resolve({ won, by, pts, err }), won ? 700 : 900);
      }
      function letter(L) {
        if (busy || tried.has(L)) return;
        tried.add(L); const who = cur();
        if (need.has(L)) {
          found.add(L); pts[who] += 1; fresh = L; lastRed = false;
          const n = Array.from(norm(o.mot)).filter((x) => x === L).length;
          msg = n > 1 ? `${n} fois le ${L} !` : `Il y a un ${L} !`; msgCls = 'ok';
          App.sfx('good'); App.vibe(20);
          if (done()) { busy = true; msg = o.onePlayer ? 'Trouvé !' : `${who} complète le mot !`; render(); return finish(true, who); }
        } else {
          err++; fresh = ''; lastRed = true; msg = `Pas de ${L}`; msgCls = 'no';
          App.sfx('bad'); App.vibe([40, 40, 40]);
          if (err >= o.maxErr) { busy = true; render(); return finish(false, null); }
        }
        turn++; render();
      }
      async function guessWord() {
        if (busy) return;
        const who = cur();
        const v = await new Promise((res) => {
          const s = App.screen({ color: C, title: 'Proposer le mot', sub: o.onePlayer ? '' : who, body: `${wordHtml(o.mot, found)}<input class="field" id="gw" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Le mot entier"><p class="hint">Juste : 3 points. Faux : un trait de plus au dessin.</p>`, footer: `${App.btn('Retour', 'no', { cls: 'ghost' })}${App.btn('Valider', 'ok', { cls: 'primary', icon: 'check' })}`, back: () => res(null) }, {
            no: () => res(null),
            ok: () => { const t = s.q('#gw').value.trim(); if (t.length < 2) { s.q('#gw').classList.add('shake'); setTimeout(() => s.q('#gw').classList.remove('shake'), 400); return; } res(t); },
          });
          const f = s.q('#gw'); setTimeout(() => f.focus(), 200); f.addEventListener('keydown', (e) => { if (e.key === 'Enter') s.q('[data-act=ok]').click(); });
        });
        if (v == null) { build(); return; }
        build();
        if (norm(v).replace(/[^A-Z]/g, '') === norm(o.mot).replace(/[^A-Z]/g, '')) {
          need.forEach((L) => found.add(L)); busy = true; msg = o.onePlayer ? 'Bien vu !' : `${who} a trouvé le mot !`; msgCls = 'ok'; fresh = '';
          App.sfx('good'); App.vibe(40); render(); return finish(true, who);
        }
        err++; lastRed = true; fresh = ''; msg = `Ce n’est pas « ${cleanWord(v)} »`; msgCls = 'no'; App.sfx('bad'); App.vibe([40, 40, 40]);
        if (err >= o.maxErr) { busy = true; render(); return finish(false, null); }
        turn++; render();
      }
      build();
    });
  }

  function hideWord(p) {
    return new Promise((res) => {
      const el = App.screen({
        color: C, title: p, sub: 'Cache ton mot, sans que les autres regardent',
        body: `<p class="mid">Écris un mot</p><p class="muted mt">Un mot simple que les autres connaissent. Les espaces et les tirets sont permis.</p><input class="field mt pd-sec" id="hw" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Ton mot secret"><div class="pd-hint">${App.btn('Voir', 'see', { cls: 'ghost', icon: 'eye' })}${App.btn('Un mot au hasard', 'rnd', { cls: 'ghost', icon: 'shuffle' })}</div><p class="label mt" style="margin-top:22px">Indice (facultatif)</p><input class="field" id="hc" maxlength="28" autocomplete="off" placeholder="Ex. : un animal, à manger…"><p class="ch-warn hint" id="hwarn"></p>`,
        footer: App.btn('C’est caché', 'ok', { cls: 'primary huge wide', icon: 'lock' }),
      }, {
        see: () => { el.q('#hw').classList.toggle('pd-sec'); },
        rnd: () => { const c = App.pick(MOTS); el.q('#hw').value = App.pick(c.mots); el.q('#hc').value = c.cat; },
        ok: () => {
          const w = cleanWord(el.q('#hw').value);
          const n = norm(w).replace(/[^A-Z]/g, '').length;
          if (n < 3 || !/^[\p{L}' -]+$/u.test(w)) { el.q('#hwarn').textContent = 'Au moins 3 lettres, sans chiffre.'; el.q('#hw').classList.add('shake'); setTimeout(() => el.q('#hw').classList.remove('shake'), 400); return; }
          el.q('#hw').blur(); res({ mot: w, cat: cleanWord(el.q('#hc').value) });
        },
      });
      setTimeout(() => el.q('#hw').focus(), 250);
    });
  }

  function reveal(o) {
    return new Promise((res) => App.screen({
      color: C, cls: 'pd pd-end', title: o.title, sub: o.sub, center: true,
      body: `<div class="center pop">${App.icon(o.won ? 'circle-check' : 'skull', 54)}<h1 style="margin-top:12px">${App.esc(o.head)}</h1>${wordHtml(o.mot, new Set(), { all: true }).replace(/pd-l miss/g, 'pd-l')}<p class="muted">${App.esc(o.line)}</p></div>`,
      footer: App.btn(o.last ? 'Voir les résultats' : 'Mot suivant', 'ok', { cls: 'primary huge wide', icon: o.last ? 'trophy' : 'arrow-right' }),
    }, { ok: res }));
  }

  async function run(ctx) {
    const P = ctx.players; const o = ctx.opts; const S = {}; P.forEach((p) => (S[p] = 0));
    const appli = o.qui === 'appli';
    const total = P.length * o.tours; let start = 0;
    const all = []; MOTS.forEach((c) => c.mots.forEach((m) => all.push({ cat: c.cat, mot: m })));
    for (let n = 0; n < total; n++) {
      let secret; let hider = null; let guessers;
      if (appli) {
        const d = App.draw('pendu', all); secret = { mot: d.mot, cat: d.cat };
        guessers = P.slice(start % P.length).concat(P.slice(0, start % P.length)); start++;
        await App.pass(guessers[0], { color: C, msg: 'Le premier à proposer une lettre', label: 'On commence' });
      } else {
        hider = P[n % P.length];
        await App.pass(hider, { color: C, msg: 'Cache un mot', note: 'Les autres ne regardent pas.' });
        secret = await hideWord(hider);
        const i = P.indexOf(hider); guessers = P.slice(i + 1).concat(P.slice(0, i));
        await App.pass(guessers[0], { color: C, msg: 'Le mot est caché. Premier à jouer', label: 'On y va' });
      }
      const r = await round({ mot: secret.mot, cat: secret.cat, guessers, maxErr: +o.err, scores: S, title: 'Le Pendu', sub: `Mot ${n + 1} sur ${total}${hider ? ` · caché par ${hider}` : ''}` });
      Object.keys(r.pts).forEach((p) => (S[p] += r.pts[p]));
      if (!r.won && hider) S[hider] += 3;
      await reveal({ won: r.won, mot: secret.mot, title: 'Le Pendu', sub: `Mot ${n + 1} sur ${total}`, last: n === total - 1, head: r.won ? `${r.by} trouve !` : 'Pendus !', line: r.won ? `${r.err} erreur${r.err > 1 ? 's' : ''}. ${r.by} gagne 3 points de plus.` : hider ? `Le mot a tenu : ${hider} gagne 3 points.` : 'Personne n’a trouvé ce mot.' });
    }
    App.results({ scores: P.map((p) => ({ nom: p, pts: S[p] })), unit: 'pts' });
  }

  async function solo() {
    const all = []; MOTS.forEach((c) => c.mots.forEach((m) => all.push({ cat: c.cat, mot: m })));
    let serie = 0;
    for (;;) {
      const d = App.draw('pendu-solo', all);
      const r = await round({ mot: d.mot, cat: d.cat, guessers: ['Toi'], maxErr: 8, scores: {}, onePlayer: true, title: 'Le Pendu · solo', sub: serie ? `Série : ${serie} mot${serie > 1 ? 's' : ''}` : 'Premier mot' });
      if (r.won) { serie++; continue; }
      await reveal({ won: false, mot: d.mot, title: 'Le Pendu · solo', sub: 'Fin de la série', last: true, head: 'Pendu !', line: `Le mot était là. Ta série : ${serie} mot${serie > 1 ? 's' : ''}.` });
      return App.soloResult({ valeur: serie, sub: serie ? 'Trouvés d’affilée avant d’être pendu.' : 'Aucun mot cette fois.' });
    }
  }

  App.penduNorm = norm;
})();
