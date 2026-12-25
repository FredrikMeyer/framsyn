"""Paired 2027 fiscal scenarios with no negotiation weights or event selection."""
import argparse
import json

import numpy as np

from economy import monthly_paths
from framsyn import Model
from outlook import read


def crossing(reserves, threshold):
    """Rows are month ends. Count each path only on its first qualifying date."""
    reached = np.maximum.accumulate(reserves <= threshold, axis=0).mean(axis=1)
    return {"first": np.diff(reached, prepend=0).tolist(), "risk": reached.tolist(),
            "never": float(1 - reached[-1])}


def compare(config, params, edits):
    for k, lo, hi in (("start", 1, 12), ("duration", 1, 13-edits["start"]),
                      ("shock", -100, 100), ("threshold", 0, 200),
                      ("reserves", 0, 200), ("debt", 0, 1000),
                      ("spending", 50, 150), ("spread", -4, 10)):
        if type(edits[k]) is not int or not lo <= edits[k] <= hi:
            raise ValueError(f"{k} must be an integer in [{lo}, {hi}]")
    model = Model(config["nodes"])
    results = {}
    for key in ("baseline", "scenario"):
        factors = np.ones(12)
        settings = params.copy()
        reserves = params["defaults"]["reserves"]
        if key == "scenario":
            start = edits["start"] - 1
            factors[start:start+edits["duration"]] += edits["shock"] / 100
            settings.update(opening_debt=edits["debt"], monthly_spending=edits["spending"],
                            rate_shift=edits["spread"]/100)
            reserves = edits["reserves"]
        paths = list(monthly_paths(model, settings, {"reserves": reserves, "oil": 100}, {}, factors))
        variables = ("oil", "reserves", "debt", "inflation", "rate", "balance", "interest")
        means = {name: np.mean([row[i] for row in paths], axis=1).tolist()
                 for i, name in enumerate(variables)}
        results[key] = {**means, **crossing(np.stack([r[1] for r in paths]), edits["threshold"])}
    return results


if __name__ == "__main__":
    defaults = read("fiscal.json")
    parser = argparse.ArgumentParser(description=__doc__)
    for name, value in defaults.items():
        parser.add_argument("--" + name, type=int, default=value)
    controls = vars(parser.parse_args())
    print(json.dumps(compare(read("model.json"), read("economy.json"), controls), indent=2))
