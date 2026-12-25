"""Annual mixture of expert scenarios. See REPORT.md for interpretation."""

import json
import math
from pathlib import Path


from framsyn import Model, probability


def read(name):
    return json.loads(Path(__file__).with_name(name).read_text())


def mixture(config, outlook, odds=1.0):
    """Draw one regime per year. Scale monthly odds, preserving relative effects."""
    weights = outlook["weights"]
    settings = outlook["assumptions"]
    if weights.keys() != settings.keys() or not math.isclose(
        math.fsum(map(probability, weights.values())), 1.0, rel_tol=1e-12
    ):
        raise ValueError("Expected one weight per scenario, summing to one")
    hazard = dict(config["ceasefire"])
    hazard["intercept"] += math.log(odds)
    model = Model(config["nodes"], hazard)
    curves = {k: model.forecast(model.initial, 12, **settings[k]) for k in weights}
    total = sum(weights[k] * curves[k] for k in weights)
    return curves, total


def main():
    config, outlook = read("model.json"), read("outlook.json")
    weights = outlook["weights"]
    print(outlook["year"], "first general ceasefire | illustrative, uncalibrated")
    print(outlook["source"])
    curves, total = mixture(config, outlook)
    print(f"{'Scenario':22} {'Weight':>8} {'By June':>10} {'By Dec':>10} {'Dec share (pp)':>16}")
    for name, curve in curves.items():
        w = weights[name]
        print(f"{name:22} {w:8.0%} {curve[5]:10.2%} {curve[-1]:10.2%} {100*w*curve[-1]:16.2f}")
    print(f"{'Weighted':31} {total[5]:10.2%} {total[-1]:10.2%}")
    print(f"Conditional on no ceasefire through June: {(total[-1]-total[5])/(1-total[5]):.2%}")
    for odds in (0.5, 1, 2):
        _, cdf = mixture(config, outlook, odds)
        print(f"Monthly odds x{odds}: {cdf[-1]:.2%} by December")
    for name, curve in curves.items():
        if name != "Managed attrition":
            delta = curve[-1] - curves["Managed attrition"][-1]
            print(f"Move 10 pp from managed attrition to {name}: {total[-1]+0.1*delta:.2%}")
    for name in ("Ceasefire opening", "Support erodes", "Sudden rupture"):
        other = total[-1] - weights[name]*curves[name][-1]
        print(f"If {name} converts at 50%: {other + weights[name]*0.5:.2%}")


if __name__ == "__main__":
    main()
