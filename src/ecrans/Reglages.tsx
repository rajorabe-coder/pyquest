import { useEffect, useState } from 'react';
import { demanderStockageDurable, estDisponible, poids, telecharger, type Groupe } from '../horsligne/cache.ts';
import { effacer } from '../progression/magasin.ts';
import { appliquerTheme, THEMES, useTheme } from '../theme.ts';
import { Transfert } from './Transfert.tsx';

const GROUPES: { groupe: Groupe; nom: string; usage: string }[] = [
  { groupe: 'python', nom: 'Python', usage: 'toutes les leçons' },
  { groupe: 'numpy', nom: 'numpy', usage: 'à partir du monde 2' },
  { groupe: 'pandas', nom: 'pandas', usage: 'à partir du monde 2' },
  { groupe: 'matplotlib', nom: 'matplotlib', usage: 'à partir du monde 2' },
  { groupe: 'scikit-learn', nom: 'scikit-learn', usage: 'à partir du monde 4' },
];

export function Reglages() {
  const theme = useTheme();
  return (
    <div className="lecture seule">
      <h1>Réglages</h1>
      <h2>Apparence</h2>
      <div className="segments" role="group" aria-label="Apparence">
        {THEMES.map((t) => (
          <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => appliquerTheme(t.id)}>
            {t.nom}
          </button>
        ))}
      </div>
      <Transfert />
      <h2>Travailler sans réseau</h2>
      <p>Les leçons et les formules sont déjà sur l’appareil. Python et ses bibliothèques se gardent ici.</p>
      <ul className="groupes">
        {GROUPES.map((g) => (
          <LigneGroupe key={g.groupe} {...g} />
        ))}
      </ul>
      <h2>Installer l’app</h2>
      <p>
        <strong>iPhone :</strong> dans Safari, touche les trois points à côté de l’adresse, puis Partager, puis « Sur
        l’écran d’accueil ». Fais-le avant de commencer : l’app installée et Safari ne partagent pas la progression. Si tu
        as commencé dans Safari, exporte ta progression, puis importe-la dans l’app.
      </p>
      <p>
        <strong>Mac :</strong> dans Safari, menu Fichier, puis « Ajouter au Dock ». Dans Chrome, utilise l’icône
        d’installation à droite de l’adresse.
      </p>
      <h2>Tes données</h2>
      <p>Ta progression reste sur cet appareil, même après une mise à jour. Rien n’est envoyé ailleurs.</p>
      <Effacer />
      <h2>Un problème avec Python ?</h2>
      <p>Le diagnostic teste Python et ses bibliothèques sur cet appareil, puis te donne un rapport à copier.</p>
      <a className="bouton secondaire" href="#/diagnostic">
        Ouvrir le diagnostic
      </a>
      <p className="discret">
        PyQuest {__VERSION_APP__}, Pyodide {__VERSION_PYODIDE__}
      </p>
    </div>
  );
}

function LigneGroupe({ groupe, nom, usage }: { groupe: Groupe; nom: string; usage: string }) {
  const [octets, setOctets] = useState<number | null>(null);
  const [etat, setEtat] = useState<'inconnu' | 'absent' | 'present' | 'erreur' | number>('inconnu');
  useEffect(() => {
    void poids(groupe).then(setOctets, () => {});
    void estDisponible(groupe).then((d) => setEtat(d ? 'present' : 'absent'), () => setEtat('erreur'));
  }, [groupe]);
  const garder = async () => {
    setEtat(0);
    try {
      await demanderStockageDurable();
      await telecharger(groupe, setEtat);
      setEtat('present');
    } catch {
      setEtat('erreur');
    }
  };
  const taille = octets === null ? '' : `${(octets / 1e6).toFixed(1).replace('.', ',')} Mo, `;
  return (
    <li>
      <span>
        <strong>{nom}</strong>
        <span className="discret">
          {taille}
          {usage}
        </span>
      </span>
      {etat === 'present' ? (
        <span className="garde">Gardé</span>
      ) : typeof etat === 'number' ? (
        <progress value={etat} aria-label={`Téléchargement de ${nom}`} />
      ) : (
        <button type="button" className="bouton secondaire" onClick={() => void garder()}>
          {etat === 'erreur' ? 'Réessayer' : 'Garder'}
        </button>
      )}
    </li>
  );
}

function Effacer() {
  const [etape, setEtape] = useState<'repos' | 'confirmer' | 'fait'>('repos');
  if (etape === 'fait') return <p role="status">Progression effacée.</p>;
  if (etape === 'repos') {
    return (
      <button type="button" className="bouton secondaire" onClick={() => setEtape('confirmer')}>
        Effacer ma progression
      </button>
    );
  }
  return (
    <div className="commandes" role="alert">
      <span>Tout effacer sur cet appareil ? C’est définitif.</span>
      <button type="button" className="bouton arreter" onClick={() => void effacer().then(() => setEtape('fait'))}>
        Oui, effacer
      </button>
      <button type="button" className="bouton secondaire" onClick={() => setEtape('repos')}>
        Non, garder
      </button>
    </div>
  );
}
