import katex from 'katex';
import { useMemo, type MouseEvent } from 'react';
import { montrerSymbole } from './Definition.tsx';

/** Prépare une formule du contenu : chaque \sym{id}{...} devient une zone que l'on peut toucher. */
function preparer(latex: string, bloc: boolean) {
  const bornes = bloc ? '\\limits' : '\\nolimits';
  return latex
    .replace(/\\sym\{([a-z0-9-]+)\}\{(\\sum|\\prod)\}/g, `\\mathop{\\htmlData{symbole=$1}{$2}}${bornes}`)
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

export function Formule({ latex, bloc = false }: { latex: string; bloc?: boolean }) {
  const html = useMemo(() => rendreFormule(latex, bloc), [latex, bloc]);
  const toucher = (e: MouseEvent) => {
    const zone = (e.target as Element).closest<HTMLElement>('[data-symbole]');
    if (zone) montrerSymbole(zone.dataset.symbole!);
  };
  const Balise = bloc ? 'div' : 'span';
  // Le HTML vient de KaTeX, à partir de nos propres fichiers de contenu.
  return <Balise className={bloc ? 'formule bloc' : 'formule'} onClick={toucher} dangerouslySetInnerHTML={{ __html: html }} />;
}
