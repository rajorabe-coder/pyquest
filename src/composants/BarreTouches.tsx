// Barre de signes Python placée au-dessus du clavier de l'iPhone.
import type { EditorView } from '@codemirror/view';
import { useEffect, useSyncExternalStore, type SyntheticEvent } from 'react';
import { inserer } from './Editeur.tsx';

// Les premiers se voient sans faire défiler la barre : ce sont ceux des premières leçons.
const TOUCHES = ['Tab', '(', ')', '=', '"', '_', ':', '[', ']', "'", '{', '}', '#', '*', '/', ',', '.'];

interface Actif {
  vue: EditorView;
  executer: () => void;
}
let actif: Actif | null = null;
const abonnes = new Set<() => void>();
const changer = (a: Actif | null) => {
  actif = a;
  for (const f of abonnes) f();
};
let depart: ReturnType<typeof setTimeout> | undefined;
export const rejoindreEditeur = (vue: EditorView, executer: () => void) => {
  clearTimeout(depart);
  changer({ vue, executer });
};
/** La barre s'en va un peu après l'éditeur : sinon le menu du bas revient sous le doigt et prend l'appui à la place du bouton. */
export const quitterEditeur = (vue: EditorView) => {
  if (actif?.vue !== vue) return;
  clearTimeout(depart);
  depart = setTimeout(() => changer(null), 300);
};

/** Garde le curseur dans l'éditeur quand on touche un bouton, sinon le clavier se ferme. */
const retenir = (e: SyntheticEvent) => e.preventDefault();
const GARDER_CLAVIER = { onPointerDown: retenir, onMouseDown: retenir };

const tactile = () => matchMedia('(pointer: coarse)').matches;

export function BarreTouches() {
  const courant = useSyncExternalStore(
    (f) => (abonnes.add(f), () => void abonnes.delete(f)),
    () => actif,
  );
  const visible = courant !== null && tactile();

  // Sur iPhone, le clavier recouvre la page sans la redimensionner : on suit la zone visible.
  useEffect(() => {
    const zone = window.visualViewport;
    if (!visible || !zone) return;
    const racine = document.documentElement;
    const placer = () => {
      const cache = Math.max(0, window.innerHeight - zone.height - zone.offsetTop);
      racine.style.setProperty('--clavier', `${cache}px`);
    };
    racine.dataset.clavier = '';
    placer();
    zone.addEventListener('resize', placer);
    zone.addEventListener('scroll', placer);
    return () => {
      zone.removeEventListener('resize', placer);
      zone.removeEventListener('scroll', placer);
      delete racine.dataset.clavier;
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="barre-touches" role="toolbar" aria-label="Signes Python">
      <div className="touches">
        {TOUCHES.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={s === 'Tab' ? 'Décaler la ligne' : s}
            {...GARDER_CLAVIER}
            onClick={() => inserer(courant.vue, s)}
          >
            {s}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="executer"
        {...GARDER_CLAVIER}
        onClick={() => {
          courant.vue.contentDOM.blur();
          courant.executer();
        }}
      >
        Exécuter
      </button>
    </div>
  );
}
