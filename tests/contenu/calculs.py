"""Outils disponibles dans les champs « verification » du contenu : math, np, NormalDist et les trois fonctions."""

import math
from statistics import NormalDist

import numpy as np


def est_vrai(resultat):
    """Refuse tout ce qui n'est pas exactement vrai ou faux, par exemple un nombre oublié."""
    return isinstance(resultat, (bool, np.bool_)) and bool(resultat)


def proche(a, b, ecart=1e-9):
    """Vrai si a et b sont égaux, à l'écart près. Marche aussi avec des listes."""
    return bool(np.all(np.abs(np.asarray(a, dtype=float) - np.asarray(b, dtype=float)) <= ecart))


def pente(f, x, h=1e-5):
    """Dérivée de f en x, mesurée sur la courbe, sans la formule."""
    return (f(x + h) - f(x - h)) / (2 * h)


def derivee_juste(f, derivee, points=(-2.0, -0.5, 0.3, 1.0, 2.5)):
    """Vrai si « derivee » est bien la pente de f en plusieurs points."""
    return all(abs(pente(f, x) - derivee(x)) < 1e-6 for x in points)
