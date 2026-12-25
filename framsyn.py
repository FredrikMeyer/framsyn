"""Exact filtering and first-ceasefire forecasts for a binary dynamic Bayesian network."""

import argparse
import itertools
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np


@dataclass(frozen=True)
class Belief:
    """Joint distribution at month end, conditional on continuing conflict."""
    mass: np.ndarray


def probability(value):
    if type(value) not in (int, float) or not 0 <= value <= 1:
        raise ValueError(f"Expected probability in [0, 1], got {value!r}")
    return value


class Model:
    def __init__(self, nodes, ceasefire):
        self.names = list(nodes)
        if not 1 <= len(nodes) <= 10:
            raise ValueError("Dense inference supports 1–10 binary nodes")
        self.states = np.array(list(itertools.product([0, 1], repeat=len(nodes))))
        self.initial = Belief(self._joint([probability(n["prior"]) for n in nodes.values()]))
        self.rates = np.column_stack([self._logistic(n["transition"]) for n in nodes.values()])
        self.hazard = self._logistic(ceasefire)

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

    def transition(self, force=None):
        """Rows are current states. Overrides replace next-state mechanisms."""
        rates = self.rates.copy()
        for name, value in (force or {}).items():
            if value not in (0, 1):
                raise ValueError("Interventions require 0 or 1")
            rates[:, self.names.index(name)] = value
        return self._joint(rates[:, None, :])

    def marginals(self, belief):
        return dict(zip(self.names, (belief.mass @ self.states).tolist()))

    def observe(self, belief, evidence):
        """Likelihood pairs are P(report | node=0), P(report | node=1)."""
        mass = belief.mass.copy()
        for name, pair in evidence.items():
            low, high = pair
            mass *= np.where(self.states[:, self.names.index(name)],
                             probability(high), probability(low))
            if mass.sum() == 0:
                raise ValueError(f"Impossible evidence for {name}")
            mass /= mass.sum()
        return Belief(mass)

    def update(self, belief, evidence):
        """Advance one observed month in which no ceasefire occurred."""
        predicted = belief.mass @ self.transition()
        ongoing = predicted * (1 - self.hazard)
        if ongoing.sum() == 0:
            raise ValueError("Continued conflict has zero probability")
        return self.observe(Belief(ongoing / ongoing.sum()), evidence)

    def forecast(self, belief, months, force=None, *, first_month=1):
        """CDF of first ceasefire. Interventions apply from month 1 onward."""
        if type(first_month) is not int or first_month < 1:
            raise ValueError("First eligible month must be positive")
        if months < 1:
            raise ValueError("Horizon must be positive")
        transition = self.transition(force)
        mass = belief.mass
        events = []
        for month in range(1, months + 1):
            predicted = mass @ transition
            if month < first_month:
                events.append(0.0)
                mass = predicted
                continue
            events.append(predicted @ self.hazard)
            mass = predicted * (1 - self.hazard)
        return np.cumsum(events)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=Path(__file__).with_name("model.json"))
    parser.add_argument("--history", type=Path, help="JSON array of monthly reports")
    parser.add_argument("--months", type=int, default=24)
    args = parser.parse_args()
    config = json.loads(args.config.read_text())
    model = Model(config["nodes"], config["ceasefire"])
    belief = model.initial
    if args.history:
        history = json.loads(args.history.read_text())
        if not isinstance(history, list):
            parser.error("history must be an array")
        for reports in history:
            belief = model.update(belief, reports)
    print("Illustrative assumptions only. Uncalibrated P(first ceasefire by month).")
    print("Starting marginals:", {k: round(v, 3) for k, v in model.marginals(belief).items()})
    horizons = sorted({m for m in [1, 6, 12, 24, args.months] if m <= args.months})
    print(f"{'Scenario':32}" + "".join(f"{m:>8}m" for m in horizons))
    for name, force in config["scenarios"].items():
        cdf = model.forecast(belief, args.months, force)
        print(f"{name:32}" + "".join(f"{cdf[m-1]:9.2%}" for m in horizons))


if __name__ == "__main__":
    main()
