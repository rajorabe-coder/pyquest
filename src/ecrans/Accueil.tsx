// Carte du parcours : un bâtiment en coupe, un étage par monde, un bloc par étape.
import { BarreNiveau } from '../composants/Jauges.tsx';
import { estEcrite, etapes, lienVers, parcours, trouverEtape, type Etape } from '../contenu/index.ts';
import { typographie } from '../composants/typographie.ts';
import { useProgression } from '../progression/magasin.ts';
import { pointsTotal } from '../progression/regles.ts';
import { useNombreARevoir } from './EcranRevision.tsx';
import { pluriel } from './mots.ts';

type Etat = 'finie' | 'commencee' | 'ouverte' | 'a-venir';
const NOMS_ETAT: Record<Etat, string> = {
  finie: 'terminée',
  commencee: 'commencée',
  ouverte: 'disponible',
  'a-venir': 'à venir',
};
/** Au premier pas dans un monde qui a son propre test de positionnement, l'app le propose. */
const DEJA: Record<number, string> = { 3: 'une partie de ces maths', 4: 'une partie du machine learning', 5: 'une partie du deep learning' };
const NOMS_TYPE = { lecon: 'Leçon', fiche: 'Maths', notebook: 'Notebook', boss: 'Projet boss' };

const iphoneDansSafari =
  /iPhone/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && (navigator as { standalone?: boolean }).standalone !== true;

export function Accueil() {
  const p = useProgression();
  const aRevoir = useNombreARevoir();
  if (!p) return null;

  const etat = (id: string): Etat => {
    const s = p.etapes[id];
    if (s?.terminee) return 'finie';
    if (!estEcrite(id)) return 'a-venir';
    return s ? 'commencee' : 'ouverte';
  };
  const ecrites = etapes.filter((e) => estEcrite(e.id));
  const suivante = ecrites.find((e) => etat(e.id) === 'commencee') ?? ecrites.find((e) => etat(e.id) === 'ouverte');

  const points = pointsTotal(p);
  const nouveau = Object.keys(p.etapes).length === 0;
  const mondeNeuf = suivante && !ecrites.some((e) => e.monde === suivante.monde && etat(e.id) === 'finie');
  const deja = nouveau ? 'un peu Python ou les maths' : mondeNeuf ? DEJA[suivante.monde] : undefined;
  return (
    <div className="accueil">
      <header>
        <h1>PyQuest</h1>
        <p>De ta première ligne de Python jusqu’à l’IA, un étage à la fois.</p>
      </header>
      {iphoneDansSafari && nouveau && (
        <p className="carte">
          <strong>Installe d’abord l’app.</strong> Dans Safari, touche Partager, puis « Sur l’écran d’accueil ». L’app installée
          garde mieux ta progression, et ne la partage pas avec Safari.
        </p>
      )}
      {points > 0 && <BarreNiveau points={points} />}
      {suivante ? (
        <a className="reprendre" href={lienVers(suivante)}>
          <span>{etat(suivante.id) === 'commencee' ? 'Reprendre' : 'Commencer'}</span>
          <strong>{typographie(suivante.titre)}</strong>
          <span className="discret">
            {NOMS_TYPE[suivante.type]}, monde {suivante.monde}
          </span>
        </a>
      ) : (
        <p className="reprendre fini">Tu as terminé tout ce qui est écrit pour l’instant.</p>
      )}
      {aRevoir > 0 && (
        <a className="a-revoir" href="#/revision">
          <strong>{pluriel(aRevoir, 'notion')} à revoir aujourd’hui</strong>
          <span className="discret">Une question chacune, quelques minutes suffisent.</span>
        </a>
      )}
      {nouveau && (
        <p>
          Tu as déjà commencé sur un autre appareil ? Chaque appareil garde sa propre progression.{' '}
          <a href="#/reglages">Copie-la ici depuis les réglages</a>.
        </p>
      )}
      {deja && (
        <p>
          Tu connais déjà {deja} ?{' '}
          <a href="#/positionnement">Passe le test de positionnement</a> pour commencer au bon endroit.
        </p>
      )}
      <Hachures />
      <section className="batiment" aria-label="Les six mondes">
        <svg className="toit" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 39 L200 2 L400 39" />
        </svg>
        {parcours.mondes.toReversed().map((m) => {
          const finies = m.etapes.filter((e) => etat(e.id) === 'finie').length;
          return (
            <details key={m.numero} className="etage" name="etage" open={m.numero === trouverEtape(suivante?.id ?? '')?.monde}>
              <summary>
                <svg className="matiere" aria-hidden="true">
                  <rect width="100%" height="100%" fill={`url(#matiere-${m.numero})`} />
                </svg>
                <span className="numero">{m.numero}</span>
                <span className="titre">
                  <strong>{m.titre}</strong>
                  <span>{typographie(m.promesse)}</span>
                </span>
                <span className="blocs" role="img" aria-label={`${finies} étapes terminées sur ${m.etapes.length}`}>
                  {m.etapes.map((e) => (
                    <span key={e.id} className={`case ${etat(e.id)} ${e.type}`} />
                  ))}
                </span>
              </summary>
              <ul>
                {m.etapes.map((e) => (
                  <li key={e.id}>
                    <LigneEtape etape={e} etat={etat(e.id)} />
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
        <div className="sol" aria-hidden="true" />
      </section>
      {!nouveau && (
        <p className="discret">
          Ta progression est enregistrée sur cet appareil seulement. <a href="#/reglages">La copier sur un autre appareil</a>
        </p>
      )}
    </div>
  );
}

function LigneEtape({ etape, etat }: { etape: Etape; etat: Etat }) {
  const contenu = (
    <>
      <span className={`case ${etat}`} />
      <span>{typographie(etape.titre)}</span>
      <span className="discret">
        {NOMS_TYPE[etape.type]}, {NOMS_ETAT[etat]}
      </span>
    </>
  );
  return etat === 'a-venir' || !estEcrite(etape.id) ? (
    <span className="ligne-etape a-venir">{contenu}</span>
  ) : (
    <a className="ligne-etape" href={lienVers(etape)}>
      {contenu}
    </a>
  );
}

/** Hachures de dessin technique : béton, bois, acier, brique, isolant, verre. */
function Hachures() {
  return (
    <svg width="0" height="0" className="hachures" aria-hidden="true">
      <defs>
        <pattern id="matiere-1" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M4 8l5-4 2 6zM18 20l6-2-2 6z" />
          <path d="M15 6h.01M22 10h.01M7 18h.01M12 24h.01M25 3h.01M3 26h.01" strokeWidth="2" strokeLinecap="round" />
        </pattern>
        <pattern id="matiere-2" width="60" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 4q15 5 30 0t30 0M0 11q12-6 24 0t36 0M0 18q18 4 34 0t26 0" />
        </pattern>
        <pattern id="matiere-3" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M3 0v16M7 0v16" />
        </pattern>
        <pattern id="matiere-4" width="32" height="20" patternUnits="userSpaceOnUse">
          <path d="M0 0h32M0 10h32M8 0v10M24 10v10" />
        </pattern>
        <pattern id="matiere-5" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 0q6 12 0 24M12 0q-6 12 0 24M12 0q6 12 0 24M24 0q-6 12 0 24" />
        </pattern>
        <pattern id="matiere-6" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M4 0v14M8 4v14M30 24v14M34 28v14" />
        </pattern>
      </defs>
    </svg>
  );
}
