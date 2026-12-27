#!/usr/bin/env python3
"""Genera web/index.html: una sola página con los datos, el CSS y el JS inlinados.
Las fotos viven en web/img/<slug>/ (copia JPEG de assets/plonkit) para que la carpeta web/
sea autónoma y el HTML funcione en cualquier visor. Uso: python3 build/web.py"""
import json, glob, os, re, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA, WEB, ASSETS = ROOT / "data", ROOT / "web", ROOT / "assets" / "plonkit"

continents = json.load(open(DATA / "continents.json"))
countries = []
for f in sorted(glob.glob(str(DATA / "countries" / "*.json"))):
    countries += json.load(open(f))
fund = json.load(open(DATA / "fundamentos.json"))
metas = json.load(open(DATA / "metas.json"))
tips_en = json.load(open(DATA / "plonkit_tips.json")) if (DATA / "plonkit_tips.json").exists() else {}
tips_es = {}
for f in glob.glob(str(DATA / "photos" / "*.json")):
    for s, m in json.load(open(f)).items():
        tips_es.setdefault(s, {}).update(m)
fund_fotos = json.load(open(DATA / "fundamentos_fotos.json")) if (DATA / "fundamentos_fotos.json").exists() else []

TAG_ES = [("car", "Coche"), ("vehicle", "Coche"), ("camera", "Cámara"), ("coverage", "Cobertura"), ("bollard", "Bolardo"), ("pole", "Postes"),
          ("road line", "Carretera"), ("roadline", "Carretera"), ("road", "Carretera"), ("sign", "Señales"), ("plate", "Matrícula"), ("licen", "Matrícula"),
          ("language", "Idioma"), ("script", "Idioma"), ("alphabet", "Idioma"), ("landscape", "Paisaje"), ("vegetation", "Paisaje"), ("architecture", "Arquitectura"),
          ("house", "Arquitectura"), ("building", "Arquitectura"), ("flag", "Bandera"), ("domain", "Dominio"), ("phone", "Teléfono"), ("chevron", "Chevrón"),
          ("guardrail", "Quitamiedos"), ("infrastructure", "Infraestructura"), ("area code", "Prefijo"), ("map", "Mapa")]

def tip_tag(t):
    if t.get("step", 1) >= 2:
        return "Zona"
    for tg in t.get("tags") or []:
        low = tg.lower()
        for k, v in TAG_ES:
            if k in low:
                return v
    return "Pista"

def local_img(slug, url):
    name = url.split("/")[-1]
    name = re.sub(r"[^A-Za-z0-9._-]+", "_", name)
    name = re.sub(r"\.(png|jpg|jpeg|gif|webp)$", "", name, flags=re.I)
    p = WEB / "img" / slug / f"{name}.jpg"
    return f"img/{slug}/{name}.jpg" if p.exists() else None

REGION_NAMES = {"alaska": "Alaska", "hawaii": "Hawái", "azores": "Azores", "madeira": "Madeira"}
photo_count = 0
out_countries = []
for c in countries:
    slug = c["plonkit"].rstrip("/").split("/")[-1]
    photos = []
    for t in tips_en.get(slug, []):
        src = local_img(slug, t["img"])
        if not src:
            continue
        photos.append({"step": t.get("step", 1), "tag": tip_tag(t), "src": src, "text": tips_es.get(slug, {}).get(t["id"]) or t["text"]})
    for xs in c.get("extra_slugs", []):
        n = 0
        for t in tips_en.get(xs, []):
            if t.get("step", 1) != 1 or n >= 3:
                continue
            src = local_img(xs, t["img"])
            if not src:
                continue
            photos.append({"step": 2, "tag": REGION_NAMES.get(xs, xs), "src": src, "text": tips_es.get(xs, {}).get(t["id"]) or t["text"]}); n += 1
    photo_count += len(photos)
    d = {k: v for k, v in c.items() if k != "extra_slugs"}
    d["photos"] = photos
    out_countries.append(d)

fp = []
for it in fund_fotos:
    src = local_img("beginners-guide", it["img"])
    if src:
        fp.append({"section": it["section"], "src": src, "text": it["text"]})
photo_count += len(fp)

data = {"continents": continents, "countries": out_countries, "fund": fund, "metas": metas, "fundPhotos": fp, "photoCount": photo_count}
css = (WEB / "src" / "style.css").read_text(encoding="utf-8")
js = (WEB / "src" / "app.js").read_text(encoding="utf-8")
payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")

page = f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GeoGuessr · Guía de estudio</title>
<style>{css}</style></head>
<body>
<header><div class="bar"><div class="logo" data-view="home"><div class="pin">📍</div><div><div class="t">Guía de estudio</div><div class="s">GeoGuessr · {len(out_countries)} países</div></div></div><nav id="nav"></nav></div></header>
<main id="main"></main>
<div id="detail" class="detail"><div id="sheet" class="sheet"></div></div>
<footer>Datos: lista de países = mapas oficiales de GeoGuessr. Pistas y fotos adaptadas de <a href="https://www.plonkit.net/guide" target="_blank" rel="noopener">Plonk It</a> (CC BY-NC-SA 4.0). Dibujos de bolardos, postes, líneas, matrículas y coches: esquemáticos, hechos en SVG para esta guía. Uso personal de estudio.</footer>
<script>window.DATA={payload};</script>
<script>{js}</script>
</body></html>"""
(WEB / "index.html").write_text(page, encoding="utf-8")
print("web", WEB / "index.html", f"{len(page) / 1024:.0f} KB", "fotos", photo_count)
