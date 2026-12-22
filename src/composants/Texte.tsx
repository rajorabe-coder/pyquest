// Affiche les textes du contenu. Mise en forme acceptée : paragraphes, listes « - » ou « 1. »,
// **gras**, `code`, $formule$, $$formule centrée$$ et blocs de code entre deux lignes de ```.
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { Formule } from './Formule.tsx';
import { typographie } from './typographie.ts';

export function EnLigne({ children }: { children: string }) {
  const morceaux = children.split(/(`[^`]+`|\*\*.+?\*\*|\$[^$]+\$)/g);
  return morceaux.map((m, i): ReactNode => {
    if (m.startsWith('`') && m.length > 2) return <code key={i}>{m.slice(1, -1)}</code>;
    if (m.startsWith('**') && m.length > 4) return <strong key={i}><EnLigne>{m.slice(2, -2)}</EnLigne></strong>;
    if (m.startsWith('$') && m.length > 2) return <Formule key={i} latex={m.slice(1, -1)} />;
    return <Fragment key={i}>{typographie(m)}</Fragment>;
  });
}

/** Lignes de code à lire. Une ligne trop longue passe à la suite sous son propre décalage. */
export function Lignes({ children }: { children: string }) {
  return children.split('\n').map((l, i) => (
    <code key={i} className="ligne" style={{ '--retrait': `${/^ */.exec(l)![0].length + 2}ch` } as CSSProperties}>
      {l || ' '}
    </code>
  ));
}

export function Texte({ children }: { children: string }) {
  // Un bloc de code peut contenir des lignes vides : on le met de côté avant de couper en paragraphes.
  const blocs = children.trim().split(/^(```\n[\s\S]*?\n```)$/m).flatMap((m) => (m.startsWith('```') ? [m] : m.trim().split(/\n\s*\n/))).filter(Boolean);
  return blocs.map((bloc, i) => {
    if (bloc.startsWith('```')) return <pre key={i} className="extrait"><Lignes>{bloc.slice(4, -4)}</Lignes></pre>;
    const centree = /^\$\$([\s\S]+)\$\$$/.exec(bloc.trim());
    if (centree) return <Formule key={i} latex={centree[1]!} bloc />;
    const lignes = bloc.split('\n');
    const puces = lignes.every((l) => /^- /.test(l));
    const numeros = lignes.every((l) => /^\d+\. /.test(l));
    if (puces || numeros) {
      const Liste = puces ? 'ul' : 'ol';
      return (
        <Liste key={i}>
          {lignes.map((l, j) => (
            <li key={j}>
              <EnLigne>{l.replace(/^(- |\d+\. )/, '')}</EnLigne>
            </li>
          ))}
        </Liste>
      );
    }
    return (
      <p key={i}>
        <EnLigne>{lignes.join(' ')}</EnLigne>
      </p>
    );
  });
}
