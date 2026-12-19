/* Espace solo — jeux pour un seul joueur, avec niveaux à débloquer, étoiles et records. */
(function () {
  const S = App.S;
  S.prog = S.prog || {};
  App.soloGames = [];
  App.registerSolo = (g) => { App.soloGames.push(g); };

  App.css(`
  .so-hero{display:flex;align-items:center;gap:14px;padding:16px;border-radius:22px;background:linear-gradient(135deg,#2a2140,#1d1729);margin-bottom:16px;width:100%;text-align:left}
  .so-hero .ib{width:52px;height:52px;border-radius:16px;background:var(--orange);color:#1a1206;display:grid;place-items:center;flex:none}
  .so-hero b{display:block;font-family:var(--disp);font-size:19px}
  .so-hero small{display:block;color:var(--tx2);font-size:13.5px;margin-top:2px}
  .so-hero .tx{flex:1;min-width:0}
  .so-stars{display:inline-flex;align-items:center;gap:4px;font-weight:700;color:#ffc53d;font-size:13px}
  .so-stars .ic{color:rgba(255,255,255,.22)}
  .so-stars .ic.on{fill:#ffc53d;color:#ffc53d}
  .so-total{display:flex;align-items:center;justify-content:center;gap:10px;margin:2px 0 16px;padding:14px;border-radius:18px;background:var(--card);font-family:var(--disp);font-weight:800;font-size:22px}
  .so-total .ic{color:#ffc53d;fill:#ffc53d}
  .so-total small{font-family:var(--body);font-weight:600;font-size:13px;color:var(--tx3)}
  .so-tile .prog{height:6px;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:2px}
  .so-tile .prog i{display:block;height:100%;background:#ffc53d;border-radius:6px}
  .so-tile .np{justify-content:space-between}
  .so-lv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
  .so-l{position:relative;aspect-ratio:1/1.08;border-radius:18px;background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-family:var(--disp);font-weight:800;font-size:24px}
  .so-l.open{background:var(--c-soft);box-shadow:inset 0 0 0 2px var(--c)}
  .so-l.lock{color:var(--tx3);background:rgba(255,255,255,.03)}
  .so-l .st{display:flex;gap:1px}
  .so-l .st .ic{color:rgba(255,255,255,.18)}
  .so-l .st .ic.on{color:#ffc53d;fill:#ffc53d}
  .so-goal{display:flex;gap:12px;align-items:flex-start;background:var(--card);border-radius:18px;padding:14px 16px;margin-bottom:14px}
  .so-goal .ic{color:var(--c);margin-top:2px}
  .so-goal b{display:block;font-family:var(--disp);font-size:17px}
  .so-goal small{display:block;color:var(--tx2);font-size:14px;margin-top:3px}
  .so-rules{margin-top:18px}
  .so-rules li{color:var(--tx2);font-size:14.5px;margin-bottom:6px}
  .so-big{display:flex;justify-content:center;gap:8px;margin:14px 0 6px}
  .so-big .ic{color:rgba(255,255,255,.15)}
  .so-big .ic.on{color:#ffc53d;fill:#ffc53d;animation:pop .35s both}
  .so-big .ic.on:nth-child(2){animation-delay:.15s}.so-big .ic.on:nth-child(3){animation-delay:.3s}
  .so-hud{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:2px 0 10px}
  .so-hud span{display:flex;align-items:center;gap:6px;padding:6px 11px;border-radius:11px;background:var(--card);font-size:13.5px;font-weight:700;color:var(--tx2);font-variant-numeric:tabular-nums}
  .so-hud span b{color:var(--tx)}
  .so-hud .ic{color:var(--c)}
  .so-hud span.bad{color:#ff7b7f}
  `);

  const star = (on, size) => App.icon('star', size || 14, on ? 'on' : '');
  const prog = (id) => (S.prog[id] = S.prog[id] || { stars: {}, best: {} });
  const starsOf = (g) => Object.values(prog(g.id).stars).reduce((a, b) => a + b, 0);
  const total = () => App.soloGames.reduce((a, g) => a + starsOf(g), 0);
  const maxTotal = () => App.soloGames.reduce((a, g) => a + g.niveaux * 3, 0);
  const unlocked = (g, n) => n === 1 || (prog(g.id).stars[n - 1] || 0) > 0;
  const nextOpen = (g) => { for (let n = 1; n <= g.niveaux; n++) if (!(prog(g.id).stars[n])) return unlocked(g, n) ? n : null; return null; };
  App.soloStars = { total, maxTotal };

  App.plur = (n, w, pl) => `${n} ${Math.abs(n) > 1 ? pl || w + 's' : w}`;
  App.fmtTime = (s) => { s = Math.max(0, Math.round(s)); return s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`; };

  /** Petit chrono qui compte vers le haut, affiché dans host. */
  App.chrono = function (host) {
    const t0 = performance.now(); const gen = App.gen; let stopped = null;
    const paint = () => { if (!host.isConnected || App.gen !== gen) return; host.textContent = App.fmtTime(stopped != null ? stopped : (performance.now() - t0) / 1000).replace(' min ', ':'); if (stopped == null) setTimeout(paint, 500); };
    paint();
    return { get secs() { return stopped != null ? stopped : (performance.now() - t0) / 1000; }, stop() { if (stopped == null) stopped = (performance.now() - t0) / 1000; return stopped; } };
  };

  /** Bandeau d'infos (hud) : [[icone, html, cls]] */
  App.hud = (items) => `<div class="so-hud">${items.map(([ic, html, cls, id]) => `<span class="${cls || ''}"${id ? ` id="${id}"` : ''}>${App.icon(ic, 15)}${html}</span>`).join('')}</div>`;

  App.soloHub = function () {
    App.game = null; App.color = '#ff8a2a';
    const tiles = App.soloGames.map((g) => {
      const st = starsOf(g); const max = g.niveaux * 3; const nx = nextOpen(g);
      return `<button class="tile so-tile" data-act="open" data-arg="${g.id}" style="${App.colorVars(g.couleur)}"><span class="ib">${App.icon(g.icone, 24)}</span><h3>${App.esc(g.nom)}</h3><p>${App.esc(g.resume)}</p><div class="prog"><i style="width:${(100 * st) / max}%"></i></div><span class="np"><span class="so-stars">${star(true, 13)}${st}/${max}</span><span>${nx ? `Niveau ${nx}` : 'Tout fini'}</span></span></button>`;
    }).join('');
    App.screen({ title: 'Jeux solo', sub: 'Pour toi seul, niveau après niveau', back: () => App.home(), body: `<div class="so-total">${App.icon('star', 26)}${total()}<small>étoiles sur ${maxTotal()}</small></div><div class="grid">${tiles}</div><p class="hint center mt">Chaque niveau réussi débloque le suivant. Rejoue-les pour gagner les trois étoiles.</p>` }, {
      open: (id) => App.soloLevels(App.soloGames.find((g) => g.id === id)),
    });
  };

  App.soloLevels = function (g) {
    App.game = null; App.color = g.couleur;
    const P = prog(g.id);
    const cells = Array.from({ length: g.niveaux }, (_, i) => {
      const n = i + 1; const st = P.stars[n] || 0; const open = unlocked(g, n);
      return `<button class="so-l ${open ? (st ? '' : 'open') : 'lock'}" data-act="lv" data-arg="${n}"${open ? '' : ' disabled'}>${open ? n : App.icon('lock', 22)}${open ? `<span class="st">${[1, 2, 3].map((k) => star(k <= st, 13)).join('')}</span>` : ''}</button>`;
    }).join('');
    App.screen({ title: g.nom, sub: `${starsOf(g)} étoiles sur ${g.niveaux * 3}`, color: g.couleur, back: () => App.soloHub(), body: `<div class="so-lv">${cells}</div><div class="sect">Comment jouer</div><ul class="so-rules" style="margin-top:0;padding-left:20px">${g.regles.map((r) => `<li>${App.esc(r)}</li>`).join('')}</ul>`, footer: nextOpen(g) ? App.btn(`Jouer le niveau ${nextOpen(g)}`, 'lv', { cls: 'primary huge wide', icon: 'play', arg: nextOpen(g) }) : '' }, {
      lv: (n) => App.soloIntro(g, +n),
    });
  };

  App.soloIntro = function (g, n) {
    const lv = g.niveau(n); const P = prog(g.id); const best = P.best[n];
    App.screen({ title: `${g.nom} · niveau ${n}`, color: g.couleur, back: () => App.soloLevels(g), center: true, body: `<div class="so-goal">${App.icon('target', 24)}<span><b>${App.esc(lv.but)}</b>${lv.detail ? `<small>${App.esc(lv.detail)}</small>` : ''}</span></div><div class="card"><p class="label">Les étoiles</p>${lv.etoiles.map((t, k) => `<p style="display:flex;align-items:center;gap:8px;margin-top:8px;color:var(--tx2)"><span class="so-stars">${[1, 2, 3].map((x) => star(x <= k + 1, 13)).join('')}</span>${App.esc(t)}</p>`).join('')}${best != null && g.fmt ? `<p class="muted" style="margin-top:12px">Ton meilleur : ${App.esc(g.fmt(best))}</p>` : ''}</div>`, footer: App.btn('C’est parti', 'go', { cls: 'primary huge wide', icon: 'play' }) }, {
      go: () => App.soloPlay(g, n),
    });
  };

  App.soloPlay = async function (g, n) {
    App.game = null; App.color = g.couleur; App.awake(true); App.sfx('start');
    S.played[g.id] = (S.played[g.id] || 0) + 1; App.save();
    const ctx = {
      n, lv: g.niveau(n), color: g.couleur, titre: `${g.nom} · niveau ${n}`,
      back: async () => { const ok = await App.confirm({ title: 'Quitter le niveau ?', text: 'Ta progression dans ce niveau sera perdue.', ok: 'Quitter', danger: true, color: g.couleur }); if (ok) { App.awake(false); App.soloLevels(g); } },
    };
    let r;
    try { r = await g.jouer(n, ctx); } catch (e) { console.error(e); App.toast('Petit souci, retour aux niveaux.'); return App.soloLevels(g); }
    if (r) App.soloEnd(g, n, r);
  };

  App.soloEnd = function (g, n, r) {
    App.awake(false);
    const P = prog(g.id); const old = P.stars[n] || 0; const stars = r.ok ? Math.max(1, Math.min(3, r.stars || 1)) : 0;
    let rec = false;
    if (r.ok) {
      if (stars > old) P.stars[n] = stars;
      if (r.valeur != null) { const b = P.best[n]; if (b == null || (g.mieux === 'plus' ? r.valeur > b : r.valeur < b)) { P.best[n] = r.valeur; rec = b != null; } }
      App.save();
    }
    App.sfx(r.ok ? 'win' : 'end'); App.vibe(r.ok ? [30, 40, 60] : [80, 60, 160]);
    const has = n < g.niveaux; const unlockedNow = r.ok && !old && has;
    App.screen({
      title: `${g.nom} · niveau ${n}`, color: g.couleur, back: () => App.soloLevels(g), backIcon: 'x', center: true,
      body: `<div class="center pop"><div class="so-big">${[1, 2, 3].map((k) => App.icon('star', 50, k <= stars ? 'on' : '')).join('')}</div><h1 style="margin-top:8px">${r.ok ? (stars === 3 ? 'Parfait !' : 'Niveau réussi') : App.esc(r.titre || 'Raté')}</h1>${r.detail ? `<p class="muted mt">${App.esc(r.detail)}</p>` : ''}${rec ? `<p class="solo-new mt">Nouveau record sur ce niveau</p>` : ''}${unlockedNow ? `<p class="mt" style="color:var(--c);font-weight:700">Niveau ${n + 1} débloqué</p>` : ''}${r.ok && stars < 3 && r.conseil ? `<p class="hint mt">${App.esc(r.conseil)}</p>` : ''}</div>`,
      footer: `${App.btn('Niveaux', 'lv', { cls: 'ghost', icon: 'layout-grid' })}${App.btn('Rejouer', 'again', { cls: r.ok && has ? 'ghost' : 'primary', icon: 'rotate-ccw' })}${r.ok && has ? App.btn('Suivant', 'next', { cls: 'primary', icon: 'arrow-right' }) : ''}`,
    }, {
      lv: () => App.soloLevels(g),
      again: () => App.soloPlay(g, n),
      next: () => App.soloIntro(g, n + 1),
    });
  };
})();
