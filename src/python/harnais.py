"""Harnais d'exécution de PyQuest.

Lance le code de l'apprenant dans un espace neuf, capture ce qu'il affiche,
puis lance les tests. Ce fichier sert à l'app (Web Worker) et aux tests automatiques :
les solutions sont donc vérifiées dans les conditions réelles.
"""

import ast
import builtins
import io
import json
import linecache
import os
import shutil
import sys
import tempfile
import time
import traceback

FICHIER = "ton_code.py"
LIMITE_SORTIE = 20_000  # caractères affichés au maximum
INTERVALLE = 0.05  # secondes entre deux envois à l'écran
LIMITE_FICHIER = 4_000  # caractères montrés pour un fichier créé par le programme
LIGNES_DIRECTES = 100  # premières lignes envoyées tout de suite, pour les voir même si le code se bloque


class _Sortie(io.TextIOBase):
    """Remplace sys.stdout : garde le texte et l'envoie à l'écran par paquets."""

    def __init__(self, emettre):
        self._emettre = emettre
        self._attente = []
        self._garde = []
        self._taille = 0
        self._directes = LIGNES_DIRECTES
        self._dernier = time.monotonic()
        self.coupee = False

    def writable(self):
        return True

    def write(self, texte):
        longueur = len(texte)
        if self.coupee:
            return longueur
        reste = LIMITE_SORTIE - self._taille
        if longueur > reste:
            texte = texte[:reste]
            self.coupee = True
        self._taille += len(texte)
        self._garde.append(texte)
        self._attente.append(texte)
        directe = self._directes > 0 and texte.endswith("\n")
        self._directes -= directe
        if directe or self.coupee or time.monotonic() - self._dernier > INTERVALLE:
            self.vider()
        return longueur

    def vider(self):
        if self._attente:
            self._emettre("".join(self._attente))
            self._attente.clear()
        self._dernier = time.monotonic()

    @property
    def texte(self):
        return "".join(self._garde)


def _input_indisponible(message=""):
    raise RuntimeError("PYQUEST_INPUT")


def _decrire(erreur):
    """Résume une erreur : type, message, ligne dans le code de l'apprenant, texte original."""
    ligne = None
    if isinstance(erreur, SyntaxError):
        ligne = erreur.lineno
    else:
        for cadre in traceback.extract_tb(erreur.__traceback__):
            if cadre.filename == FICHIER:
                ligne = cadre.lineno
    original = "".join(traceback.format_exception_only(erreur)).strip()
    return {
        "type": type(erreur).__name__,
        "message": str(erreur),
        "ligne": ligne,
        "original": original,
    }


def _figures():
    """Convertit les graphiques matplotlib ouverts en images PNG (base64)."""
    if "matplotlib.pyplot" not in sys.modules:
        return []
    import base64

    plt = sys.modules["matplotlib.pyplot"]
    images = []
    for numero in plt.get_fignums():
        tampon = io.BytesIO()
        plt.figure(numero).savefig(tampon, format="png", dpi=110, bbox_inches="tight")
        images.append(base64.b64encode(tampon.getvalue()).decode())
    plt.close("all")
    return images


def _fichiers_ecrits(fournis):
    """Contenu des fichiers créés ou modifiés par le programme dans son dossier."""
    ecrits = []
    for nom in sorted(os.listdir()):
        if not os.path.isfile(nom):
            continue
        with open(nom, encoding="utf-8", errors="replace") as f:
            contenu = f.read(LIMITE_FICHIER)
        if fournis.get(nom) != contenu:
            ecrits.append({"nom": nom, "contenu": contenu})
    return ecrits


def _outils(code):
    """Outils offerts aux tests, en plus des variables de l'apprenant."""

    def rejouer(**valeurs):
        """Relance le code en remplaçant la valeur de départ de certaines variables."""
        arbre = ast.parse(code)
        for noeud in arbre.body:
            if isinstance(noeud, ast.Assign) and isinstance(noeud.targets[0], ast.Name):
                nom = noeud.targets[0].id
                if nom in valeurs:
                    noeud.value = ast.parse(repr(valeurs.pop(nom)), mode="eval").body
        assert not valeurs, "variable absente du code"
        espace = {"__name__": "__main__", "print": lambda *a, **k: None}
        exec(compile(ast.fix_missing_locations(arbre), "essai.py", "exec"), espace)
        return espace

    def noms_dans(variable):
        """Noms utilisés à droite du signe = dans la dernière ligne qui range cette variable."""
        lignes = [
            n
            for n in ast.walk(ast.parse(code))
            if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", None) == variable
        ]
        return {n.id for n in ast.walk(lignes[-1].value) if isinstance(n, ast.Name)}

    return {"rejouer": rejouer, "noms_dans": noms_dans}


def _tester(test, espace, code, sortie):
    """Lance un test sur une copie de l'espace de noms. Un test réussit s'il ne lève rien."""
    contexte = dict(espace)
    contexte.update(_outils(code), code=code, sortie=sortie)
    try:
        exec(compile(test["code"], "test.py", "exec"), contexte)
    except Exception:
        return False
    return True


def executer(code, tests_json="[]", emettre=lambda texte: None, fichiers_json="{}"):
    """Exécute le code puis ses tests. Renvoie un résultat au format JSON.

    Le programme tourne dans un dossier neuf, avec les fichiers fournis par la leçon.
    """
    tests = json.loads(tests_json)
    fournis = json.loads(fichiers_json)
    depart = os.getcwd()
    dossier = tempfile.mkdtemp()
    os.chdir(dossier)
    for nom, contenu in fournis.items():
        with open(nom, "w", encoding="utf-8") as f:
            f.write(contenu)
    espace = {"__name__": "__main__", "__builtins__": dict(vars(builtins), input=_input_indisponible)}
    sortie = _Sortie(emettre)
    ancienne = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = sortie
    # Permet à Python de citer la bonne ligne dans ses messages.
    linecache.cache[FICHIER] = (len(code), None, code.splitlines(True), FICHIER)
    erreur = None
    images = []
    ecrits = []
    reussis = []
    try:
        try:
            exec(compile(code, FICHIER, "exec"), espace)
            images = _figures()
        except SystemExit:
            pass
        except BaseException as e:
            erreur = _decrire(e)
        sortie.vider()
        texte = sortie.texte
        ecrits = _fichiers_ecrits(fournis)
        sys.stdout = sys.stderr = _Sortie(lambda t: None)
        reussis = [erreur is None and _tester(t, espace, code, texte) for t in tests]
    finally:
        sys.stdout, sys.stderr = ancienne
        linecache.cache.pop(FICHIER, None)
        os.chdir(depart)
        shutil.rmtree(dossier, ignore_errors=True)
    return json.dumps(
        {
            "sortie": texte,
            "coupee": sortie.coupee,
            "erreur": erreur,
            "images": images,
            "fichiers": ecrits,
            "tests": reussis,
        }
    )
