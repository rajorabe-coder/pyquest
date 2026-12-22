// Affiche ce que le programme a produit : texte, graphiques, erreur expliquée.
import type { Issue } from '../python/atelier.ts';
import { traduireErreur } from '../python/erreurs.ts';
import { useEtatPython } from '../python/usePython.ts';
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
        Python n’a pas démarré. Vérifie ta connexion, puis relance. Message : {etat.message}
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
}

export function Resultat({ enCours, direct, issue, code }: Props) {
  const resultat = issue?.type === 'termine' ? issue.resultat : null;
  const sortie = resultat?.sortie ?? (issue && 'sortie' in issue ? issue.sortie : direct);
  const erreur = resultat?.erreur ?? null;
  const vide = !enCours && !issue;
  return (
    <section className="resultat" aria-label="Résultat">
      {vide && <p className="discret">Le résultat s’affichera ici.</p>}
      <div aria-live="polite">
        {sortie && <pre className="sortie">{sortie}</pre>}
        {resultat && !sortie && !erreur && resultat.images.length === 0 && (
          <p className="discret">Le programme a tourné sans rien afficher. Ajoute un <code>print</code> pour voir une valeur.</p>
        )}
        {resultat?.coupee && <p className="discret">Affichage coupé : le programme écrit plus de 20 000 caractères.</p>}
        {resultat?.images.map((png, i) => (
          <img key={i} src={`data:image/png;base64,${png}`} alt={`Graphique ${i + 1} produit par ton code`} />
        ))}
        {erreur && <Erreur erreur={erreur} code={code} />}
        {issue?.type === 'delai' && (
          <div className="erreur">
            <h3>Arrêté après 10 secondes</h3>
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

function Erreur({ erreur, code }: { erreur: NonNullable<Extract<Issue, { type: 'termine' }>['resultat']['erreur']>; code: string }) {
  const { titre, explication } = traduireErreur(erreur, code);
  const original = erreur.message === 'PYQUEST_INPUT' ? null : erreur.original;
  return (
    <div className="erreur">
      <h3>
        {titre}
        {erreur.ligne !== null && <span className="ligne"> (ligne {erreur.ligne})</span>}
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
