// Test de positionnement : deux questions par étape, dans l'ordre du parcours.
import type { Lecon, Question } from '../schemas/contenu.ts';

/** `bibliotheques` : celles de la leçon, pour pouvoir lancer le code de la question. */
export type QuestionNotion = Question & { notion: string; bibliotheques?: Lecon['bibliotheques'] };
export interface EtapeAQuestions {
  id: string;
  titre: string;
  questions: QuestionNotion[];
}

export const QUESTIONS_PAR_ETAPE = 2;
/** Après trois étapes manquées de suite, la suite serait trop difficile : on s'arrête. */
export const ECHECS_POUR_ARRET = 3;

export interface Avancee {
  etape: number;
  question: number;
  validees: string[];
  echecs: number;
  fini: boolean;
}
export const debut: Avancee = { etape: 0, question: 0, validees: [], echecs: 0, fini: false };

/** Deux questions qui portent si possible sur deux notions différentes. */
export function choisirQuestions(questions: QuestionNotion[]): QuestionNotion[] {
  const premiere = questions[0];
  if (!premiere) return [];
  const autre = questions.findLast((q) => q.notion !== premiere.notion) ?? questions.at(-1)!;
  return autre === premiere ? [premiere] : [premiere, autre].slice(0, QUESTIONS_PAR_ETAPE);
}

/** Une étape est validée si toutes ses questions sont justes. À la première erreur, on passe à la suivante. */
export function avancer(a: Avancee, etapes: { id: string; questions: unknown[] }[], juste: boolean): Avancee {
  const courante = etapes[a.etape]!;
  if (juste && a.question + 1 < courante.questions.length) return { ...a, question: a.question + 1 };
  const echecs = juste ? 0 : a.echecs + 1;
  return {
    etape: a.etape + 1,
    question: 0,
    validees: juste ? [...a.validees, courante.id] : a.validees,
    echecs,
    fini: a.etape + 1 >= etapes.length || echecs >= ECHECS_POUR_ARRET,
  };
}
