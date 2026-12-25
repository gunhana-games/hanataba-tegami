/* 花束を描く部分。花束 b = { mode, wrap, wcol, pat, rib, rcol, bg, vase, fl:[{s,c,v,x,y,r,k,f}], alt:{} }
   座標は 横1000×縦1200 の「作業台」。x,y は花の絵のまん中、r は足す傾き、k は大きさ、f は左右反転 */
const W = 1000, H = 1200, TAU = Math.PI * 2;
const HANA = (() => {
  const imgs = {}, stubs = {}, tint = {}, kit = {}, kitTint = {};
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  const load = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  async function ready() {
    await Promise.all(Object.keys(IMG).flatMap(s => IMG[s].map(async ([d, , , e], v) => { (imgs[s] = imgs[s] || [])[v] = await load(d); if (e) stubs[s + v] = await load(e); })));
    await Promise.all(Object.keys(PLACE_IMG).map(async k => { kit[k] = await load(PLACE_IMG[k]); })); await Promise.all(Object.keys(KIT).map(async k => { kit[k] = Array.isArray(KIT[k]) ? await Promise.all(KIT[k].map(load)) : await load(KIT[k]); }));
  }

  // 花びら（ピンクで描いてある所）だけを、明るさの順に別の色へおきかえる。しべ・葉・茎は、そのまま残る
  function recolor(c, ramp) {
    const x = c.getContext("2d"), im = x.getImageData(0, 0, c.width, c.height), d = im.data, n = d.length / 4, w = new Float32Array(n), hist = new Float32Array(256); let sum = 0;
    for (let i = 0; i < n; i++) {
      const p = i * 4; if (d[p + 3] < 8) continue;
      const r = d[p], g = d[p + 1], b = d[p + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0; if (s < .02) continue;
      let h = mx === r ? (g - b) / (mx - mn) * 60 : mx === g ? 120 + (b - r) / (mx - mn) * 60 : 240 + (r - g) / (mx - mn) * 60; if (h < 180) h += 360;
      w[i] = step(282, 296, h) * (1 - step(368, 380, h)) * step(.02, .09, s);
      const L = (r * .3 + g * .59 + b * .11) | 0; if (w[i] > .5) { hist[L]++; sum++; }
    }
    let lo = 0, hi = 255, q = 0; for (; lo < 255 && q < sum * .02; lo++) q += hist[lo]; for (q = 0; hi > 0 && q < sum * .02; hi--) q += hist[hi];
    const R = ramp.map(hex);
    for (let i = 0; i < n; i++) if (w[i] > 0) {
      const p = i * 4, L = d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11, t = Math.min(1.08, Math.max(-.12, (L - lo) / (hi - lo || 1))) * (R.length - 1), j = Math.min(R.length - 2, Math.max(0, t | 0)), u = t - j;
      for (let k = 0; k < 3; k++) d[p + k] += (Math.min(255, Math.max(0, R[j][k] + (R[j + 1][k] - R[j][k]) * u)) - d[p + k]) * w[i];
    }
    x.putImageData(im, 0, 0);
  }
  // 1つの花の絵（色つき）と、下へ落とす影・さわった所を調べる小さな絵
  function body(a) {      // 飾りの絵に、落とす影と、さわった所を調べる絵をつける
    const q = 7, pad = 4, sh = cv(a.width / q + pad * 2, a.height / q + pad * 2), y = sh.getContext("2d"); y.imageSmoothingQuality = "high"; y.filter = "none";
    for (let i = 0; i < 12; i++) { y.globalAlpha = .16; y.drawImage(a, pad + Math.cos(i * TAU / 12) * 1.7, pad + Math.sin(i * TAU / 12) * 1.7, a.width / q, a.height / q); }
    y.globalAlpha = 1; y.globalCompositeOperation = "source-in"; y.fillStyle = "#2a1c1a"; y.fillRect(0, 0, sh.width, sh.height);
    const m = cv(a.width / 6, a.height / 6), z = m.getContext("2d"); z.drawImage(a, 0, 0, m.width, m.height); return { a, sh, q, pad, w: a.width, h: a.height, hit: z.getImageData(0, 0, m.width, m.height) };
  }
  OSHI.finisher(body);
  function sprite(s, c, v, f) {
    if (FL[s].made) return OSHI.sprite(f || { s, c, t: "" });
    const key = s + c + "_" + v; if (tint[key]) return tint[key];
    const im = imgs[s][v], a = cv(im.width, im.height), x = a.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const col = FL[s].cols[c]; if (col && RAMP[col] && !(col === "黒" && FL[s].own)) recolor(a, RAMP[col]);
    const q = 7, pad = 4, sh = cv(im.width / q + pad * 2, im.height / q + pad * 2), y = sh.getContext("2d"); y.imageSmoothingQuality = "high";
    for (let i = 0; i < 12; i++) { y.globalAlpha = .16; y.drawImage(im, pad + Math.cos(i * TAU / 12) * 1.7, pad + Math.sin(i * TAU / 12) * 1.7, im.width / q, im.height / q); }
    y.globalAlpha = 1; y.globalCompositeOperation = "source-in"; y.fillStyle = "#2a1c1a"; y.fillRect(0, 0, sh.width, sh.height);
    const m = cv(im.width / 6, im.height / 6), z = m.getContext("2d"); z.drawImage(im, 0, 0, m.width, m.height);
    const I = IMG[s][v]; return tint[key] = { a, sh, q, pad, w: im.width, h: im.height, foot: I[1], footY: I[2], hit: z.getImageData(0, 0, m.width, m.height), ...stub(s + v, I) };
  }
  // 切り離した短い茎の、太さと色を調べる（下へのばす茎を、同じ太さと色で描くため）
  function stub(id, I) {
    const st = stubs[id]; if (!st) return {}; const c = cv(st.width, st.height), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(st, 0, 0); const n = Math.max(3, st.height * .3 | 0), d = x.getImageData(0, st.height - n, st.width, n).data, s = [0, 0, 0]; let w = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { w++; for (let k = 0; k < 3; k++) s[k] += d[i + k]; }
    const col = m => "rgb(" + s.map(v => Math.min(255, v / (w || 1) * m) | 0) + ")"; return { st, sx: I[4], sy: I[5], sw: w / n, sc: [col(.7), col(1.06)] };
  }

  // 花束を束ねる点。花はここから扇のように開く
  const hub = b => b.mode === "vase" || b.mode === "stand" ? { x: 500, y: b.mode === "vase" ? 800 : 740 } : { x: 500, y: 892 };
  // 包み紙の大きさ。花が少ない時は小さく、ふえると育つ（花の場所から決まるので、保存はいらない）
  function wrapK(b) {
    if (b.mode !== "wrap") return 1; let k = .64, n = 0, t = 0; b.fl.forEach(f => { const F = FL[f.s]; if (F.charm) return; const up = 892 - f.y, dx = Math.abs(f.x - 500); if (F.kind === "head") { n++; t += up; k = Math.max(k, dx / 285, up / 672); } else k = Math.max(k, dx / (F.kind === "tall" ? 250 : 330), up / (F.kind === "tall" ? 677 : 697)); }); return Math.min(1, n ? Math.max(k, t / n / 455) : k);
  }
  const STAND = 1300;      // スタンドの布のすその高さ
  const RING = { x: 500, y: 560, r: 300 };
  // 花びんと、フラワースタンドの布。lip は口の形 [左, 右, はしの高さ, 手前のふち, おくのふち]（絵の中の割合）。茎と小花は、手前のふちより下を見せない
  const LIPS = { vase: [[.252, .773, .010, .023, .004], [.222, .688, .036, .044, .021], [.048, .955, .018, .029, .005]], stand: [[.2, .8, .06, .125], [.44, .55, .13, .15]] };
  function vessel(b) {
    if (b.mode === "vase") { const i = b.vase || 0, im = kit.vase[i], h = 452, w = im.width * h / im.height; return { im, id: "vase" + i, x: 500 - w * [.512, .455, .5][i], y: 696, w, h, lip: LIPS.vase[i] }; }
    if (b.mode === "stand") { const i = b.st || 0, im = dye("stand", i, WCOL[b.wcol].c), y = [520, 505][i], h = STAND - y, w = [740, 760][i]; return { im, id: "stand" + i, x: 500 - w * [.495, .492][i], y, w, h, lip: LIPS.stand[i] }; }
    return null;
  }
  const BACK = [[980, 14], [980], [980, 8], [1010, 0], [960, 0], [1050], [1030]];      // うしろの風船の [はば, 上の位置（なければ床に置く）]
  const sides = {};
  function side(v) {      // 絵の左右のはしを、上から順に調べた物
    if (sides[v.id]) return sides[v.id]; const c = cv(80, 40), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(v.im, 0, 0, 80, 40); const d = x.getImageData(0, 0, 80, 40).data, S = []; for (let j = 0; j < 40; j++) { let l = 80, r = -1; for (let i = 0; i < 80; i++) if (d[(j * 80 + i) * 4 + 3] > 120) { l = Math.min(l, i); r = Math.max(r, i + 1); } if (r > 0) S.push([l / 80, r / 80, (j + .5) / 40]); } return sides[v.id] = S;
  }
  function inside(x, v, dx, dy) {      // 口より下の、手前の面をさけて描く
    const X = q => v.x + dx + q * v.w, Y = q => v.y + dy + q * v.h, [l, r, e, f] = v.lip, S = side(v).filter(s => s[2] > f + .02); x.beginPath(); x.rect(-1500, -1500, 4000, 4500); x.moveTo(X(l), Y(e)); x.bezierCurveTo(X(l + (r - l) * .12), Y(f + (f - e) * .33), X(r - (r - l) * .12), Y(f + (f - e) * .33), X(r), Y(e)); S.forEach(s => x.lineTo(X(s[1]), Y(s[2]))); [...S].reverse().forEach(s => x.lineTo(X(s[0]), Y(s[2]))); x.closePath(); x.clip("evenodd");
  }
  function lean(b, f) {
    if (FL[f.s].charm) return 0; if (b.mode === "crown") return Math.atan2(f.y - RING.y, f.x - RING.x) + Math.PI / 2;
    const h = hub(b), a = Math.atan2(f.x - h.x, Math.max(120, h.y - f.y)); return a * (FL[f.s].kind === "head" ? .62 : .9);
  }
  const sizeOf = f => FL[f.s].made ? sprite(f.s, f.c, f.v, f).size : FL[f.s].size;
  const scaleOf = f => { const sp = sprite(f.s, f.c, f.v, f); return sizeOf(f) * f.k / Math.max(sp.w, sp.h); };
  const angle = (b, f) => lean(b, f) + f.r + (f.sw || 0);
  function footAt(b, f) { const sp = sprite(f.s, f.c, f.v), k = scaleOf(f), a = angle(b, f), px = (sp.foot - .5) * sp.w * k * (f.f ? -1 : 1), py = (sp.footY - .5) * sp.h * k - 3; return { x: f.x + px * Math.cos(a) - py * Math.sin(a), y: f.y + px * Math.sin(a) + py * Math.cos(a), a }; }

  // 茎。花の絵から切り離した短い茎もここで描くので、ほかの花の前に茎が出ない
  function stem(x, b, f, H) {
    if (FL[f.s].charm) return; const h = hub(b), p = footAt(b, f), sp = sprite(f.s, f.c, f.v), k = scaleOf(f) * (f.pop == null ? 1 : f.pop), woody = FL[f.s].woody, t = sp.st ? Math.min(13, Math.max(6.5, sp.sw * scaleOf(f))) : FL[f.s].kind === "head" ? 9 : 6;
    const V = b.mode === "vase" && vessel(b), pot = V || b.mode === "stand", mx = V ? V.x + (V.lip[0] + V.lip[1]) / 2 * V.w : h.x, room = V ? (V.lip[1] - V.lip[0]) / 2 * V.w - t * 1.6 : 42, ex = pot ? mx + room * Math.tanh((f.x - mx) / 190) : h.x + (f.x - h.x) * .05, ey = V ? V.y + V.lip[3] * V.h + 5 : h.y + (pot ? -70 : 30);      // 花びんの茎は、口の中へ集めてから下ろす
    if (p.y <= ey - 10) {
      const d = (ey - p.y) * .45, path = () => { x.beginPath(); x.moveTo(p.x, p.y - 2); x.bezierCurveTo(p.x - Math.sin(p.a) * d, p.y + Math.cos(p.a) * d, ex + (p.x - ex) * .15, ey - d * .6, ex, ey); }, C = H ? [DEPTH.grey(.26), DEPTH.grey(.32)] : sp.st ? sp.sc : woody ? ["#4a3324", "#7d5f47"] : ["#33491f", "#6d8d46"];
      x.lineCap = "butt"; path(); x.lineWidth = t; x.strokeStyle = C[0]; x.stroke();
      x.save(); x.translate(-t * .14, 0); path(); x.lineWidth = t * .56; x.strokeStyle = C[1]; x.stroke(); x.restore();
    }
    if (sp.st) { x.save(); x.translate(f.x, f.y); x.rotate(angle(b, f)); x.scale(k * (f.f ? -1 : 1), k); x.drawImage(H ? DEPTH.tall(sp.st, "st" + f.s + f.v, .28, .08) : sp.st, sp.sx - sp.w / 2, sp.sy - sp.h / 2, sp.st.width, sp.st.height); x.restore(); }
  }
  // 花の高さ：花束のまん中ほど手前に、小花と背の高い花は奥に
  function rise(b, f) {
    const F = FL[f.s]; if (F.charm) return .92; if (b.mode === "crown") return F.kind === "head" ? .34 : .2; const d = Math.min(1, Math.hypot((f.x - 500) / 350, (f.y - 440) / 330));
    return (F.kind === "head" ? .4 + .4 * Math.sqrt(1 - d * d * .9) : F.kind === "spray" ? .34 + .16 * (1 - d) : .24 + .12 * (1 - d)) + (f.up || 0);
  }
  function flower(x, b, f, dim, o) {
    if (o && o.H) { const sp = sprite(f.s, f.c, f.v, f), mk = FL[f.s].made, k = scaleOf(f) * (f.pop == null ? 1 : f.pop), hd = FL[f.s].kind === "head"; x.save(); x.translate(f.x, f.y); x.rotate(angle(b, f)); x.scale(k * (f.f ? -1 : 1), k); x.drawImage(mk ? DEPTH.tall(sp.a, sp.id, .9, mk === "word" ? .2 : .34, "puff") : DEPTH.tall(imgs[f.s][f.v], f.s + "_" + f.v, rise(b, f), Math.min(.4, FL[f.s].size * f.k / 230 * (hd ? .36 : .2))), -sp.w / 2, -sp.h / 2, sp.w, sp.h); x.restore(); return; }
    const sp = sprite(f.s, f.c, f.v, f), k = scaleOf(f) * (f.pop == null ? 1 : f.pop), a = angle(b, f);
    x.save(); x.translate(f.x, f.y);
    x.save(); x.translate(5, 13); x.rotate(a); x.scale(k * (f.f ? -1 : 1), k); x.globalAlpha = dim ? .2 : o && o.lit ? .26 : .5; x.drawImage(sp.sh, (-sp.w / 2) - sp.pad * sp.q, (-sp.h / 2) - sp.pad * sp.q, sp.sh.width * sp.q, sp.sh.height * sp.q); x.restore();
    x.rotate(a); x.scale(k * (f.f ? -1 : 1), k); x.globalAlpha = 1; x.drawImage(sp.a, -sp.w / 2, -sp.h / 2); x.restore();
  }

  // 白い紙やリボンに、色と柄をかける
  function dye(name, i, color, pat) { pat = pat || 0;
    const key = [name, i, color, pat].join(); if (kitTint[key]) return kitTint[key];
    const im = kit[name][i], c = cv(im.width, im.height), x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const o = x.getImageData(0, 0, c.width, c.height), d = o.data, C = hex(color).map(v => Math.max(v, 6) / 255), dark = 1 - Math.max(...C), g = name === "ribbon" ? 1.35 : name === "balloons" ? .7 : name === "wrap2" ? 1 : 1.12, tone = (C, dark) => Array.from({ length: 256 }, (_, v) => { const l = Math.pow(v / 255, g), up = Math.max(0, l - .8) * (.35 + dark * .5); return C.map(q => { const p = Math.pow(q, 1 + (1 - l) * .9) * Math.pow(l, .8); return (p + (1 - p) * up) * 255; }); }), T = tone(C, dark), W = name === "stand" && tone(hex(WCOL[0].c).map(v => v / 255), 0);      // 陰は灰色にせず、その色の濃い色にする（色がにごらない）
    for (let q = 0; q < d.length; q += 4) if (d[q + 3]) { if (W) { const m = Math.min(1, Math.max(0, (d[q] - d[q + 2]) / (d[q] + 1) / .3)), a = T[d[q]], w = W[d[q]]; for (let u = 0; u < 3; u++) d[q + u] = w[u] + (a[u] - w[u]) * m; continue; } const t = T[(d[q] * 77 + d[q + 1] * 151 + d[q + 2] * 28) >> 8]; d[q] = t[0]; d[q + 1] = t[1]; d[q + 2] = t[2]; } x.putImageData(o, 0, 0);
    if (pat) pattern(x, c, name, i, pat);
    x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0);
    if (Object.keys(kitTint).length > 24) for (const k in kitTint) { delete kitTint[k]; break; }
    return kitTint[key] = c;
  }
  // 柄は、束ねる点から扇形に広げる（紙のたたみ方に沿って見える）
  function pattern(x, c, name, i, pat) {
    const o = WAIST[name][i], ox = o[0] * c.width, oy = o[1] * c.height + 60; x.save(); x.globalCompositeOperation = "multiply"; x.translate(ox, oy);
    const p = PATS[pat]; x.fillStyle = x.strokeStyle = p.c;
    if (p.k === "stripe" || p.k === "check") for (let a = -90; a < 270; a += 4.6) { x.save(); x.rotate(a * Math.PI / 180); x.globalAlpha = p.k === "check" ? .45 : .8; x.beginPath(); x.moveTo(0, 0); x.lineTo(-13, -1100); x.lineTo(13, -1100); x.fill(); x.restore(); }
    if (p.k === "check") for (let r = 60; r < 1200; r += 52) { x.globalAlpha = .45; x.lineWidth = 22; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
    if (p.k === "dot") for (let r = 90, j = 0; r < 1200; r += 44, j++) { const n = Math.round(r * TAU / 52); for (let q = 0; q < n; q++) { const a = (q + (j % 2) / 2) / n * TAU; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 8, 0, TAU); x.fill(); } }
    if (p.k === "news") { x.rotate(i ? .5 : -.12); x.globalAlpha = .62; x.textAlign = "left"; for (let col = -6; col < 6; col++) for (let l = 0; l < 64; l++) { const big = (l * 7 + col * 5) % 19 === 0; x.font = (big ? "700 30px " : "400 13px ") + "Georgia,serif"; x.fillText(NEWS[(l * 3 + col * 11 + 660) % NEWS.length], col * 190, -1150 + l * 21, 176); if (big) l++; } }
    x.restore();
  }
  const put = (x, im, wx, wy, px, py, sx, sy) => x.drawImage(im, px - wx * im.width * sx, py - wy * im.height * sy, im.width * sx, im.height * sy);

  function backdrop(x, b, w, h) {      // 部屋の背景。画面いっぱいに広げる
    const t = BGS[b.bg] || BGS[0], im = kit[t.img || "bg1"], k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; x.drawImage(im, (w - iw) / 2, h - ih, iw, ih);
    if (t.c) { x.save(); x.globalCompositeOperation = "multiply"; x.fillStyle = t.c; x.fillRect(0, 0, w, h); x.restore(); }
  }
  // 花束そのもの。hot（花の組の名前）があれば、ほかの花を暗くして、その花だけを目立たせる
  function bouquet(x, b, o) {
    o = o || {}; const h = hub(b), hot = o.hot, on = f => !hot || f.s + f.c === hot; let n = b.fl.length; while (n && FL[b.fl[n - 1].s].charm) n--; const fl = b.fl.slice(0, n), top = b.fl.slice(n);      // いちばん手前の飾りは、紙やリボンの上にもつけられる
    const wk = o.wk || wrapK(b), pot = vessel(b); let ox = 0, oy = 0; const eye = z => o.eye ? [o.eye[0] * z, o.eye[1] * z] : [0, 0], sheetOf = (im, id, base, amp, kind, g, px, py, z) => { const t = o.H ? DEPTH.tall(im, id, base, amp, kind) : im, r = im.width / t.width, [dx, dy] = eye(z); put(x, t, g[0], g[1], px + dx, py + dy, g[2] * r * wk, g[3] * im.height / t.height * wk); };      // eye＝見る角度。高い物ほど大きくずれる
    if (b.mode === "wrap") {
      const w = "wrap" + b.wrap, g = WAIST[w], col = WCOL[b.wcol].c, pat = b.pat;
      if (!o.place) { soft(x, 500, 892 + 258 * wk, 330 * wk, 40 * wk, .28); soft(x, 500 + 60 * wk, 892 - 332 * wk, 460 * wk, 500 * wk, .13); }
      sheetOf(dye(w, 0, col, pat), w + 0, .04, .2, "cup", g[0], h.x, h.y, .12);
    } else if (pot) {
      if (!o.place) { soft(x, 520, pot.y + pot.h - 6, pot.w * .8, 34, .4); soft(x, 580, 560, 400, 420, .1); }
      if (b.mode === "stand" && b.back) { const i = b.back - 1, im = dye("balloons", i, RCOL[b.rcol].c), [W2, top] = BACK[i], H2 = im.height * W2 / im.width; [ox, oy] = eye(.1); x.drawImage(o.H ? DEPTH.tall(im, "balloons" + i, .03, .3) : im, 500 - W2 / 2 + ox, (top == null ? STAND - H2 : top) + oy, W2, H2); }
      [ox, oy] = eye(.6); x.drawImage(o.H ? DEPTH.tall(pot.im, pot.id, .1, b.mode === "stand" ? .5 : .72, "tube") : pot.im, pot.x + ox, pot.y + oy, pot.w, pot.h);
      const [l, r, e, f, k] = pot.lip, mx = pot.x + ox + (l + r) / 2 * pot.w, rx = (r - l) / 2 * pot.w; if (b.mode === "vase") { x.save(); x.beginPath(); x.ellipse(mx, pot.y + oy + e * pot.h, rx, (e - k) * pot.h, 0, Math.PI, TAU); x.ellipse(mx, pot.y + oy + e * pot.h, rx, (f - e) * pot.h, 0, 0, Math.PI); x.fillStyle = o.H ? DEPTH.grey(.1) : "rgba(46,34,28,.72)"; x.fill(); x.restore(); }      // 口の中は暗い
    } else ringBase(x, o.place, o.H);
    if (b.mode === "stand") collar(x, pot, ox, oy, o.H);
    const into = (f, g) => { if (!pot || f && FL[f.s].kind === "head") return g(); x.save(); inside(x, pot, ox, oy); g(); x.restore(); };
    if (b.mode !== "crown" && !o.bare) into(null, () => { if (b.mode === "vase") { x.beginPath(); x.rect(-1500, -1500, 4000, 1500 + pot.y + oy + pot.lip[3] * pot.h + 2); x.clip(); } fl.forEach(f => stem(x, b, f, o.H)); }); if (b.mode === "stand") cuff(x, pot, ox, oy, o.H);      // 口より下では、花びんの外に茎を出さない
    if (hot) { fl.forEach(f => { if (!on(f)) into(f, () => flower(x, b, f, 1, o)); }); if (!o.H) veil(x, b); fl.forEach(f => { if (on(f)) into(f, () => flower(x, b, f, 0, o)); }); }
    else fl.forEach(f => into(f, () => flower(x, b, f, 0, o)));
    if (b.mode === "wrap") {
      const w = "wrap" + b.wrap, g = WAIST[w][1]; sheetOf(dye(w, 1, WCOL[b.wcol].c, b.pat), w + 1, .26, .48, "tube", g, h.x, h.y, .55);
    }
    if (!pot && b.rib) { const im = dye("ribbon", b.rib - 1, RCOL[b.rcol].c), k = (o.tie == null ? 1 : o.tie) * [.62, .66, .62][b.rib - 1] * Math.pow(wk, .8), y = b.mode === "crown" ? RING.y + RING.r + 6 : h.y; const top = [.19, .2, .13][b.rib - 1]; const hi = b.mode === "crown" ? .56 : .94, t = o.H ? DEPTH.tall(im, "rib" + b.rib, hi, .32) : o.lit ? matte(im) : im, m = im.width / t.width, [dx, dy] = eye(hi); if (o.drape) drape(x, t, top, 500 + dx, y + dy, k * m, o.drape); else put(x, t, .5, top, 500 + dx, y + dy, k * m, k * m); }
    top.forEach(f => flower(x, b, f, 0, o));
  }
  function matte(im) {      // サテンのつやをおさえた、布らしいリボン。全体の平均の色を、うすく重ねる
    const m = matte.c || (matte.c = new WeakMap()); let c = m.get(im); if (c) return c; const s = cv(24, 24), z = s.getContext("2d", { willReadFrequently: true }); z.drawImage(im, 0, 0, 24, 24); const d = z.getImageData(0, 0, 24, 24).data, t = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) { n += d[i + 3]; for (let j = 0; j < 3; j++) t[j] += d[i + j] * d[i + 3]; }
    c = cv(im.width, im.height); const y = c.getContext("2d"); y.drawImage(im, 0, 0); y.globalCompositeOperation = "source-atop"; y.globalAlpha = .42; y.fillStyle = "rgb(" + t.map(v => Math.min(255, v / n * 1.06) | 0) + ")"; y.fillRect(0, 0, c.width, c.height); m.set(im, c); return c;
  }
  function drape(x, im, top, px, py, k, bend) {      // 寝かせた時のリボン：結び目から先を、机の上でゆるく曲げる
    const h = im.height, w = im.width, pad = w * .4, z = w / 420, c = drape.c || (drape.c = new WeakMap()), at = Math.round(bend * 12) / 12; let e = c.get(im); if (!e || e.at !== at) { const t = cv(w + pad * 2, h), y = t.getContext("2d"); for (let i = 0; i < h; i++) { const u = Math.max(0, (i / h - top - .14) / (.86 - top)); y.drawImage(im, 0, i, w, 1, pad + at * z * (Math.sin(u * 3.4) * 42 + u * u * 120), i, w, 1); } e = { at, t }; c.set(im, e); }
    x.drawImage(e.t, px - (w / 2 + pad) * k, py - top * h * k, e.t.width * k, h * k);
  }

  // ---- 完成画面：花束を置く所。place 0 白い机 / 1 リネンの布 / 2 えらんだ背景 / 3 浮かべる。tilt は寝かせる向き ----
  // 机と布は、真上から見た絵。花束の絵には奥行きがないので、真上から見た机に寝かせると、向きが合う
  const EDGE = { frontWhite: .606, bg1: .797, bg2: .812, bg3: .802 }, AIRY = { bg2: "#5a668f", bg3: "#dcc7ac" };
  const pose = b => b.mode === "stand" ? "stand" : b.place === 3 ? "float" : b.place === 2 ? (b.mode === "crown" ? "wall" : "stand") : b.mode === "vase" ? "stand" : "top";
  const HULL = { wrap: [[95, 330], [105, 200], [215, 95], [500, 25], [785, 95], [895, 200], [905, 330], [830, 560], [640, 1195], [360, 1195]], vase: [[130, 240], [300, 70], [700, 70], [870, 240], [860, 500], [710, 1150], [290, 1150]], stand: [[60, 300], [200, 30], [800, 30], [940, 300], [900, 700], [880, 1306], [120, 1306], [100, 700]], crown: [[110, 560], [220, 270], [500, 150], [780, 270], [890, 560], [780, 850], [600, 1160], [400, 1160], [220, 850]] };
  function backBox(b) { const [W2, top] = BACK[b.back - 1], im = kit.balloons[b.back - 1], H2 = im.height * W2 / im.width, y = top == null ? STAND - H2 : top; return [[500 - W2 / 2, y + H2 * .3], [500 + W2 / 2, y + H2 * .3], [500, y]]; }      // うしろの風船も、枠の中に入れる
  function fit(b, r, turn) {      // 花束が、決めた枠にちょうど入る大きさと位置
    const c = Math.cos(turn), s = Math.sin(turn), wk = wrapK(b), P = HULL[b.mode].map(p => b.mode === "wrap" ? [500 + (p[0] - 500) * wk, 892 + (p[1] - 892) * wk] : p).concat(b.fl.map(f => [f.x + (f.x < 500 ? -60 : 60), f.y - 50]), b.mode === "stand" && b.back ? backBox(b) : []).map(([x, y]) => [x * c - y * s, x * s + y * c]), xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.min((r.r - r.l) / (x1 - x0), (r.b - r.t) / (y1 - y0)); return { k, c, s, x: (r.l + r.r) / 2 - (x0 + x1) / 2 * k, y: (r.t + r.b) / 2 - (y0 + y1) / 2 * k };
  }
  function shade(id, im, w, h, div, blur) {      // 花束の形そのままの、ぼけた影
    const c = shade[id] || (shade[id] = cv(1, 1)), y = c.getContext("2d"), W2 = Math.ceil(w / div), H2 = Math.ceil(h / div); if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; } y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, W2, H2); y.shadowColor = "#3a2b2a"; y.shadowBlur = blur / div; y.shadowOffsetX = W2 * 2; y.drawImage(im, -W2 * 2, 0, W2, H2); return c;
  }
  // 花束を作っている間に、完成画面で使う高さの絵を1つずつ用意しておく（完成した時に止まらないように）
  function warm(b) {
    if (!DEPTH.ok()) return; const L = b.fl.map(f => { if (!FL[f.s].made) return [imgs[f.s][f.v], f.s + "_" + f.v]; const sp = sprite(f.s, f.c, f.v, f); return [sp.a, sp.id, "puff"]; }); b.fl.forEach(f => { const st = stubs[f.s + f.v]; if (st) L.push([st, "st" + f.s + f.v]); });
    if (b.mode === "wrap") { const w = "wrap" + b.wrap; L.push([kit[w][0], w + 0, "cup"], [kit[w][1], w + 1, "tube"]); } if (b.mode === "vase") L.push([kit.vase[b.vase || 0], "vase" + (b.vase || 0), "tube"]); else if (b.mode === "stand") { L.push([kit.stand[b.st || 0], "stand" + (b.st || 0), "tube"]); if (b.back) L.push([kit.balloons[b.back - 1], "balloons" + (b.back - 1)]); } else if (b.rib) L.push([kit.ribbon[b.rib - 1], "rib" + b.rib]);
    const t = L.find(q => !DEPTH.has(q[1])); if (t) DEPTH.map(t[0], t[1], t[2] || "petal");
  }
  // o: hot 目立たせる花 / tie リボン / lay 置く動き(0〜1) / t 秒 / layer 花束を描いておく紙 / keep 前に描いた花束を使う
  function stage(x, b, w, h, rect, o) {
    const how = pose(b), up = 1 - (o.lay == null ? 1 : o.lay), sg = [1, -1, 0][b.tilt || 0], A = o.low || (rect.r - rect.l) / (rect.b - rect.t) > 1.42 ? .98 : .56, turn = how === "top" && b.mode === "wrap" ? sg * A * (1 - up * .8) : how === "top" ? sg * .16 : how === "float" ? sg * .1 : 0, v = fit(b, rect, how === "top" && b.mode === "wrap" ? sg * A : turn), t = BGS[b.bg] || BGS[0];
    if (up && how !== "stand") { const cx = 500, cy = 600, k = v.k * (1 + up * .1), f = fit(b, rect, sg * A), c = Math.cos(turn), s = Math.sin(turn), at = how === "top" && b.mode === "wrap" ? f : v, px = at.x + (cx * at.c - cy * at.s) * at.k, py = at.y + (cx * at.s + cy * at.c) * at.k; Object.assign(v, { k, c, s, x: px - (cx * c - cy * s) * k, y: py - (cx * s + cy * c) * k }); }
    // 置く所
    const base = b.mode === "stand" ? STAND : b.mode === "vase" ? 1146 : b.mode === "wrap" ? 892 + 236 * wrapK(b) : 1128, foot = v.y + base * v.k; x.save(); x.imageSmoothingQuality = "high";
    if (how === "float") { const col = hex(t.c || AIRY[t.img] || "#ece3d8"), g = x.createRadialGradient(w * .38, h * .3, 0, w * .5, h * .5, Math.hypot(w, h) * .62), m = (q, u) => "rgb(" + col.map(n => Math.min(255, n + (255 - n) * u) * q | 0) + ")"; g.addColorStop(0, m(1, .55)); g.addColorStop(.55, m(1, .12)); g.addColorStop(1, m(.86, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    else {
      const n = b.place === 2 ? t.img || "bg1" : how === "top" ? (b.place ? "topLinen" : "topWhite") : "frontWhite", im = kit[n], iw = im.width, ih = im.height;
      if (how === "top") { const k = Math.max(w / iw, h / ih); x.drawImage(im, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k); }
      else { const e = EDGE[n], E = how === "wall" ? h * 1.02 : Math.min(h * .93, foot - 150 * v.k), k = Math.max(w / iw, E / (e * ih), (h - E) / ((1 - e) * ih)); x.drawImage(im, (w - iw * k) / 2, E - e * ih * k, iw * k, ih * k); }
      if (t.c) { x.globalCompositeOperation = "multiply"; x.globalAlpha = how === "top" ? .6 : 1; x.fillStyle = t.c; x.fillRect(0, 0, w, h); }
    }
    x.restore(); if (o.bare) return how;
    // 花束
    const z0 = o.rough || 1, lw = Math.round(w * z0), lh = Math.round(h * z0), L = o.layer || cv(lw, lh); if (!o.keep) {
      if (L.width !== lw || L.height !== lh) { L.width = lw; L.height = lh; }
      const y = L.getContext("2d"); y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, L.width, L.height); y.imageSmoothingQuality = "high"; y.setTransform(v.k * v.c * z0, v.k * v.s * z0, -v.k * v.s * z0, v.k * v.c * z0, v.x * z0, v.y * z0);
      const q = how === "top" && b.mode === "wrap" ? 1 - up : 0, soften = q ? { ...b, fl: b.fl.map(f => { const u = (f.x - 500) / 400, kd = FL[f.s].kind; return kd === "charm" ? f : { ...f, x: f.x + u * (kd === "head" ? 8 : 24) * q, y: f.y + Math.abs(u) * (kd === "head" ? 4 : 20) * q, r: f.r + (u * (kd === "head" ? .06 : .2) - sg * .05) * q }; }) } : b;      // 寝かせると、外がわの花がしなっと開く
      const lit = DEPTH.ok(), e = o.eye && lit ? [-(o.eye[0] * v.c + o.eye[1] * v.s) * 44, -(o.eye[1] * v.c - o.eye[0] * v.s) * 44] : null, N = soften.fl.length || 1;
      const seen = { ...soften, fl: soften.fl.map((f, i) => { const g = { ...f, up: i / N * .07 }, z = rise(b, g) + .15; if (e) { g.x += e[0] * z; g.y += e[1] * z; } if (lit) g.k *= 1 + (z - .75) * .16; return g; }) }, q2 = { wk: wrapK(b), hot: o.hot, tie: o.tie, place: 1, drape: how === "top" ? (sg || 1) * (1 - up) : 0, eye: e, lit };
      bouquet(y, seen, q2); shade.n = L; shade("near", L, w, h, 3, 26 * v.k); shade("far", L, w, h, 6, 100 * v.k); stage.lit = lit;
      if (lit) { const Q = stage.H || (stage.H = cv(1, 1)); if (Q.width !== L.width || Q.height !== L.height) { Q.width = L.width; Q.height = L.height; } const z = Q.getContext("2d"); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, Q.width, Q.height); z.setTransform(y.getTransform()); bouquet(z, seen, { ...q2, H: 1 }); DEPTH.light(L, Q, v.k * z0, how === "top" || how === "wall" ? 1 - up * .8 : 0); }
    }
    const cast = (c, dx, dy, a) => { x.save(); x.globalCompositeOperation = "multiply"; x.globalAlpha = a; x.drawImage(c, dx * v.k, dy * v.k, w, h); x.restore(); }, bob = how === "float" && o.t != null ? Math.sin(o.t * 1.1) * 9 : 0;
    if (how === "top") { cast(shade.far, 30 + up * 70, 44 + up * 110, .34 - up * .08); if (up < 1 && !stage.lit) cast(shade.near, 9 + up * 50, 13 + up * 70, .55 * (1 - up)); }
    if (how === "wall") { cast(shade.far, 34, 52, .34); if (!stage.lit) cast(shade.near, 14, 22, .34); }
    if (how === "float") cast(shade.far, 78 - bob, 120 - bob * 2, .42);
    if (how === "stand") { x.save(); x.globalCompositeOperation = "multiply"; x.globalAlpha = .26; x.setTransform(1, 0, -.4, .12, .4 * foot, foot * .88); x.drawImage(shade.near, 0, 0, w, h); x.restore(); x.save(); x.translate(v.x, v.y); x.scale(v.k, v.k); const r = b.mode === "stand" ? 330 : b.mode === "vase" ? 185 : 165; soft(x, 515, base - 8, r * 1.35, 34, .5); soft(x, 505, base - 6, r * .95, 15, .6); x.restore(); }
    x.drawImage(L, 0, bob * v.k, w, h); return how;
  }
  function soft(x, cx, cy, rx, ry, a) { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(60,38,28," + a + ")"); g.addColorStop(1, "rgba(60,38,28,0)"); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  function veil(x, b) {      // 目立たせない花の上に、うすい幕。包み紙の外へは広げない
    x.save(); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(74,56,50,.46)"; x.fillRect(-500, -500, 2000, 2400); x.restore();
  }
  function collar(x, v, ox, oy, H) {      // スタンドの布と花の間をうめる葉
    x.save(); inside(x, v, ox, oy); const wide = v.id === "stand0" ? 190 : 150; for (let i = 0; i < 19; i++) { const u = i / 18 * 2 - 1, s = i % 4 === 1 ? "ivy" : "eucalyptus", n = i >> 1 & 1, im = imgs[s][n], k = (250 - Math.abs(u) * 60) / Math.max(im.width, im.height); x.save(); x.translate(500 + u * wide, v.y + [84, 118][v.id === "stand0" ? 0 : 1] - Math.abs(u) * (v.id === "stand0" ? 14 : 70)); x.rotate(u * 1.15); x.scale(k * (i % 2 ? -1 : 1), k); x.drawImage(H ? DEPTH.tall(im, "raw" + s + n, .12, .14) : im, -im.width / 2, -im.height * 1.02, im.width, im.height); x.restore(); } x.restore();
  }
  function cuff(x, v, ox, oy, H) {      // 茎の先をかくす、手前の小さな葉
    const A = v.id === "stand0"; x.save(); for (let i = 0; i < 11; i++) { const j = [0, 10, 1, 9, 2, 8, 3, 7, 4, 6, 5][i], u = j / 5 - 1, s = j % 3 === 1 ? "ivy" : "eucalyptus", n = j & 1, im = imgs[s][n], k = (A ? 150 : 138) / Math.max(im.width, im.height); x.save(); x.translate(500 + u * (A ? 170 : 92) + ox, v.y + (A ? 100 : 122) - Math.abs(u) * (A ? 12 : 34) + oy); x.rotate(u * 1.25); x.scale(k * (j % 2 ? -1 : 1), k); x.drawImage(H ? DEPTH.tall(im, "raw" + s + n, .2, .14) : im, -im.width / 2, -im.height * .9, im.width, im.height); x.restore(); } x.restore();
  }
  function ringBase(x, flat, H) {      // 花かんむりの土台：つたを輪に並べる
    if (!flat) soft(x, 520, 600, 460, 440, .16); x.save(); x.lineWidth = 15; x.strokeStyle = H ? DEPTH.grey(.12) : "#4b4a2b"; x.beginPath(); x.arc(RING.x, RING.y, RING.r, 0, TAU); x.stroke(); x.lineWidth = 6; x.strokeStyle = H ? DEPTH.grey(.17) : "#8a8450"; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; x.beginPath(); x.moveTo(RING.x + Math.cos(a) * (RING.r - 8), RING.y + Math.sin(a) * (RING.r - 8)); x.lineTo(RING.x + Math.cos(a + .11) * (RING.r + 8), RING.y + Math.sin(a + .11) * (RING.r + 8)); x.stroke(); } x.restore();
    for (let i = 0; i < 22; i++) { const s = i % 2 ? "eucalyptus" : "ivy", im = imgs[s][i % 4 > 1 ? 1 : 0], a = i / 22 * TAU, k = 170 / Math.max(im.width, im.height); x.save(); x.translate(RING.x + Math.cos(a) * RING.r, RING.y + Math.sin(a) * RING.r); x.rotate(a + (i % 3 - 1) * .5 + Math.PI * .85); x.scale(k, k); x.drawImage(H ? DEPTH.tall(im, "raw" + s + (i % 4 > 1 ? 1 : 0), .12, .14) : im, -im.width / 2, -im.height * .6, im.width, im.height); x.restore(); }
  }

  // 押した所にある、いちばん手前の花
  function pick(b, px, py, slack) {
    for (let r = 0; r <= (slack ? 3 : 0); r++) for (let i = b.fl.length - 1; i >= 0; i--) {
      const f = b.fl[i], sp = sprite(f.s, f.c, f.v, f), k = scaleOf(f), a = -angle(b, f), m = sp.hit;
      for (let q = 0; q < (r ? 8 : 1); q++) {
        const dx = px + Math.cos(q * TAU / 8) * r * 9 - f.x, dy = py + Math.sin(q * TAU / 8) * r * 9 - f.y, lx = (dx * Math.cos(a) - dy * Math.sin(a)) / k * (f.f ? -1 : 1), ly = (dx * Math.sin(a) + dy * Math.cos(a)) / k;
        const u = Math.floor((lx / sp.w + .5) * m.width), v = Math.floor((ly / sp.h + .5) * m.height);
        if (u >= 0 && v >= 0 && u < m.width && v < m.height && m.data[(v * m.width + u) * 4 + 3] > 60) return i;
      }
    }
    return -1;
  }
  // ---- 手紙の気分に合わせた、光と舞う物。t は秒、a は濃さ（0〜1）。同じ t なら同じ絵になる ----
  let petals = null, leafy = null;
  function leaves() {      // 枝と葉の、ぼけた影
    if (leafy) return leafy; const c = leafy = cv(700, 700), y = c.getContext("2d"), R = rnd(12); y.shadowColor = "#6b5a44"; y.shadowBlur = 13; y.shadowOffsetX = 2000; y.translate(-2000, 0);
    for (const [px, py, a, n] of [[-20, 60, .35, 9], [40, -20, .95, 8], [250, -30, .75, 7], [-30, 300, .1, 6]]) { let bx = px, by = py, d = a; for (let i = 0; i < n; i++) { const nx = bx + Math.cos(d) * 38, ny = by + Math.sin(d) * 38; y.lineWidth = 5 - i * .4; y.beginPath(); y.moveTo(bx, by); y.lineTo(nx, ny); y.stroke(); for (const e of [-1, 1]) { y.save(); y.translate(nx, ny); y.rotate(d + e * (.7 + R() * .5)); const l = 58 + R() * 30, g = 15 + R() * 9; y.beginPath(); y.moveTo(0, 0); y.quadraticCurveTo(l * .45, -g * 1.5, l, 0); y.quadraticCurveTo(l * .45, g * 1.5, 0, 0); y.fill(); y.restore(); } bx = nx; by = ny; d += (R() - .4) * .3; } }
    y.setTransform(1, 0, 0, 1, 0, 0); y.shadowColor = "transparent"; y.globalCompositeOperation = "destination-in"; for (const v of [[0, 0, 0, 700], [0, 0, 700, 0]]) { const g = y.createLinearGradient(...v); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.2, "#000"); g.addColorStop(.8, "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); y.fillStyle = g; y.fillRect(0, 0, 700, 700); }      // 紙のはしで、影がまっすぐ切れて見えないように
    return c;
  }
  function petal(col) { const c = cv(60, 60), x = c.getContext("2d"), g = x.createLinearGradient(10, 6, 46, 54); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); x.fillStyle = g; x.beginPath(); x.moveTo(30, 57); x.bezierCurveTo(2, 42, 4, 8, 25, 5); x.quadraticCurveTo(30, 11, 36, 4); x.bezierCurveTo(58, 9, 57, 42, 30, 57); x.fill(); x.globalAlpha = .22; x.strokeStyle = col[1]; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(30, 54); x.quadraticCurveTo(30 + i * 9, 30, 30 + i * 8, 11 + Math.abs(i) * 3); x.stroke(); } return c; }
  function mood(x, w, h, m, a, t) {
    if (a < .01) return; const s = Math.min(w / 700, h / 700), wash = (mode, col, al) => { x.save(); x.globalCompositeOperation = mode; x.globalAlpha = a * al; x.fillStyle = col; x.fillRect(0, 0, w, h); x.restore(); };
    const spot = (px, py, r, c0, c1, mode, al) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, c0); g.addColorStop(1, c1); wash(mode, g, al); };
    petals = petals || { love: [petal(["#f7bcc8", "#d9577a"]), petal(["#e8566f", "#a81c3c"])], dark: [petal(["#5a1020", "#1d060c"]), petal(["#2b2028", "#0e090d"])], bye: [petal(["#f2f0ee", "#b9c0cf"])] };
    const R = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
    const fall = (n, sp, size, sway) => { for (let i = 0; i < n; i++) { const u = (t * sp * (.7 + R(i) * .6) + R(i + 50)) % 1, z = (.55 + R(i + 9) * .75) * size * s / 60, px = (R(i + 20) * 1.15 - .05) * w + Math.sin(t * (.6 + R(i)) + i) * sway * s, py = -50 * s + u * (h + 100 * s), im = petals[m][i % petals[m].length]; x.save(); x.translate(px, py); x.rotate(t * (R(i + 3) - .5) * 1.6 + i * 2); x.scale(z * (.25 + .75 * Math.abs(Math.cos(t * (.8 + R(i + 5)) + i))), z); x.globalAlpha = a * (.6 + R(i + 7) * .4); x.drawImage(im, -30, -30); x.restore(); } };
    if (m === "love") { spot(w * .5, h * .42, Math.max(w, h) * .75, "rgba(255,190,195,.75)", "rgba(240,120,145,.4)", "soft-light", 1); spot(w * .5, h * .4, h * .6, "rgba(255,220,215,.4)", "rgba(255,190,200,0)", "screen", .7 + Math.sin(t * 2.4) * .12); fall(16, .07, 34, 34); }
    if (m === "friend") {      // こもれび：葉の影が、机と花束の上をゆっくりゆれる
      spot(w * .1, 0, Math.max(w, h) * 1.05, "rgba(255,238,184,.7)", "rgba(255,226,160,0)", "screen", .55); const im = leaves(), z = Math.max(w, h) * 1.05;
      [[0, .19, .02], [.9, .1, -.03]].forEach(([p, al, q], i) => { x.save(); x.globalCompositeOperation = "multiply"; x.globalAlpha = a * al; x.translate(-w * .06, -h * .08); x.rotate(Math.sin(t * .55 + p) * .035 + q + i * .12); x.drawImage(im, 0, 0, z * (1 + i * .12), z * (1 + i * .12)); x.restore(); });
    }
    if (m === "dark") { const fl = .93 + Math.sin(t * 11) * .02 + Math.sin(t * 27.3) * .025 + (Math.sin(t * 1.7) > .985 ? -.2 : 0); wash("multiply", "#6a5468", .85); spot(w * .5, h * .46, Math.max(w, h) * .62, "rgba(30,6,14,0)", "rgba(9,3,8,.93)", "source-over", fl); fall(11, .045, 38, 18); }
    if (m === "bye") { wash("multiply", "#93a3bd", .85); spot(w * .5, 0, h, "rgba(190,208,235,.25)", "rgba(60,75,105,.3)", "source-over", 1); x.save(); x.strokeStyle = "#e6eefb"; x.lineCap = "round"; for (let i = 0; i < 46; i++) { const u = (t * (1 + R(i) * .7) + R(i + 40)) % 1, px = R(i + 70) * w * 1.1, py = u * (h + 80 * s) - 60 * s; x.globalAlpha = a * (.12 + R(i + 2) * .24); x.lineWidth = (.8 + R(i + 8)) * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 5 * s, py + 36 * s); x.stroke(); } x.restore(); fall(5, .05, 32, 26); }
  }
  // ---- 便せん。i は PAPERS の番号。どの大きさでも、ふちの模様がのびないように、その場で描く ----
  const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function paper(w, h, i) {
    const c = cv(w, h), x = c.getContext("2d"), s = w / 960, R = rnd(40 + i), p = kit.desk, k = Math.max(w / (p.width * .56), h / (p.height * .56)); w = c.width; h = c.height; x.imageSmoothingQuality = "high";
    x.drawImage(p, p.width * .22, p.height * .2, w / k, h / k, 0, 0, w, h);
    const fill = (col, m, a) => { x.save(); x.globalCompositeOperation = m; x.globalAlpha = a == null ? 1 : a; x.fillStyle = col; x.fillRect(0, 0, w, h); x.restore(); };
    const fibre = (n, cols, len) => { x.save(); x.lineCap = "round"; for (let q = 0; q < n; q++) { const a = R() * TAU, l = len * s * (.4 + R()), px = R() * w, py = R() * h; x.globalAlpha = .1 + R() * .22; x.strokeStyle = cols[R() * cols.length | 0]; x.lineWidth = (.7 + R() * 1.1) * s; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + (R() - .5) * l * .4, py + Math.sin(a) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } x.restore(); };
    const glow = (px, py, r, col, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + "00"); x.save(); x.globalAlpha = a; x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.restore(); };
    if (i === 1) {      // 花もよう：このゲームの花を、四すみに刷る
      fill("#fffaf4", "source-over", .62); const print = (n, col, v, px, py, size, rot, a) => { const sp = sprite(n, col, v), q = size * s / Math.max(sp.w, sp.h); x.save(); x.translate(px, py); x.rotate(rot); x.scale(q, q); x.globalAlpha = a; x.globalCompositeOperation = "multiply"; x.drawImage(sp.a, -sp.w / 2, -sp.h / 2); x.restore(); };
      const corner = (cx, cy, sx, sy) => [["eucalyptus", 0, 0, 150, 26, 170, 1.5, .5], ["eucalyptus", 0, 1, 24, 140, 170, 2.9, .5], ["gypso", 0, 0, 196, 40, 130, 1.3, .55], ["sweetpea", 0, 0, 40, 188, 120, 2.7, .55], ["ranunculus", 0, 0, 44, 42, 128, .3, .78], ["marguerite", 0, 0, 122, 48, 78, .2, .85], ["ranunculus", 1, 1, 46, 128, 84, -.3, .8]].forEach(([n, col, v, dx, dy, z, rot, a]) => { const t = sx < 0 ? Math.PI : 0; print(n, col, v, cx + dx * s * sx, cy + dy * s * sy, z, rot + t, a); });
      corner(0, 0, 1, 1); corner(w, h, -1, -1); x.strokeStyle = "rgba(190,140,130,.4)"; x.lineWidth = 1.5 * s; x.strokeRect(26 * s, 26 * s, w - 52 * s, h - 52 * s);
    }
    if (i === 2) fill("#ffffff", "source-over", .72);
    if (i === 3) { fill("#cda67a", "multiply"); fibre(620 * h / w, ["#6d4a2a", "#f3dfc0", "#8d683f"], 24); x.save(); x.strokeStyle = "rgba(255,250,238,.85)"; x.lineWidth = 3.4 * s; x.lineCap = "round"; x.setLineDash([15 * s, 11 * s]); x.shadowColor = "rgba(70,40,15,.5)"; x.shadowOffsetY = 1.5 * s; x.shadowBlur = 2 * s; x.strokeRect(27 * s, 27 * s, w - 54 * s, h - 54 * s); x.restore(); }
    if (i === 4) {      // 夜空
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#131b3d"); g.addColorStop(.6, "#28345f"); g.addColorStop(1, "#4b4a78"); x.save(); x.globalAlpha = .95; x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
      for (let q = 0; q < 13; q++) { const u = q / 12; glow(w * u, h * (.95 - u * .85) + (R() - .5) * 90 * s, (110 + R() * 90) * s, "#8fa0dc", .16); }
      x.fillStyle = "#fffbe8"; for (let q = 0; q < 330 * h / w; q++) { const z = Math.pow(R(), 5); x.globalAlpha = .22 + R() * .6; x.beginPath(); x.arc(R() * w, R() * h, (.7 + z * 2.2) * s, 0, TAU); x.fill(); } x.globalAlpha = 1;
      [[.06, .05, 13], [.94, .3, 9], [.045, .62, 9], [.955, .72, 13], [.5, .025, 8], [.1, .965, 10]].forEach(([u, v, z]) => { const px = u * w, py = v * h; glow(px, py, z * 2.4 * s, "#fff3cf", .5); x.beginPath(); for (let q = 0; q < 8; q++) { const a = q * TAU / 8, r = (q % 2 ? .16 : 1) * z * s; x.lineTo(px + Math.sin(a) * r, py - Math.cos(a) * r); } x.fillStyle = "#fffbe8"; x.fill(); });
      const mx = w - 74 * s, my = 72 * s, m = cv(120 * s, 120 * s), y = m.getContext("2d"), r = 34 * s; glow(mx, my, 105 * s, "#ffeebb", .42); y.fillStyle = "#fff1c4"; y.beginPath(); y.arc(60 * s, 60 * s, r, 0, TAU); y.fill(); y.globalCompositeOperation = "destination-out"; y.beginPath(); y.arc(45 * s, 51 * s, r * .92, 0, TAU); y.fill(); x.drawImage(m, mx - 60 * s, my - 60 * s);
    }
    if (i === 5) {      // 古い手紙：日に焼けたふち・しみ・消印
      fill("#e3c694", "multiply"); fibre(260 * h / w, ["#8a6538", "#fff2d4"], 18); for (let q = 0; q < 30; q++) { const e = R() * 2 * (w + h), px = e < w ? e : e < w + h ? w : e < 2 * w + h ? e - w - h : 0, py = e < w ? 0 : e < w + h ? e - w : e < 2 * w + h ? h : e - 2 * w - h; glow(px, py, (90 + R() * 130) * s, "#7a4a1c", .2); }
      for (let q = 0; q < 26; q++) glow(R() * w, R() * h, (3 + R() * 9) * s, "#6b4218", .34);
      x.save(); x.translate(w - 108 * s, 92 * s); x.rotate(-.2); x.globalAlpha = .4; x.strokeStyle = x.fillStyle = "#5b2f2a"; x.lineWidth = 3 * s; [52, 33].forEach(r => { x.beginPath(); x.arc(0, 0, r * s, 0, TAU); x.stroke(); }); x.font = 13 * s + "px Georgia,serif"; x.textAlign = "center"; [..."FLOWER POST * FLOWER POST * "].forEach((ch, q) => { x.save(); x.rotate(q / 28 * TAU); x.fillText(ch, 0, -38 * s); x.restore(); }); x.font = 17 * s + "px Georgia,serif"; x.fillText("12.23", 0, 6 * s);
      for (let q = -2; q < 3; q++) { x.beginPath(); for (let u = 0; u <= 60; u++) { const px = (-58 - u * 2.2) * s, py = (q * 13 + Math.sin(u * .42) * 4) * s; u ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } x.restore();
    }
    // ふちの形で切りぬく
    x.save(); x.globalCompositeOperation = "destination-in"; const m = cv(w, h), y = m.getContext("2d");
    if (i === 2) {      // レース：半円をならべたふちに、小さな穴をあける
      const nx = Math.round(w / (40 * s)), ny = Math.max(2, Math.round(h / (40 * s))), dx = w / nx, dy = h / ny, r = 20 * s, each = (d, f) => { for (let q = 0; q < nx; q++) { f((q + .5) * dx, d, 0); f((q + .5) * dx, h - d, 2); } for (let q = 0; q < ny; q++) { f(d, (q + .5) * dy, 3); f(w - d, (q + .5) * dy, 1); } }, dot = (a, b, z) => { y.beginPath(); y.arc(a, b, z * s, 0, TAU); y.fill(); };
      y.fillRect(r, r, w - 2 * r, h - 2 * r); each(r + 1, (a, b) => { y.beginPath(); y.ellipse(a, b, Math.max(dx, r * 2) * .52, Math.max(dy, r * 2) * .52, 0, 0, TAU); y.fill(); });
      y.globalCompositeOperation = "destination-out"; each(r, (a, b) => { for (let q = 0; q < 6; q++) dot(a + Math.cos(q * TAU / 6) * 8.5 * s, b + Math.sin(q * TAU / 6) * 8.5 * s, 2.9); dot(a, b, 2.4); }); each(r + 25 * s, (a, b, f) => { if ((a < 40 * s || a > w - 40 * s) && f % 2 === 0 || (b < 40 * s || b > h - 40 * s) && f % 2) return; y.save(); y.translate(a, b); y.rotate(f * Math.PI / 2); y.beginPath(); y.ellipse(0, 0, 3.1 * s, 6.4 * s, 0, 0, TAU); y.fill(); y.restore(); dot(a + (f % 2 ? 0 : dx / 2), b + (f % 2 ? dy / 2 : 0), 2.1); });
    } else { const j = (i === 5 ? 7 : 3) * s, st = 9 * s, L = []; let v = 0; const go = (x0, y0, x1, y1, ax, ay) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / st); for (let q = 0; q < n; q++) { v = v * .6 + R() * j * .7; L.push([x0 + (x1 - x0) * q / n + ax * v, y0 + (y1 - y0) * q / n + ay * v]); } }; go(0, 0, w, 0, 0, 1); go(w, 0, w, h, -1, 0); go(w, h, 0, h, 0, -1); go(0, h, 0, 0, 1, 0); y.beginPath(); L.forEach(q => y.lineTo(...q)); y.fill(); }
    x.drawImage(m, 0, 0); x.restore(); return c;
  }
  // ---- 封ろう：高さの地図を作って、左上からの光を当てる ----
  const seals = {};
  function seal(k, ci) {
    const id = k + "_" + ci; if (seals[id]) return seals[id]; const n = 220, m = cv(n, n), y = m.getContext("2d", { willReadFrequently: true }), blur = (a, r) => { for (let pass = 0; pass < 2; pass++) for (const [d, e] of [[1, n], [n, 1]]) { const o = new Float32Array(a.length); for (let q = 0; q < n; q++) { let t = 0; for (let u = -r; u <= r; u++) t += a[q * e + Math.min(n - 1, Math.max(0, u)) * d]; for (let u = 0; u < n; u++) { o[q * e + u * d] = t / (2 * r + 1); t += a[q * e + Math.min(n - 1, u + r + 1) * d] - a[q * e + Math.max(0, u - r) * d]; } } a = o; } return a; };
    const read = () => { const d = y.getImageData(0, 0, n, n).data, a = new Float32Array(n * n); for (let q = 0; q < a.length; q++) a[q] = d[q * 4 + 3] / 255; return a; }, C = n / 2, R = rnd(90 + k), ph = [R() * 6, R() * 6, R() * 6], rim = t => 92 + Math.sin(t * 2 + ph[0]) * 4 + Math.sin(t * 3 + ph[1]) * 5 + Math.sin(t * 5 + ph[2]) * 3;
    y.beginPath(); for (let q = 0; q < 120; q++) { const t = q / 120 * TAU; y.lineTo(C + Math.cos(t) * rim(t), C + Math.sin(t) * rim(t)); } y.fill(); const body = read();
    y.clearRect(0, 0, n, n); y.beginPath(); y.arc(C, C, 66, 0, TAU); y.fill(); const dish = read();
    y.clearRect(0, 0, n, n); y.translate(C, C); y.lineJoin = "round"; y.lineWidth = 5;
    if (k === 1) { y.beginPath(); y.moveTo(0, 40); y.bezierCurveTo(-68, -4, -34, -52, 0, -20); y.bezierCurveTo(34, -52, 68, -4, 0, 40); y.fill(); }
    if (k === 2) { for (let q = 0; q < 5; q++) { y.save(); y.rotate(q * TAU / 5); y.beginPath(); y.ellipse(0, -26, 14.5, 20, 0, 0, TAU); y.fill(); y.restore(); } y.globalCompositeOperation = "destination-out"; y.lineWidth = 4; y.beginPath(); y.arc(0, 0, 11, 0, TAU); y.stroke(); }
    if (k === 3) { y.beginPath(); for (let q = 0; q < 10; q++) { const a = q * TAU / 10, r = q % 2 ? 21 : 47; y.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } y.closePath(); y.fill(); y.stroke(); }
    if (k === 4) { [-1, 1].forEach(q => { y.save(); y.scale(q, 1); y.beginPath(); y.moveTo(4, -4); y.bezierCurveTo(14, -46, 54, -44, 48, -16); y.bezierCurveTo(45, 0, 22, 4, 4, 0); y.fill(); y.beginPath(); y.moveTo(4, 4); y.bezierCurveTo(26, 4, 42, 14, 34, 32); y.bezierCurveTo(26, 46, 9, 28, 4, 8); y.fill(); y.lineWidth = 3; y.beginPath(); y.moveTo(1, -16); y.quadraticCurveTo(5, -36, 13, -40); y.stroke(); y.restore(); }); y.beginPath(); y.ellipse(0, 4, 3.4, 23, 0, 0, TAU); y.fill(); }
    y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = "source-over"; const mark = blur(read(), 2), B = blur(body, 6), D = blur(dish, 3), H = new Float32Array(n * n); for (let q = 0; q < H.length; q++) H[q] = Math.pow(B[q], .6) * 26 - D[q] * 9 + mark[q] * 8 + Math.sin(q % n * .11 + (q / n | 0) * .07) * .5;
    const im = y.createImageData(n, n), col = hex(SCOL[ci].c);
    for (let q = 0; q < H.length; q++) { const a = q % n, e = q / n | 0; if (!a || !e || a > n - 2 || e > n - 2) continue; let gx = (H[q - 1] - H[q + 1]) * .5, gy = (H[q - n] - H[q + n]) * .5; const l = Math.hypot(gx, gy, 1), nx = gx / l, ny = gy / l, nz = 1 / l, li = Math.max(0, nx * -.46 + ny * -.62 + nz * .64), sp = Math.pow(Math.max(0, nx * -.27 + ny * -.36 + nz * .89), 34) * .5; for (let u = 0; u < 3; u++) im.data[q * 4 + u] = Math.min(255, col[u] * (.36 + li * 1.02) + 255 * sp); im.data[q * 4 + 3] = body[q] * 255; }
    y.putImageData(im, 0, 0); return seals[id] = m;
  }
  return { wrapK, ready, warm, stage, pose, paper, seal, mood, sprite, bouquet, backdrop, pick, hub, RING, lean, kit, dye, cv, scaleOf, sizeOf, imgs, rise };
})();
