/* Le Faux Témoin — deux vérités, un mensonge. Saurez-vous le trouver ? */
(function () {
  const C = '#b45cd6';
  const LET = ['A', 'B', 'C'];

  App.css(`
  .fauxtemoin-idea{display:flex;align-items:center;gap:12px;background:var(--soft);border-radius:18px;padding:12px 12px 12px 14px;margin-bottom:16px}
  .fauxtemoin-idea .tx{flex:1;min-width:0}
  .fauxtemoin-idea .tx b{display:block;font-size:16px;font-weight:600;line-height:1.3;margin-top:2px;word-break:break-word}
  .fauxtemoin-idea .btn{flex:none;height:40px;font-size:14px;padding:0 12px;border-radius:12px}
  .fauxtemoin-f{display:flex;gap:8px;align-items:stretch;margin-bottom:10px}
  .fauxtemoin-f .field{flex:1;height:auto;min-height:92px;padding:10px 14px;font-size:15.5px;line-height:1.38}
  .fauxtemoin-f .lie{flex:none;width:66px;border-radius:15px;background:var(--card);color:var(--tx3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:12px;font-weight:700}
  .fauxtemoin-f .lie.on{background:var(--red);color:#2a0507}
  .fauxtemoin-st{display:flex;gap:14px;align-items:flex-start;width:100%;text-align:left;padding:16px;border-radius:20px;background:var(--card)}
  .fauxtemoin-st .l{flex:none;width:44px;height:44px;border-radius:14px;background:var(--c);color:var(--c-ink);display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:22px}
  .fauxtemoin-st .t{flex:1;min-width:0;font-size:18.5px;line-height:1.4;font-weight:500;word-break:break-word;padding-top:9px}
  .fauxtemoin-st.on{box-shadow:inset 0 0 0 2.5px var(--c);background:var(--soft)}
  .fauxtemoin-st.lie{box-shadow:inset 0 0 0 2.5px var(--red);background:rgba(239,77,86,.1)}
  .fauxtemoin-st.lie .l{background:var(--red);color:#2a0507}
  .fauxtemoin-st .tag{display:inline-flex;align-items:center;gap:5px;margin-top:8px;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
  .fauxtemoin-st .tag.v{color:var(--green)}
  .fauxtemoin-st .tag.f{color:var(--red)}
  .fauxtemoin-votes{display:flex;flex-direction:column;gap:8px}
  .fauxtemoin-votes .item{min-height:54px}
  .fauxtemoin-votes .lt{font-family:var(--disp);font-weight:800;font-size:18px;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--card2);flex:none}
  .fauxtemoin-votes .ok .lt{background:var(--green);color:#06210f}
  .fauxtemoin-votes .ko .lt{background:var(--red);color:#2a0507}
  .fauxtemoin-c .av{margin:0 auto}
  .fauxtemoin-cnt{color:var(--tx3);font-size:12px;text-align:right;margin:-4px 4px 8px}
  `);

  App.register({
    id: 'fauxtemoin', nom: 'Le Faux Témoin', couleur: C, icone: 'fingerprint', cats: ['bluff'],
    resume: 'Deux vérités, un mensonge. Trouve-le.',
    accroche: 'Le témoin dit trois choses sur lui : deux sont vraies, une est fausse. Saurez-vous démasquer le mensonge ?',
    joueurs: [3, 20], duree: '15 à 30 min',
    regles: [
      'À ton tour d’être le témoin, écris trois affirmations sur toi : deux vraies, une fausse.',
      'Montre les trois affirmations à tout le monde et raconte. Les autres posent des questions.',
      'Chacun vote ensuite en secret pour celle qu’il croit fausse.',
      'Un point par bon vote. Le témoin gagne un point par joueur piégé.',
    ],
    options: [
      { id: 'tours', label: 'Tours', def: 1, values: [{ v: 1, label: '1' }, { v: 2, label: '2' }], hint: 'Chaque joueur est témoin une fois par tour.' },
    ],
    run,
  });

  function writeScreen(w, k, n) {
    return new Promise((res) => {
      const ideas = window.DATA.fauxTemoin || [];
      let lie = -1;
      const vals = ['', '', ''];
      const el = App.screen({ color: C, title: `Témoin : ${w}`, sub: `Témoignage ${k} sur ${n} · en secret`, body: `${ideas.length ? `<div class="fauxtemoin-idea"><span style="color:var(--c)">${App.icon('lightbulb', 24)}</span><span class="tx"><small class="dim">Une idée</small><b id="idea"></b></span>${App.btn('Autre idée', 'idea', { icon: 'shuffle' })}</div>` : ''}<p class="muted" style="margin:0 2px 12px">Écris trois affirmations sur toi. Deux vraies, une fausse. Touche « Fausse » à côté du mensonge.</p>${LET.map((l, i) => `<div class="fauxtemoin-f"><textarea class="field" data-i="${i}" maxlength="90" rows="2" placeholder="${l}. ${i === 0 ? 'J’ai déjà…' : i === 1 ? 'Enfant, j’ai…' : 'Je n’ai jamais…'}"></textarea><button class="lie" data-act="lie" data-arg="${i}">${App.icon('x', 20)}<span>Fausse</span></button></div>`).join('')}<p class="hint">90 caractères au plus par affirmation.</p>`, footer: App.btn('Valider', 'ok', { cls: 'primary huge wide', icon: 'check' }) }, {
        idea: () => { setIdea(); App.sfx('tap'); },
        lie: (i) => { lie = +i; el.qa('.lie').forEach((b, k2) => b.classList.toggle('on', k2 === lie)); App.vibe(12); },
        ok: () => {
          const fs = el.qa('textarea[data-i]');
          fs.forEach((f, i) => (vals[i] = f.value.replace(/\s+/g, ' ').trim()));
          const empty = fs.filter((f, i) => !vals[i]);
          if (empty.length) { empty.forEach((f) => { f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 400); }); App.toast('Il faut trois affirmations.'); return; }
          if (lie < 0) { el.qa('.lie').forEach((b) => { b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); }); App.toast('Touche « Fausse » à côté du mensonge.'); return; }
          fs.forEach((f) => f.blur()); App.sfx('tap');
          res({ st: vals.slice(), lie });
        },
      });
      function setIdea() { const x = el.q('#idea'); if (x) x.textContent = App.draw('fauxTemoin', ideas) || ''; }
      setIdea();
    });
  }

  async function run(ctx) {
    const P = ctx.players; const score = {}; P.forEach((p) => (score[p] = 0));
    const total = P.length * ctx.opts.tours;

    for (let m = 0; m < total; m++) {
      const w = P[m % P.length];
      const others = P.filter((p) => p !== w);
      await App.pass(w, { color: C, note: 'C’est toi le témoin' });
      const r = await writeScreen(w, m + 1, total);
      // Mélange A, B, C
      const order = App.shuffle([0, 1, 2]);
      const st = order.map((i) => r.st[i]);
      const lie = order.indexOf(r.lie);

      // Témoignage public
      await new Promise((res) => {
        const el = App.screen({ color: C, title: `Témoin : ${w}`, sub: 'Montre l’écran à tout le monde', body: `<div class="center fauxtemoin-c" style="padding:0 0 14px">${App.avatar(w, 60)}<p class="mid" style="margin-top:8px">${App.esc(w)} témoigne</p><p class="muted" style="margin-top:4px">Deux affirmations sont vraies, une est fausse.</p></div><div id="tm" style="margin:0 2px 14px"></div><div class="list">${st.map((s, i) => `<div class="fauxtemoin-st"><span class="l">${LET[i]}</span><span class="t">${App.esc(s)}</span></div>`).join('')}</div><p class="hint center mt">${App.esc(w)} raconte, les autres posent des questions. Puis chacun vote en secret.</p>`, footer: App.btn('2 min', 'tm', { cls: 'ghost', icon: 'timer' }) + App.btn('Passer au vote', 'ok', { cls: 'primary', icon: 'vote' }) }, {
          tm: (a, b) => { b.disabled = true; App.timer(el.q('#tm'), 120, { bar: true }); },
          ok: res,
        });
      });

      // Votes secrets
      const votes = {};
      for (let i = 0; i < others.length; i++) {
        const p = others[i];
        await App.pass(p, { color: C, note: 'Vote en secret' });
        votes[p] = await new Promise((res) => {
          let sel = -1;
          const el = App.screen({ color: C, title: `Ton vote, ${p}`, sub: `Vote ${i + 1} sur ${others.length} · en secret`, body: `<p class="muted" style="margin:0 2px 12px">Laquelle est fausse, d’après toi ?</p><div class="list">${st.map((s, k) => `<button class="fauxtemoin-st" data-act="sel" data-arg="${k}"><span class="l">${LET[k]}</span><span class="t">${App.esc(s)}</span></button>`).join('')}</div>`, footer: App.btn('Je vote', 'ok', { cls: 'primary huge wide', icon: 'check', disabled: true, id: 'okb' }) }, {
            sel: (k) => { sel = +k; el.qa('.fauxtemoin-st').forEach((b, j) => b.classList.toggle('on', j === sel)); el.q('#okb').disabled = false; App.sfx('tap'); },
            ok: () => { if (sel >= 0) res(sel); },
          });
        });
      }

      // Révélation
      await App.suspense({ color: C, title: 'Le mensonge était…', text: 'Le mensonge était…' });
      let fooled = 0;
      others.forEach((p) => { if (votes[p] === lie) score[p] += 1; else fooled++; });
      score[w] += fooled;
      App.sfx(fooled > others.length / 2 ? 'bad' : 'good'); App.vibe(40);
      const sorted = P.slice().sort((a, b) => score[b] - score[a]);
      await new Promise((res) => App.screen({ color: C, title: 'Le mensonge était…', sub: `Témoin : ${w}`, body: `<div class="list">${st.map((s, i) => `<div class="fauxtemoin-st ${i === lie ? 'lie pop' : ''}"><span class="l">${LET[i]}</span><span class="t">${App.esc(s)}<br>${i === lie ? `<span class="tag f">${App.icon('x', 15)}Faux</span>` : `<span class="tag v">${App.icon('check', 15)}Vrai</span>`}</span></div>`).join('')}</div><div class="sect">Les votes</div><div class="fauxtemoin-votes">${others.map((p) => `<div class="item ${votes[p] === lie ? 'ok' : 'ko'}">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b><small>${votes[p] === lie ? 'Bien vu, +1' : 'Piégé'}</small></span><span class="lt">${LET[votes[p]]}</span></div>`).join('')}</div><div class="card mt center"><p class="muted">${App.esc(w)} a piégé</p><p class="big" style="color:var(--c)">${fooled}</p><p class="muted">joueur${fooled > 1 ? 's' : ''} · +${fooled} point${fooled > 1 ? 's' : ''}</p></div><div class="sect">Scores</div><div class="list">${sorted.map((p) => `<div class="score">${App.avatar(p)}<span class="nm">${App.esc(p)}</span><span class="pt">${score[p]}</span></div>`).join('')}</div>`, footer: App.btn(m < total - 1 ? 'Témoin suivant' : 'Voir les résultats', 'ok', { cls: 'primary huge wide', icon: 'arrow-right' }) }, { ok: res }));
    }

    App.results({ sub: `${total} témoignages`, scores: P.map((p) => ({ nom: p, pts: score[p] })), unit: 'pts' });
  }
})();
