/* Al tegning. Verden er set oppefra og lidt skråt, så man kan se, hvem der er hvem. */
const DRAW = (() => {
  const { C, PADS, SHOP, TAU } = SIM; const INK = '#1d2c49';
  let cv, g, W = 0, H = 0, Z = 1, D = 1, light, lg, spr = {}, cam = { x: 0, y: 0, shake: 0 }, T = 0;
  const P = [], floats = [], prints = [], corpses = []; let ground, landTop, floes = [], deco = [], snow = [];
  const rr = (a, b) => a + Math.random() * (b - a);
  const seeded = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 1831565813 | 0, (s >>> 0) / 4294967296));

  function init(canvas) {
    cv = canvas; g = cv.getContext('2d', { alpha: false }); light = document.createElement('canvas'); lg = light.getContext('2d');
    const R = seeded(77), pts = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r = C.LAND + 26 + Math.sin(a * 5) * 14 + (R() - .5) * 34; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    landTop = new Path2D(); pts.forEach((p, i) => { const n = pts[(i + 1) % 60], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2; if (!i) { const l = pts[59]; landTop.moveTo((p[0] + l[0]) / 2, (p[1] + l[1]) / 2); } landTop.quadraticCurveTo(p[0], p[1], mx, my); }); landTop.closePath();
    for (let i = 0; i < 70; i++) { const a = R() * TAU, r = C.LAND + 95 + R() * 520, n = 5 + (R() * 3 | 0), s = 18 + R() * 46, q = []; for (let k = 0; k < n; k++) { const b = k / n * TAU; q.push([Math.cos(b) * s * (.75 + R() * .4), Math.sin(b) * s * .62 * (.75 + R() * .4)]); } floes.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, q, p: R() * 6 }); }
    for (let i = 0; i < 150; i++) { const a = R() * TAU, r = 90 + Math.sqrt(R()) * (C.LAND - 130); const k = r < 330 ? 1 : R() < .16 ? 0 : R() < .5 ? 1 : 2; deco.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, k, s: .7 + R() * .8, f: R() < .5 ? 1 : -1 }); }
    const t = document.createElement('canvas'); t.width = t.height = 512; const q = t.getContext('2d'); q.fillStyle = '#e9f3fb'; q.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) { const x = R() * 512, y = R() * 512, r = 26 + R() * 70, c = R() < .5 ? '255,255,255' : '206,224,241'; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const G = q.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); G.addColorStop(0, `rgba(${c},.55)`); G.addColorStop(1, `rgba(${c},0)`); q.fillStyle = G; q.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
    for (let i = 0; i < 150; i++) { q.fillStyle = R() < .5 ? 'rgba(255,255,255,.95)' : 'rgba(168,198,226,.6)'; q.beginPath(); q.arc(R() * 512, R() * 512, .8 + R() * 1.3, 0, TAU); q.fill(); }
    ground = t; for (let i = 0; i < 260; i++) snow.push({ x: Math.random(), y: Math.random(), z: .4 + Math.random() * .9, p: Math.random() * 6 }); resize();
  }
  let Q = 1; const easier = () => { if (Q > .5) { Q -= .17; resize(); } };   // langsom tablet: færre punkter på skærmen
  function resize() {
    W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2) * Q; while (W * H * D * D > 3.4e6 && D > 1) D -= .1;
    Z = Math.max(.6, Math.min(1.45, Math.sqrt(W * H) / 800)); cv.width = W * D | 0; cv.height = H * D | 0; light.width = Math.ceil(W / 6); light.height = Math.ceil(H / 6); build();
  }
  /* ---------- faste billeder tegnes én gang ---------- */
  function sprite(name, w, h, ax, ay, fn) { const s = Z * D, c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const q = c.getContext('2d'); q.scale(s, s); q.translate(ax, ay); q.lineJoin = q.lineCap = 'round'; fn(q); spr[name] = { c, w, h, ax, ay }; }
  const put = (n, x, y, s = 1, rot = 0, a = 1, f = 1) => { const S = spr[n]; if (rot || s !== 1 || a !== 1 || f !== 1) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(s * f, s); g.drawImage(S.c, -S.ax, -S.ay, S.w, S.h); g.restore(); } else g.drawImage(S.c, x - S.ax, y - S.ay, S.w, S.h); };
  const fs = (q, f, s = INK, w = 2.4) => { if (f) { q.fillStyle = f; q.fill(); } if (s) { q.strokeStyle = s; q.lineWidth = w; q.stroke(); } };
  const rbox = (q, x, y, w, h, r) => { q.beginPath(); q.roundRect(x, y, w, h, r); };
  const poly = (q, p, close = true) => { q.beginPath(); p.forEach((a, i) => i ? q.lineTo(a[0], a[1]) : q.moveTo(a[0], a[1])); if (close) q.closePath(); };

  function build() {
    const V = [[4, 128, 37], [4, 108, 40], [5, 146, 36], [3, 96, 38]], GR = [['#1f6a68', '#154b52'], ['#2a7566', '#195148'], ['#1b5c66', '#123f4d'], ['#33806c', '#1e5a4e']];
    V.forEach(([n, h, w], v) => sprite('tree' + v, 100, h + 30, 50, h + 16, q => {
      rbox(q, -6, -18, 12, 20, 3); fs(q, '#7b4e33'); const st = (h - 14) / (n + .55);
      for (let i = 0; i < n; i++) {
        const y0 = -13 - i * st, hw = w * (1 - i / (n + .9)), top = y0 - st * 1.6; const k = 5;
        q.beginPath(); q.moveTo(0, top); q.quadraticCurveTo(hw * .42, y0 - st * .55, hw, y0 - 3); for (let j = 0; j < k; j++) { const x1 = hw - (j + 1) * 2 * hw / k, xm = hw - (j + .5) * 2 * hw / k; q.quadraticCurveTo(xm, y0 + 9, x1, y0 - 3 + (j === k - 1 ? 0 : 2)); } q.quadraticCurveTo(-hw * .42, y0 - st * .55, 0, top); q.closePath();
        const G = q.createLinearGradient(-hw, 0, hw, 0); G.addColorStop(0, GR[v][1]); G.addColorStop(.75, GR[v][0]); fs(q, G, INK, 2.2);
        const sh = hw * .74, sy = y0 - st * .38; q.beginPath(); q.moveTo(0, top + 1); q.quadraticCurveTo(sh * .45, y0 - st * .7, sh, sy); q.quadraticCurveTo(sh * .72, sy + 9, sh * .4, sy - 1); q.quadraticCurveTo(sh * .1, sy + 12, -sh * .22, sy); q.quadraticCurveTo(-sh * .6, sy + 10, -sh, sy + 1); q.quadraticCurveTo(-sh * .45, y0 - st * .7, 0, top + 1); q.closePath();
        const s2 = q.createLinearGradient(-sh, 0, sh, 0); s2.addColorStop(0, '#bcd5ec'); s2.addColorStop(.55, '#ffffff'); fs(q, s2, null);
      }
    }));
    sprite('stump', 40, 30, 20, 20, q => { q.beginPath(); q.ellipse(0, 2, 14, 7, 0, 0, TAU); fs(q, '#7b4e33'); q.beginPath(); q.ellipse(0, -4, 11, 5.5, 0, 0, TAU); fs(q, '#e2b27f', INK, 1.8); q.beginPath(); q.ellipse(0, -4, 5.5, 2.6, 0, 0, TAU); fs(q, null, '#a9713f', 1.3); });
    sprite('sapling', 30, 34, 15, 30, q => { poly(q, [[0, -26], [9, -2], [-9, -2]]); fs(q, '#2a7566', INK, 2); poly(q, [[0, -26], [5, -13], [-5, -12]]); fs(q, '#fff', null); });
    sprite('d0', 90, 50, 45, 25, q => { q.beginPath(); q.ellipse(0, 0, 40, 19, 0, 0, TAU); fs(q, '#9fd0ec', '#7eb3d8', 2.5); q.beginPath(); q.moveTo(-24, -4); q.lineTo(-6, 3); q.lineTo(2, -4); q.moveTo(-6, 3); q.lineTo(-2, 11); q.moveTo(10, 4); q.lineTo(24, -2); fs(q, null, 'rgba(255,255,255,.9)', 2); });
    sprite('d1', 70, 26, 35, 16, q => { q.beginPath(); q.moveTo(-28, 4); q.quadraticCurveTo(-10, -13, 10, -4); q.quadraticCurveTo(22, 0, 28, 5); fs(q, null, '#c3daee', 3); q.beginPath(); q.moveTo(-26, 2); q.quadraticCurveTo(-10, -16, 10, -7); fs(q, null, '#fff', 3); });
    sprite('d2', 60, 46, 30, 32, q => { q.beginPath(); q.ellipse(3, 6, 25, 7, 0, 0, TAU); q.fillStyle = 'rgba(80,120,170,.25)'; q.fill(); poly(q, [[-22, 4], [-17, -12], [-3, -20], [12, -16], [22, 2], [10, 8], [-12, 8]]); fs(q, '#8495ad'); poly(q, [[-17, -12], [-3, -20], [12, -16], [15, -9], [6, -11], [-1, -7], [-9, -11]]); fs(q, '#fff', null); });
    sprite('pad', 80, 56, 40, 28, q => { q.beginPath(); q.ellipse(0, 0, 32, 20, 0, 0, TAU); fs(q, '#c9d6e2', '#8fa5bd', 3); q.setLineDash([8, 7]); q.beginPath(); q.ellipse(0, 0, 23, 13.5, 0, 0, TAU); fs(q, null, '#6f89a8', 2.6); q.setLineDash([]); });
    // ildkant af basalt under ovnen
    sprite('plate', 260, 180, 130, 90, q => { const R = seeded(5), o = [], n = 18; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1 + (R() - .5) * .22; o.push([Math.cos(a) * 112 * r, Math.sin(a) * 72 * r]); } poly(q, o); fs(q, '#4a4152', INK, 3); q.save(); q.clip(); for (let i = 0; i < 16; i++) { q.beginPath(); q.ellipse(R() * 200 - 100, R() * 130 - 65, 10 + R() * 16, 6 + R() * 9, 0, 0, TAU); q.fillStyle = R() < .5 ? '#574c60' : '#3c3446'; q.fill(); } q.restore(); });
    sprite('cracks', 260, 180, 130, 90, q => { const c = [[[-40, 10], [-62, 18], [-74, 10], [-96, 18]], [[-30, 30], [-44, 44], [-40, 56]], [[40, 14], [60, 22], [70, 38], [90, 34]], [[62, 22], [82, 8]], [[20, 34], [26, 48], [16, 60]], [[-46, -16], [-70, -26], [-84, -20]], [[46, -14], [72, -28]]]; for (const [col, w] of [['rgba(255,90,20,.35)', 11], ['#ff6a1f', 5], ['#ffd36b', 2]]) c.forEach(p => { poly(q, p, false); fs(q, null, col, w); }); });
    sprite('oven', 170, 170, 85, 140, q => {
      q.beginPath(); q.moveTo(-58, 6); q.bezierCurveTo(-66, -44, -50, -84, -24, -98); q.lineTo(24, -98); q.bezierCurveTo(50, -84, 66, -44, 58, 6); q.quadraticCurveTo(0, 26, -58, 6); q.closePath(); const G = q.createLinearGradient(-60, 0, 60, 0); G.addColorStop(0, '#4b4356'); G.addColorStop(.6, '#75697f'); G.addColorStop(1, '#5a4f66'); fs(q, G, INK, 3.4);
      q.save(); q.clip(); q.strokeStyle = 'rgba(29,34,60,.55)'; q.lineWidth = 2.6;[[-60, -18, -36, -26, -30, -4], [-30, -4, -44, 6, -60, 2], [-56, -46, -30, -52, -26, -76], [-36, -26, -30, -52, -30, -52], [60, -20, 38, -28, 32, -2], [38, -28, 30, -54, 54, -52], [30, -54, 14, -72, 20, -98], [-26, -76, 14, -72, 14, -72]].forEach(p => { q.beginPath(); q.moveTo(p[0], p[1]); q.quadraticCurveTo(p[2], p[3], p[4], p[5]); q.stroke(); }); q.fillStyle = 'rgba(255,255,255,.10)'; q.beginPath(); q.ellipse(22, -62, 13, 9, .4, 0, TAU); q.fill(); q.restore();
      rbox(q, -30, -112, 60, 20, 8); fs(q, '#6b5f76', INK, 3); q.beginPath(); q.ellipse(0, -110, 23, 7, 0, 0, TAU); fs(q, '#2a1f2c', INK, 2.4);
      q.beginPath(); q.moveTo(-31, 10); q.lineTo(-31, -24); q.bezierCurveTo(-31, -66, 31, -66, 31, -24); q.lineTo(31, 10); q.closePath(); fs(q, '#2a1420', INK, 3);
      for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) / 7 * Math.PI, x = Math.cos(a) * 37, y = -25 + Math.sin(a) * 37; q.save(); q.translate(x, y); q.rotate(a + Math.PI / 2); rbox(q, -8.5, -7, 17, 14, 4); fs(q, i % 2 ? '#8d8098' : '#9c90a6', INK, 2.2); q.restore(); }
    });
    sprite('shop', 150, 140, 75, 104, q => {
      q.beginPath(); q.ellipse(0, 12, 64, 18, 0, 0, TAU); q.fillStyle = 'rgba(70,110,165,.28)'; q.fill();
      q.beginPath(); q.moveTo(-56, 10); q.bezierCurveTo(-58, -62, 58, -62, 56, 10); q.quadraticCurveTo(0, 24, -56, 10); q.closePath(); const G = q.createLinearGradient(-56, 0, 56, 0); G.addColorStop(0, '#b4d0e9'); G.addColorStop(.6, '#fbfeff'); fs(q, G, INK, 3);
      q.save(); q.clip(); q.strokeStyle = '#93b6d6'; q.lineWidth = 2; for (const y of [-6, -22, -36]) { q.beginPath(); q.moveTo(-60, y + 6); q.quadraticCurveTo(0, y - 7, 60, y + 6); q.stroke(); } for (const [x, y] of [[-34, 2], [-40, -14], [-20, -16], [-26, -29], [38, 0], [30, -16], [44, -15], [6, -30], [22, -30], [-6, -42]]) { q.beginPath(); q.moveTo(x, y - 7); q.lineTo(x, y + 8); q.stroke(); } q.restore();
      q.beginPath(); q.moveTo(-18, 16); q.lineTo(-18, -6); q.bezierCurveTo(-18, -28, 18, -28, 18, -6); q.lineTo(18, 16); q.closePath(); fs(q, '#3a2433', INK, 2.8); q.beginPath(); q.moveTo(-12, 16); q.lineTo(-12, -4); q.bezierCurveTo(-12, -20, 12, -20, 12, -4); q.lineTo(12, 16); q.closePath(); fs(q, '#ffb648', null);
      q.save(); q.translate(0, -58); q.rotate(-.04); rbox(q, -42, -15, 84, 28, 6); fs(q, '#a9713f', INK, 3); q.strokeStyle = 'rgba(80,45,20,.45)'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(-38, -5); q.lineTo(38, -5); q.moveTo(-38, 5); q.lineTo(38, 5); q.stroke(); q.font = '900 21px Grandstander,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 5; q.strokeStyle = INK; q.strokeText('BUTIK', 0, 1); q.fillStyle = '#fff4d6'; q.fillText('BUTIK', 0, 1); q.restore();
      q.beginPath(); q.moveTo(-36, -38); q.lineTo(-36, -46); q.moveTo(36, -40); q.lineTo(36, -48); fs(q, null, INK, 4);
    });
    const LOG = [null, ['#a9713f', '#7d4f2c'], ['#94603a', '#633d25'], ['#a8dbf5', '#6eaedb']];
    for (let l = 1; l < 4; l++) sprite('log' + l, 26, 72, 13, 62, q => { const h = [0, 40, 48, 54][l]; poly(q, [[-8, 4], [-8, -h + 9], [0, -h - 3], [8, -h + 9], [8, 4]]); const G = q.createLinearGradient(-8, 0, 8, 0); G.addColorStop(0, LOG[l][1]); G.addColorStop(.7, LOG[l][0]); fs(q, G, INK, 2.3); if (l === 2) { rbox(q, -10, -22, 20, 7, 2); fs(q, '#5b6780', INK, 1.8); } if (l === 3) { poly(q, [[2, -h + 14], [5, -h + 12], [4, -16]]); fs(q, 'rgba(255,255,255,.75)', null); } else { poly(q, [[-6, -h + 8], [0, -h - 1], [6, -h + 8], [3, -h + 11], [0, -h + 8], [-3, -h + 12]]); fs(q, '#fff', null); } });
    const meat = (n, c1, c2) => sprite(n, 34, 30, 17, 16, q => { q.save(); q.rotate(-.5); rbox(q, 6, -3, 11, 6, 3); fs(q, '#fff7ea', INK, 2); q.beginPath(); q.ellipse(-2, 0, 11, 8.5, 0, 0, TAU); fs(q, c1, INK, 2.2); q.beginPath(); q.ellipse(-5, -2.5, 4.5, 2.6, -.3, 0, TAU); fs(q, c2, null); q.restore(); }); meat('raw', '#ef5b6c', '#ff9aa4'); meat('cooked', '#a4582b', '#d98a4c');
  }
  /* ---------- levende ting ---------- */
  const shade = (x, y, w, h = w * .42) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fillStyle = 'rgba(66,104,160,.30)'; g.fill(); };
  const SW = [['#d8343b', '#fff'], ['#2f7fc4', '#fff'], ['#e79a2b', '#5b2f16'], ['#5d9e46', '#fff'], ['#8f4fb0', '#ffe08a'], ['#1d8f8a', '#fff'], ['#c9577f', '#fff']];
  const TIP = [null, '#dfe8f2', '#e0a05a', '#ffc043', '#7fd6ff', '#ff6a1f'];   // sten, bronze, guld, is og lava
  function person(o) {
    const { x, y, face: f, moving, skins = 0 } = o, w = o.walk || 0, bob = moving ? Math.abs(Math.sin(w * 2)) * 3 : Math.sin(T * 2.4 + (o.id || 0)) * .8; const col = SW[o.me ? 0 : 1 + (o.look || 0) % 6];
    const R = Math.hypot(x, y), hop = o.hop && Math.abs(R - C.WR) < 26 ? Math.cos((R - C.WR) / 26 * Math.PI / 2) * 44 : 0;
    shade(x, y + 1, 15); g.save(); g.translate(x, y - hop); if (o.k) g.scale(o.k, o.k); g.lineJoin = g.lineCap = 'round'; const FUR = '#fbf6e9', FS = '#d3dbe4';
    if (skins >= 2) { g.beginPath(); g.moveTo(-12, -30 - bob); g.quadraticCurveTo(-24 * f - 4, -10, -15 - 3 * f, -3 + Math.sin(w * 2) * 1.5); g.lineTo(15 - 3 * f, -3); g.quadraticCurveTo(20, -14, 12, -30 - bob); g.closePath(); fs(g, FS); }
    const l = moving ? Math.sin(w * 2) * 6 : 0; for (const s of [-1, 1]) { rbox(g, s * 5.5 - 4.5, -12 + (s > 0 ? l : -l) * .4 - 1, 9, 12, 4); fs(g, skins >= 3 ? FUR : '#3b4a6b', INK, 2.2); }
    g.translate(0, -bob); g.save(); if (moving) g.rotate(.05 * f);
    const fw = skins >= 4 ? 15.5 : 12.5; rbox(g, -fw, -32, fw * 2, 24, 9); fs(g, skins >= 4 ? FUR : col[0]);
    if (skins < 4) { g.beginPath(); for (let i = 0; i <= 6; i++) { const px = -10.5 + i * 3.5, py = -20 + (i % 2 ? -4 : 1); i ? g.lineTo(px, py) : g.moveTo(px, py); } fs(g, null, col[1], 2.2); g.beginPath(); g.moveTo(-11, -13); g.lineTo(11, -13); fs(g, null, col[1], 2); } else { g.beginPath(); g.moveTo(-9, -24); g.lineTo(-5, -19); g.moveTo(3, -24); g.lineTo(7, -18); g.moveTo(-4, -15); g.lineTo(0, -11); fs(g, null, FS, 2.4); rbox(g, -fw, -14, fw * 2, 5, 2); fs(g, '#7b4e33', INK, 1.8); }
    if (skins >= 2) { rbox(g, -14, -36, 28, 9, 5); fs(g, FUR, INK, 2.2); }
    // hoved
    g.beginPath(); g.arc(0, -44, 13, 0, TAU); fs(g, '#ffd2ab'); const e = f * 4.5; g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(e + s * 4.4, -42.5, 1.8, 2.5, 0, 0, TAU); g.fill(); } g.beginPath(); if (o.sad) g.arc(e, -34.5, 3, Math.PI + .3, TAU - .3); else g.arc(e, -38.5, 3, .25, Math.PI - .25); fs(g, null, INK, 1.7); g.fillStyle = 'rgba(240,90,80,.35)'; g.beginPath(); g.arc(e + 8 * f * .4 + 5, -39, 2.5, 0, TAU); g.arc(e - 7, -39, 2.5, 0, TAU); g.fill();
    if (skins >= 1) { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 11, -57, 5.4, 0, TAU); fs(g, FUR, INK, 2.2); g.beginPath(); g.arc(s * 11, -56.5, 2.3, 0, TAU); fs(g, '#f0a9a9', null); } g.beginPath(); g.arc(0, -47, 15.5, Math.PI * .98, TAU + .06); g.quadraticCurveTo(8, -52, 0, -52); g.quadraticCurveTo(-8, -52, -15.5, -46); g.closePath(); fs(g, FUR); g.fillStyle = INK; g.beginPath(); g.arc(e * .6 - 4, -56, 1.5, 0, TAU); g.arc(e * .6 + 4, -56, 1.5, 0, TAU); g.fill(); if (skins >= 5) { poly(g, [[-9, -60], [-7, -70], [-2, -63], [0, -73], [3, -63], [8, -70], [9, -60]]); fs(g, '#ffc043', INK, 2); } }
    else { g.beginPath(); g.arc(0, -47, 13.8, Math.PI, TAU); g.closePath(); fs(g, o.me ? '#d8343b' : '#7b5a3e'); rbox(g, -15.5, -50, 31, 6.5, 3); fs(g, o.me ? '#fff' : '#c69a6d', INK, 2); g.beginPath(); g.arc(0, -62, 4.6, 0, TAU); fs(g, '#fff', INK, 2); }
    g.restore();
    // hænder og redskab
    const hand = (hx, hy) => { g.beginPath(); g.arc(hx, hy, 4.6, 0, TAU); fs(g, skins >= 3 ? FUR : '#4a5f8a', INK, 2); };
    if (o.tool === 'axe' || o.tool === 'hand') { const s = Math.min(1, o.swing / .42), a = s < .6 ? -1.5 * (s / .6) : -1.5 + 2.4 * ((s - .6) / .4); g.save(); g.translate(9 * f, -22); g.scale(f, 1); g.rotate(a + .2); if (o.tool === 'axe') { rbox(g, 0, -2.2, 27, 4.4, 2); fs(g, '#a9713f', INK, 2); g.beginPath(); g.moveTo(20, 1); g.quadraticCurveTo(18, 14, 26, 15); g.quadraticCurveTo(35, 8, 29, -4); g.closePath(); fs(g, '#c9d5e3', INK, 2); } g.restore(); hand(9 * f + Math.cos(a) * 5 * f, -22 + Math.sin(a) * 7); }
    else if (o.tool === 'spear') { const th = o.thrust || 0, act = th > 0; const a = act ? o.aim : -Math.PI / 2 + .24 * f, ex = act ? Math.sin((1 - th) * Math.PI) * 22 : 0; g.save(); g.translate(act ? 4 * f : 14 * f, -24); g.rotate(a); g.translate(ex, 0); rbox(g, act ? -20 : -22, -2, 54, 4, 2); fs(g, '#a9713f', INK, 2); const q = o.tip || 1, m = 5 + q; poly(g, [[31, -m], [45 + q * 2.5, 0], [31, m], [34, 0]]); fs(g, TIP[q], INK, 2); poly(g, [[27, -3], [32, -3], [32, 3], [27, 3]]); fs(g, '#d8343b', INK, 1.4); g.restore(); hand((act ? 6 : 14) * f + Math.cos(a) * ex * .8, -23 + Math.sin(a) * ex * .8); }
    g.restore();
    if (o.hurt > 0) { g.globalAlpha = o.hurt * 2; g.beginPath(); g.arc(x, y - 30 - hop, 30, 0, TAU); g.fillStyle = 'rgba(255,60,50,.4)'; g.fill(); g.globalAlpha = 1; }
  }
  function bear(b, dead = 0) {
    const s = b.size, lv = b.lv, K = b.king; const st = b.step * 2.2, mv = b.moving; const up = b.slam > 0 ? 0 : b.atk > 0 && b.atk < .7 && !mv ? 1 - b.atk / .7 : 0;
    const F = K ? ['#d3deee', '#9db2cf'] : lv >= 5 ? ['#dfe8f3', '#aabfd8'] : lv >= 3 ? ['#f1f0ea', '#c3cedb'] : ['#fdf8ea', '#d3dae2'];
    if (b.hurt > 0 && !dead) { F[0] = '#ffc9bf'; F[1] = '#f09c90'; } if (!dead && !b.bare) shade(b.x, b.y + 1, 42 * s, 13 * s); g.save(); g.translate(b.x, b.y); g.scale(b.face * s, s); if (dead) { g.globalAlpha = Math.max(0, 1 - Math.max(0, dead - .35) / .5); g.translate(0, -22); g.scale(1, Math.max(-1, 1 - dead * 7)); g.translate(0, 22); if (dead > .28) g.translate(0, 6); }
    g.lineJoin = g.lineCap = 'round'; const O = Math.max(1.6, 2.6 / Math.sqrt(s)); const leg = (x, p, far) => { const k = mv ? Math.sin(st + p) * 6 : 0; const ly = Math.max(0, mv ? Math.cos(st + p) * 3 : 0); g.beginPath(); g.moveTo(x - 7.5 + k * .5, far ? -26 : -19); g.lineTo(x - 7 + k, -4 - ly); g.quadraticCurveTo(x - 7 + k, 0 - ly, x - 3 + k, 0 - ly); g.lineTo(x + 6 + k, 0 - ly); g.quadraticCurveTo(x + 10 + k, 0 - ly, x + 9 + k, -5 - ly); g.lineTo(x + 7.5 + k * .5, far ? -26 : -19); fs(g, far ? F[1] : F[0], INK, O); };
    leg(-19, 2.4, 1); if (!up) leg(23, 5.4, 1); leg(-28, 0); g.save(); g.translate(-24, -10); g.rotate(-up * .62 + (b.slam > 0 ? .12 : 0)); g.translate(24, 10); if (up) { leg(23, 0, 1); }
    g.beginPath(); g.arc(-42, -42, 5.5, 0, TAU); fs(g, F[0], INK, O);
    if (lv >= 4 || K) for (const [x, y, h] of [[-27, -55, 15], [-12, -59, 20], [4, -59, 16]]) { poly(g, [[x - 7, y + 5], [x - 3, y - h], [x + 7, y + 3]]); fs(g, K ? '#8fd8ff' : '#b9e6fb', INK, O); }
    g.beginPath(); g.moveTo(-40, -28); g.bezierCurveTo(-47, -52, -28, -63, -10, -59); g.bezierCurveTo(2, -57, 12, -66, 26, -63); g.bezierCurveTo(42, -59, 48, -48, 45, -37); g.bezierCurveTo(43, -20, 32, -14, 20, -15); g.quadraticCurveTo(-2, -8, -22, -15); g.bezierCurveTo(-35, -16, -39, -21, -40, -28); g.closePath(); const G = g.createLinearGradient(0, -58, 0, -8); G.addColorStop(.35, F[0]); G.addColorStop(1, F[1]); fs(g, G, INK, O);
    if (lv >= 5 || K) { g.beginPath(); g.moveTo(6, -61); g.quadraticCurveTo(24, -68, 36, -58); g.quadraticCurveTo(34, -36, 12, -38); g.quadraticCurveTo(3, -48, 6, -61); g.closePath(); fs(g, K ? '#6cc3f2' : '#a4dcf7', INK, O); g.beginPath(); g.moveTo(14, -55); g.lineTo(23, -56); fs(g, null, 'rgba(255,255,255,.85)', 2.6); }
    g.beginPath(); g.moveTo(-27, -30); g.quadraticCurveTo(-20, -22, -24, -15); fs(g, null, F[1], 2.6); leg(29, 3.1); g.save(); g.translate(44, -45); g.rotate(up * .35 + (mv ? Math.sin(st) * .05 : 0));
    for (const [x, y] of [[-10, -15], [6, -17]]) { g.beginPath(); g.arc(x, y, 5.8, 0, TAU); fs(g, F[0], INK, O); g.beginPath(); g.arc(x, y + .5, 2.6, 0, TAU); fs(g, '#8a93a8', null); }
    g.beginPath(); g.moveTo(-17, 2); g.bezierCurveTo(-18, -18, 8, -22, 14, -8); g.bezierCurveTo(26, -6, 28, 6, 18, 9); g.bezierCurveTo(8, 18, -14, 16, -17, 2); g.closePath(); fs(g, F[0], INK, O); g.beginPath(); g.ellipse(23, -2, 4.6, 3.8, .2, 0, TAU); fs(g, INK, null);
    if (up > .3 || b.slam > 0) { g.beginPath(); g.moveTo(8, 7); g.quadraticCurveTo(16, 5, 21, 6); g.quadraticCurveTo(18, 17, 9, 14); g.closePath(); fs(g, '#a8303a', INK, O * .8); poly(g, [[12, 6.5], [14, 10], [16, 6]]); fs(g, '#fff', null); } else { g.beginPath(); g.moveTo(9, 9); g.quadraticCurveTo(15, 9, 20, 6); fs(g, null, INK, O * .8); }
    if (dead) { for (const q of [-1, 1]) { g.beginPath(); g.moveTo(3, -6 - 2.5 * q); g.lineTo(8, -6 + 2.5 * q); fs(g, null, INK, 2); } } else { if (lv >= 5 || K) { g.beginPath(); g.arc(6, -5, 4.2, 0, TAU); fs(g, K ? '#ffb02e' : '#ff8a3c', INK, 1.4); } g.beginPath(); g.arc(6.5, -5, lv >= 5 ? 1.9 : 2.4, 0, TAU); g.fillStyle = INK; g.fill(); if (lv >= 2) { g.beginPath(); g.moveTo(1, -11.5); g.lineTo(10, -9); fs(g, null, INK, 2.4); } if (lv >= 3) { g.beginPath(); g.moveTo(11, -14); g.lineTo(3, 3); fs(g, null, '#d2707a', 2); } }
    if (K) { poly(g, [[-15, -15], [-19, -34], [-9, -24], [-4, -42], [3, -25], [13, -37], [12, -16], [-2, -20]]); const c = g.createLinearGradient(0, -42, 0, -14); c.addColorStop(0, '#f2fcff'); c.addColorStop(1, '#5fbdf0'); fs(g, c, INK, O); g.beginPath(); g.arc(-3, -24, 2.6, 0, TAU); fs(g, '#ff6a1f', INK, 1.2); }
    g.restore(); g.restore(); g.restore();
    if (!dead && !K && b.hp < b.max) bar(b.x, b.y - 74 * s, 46, b.hp / b.max, '#ef4b45');
  }
  function bar(x, y, w, v, c, h = 7) { g.fillStyle = INK; g.beginPath(); g.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, 5); g.fill(); g.fillStyle = '#54678a'; g.fillRect(x - w / 2, y, w, h); g.fillStyle = c; g.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, v)), h); }
  function cannon(c, p) {
    shade(p.x, p.y + 4, 30, 14); const k = c.kick || 0, s = c.up ? 1.18 : 1; g.save(); g.translate(p.x, p.y); g.lineJoin = 'round'; if (c.hurt > 0) g.translate(rr(-2, 2), 0);
    rbox(g, -22, -10, 44, 20, 7); fs(g, c.up ? '#6d4326' : '#8a5a3a'); for (const x of [-15, 15]) { g.beginPath(); g.ellipse(x, 5, 9, 10, 0, 0, TAU); fs(g, '#5b3a24'); g.beginPath(); g.ellipse(x, 5, 3.4, 4, 0, 0, TAU); fs(g, c.up ? '#ffc043' : '#b9c5d4', INK, 1.6); }
    g.translate(0, -17); g.rotate(c.ang || 0); g.scale(s, s * (.86 + .14 * Math.abs(Math.cos(c.ang || 0)))); g.translate(-k * 8, 0); g.beginPath(); g.arc(-15, 0, 11.5, 0, TAU); fs(g, '#46536d'); g.beginPath(); g.arc(-28, 0, 4, 0, TAU); fs(g, '#46536d', INK, 2); g.beginPath(); g.moveTo(-15, -11.5); g.lineTo(28, -8.5); g.lineTo(28, 8.5); g.lineTo(-15, 11.5); g.closePath(); const G = g.createLinearGradient(0, -11, 0, 11); G.addColorStop(0, '#7c8dab'); G.addColorStop(.5, '#55647f'); G.addColorStop(1, '#36425a'); fs(g, G); rbox(g, 25, -11, 9, 22, 3); fs(g, c.up ? '#ffc043' : '#66758f'); rbox(g, -4, -12, 7, 24, 2); fs(g, c.up ? '#ffc043' : '#66758f', INK, 2); g.beginPath(); g.ellipse(34, 0, 2.5, 7, 0, 0, TAU); fs(g, '#141c30', null); g.restore();
    const M = c.up ? C.CANNON2.hp : C.CANNON.hp; if (c.hp < M) bar(p.x, p.y - 52, 42, c.hp / M, '#6fc04c');
  }
  function oven(S) {
    const O = S.oven, on = Math.min(1, O.fuel), fl = on * (.86 + .14 * Math.sin(T * 9) * Math.sin(T * 5.3)); put('plate', 0, 6); g.globalAlpha = .25 + .75 * fl; if (on > .02) put('cracks', 0, 6); g.globalAlpha = 1; const j = O.hurt > 0 ? rr(-3, 3) : 0; put('oven', j, 0);
    g.save(); g.translate(j, 0); g.beginPath(); g.moveTo(-28, 9); g.lineTo(-28, -23); g.bezierCurveTo(-28, -60, 28, -60, 28, -23); g.lineTo(28, 9); g.closePath(); g.clip();
    if (on > .02) { const G = g.createRadialGradient(0, 2, 2, 0, -8, 46); G.addColorStop(0, '#fff2b0'); G.addColorStop(.35, '#ffb02e'); G.addColorStop(.75, '#f2541b'); G.addColorStop(1, '#7c1a1a'); g.globalAlpha = .35 + .65 * fl; g.fillStyle = G; g.fillRect(-32, -64, 64, 80); g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const x = -22 + i * 9, h = (17 + 11 * Math.sin(T * 7 + i * 1.9)) * (.4 + .6 * fl); g.beginPath(); g.moveTo(x - 8, 10); g.quadraticCurveTo(x - 5, -h * .6, x, -h - 6); g.quadraticCurveTo(x + 6, -h * .6, x + 8, 10); g.fillStyle = i % 2 ? '#ffd75e' : '#ff8a24'; g.fill(); } g.fillStyle = '#ff5a14'; g.fillRect(-30, 2, 60, 9); g.fillStyle = '#ffd36b'; for (let i = 0; i < 4; i++) { const q = (T * .5 + i * .27) % 1; g.beginPath(); g.arc(-20 + i * 13, 6 - q * 3, 1 + 3 * Math.sin(q * Math.PI), 0, TAU); g.fill(); } }
    g.restore(); if (O.hp / SIM.ovenMax(S.level) < .5) { g.beginPath(); g.moveTo(-44, -70); g.lineTo(-34, -56); g.lineTo(-42, -44); g.moveTo(46, -60); g.lineTo(36, -48); g.lineTo(46, -34); g.lineTo(40, -22); fs(g, null, '#1a1224', 3.4); }
    // stegerist
    const n = O.queue + O.ready; if (n) { rbox(g, 48, 18, 62, 20, 7); fs(g, '#5f5468', INK, 2.6); for (let i = 0; i < Math.min(5, n); i++) put(i < Math.min(5, O.ready) ? 'cooked' : 'raw', 57 + i * 11, 24 + (i % 2) * 4, .72); label(O.ready + '/' + n, 80, 2, 15, '#ffc043'); }
    if (O.hp < SIM.ovenMax(S.level) * .999) bar(0, -138, 84, O.hp / SIM.ovenMax(S.level), '#ff8a24', 9);
  }
  function label(t, x, y, s, c = '#fff', a = 1) { g.save(); g.globalAlpha = a; g.font = `900 ${s}px Grandstander,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * .28; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); g.restore(); }

  /* ---------- effekter ---------- */
  const add = o => { if (P.length < 320) P.push({ vx: 0, vy: 0, g: 0, a: 0, l: 1, s: 4, ...o }); };
  const puff = (x, y, n, sp = 60, c = '#fff', s = 7) => { for (let i = 0; i < n; i++) { const a = rr(0, TAU), v = rr(.3, 1) * sp; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 14, l: rr(.4, .9), s: rr(.5, 1) * s, c, dr: 3 }); } };
  const text = (t, x, y, c, s = 17) => { floats.push({ t, x: x + rr(-8, 8), y, c, s, a: 0 }); if (floats.length > 40) floats.shift(); };
  function event(e, S) {
    switch (e.n) {
      case 'hit': text('-' + e.dmg, e.x + (e.big ? rr(-55, 55) : 0), e.y + (e.big ? rr(-10, 50) : 0), e.src === 'cannon' ? '#ffc043' : '#fff', e.src === 'cannon' ? 19 : 17); puff(e.x, e.y + 16, 4, 70, '#fff', 5); break;
      case 'ouch': text('-' + e.dmg, e.x, e.y, '#ff6257', 21); cam.shake = Math.min(9, cam.shake + 6); break;
      case 'bite': puff(e.x, e.y - 14, 5, 80, '#fff', 6); break;
      case 'slam': cam.shake = 14; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; add({ x: e.x + Math.cos(a) * 40, y: e.y + Math.sin(a) * 26, vx: Math.cos(a) * 190, vy: Math.sin(a) * 125, l: .6, s: 11, c: '#fff', dr: 4 }); } break;
      case 'dead': corpses.push({ ...e, a: 0 }); puff(e.x, e.y - 16, e.king ? 40 : 12, e.king ? 200 : 90, '#fff', e.king ? 16 : 9); if (e.king) cam.shake = 18; break;
      case 'mandead': case 'cannonbreak': puff(e.x, e.y - 18, 16, 110, e.n === 'mandead' ? '#fff' : '#8a5a3a', 8); break; case 'wallbreak': puff(e.x, e.y - 14, 16, 120, '#a9713f', 7); break;
      case 'chop': puff(e.x, e.y - 64, 5, 34, '#fff', 5); for (let i = 0; i < 4; i++) add({ x: e.x, y: e.y - 14, vx: rr(-90, 90), vy: rr(-120, -40), g: 380, l: .5, s: 3.2, c: '#e2b27f' }); break;
      case 'fell': puff(e.x, e.y - 20, 12, 90); text('+4 træ', e.x, e.y - 60, '#ffd9a0', 19); break; case 'crush': puff(e.x, e.y - 20, 12, 110); cam.shake = Math.max(cam.shake, 4); break;
      case 'coin': text('+' + e.n2 + ' kr.', S.x, S.y - 74, '#ffd75e', 23); break;
      case 'boom': puff(e.x, e.y, 9, 70, '#dfe6ee', 9); add({ x: e.x, y: e.y, l: .12, s: 24, c: '#ffd75e' }); cam.shake = Math.max(cam.shake, 2.5); break; case 'blast': add({ x: e.x, y: e.y, l: .16, s: 26, c: '#ffb02e' }); puff(e.x, e.y, 8, 120, '#ff8a24', 6); break;
      case 'build': case 'wallup': { const p = e.n === 'build' ? e : S; puff(p.x, p.y, 16, 110, '#ffd75e', 6); break; }
      case 'fuel': for (let i = 0; i < 16; i++) add({ x: rr(-18, 18), y: -100, vx: rr(-40, 40), vy: rr(-170, -70), l: rr(.5, 1), s: rr(2, 5), c: '#ffb02e' }); text('+' + e.n2 + ' brænde', 0, -130, '#ffb02e', 19); break;
      case 'eat': text('Mums!', S.x, S.y - 76, '#a8e07a', 20); break; case 'level': for (let i = 0; i < 60; i++) { const a = rr(0, TAU), v = rr(60, 260); add({ x: S.x, y: S.y - 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 200, l: rr(.7, 1.4), s: rr(3, 7), c: ['#ffc043', '#ff6a1f', '#7fd0ff', '#fff'][i % 4] }); } break;
    }
  }
  /* ---------- hele billedet ---------- */
  const AMB = [null, [255, 255, 255], [232, 240, 255], [205, 220, 248], [172, 192, 236], [140, 160, 222], [112, 128, 205]];
  let amb = [255, 255, 255];
  function frame(S, dt, o = {}) {
    T += dt; const s = Z * D; const tx = o.look ? o.look.x : S.x, ty = o.look ? o.look.y - 30 : S.y - 20 + (o.panel || 0) / Z / 2; const k = o.snap ? 1 : 1 - Math.exp(-dt * (o.look ? 3.2 : 7)); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.shake = Math.max(0, cam.shake - dt * 26);
    const cx = cam.x + rr(-1, 1) * cam.shake * .5, cy = cam.y + rr(-1, 1) * cam.shake * .5, x0 = cx - W / Z / 2, y0 = cy - H / Z / 2, x1 = x0 + W / Z, y1 = y0 + H / Z;
    const see = (x, y, m = 90) => x > x0 - m && x < x1 + m && y > y0 - m * .6 && y < y1 + m * 1.7;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#1c4a78'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); g.lineJoin = 'round';
    // hav og is
    if (Math.hypot(Math.max(Math.abs(x0), Math.abs(x1)), Math.max(Math.abs(y0), Math.abs(y1))) > C.LAND - 40) { g.save(); g.translate(0, 30); g.lineWidth = 80; g.strokeStyle = 'rgba(90,170,215,.35)'; g.stroke(landTop); g.lineWidth = 34; g.strokeStyle = 'rgba(150,215,240,.5)'; g.stroke(landTop); g.fillStyle = '#7fb4da'; g.fill(landTop); g.restore(); for (const f of floes) if (see(f.x, f.y)) { const by = Math.sin(T * .8 + f.p) * 3; g.save(); g.translate(f.x, f.y + by); poly(g, f.q.map(q => [q[0], q[1] + 9])); g.fillStyle = '#7fb4da'; g.fill(); poly(g, f.q); g.fillStyle = '#eef7fd'; g.fill(); g.restore(); } }
    g.save(); g.clip(landTop); const n = 512; for (let gx = Math.floor(x0 / n) * n; gx < x1; gx += n) for (let gy = Math.floor(y0 / n) * n; gy < y1; gy += n) g.drawImage(ground, gx, gy, n + .5, n + .5); g.restore();
    if (see(0, 0, 420)) { const G = g.createRadialGradient(0, 0, 40, 0, 0, 380); G.addColorStop(0, 'rgba(150,120,112,.62)'); G.addColorStop(.35, 'rgba(186,178,184,.42)'); G.addColorStop(.75, 'rgba(190,208,226,.32)'); G.addColorStop(1, 'rgba(190,208,226,0)'); g.fillStyle = G; g.fillRect(-380, -380, 760, 760); }
    for (const d of deco) if (d.k < 2 && see(d.x, d.y)) put('d' + d.k, d.x, d.y, d.s, 0, 1, d.f);
    for (const p of prints) if (see(p.x, p.y, 10)) { g.globalAlpha = Math.max(0, .5 - p.a * .06); g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * .6, 0, 0, TAU); g.fillStyle = '#a9c5e0'; g.fill(); } g.globalAlpha = 1;
    // byggepladser
    PADS.forEach((p, i) => { if (see(p.x, p.y)) { put('pad', p.x, p.y); if (!S.cannons.some(c => c.pad === i)) { const can = S.money >= C.CANNON_PRICE && !o.title; label(can ? String(C.CANNON_PRICE) : '+', p.x, p.y + 1, can ? 17 : 19, can ? '#ffd75e' : 'rgba(255,255,255,.85)', can ? .75 + .25 * Math.sin(T * 5) : .8); } } });
    if (o.near && o.near.k === 'pad') { const p = PADS[o.near.i]; g.setLineDash([12, 12]); g.beginPath(); g.ellipse(p.x, p.y, C.CANNON_RANGE, C.CANNON_RANGE, 0, 0, TAU); g.strokeStyle = 'rgba(255,150,40,.5)'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); }
    // advarsel før kongens slag
    for (const b of S.bears) if (b.king && b.atk > 0 && b.atk < 1.6 && !b.moving) { const q = 1 - b.atk / 1.6; g.beginPath(); g.ellipse(b.x, b.y, 118, 118 * .8, 0, 0, TAU); g.fillStyle = `rgba(255,60,40,${.14 + q * .2})`; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,70,50,.8)'; g.stroke(); g.beginPath(); g.ellipse(b.x, b.y, 118 * q, 94 * q, 0, 0, TAU); g.stroke(); }
    if (o.goal && !o.goal.bear) { const q = (T * 1.6) % 1; g.beginPath(); g.ellipse(o.goal.x, o.goal.y, 9 + q * 9, 5.5 + q * 5.5, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = `rgba(255,120,30,${1 - q})`; g.stroke(); }
    // alt, der står op, tegnes bagfra og frem
    const L = []; const push = (y, f) => L.push([y, f]);
    S.trees.forEach((t, i) => { if (!see(t.x, t.y, 110)) return; if (t.up) push(t.y, () => { shade(t.x + 6, t.y + 2, 30 * t.s, 11 * t.s); const hide = Math.abs(t.x - S.x) < 34 && t.y > S.y && t.y - S.y < 104; put('tree' + t.v, t.x + (t.shake ? Math.sin(t.shake * 60) * 3 : 0), t.y, t.s, 0, hide ? .5 : 1); if (S.chopping === i) { g.beginPath(); g.arc(t.x, t.y - 74, 15, -Math.PI / 2, -Math.PI / 2 + S.chop * TAU); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#ffc043'; g.stroke(); } }); else { push(t.y - 6, () => { if (t.g > C.GROW * .6) put('sapling', t.x, t.y, .6 + (t.g / C.GROW - .6) * 2); else put('stump', t.x, t.y); }); if (t.g < .75) push(t.y + 1, () => put('tree' + t.v, t.x, t.y, t.s, (t.fall || 1) * Math.min(1, (t.g / .5) ** 2) * 1.5, t.g > .5 ? 1 - (t.g - .5) * 4 : 1)); } });
    for (const d of deco) if (d.k === 2 && see(d.x, d.y)) push(d.y, () => put('d2', d.x, d.y, d.s, 0, 1, d.f));
    if (see(0, 0, 160)) push(4, () => oven(S)); if (see(SHOP.x, SHOP.y, 120)) push(SHOP.y + 12, () => put('shop', SHOP.x, SHOP.y));
    for (const c of S.cannons) { const p = PADS[c.pad]; if (see(p.x, p.y)) push(p.y + 4, () => cannon(c, p)); }
    if (S.wall.lv) for (let i = 0; i < C.SEGS; i++) { const h = S.wall.seg[i], q = h / C.WALL_HP[S.wall.lv]; for (let k2 = 0; k2 < 8; k2++) { const a = (i + (k2 + .5) / 8) / C.SEGS * TAU - Math.PI / 2, x = Math.cos(a) * C.WR, y = Math.sin(a) * C.WR; if (!see(x, y, 40)) continue; if (h <= 0) { if (k2 % 2) push(y - 4, () => put('stump', x, y, .55)); continue; } if (q < .45 && k2 % 3 === 1) continue; push(y, () => put('log' + S.wall.lv, x, y + (1 - q) * 9, 1, q < .75 ? Math.sin(i * 7 + k2 * 5) * .28 * (1 - q) : 0)); } }
    for (const d of S.drops) if (see(d.x, d.y, 30)) push(d.y - 3, () => { const j = Math.min(1, d.a / .4), z = Math.sin(j * Math.PI) * 26, x = d.ox + (d.x - d.ox) * j, y = d.oy + (d.y - d.oy) * j; shade(d.a < .45 ? x : d.x, (d.a < .45 ? y : d.y) + 5, 9); put('raw', d.a < .45 ? x : d.x, (d.a < .45 ? y : d.y) - z - 3 + Math.sin(T * 4 + d.ox) * 1.5); });
    for (const b of S.bears) if (see(b.x, b.y, 160)) push(b.y, () => bear(b)); for (const b of corpses) push(b.y, () => bear({ ...b, step: 0, atk: 0, hurt: 0 }, b.a + .001));
    for (const m of S.men) if (see(m.x, m.y)) push(m.y, () => { person({ ...m, tool: 'spear', tip: S.spearLv, skins: 0, hop: S.wall.lv }); if (m.hp < SIM.manHp(S) * .97) bar(m.x, m.y - 78, 32, m.hp / SIM.manHp(S), '#6fc04c', 6); });
    if (!o.hideMe) push(S.y, () => { const ch = S.chopping !== null; person({ ...S, tip: S.spearLv, me: 1, hop: S.wall.lv, tool: ch ? (S.axes ? 'axe' : 'hand') : S.spear ? 'spear' : null, swing: S.swing || 0, aim: S.aim || 0 }); });
    L.sort((a, b) => a[0] - b[0]); for (const l of L) l[1]();
    for (const q of S.shots) { g.beginPath(); g.arc(q.x, q.y, q.up ? 9 : 7, 0, TAU); fs(g, q.up ? '#ff8a24' : '#2b3550', INK, 2.4); add({ x: q.x, y: q.y, l: .25, s: 5, c: q.up ? '#ffb02e' : '#c4ced9' }); }
    if (S.oven.fuel > 0 && Math.random() < dt * 7) add({ x: rr(-10, 10), y: -112, vx: rr(4, 18), vy: rr(-46, -28), l: rr(1.2, 2.2), s: rr(7, 12), c: 'rgba(110,104,124,.42)', dr: .3, grow: 6 }); if (S.oven.fuel > 0 && Math.random() < dt * 5) add({ x: rr(-24, 24), y: -20, vx: rr(-16, 16), vy: rr(-80, -40), l: rr(.6, 1.1), s: 2.4, c: '#ffd36b' });
    for (const p of P) { p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; if (p.dr) { const q = Math.exp(-p.dr * dt); p.vx *= q; p.vy *= q; } if (p.grow) p.s += p.grow * dt; const q = 1 - p.a / p.l; if (q <= 0) continue; g.globalAlpha = Math.min(1, q * 1.5); g.beginPath(); g.arc(p.x, p.y, p.s * (p.grow ? 1 : .4 + .6 * q), 0, TAU); g.fillStyle = p.c; g.fill(); } g.globalAlpha = 1; for (let i = P.length; i--;) if (P[i].a >= P[i].l) P.splice(i, 1);
    lights(S, x0, y0, o);
    g.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); for (const f of floats) { f.a += dt; label(f.t, f.x, f.y - f.a * 42, f.s * (f.a < .12 ? .6 + f.a * 4 : 1.08), f.c, Math.min(1, (1.1 - f.a) * 3)); } while (floats.length && floats[0].a > 1.1) floats.shift();
    if (!o.title && o.hint && o.hint.p) arrow(o.hint, x0, y0); weather(S, dt, o);
    for (const c of corpses) c.a += dt * (c.king ? .45 : 1); while (corpses.length && corpses[0].a > .9) corpses.shift(); for (const p of prints) p.a += dt; while (prints.length && (prints[0].a > 8 || prints.length > 170)) prints.shift();
  }
  function lights(S, x0, y0, o) {
    const A = AMB[o.amb || S.level]; for (let i = 0; i < 3; i++) amb[i] += (A[i] - amb[i]) * (o.snap ? 1 : .012); const dark = 1 - amb[0] / 255; const w = light.width, h = light.height, m = Z / 6; const cold = S.oven.fuel <= 0;
    g.setTransform(1, 0, 0, 1, 0, 0); if (dark > .02) {
      lg.globalCompositeOperation = 'source-over'; lg.fillStyle = `rgb(${amb.map(v => v | 0)})`; lg.fillRect(0, 0, w, h); lg.globalCompositeOperation = 'lighter';
      const L = (x, y, r, c, a) => { const X = (x - x0) * m, Y = (y - y0) * m, R = r * m; if (X < -R || Y < -R || X > w + R || Y > h + R) return; const G = lg.createRadialGradient(X, Y, 0, X, Y, R); G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(1, `rgba(${c},0)`); lg.fillStyle = G; lg.fillRect(X - R, Y - R, R * 2, R * 2); }; const k = Math.min(1, dark * 2.1);
      if (!cold) L(0, -20, 430 * (.95 + .05 * Math.sin(T * 7)), '255,176,96', .95 * k * Math.min(1, .4 + S.oven.fuel)); L(SHOP.x, SHOP.y - 10, 150, '255,190,110', .5 * k); if (!o.title) L(S.x, S.y - 20, 210, '255,226,190', .62 * k); for (const c of S.men) L(c.x, c.y - 20, 90, '255,226,190', .3 * k); for (const c of S.cannons) if (c.kick > 0) L(PADS[c.pad].x, PADS[c.pad].y, 190, '255,200,110', c.kick * k); for (const b of S.bears) if (b.king) L(b.x, b.y - 60, 260, '130,190,255', .6 * k);
      g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(light, 0, 0, w, h, 0, 0, w * 6 * D, h * 6 * D); g.globalCompositeOperation = 'source-over';
    }
    if (!cold) { const X = (0 - x0) * Z * D, Y = (-26 - y0) * Z * D, R = 250 * Z * D; if (X > -R && Y > -R && X < cv.width + R && Y < cv.height + R) { const G = g.createRadialGradient(X, Y, 0, X, Y, R); const a = (.2 + dark * .28) * (.92 + .08 * Math.sin(T * 8)); G.addColorStop(0, `rgba(255,140,40,${a})`); G.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = G; g.fillRect(X - R, Y - R, R * 2, R * 2); } }
  }
  function weather(S, dt, o) {
    const lv = o.amb || S.level, n = Math.min(snow.length, 60 + lv * 34), wind = 26 + lv * 26; g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath();
    for (let i = 0; i < n; i++) { const p = snow[i]; p.x += (wind * p.z + Math.sin(T + p.p) * 12) * dt / W; p.y += (44 + lv * 8) * p.z * dt / H; if (p.x > 1.02) p.x = -.02; if (p.y > 1.02) { p.y = -.02; p.x = Math.random(); } const x = p.x * W, y = p.y * H, r = p.z * 2.1; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill();
    const f = o.title ? 0 : S.skins < S.level - 1 ? 1 - S.warm / 100 : 0, hurt = !o.title && S.hp < SIM.maxHp(S) * .3 ? .45 + .15 * Math.sin(T * 6) : 0; for (const [c, a] of [['190,230,255', f], ['230,40,40', hurt]]) if (a > .02) { const G = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .34, W / 2, H / 2, Math.hypot(W, H) * .56); G.addColorStop(0, `rgba(${c},0)`); G.addColorStop(1, `rgba(${c},${a * .95})`); g.fillStyle = G; g.fillRect(0, 0, W, H); }
  }
  function arrow(h, x0, y0) {
    const px = (h.p.x - x0) * Z, py = (h.p.y - y0) * Z, m = 46, top = o_top(), bot = H - 40; const on = px > m && px < W - m && py > top && py < bot; g.setTransform(D, 0, 0, D, 0, 0); const c = h.hot ? '#ff4b3a' : '#ffc043'; let x, y, a; const b = Math.sin(T * 6) * 6;
    if (on) { x = px; y = py - (h.p === SIM.OVEN ? 150 : h.p === SHOP ? 104 : h.p.king ? 190 : h.p.v !== undefined ? 128 : 56) * Z + b; y = Math.max(top - 16, y); a = Math.PI / 2; } else { const cx = W / 2, cy = (top + bot) / 2, dx = px - cx, dy = py - cy, k = Math.min((W / 2 - m) / Math.abs(dx || 1), ((bot - top) / 2 - 6) / Math.abs(dy || 1)); x = cx + dx * k; y = cy + dy * k; a = Math.atan2(dy, dx); x += Math.cos(a) * b * .6; y += Math.sin(a) * b * .6; }
    g.save(); g.translate(x, y); g.rotate(a); poly(g, [[20, 0], [0, -19], [0, -8], [-18, -8], [-18, 8], [0, 8], [0, 19]]); g.lineJoin = 'round'; fs(g, c, INK, 5); g.fillStyle = c; g.fill(); g.restore();
  }
  let o_top = () => 170; const setTop = f => { o_top = f; };
  const print = (x, y, r) => prints.push({ x, y, r, a: 0 });
  const world = (sx, sy) => ({ x: cam.x + (sx - W / 2) / Z, y: cam.y + (sy - H / 2) / Z });
  const clear = () => { P.length = floats.length = prints.length = corpses.length = 0; };
  // kongen alene, til forsiden og slutbilledet
  function portrait(canvas, kind, t = 0) { const d = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth || 300, h = canvas.clientHeight || 220; if (canvas.width !== w * d) { canvas.width = w * d; canvas.height = h * d; } const G0 = g, T0 = T; g = canvas.getContext('2d'); T = t; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); const s = h * d / 175; g.setTransform(s, 0, 0, s, canvas.width / 2, h * d * .86); if (kind === 'king' || kind === 'icon') bear({ bare: kind === 'icon', x: -10, y: 0, size: 1.42, lv: 6, king: 1, face: 1, step: 0, atk: .35 + .3 * Math.sin(t * 1.4), slam: 0, hurt: 0 }); if (kind === 'win') { person({ x: 0, y: 0, face: 1, me: 1, skins: 5, tip: 5, tool: 'spear', k: 2.1, walk: t * 3, moving: true }); } if (kind === 'lose') person({ x: 0, y: 0, face: -1, me: 1, skins: 0, k: 2, walk: 0, sad: 1 }); g = G0; T = T0; }
  return { init, resize, easier, frame, event, print, world, clear, setTop, portrait, cam, get Z() { return Z; } };
})();
