// Éditeur de code Python (CodeMirror 6), réglé pour le clavier de l'iPhone et du Mac.
import { closeBrackets, closeBracketsKeymap, insertBracket } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab, insertNewlineAndIndent } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { bracketMatching, HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Annotation, EditorState, Prec, StateEffect, StateField, type TransactionSpec } from '@codemirror/state';
import {
  Decoration,
  drawSelection,
  EditorView,
  keymap,
  lineNumbers,
  MatchDecorator,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { useEffect, useRef } from 'react';
import { quitterEditeur, rejoindreEditeur } from './BarreTouches.tsx';

const couleurs = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword], color: 'var(--code-mot)' },
  { tag: [t.string, t.special(t.string)], color: 'var(--code-texte)' },
  { tag: [t.number, t.bool, t.null], color: 'var(--code-nombre)' },
  { tag: t.comment, color: 'var(--code-commentaire)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'var(--code-fonction)' },
]);

/** Remplace la ponctuation « intelligente » d'iOS par les signes que Python comprend. */
const DROITS: Record<string, string> = { '“': '"', '”': '"', '„': '"', '‘': "'", '’': "'", '…': '...', '—': '--', '\u00a0': ' ' };
const ponctuationDroite = EditorState.transactionFilter.of((tr) => {
  if (!tr.docChanged || !tr.isUserEvent('input')) return tr;
  const corrections: TransactionSpec[] = [];
  tr.changes.iterChanges((_a, _b, debut, _fin, insere) => {
    const texte = insere.toString();
    for (const m of texte.matchAll(/[“”„‘’…—\u00a0]/g)) {
      const from = debut + m.index;
      corrections.push({ changes: { from, to: from + 1, insert: DROITS[m[0]]! }, sequential: true });
    }
  });
  return corrections.length ? [tr, ...corrections.reverse()] : tr;
});

const marquerLigne = StateEffect.define<number | null>();
const ligneErreur = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    for (const e of tr.effects) {
      if (!e.is(marquerLigne)) continue;
      if (e.value === null || e.value > tr.state.doc.lines) return Decoration.none;
      return Decoration.set([Decoration.line({ class: 'cm-ligne-erreur' }).range(tr.state.doc.line(e.value).from)]);
    }
    return tr.docChanged ? Decoration.none : deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const reperer = new MatchDecorator({ regexp: /_{3,}/g, decoration: Decoration.mark({ class: 'cm-trou' }) });
const trous = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(vue: EditorView) {
      this.decorations = reperer.createDeco(vue);
    }
    update(maj: ViewUpdate) {
      this.decorations = reperer.updateDeco(maj, this.decorations);
    }
  },
  { decorations: (p) => p.decorations },
);

/** Texte remplacé par l'app (« code de départ »), et non tapé par l'apprenant. */
const remplacement = Annotation.define<boolean>();

interface Props {
  code: string;
  etiquette: string;
  lectureSeule?: boolean;
  erreurLigne?: number | null;
  surChangement?: (code: string) => void;
  surExecution?: () => void;
}

export function Editeur({ code, etiquette, lectureSeule = false, erreurLigne = null, surChangement, surExecution }: Props) {
  const cadre = useRef<HTMLDivElement>(null);
  const vue = useRef<EditorView | null>(null);
  const rappels = useRef({ surChangement, surExecution });
  rappels.current = { surChangement, surExecution };
  const envoyes = useRef<string[]>([]);

  useEffect(() => {
    const v = new EditorView({
      parent: cadre.current!,
      state: EditorState.create({
        doc: code,
        extensions: [
          Prec.highest(
            keymap.of([{ key: 'Mod-Enter', run: () => (rappels.current.surExecution?.(), true) }]),
          ),
          lineNumbers(),
          python(),
          syntaxHighlighting(couleurs),
          indentUnit.of('    '),
          EditorState.tabSize.of(4),
          trous,
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            'aria-label': etiquette,
            autocapitalize: 'off',
            autocorrect: 'off',
            autocomplete: 'off',
            spellcheck: 'false',
            writingsuggestions: 'false',
          }),
          lectureSeule
            ? [EditorState.readOnly.of(true), EditorView.editable.of(false)]
            : [
                history(),
                drawSelection(),
                bracketMatching(),
                closeBrackets(),
                ligneErreur,
                ponctuationDroite,
                keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
                EditorView.updateListener.of((maj) => {
                  if (!maj.docChanged || maj.transactions.some((tr) => tr.annotation(remplacement))) return;
                  const texte = maj.state.doc.toString();
                  envoyes.current.push(texte);
                  rappels.current.surChangement?.(texte);
                }),
                EditorView.domEventHandlers({
                  focus: (_e, view) => rejoindreEditeur(view, () => rappels.current.surExecution?.()),
                  blur: (_e, view) => quitterEditeur(view),
                }),
              ],
        ],
      }),
    });
    vue.current = v;
    return () => {
      quitterEditeur(v);
      v.destroy();
    };
    // L'éditeur est recréé seulement si son rôle change ; le texte suit l'effet ci-dessous.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etiquette, lectureSeule]);

  useEffect(() => {
    // Quand on tape vite, React rend avec un temps de retard : si ce texte vient de l'éditeur lui-même,
    // le remettre effacerait les dernières lettres.
    const echo = envoyes.current.lastIndexOf(code);
    if (echo >= 0) {
      envoyes.current.splice(0, echo + 1);
      return;
    }
    const v = vue.current;
    if (!v || v.state.doc.toString() === code) return;
    v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: code }, annotations: remplacement.of(true) });
  }, [code]);

  useEffect(() => {
    if (!lectureSeule) vue.current?.dispatch({ effects: marquerLigne.of(erreurLigne) });
  }, [erreurLigne, lectureSeule]);

  return <div ref={cadre} className={lectureSeule ? 'editeur lecture' : 'editeur'} />;
}

/** Insère le signe d'une touche de la barre, comme s'il était tapé au clavier. */
export function inserer(v: EditorView, signe: string) {
  if (signe === 'Tab') {
    indentWithTab.run!(v);
  } else if (signe === 'Entrée') {
    insertNewlineAndIndent(v);
  } else {
    const paire = insertBracket(v.state, signe);
    v.dispatch(paire ?? { ...v.state.replaceSelection(signe), userEvent: 'input.type', scrollIntoView: true });
  }
}
