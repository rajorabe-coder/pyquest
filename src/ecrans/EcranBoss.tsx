// Projet de fin de monde : un seul programme, construit étape par étape.
import { Fichiers } from '../composants/Fichiers.tsx';
import { PageExerciceCode } from '../composants/Exercices.tsx';
import { EnLigne, Texte } from '../composants/Texte.tsx';
import { useEtape } from '../progression/magasin.ts';
import type { Boss } from '../schemas/contenu.ts';
import { Deroule, type Page } from './Deroule.tsx';
import { outilsEtape } from './EcranLecon.tsx';

export function EcranBoss({ boss, titre, monde }: { boss: Boss; titre: string; monde: string }) {
  const { etape, modifier } = useEtape(boss.id);
  if (!etape) return null;
  const o = outilsEtape(etape, modifier);
  const pages: Page[] = [
    {
      id: 'mission',
      nom: 'La mission',
      contenu: (
        <div className="lecture seule">
          <Texte>{boss.mission}</Texte>
          <Fichiers titre="Fichier fourni :" fichiers={Object.entries(boss.fichiers).map(([nom, contenu]) => ({ nom, contenu }))} ouverts />
        </div>
      ),
    },
    ...boss.exercices.map(
      (exercice, i): Page => ({
        id: exercice.id,
        nom: `Étape ${i + 1} sur ${boss.exercices.length}`,
        exercice: exercice.id,
        contenu: <PageExerciceCode exercice={exercice} bibliotheques={boss.bibliotheques} fichiers={boss.fichiers} boss {...o.exercice(exercice.id)} />,
      }),
    ),
    {
      id: 'bilan',
      nom: 'Ce que tu as construit',
      contenu: (
        <div className="lecture seule">
          <Texte>{boss.bilan}</Texte>
          <h2>En trois lignes</h2>
          <ol className="resume">
            {boss.resume.map((l) => (
              <li key={l}>
                <EnLigne>{l}</EnLigne>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
  ];
  return <Deroule titre={titre} monde={monde} prerequis={boss.prerequis} pages={pages} etape={etape} modifier={modifier} />;
}
