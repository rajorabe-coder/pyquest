import { useEffect, useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { BarreTouches } from './composants/BarreTouches.tsx';
import { Charger } from './composants/Charger.tsx';
import { Definition, fermerSymbole } from './composants/Definition.tsx';
import { typographie } from './composants/typographie.ts';
import { chargerBoss, chargerFiche, chargerLecon, chargerNotebook, parcours, trouverEtape } from './contenu/index.ts';
import { Accueil } from './ecrans/Accueil.tsx';
import { Bilan } from './ecrans/Bilan.tsx';
import { Diagnostic } from './ecrans/Diagnostic.tsx';
import { EcranBoss } from './ecrans/EcranBoss.tsx';
import { EcranFiche } from './ecrans/EcranFiche.tsx';
import { EcranFormules } from './ecrans/EcranFormules.tsx';
import { EcranLecon } from './ecrans/EcranLecon.tsx';
import { EcranNotebook } from './ecrans/EcranNotebook.tsx';
import { EcranPositionnement } from './ecrans/EcranPositionnement.tsx';
import { EcranProgres } from './ecrans/EcranProgres.tsx';
import { EcranRevision, useNombreARevoir } from './ecrans/EcranRevision.tsx';
import { Reglages } from './ecrans/Reglages.tsx';

const ONGLETS = [
  { route: '#/', nom: 'Parcours', dessin: 'M3 20h18M5 20V9l7-5 7 5v11M5 14h14' },
  { route: '#/revision', nom: 'Réviser', dessin: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v4h-4M12 8v4l3 2' },
  { route: '#/formules', nom: 'Formules', dessin: 'M17 5H6l6 7-6 7h11M17 5v2M17 17v2' },
  { route: '#/progres', nom: 'Progrès', dessin: 'M4 20h16M6 20v-6M11 20V9M16 20V4' },
  { route: '#/reglages', nom: 'Réglages', dessin: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4' },
];

const lireRoute = () => location.hash || '#/';
const suivreRoute = (f: () => void) => (addEventListener('hashchange', f), () => removeEventListener('hashchange', f));

export function App() {
  const route = useSyncExternalStore(suivreRoute, lireRoute);
  const aRevoir = useNombreARevoir();
  useEffect(() => {
    fermerSymbole();
    window.scrollTo({ top: 0 });
  }, [route]);
  return (
    <>
      <a className="evitement" href="#contenu" onClick={(e) => (e.preventDefault(), document.getElementById('contenu')?.focus())}>
        Aller au contenu
      </a>
      <nav className="navigation" aria-label="Navigation principale">
        {ONGLETS.map((o) => (
          <a key={o.route} href={o.route} aria-current={(o.route === '#/' ? route === '#/' : route.startsWith(o.route)) ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={o.dessin} />
            </svg>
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
      <main id="contenu" tabIndex={-1}>
        <Ecran key={route} route={route} />
      </main>
      <MiseAJour />
      <Definition />
      <BarreTouches />
    </>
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
      <button type="button" className="bouton principal" onClick={() => void updateServiceWorker(true)}>
        Mettre à jour
      </button>
      <button type="button" className="bouton texte" onClick={() => setDisponible(false)}>
        Plus tard
      </button>
    </div>
  );
}
