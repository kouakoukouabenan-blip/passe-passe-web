/* Loup-garou — l’appli fait le meneur, la nuit comme le jour. */
(function () {
  const C = '#7c6cf0';
  const STOP = { stop: true };

  const ROLES = {
    loup: { nom: 'Loup-garou', icon: 'paw-print', desc: 'Chaque nuit, avec les autres loups, tu choisis une victime. Le jour, fais-toi passer pour un simple villageois.' },
    villageois: { nom: 'Villageois', icon: 'house', desc: 'Pas de pouvoir, mais ta voix compte. Démasque les loups et vote contre eux.' },
    voyante: { nom: 'Voyante', icon: 'eye', desc: 'Chaque nuit, tu découvres en secret le rôle d’un joueur de ton choix.' },
    sorciere: { nom: 'Sorcière', icon: 'flask-conical', desc: 'Deux potions, une fois chacune : la potion de vie sauve la victime des loups, la potion de mort élimine qui tu veux.' },
    chasseur: { nom: 'Chasseur', icon: 'crosshair', desc: 'Si tu meurs, tu tires une dernière fois et tu emportes quelqu’un avec toi.' },
    salvateur: { nom: 'Salvateur', icon: 'shield', desc: 'Chaque nuit, tu protèges un joueur contre les loups. Jamais le même deux nuits de suite.' },
  };
  const CALL = {
    salvateur: { wake: 'Salvateur, réveille-toi. Choisis quelqu’un à protéger cette nuit.', sleep: 'Le salvateur se rendort.', btn: 'C’est moi' },
    voyante: { wake: 'Voyante, réveille-toi. Choisis un joueur dont tu veux connaître le rôle.', sleep: 'La voyante se rendort.', btn: 'C’est moi' },
    loup: { wake: 'Loups-garous, réveillez-vous. Mettez-vous d’accord sur une victime.', sleep: 'Les loups-garous se rendorment.', btn: 'C’est nous' },
    sorciere: { wake: 'Sorcière, réveille-toi. Voici la victime des loups.', sleep: 'La sorcière se rendort.', btn: 'C’est moi' },
  };
  const ORDER = 'salvateur voyante loup sorciere'.split(' ');
  const yn = (def) => ({ def, values: [{ v: true, label: 'Oui' }, { v: false, label: 'Non' }] });

  App.css(`
  .loupgarou-night{background:#0b0912}
  .loupgarou-night .rbtn{background:rgba(255,255,255,.04);color:var(--tx3)}
  .loupgarou-night .btn.primary{background:#2a2440;color:#d9d3f5}
  .loupgarou-day{background:radial-gradient(120% 60% at 50% 0%,rgba(255,196,92,.13),transparent 70%),var(--bg)}
  .loupgarou-sky{width:112px;height:112px;border-radius:50%;display:grid;place-items:center;margin:0 auto 22px}
  .loupgarou-night .loupgarou-sky{background:rgba(124,108,240,.10);color:#9d90f5}
  .loupgarou-day .loupgarou-sky{background:rgba(255,196,92,.14);color:#ffc45c}
  .loupgarou-txt{font-family:var(--disp);font-weight:700;font-size:27px;line-height:1.2;text-align:center}
  .loupgarou-night .loupgarou-txt{color:#cfc8ee}
  .loupgarou-sub{text-align:center;color:var(--tx3);margin-top:12px;font-size:15px}
  .loupgarou-role{display:flex;flex-direction:column;align-items:center;gap:10px}
  .loupgarou-role .ri{width:84px;height:84px;border-radius:26px;background:var(--c-soft);color:var(--c);display:grid;place-items:center}
  .loupgarou-role.wolf .ri{background:rgba(239,77,86,.16);color:#ff6b73}
  .loupgarou-role p.muted{max-width:290px}
  .loupgarou-pack{margin-top:4px;font-size:14px;color:#ff8b92;font-weight:600}
  .loupgarou-dead{text-align:center}
  .loupgarou-dead .av,.loupgarou-mid .av{margin:0 auto}
  .loupgarou-dead .rl{display:inline-flex;align-items:center;gap:8px;margin-top:6px;font-family:var(--disp);font-weight:800;font-size:30px;color:var(--c)}
  .loupgarou-dead .rl.wolf{color:#ff6b73}
  .loupgarou-alive{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
  .loupgarou-alive span.p{display:inline-flex;align-items:center;gap:7px;background:var(--card);border-radius:12px;padding:5px 11px 5px 5px;font-size:14.5px;font-weight:600}
  .loupgarou-alive span.p .av{width:28px;height:28px;font-size:12px}
  .loupgarou-end .score .ic{color:var(--c)}
  .loupgarou-end .score.wolf .ic{color:#ff6b73}
  .loupgarou-end .score.out{opacity:.55}
  .loupgarou-pot{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:16px;padding:12px 14px;margin-top:10px;color:var(--tx2);font-size:14.5px}
  .loupgarou-pot .ic{color:var(--c)}
  `);

  App.register({
    id: 'loupgarou', nom: 'Loup-garou', couleur: C, icone: 'moon', cats: ['bluff'],
    resume: 'Les loups rôdent. L’appli mène la partie.',
    accroche: 'Des loups-garous se cachent parmi les villageois. La nuit ils attaquent, le jour le village vote. L’appli fait le meneur à voix haute.',
    joueurs: [6, 18], duree: '20 à 45 min',
    regles: [
      'Chacun découvre son rôle en secret, puis le téléphone est posé au milieu.',
      'La nuit, tout le monde ferme les yeux. L’appli réveille chaque rôle, qui prend le téléphone et agit en silence.',
      'Le jour, on découvre les victimes, on débat, puis le village vote pour éliminer un suspect.',
      'Le village gagne quand tous les loups sont morts. Les loups gagnent quand ils sont aussi nombreux que les autres.',
      'Les joueurs éliminés se taisent jusqu’à la fin.',
    ],
    options: [
      { id: 'loups', label: 'Loups-garous', def: 'auto', values: [{ v: 'auto', label: 'Auto' }, { v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }], hint: 'Auto : environ un loup pour quatre joueurs.' },
      Object.assign({ id: 'voyante', label: 'Voyante' }, yn(true)),
      Object.assign({ id: 'sorciere', label: 'Sorcière' }, yn(true)),
      Object.assign({ id: 'chasseur', label: 'Chasseur' }, yn(true)),
      Object.assign({ id: 'salvateur', label: 'Salvateur' }, yn(false)),
      { id: 'debat', label: 'Débat', def: 180, values: [{ v: 180, label: '3 min' }, { v: 300, label: '5 min' }, { v: 0, label: 'Sans minuteur' }] },
    ],
    run,
  });

  async function run(ctx) {
    try { await game(ctx); } catch (e) { if (e !== STOP) throw e; }
  }

  async function game(ctx) {
    const P = ctx.players; const n = P.length; const o = ctx.opts;
    const chk = () => { if (App.game !== ctx.game || App.conf !== ctx.conf) throw STOP; };
    const W = async (ms) => { await App.wait(ms); chk(); };
    const speak = async (t, min) => { if (!App.S.settings.voice) App.sfx('bell'); await Promise.all([App.say(t), App.wait(min == null ? 1500 + t.length * 35 : min)]); chk(); };

    // ---------- distribution ----------
    let nl = o.loups === 'auto' ? Math.max(1, Math.round(n / 4.5)) : o.loups;
    nl = Math.min(nl, Math.floor((n - 1) / 2));
    const specials = 'voyante sorciere chasseur salvateur'.split(' ').filter((r) => o[r]).slice(0, n - nl);
    const deck = Array(nl).fill('loup').concat(specials);
    while (deck.length < n) deck.push('villageois');
    const mixed = App.shuffle(deck);
    const role = {}; P.forEach((p, i) => (role[p] = mixed[i]));
    const inGame = new Set(mixed);
    const dead = new Set();
    const alive = () => P.filter((p) => !dead.has(p));
    const wolves = () => alive().filter((p) => role[p] === 'loup');
    const roleAlive = (r) => alive().some((p) => role[p] === r);
    const holder = (r) => P.find((p) => role[p] === r);
    let lifeP = true, deathP = true, lastProt = null;

    for (const p of P) {
      const r = role[p]; const R = ROLES[r];
      const pack = r === 'loup' ? P.filter((x) => x !== p && role[x] === 'loup') : null;
      const html = `<div class="loupgarou-role ${r === 'loup' ? 'wolf' : ''}"><span class="label">Ton rôle</span><div class="ri">${App.icon(R.icon, 42)}</div><div class="big">${App.esc(R.nom)}</div><p class="muted">${App.esc(R.desc)}</p>${pack ? `<p class="loupgarou-pack">${pack.length ? `Ta meute : ${pack.map(App.esc).join(', ')}` : 'Tu es le seul loup.'}</p>` : ''}</div>`;
      await App.reveal(p, html, { color: C, title: p, done: 'C’est vu, je cache' });
    }

    await screenP({ cls: 'loupgarou-night', center: true, title: 'Avant la nuit', body: sky(App.icon('moon', 52)) + `<p class="loupgarou-txt">Tout le monde connaît son rôle.</p><p class="loupgarou-sub">Posez le téléphone au milieu, écran visible. Montez le son : l’appli mène la partie.</p>`, footer: App.btn('La nuit tombe', 'ok', { cls: 'primary huge wide', icon: 'moon' }) });

    // ---------- boucle nuit / jour ----------
    let night = 0; let winner = null;
    while (!winner) {
      night++;
      const howl = App.hasSound('loup') && App.S.settings.sound;
      App.sfx(howl ? 'loup' : 'night');
      nightScr(`Nuit ${night}`, 'Le village s’endort. Tout le monde ferme les yeux.');
      if (howl) await W(2600);
      await speak('La nuit tombe sur le village. Tout le monde ferme les yeux.', 2600);
      await W(1500);
      let prot = null, victim = null, saved = false, poison = null;
      for (const r of ORDER) {
        if (!inGame.has(r)) continue;
        const c = CALL[r];
        const live = r === 'loup' ? true : roleAlive(r);
        const t0 = Date.now();
        const pressed = nightScr(`Nuit ${night}`, c.wake, c.btn);
        speak(c.wake, 0).catch(() => {});
        if (live) {
          await pressed; chk();
          if (r === 'salvateur') { prot = await App.pickPlayer({ color: C, title: 'Qui protèges-tu ?', sub: lastProt ? 'Pas la même personne que la nuit dernière' : 'Tu peux te protéger toi-même', players: alive(), disabled: lastProt ? [lastProt] : [] }); lastProt = prot; }
          if (r === 'loup') victim = await App.pickPlayer({ color: C, title: 'Votre victime', sub: 'Mettez-vous d’accord en silence', players: alive().filter((p) => role[p] !== 'loup') });
          if (r === 'voyante') {
            const me = holder('voyante');
            const t = await App.pickPlayer({ color: C, title: 'Qui veux-tu sonder ?', sub: 'Son rôle s’affichera en secret', players: alive().filter((p) => p !== me) });
            const R = ROLES[role[t]];
            await App.reveal(null, `<div class="loupgarou-role ${role[t] === 'loup' ? 'wolf' : ''}">${App.avatar(t, 56)}<p class="mid">${App.esc(t)}</p><div class="ri">${App.icon(R.icon, 40)}</div><div class="big">${App.esc(R.nom)}</div></div>`, { color: C, title: 'Voyante', done: 'J’ai vu' });
          }
          if (r === 'sorciere') {
            const me = holder('sorciere');
            if (lifeP) {
              saved = await choiceP({ title: 'Potion de vie', body: `<div class="center loupgarou-mid">${App.avatar(victim, 72)}<p class="label mt">Victime des loups</p><p class="big">${App.esc(victim)}</p><div class="loupgarou-pot">${App.icon('flask-conical', 22)}<span>Tu peux la sauver avec ta potion de vie. Une seule fois dans la partie.</span></div></div>`, no: 'Ne rien faire', yes: 'Sauver', icon: 'heart' });
              if (saved) lifeP = false;
            } else {
              await screenP({ title: 'Potion de vie', center: true, body: `<div class="center loupgarou-mid">${App.avatar(victim, 72)}<p class="label mt">Victime des loups</p><p class="big">${App.esc(victim)}</p><div class="loupgarou-pot">${App.icon('flask-conical', 22)}<span>Ta potion de vie est déjà utilisée.</span></div></div>`, footer: App.btn('Continuer', 'ok', { cls: 'primary huge wide' }) });
            }
            if (deathP) {
              const yes = await choiceP({ title: 'Potion de mort', body: `<div class="center"><div class="loupgarou-sky" style="background:var(--c-soft);color:var(--c)">${App.icon('skull', 50)}</div><p class="mid">Veux-tu empoisonner quelqu’un cette nuit ?</p><p class="muted mt">Une seule fois dans la partie.</p></div>`, no: 'Non', yes: 'Empoisonner', icon: 'skull' });
              if (yes) {
                poison = await new Promise((res) => App.choose({ color: C, title: 'Qui empoisonnes-tu ?', items: alive().filter((p) => p !== me).map((p) => ({ v: p, label: p, avatar: p })), footer: App.btn('Finalement, personne', 'none', { cls: 'ghost wide' }), actions: { none: () => res(null) } }).then(res));
                if (poison) deathP = false;
              }
            } else {
              await screenP({ title: 'Potion de mort', center: true, body: `<div class="center"><p class="mid">Ta potion de mort est déjà utilisée.</p></div>`, footer: App.btn('Continuer', 'ok', { cls: 'primary huge wide' }) });
            }
          }
          await nightScr(`Nuit ${night}`, 'C’est noté. Repose le téléphone au milieu et ferme les yeux.', 'C’est fait');
          chk();
        } else {
          await W(Math.max(0, App.rand(6000, 9000) - (Date.now() - t0)));
        }
        nightScr(`Nuit ${night}`, c.sleep);
        await speak(c.sleep, 2200);
        await W(App.rand(600, 1400));
      }

      // ---------- résolution ----------
      const deaths = [];
      if (victim && victim !== prot && !saved) deaths.push(victim);
      if (poison && !deaths.includes(poison)) deaths.push(poison);

      App.sfx('day');
      dayScr(`Jour ${night}`, App.icon('sun', 52), '<p class="loupgarou-txt">Le village se réveille.</p>');
      await speak('Le jour se lève. Le village se réveille. Tout le monde ouvre les yeux.', 2400);

      if (!deaths.length) {
        const pr = dayScr(`Jour ${night}`, App.icon('sunrise', 52), `<p class="loupgarou-txt">Personne n’est mort cette nuit.</p><p class="loupgarou-sub">Le village a eu de la chance.</p>`, 'Continuer');
        speak('Bonne nouvelle : personne n’est mort cette nuit.', 0).catch(() => {});
        await pr; chk();
      }
      for (const d of deaths) {
        await announce(d, `Cette nuit, le village a perdu ${d}.`);
      }
      for (const d of deaths) if (role[d] === 'chasseur') await hunter(d);
      winner = check();
      if (winner) break;

      // ---------- débat ----------
      const deb = new Promise((res) => {
        const al = alive();
        const el = App.screen({ color: C, cls: 'loupgarou-day', title: `Jour ${night} · débat`, sub: `${al.length} joueurs en vie`, body: `<div class="center">${o.debat ? '<div id="tm" class="mb"></div>' : sky(App.icon('megaphone', 52))}<p class="loupgarou-txt" style="font-size:23px">Qui est loup-garou ?</p><p class="loupgarou-sub" style="margin-bottom:18px">Débattez, accusez, défendez-vous.</p></div><div class="loupgarou-alive">${al.map((p) => `<span class="p">${App.avatar(p)}${App.esc(p)}</span>`).join('')}</div>`, footer: App.btn('Passer au vote', 'ok', { cls: 'primary huge wide', icon: 'vote' }) }, { ok: res });
        if (o.debat) App.timer(el.q('#tm'), o.debat, { small: false, warn: 10 });
      });
      speak('Débattez. Qui, parmi vous, est loup-garou ?', 0).catch(() => {});
      await deb; chk();

      // ---------- vote ----------
      const out = await App.choose({ color: C, title: 'Le vote du village', sub: 'Mettez-vous d’accord, puis touchez le joueur', items: alive().map((p) => ({ v: p, label: p, avatar: p })).concat([{ v: '', label: 'Personne', sub: 'Pas d’élimination aujourd’hui', icon: 'ban' }]) });
      if (!out) {
        const pr = dayScr(`Jour ${night}`, App.icon('scale', 52), `<p class="loupgarou-txt">Le village n’élimine personne aujourd’hui.</p>`, 'La nuit tombe');
        speak('Le village n’élimine personne aujourd’hui.', 0).catch(() => {});
        await pr; chk();
      } else {
        await announce(out, `Le village a éliminé ${out}.`);
        if (role[out] === 'chasseur') await hunter(out);
        winner = check();
      }
    }

    // ---------- fin ----------
    App.hush();
    const wolfWin = winner === 'loups';
    const msg = wolfWin ? 'Les loups-garous ont dévoré le village.' : 'Tous les loups-garous ont été éliminés.';
    App.say((wolfWin ? 'Les loups-garous gagnent ! ' : 'Le village gagne ! ') + msg);
    const rows = P.slice().sort((a, b) => (wolfWin ? (role[b] === 'loup') - (role[a] === 'loup') : (role[a] === 'loup') - (role[b] === 'loup'))).map((p) => { const R = ROLES[role[p]]; return `<div class="score ${role[p] === 'loup' ? 'wolf' : ''} ${dead.has(p) ? 'out' : ''}">${App.avatar(p)}<span class="nm">${App.esc(p)}<small>${App.esc(R.nom)} · ${dead.has(p) ? 'hors jeu' : 'en vie'}</small></span>${App.icon(R.icon, 22)}</div>`; }).join('');
    App.results({ noRank: true, icon: wolfWin ? 'moon' : 'sun', title: wolfWin ? 'Les loups gagnent !' : 'Le village gagne !', sub: msg, html: `<div class="loupgarou-end"><div class="sect">Les rôles</div><div class="list">${rows}</div></div>`, scores: [] });

    // ---------- aides ----------
    function check() {
      const w = wolves().length; const others = alive().length - w;
      if (!w) return 'village';
      if (w >= others) return 'loups';
      return null;
    }
    async function announce(p, line) {
      dead.add(p);
      const R = ROLES[role[p]];
      App.sfx('boom'); App.vibe([60, 40, 120]);
      const pr = screenP({ cls: 'loupgarou-day', title: `Jour ${night}`, center: true, body: `<div class="loupgarou-dead pop">${App.avatar(p, 88)}<p class="mid mt">${App.esc(line)}</p><p class="muted mt">Son rôle</p><div class="rl ${role[p] === 'loup' ? 'wolf' : ''}">${App.icon(R.icon, 28)}<span>${App.esc(R.nom)}</span></div></div>`, footer: App.btn('Continuer', 'ok', { cls: 'primary huge wide' }) });
      speak(`${line} Son rôle : ${R.nom}.`, 0).catch(() => {});
      await pr; chk();
    }
    async function hunter(h) {
      if (!alive().length) return;
      const pr = dayScr(`Jour ${night}`, App.icon('crosshair', 52), `<p class="loupgarou-txt">${App.esc(h)} était le chasseur.</p><p class="loupgarou-sub">Avant de partir, le chasseur emporte quelqu’un avec lui.</p>`, 'Choisir sa cible');
      speak(`${h} était le chasseur. Avant de partir, le chasseur tire une dernière fois.`, 0).catch(() => {});
      await pr; chk();
      const t = await App.pickPlayer({ color: C, title: 'Le dernier tir', sub: `${h} choisit qui emporter`, players: alive() });
      await announce(t, `Le chasseur a emporté ${t}.`);
    }
    function sky(ic) { return `<div class="loupgarou-sky">${ic}</div>`; }
    function screenP(op) { return new Promise((res) => App.screen(Object.assign({ color: C }, op), { ok: () => res() })); }
    function nightScr(title, text, btn) {
      return new Promise((res) => App.screen({ color: C, cls: 'loupgarou-night', title, center: true, body: sky(App.icon('moon', 52)) + `<p class="loupgarou-txt">${App.esc(text)}</p>`, footer: btn ? App.btn(btn, 'ok', { cls: 'primary huge wide' }) : '' }, { ok: () => res() }));
    }
    function dayScr(title, ic, html, btn) {
      return new Promise((res) => App.screen({ color: C, cls: 'loupgarou-day', title, center: true, body: sky(ic) + html, footer: btn ? App.btn(btn, 'ok', { cls: 'primary huge wide' }) : '' }, { ok: () => res() }));
    }
    function choiceP(op) {
      return new Promise((res) => App.screen({ color: C, title: op.title, center: true, body: op.body, footer: App.btn(op.no, 'no', { cls: 'ghost' }) + App.btn(op.yes, 'yes', { cls: 'primary', icon: op.icon }) }, { no: () => res(false), yes: () => res(true) }));
    }
  }
})();
