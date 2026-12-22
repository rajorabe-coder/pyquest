import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { nettoyer, telecharger } from '../horsligne/cache.ts';
import { abonner, executer, interrompre, lireEtat, preparer, type Etat, type Issue } from './atelier.ts';
import type { Bibliotheque } from './messages.ts';

let progres = 0;
let demarrage: Promise<void> | null = null;
const abonnesProgres = new Set<() => void>();

/** Télécharge Python une seule fois, puis démarre l'atelier. */
export function demarrerPython() {
  demarrage ??= telecharger('python', (p) => {
    progres = p;
    for (const a of abonnesProgres) a();
  })
    .then(nettoyer)
    // Le téléchargement anticipé est un confort : s'il échoue, l'atelier essaiera lui-même.
    .catch((e: unknown) => console.warn('Python non gardé hors ligne', e))
    .then(preparer);
  return demarrage;
}

export function useEtatPython(): { etat: Etat; progres: number } {
  const etat = useSyncExternalStore(abonner, lireEtat);
  const part = useSyncExternalStore(
    (f) => (abonnesProgres.add(f), () => void abonnesProgres.delete(f)),
    () => progres,
  );
  return { etat, progres: part };
}

/** Exécute du code et suit son affichage en direct. */
export function useExecution() {
  const [enCours, setEnCours] = useState(false);
  const [direct, setDirect] = useState('');
  const [issue, setIssue] = useState<Issue | null>(null);
  const monte = useRef(true);
  useEffect(() => {
    monte.current = true;
    void demarrerPython();
    return () => {
      monte.current = false;
    };
  }, []);
  const lancer = useCallback(
    async (demande: { code: string; tests?: { code: string }[]; bibliotheques?: Bibliotheque[] }) => {
      setEnCours(true);
      setDirect('');
      setIssue(null);
      await demarrerPython();
      const resultat = await executer(demande, (s) => monte.current && setDirect(s));
      if (monte.current) {
        setIssue(resultat);
        setEnCours(false);
      }
      return resultat;
    },
    [],
  );
  const oublier = useCallback(() => {
    setIssue(null);
    setDirect('');
  }, []);
  return { enCours, direct, issue, lancer, arreter: interrompre, oublier };
}
