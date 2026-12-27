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

/** La couleur autour de l'app (barre d'état de l'iPhone) suit le thème choisi, pas seulement celui de l'appareil. */
const FONDS = { clair: '#f2f2f7', sombre: '#000000' };
function poser(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    m.content = FONDS[theme === 'auto' ? (m.media.includes('dark') ? 'sombre' : 'clair') : theme];
  }
}

export function appliquerTheme(theme: Theme) {
  localStorage.setItem(CLE, theme);
  poser(theme);
  for (const a of abonnes) a();
}
export const initialiserTheme = () => poser(lire());
export const useTheme = () =>
  useSyncExternalStore(
    (f) => (abonnes.add(f), () => void abonnes.delete(f)),
    lire,
  );
