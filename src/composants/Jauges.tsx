// Jauges et repères de progression. Une seule teinte : la longueur porte l'information, le texte la redit.
import { niveau, type EtatBadge } from '../progression/regles.ts';

export function BarreNiveau({ points }: { points: number }) {
  const n = niveau(points);
  return (
    <div className="niveau">
      <p>
        <strong>
          Niveau {n.numero}, {n.titre}
        </strong>
        <span className="discret">
          {points} XP, encore {n.taille - n.depuis} avant le niveau {n.numero + 1}
        </span>
      </p>
      <div className="jauge" role="img" aria-label={`${n.depuis} XP sur ${n.taille} dans ce niveau`}>
        <span className="pleine" style={{ width: `${(100 * n.depuis) / n.taille}%` }} />
      </div>
    </div>
  );
}

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export function Semaine({ jours }: { jours: boolean[] }) {
  return (
    <ol className="semaine">
      {JOURS.map((j, i) => (
        <li key={j} className={jours[i] ? 'fait' : ''}>
          <span aria-hidden="true">{j[0]!.toUpperCase()}</span>
          <span className="sr">
            {j} : {jours[i] ? 'jour actif' : 'pas d’activité'}
          </span>
        </li>
      ))}
    </ol>
  );
}

const ETATS: Record<EtatBadge, string> = { 'a-gagner': 'À gagner', obtenu: 'Obtenu', confirme: 'Confirmé' };
export function Plaque({ nom, competence, etat, faites, total }: { nom: string; competence: string; etat: EtatBadge; faites: number; total: number }) {
  return (
    <li className={`rangee plaque ${etat}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path className="fond" d="M24 3 42 13v22L24 45 6 35V13z" />
        {etat === 'a-gagner' ? <path className="signe" d="M16 24h16" /> : <path className="signe" d="M15 25l6 6 12-14" />}
        {etat === 'confirme' && <path className="double" d="M24 8 37.5 15.5v17L24 40 10.5 32.5v-17z" />}
      </svg>
      <div className="nom">
        <strong>{nom}</strong>
        <span className="etat">
          {ETATS[etat]}
          {etat === 'a-gagner' && faites > 0 && `, ${faites} sur ${total}`}
        </span>
        <p className="discret">{competence}</p>
      </div>
    </li>
  );
}
