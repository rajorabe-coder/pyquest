import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { BarreTouches } from './composants/BarreTouches.tsx';
import { Definition, fermerSymbole } from './composants/Definition.tsx';
import { typographie } from './composants/typographie.ts';
import { chargerFiche, chargerLecon, parcours, trouverEtape } from './contenu/index.ts';
import { Accueil } from './ecrans/Accueil.tsx';
import { Diagnostic } from './ecrans/Diagnostic.tsx';
import { EcranFiche } from './ecrans/EcranFiche.tsx';
import { EcranLecon } from './ecrans/EcranLecon.tsx';
import { Reglages } from './ecrans/Reglages.tsx';

const ONGLETS = [
  { route: '#/', nom: 'Parcours', dessin: 'M3 20h18M5 20V9l7-5 7 5v11M5 14h14' },
  { route: '#/diagnostic', nom: 'Diagnostic', dessin: 'M3 12h4l3-7 4 14 3-7h4' },
  { route: '#/reglages', nom: 'Réglages', dessin: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4' },
];

const lireRoute = () => location.hash || '#/';
const suivreRoute = (f: () => void) => (addEventListener('hashchange', f), () => removeEventListener('hashchange', f));

export function App() {
  const route = useSyncExternalStore(suivreRoute, lireRoute);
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

function Ecran({ route }: { route: string }) {
  if (route === '#/') return <Accueil />;
  if (route === '#/diagnostic') return <Diagnostic />;
  if (route === '#/reglages') return <Reglages />;
  const etape = trouverEtape(/^#\/(?:lecon|fiche)\/([a-z0-9-]+)$/.exec(route)?.[1] ?? '');
  if (!etape) return <Absent />;
  const titre = typographie(etape.titre);
  const monde = `Monde ${etape.monde} : ${parcours.mondes[etape.monde - 1]!.titre}`;
  return etape.type === 'fiche' ? (
    <Charger charger={() => chargerFiche(etape.id)}>{(f) => <EcranFiche fiche={f} titre={titre} monde={monde} />}</Charger>
  ) : (
    <Charger charger={() => chargerLecon(etape.id)}>{(l) => <EcranLecon lecon={l} titre={titre} monde={monde} />}</Charger>
  );
}

function Charger<T>({ charger, children }: { charger: () => Promise<T>; children: (donnees: T) => ReactNode }) {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [echec, setEchec] = useState(false);
  useEffect(() => {
    void charger().then(setDonnees, () => setEchec(true));
    // L'écran est recréé à chaque changement d'adresse : un seul chargement suffit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (echec) return <Absent />;
  return donnees && children(donnees);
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
