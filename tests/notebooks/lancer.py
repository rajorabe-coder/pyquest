"""Lance pour de vrai les notebooks de contenu/, avec PyTorch : python tests/notebooks/lancer.py [n1 n2 ...]

Pour chaque notebook : toutes les cellules tournent dans l'ordre, les nombres cités dans les textes
sont contrôlés (champ « attendu »), chaque départ d'exercice échoue au contrôle et chaque solution le passe.
"""
import contextlib
import io
import sys
import tempfile
import time
from pathlib import Path

import matplotlib
import yaml

matplotlib.use("Agg")
CONTENU = Path(__file__).resolve().parents[2] / "contenu"
DEPARTS = yaml.safe_load((CONTENU / "monde-5/lecons/5-05.yaml").read_text("utf8"))["fichiers"]["departs.csv"].splitlines()


def lancer(code, espace, nom):
    """Exécute une cellule et rend ce qu'elle affiche."""
    sortie = io.StringIO()
    with contextlib.redirect_stdout(sortie):
        exec(compile(code, nom, "exec"), espace)
    return sortie.getvalue().rstrip()


def verifier(notebook, bavard):
    espace = {"__name__": "__main__"}
    for partie in notebook["parties"]:
        for numero, cellule in enumerate(partie["cellules"]):
            nom = f"{notebook['id']}, {partie['titre']}, cellule {numero + 1}"
            debut = time.perf_counter()
            if cellule["type"] == "code":
                sortie = lancer(cellule["code"], espace, nom)
                # Le contrôle travaille sur une copie : il ne doit rien laisser derrière lui.
                lancer(cellule.get("attendu", ""), {**espace, "DEPARTS": DEPARTS}, f"{nom}, attendu")
            elif cellule["type"] == "exercice":
                try:
                    essai = dict(espace)
                    lancer(cellule["depart"], essai, f"{nom}, départ")
                    lancer(cellule["controle"], essai, f"{nom}, contrôle")
                except Exception:
                    pass
                else:
                    raise SystemExit(f"{nom} : le départ passe déjà le contrôle")
                sortie = lancer(cellule["solution"], espace, f"{nom}, solution")
                lancer(cellule["controle"], espace, f"{nom}, contrôle")
            else:
                continue
            if bavard:
                print(f"--- {nom} ({time.perf_counter() - debut:.1f} s)\n{sortie}")


if __name__ == "__main__":
    choisis = [a for a in sys.argv[1:] if not a.startswith("-")]
    chemins = sorted(CONTENU.glob("monde-*/notebooks/*.yaml"))
    assert chemins, "aucun notebook trouvé"
    for chemin in chemins:
        if choisis and chemin.stem not in choisis:
            continue
        debut = time.perf_counter()
        with tempfile.TemporaryDirectory() as dossier, contextlib.chdir(dossier):
            verifier(yaml.safe_load(chemin.read_text("utf8")), "-v" in sys.argv)
        print(f"{chemin.stem} : tout est juste, en {time.perf_counter() - debut:.0f} s")
