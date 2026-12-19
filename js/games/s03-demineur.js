/* Démineur — ouvre toutes les cases sans toucher une mine. */
(function () {
  const C = '#4aa66a';
  const LV = [
    { w: 8, h: 8, m: 8, par: 60 }, { w: 8, h: 10, m: 12, par: 80 }, { w: 9, h: 11, m: 16, par: 110 }, { w: 9, h: 12, m: 20, par: 140 },
    { w: 10, h: 13, m: 25, par: 170 }, { w: 10, h: 14, m: 30, par: 210 }, { w: 10, h: 15, m: 35, par: 250 }, { w: 10, h: 16, m: 40, par: 300 },
  ];

  App.registerSolo({
    id: 'demineur', nom: 'Démineur', couleur: C, icone: 'bomb', resume: 'Trouve les mines grâce aux chiffres.',
    niveaux: LV.length, mieux: 'moins', fmt: (v) => App.fmtTime(v),
    regles: [
      'Touche une case pour l’ouvrir. Le premier coup ne tombe jamais sur une mine.',
      'Un chiffre dit combien de mines touchent cette case, en comptant les diagonales.',
      'Mets le mode Drapeau pour marquer une mine sans ouvrir la case. Un appui long fait la même chose.',
      'Touche un chiffre déjà complété par ses drapeaux pour ouvrir d’un coup toutes ses voisines.',
      'Ouvre toutes les cases sans mine pour gagner. Plus tu vas vite, plus tu gagnes d’étoiles.',
    ],
    niveau: (k) => { const l = LV[k - 1]; return { but: `Déjoue les ${l.m} mines`, detail: `Grille de ${l.w} x ${l.h}.`, etoiles: ['Grille déminée', `En moins de ${App.fmtTime(l.par * 2)}`, `En moins de ${App.fmtTime(l.par)}`] }; },
    jouer,
  });

  App.css(`
  .mn .body{display:flex;flex-direction:column}
  .mn-wrap{flex:1;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding-bottom:6px}
  .mn-grid{display:grid;gap:2px;width:100%;max-width:520px}
  .mn-c{aspect-ratio:1;border:0;padding:0;border-radius:5px;background:#3c5e47;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25);display:grid;place-items:center;font-family:var(--disp);font-weight:800;font-size:clamp(13px,4.2vw,19px);color:#fff}
  .mn-c.o{background:#1f2a23;box-shadow:none}
  .mn-c.f{background:#4d6f57;color:#ffb14a}
  .mn-c.boom{background:#e5484d}
  .mn-c.mine{background:#2a1f22;color:#ff8a8d}
  .mn-c.wrong{background:#4d3a2a;color:#ffb14a}
  .mn-c .ic{width:62%;height:62%}
  .mn-n1{color:#7fb8ff}.mn-n2{color:#7fe3a1}.mn-n3{color:#ff8d8d}.mn-n4{color:#c7a3ff}.mn-n5{color:#ffb86b}.mn-n6{color:#6ee0e0}.mn-n7{color:#fff}.mn-n8{color:#aaa}
  .mn-tools{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .mn-tools .btn{height:52px;font-size:16px}
  .mn-tools .btn.on{background:var(--c);color:var(--c-ink)}
  `);

  function jouer(k, ctx) {
    return new Promise((resolve) => {
      const L = LV[k - 1]; const W = L.w, H = L.h, N = W * H;
      let mines = null; const open = new Array(N).fill(false); const flag = new Array(N).fill(false); const num = new Array(N).fill(0);
      let flagMode = false; let over = false; let tm = null; let opened = 0;
      const nb = (i) => { const r = Math.floor(i / W), c = i % W; const out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < H && cc >= 0 && cc < W) out.push(rr * W + cc); } return out; };
      const el = App.screen({
        color: C, cls: 'mn', title: ctx.titre, back: ctx.back,
        body: `${App.hud([['timer', '<b id="tm">0 s</b>'], ['bomb', `<b id="ml">${L.m} mines</b>`], ['flag', '<b id="fl">0 drapeau</b>']])}<div class="mn-wrap"><div class="mn-grid" id="g" style="grid-template-columns:repeat(${W},1fr)"></div></div>`,
        footer: `<div class="mn-tools">${App.btn('Ouvrir', 'mode', { cls: 'on', icon: 'mouse-pointer-click', arg: 'o', id: 'mo' })}${App.btn('Drapeau', 'mode', { icon: 'flag', arg: 'f', id: 'mf' })}</div>`,
      }, {
        mode: (m) => { flagMode = m === 'f'; el.q('#mo').classList.toggle('on', !flagMode); el.q('#mf').classList.toggle('on', flagMode); },
      });
      const g = el.q('#g');
      g.innerHTML = Array.from({ length: N }, (_, i) => `<button class="mn-c" data-i="${i}"></button>`).join('');
      const cells = Array.from(g.children);
      function place(first) {
        const safe = new Set([first, ...nb(first)]); const pool = [...Array(N).keys()].filter((i) => !safe.has(i));
        mines = new Set(App.sample(pool, L.m));
        for (let i = 0; i < N; i++) num[i] = nb(i).filter((j) => mines.has(j)).length;
        tm = App.chrono(el.q('#tm'));
      }
      function paint(i) {
        const c = cells[i]; c.className = 'mn-c';
        if (open[i]) { c.classList.add('o'); c.innerHTML = num[i] ? `<span class="mn-n${num[i]}">${num[i]}</span>` : ''; }
        else if (flag[i]) { c.classList.add('f'); c.innerHTML = App.icon('flag', 18); }
        else c.innerHTML = '';
      }
      function reveal(i) {
        const st = [i];
        while (st.length) { const j = st.pop(); if (open[j] || flag[j]) continue; open[j] = true; opened++; paint(j); if (!num[j]) nb(j).forEach((x) => { if (!open[x]) st.push(x); }); }
      }
      function lose(i) {
        over = true; tm.stop(); App.sfx('boom'); App.vibe([120, 60, 200]);
        for (let j = 0; j < N; j++) {
          if (mines.has(j) && !flag[j]) { cells[j].className = 'mn-c mine' + (j === i ? ' boom' : ''); cells[j].innerHTML = App.icon('bomb', 18); }
          else if (!mines.has(j) && flag[j]) { cells[j].className = 'mn-c wrong'; cells[j].innerHTML = App.icon('x', 18); }
        }
        setTimeout(() => resolve({ ok: false, titre: 'Boum !', detail: `${opened} case${opened > 1 ? 's' : ''} ouverte${opened > 1 ? 's' : ''} sur ${N - L.m}.` }), 1300);
      }
      function check() {
        if (opened === N - L.m && !over) {
          over = true; const t = tm.stop(); App.sfx('good');
          mines.forEach((j) => { flag[j] = true; paint(j); });
          setTimeout(() => resolve({ ok: true, stars: t <= L.par ? 3 : t <= L.par * 2 ? 2 : 1, valeur: Math.round(t), detail: `Déminé en ${App.fmtTime(t)}.`, conseil: 'Les drapeaux et l’ouverture d’un coup font gagner du temps.' }), 900);
        }
      }
      function counts() { const f = flag.filter(Boolean).length; el.q('#fl').textContent = App.plur(f, 'drapeau', 'drapeaux'); el.q('#ml').textContent = App.plur(L.m - f, 'mine'); }
      function toggleFlag(i) { if (open[i]) return; flag[i] = !flag[i]; App.vibe(15); paint(i); counts(); }
      function tap(i, longp) {
        if (over) return;
        if (!mines) { if (flagMode || longp) return; place(i); }
        if ((flagMode || longp) && !open[i]) return toggleFlag(i);
        if (flag[i]) return;
        if (open[i]) { // ouverture d'un coup
          const ns = nb(i); if (!num[i] || ns.filter((j) => flag[j]).length !== num[i]) return;
          for (const j of ns) { if (!flag[j] && !open[j]) { if (mines.has(j)) return lose(j); reveal(j); } }
          App.sfx('tap'); return check();
        }
        if (mines.has(i)) return lose(i);
        reveal(i); App.vibe(8); check();
      }
      let lpT = null; let lpDone = false;
      g.addEventListener('pointerdown', (e) => { const c = e.target.closest('.mn-c'); if (!c) return; lpDone = false; clearTimeout(lpT); lpT = setTimeout(() => { lpDone = true; tap(+c.dataset.i, true); }, 420); });
      g.addEventListener('pointerup', () => clearTimeout(lpT));
      g.addEventListener('pointerleave', () => clearTimeout(lpT));
      g.addEventListener('click', (e) => { const c = e.target.closest('.mn-c'); if (!c || lpDone) { lpDone = false; return; } tap(+c.dataset.i, false); });
      g.addEventListener('contextmenu', (e) => e.preventDefault());
      el.tap = tap; el.state = () => ({ mines, open, num }); // tests
    });
  }
})();
