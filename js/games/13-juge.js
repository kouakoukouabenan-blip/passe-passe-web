/* Le Juge — chacun répond en secret, le juge choisit sa réponse préférée. */
(function () {
  const C = '#5b7cfa';

  App.css(`
  .juge-q{background:var(--card);border-radius:22px;padding:20px 18px;margin-bottom:16px}
  .juge-q .q{font-family:var(--disp);font-weight:700;font-size:23px;line-height:1.25;margin-top:8px;word-break:break-word}
  .juge-q.big .q{font-size:28px}
  .juge-q.sm{padding:14px 16px;margin-bottom:12px}
  .juge-q.sm .q{font-size:18px}
  .juge-blank{display:inline-block;min-width:70px;border-bottom:3px solid var(--c);margin:0 3px;transform:translateY(-4px)}
  .juge-ans{display:flex;align-items:flex-start;gap:12px;width:100%;text-align:left;padding:15px 16px;border-radius:18px;background:var(--card);font-size:17.5px;line-height:1.4;font-weight:500}
  .juge-ans .n{flex:none;width:28px;height:28px;border-radius:9px;background:var(--card2);color:var(--c);display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:14px}
  .juge-ans .t{flex:1;min-width:0;word-break:break-word}
  .juge-ans.on{box-shadow:inset 0 0 0 2.5px var(--c);background:var(--soft)}
  .juge-ans.on .n{background:var(--c);color:var(--c-ink)}
  .juge-ans.win{box-shadow:inset 0 0 0 2.5px var(--c);background:var(--soft)}
  .juge-ans .by{display:flex;align-items:center;gap:7px;margin-top:8px;font-size:14px;font-weight:700;color:var(--tx2)}
  .juge-ans .by .av{width:24px;height:24px;font-size:10px}
  .juge-ans .crown{color:var(--c)}
  .juge-c .av{margin:0 auto}
  .juge-count{text-align:right;color:var(--tx3);font-size:13px;margin:6px 4px 0}
  `);

  App.register({
    id: 'juge', nom: 'Le Juge', couleur: C, icone: 'gavel', cats: ['creatif'],
    resume: 'Réponds en secret, le juge tranche.',
    accroche: 'Une question, des réponses écrites en secret, un juge qui choisit sa préférée sans savoir qui l’a écrite.',
    joueurs: [3, 12], duree: '15 à 30 min',
    regles: [
      'À chaque manche, un joueur devient le juge et lit la question à voix haute.',
      'Les autres écrivent chacun une réponse en secret : drôle, juste ou complètement folle.',
      'Le juge découvre les réponses mélangées, sans les noms, et touche sa préférée.',
      'L’auteur de la réponse choisie gagne un point. Chacun est juge à son tour.',
    ],
    options: [
      { id: 'tours', label: 'Tours', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }], hint: 'Chaque joueur est juge une fois par tour.' },
    ],
    run,
  });

  function qHtml(q) {
    return App.esc(q).replace(/ ([?!:;»])/g, '\u202f$1').replace(/« /g, '«\u202f').replace(/_{3,}/g, '<span class="juge-blank"></span>');
  }

  function answerScreen(p, q, k, n) {
    return new Promise((res) => {
      const el = App.screen({ color: C, title: `Ta réponse, ${p}`, sub: `Réponse ${k} sur ${n} · en secret`, body: `<div class="juge-q sm"><p class="label">La question</p><p class="q">${qHtml(q)}</p></div><textarea class="field" id="f" maxlength="120" placeholder="Ta réponse…" style="min-height:110px"></textarea><p class="juge-count" id="cnt">0 / 120</p><p class="hint">Le juge ne saura pas que c’est toi.</p>`, footer: App.btn('Valider', 'ok', { cls: 'primary huge wide', icon: 'check' }) }, {
        ok: () => {
          const f = el.q('#f'); const v = f.value.replace(/\s+/g, ' ').trim();
          if (!v) { f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 400); return; }
          f.blur(); App.sfx('tap'); res(v);
        },
      });
      const f = el.q('#f'); const cnt = el.q('#cnt');
      f.addEventListener('input', () => { cnt.textContent = `${f.value.length} / 120`; });
      setTimeout(() => { if (el.alive()) f.focus(); }, 250);
    });
  }

  async function run(ctx) {
    const P = ctx.players; const score = {}; P.forEach((p) => (score[p] = 0));
    const src = window.DATA.juge || [];
    if (!src.length) { App.toast('Les questions ne sont pas encore là.'); App.home(); return; }
    const total = P.length * ctx.opts.tours;

    for (let m = 0; m < total; m++) {
      const juge = P[m % P.length];
      const others = P.filter((p) => p !== juge);
      const q = App.draw('juge', src);

      // Le juge lit la question
      await App.pass(juge, { color: C, note: 'Tu es le juge de cette manche' });
      await new Promise((res) => App.screen({ color: C, title: `Manche ${m + 1} sur ${total}`, sub: `Juge : ${juge}`, body: `<div class="center" style="padding:6px 0 18px"><span style="color:var(--c)">${App.icon('gavel', 40)}</span><p class="mid" style="margin-top:8px">${App.esc(juge)}, lis la question à voix haute</p></div><div class="juge-q big"><p class="label">La question</p><p class="q">${qHtml(q)}</p></div><p class="hint center">Ensuite, chacun écrira sa réponse en secret.</p>`, footer: App.btn('C’est lu, on écrit', 'ok', { cls: 'primary huge wide', icon: 'pen-line' }) }, { ok: res }));

      // Réponses secrètes
      const ans = [];
      for (let i = 0; i < others.length; i++) {
        const p = others[i];
        await App.pass(p, { color: C, note: 'Écris ta réponse en secret' });
        ans.push({ p, t: await answerScreen(p, q, i + 1, others.length) });
      }

      // Le juge choisit
      await App.pass(juge, { color: C, msg: 'Rends le téléphone au juge', note: 'Les réponses t’attendent' });
      const mix = App.shuffle(ans);
      const win = await new Promise((res) => {
        let sel = -1;
        const el = App.screen({ color: C, title: 'À toi de juger', sub: juge, body: `<div class="juge-q sm"><p class="label">La question</p><p class="q">${qHtml(q)}</p></div><p class="muted" style="margin:0 2px 12px">Lis les réponses à voix haute, puis touche ta préférée.</p><div class="list">${mix.map((a, i) => `<button class="juge-ans" data-act="sel" data-arg="${i}"><span class="n">${i + 1}</span><span class="t">${App.esc(a.t)}</span></button>`).join('')}</div>`, footer: App.btn('C’est ma préférée', 'ok', { cls: 'primary huge wide', icon: 'gavel', disabled: true, id: 'okb' }) }, {
          sel: (i) => { sel = +i; el.qa('.juge-ans').forEach((b, k) => b.classList.toggle('on', k === sel)); el.q('#okb').disabled = false; App.sfx('tap'); },
          ok: () => { if (sel >= 0) res(mix[sel]); },
        });
      });

      // Révélation
      score[win.p] += 1;
      App.sfx('good'); App.vibe(40);
      const sorted = P.slice().sort((a, b) => score[b] - score[a]);
      await new Promise((res) => App.screen({ color: C, title: 'Le verdict', sub: `Manche ${m + 1} sur ${total}`, body: `<div class="center pop juge-c" style="padding:2px 0 16px">${App.avatar(win.p, 72)}<p class="mid mt">${App.esc(win.p)}</p><p class="muted" style="margin-top:4px">remporte la manche, +1 point</p></div><div class="list">${mix.map((a, i) => `<div class="juge-ans ${a === win ? 'win' : ''}"><span class="n">${i + 1}</span><span class="t">${App.esc(a.t)}<span class="by">${App.avatar(a.p)}${App.esc(a.p)}${a === win ? `<span class="crown">${App.icon('crown', 16)}</span>` : ''}</span></span></div>`).join('')}</div><div class="sect">Scores</div><div class="list">${sorted.map((p) => `<div class="score">${App.avatar(p)}<span class="nm">${App.esc(p)}</span><span class="pt">${score[p]}</span></div>`).join('')}</div>`, footer: App.btn(m < total - 1 ? 'Manche suivante' : 'Voir les résultats', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) }, { ok: res }));
    }

    App.results({ sub: `${total} manches jugées`, scores: P.map((p) => ({ nom: p, pts: score[p] })), unit: 'pts' });
  }
})();
