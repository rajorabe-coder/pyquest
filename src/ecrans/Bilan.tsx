// Après une étape : ce qu'elle a rapporté, quand la revoir, et la suite.
import { BarreNiveau, Plaque } from '../composants/Jauges.tsx';
import { typographie } from '../composants/typographie.ts';
import { badges, estEcrite, etapes, etapesEcrites, lienVers, type Etape } from '../contenu/index.ts';
import { useProgression } from '../progression/magasin.ts';
import { estBoss, etatBadge, etapeVide, pointsEtape, pointsTotal, suivreNotions } from '../progression/regles.ts';
import { pluriel, quand } from './mots.ts';

const FINIES = { lecon: 'Leçon terminée', fiche: 'Fiche terminée', notebook: 'Notebook terminé', boss: 'Projet terminé' };

export function Bilan({ etape }: { etape: Etape }) {
  const p = useProgression();
  if (!p) return null;
  const maintenant = new Date();
  const suivi = p.etapes[etape.id] ?? etapeVide(etape.id);
  const exercices = Object.values(suivi.exercices);
  const restants = exercices.filter((s) => !s.reussi && !s.avant).length;
  const suivis = suivreNotions(etapes, p, maintenant);
  const echeance = suivis.filter((s) => s.etape === etape.id && s.echeance).map((s) => s.echeance!).sort()[0];
  const plaques = badges.filter((b) => b.boss === etape.id || b.notions.some((n) => etape.enseigne.includes(n)));
  const rang = etapesEcrites.findIndex((e) => e.id === etape.id);
  const suivante =
    etapesEcrites.slice(rang + 1).find((e) => !p.etapes[e.id]?.terminee) ?? etapesEcrites.find((e) => !p.etapes[e.id]?.terminee);
  return (
    <div className="lecture seule bilan">
      <p className="genre">{suivi.terminee ? FINIES[etape.type] : 'En cours'}</p>
      <h1>{typographie(etape.titre)}</h1>
      <div className="carte">
        <p className="gain-total">
          <strong>{pointsEtape(suivi, estBoss(etape.id))} XP</strong> <span>gagnés ici, avec {pluriel(exercices.length - restants, 'exercice réussi', 'exercices réussis')}.</span>
        </p>
        <BarreNiveau points={pointsTotal(p)} />
      </div>
      {restants > 0 && (
        <p>
          Il reste {pluriel(restants, 'exercice')} à réussir pour gagner les points de fin.{' '}
          <a href={lienVers(etape)}>Y retourner</a>
        </p>
      )}
      {plaques.length > 0 && (
        <ul className="liste">
          {plaques.map((b) => (
            <Plaque key={b.id} nom={b.nom} competence={b.competence} {...etatBadge(b, suivis, p)} />
          ))}
        </ul>
      )}
      {echeance && <p>{typographie(`Prochaine révision : ${quand(echeance, maintenant)}.`)}</p>}
      <div className="commandes">
        {suivante && estEcrite(suivante.id) && (
          <a className="bouton principal" href={lienVers(suivante)}>
            {typographie(`Suite : ${suivante.titre}`)}
          </a>
        )}
        <a className="bouton secondaire" href="#/">
          Retour au parcours
        </a>
      </div>
    </div>
  );
}
