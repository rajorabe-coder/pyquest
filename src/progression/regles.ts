// Règles du jeu : points, niveaux, semaines, révisions, badges.
// Tout est calculé à partir de deux choses gardées sur l'appareil : le suivi des étapes et les
// réponses aux révisions. Changer une règle ici n'abîme donc aucune progression existante.
import type { Badges, Parcours } from '../schemas/contenu.ts';

export interface SuiviExercice {
  reussi: string | null;
  indices: number;
  solutionVue: boolean;
  /** Première réussite, gardée quand on refait l'exercice sans aide. */
  avant?: string;
}

export interface ProgressionEtape {
  id: string;
  /** Page atteinte dans l'étape. */
  position: number;
  terminee: string | null;
  exercices: Record<string, SuiviExercice>;
  brouillons: Record<string, string>;
  /** Étape validée par le test de positionnement, sans être suivie. */
  parTest?: boolean;
  modifie?: string;
}

export interface Reponse {
  /** notion|date */
  id: string;
  notion: string;
  le: string;
  juste: boolean;
}

export interface Progression {
  etapes: Record<string, ProgressionEtape>;
  reponses: Reponse[];
}

export type EtapeParcours = Parcours['mondes'][number]['etapes'][number];

export const suiviVide: SuiviExercice = { reussi: null, indices: 0, solutionVue: false };
export const etapeVide = (id: string): ProgressionEtape => ({ id, position: 0, terminee: null, exercices: {}, brouillons: {} });

// --- Dates, dans l'heure de l'appareil ---------------------------------------------------------

const deuxChiffres = (n: number) => String(n).padStart(2, '0');
/** Jour local au format 2026-12-22 : ces textes se comparent dans l'ordre des dates. */
export const jour = (d: Date) => `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;
const depuisJour = (j: string) => {
  const [a, m, d] = j.split('-').map(Number);
  return new Date(a!, m! - 1, d);
};
export function ajouterJours(j: string, n: number) {
  const d = depuisJour(j);
  d.setDate(d.getDate() + n);
  return jour(d);
}
export const ecartJours = (de: string, a: string) =>
  Math.round((depuisJour(a).getTime() - depuisJour(de).getTime()) / 86_400_000);
/** Lundi de la semaine d'un jour. */
export const lundi = (j: string) => ajouterJours(j, -((depuisJour(j).getDay() + 6) % 7));
const jourDe = (iso: string) => jour(new Date(iso));

// --- Points ------------------------------------------------------------------------------------

const POINTS = { exercice: 10, indice: 2, avecSolution: 2, etape: 20, exerciceBoss: 20, indiceBoss: 4, avecSolutionBoss: 4, boss: 50, juste: 5, faux: 2 };

export function pointsExercice(s: SuiviExercice, boss = false) {
  if (!s.reussi && !s.avant) return 0;
  const avecSolution = boss ? POINTS.avecSolutionBoss : POINTS.avecSolution;
  if (!s.reussi || s.solutionVue) return avecSolution;
  return boss ? POINTS.exerciceBoss - POINTS.indiceBoss * s.indices : POINTS.exercice - POINTS.indice * s.indices;
}

/** Une étape rapporte ses points de fin quand tous ses exercices sont réussis. Le test de positionnement n'en rapporte pas. */
export function pointsEtape(e: ProgressionEtape, boss = false) {
  const suivis = Object.values(e.exercices);
  const complete = Boolean(e.terminee) && !e.parTest && suivis.length > 0 && suivis.every((s) => s.reussi || s.avant);
  return suivis.reduce((t, s) => t + pointsExercice(s, boss), 0) + (complete ? (boss ? POINTS.boss : POINTS.etape) : 0);
}

export const pointsReponse = (juste: boolean) => (juste ? POINTS.juste : POINTS.faux);
export const estBoss = (id: string) => id.startsWith('boss-');

export const pointsTotal = (p: Progression) =>
  Object.values(p.etapes).reduce((t, e) => t + pointsEtape(e, estBoss(e.id)), 0) +
  p.reponses.reduce((t, r) => t + pointsReponse(r.juste), 0);

// --- Niveaux -----------------------------------------------------------------------------------

export const TITRES = ['Apprenti', 'Aide', 'Compagnon', 'Chef d’équipe', 'Chef de chantier', 'Conducteur de travaux', 'Ingénieur', 'Architecte'];
/** Points nécessaires pour atteindre un niveau : 0, 100, 250, 450, 700… */
export const seuil = (niveau: number) => 25 * (niveau - 1) * (niveau + 2);

export function niveau(points: number) {
  let n = 1;
  while (points >= seuil(n + 1)) n++;
  return {
    numero: n,
    titre: TITRES[Math.min(Math.floor((n - 1) / 2), TITRES.length - 1)]!,
    depuis: points - seuil(n),
    taille: seuil(n + 1) - seuil(n),
  };
}

// --- Semaines ----------------------------------------------------------------------------------

export const JOURS_PAR_SEMAINE = 3;

/** Jours où l'on a réussi un exercice, terminé une étape ou répondu à une révision. */
export function joursActifs(p: Progression) {
  const dates = p.reponses.map((r) => r.le);
  for (const e of Object.values(p.etapes)) {
    if (e.terminee) dates.push(e.terminee);
    for (const s of Object.values(e.exercices)) dates.push(...[s.reussi, s.avant].filter((d) => d != null));
  }
  return new Set(dates.map(jourDe));
}

/** Une semaine compte dès 3 jours actifs. La semaine en cours ne casse jamais la série. */
export function semaines(p: Progression, maintenant: Date) {
  const actifs = joursActifs(p);
  const nombre = (debut: string) => Array.from({ length: 7 }, (_, i) => actifs.has(ajouterJours(debut, i)));
  const courante = lundi(jour(maintenant));
  const jours = nombre(courante);
  const validee = (l: boolean[]) => l.filter(Boolean).length >= JOURS_PAR_SEMAINE;
  let serie = validee(jours) ? 1 : 0;
  for (let debut = ajouterJours(courante, -7); validee(nombre(debut)); debut = ajouterJours(debut, -7)) serie++;
  return { jours, faits: jours.filter(Boolean).length, serie };
}

// --- Révisions ---------------------------------------------------------------------------------

/** Jours avant la prochaine révision. Une bonne réponse passe au suivant, une mauvaise revient au premier. */
export const PALIERS = [1, 3, 7, 21];
const SANS_DIFFICULTE = 2;

/** Une étape a posé problème si un exercice a été passé, réussi plus tard, ou beaucoup aidé. */
export const difficile = (e: ProgressionEtape) =>
  Object.values(e.exercices).some((s) => {
    const reussite = s.avant ?? s.reussi;
    return !reussite || s.solutionVue || s.indices >= 2 || Boolean(s.avant) || (e.terminee !== null && reussite > e.terminee);
  });

export type EtatNotion = 'a-decouvrir' | 'en-cours' | 'a-revoir' | 'apprise' | 'acquise';

export interface SuiviNotion {
  notion: string;
  etape: string;
  etat: EtatNotion;
  /** Jour de la prochaine révision, ou null s'il n'y en a pas. */
  echeance: string | null;
  reponses: number;
}

export function suivreNotion(notion: string, etape: string, p: Progression, aujourdhui: string): SuiviNotion {
  const e = p.etapes[etape];
  const base = { notion, etape, reponses: 0 };
  if (!e?.terminee) return { ...base, etat: e ? 'en-cours' : 'a-decouvrir', echeance: null };
  let palier = difficile(e) ? 0 : SANS_DIFFICULTE;
  let echeance: string | null = ajouterJours(jourDe(e.terminee), PALIERS[palier]!);
  let confirmee = false;
  const reponses = p.reponses.filter((r) => r.notion === notion).sort((a, b) => (a.le < b.le ? -1 : 1));
  for (const r of reponses) {
    const le = jourDe(r.le);
    if (!r.juste) {
      palier = 0;
      echeance = ajouterJours(le, PALIERS[0]!);
      confirmee = false;
    } else if (echeance !== null && le >= echeance) {
      // Une bonne réponse donnée en avance est un entraînement : elle ne repousse pas la révision.
      palier++;
      echeance = palier < PALIERS.length ? ajouterJours(le, PALIERS[palier]!) : null;
      confirmee = true;
    }
  }
  const due = echeance !== null && echeance <= aujourdhui;
  const rate = reponses.length > 0 && !reponses.at(-1)!.juste;
  return { ...base, reponses: reponses.length, echeance, etat: due || rate ? 'a-revoir' : confirmee ? 'acquise' : 'apprise' };
}

export function suivreNotions(etapes: Pick<EtapeParcours, 'id' | 'enseigne'>[], p: Progression, maintenant: Date) {
  const aujourdhui = jour(maintenant);
  return etapes.flatMap((e) => e.enseigne.map((n) => suivreNotion(n, e.id, p, aujourdhui)));
}

/** Notions à revoir aujourd'hui, la plus en retard d'abord. */
export const dues = (suivis: SuiviNotion[], maintenant: Date) =>
  suivis
    .filter((s) => s.echeance !== null && s.echeance <= jour(maintenant))
    .sort((a, b) => a.echeance!.localeCompare(b.echeance!));

// --- Badges ------------------------------------------------------------------------------------

export type EtatBadge = 'a-gagner' | 'obtenu' | 'confirme';

const sansSolution = (e: ProgressionEtape | undefined) =>
  Boolean(e?.terminee) && !e!.parTest && Object.keys(e!.exercices).length > 0 && Object.values(e!.exercices).every((s) => s.reussi && !s.solutionVue);

export function etatBadge(badge: Badges[number], suivis: SuiviNotion[], p: Progression): { etat: EtatBadge; faites: number; total: number } {
  if (badge.boss) {
    const obtenu = sansSolution(p.etapes[badge.boss]);
    return { etat: obtenu ? 'confirme' : 'a-gagner', faites: obtenu ? 1 : 0, total: 1 };
  }
  const miennes = suivis.filter((s) => badge.notions.includes(s.notion));
  const acquises = miennes.filter((s) => s.etat === 'acquise').length;
  // Une notion compte si ses exercices ont été réussis sans la solution, ou si une révision l'a prouvée.
  const faites = miennes.filter((s) => sansSolution(p.etapes[s.etape]) || s.etat === 'acquise').length;
  const total = badge.notions.length;
  return { etat: faites < total ? 'a-gagner' : acquises === total ? 'confirme' : 'obtenu', faites, total };
}
