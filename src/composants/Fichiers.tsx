// Fichiers fournis à un programme, ou créés par lui.
export function Fichiers({ titre, fichiers, ouverts = false }: { titre: string; fichiers: { nom: string; contenu: string }[]; ouverts?: boolean }) {
  return fichiers.map((f) => (
    <details key={f.nom} className="fichier" open={ouverts}>
      <summary>
        {titre} <code>{f.nom}</code>
      </summary>
      <pre tabIndex={0} aria-label={`Contenu de ${f.nom}`}>
        {f.contenu}
      </pre>
    </details>
  ));
}
