/* 花束を立体に見せる部分。花・紙・リボンの「高さの絵」を作り、窓からの光・丸みの陰・落ちる影を計算する（WebGL）。
   使えない環境では null を返し、hana.js が今までの影で描く */
const DEPTH = (() => {
  const SPAN = 1.3, UNIT = 300, maps = {}, lv = {}; let count = 0;      // 高さの上限 / 高さ1.3ぶんが、作業台の座標でいくつか
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  const blur = (a, w, h, r) => { for (let q = 0; q < 2; q++) for (const [n, m, d, e] of [[h, w, 1, w], [w, h, w, 1]]) { const o = new Float32Array(a.length); for (let i = 0; i < n; i++) { let t = 0; for (let u = -r; u <= r; u++) if (u >= 0 && u < m) t += a[i * e + u * d]; for (let u = 0; u < m; u++) { o[i * e + u * d] = t / (2 * r + 1); if (u + r + 1 < m) t += a[i * e + (u + r + 1) * d]; if (u - r >= 0) t -= a[i * e + (u - r) * d]; } } a = o; } return a; };
  // 絵1枚の、ふくらみの形（0〜1）。petal＝花びらの重なりで凸凹した丸み / tube＝横に丸い筒 / cup＝内がわへくぼんだ紙
  function map(im, id, kind) {
    if (maps[id]) return maps[id]; const k = Math.min(1, 240 / Math.max(im.width, im.height)), c = cv(Math.round(im.width * k), Math.round(im.height * k)), w = c.width, h = c.height, x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, n = w * h, A = new Float32Array(n), Y = new Float32Array(n), z = new Float32Array(n), M = Math.max(w, h); for (let i = 0; i < n; i++) { A[i] = d[i * 4 + 3] / 255; Y[i] = (d[i * 4] * .35 + d[i * 4 + 1] * .5 + d[i * 4 + 2] * .15) / 255 * A[i]; }
    const R = v => Math.max(1, Math.round(M * v)), a0 = blur(A, w, h, R(.07)), y0 = blur(Y, w, h, R(.07)), y1 = blur(Y, w, h, 1), a1 = blur(A, w, h, 1), grain = i => A[i] > .2 ? y1[i] / (a1[i] + .01) - y0[i] / (a0[i] + .01) : 0;
    if (kind === "puff") { const a2 = blur(A, w, h, R(.05)), a3 = blur(A, w, h, R(.02)); for (let i = 0; i < n; i++) z[i] = a2[i] * .6 + a3[i] * .4; }
    else if (kind === "petal") { const a2 = blur(A, w, h, R(.15)), a3 = blur(A, w, h, R(.03)); for (let i = 0; i < n; i++) z[i] = Math.pow(a2[i], 1.1) * .5 + a0[i] * .25 + a3[i] * .1 + grain(i) * .42; }
    else { for (let j = 0; j < h; j++) { let l = -1, r = -1; for (let i = 0; i < w; i++) if (A[j * w + i] > .4) { if (l < 0) l = i; r = i; } for (let i = 0; i < w; i++) { const u = r > l ? (i - (l + r) / 2) / ((r - l) / 2 + 1) : 0, v = Math.sqrt(Math.max(0, 1 - u * u)); z[j * w + i] = kind === "cup" ? .85 - v * .75 : v * .92; } } const s = blur(z, w, h, 5); for (let i = 0; i < n; i++) z[i] = s[i] + grain(i) * .3; }
    return maps[id] = { z, A, w, h };
  }
  const g8 = v => Math.max(0, Math.min(255, v / SPAN * 255));
  function tall(im, id, base, amp, kind) {      // 高さを明るさにした絵
    base = Math.round(base * 40) / 40; amp = Math.round(amp * 40) / 40; const key = [id, base, amp].join(); if (lv[key]) return lv[key]; const m = map(im, id, kind || "petal"), c = cv(m.w, m.h), x = c.getContext("2d"), o = x.createImageData(m.w, m.h);
    for (let i = 0; i < m.z.length; i++) { o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = g8(base + amp * m.z[i]); o.data[i * 4 + 3] = m.A[i] * 255; } x.putImageData(o, 0, 0); if (++count > 260) { for (const k in lv) delete lv[k]; count = 1; } return lv[key] = c;
  }
  const grey = v => { const q = g8(v) | 0; return "rgb(" + [q, q, q] + ")"; };

  const HEAD = `precision highp float; varying vec2 u; uniform sampler2D C, H, S; uniform vec2 px; uniform float s, floorA; const float Z = ${UNIT}.0;
  float hh(vec2 p){ return texture2D(H, p).r; }
  float rnd(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`;
  // 1回目：まわりにふさがれた暗さ（r）と、窓の光がさえぎられた影（g）。半分の細かさで描いて、2回目でなめらかにする
  const FS1 = HEAD + `void main(){
    float h = hh(u), n = rnd(gl_FragCoord.xy), ao = 0., sh = 0.;
    for (int i = 0; i < 20; i++) { float a = (float(i) + n) * 2.399963, r = 8. + 72. * (float(i) + .5) / 20.; ao += clamp((hh(u + vec2(cos(a), sin(a)) * r * s * px) - h) * Z / r - .15, 0., 1.2); }
    for (int j = 0; j < 7; j++) { float q = float(j) - 3., a = -2.324 + q * .13, m = 0., rise = .86 + mod(q * 2. + 6., 5.) * .07 - .14; vec2 v = vec2(cos(a), sin(a)); for (int i = 0; i < 18; i++) { float t = (float(i) + .3 + n) / 18.; t = t * (.4 + .6 * t) * 230.; m = max(m, smoothstep(0., 16. + t * .22, (hh(u + v * t * s * px) - h) * Z - t * rise - 3.)); } sh += m; }
    gl_FragColor = vec4(clamp(ao / 20., 0., 1.), sh / 7., h, 1.);
  }`;
  const FS2 = HEAD + `float df(vec2 p, float r, float h){ float d = (hh(p) - h) * Z; return d * (1. - smoothstep(r * .5, r * 1.05, abs(d))); }      // 段差の向こうは、別の物なので数えない
  vec2 slope(vec2 p, float r, float h){ vec2 d = px * r * s; float a = df(p + vec2(d.x, 0.), r, h) - df(p - vec2(d.x, 0.), r, h), b = df(p + vec2(0., d.y), r, h) - df(p - vec2(0., d.y), r, h), e = df(p + d, r, h) - df(p - d, r, h), f = df(p + vec2(d.x, -d.y), r, h) - df(p + vec2(-d.x, d.y), r, h); vec2 g = vec2(a + .5 * (e + f), b + .5 * (e - f)) * .5 / (2. * r); return g / (1. + length(g) * .6); }
  void main(){
    vec4 c = texture2D(C, u); float h = hh(u), n = rnd(gl_FragCoord.xy), a = c.a;
    vec2 k = vec2(0.); float w = 0.; for (int i = 0; i < 28; i++) { float q = float(i) * 2.399963, r = sqrt((float(i) + .5) / 28.) * mix(15., 8., a); vec3 t = texture2D(S, vec2(0., 1.) + vec2(1., -1.) * (u + vec2(cos(q), sin(q)) * r * s * px)).rgb; float e = exp(-abs(t.b - h) * 26.) + .002; k += t.rg * e; w += e; } k /= w; float ao = clamp(1. - k.x * 1.15, 0., 1.), sh = k.y;
    vec2 g = slope(u, 6., h) * .12 + slope(u, 15., h) * .28 + slope(u, 36., h) * .46; vec3 N = normalize(vec3(-g, 1.)), L = normalize(vec3(-.58, -.62, .86)); float d = max(0., dot(N, L)) / L.z;
    vec3 col = a > .001 ? c.rgb / a : vec3(0.);
    // つやは足さない。明るい面は元の絵の色より少し明るいだけにして、丸みは陰の側で見せる（花びらや紙の、光を通すやわらかさ）
    float lit = d > 1. ? 1. + .16 * (1. - exp((1. - d) * 2.2)) : mix(d, 1., .30);
    vec3 light = vec3(.715, .70, .70) * mix(1., ao, .52) + vec3(.345, .342, .332) * lit * (1. - sh * .70) * mix(1., ao, .25);
    col = pow(col, vec3(1.) + (1. - min(vec3(1.), light)) * .10) * light; vec3 over = max(vec3(0.), col - .93); col = col - over + over / (1. + over * 5.) + (n - .5) / 255.;
    float g0 = clamp(sh * .30 + k.x * .30, 0., .42) * floorA * (1. - a);
    gl_FragColor = vec4(clamp(col, 0., 1.) * a + vec3(.21, .165, .17) * g0, a + g0);
  }`;
  let G; function init() {
    const c = cv(4, 4), g = c.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); if (!g) return null; const f = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT); if (!f || !f.precision) return null;
    const make = fs => { const p = g.createProgram(); for (const [t, q] of [[g.VERTEX_SHADER, "attribute vec2 p; varying vec2 u; void main(){ u = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }"], [g.FRAGMENT_SHADER, fs]]) { const o = g.createShader(t); g.shaderSource(o, q); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.warn("depth: " + g.getShaderInfoLog(o)); g.attachShader(p, o); } g.bindAttribLocation(p, 0, "p"); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw 0; const U = n => g.getUniformLocation(p, n); g.useProgram(p); ["C", "H", "S"].forEach((n, i) => g.uniform1i(U(n), i)); return { p, px: U("px"), s: U("s"), fl: U("floorA") }; };
    const A = make(FS1), B = make(FS2); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const tex = [0, 1, 2].map(i => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(q => g.texParameteri(g.TEXTURE_2D, ...q)); return t; });
    return { c, g, A, B, tex, fb: g.createFramebuffer(), w: 0, h: 0 };
  }
  const ok = () => { if (G === undefined) { try { G = init(); } catch (e) { G = null; } } if (G && G.g.isContextLost()) { G = undefined; return false; } return !!G; };
  // 色の絵 C と高さの絵 H から、光を当てた絵を C に描きもどす。s＝作業台の1が何ピクセルか、floor＝机に落とす影の濃さ
  function light(C, H, s, floor) {
    const { c, g, A, B, tex, fb } = G, w = C.width, h = C.height, w2 = Math.ceil(w / 2), h2 = Math.ceil(h / 2); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    [C, H].forEach((q, i) => { g.activeTexture(g.TEXTURE0 + i); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, q); });
    g.activeTexture(g.TEXTURE2); if (G.w !== w2 || G.h !== h2) { g.bindTexture(g.TEXTURE_2D, tex[2]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w2, h2, 0, g.RGBA, g.UNSIGNED_BYTE, null); G.w = w2; G.h = h2; }
    const run = (P, W2, H2) => { g.useProgram(P.p); g.viewport(0, 0, W2, H2); g.uniform2f(P.px, 1 / w, 1 / h); g.uniform1f(P.s, s); g.uniform1f(P.fl, floor); g.drawArrays(g.TRIANGLES, 0, 3); };
    g.bindTexture(g.TEXTURE_2D, null); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex[2], 0); run(A, w2, h2); g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, tex[2]); run(B, w, h); if (g.isContextLost()) return;
    const x = C.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.drawImage(c, 0, 0);
  }
  const has = id => !!maps[id], drop = id => { delete maps[id]; for (const k in lv) if (k.startsWith(id + ",")) delete lv[k]; };
  return { has, drop, map, tall, grey, ok, light, cv };
})();
