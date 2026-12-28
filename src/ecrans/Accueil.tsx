// Écran d'accueil : la prochaine chose à faire, le niveau, puis les six mondes.
import { etatEtape, JaugeMonde, NOMS_TYPE } from '../composants/Etapes.tsx';
import { Chevron, Pastille, PastilleMonde } from '../composants/Icone.tsx';
import { BarreNiveau } from '../composants/Jauges.tsx';
import { typographie } from '../composants/typographie.ts';
import { etapesEcrites, lienVers, parcours } from '../contenu/index.ts';
import { useProgression } from '../progression/magasin.ts';
import { pointsTotal } from '../progression/regles.ts';
import { useNombreARevoir } from './EcranRevision.tsx';
import { pluriel } from './mots.ts';

/** Au premier pas dans un monde qui a son propre test de positionnement, l'app le propose. */
const DEJA: Record<number, string> = { 3: 'une partie de ces maths', 4: 'une partie du machine learning', 5: 'une partie du deep learning', 6: 'une partie de l’IA' };

const iphoneDansSafari =
  /iPhone/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && (navigator as { standalone?: boolean }).standalone !== true;

export function Accueil() {
  const p = useProgression();
  const aRevoir = useNombreARevoir();
  if (!p) return null;

  const etat = (id: string) => etatEtape(p, id);
  const suivante = etapesEcrites.find((e) => etat(e.id) === 'commencee') ?? etapesEcrites.find((e) => etat(e.id) === 'ouverte');

  const points = pointsTotal(p);
  const nouveau = Object.keys(p.etapes).length === 0;
  const mondeNeuf = suivante && !etapesEcrites.some((e) => e.monde === suivante.monde && etat(e.id) === 'finie');
  const deja = nouveau ? 'un peu Python ou les maths' : mondeNeuf ? DEJA[suivante.monde] : undefined;
  return (
    <div className="lecture seule accueil">
      <header>
        <h1>PyQuest</h1>
        <p className="discret">De ta première ligne de Python jusqu’à l’IA, une étape à la fois.</p>
      </header>
      {iphoneDansSafari && nouveau && (
        <p className="carte">
          <strong>Installe d’abord l’app.</strong> Dans Safari, touche Partager, puis « Sur l’écran d’accueil ». L’app installée
          garde mieux ta progression, et ne la partage pas avec Safari.
        </p>
      )}
      {suivante ? (
        <a className="carte reprendre" href={lienVers(suivante)}>
          <PastilleMonde numero={suivante.monde} />
          <span className="nom">
            <strong>{typographie(suivante.titre)}</strong>
            <small>
              {NOMS_TYPE[suivante.type]}, monde {suivante.monde}
            </small>
          </span>
          <span className="bouton principal">{etat(suivante.id) === 'commencee' ? 'Reprendre' : 'Commencer'}</span>
        </a>
      ) : (
        <p className="carte">Tu as terminé tout ce qui est écrit pour l’instant.</p>
      )}
      {deja && (
        <p className="note">
          Tu connais déjà {deja} ?{' '}
          <a href="#/positionnement">Passe le test de positionnement</a> pour commencer au bon endroit.
        </p>
      )}
      {nouveau && (
        <p className="note">
          Tu as déjà commencé sur un autre appareil ? Chaque appareil garde sa propre progression.{' '}
          <a href="#/reglages">Copie-la ici depuis les réglages</a>.
        </p>
      )}
      {aRevoir > 0 && (
        <div className="liste">
          <a className="rangee" href="#/revision">
            <Pastille nom="reviser" couleur="#ff3b30" />
            <span className="nom">
              {pluriel(aRevoir, 'notion')} à revoir aujourd’hui
              <small>Une question chacune, quelques minutes suffisent.</small>
            </span>
            <Chevron />
          </a>
        </div>
      )}
      {points > 0 && (
        <div className="carte">
          <BarreNiveau points={points} />
        </div>
      )}
      <h2 id="titre-mondes">Les six mondes</h2>
      <ul className="liste" aria-labelledby="titre-mondes">
        {parcours.mondes.map((m) => (
          <li key={m.numero}>
            <a className="rangee" href={`#/monde/${m.numero}`}>
              <PastilleMonde numero={m.numero} />
              <span className="nom">
                <strong>
                  {m.numero}. {m.titre}
                </strong>
                <small>{typographie(m.promesse)}</small>
                {m.etapes.some((e) => etat(e.id) !== 'a-venir') ? <JaugeMonde p={p} etapes={m.etapes} /> : <small>À venir</small>}
              </span>
              <Chevron />
            </a>
          </li>
        ))}
      </ul>
      {!nouveau && (
        <p className="note">
          Ta progression est enregistrée sur cet appareil seulement. <a href="#/reglages">La copier sur un autre appareil</a>
        </p>
      )}
    </div>
  );
}
