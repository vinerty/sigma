# -*- coding: utf-8 -*-
import html
import json
from pathlib import Path

docs = Path(r"C:\Users\Виня\Downloads\sigma-boy\docs")
out = Path(r"C:\Users\Виня\AppData\Local\Temp\cursor\diagrams")
out.mkdir(parents=True, exist_ok=True)
files = {
    "er": "informacionnaya-model.drawio",
    "func": "funkcionalnaya-model.drawio",
    "use": "precedenty.drawio",
    "act": "deyatelnost.drawio",
}
for key, name in files.items():
    xml = (docs / name).read_text(encoding="utf-8")
    payload = json.dumps(
        {"highlight": "#0000ff", "nav": False, "resize": True, "toolbar": "", "xml": xml},
        ensure_ascii=False,
    )
    page = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
html, body {{ margin: 0; background: #fff; }}
.mxgraph {{ background: #fff; }}
</style>
</head>
<body>
<div class="mxgraph" style="max-width:100%;border:1px solid transparent;" data-mxgraph="{html.escape(payload, quote=True)}"></div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>
"""
    (out / f"{key}.html").write_text(page, encoding="utf-8")
    print(key, (out / f"{key}.html").stat().st_size)
