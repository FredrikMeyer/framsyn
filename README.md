# Framsyn

Framsyn simulates monthly economic and political scenarios related to the Russia–Ukraine war. Choose a standalone fiscal scenario or explore the chance of a first general ceasefire. See the [roadmap](ROADMAP.md) for upcoming work.

[Russian economy](https://fredrikmeyer.net/framsyn/?view=economy) · [Ceasefire](https://fredrikmeyer.net/framsyn/) · [Model design](MODEL_V2.md) · [Empirical testing](VALIDATION.md)

## Standalone economy

Run `python fiscal.py --shock -30 --start 1 --duration 6 --threshold 10` or open the economy view. By default, only January through June oil receipts change. The two runs use the same pseudorandom draws. All paths continue through December without negotiation weights or ceasefire selection. The baseline keeps the original opening stocks, spending and rates. Both runs use the same threshold.

One unit is 1% of a reference month’s spending. The rate adjustment is in percentage points. A monthly deficit reduces reserves by up to half the shortfall, with the rest added to debt. A surplus adds to reserves. Borrowing is unlimited. The accounting check is change in reserves minus change in debt equals the budget balance, on every path each month.

Select a chart metric or export both monthly series as CSV. Stocks and flows are means. The risk column is the cumulative fraction of paths with month-end reserves at or below the chosen level. The `first` column gives that month’s first crossing probability. The `never` column is the fraction without a crossing in 2027. Rates and probabilities are fractions. Controls are prefixed with `input_`. See `python fiscal.py --help` for the corresponding input names. All figures are illustrative.

## Ceasefire preset

The baseline is the economy and negotiations model with default inputs. The expert weights describe scenarios. Economic and bargaining parameters remain illustrative. A first retrospective inflation test is included. Ceasefire probabilities remain uncalibrated.

## Python

Install Python 3.12 and run the following from the repository root.

```sh
python -m pip install -r requirements.txt
python outlook.py
python economy.py
python backtest.py
python -m unittest
```

The commands show the scenario breakdown, monthly curve and historical inflation scores, then run the tests. Try setting compatible terms to zero on the site to see why economic pressure alone cannot produce an agreement.

## Interactive website

With Node 22 or 24 and Python 3.12, run the following from the repository root.

```sh
python -m pip install -r requirements.txt
npm ci
npm run dev
```

Open the local Vite URL. Try moving 10 points from managed attrition to eroding support. Changes stay in the browser.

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
