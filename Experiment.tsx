import settings from "./economy.json"
import { useState } from "react"

type Controls = typeof settings.defaults
export type ExperimentResult = {
  total: number[]
  curves: Record<string, number[]>
  means: Record<
    Exclude<keyof Controls, "terms"> | "inflation" | "rate" | "debt",
    number[]
  >
}

const fields: [keyof Controls, string, string, number][] = [
  [
    "oil",
    "Oil receipts",
    "Scale Russian oil income relative to the scenario. A value of 80% cuts receipts by a fifth in both high and low revenue periods.",
    200,
  ],
  [
    "reserves",
    "Starting reserves",
    "Liquid reserves as a percentage of one month’s reference spending. Reserves can cover up to half of each deficit. Borrowing covers the rest.",
    200,
  ],
  [
    "russia",
    "Russian willingness",
    "Monthly chance of entering talks before adjustments. Fiscal stress and a replacement gap raise it. Pressure on Ukraine gives Russia a reason to wait.",
    100,
  ],
  [
    "ukraine",
    "Ukrainian willingness",
    "Monthly chance of entering talks before adjustments. Ukrainian strain raises it. A Russian replacement gap gives Ukraine a reason to wait.",
    100,
  ],
  [
    "terms",
    "Compatible terms",
    "Chance that both sides can accept the same terms if both enter talks. The model then assumes a 70% chance of implementation, before the shared odds adjustment.",
    100,
  ],
]

export function Parameters({
  values,
  change,
}: {
  values: Controls
  change: (next: Controls) => void
}) {
  return (
    <fieldset className="params">
      <legend>Economy and talks · v2</legend>
      <small>Illustrative assumptions for the experiment only.</small>
      {fields.map(([key, title, help, max]) => (
        <div key={key}>
          <label className="row" htmlFor={key + "-input"}>
            {title}
            <output>{values[key]}%</output>
          </label>
          <input
            type="range"
            id={key + "-input"}
            aria-describedby={key + "-help"}
            min="0"
            max={max}
            step="1"
            value={values[key]}
            onChange={(e) =>
              change({ ...values, [key]: Number(e.target.value) })
            }
          />
          <small id={key + "-help"}>{help}</small>
        </div>
      ))}
    </fieldset>
  )
}

export function Diagnostics({ result }: { result: ExperimentResult }) {
  const [month, setMonth] = useState(11)
  const { means } = result
  const rate = (value: number) => (100 * value).toFixed(1) + "%"
  return (
    <details>
      <summary>Economic conditions and willingness to talk</summary>
      <label className="row driver">
        Month
        <select value={month} onChange={(e) => setMonth(+e.target.value)}>
          {"January February March April May June July August September October November December"
            .split(" ")
            .map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
        </select>
      </label>
      <p>
        Average across paths still fighting at the start of this month. Monetary
        values use an illustrative monthly spending level of 100 units.
      </p>
      <dl className="metrics">
        <div>
          <dt>Oil receipts this month</dt>
          <dd>{means.oil[month].toFixed(1)} units</dd>
        </div>
        <div>
          <dt>Liquid reserves</dt>
          <dd>{means.reserves[month].toFixed(1)} units</dd>
        </div>
        <div>
          <dt>Outstanding debt</dt>
          <dd>{means.debt[month].toFixed(1)} units</dd>
        </div>
        <div>
          <dt>Annual inflation</dt>
          <dd>{rate(means.inflation[month])}</dd>
        </div>
        <div>
          <dt>Annual borrowing rate</dt>
          <dd>{rate(means.rate[month])}</dd>
        </div>
        <div>
          <dt>Russia willing to talk</dt>
          <dd>{rate(means.russia[month])}</dd>
        </div>
        <div>
          <dt>Ukraine willing to talk</dt>
          <dd>{rate(means.ukraine[month])}</dd>
        </div>
      </dl>
      <p>
        In this experiment, higher debt and inflation raise interest costs. More
        debt, higher rates and lower reserves raise the chance of Russian fiscal
        stress.
      </p>
    </details>
  )
}
