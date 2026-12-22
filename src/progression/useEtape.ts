import { useCallback, useEffect, useRef, useState } from 'react';
import { ecrireEtape, lireEtape, type ProgressionEtape } from './base.ts';

/** Charge la progression d'une étape et enregistre chaque changement. */
export function useEtape(id: string) {
  const [etape, setEtape] = useState<ProgressionEtape | null>(null);
  const actuelle = useRef<ProgressionEtape | null>(null);
  useEffect(() => {
    let vivant = true;
    void lireEtape(id).then((e) => {
      if (!vivant) return;
      actuelle.current = e;
      setEtape(e);
    });
    return () => {
      vivant = false;
    };
  }, [id]);
  const modifier = useCallback((changement: (e: ProgressionEtape) => ProgressionEtape) => {
    if (!actuelle.current) return;
    actuelle.current = changement(actuelle.current);
    setEtape(actuelle.current);
    void ecrireEtape(actuelle.current);
  }, []);
  return { etape, modifier };
}
