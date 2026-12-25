import json
import unittest
from pathlib import Path

import numpy as np

from framsyn import Model


class InferenceTests(unittest.TestCase):
    def setUp(self):
        config = json.loads(Path(__file__).with_name("model.json").read_text())
        self.model = Model(config["nodes"], config["ceasefire"])
        self.start = self.model.initial

    def test_stochastic(self):
        self.assertAlmostEqual(self.start.mass.sum(), 1)
        for force in [{}, {"us_aid_high": 0, "eu_aid_high": 1}]:
            matrix = self.model.transition(force)
            self.assertTrue((matrix >= 0).all())
            np.testing.assert_allclose(matrix.sum(axis=1), 1)

    def test_constant_hazard(self):
        self.model.hazard[:] = 0.1
        np.testing.assert_allclose(self.model.forecast(self.start, 24),
                                   1 - 0.9 ** np.arange(1, 25))

    def test_bayes(self):
        posterior = self.model.observe(self.start, {"us_aid_high": [0.2, 0.8]})
        self.assertAlmostEqual(self.model.marginals(posterior)["us_aid_high"], 0.8)

    def test_survival_conditioning(self):
        # Equal prior predictive weights and hazards 1/4 and 3/4.
        model = Model({"x": {"prior": 0.1, "transition": {"intercept": 0, "effects": {}}}},
                      {"intercept": -np.log(3), "effects": {"x": 2*np.log(3)}})
        posterior = model.update(model.initial, {})
        self.assertAlmostEqual(model.marginals(posterior)["x"], 0.25)

    def test_intervention_lag(self):
        high, low = [self.model.forecast(self.start, 2, {"eu_aid_high": v}) for v in (1, 0)]
        self.assertAlmostEqual(high[0], low[0])
        self.assertLess(high[1], low[1])

    def test_invalid_inputs(self):
        for pair in [[0, 0], [0, 2]]:
            with self.assertRaises(ValueError):
                self.model.observe(self.start, {"ua_strain": pair})
        with self.assertRaises(ValueError):
            self.model.transition({"missing": 1})
