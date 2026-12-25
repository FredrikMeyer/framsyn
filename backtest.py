"""Retrospective inflation-only diagnostic. See VALIDATION.md for limitations."""
import csv
from pathlib import Path

import numpy as np

from economy import simulate
from outlook import read

HORIZONS = (1, 3, 6)
# Follow the economy without conditioning on hypothetical ceasefires or 2027 weights.
UNCONDITIONAL = {"weights": {"history": 1}, "assumptions": {"history": {"first_month": 13}}}


def observations():
    with Path(__file__).with_name("inflation.csv").open() as f:
        rows = list(csv.DictReader(f))
    months = np.array([row["month"] for row in rows], dtype="datetime64[M]")
    rates = np.array([float(row["inflation_yoy_pct"]) for row in rows])
    if not np.isfinite(rates).all() or not np.all(np.diff(months.astype(int)) == 1):
        raise ValueError("Expected consecutive monthly inflation observations")
    return months, rates


def predict(history):
    """Inputs and outputs in percentage points. No future observations accepted."""
    params = read("economy.json")
    params["opening_inflation"] = float(history[-1]) / 100
    paths = simulate(read("model.json"), UNCONDITIONAL, 1, params, params["defaults"])
    model = np.asarray(paths["means"]["inflation"]) * 100
    return {h: (model[h-1], history[-1]) for h in HORIZONS}


def evaluate(months, rates):
    records = []
    for i in range(len(months)-1):
        if str(months[i]) < "2022-07":
            continue
        for h, (forecast, naive) in predict(rates[:i+1]).items():
            j = i + h
            if j < len(months) and "2023-01" <= str(months[j]) <= "2025-12":
                records.append((str(months[j]), h, forecast, naive, rates[j]))
    return records


def score(records, start, end, horizon):
    errors = np.array([[f-y, n-y] for date,h,f,n,y in records
                       if start <= date <= end and h == horizon])
    return len(errors), np.abs(errors).mean(axis=0), np.sqrt((errors**2).mean(axis=0))


if __name__ == "__main__":
    results = evaluate(*observations())
    print("Target period  Horizon  N   MAE model,last   RMSE model,last (percentage points)")
    for period in ("2023", "2024", "2025", "2023–25"):
        start, end = (period, period) if len(period)==4 else ("2023", "2025")
        for horizon in HORIZONS:
            n, mae, rmse = score(results, start+"-01", end+"-12", horizon)
            print(f"{period:12} {horizon:5}m {n:3}   {mae[0]:.3f} {mae[1]:.3f}       {rmse[0]:.3f} {rmse[1]:.3f}")
