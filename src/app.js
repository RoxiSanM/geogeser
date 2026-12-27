/* GeoGuessr · Guía de estudio — app interactiva. Datos inyectados en window.DATA por build/web.py */
(function () {
  const D = window.DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, html = "") => { const n = document.createElement(tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.innerHTML = html; return n; };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byId = {}; D.countries.forEach(c => byId[c.id] = c);
  const contById = {}; D.continents.forEach(c => contById[c.id] = c);
  const flagsOf = ids => `<div class="flags">${(ids || []).map(id => byId[id] ? `<span title="${esc(byId[id].name)}" data-go="${id}">${byId[id].flag}</span>` : "").join("")}</div>`;

  /* ---------- SVG: dibujos esquemáticos ---------- */
  const SVG = {};
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  SVG.bollard = b => {
    const W = 110, H = 150, bot = 126, cx = 48;
    const preset = { rect: [24, 112, "bevel"], flat: [34, 112, "bevel"], thin: [13, 112, "flat"], taper: [24, 112, "bevel", 3], bevel: [26, 112, "slant"], low: [36, 56, "flat"] }[b.shape] || [24, 112, "bevel"];
    const w = b.w || preset[0], h = b.h || preset[1], top = b.top || preset[2], taper = b.taper != null ? b.taper : (preset[3] || 0);
    const y0 = bot - h, x0 = cx - w / 2, x1 = cx + w / 2;
    const sw = b.side != null ? b.side : (w <= 14 ? 5 : w >= 30 ? 7 : Math.round(w * .45)), sk = 4;
    const bev = { flat: 0, bevel: Math.min(6, w * .25), slant: Math.min(12, w * .5), round: 0, point: 0 }[top] || 0;
    const body = b.body || "#f4f4f4", side = shade(body, .72);
    const uid = "b" + b.id;
    const fl = x0 + taper, fr = x1 - taper;
    let front, sidep, topp;
    if (top === "round") {
      front = `M${fl} ${y0 + w / 2} A${(fr - fl) / 2} ${(fr - fl) / 2} 0 0 1 ${fr} ${y0 + w / 2} L${x1} ${bot} L${x0} ${bot} Z`;
      sidep = `M${fr} ${y0 + w / 2} L${fr + sw} ${y0 + w / 2 - sk} L${x1 + sw} ${bot - sk} L${x1} ${bot} Z`;
      topp = `M${fl} ${y0 + w / 2} A${(fr - fl) / 2} ${(fr - fl) / 2} 0 0 1 ${fr} ${y0 + w / 2} L${fr + sw} ${y0 + w / 2 - sk} A${(fr - fl) / 2} ${(fr - fl) / 2} 0 0 0 ${fl + sw} ${y0 + w / 2 - sk} Z`;
    } else if (top === "point") {
      front = `M${fl} ${y0 + w * .6} L${cx} ${y0} L${fr} ${y0 + w * .6} L${x1} ${bot} L${x0} ${bot} Z`;
      sidep = `M${fr} ${y0 + w * .6} L${fr + sw} ${y0 + w * .6 - sk} L${x1 + sw} ${bot - sk} L${x1} ${bot} Z`;
      topp = `M${cx} ${y0} L${fr} ${y0 + w * .6} L${fr + sw} ${y0 + w * .6 - sk} Z`;
    } else {
      front = `M${fl} ${y0 + bev} L${fr} ${y0} L${x1} ${bot} L${x0} ${bot} Z`;
      sidep = `M${fr} ${y0} L${fr + sw} ${y0 - sk} L${x1 + sw} ${bot - sk} L${x1} ${bot} Z`;
      topp = `M${fl} ${y0 + bev} L${fr} ${y0} L${fr + sw} ${y0 - sk} L${fl + sw} ${y0 + bev - sk} Z`;
    }
    const grad = b.round ? `<linearGradient id="${uid}g" x1="0" x2="1"><stop offset="0" stop-color="${shade(body, .78)}"/><stop offset=".35" stop-color="${body}"/><stop offset=".7" stop-color="${body}"/><stop offset="1" stop-color="${shade(body, .62)}"/></linearGradient>` : `<linearGradient id="${uid}g" x1="0" x2="1"><stop offset="0" stop-color="${body}"/><stop offset=".7" stop-color="${body}"/><stop offset="1" stop-color="${shade(body, .88)}"/></linearGradient>`;
    let s = `<defs>${grad}<clipPath id="${uid}f"><path d="${front}"/></clipPath><clipPath id="${uid}s"><path d="${sidep}"/></clipPath></defs>`;
    s += `<ellipse cx="${cx + 8}" cy="${bot + 4}" rx="${w / 2 + sw + 14}" ry="7" fill="rgba(0,0,0,.35)"/>`;
    s += `<ellipse cx="${cx + 4}" cy="${bot + 2}" rx="${w / 2 + sw + 22}" ry="9" fill="#4e8a3a" opacity=".55"/>` + [...Array(9)].map((_, i) => { const gx = cx - 26 + i * 7, gh = 4 + (i * 5) % 5; return `<path d="M${gx} ${bot + 6} q1 -${gh} 2.5 -${gh + 2}" stroke="#6fb24e" stroke-width="1.2" fill="none" opacity=".8"/>`; }).join("");
    if (!b.round) s += `<path d="${sidep}" fill="${side}"/>`;
    s += `<path d="${front}" fill="url(#${uid}g)"/>`;
    if (!b.round) s += `<path d="${topp}" fill="${b.cap ? shade(b.cap.color, 1.6) : shade(body, .96)}"/>`;
    const band = (y, hh, color, sl = 0) => {
      const yy = y0 + y;
      const fp = sl ? `M${x0 - 1} ${yy + sl} L${x1 + 1} ${yy} L${x1 + 1} ${yy + hh} L${x0 - 1} ${yy + hh + sl} Z` : `M${x0 - 1} ${yy} L${x1 + 1} ${yy} L${x1 + 1} ${yy + hh} L${x0 - 1} ${yy + hh} Z`;
      let o = `<path d="${fp}" fill="${color}" clip-path="url(#${uid}f)"/>`;
      if (!b.round) o += `<path d="M${fr} ${yy} L${fr + sw} ${yy - sk} L${fr + sw} ${yy + hh - sk} L${fr} ${yy + hh} Z" fill="${shade(color, .7)}" clip-path="url(#${uid}s)"/>`;
      return o;
    };
    if (b.cap) s += band(-2, b.cap.h + bev + 2, b.cap.color, b.cap.slant || 0);
    (b.bands || []).forEach(bd => s += band(bd.y, bd.h, bd.color, bd.slant || 0));
    if (b.base) s += band(h - b.base.h, b.base.h + 1, b.base.color);
    (b.refl || []).forEach(r => {
      const rw = r.w || (r.shape === "vrect" ? Math.max(5, w * .3) : Math.max(6, w - 10)), ry = y0 + r.y + bev, rx = cx + (r.dx || 0);
      const hi = `<rect x="${rx - rw / 2 + 1.2}" y="${ry + 1.2}" width="${Math.max(1.5, rw * .25)}" height="${Math.max(1, r.h - 2.4)}" rx=".8" fill="#fff" opacity=".45"/>`;
      if (r.shape === "circle") s += `<circle cx="${rx}" cy="${ry + r.h / 2}" r="${r.h / 2}" fill="${r.color}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><circle cx="${rx - r.h / 6}" cy="${ry + r.h / 3}" r="${r.h / 6}" fill="#fff" opacity=".6"/>`;
      else if (r.shape === "dots") s += [-1, 1].map(k => `<circle cx="${rx + k * (rw / 4 + 1)}" cy="${ry + r.h / 2}" r="${Math.min(r.h, rw / 2) / 2}" fill="${r.color}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>`).join("");
      else if (r.shape === "tri") s += `<path d="M${rx} ${ry} L${rx + rw / 2} ${ry + r.h} L${rx - rw / 2} ${ry + r.h} Z" fill="${r.color}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>`;
      else s += `<rect x="${rx - rw / 2}" y="${ry}" width="${rw}" height="${r.h}" rx="1.2" fill="${r.color}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>${hi}`;
    });
    s += `<path d="${front}" fill="none" stroke="${b.frame || "rgba(0,0,0,.35)"}" stroke-width="${b.frame ? 2 : .8}"/>`;
    if (!b.round) s += `<path d="${sidep}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="110" height="150">${s}</svg>`;
  };
  window.SVG = SVG;
  SVG.pole = p => {
    const W = 120, H = 190, cx = 56, bot = 170;
    const material = p.material || ({ wood: "wood", concrete: "concrete", round: "concrete", holes: "concrete", double: "concrete", aframe: "concrete", steel: "steel" }[p.type] || "concrete");
    let shape = p.shape || ({ wood: "round", round: "round", holes: "taper", double: "hpair", aframe: "aframe", concrete: "taper", steel: "round" }[p.type] || "taper");
    if (p.double && !p.shape) shape = "hpair";
    const color = p.color || (material === "wood" ? "#8b5a2b" : "#bdbdbd");
    const top = p.topY != null ? p.topY : 16;
    const w = p.w || (material === "wood" ? 10 : shape === "round" ? 12 : 14), wt = p.wt != null ? p.wt : (shape === "taper" || material === "wood" ? Math.max(5, w - 4) : w);
    const uid = "p" + p.id;
    const dark = shade(color, .62), light = shade(color, 1.12 > 1 ? 1 : 1);
    let s = `<defs><linearGradient id="${uid}g" x1="0" x2="1"><stop offset="0" stop-color="${shade(color, .82)}"/><stop offset=".3" stop-color="${color}"/><stop offset=".65" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>`;
    s += `<ellipse cx="${cx + 6}" cy="${bot + 3}" rx="26" ry="6" fill="rgba(0,0,0,.35)"/><ellipse cx="${cx + 2}" cy="${bot + 2}" rx="40" ry="8" fill="#4e8a3a" opacity=".55"/>`;
    const trunk = (x, wb, wtop, y0 = top, y1 = bot) => `<path d="M${x - wb / 2} ${y1} L${x - wtop / 2} ${y0} L${x + wtop / 2} ${y0} L${x + wb / 2} ${y1} Z" fill="url(#${uid}g)" stroke="rgba(0,0,0,.3)" stroke-width=".8"/>`;
    const sideFace = (x, wb, wtop, y0 = top, y1 = bot) => `<path d="M${x + wtop / 2} ${y0} L${x + wtop / 2 + 4} ${y0 - 2} L${x + wb / 2 + 4} ${y1 - 2} L${x + wb / 2} ${y1} Z" fill="${dark}"/>`;
    const holesOn = (x, kind, from, step, wb) => {
      let o = "", hw = kind === "slots" ? wb * .45 : kind === "ladder" ? wb * .5 : wb * .38, hh = kind === "square" ? hw : kind === "slots" ? hw * 2.2 : kind === "ladder" ? hw * .9 : hw;
      for (let y = top + from; y < bot - (p.holesTo != null ? p.holesTo : 24); y += step) {
        if (kind === "round") o += `<ellipse cx="${x}" cy="${y}" rx="${hw / 2}" ry="${hw / 2 * .9}" fill="#1a1442" opacity=".85"/>`;
        else o += `<rect x="${x - hw / 2}" y="${y}" width="${hw}" height="${hh}" rx="${kind === "slots" ? 1.5 : .6}" fill="#1a1442" opacity=".85"/>`;
      }
      return o;
    };
    const grain = (x, wb) => material === "wood" ? [-.28, 0, .3].map(k => `<path d="M${x + k * wb} ${bot - 2} Q${x + k * wb + 1} ${(top + bot) / 2} ${x + k * wb * .7} ${top + 4}" stroke="rgba(0,0,0,.18)" stroke-width=".8" fill="none"/>`).join("") : "";
    if (shape === "hpair") {
      s += trunk(cx - 13, w, wt) + trunk(cx + 13, w, wt) + grain(cx - 13, w) + grain(cx + 13, w);
      for (let y = top + 24; y < bot - 10; y += 34) s += `<rect x="${cx - 9}" y="${y}" width="18" height="4" fill="${shade(color, .8)}"/>`;
    } else if (shape === "aframe") {
      s += `<path d="M${cx - 2} ${top + 60} L${cx - 18} ${bot} h7 l11 -72 l11 72 h7 z" fill="url(#${uid}g)" stroke="rgba(0,0,0,.3)" stroke-width=".8"/><rect x="${cx - 9}" y="${bot - 46}" width="18" height="4" fill="${shade(color, .8)}"/>`;
      s += `<path d="M${cx - 5} ${top + 70} L${cx - 4} ${top} L${cx + 4} ${top} L${cx + 5} ${top + 70} Z" fill="#8b5a2b" stroke="rgba(0,0,0,.3)" stroke-width=".8"/>` + [top + 56, top + 66].map(y => `<rect x="${cx - 8}" y="${y}" width="16" height="2.5" fill="#333"/>`).join("");
    } else {
      if (shape !== "round") s += sideFace(cx, w, wt);
      s += trunk(cx, w, wt) + grain(cx, w);
      if (p.holes && p.holes !== "none") s += holesOn(cx, p.holes, p.holesFrom || 36, p.holeStep || 15, w);
    }
    const stripesN = p.stripes === true ? { n: 4, colors: ["#111", "#f4f4f4"], h: 9 } : p.stripes;
    if (stripesN && stripesN.vert) { const bh = stripesN.h || 26, by = bot - (stripesN.y != null ? stripesN.y : 0) - bh; s += `<rect x="${cx - w / 2 - 1}" y="${by}" width="${w + 2}" height="${bh}" fill="${stripesN.colors[0]}"/>` + [...Array(stripesN.n)].map((_, i) => `<rect x="${cx - w / 2 + 0.5 + i * (w / stripesN.n)}" y="${by + 2}" width="${w / stripesN.n * .5}" height="${bh - 4}" fill="${stripesN.colors[1]}"/>`).join(""); }
    else if (stripesN) for (let i = 0; i < stripesN.n; i++) s += `<rect x="${cx - w / 2 - 1}" y="${bot - stripesN.h * (i + 1)}" width="${w + 2}" height="${stripesN.h}" fill="${stripesN.colors[i % stripesN.colors.length]}"/>`;
    if (p.base) s += `<rect x="${cx - w / 2 - 1}" y="${bot - (p.base.h || 26)}" width="${w + 2}" height="${p.base.h || 26}" fill="${p.base.color || p.base}"/>`;
    if (p.plate) { const pl = typeof p.plate === "string" ? { color: p.plate } : p.plate; s += `<rect x="${cx - 7}" y="${top + (pl.y || 62)}" width="14" height="${pl.h || 10}" rx="1" fill="${pl.color}" stroke="rgba(0,0,0,.4)" stroke-width=".6"/>${pl.text ? `<text x="${cx}" y="${top + (pl.y || 62) + (pl.h || 10) * .75}" text-anchor="middle" font-size="5" font-family="Arial" font-weight="700" fill="${pl.fg || "#111"}">${esc(pl.text)}</text>` : ""}`; }
    const insC = p.ins || "#cfd8e6";
    const ins = (x, y, kind = "pin") => kind === "disc" ? `<ellipse cx="${x}" cy="${y - 3}" rx="3" ry="2" fill="${insC}"/><ellipse cx="${x}" cy="${y - 6}" rx="2.2" ry="1.6" fill="${insC}"/>` : `<rect x="${x - 2}" y="${y - 8}" width="4" height="8" rx="1.2" fill="${insC}" stroke="rgba(0,0,0,.3)" stroke-width=".5"/>`;
    const armC = material === "wood" ? "#6b4423" : "#8a8a8a";
    const n = p.insN || 4, span = p.armSpan || 34;
    const spread = k => [...Array(k)].map((_, i) => -span + i * (2 * span) / (k - 1));
    const armAt = (y, k) => `<rect x="${cx - span - 4}" y="${y}" width="${2 * span + 8}" height="4" fill="${armC}" stroke="rgba(0,0,0,.3)" stroke-width=".6"/>` + spread(k).map(dx => ins(cx + dx, y)).join("") + (p.brace ? `<path d="M${cx - span + 6} ${y + 4} L${cx - 3} ${y + 26} M${cx + span - 6} ${y + 4} L${cx + 3} ${y + 26}" stroke="${armC}" stroke-width="2"/>` : "");
    if (p.top === "cross") s += armAt(top + 8, n);
    else if (p.top === "cross2") s += armAt(top + 6, n) + armAt(top + 22, n);
    else if (p.top === "french") s += `<path d="M${cx - span} ${top + 12} l0 -5 M${cx + span} ${top + 12} l0 -5" stroke="#8a8a8a" stroke-width="3"/><rect x="${cx - span}" y="${top + 11}" width="${2 * span}" height="3.5" fill="#8a8a8a" stroke="rgba(0,0,0,.3)" stroke-width=".6"/><path d="M${cx - span + 2} ${top + 14} L${cx} ${top + 34} L${cx + span - 2} ${top + 14}" stroke="#8a8a8a" stroke-width="2.5" fill="none"/>` + [-span + 3, 0, span - 3].map(dx => `<rect x="${cx + dx - 2}" y="${top + (dx ? 15 : 4)}" width="4" height="7" rx="1.2" fill="${insC}" stroke="rgba(0,0,0,.3)" stroke-width=".5"/>`).join("");
    else if (p.top === "frame5") s += `<rect x="${cx - span - 2}" y="${top + 6}" width="${2 * span + 4}" height="3" fill="#777"/><rect x="${cx - span - 2}" y="${top + 16}" width="${2 * span + 4}" height="3" fill="#777"/>` + spread(5).map(dx => `<rect x="${cx + dx - 2}" y="${top + 1}" width="4" height="20" fill="${insC}" stroke="rgba(0,0,0,.3)" stroke-width=".5"/>`).join("");
    else if (p.top === "tri") s += `<path d="M${cx} ${top} l-22 14 h44 z" stroke="#9a9a9a" stroke-width="3" fill="none"/>${ins(cx, top + 2)}${ins(cx - 18, top + 16)}${ins(cx + 18, top + 16)}`;
    else if (p.top === "vertical") s += [...Array(p.insN || 3)].map((_, i) => i * 14).map(dy => `<rect x="${cx + wt / 2}" y="${top + 6 + dy}" width="8" height="3" fill="#8a8a8a"/>${ins(cx + wt / 2 + 8, top + 8 + dy)}`).join("");
    else if (p.top === "bracket") s += `<rect x="${cx - 10}" y="${top + 6}" width="${20}" height="4" fill="${armC}"/>${ins(cx - 8, top + 6)}${ins(cx + 8, top + 6)}`;
    if (p.steps) for (let y = top + 30, k = 0; y < bot - 20; y += 16, k++) s += `<path d="M${cx + (k % 2 ? 1 : -1) * wt / 2} ${y} l${k % 2 ? 7 : -7} 1.5 l0 2.5" stroke="#444" stroke-width="2" fill="none"/>`;
    if (p.transformer) s += `<rect x="${cx + wt / 2 + 2}" y="${top + 34}" width="16" height="22" rx="2" fill="#6e6e6e" stroke="#333" stroke-width=".8"/><rect x="${cx + wt / 2 + 5}" y="${top + 30}" width="3" height="5" fill="#333"/><rect x="${cx + wt / 2 + 12}" y="${top + 30}" width="3" height="5" fill="#333"/>`;
    if (p.lamp) s += `<path d="M${cx + wt / 2} ${top + 20} q14 -6 26 -4" stroke="#777" stroke-width="3" fill="none"/><ellipse cx="${cx + wt / 2 + 27}" cy="${top + 17}" rx="7" ry="3" fill="#aaa" stroke="#555" stroke-width=".8"/>`;
    const wires = p.wires != null ? p.wires : (p.top && p.top !== "none" ? 2 : 1);
    if (wires && shape !== "hpair") for (let i = 0; i < wires; i++) s += `<path d="M0 ${top + 2 + i * 5} Q${cx} ${top + 22 + i * 6} ${W} ${top + 2 + i * 5}" stroke="#555" stroke-width="1.2" fill="none"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="120" height="190">${s}</svg>`;
  };
  SVG.road = r => {
    const W = 220, H = 130;
    let s = `<rect width="${W}" height="${H}" fill="#1a1442"/><path d="M60 ${H} L95 20 L125 20 L160 ${H} z" fill="#555"/>`;
    s += `<path d="M20 ${H} L95 20 H30 z" fill="#3b7a3b" opacity=".6"/><path d="M200 ${H} L125 20 H190 z" fill="#3b7a3b" opacity=".6"/>`;
    const dash = (x1, y1, x2, y2, color, d, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" ${d ? `stroke-dasharray="${d}"` : ""}/>`;
    if (r.edge) {
      s += dash(62, H, 96, 22, r.edge.color, r.edge.dash ? (r.edge.long ? "14 6" : "6 6") : "", 2.5);
      s += dash(158, H, 124, 22, r.edge.color, r.edge.dash ? (r.edge.long ? "14 6" : "6 6") : "", 2.5);
    }
    if (r.center) {
      if (r.center.double) s += dash(108, H, 109.5, 22, r.center.color, "", 2) + dash(112, H, 110.5, 22, r.center.color, "", 2);
      else s += dash(110, H, 110, 22, r.center.color, r.center.dash ? "10 8" : "", 2.5);
      if (r.center.side) s += dash(104, H, 108, 22, r.center.side, "8 6", 2);
    }
    if (!r.center && !r.edge) s += `<text x="110" y="80" text-anchor="middle" fill="#bbb" font-size="12" font-family="Nunito" font-weight="800">sin líneas</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="220" height="130">${s}</svg>`;
  };
  SVG.plate = p => {
    const F = { long: [216, 46], mid: [176, 60], short: [136, 72] }[p.fmt || "long"];
    const [w, h] = F, x0 = (220 - w) / 2, y0 = (90 - h) / 2, x1 = x0 + w, y1 = y0 + h;
    const bw = p.fmt === "short" ? 16 : 22, FF = "Helvetica Neue, Arial, sans-serif";
    const stripes = (x, y, sw, sh, cols, vert) => cols.map((c, i) => vert
      ? `<rect x="${x}" y="${y + sh * i / cols.length}" width="${sw}" height="${sh / cols.length}" fill="${c}"/>`
      : `<rect x="${x + sw * i / cols.length}" y="${y}" width="${sw / cols.length}" height="${sh}" fill="${c}"/>`).join("");
    let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="5" fill="${p.bg}" stroke="#222" stroke-width="2"/>`;
    if (p.half) s += `<clipPath id="ph${p.id}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="5"/></clipPath><rect x="${x0}" y="${y0}" width="${w / 2}" height="${h}" fill="${p.half}" clip-path="url(#ph${p.id})"/><line x1="${x0 + w / 2}" y1="${y0}" x2="${x0 + w / 2}" y2="${y1}" stroke="#222" stroke-width="1" stroke-dasharray="3 2"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="5" fill="none" stroke="#222" stroke-width="2"/><text x="${x0 + w / 4}" y="${y1 - 4}" text-anchor="middle" fill="#111" font-size="5.5" font-family="${FF}" font-weight="700" opacity=".7">DELANTE</text><text x="${x1 - w / 4}" y="${y1 - 4}" text-anchor="middle" fill="#111" font-size="5.5" font-family="${FF}" font-weight="700" opacity=".7">DETRÁS</text>`;
    let tx0 = x0 + 4, tx1 = x1 - 4, ty0 = y0 + 3, ty1 = y1 - (p.half ? 9 : 3);
    if (p.left) {
      const lx = x0 + 2, ly = y0 + 2, lh = h - 4;
      s += Array.isArray(p.left) ? `<clipPath id="pl${p.id}"><rect x="${lx}" y="${ly}" width="${bw}" height="${lh}" rx="4"/></clipPath><g clip-path="url(#pl${p.id})">${stripes(lx, ly, bw, lh, p.left, true)}</g>` : `<rect x="${lx}" y="${ly}" width="${bw}" height="${lh}" rx="4" fill="${p.left}"/>`;
      if (p.stars) s += [...Array(12)].map((_, i) => { const a = i / 12 * Math.PI * 2; return `<circle cx="${lx + bw / 2 + Math.cos(a) * 6}" cy="${ly + 11 + Math.sin(a) * 6}" r="1" fill="#ffd400"/>`; }).join("");
      if (p.flag) s += `<rect x="${lx + bw / 2 - 7}" y="${ly + 5}" width="14" height="10" fill="#fff" stroke="#fff" stroke-width=".5"/>${stripes(lx + bw / 2 - 7, ly + 5, 14, 10, p.flag, true)}`;
      if (p.id === "ua") s += `<text x="${lx + bw / 2}" y="${ly + lh / 2 - 2}" text-anchor="middle" fill="#ffd400" font-size="12" font-family="${FF}" font-weight="700">Ψ</text>`;
      if (p.lab) s += `<text x="${lx + bw / 2}" y="${y1 - 7}" text-anchor="middle" fill="${p.id === "ua" ? "#1b3fa0" : "#fff"}" font-size="${p.lab.length > 2 ? 7 : 9}" font-family="${FF}" font-weight="700">${esc(p.lab)}</text>`;
      tx0 = lx + bw + 3;
    }
    if (p.right) {
      const rx = x1 - 2 - bw, ry = y0 + 2, rh = h - 4;
      s += `<rect x="${rx}" y="${ry}" width="${bw}" height="${rh}" rx="4" fill="${p.right}" stroke="${p.right === "#fff" ? "#222" : "none"}" stroke-width="1"/>`;
      if (p.rflag) s += stripes(rx + 3, y1 - 9, bw - 6, 5, p.rflag, true);
      if (p.rlab) { const [a, b2] = p.rlab.split(" "); s += `<text x="${rx + bw / 2}" y="${ry + (b2 ? 16 : rh / 2 + 4)}" text-anchor="middle" fill="${p.right === "#fff" ? "#111" : p.right === "#ffd400" ? "#111" : "#fff"}" font-size="${b2 ? 12 : 9}" font-family="${FF}" font-weight="700">${esc(a)}</text>${b2 ? `<text x="${rx + bw / 2}" y="${ry + 25}" text-anchor="middle" fill="#111" font-size="6" font-family="${FF}" font-weight="700">${esc(b2)}</text>` : ""}`; }
      tx1 = rx - 3;
    }
    if (p.top) {
      s += Array.isArray(p.top) ? `<clipPath id="pt${p.id}"><rect x="${x0 + 2}" y="${y0 + 2}" width="${w - 4}" height="12" rx="3"/></clipPath><g clip-path="url(#pt${p.id})">${stripes(x0 + 2, y0 + 2, w - 4, 12, p.top, true)}</g>` : `<rect x="${x0 + 2}" y="${y0 + 2}" width="${w - 4}" height="12" rx="3" fill="${p.top}"/>`;
      if (p.tlab) s += `<text x="${220 / 2}" y="${y0 + 11}" text-anchor="middle" fill="${Array.isArray(p.top) ? "#111" : "#fff"}" font-size="7" font-family="${FF}" font-weight="700" letter-spacing="1">${esc(p.tlab)}</text>`;
      ty0 = y0 + 15;
    }
    if (p.ttext) { s += `<text x="${(tx0 + tx1) / 2}" y="${y0 + 11}" text-anchor="middle" fill="${p.fg}" font-size="7" font-family="${FF}" font-weight="700" letter-spacing=".5">${esc(p.ttext)}</text>`; ty0 = y0 + 13; }
    if (p.btext) { s += `<text x="${(tx0 + tx1) / 2}" y="${y1 - 5}" text-anchor="middle" fill="${p.fg}" font-size="5.5" font-family="${FF}" font-weight="700" opacity=".85">${esc(p.btext)}</text>`; ty1 = y1 - 11; }
    if (p.id === "ch") { s += `<rect x="${x0 + 5}" y="${y0 + 15}" width="12" height="14" rx="2" fill="#e02020"/><path d="M${x0 + 11} ${y0 + 18} v8 M${x0 + 7} ${y0 + 22} h8" stroke="#fff" stroke-width="2.4"/><rect x="${x1 - 17}" y="${y0 + 15}" width="12" height="14" rx="2" fill="#1b3fa0"/><rect x="${x1 - 17}" y="${y0 + 15}" width="6" height="14" rx="2" fill="#fff"/>`; tx0 = x0 + 20; tx1 = x1 - 20; }
    const aw = tx1 - tx0, ah = ty1 - ty0, n = Math.max(p.text.length, 4);
    const fs = Math.min(ah * .78, aw / (n * .62), 30);
    s += `<text x="${(tx0 + tx1) / 2}" y="${(ty0 + ty1) / 2 + fs * .36}" text-anchor="middle" fill="${p.fg}" font-size="${fs}" font-family="${FF}" font-weight="700" letter-spacing="${fs > 18 ? 1 : 0}">${esc(p.text)}</text>`;
    return `<svg viewBox="0 0 220 90" width="220" height="90">${s}</svg>`;
  };
  SVG.car = c => {
    const W = 220, H = 110, g = 92;
    let s = `<rect x="0" y="${g}" width="${W}" height="6" fill="#3b3470"/>`;
    const dy = c.low ? 8 : 0;
    if (c.type === "pickup") s += `<path d="M30 ${g - 2} v-30 h60 l12 -22 h40 l6 22 h30 v32 z" fill="${c.color}" stroke="#222" stroke-width="2"/><rect x="34" y="${g - 28}" width="52" height="22" fill="#2a2260" opacity=".5"/>`;
    else s += `<path d="M30 ${g - 2 + dy} v-24 l24 -4 l20 -22 h66 l24 22 l26 4 v24 z" fill="${c.color}" stroke="#222" stroke-width="2"/><path d="M78 ${g - 30 + dy} l16 -18 h48 l18 18 z" fill="#8fb3ff" opacity=".6"/>`;
    s += `<circle cx="62" cy="${g}" r="12" fill="#111"/><circle cx="62" cy="${g}" r="5" fill="#888"/><circle cx="168" cy="${g}" r="12" fill="#111"/><circle cx="168" cy="${g}" r="5" fill="#888"/>`;
    const roof = g - 54 + dy;
    // cámara
    s += `<rect x="112" y="${roof - 30}" width="4" height="30" fill="#777"/><circle cx="114" cy="${roof - 34}" r="9" fill="#333" stroke="#aaa" stroke-width="2"/>`;
    if (c.rack === "bars") s += `<rect x="86" y="${roof - 6}" width="54" height="5" rx="2" fill="#111"/><rect x="90" y="${roof - 10}" width="4" height="10" fill="#111"/><rect x="132" y="${roof - 10}" width="4" height="10" fill="#111"/>`;
    if (c.rack === "tape") s += `<rect x="80" y="${roof - 3}" width="60" height="4" fill="#111"/>`;
    if (c.rack === "rails") s += `<rect x="84" y="${roof - 8}" width="58" height="4" rx="2" fill="#333"/><rect x="88" y="${roof - 8}" width="3" height="8" fill="#333"/><rect x="137" y="${roof - 8}" width="3" height="8" fill="#333"/>`;
    if (c.snorkel) s += `<rect x="24" y="${g - 60}" width="7" height="34" rx="3" fill="#111"/><rect x="22" y="${g - 64}" width="14" height="8" rx="3" fill="#111"/>`;
    if (c.antenna) s += `<line x1="150" y1="${roof}" x2="176" y2="${roof - 42}" stroke="#111" stroke-width="2.5"/>`;
    if (c.mirrors) s += `<rect x="70" y="${g - 36}" width="10" height="7" rx="2" fill="#333"/><rect x="146" y="${g - 36}" width="10" height="7" rx="2" fill="#333"/>`;
    if (c.escort) s += `<path d="M186 ${g - 2} v-14 l6 -2 l6 -10 h20 l2 26 z" fill="#eee" stroke="#222" stroke-width="1.5"/><rect x="198" y="${g - 32}" width="8" height="4" fill="#1b3fa0"/><rect x="206" y="${g - 32}" width="8" height="4" fill="#e02020"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="220" height="110">${s}</svg>`;
  };
  SVG.stop = st => {
    const W = 120, H = 120, cx = 60, cy = 60;
    let shape;
    if (st.shape === "tri") shape = `<path d="M10 20 H110 L60 108 z" fill="${st.bg}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>`;
    else { const pts = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; pts.push(`${cx + 54 * Math.cos(a)},${cy + 54 * Math.sin(a)}`); } shape = `<polygon points="${pts.join(" ")}" fill="${st.bg}" stroke="#fff" stroke-width="4"/>`; }
    const fs = st.text.length > 5 ? 20 : st.text.length > 4 ? 24 : 30;
    return `<svg viewBox="0 0 ${W} ${H}" width="120" height="120">${shape}<text x="${cx}" y="${st.shape === "tri" ? 62 : 70}" text-anchor="middle" fill="${st.fg}" font-size="${fs}" font-family="Nunito, sans-serif" font-weight="900">${esc(st.text)}</text></svg>`;
  };
  SVG.chevron = ch => {
    const W = 200, H = 90;
    const arrow = x => `<path d="M${x} 14 l40 31 l-40 31 h-26 l40 -31 l-40 -31 z" fill="${ch.fg}"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="200" height="90"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="6" fill="${ch.bg}" stroke="#222" stroke-width="2"/>${arrow(40)}${arrow(110)}</svg>`;
  };

  const META_KINDS = [
    ["bollards", "Bolardos", "bollard", "Los postes pequeños del borde de la carretera son casi un DNI del país. Dibujos esquemáticos: fíjate en el color de la cabeza, la forma y el reflectante."],
    ["poles", "Postes", "pole", "Material, forma y remate de los postes de la luz. Los huecos y los travesaños son lo más fácil de ver."],
    ["roadlines", "Líneas", "road", "Color de la línea central y de los bordes. Es uno de los metas más rápidos de aplicar."],
    ["plates", "Matrículas", "plate", "Color de fondo, franjas y formato. En el juego salen desenfocadas, pero el color y la franja se ven."],
    ["cars", "Coches", "car", "Lo que se ve del coche de Google: snorkel, baca, antena, escolta. Mira hacia abajo al empezar la ronda."],
    ["stops", "Señales STOP", "stop", "Forma y texto de la señal de STOP."],
    ["chevrons", "Chevrones", "chevron", "Paneles de curva: color de fondo y de la flecha."]
  ];

  /* ---------- vistas ---------- */
  const main = $("#main");
  const state = { view: "home", cont: "all", q: "" };
  function setView(v, extra = {}) { state.view = v; Object.assign(state, extra); document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.view === v)); render(); window.scrollTo(0, 0); }

  function render() {
    main.innerHTML = "";
    if (state.view === "home") renderHome();
    else if (state.view === "countries") renderCountries();
    else if (state.view === "fund") renderFund();
    else if (state.view === "quiz") renderQuiz();
    else { const k = META_KINDS.find(k => k[0] === state.view); if (k) renderMeta(k); }
  }

  function renderHome() {
    const left = D.countries.filter(c => c.drive.startsWith("Izq")).length;
    main.appendChild(el("div", { class: "hero" }, `
      <div><div class="big title">Aprende a reconocer<span>cada país</span></div>
      <p>Los ${D.countries.length} países y territorios que GeoGuessr trata como lugares del juego, con fotos reales, dibujos de bolardos, postes, líneas y matrículas, y un quiz para repasar.</p>
      <div class="stats"><div class="stat"><b>${D.countries.length}</b><span>países</span></div><div class="stat"><b>${D.continents.length}</b><span>continentes</span></div><div class="stat"><b>${D.photoCount}</b><span>fotos</span></div><div class="stat"><b>${left}</b><span>por la izquierda</span></div></div></div>
      <div class="grid" style="grid-template-columns:1fr 1fr">${["bollards", "plates", "roadlines", "cars"].map(k => { const m = META_KINDS.find(x => x[0] === k); const item = D.metas[k][0]; return `<div class="card btn" data-view="${k}"><div class="svgbox">${SVG[m[2]](item)}</div><h3>${m[1]}</h3><div class="desc">${D.metas[k].length} dibujos</div></div>`; }).join("")}</div>`));
    main.appendChild(el("h2", {}, "Continentes"));
    const g = el("div", { class: "grid" });
    D.continents.forEach(co => {
      const cs = D.countries.filter(c => c.continent === co.id);
      g.appendChild(el("div", { class: "card btn", "data-cont": co.id }, `<div class="ccard"><div class="flag" style="font-size:30px">${co.emoji}</div><div><div class="n">${esc(co.name)}</div><div class="r">${cs.length} países · ${co.regions.length} zonas</div></div></div><div class="flags">${cs.slice(0, 18).map(c => `<span>${c.flag}</span>`).join("")}${cs.length > 18 ? `<span class="muted" style="font-size:12px">+${cs.length - 18}</span>` : ""}</div>`));
    });
    main.appendChild(g);
    main.appendChild(el("h2", {}, "El método en 5 pasos"));
    const f = D.fund.sections[0];
    main.appendChild(el("div", { class: "fund" }, `<div class="items">${f.items.map(it => `<div class="it"><b>${esc(it.k)}</b>${esc(it.v)}</div>`).join("")}</div>`));
  }

  function renderCountries() {
    const bar = el("div", { class: "filters" });
    bar.innerHTML = `<button class="chip ${state.cont === "all" ? "on" : ""}" data-cont="all">Todos</button>` + D.continents.map(co => `<button class="chip ${state.cont === co.id ? "on" : ""}" data-cont="${co.id}">${co.emoji} ${esc(co.name)}</button>`).join("") + `<input class="search" placeholder="Buscar país, dominio (.es), prefijo (+34), capital…" value="${esc(state.q)}">`;
    main.appendChild(bar);
    const q = state.q.trim().toLowerCase();
    let list = D.countries.filter(c => state.cont === "all" || c.continent === state.cont);
    if (q) list = list.filter(c => [c.name, c.name_en, c.tld, c.phone, c.capital, c.region, c.id, ...(c.languages || [])].join(" ").toLowerCase().includes(q));
    const co = contById[state.cont];
    const order = co ? Object.fromEntries(co.regions.map((r, i) => [r, i])) : null;
    list.sort((a, b) => (order ? (order[a.region] ?? 99) - (order[b.region] ?? 99) : contById[a.continent].order - contById[b.continent].order) || a.name.localeCompare(b.name));
    main.appendChild(el("div", { class: "muted", style: "margin:0 0 10px;font-size:13px" }, `${list.length} países`));
    const g = el("div", { class: "grid" });
    list.forEach(c => g.appendChild(el("div", { class: "card btn", "data-go": c.id }, `<div class="ccard"><div class="flag">${c.flag}</div><div><div class="n">${esc(c.name)}</div><div class="r">${esc(c.region)}</div><div class="m"><span class="mono">${esc(c.tld)}</span><span class="mono">${esc(c.phone)}</span><span class="tag ${c.drive.startsWith("Izq") ? "r" : "t"}">${c.drive.startsWith("Izq") ? "IZQ" : "DER"}</span></div></div></div>`)));
    main.appendChild(g);
    bar.querySelector(".search").addEventListener("input", e => { state.q = e.target.value; const v = main.scrollTop; renderCountries2(); });
    function renderCountries2() { const inp = bar.querySelector(".search"); const pos = inp.selectionStart; render(); const i2 = main.querySelector(".search"); i2.focus(); i2.setSelectionRange(pos, pos); }
  }

  function metasFor(id) {
    const out = [];
    META_KINDS.forEach(([key, label, fn]) => D.metas[key].filter(m => m.countries.includes(id)).forEach(m => out.push({ key, label, fn, m })));
    return out;
  }

  function openCountry(id) {
    const c = byId[id]; if (!c) return;
    const co = contById[c.continent];
    const acc = co.colors.accent;
    const photos1 = (c.photos || []).filter(p => p.step === 1), photos2 = (c.photos || []).filter(p => p.step !== 1);
    const ms = metasFor(id);
    const sheet = $("#sheet");
    sheet.style.setProperty("--acc", acc);
    sheet.innerHTML = `<button class="close" title="Cerrar">✕</button>
      <div class="chead"><div class="flag">${c.flag}</div><div><h1>${esc(c.name)}</h1><div class="sub">${esc(c.name_en)} · ${c.id.toUpperCase()} · <span class="tag p">${esc(co.name)}</span> <span class="tag b">${esc(c.region)}</span></div></div></div>
      <div class="cards">
        <div class="c"><div class="k">Dominio web</div><div class="v mono">${esc(c.tld)}</div></div>
        <div class="c"><div class="k">Prefijo telefónico</div><div class="v mono">${esc(c.phone)}</div></div>
        <div class="c"><div class="k">Conducen por la</div><div class="v"><span class="tag ${c.drive.startsWith("Izq") ? "r" : "t"}">${esc(c.drive)}</span></div></div>
        <div class="c"><div class="k">Capital</div><div class="v">${esc(c.capital)}</div></div>
        <div class="c"><div class="k">Idiomas · alfabeto</div><div class="v">${esc((c.languages || []).join(", "))}<div class="muted" style="font-size:12px;font-weight:600">${esc(c.script)}</div></div></div>
        <div class="c"><div class="k">Moneda</div><div class="v">${esc(c.currency)}</div></div>
        <div class="c" style="grid-column:span 2"><div class="k">Matrículas</div><div class="v" style="font-size:13px;font-weight:600">${esc(c.plates)}</div></div>
        <div class="c" style="grid-column:span 2"><div class="k">Cobertura y coche</div><div class="v" style="font-size:13px;font-weight:600">${esc(c.coverage)}</div></div>
      </div>
      ${ms.length ? `<h2>Dibujos</h2><div class="metas">${ms.map(x => `<div class="m"><div class="svgbox">${SVG[x.fn](x.m)}</div><div class="k">${x.label} · ${esc(x.m.name)}</div><div class="d">${esc(x.m.desc)}</div></div>`).join("")}</div>` : ""}
      ${photos1.length ? `<h2>Cómo reconocerlo · en fotos</h2><div class="photos">${photos1.map(p => `<div class="pc"><div class="ph"><img loading="lazy" src="${p.src}" alt=""></div><div class="cap"><span class="tag">${esc(p.tag)}</span>${esc(p.text)}</div></div>`).join("")}</div>` : ""}
      <h2>Resumen de pistas</h2><div class="clues">${(c.clues || []).map(k => `<div class="clue"><span class="tag">${esc(k.k)}</span><span>${esc(k.v)}</span></div>`).join("")}</div>
      ${photos2.length ? `<h2>Zonas · en fotos</h2><div class="photos">${photos2.map(p => `<div class="pc contain"><div class="ph"><img loading="lazy" src="${p.src}" alt=""></div><div class="cap"><span class="tag p">${esc(p.tag)}</span>${esc(p.text)}</div></div>`).join("")}</div>` : ""}
      ${(c.zones || []).length ? `<h2>Zonas del país</h2><div class="zones">${c.zones.map(z => `<div class="zone"><b>${esc(z.name)}</b>${esc(z.text)}</div>`).join("")}</div>` : ""}
      ${(c.tips || []).length ? `<h2>Trucos rápidos</h2><div class="tips">${c.tips.map(t => `<div>${esc(t)}</div>`).join("")}</div>` : ""}
      <p class="muted" style="margin-top:20px;font-size:12px">Guía completa: <a href="${esc(c.plonkit)}" target="_blank" rel="noopener">${esc(c.plonkit.replace("https://www.", ""))}</a> · Fotos: Plonk It (CC BY-NC-SA)</p>`;
    $("#detail").classList.add("open");
    document.body.style.overflow = "hidden";
    location.hash = "c/" + id;
  }
  function closeCountry() { $("#detail").classList.remove("open"); document.body.style.overflow = ""; if (location.hash.startsWith("#c/")) history.replaceState(null, "", "#" + state.view); }

  function renderMeta([key, label, fn, intro]) {
    main.appendChild(el("div", { class: "hero" }, `<div><h1>${label}</h1><p>${esc(intro)}</p></div>`));
    const bar = el("div", { class: "filters" }, `<input class="search" placeholder="Filtrar por país…" value="${esc(state.q)}">`);
    main.appendChild(bar);
    const q = state.q.trim().toLowerCase();
    let items = D.metas[key];
    if (q) items = items.filter(m => m.name.toLowerCase().includes(q) || m.countries.some(id => byId[id] && (byId[id].name.toLowerCase().includes(q) || id === q)));
    const g = el("div", { class: "grid wide" });
    const twin = ["bollard", "plate"].includes(fn);
    items.forEach(m => g.appendChild(el("div", { class: "card meta-card" }, `<div class="svgbox${twin ? " twin" : ""}">${twin ? `<div class="v"><div class="sv">${SVG[fn](m)}</div><span>Dibujo</span></div><div class="v map ${fn}"><div class="sv">${SVG[fn](m)}</div><span>${fn === "plate" ? "En el mapa (Google la difumina)" : "En el mapa, de lejos"}</span></div>` : SVG[fn](m)}</div><h3>${esc(m.name)}</h3><div class="desc">${esc(m.desc)}</div>${flagsOf(m.countries)}${m.back ? `<div class="muted" style="font-size:12px;margin-top:6px">Por detrás: ${esc(m.back)}</div>` : ""}`)));
    main.appendChild(g);
    bar.querySelector(".search").addEventListener("input", e => { state.q = e.target.value; const pos = e.target.selectionStart; render(); const i2 = main.querySelector(".search"); i2.focus(); i2.setSelectionRange(pos, pos); });
  }

  function renderFund() {
    main.appendChild(el("div", { class: "hero" }, `<div><h1>Fundamentos</h1><p>Lo que vale para todos los países: el método, cámaras, coche, líneas, bolardos, señales, alfabetos, matrículas y dominios.</p></div>`));
    const left = D.countries.filter(c => c.drive.startsWith("Izq")).sort((a, b) => contById[a.continent].order - contById[b.continent].order);
    const wrap = el("div", { class: "fund" });
    if (D.fundPhotos.length) wrap.innerHTML += `<div class="sec"><h2>Qué mirar en una ronda · en fotos</h2><div class="photos">${D.fundPhotos.map(p => `<div class="pc"><div class="ph"><img loading="lazy" src="${p.src}" alt=""></div><div class="cap"><span class="tag">${esc(p.section)}</span>${esc(p.text)}</div></div>`).join("")}</div></div>`;
    wrap.innerHTML += `<div class="sec"><h2>Países que conducen por la izquierda</h2><p class="desc">Memoriza esta lista: todos los demás países del juego conducen por la derecha.</p><div class="left-list">${left.map(c => `<span data-go="${c.id}" style="cursor:pointer">${c.flag} ${esc(c.name)}</span>`).join("")}</div></div>`;
    D.fund.sections.forEach(s => wrap.innerHTML += `<div class="sec"><h2>${s.emoji} ${esc(s.title)}</h2><p class="desc">${esc(s.intro)}</p><div class="items">${s.items.map(it => `<div class="it"><b>${esc(it.k)}</b>${esc(it.v)}</div>`).join("")}</div></div>`);
    main.appendChild(wrap);
  }

  /* ---------- quiz ---------- */
  const QMODES = [
    ["flag", "Bandera → país"], ["tld", "Dominio → país"], ["phone", "Prefijo → país"], ["capital", "Capital → país"],
    ["bollards", "Bolardo → país"], ["plates", "Matrícula → país"], ["cars", "Coche → país"], ["chevrons", "Chevrón → país"]
  ];
  const quiz = { mode: "flag", ok: 0, n: 0, streak: 0, best: +(localStorage.getItem("gg_best") || 0), cur: null };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  function makeQ() {
    const m = quiz.mode;
    let answer, prompt, pool;
    if (["flag", "tld", "phone", "capital"].includes(m)) {
      pool = D.countries.filter(c => m !== "tld" || c.tld.startsWith("."));
      answer = rnd(pool);
      prompt = m === "flag" ? `<div class="q">${answer.flag}</div>` : `<div class="q txt">${esc(answer[m])}</div>`;
      const opts = new Set([answer.id]);
      const same = pool.filter(c => c.continent === answer.continent && c.id !== answer.id);
      while (opts.size < 4) opts.add(rnd(same.length >= 3 ? same : pool).id);
      quiz.cur = { prompt, answer: answer.id, opts: [...opts].sort(() => Math.random() - .5).map(id => ({ id, label: m === "flag" ? byId[id].name : `${byId[id].flag} ${byId[id].name}` })) };
    } else {
      const kind = META_KINDS.find(k => k[0] === m);
      pool = D.metas[m].filter(x => x.countries.length);
      const item = rnd(pool);
      const ansId = rnd(item.countries.filter(id => byId[id]));
      const opts = new Set([ansId]);
      const others = D.countries.filter(c => !item.countries.includes(c.id));
      while (opts.size < 4) opts.add(rnd(others).id);
      quiz.cur = { prompt: `<div class="q svg">${SVG[kind[2]](item)}</div>`, answer: ansId, accept: item.countries, opts: [...opts].sort(() => Math.random() - .5).map(id => ({ id, label: `${byId[id].flag} ${byId[id].name}` })), after: `${esc(item.name)}: ${esc(item.desc)}` };
    }
  }
  function renderQuiz() {
    if (!quiz.cur) makeQ();
    const w = el("div", { class: "quiz" });
    w.innerHTML = `<div class="hero" style="margin-bottom:10px"><div><h1>Quiz</h1><p>Cuatro opciones. Un fallo rompe la racha.</p></div></div>
      <div class="modes">${QMODES.map(([k, l]) => `<button class="chip ${quiz.mode === k ? "on" : ""}" data-mode="${k}">${l}</button>`).join("")}</div>
      <div class="qcard">${quiz.cur.prompt}<div class="opts">${quiz.cur.opts.map(o => `<button class="opt" data-ans="${o.id}">${o.label}</button>`).join("")}</div><div class="after muted" style="margin-top:12px;font-size:13px;min-height:20px"></div><button class="next" style="display:none">Siguiente →</button></div>
      <div class="score"><span>Aciertos <b>${quiz.ok}</b> / ${quiz.n}</span><span>Racha <b>${quiz.streak}</b></span><span>Mejor racha <b>${quiz.best}</b></span></div>`;
    main.appendChild(w);
    w.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
      if (w.dataset.done) return; w.dataset.done = "1";
      const id = b.dataset.ans; const acc = quiz.cur.accept || [quiz.cur.answer];
      const good = acc.includes(id);
      quiz.n++; if (good) { quiz.ok++; quiz.streak++; if (quiz.streak > quiz.best) { quiz.best = quiz.streak; localStorage.setItem("gg_best", quiz.best); } } else quiz.streak = 0;
      w.querySelectorAll(".opt").forEach(o => { if (acc.includes(o.dataset.ans)) o.classList.add("ok"); else if (o === b) o.classList.add("bad"); o.disabled = true; });
      w.querySelector(".after").innerHTML = (good ? "✔ ¡Bien! " : "✘ Era " + esc(byId[quiz.cur.answer].name) + ". ") + (quiz.cur.after || "");
      w.querySelector(".next").style.display = "inline-block";
      w.querySelector(".score").innerHTML = `<span>Aciertos <b>${quiz.ok}</b> / ${quiz.n}</span><span>Racha <b>${quiz.streak}</b></span><span>Mejor racha <b>${quiz.best}</b></span>`;
    }));
    w.querySelector(".next").addEventListener("click", () => { makeQ(); render(); });
    w.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => { quiz.mode = b.dataset.mode; makeQ(); render(); }));
  }

  /* ---------- eventos ---------- */
  document.addEventListener("click", e => {
    const go = e.target.closest("[data-go]"); if (go) { openCountry(go.dataset.go); return; }
    const v = e.target.closest("[data-view]"); if (v && v.dataset.view) { state.q = ""; setView(v.dataset.view); return; }
    const ct = e.target.closest("[data-cont]"); if (ct) { state.cont = ct.dataset.cont; if (state.view !== "countries") setView("countries"); else render(); return; }
    if (e.target.closest(".close") || e.target.id === "detail") closeCountry();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeCountry(); });
  $("#nav").innerHTML = [["home", "Inicio"], ["countries", "Países"], ["fund", "Fundamentos"], ...META_KINDS.map(k => [k[0], k[1]]), ["quiz", "Quiz"]].map(([v, l]) => `<button data-view="${v}">${l}</button>`).join("");
  const h = location.hash.slice(1);
  if (h.startsWith("c/")) { setView("countries"); openCountry(h.slice(2)); }
  else setView(["countries", "fund", "quiz", ...META_KINDS.map(k => k[0])].includes(h) ? h : "home");
})();
