import model from "./model.json"
import outlook from "./outlook.json"

const scenarios: Record<keyof typeof outlook.weights, string> = {
  "Managed attrition":
    "Fighting continues throughout 2027. This scenario rules out a general ceasefire even if you raise the monthly odds.",
  "Ceasefire opening":
    "Russian oil revenue starts and stays low unless overridden. Talks can lead to a ceasefire from July onward. The 15% starting weight describes the opportunity, not the probability of an agreement.",
  "Support erodes":
    "European aid stays low and Russian oil revenue stays high unless overridden. A ceasefire is possible from January.",
  "Sudden rupture":
    "An unexpected change could favour either side. The model uses its usual monthly probabilities because it does not simulate a specific shock.",
}

const nodes: Record<keyof typeof model.nodes, [string, string]> = {
  us_aid_high: [
    "US aid",
    "Military support delivered by the US. High support makes Ukrainian strain less likely next month. The model also assumes Europe is more likely to increase its support when US aid is low.",
  ],
  eu_aid_high: [
    "European aid",
    "Military support delivered by European partners. High aid reduces the chance of Ukrainian strain next month, even when US aid is low.",
  ],
  oil_revenue_high: [
    "Russian oil revenue",
    "Income Russia receives from oil sales. High revenue makes it less likely that Russia will struggle to finance the war next month.",
  ],
  ru_mobilization: [
    "Russian mobilisation",
    "Active means an exceptional compulsory call-up beyond routine conscription. It makes a shortage of replacement personnel less likely next month.",
  ],
  ru_fiscal_stress: [
    "Russian fiscal stress",
    "The Russian government struggles to finance its spending. This increases the chance of a personnel shortfall next month. It raises ceasefire odds in v1 and Russian willingness to talk in v2.",
  ],
  ru_replacement_gap: [
    "Russian replacement gap",
    "Personnel losses exceed available replacements. A gap raises ceasefire odds in v1. In v2 it makes Russia more willing to talk and Ukraine less willing. Next month it makes mobilisation and fiscal stress more likely and Ukrainian strain less likely.",
  ],
  ua_strain: [
    "Ukrainian strain",
    "Ukraine faces severe military or economic pressure. In v1 this raises ceasefire odds. In v2 it makes Ukraine more willing to talk but gives Russia a reason to wait.",
  ],
}

const drivers: (keyof typeof nodes)[] = [
  "us_aid_high",
  "eu_aid_high",
  "oil_revenue_high",
  "ru_mobilization",
]
const conditions = (Object.keys(nodes) as (keyof typeof nodes)[]).filter(
  (key) => !drivers.includes(key),
)

export default function VariableGuide() {
  return (
    <section id="variables" tabIndex={-1} aria-labelledby="guide-title">
      <h2 id="guide-title">What the variables mean</h2>
      <h3>Scenario weights</h3>
      <p id="weight-help">
        A weight is the chance assigned to one scenario for the whole year. The
        four weights must add up to 100%.
      </p>
      <dl>
        {Object.entries(scenarios).map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd id={scenarioId(name)}>{text}</dd>
          </div>
        ))}
        <div>
          <dt>Monthly ceasefire odds</dt>
          <dd id="odds-help">
            The slider scales the odds of agreement in each eligible month while
            fighting continues. At 1× the odds are unchanged. If the monthly
            chance is 10%, doubling the odds raises it to about 18.2%.
          </dd>
        </div>
      </dl>
      <h3>Drivers you can change</h3>
      <p id="override-help">
        “Scenario” follows each scenario’s rules. Any other choice fixes that
        variable across all scenarios for the whole year. High and low are
        qualitative assumptions with no numerical thresholds.
      </p>
      <dl>{drivers.map(definition)}</dl>
      <h3>Conditions the model estimates</h3>
      <dl>{conditions.map(definition)}</dl>
      <h3>Reading the results</h3>
      <dl>
        <div>
          <dt>Cumulative probability</dt>
          <dd>
            The chance a first general ceasefire has taken effect by the end of
            the indicated month, including all earlier months.
          </dd>
        </div>
        <div>
          <dt>Baseline and change</dt>
          <dd>
            The baseline keeps the original settings. A move from 10% to 13% is
            a rise of 3 percentage points (pp).
          </dd>
        </div>
        <div>
          <dt>Within scenario and contribution</dt>
          <dd>
            “Within scenario” gives the chance of a ceasefire by December if
            that scenario occurs. A 20% chance in a scenario weighted at 25%
            contributes 5 percentage points to the total.
          </dd>
        </div>
      </dl>
      <a href="#assumptions">Back to assumptions ↑</a>
    </section>
  )
}

export function scenarioId(name: string) {
  return "scenario-" + name.toLowerCase().replaceAll(" ", "-")
}

function definition(key: keyof typeof nodes) {
  const [name, text] = nodes[key]
  return (
    <div key={key}>
      <dt>{name}</dt>
      <dd id={key}>{text}</dd>
    </div>
  )
}
