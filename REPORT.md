# Framsyn · 2027 outlook

[Run the simulation](https://fredrikmeyer.net/framsyn/) · [Model](MODEL_V2.md) · [Historical tests](VALIDATION.md)

With default assumptions the model gives a **10.57%** chance of a first general ceasefire by December. This probability has no demonstrated calibration. Only the scenario weights come from [United Ukraine](https://en.interfax.com.ua/news/blog/1254314-amp.html).

| Scenario | Weight | Conditional probability |
| --- | ---: | ---: |
| Managed attrition | 55% | 0.00% |
| Ceasefire opening | 15% | 16.94% |
| Support erodes | 25% | 26.56% |
| Sudden rupture | 5% | 27.86% |

Managed attrition rules out an agreement. The opening scenario allows one only from July. We use the upper limit of 5% for sudden rupture. Each scenario lasts the entire year. Run `python outlook.py` to reproduce these figures.

A first historical test found no consistent improvement over carrying forward the last observed Russian inflation rate. This is one input to the model. It says little about the probability of governments reaching agreement.
