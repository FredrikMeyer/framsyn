import unittest

import numpy as np

from outlook import mixture, read


class OutlookTests(unittest.TestCase):
    def setUp(self):
        self.config = read("model.json")
        self.outlook = read("outlook.json")

    def test_annual_mixture_with_known_hazard(self):
        self.config["ceasefire"] = {"intercept": 0, "effects": {}}
        curves, total = mixture(self.config, self.outlook)
        t = np.arange(1, 13)
        np.testing.assert_allclose(total, 0.30*(1-0.5**t) + 0.15*(1-0.5**np.maximum(t-6, 0)))
        np.testing.assert_array_equal(curves["Managed attrition"], np.zeros(12))

    def test_invalid_weight(self):
        self.outlook["weights"]["Sudden rupture"] = 0.1
        with self.assertRaises(ValueError):
            mixture(self.config, self.outlook)

    def test_missing_mapping(self):
        del self.outlook["assumptions"]["Support erodes"]
        with self.assertRaises(ValueError):
            mixture(self.config, self.outlook)

    def test_odds_sensitivity(self):
        low, mid, high = [mixture(self.config, self.outlook, x)[1] for x in (0.5, 1, 2)]
        self.assertTrue(np.all((low < mid) & (mid < high)))
        self.assertTrue(np.all(np.diff(mid) >= 0))
        self.assertLessEqual(high[-1], 0.45)
