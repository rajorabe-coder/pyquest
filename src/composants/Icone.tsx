// Icônes au trait, dessinées pour PyQuest dans un carré de 24. Une icône nomme une rubrique, jamais une simple décoration.
const TRACES = {
  parcours: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5v.1M4.5 12v.1M4.5 17.5v.1',
  reviser: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v4h-4M12 8v4l3 2',
  somme: 'M17 5H6l6 7-6 7h11M17 5v2M17 17v2',
  progres: 'M4 20h16M6.5 20v-6M12 20V9M17.5 20V4',
  reglages: 'M4 7h9M18.5 7H20M4 17h1.5M11 17h9M13.5 7a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M5.5 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  code: 'M8 7.5L3.5 12 8 16.5M16 7.5l4.5 4.5-4.5 4.5M13.5 5l-3 14',
  tableau: 'M4 5.5h16v13H4zM4 10h16M10 10v8.5',
  courbe: 'M4 4.5v15h16M7.5 15.5L18 7M8.5 10v.1M12.5 15.5v.1M15.5 6.5v.1',
  reseau: 'M5 8v.1M5 16v.1M12 5v.1M12 12v.1M12 19v.1M19 12v.1M6.5 8.5l4 3M6.5 15.5l4-3M6.5 7.5l4-2M6.5 16.5l4 2M13.7 12h3.6M13.5 6l4.2 4.7M13.5 18l4.2-4.7',
  etincelle: 'M12 3l2 6.5L20.5 12 14 14.5 12 21l-2-6.5L3.5 12 10 9.5z',
  boussole: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M15.5 8.5l-2 5-5 2 2-5z',
  telephone: 'M9.5 2.5h5A2.5 2.5 0 0 1 17 5v14a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 19V5a2.5 2.5 0 0 1 2.5-2.5zM11 18.5h2',
  ordinateur: 'M5 5.5h14v10H5zM2.5 19h19',
  echange: 'M4 8.5h14M14.5 5L18 8.5 14.5 12M20 15.5H6M9.5 12L6 15.5 9.5 19',
  diagnostic: 'M3 12h4l2.5-6.5 4.5 13 2.5-6.5H21',
  document: 'M6.5 3.5H14l4 4v13H6.5zM14 3.5v4h4M9.5 12.5H15M9.5 16H15',
  alerte: 'M12 4l9 16H3zM12 10v4M12 17v.1',
  retour: 'M14.5 5l-7 7 7 7',
  fermer: 'M6 6l12 12M18 6L6 18',
} as const;
export type NomIcone = keyof typeof TRACES;

export const Icone = ({ nom }: { nom: NomIcone }) => (
  <svg className="icone" viewBox="0 0 24 24" aria-hidden="true">
    <path d={TRACES[nom]} />
  </svg>
);

/** Icône blanche sur un carré de couleur. Une couleur par rubrique, la même partout dans l'app. */
export const Pastille = ({ nom, couleur }: { nom: NomIcone; couleur: string }) => (
  <span className="pastille" style={{ background: couleur }}>
    <Icone nom={nom} />
  </span>
);

/** Petite flèche d'une ligne qui ouvre un écran, ou qui se déplie. */
export const Chevron = () => (
  <svg className="chevron" viewBox="0 0 8 13" aria-hidden="true">
    <path d="M1.5 1.5l5 5-5 5" />
  </svg>
);

const MONDES: Record<number, { nom: NomIcone; couleur: string }> = {
  1: { nom: 'code', couleur: '#007aff' },
  2: { nom: 'tableau', couleur: '#34c759' },
  3: { nom: 'somme', couleur: '#ff9500' },
  4: { nom: 'courbe', couleur: '#af52de' },
  5: { nom: 'reseau', couleur: '#ff2d55' },
  6: { nom: 'etincelle', couleur: '#5856d6' },
};
export const PastilleMonde = ({ numero }: { numero: number }) => <Pastille {...MONDES[numero]!} />;
