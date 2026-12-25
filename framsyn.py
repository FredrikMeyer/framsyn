"""Enumerate binary states and precompute transition rates for economy.py."""
import itertools

import numpy as np


def probability(value):
    if type(value) not in (int, float) or not 0 <= value <= 1:
        raise ValueError(f"Expected probability in [0, 1], got {value!r}")
    return value


class Model:
    def __init__(self, nodes):
        self.names = list(nodes)
        if not 1 <= len(nodes) <= 10:
            raise ValueError("Dense inference supports 1–10 binary nodes")
        self.states = np.array(list(itertools.product([0, 1], repeat=len(nodes))))
        self.initial = self._joint([probability(n["prior"]) for n in nodes.values()])
        # Fiscal stress is computed from the simulated budget each month.
        self.rates = np.column_stack([
            np.zeros(len(self.states)) if key == "ru_fiscal_stress"
            else self._logistic(node["transition"])
            for key, node in nodes.items()
        ])

    def _logistic(self, equation):
        intercept = equation["intercept"]
        weights = np.zeros(len(self.names))
        for name, beta in equation["effects"].items():
            weights[self.names.index(name)] = beta
        logits = intercept + self.states @ weights
        if not np.isfinite(logits).all():
            raise ValueError("Non-finite log odds")
        return np.exp(-np.logaddexp(0, -logits))

    def _joint(self, rates):
        return np.where(self.states, rates, 1 - np.asarray(rates)).prod(axis=-1)
