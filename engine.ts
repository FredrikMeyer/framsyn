import economySource from "./economy.py?raw"
import settings from "./economy.json"
import modelSource from "./framsyn.py?raw"
import outlookSource from "./outlook.py?raw"
import config from "./model.json"
import outlook from "./outlook.json"

async function start(base: string) {
  const url = base + "pyodide.mjs"
  const { loadPyodide } = await import(/* @vite-ignore */ url)
  const py = await loadPyodide({ indexURL: base })
  await py.loadPackage("numpy")
  py.FS.writeFile("framsyn.py", modelSource)
  py.FS.writeFile("outlook.py", outlookSource)
  py.FS.writeFile("economy.py", economySource)
  py.runPython(
    "from economy import simulate; import json; from outlook import mixture",
  )
  return py
}

let runtime: ReturnType<typeof start> | undefined
self.onmessage = async ({ data }) => {
  const { id, base, weights, odds, overrides, controls } = data
  try {
    runtime ??= start(base)
    const py = await runtime
    const inputs = structuredClone(outlook)
    inputs.weights = weights
    for (const scenario of Object.values(inputs.assumptions)) {
      Object.assign(scenario, {
        force: { ...("force" in scenario ? scenario.force : {}), ...overrides },
      })
    }
    py.globals.set(
      "payload",
      JSON.stringify([config, inputs, odds, settings, controls]),
    )
    const result = py.runPython(`
args = json.loads(payload)
curves, total = mixture(*args[:3])
json.dumps(dict(experiment=simulate(*args), total=total.tolist(), curves={k: v.tolist() for k, v in curves.items()}))
`)
    self.postMessage({ id, result: JSON.parse(result) })
  } catch (e) {
    console.error(e)
    self.postMessage({ id, error: true })
  }
}
