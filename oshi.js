/* 推し活の飾り：形にぬいた写真（ph〜）と、風船の文字（word）を、その場で作って描く。
   写真の飾り f = { s, c ふち, p 写真の名前, q [大きさ, 横, 縦] }、風船の文字 f = { s: "word", c 色, t 文字, l ならべ方 } */
const PH_SHAPE = { phHeart: ["ハート", 0], phStar: ["星", 0], phCircle: ["まる", 1], phCloud: ["くも", 1], phFlower: ["お花", 1], phCheki: ["しかく", 1] };
const PH_EDGE = [["白", "#fbf7f1"], ["ピンク", "#f3a9bd"], ["赤", "#c93a48"], ["オレンジ", "#ef9550"], ["黄", "#f2cf58"], ["緑", "#6faa78"], ["青", "#5b8fce"], ["紫", "#9a7ac6"], ["黒", "#3a3336"], ["金", "", 0], ["パール", "", 1], ["レース", "", 1]];
// 風船の色：[名前, 欄の丸の色, 使えるプラン, 暗い所から明るい所までの色]
const FOIL = [["金", "#d8a949", 0, ["#54320c", "#a06b1f", "#d6a548", "#f0d28a", "#fff6da"]], ["銀", "#c3c6cc", 0, ["#3f434b", "#80858f", "#b9bdc5", "#dfe2e7", "#ffffff"]],
  ["ローズゴールド", "#dba08f", 1, ["#5e2f2a", "#a8655a", "#dba08f", "#f3cdc0", "#fff3ee"]], ["ピンク", "#ee8fae", 1, ["#7a2745", "#cf5c84", "#ee8fae", "#fac4d4", "#fff1f5"]], ["赤", "#cb3142", 1, ["#4a0a14", "#99182a", "#cb3142", "#ea7f86", "#ffe3e2"]], ["黄", "#f0c93d", 1, ["#7a5206", "#cf9a18", "#f0c93d", "#fae58d", "#fffbe2"]], ["緑", "#4f9d6e", 1, ["#103a26", "#2c6f4a", "#4f9d6e", "#9ccfae", "#ebfaef"]], ["水色", "#7cc0dc", 1, ["#1f4f68", "#4892b4", "#7cc0dc", "#bbe2ef", "#f2fcff"]], ["青", "#3f6fc0", 1, ["#0f2351", "#28498f", "#3f6fc0", "#92b2e4", "#eaf2ff"]], ["紫", "#8d68bd", 1, ["#2d1850", "#634494", "#8d68bd", "#c2abdf", "#f6efff"]], ["白", "#f4eee8", 1, ["#8f8582", "#cbc2bd", "#ece5df", "#faf6f2", "#ffffff"]], ["黒", "#38343c", 1, ["#08070a", "#201d24", "#38343c", "#7d7884", "#e4e0ea"]]];
const WORD_LAY = ["よこ", "アーチ", "ゆらゆら", "たて"], WORD_MAX = 10;
for (const k in PH_SHAPE) { FL[k] = { n: PH_SHAPE[k][0] + "の写真", size: 235, cols: PH_EDGE.map(e => e[0]), own: 1, kind: "charm", charm: 1, made: "photo", m: PH_SHAPE[k][1], say: {} }; ORDER.push(k); IMG[k] = []; }
FL.word = { n: "風船の文字", size: 400, cols: FOIL.map(e => e[0]), own: 1, kind: "charm", charm: 1, made: "word", m: 0, say: {} }; ORDER.push("word"); IMG.word = [];

const OSHI = (() => {
  const TAU = Math.PI * 2, cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // ---- 形：まわりの点（-1〜1）----
  const even = (P, n) => { const L = [0]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const out = []; let j = 0; for (let i = 0; i < n; i++) { const t = L[P.length] * i / n; while (L[j + 1] < t) j++; const a = P[j], b = P[(j + 1) % P.length], u = (t - L[j]) / (L[j + 1] - L[j] || 1); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } return out; };
  const round = (P, r) => { const Q = even(P, 240); return Q.map((_, i) => { let x = 0, y = 0; for (let k = -r; k <= r; k++) { const q = Q[(i + k + 240) % 240]; x += q[0]; y += q[1]; } return [x / (2 * r + 1), y / (2 * r + 1)]; }); };
  const polar = f => Array.from({ length: 360 }, (_, i) => { const a = i / 360 * TAU - Math.PI / 2, r = f(a); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const PUFF = [[-.5, .18, .46], [.52, .2, .44], [-.2, -.26, .5], [.33, -.2, .46], [0, .28, .46]];
  const SHAPE = {
    phHeart: even(Array.from({ length: 360 }, (_, i) => { const t = i / 360 * TAU; return [Math.pow(Math.sin(t), 3) * 1.02, -(13 * Math.cos(t) - 3.4 * Math.cos(2 * t) - 1.6 * Math.cos(3 * t) - .7 * Math.cos(4 * t)) / 13.6 - .02]; }), 240),
    phStar: round(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? .62 : 1.16; return [Math.cos(a) * r, Math.sin(a) * r + .05]; }), 7),
    phCircle: even(polar(() => .95), 240),
    phCloud: round(polar(a => { let m = 0; const c = Math.cos(a), s = Math.sin(a); for (const [x, y, r] of PUFF) { const b = x * c + y * s, d = b * b - x * x - y * y + r * r; if (d > 0) m = Math.max(m, b + Math.sqrt(d)); } return m; }), 2),
    phFlower: even(polar(a => .76 + .24 * Math.pow(Math.abs(Math.cos((a + Math.PI / 2) * 2.5)), .8)), 240),
    phCheki: round([[-.8, -.98], [.8, -.98], [.8, .98], [-.8, .98]], 2),
  };
  const N = 440, R = 172, line = (x, P, k) => { x.beginPath(); P.forEach((p, i) => x[i ? "lineTo" : "moveTo"](N / 2 + p[0] * R * (k || 1), N / 2 + p[1] * R * (k || 1))); x.closePath(); };

  // ---- ふくらませる：形の中で膜を張った時の高さ（∇²u = -1 をとき、√2u が、丸い断面になる）----
  function inflate(c, turns) {
    const w = c.width, h = c.height, d = c.getContext("2d").getImageData(0, 0, w, h).data, A = new Float32Array(w * h), u = new Float32Array(w * h), I = [[], []]; for (let i = 0; i < A.length; i++) { A[i] = d[i * 4 + 3] / 255; const x = i % w, y = i / w | 0; if (A[i] > .5 && x && y && x < w - 1 && y < h - 1) I[(x + y) & 1].push(i); }
    for (let t = 0; t < turns; t++) for (const L of I) for (let j = 0; j < L.length; j++) { const i = L[j]; u[i] += 1.82 * ((u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + 1) / 4 - u[i]); }
    for (let i = 0; i < u.length; i++) u[i] = Math.sqrt(Math.max(0, 2 * u[i])); return { A, z: u, w, h };
  }
  const noise = (x, y) => { const f = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j); return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - v) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * v - .5; };
  const mix = (R, t) => { t = Math.min(.9999, Math.max(0, t)) * (R.length - 1); const j = t | 0, u = t - j; return [0, 1, 2].map(k => R[j][k] + (R[j + 1][k] - R[j][k]) * u); };
  // 高さの絵に、まわりの部屋の映りこみ（風船の銀紙）をつける
  function shade(M, ramp) {
    const { A, z, w, h } = M, c = cv(w, h), x = c.getContext("2d"), im = x.createImageData(w, h), RR = ramp.map(hex), top = z.reduce((m, v) => Math.max(m, v), 1);
    for (let i = 0; i < A.length; i++) {
      if (A[i] < .01) continue; const px = i % w, py = i / w | 0, g = (a, b) => (z[Math.max(0, Math.min(z.length - 1, a))] - z[Math.max(0, Math.min(z.length - 1, b))]) * .5;
      let gx = g(i + 1, i - 1) * .9, gy = g(i + w, i - w) * .9; const l = Math.hypot(gx, gy) + .001, e = 1 - Math.min(1, z[i] / (top * .85));
      { const tx = -gy / l, ty = gx / l, s = (px * tx + py * ty) / 7.5, k = noise(s, 3.1) * e * 1.05; gx += tx * k + noise(px / 26, py / 26) * .28; gy += ty * k + noise(px / 26 + 9, py / 26) * .28; }      // ふちによる細いしわと、面のゆるいゆがみ
      const n = 1 / Math.hypot(gx, gy, 1), nx = -gx * n, ny = -gy * n, rx = 2 * n * nx, ry = 2 * n * ny, rz = 2 * n * n - 1; let v;
      v = .5 - ry * .2 - rx * .07 - .27 * Math.exp(-Math.pow((ry - .34) / .2, 2)) + .16 * step(.55, .95, ry) + .36 * step(.8, .965, rx * -.42 + ry * -.6 + rz * .68) + .1 * step(.9, .98, rx * .62 + ry * -.2 + rz * .75);
      const q = mix(RR, v); for (let k = 0; k < 3; k++) im.data[i * 4 + k] = q[k]; im.data[i * 4 + 3] = A[i] * 255;
    }
    x.putImageData(im, 0, 0); return c;
  }

  // ---- 写真 ----
  const PIC = {};      // 名前 → { src, im }
  let changed = () => {};
  const key = id => "hanataba-p-" + id;
  function put(id, src) { if (PIC[id]) return PIC[id]; const o = PIC[id] = { src, im: null, t: Date.now() }, i = new Image(); o.wait = new Promise(ok => { i.onload = () => { o.im = i; wipe(id); changed(); ok(); }; i.onerror = ok; }); i.src = src; return o; }
  const used = o => o.fl.filter(f => f.p && PIC[f.p]).map(f => f.p);
  const wait = o => Promise.all([...used(o).map(id => PIC[id].wait), ...o.fl.filter(f => f.t).map(f => fontFor(f.t))]);
  function save(o) { let ok = true; for (const id of used(o)) if (!PIC[id].kept) { try { localStorage.setItem(key(id), PIC[id].src); PIC[id].kept = true; } catch (e) { if (!PIC[id].told) { PIC[id].told = true; ok = false; } } } return ok; }
  async function boot(live) {      // 使っていない写真は、開いた時に消す
    const all = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("hanataba-p-")) all.push(k); } for (const k of all) { const id = k.slice(11), src = localStorage.getItem(k); if (live.has(id) && /^data:image\/(jpeg|webp|png);base64,/.test(src)) put(id, src).kept = true; else localStorage.removeItem(k); } } catch (e) {} await Promise.all(Object.values(PIC).map(p => p.wait));
  }
  async function take(file) {      // えらんだ写真を、小さくして読みこむ
    const u = URL.createObjectURL(file), i = new Image(); try { await new Promise((ok, ng) => { i.onload = ok; i.onerror = ng; i.src = u; }); const k = Math.min(1, 720 / Math.max(i.naturalWidth, i.naturalHeight)), c = cv(i.naturalWidth * k, i.naturalHeight * k), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); const id = "p" + Math.random().toString(36).slice(2, 9); await put(id, c.toDataURL("image/jpeg", .82)).wait; return PIC[id].im ? id : null; } catch (e) { return null; } finally { URL.revokeObjectURL(u); }
  }
  const first = id => { const i = PIC[id].im; return [1, 0, i.height > i.width ? -.35 : 0]; };      // たての写真は、顔のある上の方から
  const face = (s, q) => s === "phHeart" && q[2] < 0 ? [q[0], q[1], -.6] : q;      // ハートは上がくぼんでいるので、顔を少し下げる
  function crop(im, q) { const [z, x, y] = q || [1, 0, 0], s = Math.min(im.width, im.height) / z; return { s, x: (im.width - s) / 2 * (1 + x), y: (im.height - s) / 2 * (1 + y) }; }
  function picture(x, f, at) { const p = PIC[f.p], [a, b, s] = at; if (p && p.im) { const c = crop(p.im, f.q); x.drawImage(p.im, c.x, c.y, c.s, c.s, a, b, s, s); } else { const g = x.createLinearGradient(a, b, a + s, b + s); g.addColorStop(0, "#fbe9e6"); g.addColorStop(1, "#e9dbe8"); x.fillStyle = g; x.fillRect(a, b, s, s); x.save(); x.globalAlpha = .55; x.fillStyle = "#fff"; x.translate(a + s / 2, b + s * .47); x.scale(.24, .24); x.translate(-N / 2, -N / 2); line(x, SHAPE.phHeart); x.fill(); x.restore(); } }
  // 写真をすり込んだ、銀紙の風船。まっ白な風船の絵の、しわ・つや・陰を、写真にもふちの色にもかける
  const NUM = Object.keys(PH_SHAPE), skins = {}, trims = {};
  function skin(s) {      // 風船の絵を、形の大きさに合わせる。L＝明るさ（1 がふつう）、A＝形
    if (skins[s]) return skins[s]; const im = HANA.kit.foil[NUM.indexOf(s)], X = SHAPE[s].map(p => p[0]), Y = SHAPE[s].map(p => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = (Math.max(...X) - x0) * R * 1.05, h = (Math.max(...Y) - y0) * R * 1.05, c = cv(N, N), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; const ax = N / 2 + (x0 + Math.max(...X)) / 2 * R - w / 2, ay = N / 2 + (y0 + Math.max(...Y)) / 2 * R - h / 2; x.drawImage(im, ax, ay, w, h);
    const d = x.getImageData(0, 0, N, N).data, A = new Float32Array(N * N), L = new Float32Array(N * N), V = []; for (let i = 0; i < A.length; i++) { A[i] = d[i * 4 + 3] / 255; L[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765; if (A[i] > .9 && i % 7 === 0) V.push(L[i]); } V.sort((p, q) => p - q); const m = V[V.length * .5 | 0]; for (let i = 0; i < L.length; i++) L[i] /= m;
    const K = cv(N, N), y = K.getContext("2d", { willReadFrequently: true }); y.drawImage(c, 0, 0); y.globalCompositeOperation = "destination-in"; for (let i = 0; i < 24; i++) y.drawImage(c, Math.cos(i / 24 * TAU) * 21, Math.sin(i / 24 * TAU) * 21); const k = y.getImageData(0, 0, N, N).data, M = new Float32Array(N * N); for (let i = 0; i < M.length; i++) M[i] = k[i * 4 + 3] / 255;      // 写真をすり込む所。ふちのしわの内がわ
    const cx = ax + w / 2, cy = ay + h / 2, at = Array.from({ length: 360 }, (_, i) => { const e = i / 360 * TAU; let r = R * 1.4; while (r > 5 && !(A[(cy + Math.sin(e) * r | 0) * N + (cx + Math.cos(e) * r | 0)] > .5)) r -= .7; return [cx + Math.cos(e) * r, cy + Math.sin(e) * r]; });
    return skins[s] = { A, L, M, at, m: 1 / m };
  }
  function trim(s, c) {      // 風船のまわりの飾り。under は風船のうしろ、over は手前
    const id = s + c; if (trims[id]) return trims[id]; const under = cv(N, N), over = cv(N, N), u = under.getContext("2d"), o = over.getContext("2d"), at = skin(s).at;
    if (PH_EDGE[c][0] === "レース") { const Q = even(at, 36), r = 21, G = u.createRadialGradient(N * .4, N * .3, 20, N / 2, N / 2, N * .6); G.addColorStop(0, "#fffdf9"); G.addColorStop(1, "#e9dfd6"); u.fillStyle = G; const P = Q.map(([x, y]) => { const dx = x - N / 2, dy = y - N / 2, l = Math.hypot(dx, dy) || 1; return [x + dx / l * 4, y + dy / l * 4, dx / l, dy / l]; }); P.forEach(([x, y]) => { u.beginPath(); u.arc(x, y, r, 0, TAU); u.fill(); }); u.globalCompositeOperation = "destination-out"; P.forEach(([x, y, dx, dy]) => { u.beginPath(); u.arc(x + dx * 11, y + dy * 11, 4.4, 0, TAU); u.fill(); [-1, 1].forEach(q => { const a = Math.atan2(dy, dx) + q; u.beginPath(); u.arc(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 2.2, 0, TAU); u.fill(); }); }); u.globalCompositeOperation = "source-over"; }
    if (PH_EDGE[c][0] === "パール") { const len = at.reduce((t, p, i) => { const q = at[(i + 1) % at.length]; return t + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0), n = Math.round(len / 25), r = 12.6; even(at, n).forEach(([x, y]) => { o.save(); o.shadowColor = "rgba(60,35,30,.45)"; o.shadowBlur = 5; o.shadowOffsetX = 1.5; o.shadowOffsetY = 3; const g = o.createRadialGradient(x - r * .32, y - r * .38, r * .05, x, y, r); g.addColorStop(0, "#fffefb"); g.addColorStop(.35, "#f6ece4"); g.addColorStop(.75, "#d9c8c0"); g.addColorStop(.93, "#b9a49f"); g.addColorStop(1, "#cdbbb3"); o.fillStyle = g; o.beginPath(); o.arc(x, y, r, 0, TAU); o.fill(); o.restore(); }); }
    return trims[id] = { under, over };
  }
  function photo(f) {
    const { A, L, M, m } = skin(f.s), { under, over } = trim(f.s, f.c), c = cv(N, N), x = c.getContext("2d", { willReadFrequently: true }), s = R * 2.06, a = N / 2 - s / 2; x.imageSmoothingQuality = "high"; picture(x, f, [a, a, s]); const P = x.getImageData(0, 0, N, N).data;
    const k = cv(N, N), y = k.getContext("2d"), o = x.createImageData(N, N), D = o.data, name = PH_EDGE[f.c][0], gold = name === "金" ? FOIL[0][3].map(hex) : null, col = hex(gold ? "#d6a548" : PH_EDGE[f.c][1] || "#fbf7f1");
    for (let i = 0; i < A.length; i++) {
      if (A[i] < .01) continue; const px = i % N, py = i / N | 0, q = i * 4, u = (px - N / 2) / R, v = (py - N / 2) / R, b = 1 + .07 * (u * u + v * v), sx = Math.max(a + 1, Math.min(a + s - 2, N / 2 + u * R * b)), sy = Math.max(a + 1, Math.min(a + s - 2, N / 2 + v * R * b)), j = ((sy | 0) * N + (sx | 0)) * 4, U = sx % 1, V = sy % 1, J = N * 4, t = M[i];      // ふくらんだ面なので、ふちに近いほど写真がちぢむ
      const l = L[i], dim = l < 1 ? Math.pow(l, 1.5) : 1, hi = Math.min(1, Math.max(0, (l - 1.01) / Math.max(.02, m - 1.01))) * .34, g = gold && mix(gold, .52 + (l - 1) * 2.2);
      for (let n = 0; n < 3; n++) { const e = gold ? g[n] : col[n] * dim, c4 = (P[j + n] * (1 - U) + P[j + 4 + n] * U) * (1 - V) + (P[j + J + n] * (1 - U) + P[j + J + 4 + n] * U) * V, w = (c4 * .9 + 12) * dim * [1, .975, .95][n], z = e + (w - e) * t; D[q + n] = z + (255 - z) * hi; } D[q + 3] = A[i] * 255;
    }
    x.clearRect(0, 0, N, N); y.putImageData(o, 0, 0); x.drawImage(under, 0, 0); x.drawImage(k, 0, 0); x.drawImage(over, 0, 0); return { a: c, size: FL[f.s].size };
  }

  // ---- 風船の文字 ----
  const G = 236, EM = 168, glyphs = {}, KANJI = /[^\u0020-\u30ff\uff00-\uffef]/; let kanji = null;
  const fontFor = t => !KANJI.test(t) || typeof document === "undefined" ? Promise.resolve() : kanji || (kanji = new Promise(ok => { const s = document.createElement("script"); s.src = "pop.js?v=2"; s.onload = () => { const f = new FontFace("HtPopK", "url(data:font/woff2;base64," + POP_KANJI + ")"); f.load().then(() => { document.fonts.add(f); for (const k in glyphs) if (KANJI.test(k)) delete glyphs[k]; wipe("word"); changed(); ok(); }, ok); }; s.onerror = ok; document.head.append(s); }));
  function glyph(ch, c) {
    const id = ch + c; if (glyphs[id]) return glyphs[id]; const m = cv(G, G), x = m.getContext("2d", { willReadFrequently: true }), F = EM + 'px "HtPop","HtPopK","HtMaru",sans-serif'; x.font = F; x.textBaseline = "alphabetic"; x.lineJoin = x.lineCap = "round"; const t = x.measureText(ch), a = Math.min(EM, t.width), ox = (G - t.width) / 2, oy = G / 2 + EM * .37, heart = /[♡♥❤]/.test(ch), print = q => { if (!heart) return q.strokeText(ch, ox, oy); q.beginPath(); SHAPE.phHeart.forEach((p, i) => q[i ? "lineTo" : "moveTo"](G / 2 + p[0] * EM * .43, G / 2 + p[1] * EM * .43)); q.closePath(); q.stroke(); }; x.lineWidth = KANJI.test(ch) && !heart ? 1 : 9; print(x); if (heart) x.fill(); else x.fillText(ch, ox, oy);
    const d = x.getImageData(0, 0, G, G).data; let l = G, r = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 90) { const q = (i >> 2) % G; if (q < l) l = q; if (q > r) r = q; }
    const out = cv(G, G), y = out.getContext("2d"), rp = FOIL[c][3]; y.font = F; y.lineJoin = "round"; y.strokeStyle = rp[1]; y.lineWidth = (KANJI.test(ch) ? 1 : 9) + 9; print(y); y.strokeStyle = rp[3]; y.globalAlpha = .55; y.lineWidth -= 3; print(y); y.globalAlpha = 1; y.drawImage(shade(inflate(m, 90), rp), 0, 0);      // うすい継ぎ目の上に、ふくらんだ文字
    if (Object.keys(glyphs).length > 80) for (const k in glyphs) { delete glyphs[k]; break; } return glyphs[id] = { im: out, l, r, w: r > l ? r - l + 4 : a * .5, blank: r <= l };
  }
  function word(f) {
    fontFor(f.t); const T = [...f.t], g = T.map(ch => glyph(ch, f.c)), l = f.l || 0, n = T.length, P = []; let x = 0;
    if (l === 3) g.forEach((q, i) => P.push([0, i * EM * .98, (i % 2 ? 1 : -1) * .05])); else { g.forEach((q, i) => { P.push([x + q.w / 2, 0, 0]); x += q.w * (q.blank ? .7 : 1.0) + 3; }); const m = x / 2; P.forEach((p, i) => { p[0] -= m; if (l === 1) { const rr = Math.max(330, x * .62), a = p[0] / rr; p[0] = Math.sin(a) * rr; p[1] = rr * (1 - Math.cos(a)); p[2] = a; } else if (l === 2) { p[1] = (i % 2 ? 1 : -1) * 17; p[2] = (i % 2 ? 1 : -1) * .13; } else p[2] = Math.sin(i * 2.4 + 1) * .045; }); }
    const X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X) - G / 2, y0 = Math.min(...Y) - G / 2, w = Math.max(...X) - x0 + G / 2, h = Math.max(...Y) - y0 + G / 2, k = Math.min(1, 1500 / Math.max(w, h)), c = cv(w * k, h * k), z = c.getContext("2d", { willReadFrequently: true }); z.imageSmoothingQuality = "high";
    g.forEach((q, i) => { z.save(); z.scale(k, k); z.translate(P[i][0] - x0, P[i][1] - y0); z.rotate(P[i][2]); z.shadowColor = "rgba(50,28,24,.42)"; z.shadowBlur = 9 * k; z.shadowOffsetX = 3 * k; z.shadowOffsetY = 6 * k; z.drawImage(q.im, -(q.blank ? G / 2 : (q.l + q.r) / 2), -G / 2); z.restore(); });
    return { a: c, size: Math.max(w, h) * Math.min(.78, 660 / Math.max(w, h)) };
  }

  // ---- 絵の置き場。同じ飾りは、1回だけ作る ----
  const made = new Map(); let finish = q => q;
  const id = f => FL[f.s].made === "word" ? ["word", f.c, f.l || 0, f.t].join("|") : [f.s, f.c, f.p || "", ...(f.q || []).map(v => v.toFixed(3))].join("|");
  function sprite(f) { const k = id(f); let q = made.get(k); if (q) return q; const m = FL[f.s].made === "word" ? word(f) : photo(f); q = { ...finish(m.a), size: m.size, id: "o" + k, foot: .5, footY: .5 }; if (made.size > 70) { const o = made.keys().next().value; DEPTH.drop("o" + o); made.delete(o); } made.set(k, q); return q; }
  function wipe(t) { for (const k of [...made.keys()]) if (k.includes(t)) { DEPTH.drop("o" + k); made.delete(k); } }

  // ---- 贈るリンクに入れる、小さく粗い写真 ----
  function slim(b) {      // 色の情報など、絵そのものではない所を取って軽くする
    const c = i => b.charCodeAt(i), le = v => String.fromCharCode(v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24);
    if (b.startsWith("RIFF")) { for (let i = 12; i + 8 < b.length; ) { const n = c(i + 4) | c(i + 5) << 8 | c(i + 6) << 16, e = i + 8 + n + (n & 1); if (b.slice(i, i + 4) === "VP8 ") { const d = b.slice(i, e); return "RIFF" + le(d.length + 4) + "WEBP" + d; } i = e; } return b; }
    let out = b.slice(0, 2), i = 2; while (i + 4 < b.length && c(i) === 255 && c(i + 1) !== 218) { const e = i + 2 + (c(i + 2) << 8 | c(i + 3)), m = c(i + 1); if (!(m >= 224 && m <= 239) && m !== 254) out += b.slice(i, e); i = e; } return out + b.slice(i);
  }
  function tiny(f, room) {      // room バイトにおさまる、いちばん細かい写真
    const p = PIC[f.p]; if (!p || !p.im) return null; const q = crop(p.im, f.q), webp = cv(2, 2).toDataURL("image/webp").startsWith("data:image/webp"), type = webp ? "image/webp" : "image/jpeg"; let last = "";
    for (const n of [120, 104, 88, 76, 64, 54, 46, 38, 30]) {
      const c = cv(n, n), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; let im = p.im, r = [q.x, q.y, q.s]; for (let s = q.s; s / 2 > n; ) { s /= 2; const t = cv(s, s); t.getContext("2d").drawImage(im, ...r, r[2], 0, 0, t.width, t.height); im = t; r = [0, 0, t.width]; } x.drawImage(im, ...r, r[2], 0, 0, n, n);
      if (f.s !== "phCheki") { const a = cv(1, 1); a.getContext("2d").drawImage(c, 0, 0, 1, 1); x.globalCompositeOperation = "destination-in"; x.save(); x.scale(n / (R * 2.06), n / (R * 2.06)); x.translate(-(N / 2 - R * 1.03), -(N / 2 - R * 1.03)); line(x, SHAPE[f.s], 1.03); x.fill(); x.restore(); x.globalCompositeOperation = "destination-over"; x.drawImage(a, 0, 0, n, n); }      // 形の外は見えないので、1色にして軽くする
      const o = cv(n, n); o.getContext("2d", { alpha: false }).drawImage(c, 0, 0); for (const v of [.6, .45, .32]) { const b = last = slim(atob(o.toDataURL(type, v).split(",")[1])); if (b.length <= room) return [...b].map(s => s.charCodeAt(0)); }
    }
    return [...last].map(s => s.charCodeAt(0));      // どうしてもおさまらない時は、いちばん粗い物
  }
  function untiny(a) {      // 届いた写真。画像の形式だけを受けつける
    const jpg = a[0] === 255 && a[1] === 216, webp = String.fromCharCode(...a.slice(0, 4)) === "RIFF"; if (!jpg && !webp) return null; let h = 7; for (const v of a) h = (h * 33 + v) >>> 0; const s = btoa(a.map(v => String.fromCharCode(v)).join("")), id = "g" + h.toString(36); put(id, "data:image/" + (jpg ? "jpeg" : "webp") + ";base64," + s); return id;
  }
  return { PIC, put, wait, save, boot, take, first, face, crop, sprite, tiny, untiny, fontFor, on: g => { changed = g; }, finisher: g => { finish = g; } };
})();
