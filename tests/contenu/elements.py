"""Liste les éléments de Python utilisés par un code, pour vérifier qu'ils ont été enseignés."""

import ast
import builtins
import json

NEUTRES = {"Module", "Expr", "Name", "Load", "Store", "Del", "Constant", "Pass"}


def elements(code):
    trouves = set()
    methodes = set()
    arbre = ast.parse(code)
    for noeud in ast.walk(arbre):
        if isinstance(noeud, ast.Call):
            if isinstance(noeud.func, ast.Name):
                if hasattr(builtins, noeud.func.id):
                    trouves.add(f"Call:{noeud.func.id}")
            elif isinstance(noeud.func, ast.Attribute):
                trouves.add(f"Methode:{noeud.func.attr}")
                methodes.add(id(noeud.func))
    for noeud in ast.walk(arbre):
        nom = type(noeud).__name__
        if nom in NEUTRES or nom == "Call" or id(noeud) in methodes:
            continue
        if isinstance(noeud, ast.Import):
            trouves.update(f"Import:{a.name}" for a in noeud.names)
        if isinstance(noeud, ast.ImportFrom):
            trouves.add(f"Import:{noeud.module}")
        trouves.add(nom)
    return json.dumps(sorted(trouves))
