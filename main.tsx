import { Parameters, Diagnostics, type ExperimentResult } from "./Experiment"
import settings from "./economy.json"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import * as Plot from "@observablehq/plot"
import outlook from "./outlook.json"
import baseline from "./baseline.json"
import VariableGuide, { scenarioId } from "./VariableGuide"
import "./style.css"

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")
const scenarios = Object.keys(
  outlook.weights,
) as (keyof typeof outlook.weights)[]
const defaults = scenarios.map((k) =>
  String(+(outlook.weights[k] * 100).toFixed(8)),
)
const descriptions = [
  "No general ceasefire this year",
  "Low oil revenue · July onward",
  "Low EU aid · high oil revenue",
  "Unmodified model dynamics",
]
const drivers = [
  ["us_aid_high", "US aid"],
  ["eu_aid_high", "European aid"],
  ["oil_revenue_high", "Russian oil revenue"],
  ["ru_mobilization", "Russian mobilisation"],
]
const pct = (v: number) => (100 * v).toFixed(2) + "%"
const engine = new Worker(new URL("./engine.ts", import.meta.url), {
  type: "module",
})

function Chart({
  values,
  reference = baseline.total,
  label = "Baseline",
}: {
  values: number[]
  reference?: number[]
  label?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = ref.current!
    function render() {
      const width = box.clientWidth
      const points = values.map((v, i) => ({
        month: i,
        value: 100 * v,
        base: 100 * reference[i],
      }))
      const xy = { x: "month", y: "value" }
      const chart = Plot.plot({
        width,
        height: width < 440 ? 220 : 264,
        marginRight: 20,
        marginTop: 14,
        marginLeft: 43,
        style: {
          background: "transparent",
          color: "#586963",
          fontSize: "12px",
          fontFamily: "inherit",
        },
        x: {
          label: null,
          ticks: width < 440 ? [0, 2, 4, 6, 8, 11] : months.map((_, i) => i),
          tickFormat: (i) => months[i],
          tickSize: 0,
        },
        y: {
          domain: [
            0,
            Math.max(12, 100 * Math.max(values[11], reference[11]) * 1.1),
          ],
          nice: true,
          label: null,
          ticks: 5,
          tickFormat: (v) => v + "%",
          grid: true,
          tickSize: 0,
        },
        marks: [
          Plot.areaY(points, { ...xy, fill: "#d8ede6" }),
          Plot.lineY(points, { ...xy, stroke: "#007563", strokeWidth: 3 }),
          Plot.lineY(points, {
            x: "month",
            y: "base",
            stroke: "#9c541e",
            strokeDasharray: "5,5",
            strokeWidth: 2,
          }),
          Plot.dot(points, {
            ...xy,
            r: 3.6,
            fill: "#fff",
            stroke: "#007563",
            strokeWidth: 2,
          }),
          Plot.tip(
            points,
            Plot.pointerX({
              ...xy,
              title: (d) =>
                months[d.month] +
                "   " +
                d.value.toFixed(2) +
                "%\n" +
                label +
                "   " +
                d.base.toFixed(2) +
                "%",
            }),
          ),
        ],
      })
      box.replaceChildren(chart)
    }
    const observer = new ResizeObserver(render)
    observer.observe(box)
    return () => observer.disconnect()
  }, [values, reference, label])
  return (
    <div
      ref={ref}
      className="chart"
      aria-label="Cumulative probability by month. Values in table below."
    />
  )
}

function App() {
  const [controls, setControls] = useState(settings.defaults)
  const [weights, setWeights] = useState(defaults)
  const [odds, setOdds] = useState(1)
  const [overrides, setOverrides] = useState<Record<string, number>>({})
  const [status, setStatus] = useState("Loading Python")
  const [snapshot, setSnapshot] = useState({
    result: baseline as typeof baseline & { experiment?: ExperimentResult },
    weights: defaults,
  })
  const sum = weights.reduce((a, b) => a + Number(b), 0)
  const valid =
    Math.abs(sum - 100) < 1e-10 &&
    weights.every((w) => w !== "" && +w >= 0 && +w <= 100)
  const seq = useRef(0)
  useLayoutEffect(() => {
    const id = ++seq.current
    if (!valid) return
    setStatus((s) => (s === "Loading Python" ? s : "Updating"))
    engine.onerror = () => setStatus("Engine unavailable")
    engine.onmessage = ({ data }) => {
      if (data.id !== id) return
      if (data.error) return setStatus("Engine unavailable")
      setSnapshot({ result: data.result, weights })
      setStatus("Simulation ready")
    }
    const timer = setTimeout(
      () =>
        engine.postMessage({
          id,
          base: new URL("./python/", document.baseURI).href,
          odds,
          overrides,
          controls,
          weights: Object.fromEntries(
            scenarios.map((k, i) => [k, +weights[i] / 100]),
          ),
        }),
      70,
    )
    return () => clearTimeout(timer)
  }, [weights, odds, overrides, valid, controls])
  const { total, curves, experiment } = snapshot.result
  const delta = (total[11] - baseline.total[11]) * 100
  const contributions = scenarios.map(
    (k, i) => curves[k][11] * Number(snapshot.weights[i]),
  )
  const warning = !valid
    ? "Paused. Set all weights between 0 and 100% and total exactly 100%."
    : status === "Engine unavailable"
      ? "Python could not start. Reload to retry."
      : ""
  return (
    <>
      <header>
        <div className="wrap row">
          <strong className="brand">
            <svg width="34" height="32" viewBox="0 0 34 32" aria-hidden="true">
              <path
                d="M1 28L14 4H21L8 28ZM12 28L25 4H32L19 28ZM23 28L29 17L34 28Z"
                fill="#007563"
              />
            </svg>
            Framsyn
          </strong>
          <div className="row links">
            <a href="#method">Method</a>
            <a href="https://github.com/FredrikMeyer/framsyn">GitHub ↗</a>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="eyebrow">
          Russia–Ukraine war &nbsp; / &nbsp; 2027 outlook
        </div>
        <h1>Ceasefire simulator</h1>
        <p>
          Explore how changing assumptions affects the chance of a first general
          ceasefire in 2027.
        </p>
        <div className="layout">
          <aside id="assumptions" tabIndex={-1}>
            <div className="row">
              <h2>Assumptions</h2>
              <button
                onClick={() => {
                  setWeights(defaults)
                  setOdds(1)
                  setControls(settings.defaults)
                  setOverrides({})
                }}
              >
                ↺ Reset
              </button>
            </div>
            <a className="guide-link" href="#variables">
              What do these variables mean?
            </a>
            <div className="row section">
              <b>Scenario weights</b>
              <span className={valid ? "badge" : "bad"}>
                {+sum.toFixed(6)}% total
              </span>
            </div>
            {scenarios.map((k, i) => (
              <label className="weight" key={k}>
                <span>
                  <b>{k}</b>
                  <small>{descriptions[i]}</small>
                </span>
                <span className="field">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    aria-label={k}
                    aria-describedby={`weight-help ${scenarioId(k)}`}
                    value={weights[i]}
                    onChange={(e) =>
                      setWeights(
                        weights.map((w, j) => (i === j ? e.target.value : w)),
                      )
                    }
                  />
                  %
                </span>
              </label>
            ))}
            {!valid && (
              <p role="alert" className="bad">
                {warning}
              </p>
            )}
            <label className="section">
              <span className="row">
                <b>Monthly ceasefire odds</b>
                <output>{odds.toFixed(2)}×</output>
              </span>
              <input
                aria-label="Monthly ceasefire odds"
                aria-describedby="odds-help"
                type="range"
                min=".5"
                max="2"
                step=".05"
                value={odds}
                onChange={(e) => setOdds(+e.target.value)}
              />
              <small className="row">
                <span>0.5×</span>
                <span>2×</span>
              </small>
            </label>
            <details className="section">
              <summary>
                Driver overrides ({Object.keys(overrides).length})
              </summary>
              <p>
                These replace scenario settings every month. Timing rules still
                apply.
              </p>
              {drivers.map(([key, name]) => (
                <label className="row driver" key={key}>
                  {name}
                  <select
                    aria-describedby={`${key} override-help`}
                    value={overrides[key] ?? ""}
                    onChange={(e) => {
                      const next = { ...overrides }
                      if (e.target.value === "") delete next[key]
                      else next[key] = Number(e.target.value)
                      setOverrides(next)
                    }}
                  >
                    <option value="">Scenario</option>
                    <option value="1">
                      {key === "ru_mobilization" ? "Active" : "High"}
                    </option>
                    <option value="0">
                      {key === "ru_mobilization" ? "Inactive" : "Low"}
                    </option>
                  </select>
                </label>
              ))}
            </details>
            <Parameters values={controls} change={setControls} />
          </aside>
          <div className="results">
            <section>
              <div className="row">
                <h2>Ceasefire by December · v1</h2>
                <small className="status" role="status">
                  {valid ? status : "Paused"}
                </small>
              </div>
              {warning && (
                <p className="bad">{warning} Showing last valid results.</p>
              )}
              <div className="estimate">
                {pct(total[11])}
                <span>
                  {delta > 0 ? "+" : ""}
                  {delta.toFixed(2)} pp vs baseline
                </span>
              </div>
              <div className="legend">
                <span>Simulation</span>
                <span>Baseline</span>
              </div>
              <Chart values={total} />
              <details>
                <summary>Monthly probabilities</summary>
                <table>
                  <thead>
                    <tr>
                      <th>By end of</th>
                      <th>Baseline</th>
                      <th>Simulation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((m, i) => (
                      <tr key={m}>
                        <td>{m}</td>
                        <td>{pct(baseline.total[i])}</td>
                        <td data-value={total[i]}>{pct(total[i])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
              <small className="note">
                Uncalibrated model · Expert scenario weights with illustrative
                monthly probabilities.
              </small>
            </section>
            <section id="experiment">
              {status !== "Simulation ready" || !valid ? (
                <small>
                  {valid ? status : "Paused"} · Showing last available results
                </small>
              ) : null}
              <h2>Economy and talks · v2</h2>
              <p>
                A ceasefire requires both governments to enter talks, accept
                compatible terms and implement an agreement. Compare with v1
                using the same scenario weights, drivers and odds adjustment.
              </p>
              {experiment ? (
                <>
                  <div className="estimate" aria-live="polite">
                    {pct(experiment.total[11])}
                    <span>
                      {experiment.total[11] > total[11] ? "+" : ""}
                      {((experiment.total[11] - total[11]) * 100).toFixed(2)} pp
                      vs v1
                    </span>
                  </div>
                  <div className="legend">
                    <span>v2 experiment</span>
                    <span>v1 simulation</span>
                  </div>
                  <Chart
                    values={experiment.total}
                    reference={total}
                    label="v1"
                  />
                  <details>
                    <summary>Compare monthly probabilities</summary>
                    <table>
                      <thead>
                        <tr>
                          <th>By end of</th>
                          <th>v1</th>
                          <th>v2</th>
                        </tr>
                      </thead>
                      <tbody>
                        {months.map((m, i) => (
                          <tr key={m}>
                            <td>{m}</td>
                            <td>{pct(total[i])}</td>
                            <td data-experiment={experiment.total[i]}>
                              {pct(experiment.total[i])}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                  <details>
                    <summary>Contribution by scenario</summary>
                    <table>
                      <thead>
                        <tr>
                          <th>Scenario</th>
                          <th>Within scenario</th>
                          <th>Contribution</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scenarios.map((k, i) => (
                          <tr key={k}>
                            <td>{k}</td>
                            <td>{pct(experiment.curves[k][11])}</td>
                            <td>
                              {(
                                experiment.curves[k][11] *
                                Number(snapshot.weights[i])
                              ).toFixed(2)}{" "}
                              pp
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                  <Diagnostics result={experiment} />
                  <small className="note">
                    Synthetic assumptions · {settings.paths.toLocaleString()}{" "}
                    paths per scenario ·{" "}
                    <a href="https://github.com/FredrikMeyer/framsyn/blob/main/MODEL_V2.md">
                      Model notes ↗
                    </a>
                  </small>
                </>
              ) : (
                <p>{warning || "Loading the experimental model…"}</p>
              )}
            </section>
            <section>
              <h2>What contributes to v1?</h2>
              <div className="stack">
                {contributions.map((c, i) => (
                  <i key={i} style={{ flex: c }} />
                ))}
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Weight</th>
                    <th>Within scenario</th>
                    <th>Contribution</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((k, i) => (
                    <tr key={k}>
                      <td>
                        <i />
                        {k}
                      </td>
                      <td>{snapshot.weights[i]}%</td>
                      <td>{pct(curves[k][11])}</td>
                      <td>{contributions[i].toFixed(2)} pp</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </div>
        <VariableGuide />
        <footer id="method">
          <h2>How to read this simulation</h2>
          <p>
            Assume fighting continues into January 2027. The chart counts the
            first bilateral ceasefire taking effect across the entire front.
            Local or holiday pauses are excluded. An agreement need not last.
          </p>
          <p>
            Starting weights come from{" "}
            <a href={outlook.source}>United Ukraine, 17 December 2026</a>. We
            use the 5% upper bound for sudden rupture. Each scenario covers a
            full year. Its contribution in percentage points (pp) is its weight
            times its conditional probability. Totals use unrounded values.
          </p>
          <p>
            The odds slider scales monthly odds before converting them to
            probabilities. The v1 model assumes pressure on either side makes
            agreement more likely. This assumption is untested.{" "}
            <a href="https://github.com/FredrikMeyer/framsyn/blob/main/REPORT.md">
              Read the model report ↗
            </a>
          </p>
        </footer>
      </main>
    </>
  )
}
createRoot(document.getElementById("root")!).render(<App />)
