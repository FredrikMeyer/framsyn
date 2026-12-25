# How to test Framsyn

25 December 2026 · [Reproduce the backtest](backtest.py) with `python backtest.py`

**The first test covers Russian inflation only.** Across 2023–25 the model lost to the last observation at one month. Its apparent six-month advantage came from 2023. We have no evidence yet that adding economic variables improves the ceasefire forecast.

## First experiment

The [Bank of Russia table](https://www.cbr.ru/eng/hd_base/infl/?UniDbQuery.From=01.01.2021&UniDbQuery.Posted=True&UniDbQuery.To=31.12.2025) credits Rosstat and the Bank of Russia. [The snapshot](inflation.csv) contains the monthly year-over-year inflation series in percent, January 2021 through December 2025. The policy rate is a different quantity from the model's borrowing cost.

Following [rolling-origin evaluation](https://otexts.com/fpp3/tscv.html), for each target month from January 2023 through December 2025, start 1, 3 or 6 observations earlier. At each origin initialize inflation with that month's observation. Keep the other starting conditions synthetic. Run the actual economic transition for 2,048 paths using the fixed default seed. Leave oil and aid unconstrained and turn off ceasefire selection. This avoids imposing the 2027 scenario weights or conditioning past economic forecasts on hypothetical agreements. Compare the simulated mean with carrying the latest observed annual inflation rate forward unchanged.

Mean absolute error in percentage points, lower is better. Each cell shows **Framsyn / last observation**.

| Target year | 1 month | 3 months | 6 months |
|---|---:|---:|---:|
| 2023 | 1.115 / 1.238 | 2.754 / 3.500 | 3.482 / 6.218 |
| 2024 | 0.515 / 0.273 | 1.240 / 0.573 | 2.001 / 1.393 |
| 2025 | 0.480 / 0.464 | 1.139 / 1.198 | 1.785 / 1.775 |
| All 36 targets | 0.704 / 0.659 | 1.711 / 1.757 | 2.423 / 3.128 |

The ranking depends on the loss function. At one month, root mean squared error favours Framsyn (1.286 vs 1.368), since it penalizes large misses more heavily. The model pulls inflation toward a synthetic target. This helped during the sharp change in 2023 and hurt at all horizons in 2024. The data cannot establish why.

### Limits and next test

This retrospective test uses today's published series and assumes an observation is known at the forecast origin. Actual releases lag the reference month and can be revised. Overlapping horizons share observations. The 108 forecast errors do not represent 108 independent experiments.

1. Keep 2026 outside model development. Before scoring it, record a fixed candidate specification, dataset version, commit and loss function. Save forecast issue dates and use only data released by each date.
2. Test an alternative inflation equation with an expanding-window estimate of persistence and drift. Compare it with both the current equation and last observation. Use one-month MAE as the primary score and report 3- and 6-month errors separately. Inspect performance with and without 2023. Do not tune on the holdout.
3. For debt and oil income, define reference spending and align units before testing against monthly budget releases. Evaluate intervals by coverage and width. Do not infer a negotiating coefficient from an improved inflation score.

## Testing the ceasefire probability

**Target.** First bilateral ceasefire actually taking effect across the entire front after the forecast origin. Exclude proposals, unilateral declarations, local pauses and holiday truces. Record breakdown separately. A signature date alone does not settle this question.

**Build the denominator.** Start with interstate dyads in the [UCDP Dyadic and Conflict Termination datasets](https://ucdp.uu.se/downloads/). Include conflicts without agreements. Check each episode against [PA-X agreement texts](https://www.peaceagreements.org/about-pax/) and dated accounts of implementation. A termination code alone can miss a temporary ceasefire. [ETH/PRIO's ceasefire data](https://ceasefireproject.org/cf-data/) cover civil conflicts, so use their coverage categories for coding guidance and keep these cases outside the primary interstate sample.

**Audit labels.** Keep dyad, episode, issue date, effective date, scope, parties, evidence links, competing end events and last verified observation date. Have two reviewers resolve ambiguous cases independently. Missing evidence is unknown. Count other definitive endings as competing events. Right-censor incomplete follow-up.

**Compare like with like.** First estimate a simple duration-dependent monthly event rate from earlier conflicts. Compare with a small regularized model using only variables available across cases. Hold out entire wars in chronological order, including all their dyads, and exclude Russia–Ukraine from training. Report sample and event counts. If too few comparable events remain, report the limitation instead of fitting many coefficients. The 2027 expert weights are specific to Ukraine and cannot be reused for other wars.

**Score predictions.** Archive monthly forecasts before outcomes arrive. At 3, 6 and 12 months compare to the duration baseline using the [Brier score](https://scikit-learn.org/stable/modules/model_evaluation.html#brier-score-loss), the mean squared difference between probability and binary outcome. For initial fixed-horizon scores use cohorts with complete administrative follow-up. Handle additional censoring explicitly. Report calibration by probability band with counts and resample entire wars for uncertainty. Separately compare forecasts with and without economic inputs to assess incremental value.

**Identifiability.** One event probability depends on the product of willingness on both sides, compatible terms and implementation. Even perfectly observed ceasefires alone cannot identify these four factors separately. Collect intermediate outcomes such as the start of bilateral talks and signed agreements, and pool unobserved stages when evidence is sparse. Until then the negotiation sliders are assumptions for sensitivity analysis.
