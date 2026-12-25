import { useEffect, useLayoutEffect, useRef, useState } from "react"
import * as Plot from "@observablehq/plot"
import defaults from "./fiscal.json"
import initial from "./fiscal-baseline.json"
import settings from "./economy.json"

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")
const labels = {
  reserves: "Liquid reserves",
  balance: "Budget balance",
  interest: "Interest costs",
  debt: "Public debt",
  oil: "Oil receipts",
  inflation: "Annual inflation",
  rate: "Borrowing rate",
  risk: "Reserve threshold reached",
}
type Metric = keyof typeof labels
type Inputs = typeof defaults
type Results = typeof initial
const keys = Object.keys(labels) as Metric[]
const worker = new Worker(new URL("./engine.ts", import.meta.url), {
  type: "module",
})
const percent = (v: number) => (v * 100).toFixed(1) + "%"

function Chart({
  result,
  metric,
  inputs,
}: {
  result: Results
  metric: Metric
  inputs: Inputs
}) {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const div = container.current!
    const resize = new ResizeObserver(() => {
      const width = div.clientWidth
      const relative = ["inflation", "risk", "rate"].includes(metric)
      const format = (v: number) => (relative ? percent(v) : v.toFixed(1))
      const data = months.map((m, i) => ({
        m,
        i: i + 1,
        base: result.baseline[metric][i],
        edited: result.scenario[metric][i],
      }))
      const xs = width < 440 ? [1, 3, 5, 7, 9, 12] : data.map((d) => d.i)
      const level = metric === "reserves" ? inputs.threshold : 0
      const plot = Plot.plot({
        width,
        height: 260,
        marginLeft: 54,
        marginRight: 18,
        marginTop: 14,
        style: {
          background: "transparent",
          fontFamily: "inherit",
          fontSize: "12px",
          color: "#50625e",
        },
        x: {
          ticks: xs,
          tickFormat: (i) => months[i - 1],
          label: null,
          domain: [0.65, 12.35],
          tickSize: 0,
        },
        y: {
          grid: true,
          label: null,
          ticks: 5,
          tickFormat: relative ? ".0%" : undefined,
          nice: true,
          zero: metric !== "debt",
        },
        marks: [
          inputs.shock !== 0
            ? Plot.rect(
                [
                  {
                    a: inputs.start - 0.35,
                    b: inputs.start + inputs.duration - 0.65,
                  },
                ],
                { x1: "a", x2: "b", fill: "#eff5f0" },
              )
            : null,
          metric === "reserves" || metric === "balance"
            ? Plot.ruleY([level], { stroke: "#687571", strokeDasharray: "2,3" })
            : null,
          Plot.line(data, {
            x: "i",
            y: "edited",
            stroke: "#007563",
            strokeWidth: 3,
          }),
          Plot.line(data, {
            x: "i",
            y: "base",
            stroke: "#9c541e",
            strokeWidth: 2,
            strokeDasharray: "5,5",
          }),
          Plot.dot(data, {
            x: "i",
            y: "edited",
            fill: "white",
            stroke: "#007563",
            r: 3,
            strokeWidth: 2,
          }),
          Plot.tip(
            data,
            Plot.pointerX({
              x: "i",
              y: "edited",
              title: (d) =>
                d.m +
                " · Scenario " +
                format(d.edited) +
                "\nBaseline " +
                format(d.base),
            }),
          ),
        ],
      })
      div.replaceChildren(plot)
    })
    resize.observe(div)
    return () => resize.disconnect()
  }, [result, metric, inputs])
  return (
    <div
      className="chart"
      ref={container}
      aria-label={labels[metric] + " by month. Values in table below."}
    />
  )
}

function download(result: Results, inputs: Inputs) {
  const metrics = [...keys, "first"] as const
  const header = [
    "month",
    "run",
    ...metrics,
    "never",
    ...Object.keys(inputs).map((k) => "input_" + k),
    "paths",
    "seed",
  ]
  const rows = [header.join(",")]
  for (const run of ["baseline", "scenario"] as const) {
    const d = result[run]
    const applied =
      run === "scenario"
        ? inputs
        : { ...defaults, threshold: inputs.threshold, shock: 0 }
    months.forEach((_, i) =>
      rows.push(
        [
          "2027-" + String(i + 1).padStart(2, "0"),
          run,
          ...metrics.map((k) => d[k][i]),
          d.never,
          ...Object.values(applied),
          settings.paths,
          settings.seed,
        ].join(","),
      ),
    )
  }
  const a = document.createElement("a")
  a.href = URL.createObjectURL(
    new Blob([rows.join("\n")], { type: "text/csv" }),
  )
  a.download = "framsyn-economy-2027.csv"
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function Fiscal() {
  const [inputs, setInputs] = useState(defaults)
  const [snapshot, setSnapshot] = useState({
    result: initial,
    params: defaults,
  })
  const [status, setStatus] = useState("Loading Python")
  const [metric, setMetric] = useState<Metric>("reserves")
  const seq = useRef(0)
  useLayoutEffect(() => {
    const id = ++seq.current
    setStatus((s) => (s === "Loading Python" ? s : "Updating"))
    worker.onerror = () => setStatus("Engine unavailable")
    worker.onmessage = ({ data }) => {
      if (data.id !== id) return
      if (data.error) return setStatus("Engine unavailable")
      setSnapshot({ result: data.result, params: inputs })
      setStatus("Simulation ready")
    }
    const timer = setTimeout(
      () =>
        worker.postMessage({
          id,
          base: new URL("./python/", document.baseURI).href,
          fiscal: true,
          controls: inputs,
        }),
      90,
    )
    return () => clearTimeout(timer)
  }, [inputs])
  const { result, params } = snapshot
  const { baseline, scenario } = result
  const relative = ["inflation", "risk", "rate"].includes(metric)
  const format = (v: number) => (relative ? percent(v) : v.toFixed(1))
  const change = scenario[metric][11] - baseline[metric][11]
  function edit(key: keyof Inputs, value: number) {
    const next = { ...inputs, [key]: value }
    next.duration = Math.min(next.duration, 13 - next.start)
    setInputs(next)
  }
  function slider(
    key: keyof Inputs,
    title: string,
    min: number,
    max: number,
    suffix = "",
  ) {
    return (
      <label className="f-slider">
        <span className="row">
          {title}
          <output>
            {inputs[key]}
            {suffix}
          </output>
        </span>
        <input
          type="range"
          aria-label={title}
          min={min}
          max={max}
          value={inputs[key]}
          onChange={(e) => edit(key, +e.target.value)}
        />
      </label>
    )
  }
  return (
    <main className="wrap fiscal">
      <div className="eyebrow">
        Russia &nbsp; / &nbsp; 2027 fiscal scenarios
      </div>
      <h1>Russian economy</h1>
      <p>
        Explore how a temporary change in oil receipts affects reserves,
        borrowing and the budget.
      </p>
      <div className="layout">
        <aside>
          <div className="row">
            <h2>Scenario</h2>
            <button
              onClick={() => {
                setInputs({ ...defaults })
                setMetric("reserves")
              }}
            >
              ↺ Reset
            </button>
          </div>
          {slider("shock", "Change in oil receipts", -100, 100, "%")}
          <div className="row dates">
            <label>
              Starts
              <select
                value={inputs.start}
                onChange={(e) => edit("start", +e.target.value)}
              >
                {months.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Duration
              <select
                value={inputs.duration}
                onChange={(e) => edit("duration", +e.target.value)}
              >
                {months.slice(inputs.start - 1).map((m, i) => (
                  <option key={m} value={i + 1}>
                    {i + 1} month{i ? "s" : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <small>
            The shock ends in {months[inputs.start + inputs.duration - 2]}.
            Changes in debt and reserves carry forward.
          </small>
          <div className="section">
            <b>Public finances</b>
          </div>
          {slider("reserves", "Opening reserves", 0, 200)}
          {slider("spending", "Monthly spending", 50, 150)}
          {slider("threshold", "Reserve threshold", 0, 200)}
          <details className="section">
            <summary>Debt and borrowing costs</summary>
            {slider("debt", "Opening debt", 0, 1000)}
            {slider("spread", "Annual rate adjustment", -4, 10, " pp")}
          </details>
          <small className="note">
            Illustrative units. Reference monthly spending is 100.{" "}
            <a href="#method">Read the assumptions</a>
          </small>
        </aside>
        <div className="results">
          <section>
            <div className="row">
              <h2>December outlook</h2>
              <small className="status" role="status">
                {status}
              </small>
            </div>
            {status === "Engine unavailable" && (
              <p className="bad">
                Showing last valid results. Reload to retry.
              </p>
            )}
            <select
              className="metric"
              aria-label="Chart metric"
              value={metric}
              onChange={(e) => setMetric(e.target.value as Metric)}
            >
              {keys.map((k) => (
                <option key={k} value={k}>
                  {labels[k]}
                </option>
              ))}
            </select>
            <div className="estimate" aria-live="polite">
              {format(scenario[metric][11])}
              <span>
                {change > 0 ? "+" : ""}
                {(change * (relative ? 100 : 1)).toFixed(1)}{" "}
                {relative ? "pp" : "units"} vs baseline
              </span>
            </div>
            <div className="legend">
              <span>Scenario</span>
              <span>Baseline</span>
            </div>
            <Chart result={result} metric={metric} inputs={params} />
            <small>
              {metric === "risk"
                ? "Cumulative probability by month end."
                : "Mean across all simulated paths."}{" "}
              {params.shock !== 0 && "Shading marks the shock period."}{" "}
              {metric === "reserves" && "Dotted line shows the threshold."}
            </small>
            <details className="section">
              <summary>Monthly values</summary>
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Baseline</th>
                    <th>Scenario</th>
                  </tr>
                </thead>
                <tbody>
                  {months.map((m, i) => (
                    <tr key={m}>
                      <td>{m}</td>
                      <td data-base={baseline[metric][i]}>
                        {format(baseline[metric][i])}
                      </td>
                      <td data-edited={scenario[metric][i]}>
                        {format(scenario[metric][i])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>
          <section>
            <h2>When do reserves reach {params.threshold} units or less?</h2>
            <p>
              By June, <strong>{percent(scenario.risk[5])}</strong> of scenario
              paths reach this threshold, compared with{" "}
              <strong>{percent(baseline.risk[5])}</strong> at baseline.
            </p>
            <p>
              First month-end crossing in {settings.paths.toLocaleString()}{" "}
              paths. Each path counts once.
            </p>
            <table>
              <thead>
                <tr>
                  <th>First crossing</th>
                  <th>Baseline</th>
                  <th>Scenario</th>
                </tr>
              </thead>
              <tbody>
                {[0, 3, 6, 9].map((i) => (
                  <tr key={i}>
                    <td>
                      {months[i]}–{months[i + 2]}
                    </td>
                    {[baseline, scenario].map((d, j) => (
                      <td key={j}>
                        {percent(
                          d.first.slice(i, i + 3).reduce((a, b) => a + b, 0),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th>Never in 2027</th>
                  <td>{percent(baseline.never)}</td>
                  <td>{percent(scenario.never)}</td>
                </tr>
              </tbody>
            </table>
            <button
              className="export"
              disabled={status !== "Simulation ready"}
              onClick={() => download(result, params)}
            >
              Download both runs · CSV ↓
            </button>
          </section>
        </div>
      </div>
      <footer id="method">
        <h2>How the simulation works</h2>
        <p>
          These are synthetic scenarios, not forecasts in rubles. Both runs use
          the same random draws. The baseline has no shock, 60 units of opening
          reserves, 480 of debt and 100 of monthly spending. The threshold
          applies to both runs.
        </p>
        <p>
          Oil receipts change only during the selected months. Non-oil income is
          74 units a month. A personnel shortfall adds 3 units of spending. The
          balance includes interest on all opening debt at the annual borrowing
          rate divided by 12. The rate adjustment is in percentage points.
        </p>
        <p>
          Reserves cover up to half of each deficit. Borrowing covers the
          remainder without a debt limit. Surpluses replenish reserves. The
          model follows every path through December without using ceasefire
          probabilities. CSV rates and probabilities are fractions. Columns
          starting with input_ record the slider settings.
        </p>
      </footer>
    </main>
  )
}
