import unittest

import numpy as np

from economy import budget, scale_odds, simulate
from outlook import read


class EconomyTests(unittest.TestCase):
    def setUp(self):
        self.settings = read("economy.json")
        self.outlook = read("outlook.json")

    def run_model(self, **changes):
        return simulate(read("model.json"), self.outlook, 1, self.settings,
                        dict(self.settings["defaults"], **changes))

    def test_financing_identity_and_floor(self):
        balances = np.array([-40, -12, 5])
        reserves, debt = budget(8, 50, balances)
        np.testing.assert_allclose(reserves, [0, 2, 13])
        np.testing.assert_allclose((reserves - 8) - (debt - 50), balances)

    def test_odds(self):
        self.assertAlmostEqual(scale_odds(0.1, 2), 2 / 11)

    def test_no_unilateral_agreement(self):
        for key in ("russia", "ukraine", "terms"):
            self.assertEqual(self.run_model(**{key: 0})["total"], [0] * 12)

    def test_timing_and_closed_form(self):
        result = self.run_model(russia=100, ukraine=100, terms=50)
        t = np.arange(1, 13)
        hazard = 0.5 * self.settings["implementation"]
        cdf = lambda m: 1 - (1 - hazard)**m
        expected = 0.3*cdf(t) + 0.15*cdf(np.maximum(0, t-6))
        np.testing.assert_allclose(result["total"], expected, atol=1e-12)

    def test_reproducible_and_monotone(self):
        result = self.run_model()
        self.assertEqual(result, self.run_model())
        self.assertTrue(np.all(np.diff(result["total"]) >= 0))
        self.assertLess(result["total"][-1], 0.45)
        self.assertLess(result["total"][-1], self.run_model(terms=80)["total"][-1])

    def test_oil_affects_financing(self):
        low = self.run_model(oil=60)["means"]
        high = self.run_model(oil=140)["means"]
        self.assertGreater(low["debt"][-1], high["debt"][-1])
        self.assertLess(low["reserves"][-1], high["reserves"][-1])

    def test_invalid(self):
        with self.assertRaises(ValueError):
            self.run_model(terms=101)
