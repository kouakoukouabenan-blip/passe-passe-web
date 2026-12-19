/* Awalé et Dames contre le téléphone, par niveaux : l'ordinateur devient plus fort à chaque niveau. */
(function () {
  const AW = [1, 2, 3, 4, 5, 6, 7, 8];
  const DA = [1, 2, 3, 4, 5];

  App.registerSolo({
    id: 'awale-solo', nom: 'Awalé', couleur: '#c9782e', icone: 'grip-horizontal', resume: 'Bats le téléphone, de plus en plus fort.',
    niveaux: AW.length, mieux: 'plus', fmt: (v) => `${v} graines`,
    regles: [
      'Les règles de l’Awalé du jeu de groupe : tu sèmes les graines d’un trou de ton côté, et tu ramasses quand ta dernière graine fait 2 ou 3 chez l’adversaire.',
      'Plus de 24 graines ramassées : tu gagnes.',
      'À chaque niveau, le téléphone réfléchit plus loin avant de jouer.',
      'Une victoire nette rapporte plus d’étoiles.',
    ],
    niveau: (k) => ({ but: 'Gagne contre le téléphone', detail: `Force de l’ordinateur : ${k} sur ${AW.length}.`, etoiles: ['Victoire', 'Avec 8 graines d’avance', 'Avec 16 graines d’avance'] }),
    jouer: async (k, ctx) => {
      const players = [{ nom: 'Toi', bot: false }, { nom: 'Téléphone', bot: true }];
      const r = await App.awaleGame({ players, first: App.rand(0, 1), depth: AW[k - 1], title: ctx.titre, sub: 'Toi en bas, le téléphone en haut', flat: true, back: ctx.back });
      const gap = r.store[0] - r.store[1];
      if (r.winner !== 0) return { ok: false, titre: r.winner < 0 ? 'Égalité' : 'Le téléphone gagne', detail: `Toi ${r.store[0]} graines, le téléphone ${r.store[1]}.` };
      return { ok: true, stars: gap >= 16 ? 3 : gap >= 8 ? 2 : 1, valeur: r.store[0], detail: `Toi ${r.store[0]} graines, le téléphone ${r.store[1]}.`, conseil: 'Garde des graines en réserve pour la fin de partie.' };
    },
  });

  App.registerSolo({
    id: 'dames-solo', nom: 'Dames', couleur: '#b0472f', icone: 'grid-3x3', resume: 'Damier de 100 cases contre le téléphone.',
    niveaux: DA.length, mieux: 'plus', fmt: (v) => `${v} pièces gardées`,
    regles: [
      'Les règles des Dames du jeu de groupe : prise obligatoire, on prend le plus de pièces possible, les dames volent.',
      'Tu as les blancs, en bas, et tu commences.',
      'À chaque niveau, le téléphone réfléchit plus loin avant de jouer.',
      'Plus il te reste de pièces à la fin, plus tu gagnes d’étoiles.',
    ],
    niveau: (k) => ({ but: 'Gagne contre le téléphone', detail: `Force de l’ordinateur : ${k} sur ${DA.length}.`, etoiles: ['Victoire', 'Avec 8 pièces gardées', 'Avec 12 pièces gardées'] }),
    jouer: async (k, ctx) => {
      const players = [{ nom: 'Toi', bot: false }, { nom: 'Téléphone', bot: true }];
      const r = await App.damesGame({ players, depth: DA[k - 1], title: ctx.titre, sub: 'Tu as les blancs, en bas', flat: true, back: ctx.back });
      if (r.winner !== 0) return { ok: false, titre: r.winner < 0 ? 'Partie nulle' : 'Le téléphone gagne', detail: `Il te restait ${r.left[0]} pièce${r.left[0] > 1 ? 's' : ''}, le téléphone ${r.left[1]}.` };
      const left = r.left[0];
      return { ok: true, stars: left >= 12 ? 3 : left >= 8 ? 2 : 1, valeur: left, detail: `Gagné avec ${left} pièce${left > 1 ? 's' : ''} sur le damier.`, conseil: 'Avance en groupe : une pièce seule se fait prendre.' };
    },
  });
})();
