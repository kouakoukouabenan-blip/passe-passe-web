/* Passe-passe — noyau commun à tous les jeux.
   Auteur : Donatien Kouabenan — ATIKAN */
(function () {
  'use strict';
  const LS = 'passepasse.v1';
  const App = (window.App = {});
  window.DATA = window.DATA || {};
  const ICONS = window.ICONS || {};

  /* ======================= état ======================= */
  function fresh() {
    return { v: 1, players: [], settings: { sound: true, vibe: true, voice: true }, teamNames: ['Les Éléphants', 'Les Lions'], decks: {}, last: {}, played: {}, records: {} };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(LS)); } catch (e) { S = null; }
  if (!S || S.v !== 1) S = fresh();
  S.settings = Object.assign(fresh().settings, S.settings || {});
  S.records = S.records || {};
  App.S = S;
  App.native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  App.save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };

  /* ======================= outils ======================= */
  App.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  App.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  App.pick = (a) => a[Math.floor(Math.random() * a.length)];
  App.sample = (a, n) => App.shuffle(a).slice(0, n);
  App.rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  App.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Petit moment de suspense avant une révélation (roulement de tambour)
  App.suspense = (o) => new Promise((res) => {
    o = Object.assign({ icon: 'drum' }, o);
    const on = S.settings.sound && App.hasSound && App.hasSound('roll');
    App.screen({ color: o.color, title: o.title || '', center: true, back: false, body: `<div class="center suspense"><div class="suspense-ic">${App.icon(o.icon, 64)}</div><p class="mid mt">${App.esc(o.text || 'Et c’est…')}</p></div>` });
    if (on) App.sfx('roll');
    setTimeout(res, on ? 2600 : 900);
  });
  /* Tire dans une liste sans répéter avant d'avoir tout vu (mémorisé entre les parties). */
  App.draw = function (key, arr) {
    if (!arr || !arr.length) return undefined;
    let used = (S.decks[key] || []).filter((i) => i < arr.length);
    if (used.length >= arr.length) used = [];
    const set = new Set(used);
    const free = [];
    for (let i = 0; i < arr.length; i++) if (!set.has(i)) free.push(i);
    const i = App.pick(free);
    used.push(i);
    S.decks[key] = used;
    App.save();
    return arr[i];
  };
  App.drawN = (key, arr, n) => { const out = []; const seen = new Set(); let guard = 0; while (out.length < Math.min(n, arr.length) && guard++ < n * 20) { const x = App.draw(key, arr); const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(x); } } return out; };
  App.fill = (txt, players, exclude) => String(txt).replace(/\{joueur\}/g, () => { const c = (players || []).filter((p) => p !== exclude); return c.length ? App.pick(c) : 'quelqu’un'; });

  /* ======================= icônes / avatars ======================= */
  App.icon = (name, size, cls) => {
    size = size || 22;
    const inner = ICONS[name] || ICONS['circle-help'] || '';
    return `<svg class="ic ${cls || ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  };
  const AVC = ['#ff8a2a', '#2ec27e', '#5b9dff', '#f25f8a', '#ffd23f', '#a98bff', '#4cc3d9', '#ff6a3d', '#8fcf4a', '#e7a35a'];
  App.avColor = (name) => { let h = 0; for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return AVC[h % AVC.length]; };
  App.initials = (name) => { const p = String(name).trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); };
  App.avatar = (name, size) => `<span class="av" style="background:${App.avColor(name)};${size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px` : ''}">${App.esc(App.initials(name))}</span>`;
  function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  App.colorVars = (hex) => { const [r, g, b] = hexRgb(hex || '#ff8a2a'); const soft = `rgb(${Math.round(35 + (r - 35) * 0.17)},${Math.round(28 + (g - 28) * 0.17)},${Math.round(46 + (b - 46) * 0.17)})`; const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255; return `--c:${hex};--soft:${soft};--c-soft:rgba(${r},${g},${b},.16);--c-ink:${lum > 0.55 ? '#1a1206' : '#fff'}`; };

  /* ======================= sons ======================= */
  let ctx = null;
  function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function tone(freq, dur, type, vol, when, slideTo) {
    const c = ac(); if (!c) return; const t = c.currentTime + (when || 0);
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, when) {
    const c = ac(); if (!c) return; const t = c.currentTime + (when || 0);
    const len = Math.floor(c.sampleRate * dur); const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq || 1200, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
    const g = c.createGain(); g.gain.value = vol || 0.6; s.connect(f).connect(g).connect(c.destination); s.start(t);
  }
  const SFX = {
    tick: () => tone(1500, 0.03, 'square', 0.06),
    tock: () => tone(950, 0.04, 'square', 0.07),
    tap: () => tone(620, 0.05, 'triangle', 0.12),
    good: () => { tone(660, 0.12, 'triangle', 0.22); tone(990, 0.18, 'triangle', 0.22, 0.09); },
    bad: () => { tone(180, 0.28, 'sawtooth', 0.12); tone(140, 0.3, 'sawtooth', 0.1, 0.05); },
    skip: () => tone(420, 0.12, 'triangle', 0.14, 0, 300),
    start: () => { tone(520, 0.1, 'triangle', 0.2); tone(780, 0.1, 'triangle', 0.2, 0.1); tone(1040, 0.22, 'triangle', 0.22, 0.2); },
    end: () => { [0, 0.18, 0.36].forEach((w, i) => tone(880 - i * 110, 0.35, 'sine', 0.25, w)); },
    boom: () => { noise(1.3, 0.9, 1800); tone(90, 0.8, 'sine', 0.5, 0, 35); },
    bell: () => { tone(1318, 0.9, 'sine', 0.18); tone(1975, 0.6, 'sine', 0.08); },
    pop: () => tone(300, 0.08, 'sine', 0.25, 0, 900),
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.11)); },
    night: () => { tone(330, 1.2, 'sine', 0.16, 0, 220); tone(247, 1.4, 'sine', 0.12, 0.2, 165); },
    day: () => { tone(392, 0.4, 'triangle', 0.16); tone(523, 0.4, 'triangle', 0.16, 0.18); tone(659, 0.7, 'triangle', 0.18, 0.36); },
  };
  // Bruitages enregistrés (www/sounds) : chargés au premier toucher ; sinon, sons synthétisés ci-dessus.
  const FILES = { tick: 0.5, tap: 0.35, good: 0.8, bad: 0.8, skip: 0.9, start: 0.8, end: 0.8, boom: 0.9, bell: 0.8, win: 0.85, day: 0.8, roll: 0.8, loup: 0.85, bip: 0.45, bombe: 0.55 };
  const ALIAS = { tock: ['tick', 0.82] };
  const BUF = {}; let loading = false;
  function loadSounds() {
    const c = ac(); if (!c || loading) return; loading = true;
    Object.keys(FILES).forEach((n) => {
      fetch(`sounds/${n}.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then((a) => new Promise((ok, ko) => c.decodeAudioData(a, ok, ko)))
        .then((b) => { BUF[n] = b; }).catch(() => {});
    });
  }
  function play(n, rate, loop) {
    const c = ac(); const b = BUF[n]; if (!c || !b) return null;
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1;
    if (loop) { s.loop = true; s.loopStart = 0.03; s.loopEnd = Math.max(0.1, b.duration - 0.03); }
    const g = c.createGain(); g.gain.value = FILES[n] || 0.8; s.connect(g).connect(c.destination); s.start(); return { s, g };
  }
  App.sfx = (name) => {
    if (!S.settings.sound) return;
    if (!loading) loadSounds();
    try {
      const al = ALIAS[name];
      if (play(al ? al[0] : name, al ? al[1] : 1)) return;
      SFX[name] && SFX[name]();
    } catch (e) {}
  };
  App.hasSound = (name) => !!BUF[name];
  // Son en boucle (tic-tac de la bombe) : renvoie { rate(x), stop() }
  App.sfxLoop = (name) => {
    const nop = { rate() {}, stop() {} };
    if (!S.settings.sound) return nop;
    try {
      const h = play(name, 1, true); if (!h) return nop;
      return { rate(x) { try { h.s.playbackRate.value = x; } catch (e) {} }, stop() { try { const c = ac(); h.g.gain.setTargetAtTime(0, c.currentTime, 0.03); h.s.stop(c.currentTime + 0.2); } catch (e) {} } };
    } catch (e) { return nop; }
  };
  App.vibe = (p) => { if (!S.settings.vibe) return; try { navigator.vibrate && navigator.vibrate(p || 30); } catch (e) {} };
  document.addEventListener('pointerdown', () => { if (S.settings.sound) { ac(); loadSounds(); } }, { once: true });

  /* ======================= voix (meneur) ======================= */
  App.say = function (text) {
    if (!S.settings.voice) return Promise.resolve(false);
    const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech;
    if (P) return P.speak({ text, lang: 'fr-FR', rate: 0.95, pitch: 1, volume: 1, category: 'playback' }).then(() => true).catch(() => false);
    if (!('speechSynthesis' in window)) return Promise.resolve(false);
    return new Promise((res) => {
      try {
        const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 0.95;
        const v = speechSynthesis.getVoices().find((x) => /^fr/i.test(x.lang)); if (v) u.voice = v;
        let done = false; const fin = (ok) => { if (!done) { done = true; res(ok); } };
        u.onend = () => fin(true); u.onerror = () => fin(false);
        speechSynthesis.cancel(); speechSynthesis.speak(u);
        setTimeout(() => fin(true), 1500 + text.length * 90);
      } catch (e) { res(false); }
    });
  };
  App.hush = () => { try { const P = window.Capacitor?.Plugins?.TextToSpeech; if (P) P.stop(); else if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {} };

  /* ======================= écran allumé ======================= */
  let wl = null;
  App.awake = async (on) => {
    const K = window.Capacitor?.Plugins?.KeepAwake;
    try { if (K) { on ? await K.keepAwake() : await K.allowSleep(); return; } } catch (e) {}
    try { if (on && navigator.wakeLock && !wl) wl = await navigator.wakeLock.request('screen'); if (!on && wl) { wl.release(); wl = null; } } catch (e) {}
  };

  /* ======================= écrans ======================= */
  const root = () => document.getElementById('app');
  App.backHandler = null;
  App.gen = 0; // change à chaque nouvel écran : sert à annuler les minuteurs d'un écran quitté
  /**
   * Affiche un écran.
   * opts : { title, sub, color, back (true | fonction | false), right (html), body (html), footer (html), cls, center, handoff }
   * actions : { nomAction: (arg, element, event) => {} } — déclenchées par les éléments [data-act="nomAction" data-arg="..."]
   */
  App.screen = function (opts, actions) {
    opts = opts || {}; actions = actions || {};
    App.gen++;
    const el = document.createElement('div');
    el.className = 'scr ' + (opts.cls || '');
    el.setAttribute('style', App.colorVars(opts.color || App.color || '#ff8a2a'));
    const backBtn = opts.back === false ? '' : `<button class="rbtn" data-act="__back" aria-label="Retour">${App.icon(opts.backIcon || 'arrow-left', 22)}</button>`;
    const head = opts.noBar ? '' : `<header class="bar">${backBtn}<div class="tt">${opts.title ? `<h2>${App.esc(opts.title)}</h2>` : ''}${opts.sub ? `<small>${App.esc(opts.sub)}</small>` : ''}</div>${opts.right || ''}</header>`;
    el.innerHTML = `${head}<main class="body ${opts.center ? 'center' : ''}">${opts.body || ''}</main><footer class="foot">${opts.footer || ''}</footer>${opts.noBar && opts.back !== false && App.game && !App.native ? `<button class="fab-x" data-act="__back" aria-label="Quitter">${App.icon('x', 20)}</button>` : ''}`;
    const backFn = typeof opts.back === 'function' ? opts.back : opts.back === false ? null : () => App.quitGame();
    App.backHandler = backFn;
    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]');
      if (!t || !el.contains(t) || t.disabled) return;
      const a = t.dataset.act;
      if (a === '__back') { if (backFn) backFn(); return; }
      if (actions[a]) actions[a](t.dataset.arg, t, e);
    });
    const r = root(); r.innerHTML = ''; r.appendChild(el);
    el.q = (s) => el.querySelector(s); el.qa = (s) => Array.from(el.querySelectorAll(s));
    el.gen = App.gen;
    el.alive = () => el.gen === App.gen && el.isConnected;
    el.qa('.secret.tap').forEach((sc) => sc.addEventListener('click', () => { sc.classList.toggle('shown'); App.vibe(12); }));
    return el;
  };

  /* ======================= briques HTML ======================= */
  App.btn = (label, act, o) => { o = o || {}; return `<button class="btn ${o.cls || ''}" data-act="${act}"${o.arg != null ? ` data-arg="${App.esc(o.arg)}"` : ''}${o.disabled ? ' disabled' : ''}${o.id ? ` id="${o.id}"` : ''}>${o.icon ? App.icon(o.icon, 21) : ''}${label ? `<span>${App.esc(label)}</span>` : ''}</button>`; };

  /* ======================= feuilles et dialogues ======================= */
  App.confirm = function (o) {
    o = o || {};
    return new Promise((res) => {
      const bg = document.createElement('div'); bg.className = 'sheet-bg';
      bg.innerHTML = `<div class="sheet"><h3>${App.esc(o.title || 'Tu es sûr ?')}</h3>${o.text ? `<p>${App.esc(o.text)}</p>` : '<div class="gap"></div>'}<div class="row"><button class="btn ghost" data-v="0">${App.esc(o.cancel || 'Annuler')}</button><button class="btn ${o.danger ? 'bad' : 'primary'}" data-v="1" style="${App.colorVars(o.color || App.color || '#ff8a2a')}">${App.esc(o.ok || 'Oui')}</button></div></div>`;
      const prev = App.backHandler;
      const close = (v) => { bg.remove(); App.backHandler = prev; res(v); };
      App.backHandler = () => close(false);
      bg.addEventListener('click', (e) => { if (e.target === bg) return close(false); const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v === '1'); });
      document.body.appendChild(bg);
    });
  };
  App.toast = function (msg, ms) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2000);
  };

  /* ======================= flux réutilisables ======================= */
  /** Écran « Passe le téléphone à … ». Résout quand le bon joueur appuie. */
  App.pass = function (name, o) {
    o = o || {};
    return new Promise((res) => {
      App.sfx('pop');
      App.screen({ cls: 'handoff', color: o.color, back: o.back, title: '', body: `${App.avatar(name)}<p class="msg">${App.esc(o.msg || 'Passe le téléphone à')}</p><div class="who">${App.esc(name)}</div>${o.note ? `<p class="msg" style="margin-top:6px">${App.esc(o.note)}</p>` : ''}`, footer: App.btn(o.label || `C’est moi, ${name}`, 'ok', { cls: 'huge wide' }) }, { ok: () => res() });
    });
  };
  /** Passe le téléphone, puis montre un secret caché derrière un volet. html = contenu secret. */
  App.reveal = async function (name, html, o) {
    o = o || {};
    if (name) await App.pass(name, o);
    return new Promise((res) => {
      const el = App.screen({ color: o.color, back: o.back, title: o.title || (name ? name : ''), sub: o.sub || 'Ne montre l’écran à personne', body: `<div class="secret" id="sec">${html}<div class="cover">${App.icon('eye', 40)}<span>${App.esc(o.coverText || 'Appuie pour voir')}</span></div></div><p class="hint center">${App.esc(o.hint || 'Appuie encore pour cacher.')}</p>`, footer: App.btn(o.done || 'C’est vu, je cache', 'ok', { cls: 'primary huge wide', disabled: true, id: 'okb' }) }, { ok: () => res() });
      const sec = el.q('#sec');
      sec.addEventListener('click', () => { sec.classList.toggle('shown'); if (sec.classList.contains('shown')) { App.vibe(15); el.q('#okb').disabled = false; } });
    });
  };
  /** Liste de choix. items : [{ v, label, sub, icon, avatar, disabled }]. Résout avec v. */
  App.choose = function (o) {
    return new Promise((res) => {
      const items = o.items.map((it, i) => `<button class="item ${it.disabled ? 'off' : ''}" data-act="pick" data-arg="${i}"${it.disabled ? ' disabled' : ''}>${it.avatar ? App.avatar(it.avatar) : it.icon ? `<span class="av" style="background:var(--card2);color:var(--c)">${App.icon(it.icon, 20)}</span>` : ''}<span class="tx"><b>${App.esc(it.label)}</b>${it.sub ? `<small>${App.esc(it.sub)}</small>` : ''}</span>${App.icon('chevron-right', 20, 'dim')}</button>`).join('');
      App.screen({ title: o.title, sub: o.sub, color: o.color, back: o.back, body: `${o.html || ''}<div class="list">${items}</div>`, footer: o.footer || '' }, Object.assign({ pick: (i) => res(o.items[+i].v) }, o.actions || {}));
    });
  };
  App.pickPlayer = (o) => App.choose(Object.assign({}, o, { items: o.players.map((p) => ({ v: p, label: p, avatar: p, disabled: (o.disabled || []).includes(p) })) }));
  /** Saisie de texte. Résout avec le texte (jamais vide). */
  App.ask = function (o) {
    o = o || {};
    return new Promise((res) => {
      const inp = o.multiline ? `<textarea class="field" id="f" maxlength="${o.max || 300}" placeholder="${App.esc(o.placeholder || '')}"></textarea>` : `<input class="field" id="f" maxlength="${o.max || 80}" placeholder="${App.esc(o.placeholder || '')}" autocomplete="off">`;
      const el = App.screen({ title: o.title, sub: o.sub, color: o.color, back: o.back, body: `${o.html || ''}${inp}${o.hint ? `<p class="hint">${App.esc(o.hint)}</p>` : ''}`, footer: App.btn(o.ok || 'Valider', 'ok', { cls: 'primary huge wide', icon: 'check' }) }, {
        ok: () => { const v = el.q('#f').value.trim(); if (!v) { el.q('#f').classList.add('shake'); setTimeout(() => el.q('#f').classList.remove('shake'), 400); return; } el.q('#f').blur(); res(v); },
      });
      const f = el.q('#f'); if (o.value) f.value = o.value;
      setTimeout(() => f.focus(), 250);
      if (!o.multiline) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.q('[data-act=ok]').click(); });
    });
  };

  /* ======================= minuteur ======================= */
  /**
   * Monte un minuteur circulaire dans host (élément). Renvoie { stop, pause, resume, add(s), left() }.
   * o : { onEnd, onTick(restant), small, ticks (son des dernières secondes, défaut true), bar (barre au lieu du cercle) }
   */
  App.timer = function (host, seconds, o) {
    o = o || {};
    const total = seconds * 1000; let left = total; let last = performance.now(); let running = true; let ended = false; let lastSec = Math.ceil(seconds);
    const C = 2 * Math.PI * 44;
    if (o.bar) host.innerHTML = `<div class="tbar"><i style="width:100%"></i></div>`;
    else host.innerHTML = `<div class="timer ${o.small ? 'sm' : ''}"><svg viewBox="0 0 100 100"><circle class="tr" cx="50" cy="50" r="44"/><circle class="tp" cx="50" cy="50" r="44" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><div class="tv">${fmt(seconds)}</div></div>`;
    const tp = host.querySelector('.tp'), tv = host.querySelector('.tv'), bar = host.querySelector('.tbar i'), box = host.querySelector('.timer');
    const myGen = App.gen;
    function fmt(s) { s = Math.max(0, Math.ceil(s)); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s); }
    function frame() {
      if (ended) return;
      if (App.gen !== myGen || !host.isConnected) { ended = true; return; }
      const now = performance.now();
      if (running && !document.hidden) left -= now - last;
      last = now;
      const s = left / 1000; const sec = Math.ceil(s);
      if (sec !== lastSec) { lastSec = sec; if (o.onTick) o.onTick(sec); if (o.ticks !== false && sec <= (o.warn || 5) && sec > 0) { App.sfx('tick'); } }
      if (tv) tv.textContent = fmt(s);
      if (tp) tp.style.strokeDashoffset = String(C * (1 - Math.max(0, left) / total));
      if (bar) bar.style.width = (100 * Math.max(0, left) / total) + '%';
      if (box) box.classList.toggle('low', s <= (o.warn || 5));
      if (left <= 0) { ended = true; App.sfx('end'); App.vibe([80, 60, 160]); if (o.onEnd) o.onEnd(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return { stop() { ended = true; }, pause() { running = false; }, resume() { last = performance.now(); running = true; }, add(s) { left += s * 1000; }, left: () => Math.max(0, left / 1000), get running() { return running && !ended; } };
  };

  /* ======================= jeux ======================= */
  App.games = [];
  App.register = (g) => { App.games.push(g); };
  App.game = null; App.color = null;

  App.quitGame = async function () {
    if (!App.game) return App.home();
    const ok = await App.confirm({ title: 'Quitter la partie ?', text: 'La partie en cours sera perdue.', ok: 'Quitter', danger: true });
    if (ok) { App.hush(); App.awake(false); App.home(); }
  };

  /** Écran de présentation d'un jeu (règles + bouton Jouer). */
  App.openGame = function (id) {
    const g = App.games.find((x) => x.id === id); if (!g) return;
    App.game = null; App.color = g.couleur;
    const np = g.joueurs ? (g.joueurs[1] >= 30 ? `${g.joueurs[0]} joueurs et +` : g.joueurs[0] === g.joueurs[1] ? `${g.joueurs[0]} joueurs` : `${g.joueurs[0]} à ${g.joueurs[1]} joueurs`) : '';
    App.screen({ color: g.couleur, back: () => App.home(), title: '', body: `<div class="hero"><div class="ib">${App.icon(g.icone, 32)}</div><h1>${App.esc(g.nom)}</h1><p>${App.esc(g.accroche || g.resume)}</p><div class="meta">${np ? `<span class="pill">${App.icon('users', 15)}${np}</span>` : ''}${g.equipes ? `<span class="pill">${App.icon('swords', 15)}En équipes</span>` : ''}${g.solo ? `<span class="pill">${App.icon('user', 15)}Solo aussi</span>` : ''}${g.duree ? `<span class="pill">${App.icon('timer', 15)}${App.esc(g.duree)}</span>` : ''}</div></div><div class="sect">Comment on joue</div><ol class="rules">${(g.regles || []).map((r) => `<li><span>${App.esc(r)}</span></li>`).join('')}</ol>${g.solo ? `<div class="sect">Défi solo</div><div class="card solo-card">${App.icon('user', 22)}<div><p>${App.esc(g.solo.texte)}</p>${S.records[g.id] != null ? `<p class="rec">${App.icon('trophy', 15)}Ton record : <b>${App.esc(g.solo.fmt(S.records[g.id]))}</b></p>` : ''}</div></div>` : ''}`, footer: g.solo ? `${App.btn('Solo', 'solo', { cls: 'ghost', icon: 'user' })}${App.btn('En groupe', 'play', { cls: 'primary', icon: 'users' })}` : App.btn('Jouer', 'play', { cls: 'primary huge wide', icon: 'play' }) }, { play: () => App.setupGame(g), solo: () => App.startSolo(g) });
  };

  /** Réglages d'une partie : joueurs, équipes, options du jeu. */
  App.setupGame = function (g, keep) {
    App.color = g.couleur;
    const last = S.last[g.id] || {};
    let sel = keep ? keep.players.slice() : (last.players || S.players).filter((p) => S.players.includes(p));
    if (!sel.length) sel = S.players.slice();
    const opts = {};
    (g.options || []).forEach((o) => { opts[o.id] = keep ? keep.opts[o.id] : last.opts && last.opts[o.id] !== undefined && o.values.some((v) => v.v === last.opts[o.id]) ? last.opts[o.id] : o.def; });
    let teams = null; let tnames = S.teamNames.slice();
    function splitTeams() { const sh = App.shuffle(sel); teams = [sh.filter((_, i) => i % 2 === 0), sh.filter((_, i) => i % 2 === 1)]; }
    if (g.equipes) { if (keep && keep.teams) { teams = keep.teams.map((t) => t.joueurs.slice()); tnames = keep.teams.map((t) => t.nom); } else splitTeams(); }
    const [mn, mx] = g.joueurs || [1, 99];
    let el;
    function render() {
      const list = S.players.map((p) => `<button class="item ${sel.includes(p) ? 'on' : ''}" data-act="tog" data-arg="${App.esc(p)}">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b></span><span class="check">${App.icon('check', 16)}</span></button>`).join('');
      const tHtml = g.equipes ? `<div class="sect">Équipes</div><div class="teams">${[0, 1].map((t) => `<div class="team"><input data-team="${t}" value="${App.esc(tnames[t])}" maxlength="22">${teams[t].map((p) => `<button class="tp" data-act="swap" data-arg="${App.esc(p)}">${App.avatar(p)}<span>${App.esc(p)}</span></button>`).join('') || '<p class="dim" style="font-size:13px;padding:4px">Personne</p>'}</div>`).join('')}</div><p class="hint">Touche un joueur pour le changer d’équipe.</p><div class="mt">${App.btn('Mélanger les équipes', 'mix', { cls: 'small ghost', icon: 'shuffle' })}</div>` : '';
      const oHtml = (g.options || []).map((o) => `<div class="opt"><label>${App.esc(o.label)}</label><div class="seg">${o.values.map((v) => `<button class="${opts[o.id] === v.v ? 'on' : ''}" data-act="opt" data-arg="${App.esc(o.id + '|' + JSON.stringify(v.v))}">${App.esc(v.label)}</button>`).join('')}</div>${o.hint ? `<p class="hint">${App.esc(o.hint)}</p>` : ''}</div>`).join('');
      const n = sel.length; const bad = n < mn || n > mx || (g.equipes && (teams[0].length < (g.minParEquipe || 1) || teams[1].length < (g.minParEquipe || 1)));
      const msg = n < mn ? `Il faut au moins ${mn} joueurs.` : n > mx ? `${mx} joueurs au maximum pour ce jeu.` : g.equipes && bad ? `Chaque équipe doit avoir au moins ${g.minParEquipe || 1} joueur${(g.minParEquipe || 1) > 1 ? 's' : ''}.` : '';
      const st = el ? el.q('.body').scrollTop : 0;
      el = App.screen({ cls: 'setup', title: g.nom, sub: 'Préparer la partie', color: g.couleur, back: () => App.openGame(g.id), body: `<div class="sect" style="margin-top:4px">Joueurs (${n})</div><div class="addrow"><input class="field" id="np" placeholder="Ajouter un joueur" maxlength="18" autocomplete="off">${App.btn('', 'add', { cls: 'primary', icon: 'plus' })}</div><div class="list">${list}</div>${tHtml}${oHtml}${msg ? `<p class="warn">${App.icon('info', 18)}${msg}</p>` : ''}`, footer: App.btn('C’est parti', 'go', { cls: 'primary huge wide', icon: 'play', disabled: bad }) }, {
        tog: (p) => { sel.includes(p) ? (sel = sel.filter((x) => x !== p)) : sel.push(p); if (g.equipes) { teams = teams.map((t) => t.filter((x) => sel.includes(x))); sel.forEach((x) => { if (!teams[0].includes(x) && !teams[1].includes(x)) (teams[0].length <= teams[1].length ? teams[0] : teams[1]).push(x); }); } render(); },
        add: () => { const v = el.q('#np').value.trim(); if (!v) return el.q('#np').focus(); const name = uniqueName(v); S.players.push(name); App.save(); sel.push(name); if (g.equipes) (teams[0].length <= teams[1].length ? teams[0] : teams[1]).push(name); render(); setTimeout(() => el.q('#np').focus(), 50); },
        swap: (p) => { const a = teams[0].includes(p) ? 0 : 1; teams[a] = teams[a].filter((x) => x !== p); teams[1 - a].push(p); render(); },
        mix: () => { splitTeams(); render(); },
        opt: (a) => { const i = a.indexOf('|'); opts[a.slice(0, i)] = JSON.parse(a.slice(i + 1)); render(); },
        go: () => {
          const order = S.players.filter((p) => sel.includes(p));
          S.last[g.id] = { players: order, opts: Object.assign({}, opts) }; S.teamNames = tnames.slice(); App.save();
          const conf = { players: order, opts: Object.assign({}, opts), teams: g.equipes ? teams.map((t, i) => ({ nom: tnames[i] || `Équipe ${i + 1}`, joueurs: t.slice() })) : null };
          App.startGame(g, conf);
        },
      });
      el.q('.body').scrollTop = st;
      el.q('#np').addEventListener('keydown', (e) => { if (e.key === 'Enter') el.q('[data-act=add]').click(); });
      el.qa('[data-team]').forEach((inp) => inp.addEventListener('input', () => { tnames[+inp.dataset.team] = inp.value.trim() || `Équipe ${+inp.dataset.team + 1}`; }));
    }
    render();
  };
  function uniqueName(v) { v = v.replace(/\s+/g, ' ').slice(0, 18); let n = v, i = 2; while (S.players.some((p) => p.toLowerCase() === n.toLowerCase())) n = `${v} ${i++}`; return n; }

  App.startGame = async function (g, conf) {
    App.game = g; App.color = g.couleur; App.conf = conf;
    S.played[g.id] = (S.played[g.id] || 0) + 1; App.save();
    App.awake(true); App.sfx('start');
    const ctx = { players: conf.players.slice(), teams: conf.teams, opts: conf.opts, color: g.couleur, game: g, conf };
    try { await g.run(ctx); } catch (e) { console.error(e); App.toast('Petit souci, retour au menu.'); App.home(); }
  };

  /** Défi solo : un joueur contre l'appli, avec un record gardé sur le téléphone. */
  App.startSolo = async function (g) {
    App.game = g; App.color = g.couleur; App.conf = { solo: true };
    S.played[g.id] = (S.played[g.id] || 0) + 1; App.save();
    App.awake(true); App.sfx('start');
    try { await g.solo.run({ color: g.couleur, game: g, solo: true }); } catch (e) { console.error(e); App.toast('Petit souci, retour au menu.'); App.home(); }
  };
  /** Fin d'un défi solo. o : { valeur, titre, sub, html } ; g.solo.mieux = 'plus' | 'moins', g.solo.fmt(v). */
  App.soloResult = function (o) {
    const g = App.game; App.awake(false);
    const sv = g.solo; const old = S.records[g.id];
    const ok = o.valeur != null && o.valide !== false && !(sv.mieux !== 'moins' && o.valeur <= 0);
    const rec = ok && (old == null || (sv.mieux === 'moins' ? o.valeur < old : o.valeur > old));
    if (rec) { S.records[g.id] = o.valeur; App.save(); }
    App.sfx(rec ? 'win' : 'end');
    const big = o.valeur != null ? sv.fmt(o.valeur) : '—';
    const line = rec ? (old == null ? 'Premier record enregistré' : `Nouveau record ! L’ancien : ${sv.fmt(old)}`) : old != null ? `Ton record : ${sv.fmt(old)}` : '';
    App.screen({ title: g.nom, sub: 'Défi solo', color: g.couleur, back: () => App.home(), backIcon: 'x', body: `<div class="podium pop solo-res">${App.icon(rec ? 'trophy' : (sv.icone || g.icone), 54)}<p class="label" style="margin-top:10px">${App.esc(o.titre || sv.label || 'Score')}</p><p class="solo-big">${App.esc(big)}</p>${line ? `<p class="${rec ? 'solo-new' : 'muted'}">${App.esc(line)}</p>` : ''}${o.sub ? `<p class="muted mt">${App.esc(o.sub)}</p>` : ''}</div>${o.html || ''}`, footer: `${App.btn('Accueil', 'home', { cls: 'ghost', icon: 'house' })}${App.btn('Rejouer', 'again', { cls: 'primary', icon: 'rotate-ccw' })}` }, {
      home: () => App.home(),
      again: () => App.startSolo(g),
    });
    App.game = null;
  };

  /**
   * Écran de fin. o : { title, sub, scores: [{ nom, pts, sub }] (triés ici), note, unit, noRank }
   * Boutons : Rejouer (mêmes réglages), Réglages, Accueil.
   */
  App.results = function (o) {
    o = o || {};
    const g = App.game; App.awake(false);
    const sc = (o.scores || []).slice(); if (!o.noRank) sc.sort((a, b) => b.pts - a.pts);
    const top = sc.length && !o.noRank ? sc.filter((s) => s.pts === sc[0].pts) : [];
    App.sfx('win');
    const head = `<div class="podium pop">${App.icon(o.icon || 'trophy', 54)}<h1>${App.esc(o.title || (top.length === 1 ? `${top[0].nom}\u00a0gagne\u00a0!` : top.length > 1 ? 'Égalité !' : 'Fin de la partie'))}</h1>${o.sub ? `<p class="muted mt" style="margin-top:8px">${App.esc(o.sub)}</p>` : ''}</div>`;
    const rows = sc.map((s, i) => `<div class="score ${!o.noRank && s.pts === sc[0].pts ? 'first' : ''}"><span class="rk">${o.noRank ? '' : i + 1}</span><span class="nm">${App.esc(s.nom)}${s.sub ? `<small>${App.esc(s.sub)}</small>` : ''}</span><span class="pt">${App.esc(s.pts)}${o.unit ? `<small class="dim" style="font-size:13px;font-weight:600"> ${App.esc(Math.abs(s.pts) <= 1 && /s$/.test(o.unit) ? o.unit.slice(0, -1) : o.unit)}</small>` : ''}</span></div>`).join('');
    App.screen({ title: g ? g.nom : '', color: g && g.couleur, back: () => App.home(), backIcon: 'x', body: `${head}${o.html || ''}<div class="list">${rows}</div>${o.note ? `<p class="hint center mt">${App.esc(o.note)}</p>` : ''}`, footer: `${App.btn('Accueil', 'home', { cls: 'ghost', icon: 'house' })}${App.btn('Rejouer', 'again', { cls: 'primary', icon: 'rotate-ccw' })}` }, {
      home: () => App.home(),
      again: () => { if (g) App.setupGame(g, App.conf); else App.home(); },
    });
    App.game = null;
  };


  /* ======================= partager l'appli ======================= */
  const QR = { n: 33, d: 'M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM12 0h1v1h-1zM14 0h1v1h-1zM16 0h1v1h-1zM17 0h1v1h-1zM18 0h1v1h-1zM21 0h1v1h-1zM22 0h1v1h-1zM26 0h1v1h-1zM27 0h1v1h-1zM28 0h1v1h-1zM29 0h1v1h-1zM30 0h1v1h-1zM31 0h1v1h-1zM32 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM13 1h1v1h-1zM14 1h1v1h-1zM17 1h1v1h-1zM20 1h1v1h-1zM22 1h1v1h-1zM26 1h1v1h-1zM32 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM8 2h1v1h-1zM12 2h1v1h-1zM13 2h1v1h-1zM15 2h1v1h-1zM20 2h1v1h-1zM21 2h1v1h-1zM22 2h1v1h-1zM23 2h1v1h-1zM24 2h1v1h-1zM26 2h1v1h-1zM28 2h1v1h-1zM29 2h1v1h-1zM30 2h1v1h-1zM32 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM11 3h1v1h-1zM12 3h1v1h-1zM17 3h1v1h-1zM21 3h1v1h-1zM22 3h1v1h-1zM23 3h1v1h-1zM24 3h1v1h-1zM26 3h1v1h-1zM28 3h1v1h-1zM29 3h1v1h-1zM30 3h1v1h-1zM32 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM10 4h1v1h-1zM11 4h1v1h-1zM12 4h1v1h-1zM13 4h1v1h-1zM15 4h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM19 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM26 4h1v1h-1zM28 4h1v1h-1zM29 4h1v1h-1zM30 4h1v1h-1zM32 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM10 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM16 5h1v1h-1zM17 5h1v1h-1zM20 5h1v1h-1zM21 5h1v1h-1zM22 5h1v1h-1zM26 5h1v1h-1zM32 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM26 6h1v1h-1zM27 6h1v1h-1zM28 6h1v1h-1zM29 6h1v1h-1zM30 6h1v1h-1zM31 6h1v1h-1zM32 6h1v1h-1zM8 7h1v1h-1zM9 7h1v1h-1zM12 7h1v1h-1zM18 7h1v1h-1zM20 7h1v1h-1zM22 7h1v1h-1zM23 7h1v1h-1zM24 7h1v1h-1zM0 8h1v1h-1zM6 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM16 8h1v1h-1zM17 8h1v1h-1zM19 8h1v1h-1zM22 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM29 8h1v1h-1zM30 8h1v1h-1zM31 8h1v1h-1zM1 9h1v1h-1zM2 9h1v1h-1zM4 9h1v1h-1zM7 9h1v1h-1zM12 9h1v1h-1zM14 9h1v1h-1zM15 9h1v1h-1zM18 9h1v1h-1zM19 9h1v1h-1zM21 9h1v1h-1zM23 9h1v1h-1zM28 9h1v1h-1zM29 9h1v1h-1zM30 9h1v1h-1zM0 10h1v1h-1zM1 10h1v1h-1zM3 10h1v1h-1zM4 10h1v1h-1zM6 10h1v1h-1zM9 10h1v1h-1zM15 10h1v1h-1zM16 10h1v1h-1zM21 10h1v1h-1zM22 10h1v1h-1zM25 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM31 10h1v1h-1zM0 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM8 11h1v1h-1zM10 11h1v1h-1zM11 11h1v1h-1zM14 11h1v1h-1zM19 11h1v1h-1zM22 11h1v1h-1zM24 11h1v1h-1zM25 11h1v1h-1zM26 11h1v1h-1zM27 11h1v1h-1zM28 11h1v1h-1zM29 11h1v1h-1zM30 11h1v1h-1zM0 12h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM13 12h1v1h-1zM14 12h1v1h-1zM16 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM23 12h1v1h-1zM25 12h1v1h-1zM26 12h1v1h-1zM27 12h1v1h-1zM32 12h1v1h-1zM1 13h1v1h-1zM2 13h1v1h-1zM5 13h1v1h-1zM9 13h1v1h-1zM12 13h1v1h-1zM14 13h1v1h-1zM16 13h1v1h-1zM18 13h1v1h-1zM19 13h1v1h-1zM22 13h1v1h-1zM23 13h1v1h-1zM26 13h1v1h-1zM27 13h1v1h-1zM31 13h1v1h-1zM32 13h1v1h-1zM0 14h1v1h-1zM2 14h1v1h-1zM3 14h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM18 14h1v1h-1zM20 14h1v1h-1zM21 14h1v1h-1zM22 14h1v1h-1zM25 14h1v1h-1zM26 14h1v1h-1zM30 14h1v1h-1zM31 14h1v1h-1zM1 15h1v1h-1zM2 15h1v1h-1zM3 15h1v1h-1zM4 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM12 15h1v1h-1zM13 15h1v1h-1zM15 15h1v1h-1zM23 15h1v1h-1zM24 15h1v1h-1zM25 15h1v1h-1zM29 15h1v1h-1zM30 15h1v1h-1zM32 15h1v1h-1zM0 16h1v1h-1zM1 16h1v1h-1zM3 16h1v1h-1zM4 16h1v1h-1zM6 16h1v1h-1zM7 16h1v1h-1zM9 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM17 16h1v1h-1zM22 16h1v1h-1zM24 16h1v1h-1zM25 16h1v1h-1zM27 16h1v1h-1zM28 16h1v1h-1zM29 16h1v1h-1zM32 16h1v1h-1zM1 17h1v1h-1zM2 17h1v1h-1zM4 17h1v1h-1zM8 17h1v1h-1zM9 17h1v1h-1zM10 17h1v1h-1zM12 17h1v1h-1zM13 17h1v1h-1zM15 17h1v1h-1zM16 17h1v1h-1zM18 17h1v1h-1zM19 17h1v1h-1zM20 17h1v1h-1zM23 17h1v1h-1zM26 17h1v1h-1zM29 17h1v1h-1zM30 17h1v1h-1zM31 17h1v1h-1zM32 17h1v1h-1zM0 18h1v1h-1zM1 18h1v1h-1zM2 18h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM7 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM13 18h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM16 18h1v1h-1zM18 18h1v1h-1zM19 18h1v1h-1zM21 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM27 18h1v1h-1zM29 18h1v1h-1zM30 18h1v1h-1zM32 18h1v1h-1zM0 19h1v1h-1zM7 19h1v1h-1zM10 19h1v1h-1zM12 19h1v1h-1zM13 19h1v1h-1zM16 19h1v1h-1zM18 19h1v1h-1zM25 19h1v1h-1zM26 19h1v1h-1zM28 19h1v1h-1zM29 19h1v1h-1zM30 19h1v1h-1zM31 19h1v1h-1zM0 20h1v1h-1zM1 20h1v1h-1zM3 20h1v1h-1zM5 20h1v1h-1zM6 20h1v1h-1zM7 20h1v1h-1zM11 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM22 20h1v1h-1zM25 20h1v1h-1zM27 20h1v1h-1zM28 20h1v1h-1zM29 20h1v1h-1zM32 20h1v1h-1zM0 21h1v1h-1zM1 21h1v1h-1zM2 21h1v1h-1zM3 21h1v1h-1zM5 21h1v1h-1zM7 21h1v1h-1zM8 21h1v1h-1zM10 21h1v1h-1zM12 21h1v1h-1zM16 21h1v1h-1zM17 21h1v1h-1zM18 21h1v1h-1zM19 21h1v1h-1zM21 21h1v1h-1zM22 21h1v1h-1zM23 21h1v1h-1zM25 21h1v1h-1zM27 21h1v1h-1zM28 21h1v1h-1zM29 21h1v1h-1zM30 21h1v1h-1zM0 22h1v1h-1zM5 22h1v1h-1zM6 22h1v1h-1zM7 22h1v1h-1zM8 22h1v1h-1zM10 22h1v1h-1zM12 22h1v1h-1zM14 22h1v1h-1zM15 22h1v1h-1zM16 22h1v1h-1zM17 22h1v1h-1zM20 22h1v1h-1zM26 22h1v1h-1zM27 22h1v1h-1zM28 22h1v1h-1zM29 22h1v1h-1zM30 22h1v1h-1zM31 22h1v1h-1zM0 23h1v1h-1zM5 23h1v1h-1zM7 23h1v1h-1zM8 23h1v1h-1zM10 23h1v1h-1zM12 23h1v1h-1zM14 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM22 23h1v1h-1zM24 23h1v1h-1zM25 23h1v1h-1zM26 23h1v1h-1zM27 23h1v1h-1zM28 23h1v1h-1zM29 23h1v1h-1zM30 23h1v1h-1zM0 24h1v1h-1zM1 24h1v1h-1zM3 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM15 24h1v1h-1zM16 24h1v1h-1zM18 24h1v1h-1zM19 24h1v1h-1zM20 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1zM25 24h1v1h-1zM26 24h1v1h-1zM27 24h1v1h-1zM28 24h1v1h-1zM29 24h1v1h-1zM31 24h1v1h-1zM8 25h1v1h-1zM9 25h1v1h-1zM10 25h1v1h-1zM11 25h1v1h-1zM13 25h1v1h-1zM15 25h1v1h-1zM16 25h1v1h-1zM17 25h1v1h-1zM18 25h1v1h-1zM19 25h1v1h-1zM20 25h1v1h-1zM23 25h1v1h-1zM24 25h1v1h-1zM28 25h1v1h-1zM30 25h1v1h-1zM32 25h1v1h-1zM0 26h1v1h-1zM1 26h1v1h-1zM2 26h1v1h-1zM3 26h1v1h-1zM4 26h1v1h-1zM5 26h1v1h-1zM6 26h1v1h-1zM12 26h1v1h-1zM13 26h1v1h-1zM15 26h1v1h-1zM17 26h1v1h-1zM20 26h1v1h-1zM21 26h1v1h-1zM23 26h1v1h-1zM24 26h1v1h-1zM26 26h1v1h-1zM28 26h1v1h-1zM30 26h1v1h-1zM31 26h1v1h-1zM0 27h1v1h-1zM6 27h1v1h-1zM9 27h1v1h-1zM10 27h1v1h-1zM11 27h1v1h-1zM12 27h1v1h-1zM14 27h1v1h-1zM15 27h1v1h-1zM16 27h1v1h-1zM23 27h1v1h-1zM24 27h1v1h-1zM28 27h1v1h-1zM29 27h1v1h-1zM30 27h1v1h-1zM31 27h1v1h-1zM0 28h1v1h-1zM2 28h1v1h-1zM3 28h1v1h-1zM4 28h1v1h-1zM6 28h1v1h-1zM10 28h1v1h-1zM13 28h1v1h-1zM15 28h1v1h-1zM18 28h1v1h-1zM20 28h1v1h-1zM22 28h1v1h-1zM24 28h1v1h-1zM25 28h1v1h-1zM26 28h1v1h-1zM27 28h1v1h-1zM28 28h1v1h-1zM29 28h1v1h-1zM31 28h1v1h-1zM0 29h1v1h-1zM2 29h1v1h-1zM3 29h1v1h-1zM4 29h1v1h-1zM6 29h1v1h-1zM11 29h1v1h-1zM12 29h1v1h-1zM13 29h1v1h-1zM14 29h1v1h-1zM16 29h1v1h-1zM17 29h1v1h-1zM18 29h1v1h-1zM19 29h1v1h-1zM20 29h1v1h-1zM21 29h1v1h-1zM22 29h1v1h-1zM23 29h1v1h-1zM25 29h1v1h-1zM27 29h1v1h-1zM28 29h1v1h-1zM30 29h1v1h-1zM31 29h1v1h-1zM32 29h1v1h-1zM0 30h1v1h-1zM2 30h1v1h-1zM3 30h1v1h-1zM4 30h1v1h-1zM6 30h1v1h-1zM11 30h1v1h-1zM14 30h1v1h-1zM16 30h1v1h-1zM17 30h1v1h-1zM19 30h1v1h-1zM25 30h1v1h-1zM27 30h1v1h-1zM28 30h1v1h-1zM29 30h1v1h-1zM31 30h1v1h-1zM32 30h1v1h-1zM0 31h1v1h-1zM6 31h1v1h-1zM9 31h1v1h-1zM10 31h1v1h-1zM11 31h1v1h-1zM13 31h1v1h-1zM15 31h1v1h-1zM16 31h1v1h-1zM19 31h1v1h-1zM22 31h1v1h-1zM27 31h1v1h-1zM28 31h1v1h-1zM30 31h1v1h-1zM0 32h1v1h-1zM1 32h1v1h-1zM2 32h1v1h-1zM3 32h1v1h-1zM4 32h1v1h-1zM5 32h1v1h-1zM6 32h1v1h-1zM8 32h1v1h-1zM12 32h1v1h-1zM13 32h1v1h-1zM17 32h1v1h-1zM20 32h1v1h-1zM22 32h1v1h-1zM23 32h1v1h-1zM24 32h1v1h-1zM27 32h1v1h-1zM31 32h1v1h-1z' };
  App.shareScreen = function (back) {
    const svg = `<svg viewBox="-2 -2 ${QR.n + 4} ${QR.n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${QR.n + 4}" height="${QR.n + 4}" fill="#fff"/><path d="${QR.d}" fill="#14101b"/></svg>`;
    App.screen({ title: 'Partager Passe-passe', back: back || (() => App.home()), body: `<div class="share-qr pop">${svg}</div><p class="center muted mt">Fais scanner ce code par tes amis, ou envoie-leur le lien.</p><div class="share-link"><span>${App.esc(App.LIEN.replace('https://', ''))}</span></div><div class="row mt">${App.btn('Copier', 'copy', { cls: 'ghost', icon: 'copy' })}${App.btn('Envoyer', 'send', { cls: 'primary', icon: 'share-2' })}</div><div class="sect">Pour l’installer</div><div class="card share-how"><p><b>iPhone :</b> ouvre le lien dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ».</p><p><b>Android :</b> ouvre le lien dans Chrome, puis « Installer l’application » dans le menu.</p></div>` }, {
      copy: async () => { try { await navigator.clipboard.writeText(App.LIEN); App.toast('Lien copié'); } catch (e) { App.toast(App.LIEN, 3000); } },
      send: async () => {
        const data = { title: 'Passe-passe', text: `Passe-passe : ${App.games.length} jeux entre amis sur un seul téléphone.`, url: App.LIEN };
        const SH = window.Capacitor?.Plugins?.Share;
        try { if (SH) await SH.share(Object.assign({ dialogTitle: 'Partager Passe-passe' }, data)); else if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(App.LIEN); App.toast('Lien copié'); } } catch (e) {}
      },
    });
  };

  /* ======================= accueil ======================= */
  const CATS = [{ id: 'tous', nom: 'Tous' }, { id: 'bluff', nom: 'Bluff' }, { id: 'equipes', nom: 'En équipes' }, { id: 'ambiance', nom: 'Ambiance' }, { id: 'plateau', nom: 'Plateau' }, { id: 'creatif', nom: 'Créatif' }, { id: 'savoir', nom: 'Savoir' }, { id: 'solo', nom: 'Défis solo' }];
  let curCat = 'tous';
  function iosHint() {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    if (App.native || !ios || standalone || S.iosHint) return '';
    return `<div class="ios-hint">${App.icon('share', 20)}<span>Pour l’installer : touche Partager dans Safari, puis « Sur l’écran d’accueil ».</span><button class="rbtn" data-act="hidehint" aria-label="Masquer">${App.icon('x', 18)}</button></div>`;
  }
  App.home = function () {
    App.game = null; App.color = '#ff8a2a'; App.hush();
    const list = App.games.filter((g) => curCat === 'tous' || (curCat === 'solo' ? !!g.solo : (g.cats || []).includes(curCat)));
    const ps = S.players;
    const faces = ps.slice(0, 4).map((p) => App.avatar(p, 32)).join('');
    const tiles = list.map((g) => { const i = App.games.indexOf(g) + 1; return `<button class="tile" data-act="open" data-arg="${g.id}" style="${App.colorVars(g.couleur)}"><span class="num">${String(i).padStart(2, '0')}</span><span class="ib">${App.icon(g.icone, 24)}</span><h3>${App.esc(g.nom)}</h3><p>${App.esc(g.resume)}</p><span class="np">${App.icon('users', 14)}${g.joueurs[0]}${g.joueurs[1] >= 30 ? '+' : g.joueurs[1] === g.joueurs[0] ? '' : '–' + g.joueurs[1]}</span></button>`; }).join('');
    App.screen({ cls: 'home', back: false, color: '#ff8a2a', title: '', right: '', body: `<div class="bar" style="padding:calc(8px + var(--safe-t)) 2px 14px;min-height:0"><div class="tt"><div class="brand">Passe<span>-</span>passe</div><div class="tagline">${App.games.length} jeux entre amis, un seul téléphone</div></div><button class="rbtn" data-act="share" aria-label="Partager l’appli">${App.icon('share-2', 21)}</button><button class="rbtn" data-act="settings" aria-label="Réglages">${App.icon('settings', 22)}</button></div>${iosHint()}<button class="pbar" data-act="players" style="width:100%;text-align:left"><span class="faces">${faces || `<span class="av" style="background:var(--card2);color:var(--orange)">${App.icon('user-plus', 18)}</span>`}</span><span class="lbl"><b>${ps.length ? `${ps.length} joueur${ps.length > 1 ? 's' : ''}` : 'Ajoute les joueurs'}</b><small>${ps.length ? App.esc(ps.slice(0, 5).join(', ') + (ps.length > 5 ? '…' : '')) : 'Les prénoms servent dans tous les jeux'}</small></span>${App.icon('chevron-right', 20, 'dim')}</button>${App.soloGames && App.soloGames.length ? `<button class="so-hero" data-act="solo"><span class="ib">${App.icon('gamepad-2', 28)}</span><span class="tx"><b>Jeux solo</b><small>${App.soloGames.length} jeux pour toi seul, avec des niveaux à débloquer</small><span class="so-stars" style="margin-top:6px">${App.icon('star', 13, 'on')}${App.soloStars.total()} / ${App.soloStars.maxTotal()} étoiles</span></span>${App.icon('chevron-right', 20, 'dim')}</button>` : ''}<div class="chips">${CATS.map((c) => `<button class="chip ${c.id === curCat ? 'on' : ''}" data-act="cat" data-arg="${c.id}">${c.nom}</button>`).join('')}</div><div class="grid">${tiles}</div><p class="credit">Passe-passe · Donatien Kouabenan · ATIKAN</p>`, noBar: true }, {
      open: (id) => App.openGame(id),
      solo: () => App.soloHub(),
      cat: (c) => { curCat = c; App.home(); },
      players: () => App.playersScreen(),
      settings: () => App.settingsScreen(),
      share: () => App.shareScreen(),
      hidehint: () => { S.iosHint = true; App.save(); App.home(); },
    });
    App.backHandler = () => { const A = window.Capacitor?.Plugins?.App; if (A) A.exitApp(); };
  };

  App.playersScreen = function () {
    let el;
    function render() {
      const st = el ? el.q('.body').scrollTop : 0;
      el = App.screen({ title: 'Joueurs', sub: 'Ils servent dans tous les jeux', back: () => App.home(), body: `<div class="addrow"><input class="field" id="np" placeholder="Prénom ou surnom" maxlength="18" autocomplete="off">${App.btn('', 'add', { cls: 'primary', icon: 'plus' })}</div><div class="list">${S.players.map((p, i) => `<div class="item">${App.avatar(p)}<span class="tx"><b>${App.esc(p)}</b></span><button class="rbtn" data-act="up" data-arg="${i}" aria-label="Monter">${App.icon('chevron-up', 20)}</button><button class="rbtn" data-act="del" data-arg="${i}" aria-label="Retirer">${App.icon('trash-2', 19)}</button></div>`).join('') || '<p class="dim center mt2">Ajoute au moins trois personnes pour commencer.</p>'}</div>${S.players.length ? '<p class="hint">L’ordre de la liste est l’ordre de passage du téléphone.</p>' : ''}`, footer: App.btn('Terminé', 'done', { cls: 'primary huge wide', icon: 'check' }) }, {
        add: () => { const v = el.q('#np').value.trim(); if (!v) return el.q('#np').focus(); S.players.push(uniqueName(v)); App.save(); render(); setTimeout(() => el.q('#np').focus(), 50); },
        del: (i) => { S.players.splice(+i, 1); App.save(); render(); },
        up: (i) => { i = +i; if (i > 0) { [S.players[i - 1], S.players[i]] = [S.players[i], S.players[i - 1]]; App.save(); render(); } },
        done: () => App.home(),
      });
      el.q('.body').scrollTop = st;
      el.q('#np').addEventListener('keydown', (e) => { if (e.key === 'Enter') el.q('[data-act=add]').click(); });
    }
    render();
  };

  App.settingsScreen = function () {
    const rows = [['sound', 'volume-2', 'Sons', 'Tic-tac, sonneries, explosions'], ['vibe', 'vibrate', 'Vibrations', 'Quand le temps est fini'], ['voice', 'audio-lines', 'Voix du meneur', 'Pour le Loup-garou et la lecture des histoires']];
    function render() {
      App.screen({ title: 'Réglages', back: () => App.home(), body: `<div class="list">${rows.map(([k, ic, t, s]) => `<button class="item" data-act="sw" data-arg="${k}"><span class="av" style="background:var(--card2);color:var(--orange)">${App.icon(ic, 20)}</span><span class="tx"><b>${t}</b><small>${s}</small></span><span class="switch ${S.settings[k] ? 'on' : ''}"></span></button>`).join('')}<button class="item" data-act="share"><span class="av" style="background:var(--card2);color:var(--orange)">${App.icon('share-2', 20)}</span><span class="tx"><b>Partager l’appli</b><small>Code QR et lien, aussi pour iPhone</small></span>${App.icon('chevron-right', 20, 'dim')}</button><button class="item" data-act="decks"><span class="av" style="background:var(--card2);color:var(--orange)">${App.icon('rotate-ccw', 20)}</span><span class="tx"><b>Remettre les cartes à zéro</b><small>Les mots et questions déjà sortis pourront revenir</small></span></button></div><div class="sect">À propos</div><div class="card"><p style="font-family:var(--disp);font-weight:800;font-size:22px">Passe<span style="color:var(--orange)">-</span>passe</p><p class="muted mt" style="margin-top:6px">${App.games.length} jeux à jouer entre amis en se passant le téléphone.</p><p class="muted" style="margin-top:12px">Conception et réalisation : <b style="color:var(--tx)">Donatien Kouabenan</b><br>Une application ATIKAN</p><p class="dim" style="margin-top:12px;font-size:13px">Bruitages : Pixabay. Icônes : Lucide.<br>Version ${App.VERSION}</p></div>` }, {
        sw: (k) => { S.settings[k] = !S.settings[k]; App.save(); if (k === 'voice' && S.settings.voice) App.say('La voix du meneur est activée.'); if (k === 'sound' && S.settings.sound) App.sfx('good'); render(); },
        share: () => App.shareScreen(() => App.settingsScreen()),
        decks: async () => { if (await App.confirm({ title: 'Remettre les cartes à zéro ?', text: 'Tous les mots et questions pourront ressortir.', ok: 'Remettre à zéro' })) { S.decks = {}; App.save(); App.toast('C’est fait'); } },
      });
    }
    render();
  };

  /** Ajoute une feuille de style propre à un jeu (appelée une fois au chargement du fichier du jeu). */
  App.css = (txt) => { const st = document.createElement('style'); st.textContent = txt; document.head.appendChild(st); };

  App.VERSION = '1.7';
  App.LIEN = 'https://kouakoukouabenan-blip.github.io/passe-passe-web/';

  /* ======================= démarrage ======================= */
  App.boot = function () {
    const ORDER = ['imposteur', 'devine', 'bombe', 'quidenous', 'actionverite', 'dessin', 'loupgarou', 'grin', 'motinterdit', 'mime', 'chacun', 'proverbe', 'juge', 'espions', 'reflexe', 'fauxtemoin'];
    App.games.sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99));
    const A = window.Capacitor?.Plugins?.App;
    if (A) A.addListener('backButton', () => { if (document.querySelector('.sheet-bg')) { App.backHandler && App.backHandler(); return; } if (App.backHandler) App.backHandler(); else App.home(); });
    const SB = window.Capacitor?.Plugins?.StatusBar; if (SB) { try { SB.setBackgroundColor({ color: '#14101b' }); SB.setStyle({ style: 'DARK' }); } catch (e) {} }
    App.home();
    const SP = window.Capacitor?.Plugins?.SplashScreen; if (SP) setTimeout(() => SP.hide(), 150);
  };
})();
