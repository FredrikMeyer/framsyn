import unittest

import numpy as np

from economy import monthly_paths, simulate
from fiscal import compare, crossing
from framsyn import Model
from outlook import read


class FiscalTests(unittest.TestCase):
    def setUp(self):
        self.model = read("model.json")
        self.params = read("economy.json")
        self.inputs = read("fiscal.json")

    def test_first_crossing_including_equality_and_recovery(self):
        paths = np.array([[2, 5, 5, 7], [5, 2, 4, 7], [1, 0, 6, 7]])
        self.assertEqual(crossing(paths, 2), {
            "first": [.25, .25, 0], "risk": [.25, .5, .5], "never": .5})

    def test_six_month_shock(self):
        result = compare(self.model, self.params, self.inputs)
        base, shock = result["baseline"], result["scenario"]
        np.testing.assert_allclose(shock["oil"][:6], np.array(base["oil"][:6])*.7)
        np.testing.assert_allclose(shock["oil"][6:], base["oil"][6:])
        self.assertGreater(shock["debt"][-1], base["debt"][-1])

    def test_independence(self):
        expected = compare(self.model, self.params, self.inputs)
        self.params["implementation"] = 0
        self.params["defaults"].update(russia=0, ukraine=0, terms=0)
        self.assertEqual(expected, compare(self.model, self.params, self.inputs))

    def test_no_change(self):
        result = compare(self.model, self.params, dict(self.inputs, shock=0))
        self.assertEqual(result["baseline"], result["scenario"])

    def test_stock_flow_identity_each_path(self):
        params = self.params
        reserves, debt = self.inputs["reserves"], params["opening_debt"]
        for row in monthly_paths(Model(self.model["nodes"]), params, params["defaults"],
                                 {}, [.7]*6 + [1]*6):
            _, r, d, _, _, balance, *_ = row
            np.testing.assert_allclose((r-reserves)-(d-debt), balance, atol=1e-11)
            self.assertTrue((r >= 0).all())
            reserves, debt = r, d

    def test_invalid_duration(self):
        with self.assertRaises(ValueError):
            compare(self.model, self.params, dict(self.inputs, start=12, duration=2))

    def test_ceasefire_regression(self):
        result = simulate(self.model, read("outlook.json"), 1, self.params, self.params["defaults"])
        expected = [0.006982082549881319, 0.013855404274490835, 0.020713596799216104,
                    0.02747918596659843, 0.03418656049547743, 0.04088192742804017,
                    0.05183877132088987, 0.06280270309567233, 0.07379578955358204,
                    0.08459983142077238, 0.09520291051996092, 0.10574076727006175]
        np.testing.assert_allclose(result["total"], expected, atol=1e-10, rtol=0)
