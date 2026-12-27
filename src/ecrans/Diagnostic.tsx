// Page de diagnostic : vérifie sur l'appareil que Python, les bibliothèques, l'arrêt et le hors-ligne marchent.
import { useState } from 'react';
import { demanderStockageDurable, estDisponible, telecharger, type Groupe } from '../horsligne/cache.ts';
import { executer, type Issue } from '../python/atelier.ts';
import { demarrerPython } from '../python/usePython.ts';
import type { Bibliotheque } from '../python/messages.ts';

type Etat = 'attente' | 'encours' | 'ok' | 'non';
interface Ligne {
  nom: string;
  etat: Etat;
  detail: string;
}

interface Essai {
  nom: string;
  groupe: Groupe;
  bibliotheques: Bibliotheque[];
  code: string;
  attendu: string;
}

// Chaque essai fait un vrai calcul, dont le résultat est connu d'avance.
const ESSAIS: Essai[] = [
  { nom: 'Python', groupe: 'python', bibliotheques: [], code: 'print(sum(range(101)))', attendu: '5050' },
  {
    nom: 'numpy',
    groupe: 'numpy',
    bibliotheques: ['numpy'],
    code: 'import numpy as np\na = np.arange(6).reshape(2, 3)\nprint((a @ a.T).sum())',
    attendu: '83',
  },
  {
    nom: 'pandas',
    groupe: 'pandas',
    bibliotheques: ['pandas'],
    code: 'import pandas as pd\nd = pd.DataFrame({"depot": ["A", "B", "A"], "stock": [10, 5, 7]})\nprint(d.groupby("depot")["stock"].sum()["A"])',
    attendu: '17',
  },
  {
    nom: 'matplotlib',
    groupe: 'matplotlib',
    bibliotheques: ['matplotlib'],
    code: 'import matplotlib.pyplot as plt\nplt.bar(["A", "B"], [17, 5])\nprint("graphique")',
    attendu: 'graphique',
  },
  {
    nom: 'scikit-learn',
    groupe: 'scikit-learn',
    bibliotheques: ['numpy', 'scikit-learn'],
    code: `import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
x = np.arange(20).reshape(-1, 1)
print(round(LinearRegression().fit(x, 3 * x[:, 0] + 2).coef_[0], 6))
alea = np.random.default_rng(0)
grand = alea.normal(size=(2000, 8))
RandomForestRegressor(n_estimators=50, random_state=0).fit(grand, grand[:, 0])`,
    attendu: '3.0',
  },
];

const duree = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

function appareil() {
  const ua = navigator.userAgent;
  const installee =
    matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  return {
    installee,
    nom: /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || navigator.maxTouchPoints > 1 ? 'iPad ou tactile' : 'Ordinateur',
    safari: /Version\/([\d.]+).*Safari/.exec(ua)?.[1],
    ua,
  };
}

export function Diagnostic() {
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [enCours, setEnCours] = useState(false);
  const [fini, setFini] = useState(false);
  const [copie, setCopie] = useState('');

  async function lancer() {
    const infos = appareil();
    const l: Ligne[] = [
      { nom: 'Appareil', etat: 'ok', detail: `${infos.nom}${infos.safari ? `, Safari ${infos.safari}` : ''}, ${infos.installee ? 'app installée' : 'dans le navigateur'}` },
      { nom: 'Stockage durable', etat: 'attente', detail: '' },
      ...ESSAIS.map((e): Ligne => ({ nom: e.nom, etat: 'attente', detail: '' })),
      { nom: 'Arrêt d’une boucle infinie', etat: 'attente', detail: '' },
      { nom: 'Python après l’arrêt', etat: 'attente', detail: '' },
      { nom: 'Prêt pour le hors-ligne', etat: 'attente', detail: '' },
    ];
    const noter = (i: number, etat: Etat, detail: string) => {
      l[i] = { ...l[i]!, etat, detail };
      setLignes([...l]);
    };
    setEnCours(true);
    setFini(false);
    setCopie('');

    const durable = await demanderStockageDurable().catch(() => false);
    noter(1, durable ? 'ok' : 'non', durable ? 'accordé' : infos.installee ? 'refusé par l’appareil' : 'refusé : installe l’app pour l’obtenir');

    let i = 2;
    for (const essai of ESSAIS) {
      noter(i, 'encours', 'téléchargement');
      const debut = performance.now();
      try {
        await telecharger(essai.groupe, (p) => noter(i, 'encours', `téléchargement ${Math.round(p * 100)} %`));
        const recu = performance.now();
        noter(i, 'encours', 'calcul');
        await demarrerPython();
        const issue = await executer({ code: essai.code, bibliotheques: essai.bibliotheques });
        const total = performance.now();
        noter(i, juste(issue, essai.attendu) ? 'ok' : 'non', resumer(issue, essai.attendu, recu - debut, total - recu));
      } catch (e) {
        noter(i, 'non', String(e));
      }
      i++;
    }

    noter(i, 'encours', 'patiente 10 secondes');
    const debut = performance.now();
    const boucle = await executer({ code: 'while True:\n    pass' });
    noter(i, boucle.type === 'delai' ? 'ok' : 'non', boucle.type === 'delai' ? `arrêtée après ${duree(performance.now() - debut)}` : `réponse inattendue : ${boucle.type}`);
    i++;

    noter(i, 'encours', 'relance');
    const relance = performance.now();
    const apres = await executer({ code: 'print(6 * 7)' });
    noter(i, juste(apres, '42') ? 'ok' : 'non', juste(apres, '42') ? `relancé en ${duree(performance.now() - relance)}` : resumer(apres, '42', 0, 0));
    i++;

    const gardes = await Promise.all(ESSAIS.map((e) => estDisponible(e.groupe).catch(() => false)));
    const manquants = ESSAIS.filter((_, j) => !gardes[j]).map((e) => e.nom);
    const ouvrier = Boolean(navigator.serviceWorker?.controller);
    noter(
      i,
      ouvrier && manquants.length === 0 ? 'ok' : 'non',
      !ouvrier
        ? 'recharge la page, puis relance le test'
        : manquants.length === 0
          ? 'app et bibliothèques gardées'
          : `pas encore gardé : ${manquants.join(', ')}`,
    );
    setEnCours(false);
    setFini(true);
  }

  const echecs = lignes.filter((l) => l.etat === 'non').length;
  const rapport = [
    `Diagnostic PyQuest ${__VERSION_APP__}, Pyodide ${__VERSION_PYODIDE__}`,
    ...lignes.map((l) => `${l.etat === 'ok' ? 'OK ' : 'NON'} ${l.nom} : ${l.detail}`),
    `Navigateur : ${navigator.userAgent}`,
  ].join('\n');

  return (
    <div className="lecture seule diagnostic">
      <h1>Diagnostic</h1>
      <p>
        Ce test vérifie que Python marche sur cet appareil. Il télécharge environ 50 Mo la première fois : fais-le en
        Wi-Fi, et garde l’écran allumé.
      </p>
      <button type="button" className="bouton principal" disabled={enCours} onClick={() => void lancer()}>
        {enCours ? 'Test en cours…' : fini ? 'Relancer le test' : 'Lancer le test'}
      </button>
      {lignes.length > 0 && (
        <ul className="carte essais" aria-live="polite">
          {lignes.map((l) => (
            <li key={l.nom} className={l.etat}>
              <span className="marque" aria-hidden="true" />
              <span>
                <strong>{l.nom}</strong>
                <span className="discret">{l.detail || (l.etat === 'attente' ? 'en attente' : '')}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {fini && (
        <>
          <p className="verdict" role="status">
            {echecs === 0 ? 'Tout marche sur cet appareil.' : `${echecs} point${echecs > 1 ? 's' : ''} à regarder.`}
          </p>
          <button
            type="button"
            className="bouton secondaire"
            onClick={() =>
              navigator.clipboard.writeText(rapport).then(
                () => setCopie('Rapport copié. Colle-le dans la conversation avec Claude.'),
                () => setCopie('Copie refusée : sélectionne le texte ci-dessous.'),
              )
            }
          >
            Copier le rapport
          </button>
          <p role="status">{copie}</p>
          <pre className="rapport">{rapport}</pre>
        </>
      )}
    </div>
  );
}

const juste = (issue: Issue, attendu: string) =>
  issue.type === 'termine' && !issue.resultat.erreur && issue.resultat.sortie.trim() === attendu;

function resumer(issue: Issue, attendu: string, recuMs: number, calculMs: number) {
  if (issue.type === 'panne') return `panne : ${issue.message}`;
  if (issue.type !== 'termine') return `arrêt : ${issue.type}`;
  if (issue.resultat.erreur) return issue.resultat.erreur.original;
  if (issue.resultat.sortie.trim() !== attendu) return `attendu ${attendu}, obtenu ${issue.resultat.sortie.trim()}`;
  return `téléchargé en ${duree(recuMs)}, chargé et calculé en ${duree(calculMs)}, mémoire Python ${Math.round(issue.memoireMo)} Mo`;
}
