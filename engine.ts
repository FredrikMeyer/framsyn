import economySource from "./economy.py?raw"
import settings from "./economy.json"
import modelSource from "./framsyn.py?raw"
import outlookSource from "./outlook.py?raw"
import config from "./model.json"
import fiscalSource from "./fiscal.py?raw"

async function start(base: string) {
  const url = base + "pyodide.mjs"
  const { loadPyodide } = await import(/* @vite-ignore */ url)
  const py = await loadPyodide({ indexURL: base })
  await py.loadPackage("numpy")
  py.FS.writeFile("framsyn.py", modelSource)
  py.FS.writeFile("outlook.py", outlookSource)
  py.FS.writeFile("economy.py", economySource)
  py.FS.writeFile("fiscal.py", fiscalSource)
  py.runPython(
    "from fiscal import compare; from economy import simulate; import json",
  )
  return py
}

let runtime: ReturnType<typeof start> | undefined
self.onmessage = async ({ data }) => {
  const { id, base, weights, odds, overrides, controls } = data
  try {
    runtime ??= start(base)
    const py = await runtime
    if (data.fiscal) {
      py.globals.set("payload", JSON.stringify([config, settings, controls]))
      const result = py.runPython("json.dumps(compare(*json.loads(payload)))")
      self.postMessage({ id, result: JSON.parse(result) })
      return
    }
    const inputs = structuredClone(
      data.outlook,
    ) as typeof import("./outlook.json")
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
json.dumps(simulate(*args))
`)
    self.postMessage({ id, result: JSON.parse(result) })
  } catch (e) {
    console.error(e)
    self.postMessage({ id, error: true })
  }
}
