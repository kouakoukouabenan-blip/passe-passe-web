/* Chaîne de mots — chacun son tour, un mot qui commence par la dernière syllabe du mot d'avant, avant la fin du chrono. */
(function () {
  const C = '#7a5af5';
  const DEPART = ['attiéké', 'garba', 'alloco', 'pagne', 'baobab', 'marché', 'cabri', 'foutou', 'mangue', 'papaye', 'taxi', 'calebasse', 'marmite', 'lagune', 'cacao', 'ananas', 'banane', 'piment', 'tabouret', 'ballon', 'maison', 'tomate', 'école', 'cahier', 'lundi', 'savane', 'rivière', 'moto', 'chemise', 'tambour', 'balafon', 'griot', 'palmier', 'manioc', 'igname', 'gombo', 'arachide', 'café', 'samedi', 'tissu', 'vélo', 'bateau', 'cadeau', 'chapeau', 'pirogue', 'village', 'mouton', 'canard', 'lapin', 'tortue', 'éléphant', 'girafe', 'panthère', 'hibou', 'cinéma', 'radio', 'musique', 'football', 'domino', 'couscous'];
  const VOY = 'aeiouyàâäéèêëîïôöùûüœæ';
  const CLUSTERS = ['bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'tr', 'vr', 'ch', 'ph', 'th', 'gn', 'qu', 'gu'];

  App.register({
    id: 'chaine', nom: 'Chaîne de mots', couleur: C, icone: 'link', cats: ['savoir', 'ambiance'],
    resume: 'Rebondis sur la dernière syllabe avant la fin du chrono.',
    accroche: 'Un mot part : « papaye ». Le suivant doit trouver un mot qui commence par « ye », puis le suivant rebondit sur son mot, et le chrono tourne. Celui qui bloque perd une vie.',
    joueurs: [2, 12], duree: '5 à 15 min',
    regles: [
      'L’appli donne le premier mot. Le joueur affiché trouve un mot qui commence par la dernière syllabe. Exemple : maison, sonnette, téléphone, nougat…',
      'À voix haute : il dit son mot, le groupe juge, et on touche « Trouvé » pour passer au suivant. Sur le téléphone : il l’écrit, et l’appli montre la syllabe pour le suivant.',
      'Pas de mot déjà dit, pas de nom propre. Si le groupe refuse un mot, son auteur perd une vie.',
      'Si le chrono s’arrête ou si tu bloques, tu perds une vie et une nouvelle chaîne part avec un autre mot.',
      'Sans vie, tu es éliminé. Le dernier qui reste gagne.',
    ],
    options: [
      { id: 'mode', label: 'Les mots', def: 'voix', values: [{ v: 'voix', label: 'Dits à voix haute' }, { v: 'ecrit', label: 'Écrits sur le téléphone' }] },
      { id: 'regle', label: 'On rebondit sur', def: 'syllabe', values: [{ v: 'syllabe', label: 'La dernière syllabe' }, { v: 'lettre', label: 'La dernière lettre (plus facile)' }] },
      { id: 'temps', label: 'Chrono par mot', def: 10, values: [{ v: 6, label: '6 s' }, { v: 10, label: '10 s' }, { v: 15, label: '15 s' }, { v: 20, label: '20 s' }] },
      { id: 'vies', label: 'Vies', def: 2, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }] },
    ],
    run,
  });

  App.css(`
  .ch .body{display:flex;flex-direction:column;align-items:center;text-align:center}
  .ch-word{margin-top:4px;font-family:var(--disp);font-weight:800;font-size:clamp(30px,10vw,44px);line-height:1.05;word-break:break-word}
  .ch-word em{font-style:normal;color:var(--c);background:var(--c-soft);border-radius:10px;padding:0 6px;margin-left:1px}
  .ch-lab{font-size:12.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--tx3)}
  .ch-need{margin-top:10px;font-size:16px;color:var(--tx2)}
  .ch-need b{color:var(--tx);font-family:var(--disp);font-size:22px}
  .ch-who{display:flex;align-items:center;gap:10px;margin:18px 0 10px;font-family:var(--disp);font-weight:800;font-size:24px}
  .ch-tm{margin:4px 0 8px}
  .ch-lives{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:auto;padding-top:14px}
  .ch-lives span{display:flex;align-items:center;gap:5px;padding:5px 9px;border-radius:10px;background:var(--card);font-size:13px;font-weight:600;color:var(--tx2)}
  .ch-lives span.cur{box-shadow:inset 0 0 0 2px var(--c);color:var(--tx)}
  .ch-lives span.out{opacity:.35;text-decoration:line-through}
  .ch-lives svg{color:#e5484d}
  .ch-count{font-size:13px;color:var(--tx3);margin-top:6px}
  .ch .field{text-align:center;font-size:20px;height:56px;margin-top:6px;width:100%}
  .ch-warn{min-height:20px;margin-top:6px;font-size:14px;color:#ffb86b}
  .ch-prev{display:flex;align-items:center;gap:8px;justify-content:center;margin-top:8px}
  .ch-prev .btn{height:38px;padding:0 12px;font-size:13.5px}
  `);

  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const isV = (ch) => VOY.includes(ch);

  /** Coupe la dernière syllabe écrite d'un mot : [début, syllabe] */
  function splitLast(w) {
    const s = String(w).trim(); const low = s.toLowerCase();
    let end = low.length - 1;
    while (end >= 0 && !isV(low[end])) end--; // consonnes finales
    if (end < 0) return [s.slice(0, -1), s.slice(-1)];
    let v = end; while (v > 0 && isV(low[v - 1]) && !(low[v - 1] === 'y' && v - 1 > 0 && isV(low[v - 2]))) v--; // groupe de voyelles (le y entre voyelles compte comme consonne)
    if (v === 0) return ['', s];
    let st = v - 1; // une consonne avant la voyelle
    if (st > 0 && CLUSTERS.includes(low.slice(st - 1, st + 1))) st--;
    if (low[st] === 'u' && low[st - 1] === 'q') st--;
    return [s.slice(0, st), s.slice(st)];
  }
  function tail(w, regle) {
    if (regle === 'lettre') { const t = String(w).trim(); return [t.slice(0, -1), t.slice(-1)]; }
    return splitLast(w);
  }
  const wordHtml = (w, regle) => { const [a, b] = tail(w, regle); return `${App.esc(a)}<em>${App.esc(b)}</em>`; };

  async function run(ctx) {
    const o = ctx.opts; const P = ctx.players.slice();
    const lives = P.map(() => +o.vies); const found = P.map(() => 0);
    const said = new Set(); let word = App.draw('chaine', DEPART); said.add(norm(word));
    let cur = 0; let chain = 0; let best = 0; let lastBy = -1;
    const alive = () => P.map((_, i) => i).filter((i) => lives[i] > 0);
    const nextOf = (i) => { for (let k = 1; k <= P.length; k++) { const j = (i + k) % P.length; if (lives[j] > 0) return j; } return i; };

    const livesHtml = () => `<div class="ch-lives">${P.map((p, i) => `<span class="${i === cur ? 'cur' : ''} ${lives[i] ? '' : 'out'}">${App.esc(p)} ${lives[i] ? App.icon('heart', 13).repeat(lives[i]) : ''}</span>`).join('')}</div>`;

    function turn(msg) {
      return new Promise((res) => {
        let over = false; let t;
        const [, need] = tail(word, o.regle);
        const prev = lastBy >= 0 && o.mode === 'ecrit' ? `<div class="ch-prev"><span class="muted">Mot de ${App.esc(P[lastBy])}</span>${App.btn('Refuser', 'refuse', { cls: 'ghost', icon: 'thumbs-down' })}</div>` : '';
        const input = o.mode === 'ecrit' ? `<input class="field" id="cw" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${App.esc(need)}…"><p class="ch-warn" id="cwarn"></p>` : '';
        const el = App.screen({
          color: C, cls: 'ch', title: 'Chaîne de mots', sub: msg || (chain ? `Chaîne de ${chain} mot${chain > 1 ? 's' : ''}` : 'Nouvelle chaîne'),
          body: `<span class="ch-lab">${chain ? 'Mot d’avant' : 'Premier mot'}</span><div class="ch-word">${wordHtml(word, o.regle)}</div>${prev}<p class="ch-need">Commence par <b>« ${App.esc(need.toLowerCase())} »</b></p><div class="ch-who">${App.avatar(P[cur], 38)}${App.esc(P[cur])}</div><div class="ch-tm" id="tm"></div>${input}${livesHtml()}`,
          footer: `${App.btn('Bloqué', 'stuck', { cls: 'ghost', icon: 'x' })}${App.btn(o.mode === 'ecrit' ? 'Valider' : 'Trouvé', 'ok', { cls: 'primary', icon: 'check' })}`,
        }, {
          ok: () => {
            if (over) return;
            if (o.mode === 'ecrit') {
              const f = el.q('#cw'); const v = f.value.replace(/\s+/g, ' ').trim();
              if (v.length < 2) { f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 400); return; }
              if (said.has(norm(v))) { App.sfx('bad'); el.q('#cwarn').textContent = 'Ce mot a déjà été dit'; return; }
              const okStart = norm(v).startsWith(norm(need)) || norm(v)[0] === norm(need)[0];
              if (!okStart && !f.dataset.forced) { App.sfx('bad'); f.dataset.forced = '1'; el.q('#cwarn').textContent = `Ne commence pas par « ${need.toLowerCase()} ». Touche encore Valider si le groupe l’accepte.`; return; }
              over = true; t.stop(); res({ r: 'ok', w: v }); return;
            }
            over = true; t.stop(); res({ r: 'ok' });
          },
          stuck: () => { if (over) return; over = true; t.stop(); res({ r: 'fail' }); },
          refuse: () => { if (over) return; over = true; t.stop(); res({ r: 'refuse' }); },
        });
        t = App.timer(el.q('#tm'), +o.temps, { warn: 3, onEnd: () => { if (over) return; over = true; res({ r: 'time' }); } });
        if (o.mode === 'ecrit') { const f = el.q('#cw'); setTimeout(() => f.focus(), 200); f.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.q('[data-act=ok]').click(); }); f.addEventListener('input', () => { delete f.dataset.forced; el.q('#cwarn').textContent = ''; }); }
      });
    }

    async function lose(i, why) {
      lives[i]--; App.sfx('bad'); App.vibe([80, 50, 80]);
      best = Math.max(best, chain); chain = 0;
      word = App.draw('chaine', DEPART.filter((w) => !said.has(norm(w)))) || App.pick(DEPART); said.add(norm(word));
      const out = lives[i] === 0;
      await new Promise((res) => App.screen({
        color: C, cls: 'ch', title: 'Chaîne de mots', center: true,
        body: `<div class="center">${out ? App.icon('heart-crack', 56) : App.icon('heart', 56)}<h1 style="margin-top:14px">${App.esc(P[i])}</h1><p class="mid mt">${App.esc(why)}</p><p class="muted mt">${out ? 'Plus de vie : éliminé.' : `Il reste ${lives[i]} vie${lives[i] > 1 ? 's' : ''}.`}</p></div>`,
        footer: App.btn(alive().length > 1 ? 'Nouvelle chaîne' : 'Voir le gagnant', 'ok', { cls: 'primary huge wide', icon: 'chevron-right' }),
      }, { ok: res }));
    }

    let msg = '';
    while (alive().length > 1) {
      const r = await turn(msg); msg = '';
      if (r.r === 'ok') {
        found[cur]++; chain++; App.sfx('good'); App.vibe(20);
        if (r.w) { word = r.w; said.add(norm(r.w)); } else { word = ''; }
        lastBy = cur; cur = nextOf(cur);
        if (!r.w) { // à voix haute : l'appli ne connaît pas le mot, on garde l'écran simple
          const k = await voiceTurns(); if (k) continue;
        }
        continue;
      }
      if (r.r === 'refuse') {
        const by = lastBy; found[by] = Math.max(0, found[by] - 1); lastBy = -1;
        await lose(by, 'Le groupe refuse son mot.');
        if (lives[cur] === 0) cur = nextOf(cur);
        continue;
      }
      const who = cur; lastBy = -1;
      await lose(who, r.r === 'time' ? 'Le chrono s’est arrêté.' : 'Bloqué !');
      cur = nextOf(who);
    }

    // À voix haute : les tours suivants s'enchaînent sans mot affiché
    async function voiceTurns() {
      for (;;) {
        if (alive().length < 2) return true;
        const r = await new Promise((res) => {
          let over = false;
          const el = App.screen({
            color: C, cls: 'ch', title: 'Chaîne de mots', sub: `Chaîne de ${chain} mot${chain > 1 ? 's' : ''}`,
            body: `<span class="ch-lab">À ton tour</span><p class="ch-need" style="margin-top:4px">Rebondis sur ${o.regle === 'lettre' ? 'la dernière lettre' : 'la dernière syllabe'} du mot de <b>${App.esc(P[lastBy])}</b></p><div class="ch-who">${App.avatar(P[cur], 38)}${App.esc(P[cur])}</div><div class="ch-tm" id="tm"></div><div class="ch-prev">${App.btn(`Refuser le mot de ${P[lastBy]}`, 'refuse', { cls: 'ghost', icon: 'thumbs-down' })}</div>${livesHtml()}`,
            footer: `${App.btn('Bloqué', 'stuck', { cls: 'ghost', icon: 'x' })}${App.btn('Trouvé', 'ok', { cls: 'primary', icon: 'check' })}`,
          }, {
            ok: () => { if (!over) { over = true; t.stop(); res('ok'); } },
            stuck: () => { if (!over) { over = true; t.stop(); res('fail'); } },
            refuse: () => { if (!over) { over = true; t.stop(); res('refuse'); } },
          });
          const t = App.timer(el.q('#tm'), +o.temps, { warn: 3, onEnd: () => { if (!over) { over = true; res('time'); } } });
        });
        if (r === 'ok') { found[cur]++; chain++; App.sfx('good'); App.vibe(20); lastBy = cur; cur = nextOf(cur); continue; }
        if (r === 'refuse') { const by = lastBy; found[by] = Math.max(0, found[by] - 1); await lose(by, 'Le groupe refuse son mot.'); if (lives[cur] === 0) cur = nextOf(cur); lastBy = -1; return true; }
        const who = cur; lastBy = -1; await lose(who, r === 'time' ? 'Le chrono s’est arrêté.' : 'Bloqué !'); cur = nextOf(who); return true;
      }
    }

    best = Math.max(best, chain);
    const w = alive()[0];
    App.results({
      title: `${P[w]}\u00a0gagne\u00a0!`,
      sub: `Dernier en vie. Plus longue chaîne : ${best} mot${best > 1 ? 's' : ''}.`,
      scores: P.map((p, i) => ({ nom: p, pts: found[i], sub: i === w ? `${lives[i]} vie${lives[i] > 1 ? 's' : ''} restante${lives[i] > 1 ? 's' : ''}` : 'Éliminé' })),
      unit: 'mots', icon: 'link',
    });
  }

  App.chaineRules = { splitLast }; // pour les tests
})();
