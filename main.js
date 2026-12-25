/* 花束の手紙：操作・手紙・保存・共有 */
const $ = id => document.getElementById(id), SHARE_URL = "https://gunhana.com/hanataba-tegami/", TITLE = "花束の手紙";
const cvs = $("cv"), ctx = cvs.getContext("2d"), lvl = () => { try { return window.ghMember ? window.ghMember.level() : 0; } catch (e) { return 0; } };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem("hanataba-" + k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem("hanataba-" + k, JSON.stringify(v)); } catch (e) {} } };
const blank = () => ({ mode: "wrap", wrap: 1, wcol: 0, pat: 0, rib: 1, rcol: 2, bg: 0, vase: 0, st: 0, back: 1, paper: 0, ink: 0, seal: 0, scol: 0, place: 0, tilt: 0, fl: [], alt: {} });
const SAMPLE = () => { const b = blank(); b.wcol = 2; b.rcol = 2; [["rose", 0], ["peony", 1], ["rose", 2], ["ranunculus", 2], ["eustoma", 0], ["hydrangea", 1], ["rose", 0], ["marguerite", 0], ["carnation", 0], ["gypso", 0], ["sweetpea", 1], ["gypso", 0], ["eucalyptus", 0], ["eucalyptus", 0], ["delphinium", 0], ["stock", 0], ["delphinium", 2]].forEach(([s, c], i) => b.fl.push(mk(s, c, i % 2))); arrange(b); return b; };

let mode = "title", b = blank(), sel = -1, past = [], tab = "flower", lastCol = {}, view = { k: 1, x: 0, y: 0 }, dirty = true, hot = null, tie = 1, lay = 1, gift = false, letter = null, writing = 0;

// ---- 音 ----
let ac = null, buf = {}, mute = store.get("mute", false), bgm = null, penSrc = null;
function audioOn() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } for (const k in AUDIO_DATA) { const s = atob(AUDIO_DATA[k]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); ac.decodeAudioData(a.buffer, d => { buf[k] = d; }, () => {}); } }
  if (ac.state === "suspended") ac.resume();
  if (!bgm) { bgm = new Audio("bgm.mp3"); bgm.loop = true; bgm.volume = .55; } if (!mute && !quiet && bgm.paused && !document.hidden) bgm.play().catch(() => {});
}
function snd(k, rate, loop) { if (mute || !ac || !buf[k]) return null; const s = ac.createBufferSource(); s.buffer = buf[k]; s.playbackRate.value = rate || 1; s.loop = !!loop; s.connect(ac.destination); s.start(); return s; }
function pen(on) { if (on && !penSrc) penSrc = snd("pen", 1, true); if (!on && penSrc) { try { penSrc.stop(); } catch (e) {} penSrc = null; } }
const showMute = () => { $("bMute").textContent = mute ? "音なし" : "音あり"; };
$("bMute").onclick = () => { mute = !mute; store.set("mute", mute); showMute(); if (mute) { pen(0); if (bgm) bgm.pause(); } else audioOn(); };
addEventListener("pointerdown", audioOn, true);
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (bgm) bgm.pause(); if (ac) ac.suspend(); } else if (ac) { ac.resume(); if (!mute && !quiet && bgm) bgm.play().catch(() => {}); } });

// ---- 花をさす・ならべる ----
const mk = (s, c, v) => ({ s, c: c || 0, v: v || 0, x: 500, y: 430, r: 0, k: 1, f: 0 });
const flowers = o => o.fl.filter(f => !FL[f.s].charm).length;
const layer = f => ({ tall: 0, spray: 1, head: 2, charm: 3 })[FL[f.s].kind];
const snap = () => { past.push(JSON.stringify(b, (k, v) => ["sw", "vs", "pop", "vp"].includes(k) ? undefined : v)); if (past.length > 60) past.shift(); $("bUndo").disabled = false; };
const keep = () => { dirty = true; if (mode === "make") { store.set("now", encode(b, names())); if (!OSHI.save(b)) note("写真がたくさんあるので、この写真は保存できませんでした。\nこの画面を閉じるまでは、使えます。"); } };
function insert(o, f) { let i = o.fl.length; while (i > 0 && layer(o.fl[i - 1]) > layer(f)) i--; o.fl.splice(i, 0, f); return i; }
const CY = o => o.mode === "vase" ? 440 : o.mode === "stand" ? 355 : 425;
// 花の量に合わせて、広げ方を決める（0.64〜1）。少ない時は、根もとの近くに集めて、詰まって見せる
function spread(o, f) {
  if (o.mode === "crown") return { k: 1, y: 0 }; const e = (f ? [...o.fl, f] : o.fl).reduce((s, g) => s + (FL[g.s].charm ? 0 : Math.pow(FL[g.s].size * g.k / 230, 2) * ({ head: 1, spray: .45 }[FL[g.s].kind] || .35)), 0), k = Math.min(1, Math.max(.64, .47 + .155 * Math.sqrt(e))); return o.mode === "wrap" ? { k, y: 892 } : { k: .78 + (k - .64) * .611, y: o.mode === "vase" ? 700 : 600 };
}
function spot(o, f) {      // 空いている所をさがして、花を1本さす場所を決める
  let best = null, bs = -1e9; const W = spread(o, f), kind = FL[f.s].kind, same = o.fl.filter(g => layer(g) === layer(f));
  for (let i = 0; i < 70; i++) {
    let x, y; const a = Math.random() * TAU, q = Math.sqrt(Math.random());
    if (o.mode === "crown") { x = HANA.RING.x + Math.cos(a) * (HANA.RING.r + 20 * q); y = HANA.RING.y + Math.sin(a) * (HANA.RING.r + 20 * q); }
    else if (kind === "tall") { x = 250 + Math.random() * 500; y = (o.mode === "stand" ? 165 : 215) + Math.abs(x - 500) * .28 + Math.random() * 60; }
    else if (kind === "spray") { const t = -Math.PI * (.04 + .92 * Math.random()); x = 500 + Math.cos(t) * 305; y = CY(o) + 20 + Math.sin(t) * (225 + 40 * q); }
    else { x = 500 + Math.cos(a) * q * 262; y = CY(o) + Math.sin(a) * q * 205; }
    let d = 3; for (const g of same) d = Math.min(d, Math.hypot(g.x - (500 + (x - 500) * W.k), g.y - (W.y + (y - W.y) * W.k)) / ((FL[g.s].size * g.k + FL[f.s].size * f.k) * .5));
    const v = d - (kind === "head" ? Math.hypot(x - 500, y - CY(o)) / 900 : 0); if (v > bs) { bs = v; best = [x, y]; }
  }
  if (o.mode !== "crown" && kind === "head" && !same.length) best = [500, CY(o)]; [f.x, f.y] = [500 + (best[0] - 500) * W.k, W.y + (best[1] - W.y) * W.k]; f.r = o.mode === "crown" ? 0 : (Math.random() - .5) * .22;
}
function arrange(o) {      // 大きな花をまん中に、小花をまわりに、背の高い花をうしろに
  const by = n => o.fl.filter(f => layer(f) === n), heads = by(2).sort((p, q) => FL[q.s].size * q.k - FL[p.s].size * p.k), sprays = by(1), talls = by(0);
  if (o.mode === "crown") { const all = []; const rest = [...sprays, ...talls]; heads.forEach((h, i) => { all.push(h); if (i < rest.length) all.push(rest[i]); }); all.push(...rest.slice(heads.length)); all.forEach((f, i) => { const a = i / all.length * TAU - Math.PI / 2, r = HANA.RING.r + (i % 2 ? 26 : -8); f.x = HANA.RING.x + Math.cos(a) * r; f.y = HANA.RING.y + Math.sin(a) * r; f.r = 0; }); }
  else {
    const av = heads.reduce((s, f) => s + FL[f.s].size * f.k, 0) / (heads.length || 1), S = spread(o), cy = S.y + (CY(o) + 12 - S.y) * S.k, c = Math.min(av * .53, 285 * S.k / Math.sqrt(Math.max(1, heads.length - 1)));
    heads.forEach((f, i) => { const a = i * 2.39996 - .9, r = c * Math.sqrt(i) * (heads.length > 1 ? 1 : 0); f.x = 500 + Math.cos(a) * r; f.y = cy + Math.sin(a) * r * .8; f.r = 0; });
    sprays.forEach((f, i) => { const t = -Math.PI * (sprays.length > 1 ? .05 + .9 * ((i * 2 + (i * 2 >= sprays.length ? 1 - sprays.length % 2 : 0)) % sprays.length) / (sprays.length - 1 || 1) : .72); f.x = 500 + Math.cos(t) * 315; f.y = CY(o) + 25 + Math.sin(t) * 255; f.r = 0; });
    talls.forEach((f, i) => { const u = talls.length > 1 ? i / (talls.length - 1) * 2 - 1 : -.25; f.x = 500 + u * Math.min(235, 90 * talls.length); f.y = (o.mode === "stand" ? 165 : 215) + Math.abs(u) * 60; f.r = 0; }); [...sprays, ...talls].forEach(f => { f.x = 500 + (f.x - 500) * S.k; f.y = S.y + (f.y - S.y) * S.k; });
  }
  heads.reverse(); o.fl = [...talls, ...sprays, ...heads, ...by(3)];      // 大きな花がいちばん手前
}
function ripple(f, p) { b.fl.forEach(g => { if (g === f) return; const d = Math.hypot(g.x - f.x, g.y - f.y); if (d < 260) g.vs = (g.vs || 0) + (g.x < f.x ? -1 : 1) * p * (1 - d / 260); }); dirty = true; }
function perch(o, f) {      // 写真と風船の文字を置く場所。花をかくしにくい所から、空いている所をえらぶ
  const L = o.mode === "crown" ? [[500, 560], [290, 760], [710, 760], [290, 360], [710, 360]] : o.mode === "stand" ? FL[f.s].made === "word" ? [[500, 690], [500, 1000], [500, 120]] : [[500, 870], [270, 640], [730, 640], [500, 170]] : FL[f.s].made === "word" ? [[500, 770], [500, 180], [500, 1030]] : [[705, 600], [295, 600], [735, 330], [265, 330], [500, 250], [500, 700]];
  const wk = HANA.wrapK(o); [f.x, f.y] = L.map(p => o.mode === "wrap" ? [500 + (p[0] - 500) * wk, 892 + (p[1] - 892) * wk] : p).map(p => [p, Math.min(FL[f.s].made === "word" ? 190 : 400, ...o.fl.filter(g => FL[g.s].charm).map(g => Math.hypot(g.x - p[0], g.y - p[1])))]).sort((p, q) => q[1] - p[1])[0][0]; f.r = FL[f.s].made === "word" ? 0 : (f.x < 500 ? -1 : 1) * .1;
}
function add(s, at, more) {
  if (b.fl.length >= CFG.MAX) { say("花束がいっぱいです。\n" + CFG.MAX + "本まで入ります。"); return null; }
  snap(); const f = Object.assign(mk(s, lastCol[s] || 0, b.fl.filter(g => g.s === s).length % (IMG[s].length || 1)), more); if (s === "clover") f.v = lastCol.cv || 0; if (Math.random() < .4 && !FL[s].charm) f.f = 1;
  if (at) { f.x = at.x; f.y = at.y; } else if (FL[s].made) perch(b, f); else spot(b, f);
  f.pop = .55; f.vp = 0; f.sw = (Math.random() - .5) * .3; sel = insert(b, f); ripple(f, 1.6); snd("add", .9 + Math.random() * .25); refresh(); keep(); return f;
}

// ---- 動き ----
let last = 0;
function tick(t) {
  const dt = Math.min(.033, (t - last) / 1000 || 0); last = t;
  for (const f of b.fl) {
    if (f.vs || f.sw) { f.vs = (f.vs || 0) - ((f.sw || 0) * 150 + (f.vs || 0) * 8) * dt; f.sw = (f.sw || 0) + f.vs * dt; if (Math.abs(f.vs) < .004 && Math.abs(f.sw) < .001) f.vs = f.sw = 0; dirty = true; }
    if (f.pop != null) { f.vp += ((1 - f.pop) * 420 - f.vp * 22) * dt; f.pop += f.vp * dt; if (Math.abs(1 - f.pop) < .003 && Math.abs(f.vp) < .02) { delete f.pop; delete f.vp; } dirty = true; }
  }
  if (mode !== "letter" && !(grab && grab.snapped) && !(pull && pull.f)) { const to = HANA.wrapK(b), d = to - grown; if (Math.abs(d) > .0008) { grown = calm ? to : grown + d * Math.min(1, dt * 7); if (Math.abs(to - grown) < .0015) grown = to; aim(); dirty = true; } }
  if (tie !== 1) { tie = Math.min(1, tie + dt * 2.6); dirty = true; }
  if (mode === "letter" && !calm) look(dt);
  if (lay < 1) { lay = Math.min(1, lay + dt * 1.5); dirty = true; }
  if (leave && (leave.t += dt / .42) >= 1) { leave = null; dirty = true; } else if (leave) dirty = true;
  const live = mode === "letter" && (breathe(dt, t / 1000) | (HANA.pose(b) === "float" && !calm)); if (dirty || live || mode === "letter" && draw.slow && !draw.fine) draw(t / 1000, dirty && !(dirty = false));
  if (mode !== "letter" && !dirty && t - warmed > 90) { warmed = t; HANA.warm(b); }
  requestAnimationFrame(tick);
}
let warmed = 0, grown = 1;      // grown＝いま描いている紙の大きさ
function layout() {
  const r = $("view").getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cvs.width = Math.round(r.width * d); cvs.height = Math.round(r.height * d); aim();
}
function aim() {      // 花束が、ちょうどよく見える位置と大きさ
  const r = $("view").getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  const wide = innerWidth >= 860 && innerWidth >= innerHeight, tt = mode === "title" && !wide, top = tt ? $("tLead").getBoundingClientRect().bottom - r.top + 18 : 52, low = tt ? r.bottom - $("tBox").getBoundingClientRect().top - 40 : mode === "make" && !wide ? 104 : 6, h = Math.max(120, r.height - top - low);
  const st = b.mode === "stand", z = b.mode === "wrap" ? grown : 1, base = Math.min(r.width / 900, h / (st ? 1330 : 1190)), k = Math.min(base / z, base * 1.22); view = { k: k * d, x: (r.width * (mode === "title" && wide ? .66 : .5) - 500 * k) * d, y: (top + h / 2 - (st ? 668 : 892 - 250 * z) * k) * d, d }; dirty = true;
}
// 見る角度：マウスの位置（スマホは指でなでた向き）に合わせて、花束を少しのぞきこむ。置いた直後は、ひとりでに少し動く
const eye = { x: 0, y: 0, tx: 0, ty: 0, t: 9 };
function look(dt) { eye.t += dt; const a = Math.max(0, 1 - eye.t / 3.2), sx = eye.tx + Math.sin(eye.t * 2.3) * a * .9, sy = eye.ty - Math.sin(eye.t * 1.7) * a * .5, k = Math.min(1, dt * 5), dx = (sx - eye.x) * k, dy = (sy - eye.y) * k; if (Math.abs(dx) + Math.abs(dy) > .0012) { eye.x += dx; eye.y += dy; dirty = true; } }
$("view").addEventListener("pointermove", e => { if (mode !== "letter") return; const r = cvs.getBoundingClientRect(), u = (e.clientX - r.left) / r.width * 2 - 1, v = (e.clientY - r.top) / r.height * 2 - 1; eye.tx = Math.max(-1, Math.min(1, u)); eye.ty = Math.max(-1, Math.min(1, v)); });
["pointerleave", "pointercancel"].forEach(n => $("view").addEventListener(n, () => { eye.tx = eye.ty = 0; }));
let leave = null;      // 「全部抜く」で、飛んでいく花
function draw(t, fresh) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); if (mode !== "letter") HANA.backdrop(ctx, b, cvs.width, cvs.height);
  // 花束は別の紙に描いてから重ねる（花だけを暗くする時に、背景まで暗くしないため）
  const o = draw.o || (draw.o = document.createElement("canvas")); if (mode !== "letter" && (o.width !== cvs.width || o.height !== cvs.height)) { o.width = cvs.width; o.height = cvs.height; }
  const ease = v => 1 - Math.pow(1 - v, 3) * Math.cos(v * 9);
  if (mode === "letter") { const d = view.d, m = 14 * d, W = cvs.width, H = cvs.height, low = W < 600 * d, now = performance.now();
    // 動いている間の描き直しが間に合わない時は、動く間だけ粗く描き、止まったら元の細かさで描き直す
    if (fresh) { const gap = now - (draw.at || 0); if (gap < 250) { draw.n = Math.min(40, (draw.n || 0) + 1); draw.avg = (draw.avg || 16) * .9 + gap * .1; if (draw.n > 8 && draw.avg > 45) draw.slow = true; } else draw.n = 0; draw.at = now; draw.fine = !draw.slow || draw.settle; draw.settle = false; }
    else if (draw.slow && !draw.fine && now - draw.at > 160) { draw.settle = true; dirty = true; }
    HANA.stage(ctx, b, W, H, { l: m, r: W - m, t: (low ? 12 : 56) * d, b: H - (gift ? 14 : low ? 50 : 58) * d }, { rough: draw.fine === false ? .55 : 1, hot, low, eye: calm ? null : [eye.x, eye.y], tie: ease(tie), lay: 1 - Math.pow(1 - lay, 3), t: calm ? null : t, layer: o, keep: !fresh }); for (const k in AIR) HANA.mood(ctx, cvs.width, cvs.height, k, AIR[k], calm ? 3 : t); return; }
  if (fresh) { const x = o.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, o.width, o.height); x.setTransform(view.k, 0, 0, view.k, view.x, view.y); x.imageSmoothingQuality = "high"; const q = leave && leave.t * leave.t; HANA.bouquet(x, leave ? { ...b, fl: leave.fl.map((f, i) => ({ ...f, x: f.x + (f.x - 500) * q * .6, y: f.y - q * (520 + i % 3 * 90), r: f.r + (i % 2 ? 1 : -1) * q * .7, pop: 1 - q * .75 })) } : b, { hot, bare: !!leave, tie: ease(tie), wk: b.mode === "wrap" ? grown : 1 }); }
  ctx.drawImage(o, 0, 0);
  const f = mode === "make" && b.fl[sel]; if (f) {
    ctx.setTransform(view.k, 0, 0, view.k, view.x, view.y); const R = ring(f), h = knob(f); ctx.lineWidth = 2 / view.k * view.d; ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.shadowColor = "rgba(70,40,30,.6)"; ctx.shadowBlur = 5; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(h.x, h.y, 11 / view.k * view.d, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "#a94f5c"; ctx.beginPath(); ctx.arc(h.x, h.y, 5 / view.k * view.d, 0, TAU); ctx.fill();
  }
}
const ring = f => FL[f.s].made ? HANA.sizeOf(f) * f.k * (FL[f.s].made === "word" ? .4 : .5) : FL[f.s].size * f.k * (FL[f.s].kind === "tall" ? .36 : .52), knob = f => { const a = -Math.PI / 4 + f.r; return { x: f.x + Math.cos(a) * ring(f), y: f.y + Math.sin(a) * ring(f) }; };
const world = e => { const r = cvs.getBoundingClientRect(); return { x: ((e.clientX - r.left) * view.d - view.x) / view.k, y: ((e.clientY - r.top) * view.d - view.y) / view.k }; };

// ---- さわる：押すとえらぶ、引くと動く、二本指か白い丸で大きさと傾き ----
const pt = new Map(); let grab = null;
const clampF = f => { f.x = Math.min(960, Math.max(40, f.x)); f.y = Math.min(1080, Math.max(60, f.y)); f.k = Math.min(1.8, Math.max(.5, f.k)); if (f.r > Math.PI) f.r -= TAU; if (f.r < -Math.PI) f.r += TAU; };
cvs.addEventListener("pointerdown", e => {
  if (mode !== "make") { if (mode === "letter") skip(); return; }
  cvs.setPointerCapture(e.pointerId); const p = world(e); pt.set(e.pointerId, p);
  if (pt.size === 2 && b.fl[sel]) { const [p1, p2] = [...pt.values()], f = b.fl[sel]; if (!grab || !grab.snapped) snap(); grab = { t: "pinch", f, d: Math.hypot(p2.x - p1.x, p2.y - p1.y), a: Math.atan2(p2.y - p1.y, p2.x - p1.x), k: f.k, r: f.r, snapped: true }; return; }
  const s = b.fl[sel]; if (s) { const h = knob(s); if (Math.hypot(p.x - h.x, p.y - h.y) < 24 / view.k * view.d) { snap(); grab = { t: "knob", f: s, d: Math.hypot(p.x - s.x, p.y - s.y), a: Math.atan2(p.y - s.y, p.x - s.x), k: s.k, r: s.r, snapped: true }; return; } }
  const i = HANA.pick(b, p.x, p.y, true); if (i !== sel) { sel = i; refresh(); } dirty = true;
  if (i >= 0) { const f = b.fl[i]; grab = { t: "move", f, ox: f.x - p.x, oy: f.y - p.y, sx: e.clientX, sy: e.clientY }; } else grab = null;
});
cvs.addEventListener("pointermove", e => {
  if (!pt.has(e.pointerId)) return; const p = world(e); pt.set(e.pointerId, p); if (!grab) return; const f = grab.f;
  if (grab.t === "move") { if (!grab.snapped) { if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 5) return; snap(); grab.snapped = true; } const ox = f.x; f.x = p.x + grab.ox; f.y = p.y + grab.oy; clampF(f); f.vs = (f.vs || 0) - (f.x - ox) * .012; }
  else { let q; if (grab.t === "pinch") { if (pt.size < 2) return; const [p1, p2] = [...pt.values()]; q = { d: Math.hypot(p2.x - p1.x, p2.y - p1.y), a: Math.atan2(p2.y - p1.y, p2.x - p1.x) }; } else q = { d: Math.hypot(p.x - f.x, p.y - f.y), a: Math.atan2(p.y - f.y, p.x - f.x) }; f.k = grab.k * q.d / Math.max(20, grab.d); f.r = grab.r + q.a - grab.a; clampF(f); sliders(); }
  dirty = true;
});
const up = e => { pt.delete(e.pointerId); if (grab && (grab.t !== "pinch" || pt.size < 2)) { if (grab.t === "move" && grab.snapped) { ripple(grab.f, 1.1); snd("move", .9 + Math.random() * .2); } if (grab.snapped) keep(); grab = null; } };
cvs.addEventListener("pointerup", up); cvs.addEventListener("pointercancel", up);
cvs.addEventListener("wheel", e => { const f = b.fl[sel]; if (mode !== "make" || !f) return; e.preventDefault(); if (e.shiftKey) f.r += (e.deltaY || e.deltaX) * .0012; else f.k *= 1 - e.deltaY * .0008; clampF(f); sliders(); keep(); }, { passive: false });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("over").hidden) return $("over").hidden = true; if (!$("over").hidden || mode !== "make" || e.target.tagName === "INPUT") return; if (e.key === "Delete" || e.key === "Backspace") $("eDel").click(); if ((e.ctrlKey || e.metaKey) && e.key === "z") $("bUndo").click(); });
document.addEventListener("touchmove", e => { if (e.target === cvs) e.preventDefault(); }, { passive: false });

// ---- 道具の欄 ----
const TABS = [["花", [["flower", "花"], ["small", "小花と葉"], ["feel", "伝えたいこと"]]], ["包み", [["wrap", "花束"], ["oshi", "推し活"], ["home", "インテリア"], ["ribbon", "リボン"], ["balloon", "風船"], ["bg", "背景"]]], ["飾り", [["photo", "写真"], ["word", "風船の文字"], ["charm", "小物"]]]], lastTab = {}, PLAN = { 1: "おやつ", 2: "ごはん" };
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
function thumb(c, s, col, v, m) { const sp = HANA.sprite(s, col || 0, v || 0), x = c.getContext("2d"), k = Math.min((c.width - 8) / sp.w, (c.height - 8) / sp.h) * (m || 1); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.translate((c.width - sp.w * k) / 2, (c.height - sp.h * k) / 2); x.scale(k, k); if (sp.st) x.drawImage(sp.st, sp.sx, sp.sy); x.drawImage(sp.a, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); }
function locked(m, name) { if (!m || lvl() >= m) return false; say("「" + name + "」は、" + PLAN[m] + "プランで使えます。\n合言葉は、最初の画面で入れられます。"); return true; }
function chooser(L, after, still) {      // えらぶボタンと色の丸。after は、えらんだ後にすること
  const set = (t, ...n) => { const d = el("div", "set"), r = el("div"); r.append(...n); d.append(el("h4", "", t), r); L.append(d); };
  const op = (name, on, go, m) => { const n = el("button", "op" + (on ? " on" : "") + (m > lvl() ? " lk" : ""), name); if (m > lvl()) n.append(el("span", "m", PLAN[m])); n.onclick = () => { if (locked(m, name)) return; still || snap(); go(); after(); }; return n; };
  const dot = (o, on, go, m) => { const n = el("button", "dot" + (on ? " on" : "") + (m > lvl() ? " lk" : "")); n.style.backgroundColor = o.c || "#efe4d6"; n.title = n.ariaLabel = o.n; n.onclick = () => { if (locked(m, o.n)) return; still || snap(); go(); after(); }; return n; };
  return { set, op, dot };
}
// 包みのジャンル：[欄, 名前, いまそれか, えらんだ時, プラン]
const SHAPES = [["wrap", "紙", () => b.mode === "wrap" && b.wrap === 1, { mode: "wrap", wrap: 1 }], ["wrap", "チュール", () => b.mode === "wrap" && b.wrap === 2, { mode: "wrap", wrap: 2, pat: 0 }, 1],
  ["oshi", "フリル", () => b.mode === "stand" && !b.st, { mode: "stand", st: 0 }], ["oshi", "ドレープ", () => b.mode === "stand" && b.st === 1, { mode: "stand", st: 1 }],
  ["home", "まるい花びん", () => b.mode === "vase" && !b.vase, { mode: "vase", vase: 0 }], ["home", "ミルク差し", () => b.mode === "vase" && b.vase === 1, { mode: "vase", vase: 1 }], ["home", "すじの花びん", () => b.mode === "vase" && b.vase === 2, { mode: "vase", vase: 2 }, 2], ["home", "花かんむり", () => b.mode === "crown", { mode: "crown" }, 2]];
const genre = () => b.mode === "stand" ? "oshi" : b.mode === "wrap" ? "wrap" : "home", shapeArt = {};
function shapePic(i) {      // 形の見本の絵
  if (shapeArt[i]) return shapeArt[i]; const o = SHAPES[i][3], c = HANA.cv(164, 156), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; const s = { ...blank(), ...o, back: 0, rib: o.mode === "wrap" || o.mode === "crown" ? 1 : 0, fl: [] };
  const [cx, cy, k] = { wrap: [500, 760, .165], stand: [500, 838, .162], vase: [500, 915, .29], crown: [500, 640, .19] }[o.mode]; x.translate(82, 78); x.scale(k, k); x.translate(-cx, -cy); HANA.bouquet(x, s, { place: 1, wk: 1 }); return shapeArt[i] = c;
}
function shapeTab(L, k) {
  SHAPES.forEach(([g, n, on, o, m], i) => { if (g !== k) return; const e = el("button", "fl sh" + (on() ? " on" : "") + (m > lvl() ? " lk" : "")), c = HANA.cv(164, 156); c.getContext("2d").drawImage(shapePic(i), 0, 0); e.append(c, el("b", "", n)); if (m > lvl()) e.append(el("span", "m", PLAN[m]));
    e.onclick = () => { if (locked(m, n)) return; snap(); const was = b.mode; Object.assign(b, o); if (was !== b.mode) { sel = -1; if (b.fl.length) arrange(b); refresh(); } snd("paper"); tabs(); keep(); }; L.append(e); });
}
const noRib = () => b.mode === "vase" || b.mode === "stand";      // リボンを結ばない形
function tabs() {
  if (tab === "ribbon" && noRib() || tab === "balloon" && b.mode !== "stand") tab = genre(); $("tabs").textContent = $("subs").textContent = ""; const to = k => () => { tab = k; snd("btn"); tabs(); $("list").scrollTo(0, 0); };
  TABS.forEach(([n, S]) => { const on = S.some(s => s[0] === tab), t = el("button", on ? "on" : "", n); if (on) { lastTab[n] = tab; S.forEach(([k, m]) => { if (k === "ribbon" && noRib() || k === "balloon" && b.mode !== "stand") return; const u = el("button", (k === tab ? "on" : "") + (k === "ribbon" || k === "balloon" || k === "bg" && b.mode === "vase" ? " sep" : ""), m); u.onclick = to(k); $("subs").append(u); }); } t.onclick = to(n === "包み" && (!lastTab[n] || S.slice(0, 3).some(s => s[0] === lastTab[n])) ? genre() : lastTab[n] || S[0][0]); $("tabs").append(t); });
  const L = $("list"); L.textContent = "";
  if (tab === "flower" || tab === "small" || tab === "charm") {
    ORDER.filter(s => !FL[s].made && ({ head: "flower", charm: "charm" }[FL[s].kind] || "small") === tab).sort((p, q) => (FL[p].m || 0) - (FL[q].m || 0)).forEach(s => {
      const f = FL[s], n = el("button", "fl" + (f.m > lvl() ? " lk" : "")), c = HANA.cv(164, 156); n.append(c, el("b", f.n.length > 8 ? "lg" : "", f.n)); if (f.m > lvl()) n.append(el("span", "m", PLAN[f.m])); n.dataset.s = s; thumb(c, s, lastCol[s] || 0, 0); L.append(n);
    });
  } else if (tab === "feel") feelTab(L);
  else if (tab === "photo") photoTab(L);
  else if (tab === "word") wordTab(L);
  else {
    const { set, op, dot } = chooser(L, () => { tabs(); keep(); });
    if (tab === "wrap" || tab === "oshi" || tab === "home") {
      shapeTab(L, tab); const now = genre() === tab;
      if (now && tab !== "home") set(tab === "oshi" ? "布の色" : "色", ...WCOL.map((o, i) => dot(o, b.wcol === i, () => { b.wcol = i; snd("paper", 1.1); })));
      if (now && b.mode === "wrap" && b.wrap === 1) set("柄", op("なし", !b.pat, () => { b.pat = 0; }), ...PATS.slice(1).map((o, i) => op(o.n, b.pat === i + 1, () => { b.pat = i + 1; snd("paper"); }, i > 1 ? 1 : 0)));
    }
    if (tab === "balloon") { set("うしろの風船", op("なし", !b.back, () => { b.back = 0; }), ...BACKS.map((n, i) => op(n, b.back === i + 1, () => { b.back = i + 1; snd("open"); }))); if (b.back) set("風船の色", ...RCOL.map((o, i) => dot(o, b.rcol === i, () => { b.rcol = i; snd("btn"); }))); }
    if (tab === "ribbon") { set("リボン", op("なし", !b.rib, () => { b.rib = 0; }), ...["サテン", "ふわふわ", "コットンのひも"].map((n, i) => op(n, b.rib === i + 1, () => { b.rib = i + 1; tie = 0; snd("tie"); }, i === 1 ? 1 : 0))); set("色", ...RCOL.map((o, i) => dot(o, b.rcol === i, () => { b.rcol = i; if (!b.rib) b.rib = 1; tie = .3; snd("tie", 1.1); }))); }
    if (tab === "bg") set("背景", ...BGS.map((o, i) => op(o.n, b.bg === i, () => { b.bg = i; if (o.img) b.place = 2; else if (b.place === 2) b.place = 0; snd("btn"); }, o.m)));
  }
}
// 伝えたいこと：その気持ちの花を、今の花束に足す（はじめの1回は、きれいにならべる）
function feelTab(L) {
  FEEL.forEach(([n, F]) => { const t = el("button", "fl"), c = HANA.cv(164, 156), x = c.getContext("2d"); x.imageSmoothingQuality = "high";
    [...F].reverse().forEach(([s, col], i) => { const sp = HANA.sprite(s, col, 0), k = [112, 104][i] / Math.max(sp.w, sp.h), w = sp.w * k, h = sp.h * k; x.drawImage(sp.a, [96, 58][i] - w / 2, [58, 96][i] - h / 2, w, h); });
    t.append(c, el("b", "", n)); t.onclick = () => feel(n, F); L.append(t); });
}
function feel(n, F) {
  if (b.fl.length + F.reduce((s, f) => s + f[2], 0) > CFG.MAX) return say("花束がいっぱいです。\n" + CFG.MAX + "本まで入ります。");
  snap(); const first = !flowers(b); F.forEach(([s, c, m, w]) => { for (let i = 0; i < m; i++) { const f = mk(s, c, (b.fl.filter(g => g.s === s).length) % IMG[s].length); if (!first) spot(b, f); f.pop = .55; f.vp = 0; f.sw = (Math.random() - .5) * .3; insert(b, f); } b.alt[s + c] = options({ s, c, n: m, four: 0 }).findIndex(q => q.w === w); });
  if (first) arrange(b); sel = -1; snd("add"); refresh(); keep(); say("「" + n + "」の花を入れました。");
}

// 写真：形をえらぶ → 写真をえらぶ → 位置と大きさを決める
function photoTab(L) {
  const seen = Object.keys(OSHI.PIC).filter(k => k[0] === "p" && OSHI.PIC[k].im).pop();
  Object.keys(PH_SHAPE).forEach(s => { const m = FL[s].m, n = el("button", "fl" + (m > lvl() ? " lk" : "")), c = HANA.cv(164, 156), sp = OSHI.sprite(seen ? { s, c: lastCol[s] || 0, p: seen, q: OSHI.face(s, OSHI.first(seen)) } : { s, c: lastCol[s] || 0 }), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(sp.a, 4, 0, 156, 156); n.append(c, el("b", "", PH_SHAPE[s][0])); if (m > lvl()) n.append(el("span", "m", PLAN[m])); n.onclick = () => { if (!locked(m, FL[s].n)) photoBox(s); }; L.append(n); });
  L.append(el("p", "tip", "写真は、この端末の中だけに残ります。"));
}
const picker = el("input"); picker.type = "file"; picker.accept = "image/*"; picker.hidden = true; document.body.append(picker);
function photoBox(s, f) {      // f があれば、もう置いてある写真をなおす
  const now = f ? { s: f.s, c: f.c, p: f.p, q: f.q && [...f.q] } : { s, c: lastCol[s] || 0 }, c = HANA.cv(440, 440), x = c.getContext("2d"), z = el("input"), L = el("div", "pics"), S = el("div", "btns"), ok = el("button", "big", f ? "決定" : "花束に飾る"), box = el("div", "zoom"); c.className = "crop"; z.type = "range"; z.min = 100; z.max = 400; box.append(el("span", "", "大きさ"), z);
  const show = () => { x.clearRect(0, 0, 440, 440); x.drawImage(OSHI.sprite(now).a, 0, 0); ok.disabled = !now.p; box.style.visibility = now.p ? "" : "hidden"; if (now.q) z.value = now.q[0] * 100; };
  const use = id => { now.p = id; now.q = OSHI.face(now.s, OSHI.first(id)); list(); show(); };
  const list = () => { L.textContent = ""; const a = el("button", "", "写真をえらぶ"); a.onclick = () => picker.click(); L.append(a); Object.keys(OSHI.PIC).filter(k => k[0] === "p" && OSHI.PIC[k].im).reverse().slice(0, 12).forEach(id => { const n = el("button", id === now.p ? "on" : ""), im = OSHI.PIC[id].im, t = HANA.cv(120, 120), k = OSHI.crop(im, OSHI.first(id)); t.getContext("2d").drawImage(im, k.x, k.y, k.s, k.s, 0, 0, 120, 120); n.ariaLabel = "前にえらんだ写真"; n.append(t); n.onclick = () => use(id); L.append(n); }); };
  if (f) Object.keys(PH_SHAPE).filter(k => FL[k].m <= lvl() || k === f.s).forEach(k => { const n = el("button", "op" + (k === now.s ? " on" : ""), PH_SHAPE[k][0]); n.onclick = () => { now.s = k; [...S.children].forEach(m => m.classList.toggle("on", m === n)); show(); }; S.append(n); });
  picker.onchange = async () => { const file = picker.files[0]; picker.value = ""; if (!file) return; const id = await OSHI.take(file); if (!id) return note("この写真は、読みこめませんでした。\nほかの写真でためしてください。"); open(); use(id); };
  const P = new Map(); let d0 = 0, z0 = 1;
  const move = (dx, dy) => { if (!now.p) return; const im = OSHI.PIC[now.p].im, k = OSHI.crop(im, now.q), u = k.s / (c.clientWidth * .8), g = (d, room) => room > 1 ? -d * u / (room / 2) : 0, lim = v => Math.max(-1, Math.min(1, v)); now.q[1] = lim(now.q[1] + g(dx, im.width - k.s)); now.q[2] = lim(now.q[2] + g(dy, im.height - k.s)); show(); }, zoom = v => { if (now.q) { now.q[0] = Math.max(1, Math.min(4, v)); show(); } };
  c.onpointerdown = e => { e.stopPropagation(); if (!now.p) return picker.click(); c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); d0 = 0; };
  c.onpointermove = e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) return move(dx, dy); const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!d0) { d0 = d; z0 = now.q[0]; } zoom(z0 * d / Math.max(20, d0)); };
  c.onpointerup = c.onpointercancel = e => { P.delete(e.pointerId); d0 = 0; }; c.onwheel = e => { e.preventDefault(); if (now.q) zoom(now.q[0] * (1 - e.deltaY * .001)); }; z.oninput = () => zoom(z.value / 100);
  ok.onclick = () => { $("over").hidden = true; if (f) { snap(); Object.assign(f, now, { pop: .85, vp: 0 }); snd("move"); refresh(); keep(); } else add(now.s, null, { p: now.p, q: now.q }); if (tab === "photo") tabs(); };
  const open = () => over(el("h2", "", f ? "写真をなおす" : PH_SHAPE[now.s][0] + "の写真"), c, el("div", "tip", "写真を指で引くと、位置を動かせます。"), box, S, L, row(ok, closeBtn()));
  list(); show(); if (now.p || L.children.length > 1) open(); else picker.click();
}
// 風船の文字：えらんでいる風船があれば、それをなおす。なければ、これから飾る文字を決める
const word = { t: "だいすき", c: 0, l: 0 }, wordNow = () => { const f = b.fl[sel]; return f && f.s === "word" ? f : null; };
const cleanWord = t => [...t.replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, "")].slice(0, WORD_MAX).join("");
function wordTab(L) {
  const f = wordNow(), w = f || word, { set, op, dot } = chooser(L, () => { if (f) { f.pop = .9; f.vp = 0; refresh(); keep(); } tabs(); }), i = el("input", "wd"), go = el("button", "op go", f ? "もう1つ飾る" : "花束に飾る"); let typed = 0;
  i.id = "wIn"; i.value = w.t; i.maxLength = WORD_MAX; i.ariaLabel = "風船にする文字"; i.oninput = () => { const t = cleanWord(i.value); if (!t.trim()) return; if (f) { if (!typed++) snap(); f.t = t; keep(); } else word.t = t; };
  go.onclick = () => { const t = cleanWord(i.value); if (!t.trim()) return i.focus(); OSHI.fontFor(t); add("word", null, { t, c: w.c, l: w.l || 0 }); tabs(); };
  set("文字（" + WORD_MAX + "文字まで）", i, go); set("よく使う文字", ...["だいすき", "HAPPY", "LOVE", "おめでとう", "ありがとう", "推し", "BIRTHDAY", "♡"].map(t => op(t, w.t === t, () => { w.t = t; })));
  set("ならべ方", ...WORD_LAY.map((n, k) => op(n, (w.l || 0) === k, () => { w.l = k; }))); if (!f) set("色", ...FOIL.map((o, k) => dot({ n: o[0], c: o[1] }, w.c === k, () => { w.c = k; }, o[2])));
}
// 一覧の花：押すと空いている所へ、花束の上へ引くとその場所へ
let pull = null;
$("list").addEventListener("pointerdown", e => { const n = e.target.closest(".fl"); if (n && n.dataset.s) pull = { s: n.dataset.s, x: e.clientX, y: e.clientY, id: e.pointerId, f: null }; });
addEventListener("pointermove", e => {
  if (!pull || e.pointerId !== pull.id) return; const r = cvs.getBoundingClientRect(), inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  if (!pull.f) { if (Math.hypot(e.clientX - pull.x, e.clientY - pull.y) > 9) pull.moved = true; if (inside && pull.moved) { const m = FL[pull.s].m; if (locked(m, FL[pull.s].n)) { pull = null; return; } pull.f = add(pull.s, world(e)); if (!pull.f) pull = null; } }
  else { const p = world(e); pull.f.x = p.x; pull.f.y = p.y - (e.pointerType === "touch" ? 40 : 0); clampF(pull.f); dirty = true; }
});
addEventListener("pointerup", e => { if (pull && e.pointerId === pull.id) { if (pull.f) { ripple(pull.f, 1.3); snd("move"); keep(); pull.dropped = Date.now(); } const q = pull; pull = null; if (q.f || q.moved) return; if (!locked(FL[q.s].m, FL[q.s].n)) add(q.s); } });
addEventListener("pointercancel", () => { pull = null; });
$("list").addEventListener("wheel", e => { const L = $("list"); if (L.scrollWidth > L.clientWidth + 4 && e.deltaY) { L.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
$("list").addEventListener("keydown", e => { const n = e.target.closest(".fl"); if (n && n.dataset.s && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (!locked(FL[n.dataset.s].m, FL[n.dataset.s].n)) add(n.dataset.s); } });

// マウスでも、指のようにつかんで すべらせる（はなした後も少し流れる）。一覧の花は、流れる向きと ちがう方へ引くと花束に入る
let swipe = null, glide = 0;
addEventListener("pointerdown", e => {
  cancelAnimationFrame(glide); swipe = null; if (e.pointerType !== "mouse" || e.button || e.target.closest("input,a,[data-gh-support],[data-gh-member]")) return;
  const n = e.target.closest("#list,#edit .r,#dress,#letter,.sheet"); if (!n) return; const h = n.scrollWidth > n.clientWidth + 2, v = n.scrollHeight > n.clientHeight + 2 && !n.matches(".r"); if (h || v) swipe = { n, h, x: e.clientX, y: e.clientY, l: n.scrollLeft, t: n.scrollTop, on: false, v: 0, p: 0, at: 0 };
});
addEventListener("pointermove", e => {
  const s = swipe; if (!s || e.pointerType !== "mouse") return; if (!(e.buttons & 1)) { swipe = null; return; } const dx = e.clientX - s.x, dy = e.clientY - s.y, d = s.h ? dx : dy;
  if (!s.on) { if (Math.hypot(dx, dy) < 6) return; if (Math.abs(d) < Math.abs(s.h ? dy : dx)) { swipe = null; return; } s.on = true; pull = null; document.body.style.cursor = "grabbing"; }
  if (s.h) s.n.scrollLeft = s.l - d; else s.n.scrollTop = s.t - d; const now = performance.now(); if (now > s.at) s.v = s.v * .4 + (d - s.p) / Math.max(4, now - s.at) * .6; s.p = d; s.at = now;
});
addEventListener("pointerup", () => {
  const s = swipe; swipe = null; if (!s || !s.on) return; document.body.style.cursor = "";
  const stop = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 0);      // すべらせた時は、押したことにしない
  let v = performance.now() - s.at > 80 ? 0 : Math.max(-3, Math.min(3, s.v)), last = performance.now(); const run = now => { const q = Math.min(32, now - last); last = now; if (s.h) s.n.scrollLeft -= v * q; else s.n.scrollTop -= v * q; v *= Math.pow(.995, q); if (Math.abs(v) > .03) glide = requestAnimationFrame(run); }; glide = requestAnimationFrame(run);
});

function sliders() { const f = b.fl[sel]; if (f) { $("eSize").value = Math.round(f.k * 100); $("eRot").value = Math.round(f.r * 180 / Math.PI); } }
function refresh() {
  const f = b.fl[sel]; $("edit").hidden = !f; $("bUndo").disabled = !past.length; $("done").disabled = $("bTidy").disabled = !flowers(b); $("bClear").hidden = !b.fl.length; dirty = true;
  if (tab === "word" && mode === "make" && document.activeElement !== $("wIn") && refresh.f !== f) { refresh.f = f; tabs(); } refresh.f = f;
  if (!f) return; const F = FL[f.s]; $("eName").textContent = F.n; const C = $("eCols"); C.textContent = "";
  if (!F.own && F.cols.length > 1) F.cols.forEach((c, i) => { const n = el("button", "dot" + (f.c === i ? " on" : "")); n.style.backgroundColor = DOT[c] || "#ccc"; n.title = n.ariaLabel = c; n.onclick = () => { snap(); f.c = lastCol[f.s] = i; f.pop = .86; f.vp = 0; snd("btn"); const t = document.querySelector('.fl[data-s="' + f.s + '"] canvas'); if (t) thumb(t, f.s, i, 0); refresh(); keep(); }; C.append(n); });
  if (F.made) { const { op, dot } = chooser(C, () => { f.pop = .86; f.vp = 0; refresh(); keep(); if (tab === "word" || tab === "photo") tabs(); }), go = i => () => { f.c = i; if (F.made === "photo") lastCol[f.s] = i; snd("btn"); };
    C.append(...(F.made === "word" ? FOIL.map((o, i) => dot({ n: o[0], c: o[1] }, f.c === i, go(i), o[2])) : PH_EDGE.map((o, i) => o[1] ? dot({ n: o[0], c: o[1] }, f.c === i, go(i)) : op(o[0], f.c === i, go(i), o[2])))); }
  $("eFix").hidden = !F.made; $("eFix").textContent = F.made === "word" ? "文字をなおす" : "写真をなおす"; $("eFlip").hidden = !!F.made; $("eCopy").textContent = F.charm ? "もう1つ" : "もう1本";
  $("eTurn").hidden = IMG[f.s].length < 2; $("eTurn").textContent = F.vname ? F.vname[1 - f.v] + "にする" : "向き"; sliders();
}
const act = (id, go) => { $(id).onclick = () => { const f = b.fl[sel]; if (!f) return; snap(); go(f); refresh(); keep(); }; };
act("eTurn", f => { f.v = 1 - f.v; if (f.s === "clover") lastCol.cv = f.v; f.pop = .8; f.vp = 0; snd("move"); }); act("eFlip", f => { f.f = 1 - f.f; f.vs = 1.5; snd("move"); });
act("eFront", f => { if (sel < b.fl.length - 1) { b.fl.splice(sel, 1); b.fl.splice(++sel, 0, f); } snd("btn"); }); act("eBack", f => { if (sel > 0) { b.fl.splice(sel, 1); b.fl.splice(--sel, 0, f); } snd("btn"); });
act("eDel", () => { b.fl.splice(sel, 1); sel = -1; snd("snip"); });
$("eFix").onclick = () => { const f = b.fl[sel]; if (!f) return; if (f.s !== "word") return photoBox(f.s, f); tab = "word"; tabs(); $("list").scrollTo(0, 0); $("wIn").focus(); $("wIn").select(); };
$("eCopy").onclick = () => { const f = b.fl[sel]; if (!f) return; lastCol[f.s] = f.c; const g = add(f.s, null, FL[f.s].made ? { c: f.c, p: f.p, q: f.q && [...f.q], t: f.t, l: f.l } : null); if (g) { g.k = f.k; g.v = FL[f.s].vname ? f.v : g.v; keep(); refresh(); } };
$("eMore").onclick = () => { const m = $("more"); m.hidden = !m.hidden; $("eMore").textContent = m.hidden ? "もっと細かく" : "とじる"; layout(); };
let slid = 0; const slide = (id, go) => { $(id).oninput = () => { const f = b.fl[sel]; if (!f) return; if (Date.now() - slid > 700) snap(); slid = Date.now(); go(f, +$(id).value); keep(); }; }; slide("eSize", (f, v) => { f.k = v / 100; }); slide("eRot", (f, v) => { f.r = v * Math.PI / 180; });
$("bUndo").onclick = () => { if (!past.length) return; b = JSON.parse(past.pop()); sel = -1; snd("off"); refresh(); tabs(); keep(); };
$("bClear").onclick = () => { if (!b.fl.length) return; snap(); leave = { fl: b.fl, t: 0 }; b.fl = []; b.alt = {}; sel = -1; snd("off"); refresh(); keep(); say("全部抜きました。\n「戻す」で、元に戻せます。"); };
$("bTidy").onclick = () => { if (!b.fl.length) return; snap(); arrange(b); sel = -1; b.fl.forEach(f => { f.vs = (Math.random() - .5) * 3; }); snd("add"); refresh(); keep(); };

let sayT = 0; function say(t) { const s = $("say"); s.hidden = false; s.firstElementChild.textContent = ""; t.split("\n").forEach((l, i) => { if (i) s.firstElementChild.append(el("br")); s.firstElementChild.append(l); }); clearTimeout(sayT); sayT = setTimeout(() => { s.hidden = true; }, 3400); }

// ---- 手紙を組み立てる ----
const groupKey = f => f.s + f.c;
function options(g) { const F = FL[g.s], c = F.vname ? (g.four * 2 >= g.n ? F.vname[1] : "_") : F.cols[g.c]; return [...(F.say[c] || []), ...(c === "_" ? [] : F.say._ || [])].map(t => { const [w, tone, kind, text] = t.split("|"); return { w, tone: +tone, kind, text }; }); }
// 花2つを1つの文につなげる。V＝[{ g 花の組, p 花言葉 }] → [[{ g, p, t 文 }], …]（1つの文に、花は2つまで）
const GROUP = p => ({ love: "heart", shy: "heart", vow: "heart", sad: "low", bye: "low", proud: "me", secret: "me", plain: "me" })[p.kind] || p.kind;
function knit(V) {
  const flat = t => t.replace("服、", "服は").replace("守るところ、", "守るところを").replace("気づかうところ、", "気づかうところが").replace(/、/g, ""), whole = t => t.indexOf("。") === t.length - 1, ask = t => /(ください|ましょう|ませんか|信じて)。$/.test(t), polite = t => whole(t) && /(です|ます|ません|ました|でした)。$/.test(t) && !/から|ので/.test(t), base = p => LINK[p.text] && (GROUP(p) === "praise" ? flat(p.text) : LINK[p.text].b), echo = (x, y) => ECHO.some(e => e.test(x) && e.test(y));
  const both = (x, y) => {      // 同じ話どうし：「〜で、〜」。お願いが続く時は「〜から、〜」
    const p = x.p, q = y.p, L = LINK[p.text], M = LINK[q.text]; if (GROUP(p) !== GROUP(q) || !L || !M || (p.tone < 0) !== (q.tone < 0) && GROUP(p) !== "low") return null; let f = L.f, k = M.b;
    if (ask(k)) f = !ask(base(p)) && polite(base(p)) ? base(p).replace("。", "から、") : ""; else if (f && GROUP(p) === "praise") f = "あなたは" + f; else if ((q.kind === "vow" || /大切にします|愛されて/.test(k)) && FLUTTER.test(f)) f = ""; if (/^あなたは/.test(f)) k = k.replace(/^あなたは/, ""); return f && !echo(f, k) && !(/^あなたは/.test(f) && /^あなた/.test(k)) ? [{ ...x, t: f }, { ...y, t: k }] : null;
  };
  const cross = (x, y) => {      // ちがう話どうし：良い話と悪い話は「〜が、〜」、お願いの前は「〜から、〜」
    const p = base(x.p), q = base(y.p); if (!p || !q || !polite(p) || echo(p, q) || /^野菜/.test(q)) return null; const g = GROUP(x.p);
    return x.p.tone * y.p.tone < 0 && !/が、/.test(p) ? [{ ...x, t: p.replace("。", "が、") }, { ...y, t: q }] : x.p.tone > 0 && y.p.tone >= 0 && ask(q) && ["heart", "friend", "thanks"].includes(g) ? [{ ...x, t: p.replace("。", "から、") }, { ...y, t: q }] : null;
  };
  const admire = (x, y) => {      // ほめる文から、お礼や気持ちへ：「あなたは〜で、〜」
    const L = LINK[x.p.text], M = LINK[y.p.text], g = GROUP(y.p); if (GROUP(x.p) !== "praise" || !L || !L.f || !M || y.p.tone < 0) return null; const k = g === "thanks" && THEN.thanks.test(M.b) ? M.b.replace(/^あなたの/, "").replace(/^隣は/, "隣が") : g === "heart" && THEN.heart.test(M.b) ? M.b : ""; return k && !echo(L.f, k) ? [{ ...x, t: "あなたは" + L.f }, { ...y, t: k }] : null;
  };
  let also = 0; const and = (x, y) => {      // 残った文どうし：「〜し、〜」。くどくならないように、1通に1〜2回だけ
    const p = base(x.p), q = base(y.p), near = g => g === "thanks" ? "friend" : g, ok = v => v.p.tone > 0 && ["heart", "friend", "hope", "thanks"].includes(GROUP(v.p)); if (also >= (V.length > 4 ? 2 : 1) || !ok(x) || !ok(y) || near(GROUP(x.p)) !== near(GROUP(y.p)) || !p || !q || !polite(p) || !polite(q) || /(ました|でした)。$/.test(p) || /^(今日|昨日)/.test(q) || /^たぶん|^ただ/.test(p) || FLUTTER.test(p + q) || echo(p, q)) return null; also++; return [{ ...x, t: p.replace("。", "し、") }, { ...y, t: q }];
  };
  const rest = [...V], out = []; for (const [a, c, f, k] of DUO) { const x = rest.findIndex(v => v.p && v.p.text === a), y = rest.findIndex(v => v.p && v.p.text === c); if (x >= 0 && y >= 0) { const X = rest[x], Y = rest[y]; rest[y] = { pair: [{ ...X, t: f }, { ...Y, t: k }] }; rest.splice(x, 1); } }
  while (rest.length) {
    const x = rest.shift(); if (x.pair) { out.push(x.pair); continue; } let hit = null;
    for (let i = 0; i < rest.length && !hit; i++) { const y = rest[i]; if (y.pair) { if (V.length >= CFG.LONG) break; continue; } if (V.length >= CFG.LONG && GROUP(y.p) !== GROUP(x.p)) break; hit = both(x, y) || both(y, x); if (hit) rest.splice(i, 1); }
    out.push(hit || [x]);
  }
  for (let i = 0; i + 1 < out.length; i++) if (out[i].length === 1 && out[i + 1].length === 1) { const x = out[i][0], y = out[i + 1][0], c = cross(x, y) || admire(x, y) || (i || x.p.tone > 0) && admire(y, x) || and(x, y); if (c) out.splice(i, 2, c); }
  return out.map(u => u.length > 1 ? u : [{ ...u[0], t: u[0].p.text }]);
}
function compose(o) {
  const m = new Map(); o.fl.forEach(f => { if (FL[f.s].charm) return; const k = groupKey(f), g = m.get(k) || { key: k, s: f.s, c: f.c, n: 0, a: 0, four: 0 }; g.n++; g.four += f.v; g.a += FL[f.s].size * f.k * (FL[f.s].leaf ? .3 : FL[f.s].kind === "head" ? 1 : .5); m.set(k, g); });
  const G = [...m.values()].sort((p, q) => q.a - p.a), use = G.slice(0, CFG.LINES), long = use.length >= CFG.LONG, used = new Set(), pts = {};
  use.forEach((g, i) => { g.op = options(g); g.op.forEach(p => { const k = MOOD[p.kind]; pts[k] = (pts[k] || 0) + g.a / g.op.length * (i ? 1 : 1.6); }); });
  const theme = Object.keys(pts).sort((p, q) => pts[q] - pts[p])[0];
  // 花言葉をえらぶ：ふだんは本数で決まる。花の種類が多い時は、いちばん多い話の種類に近い物をえらんで、話をそろえる
  use.forEach((g, i) => { const n = g.op.length, at = [...Array(n).keys()].map(q => (g.n - 1 + q) % n), fresh = at.filter(q => !used.has(g.op[q].w)), c = fresh.length ? fresh : at; g.j = (long && i ? c.find(q => MOOD[g.op[q].kind] === theme) : null) ?? c[0]; used.add(g.op[g.j].w); });
  if (long) {      // ならべ方：良い話をまとめてから、言いにくい話へ。いちばん多い花が怖い話なら、先に怖い話
    const line = use => { const p = g => g.op[g.j], bad = p(use[0]).tone < 0, part = g => { const q = p(g), soft = q.tone === 0 && (q.kind === "sad" || q.kind === "bye"); return bad ? (q.tone < 0 ? 0 : soft ? 1 : 2) : (q.tone < 0 ? 3 : soft ? 2 : 1); }, first = bad ? use[0] : null; return [...use].sort((x, y) => part(x) - part(y) || (y === first) - (x === first) || ARC[p(x).kind] - ARC[p(y).kind] || y.a - x.a); };
    // いちばん多い花のほかは、調子（良い・悪い）を変えずに、となりの花と1つの文につながる花言葉があれば、そちらをえらぶ（「言いかえる」で変えた花にほかの花がつられないように、ここでは変えた分を見ない）
    const count = () => knit(line(use).map(g => ({ g, p: g.op[g.j] }))).length, back = /^(ここまで|さっき|これ以上は)/; let best = count();
    for (let r = 0; r < 2; r++) use.forEach((g, i) => { if (i) g.op.forEach((q, j) => { const old = g.j, w = g.op[old]; if (j === old || Math.sign(q.tone) !== Math.sign(w.tone) || back.test(q.text) || use.some(h => h !== g && h.op[h.j].w === q.w)) return; g.j = j; const c = count(); if (c < best) best = c; else g.j = old; }); });
    use.splice(0, use.length, ...line(use));
  }
  const at = (g, j) => { g.j = j; return g.op[j]; }, P = use.map((g, i) => { const n = g.op.length, my = o.alt[g.key]; if (my != null) return at(g, my % n); const back = /^(ここまで|さっき|これ以上は)/; return at(g, !i && back.test(g.op[g.j].text) ? Math.max(0, g.op.findIndex(q => !back.test(q.text))) : g.j); });      // 前の話を受ける文は、1行目に置かない
  // 花2つを1つの文にまとめてから、文と文の間に前置きを入れる
  const U = knit(use.map((g, i) => ({ g, p: P[i] }))), topic = p => p.kind === "shy" ? "love" : p.kind, A = U.map(u => u[0].p), Z = U.map(u => u.at(-1).p), lead = U.map(() => null); let low = null;      // low＝悪い話・悲しい話をしたまま、まだ良い話に戻っていない
  const heavy = p => p.kind === "sad" || p.tone < 0;
  U.forEach((u, i) => { const p = A[i], q = Z[i - 1]; if (q) lead[i] = p.tone < 0 && !["sad", "bye", "sorry"].includes(p.kind) ? (q.tone < 0 ? "worse" : "dark") : heavy(p) ? (GROUP(p) === GROUP(q) ? null : p.kind === "sad" && !p.tone ? "old" : p.kind) : low && p.tone > 0 ? low : null; u.forEach(({ p }) => { if (heavy(p)) low = p.kind === "sad" || p.kind === "bye" || p.kind === "sorry" ? "still" : "calm"; else if (p.tone > 0) low = null; }); });
  U.map((u, i) => i).filter(i => i && !lead[i] && !heavy(A[i]) && topic(A[i]) !== topic(Z[i - 1])).sort((x, y) => LEADS.indexOf(topic(A[x])) - LEADS.indexOf(topic(A[y])) || x - y).forEach(i => { if (!lead[i - 1] && !lead[i + 1] && lead.filter(k => LEADS.includes(k)).length < 2) lead[i] = topic(A[i]); });
  const said = new Set(), out = []; let more = false;
  U.forEach((u, i) => {
    const body = u.map(v => v.t).join(""); let join = "", T = u.map(v => v.t);
    if (lead[i]) { const L = LEAD[lead[i]].filter(([t, no]) => !(no && no.test(body)) && !(t.startsWith("いろいろ") && out.length < 3)), F = L.filter(([t]) => !said.has(t)); join = F.length ? F[(i + u[0].g.n) % F.length][0] : ""; said.add(join); }
    else if (i && A[i].kind === "praise" && Z[i - 1].kind === "praise") { T[0] = T[0].replace(/^あなたは、?/, ""); if (!more) { join = "それに、"; more = true; } }      // 同じ主語をくり返さない
    u.forEach(({ g, p }, n) => out.push({ ...g, ...p, u: i, ops: g.op.length, mood: MOOD[p.kind], text: (n ? "" : join) + T[n], name: FL[g.s].vname && g.four * 2 >= g.n ? "四つ葉のクローバー" : (FL[g.s].own || FL[g.s].cols.length < 2 ? "" : { 赤: "赤い", 白: "白い", 黄: "黄色い", 青: "青い", 黒: "黒い" }[FL[g.s].cols[g.c]] || FL[g.s].cols[g.c] + "の") + FL[g.s].n }));
  });
  if (G.length === 1 && G[0].s === "rose" && FL.rose.cols[G[0].c] === "赤" && ROSES[G[0].n]) out[0].num = ROSES[G[0].n];
  const L = {}, t = out.map(l => l.tone), M = {}; out.forEach((l, i) => { L[l.kind] = (L[l.kind] || 0) + 1; M[l.mood] = (M[l.mood] || 0) + ({ dark: 1.7, bye: 1.3, "": .6 }[l.mood] || 1) + (i === out.length - 1 ? .5 : 0); });
  return { lines: out, rest: G.slice(CFG.LINES).map(g => FL[g.s].n), open: long ? OPENS[out[0].kind] || OPEN : "", end: ENDS[out[out.length - 1].kind], title: TITLES.find(([ok]) => ok(L, t, out))[1], mood: L.dark >= 2 || out.at(-1).mood === "dark" ? "dark" : Object.keys(M).sort((p, q) => M[q] - M[p])[0] };
}
const learn = l => { const k = store.get("book", {}), id = l.s + "|" + l.w; if (!k[id]) { k[id] = 1; store.set("book", k); } };
function showLetter(slow) {
  letter = compose(b); const T = ++writing, box = $("lines"); box.textContent = ""; $("lOpen").textContent = letter.open; $("lOpen").hidden = !letter.open; $("lEnd").textContent = ""; $("after").hidden = !!slow; pen(0);
  // 1つの文が1つのかたまり（.ln）。中は花ごとに分かれていて、文も花の名前も、別々に押せる
  const boxes = []; letter.lines.forEach(l => { if (!boxes[l.u]) { const d = el("div", "ln"); d.append(el("p"), el("div", "who2")); box.append(d); boxes[l.u] = d; } });
  const rows = letter.lines.map(l => {
    const d = boxes[l.u], n = el("span", "pt" + (l.mood ? " m-" + l.mood : "")), s = el("button", "", l.name + "　" + l.w), k = { n, d, l, last: letter.lines.filter(v => v.u === l.u).at(-1) === l }; [...l.text].forEach(c => { const q = el("i", slow ? "" : "s", c); if (l.mood === "dark") q.style.top = (Math.random() * 3.4 - 1.7).toFixed(1) + "px"; n.append(q); }); if (l.ops > 1 && !gift) s.append(el("u", "", "言いかえる")); d.firstChild.append(n); d.lastChild.append(s); if (!slow) d.classList.add("ok"); learn(l);
    n.onclick = s.onclick = () => { if (writing === T && slow && !k.done) return skip(); if (gift || l.ops < 2) { flash(l.key); return; } b.alt[l.key] = (l.j + 1) % l.ops; snd("off"); showLetter(0); flash(l.key); store.set("now", encode(b, names())); }; return k; });
  dress(slow);
  const finish = () => { hot = null; dirty = true; pen(0); air(letter.mood); $("note").classList.add("sealed"); rows.forEach(k => { k.done = 1; k.d.classList.add("ok"); k.n.querySelectorAll("i").forEach(i => i.classList.add("s")); }); $("lEnd").textContent = letter.end; const t = $("lTitle"); t.textContent = letter.title; const first = $("after").hidden; $("after").hidden = false;
    const hint = $("lHint"); hint.textContent = ""; const H = []; if (letter.lines[0].num) H.push(letter.lines[0].num); if (!gift) { if (letter.lines.some(l => l.ops > 1)) H.push("文を押すと、同じ花の別の花言葉に変わります。"); H.push("花の本数や組み合わせを変えると、言うことも変わります。"); } const R = [...new Set(letter.rest)]; if (R.length) H.unshift("手紙になるのは、多く入れた花から" + CFG.LINES + "種類までです。", (R.length < 3 ? R.join("と") : R[0] + "など、" + R.length + "種類の花") + "は、花束だけに入っています。"); H.forEach(h => hint.append(el("div", "", h))); if (slow && first) { snd("end"); if (window.ghTrack) ghTrack("result_view"); } };
  showLetter.finish = null; if (!slow) return finish();
  showLetter.finish = () => { if (writing === T) { writing++; showLetter.finish = null; finish(); } };
  (async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(650);
    for (let i = 0; i < rows.length; i++) { if (writing !== T) return; const md = letter.lines[i].mood; hot = letter.lines[i].key; dirty = true; if (md === "dark" && air.now !== "dark") { hush(1); await wait(700); if (writing !== T) return; } air(md); b.fl.forEach(f => { if (groupKey(f) === hot) f.vs = (f.vs || 0) + 1.3 * (Math.random() < .5 ? -1 : 1); }); rows[i].d.scrollIntoView({ block: "nearest", behavior: "smooth" }); await wait(260); pen(1);
      for (const c of rows[i].n.querySelectorAll("i")) { if (writing !== T) return; c.classList.add("s"); await wait(CFG.WRITE * PACE[md] * (/[、。]/.test(c.textContent) ? 5 : 1)); } pen(0); rows[i].done = 1; if (rows[i].last) rows[i].d.classList.add("ok"); await wait(rows[i].last ? 620 : 120); }
    if (writing === T) { showLetter.finish = null; finish(); }
  })();
}
// ---- 手紙の着せかえ：便せん・インク・封ろう ----
let plain = "", drawn = "";
const inkOf = o => { const n = PAPERS[o.paper].night; return { c: INKS[o.ink][n ? "l" : "c"], sub: n ? "#c3c6e4" : o.paper === 3 ? "#5f3f22" : o.paper === 5 ? "#77552f" : "" }; };
function dress(slow) {
  const n = $("note"), k = inkOf(b), q = $("lSeal"); n.style.color = k.c; n.style.setProperty("--sub", k.sub || "#8b7568"); n.classList.toggle("sealed", !slow); n.dataset.p = b.paper; q.hidden = !b.seal;
  if (b.seal) { const x = q.getContext("2d"); x.clearRect(0, 0, 220, 220); x.drawImage(HANA.seal(b.seal, b.scol), 0, 0); } drawn = ""; sheet();
}
function sheet() {      // 便せんは、手紙の長さに合わせて描き直す
  const n = $("note"), w = n.offsetWidth, h = n.offsetHeight, id = [b.paper, w, h].join(); if (mode !== "letter" || !w || drawn === id) return; drawn = id; if (!b.paper) { n.style.backgroundImage = plain; return; }
  const d = Math.min(2, devicePixelRatio || 1), c = HANA.cv(w * d, h * d), x = c.getContext("2d"), g = 7 * d; x.shadowColor = "rgba(80,50,30,.34)"; x.shadowBlur = 6 * d; x.shadowOffsetY = 2 * d; x.drawImage(HANA.paper(c.width - g * 2, c.height - g * 2, b.paper), g, g); n.style.backgroundImage = "url(" + c.toDataURL("image/png") + ")";
}
const showSeal = () => requestAnimationFrame(() => { const L = $("letter"), q = $("lSeal").getBoundingClientRect(), d = $("dress").getBoundingClientRect(); L.scrollBy({ top: q.bottom + 26 - d.top, behavior: "smooth" }); });
function dressBox() {
  const L = $("dress"), at = L.scrollLeft; L.textContent = ""; const { set, op, dot } = chooser(L, () => { store.set("now", encode(b, names())); dress(0); dressBox(); });
  set("便せん", ...PAPERS.map((o, i) => op(o.n, b.paper === i, () => { b.paper = i; snd("paper"); }, o.m)));
  set("封ろう", ...SEALS.map((t, i) => op(t, b.seal === i, () => { b.seal = i; snd(i ? "tie" : "off"); if (i) showSeal(); }, i > 2 ? 1 : 0))); if (b.seal) set("封ろうの色", ...SCOL.map((o, i) => dot(o, b.scol === i, () => { b.scol = i; snd("btn"); showSeal(); }, i % 2 || i > 2 ? 1 : 0)));
  set("インク", ...INKS.map((o, i) => dot(PAPERS[b.paper].night ? { n: o.n, c: o.l } : o, b.ink === i, () => { b.ink = i; snd("btn"); }, i > 1 ? 1 : 0))); L.scrollLeft = at;
}
$("bDress").onclick = () => { const L = $("dress"); L.hidden = !L.hidden; $("bDress").textContent = L.hidden ? "手紙を着せかえる" : "着せかえをとじる"; if (!L.hidden) { dressBox(); $("letter").scrollTo({ top: 0, behavior: "smooth" }); } snd("btn"); };
// ---- 完成した花束の置き方 ----
const places = () => ({ stand: ["白い部屋", "", "部屋"], vase: ["白い机", "", "部屋", "浮かべる"], crown: ["白い机", "リネンの布", "壁", "浮かべる"], wrap: ["白い机", "リネンの布", "部屋", "浮かべる"] }[b.mode]), placeOn = (p, i) => p === i || b.mode === "vase" && i === 0 && p === 1 || b.mode === "stand" && i === 0 && p !== 2;
function placeBox() {
  const L = $("place"), at = L.scrollLeft, how = places(); L.textContent = "";
  const go = f => () => { f(); lay = calm ? 1 : 0; dirty = true; snd("paper"); store.set("now", encode(b, names())); placeBox(); };
  how.forEach((n, i) => { if (!n) return; const c = el("button", placeOn(b.place, i) ? "on" : "", n); c.onclick = go(() => { b.place = i; }); L.append(c); });
  if (HANA.pose(b) === "top") { const c = el("button", "turn", "向き"); c.onclick = go(() => { b.tilt = (b.tilt + 1) % 3; }); L.append(c); } L.scrollLeft = at;
}
// ---- 手紙の気分：書いている文に合わせて、部屋の光と舞う物が変わる。怖い文では曲が止まる ----
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, AIR = { love: 0, friend: 0, dark: 0, bye: 0 }; let quiet = false;
function air(m) { if (air.now !== m) air.t = 0; air.now = m; hush(m === "dark"); }
function hush(on) { quiet = !!on; if (!bgm) return; if (quiet) bgm.pause(); else if (!mute && !document.hidden && bgm.paused) bgm.play().catch(() => {}); }
function breathe(dt, t) {      // 光をなめらかに変えながら、手紙の気分の花を動かす。動いている間は true
  let live = false; for (const k in AIR) { const to = air.now === k ? 1 : 0; AIR[k] += (to - AIR[k]) * Math.min(1, dt * (k === "dark" ? 2.6 : 1.5)); if (AIR[k] < .01 && !to) AIR[k] = 0; if (AIR[k]) live = true; }
  if (hot && !calm) { air.t = (air.t || 0) + dt; const beat = air.now === "love" && air.t > .95 || air.now === "friend" && air.t > .7; if (beat) air.t = 0; if (beat || air.now === "dark") b.fl.forEach(f => { if (groupKey(f) !== hot) return; if (air.now === "love") { f.pop = f.pop == null ? 1 : f.pop; f.vp = (f.vp || 0) + 1.5; } else f.vs = (f.vs || 0) + (Math.random() - .5) * (air.now === "dark" ? 1.1 : 2.2); }); }
  return live;
}
const skip = () => { if (showLetter.finish) showLetter.finish(); }; let flT = 0;
function flash(k) { hot = k; dirty = true; clearTimeout(flT); flT = setTimeout(() => { hot = null; dirty = true; }, 1300); }

// ---- 画面の切りかえ ----
function go(m) {
  mode = m; document.body.className = m + (gift ? " gift" : ""); $("title").hidden = m !== "title"; $("say").hidden = true; hot = null; if (m !== "letter") { air(""); for (const k in AIR) AIR[k] = 0; writing++; showLetter.finish = null; pen(0); }
  if (m === "title") { const now = store.get("now", null); $("bCont").hidden = !now || gift; $("bKeep").hidden = !store.get("keep", []).length || gift; if (!gift) { b = SAMPLE(); } }
  grown = HANA.wrapK(b); $("dress").hidden = true; $("bDress").textContent = "手紙を着せかえる";
  if (m === "make") { sel = -1; tabs(); refresh(); }
  if (m === "letter") { placeBox(); lay = calm ? 1 : 0; eye.t = 0; }
  layout();
}
function start(o) { b = o; past = []; gift = false; giftUI(); go("make"); if (!b.fl.length) say("花を押すと、花束に入ります。\n入れた花は、指で引いて動かせます。"); }
$("bStart").onclick = () => { snd("open"); if (gift) { go("letter"); tie = 0; showLetter(1); return; } $("to").value = ""; const was = decode(store.get("now", "")); start(blank()); undoTo(was); };
$("bCont").onclick = () => { const o = decode(store.get("now", "")); if (o && o.names) [$("to").value, $("fr").value] = o.names; start(o || blank()); };
$("bBack").onclick = () => { if (mode === "letter" && !gift) return $("bFix").click(); if (gift) return location.hash = ""; go("title"); };
$("done").onclick = () => { if (!flowers(b)) return; sel = -1; refresh(); keep(); store.set("now", encode(b, names())); go("letter"); tie = 0; snd("tie"); $("letter").scrollTop = 0; showLetter(1); };
$("bFix").onclick = () => { if (gift) { gift = false; giftUI(); history.replaceState(null, "", location.pathname); past = []; } go("make"); }; $("bNew").onclick = () => { if (gift) [$("to").value, $("fr").value] = [$("fr").value, $("to").value]; history.replaceState(null, "", location.pathname); if (!gift) $("to").value = ""; const was = gift ? null : b; start(blank()); undoTo(was); };
// 新しく始めた後でも、「戻す」で前の花束に戻れる
function undoTo(o) { if (o && o.fl.length) { past = [JSON.stringify(o, (k, v) => ["sw", "vs", "pop", "vp", "names"].includes(k) ? undefined : v)]; $("bUndo").disabled = false; } }
["to", "fr"].forEach(i => $(i).addEventListener("change", () => { if (!gift && mode === "letter") store.set("now", encode(b, names())); }));

// ---- 花束を短い文字にする（続き・とっておく・贈るリンクに使う）----
// 写真の入れ方 how：なし＝この端末の中の名前だけ / "link"＝小さく粗い写真を入れる / "bare"＝入れない（だれでも見られる所に出すリンク）
function encode(o, names, how) {
  const a = [5, { wrap: 0, vase: 1, crown: 2, stand: 3 }[o.mode] | o.wrap << 2 | (o.mode === "stand" ? o.st | o.back << 1 : o.vase) << 4, o.wcol | o.pat << 4, o.rib | o.rcol << 2, o.bg, o.paper | o.ink << 4, o.seal | o.scol << 4, o.place | o.tilt << 2, o.fl.length]; const r8 = v => Math.max(0, Math.min(255, Math.round(v)));
  o.fl.forEach(f => a.push(ORDER.indexOf(f.s), f.c << 2 | f.v << 1 | f.f, r8(f.x / 4), r8(f.y / 5), r8((f.r / Math.PI + 1) * 127.5), r8(f.k * 100)));
  const live = new Set(o.fl.map(groupKey)), al = Object.keys(o.alt).filter(k => live.has(k)); a.push(al.length); al.forEach(k => { const f = o.fl.find(g => groupKey(g) === k); a.push(ORDER.indexOf(f.s), f.c, o.alt[k]); });
  const T = new TextEncoder(), ph = o.fl.filter(f => f.p); let room = 1500, left = ph.length;
  o.fl.forEach(f => {
    if (f.s === "word") { const t = T.encode(f.t); a.push(f.l || 0, t.length, ...t); } else if (FL[f.s].made) {
      const q = f.q || [1, 0, 0], t = !f.p || how === "bare" ? null : how === "link" ? OSHI.tiny(f, Math.max(330, Math.floor(room / left))) : T.encode(f.p); if (f.p) left--;
      if (!t) a.push(0); else if (how === "link") { room -= t.length; a.push(2, t.length >> 8, t.length & 255, ...t); } else a.push(1, t.length, ...t, r8((q[0] - 1) * 85), r8((q[1] + 1) * 127.5), r8((q[2] + 1) * 127.5));
    }
  });
  if (names) { const t = new TextEncoder(), p = t.encode(names[0].slice(0, 12)), q = t.encode(names[1].slice(0, 12)); a.push(p.length, ...p, q.length, ...q); }
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decode(s) {      // 人から届いた文字も読むので、範囲の外の値は受けつけない
  try {
    const t = atob(s.replace(/-/g, "+").replace(/_/g, "/")), a = [...t].map(c => c.charCodeAt(0)); let i = 0; const g = () => { if (i >= a.length) throw 0; return a[i++]; }, lim = (v, n) => { if (v >= n) throw 0; return v; };
    const ver = lim(g() - 1, 5) + 1, o = blank(); let v = g(); o.mode = ["wrap", "vase", "crown", "stand"][v & 3]; o.wrap = Math.min(2, Math.max(1, v >> 2 & 3)); if (o.mode === "stand") { v = lim(v >> 4, 2 * BACKS.length + 2); o.st = v & 1; o.back = v >> 1; } else o.vase = lim(v >> 4, 3); v = g(); const old = ver < 5; o.wcol = old ? lim(OLDCOL.w[v & 15] ?? 99, 8) : lim(v & 15, WCOL.length); o.pat = lim(v >> 4, PATS.length); if (o.wrap === 2) o.pat = 0; v = g(); o.rib = v & 3; o.rcol = old ? lim(OLDCOL.r[v >> 2] ?? 99, 8) : lim(v >> 2, RCOL.length); o.bg = lim(g(), BGS.length); if (ver > 1) { v = g(); o.paper = lim(v & 15, PAPERS.length); o.ink = lim(v >> 4, INKS.length); v = g(); o.seal = lim(v & 15, SEALS.length); o.scol = lim(v >> 4, SCOL.length); } if (ver > 2) { v = g(); o.place = v & 3; o.tilt = lim(v >> 2, 3); } else if (BGS[o.bg].img) o.place = 2;
    for (let n = lim(g(), CFG.MAX + 1); n--;) { const s = ORDER[lim(g(), ORDER.length)], c = g(), f = mk(s, lim(c >> 2, FL[s].cols.length), Math.min(c >> 1 & 1, Math.max(0, IMG[s].length - 1))); f.f = c & 1; f.x = g() * 4; f.y = g() * 5; f.r = (g() / 127.5 - 1) * Math.PI; f.k = g() / 100; clampF(f); o.fl.push(f); }
    if (i < a.length) for (let n = g(); n--;) { const s = ORDER[lim(g(), ORDER.length)], c = g(); o.alt[s + c] = g(); }
    const some = n => { if (i + n > a.length) throw 0; return a.slice(i, i += n); };
    if (ver > 3) o.fl.forEach(f => {
      if (f.s === "word") { f.l = lim(g(), WORD_LAY.length); f.t = cleanWord(new TextDecoder().decode(new Uint8Array(some(g())))); if (!f.t.trim()) throw 0; } else if (FL[f.s].made) {
        const how = lim(g(), 3); if (how === 1) { const id = String.fromCharCode(...some(g())), q = some(3); if (/^[pg][a-z0-9]{1,9}$/.test(id)) { f.p = id; f.q = [1 + q[0] / 85, q[1] / 127.5 - 1, q[2] / 127.5 - 1]; } }
        if (how === 2) { const id = OSHI.untiny(some(lim(g() << 8 | g(), 4001))); if (id) { f.p = id; f.q = [1, 0, 0]; } }
      }
    });
    if (i < a.length) { const T = new TextDecoder(), rd = () => { const n = g(), r = T.decode(new Uint8Array(a.slice(i, i + n))); i += n; return [...r].slice(0, 12).join(""); }; o.names = [rd(), rd()]; }
    return o;
  } catch (e) { return null; }
}

// ---- 画像・共有 ----
const names = () => [$("to").value.trim(), $("fr").value.trim()];
async function card(o, L, N, S) {
  await OSHI.wait(o); await Promise.all(["20px HtMin", "20px HtKlee", "20px HtMaru", "20px HtKanji"].map(f => document.fonts.load(f, "花束の手紙" + N.join("")).catch(() => {})));
  const w = 1080, h = 1440, c = HANA.cv(w, h), x = c.getContext("2d"), KL = '"HtKlee","HtKanji","Klee One",serif'; x.imageSmoothingQuality = "high"; let fs = 36, rows, ph; const E = o.paper ? 26 : 0;      // 模様のある便せんは、上下の余白を広げる
  const wrap = (t, mw) => { const out = []; let s = ""; for (const ch of t) { if (x.measureText(s + ch).width > mw && !/[、。]/.test(ch)) { out.push(s); s = ch; } else s += ch; } out.push(s); return out; };
  // 1つの文を、色のちがう花ごとの部分に分けたまま折り返す
  const sent = []; L.lines.forEach(l => (sent[l.u] = sent[l.u] || []).push(l)); const col = l => l.mood === "dark" ? (PAPERS[o.paper].night ? "#ff9aa2" : "#9c1524") : inkOf(o).c;
  const lay = (u, r) => { let n = 0; const C = u.flatMap(l => [...l.text].map(() => col(l))); return r.map(t => { const S = []; for (const ch of t) { const c = C[n++], z = S.at(-1); z && z.c === c ? z.t += ch : S.push({ c, t: ch }); } return S; }); };
  for (; fs >= 25; fs--) { x.font = fs + "px " + KL; rows = sent.map(u => lay(u, wrap(u.map(l => l.text).join(""), 790))); ph = 190 + E * 2 + (L.open ? fs * 1.36 + 12 : 0) + rows.reduce((s, r) => s + r.length * fs * 1.36 + 34, 0) + fs * 2.6; if (ph < 690 + E) break; }
  ph = Math.min(ph, 830); const top = h - ph - 34; HANA.stage(x, o, w, h, { l: 34, r: w - 34, t: S.frame ? 60 : 34, b: top + (o.mode === "stand" ? -26 : HANA.pose(o) === "top" ? 34 : 30) }, {}); HANA.mood(x, w, h, L.mood, .85, 7.3); OMOTE.scatter(x, o, S.fall, top); OMOTE.frame(x, o, S.frame, top);
  x.save(); x.translate(w / 2, top + ph / 2); x.rotate(-.012); if (S.cover) OMOTE.open(x, 1006, ph + 34, WCOL[S.ccol].c); x.shadowColor = "rgba(70,45,30,.35)"; x.shadowBlur = 26; x.shadowOffsetY = 10; const pp = HANA.kit.desk, ik = inkOf(o); if (o.paper) x.drawImage(HANA.paper(960, ph, o.paper), -480, -ph / 2, 960, ph); else x.drawImage(pp, pp.width * .04, pp.height * .035, pp.width * .92, pp.height * .915, -480, -ph / 2, 960, ph); x.shadowColor = "transparent"; x.translate(-395, -ph / 2);
  x.fillStyle = o.paper || o.ink ? ik.c : "#6b4a42"; x.font = '38px "HtMin",serif'; x.textAlign = "center"; x.fillText(L.title, o.paper === 5 ? 320 : 395, 80 + E, o.paper === 5 ? 490 : 600); x.textAlign = "left"; x.fillStyle = ik.c; let y = 134 + E; x.font = fs * .9 + "px " + KL; if (N[0]) x.fillText(N[0] + "へ", 70, y + 6); y += N[0] ? 24 : -14;
  if (L.open) { x.font = fs + "px " + KL; y += fs * 1.36; x.fillText(L.open, 0, y); y += 12; }
  sent.forEach((u, i) => { x.font = fs + "px " + KL; rows[i].forEach(r => { y += fs * 1.36; let q = 0; r.forEach(z => { x.fillStyle = z.c; x.fillText(z.t, q, y); q += x.measureText(z.t).width; }); }); y += 25; x.font = '19px "HtMaru",sans-serif'; x.fillStyle = ik.sub || "#a07c6c"; x.fillText(u.map(l => l.name + "　" + l.w).join("　／　"), 3, y, 787); y += 9; });
  x.font = fs * .92 + "px " + KL; x.fillStyle = ik.c; y += fs * 1.5; x.fillText(L.end, 0, y); if (N[1]) { const q = x.measureText(L.end).width + x.measureText(N[1] + "より").width > 600; x.textAlign = "right"; x.fillText(N[1] + "より", 640, y + (q ? fs * 1.25 : 4)); } if (o.seal) { x.shadowColor = "rgba(50,25,15,.45)"; x.shadowBlur = 10; x.shadowOffsetY = 5; x.translate(752, ph - 84 - E * .6); x.rotate(.16); x.drawImage(HANA.seal(o.seal, o.scol), -66, -66, 132, 132); } x.restore();
  x.textAlign = "left"; x.font = '20px "HtMaru",sans-serif'; x.fillStyle = BGS[o.bg].dark || L.mood === "dark" || L.mood === "bye" ? "rgba(255,255,255,.85)" : "rgba(90,64,52,.8)"; const m = S.frame && S.frame < 4 ? 72 : 26; x.fillText("花束の手紙", m, m + 14); x.fillText("gunhana.com/hanataba-tegami", m, m + 40); if (lvl() >= 1) { if (S.frame > 3) x.fillText("★ サポーター", m, m + 66); else { x.textAlign = "right"; x.fillText("★ サポーター", w - m, m + 14); } }
  return c;
}
const over = (...n) => { const s = $("sheet"); s.className = "sheet"; turnN++; s.textContent = ""; s.append(...n); $("over").hidden = false; s.scrollTop = 0; }, closeBtn = () => { const c = el("button", "mid", "とじる"); c.onclick = () => { $("over").hidden = true; }; return c; }, row = (...n) => { const d = el("div", "btns"); d.append(...n); return d; };
$("over").addEventListener("click", e => { if (e.target === $("over")) $("over").hidden = true; });
// ---- 贈る画像を作る：表紙・背景・飾りを選ぶ。花束と手紙の中身は、そのまま ----
const LOOK = { cover: 1, ccol: 0, frame: 0, fall: 0 }, MAX = { cover: COVERS, ccol: WCOL, frame: FRAMES, fall: FALLS }; let wear = null, setAt = null, leaf = "cover", shots = null, turnN = 0;
function readLook() { const s = store.get("look", {}) || {}; wear = {}; for (const k in LOOK) wear[k] = Number.isInteger(s[k]) && s[k] >= 0 && s[k] < MAX[k].length ? s[k] : LOOK[k]; }
const pngOf = c => new Blob([Uint8Array.from(atob(c.toDataURL("image/png").split(",")[1]), v => v.charCodeAt(0))], { type: "image/png" });
$("bImg").onclick = () => {
  snd("paper"); readLook(); setAt = { place: b.place, bg: b.bg }; const s = $("sheet"), V = el("div", "mkv"), T = el("div", "mkt"), O = el("div", "mko"), go = el("button", "big"), touch = matchMedia("(pointer:coarse)").matches, can = touch && navigator.canShare && navigator.canShare({ files: [new File([new Blob(["a"])], "a.png", { type: "image/png" })] }); go.textContent = can ? "この画像を贈る" : "画像を保存";
  over(V, T, O, row(go, closeBtn())); s.classList.add("mk"); wheelX(O);
  const draw = async () => {
    const n = ++turnN, o = { ...b, ...setAt }, S = { ...wear }; shots = null; go.disabled = true; let L; try { L = [await card(o, letter, names(), S)]; if (n !== turnN) return; if (S.cover) L.unshift(await front(o, letter, names(), S)); } catch (e) { if (n === turnN) V.replaceChildren(el("div", "", "画像を作れませんでした。もう一度ためしてください。")); return; }
    if (n !== turnN) return; const sl = V.scrollLeft; V.replaceChildren(...L.map(c => { const d = el("div"); d.append(c); return d; })); V.scrollLeft = sl;
    shots = new Promise(ok => setTimeout(() => { if (n !== turnN) return ok(null); const F = L.map((c, i) => new File([pngOf(c)], L.length > 1 ? "hanataba-" + (i + 1) + ".png" : "hanataba.png", { type: "image/png" })); L.forEach((c, i) => { const im = new Image(); im.alt = L.length > 1 && !i ? "手紙の表紙" : "花束と手紙"; im.onload = () => { if (n === turnN) c.replaceWith(im); setTimeout(() => URL.revokeObjectURL(im.src), 500); }; im.src = URL.createObjectURL(F[i]); }); go.disabled = false; ok(F); }, 260));
  };
  const box = () => {
    T.replaceChildren(...[["cover", "表紙"], ["back", "背景"], ["deco", "飾り"]].map(([k, n]) => { const t = el("button", leaf === k ? "on" : "", n); t.onclick = () => { leaf = k; snd("btn"); O.scrollLeft = 0; box(); if (k === "cover") V.scrollTo({ left: 0, behavior: "smooth" }); }; return t; }));
    const x = O.scrollLeft; O.textContent = ""; const { set, op, dot } = chooser(O, () => { store.set("look", wear); snd("btn"); box(); draw(); }, 1), pick = (k, L) => L.map((n, i) => op(n, wear[k] === i, () => { wear[k] = i; }));
    if (leaf === "cover") { set("手紙の表紙", ...pick("cover", COVERS)); if (wear.cover) set("表紙の色", ...WCOL.map((o, i) => dot(o, wear.ccol === i, () => { wear.ccol = i; }))); }
    if (leaf === "back") { set("置く所", ...places().map((n, i) => n && op(n, placeOn(setAt.place, i), () => { setAt.place = i; })).filter(Boolean)); set("色と部屋", ...BGS.map((o, i) => op(o.n, setAt.bg === i, () => { setAt.bg = i; if (o.img && b.mode !== "stand") setAt.place = 2; }, o.m))); }
    if (leaf === "deco") { set("ふち", ...pick("frame", FRAMES)); set("散らす", ...pick("fall", FALLS)); } O.scrollLeft = x;
  };
  go.onclick = async () => { const F = shots && await shots; if (!F) return; if (can) { navigator.share({ files: F }).catch(() => {}); return; } for (const f of F) { const a = el("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); await new Promise(r => setTimeout(r, 350)); } };
  box(); setTimeout(draw, 30);
};
async function front(o, L, N, S) {      // 表紙の絵
  const c = HANA.cv(1080, 1440), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; HANA.stage(x, o, 1080, 1440, { l: 34, r: 1046, t: 34, b: 1100 }, { bare: 1 }); OMOTE.scatter(x, o, S.fall, 1440); OMOTE.frame(x, o, S.frame, 1440); OMOTE.cover(x, o, L, N, S); return c;
}
const wheelX = n => n.addEventListener("wheel", e => { if (n.scrollWidth > n.clientWidth + 4 && e.deltaY) { n.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
function askPhoto() { return new Promise(ok => { const y = el("button", "big", "写真も贈る"), n = el("button", "mid", "やめる"), end = v => () => { $("over").hidden = true; ok(v); }; y.onclick = end(true); n.onclick = end(false); over(el("h2", "", "写真も、リンクに入ります"), el("div", "", "届く写真は、小さくて粗くなります。"), el("div", "", "リンクを知っている人は、だれでも写真を見られます。"), el("div", "", "きれいなまま送りたい時は、「画像で贈る」で送ってください。"), row(y, n)); }); }
$("bGift").onclick = async () => {
  const pic = b.fl.some(f => f.p); if (pic && !(await askPhoto())) return; const url = SHARE_URL + "#" + encode(b, names(), "link"); const n = names()[1], text = (n ? n + "さんから、" : "") + "花束が届いています。";
  if (matchMedia("(pointer:coarse)").matches && navigator.share) { try { await navigator.share({ text, url }); } catch (e) {} return; }
  let ok = true; try { await navigator.clipboard.writeText(text + "\n" + url); } catch (e) { ok = false; }
  const t = el("input"); t.value = url; t.readOnly = true; t.style.cssText = "width:100%;height:40px;padding:0 10px;user-select:text;-webkit-user-select:text"; t.onclick = () => t.select();
  over(el("h2", "", ok ? "リンクをコピーしました" : "このリンクを送ってください"), el("div", "", "開いた人に、この花束と手紙が届きます。"), el("div", "", "書いた宛名と名前も、リンクに入ります。"), t, row(closeBtn()));
};
$("bX").onclick = () => { const l = [""]; letter.lines.forEach(v => { l[v.u] = (l[v.u] || "") + v.text; }); while (l.length > 1 && l.join("").length > 68) l.pop(); const t = "贈る花束を作ったら、花言葉が「" + letter.title + "」になりました" + "\n\n「" + l.join("") + "」\n\n#花束の手紙"; window.open("https://x.com/intent/post?text=" + encodeURIComponent(t) + "&url=" + encodeURIComponent(SHARE_URL + "#" + encode(b, null, "bare")), "_blank", "noopener"); };
$("bSave").onclick = () => { const k = store.get("keep", []), code = encode(b, names()); if (k.some(v => v.c === code)) return note("もう、とってあります。"); if (k.length >= CFG.KEEP) return note("とっておける花束は、" + CFG.KEEP + "こまでです。\n最初の画面の「とっておいた花束」から、手放せます。"); k.unshift({ c: code, t: letter.title }); store.set("keep", k); OSHI.save(b); snd("open"); note("とっておきました。\n最初の画面から、いつでも見られます。"); };
function note(t) { over(...t.split("\n").map(l => el("div", "", l)), row(closeBtn())); }

// ---- とっておいた花束・花言葉ノート ----
$("bKeep").onclick = function show() {
  const k = store.get("keep", []), g = el("div", "kp"); k.forEach(v => { const o = decode(v.c); if (!o) return; const n = el("button"), c = HANA.cv(260, 310), x = c.getContext("2d"); HANA.stage(x, o, 260, 310, { l: 12, r: 248, t: 12, b: 298 }, {}); n.append(c, el("div", "", v.t));
    n.onclick = () => { const e = el("button", "mid", "花をなおす"), r = el("button", "mid", "手紙を読む"), d = el("button", "mid", "手放す"); r.className = "big"; const open = () => { $("over").hidden = true; [$("to").value, $("fr").value] = o.names || ["", ""]; start(o); }; e.onclick = open; r.onclick = () => { open(); $("done").click(); };
      d.onclick = () => { if (d.dataset.ok) { store.set("keep", store.get("keep", []).filter(w => w.c !== v.c)); if (store.get("keep", []).length) show(); else { $("over").hidden = true; go("title"); } } else { d.dataset.ok = 1; d.textContent = "手放す？"; } }; c.style.cssText = "width:200px;border-radius:12px"; over(el("h2", "", v.t), c, row(r), row(e, d, closeBtn())); }; g.append(n); });
  over(el("h2", "", "とっておいた花束"), g, row(closeBtn()));
};
$("bBook").onclick = () => {
  const k = store.get("book", {}), out = []; let got = 0, all = 0;
  ORDER.filter(s => !FL[s].charm).forEach(s => { const F = FL[s], d = el("div", "bk"), c = HANA.cv(144, 144), r = el("div"); thumb(c, s, 0, 0); r.append(el("b", "", F.n)); const seen = new Set(); let any = 0; const w = el("div"); Object.entries(F.say).forEach(([col, l]) => l.forEach(t => { const q = t.split("|")[0]; if (seen.has(q)) return; seen.add(q); all++; const ok = k[s + "|" + q]; if (ok) { got++; any = 1; } w.append(el("span", ok ? "" : "no", ok ? q : "？")); })); if (any) r.append(el("p", "", F.f)); r.append(w); d.append(c, r); out.push(d); });
  over(el("h2", "", "花言葉ノート"), el("div", "", all + "この花言葉のうち、" + got + "こ見つけました。"), el("div", "", "手紙に出てきた花言葉が、ここに残ります。"), ...out, el("p", "", "花言葉は、花の専門サイト2つ以上で確かめた物をのせています。"), row(closeBtn()));
};
addEventListener("gh-member", () => { if (mode === "make") tabs(); if (!$("dress").hidden) dressBox(); });

// ---- はじまり ----
function giftUI() {
  $("tLead").textContent = ""; (gift ? [($("fr").value ? $("fr").value + "さんから、" : "") + "花束が届いています。"] : ["推しへ、お母さんへ、お父さんへ。", "花束を贈ると、花言葉が手紙になります。"]).forEach(s => $("tLead").append(el("span", "", s), el("br")));
  $("bStart").textContent = gift ? "花束を受け取る" : "花束を作る"; $("bBook").hidden = gift;
  ["to", "fr"].forEach(i => { $(i).readOnly = gift; }); $("bGift").hidden = $("bSave").hidden = $("bDress").hidden = gift; $("bFix").textContent = gift ? "この花束に手を加える" : "花をなおす"; $("bNew").textContent = gift ? "お返しの花束を作る" : "ほかの人に贈る";
}
function arrive() {      // 贈られた花束のリンクで開いた時
  const o = location.hash.length > 8 && decode(location.hash.slice(1)); gift = !!(o && flowers(o));
  if (gift) { b = o; [$("to").value, $("fr").value] = o.names || ["", ""]; }
  giftUI(); go("title");
}
addEventListener("hashchange", arrive); addEventListener("resize", layout); new ResizeObserver(layout).observe($("view")); let shT = 0; new ResizeObserver(() => { clearTimeout(shT); shT = setTimeout(sheet, 80); }).observe($("note"));
(async () => {
  const face = (n, d) => { const f = new FontFace(n, "url(data:font/woff2;base64," + d + ")"); document.fonts.add(f); return f.load(); };
  await Promise.all([face("HtMin", FONT_DATA.min), face("HtMaru", FONT_DATA.maru), face("HtKlee", FONT_DATA.klee), face("HtPop", FONT_DATA.pop), HANA.ready()]);
  const live = new Set(); [store.get("now", ""), ...store.get("keep", []).map(v => v.c)].forEach(c => { const o = c && decode(c); if (o) o.fl.forEach(f => f.p && live.add(f.p)); }); await OSHI.boot(live); OSHI.on(() => { dirty = true; });
  $("note").style.backgroundImage = plain = "linear-gradient(rgba(255,250,240,.35),rgba(255,250,240,.35)),url(" + paperTex() + ")"; showMute(); arrive(); try { sessionStorage.removeItem("hanataba-retry"); } catch (e) {} $("load").style.opacity = 0; setTimeout(() => $("load").remove(), 450); requestAnimationFrame(tick);
  const s = document.createElement("script"); s.src = "kanji.js?v=3"; s.onload = () => face("HtKanji", KANJI_DATA); document.head.append(s);
})();
function paperTex() { const p = HANA.kit.desk, c = HANA.cv(600, 700); c.getContext("2d").drawImage(p, p.width * .22, p.height * .2, p.width * .56, p.height * .56, 0, 0, 600, 700); return c.toDataURL("image/jpeg", .85); }
window.DBG = { b: () => b, set: o => { b = o; dirty = true; refresh(); }, compose, encode, decode, go, card, mk, arrange, start, blank, skip };
