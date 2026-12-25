# How much do expert scenarios tell us about a 2027 ceasefire?

25 December 2026 · Framsyn · Run `python outlook.py`

The expert scenarios alone give a **0–45% bound** on a general ceasefire taking effect during 2027, assuming fighting continues into January. The largest scenario rules it out. The others leave room for an agreement without specifying its probability. The model fills that gap with illustrative assumptions and gives **10.4% by December**, including **4.3% by June**. Temporary holiday pauses do not count.

![Monthly sensitivity, scenario probabilities and contributions to the first-ceasefire forecast](outlook.svg)

Regenerate the figure with `python -m pip install matplotlib` followed by `python plots.py`.

## What drives the result?

[United Ukraine’s 17 December outlook](https://en.interfax.com.ua/news/blog/1254314-amp.html) supplies the scenario weights. I used the full 5% ceiling for a sudden break to make the weights sum to one. Each scenario covers the whole year. The last two columns come from Framsyn.

| Scenario | Expert weight | Chance within scenario | Contribution to annual probability |
|---|---:|---:|---:|
| Continued attrition | 55% | 0% | 0.00 pp |
| Negotiating opportunity | 15% | 18.45% | 2.77 pp |
| Western backing weakens | 25% | 25.1% | 6.28 pp |
| Abrupt political or military change | 5% | 27.4% | 1.37 pp |

The total uses unrounded values. The original model gave 27.4%. Applying the no-agreement rule to 55% of paths alone cuts that to 12.3%. Most of the change follows directly from the scenario definition.

In the negotiating scenario, Russian oil revenue stays low and the earliest agreement is in July. In the weakening-support scenario, European aid stays low and Russian oil revenue stays high. For abrupt change, I retained the original baseline because the direction of the shock is unknown. These simplifications omit sanctions changes and diplomatic bargaining. The underlying monthly dynamics and starting distribution remain synthetic.

## Which assumptions matter?

- Halving or doubling monthly ceasefire odds gives **5.66–17.85%**. This is a sensitivity range, not a confidence interval.
- Shifting 10 percentage points from attrition to weakening support raises the result to **12.9%**.
- Keeping the expert weights fixed but assuming a 50% chance of agreement if support weakens raises it to **16.6%**.

The weakening-support scenario accounts for about 60% of the modeled probability. The model assumes pressure on Kyiv encourages agreement. It lacks a mechanism for Moscow to hold out for better terms. The most useful next expert question is how likely both sides are to agree if European aid falls and Russian revenues stay high.

[Inputs](outlook.json) · [Computation](outlook.py) · [Model and tests](README.md)
