import unittest

import numpy as np

from backtest import HORIZONS, evaluate, observations, score


class BacktestTests(unittest.TestCase):
    def test_origin_alignment(self):
        months, rates = observations()
        records = evaluate(months, rates)
        for h in HORIZONS:
            rows = [r for r in records if r[1] == h]
            self.assertEqual(len(rows), 36)
            for target, _, _, previous, actual in rows:
                i = list(months).index(np.datetime64(target))
                self.assertEqual((previous, actual), (rates[i-h], rates[i]))

    def test_future_values_do_not_change_forecast(self):
        months, rates = observations()
        end = list(months).index(np.datetime64("2023-01")) + 1
        history = rates[:end].copy()
        before = evaluate(months[:end], history)
        history[-1] += 10
        after = evaluate(months[:end], history)
        self.assertEqual(len(before), 3)
        self.assertEqual([r[:-1] for r in before], [r[:-1] for r in after])

    def test_loss_units(self):
        rows = [("2023-01", 1, 5, 6, 5), ("2023-02", 1, 4, 5, 6)]
        n, mae, rmse = score(rows, "2023-01", "2023-02", 1)
        self.assertEqual(n, 2)
        np.testing.assert_allclose(mae, [1, 1])
        np.testing.assert_allclose(rmse, [np.sqrt(2), 1])
