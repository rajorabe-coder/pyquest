// Exporter et importer la progression, pour passer du Mac à l'iPhone.
import { useEffect, useRef, useState } from 'react';
import { Chevron } from '../composants/Icone.tsx';
import { typographie } from '../composants/typographie.ts';
import { ecrireReglage, lireReglage } from '../progression/base.ts';
import { remplacer, useProgression } from '../progression/magasin.ts';
import { pointsTotal, type Progression } from '../progression/regles.ts';
import { exporter, FichierRefuse, fusionner, lireFichier, nomFichier } from '../progression/transfert.ts';
import { pluriel } from './mots.ts';

const DERNIER_EXPORT = 'dernier-export';
const enDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const terminees = (p: Progression) => Object.values(p.etapes).filter((e) => e.terminee).length;

export function Transfert() {
  const p = useProgression();
  const [dernier, setDernier] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [recu, setRecu] = useState<{ exporte: string | null; progression: Progression } | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void lireReglage(DERNIER_EXPORT).then((d) => setDernier(d ?? null));
  }, []);
  if (!p) return null;

  const envoyer = async () => {
    const maintenant = new Date();
    const fichier = new File([exporter(p, maintenant)], nomFichier(maintenant), { type: 'application/json' });
    // Sur iPhone, le menu Partager propose AirDrop et Fichiers. Ailleurs, un simple téléchargement.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier] });
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        telecharger(fichier);
      }
    } else {
      telecharger(fichier);
    }
    await ecrireReglage(DERNIER_EXPORT, maintenant.toISOString());
    setDernier(maintenant.toISOString());
    setMessage(`Fichier ${fichier.name} créé.`);
  };

  const recevoir = async (fichier: File | undefined) => {
    setMessage('');
    setRecu(null);
    if (!fichier) return;
    try {
      setRecu(lireFichier(await fichier.text()));
    } catch (e) {
      setMessage(e instanceof FichierRefuse ? e.message : 'Ce fichier n’a pas pu être lu. Réessaie, ou choisis-en un autre.');
    }
    if (champ.current) champ.current.value = '';
  };

  const fusion = recu && fusionner(p, recu.progression);
  return (
    <>
      <h2 className="titre-groupe">Passer d’un appareil à l’autre</h2>
      <div className="liste">
        <button type="button" className="rangee action" onClick={() => void envoyer()}>
          <span className="nom">Exporter ma progression</span>
        </button>
        <button type="button" className="rangee action" onClick={() => champ.current?.click()}>
          <span className="nom">Importer un fichier</span>
        </button>
        <details>
          <summary className="rangee">
            <span className="nom">Comment faire ?</span>
            <Chevron />
          </summary>
          <ol>
            <li>Sur l’appareil le plus avancé, exporte ta progression.</li>
            <li>Envoie le fichier à l’autre appareil, avec AirDrop ou iCloud Drive.</li>
            <li>Sur l’autre appareil, ouvre ces réglages et importe le fichier.</li>
          </ol>
          <p>Les deux progressions sont réunies : rien n’est perdu, ni d’un côté, ni de l’autre. Refais-le quand tu changes d’appareil.</p>
        </details>
      </div>
      <input ref={champ} type="file" accept=".json,application/json" hidden aria-label="Fichier de progression" onChange={(e) => void recevoir(e.target.files?.[0])} />
      <p className="note">
        <strong>Chaque appareil garde sa propre progression.</strong> PyQuest n’a ni compte ni serveur : rien ne se copie tout
        seul du Mac à l’iPhone, et c’est toi qui transportes le fichier.{' '}
        <span>{dernier ? `Dernier export : ${enDate(dernier)}.` : 'Tu n’as encore rien exporté.'}</span>
      </p>
      <p role="status" className="message">
        {message}
      </p>
      {recu && fusion && (
        <div className="carte" role="group" aria-label="Import à confirmer">
          <h3>Importer ce fichier ?</h3>
          <p>{typographie(`Fichier${recu.exporte ? ` du ${enDate(recu.exporte)}` : ''} : ${resumer(recu.progression)}.`)}</p>
          <p>{typographie(`Cet appareil, aujourd'hui : ${resumer(p)}.`)}</p>
          <p>
            <strong>{typographie(`Après la fusion : ${resumer(fusion)}.`)}</strong>
          </p>
          <div className="commandes">
            <button
              type="button"
              className="bouton principal"
              onClick={() =>
                void remplacer(fusion).then(() => {
                  setRecu(null);
                  setMessage('Progression importée.');
                })
              }
            >
              Réunir les deux
            </button>
            <button type="button" className="bouton secondaire" onClick={() => setRecu(null)}>
              Annuler
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const resumer = (p: Progression) => `${pluriel(terminees(p), 'étape terminée', 'étapes terminées')}, ${pointsTotal(p)} XP`;

function telecharger(fichier: File) {
  const adresse = URL.createObjectURL(fichier);
  const lien = Object.assign(document.createElement('a'), { href: adresse, download: fichier.name });
  lien.click();
  setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
}
