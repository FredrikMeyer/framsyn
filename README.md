# Framsyn

Framsyn simulates monthly economic and political scenarios related to the Russia–Ukraine war. The current model links public finances and negotiations to the probability of a first general ceasefire. The [roadmap](ROADMAP.md) starts with a standalone simulator for Russia’s economy.

[Live simulator](https://fredrikmeyer.net/framsyn/) · [Model design](MODEL_V2.md) · [Empirical testing](VALIDATION.md)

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

