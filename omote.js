// 贈る画像の「がわ」：表紙・ふち・散らす物。花束と手紙の中身には、さわらない
const COVERS = ["なし", "封筒", "花のカード", "リボン", "のぞき窓"];
const FRAMES = ["なし", "白いふち", "金の線", "レース", "テープ", "花"];
const FALLS = ["なし", "花びら", "小花", "パール", "紙ふぶき"];
const OMOTE = (() => {
  const TAU = Math.PI * 2, W = 1080, H = 1440, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => "rgb(" + rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t | 0) + ")", lum = c => { const [r, g, b] = rgb(c); return (r * .3 + g * .59 + b * .11) / 255; };
  const rnd = s => () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0x10000000; };
  const sh = (x, b, y, a) => { x.shadowColor = "rgba(62,40,28," + a + ")"; x.shadowBlur = b; x.shadowOffsetY = y; x.shadowOffsetX = y * .4; }, un = x => { x.shadowColor = "transparent"; x.shadowBlur = x.shadowOffsetX = x.shadowOffsetY = 0; };
  const ink = c => lum(c) > .52 ? mix(c, "#33201a", .95) : mix(c, "#fff8ec", .88), gold = (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); ["#a87c35", "#ecd394", "#b98d43", "#f0dca6", "#9c7230"].forEach((c, i) => g.addColorStop(i / 4, c)); return g; };
  // 色のついた紙。机の上の便せんの写真の、紙のざらつきを使う
  const memo = {};
  function sheet(w, h, col) {
    const k = [w | 0, h | 0, col].join(); if (memo[k]) return memo[k]; const c = HANA.cv(w, h), x = c.getContext("2d"), p = HANA.kit.desk, z = Math.max(w / (p.width * .56), h / (p.height * .56)); x.drawImage(p, p.width * .22, p.height * .2, w / z, h / z, 0, 0, w, h);
    x.globalCompositeOperation = "saturation"; x.fillStyle = "#888"; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "color-dodge"; x.fillStyle = "#2b2b2b"; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "multiply"; x.fillStyle = col; x.fillRect(0, 0, w, h);
    const R = rnd(77); x.globalCompositeOperation = "source-over"; x.lineCap = "round"; for (let i = 0; i < w * h / 2600; i++) { const a = R() * TAU, l = 5 + R() * 15, q = R() * w, r = R() * h; x.globalAlpha = .05 + R() * .08; x.strokeStyle = R() < .5 ? "#fff" : "#5b4030"; x.lineWidth = .7 + R() * .8; x.beginPath(); x.moveTo(q, r); x.lineTo(q + Math.cos(a) * l, r + Math.sin(a) * l); x.stroke(); }
    if (Object.keys(memo).length > 10) delete memo[Object.keys(memo)[0]]; return memo[k] = c;
  }
  // この花束に入っている花を、種類と色ごとに1つずつ。大きな花から
  function kinds(o) { const m = new Map(); o.fl.forEach(f => { const F = FL[f.s]; if (!F.charm && !F.made && !m.has(f.s + f.c)) m.set(f.s + f.c, f); }); return [...m.values()].sort((a, b) => (FL[b.s].kind === "head") - (FL[a.s].kind === "head")); }
  function bloom(x, s, c, v, px, py, size, rot, a) { const sp = HANA.sprite(s, c, v), k = size / Math.max(sp.w, sp.h); x.save(); sh(x, 14, 8, a == null ? .38 : a); x.translate(px, py); x.rotate(rot); x.scale(k, k); x.drawImage(sp.a, -sp.w / 2, -sp.h / 2); x.restore(); }
  function spray(x, o, px, py, z, dir) {      // 花のまとまり。葉を下に、花を上に重ねる
    const K = kinds(o); if (!K.length) return; const at = (r, a) => [px + Math.cos(dir + a) * r * z, py + Math.sin(dir + a) * r * z];
    [[230, -.75], [250, .05], [225, .8], [180, -.35], [190, .42]].forEach(([r, a], i) => bloom(x, i % 2 ? "gypso" : "eucalyptus", 0, 0, ...at(r, a), 230 * z, dir + a + Math.PI / 2, .25));
    [[150, -.72], [165, .66], [205, .02], [62, -.2], [95, .5]].forEach(([r, a], i) => { const f = K[(i + 1) % K.length], hd = FL[f.s].kind === "head"; bloom(x, f.s, f.c, f.v, ...at(r, a), (hd ? i > 2 ? 190 : 150 : 190) * z, dir + a + Math.PI / 2); });
  }
  const write = (x, t, px, py, mw, size, col, font) => { x.save(); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = col; do { x.font = size + "px " + font; size -= 2; } while (x.measureText(t).width > mw && size > 20); x.fillText(t, px, py); x.restore(); };
  const KL = '"HtKlee","HtKanji","Klee One",serif', to = (L, N) => N[0] ? N[0] + "へ" : L.title;
  const heart = (x, s) => { x.beginPath(); x.moveTo(0, s * .95); x.bezierCurveTo(-s * .5, s * .55, -s * 1.12, s * .12, -s * 1.02, -s * .42); x.bezierCurveTo(-s * .93, -s * .98, -s * .22, -s * 1.02, 0, -s * .44); x.bezierCurveTo(s * .22, -s * 1.02, s * .93, -s * .98, s * 1.02, -s * .42); x.bezierCurveTo(s * 1.12, s * .12, s * .5, s * .55, 0, s * .95); x.closePath(); };

  function envelope(x, o, L, N, col) {
    const w = 940, h = 640, back = mix(col, "#2b1a14", .1); x.save(); x.translate(W / 2, 850); x.rotate(-.035);
    spray(x, o, -40, -h / 2 + 70, 1.12, -Math.PI / 2);
    const P = sheet(w, h, col), part = (pts, blur, dy, a, light) => { x.save(); const c = HANA.cv(w, h), y = c.getContext("2d"); y.beginPath(); pts(y); y.closePath(); y.fill(); y.globalCompositeOperation = "source-in"; y.drawImage(P, 0, 0); if (light) { y.globalCompositeOperation = "source-atop"; const g = y.createLinearGradient(...light[0]); g.addColorStop(0, light[1]); g.addColorStop(1, light[2]); y.fillStyle = g; y.fillRect(0, 0, w, h); } sh(x, blur, dy, a); x.drawImage(c, -w / 2, -h / 2); x.restore(); };
    part(y => y.roundRect(0, 0, w, h, 10), 46, 24, .42);
    for (const e of [0, 1]) part(y => { const u = v => e ? w - v : v; y.moveTo(u(0), 8); y.lineTo(u(w * .5), h * .56); y.lineTo(u(0), h - 6); }, 9, 3, .3, [[e ? w : 0, 0, w / 2, 0], "rgba(60,35,25,.02)", "rgba(60,35,25,.1)"]);
    part(y => { y.moveTo(4, h); y.lineTo(w * .46, h * .47); y.quadraticCurveTo(w * .5, h * .43, w * .54, h * .47); y.lineTo(w - 4, h); }, 12, -3, .32, [[0, h * .45, 0, h], "rgba(255,255,255,.16)", "rgba(60,35,25,.03)"]);
    part(y => { y.moveTo(3, 0); y.lineTo(w * .455, h * .57); y.quadraticCurveTo(w * .5, h * .63, w * .545, h * .57); y.lineTo(w - 3, 0); }, 20, 9, .42, [[0, 0, 0, h * .6], "rgba(255,255,255,.02)", "rgba(255,255,255,.2)"]);
    write(x, to(L, N), 0, h * .345, 620, 62, ink(col), KL); const z = 176; sh(x, 12, 7, .5); x.translate(0, h * .055); x.rotate(-.12); x.drawImage(HANA.seal(o.seal || 1, o.scol), -z / 2, -z / 2, z, z); x.restore();
  }
  function board(x, col, rot) { const w = 830, h = 1120; x.translate(W / 2, H / 2 + 14); x.rotate(rot); x.save(); sh(x, 52, 28, .42); x.drawImage(sheet(w, h, col), -w / 2, -h / 2); x.restore(); const g = x.createLinearGradient(-w / 2, 0, -w / 2 + 44, 0); g.addColorStop(0, "rgba(50,28,18,.24)"); g.addColorStop(.35, "rgba(50,28,18,.05)"); g.addColorStop(.5, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(-w / 2, -h / 2, 44, h); return [w, h]; }      // 二つ折りのカード。左が折り目
  function wreath(x, o, L, N, col) {
    x.save(); const [w, h] = board(x, col, .022), K = kinds(o), r = 270, n = 14; x.strokeStyle = gold(x, w, h); x.lineWidth = 3; x.strokeRect(-w / 2 + 58, -h / 2 + 40, w - 98, h - 80); x.lineWidth = 1.2; x.strokeRect(-w / 2 + 68, -h / 2 + 50, w - 118, h - 100);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; bloom(x, i % 3 === 1 ? "gypso" : "eucalyptus", 0, i % 2 && i % 3 !== 1 ? 1 : 0, 9 + Math.cos(a) * r * (i % 2 ? 1.12 : .93), Math.sin(a) * r * (i % 2 ? 1.12 : .93), 178, a + Math.PI * (i % 2 ? .86 : 1.05), .22); }
    if (K.length) for (let i = 0; i < n; i++) { const a = i / n * TAU + .3, f = K[i * 3 % K.length % K.length], q = K[(i + (i / K.length | 0)) % K.length], big = i % 2 === 0; bloom(x, q.s, q.c, q.v, 9 + Math.cos(a) * r * (big ? 1 : 1.05), Math.sin(a) * r * (big ? 1 : 1.05), FL[q.s].kind === "head" ? big ? 176 : 128 : 186, a + Math.PI * .62); }
    const T = to(L, N), cut = T.length > 8 ? Math.ceil(T.length / 2) : 0; if (cut) { write(x, T.slice(0, cut), 9, -34, 340, 52, ink(col), KL); write(x, T.slice(cut), 9, 34, 340, 52, ink(col), KL); } else write(x, T, 9, 0, 330, 58, ink(col), KL); x.restore();
  }
  function ribbon(x, o, L, N, col, rcol) {
    x.save(); const [w, h] = board(x, col, -.02), im = HANA.dye("ribbon", 0, rcol), bx = 0, by = -110, band = (a, b, c, d, up) => { x.save(); sh(x, 9, 4, .38); const g = up ? x.createLinearGradient(a, 0, a + c, 0) : x.createLinearGradient(0, b, 0, b + d); [[0, .22], [.12, -.1], [.45, -.02], [.7, .1], [.9, 0], [1, .26]].forEach(([q, v]) => g.addColorStop(q, v > 0 ? mix(rcol, "#2a1016", v) : mix(rcol, "#ffffff", -v))); x.fillStyle = g; x.fillRect(a, b, c, d); un(x); x.globalAlpha = .1; x.fillStyle = "#fff"; for (let i = 0; i < (up ? d : c); i += 5) up ? x.fillRect(a, b + i, c, 1.4) : x.fillRect(a + i, b, 1.4, d); x.restore(); };
    band(-w / 2, by - 37, w, 74, 0); band(bx - 37, -h / 2, 74, h, 1); const p = WAIST.ribbon ? WAIST.ribbon[0] : [.5, .2], k = 560 / im.width; x.save(); sh(x, 20, 11, .45); x.drawImage(im, bx - p[0] * im.width * k, by - p[1] * im.height * k, im.width * k, im.height * k); x.restore();
    const f = kinds(o); if (f.length) { spray(x, o, 250, 470, .74, -2.36); }
    x.save(); x.translate(-150, 335); x.rotate(-.05); sh(x, 14, 7, .36); x.drawImage(sheet(400, 128, "#fffaf0"), -200, -64); un(x); x.strokeStyle = gold(x, 400, 128); x.lineWidth = 2; x.strokeRect(-190, -54, 380, 108); write(x, to(L, N), 0, 2, 340, 50, "#4a3a34", KL); x.restore(); x.restore();
  }
  function pack(x, o) {      // 窓の中を、この花束の花でうめる（花びんや、花が少ない時）
    const K = kinds(o); if (!K.length) return; const P = []; for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) P.push([(c + (r & 1) / 2) * 138, r * 118]); P.forEach(([a, b], i) => bloom(x, i % 3 ? "eucalyptus" : "gypso", 0, i % 2 && i % 3 ? 1 : 0, a + 60, b + 50, 230, i * 1.9, .25)); P.sort((a, b) => Math.hypot(...b) - Math.hypot(...a)).forEach(([a, b], i) => { const f = K[i % K.length], hd = FL[f.s].kind === "head"; bloom(x, f.s, f.c, f.v, a + (i * 37 % 23) - 11, b + (i * 53 % 21) - 10, hd ? 150 + i * 17 % 46 : 210, (i * 29 % 9 - 4) * .13); });
  }
  function peep(x, o, L, N, col) {
    x.save(); const [w, h] = board(x, col, .018), s = 318, cy = -120; x.save(); x.translate(9, cy); heart(x, s); x.save(); x.clip(); x.fillStyle = "#f3e7d6"; x.fillRect(-w, -h, w * 2, h * 2);
    const fl = o.fl.filter(f => FL[f.s].kind === "head"), F = fl.length ? fl : o.fl, X = F.map(f => f.x), Y = F.map(f => f.y), lo = Math.min, hi = Math.max, mx = (lo(...X) + hi(...X)) / 2, my = (lo(...Y) + hi(...Y)) / 2, k = Math.min(1.5, 640 / hi(330, hi(...X) - lo(...X) + 110, hi(...Y) - lo(...Y) + 110)); if (o.mode === "wrap" && fl.length > 2) { x.save(); x.scale(k, k); x.translate(-mx, -my); HANA.bouquet(x, o, {}); x.restore(); } else pack(x, o);
    x.restore(); x.save(); heart(x, s); x.clip(); x.lineWidth = 24; x.strokeStyle = mix(col, "#2b1a14", .3); x.shadowColor = "rgba(40,20,12,.75)"; x.shadowBlur = 34; x.shadowOffsetX = 9; x.shadowOffsetY = 18; heart(x, s + 13); x.stroke(); x.restore();
    heart(x, s + 1); x.lineWidth = 5; x.strokeStyle = mix(col, "#ffffff", .5); x.stroke(); heart(x, s + 24); x.lineWidth = 2.4; x.strokeStyle = gold(x, 400, 400); x.stroke(); x.restore();
    write(x, to(L, N), 9, 335, 620, 74, ink(col), KL); x.save(); x.strokeStyle = gold(x, 200, 10); x.lineWidth = 2; x.beginPath(); x.moveTo(-111, 402); x.lineTo(-19, 402); x.moveTo(37, 402); x.lineTo(129, 402); x.stroke(); x.fillStyle = x.strokeStyle; x.translate(9, 402); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore(); x.restore();
  }
  function cover(x, o, L, N, S) { const c = WCOL[S.ccol].c; [null, envelope, wreath, ribbon, peep][S.cover](x, o, L, N, c, RCOL[S.ccol === 2 || S.ccol === 3 ? 0 : 2].c); }
  function open(x, w, h, col) { x.save(); x.rotate(.024); sh(x, 24, 12, .36); x.drawImage(sheet(w, h, col), -w / 2, -h / 2); x.restore(); }      // 手紙の下にしいた、ひらいた表紙

  // ---- 散らす物。まん中の花束にかぶらないように、はしに寄せる ----
  function tone(o) { const f = kinds(o)[0]; if (!f) return "#e58ba0"; const d = HANA.sprite(f.s, f.c, f.v).hit, s = [0, 0, 0]; let n = 0; for (let y = d.height * .08 | 0; y < d.height * .6; y++) for (let x = d.width * .1 | 0; x < d.width * .9; x++) { const i = (y * d.width + x) * 4; if (d.data[i + 3] > 200) { const v = [d.data[i], d.data[i + 1], d.data[i + 2]], m = Math.max(...v), z = m < 90 ? 0 : (m - Math.min(...v)) ** 2 * m / 1e6 + .01; n += z; for (let q = 0; q < 3; q++) s[q] += v[q] * z; } } return "#" + s.map(v => Math.round(v / (n || 1)).toString(16).padStart(2, "0")).join(""); }
  function scatter(x, o, k, low) {
    if (!k) return; const R = rnd(4021), base = tone(o), n = [0, 26, 17, 34, 60][k]; let used = [];
    for (let i = 0, g = 0; i < n && g < 900; g++) {
      const px = R() * W, py = R() * low, e = Math.min(px, W - px) / (W / 2), t = Math.min(py, low - py) / (low / 2); if (Math.min(e, t * 1.2) > .34 * (.4 + R())) continue; if (px < 330 && py < 80 || used.some(u => Math.hypot(u[0] - px, u[1] - py) < [0, 74, 96, 40, 34][k])) continue; used.push([px, py]); i++;
      const a = R() * TAU, z = .7 + R() * .6; x.save(); x.translate(px, py); x.rotate(a);
      if (k === 1) { x.scale(z * (.65 + R() * .35), z); sh(x, 9, 6, .34); const g = x.createLinearGradient(-14, -26, 14, 26); g.addColorStop(0, mix(base, "#ffffff", .5)); g.addColorStop(.6, base); g.addColorStop(1, mix(base, "#4a1420", .2)); x.fillStyle = g; x.beginPath(); x.moveTo(0, 30); x.bezierCurveTo(-31, 14, -28, -24, -6, -27); x.quadraticCurveTo(0, -20, 7, -28); x.bezierCurveTo(30, -22, 30, 15, 0, 30); x.fill(); un(x); x.globalAlpha = .16; x.strokeStyle = mix(base, "#4a1420", .5); for (let q = -2; q < 3; q++) { x.beginPath(); x.moveTo(0, 27); x.quadraticCurveTo(q * 10, 2, q * 8, -19 + Math.abs(q) * 3); x.stroke(); } }
      else if (k === 2) { const s = [["marguerite", 0], ["nemophila", 0], ["bluestar", 0], ["cosmos", 0]][R() * 4 | 0][0]; x.rotate(-a); const c = HANA.sprite(s, 0, 0), q = 78 * z, u = c.w; sh(x, 9, 6, .34); x.rotate(a); x.drawImage(c.a, -q / 2, -q / 2 * c.h / u, q, q * c.h / u); }
      else if (k === 3) { const r = 8 + z * 7 * (R() < .3 ? 1.25 : .8); x.rotate(-a); sh(x, 7, 5, .42); const g = x.createRadialGradient(-r * .35, -r * .4, r * .05, 0, 0, r); g.addColorStop(0, "#ffffff"); g.addColorStop(.35, "#f9f1ea"); g.addColorStop(.8, "#ddcdc4"); g.addColorStop(1, "#c4b0a8"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); }
      else { const c = [mix(base, "#ffffff", .25), "#e2bd6c", "#fffaf0", mix(base, "#ffffff", .6), "#9fc3b0"][R() * 5 | 0]; sh(x, 5, 3, .32); x.fillStyle = c; if (R() < .5) { x.beginPath(); x.ellipse(0, 0, 11 * z, 11 * z * (.6 + R() * .4), 0, 0, TAU); x.fill(); } else x.fillRect(-13 * z, -6 * z, 26 * z, 12 * z); }
      x.restore();
    }
  }
  // ---- ふち ----
  const tapes = [["#f3c9cf", "#e6a5b0"], ["#cfe0d3", "#a9c8b2"], ["#f4e0ad", "#e5c678"]];
  function tape(x, px, py, rot, i, len) { const [a, b] = tapes[i % 3], R = rnd(9 + i), h = 52; x.save(); x.translate(px, py); x.rotate(rot); const path = () => { x.beginPath(); x.moveTo(-len / 2, -h / 2); x.lineTo(len / 2, -h / 2); for (let q = 0; q <= 6; q++) x.lineTo(len / 2 + (q % 2 ? 5 : -2), -h / 2 + q * h / 6); for (let q = 6; q >= 0; q--) x.lineTo(-len / 2 + (q % 2 ? -5 : 2), -h / 2 + q * h / 6); x.closePath(); }; x.save(); sh(x, 6, 3, .28); x.globalAlpha = .9; x.fillStyle = a; path(); x.fill(); x.restore(); path(); x.clip(); x.fillStyle = b; x.globalAlpha = .6; if (i % 3 === 0) for (let q = -len; q < len; q += 26) { x.save(); x.translate(q, 0); x.rotate(.6); x.fillRect(-5, -h, 10, h * 2); x.restore(); } else if (i % 3 === 1) for (let q = -len / 2 + 13, j = 0; q < len; q += 20, j++) { x.beginPath(); x.arc(q, j % 2 ? 11 : -11, 5, 0, TAU); x.fill(); } else for (let q = -len / 2; q < len; q += 22) { x.globalAlpha = .4; x.fillRect(q, -h, 11, h * 2); x.fillRect(-len, -h / 2 + 12, len * 2, .6); } x.globalAlpha = .1; x.fillStyle = "#fff"; for (let q = 0; q < 30; q++) x.fillRect(-len / 2, -h / 2 + R() * h, len, 1); x.restore(); }
  function frame(x, o, k, low) {      // low：手紙の上のはし（表紙の絵では、画像の下のはし）
    x.save();
    if (k === 1) { const c = HANA.cv(W, H), y = c.getContext("2d"); y.drawImage(sheet(W, H, "#fffdf8"), 0, 0); y.globalCompositeOperation = "destination-out"; y.fillRect(36, 36, W - 72, H - 72); sh(x, 14, 5, .4); x.drawImage(c, 0, 0); }
    if (k === 2) { x.strokeStyle = gold(x, W, H); sh(x, 3, 1.5, .3); x.lineWidth = 4; const d = (m, r) => { x.beginPath(); x.moveTo(m + r, m); x.lineTo(W - m - r, m); x.arc(W - m, m, r, Math.PI, Math.PI / 2, true); x.lineTo(W - m, H - m - r); x.arc(W - m, H - m, r, -Math.PI / 2, Math.PI, true); x.lineTo(m + r, H - m); x.arc(m, H - m, r, 0, -Math.PI / 2, true); x.lineTo(m, m + r); x.arc(m, m, r, Math.PI / 2, 0, true); x.closePath(); x.stroke(); }; d(18, 40); x.lineWidth = 1.8; d(29, 40); }
    if (k === 3) { const c = HANA.cv(W, H), y = c.getContext("2d"), nx = 27, ny = 36, d = 40; y.fillStyle = "#fffdf8"; y.fillRect(0, 0, W, H); y.globalCompositeOperation = "destination-out"; y.fillRect(34, 34, W - 68, H - 68); y.globalCompositeOperation = "source-over"; const each = (m, f) => { for (let i = 0; i < nx; i++) { f((i + .5) * d, m, 0); f((i + .5) * d, H - m, 2); } for (let i = 0; i < ny; i++) { f(m, (i + .5) * d, 3); f(W - m, (i + .5) * d, 1); } }; each(34, (a, b) => { y.beginPath(); y.arc(a, b, 20.6, 0, TAU); y.fill(); }); y.globalCompositeOperation = "destination-out"; const dot = (a, b, r) => { y.beginPath(); y.arc(a, b, r, 0, TAU); y.fill(); }; each(36, (a, b) => { for (let q = 0; q < 6; q++) dot(a + Math.cos(q * TAU / 6) * 9, b + Math.sin(q * TAU / 6) * 9, 3); dot(a, b, 2.6); }); each(13, (a, b, f) => { y.beginPath(); y.ellipse(a, b, f % 2 ? 6 : 3.2, f % 2 ? 3.2 : 6, 0, 0, TAU); y.fill(); }); sh(x, 10, 5, .4); x.drawImage(c, 0, 0); }
    if (k === 4) { tape(x, W - 78, 74, .78, 0, 250); tape(x, 60, low - 70, -.8, 1, 230); tape(x, W - 60, low - 60, -.72, 2, 210); }
    if (k === 5) { spray(x, o, W + 26, -26, 1.12, Math.PI * .75); spray(x, o, -34, low + 4, .92, -Math.PI * .27); }
    x.restore();
  }
  return { cover, open, scatter, frame, W, H };
})();
