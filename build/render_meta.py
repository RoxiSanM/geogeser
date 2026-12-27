#!/usr/bin/env python3
"""Renderiza un dibujo SVG de data/metas.json (o de un JSON suelto) a PNG con Chrome headless.
Uso: python3 build/render_meta.py --kind bollards --id fr --out /ruta/fr.png
     python3 build/render_meta.py --kind bollards --entry /ruta/propuesta.json --out /ruta/fr.png
kind: bollards | poles | roadlines | plates | cars | stops | chevrons
"""
import argparse, json, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FN = {"bollards": "bollard", "poles": "pole", "roadlines": "road", "plates": "plate", "cars": "car", "stops": "stop", "chevrons": "chevron"}
ap = argparse.ArgumentParser(); ap.add_argument("--kind", required=True); ap.add_argument("--id"); ap.add_argument("--entry"); ap.add_argument("--out", required=True); ap.add_argument("--scale", type=float, default=3)
a = ap.parse_args()
if a.entry: entry = json.load(open(a.entry))
else:
    m = json.load(open(os.path.join(ROOT, "data/metas.json")))
    entry = next(e for e in m[a.kind] if e["id"] == a.id)
app = open(os.path.join(ROOT, "web/src/app.js")).read()
fn = FN[a.kind]
ENTRY = json.dumps(entry, ensure_ascii=False).replace("</", "<\\/")
html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#2a2260}}</style></head><body>
<script>window.DATA={{continents:[],countries:[],fund:[],metas:{{}},fundPhotos:[]}};</script>
<script>try{{{app}}}catch(e){{document.title='ERR '+e.message}}</script>
<script>document.body.innerHTML='<div id="r" style="transform:scale({a.scale});transform-origin:0 0;display:inline-block">'+window.SVG["{fn}"]({ENTRY})+'</div>';</script>
</body></html>"""
d = tempfile.mkdtemp(); hp = os.path.join(d, "r.html"); open(hp, "w").write(html)
# tamaño de ventana según el viewBox del svg
import re
vb = re.search(r'viewBox="0 0 (\d+) (\d+)"', subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--dump-dom", f"file://{hp}"], capture_output=True, text=True).stdout)
w, h = (int(vb.group(1)), int(vb.group(2))) if vb else (220, 150)
subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={int(w*a.scale)},{int(h*a.scale)}", f"--screenshot={os.path.abspath(a.out)}", f"file://{hp}"], capture_output=True, text=True)
print(a.out if os.path.exists(a.out) else "ERROR: no se generó el PNG", file=sys.stderr)
