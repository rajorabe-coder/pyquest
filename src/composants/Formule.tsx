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
  cadre.style.setProperty('--echelle', '1');
  const rapport = cadre.clientWidth / cadre.scrollWidth;
  if (rapport < 1) cadre.style.setProperty('--echelle', String(Math.max(ECHELLE_MIN, rapport * 0.985)));
}

export function Formule({ latex, bloc = false }: { latex: string; bloc?: boolean }) {
  const html = useMemo(() => rendreFormule(latex, bloc), [latex, bloc]);
  const cadre = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = cadre.current;
    if (!element) return;
    ajuster(element);
    // Les lettres des formules arrivent parfois juste après le premier affichage.
    void document.fonts?.ready.then(() => ajuster(element));
    const suivi = new ResizeObserver(() => ajuster(element));
    suivi.observe(element);
    return () => suivi.disconnect();
  }, [html]);
  const toucher = (e: MouseEvent) => {
    const zone = (e.target as Element).closest<HTMLElement>('[data-symbole]');
    if (zone) montrerSymbole(zone.dataset.symbole!);
  };
  // Le HTML vient de KaTeX, à partir de nos propres fichiers de contenu.
  const contenu = { onClick: toucher, dangerouslySetInnerHTML: { __html: html } };
  return bloc ? <div ref={cadre} className="formule bloc" {...contenu} /> : <span className="formule" {...contenu} />;
}
