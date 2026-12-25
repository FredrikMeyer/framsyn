"""Prepare the static site with a default forecast and verified local Pyodide files."""
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen

from economy import simulate
from fiscal import compare
from outlook import read


def prepare():
    params = read("economy.json")
    data = simulate(read("model.json"), read("outlook.json"), 1, params, params["defaults"])
    Path("baseline.json").write_text(json.dumps(data))
    paired = compare(read("model.json"), params, read("fiscal.json"))
    Path("fiscal-baseline.json").write_text(json.dumps(paired))
    target = Path("public/python")
    target.mkdir(exist_ok=True, parents=True)
    for line in Path("runtime.sha256").read_text().splitlines():
        digest, name = line.split()
        path = target / name
        if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == digest:
            continue
        print("Downloading", name, flush=True)
        with urlopen(f"https://cdn.jsdelivr.net/pyodide/v0.27.7/full/{name}", timeout=120) as response:
            content = response.read()
        if hashlib.sha256(content).hexdigest() != digest:
            raise ValueError(f"Checksum mismatch for {name}")
        path.write_bytes(content)


if __name__ == "__main__":
    prepare()
