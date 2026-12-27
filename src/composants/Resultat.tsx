// Affiche ce que le programme a produit : texte, graphiques, erreur expliquée.
import type { Issue } from '../python/atelier.ts';
import { traduireErreur } from '../python/erreurs.ts';
import { useEtatPython } from '../python/usePython.ts';
import { Fichiers } from './Fichiers.tsx';
import { Icone } from './Icone.tsx';
import { EnLigne } from './Texte.tsx';

export function EtatPython() {
  const { etat, progres } = useEtatPython();
  if (etat.nom === 'arrete' || etat.nom === 'demarrage') {
    const telecharge = progres > 0 && progres < 1;
    return (
      <p className="etat-python" role="status">
        {telecharge ? `Téléchargement de Python : ${Math.round(progres * 100)} %` : 'Python démarre…'}
        {telecharge && <progress value={progres} />}
      </p>
    );
  }
  if (etat.nom === 'chargement') {
    return <p className="etat-python" role="status">Chargement de {etat.bibliotheque}…</p>;
  }
  if (etat.nom === 'panne') {
    return (
      <p className="etat-python panne" role="alert">
        {etat.bibliotheque
          ? `${etat.bibliotheque} n’est pas encore sur cet appareil. Connecte-toi au réseau, puis relance : la bibliothèque sera ensuite gardée.`
          : `Python n’a pas démarré. Vérifie ta connexion, puis relance. Message : ${etat.message}`}
      </p>
    );
  }
  return null;
}

interface Props {
  enCours: boolean;
  direct: string;
  issue: Issue | null;
  code: string;
  lignesFixes?: boolean;
}

export function Resultat({ enCours, direct, issue, code, lignesFixes = false }: Props) {
  const resultat = issue?.type === 'termine' ? issue.resultat : null;
  const sortie = resultat?.sortie ?? (issue && 'sortie' in issue ? issue.sortie : direct);
  const erreur = resultat?.erreur ?? null;
  const vide = !enCours && !issue;
  return (
    <section className="resultat" aria-label="Résultat">
      {vide && <p className="discret">Le résultat s’affichera ici.</p>}
      <div aria-live="polite">
        {/* Un tableau garde ses colonnes alignées : il défile de côté au lieu de passer à la ligne. */}
        {sortie && (/\b(numpy|pandas)\b/.test(code) ? <pre className="sortie tableau" tabIndex={0}>{sortie}</pre> : <pre className="sortie">{sortie}</pre>)}
        {resultat && !sortie && !erreur && resultat.images.length + resultat.fichiers.length === 0 && (
          <p className="discret">Le programme a tourné sans rien afficher. Ajoute un <code>print</code> pour voir une valeur.</p>
        )}
        {resultat?.coupee && <p className="discret">Affichage coupé : le programme écrit plus de 20 000 caractères.</p>}
        {resultat?.images.map((png, i) => (
          <img key={i} src={`data:image/png;base64,${png}`} alt={`Graphique ${i + 1} produit par ton code`} />
        ))}
        {resultat && <Fichiers titre="Fichier écrit :" fichiers={resultat.fichiers} ouverts />}
        {erreur && <Erreur erreur={erreur} code={code} lignesFixes={lignesFixes} />}
        {issue?.type === 'delai' && (
          <div className="erreur">
            <h3>
              <Icone nom="alerte" />
              Arrêté après 10 secondes
            </h3>
            <p>
              Ton programme ne s’arrêtait pas. C’est souvent une <strong>boucle infinie</strong> : la condition du{' '}
              <code>while</code> reste toujours vraie. Vérifie que la boucle change bien la variable testée.
            </p>
            <p className="discret">Python a été relancé, tu peux corriger et réessayer.</p>
          </div>
        )}
        {issue?.type === 'interrompu' && <p className="discret">Programme arrêté.</p>}
      </div>
    </section>
  );
}

type ErreurRecue = NonNullable<Extract<Issue, { type: 'termine' }>['resultat']['erreur']>;

function Erreur({ erreur, code, lignesFixes }: { erreur: ErreurRecue; code: string; lignesFixes: boolean }) {
  const { titre, explication } = traduireErreur(erreur, code, lignesFixes);
  const original = erreur.message === 'PYQUEST_INPUT' ? null : erreur.original;
  return (
    <div className="erreur">
      <h3>
        <Icone nom="alerte" />
        <span>
          {titre}
          {erreur.ligne !== null && <span className="ligne-erreur"> (ligne {erreur.ligne})</span>}
        </span>
      </h3>
      <p>
        <EnLigne>{explication}</EnLigne>
      </p>
      {original && (
        <>
          <p className="discret">Message original de Python :</p>
          <pre lang="en">{original}</pre>
        </>
      )}
    </div>
  );
}
