// Notebook : on le lit ici, on le lance sur le Mac ou dans Fabric, puis on répond aux questions.
import { useState } from 'react';
import { Editeur } from '../composants/Editeur.tsx';
import { PageExerciceChoix, PageExerciceNumerique } from '../composants/Exercices.tsx';
import { donnerFichier } from '../composants/fichier.ts';
import { Chevron } from '../composants/Icone.tsx';
import { EnLigne, Texte } from '../composants/Texte.tsx';
import { typographie } from '../composants/typographie.ts';
import { enIpynb, nomNotebook } from '../contenu/notebook.ts';
import { useEtape } from '../progression/magasin.ts';
import type { Notebook } from '../schemas/contenu.ts';
import { Deroule, type Page } from './Deroule.tsx';
import { outilsEtape } from './EcranLecon.tsx';

type Cellule = Notebook['parties'][number]['cellules'][number];

export function EcranNotebook({ notebook: n, titre, monde }: { notebook: Notebook; titre: string; monde: string }) {
  const { etape, modifier } = useEtape(n.id);
  if (!etape) return null;
  const o = outilsEtape(etape, modifier);
  const pages: Page[] = [
    { id: 'but', nom: 'Le but', contenu: <But notebook={n} titre={titre} /> },
    ...n.parties.map(
      (partie, i): Page => ({
        id: `partie-${i + 1}`,
        nom: `Partie ${i + 1} sur ${n.parties.length}`,
        contenu: (
          <div className="lecture seule">
            <h2>{typographie(partie.titre)}</h2>
            {partie.cellules.map((c, j) => (
              <VueCellule key={j} cellule={c} />
            ))}
          </div>
        ),
      }),
    ),
    ...n.exercices.map(
      (exercice, i): Page => ({
        id: exercice.id,
        nom: `Question ${i + 1} sur ${n.exercices.length}`,
        exercice: exercice.id,
        contenu:
          exercice.type === 'numerique' ? (
            <PageExerciceNumerique exercice={exercice} {...o.suivi(exercice.id)} />
          ) : (
            <PageExerciceChoix exercice={exercice} {...o.suivi(exercice.id)} />
          ),
      }),
    ),
    {
      id: 'retenir',
      nom: 'Retenir',
      contenu: (
        <div className="lecture seule">
          <h2>En trois lignes</h2>
          <ol className="resume">
            {n.resume.map((l) => (
              <li key={l}>
                <EnLigne>{l}</EnLigne>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
  ];
  return <Deroule titre={titre} monde={monde} prerequis={n.prerequis} pages={pages} etape={etape} modifier={modifier} />;
}

function But({ notebook: n, titre }: { notebook: Notebook; titre: string }) {
  const [message, setMessage] = useState('');
  const nom = nomNotebook(n.id);
  const donner = async () => {
    const fichier = new File([enIpynb(n, titre)], nom, { type: 'application/x-ipynb+json' });
    if (await donnerFichier(fichier)) setMessage(`Fichier ${nom} créé.`);
  };
  return (
    <div className="lecture seule">
      <Texte>{n.but}</Texte>
      <h2>Où le lancer</h2>
      <p>
        {typographie(
          `${n.modeles.length ? 'Un vrai modèle de langue' : 'PyTorch'} est trop lourd pour tourner dans l’app. Ce notebook se lance sur ton Mac ou dans Microsoft Fabric. Ici, tu peux le lire, trouver les indices et les solutions, puis répondre aux questions.`,
        )}
      </p>
      {n.modeles.length > 0 && (
        <>
          <p>{typographie('Au premier lancement, le notebook télécharge :')}</p>
          <ul>
            {n.modeles.map((m) => (
              <li key={m.nom}>{typographie(`${m.nom}, ${m.taille} : ${m.role}`)}</li>
            ))}
          </ul>
          <p>
            {typographie(
              'Ensuite, tout se passe sur ta machine : aucune de tes phrases n’est envoyée ailleurs, et tu n’as besoin ni de compte ni de clé. Pour récupérer la place, supprime le dossier ',
            )}
            <code>~/.cache/huggingface</code>.
          </p>
        </>
      )}
      <div className="commandes">
        <button type="button" className="bouton principal" onClick={() => void donner()}>
          Télécharger le notebook
        </button>
      </div>
      <p role="status">{message}</p>
      <details className="approfondir">
        <summary>
Sur ton Mac, avec VS Code
<Chevron />
</summary>
        <ol>
          <li>Une seule fois : installe les extensions Python et Jupyter dans VS Code.</li>
          <li>
            Dans le terminal, installe les bibliothèques : <code>python3 -m pip install ipykernel {n.paquets.join(' ')}</code>
          </li>
          <li>Ouvre le fichier {nom}, puis choisis ton Python avec le bouton « Sélectionner le noyau », en haut à droite.</li>
          <li>Lance chaque cellule avec Maj + Entrée, de haut en bas.</li>
        </ol>
      </details>
      <details className="approfondir">
        <summary>
Dans Microsoft Fabric
<Chevron />
</summary>
        <ol>
          <li>Ouvre ton espace de travail, puis choisis Importer, Notebook, À partir de cet ordinateur.</li>
          <li>Choisis le fichier {nom}, puis ouvre le notebook importé.</li>
          <li>
            Si une bibliothèque manque, la première cellule l’installe pour la session. C’est bien pour apprendre ; en production, on prépare plutôt un environnement Fabric.
          </li>
        </ol>
        <p>
          <a href="https://learn.microsoft.com/fr-fr/fabric/data-science/train-models-pytorch" target="_blank" rel="noreferrer">
            Le guide de Microsoft sur PyTorch dans Fabric
          </a>
        </p>
        {n.modeles.length > 0 && (
          <p>
            {typographie(
              'Le réseau de ton entreprise peut bloquer le téléchargement du modèle. Dans ce cas, lance le notebook sur ton Mac.',
            )}
          </p>
        )}
      </details>
    </div>
  );
}

function VueCellule({ cellule: c }: { cellule: Cellule }) {
  if (c.type === 'texte') return <Texte>{c.texte}</Texte>;
  if (c.type === 'code') return <Editeur code={c.code.trimEnd()} etiquette="Cellule du notebook" lectureSeule />;
  return (
    <>
      <h3>{typographie(`Exercice : ${c.titre}`)}</h3>
      <Texte>{c.consigne}</Texte>
      <Editeur code={c.depart.trimEnd()} etiquette={`À compléter : ${c.titre}`} lectureSeule />
      {c.indices.map((t, i) => (
        <details key={t} className="approfondir">
          <summary>
Indice {i + 1}
<Chevron />
</summary>
          <p>
            <EnLigne>{t}</EnLigne>
          </p>
        </details>
      ))}
      <details className="approfondir">
        <summary>
La solution expliquée
<Chevron />
</summary>
        <Editeur code={c.solution.trimEnd()} etiquette={`Solution : ${c.titre}`} lectureSeule />
        <Texte>{c.explication}</Texte>
      </details>
    </>
  );
}
