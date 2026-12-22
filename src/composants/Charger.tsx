import { useEffect, useState, type ReactNode } from 'react';

/** Affiche un contenu chargé à la demande. Pour changer de contenu, changer la propriété key. */
export function Charger<T>({ charger, echec, children }: { charger: () => Promise<T>; echec: ReactNode; children: (donnees: T) => ReactNode }) {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [rate, setRate] = useState(false);
  useEffect(() => {
    void charger().then(setDonnees, () => setRate(true));
    // Un seul chargement suffit : l'écran est recréé quand son adresse change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (rate) return echec;
  return donnees && children(donnees);
}
