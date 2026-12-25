# Framsyn v2 — from pressure to agreement

## Question

What changes if pressure makes one government more willing to negotiate while the other sees a reason to wait? Keep the first general ceasefire in 2027 as the outcome so that we can compare with the original seven-variable model.

## First release

1. Keep the [expert scenario weights](outlook.json), timing rules and driver overrides. Run the original model alongside the experiment using identical inputs. Treat the scenario weights as judgments about the whole year. Do not sample a new scenario every month.
2. Model Russian oil receipts, liquid reserves, debt, inflation and borrowing costs as continuous quantities. Track the monthly financing gap. Reserves can cover only part of it, and new borrowing raises subsequent debt service.
3. Estimate each government's willingness to enter talks separately. Allow Russian fiscal pressure to encourage talks and Ukrainian strain to give Moscow a reason to wait. Require compatible terms and implementation as well as willingness on both sides.
4. Use reproducible NumPy simulations in the existing Pyodide worker. Average first-event survival over paths. Keep the exact v1 calculation as a reference and compare all twelve months in native Python and the browser.
5. Show users which assumptions drive the difference. Expose the oil shock, initial reserves, both willingness assumptions and the chance of compatible terms. Start with transparent synthetic parameters.

## Next experiments

- **Personnel.** Separate recruitment, call-ups, losses, recovery and training delays. Estimate net changes with explicit uncertainty over reporting quality.
- **Western support.** Model US and European commitments, appropriations and deliveries separately. Test delayed deliveries, partial substitution and political changes.
- **Longer horizons.** Define transitions between annual scenarios before extending to 2030. Define a stalemate using independent observable criteria. A year without an agreement does not establish a stalemate.
- **Uncertainty.** Compare user-saved scenarios. Add trajectory bands for fiscal and personnel variables. Separate randomness along a path, uncertainty about coefficients and disagreement about model structure. Test global sensitivity with independent inputs first, then allow correlated assumptions.
- **Calibration.** Archive dated monthly observations and their revisions. Fit intermediate outcomes with rolling cutoffs. Compare with persistence and constant-hazard benchmarks. Elicit conditional probabilities for negotiation and agreement separately. A single continuing war offers little evidence about the final hazard.

## Interpretation

Only the starting scenario weights come from the [December 2026 expert assessment](https://en.interfax.com.ua/news/blog/1254314-amp.html). The 55% attrition regime rules out a ceasefire by construction. The July opening and remaining assumptions constrain both models. Their difference measures sensitivity to those modeling choices, not forecast accuracy.

## Implemented experiment

Run `python economy.py` or open [the simulator](https://fredrikmeyer.net/framsyn/#experiment). See [economy.json](economy.json) for the synthetic starting values and [economy.py](economy.py) for the equations.

The simulator draws 2,048 paths per scenario with a fixed seed, reusing random draws across edits. Six binary nodes follow the v1 transition equations. After drawing the new oil regime and personnel gap, v2 replaces the fiscal stress equation with a financing model. This stress feeds into next month's replacement gap.

### Financing

One unit equals 1% of reference monthly spending. Oil receipts move 40% toward a noisy target each month. The high and low regimes put that target 25% above or below the user-scaled reference. The first month starts from the scaled reference before this adjustment. Inflation responds to debt and the replacement gap. The interest rate adds a premium to inflation and reprices all debt monthly. This deliberately simplifies debt maturities.

Non-oil income plus oil receipts fund spending, extra personnel costs and interest. Available reserves cover up to half of a deficit. New debt covers the remainder. Surpluses increase reserves. Higher debt and rates raise the probability of fiscal stress, while reserves lower it. There is no default or borrowing limit.

### Negotiations

The willingness sliders set monthly probabilities before adjustments. Russian willingness log odds change by +0.9 for fiscal stress, +0.5 for a Russian personnel gap and −0.8 for Ukrainian strain. Ukrainian willingness log odds change by +0.8 for strain and −0.4 for a Russian gap.

Assume independent decisions conditional on the state. With willingness probabilities R and U, compatibility C and implementation probability I, the monthly probability before the shared odds adjustment is q = R × U × C × I. During eligible months the hazard is h = mq / (1 − q + mq), where m is the odds multiplier. It is zero in other months. This compresses talks and implementation into one month.

For each path multiply the monthly survival factors (1 − h). Average within each scenario, subtract from one and combine using the annual weights. The diagnostics average monthly conditions weighted by survival to the start of that month. They include paths ineligible for a ceasefire that month. Multiplying the displayed average willingness values will generally give a different result from averaging the joint probabilities.

### Sensitivity check

All figures use the default seed. Each row changes one input from the defaults.

| Assumption | First general ceasefire by December 2027 |
| --- | ---: |
| Original v1 model | 10.41% |
| v2 defaults | 10.57% |
| Oil receipts at 70% of reference | 11.29% |
| Initial reserves doubled | 9.27% |
| Compatible terms at 20% instead of 40% | 5.62% |
| No compatible terms | 0% |

These are experiments with assumed coefficients. The seed makes comparisons repeatable. It does not quantify parameter uncertainty or validate the model.
