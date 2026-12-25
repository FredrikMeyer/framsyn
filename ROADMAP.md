# Framsyn roadmap

Framsyn should let people ask several questions about the same future. Start with Russia’s economy, Western support for Ukraine and negotiations. Keep the monthly time step and a shared scenario editor. Add a new outcome when it has a clear definition, useful controls and a way to test it.

The [ceasefire preset](MODEL_V2.md) conditions economic diagnostics on fighting continuing into each month. The [standalone economy](https://fredrikmeyer.net/framsyn/?view=economy) follows all paths for twelve months.

## First milestone — explore Russia’s economy independently

A user lowers oil receipts by 30% for six months and compares the resulting budget balance, reserves and interest costs with an unchanged baseline. They can ask when reserves first reach or fall below a chosen threshold, see the share of paths where this never happens and download both trajectories. No negotiation assumptions are required.

| View | Example question | Outputs |
| --- | --- | --- |
| Russian economy | How long could liquid reserves cover deficits under lower oil receipts? | Monthly balances, debt, interest burden, inflation, reserve threshold probabilities |
| Western support | What happens if European deliveries increase after a US funding delay? | Commitments, deliveries, cumulative shortfall and time to recovery |
| Societal pressure | How would a labour supply shock affect public finances? | Labour participation, wage pressure, budget costs |
| Negotiations | How does a change in fiscal pressure affect talks? | Probability of talks, first general ceasefire, subsequent breakdown or settlement |

## Phase 1 — define and test the inputs

1. **Define variables and outputs.** Record units, frequency, stock or flow, observation date, release date, source, uncertainty and valid range. Identify observed values, hidden states, user assumptions and derived results. Distinguish nominal from real amounts and annual rates from monthly flows.
2. **Build reproducible datasets.** Start with inflation, oil receipts, federal revenue and expenditure, debt service and liquid reserves. Review Bank of Russia, Russian Finance Ministry, CREA and KSE series for differences in coverage. Add Kiel aid data and UCDP and PA-X conflict records separately. Preserve dated snapshots, revisions, missingness and redistribution terms.
3. **Establish benchmarks.** Extend the [inflation backtest](VALIDATION.md) to each observable series. Compare persistence, seasonal and autoregressive forecasts with rolling cutoffs. Keep 2026 aside until candidate models and metrics are fixed. Report errors by horizon and year.

## Phase 2 — separate the models

4. **Extract the monthly simulation loop.** Give each module explicit state, inputs, parameters and outputs. A run specifies the start month, horizon, enabled modules, dated changes, seed and number of paths. Let each output request only the modules it needs. Preserve the current 2027 scenario weights and eligibility rules in a named preset.
5. **Make the fiscal model independently usable.** Add dated oil shocks, opening balances and financing assumptions. Track primary spending, interest, revenue, reserve withdrawals, new debt and unmet financing needs. Reconcile opening and closing stocks every month. State which interest rates reprice existing debt. Keep the illustrative index units until real series are reconciled.
6. **Add Western support and labour dynamics.** Model authorisations, commitments and deliveries with separate delays. Test partial substitution between partners. Add aggregate labour supply and wage effects only when their coefficients can be estimated or clearly marked as assumptions.
7. **Model negotiations as transitions.** Distinguish exploratory talks, formal negotiations, ceasefire, renewed conflict and settlement. Define stalemate independently. Use dated evidence for each transition. Combine stages when observations cannot identify their probabilities separately.

**Independence test.** With the same seed and economic inputs, changing willingness to negotiate must leave standalone economic paths unchanged. In coupled runs, distinguish outcomes across all paths from those conditional on continued fighting. To show all-path economic forecasts after a ceasefire, first define post-ceasefire spending and revenue rules. Never silently discard paths after an event.

## Phase 3 — estimate and validate

8. **Estimate parameters offline.** Start with a small economic model. Use expert priors where data are sparse and document their provenance. Fit with Python and, where useful, PyMC. Export versioned parameter draws for browser simulation. Keep scenario weights separate from estimated transition probabilities.
9. **Test predictions.** Score continuous outcomes with MAE, RMSE and interval coverage. For events, compare with duration-based hazards using Brier scores and calibration plots. Handle incomplete follow-up and hold out entire conflicts. Check whether economic inputs improve forecasts relative to a model without them.
10. **Measure sensitivity.** Separate path randomness, uncertainty about parameters and alternative model structures. Use Sobol indices for independent inputs and conditional sensitivity methods for dependent inputs. Identify observations that could materially change a decision.

## Phase 4 — extend the website

11. **Choose an outcome.** Start with economy and negotiations. Show monthly levels, changes from baseline, threshold probabilities and time to first crossing. Include accessible tables, units and explanations. Add 50%, 80% and 95% simulation intervals with clear labels and overlay historical observations where available.
12. **Compare scenarios.** Save, share and export assumptions and results as JSON or CSV. Use matching random draws for comparisons. Extend through 2030 only after specifying how annual regimes evolve.
13. **Publish reproducible results.** Record model commit, data vintage, parameter version, seed and settings. Archive forecasts before outcomes arrive. Automate data checks and publish validation results with each release.

## First release checks

- [x] Run the economy from Python and Pyodide without loading negotiation weights.
- [x] Reproduce the six-month oil shock example and verify stock-flow identities.
- [x] Show default and edited economic trajectories side by side on mobile and desktop.
- [x] Verify threshold probabilities against hand-computed paths, including paths with no crossing.
- [x] Preserve the existing 2027 ceasefire preset and compare its monthly values with the current implementation.
