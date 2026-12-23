"""Liste les éléments de Python utilisés par un code, pour vérifier qu'ils ont été enseignés."""

import ast
import builtins
import json

NEUTRES = {"Module", "Expr", "Name", "Load", "Store", "Del", "Constant", "Pass"}


def elements(code):
    trouves = set()
    methodes = set()
    arbre = ast.parse(code)
    # Les méthodes écrites dans le code lui-même n'ont pas besoin d'être autorisées.
    maison = {
        f.name
        for c in ast.walk(arbre)
        if isinstance(c, ast.ClassDef)
        for f in c.body
        if isinstance(f, ast.FunctionDef)
    }
    attributs_maison = {
        n.attr for n in ast.walk(arbre) if isinstance(n, ast.Attribute) and isinstance(n.ctx, ast.Store)
    }
    for noeud in ast.walk(arbre):
        if isinstance(noeud, ast.Call):
            if isinstance(noeud.func, ast.Name):
                if hasattr(builtins, noeud.func.id):
                    trouves.add(f"Call:{noeud.func.id}")
            elif isinstance(noeud.func, ast.Attribute):
                if noeud.func.attr not in maison:
                    trouves.add(f"Methode:{noeud.func.attr}")
                methodes.add(id(noeud.func))
    for noeud in ast.walk(arbre):
        nom = type(noeud).__name__
        if nom in NEUTRES or nom == "Call" or id(noeud) in methodes:
            continue
        if isinstance(noeud, ast.Attribute) and noeud.attr not in attributs_maison:
            trouves.add(f"Attribut:{noeud.attr}")
        if isinstance(noeud, ast.Import):
            trouves.update(f"Import:{a.name}" for a in noeud.names)
        if isinstance(noeud, ast.ImportFrom):
            # scikit-learn est trop vaste : c'est chaque modèle importé qui doit avoir été enseigné.
            noms = [a.name for a in noeud.names] if noeud.module.startswith("sklearn") else [noeud.module]
            trouves.update(f"Import:{n}" for n in noms)
        trouves.add(nom)
    return json.dumps(sorted(trouves))
