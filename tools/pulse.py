#!/usr/bin/env python3
"""Refresh _data/pulse.json: latest stable release and date of every package in _data/tools.yml, from PyPI."""
import concurrent.futures as cf, datetime, json, pathlib, re, urllib.request, yaml
R = pathlib.Path(__file__).resolve().parent.parent
def look(p):
    d = json.load(urllib.request.urlopen(f"https://pypi.org/pypi/{p}/json", timeout=20))
    v = d["info"]["version"]; f = d["releases"].get(v) or d["urls"]
    return p, {"v": re.sub(r"\.post\d+$", "", v), "d": f[0]["upload_time"][:10]}
ps = sorted({t["pypi"] for t in yaml.safe_load((R / "_data/tools.yml").read_text()) if t.get("pypi")})
with cf.ThreadPoolExecutor(8) as x: out = dict(x.map(look, ps))
(R / "_data/pulse.json").write_text(json.dumps({"checked": datetime.date.today().isoformat(), "pkg": out}, indent=1) + "\n")
print(len(out), "packages")
