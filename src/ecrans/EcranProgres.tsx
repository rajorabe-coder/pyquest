// Tableau de bord : niveau, semaine, deux jauges, badges, compétences acquises et à revoir.
import { Chevron, Pastille } from '../composants/Icone.tsx';
import { BarreNiveau, Plaque, Semaine } from '../composants/Jauges.tsx';
import { typographie } from '../composants/typographie.ts';
import { badges, etapeDe, etapes, lienVers, notions } from '../contenu/index.ts';
import { useProgression } from '../progression/magasin.ts';
import { etatBadge, JOURS_PAR_SEMAINE, pointsTotal, semaines, suivreNotions, type EtatNotion, type SuiviNotion } from '../progression/regles.ts';
import { pluriel, quand } from './mots.ts';

const DOMAINES = [
  { id: 'python', nom: 'Python' },
  { id: 'maths', nom: 'Mathématiques' },
  { id: 'ia', nom: 'Machine learning et IA' },
] as const;

export function EcranProgres() {
  const p = useProgression();
  if (!p) return null;
  const maintenant = new Date();
  const suivis = suivreNotions(etapes, p, maintenant);
  const semaine = semaines(p, maintenant);
  const dans = (...etats: EtatNotion[]) => suivis.filter((s) => etats.includes(s.etat));
  return (
    <div className="lecture seule progres">
      <h1>Tes progrès</h1>
      <div className="carte">
        <BarreNiveau points={pointsTotal(p)} />
      </div>

      <section aria-labelledby="titre-semaine">
        <h2 id="titre-semaine">Cette semaine</h2>
        <div className="carte">
          <Semaine jours={semaine.jours} />
          <p>
            {semaine.faits >= JOURS_PAR_SEMAINE
              ? `Semaine validée, avec ${semaine.faits} jours actifs.`
              : `${pluriel(semaine.faits, 'jour actif', 'jours actifs')} sur les ${JOURS_PAR_SEMAINE} qui valident une semaine.`}{' '}
            {semaine.serie > 0 && typographie(`Série : ${pluriel(semaine.serie, 'semaine')} de suite.`)}
          </p>
        </div>
      </section>

      <section aria-labelledby="titre-jauges">
        <h2 id="titre-jauges">Compétences</h2>
        <div className="carte jauges">
          {DOMAINES.map((d) => (
            <JaugeDomaine key={d.id} nom={d.nom} suivis={suivis.filter((s) => notions[s.notion]!.domaine === d.id)} />
          ))}
        </div>
        <p className="note">Une notion est « apprise » à la fin de sa leçon. Elle devient « acquise » quand tu réponds juste à sa révision, quelques jours plus tard.</p>
      </section>

      <ListeNotions titre="À revoir" suivis={dans('a-revoir')} vide="Rien à revoir pour l’instant." maintenant={maintenant} />
      {dans('a-revoir').some((s) => s.echeance && quand(s.echeance, maintenant) === 'aujourd’hui') && (
        <a className="bouton principal" href="#/revision">
          Réviser maintenant
        </a>
      )}
      <ListeNotions titre="Acquises" suivis={dans('acquise')} vide="Tes premières notions acquises apparaîtront ici après une révision réussie." maintenant={maintenant} />
      {dans('apprise').length > 0 && <ListeNotions titre="Apprises, à confirmer" suivis={dans('apprise')} vide="" maintenant={maintenant} />}

      <section aria-labelledby="titre-badges">
        <h2 id="titre-badges">Badges</h2>
        <ul className="liste">
          {badges.map((b) => (
            <Plaque key={b.id} nom={b.nom} competence={b.competence} {...etatBadge(b, suivis, p)} />
          ))}
        </ul>
        <p className="note">
          Un badge s’obtient en réussissant les exercices sans afficher la solution. Il est confirmé par les révisions.
        </p>
      </section>

      <section aria-labelledby="titre-positionnement">
        <h2 id="titre-positionnement">Tu connais déjà une partie ?</h2>
        <div className="liste">
          <a className="rangee" href="#/positionnement">
            <Pastille nom="boussole" couleur="#30b0c7" />
            <span className="nom">Voir les tests</span>
            <Chevron />
          </a>
        </div>
        <p className="note">Un test en Python, un en maths, un en machine learning. Ils valident les étapes que tu maîtrises, pour commencer au bon endroit.</p>
      </section>
    </div>
  );
}

function JaugeDomaine({ nom, suivis }: { nom: string; suivis: SuiviNotion[] }) {
  const total = suivis.length;
  const acquises = suivis.filter((s) => s.etat === 'acquise').length;
  const apprises = suivis.filter((s) => s.etat === 'apprise' || s.etat === 'a-revoir').length;
  const phrase = `${pluriel(acquises, 'acquise')}, ${pluriel(apprises, 'apprise')}, sur ${total} notions`;
  return (
    <div className="jauge-domaine">
      <h3>{nom}</h3>
      <div className="jauge" role="img" aria-label={`${nom} : ${phrase}`}>
        <span className="pleine" style={{ width: `${(100 * acquises) / total}%` }} />
        <span className="legere" style={{ width: `${(100 * apprises) / total}%` }} />
      </div>
      <p aria-hidden="true">{phrase}</p>
    </div>
  );
}

function ListeNotions({ titre, suivis, vide, maintenant }: { titre: string; suivis: SuiviNotion[]; vide: string; maintenant: Date }) {
  return (
    <section>
      <h2>{titre}</h2>
      {suivis.length === 0 ? (
        <p className="carte discret">{vide}</p>
      ) : (
        <ul className="liste">
          {suivis.map((s) => (
            <li key={s.notion}>
              <a className="rangee" href={lienVers(etapeDe.get(s.notion)!)}>
                <span className="nom">
                  {notions[s.notion]!.nom}
                  <small>{s.echeance ? `révision ${quand(s.echeance, maintenant)}` : 'acquise pour de bon'}</small>
                </span>
                <Chevron />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
