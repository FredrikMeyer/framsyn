"""Shared settings loader and CLI entry point."""
import json
from pathlib import Path


def read(name):
    return json.loads(Path(__file__).with_name(name).read_text())


if __name__ == "__main__":
    from economy import simulate

    params = read("economy.json")
    result = simulate(read("model.json"), read("outlook.json"), 1, params, params["defaults"])
    for scenario, curve in result["curves"].items():
        print(f"{scenario:24} {curve[-1]:.2%}")
    print(f"Weighted by December     {result['total'][-1]:.2%}")
