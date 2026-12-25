"""Generate the report figure with python plots.py (requires matplotlib)."""
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import PercentFormatter

from outlook import mixture, read

INK, MUTED, GRID = "#142D43", "#486071", "#DCE5EA"
TEAL, GOLD, PURPLE = "#00796C", "#AD5007", "#6550A1"
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def draw():
    config, outlook = read("model.json"), read("outlook.json")
    curves, mid = mixture(config, outlook)
    low, high = [mixture(config, outlook, k)[1] for k in (0.5, 2)]
    plt.rcParams.update({"font.size": 12, "text.color": INK, "axes.titlecolor": INK,
                         "xtick.color": MUTED, "ytick.color": MUTED,
                         "svg.hashsalt": "framsyn", "svg.fonttype": "path"})
    fig = plt.figure(figsize=(10, 12), facecolor="white")
    fig.text(.08, .953, f"Framsyn   /   {outlook['year']} outlook", color=TEAL, weight="bold")
    fig.text(.08, .909, "Probability of a first general ceasefire", size=23, weight="bold")
    fig.text(.08, .877, "Cumulative by month end  ·  Expert scenario weights and illustrative model assumptions",
             color=MUTED, size=11)
    x = np.arange(1, 13)

    def panel(bottom, title, top, ticks):
        ax = fig.add_axes([.09, bottom, .74, .18])
        ax.set_title(title, loc="left", pad=42 if bottom < .4 else 17, weight="bold", size=15)
        ax.set(xticks=x, xticklabels=MONTHS, xlim=(1, 12), ylim=(0, top), yticks=ticks)
        ax.yaxis.set_major_formatter(PercentFormatter(1, decimals=0))
        ax.tick_params(length=0, pad=7, labelsize=11)
        ax.grid(axis="y", color=GRID)
        ax.spines[:].set_visible(False)
        return ax

    ax = panel(.622, "01   Sensitivity to monthly ceasefire odds", .20, np.arange(5)*.05)
    ax.fill_between(x, low, high, color="#E0F2EE")
    for y, label, color in [(high, "2×", MUTED), (mid, "1×", TEAL), (low, "½×", MUTED)]:
        ax.plot(x, y, color=color, lw=3 if y is mid else 1.5, marker="o" if y is mid else None)
        ax.text(12.17, y[-1], f"{label}  {y[-1]:.2%}", va="center", color=color, weight="bold", size=11)
    fig.text(.09, .566, "Shading spans half to double the model’s monthly odds. It is a sensitivity test, not a confidence interval.",
             size=10, color=MUTED)

    ax = panel(.307, "02   Probability within each scenario", .30, np.arange(4)*.10)
    styles = [("Sudden rupture", "Abrupt change", PURPLE, "-"),
              ("Support erodes", "Weaker support", GOLD, "--"),
              ("Ceasefire opening", "Negotiating window", TEAL, "-"),
              ("Managed attrition", "Attrition", MUTED, ":")]
    for key, label, color, style in styles:
        y = curves[key]
        ax.plot(x, y, style, color=color, lw=2.6, clip_on=False)
        ax.text(12.17, y[-1], f"{y[-1]:.2%}", color=color, weight="bold", va="center")
    for pos, (_, label, color, _) in zip([.09, .30, .52, .8], styles):
        fig.text(pos, .501, label, color=color, weight="bold", size=11)
    fig.text(.09, .25, "The negotiating window opens in July by assumption. Continued attrition excludes a ceasefire all year.",
             size=10, color=MUTED)

    fig.text(.09, .197, "03   Contribution to December’s total", size=15, weight="bold")
    ax = fig.add_axes([.09, .096, .82, .075])
    left = 0
    for key, label, color, _ in sorted(styles, key=lambda s: -outlook["weights"][s[0]]*curves[s[0]][-1]):
        value = outlook["weights"][key]*curves[key][-1]*100
        if value:
            ax.barh(0, value, left=left, color=color, height=.85, edgecolor="white")
            ax.text(left + value/2, 0, f"{label}\n{value:.2f} pp", ha="center", va="center",
                    color="white", weight="bold", size=10 if value > 2 else 8)
            left += value
    ax.set(xlim=(0, left), ylim=(-.65, .65))
    ax.axis("off")
    fig.text(.09, .077, f"Each contribution equals the scenario weight times its probability. Total {mid[-1]:.2%} before rounding.",
             size=10, color=MUTED)
    fig.text(.09, .034, "Weights from United Ukraine, 17 Dec 2026   ·   pp = percentage points   ·   Uncalibrated model",
             size=10, color=MUTED)
    return fig


if __name__ == "__main__":
    draw().savefig(Path(__file__).with_name("outlook.svg"), metadata={"Date": None})
