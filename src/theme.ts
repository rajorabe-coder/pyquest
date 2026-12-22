import { useSyncExternalStore } from 'react';

export const THEMES = [
  { id: 'auto', nom: 'Automatique' },
  { id: 'clair', nom: 'Clair' },
  { id: 'sombre', nom: 'Sombre' },
] as const;
type Theme = (typeof THEMES)[number]['id'];

// localStorage plutôt qu'IndexedDB : le thème doit être connu avant le premier affichage.
const CLE = 'pyquest-theme';
const abonnes = new Set<() => void>();
const lire = (): Theme => THEMES.find((t) => t.id === localStorage.getItem(CLE))?.id ?? 'auto';

export function appliquerTheme(theme: Theme) {
  localStorage.setItem(CLE, theme);
  document.documentElement.dataset.theme = theme;
  for (const a of abonnes) a();
}
export const initialiserTheme = () => (document.documentElement.dataset.theme = lire());
export const useTheme = () =>
  useSyncExternalStore(
    (f) => (abonnes.add(f), () => void abonnes.delete(f)),
    lire,
  );
