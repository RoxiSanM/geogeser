#!/usr/bin/env python3
"""Genera las guías PDF de GeoGuessr (una por continente + Fundamentos) a partir de data/."""
import json, glob, os, sys, subprocess, html, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
HTML_DIR = ROOT / "build" / "html"
PDF_DIR = ROOT / "pdf"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

HTML_DIR.mkdir(parents=True, exist_ok=True)
PDF_DIR.mkdir(parents=True, exist_ok=True)

continents = json.load(open(DATA / "continents.json"))
continents.sort(key=lambda c: c["order"])
cont_by_id = {c["id"]: c for c in continents}
fund = json.load(open(DATA / "fundamentos.json"))

countries = []
for f in sorted(glob.glob(str(DATA / "countries" / "*.json"))):
    countries += json.load(open(f))

# Pistas con foto de Plonk It (inglés) + traducciones al español (data/photos/*.json: {slug: {tipId: "texto es"}})
TIPS_EN = json.load(open(DATA / "plonkit_tips.json")) if (DATA / "plonkit_tips.json").exists() else {}
TIPS_ES = {}
for f in sorted(glob.glob(str(DATA / "photos" / "*.json"))):
    for slug, m in json.load(open(f)).items():
        TIPS_ES.setdefault(slug, {}).update(m)
ASSETS = ROOT / "assets" / "plonkit"

TAG_ES = [("license", "Matrícula"), ("plate", "Matrícula"), ("bollard", "Bolardo"), ("guardrail", "Quitamiedos"), ("pole", "Postes"),
          ("roadline", "Líneas"), ("road line", "Líneas"), ("chevron", "Señales"), ("sign", "Señales"), ("vegetation", "Vegetación"),
          ("tree", "Vegetación"), ("landscape", "Paisaje"), ("architecture", "Arquitectura"), ("house", "Arquitectura"), ("building", "Arquitectura"),
          ("language", "Idioma"), ("alphabet", "Idioma"), ("script", "Idioma"), ("coverage", "Cámara"), ("generation", "Cámara"), ("car", "Coche"),
          ("camera", "Cámara"), ("soil", "Paisaje"), ("road", "Carretera"), ("flag", "Bandera"), ("domain", "Dominio"), ("phone", "Teléfono")]

def tip_tag(t):
    if t.get("step", 1) >= 2:
        return "Zona"
    hay = " ".join(t.get("tags") or []).lower() + " " + (t.get("img") or "").lower() + " " + t.get("text", "")[:80].lower()
    for k, v in TAG_ES:
        if k in hay:
            return v
    return "Pista"

def local_img(slug, url):
    name = re.sub(r"[^A-Za-z0-9._-]+", "_", url.split("/")[-1])
    name = re.sub(r"\.(png|jpg|jpeg|gif|webp)$", "", name, flags=re.I)
    p = ASSETS / slug / f"{name}.jpg"
    return p if p.exists() else None

def photo_cards(c):
    slug = c["plonkit"].rstrip("/").split("/")[-1]
    out = []
    for t in TIPS_EN.get(slug, []):
        p = local_img(slug, t["img"])
        if not p:
            continue
        txt = TIPS_ES.get(slug, {}).get(t["id"]) or t["text"]
        rel = os.path.relpath(p, HTML_DIR)
        out.append((t.get("step", 1), tip_tag(t), rel, txt))
    # regiones con guía propia en Plonk It (Alaska, Hawái, Azores, Madeira): sus fotos van como zonas
    for xs in c.get("extra_slugs", []):
        name = {"alaska": "Alaska", "hawaii": "Hawái", "azores": "Azores", "madeira": "Madeira"}.get(xs, xs.title())
        n = 0
        for t in TIPS_EN.get(xs, []):
            if t.get("step", 1) != 1 or n >= 3: continue
            p = local_img(xs, t["img"])
            if not p: continue
            txt = TIPS_ES.get(xs, {}).get(t["id"]) or t["text"]
            out.append((2, name, os.path.relpath(p, HTML_DIR), txt)); n += 1
    return out

def e(s):
    return html.escape(str(s), quote=True)

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

# ---------- CSS ----------
CSS = """
@import url('https://fonts.googleapis.com/css2?family=Nunito:ital,wght@0,500;0,700;0,800;0,900;1,800;1,900&family=JetBrains+Mono:wght@600;700&display=swap');
:root{
  --bg:#171235; --bg2:#211a4c; --card:#241d55; --card2:#2c2466; --line:rgba(255,255,255,.08);
  --ink:#ffffff; --ink2:#d5d5f3; --muted:#9d97cc; --deep:#10101c;
  --purple:#7950e5; --lav:#bdb5ff; --green:#97e851; --green2:#479440; --red:#e94555; --teal:#0fb3a2; --blue:#4769b0; --gold:#ffdf64;
  --font:'Nunito',-apple-system,'Helvetica Neue',Arial,sans-serif;
  --mono:'JetBrains Mono',ui-monospace,Menlo,monospace;
  --emoji:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;
  --shadow:0 1px 1px rgba(16,16,28,.6),0 1px 2px rgba(16,16,28,.6),0 2px 4px rgba(16,16,28,.6);
}
*{box-sizing:border-box;margin:0;padding:0}
@page{size:A4;margin:0}
html,body{font-family:var(--font);color:var(--ink);font-size:10pt;line-height:1.38;font-weight:600;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:var(--bg)}
.page{width:210mm;height:297mm;overflow:hidden;position:relative;page-break-after:always;break-after:page;padding:13mm 13mm 11mm;background:var(--bg);color:var(--ink)}
.page:last-child{page-break-after:auto}
.emoji{font-family:var(--emoji)}
.flag{font-family:var(--emoji);line-height:1}
.title{font-weight:900;font-style:italic;text-transform:uppercase;text-shadow:var(--shadow);letter-spacing:.01em}
.footer{position:absolute;left:13mm;right:13mm;bottom:7mm;display:flex;justify-content:space-between;align-items:center;font-size:7.5pt;color:var(--muted);font-weight:700}
.footer b{color:var(--ink2)}
.footer .pnum{font-weight:900;font-style:italic;color:var(--deep);background:linear-gradient(180deg,var(--green) 0%,var(--green2) 100%);border-radius:999px;padding:2px 10px;box-shadow:0 2px 0 rgba(0,0,0,.35)}
.blob{display:none}
/* cover */
.cover{display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(170deg,#2a1f6e 0%,var(--bg) 55%,var(--deep) 100%);padding:0}
.cover .top{padding:16mm 14mm 0}
.cover .kicker{display:inline-block;font-size:9pt;font-weight:900;font-style:italic;letter-spacing:.12em;text-transform:uppercase;color:var(--deep);background:linear-gradient(180deg,var(--green) 0%,var(--green2) 100%);padding:2mm 5mm;border-radius:999px;box-shadow:0 3px 0 rgba(0,0,0,.35)}
.cover .big{font-size:60pt;font-weight:900;font-style:italic;text-transform:uppercase;line-height:.98;letter-spacing:-.005em;margin-top:9mm;color:#fff;text-shadow:0 2px 0 rgba(16,16,28,.7),0 6px 14px rgba(16,16,28,.7)}
.cover .big .acc{display:block;color:var(--accent)}
.cover .sub{font-size:13pt;color:var(--ink2);margin-top:6mm;max-width:140mm;font-weight:700;line-height:1.4}
.cover .bigemoji{font-size:110pt;line-height:1;margin-top:10mm;filter:drop-shadow(0 8px 12px rgba(0,0,0,.45))}
.cover .strip{margin-top:9mm;display:flex;flex-wrap:wrap;gap:1.5mm 2.2mm;max-width:182mm;opacity:.9}
.cover .strip .flag{font-size:15pt}
.cover .band{background:var(--bg2);border-top:1.2mm solid var(--accent);padding:9mm 14mm 10mm}
.cover .meta{display:flex;gap:5mm;flex-wrap:wrap}
.stat{background:var(--card2);border-radius:10px;padding:4mm 6mm;min-width:40mm;border:1px solid var(--line)}
.stat b{display:block;font-size:24pt;font-weight:900;font-style:italic;color:var(--green);line-height:1.1;text-shadow:var(--shadow)}
.stat span{font-size:8pt;color:var(--muted);font-weight:800;text-transform:uppercase;letter-spacing:.08em}
.cover .credit{font-size:7.8pt;color:var(--muted);line-height:1.5;max-width:170mm;margin-top:7mm;font-weight:600}
.cover .credit b{color:var(--ink2)}
.cover .regs{margin-top:6mm;display:flex;gap:2mm;flex-wrap:wrap}
.cover .regs .chip{background:rgba(255,255,255,.07);color:var(--ink2);font-size:8pt;padding:1.5mm 3.5mm;border:1px solid var(--line)}
/* generic */
h1.sec{font-size:24pt;font-weight:900;font-style:italic;text-transform:uppercase;line-height:1.1;text-shadow:var(--shadow)}
h2.sec{font-size:15pt;font-weight:900;font-style:italic;text-transform:uppercase;margin-bottom:3mm;text-shadow:var(--shadow)}
.lead{color:var(--ink2);font-size:10pt;margin:2mm 0 6mm;max-width:165mm;font-weight:600}
.chip{display:inline-block;font-size:7.5pt;font-weight:900;font-style:italic;letter-spacing:.06em;text-transform:uppercase;background:var(--soft);color:var(--ink2);padding:2px 9px;border-radius:999px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.card{background:var(--card);border-radius:10px;padding:3.2mm 3.8mm;border:1px solid var(--line)}
.card .lbl{font-size:7pt;font-weight:900;font-style:italic;letter-spacing:.1em;text-transform:uppercase;color:var(--lav);margin-bottom:1mm}
.card .val{font-size:11.5pt;font-weight:800;line-height:1.2}
.card .val.mono{font-family:var(--mono);font-size:13pt;color:var(--green);font-weight:700}
.card .val.small{font-size:9.5pt;font-weight:700}
/* country header */
.chead{display:flex;align-items:center;gap:6mm;margin-bottom:5mm}
.chead .flagbox{width:30mm;height:30mm;border-radius:12px;background:var(--bg2);display:flex;align-items:center;justify-content:center;font-size:52pt;border:1.2mm solid var(--accent);box-shadow:0 4px 0 rgba(0,0,0,.35);flex:none}
.chead h1{font-size:26pt;font-weight:900;font-style:italic;text-transform:uppercase;line-height:1.02;text-shadow:var(--shadow)}
.chead .en{color:var(--muted);font-weight:800;font-size:10.5pt;margin-top:1mm}
.chead .chips{margin-top:2.5mm;display:flex;gap:2mm;flex-wrap:wrap}
.chip.acc{background:var(--accent);color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.4)}
.bars{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:3mm}
.bar{background:var(--card);border-radius:10px;padding:2.8mm 3.8mm;font-size:9.4pt;border:1px solid var(--line);font-weight:600;color:var(--ink2)}
.bar b{display:block;font-size:7pt;font-weight:900;font-style:italic;letter-spacing:.1em;text-transform:uppercase;color:var(--lav);margin-bottom:.8mm}
.block{margin-top:5.5mm}
.block h3{font-size:10pt;font-weight:900;font-style:italic;letter-spacing:.06em;text-transform:uppercase;color:#fff;margin-bottom:2.2mm;display:flex;align-items:center;gap:2.5mm;text-shadow:var(--shadow)}
.block h3::before{content:"";width:2.2mm;height:4.2mm;border-radius:2px;background:var(--accent);transform:skewX(-12deg)}
.block h3::after{content:"";flex:1;height:1px;background:var(--line)}
.clues{display:grid;grid-template-columns:1fr 1fr;gap:2mm 4mm}
.clue{display:flex;gap:2.5mm;align-items:flex-start;font-size:9.6pt;font-weight:600;color:var(--ink2)}
.clue .k{flex:none;min-width:19mm;font-size:7.3pt;font-weight:900;font-style:italic;text-transform:uppercase;color:#fff;background:var(--accent);border-radius:6px;padding:1.2mm 2mm;text-align:center;margin-top:.3mm;text-shadow:0 1px 1px rgba(0,0,0,.4)}
.clue .v{line-height:1.35}
.zones{display:grid;grid-template-columns:1fr 1fr;gap:2.5mm}
.zone{background:var(--card);border-radius:8px;padding:2.8mm 3.6mm;font-size:9.3pt;border:1px solid var(--line);border-left:1.2mm solid var(--accent);color:var(--ink2);font-weight:600}
.zone b{display:block;font-size:9.4pt;margin-bottom:.6mm;color:#fff;font-weight:800}
.tips{background:linear-gradient(180deg,rgba(151,232,81,.14) 0%,rgba(71,148,64,.14) 100%);border:1px solid rgba(151,232,81,.35);border-radius:10px;padding:3mm 4mm;display:grid;gap:1.5mm}
.tip{display:flex;gap:2mm;font-size:9.5pt;font-weight:700;color:#fff}
.tip::before{content:"✔";color:var(--green);flex:none;font-weight:900}
.page.dense{font-size:9.2pt}
.page.dense .clue{font-size:8.9pt}
.page.dense .zone{font-size:8.7pt;padding:2.3mm 3.2mm}
.page.dense .tip{font-size:8.9pt}
.page.dense .card{padding:2.6mm 3.4mm}
.page.dense .chead{margin-bottom:4mm}
.page.dense .block{margin-top:4mm}
.page.dense .bars{margin-top:2.5mm}
.page.dense .bar{font-size:8.7pt;padding:2.3mm 3.4mm}
.page.dense .chead .flagbox{width:26mm;height:26mm;font-size:46pt}
.page.dense .chead h1{font-size:24pt}
.page.dense .card .val{font-size:11pt}
.page.dense .card .val.mono{font-size:12.5pt}
.page.denser{font-size:8.4pt}
.page.denser .clue{font-size:7.9pt;gap:2mm}
.page.denser .zone{font-size:7.8pt;padding:1.8mm 2.6mm}
.page.denser .tip{font-size:7.9pt}
.page.denser .block{margin-top:2.6mm}
.page.denser .clues{gap:1.4mm 3mm}
.page.denser .zones{gap:1.8mm}
.page.denser .bar{font-size:7.9pt;padding:1.8mm 3mm}
.page.denser .chead{margin-bottom:2.5mm}
.page.denser .cards{gap:2mm}
.page.denser .card{padding:2mm 3mm}
.page.denser .chead .flagbox{width:20mm;height:20mm;font-size:34pt}
.page.denser .chead h1{font-size:19pt}
/* páginas automáticas (fichas de país) */
.page.auto{padding:11mm 13mm 14mm}
.page.auto .content{height:272mm;overflow:hidden}
.page.auto .content > .blk{margin-bottom:3.5mm}
.page.auto .content > .blk.h3{margin-bottom:2mm}
.page.auto .content > .blk.h2{margin-bottom:2.5mm;margin-top:1mm}
.page.auto .content > .blk.h2 .lead{margin:1mm 0 0}
table.sum.rare td.small{font-size:7.6pt;color:var(--lav)}
table.sum.rare td.f{font-size:14pt}
table.sum.rare td,table.sum.rare th{padding:1.2mm 2mm}
table.sum.rare{font-size:8.2pt}
.grid.fitems{grid-template-columns:1fr 1fr;gap:2.5mm}
.grid.fitems .fitem.wide{grid-column:1/-1}
.page.auto .content > .grid{display:grid;gap:3mm;margin-bottom:3.5mm}
.grid.photos,.grid.photos2{grid-template-columns:1fr 1fr}
.grid.zones{grid-template-columns:1fr 1fr;gap:2.5mm}
.blk.h3 h3{font-size:10pt;font-weight:900;font-style:italic;letter-spacing:.06em;text-transform:uppercase;color:#fff;display:flex;align-items:center;gap:2.5mm;text-shadow:var(--shadow)}
.blk.h3 h3::before{content:"";width:2.2mm;height:4.2mm;border-radius:2px;background:var(--accent);transform:skewX(-12deg)}
.blk.h3 h3::after{content:"";flex:1;height:1px;background:var(--line)}
.pc{background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden;break-inside:avoid}
.pc .ph{height:38mm;background:#0d0b22;display:flex;align-items:center;justify-content:center}
.grid.photos2 .pc .ph img{object-fit:contain;background:#10101c}
.pc .ph img{width:100%;height:100%;object-fit:cover;display:block}
.pc .cap{padding:2.2mm 3mm 2.6mm;font-size:8.6pt;line-height:1.35;color:var(--ink2);font-weight:600}
.pc .cap .tag{display:inline-block;font-size:6.8pt;font-weight:900;font-style:italic;text-transform:uppercase;color:#fff;background:var(--accent);border-radius:5px;padding:.6mm 1.8mm;margin-right:1.8mm;vertical-align:middle;text-shadow:0 1px 1px rgba(0,0,0,.4)}
.page.auto .chead{margin-bottom:0}
.page.auto .chead .flagbox{width:24mm;height:24mm;font-size:42pt}
.page.auto .chead h1{font-size:24pt}
.page.auto .bars{margin-top:2.5mm}
.page.auto .clue{font-size:8.8pt}
.page.auto .zone{font-size:8.8pt}
.page.auto .tip{font-size:9pt}
/* table */
table.sum{width:100%;border-collapse:separate;border-spacing:0 1.4mm;font-size:8.8pt}
table.sum th{text-align:left;font-size:7pt;font-weight:900;font-style:italic;letter-spacing:.1em;text-transform:uppercase;color:var(--lav);padding:0 3mm}
table.sum td{background:var(--card);padding:1.6mm 3mm;vertical-align:middle;color:var(--ink2);font-weight:600;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
table.sum tr td:first-child{border-radius:8px 0 0 8px;font-size:14pt;width:11mm;text-align:center;border-left:1px solid var(--line)}
table.sum tr td:last-child{border-radius:0 8px 8px 0;border-right:1px solid var(--line)}
table.sum td.mono{font-family:var(--mono);color:var(--green);font-weight:700}
table.sum td.name{font-weight:800;color:#fff}
table.sum td.dim{color:var(--muted)}
.side{display:inline-block;font-size:7pt;font-weight:900;font-style:italic;padding:1px 6px;border-radius:999px;background:var(--card2);color:var(--ink2)}
.side.L{background:var(--red);color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.4)}
.side.R{background:linear-gradient(180deg,var(--green) 0%,var(--green2) 100%);color:var(--deep)}
/* regions page */
.regions{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.region{background:var(--card);border-radius:10px;padding:4mm 5mm;border:1px solid var(--line)}
.region h3{font-size:11pt;font-weight:900;font-style:italic;text-transform:uppercase;margin-bottom:2mm;color:var(--accent);text-shadow:var(--shadow)}
.region .list{display:flex;flex-wrap:wrap;gap:1.5mm}
.region .item{font-size:8.6pt;font-weight:700;background:var(--bg2);border-radius:6px;padding:1mm 2.2mm;display:flex;align-items:center;gap:1.5mm;color:var(--ink2);border:1px solid var(--line)}
.region .item .flag{font-size:11pt}
/* flashcards */
.flash{display:grid;grid-template-columns:repeat(6,1fr);gap:3mm}
.fc{background:var(--card);border-radius:10px;padding:3mm 1mm 2mm;text-align:center;border:1px solid var(--line)}
.fc .flag{font-size:30pt;display:block;margin-bottom:1.5mm}
.fc .n{font-size:7.2pt;font-weight:800;color:var(--muted);line-height:1.15}
/* fundamentos */
.fitems{display:grid;grid-template-columns:1fr 1fr;gap:3mm}
.fitem{background:var(--card);border-radius:10px;padding:3mm 4mm;font-size:9pt;break-inside:avoid;border:1px solid var(--line);color:var(--ink2);font-weight:600}
.fitem b{display:block;font-size:9.8pt;margin-bottom:1mm;color:var(--green);font-weight:900;font-style:italic;text-transform:uppercase}
.fitem.wide{grid-column:1/-1}
.howto{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm}
.howto .card{padding:4mm 5mm}
.howto .card h3{font-size:10pt;margin-bottom:1.5mm;font-weight:900;font-style:italic;text-transform:uppercase;color:#fff}
.howto .card p{font-size:9pt;color:var(--ink2);font-weight:600}
.toc{columns:2;column-gap:8mm;font-size:9.2pt}
.toc div{display:flex;justify-content:space-between;padding:1.1mm 0;border-bottom:1px dashed var(--line);break-inside:avoid;font-weight:700;color:var(--ink2)}
.toc .flag{font-size:11pt;margin-right:2mm}
.toc .pg{color:var(--green);font-family:var(--mono);font-size:8.5pt}
"""

def page_vars(c):
    col = c["colors"]
    return f"--accent:{col['accent']};--soft:{col['soft']};"

def footer(left, pnum=None):
    return f'<div class="footer"><span>{left}</span><span class="pnum" data-auto="1"></span></div>'

def blobs(c):
    col = c["colors"]
    return (f'<div class="blob" style="width:120mm;height:120mm;right:-40mm;top:-30mm;background:{col["soft"]}"></div>'
            f'<div class="blob" style="width:70mm;height:70mm;left:-25mm;bottom:40mm;background:{col["accent"]};opacity:.18"></div>'
            f'<div class="blob" style="width:30mm;height:30mm;right:30mm;bottom:25mm;background:{col["accent"]};opacity:.25"></div>')

def side_badge(d):
    if d.startswith("Izq"):
        return '<span class="side L">⬅ IZQ</span>'
    if d.startswith("Der"):
        return '<span class="side R">DER ➡</span>'
    return '<span class="side">—</span>'

# ---------- country page ----------
def country_blocks(c, cont):
    """Bloques de una ficha; el JS del documento los reparte en páginas sin huecos."""
    iso = c["id"].split("-")[0].upper()
    langs = ", ".join(c["languages"])
    link = c["plonkit"].replace("https://www.", "")
    photos = photo_cards(c)
    p1 = [p for p in photos if p[0] == 1]
    p2 = [p for p in photos if p[0] >= 2]
    blocks = []
    blocks.append(f"""<div class="blk keep"><div class="chead">
    <div class="flagbox flag">{c['flag']}</div>
    <div>
      <h1>{e(c['name'])}</h1>
      <div class="en">{e(c['name_en'])} · {iso}</div>
      <div class="chips"><span class="chip acc">{e(cont['name'])}</span><span class="chip">{e(c['region'])}</span></div>
    </div>
  </div></div>""")
    blocks.append(f"""<div class="blk"><div class="cards">
    <div class="card"><div class="lbl">Dominio web</div><div class="val mono">{e(c['tld'])}</div></div>
    <div class="card"><div class="lbl">Prefijo telefónico</div><div class="val mono">{e(c['phone'])}</div></div>
    <div class="card"><div class="lbl">Conducen por la</div><div class="val">{side_badge(c['drive'])} <span style="font-weight:700;font-size:9.5pt">{e(c['drive'])}</span></div></div>
    <div class="card"><div class="lbl">Capital</div><div class="val small">{e(c['capital'])}</div></div>
    <div class="card"><div class="lbl">Idiomas · alfabeto</div><div class="val small">{e(langs)}<div style="color:var(--muted);font-weight:600;font-size:8pt;margin-top:.5mm">{e(c['script'])}</div></div></div>
    <div class="card"><div class="lbl">Moneda</div><div class="val small">{e(c['currency'])}</div></div>
  </div>
  <div class="bars">
    <div class="bar"><b>🚙 Matrículas</b>{e(c['plates'])}</div>
    <div class="bar"><b>📷 Cobertura y coche</b>{e(c['coverage'])}</div>
  </div></div>""")
    if p1:
        blocks.append('<div class="blk h3 keep"><h3>Cómo reconocerlo · en fotos</h3></div>')
        for _, tag, rel, txt in p1:
            blocks.append(f'<div class="pc" data-grid="photos"><div class="ph"><img src="{e(rel)}" loading="eager"></div><div class="cap"><span class="tag">{e(tag)}</span>{e(txt)}</div></div>')
    clues = "".join(f'<div class="clue"><span class="k">{e(x["k"])}</span><span class="v">{e(x["v"])}</span></div>' for x in c["clues"])
    blocks.append(f'<div class="blk h3 keep"><h3>{"Resumen de pistas" if p1 else "Cómo reconocerlo"}</h3></div>')
    blocks.append(f'<div class="blk"><div class="clues">{clues}</div></div>')
    if p2:
        blocks.append('<div class="blk h3 keep"><h3>Zonas · en fotos</h3></div>')
        for _, tag, rel, txt in p2:
            blocks.append(f'<div class="pc" data-grid="photos2"><div class="ph"><img src="{e(rel)}" loading="eager"></div><div class="cap"><span class="tag">{e(tag)}</span>{e(txt)}</div></div>')
    blocks.append('<div class="blk h3 keep"><h3>Zonas del país</h3></div>')
    for z in c["zones"]:
        blocks.append(f'<div class="zone" data-grid="zones"><b>{e(z["name"])}</b>{e(z["text"])}</div>')
    tips = "".join(f'<div class="tip">{e(t)}</div>' for t in c["tips"])
    blocks.append(f'<div class="blk"><div class="block" style="margin-top:0"><h3>Trucos rápidos</h3><div class="tips">{tips}</div></div></div>')
    foot = f'Guía completa: <b>{e(link)}</b> · Fotos: Plonk It (CC BY-NC-SA) · {e(cont["name"])}'
    return f'<div class="csrc" data-country="{e(c["id"])}" data-footer="{e(foot)}" style="{page_vars(cont)}">' + "".join(blocks) + '</div>'

def summary_rows(items, cont, pnum, title, first):
    rows = "".join(f"""<tr><td class="flag">{c['flag']}</td><td class="name">{e(c['name'])}</td><td class="dim">{e(c['id'].split('-')[0].upper())}</td>
      <td class="mono">{e(c['tld'])}</td><td class="mono">{e(c['phone'])}</td><td>{side_badge(c['drive'])}</td><td class="dim">{e(', '.join(c['languages'][:2]))}</td></tr>""" for c in items)
    head = f'<h1 class="sec">{e(title)}</h1><p class="lead">Las pistas "gratis": dominio web, prefijo telefónico y lado de la carretera de cada país de {e(cont["name"])}.</p>' if first else f'<h2 class="sec">{e(title)} (cont.)</h2>'
    return f"""<section class="page" style="{page_vars(cont)}">{head}
<table class="sum"><thead><tr><th></th><th>País</th><th>ISO</th><th>Dominio</th><th>Prefijo</th><th>Lado</th><th>Idiomas</th></tr></thead><tbody>{rows}</tbody></table>
{footer('Tabla resumen · ' + e(cont['name']), pnum)}</section>"""

def chunk(lst, n):
    """Divide en páginas de como máximo n elementos, repartidos de forma equilibrada."""
    import math
    if not lst: return []
    pages = math.ceil(len(lst) / n)
    size = math.ceil(len(lst) / pages)
    return [lst[i:i+size] for i in range(0, len(lst), size)]

def build_continent(cont):
    items = [c for c in countries if c["continent"] == cont["id"]]
    # order by region order then name
    order = {r: i for i, r in enumerate(cont["regions"])}
    items.sort(key=lambda c: (order.get(c["region"], 99), c["name"]))
    pages = []
    sum_chunks = chunk(items, 22)
    # cover
    regions_html = "".join(f'<span class="chip">{e(r)} · {sum(1 for c in items if c["region"]==r)}</span>' for r in cont["regions"] if any(c["region"]==r for c in items))
    pages.append(f"""<section class="page cover" style="{page_vars(cont)}">
  <div class="top">
    <span class="kicker">GeoGuessr · Guía de estudio</span>
    <div class="big">Guía de<span class="acc">{e(cont['name'])}</span></div>
    <div class="sub">Todo lo necesario para reconocer cada país del continente: dominios web, prefijos, banderas, lado de la carretera, señales, paisajes y zonas.</div>
    <div class="bigemoji emoji">{cont['emoji']}</div>
    <div class="strip">{''.join(f'<span class="flag">{c["flag"]}</span>' for c in items)}</div>
  </div>
  <div class="band">
    <div class="meta"><div class="stat"><b>{len(items)}</b><span>Países y territorios</span></div><div class="stat"><b>{sum(1 for r in cont['regions'] if any(c['region']==r for c in items))}</b><span>Zonas</span></div><div class="stat"><b>{sum(1 for c in items if c['drive'].startswith('Izq'))}</b><span>Conducen por la izq.</span></div></div>
    <div class="regs">{regions_html}</div>
    <div class="credit">Solo países y territorios con cobertura oficial de Google Street View, siguiendo la lista de <b>Plonk It</b> (plonkit.net/guide). Contenido adaptado y resumido en español para estudio personal · Licencia CC BY-NC-SA 4.0 · Versión diciembre 2026. Guía no oficial, sin relación con GeoGuessr AB.</div>
  </div>
</section>""")
    # how to
    pages.append(f"""<section class="page" style="{page_vars(cont)}">
  <h1 class="sec">Cómo usar esta guía</h1>
  <p class="lead">Cada país ocupa una página con la misma estructura. Aprende primero las "pistas gratis" (tabla resumen), después las fichas de los países grandes y por último las zonas.</p>
  <div class="howto">
    <div class="card"><h3>🌐 Dominio y prefijo</h3><p>Aparecen en carteles de tiendas, camiones y vallas publicitarias. Si ves una web o un teléfono, tienes el país.</p></div>
    <div class="card"><h3>🚗 Lado de la carretera</h3><p>Lo primero que debes mirar. Izquierda descarta el 70% del mundo al instante.</p></div>
    <div class="card"><h3>🔤 Idiomas y alfabeto</h3><p>No hace falta leer: reconocer la forma de las letras y los caracteres raros (ñ, ø, ő, ș) basta.</p></div>
    <div class="card"><h3>🚙 Matrículas</h3><p>Aunque estén borrosas, el color y las franjas se distinguen: amarilla, negra, letras rojas, franja azul UE...</p></div>
    <div class="card"><h3>📷 Cobertura y coche</h3><p>Generación de cámara y partes visibles del coche de Google. Confirman el país cuando dudas.</p></div>
    <div class="card"><h3>🧩 Cómo reconocerlo · en fotos</h3><p>Fotos reales de Street View (de Plonk It) con la pista explicada en español: coche, líneas, bolardos, postes, señales, paisaje.</p></div>
    <div class="card"><h3>🗺️ Zonas del país</h3><p>Fotos de zonas concretas y un resumen de regiones para afinar dentro del país. Es lo que separa 2.000 de 5.000 puntos.</p></div>
    <div class="card"><h3>✦ Trucos rápidos</h3><p>Reglas de un vistazo para distinguirlo de sus vecinos parecidos.</p></div>
  </div>
  <div class="block" style="margin-top:8mm"><h3>Leyenda</h3>
    <div class="clues">
      <div class="clue"><span class="k">IZQ / DER</span><span class="v">Lado por el que circulan los coches. <span class="side L">⬅ IZQ</span> izquierda, <span class="side R">DER ➡</span> derecha.</span></div>
      <div class="clue"><span class="k">Gen 1-4</span><span class="v">Generación de la cámara de Google: Gen 1 muy borrosa, Gen 4 nítida con colores vivos. Ver guía de Fundamentos.</span></div>
      <div class="clue"><span class="k">ISO</span><span class="v">Código de dos letras del país. Coincide casi siempre con el dominio web (.xx).</span></div>
      <div class="clue"><span class="k">Bolardos</span><span class="v">Postes pequeños del borde de la carretera con reflectante. Cambian de color y forma según el país.</span></div>
    </div>
  </div>
  {footer('Cómo usar esta guía', 2)}
</section>""")
    # regions page
    reg_html = ""
    for r in cont["regions"]:
        rc = [c for c in items if c["region"] == r]
        if not rc: continue
        reg_html += f'<div class="region"><h3>{e(r)}</h3><div class="list">' + "".join(f'<span class="item"><span class="flag">{c["flag"]}</span>{e(c["name"])}</span>' for c in rc) + '</div></div>'
    pages.append(f"""<section class="page" style="{page_vars(cont)}"><h1 class="sec">Zonas de {e(cont['name'])}</h1><p class="lead">Agrupa los países por zona: los vecinos se parecen, y las diferencias entre ellos son lo que hay que estudiar.</p><div class="regions">{reg_html}</div>{footer('Zonas de ' + e(cont['name']), 3)}</section>""")
    # summary tables
    p = 4
    for i, ch in enumerate(sum_chunks):
        pages.append(summary_rows(ch, cont, p, "Tabla resumen", i == 0)); p += 1
    # toc
    toc = "".join(f'<div><span><span class="flag">{c["flag"]}</span>{e(c["name"])}</span><span class="pg" data-toc="{e(c["id"])}"></span></div>' for i, c in enumerate(items))
    pages.append(f"""<section class="page" style="{page_vars(cont)}"><h1 class="sec">Índice de países</h1><p class="lead">Una página por país, ordenados por zona.</p><div class="toc">{toc}</div>{footer('Índice', p)}</section>"""); p += 1
    # countries (paginadas por JS)
    for c in items:
        pages.append(country_blocks(c, cont))
    # flashcards
    for ch in chunk(items, 60):
        fc = "".join(f'<div class="fc"><span class="flag">{c["flag"]}</span><span class="n">{e(c["name"])}</span></div>' for c in ch)
        pages.append(f"""<section class="page" style="{page_vars(cont)}"><h1 class="sec">Banderas: ponte a prueba</h1><p class="lead">Tapa los nombres y di el país, su dominio y su prefijo. Repite hasta que no falles.</p><div class="flash">{fc}</div>{footer('Banderas de ' + e(cont['name']), p)}</section>"""); p += 1
    title = f"GeoGuessr · {cont['name']}"
    return title, "\n".join(pages)

def build_fundamentos():
    cont = {"name": "Fundamentos", "colors": {"accent": "#97e851", "soft": "rgba(151,232,81,.18)"}, "emoji": "🧭"}
    pages = []
    pages.append(f"""<section class="page cover" style="{page_vars(cont)}">
  <div class="top">
    <span class="kicker">GeoGuessr · Guía de estudio</span>
    <div class="big">Guía de<span class="acc">Fundamentos</span></div>
    <div class="sub">Lo que vale para todo el mundo: el método, las cámaras, las líneas de la carretera, los bolardos, las señales, los alfabetos y las matrículas. Léelo antes que las guías por continente.</div>
    <div class="bigemoji emoji">🧭</div>
    <div class="strip">{''.join(f'<span class="flag">{c["flag"]}</span>' for c in sorted(countries, key=lambda c: (cont_by_id[c["continent"]]["order"], c["name"])))}</div>
  </div>
  <div class="band">
    <div class="meta"><div class="stat"><b>{len(countries)}</b><span>Países en el juego</span></div><div class="stat"><b>{len(continents)}</b><span>Continentes</span></div><div class="stat"><b>{len(fund['sections'])}</b><span>Temas</span></div></div>
    <div class="credit">Basado en la estructura de <b>Plonk It</b> (plonkit.net) y en los metas clásicos de la comunidad de GeoGuessr. Contenido adaptado en español para estudio personal · CC BY-NC-SA 4.0 · Versión diciembre 2026. Guía no oficial, sin relación con GeoGuessr AB.</div>
  </div>
</section>""")
    blocks = []
    for sec in fund["sections"]:
        blocks.append(f'<div class="blk h2 keep"><h2 class="sec"><span class="emoji">{sec["emoji"]}</span> {e(sec["title"])}</h2><p class="lead">{e(sec["intro"])}</p></div>')
        for it in sec["items"]:
            wide = " wide" if len(it["v"]) > 260 else ""
            blocks.append(f'<div class="fitem{wide}" data-grid="fitems"><b>{e(it["k"])}</b>{e(it["v"])}</div>')
    # fotos de la guía de principiantes de Plonk It
    fotos = json.load(open(DATA / "fundamentos_fotos.json")) if (DATA / "fundamentos_fotos.json").exists() else []
    cards = []
    for it in fotos:
        pth = local_img("beginners-guide", it["img"])
        if pth:
            cards.append(f'<div class="pc" data-grid="photos"><div class="ph"><img src="{e(os.path.relpath(pth, HTML_DIR))}"></div><div class="cap"><span class="tag">{e(it["section"])}</span>{e(it["text"])}</div></div>')
    if cards:
        blocks.insert(0, '<div class="blk h2 keep"><h2 class="sec"><span class="emoji">👀</span> Qué mirar en una ronda · en fotos</h2><p class="lead">Las pistas universales, con ejemplos reales de Street View. Después, cada tema en detalle.</p></div>')
        for i, cd in enumerate(cards):
            blocks.insert(1 + i, cd)
    pages.append(f'<div class="csrc" data-country="fundamentos" data-footer="Fundamentos · Fotos: Plonk It (CC BY-NC-SA) · Guía de estudio GeoGuessr" style="{page_vars(cont)}">' + "".join(blocks) + '</div>')
    p = 0
    # driving side page
    left = [c for c in countries if c["drive"].startswith("Izq")]
    left.sort(key=lambda c: (cont_by_id[c["continent"]]["order"], c["name"]))
    lh = ""
    for co in continents:
        cc = [c for c in left if c["continent"] == co["id"]]
        if not cc: continue
        lh += f'<div class="region"><h3>{co["emoji"]} {e(co["name"])}</h3><div class="list">' + "".join(f'<span class="item"><span class="flag">{c["flag"]}</span>{e(c["name"])}</span>' for c in cc) + '</div></div>'
    pages.append(f'<section class="page" style="{page_vars(cont)}"><h1 class="sec">🚗 Países que conducen por la izquierda</h1><p class="lead">Memoriza esta lista: todos los demás países del juego conducen por la derecha. Mira a qué lado van los coches, o en qué lado está el volante.</p><div class="regions">{lh}</div>{footer("Fundamentos · Lado de la carretera", p)}</section>'); p += 1
    # rarezas: lugares con cobertura oficial pero sin mapa propio en GeoGuessr
    rare = json.load(open(DATA / "rarezas.json")) if (DATA / "rarezas.json").exists() else []
    if rare:
        rows = "".join(f'<tr><td class="f">{r["flag"]}</td><td><b>{e(r["name"])}</b></td><td class="mono">{e(r["tld"])}</td><td class="mono">{e(r["phone"])}</td><td>{e(r["drive"])}</td><td class="small">{e(r["coverage"])}</td></tr>' for r in sorted(rare, key=lambda r: r["name"]))
        pages.append(f'<section class="page" style="{page_vars(cont)}"><h1 class="sec">🧊 Rarezas: casi nunca salen</h1><p class="lead">Estos lugares tienen algo de cobertura oficial de Google, pero GeoGuessr no les dedica mapa propio y en el mapa Mundo aparecen rarísimas veces (muchos solo a pie). No merece la pena estudiarlos: reconócelos de vista y sigue.</p><table class="sum rare"><thead><tr><th></th><th>Lugar</th><th>Dominio</th><th>Prefijo</th><th>Conducen</th><th>Cobertura</th></tr></thead><tbody>{rows}</tbody></table>{footer("Fundamentos · Rarezas", p)}</section>'); p += 1
    # master table by continent
    for co in continents:
        items = [c for c in countries if c["continent"] == co["id"]]
        order = {r: i for i, r in enumerate(co["regions"])}
        items.sort(key=lambda c: (order.get(c["region"], 99), c["name"]))
        for i, ch in enumerate(chunk(items, 22)):
            pages.append(summary_rows(ch, {**co, "colors": cont["colors"]}, p, f"Dominios y prefijos · {co['name']}", i == 0)); p += 1
    # all flags page(s)
    allc = sorted(countries, key=lambda c: (cont_by_id[c["continent"]]["order"], c["name"]))
    for ch in chunk(allc, 63):
        fc = "".join(f'<div class="fc"><span class="flag">{c["flag"]}</span><span class="n">{e(c["name"])}</span></div>' for c in ch)
        pages.append(f'<section class="page" style="{page_vars(cont)}"><h1 class="sec">🏁 Todas las banderas del juego</h1><p class="lead">Tapa los nombres y repasa. Ordenadas por continente.</p><div class="flash" style="grid-template-columns:repeat(7,1fr)">{fc}</div>{footer("Fundamentos · Banderas", p)}</section>'); p += 1
    return "GeoGuessr · Fundamentos", "\n".join(pages)

PAGINATE_JS = """<script>
(function(){
  const MM = 96/25.4, PAGE_H = Math.round(272*MM);   // alto útil del contenido
  function mkPage(src){const p=document.createElement('section');p.className='page auto';p.setAttribute('style',src.getAttribute('style')||'');p.dataset.country=src.dataset.country;
    const c=document.createElement('div');c.className='content';p.appendChild(c);
    const f=document.createElement('div');f.className='footer';f.innerHTML='<span>'+src.dataset.footer+'</span><span class="pnum" data-auto="1"></span>';p.appendChild(f);return p;}
  function over(page){const c=page.firstElementChild;return c.scrollHeight>c.clientHeight+1;}
  document.querySelectorAll('.csrc').forEach(src=>{
    const blocks=[...src.children]; let page=mkPage(src); src.parentNode.insertBefore(page,src); let grid=null, gridKind=null;
    const content=()=>page.firstElementChild;
    function newPage(){page=mkPage(src); src.parentNode.insertBefore(page,src); grid=null; gridKind=null;}
    function pending(){ // bloques "keep" (encabezados) al final de la página actual se mueven con el siguiente
      const out=[]; const c=content(); while(c.lastElementChild && c.lastElementChild.classList.contains('keep')){out.unshift(c.lastElementChild); c.removeChild(c.lastElementChild);} return out;}
    for(const b of blocks){
      if(b.dataset.grid){
        if(!grid||gridKind!==b.dataset.grid){grid=document.createElement('div');grid.className='grid '+b.dataset.grid;gridKind=b.dataset.grid;content().appendChild(grid);}
        grid.appendChild(b);
        if(over(page)){grid.removeChild(b); const empty=grid.children.length===0; if(empty) content().removeChild(grid); const keep=pending(); newPage(); keep.forEach(k=>content().appendChild(k)); grid=document.createElement('div');grid.className='grid '+b.dataset.grid;gridKind=b.dataset.grid;content().appendChild(grid);grid.appendChild(b);}
      }else{
        grid=null; gridKind=null; content().appendChild(b);
        if(over(page)){content().removeChild(b); const keep=pending(); newPage(); keep.forEach(k=>content().appendChild(k)); content().appendChild(b);}
      }
    }
    src.remove();
  });
  // rellenar el hueco sobrante de cada página agrandando las fotos
  document.querySelectorAll('.page.auto').forEach(p=>{
    const c=p.firstElementChild; const phs=[...c.querySelectorAll('.grid .pc .ph')]; if(!phs.length) return;
    const rows=[...c.querySelectorAll('.grid')].reduce((a,g)=>a+Math.ceil(g.querySelectorAll('.pc').length/2),0); if(!rows) return;
    const last=c.lastElementChild; if(!last) return; const used=last.getBoundingClientRect().bottom-c.getBoundingClientRect().top; let left=c.clientHeight-used; if(left<3*MM) return;
    let extra=Math.min(left/rows, 26*MM); const base=phs[0].getBoundingClientRect().height;
    phs.forEach(el=>el.style.height=(base+extra)+'px');
    let guard=0; while(over(p)&&guard++<12){extra-=1*MM; phs.forEach(el=>el.style.height=(base+extra)+'px');}
  });
  // numeración y TOC
  let n=0; const first={};
  document.querySelectorAll('.page').forEach(p=>{n++; const el=p.querySelector('.pnum[data-auto]'); if(el) el.textContent=n; if(p.dataset.country&&!(p.dataset.country in first)) first[p.dataset.country]=n;});
  document.querySelectorAll('[data-toc]').forEach(el=>{el.textContent=first[el.dataset.toc]||'';});
  document.body.dataset.paginated='1';
})();
</script>"""
FIT_JS = """<script>
function overflowOf(p){const r=p.getBoundingClientRect();let maxB=0;p.querySelectorAll(':scope > *:not(.footer):not(.blob)').forEach(ch=>{const b=ch.getBoundingClientRect().bottom;if(b>maxB)maxB=b;});const f=p.querySelector('.footer');const footTop=f?f.getBoundingClientRect().top:r.bottom;return maxB-footTop;}
document.fonts.ready.then(()=>{document.querySelectorAll('.page:not(.cover):not(.auto)').forEach(p=>{if(overflowOf(p)>-6){p.classList.add('dense');if(overflowOf(p)>-6){p.classList.add('denser');}}});document.body.dataset.fitted='1';});
</script>"""
CHECK_JS = """<script>
document.fonts.ready.then(()=>{const res=[];document.querySelectorAll('.page.auto').forEach((p,i)=>{const c=p.firstElementChild;if(c.scrollHeight>c.clientHeight+1)res.push('auto:'+p.dataset.country+':'+(c.scrollHeight-c.clientHeight));});document.querySelectorAll('.page:not(.cover):not(.auto)').forEach((p,i)=>{const r=p.getBoundingClientRect();let maxB=0;p.querySelectorAll(':scope > *:not(.footer):not(.blob)').forEach(ch=>{const b=ch.getBoundingClientRect().bottom;if(b>maxB)maxB=b;});const f=p.querySelector('.footer');const footTop=f?f.getBoundingClientRect().top:r.bottom;const over=maxB-footTop;if(over>-6)res.push((i+1)+':'+(p.dataset.country||'page')+':'+Math.round(over));});const d=document.createElement('div');d.id='overflow-report';d.textContent='OVERFLOW['+res.join(',')+']';document.body.appendChild(d);});
</script>"""

def wrap(title, body):
    js = PAGINATE_JS + FIT_JS + (CHECK_JS if "--check" in sys.argv else "")
    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>{e(title)}</title><style>{CSS}</style></head><body>{body}{js}</body></html>"""

def to_pdf(html_path, pdf_path):
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
           "--virtual-time-budget=20000", f"--print-to-pdf={pdf_path}", f"file://{html_path}"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if not Path(pdf_path).exists():
        print(r.stderr[-2000:]); raise SystemExit("PDF failed: " + str(pdf_path))

def main(only=None):
    jobs = []
    t, b = build_fundamentos()
    jobs.append(("00-fundamentos", t, b))
    for i, co in enumerate(continents, 1):
        t, b = build_continent(co)
        jobs.append((f"{i:02d}-{slug(co['name'])}", t, b))
    for name, title, body in jobs:
        if only and only not in name: continue
        hp = HTML_DIR / f"{name}.html"
        hp.write_text(wrap(title, body), encoding="utf-8")
        if "--check" in sys.argv:
            r = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--virtual-time-budget=20000", "--dump-dom", f"file://{hp}"], capture_output=True, text=True)
            m = re.search(r'id="overflow-report">OVERFLOW\[(.*?)\]', r.stdout)
            print("check", name, m.group(1) if m else "NO REPORT"); continue
        if "--html-only" in sys.argv:
            print("html", hp); continue
        pp = PDF_DIR / f"{name}.pdf"
        to_pdf(hp, pp)
        print("pdf", pp, f"{pp.stat().st_size/1024:.0f} KB")

if __name__ == "__main__":
    only = next((a for a in sys.argv[1:] if not a.startswith("--")), None)
    main(only)
