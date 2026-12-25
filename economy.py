"""Hybrid simulation. All economic units and bargaining parameters are synthetic."""
import math

import numpy as np

from framsyn import Model, probability
from outlook import read


def scale_odds(p, multiplier):
    return p * multiplier / (1 + p * (multiplier - 1))


def budget(reserves, debt, balance):
    """Use reserves for up to half the shortfall. Save any surplus."""
    gap = np.maximum(0, -balance)
    draw = np.minimum(reserves, 0.5 * gap)
    return reserves - draw + np.maximum(0, balance), debt + gap - draw


def monthly_paths(model, params, controls, scenario, multipliers):
    """Yield all paths before any ceasefire selection, with one multiplier per month."""
    n = params["paths"]
    flags = 2 ** np.arange(len(model.names) - 1, -1, -1)
    # Common random numbers keep comparisons stable when users edit inputs.
    rng = np.random.default_rng(params["seed"])
    state = rng.choice(len(model.states), size=n, p=model.initial)
    reserves = np.full(n, controls["reserves"], dtype=float)
    debt = np.full(n, params["opening_debt"], dtype=float)
    inflation = np.full(n, params["opening_inflation"])
    raw_oil = np.full(n, params["oil_income"] * controls["oil"] / 100)
    for t in range(12):
        u = rng.random((n, len(model.names)))
        bits = u < model.rates[state]
        for key, value in scenario.get("force", {}).items():
            if value not in (0, 1) or key == "ru_fiscal_stress":
                raise ValueError("Invalid driver override")
            bits[:, model.names.index(key)] = value

        def node(key):
            return bits[:, model.names.index(key)]

        # Monthly flows in units of 1% of reference monthly spending.
        target = params["oil_income"] * controls["oil"] / 100
        target *= np.where(node("oil_revenue_high"), 1.25, 0.75)
        raw_oil = 0.6 * raw_oil + 0.4 * target * rng.lognormal(-0.005, 0.1, n)
        # Multiply realized receipts only in the specified months.
        oil = raw_oil * multipliers[t]
        gap = node("ru_replacement_gap")
        strain = node("ua_strain")
        inflation = np.clip(0.85 * inflation + 0.15 * (0.04 + 0.04 * gap
                            + 0.0002 * (debt - params["opening_debt"]))
                            + rng.normal(0, 0.003, n), 0, 0.5)
        rate = inflation + 0.04 + 0.0001 * debt + params.get("rate_shift", 0)
        interest = debt * rate / 12
        balance = (params["non_oil_income"] + oil - params["monthly_spending"]
                   - 3 * gap - interest)
        reserves, debt = budget(reserves, debt, balance)
        pressure = (debt - params["opening_debt"]) / 100 - reserves / 60 + (rate - 0.15) * 5
        idx = model.names.index("ru_fiscal_stress")
        bits[:, idx] = u[:, idx] < 1 / (1 + np.exp(-pressure))
        state = bits @ flags

        yield (oil, reserves, debt, inflation, rate, balance, interest,
               bits[:, idx], gap, strain)


def simulate(config, outlook, odds, params, controls):
    weights = outlook["weights"]
    if weights.keys() != outlook["assumptions"].keys() or not math.isclose(
        math.fsum(map(probability, weights.values())), 1, rel_tol=1e-12
    ):
        raise ValueError("Invalid scenario weights")
    if not math.isfinite(odds) or odds <= 0:
        raise ValueError("Expected positive finite odds multiplier")
    for key in ("russia", "ukraine", "terms"):
        probability(controls[key] / 100)
    if not 0 <= controls["reserves"] <= 200 or not 0 <= controls["oil"] <= 200:
        raise ValueError("Invalid economic controls")
    model = Model(config["nodes"])
    n = params["paths"]
    metrics = ("oil", "reserves", "debt", "inflation", "rate", "russia", "ukraine")
    means = {name: np.zeros(12) for name in metrics}
    active = np.zeros(12)
    curves = {}
    for name, w in weights.items():
        scenario = outlook["assumptions"][name]
        survival = np.ones(n)
        curve = []
        for t, row in enumerate(monthly_paths(model, params, controls, scenario, [1]*12)):
            oil, reserves, debt, inflation, rate, _, _, stress, gap, strain = row
            # Conditional independence given economic and military conditions.
            ru = scale_odds(controls["russia"] / 100,
                            np.exp(0.9 * stress + 0.5 * gap - 0.8 * strain))
            ua = scale_odds(controls["ukraine"] / 100, np.exp(0.8 * strain - 0.4 * gap))
            joint = ru * ua * controls["terms"] / 100 * params["implementation"]
            active[t] += w * survival.mean()
            for key, values in zip(metrics, (oil, reserves, debt, inflation, rate, ru, ua)):
                means[key][t] += w * (survival * values).mean()
            if t + 1 >= scenario.get("first_month", 1):
                survival *= 1 - scale_odds(joint, odds)
            curve.append(float(1 - survival.mean()))
        curves[name] = curve
    total = sum(weights[k] * np.array(v) for k, v in curves.items())
    return {"total": total.tolist(), "curves": curves,
            "means": {k: (v / active).tolist() for k, v in means.items()}}


if __name__ == "__main__":
    settings = read("economy.json")
    result = simulate(read("model.json"), read("outlook.json"), 1, settings, settings["defaults"])
    print("Illustrative cumulative probability by month")
    for month, value in enumerate(result["total"], 1):
        print(f"{month:02}  {value:.2%}")
