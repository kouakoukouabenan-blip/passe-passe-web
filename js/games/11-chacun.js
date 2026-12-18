/* Chacun son tour — une histoire écrite à plusieurs, chacun ne voit que la phrase d’avant. */
(function () {
  const C = '#8fbf4a';

  App.css(`
  .chacun-prev{background:var(--card);border-radius:22px;padding:18px 18px 20px;margin-bottom:16px}
  .chacun-prev .q{font-size:19px;line-height:1.5;margin-top:8px;color:var(--tx);word-break:break-word}
  .chacun-prev h3{font-size:22px;margin-top:6px}
  .chacun-count{text-align:right;color:var(--tx3);font-size:13px;margin:6px 4px 0}
  .chacun-count.low{color:#ffb86b}
  .chacun-tit{margin-bottom:10px}
  .chacun-tit .field{height:48px;font-size:16px}
  .chacun-read{padding:4px 2px 8px}
  .chacun-read h1{font-size:30px;font-weight:800;letter-spacing:-.02em;margin-bottom:16px;color:var(--c)}
  .chacun-read .txt{font-size:20px;line-height:1.65;color:var(--tx)}
  .chacun-read .txt p{margin:0 0 14px}
  .chacun-read .txt .by{display:block;font-size:13px;font-weight:700;color:var(--c);letter-spacing:.04em;text-transform:uppercase;margin-bottom:2px}
  .chacun-read .txt .debut{color:var(--tx2);font-style:italic}
  .chacun-foot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;width:100%}
  .chacun-foot .btn{height:54px;font-size:15.5px;padding:0 10px;gap:7px;min-width:0}
  .chacun-foot .btn.tool{height:62px;flex-direction:column;gap:3px;font-size:14px;background:var(--card)}
  .chacun-tools{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 18px}
  .chacun-tools .btn{height:38px;font-size:14px;border-radius:12px;padding:0 12px}
  .chacun-tools .btn.on{background:var(--c-soft);color:var(--c)}
  .chacun-lib .item small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  `);

  App.register({
    id: 'chacun', nom: 'Chacun son tour', couleur: C, icone: 'scroll-text', cats: ['creatif'],
    resume: 'Une histoire à plusieurs mains, à l’aveugle.',
    accroche: 'Chacun écrit la suite de l’histoire en ne voyant que la phrase d’avant. À la fin, on lit tout à voix haute.',
    joueurs: [3, 20], duree: '10 à 20 min',
    regles: [
      'Le premier joueur découvre le début de l’histoire et écrit la phrase suivante.',
      'Le téléphone passe : chacun ne voit que la phrase d’avant, et écrit la suite.',
      'Le tout dernier joueur écrit la fin de l’histoire.',
      'À la fin, on lit toute l’histoire à voix haute. Fous rires garantis.',
    ],
    options: [
      { id: 'tours', label: 'Tours', def: 2, values: [{ v: 2, label: '2' }, { v: 3, label: '3' }, { v: 4, label: '4' }], hint: 'Nombre de phrases écrites par chaque joueur.' },
      { id: 'depart', label: 'Départ', def: 'debut', values: [{ v: 'debut', label: 'Un début d’histoire' }, { v: 'blanc', label: 'Page blanche' }] },
    ],
    run,
  });

  function write(o) {
    return new Promise((res) => {
      const el = App.screen({ color: C, title: o.title, sub: o.sub, body: `${o.html}${o.askTitle ? `<div class="chacun-tit"><p class="label" style="margin:0 2px 8px">Titre (facultatif)</p><input class="field" id="tt" maxlength="60" placeholder="Le titre de l’histoire" autocomplete="off"></div>` : ''}<p class="label" style="margin:0 2px 8px">${App.esc(o.label)}</p><textarea class="field" id="f" maxlength="200" placeholder="${App.esc(o.placeholder || 'Écris ta phrase…')}"></textarea><p class="chacun-count" id="cnt">0 / 200</p>`, footer: App.btn('Valider', 'ok', { cls: 'primary huge wide', icon: 'check' }) }, {
        ok: () => {
          const f = el.q('#f'); const v = f.value.replace(/\s+/g, ' ').trim();
          if (!v) { f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 400); return; }
          f.blur(); App.sfx('tap');
          res({ text: v, title: o.askTitle ? el.q('#tt').value.replace(/\s+/g, ' ').trim() : '' });
        },
      });
      const f = el.q('#f'); const cnt = el.q('#cnt');
      f.addEventListener('input', () => { cnt.textContent = `${f.value.length} / 200`; cnt.classList.toggle('low', f.value.length > 180); });
      setTimeout(() => { if (el.alive()) f.focus(); }, 250);
    });
  }

  async function run(ctx) {
    const P = ctx.players; const N = P.length * ctx.opts.tours;
    let titre = ''; let debut = '';
    if (ctx.opts.depart === 'debut') {
      const h = App.draw('histoires', window.DATA.histoires || []);
      if (h) { titre = h.titre || ''; debut = h.debut || ''; }
    }
    const parts = []; // { t, a }
    for (let i = 0; i < N; i++) {
      const p = P[i % P.length];
      const last = i === N - 1;
      await App.pass(p, { color: C, note: last ? 'Tu vas écrire la fin de l’histoire' : `Phrase ${i + 1} sur ${N}` });
      let html; let askTitle = false; let label = last ? 'Écris la fin de l’histoire' : 'Écris la suite';
      if (i === 0 && debut) {
        html = `<div class="chacun-prev"><p class="label">Le début</p><h3>${App.esc(titre)}</h3><p class="q">${App.esc(debut)}</p></div>`;
      } else if (i === 0) {
        html = `<div class="chacun-prev"><p class="label">Page blanche</p><p class="q">C’est toi qui lances l’histoire. Où sommes-nous, qui est là, que se passe-t-il ?</p></div>`;
        askTitle = true; label = 'Écris la première phrase';
      } else {
        html = `<div class="chacun-prev"><p class="label">La phrase d’avant</p><p class="q">${App.esc(parts[i - 1].t)}</p></div>`;
      }
      const r = await write({ title: last ? 'Le mot de la fin' : `Phrase ${i + 1} sur ${N}`, sub: `${p}, cache bien l’écran`, html, label, askTitle, placeholder: last ? 'Et c’est ainsi que…' : 'Écris ta phrase…' });
      if (askTitle && r.title) titre = r.title;
      parts.push({ t: r.text, a: p });
    }
    if (!titre) titre = 'Notre histoire';
    App.awake(false); App.game = null;
    App.sfx('win');
    const story = { titre, debut, parts, date: Date.now(), joueurs: P.slice() };
    endScreen(ctx, story);
  }

  function storyHtml(s, authors) {
    return `<div class="chacun-read"><h1>${App.esc(s.titre)}</h1><div class="txt">${s.debut ? `<p class="debut">${authors ? '<span class="by">Le début</span>' : ''}${App.esc(s.debut)}</p>` : ''}${s.parts.map((x) => `<p>${authors ? `<span class="by">${App.esc(x.a)}</span>` : ''}${App.esc(x.t)}</p>`).join('')}</div></div>`;
  }
  function storyText(s) { return [s.titre + '.', s.debut].concat(s.parts.map((x) => x.t)).filter(Boolean).join(' '); }

  function readerScreen(o) {
    // o : { story, back, title, footer extra, saved, onSave, ctx }
    let authors = false; let reading = false; let el;
    function stopRead() { if (reading) { reading = false; App.hush(); } }
    function render() {
      const st = el ? el.q('.body').scrollTop : 0;
      const n = (App.S.stories || []).length;
      const foot = o.final
        ? `<div class="chacun-foot">${reading ? App.btn('Arrêter', 'read', { cls: 'tool', icon: 'circle-stop' }) : App.btn('Lire à voix haute', 'read', { cls: 'tool', icon: 'volume-2' })}${o.saved() ? App.btn('Gardée', 'save', { cls: 'tool', icon: 'check', disabled: true }) : App.btn('Garder l’histoire', 'save', { cls: 'tool', icon: 'bookmark' })}${App.btn('Accueil', 'home', { cls: 'ghost', icon: 'house' })}${App.btn('Rejouer', 'again', { cls: 'primary', icon: 'rotate-ccw' })}</div>`
        : `<div class="chacun-foot">${reading ? App.btn('Arrêter', 'read', { cls: 'tool', icon: 'circle-stop' }) : App.btn('Lire à voix haute', 'read', { cls: 'tool', icon: 'volume-2' })}${App.btn('Retirer', 'del', { cls: 'tool', icon: 'trash-2' })}</div>`;
      el = App.screen({
        color: C, title: o.title, sub: o.sub, backIcon: o.final ? 'x' : 'arrow-left',
        back: () => { stopRead(); o.back(); },
        right: o.final ? `<button class="rbtn" data-act="lib" aria-label="Nos histoires">${App.icon('library', 21)}</button>` : '',
        body: `<div class="chacun-tools">${authors ? App.btn('Cacher les auteurs', 'auth', { cls: 'on', icon: 'eye-off' }) : App.btn('Voir les auteurs', 'auth', { icon: 'users' })}</div>${storyHtml(o.story, authors)}${o.final ? `<div class="mt">${App.btn(`Nos histoires${n ? ` (${n})` : ''}`, 'lib', { cls: 'ghost wide', icon: 'library' })}</div>` : ''}`,
        footer: foot,
      }, {
        auth: () => { authors = !authors; render(); },
        read: () => {
          if (reading) { stopRead(); render(); return; }
          if (!App.S.settings.voice) { App.toast('Active la voix du meneur dans les réglages.'); return; }
          reading = true; render();
          const t0 = Date.now();
          App.say(storyText(o.story)).then((ok) => {
            if (!reading) return;
            reading = false;
            if (!ok && Date.now() - t0 < 1500) App.toast('La lecture à voix haute ne marche pas sur ce téléphone.');
            if (el.alive()) render();
          });
        },
        save: () => { o.onSave(); App.toast('Histoire gardée'); render(); },
        del: async () => { if (await App.confirm({ title: 'Retirer cette histoire ?', text: 'Elle ne sera plus dans vos histoires.', ok: 'Retirer', danger: true, color: C })) { o.onDelete(); } },
        lib: () => { stopRead(); o.lib(); },
        home: () => { stopRead(); App.home(); },
        again: () => { stopRead(); App.setupGame(o.ctx.game, o.ctx.conf); },
      });
      el.q('.body').scrollTop = st;
    }
    render();
  }

  function endScreen(ctx, story) {
    const saved = () => (App.S.stories || []).includes(story);
    const show = () => readerScreen({
      final: true, story, ctx, title: 'Votre histoire', sub: `${story.parts.length} phrases · ${story.joueurs.length} auteurs`,
      back: () => App.home(),
      saved,
      onSave: () => { if (saved()) return; App.S.stories = [story].concat(App.S.stories || []).slice(0, 20); App.save(); },
      lib: () => library(show),
    });
    show();
  }

  function library(back) {
    const list = App.S.stories || [];
    const fmt = (d) => { try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
    App.screen({ color: C, title: 'Nos histoires', sub: list.length ? `${list.length} histoire${list.length > 1 ? 's' : ''} gardée${list.length > 1 ? 's' : ''}` : '', cls: 'chacun-lib', back, body: list.length ? `<div class="list">${list.map((s, i) => `<button class="item" data-act="open" data-arg="${i}"><span class="av" style="background:var(--card2);color:var(--c)">${App.icon('book-open', 20)}</span><span class="tx"><b>${App.esc(s.titre)}</b><small>${App.esc(fmt(s.date))} · ${App.esc((s.joueurs || []).join(', '))}</small></span>${App.icon('chevron-right', 20, 'dim')}</button>`).join('')}</div><p class="hint center mt">Les 20 dernières histoires gardées restent ici.</p>` : `<div class="center" style="padding-top:60px"><span class="dim">${App.icon('library', 44)}</span><p class="mid mt">Aucune histoire gardée</p><p class="muted" style="margin-top:8px">Touche « Garder l’histoire » à la fin d’une partie pour la retrouver ici.</p></div>` }, {
      open: (i) => {
        const s = list[+i]; if (!s) return;
        readerScreen({ story: s, title: 'Nos histoires', sub: fmt(s.date), back: () => library(back), lib: () => library(back), onDelete: () => { App.S.stories = (App.S.stories || []).filter((x) => x !== s); App.save(); App.toast('Histoire retirée'); library(back); } });
      },
    });
  }
})();
