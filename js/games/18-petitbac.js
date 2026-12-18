/* Le Petit Bac — une lettre tirée au sort, un mot par catégorie, le maître de jeu valide et compte les points. */
(function () {
  const C = '#00a6c7';
  const CATS = ['Prénom de fille', 'Prénom de garçon', 'Ville', 'Pays', 'Animal', 'Arbre ou plante', 'Fruit ou légume', 'Métier', 'Plat ou boisson', 'Objet', 'Marque', 'Partie du corps', 'Couleur', 'Sport', 'Chanteur ou chanteuse'];
  const DEF = ['Prénom de fille', 'Prénom de garçon', 'Ville', 'Pays', 'Animal', 'Arbre ou plante'];
  const EASY = 'ABCDEFGHIJLMNOPRSTUV'.split('');
  const ALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  App.register({
    id: 'petitbac', nom: 'Le Petit Bac', couleur: C, icone: 'spell-check', cats: ['savoir'],
    resume: 'Une lettre, un mot par catégorie, avant la fin du chrono.',
    accroche: 'On tire une lettre. Avant la fin du chrono, trouve un prénom de fille, un prénom de garçon, une ville, un pays, un animal, un arbre… qui commencent par cette lettre. Chacun dit ses mots, le maître de jeu touche OK ou Pas OK, l’appli compte les points.',
    joueurs: [2, 12], duree: '10 à 20 min',
    regles: [
      'Choisissez un maître de jeu : il valide les réponses. Il peut aussi jouer, ou seulement arbitrer.',
      'À chaque manche, l’appli tire une lettre au sort. Exemple avec A : Aya, Amani, Abidjan, Angola, antilope, acajou.',
      'À voix haute (par défaut) : personne n’écrit dans l’appli. Quand le chrono s’arrête, chacun dit ses mots, et le maître de jeu touche OK ou Pas OK pour chaque mot. Chaque mot OK rapporte 1 point.',
      'Sur le téléphone : chacun écrit ses mots en secret, puis passe le téléphone. Mot juste et unique : 2 points. Mot juste que quelqu’un d’autre a aussi : 1 point.',
      'Après la dernière manche, le plus gros total gagne.',
    ],
    options: [
      { id: 'mode', label: 'Réponses', def: 'voix', values: [{ v: 'voix', label: 'À voix haute, le maître valide' }, { v: 'tel', label: 'Écrites sur le téléphone' }] },
      { id: 'temps', label: 'Chrono', def: 90, values: [{ v: 60, label: '1 min' }, { v: 90, label: '1 min 30' }, { v: 120, label: '2 min' }, { v: 180, label: '3 min' }] },
      { id: 'manches', label: 'Manches', def: 3, values: [{ v: 3, label: '3' }, { v: 5, label: '5' }, { v: 8, label: '8' }] },
      { id: 'lettres', label: 'Lettres difficiles (K, Q, W, X, Y, Z)', def: 'non', values: [{ v: 'non', label: 'Non' }, { v: 'oui', label: 'Oui' }] },
    ],
    run,
  });

  App.css(`
  .bac-cats .item.on{box-shadow:inset 0 0 0 2px var(--c)}
  .bac-cats .item .check{opacity:0}
  .bac-cats .item.on .check{opacity:1;color:var(--c)}
  .bac-letter{width:150px;height:150px;margin:0 auto;border-radius:38px;background:var(--c);color:var(--c-ink);display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:96px;line-height:1;box-shadow:0 16px 40px rgba(0,0,0,.4)}
  .bac-letter.spin{animation:bacSpin .09s linear infinite}
  @keyframes bacSpin{50%{transform:scale(.94)}}
  .bac-head{display:flex;align-items:center;gap:12px;margin-bottom:12px}
  .bac-head .bac-letter{width:58px;height:58px;border-radius:16px;font-size:36px;box-shadow:none;margin:0;flex:none}
  .bac-head .tm{margin-left:auto}
  .bac-form{display:flex;flex-direction:column;gap:10px}
  .bac-form label{display:block;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--tx3);margin:0 4px 5px}
  .bac-form .field{height:50px}
  .bac-form .field.bad{box-shadow:inset 0 0 0 1.5px #ffb86b}
  .bac-rev .cat{font-family:var(--disp);font-weight:800;font-size:20px;margin:4px 2px 10px}
  .bac-ans{display:flex;align-items:center;gap:10px;background:var(--card);border-radius:16px;padding:10px 12px;margin-bottom:8px;min-height:58px;width:100%;text-align:left;border:0;color:inherit;font:inherit}
  .bac-ans .w{flex:1;min-width:0}
  .bac-ans .w b{display:block;font-size:17px;word-break:break-word}
  .bac-ans .w small{color:var(--tx3);font-size:13px}
  .bac-ans .st{flex:none;display:flex;align-items:center;gap:6px;font-weight:700;font-size:14px;padding:6px 10px;border-radius:11px;background:var(--card2);color:var(--tx3)}
  .bac-ans.ok .st{background:rgba(46,194,126,.16);color:#2ec27e}
  .bac-ans.empty{opacity:.55}
  .bac-prog{display:flex;gap:5px;margin:0 2px 14px}
  .bac-prog i{flex:1;height:5px;border-radius:3px;background:var(--card2)}
  .bac-prog i.on{background:var(--c)}
  .bac-oral .item .pts{display:flex;align-items:center;gap:8px;margin-left:auto}
  .bac-oral .item .pts b{font-family:var(--disp);font-size:24px;min-width:34px;text-align:center}
  .bac-oral .rbtn{background:var(--card2)}
  .bac-vx{display:flex;align-items:center;gap:10px;background:var(--card);border-radius:16px;padding:9px 10px 9px 12px;margin-bottom:8px}
  .bac-vx .tx{flex:1;min-width:0;font-weight:700;font-size:16.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bac-vx button{flex:none;display:flex;align-items:center;gap:5px;height:44px;padding:0 13px;border-radius:12px;border:0;background:var(--card2);color:var(--tx2);font:inherit;font-weight:700;font-size:15px}
  .bac-vx button.y.on{background:#2ec27e;color:#06240f}
  .bac-vx button.n.on{background:#e5484d;color:#fff}
  `);

  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  function pickCats(initial) {
    let sel = initial.slice();
    let extra = (App.S.bacExtra || []).slice();
    return new Promise((res) => {
      let el;
      const render = () => {
        const list = CATS.concat(extra);
        el = App.screen({ color: C, title: 'Les catégories', sub: `${sel.length} choisies`, body: `<p class="muted" style="margin:0 2px 12px">Touche pour choisir. Il en faut au moins 3.</p><div class="addrow" style="margin-bottom:12px"><input class="field" id="nc" placeholder="Ajouter une catégorie" maxlength="28" autocomplete="off">${App.btn('', 'add', { icon: 'plus', cls: 'ghost' })}</div><div class="list bac-cats">${list.map((c) => `<button class="item ${sel.includes(c) ? 'on' : ''}" data-act="tog" data-arg="${App.esc(c)}"><span class="tx"><b>${App.esc(c)}</b></span><span class="check">${App.icon('check', 18)}</span></button>`).join('')}</div>`, footer: App.btn('C’est parti', 'ok', { cls: 'primary huge wide', icon: 'play', disabled: sel.length < 3 }) }, {
          tog: (c) => { sel = sel.includes(c) ? sel.filter((x) => x !== c) : sel.concat(c); render(); },
          add: () => {
            const v = el.q('#nc').value.replace(/\s+/g, ' ').trim(); if (!v) return el.q('#nc').focus();
            const name = v.charAt(0).toUpperCase() + v.slice(1);
            if (!CATS.concat(extra).some((c) => norm(c) === norm(name))) extra.push(name);
            if (!sel.includes(name)) sel.push(name);
            App.S.bacExtra = extra; App.save(); render();
          },
          ok: () => { if (sel.length >= 3) { const order = CATS.concat(extra).filter((c) => sel.includes(c)); App.S.bacCats = order; App.save(); res(order); } },
        });
        el.q('#nc').addEventListener('keydown', (e) => { if (e.key === 'Enter') el.q('[data-act=add]').click(); });
      };
      render();
    });
  }

  function drawLetter(pool, m, M) {
    return new Promise((res) => {
      const L = App.pick(pool);
      const el = App.screen({ color: C, title: `Manche ${m} sur ${M}`, sub: 'Tirage de la lettre', center: true, body: `<div class="center"><div class="bac-letter spin" id="bl">${App.pick(pool)}</div><p class="mid mt" id="bt">La lettre est…</p></div>`, footer: App.btn('Lancer le chrono', 'ok', { cls: 'primary huge wide', icon: 'timer', disabled: true, id: 'okb' }) }, { ok: () => res(L) });
      const box = el.q('#bl'); let n = 0;
      (function spin() {
        if (!el.alive()) return;
        if (n++ < 16) { box.textContent = App.pick(pool); App.sfx('tap'); setTimeout(spin, 50 + n * 9); return; }
        box.textContent = L; box.classList.remove('spin'); box.classList.add('pop'); App.sfx('bell'); App.vibe(30);
        el.q('#bt').textContent = `La lettre ${L}`; el.q('#okb').disabled = false;
      })();
    });
  }

  // Saisie des mots d'un joueur, avec le chrono
  function write(p, L, cats, secs, m, M) {
    return new Promise((res) => {
      let done = false;
      const el = App.screen({ color: C, title: p, sub: `Manche ${m} sur ${M} · en secret`, body: `<div class="bac-head"><div class="bac-letter">${L}</div><p class="muted">Un mot par catégorie, qui commence par ${L}.</p><div class="tm" id="tm"></div></div><div class="bac-form">${cats.map((c, i) => `<div><label for="w${i}">${App.esc(c)}</label><input class="field" id="w${i}" maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="${L}…"></div>`).join('')}</div>`, footer: App.btn('J’ai fini', 'ok', { cls: 'primary huge wide', icon: 'check' }) }, { ok: () => finish() });
      const ins = cats.map((_, i) => el.q(`#w${i}`));
      ins.forEach((f, i) => {
        f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); (ins[i + 1] || f).focus(); if (!ins[i + 1]) f.blur(); } });
        f.addEventListener('input', () => { const v = norm(f.value); f.classList.toggle('bad', !!v && v[0] !== norm(L)); });
      });
      const t = App.timer(el.q('#tm'), secs, { small: true, onEnd: () => { App.toast('Temps écoulé'); finish(); } });
      setTimeout(() => { if (el.alive()) ins[0].focus(); }, 300);
      function finish() { if (done) return; done = true; t.stop(); document.activeElement && document.activeElement.blur(); res(ins.map((f) => f.value.replace(/\s+/g, ' ').trim())); }
    });
  }

  // Le maître de jeu valide, catégorie par catégorie
  function review(L, cats, P, ans, master, m, M) {
    return new Promise((res) => {
      // ok[c][p] : valide ou non. Par défaut : rempli et bonne initiale.
      const ok = cats.map((_, c) => P.map((p) => { const v = norm(ans[p][c]); return !!v && v[0] === norm(L); }));
      let c = 0;
      const render = () => {
        const cat = cats[c];
        const rows = P.map((p, i) => {
          const w = ans[p][c]; const on = ok[c][i];
          return w ? `<button class="bac-ans ${on ? 'ok' : ''}" data-act="tog" data-arg="${i}">${App.avatar(p)}<span class="w"><b>${App.esc(w)}</b><small>${App.esc(p)}</small></span><span class="st">${App.icon(on ? 'circle-check' : 'circle-x', 17)}${on ? 'Validé' : 'Refusé'}</span></button>`
            : `<div class="bac-ans empty">${App.avatar(p)}<span class="w"><b>—</b><small>${App.esc(p)}</small></span><span class="st">Rien</span></div>`;
        }).join('');
        App.screen({ color: C, title: `Lettre ${L} · ${cat}`, sub: master ? `${master} valide` : 'Validez ensemble', body: `<div class="bac-prog">${cats.map((_, k) => `<i class="${k <= c ? 'on' : ''}"></i>`).join('')}</div><div class="bac-rev"><p class="muted" style="margin:0 2px 12px">Touche un mot pour le valider ou le refuser.</p>${rows}</div>`, footer: (c > 0 ? App.btn('Retour', 'prev', { cls: 'ghost', icon: 'arrow-left' }) : '') + App.btn(c < cats.length - 1 ? 'Catégorie suivante' : 'Voir les points', 'next', { cls: 'primary', icon: c < cats.length - 1 ? 'chevron-right' : 'check' }) }, {
          tog: (i) => { ok[c][+i] = !ok[c][+i]; App.sfx('tap'); render(); },
          prev: () => { c--; render(); },
          next: () => { if (c < cats.length - 1) { c++; render(); } else res(ok); },
        });
      };
      render();
    });
  }

  // Mode à voix haute : chacun dit ses mots, le maître touche OK ou Pas OK pour chaque mot
  function voiceReview(L, cats, P, master) {
    return new Promise((res) => {
      const ok = cats.map(() => P.map(() => null));
      let c = 0;
      const render = () => {
        const rows = P.map((p, i) => { const v = ok[c][i]; return `<div class="bac-vx">${App.avatar(p)}<span class="tx">${App.esc(p)}</span><button class="y ${v === true ? 'on' : ''}" data-act="set" data-arg="${i}:1">${App.icon('check', 18)}OK</button><button class="n ${v === false ? 'on' : ''}" data-act="set" data-arg="${i}:0">${App.icon('x', 18)}Pas OK</button></div>`; }).join('');
        const left = ok[c].filter((v) => v === null).length;
        App.screen({ color: C, title: `Lettre ${L} · ${cats[c]}`, sub: master ? `${master} valide` : 'Validez ensemble', body: `<div class="bac-prog">${cats.map((_, k) => `<i class="${k <= c ? 'on' : ''}"></i>`).join('')}</div><p class="muted" style="margin:0 2px 12px">Chacun dit son mot pour « ${App.esc(cats[c])} ». OK = 1 point. Sans réponse, c’est Pas OK.</p>${rows}`, footer: (c > 0 ? App.btn('Retour', 'prev', { cls: 'ghost', icon: 'arrow-left' }) : '') + App.btn(c < cats.length - 1 ? (left ? 'Suivante' : 'Catégorie suivante') : 'Voir les points', 'next', { cls: 'primary', icon: c < cats.length - 1 ? 'chevron-right' : 'check' }) }, {
          set: (a) => { const [i, v] = a.split(':'); ok[c][+i] = ok[c][+i] === !!+v ? null : !!+v; App.sfx(+v ? 'tap' : 'skip'); render(); },
          prev: () => { c--; render(); },
          next: () => { if (c < cats.length - 1) { c++; render(); } else res(ok); },
        });
      };
      render();
    });
  }

  function chrono(L, secs, m, M) {
    return new Promise((res) => {
      let done = false;
      const el = App.screen({ color: C, title: `Manche ${m} sur ${M}`, sub: 'Cherchez vos mots', center: true, body: `<div class="center"><div class="bac-letter">${L}</div><div id="tm" style="margin-top:26px"></div><p class="muted mt">Un mot par catégorie, qui commence par ${L}. Au stop, chacun dit ses mots.</p></div>`, footer: App.btn('Stop, on a fini', 'ok', { cls: 'primary huge wide', icon: 'hand' }) }, { ok: () => end() });
      const t = App.timer(el.q('#tm'), secs, { onEnd: () => end() });
      function end() { if (done) return; done = true; t.stop(); res(); }
    });
  }

  async function run(ctx) {
    const all = ctx.players; const o = ctx.opts;
    const cats = await pickCats((App.S.bacCats && App.S.bacCats.length >= 3 ? App.S.bacCats : DEF));
    const NONE = '__aucun';
    const master = await App.choose({ color: C, title: 'Le maître de jeu', sub: 'Il valide les réponses', items: [{ v: NONE, label: 'Personne, on valide ensemble', icon: 'users' }].concat(all.map((p) => ({ v: p, label: p, avatar: p }))) });
    let joue = true;
    if (master !== NONE) {
      joue = await App.choose({ color: C, title: master, sub: 'Le maître de jeu', items: [{ v: true, label: 'Joue aussi', sub: 'Il cherche ses mots comme les autres', icon: 'pencil-line' }, { v: false, label: 'Arbitre seulement', sub: 'Il ne fait que valider', icon: 'gavel' }] });
    }
    const M = master !== NONE ? master : '';
    const P = joue || !M ? all.slice() : all.filter((p) => p !== M);
    const score = {}; P.forEach((p) => (score[p] = 0));
    const pool0 = o.lettres === 'oui' ? ALL : EASY; let used = [];
    for (let m = 1; m <= o.manches; m++) {
      let pool = pool0.filter((l) => !used.includes(l)); if (!pool.length) { used = []; pool = pool0; }
      const L = await drawLetter(pool, m, o.manches); used.push(L);
      let gains = {};
      if (o.mode !== 'tel') {
        await chrono(L, o.temps, m, o.manches);
        const ok = await voiceReview(L, cats, P, M);
        P.forEach((p, i) => (gains[p] = cats.reduce((a, _, c) => a + (ok[c][i] ? 1 : 0), 0)));
      } else {
        const ans = {};
        for (let i = 0; i < P.length; i++) {
          const p = P[i];
          await App.pass(p, { color: C, note: `Lettre ${L} : le chrono part dès que tu appuies` });
          ans[p] = await write(p, L, cats, o.temps, m, o.manches);
        }
        if (M) await App.pass(M, { color: C, note: 'Pour valider les réponses' });
        else await App.wait(10);
        const ok = await review(L, cats, P, ans, M, m, o.manches);
        P.forEach((p) => (gains[p] = 0));
        cats.forEach((_, c) => {
          const counts = {};
          P.forEach((p, i) => { if (ok[c][i]) { const k = norm(ans[p][c]); counts[k] = (counts[k] || 0) + 1; } });
          P.forEach((p, i) => { if (ok[c][i]) gains[p] += counts[norm(ans[p][c])] > 1 ? 1 : 2; });
        });
      }
      P.forEach((p) => (score[p] += gains[p]));
      App.sfx('good');
      const sorted = P.slice().sort((a, b) => score[b] - score[a]);
      if (m < o.manches) {
        await new Promise((res) => App.screen({ color: C, title: `Fin de la manche ${m}`, sub: `Lettre ${L}`, body: `<div class="list">${sorted.map((p) => `<div class="item">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b><small>+${gains[p]} cette manche</small></span><span style="font-family:var(--disp);font-weight:800;font-size:22px">${score[p]}</span></div>`).join('')}</div>`, footer: App.btn('Manche suivante', 'ok', { cls: 'primary huge wide', icon: 'chevron-right' }) }, { ok: res }));
      }
    }
    App.results({ scores: P.map((p) => ({ nom: p, pts: score[p] })), unit: 'pts', sub: `${o.manches} manches, ${cats.length} catégories.${M && !joue ? ` Maître de jeu : ${M}.` : ''}` });
  }
})();
