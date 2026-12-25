import { createRoot } from "react-dom/client"
import { lazy, Suspense } from "react"
import "./style.css"

const fiscal = new URLSearchParams(location.search).get("view") === "economy"
const View = fiscal
  ? lazy(() => import("./Fiscal"))
  : lazy(() => import("./Ceasefire"))
if (fiscal) document.title = "Framsyn · Russian economy"
createRoot(document.getElementById("root")!).render(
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
        <nav className="row links" aria-label="Simulator">
          <a aria-current={fiscal ? undefined : "page"} href="?view=ceasefire">
            Ceasefire
          </a>
          <a aria-current={fiscal ? "page" : undefined} href="?view=economy">
            Economy
          </a>
          <a href="#method">Method</a>
          <a href="https://github.com/FredrikMeyer/framsyn">GitHub ↗</a>
        </nav>
      </div>
    </header>
    <Suspense fallback={<p className="wrap">Loading simulation…</p>}>
      <View />
    </Suspense>
  </>,
)
