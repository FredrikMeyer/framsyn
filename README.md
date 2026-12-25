# Framsyn

A monthly dynamic Bayesian network for exploring how assumptions about the Russia–Ukraine war affect the probability of a first ceasefire.

**[2027 scenario report](REPORT.md)** · Run `python outlook.py` for the expert-weighted analysis and sensitivity checks. [outlook.json](outlook.json) separates United Ukraine’s scenario weights from our assumptions.

**The core model parameters and sample observations are synthetic.** The model has no fitted parameters or historical validation. Use it to inspect assumptions. For example, the default equation assumes strain on either side increases the chance of a ceasefire. This explains why reducing aid can raise the simulated probability. The model says nothing about the terms, durability or desirability of a ceasefire.

## Economy and talks experiment

[Open v2](https://fredrikmeyer.net/framsyn/#experiment) or see the [design, assumptions and roadmap](MODEL_V2.md). Run `python economy.py` for the default monthly estimates. The experimental panel compares v2 against v1 with the same shared inputs. Its five extra sliders affect only v2. Try setting compatible terms to zero to see why economic pressure alone cannot produce an agreement in v2.

## Interactive website

With Node 22 or 24 and Python 3.12, run the following from the repository root.

```sh
python -m pip install -r requirements.txt
npm ci
npm run dev
```

Open the local Vite URL. Try moving 10 points from managed attrition to eroding support. The year-end result should move from 10.41% to 12.92%. Changes stay in the browser.

React and Observable Plot display a precomputed baseline while a Web Worker loads Pyodide and NumPy. Both the browser and the CLI run the same Python code. The first build or dev start downloads verified runtime files from jsDelivr (about 17 MB). Subsequent builds reuse the local cache. Restart the dev server after changing model inputs to regenerate the baseline.

### Static build and browser tests

Run `npm run build` then `npm run preview`. The contents of `dist/` are ready for GitHub Pages, including the Python runtime. Serve the files over HTTP or HTTPS.

In a second terminal, run the browser checks against the preview.

```sh
python -m pip install playwright
python -m playwright install chromium
python check_site.py
```

Set `SITE_URL` to use another preview URL and `CHROMIUM` for an existing Chromium executable. The checks compare all 12 monthly probabilities to native Python on desktop and mobile, including edited weights, an override, invalid inputs and reset.

## Run the Python model

Tested on Python 3.12. From the repository root, run

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python framsyn.py
python framsyn.py --history history.example.json --months 36
python -m unittest -v
```

Each column gives the cumulative probability of a first general ceasefire by the end of that forecast month. Count a bilateral agreement covering the entire front once it takes effect. Exclude local and temporary holiday pauses. The clock starts after the last history entry.

## Change an assumption

Copy [model.json](model.json) to experiment.json and run `python framsyn.py --config experiment.json`. Each scenario fixes the listed variables every forecast month. For example, add this entry to the scenarios object to combine weaker US support, stronger European support and low Russian oil revenue.

```json
"Combined shock": {"us_aid_high": 0, "eu_aid_high": 1, "oil_revenue_high": 0}
```

Unspecified variables evolve normally. Forcing a node replaces its transition equation. Observing a node instead revises beliefs about correlated variables.

| Binary state when 1 | Meaning |
| --- | --- |
| us_aid_high, eu_aid_high | Strong US or European aid deliveries |
| oil_revenue_high | High Russian oil revenue |
| ru_fiscal_stress | Russian government faces financing pressure |
| ru_replacement_gap | Russian personnel losses exceed available replacements |
| ru_mobilization | Exceptional compulsory call-up in progress, distinct from routine conscription |
| ua_strain | High Ukrainian military and economic strain |

These are qualitative proxies. Recruitment, casualties and infrastructure damage have no separate quantitative series yet.

## Inference

The independent Bernoulli priors define a distribution over 128 states. Conditional on last month's state, each node draws independently with

```math
P(X_{i,t}=1 \\mid X_{t-1}=x) = \\sigma(a_i + \\beta_i^T x).
```

The intercept and effects in the configuration are log odds and log odds shifts. For example, a replacement gap increases next month's mobilisation probability, and mobilisation reduces the following month's gap probability. Aid changes reach strain with a one-month lag.

The ceasefire equation uses the **new** state to give the monthly hazard h. With transition matrix T and initial row distribution q, iterate

```math
q_t = (q_{t-1} T) \\odot (1-h), \\qquad P(\\tau \\le t)=1-\\sum_x q_t(x).
```

The implementation sums first-event mass directly. It enumerates states exactly for fixed parameters. Dense matrices grow as 4^n, so the implementation caps n at 10.

## Condition on reports

[history.example.json](history.example.json) holds three fictional months without a ceasefire. Each report is a likelihood pair ordered by the node's false and true states. For example, [0.2, 0.8] makes the report four times as likely when the node is true. Use [0, 1] for a confirmed true state and {} for a month without reports.

After each transition, multiply the surviving mass by the report likelihoods and normalize. Reports are assumed independent conditional on the state. Avoid double-counting syndicated reports.

## Before interpreting results

Define measurable thresholds and dated data sources for each node. Separate recruitment flows from losses and compulsory mobilisation. Estimate transitions with uncertainty, stress-test alternative ceasefire mechanisms and compare rolling forecasts against simple baselines. A single ongoing conflict provides very little evidence for estimating a ceasefire hazard.
