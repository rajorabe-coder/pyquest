import katex from 'katex';
import { useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react';
import { montrerSymbole } from './Definition.tsx';

/** Prépare une formule du contenu : chaque \sym{id}{...} devient une zone que l'on peut toucher. */
function preparer(latex: string, bloc: boolean) {
  const bornes = bloc ? '\\limits' : '\\nolimits';
  return latex
    .replace(/\\sym\{([a-z0-9-]+)\}\{(\\sum|\\prod|\\lim)\}/g, `\\mathop{\\htmlData{symbole=$1}{$2}}${bornes}`)
    .replace(/\\sym\{([a-z0-9-]+)\}/g, '\\htmlData{symbole=$1}');
}

export function rendreFormule(latex: string, bloc: boolean) {
  return katex.renderToString(preparer(latex, bloc), {
    displayMode: bloc,
    throwOnError: true,
    strict: false,
    trust: ({ command }) => command === '\\htmlData',
  });
}

/** En dessous, une formule serait trop petite : elle garde cette taille et défile. */
const ECHELLE_MIN = 0.75;

/** Réduit un peu une formule trop large pour l'écran. Une fin de formule cachée se remarque mal. */
function ajuster(cadre: HTMLElement) {
  let echelle = 1;
  // La largeur ne suit pas exactement la taille des lettres : on mesure de nouveau après chaque réduction.
  for (let essai = 0; essai < 4; essai++) {
    cadre.style.setProperty('--echelle', String(echelle));
    if (cadre.scrollWidth <= cadre.clientWidth || echelle === ECHELLE_MIN) return;
    echelle = Math.max(ECHELLE_MIN, echelle * (cadre.clientWidth / cadre.scrollWidth) * 0.985);
  }
}

export function Formule({ latex, bloc = false }: { latex: string; bloc?: boolean }) {
  const html = useMemo(() => rendreFormule(latex, bloc), [latex, bloc]);
  const cadre = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = cadre.current;
    if (!element) return;
    const refaire = () => ajuster(element);
    refaire();
    // Les lettres des formules arrivent parfois après le premier affichage.
    document.fonts.addEventListener('loadingdone', refaire);
    const suivi = new ResizeObserver(refaire);
    suivi.observe(element);
    return () => {
      document.fonts.removeEventListener('loadingdone', refaire);
      suivi.disconnect();
    };
  }, [html]);
  const toucher = (e: MouseEvent) => {
    const zone = (e.target as Element).closest<HTMLElement>('[data-symbole]');
    if (zone) montrerSymbole(zone.dataset.symbole!);
  };
  // Le HTML vient de KaTeX, à partir de nos propres fichiers de contenu.
  const contenu = { onClick: toucher, dangerouslySetInnerHTML: { __html: html } };
  return bloc ? <div ref={cadre} className="formule bloc" {...contenu} /> : <span className="formule" {...contenu} />;
}
