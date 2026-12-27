// Donner un fichier à l'apprenant : sa progression, ou un notebook.

/** Sur iPhone, le menu Partager propose AirDrop et Fichiers. Ailleurs, un simple téléchargement. Rend faux si l'on a annulé. */
export async function donnerFichier(fichier: File): Promise<boolean> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const adresse = URL.createObjectURL(fichier);
  Object.assign(document.createElement('a'), { href: adresse, download: fichier.name }).click();
  setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
  return true;
}
