import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { BarreTouches } from './composants/BarreTouches.tsx';
import { Charger } from './composants/Charger.tsx';
import { Definition, fermerSymbole } from './composants/Definition.tsx';
import { Icone, type NomIcone } from './composants/Icone.tsx';
import { typographie } from './composants/typographie.ts';
import { chargerBoss, chargerFiche, chargerLecon, chargerNotebook, parcours, trouverEtape } from './contenu/index.ts';
import { Accueil } from './ecrans/Accueil.tsx';
import { Bilan } from './ecrans/Bilan.tsx';
import { Diagnostic } from './ecrans/Diagnostic.tsx';
import { EcranBoss } from './ecrans/EcranBoss.tsx';
import { EcranFiche } from './ecrans/EcranFiche.tsx';
import { EcranFormules } from './ecrans/EcranFormules.tsx';
import { EcranLecon } from './ecrans/EcranLecon.tsx';
import { EcranMonde } from './ecrans/EcranMonde.tsx';
import { EcranNotebook } from './ecrans/EcranNotebook.tsx';
import { EcranPositionnement } from './ecrans/EcranPositionnement.tsx';
import { EcranProgres } from './ecrans/EcranProgres.tsx';
import { EcranRevision, useNombreARevoir } from './ecrans/EcranRevision.tsx';
import { Reglages } from './ecrans/Reglages.tsx';
import { useNavigation, usePositionLecture } from './navigation.ts';

const ONGLETS: { route: string; nom: string; icone: NomIcone }[] = [
  { route: '#/', nom: 'Parcours', icone: 'parcours' },
  { route: '#/revision', nom: 'Réviser', icone: 'reviser' },
  { route: '#/formules', nom: 'Formules', icone: 'somme' },
  { route: '#/progres', nom: 'Progrès', icone: 'progres' },
  { route: '#/reglages', nom: 'Réglages', icone: 'reglages' },
];

export function App() {
  const navigation = useNavigation();
  const { chemin, sens } = navigation;
  const route = chemin.at(-1)!;
  const retour = chemin.at(-2);
  const aRevoir = useNombreARevoir();
  usePositionLecture(navigation);
  useEffect(() => fermerSymbole(), [route]);
  return (
    <>
      <a className="evitement" href="#contenu" onClick={(e) => (e.preventDefault(), document.getElementById('contenu')?.focus())}>
        Aller au contenu
      </a>
      <Entete route={route} retour={retour} />
      {/* Sur iPhone, la barre laisse la place à un écran ouvert depuis un onglet : le bouton Retour la ramène. */}
      <nav className={retour ? 'navigation repliee' : 'navigation'} aria-label="Navigation principale">
        {ONGLETS.map((o) => (
          <a key={o.route} href={o.route} aria-current={route === o.route ? 'page' : chemin[0] === o.route ? 'true' : undefined}>
            <Icone nom={o.icone} />
            {o.nom}
            {o.route === '#/revision' && aRevoir > 0 && (
              <span className="compteur">
                {aRevoir}
                <span className="sr"> à revoir</span>
              </span>
            )}
          </a>
        ))}
      </nav>
      <main id="contenu" tabIndex={-1} className={retour ? 'pousse' : undefined}>
        <div key={route} className={sens}>
          <Ecran route={route} />
        </div>
      </main>
      <MiseAJour />
      <Definition />
      <BarreTouches />
    </>
  );
}

/** Bouton Retour, et rappel du titre quand le grand titre a défilé hors de l'écran. */
function Entete({ route, retour }: { route: string; retour?: string }) {
  const barre = useRef<HTMLElement>(null);
  const [titre, setTitre] = useState('');
  useEffect(() => {
    const suivreTitre = () => {
      const grand = document.querySelector('main h1');
      const cache = grand && grand.getBoundingClientRect().bottom < barre.current!.getBoundingClientRect().bottom;
      setTitre(cache ? grand.textContent : '');
    };
    suivreTitre();
    addEventListener('scroll', suivreTitre, { passive: true });
    return () => removeEventListener('scroll', suivreTitre);
  }, [route]);
  return (
    <header ref={barre} className={titre ? 'entete visible' : 'entete'}>
      {retour && (
        <a className="bouton-rond" href={retour} aria-label="Retour">
          <Icone nom="retour" />
        </a>
      )}
      {/* Le titre est déjà dans la page : ce rappel est dessiné par le style, pour ne pas être lu deux fois. */}
      <span className="petit-titre" data-titre={titre} />
    </header>
  );
}

const ECRANS: Record<string, () => React.ReactNode> = {
  '#/': Accueil,
  '#/revision': EcranRevision,
  '#/formules': EcranFormules,
  '#/progres': EcranProgres,
  '#/positionnement': EcranPositionnement,
  '#/reglages': Reglages,
  '#/diagnostic': Diagnostic,
};

function Ecran({ route }: { route: string }) {
  const Simple = ECRANS[route];
  if (Simple) return <Simple />;
  const ouvert = parcours.mondes.find((m) => route === `#/monde/${m.numero}`);
  if (ouvert) return <EcranMonde monde={ouvert} />;
  const [, page, id] = /^#\/(lecon|fiche|notebook|boss|bilan)\/([a-z0-9-]+)$/.exec(route) ?? [];
  const etape = trouverEtape(id ?? '');
  if (!etape || (page !== 'bilan' && page !== etape.type)) return <Absent />;
  if (page === 'bilan') return <Bilan etape={etape} />;
  const titre = typographie(etape.titre);
  const monde = typographie(`Monde ${etape.monde} : ${parcours.mondes[etape.monde - 1]!.titre}`);
  const commun = { titre, monde };
  if (page === 'fiche') return <Charger echec={<Absent />} charger={() => chargerFiche(etape.id)}>{(f) => <EcranFiche fiche={f} {...commun} />}</Charger>;
  if (page === 'notebook') return <Charger echec={<Absent />} charger={() => chargerNotebook(etape.id)}>{(n) => <EcranNotebook notebook={n} {...commun} />}</Charger>;
  if (page === 'boss') return <Charger echec={<Absent />} charger={() => chargerBoss(etape.id)}>{(b) => <EcranBoss boss={b} {...commun} />}</Charger>;
  return <Charger echec={<Absent />} charger={() => chargerLecon(etape.id)}>{(l) => <EcranLecon lecon={l} {...commun} />}</Charger>;
}

const Absent = () => (
  <div className="lecture seule">
    <h1>Page introuvable</h1>
    <p>Cette étape n’est pas encore écrite, ou l’adresse est incorrecte.</p>
    <a className="bouton principal" href="#/">
      Retour au parcours
    </a>
  </div>
);

function MiseAJour() {
  const {
    needRefresh: [disponible, setDisponible],
    updateServiceWorker,
  } = useRegisterSW();
  if (!disponible) return null;
  return (
    <div className="mise-a-jour" role="status">
      <span>Une nouvelle version est prête. Ta progression est gardée.</span>
      <button type="button" className="bouton secondaire" onClick={() => setDisponible(false)}>
        Plus tard
      </button>
      <button type="button" className="bouton principal" onClick={() => void updateServiceWorker(true)}>
        Mettre à jour
      </button>
    </div>
  );
}
