"""Exercise a running production preview, including real WebAssembly inference."""
import os

import numpy as np
from playwright.sync_api import expect, sync_playwright

from economy import simulate
from outlook import read


def check(page):
    config, outlook = read("model.json"), read("outlook.json")
    status = page.locator(".status")
    values = page.locator("[data-value]")

    settings = read("economy.json")

    def compare(odds=1, **edits):
        controls = dict(settings["defaults"], **edits)
        expected = simulate(config, outlook, odds, settings, controls)["total"]
        expect(status).to_have_text("Simulation ready", timeout=30000)
        actual = values.evaluate_all("cells => cells.map(c => +c.dataset.value)")
        np.testing.assert_allclose(actual, expected, atol=1e-10, rtol=0)

    page.goto(os.getenv("SITE_URL", "http://127.0.0.1:4173/"))
    compare()
    for key in config["nodes"]:
        expect(page.locator(f"#variables dd#{key}")).to_be_visible()
    controls = page.locator("aside input, aside select")
    assert controls.count() == 14
    assert controls.evaluate_all("""els => els.every(el => el.getAttribute("aria-describedby")
        ?.split(" ").every(id => document.getElementById(id)?.textContent.trim()))""")
    page.get_by_label("Managed attrition").fill("45")
    expect(status).to_have_text("Paused")
    expect(page.get_by_label("Support erodes")).to_have_value("25")
    page.get_by_label("Support erodes").fill("35")
    outlook["weights"].update({"Managed attrition": 0.45, "Support erodes": 0.35})
    compare()
    page.get_by_role("slider", name="Monthly ceasefire odds").press("End")
    page.locator("summary", has_text="Driver overrides").click()
    page.get_by_label("European aid").select_option("1")
    for scenario in outlook["assumptions"].values():
        scenario.setdefault("force", {})["eu_aid_high"] = 1
    compare(2)
    page.get_by_role("slider", name="Compatible terms").press("Home")
    expect(values.last).to_have_text("0.00%")
    compare(2, terms=0)
    page.get_by_role("button", name="Reset").click()
    outlook = read("outlook.json")
    compare()
    assert page.evaluate("document.body.scrollWidth <= innerWidth")


def check_fiscal(page):
    from fiscal import compare
    import csv

    inputs = read("fiscal.json")
    def verify():
        expected = compare(read("model.json"), read("economy.json"), inputs)
        expect(page.locator(".status")).to_have_text("Simulation ready", timeout=30000)
        with page.expect_download() as event:
            page.get_by_role("button", name="Download both", exact=False).click()
        with event.value.path().open() as f:
            rows = list(csv.DictReader(f))
        assert len(rows) == 24
        assert float(rows[-1]["input_reserves"]) == inputs["reserves"]
        assert float(rows[-1]["input_debt"]) == inputs["debt"]
        for name, metrics in expected.items():
            group = [r for r in rows if r["run"] == name]
            for key, values in metrics.items():
                np.testing.assert_allclose([float(r[key]) for r in group], values, atol=1e-10, rtol=0)
        for key in ("balance", "debt", "risk", "reserves"):
            page.get_by_label("Chart metric").select_option(key)
            for name, attr in (("baseline","base"), ("scenario","edited")):
                cells = page.locator("[data-"+attr+"]")
                actual = cells.evaluate_all("cells => cells.map(c => +c.dataset."+attr+")")
                np.testing.assert_allclose(actual, expected[name][key], atol=1e-10, rtol=0)

    page.get_by_role("link", name="Economy", exact=True).click()
    verify()
    page.get_by_label("Starts").select_option("4")
    page.get_by_role("slider", name="Reserve threshold").press("Home")
    inputs.update(start=4, threshold=0)
    verify()
    page.get_by_role("button", name="Reset").click()
    inputs = read("fiscal.json")
    verify()
    assert page.evaluate("document.body.scrollWidth <= innerWidth")


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        for width in [1280, 375]:
            page = browser.new_page(viewport={"width": width, "height": 900})
            page.on("pageerror", lambda e: print(e))
            page.on("console", lambda message: print(message.text) if message.type == "error" else None)
            check(page)
            check_fiscal(page)
            print(width, "passed")
            page.close()
        browser.close()
