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
    const spec = { rect: [24, 112], flat: [34, 112], thin: [13, 112], taper: [24, 112], bevel: [26, 112], low: [36, 56] }[b.shape] || [24, 112];
    const w = spec[0], h = spec[1], y0 = bot - h, x0 = cx - w / 2, x1 = cx + w / 2;
    const sw = b.shape === "flat" ? 7 : b.shape === "thin" ? 6 : Math.round(w * .45), sk = 4; // side-face width, skew up
    const tTop = b.shape === "taper" ? 3 : 0;  // taper: narrower top
    const bev = b.shape === "bevel" || b.shape === "taper" ? 9 : b.shape === "low" ? 0 : 5; // bevel height on front face
    const body = b.body, side = shade(body, .72), topc = shade(body, 1.08 > 1 && body === "#f4f4f4" ? 1 : .9);
    const uid = "b" + b.id;
    // front face polygon: top edge slanted (bevel), taper narrows top
    const fl = x0 + tTop, fr = x1 - tTop;
    const front = `M${fl} ${y0 + bev} L${fr} ${y0} L${x1} ${bot} L${x0} ${bot} Z`;
    const sidep = `M${fr} ${y0} L${fr + sw} ${y0 - sk} L${x1 + sw} ${bot - sk} L${x1} ${bot} Z`;
    const topp = `M${fl} ${y0 + bev} L${fr} ${y0} L${fr + sw} ${y0 - sk} L${fl + sw} ${y0 + bev - sk} Z`;
    let s = `<defs><linearGradient id="${uid}g" x1="0" x2="1"><stop offset="0" stop-color="${body}"/><stop offset=".7" stop-color="${body}"/><stop offset="1" stop-color="${shade(body, .88)}"/></linearGradient><clipPath id="${uid}f"><path d="${front}"/></clipPath><clipPath id="${uid}s"><path d="${sidep}"/></clipPath></defs>`;
    s += `<ellipse cx="${cx + 8}" cy="${bot + 4}" rx="${w / 2 + sw + 14}" ry="7" fill="rgba(0,0,0,.35)"/>`;
    s += `<ellipse cx="${cx + 4}" cy="${bot + 2}" rx="${w / 2 + sw + 22}" ry="9" fill="#4e8a3a" opacity=".55"/>` + [...Array(9)].map((_, i) => { const gx = cx - 26 + i * 7, gh = 4 + (i * 5) % 5; return `<path d="M${gx} ${bot + 6} q1 -${gh} 2.5 -${gh + 2}" stroke="#6fb24e" stroke-width="1.2" fill="none" opacity=".8"/>`; }).join("");
    s += `<path d="${sidep}" fill="${side}"/><path d="${front}" fill="url(#${uid}g)"/><path d="${topp}" fill="${b.cap ? shade(b.cap.color, 1.6) : shade(body, .96)}"/>`;
    const band = (y, hh, color) => `<rect x="${x0 - 1}" y="${y0 + y}" width="${w + 2}" height="${hh}" fill="${color}" clip-path="url(#${uid}f)"/><path d="M${fr} ${y0 + y} L${fr + sw} ${y0 + y - sk} L${fr + sw} ${y0 + y + hh - sk} L${fr} ${y0 + y + hh} Z" fill="${shade(color, .7)}" clip-path="url(#${uid}s)"/>`;
    if (b.cap) s += band(-2, b.cap.h + bev + 2, b.cap.color);
    (b.bands || []).forEach(bd => s += band(bd.y, bd.h, bd.color));
    (b.refl || []).forEach(r => {
      const rw = r.w || Math.max(6, w - 10), ry = y0 + r.y + bev;
      if (r.shape === "circle") s += `<circle cx="${cx}" cy="${ry + r.h / 2}" r="${r.h / 2}" fill="${r.color}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><circle cx="${cx - r.h / 6}" cy="${ry + r.h / 3}" r="${r.h / 6}" fill="#fff" opacity=".6"/>`;
      else s += `<rect x="${cx - rw / 2}" y="${ry}" width="${rw}" height="${r.h}" rx="1.2" fill="${r.color}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><rect x="${cx - rw / 2 + 1.2}" y="${ry + 1.2}" width="${Math.max(1.5, rw * .25)}" height="${r.h - 2.4}" rx=".8" fill="#fff" opacity=".45"/>`;
    });
    s += `<path d="${front}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/><path d="${sidep}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="110" height="150">${s}</svg>`;
  };
  SVG.pole = p => {
    const W = 110, H = 170, cx = 55, top = 18, bot = 160;
    let s = `<rect x="6" y="${bot}" width="98" height="6" rx="2" fill="#3b3470"/>`;
    const w = p.type === "wood" ? 9 : p.type === "round" ? 12 : 13;
    const holes = (x, kind) => {
      let o = "";
      for (let y = top + 24; y < bot - 20; y += 16) {
        if (kind === "square") o += `<rect x="${x - 3}" y="${y}" width="6" height="7" fill="#2a2260"/>`;
        else if (kind === "round") o += `<circle cx="${x}" cy="${y + 3}" r="3" fill="#2a2260"/>`;
        else o += `<rect x="${x - 4}" y="${y}" width="8" height="9" fill="#2a2260"/>`;
      }
      return o;
    };
    if (p.type === "double") {
      s += `<rect x="${cx - 16}" y="${top}" width="9" height="${bot - top}" fill="${p.color}"/><rect x="${cx + 7}" y="${top}" width="9" height="${bot - top}" fill="${p.color}"/>`;
      for (let y = top + 20; y < bot; y += 28) s += `<rect x="${cx - 8}" y="${y}" width="16" height="4" fill="${p.color}"/>`;
    } else if (p.type === "aframe") {
      s += `<path d="M${cx - 2} ${top + 50} L${cx - 18} ${bot} h8 l12 -70 l12 70 h8 z" fill="${p.color}"/><rect x="${cx - 4}" y="${top}" width="8" height="70" fill="#8b5a2b"/>`;
    } else {
      const shape = p.taper ? `<path d="M${cx - w / 2 + 2} ${top} h${w - 4} l3 ${bot - top} h-${w + 2} z" fill="${p.color}"/>` : `<rect x="${cx - w / 2}" y="${top}" width="${w}" height="${bot - top}" fill="${p.color}"/>`;
      s += shape;
      if (p.type === "round") s += `<rect x="${cx - w / 2}" y="${top}" width="4" height="${bot - top}" fill="rgba(255,255,255,.25)"/>`;
      if (p.type === "holes") s += holes(cx, p.holes);
      if (p.double) s += `<rect x="${cx + 20}" y="${top}" width="${w}" height="${bot - top}" fill="${p.color}"/><rect x="${cx}" y="${top + 30}" width="24" height="5" fill="${p.color}"/>`;
    }
    if (p.base) s += `<rect x="${cx - w / 2 - 1}" y="${bot - 26}" width="${w + 2}" height="26" fill="${p.base}"/>`;
    if (p.stripes) for (let y = bot - 40; y < bot; y += 10) s += `<rect x="${cx - w / 2 - 1}" y="${y}" width="${w + 2}" height="5" fill="#111"/>`;
    if (p.plate) s += `<rect x="${cx - 7}" y="${top + 60}" width="14" height="10" rx="1" fill="${p.plate}"/>`;
    const ins = (x, y) => `<rect x="${x - 2}" y="${y - 7}" width="4" height="7" rx="1" fill="#cfd8e6"/>`;
    if (p.top === "cross") s += `<rect x="${cx - 32}" y="${top + 8}" width="64" height="4" fill="${p.type === "wood" ? "#6b4423" : "#9a9a9a"}"/>${ins(cx - 26, top + 8)}${ins(cx - 9, top + 8)}${ins(cx + 9, top + 8)}${ins(cx + 26, top + 8)}`;
    else if (p.top === "french") s += `<path d="M${cx - 34} ${top + 14} Q${cx} ${top + 2} ${cx + 34} ${top + 14}" stroke="#9a9a9a" stroke-width="4" fill="none"/>` + [-28, -10, 10, 28].map(dx => `<path d="M${cx + dx} ${top + 8 - 6 + (Math.abs(dx) / 34) * 5} l5 5 l-5 5 l-5 -5 z" fill="#cfd8e6"/>`).join("");
    else if (p.top === "frame5") s += `<rect x="${cx - 36}" y="${top + 6}" width="72" height="3" fill="#777"/><rect x="${cx - 36}" y="${top + 16}" width="72" height="3" fill="#777"/>` + [-30, -15, 0, 15, 30].map(dx => `<rect x="${cx + dx - 2}" y="${top + 1}" width="4" height="20" fill="#cfd8e6"/>`).join("");
    else if (p.top === "tri") s += `<path d="M${cx} ${top} l-22 14 h44 z" stroke="#9a9a9a" stroke-width="3" fill="none"/>${ins(cx, top + 2)}${ins(cx - 18, top + 16)}${ins(cx + 18, top + 16)}`;
    if (p.top !== "none" && p.type !== "double") s += `<path d="M0 ${top + 2} Q${cx} ${top + 26} ${W} ${top + 2}" stroke="#555" stroke-width="1.5" fill="none"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="110" height="170">${s}</svg>`;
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
