/* 砍到天荒地凍 — 五十種獸王：造型、表情、動作、招式都在這一個檔案。
   只要放在 view.js 後面載入就會自己接上（spawnBeast／warn／drawBeast），不用改別的檔案。
   輪到誰出場：第幾隻獸王（每五隻巨獸一隻）＋搬過幾次營地；打完五十種之後用零件重新組合。 */
'use strict';
const BB = (() => {
  const W = [1, 1, 1], H = hex, TAU2 = 6.28318, clampB = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, z, v) => { const q = clampB((v - a) / (z - a), 0, 1); return q * q * (3 - 2 * q); };
  const DK = H(0x2a2740), CR = H(0xfff3dc), GOLD = H(0xffc94d), SNOW = H(0xfafcff), ICE = H(0x9fe6ff), ICED = H(0x5cbfe8), RED = H(0xe2574c), IRON = H(0x5d6480), IRONL = H(0x9aa4c2), WOOD = H(0xb0764a), WOODD = H(0x8a5636), PINK = H(0xf6a5a8);
  const dk = (c, t = .25) => mixC(c, [0, 0, .08], t), lt = (c, t = .3) => mixC(c, W, t);
  /* ---- 捏造型用的小工具 ---- */
  const smooth = (P, n = 14) => { const o = [], K = P[0].length; for (let i = 0; i <= n; i++) { const t = i / n * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), f = t - k, A = P[Math.max(0, k - 1)], B = P[k], D = P[k + 1], E = P[Math.min(P.length - 1, k + 2)], q = []; for (let e = 0; e < K; e++) { const v = .5 * (2 * B[e] + (D[e] - A[e]) * f + (2 * A[e] - 5 * B[e] + 4 * D[e] - E[e]) * f * f + (3 * B[e] - A[e] - 3 * D[e] + E[e]) * f * f * f); q.push(e === 3 ? Math.max(.008, v) : v); } o.push(q); } return o; };
  const ball = (g, x, y, z, a, b, c, col, s = 14) => g.at(x, y, z, q => q.ball(a, b, c, col, s));
  const rot = (g, x, y, z, rx, ry, rz, f) => g.at(x, y, z, q => q.tf(k => k.ry(ry).rx(rx).rz(rz), f));
  const tube = (g, P, c, s = 10, n = 14) => g.tube(smooth(P, n), c, s);
  const horn = (g, P, c0, c1, s = 9, n = 12) => g.tube(smooth(P, n), (u, v) => { const q = mixC(c0, c1, Math.max(0, v - .3) * 1.4), k = 1 - .1 * (Math.sin(v * 40) > .3 ? 1 : 0); return q.map(e => e * k); }, s);
  const aim = (g, p, d, f) => { const l = Math.hypot(...d) || 1; return g.at(p[0], p[1], p[2], q => q.tf(k => k.ry(Math.atan2(d[0], d[2])).rx(Math.acos(clampB(d[1] / l, -1, 1))), f)); }; // 讓 y 軸指向 d
  const cone = (g, p, d, w, l, c, s = 6, c2) => aim(g, p, d, q => q.lathe([[0, l], [w * .62, l * .42], [w, 0], [0, -w * .4]], [c2 || lt(c, .3), c, dk(c, .15)], s));
  const shard = (g, p, d, w, l, c, s = 5) => aim(g, p, d, q => q.lathe([[0, l], [w * .82, l * .68], [w, l * .08], [w * .6, -l * .1]], [lt(c, .55), c, dk(c, .18)], s));
  const leaf = (g, p, d, w, l, c, th = .22, tw = 0, c2) => aim(g, p, d, q => q.tf(k => k.ry(tw).scale(1, 1, th), v => v.lathe([[0, l], [w * .7, l * .78], [w, l * .42], [w * .5, 0]], [c2 || lt(c, .25), c, dk(c, .14)], 8))); // 羽毛、葉子、鱗片
  const box = (g, x, y, z, w, h, d, c, r = .1, rx = 0, ry = 0, rz = 0) => rot(g, x, y, z, rx, ry, rz, q => q.box(w, h, d, c, r, 1));
  const ring = (g, x, y, z, R0, t, c, rx = 0, ry = 0, rz = 0, s = 18) => rot(g, x, y, z, rx, ry, rz, q => q.torus(R0, t, c, s, 6));
  const lathe = (g, x, y, z, P, c, s = 14, rx = 0, rz = 0, ry = 0) => rot(g, x, y, z, rx, ry, rz, q => q.lathe(P, c, s));
  const fringe = (g, x, y, z, rx, rz, n, len, w, c, a0 = 0, a1 = TAU2, out = .12) => { const rn = seeded(n * 7 + 3); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, l = len * (.8 + rn() * .4); g.at(x + Math.sin(a) * rx, y, z + Math.cos(a) * rz, q => q.tf(k => k.ry(a).rx(3.1416 - out), v => v.lathe([[0, l], [w * .75, l * .45], [w, 0], [0, -w * .4]], [dk(c, .2), c, c], 6))); } };
  const tuft2 = (g, x, y, z, c) => cone(g, [x, y, z], [x, 1, z * .4 + .15], .24, .65, c, 6);
  const eye = (g, x, y, z, r, col = DK, white = W) => { ball(g, x, y, z, r, r * 1.05, r * .7, white, 11); ball(g, x * .95, y - r * .05, z + r * .52, r * .56, r * .64, r * .35, col, 9); ball(g, x * .95 - r * .16, y + r * .24, z + r * .82, r * .17, r * .17, r * .1, W, 6); };
  const brow = (g, s, x, y, z, w, c, t = .42) => box(g, s * x, y, z, w, w * .28, w * .4, c, w * .1, -.2, 0, s * t);
  /* 兩面都看得到的薄片：A、B 是前後兩條邊 */
  const sheet = (g, A, B, c, n = 10, m = 4, bow = 0) => { const a = smooth(A, n), b = smooth(B, n), P = (u, v) => { const i = Math.round(u * n), k = [0, 1, 2].map(e => a[i][e] + (b[i][e] - a[i][e]) * v); k[1] += Math.sin(v * 3.14) * bow; return k; }; const nm = (u, v) => { const e = 1 / n, h = 1 / m, p = P(Math.max(0, u - e), v), q = P(Math.min(1, u + e), v), r = P(u, Math.max(0, v - h)), s = P(u, Math.min(1, v + h)), x = q.map((k, i) => k - p[i]), y = s.map((k, i) => k - r[i]); return [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; }; for (const f of [0, 1]) g.grid(n, m, (u, v) => { const w = f ? 1 - u : u, k = nm(w, v), q = f ? 1 : -1, l = Math.hypot(...k) || 1; return [...P(w, v), k[0] / l * q, k[1] / l * q, k[2] / l * q]; }, typeof c === 'function' ? (u, v) => c(f ? 1 - u : u, v) : c); };
  const shade = (g, lo = .72, hi = 1.08, st = .05) => { let a = 1e9, z = -1e9; const p = g.p, c = g.c; for (let i = 1; i < p.length; i += 3) { if (p[i] < a) a = p[i]; if (p[i] > z) z = p[i]; } for (let i = 0; i < p.length; i += 3) { const y = (p[i + 1] - a) / (z - a || 1), q = (lo + (hi - lo) * Math.min(1, y * 1.15)) * (1 + st * Math.sin(p[i] * 9 + p[i + 2] * 7 + Math.sin(p[i + 1] * 5) * 2)); c[i] *= q; c[i + 1] *= q; c[i + 2] *= q * (1 + (1 - y) * .1); } };
  /* 換色：只轉有顏色的地方，黑白灰不動 */
  const hue = (g, a, sat = 1) => { const c = g.c, co = Math.cos(a), si = Math.sin(a), k = (1 - co) / 3, q = Math.sqrt(1 / 3) * si; for (let i = 0; i < c.length; i += 3) { const r = c[i], y = c[i + 1], b = c[i + 2], m = (r + y + b) / 3; c[i] = clampB(m + ((co + k) * r + (k - q) * y + (k + q) * b - m) * sat, 0, 1.4); c[i + 1] = clampB(m + ((k + q) * r + (co + k) * y + (k - q) * b - m) * sat, 0, 1.4); c[i + 2] = clampB(m + ((k - q) * r + (k + q) * y + (co + k) * b - m) * sat, 0, 1.4); } };

  /* ---- 骨架：零件掛在 'R'（腳下）、'B'（身體，會呼吸）或別的零件上 ---- */
  class Rig {
    constructor(hd) { this.parts = []; this.geos = {}; this.hd = hd; this.hn = 0; this.o = { atk: 'slam', die: 'side', hit: '', walk: 'step', fl: 0, w: [0, 2.6, 0], ws: 1, c: W }; }
    set(o) { Object.assign(this.o, o); }
    p(par, pos, an, key, f, o = {}) { if (f && !this.geos[key]) { const g = new Geo(); f(g); if (o.sh !== 0) shade(g, ...(o.sh || [])); this.geos[key] = g; } this.parts.push({ par, pos, an: typeof an === 'string' ? { k: an } : an, key, gl: o.gl || 0, sc: o.sc || 1, rot: o.rot, cast: o.cast, kids: [] }); return this.parts.length - 1; }
    face(i, E, o = {}) { (this.parts[i].face = this.parts[i].face || []).push({ E, lid: o.lid, a: o.a === undefined ? .38 : o.a, gl: o.gl, sh: o.sh }); }
    crown(i, x, y, z, s = 1, rx = -.08, rz = 0) { this.parts[i].crown = [x, y, z, s, rx, rz]; }
    head(par, x, y, z, s = 1, o = {}) { const n = this.hn++, i = this.p(par, [x, y, z], { k: 'head', tl: o.tl === undefined ? -.22 : o.tl, a: o.a || 1, ph: o.ph || n * 1.7, ry: o.ry || 0 }, null, null, { sc: s * (this.hs || 1) }); this.hd(this, i, n); return i; }
  }

  /* ---- 十二種招式：全部都先在地上畫紅圈，走得開 ---- */
  const MOVES = {
    jump: { t: '從天而降', f(q) { q.add(q.x, q.z, 1.8); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + q.r * 6; q.add(q.x + Math.sin(a) * 3.3, q.z + Math.cos(a) * 3.3, .8, .7); } } },
    pincer: { t: '左右夾擊', f(q) { for (let k = 0; k < 3; k++) for (const e of [-1, 1]) for (let j = -1; j < 2; j++) if (k < 2 || e > 0) q.add(q.x + e * [3.4, 1.75, 0][k], q.z + j * 1.45, .82, k * .24); } },
    fan: { t: '扇形飛羽', f(q) { for (let k = 0; k < 3; k++) for (let j = 0; j < 3 + (k > 1 && q.dif > .5 ? 1 : 0); j++) q.pol(q.a + (j - 1) * .46 + (k % 2 ? 0 : .23), Math.max(q.r0 - .1, q.pr - 1.65) + k * 1.65, .85, k * .22); } },
    snake: { t: '蛇行突進', f(q) { const e = q.r < .5 ? 1 : -1; for (const l of q.dif > .5 ? [1, -1] : [1]) for (let i = 0; i < 7; i++) q.pol(q.a + Math.sin(i * 1.05) * .2 * e * l + (l < 0 ? .75 * e : 0), q.r0 - .2 + i * 1.02, .88, i * .11); } },
    spiral: { t: '迴旋冰痕', f(q) { const e = q.r < .5 ? 1 : -1, n = 8 + Math.round(q.dif * 3); for (let i = 0; i < n; i++) { const m = i - Math.round(n * .4); q.pol(q.a + e * m * .27, Math.max(q.r0 - .3 + i * .1, q.pr + m * .42), .88, i * .1); }; } },
    rays: { t: '放射裂痕', f(q) { const n = 2 + Math.round(q.dif * 2); for (let j = 0; j < n; j++) { const a = q.a + (j ? (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .62 : 0); for (let i = 0; i < 4; i++) q.pol(a, q.r0 + i * 1.5, .8, i * .05); } } },
    rain: { t: '天降亂石', f(q) { const n = 6 + Math.round(q.dif * 3); for (let i = 0; i < n; i++) { const w = i % 3; if (!i) q.add(q.x, q.z, 1.1); else q.pol(q.a + (Math.random() - .5) * 1.7, q.r0 + Math.random() * 4.5, .8 + Math.random() * .2, w * .26); } } },
    cross: { t: '交叉斬', f(q) { for (let i = -2; i < 3; i++) { q.add(q.x + i * 1.2, q.z + i * 1.05, .8, Math.abs(i) * .05); if (i) q.add(q.x + i * 1.2, q.z - i * 1.05, .8, .22 + Math.abs(i) * .05); } } },
    checker: { t: '冰格封鎖', f(q) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) q.add(q.x + i * 2.05, q.z + j * 2.05, .92, (i + j) & 1 ? .62 : 0); } },
    charge: { t: '直線衝撞', f(q) { for (let i = 0; i < 6; i++) for (const e of [-1, 1]) q.pol(q.a + e * .6 / (q.r0 + i * 1.3), q.r0 + i * 1.3, .85, i * .09); } },
    rings: { t: '層層震波', f(q) { const N = q.dif > .4 ? 3 : 2; for (let k = 0; k < N; k++) { const R0 = q.r0 + .2 + k * 1.75, n = Math.round(1.9 / (1.62 / R0)), gap = Math.floor(Math.random() * (n - 1)); for (let i = 0; i <= n; i++) if (i !== gap && i !== gap + 1) q.pol(-.95 + 1.9 * i / n, R0, .82, k * .3); } } },
    sweep: { t: '橫掃千軍', f(q) { const e = q.r < .5 ? 1 : -1; for (let i = 0; i < 6; i++) for (let k = 0; k < 1 + (i & 1); k++) q.pol(q.a + e * (i - 3) * .36, q.r0 + .2 + k * 1.8, .92, i * .12); } },
  };
  /* ================= 五十種獸王 =================
     n 名字　hn 頭的稱呼（混種用）　mv [前半招式, 後半招式]　fx 落點特效　bd 身體　hd 頭（以半徑約 1.2 捏） */
  const BOOK = [];
  const add = (n, hn, mv, fx, f, hd, o = {}) => BOOK.push({ n, hn, mv, fx, f, hd, ...o });
  const crab = H(0xe8604c), owlC = H(0x7d6fb0);

  /* 1 長耳霸兔王：坐著的胖兔，扛一根冰蘿蔔 */
  add('長耳霸兔王', '兔', ['jump', 'fan'], '', r => {
    const c = H(0xe9dff2), b = H(0xfff6f2); r.set({ atk: 'hop', walk: 'hop', c, w: [0, 2, 0] });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 1.95, -.3, 2.1, 1.95, 2.1, c, 24); ball(g, 0, 1.75, .75, 1.6, 1.6, 1.35, b, 18); for (const s of [-1, 1]) ball(g, s * 1.75, 1.15, .35, .95, 1.15, 1.35, c, 16); ball(g, 0, 1.3, -2.4, .7, .7, .65, SNOW, 12); for (let i = 0; i < 7; i++) cone(g, [Math.sin(i * .9 - 2.7) * .95, 3.05, .95 + Math.cos(i * .9 - 2.7) * .4], [Math.sin(i * .9 - 2.7) * .6, -.55, .7], .36, .8, b, 6); });
    r.head('B', 0, 3.85, .75, 1.12);
    for (const s of [-1, 1]) r.p('R', [s * 1.25, .4, 1.5], { k: 'leg', a: .5, ph: 0 }, 'foot', g => { ball(g, 0, 0, .35, .55, .4, 1.15, c, 14); for (const x of [-.25, 0, .25]) ball(g, x, .05, 1.35, .2, .2, .24, b, 7); });
    r.p('B', [1.65, 2.75, .9], { k: 'arm', s: 1, a: 1.1 }, 'club', g => { ball(g, .1, -.3, .45, .42, .4, .75, c, 12); tube(g, [[.15, -.4, 1.0, .1], [.7, .7, .9, .3], [1.15, 1.75, .7, .52], [1.35, 2.35, .6, .5], [1.4, 2.75, .58, .03]], (u, v) => Math.sin(v * 40) > .75 ? H(0xff8f4a) : H(0xffac5c), 11); for (const d of [[0, 1, 0], [.6, .8, .1], [-.5, .9, .2]]) leaf(g, [1.38, 2.65, .6], d, .2, 1.05, H(0x55b873)); });
    r.p('B', [-1.65, 2.6, .9], { k: 'arm', s: -1, a: .6 }, 'armL', g => { ball(g, 0, -.35, .5, .42, .45, .8, c, 12); });
  }, (r, h) => { const c = H(0xe9dff2), b = H(0xfff6f2);
    r.p(h, [0, 0, 0], 'none', 'rabH', g => { g.ball(1.2, 1.08, 1.08, c, 18); for (const s of [-1, 1]) { ball(g, s * .42, -.42, .82, .5, .4, .42, b, 12); eye(g, s * .56, .12, .88, .27, H(0x7a2f4a)); ball(g, s * .92, -.2, .68, .2, .14, .12, PINK, 7); brow(g, s, .55, .55, .92, .5, H(0x6b5a80)); } ball(g, 0, -.16, 1.16, .2, .14, .12, H(0xff8fa0), 8); box(g, -.12, -.72, 1.05, .2, .36, .1, W, .04); box(g, .12, -.72, 1.05, .2, .36, .1, W, .04); });
    for (const s of [-1, 1]) r.p(h, [s * .5, .8, -.1], { k: 'ear', s, ph: s }, 'rabE' + s, g => { tube(g, [[0, 0, 0, .3], [s * .25, .9, -.05, .46], [s * .5, 1.9, .05, .42], [s * .75, 2.6, .3, .06]], c, 11); tube(g, [[s * .02, .2, .16, .12], [s * .25, .95, .3, .26], [s * .48, 1.8, .36, .22], [s * .66, 2.3, .42, .03]], PINK, 8); });
    r.face(h, [[-.56, .12, .88, .27], [.56, .12, .88, .27]], { lid: c }); r.crown(h, 0, .98, .05, .78); });

  /* 2 背山老龜王：龜殼上馱著一座雪山和一棵松樹 */
  add('背山老龜王', '龜', ['rings', 'rain'], 'dirt', r => {
    const c = H(0x7fae74), sh = H(0x8a6248), sl = H(0xc08a5a); r.set({ atk: 'slam', die: 'back', top: 4.4, c, w: [0, 2.2, 0], ws: .85 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { lathe(g, 0, 1.25, -.25, [[0, 2.3], [.9, 2.15], [1.75, 1.6], [2.35, .7], [2.6, .05], [2.72, -.15], [2.5, -.4], [0, -.5]], [sl, sh, sl, sh, H(0xe6c48c), H(0xe6c48c), CR], 20); const hx = (a, e, w) => { const R0 = 2.5; aim(g, [Math.sin(a) * Math.sin(e) * R0, 1.25 + Math.cos(e) * 2.12, -.25 + Math.cos(a) * Math.sin(e) * R0], [Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e)], q => q.lathe([[0, .24], [w * .62, .2], [w, 0]], [H(0xd9a468), H(0xa8714a)], 6)); }; for (let i = 0; i < 6; i++) hx(i * 1.047 + .52, .82, .72); for (let i = 0; i < 10; i++) hx(i * .628, 1.28, .5); });
    r.p('B', [0, 3.35, -.4], 'none', 'hill', g => { lathe(g, 0, 0, 0, [[0, 2.0], [.3, 1.75], [.62, 1.2], [1.05, .5], [1.35, 0]], [SNOW, SNOW, H(0x8d93ad), H(0x7a8099)], 8); lathe(g, .8, 0, .35, [[0, 1.1], [.35, .7], [.75, 0]], [SNOW, H(0x8d93ad)], 7); const p = [-.95, .1, .55]; box(g, p[0], .3, p[2], .2, .7, .2, WOODD, .05); for (let i = 0; i < 3; i++) lathe(g, p[0], .5 + i * .42, p[2], [[0, .75], [.62 - i * .14, 0], [0, .05]], i > 1 ? SNOW : H(0x3f8f6a), 7); });
    r.head('B', 0, 1.8, 2.65, 1.18);
    for (const s of [-1, 1]) for (const f of [0, 1]) r.p('R', [s * 1.75, 1.15, f ? 1.35 : -1.6], { k: 'leg', a: f ? .6 : 0, ph: s * f > 0 || (!f && s < 0) ? 0 : 3.14 }, 'leg', g => { lathe(g, 0, 0, 0, [[.62, .3], [.66, -.4], [.72, -1.1], [0, -1.15]], c, 12); for (const x of [-.35, 0, .35]) ball(g, x, -.98, .62 - Math.abs(x) * .3, .17, .15, .14, CR, 6); });
    r.p('B', [0, 1.1, -2.6], { k: 'tail', a: .3 }, 'tail', g => tube(g, [[0, 0, 0, .36], [0, -.1, -.7, .24], [0, .1, -1.2, .03]], c, 8));
  }, (r, h) => { const c = H(0x8dbb80);
    r.p(h, [0, 0, 0], 'none', 'turH', g => { g.ball(1.12, 1.0, 1.15, c, 18); tube(g, [[0, -.6, -1.3, .75], [0, -.35, -.4, .8]], dk(c, .1), 10, 4); aim(g, [0, -.22, .95], [0, -.35, 1], q => q.lathe([[0, .62], [.38, .4], [.66, 0]], [H(0xd8b36a), H(0xe9cf94)], 10)); for (const s of [-1, 1]) { eye(g, s * .58, .28, .82, .25); brow(g, s, .58, .68, .88, .56, SNOW, .5); ball(g, s * .42, -.62, .78, .3, .3, .25, SNOW, 9); cone(g, [s * .35, -.7, .85], [s * .2, -1, .25], .26, .85, SNOW, 6); } });
    r.face(h, [[-.58, .28, .82, .25], [.58, .28, .82, .25]], { lid: c }); r.crown(h, 0, .88, -.1, .78); });

  /* 3 橫行霸蟹王：兩隻大夾子一大一小，眼睛長在柄上 */
  add('橫行霸蟹王', '蟹', ['pincer', 'cross'], '', r => {
    const c = crab, b = H(0xffb08a); r.set({ atk: 'sweep', walk: 'slide', die: 'back', top: 3, c, w: [0, 1.9, 0], ws: .8 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 1.85, -.1, 2.55, 1.15, 1.85, c, 22); ball(g, 0, 1.5, .35, 2.2, .85, 1.6, b, 18); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.6; cone(g, [Math.sin(a) * 2.35, 2.2, -.15 + Math.cos(a) * -1.45], [Math.sin(a), .75, -Math.cos(a) * .8], .26, .75, CR, 6); } for (const [x, z, q] of [[0, -.5, .55], [-.95, -.2, .4], [.95, -.2, .4], [-.5, -1.1, .33], [.5, -1.1, .33]]) ball(g, x, 2.86 - Math.abs(x) * .12, z, q, .2, q, lt(c, .35), 9); });
    r.head('B', 0, 2.05, 1.25, .95, { tl: -.1 });
    const claw = (s, k) => { const i = r.p('B', [s * 2.0, 1.9, .9], { k: 'swing', s, a: .55, ph: s }, 'arm' + s, g => { tube(g, [[0, 0, 0, .4], [s * .8, .35, .5, .38], [s * 1.0, .3, 1.3, .42]], c, 9); ball(g, s * .8, .4, .5, .48, .48, .48, lt(c, .15), 10); }); r.p(i, [s * 1.0, .45, 1.4], { k: 'none' }, 'cl' + s, g => { ball(g, 0, .1, .35, .85, .75, .95, c, 14); horn(g, [[s * .35, .15, .9, .55], [s * .65, .2, 1.7, .42], [s * .3, .2, 2.5, .22], [-s * .15, .2, 2.75, .02]], c, CR, 9); for (let q = 0; q < 3; q++) cone(g, [s * .22, .2, 1.35 + q * .38], [-s, 0, .2], .13, .26, CR, 5); }, { sc: k }); r.p(i, [s * 1.0 - s * .3 * k, .45, 1.4 + .8 * k], { k: 'swing', s: -s, a: .7 }, 'cj' + s, g => horn(g, [[0, 0, 0, .42], [-s * .55, .05, .7, .34], [-s * .4, .05, 1.35, .18], [s * .05, .05, 1.65, .02]], c, CR, 8), { sc: k }); };
    claw(1, 1.18); claw(-1, .85);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) r.p('R', [s * 1.9, 1.6, .2 - i * .8], { k: 'bug', s, ph: i * 2 + (s > 0 ? 3.1 : 0) }, 'lg' + s, g => { tube(g, [[0, 0, 0, .3], [s * .9, .55, -.1, .27], [s * 1.6, -.35, -.15, .2], [s * 1.85, -1.55, 0, .04]], (u, v) => v > .75 ? CR : c, 8); }, { rot: [0, s * (i * .32 - .1), 0] });
  }, (r, h) => { const c = crab;
    r.p(h, [0, 0, 0], 'none', 'craH', g => { ball(g, 0, .05, .1, 1.15, .6, .75, lt(c, .12), 14); for (const s of [-1, 1]) { tube(g, [[s * .5, .3, .2, .2], [s * .72, .85, .35, .16], [s * .82, 1.25, .45, .18]], c, 8, 6); eye(g, s * .82, 1.5, .45, .42); brow(g, s, .8, 2.02, .55, .7, dk(c, .45)); horn(g, [[s * .28, -.2, .75, .15], [s * .5, -.55, 1.0, .13], [s * .2, -.75, 1.12, .02]], CR, CR, 6, 6); } ball(g, 0, -.1, .8, .42, .12, .1, DK, 8); });
    r.face(h, [[-.82, 1.5, .45, .42], [.82, 1.5, .45, .42]], { lid: lt(c, .1) }); r.crown(h, 0, .78, -.95, .95, -.2); });

  /* 4 夜梟大公：張開翅膀站著，臉盤像一面鼓 */
  add('夜梟大公', '梟', ['fan', 'sweep'], 'purple', r => {
    const c = owlC, b = H(0xe9ddff); r.set({ atk: 'cast', walk: 'hop', c, w: [0, 2.4, 0] });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.4, -.2, 1.9, 2.15, 1.75, c, 22); ball(g, 0, 2.15, .55, 1.5, 1.75, 1.25, b, 18); for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - (k % 2); i++) { const a = (i - (3 - (k % 2)) / 2) * .42; leaf(g, [Math.sin(a) * 1.62, 3.2 - k * .52, .45 + Math.cos(a) * 1.32], [Math.sin(a) * .4, -1, .3], .26, .62, c, .4); } for (let i = -1; i < 2; i++) leaf(g, [i * .5, 1.2, -1.6], [i * .3, -.45, -1], .5, 1.9, dk(c, .1), .25); });
    r.head('B', 0, 4.3, .35, 1.25);
    for (const s of [-1, 1]) { r.p('B', [s * 1.6, 3.3, -.3], { k: 'wing', s, a: .1, f: 2 }, 'w' + s, g => { ball(g, s * .5, 0, 0, .85, .55, .45, c, 12); for (let i = 0; i < 7; i++) leaf(g, [s * (.5 + i * .16), .1 + i * .06, -i * .03], [s * (.3 + i * .16), -1 + i * .36, .05], .38, 1.9 + i * .1, i % 2 ? c : lt(c, .3), .22, 0, b); for (let i = 0; i < 5; i++) leaf(g, [s * (.4 + i * .2), .25 + i * .05, .16], [s * (.4 + i * .18), -1 + i * .36, .12], .28, 1.05, b, .25); });
      r.p('R', [s * .8, .6, .5], { k: 'leg', a: .7, ph: s > 0 ? 0 : 3.14 }, 'leg', g => { ball(g, 0, .3, 0, .5, .6, .5, b, 10); for (const x of [-.5, 0, .5]) horn(g, [[x * .3, -.25, .1, .2], [x * .9, -.3, .6, .18], [x * 1.1, -.55, .95, .02]], GOLD, dk(GOLD, .5), 7, 6); }); }
  }, (r, h) => { const c = owlC, b = H(0xf3ebff);
    r.p(h, [0, 0, 0], 'none', 'owlH', g => { g.ball(1.25, 1.02, 1.0, c, 18); for (const s of [-1, 1]) { rot(g, s * .5, .02, .72, 1.45, 0, 0, q => q.lathe([[0, .16], [.5, .12], [.68, 0]], [b, H(0xc9b8ee)], 14)); eye(g, s * .5, .04, .92, .36, DK, H(0xffd75a)); leaf(g, [s * .75, .7, .1], [s * .65, 1, -.05], .34, 1.45, c, .4, 0, b); leaf(g, [s * .68, .72, .22], [s * .6, 1, .05], .2, 1.0, b, .4); } aim(g, [0, -.05, 1.0], [0, -.75, .65], q => q.lathe([[0, .55], [.13, .3], [.2, 0], [0, -.1]], [dk(GOLD, .3), GOLD], 8)); });
    r.face(h, [[-.5, .04, .92, .36], [.5, .04, .92, .36]], { lid: c }); r.crown(h, 0, .9, 0, .72); });

  /* 5 盤山雪蛇王：盤成三圈，頸子撐開像扇子 */
  add('盤山雪蛇王', '蛇', ['snake', 'spiral'], 'green', r => {
    const c = H(0x4fb58a), b = H(0xf6e7a8), st = H(0x2f7f76), col = (u, v) => { const k = Math.sin(v * 95); return u > .3 && u < .7 ? b : k > .35 ? st : c; }; r.set({ atk: 'charge', walk: 'slide', die: 'flat', hit: 'soft', c, w: [0, 1.4, 0] });
    r.p('B', [0, 0, 0], 'body', 'body', g => { const P = []; for (let i = 0; i <= 50; i++) { const k = i / 50, a = k * 16.2 + 1.2, R0 = 2.05 - k * 1.0; P.push([Math.sin(a) * R0, .62 + k * 2.1, Math.cos(a) * R0 * 1.05 - .2, .3 + Math.min(k * 6, 1) * .36 - k * .06]); } g.tube(P, (u, v) => Math.sin(v * 150) > .3 ? st : c, 9); ball(g, 0, 1.0, -.2, 1.2, 1.1, 1.2, dk(c, .3), 12); });
    r.p('B', [-1.6, .9, -1.6], { k: 'tail', a: .35, f: 5 }, 'tl', g => { tube(g, [[0, -.3, 0, .32], [-.5, .7, -.3, .24], [-.5, 1.7, -.2, .2]], c, 8); for (let i = 0; i < 4; i++) ball(g, -.5 + i * .02, 1.8 + i * .26, -.2 + i * .03, .3 - i * .05, .17, .3 - i * .05, CR, 9); });
    const n = r.p('B', [0, 2.5, .2], { k: 'seg', a: .07, f: 1.5, u: .15 }, 'neck', g => { tube(g, [[0, 0, 0, .62], [0, .9, -.35, .56], [0, 1.8, -.15, .52], [0, 2.5, .35, .5]], (u, v) => u > .32 && u < .68 ? (Math.sin(v * 60) > 0 ? b : dk(b, .15)) : c, 12); });
    r.p(n, [0, 2.0, 0], 'none', 'hood', g => { for (const s of [-1, 1]) sheet(g, [[0, 1.0, .2], [s * .9, 1.1, .1], [s * 1.55, .4, .05], [s * 1.35, -.6, .05], [s * .3, -1.3, -.1]], [[0, .9, .25], [s * .2, .6, .3], [s * .3, .1, .3], [s * .25, -.5, .3], [0, -1.2, .1]], (u, v) => v < .22 ? st : v < .5 ? H(0xffd45e) : c, 12, 4, .12); });
    r.head(n, 0, 2.75, .75, .92);
  }, (r, h) => { const c = H(0x5cc596);
    r.p(h, [0, 0, 0], 'none', 'snaH', g => { ball(g, 0, 0, 0, 1.1, .78, 1.0, c, 16); ball(g, 0, -.05, .85, .82, .52, .8, lt(c, .12), 14); for (const s of [-1, 1]) { eye(g, s * .66, .36, .62, .26, H(0x3a2030), H(0xffe066)); brow(g, s, .66, .74, .68, .6, H(0x2f7f76), .5); cone(g, [s * .42, -.32, 1.3], [0, -1, .15], .11, .62, W, 6); ball(g, s * .2, .2, 1.58, .07, .06, .05, DK, 6); leaf(g, [s * .8, .4, -.3], [s, .7, -.6], .22, .9, H(0xffd45e), .3); } });
    r.p(h, [0, -.35, .7], { k: 'jaw', a: .45 }, 'snaJ', g => { ball(g, 0, -.08, .45, .66, .22, .75, H(0xf6e7a8), 12); g.tube([[0, .05, .8, .07], [0, .1, 1.5, .06], [.12, .05, 1.9, .03]], RED, 5); g.tube([[0, .1, 1.5, .05], [-.12, .05, 1.9, .02]], RED, 5); });
    r.face(h, [[-.66, .36, .62, .26], [.66, .36, .62, .26]], { lid: c }); r.crown(h, 0, .68, -.15, .7); });

  /* 6 長牙海象王：趴著的大肉球，兩根牙插進雪裡 */
  add('長牙海象王', '海象', ['charge', 'jump'], '', r => {
    const c = H(0x9b6f66), b = H(0xd9a892); r.set({ atk: 'charge', walk: 'slide', die: 'flat', hit: 'soft', c, w: [0, 2.1, -.2] });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.0, -.1, 2.35, 1.95, 2.2, c, 24); ball(g, 0, 2.7, .7, 1.75, 1.6, 1.4, c, 20); ball(g, 0, 1.4, .8, 1.9, 1.3, 1.6, b, 18); ball(g, 0, 1.05, -2.1, 1.35, .95, 1.3, c, 16); });
    r.head('B', 0, 3.55, 1.6, 1.25, { tl: -.12 });
    for (const s of [-1, 1]) { r.p('B', [s * 1.95, 1.2, .8], { k: 'arm', s, a: .5, ph: s }, 'fl' + s, g => { rot(g, s * .75, -.7, .5, .1, s * .5, s * -.45, q => q.ball(1.15, .24, .75, dk(c, .12), 12)); for (let i = 0; i < 3; i++) ball(g, s * (1.5 - i * .1), -1.0, .35 + i * .38, .2, .1, .14, CR, 6); }); }
    r.p('B', [0, .7, -3.0], { k: 'tail', a: .18 }, 'tf', g => { for (const s of [-1, 1]) rot(g, s * .7, 0, -.5, 0, s * .6, 0, q => q.ball(.5, .18, 1.0, dk(c, .15), 10)); });
  }, (r, h) => { const c = H(0xa87a6f);
    r.p(h, [0, 0, 0], 'none', 'walH', g => { g.ball(1.15, 1.0, 1.0, c, 18); for (const s of [-1, 1]) { ball(g, s * .42, -.38, .8, .58, .46, .5, H(0xe6bca6), 14); eye(g, s * .58, .3, .78, .2); brow(g, s, .58, .62, .82, .56, H(0x4a2f33)); horn(g, [[s * .4, -.65, .95, .24], [s * .5, -1.6, 1.25, .22], [s * .42, -2.6, 1.3, .14], [s * .36, -3.1, 1.2, .02]], CR, H(0xe0c088), 9); for (let i = 0; i < 4; i++) cone(g, [s * (.35 + i * .16), -.45 - (i % 2) * .15, 1.18 - i * .08], [s * (.6 + i * .3), -.5 + i * .1, .7], .05, .85, H(0xfff6e4), 4); } ball(g, 0, -.08, 1.2, .26, .17, .14, DK, 9); });
    r.face(h, [[-.58, .3, .78, .2], [.58, .3, .78, .2]], { lid: c }); r.crown(h, 0, .88, -.05, .85); });

  /* 7 大嘴冰蛙王：蹲著，眼睛凸在頭頂，喉囊一鼓一鼓 */
  add('大嘴冰蛙王', '蛙', ['jump', 'snake'], 'green', r => {
    const c = H(0x6cc05a), b = H(0xf2f0b8), sp = H(0x3f9463); r.set({ atk: 'hop', walk: 'hop', die: 'flat', hit: 'soft', c, w: [0, 1.8, -.4] });
    r.p('B', [0, 0, 0], 'body', 'body', g => { rot(g, 0, 1.85, -.7, -.35, 0, 0, q => q.ball(2.0, 1.45, 2.3, c, 22)); ball(g, 0, 1.4, .6, 1.85, 1.25, 1.35, b, 18); for (const [x, y, z, q] of [[-.8, 3.0, -.9, .45], [.7, 3.05, -.5, .36], [.1, 2.95, -1.7, .4], [-1.2, 2.5, -1.8, .3], [1.3, 2.45, -1.5, .4]]) ball(g, x, y, z, q, .2, q, sp, 9); });
    for (const s of [-1, 1]) { r.p('R', [s * 1.75, 1.0, -1.1], { k: 'leg', ph: 0 }, 'hl' + s, g => { rot(g, s * .35, .25, .3, .3, s * .3, -s * .3, q => q.ball(.75, 1.0, 1.45, c, 14)); for (const x of [-.45, 0, .45]) tube(g, [[s * .7, -.8, .7, .22], [s * .8 + x, -.85, 1.5, .16], [s * .85 + x * 1.5, -.85, 2.0, .2]], sp, 7, 6); });
      r.p('B', [s * 1.5, 1.6, 1.0], { k: 'arm', s, a: .7, ph: 0 }, 'fa' + s, g => { tube(g, [[0, 0, 0, .42], [s * .55, -.6, .3, .34], [s * .4, -1.35, .7, .28]], c, 9); for (const x of [-.4, 0, .4]) { tube(g, [[s * .4, -1.4, .7, .15], [s * .4 + x * 1.3, -1.45, 1.3, .1]], c, 6, 4); ball(g, s * .4 + x * 1.4, -1.42, 1.38, .19, .13, .19, b, 7); } }); }
    r.p('B', [0, 1.95, 1.75], { k: 'puff', a: .22 }, 'sac', g => ball(g, 0, -.35, 0, 1.15, .75, .75, H(0xffe58a), 14));
    r.head('B', 0, 3.0, 1.05, 1.42, { tl: -.2 });
  }, (r, h) => { const c = H(0x78cb64), b = H(0xf2f0b8);
    r.p(h, [0, 0, 0], 'none', 'froH', g => { ball(g, 0, .05, 0, 1.32, .72, 1.0, c, 18); ball(g, 0, -.28, .12, 1.26, .42, .98, b, 16); g.tube(smooth([[-1.2, -.08, .42, .05], [-.7, -.22, .92, .06], [0, -.12, 1.1, .06], [.7, -.22, .92, .06], [1.2, -.08, .42, .05]], 14), H(0x3f5a38), 5); for (const s of [-1, 1]) { ball(g, s * .72, .72, .12, .5, .5, .45, c, 12); eye(g, s * .74, .82, .36, .38, DK, H(0xfff0a0)); ball(g, s * .16, .22, .98, .07, .06, .05, H(0x3f5a38), 6); } });
    r.face(h, [[-.74, .82, .36, .38], [.74, .82, .36, .38]], { lid: c, a: .3 }); r.crown(h, 0, .72, -.12, .6); });

  /* 8 八腳雪蛛王：圓肚子上長冰晶，八隻腳拱得比身體高 */
  add('八腳雪蛛王', '蛛', ['rays', 'checker'], 'purple', r => {
    const c = H(0x54488a), a = H(0xb79aff), l = H(0x6f61ab); r.set({ atk: 'shake', walk: 'slide', die: 'back', top: 3.4, c, w: [0, 2.3, -1.2], ws: .85 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.5, -1.35, 1.95, 1.75, 1.95, c, 22); ball(g, 0, 1.75, .75, 1.25, .95, 1.2, l, 16); fringe(g, 0, 2.5, -1.35, 1.7, 1.7, 16, .7, .34, dk(c, .1), 0, TAU2, .5); });
    r.p('B', [0, 3.9, -1.3], 'none', 'cry', g => { for (const [x, z, h2, w] of [[0, .3, 1.7, .4], [.7, 0, 1.2, .3], [-.7, 0, 1.3, .3], [.35, -.7, 1.1, .28], [-.4, -.7, 1.0, .28], [1.2, -.3, .8, .22], [-1.2, -.3, .8, .22]]) shard(g, [x, -.15 - Math.abs(x) * .4, z], [x * .8, 1, z * .5], w, h2, a); }, { gl: .45 });
    r.head('B', 0, 2.0, 1.75, 1.0, { tl: -.3 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) r.p('R', [s * .95, 1.8, 1.1 - i * .5], { k: 'bug', s, ph: i * 2.2 + (s > 0 ? 3.1 : 0), a: i ? 0 : .5 }, 'l' + s, g => { tube(g, [[0, 0, 0, .27], [s * .9, 1.5, 0, .25], [s * 1.5, 1.95, 0, .3], [s * 2.2, .7, 0, .19], [s * 2.75, -1.75, 0, .03]], (u, v) => v > .8 ? a : Math.sin(v * 34) > .55 ? a : c, 7, 16); }, { rot: [0, -s * (.95 - i * .62), 0], sc: i === 1 || i === 2 ? .98 : 1.06 });
  }, (r, h) => { const c = H(0x6f61ab);
    r.p(h, [0, 0, 0], 'none', 'spiH', g => { g.ball(1.1, .9, .95, c, 16); for (const s of [-1, 1]) { eye(g, s * .4, .12, .82, .32, H(0x3a1030), H(0xff8fb0)); eye(g, s * .92, .28, .5, .2, H(0x3a1030), H(0xff8fb0)); eye(g, s * .3, .58, .62, .17, H(0x3a1030), H(0xff8fb0)); horn(g, [[s * .32, -.45, .8, .26], [s * .42, -.95, 1.05, .2], [s * .2, -1.35, 1.0, .02]], H(0x8b7bd0), W, 8, 8); } });
    r.face(h, [[-.4, .12, .82, .32], [.4, .12, .82, .32]], { lid: c }); r.crown(h, 0, .82, -.15, .72); });

  /* 9 萬針刺蝟王：一球冰針，小臉小手 */
  add('萬針刺蝟王', '刺蝟', ['rain', 'rays'], 'gold', r => {
    const c = H(0x7b5a4c), b = H(0xf6d9b8), q = H(0xf3a24a); r.set({ atk: 'puff', walk: 'step', die: 'side', c, w: [0, 2.1, .2], ws: .8 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.25, -.3, 2.05, 1.95, 2.1, c, 20); ball(g, 0, 1.75, .95, 1.5, 1.45, 1.25, b, 18); });
    r.p('B', [0, 2.25, -.3], { k: 'puff', a: .07 }, 'spk', g => { const n = 74; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y), d = [Math.sin(a) * s, y, Math.cos(a) * s]; if (d[2] > .52 && d[1] < .72 || d[1] < -.55) continue; cone(g, [d[0] * 1.9, d[1] * 1.8, d[2] * 1.95], d, .3, 1.35 + (i % 3) * .28, i % 4 ? q : H(0xe07a3c), 5, H(0xfff1c4)); } });
    r.head('B', 0, 2.35, 1.75, 1.02);
    for (const s of [-1, 1]) { r.p('B', [s * 1.25, 1.65, 1.6], { k: 'arm', s, a: 1.1, ph: s }, 'a' + s, g => { ball(g, s * .1, -.15, .35, .3, .3, .5, c, 9); for (const x of [-.14, .14]) cone(g, [s * .1 + x, -.2, .75], [x, -.2, 1], .08, .28, CR, 5); });
      r.p('R', [s * .95, .35, 1.0], { k: 'leg', a: .4, ph: s > 0 ? 0 : 3.14 }, 'f', g => { ball(g, 0, 0, .3, .5, .34, .75, c, 12); for (const x of [-.25, 0, .25]) ball(g, x, .02, .98, .13, .12, .14, CR, 6); }); }
  }, (r, h) => { const c = H(0xf6d9b8), d = H(0x7b5a4c);
    r.p(h, [0, 0, 0], 'none', 'hedH', g => { g.ball(1.1, .95, .95, c, 16); aim(g, [0, -.12, .6], [0, .05, 1], q => q.lathe([[0, 1.05], [.2, .95], [.42, .4], [.72, -.1]], [c, c, c], 12)); ball(g, 0, -.05, 1.66, .24, .21, .2, DK, 9); for (const s of [-1, 1]) { eye(g, s * .52, .22, .74, .24); brow(g, s, .52, .58, .8, .48, d); ball(g, s * .95, .6, .05, .36, .4, .18, d, 10); ball(g, s * .95, .6, .18, .22, .26, .1, PINK, 8); ball(g, s * .8, -.22, .62, .2, .13, .1, PINK, 7); } });
    r.face(h, [[-.52, .22, .74, .24], [.52, .22, .74, .24]], { lid: c }); r.crown(h, 0, .85, 0, .72); });

  /* 10 碎岩巨人王：一堆大石頭，拳頭比頭還大 */
  add('碎岩巨人王', '岩', ['cross', 'rings'], 'rock', r => {
    const c = H(0x8a87a0), d = H(0x6d6a86), m = H(0x7fb86a), gl = H(0xffb347); r.set({ atk: 'slam', die: 'crumble', hit: 'hard', c, w: [0, 3, 0], ws: .85 });
    const rk = (g, x, y, z, w, h2, q, col, a = 0, n = .3) => rot(g, x, y, z, a, a * 1.7, a * .8, k => k.box(w, h2, q, col, Math.min(w, h2, q) * n, 1));
    r.p('B', [0, 0, 0], 'body', 'body', g => { rk(g, 0, 3.2, -.1, 3.3, 2.5, 2.3, c, .08); rk(g, 0, 1.75, 0, 2.3, 1.3, 1.8, d, -.1); rk(g, .8, 3.9, .3, 1.5, 1.2, 1.9, lt(c, .12), .3); rk(g, -.9, 3.1, .5, 1.4, 1.5, 1.7, lt(c, .06), -.25); ball(g, .2, 4.45, -.5, 1.5, .3, 1.0, SNOW, 12); ball(g, -1.2, 4.3, .2, .7, .22, .7, m, 9); });
    r.p('B', [0, 0, 0], 'none', 'glo', g => { g.tube([[-.5, 3.9, 1.32, .06], [-.1, 3.4, 1.42, .1], [-.35, 2.9, 1.38, .1], [.15, 2.3, 1.12, .06]], gl, 5); g.tube([[-.1, 3.4, 1.42, .09], [.6, 3.1, 1.36, .05]], gl, 5); }, { gl: .95, sh: 0, cast: false });
    r.head('B', 0, 4.45, .95, .95, { tl: -.1 });
    for (const s of [-1, 1]) { const i = r.p('B', [s * 2.05, 3.9, 0], { k: 'arm', s, a: 1.35, ph: s > 0 ? 3.14 : 0 }, 'a' + s, g => { rk(g, 0, .15, 0, 1.45, 1.3, 1.5, d, s * .2); rk(g, s * .35, -1.05, .25, .95, 1.4, .95, c, s * .12); rk(g, s * .45, -2.55, .75, 1.6, 1.5, 1.75, lt(c, .08), s * .1); for (let k = 0; k < 3; k++) rk(g, s * .45 + (k - 1) * .5, -2.75, 1.62, .44, .75, .42, d, .05); ball(g, 0, .82, 0, .7, .2, .65, SNOW, 9); }); void i;
      r.p('R', [s * .85, 1.15, 0], { k: 'leg', a: .25, ph: s > 0 ? 0 : 3.14 }, 'l', g => { rk(g, 0, -.2, 0, 1.0, .9, 1.0, d, .1); rk(g, 0, -.85, .15, 1.25, .65, 1.5, c, 0); }); }
  }, (r, h) => { const c = H(0x9a97b0), gl = [1, .7, .28];
    r.p(h, [0, 0, 0], 'none', 'rocH', g => { rot(g, 0, 0, 0, .06, .05, .04, q => q.box(1.9, 1.6, 1.7, c, .42, 1)); box(g, 0, .42, .78, 1.75, .42, .5, H(0x6d6a86), .14); box(g, 0, -.55, .82, 1.3, .5, .5, H(0x7f7c98), .16); for (const s of [-1, 1]) { ball(g, s * .42, .08, .84, .28, .2, .12, DK, 9); shard(g, [s * .95, .4, -.1], [s, .55, -.1], .3, .85, H(0x7f7c98)); } ball(g, 0, .8, -.2, .75, .16, .6, SNOW, 10); });
    r.p(h, [0, 0, 0], 'none', 'rocE', g => { for (const s of [-1, 1]) rot(g, s * .42, .08, .95, 0, 0, -s * -.25, q => q.ball(.2, .11, .08, gl, 8)); }, { gl: 1, sh: 0, cast: false });
    r.crown(h, 0, .82, -.1, .82); });
  /* 11 疊疊雪人王：三顆雪球、樹枝手、一把大掃帚 */
  add('疊疊雪人王', '雪人', ['rain', 'charge'], '', r => {
    const c = H(0xf1f5ff); r.set({ atk: 'sweep', walk: 'hop', die: 'crumble', hit: 'soft', c, w: [0, 1.9, 0], ws: .9 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 1.75, -.1, 2.25, 1.85, 2.2, c, 24); for (let i = 0; i < 9; i++) { const a = i * .7; ball(g, Math.sin(a) * 2.0, .5, Math.cos(a) * 2.0 - .1, .75, .45, .7, SNOW, 9); } });
    const m = r.p('B', [0, 3.75, 0], { k: 'seg', a: .04, f: 1.4 }, 'mid', g => { ball(g, 0, 0, 0, 1.62, 1.3, 1.55, c, 20); for (const y of [.35, -.25, -.8]) ball(g, 0, y, 1.55 - Math.abs(y) * .22, .2, .2, .12, DK, 8); });
    r.p(m, [0, 1.0, 0], 'none', 'scf', g => { g.torus(1.12, .3, RED, 18, 7); box(g, .75, -.65, 1.05, .5, 1.3, .16, RED, .08, -.25, .3, .15); box(g, .8, -1.1, 1.18, .52, .22, .18, CR, .05, -.25, .3, .15); });
    for (const s of [-1, 1]) { const i = r.p(m, [s * 1.4, .25, .1], { k: 'arm', s, a: s > 0 ? 1.0 : .7, ph: s }, 'st' + s, g => { tube(g, [[0, 0, 0, .17], [s * .8, .3, .4, .14], [s * 1.5, .15, 1.0, .12]], WOODD, 7); for (const [x, y, z] of [[.5, .55, .2], [.3, -.3, .3], [.55, .15, .45]]) tube(g, [[s * 1.4, .15, .9, .09], [s * (1.4 + x), .15 + y, .9 + z, .03]], WOODD, 5, 3); ball(g, s * 1.42, .15, .95, .3, .3, .3, H(0x3fa17e), 9); }); if (s > 0) r.p(i, [1.5, .2, 1.05], 'none', 'brm', g => { tube(g, [[0, -1.9, .25, .1], [0, 0, 0, .1], [0, 1.6, -.2, .1]], WOOD, 7, 4); lathe(g, 0, 1.4, -.18, [[.55, 1.5], [.62, 1.2], [.3, .2], [.2, 0]], [H(0xe0b45e), H(0xd09a45), RED], 10); for (let k = 0; k < 9; k++) cone(g, [Math.sin(k * .7) * .4, 2.75, -.18 + Math.cos(k * .7) * .4], [Math.sin(k * .7) * .35, 1, Math.cos(k * .7) * .35], .15, .6, H(0xe0b45e), 5); }); }
    r.head(m, 0, 1.85, .05, 1.0, { tl: -.15 });
  }, (r, h) => { const c = H(0xf6f9ff);
    r.p(h, [0, 0, 0], 'none', 'smnH', g => { g.ball(1.2, 1.1, 1.12, c, 18); aim(g, [0, -.02, .95], [.05, -.02, 1], q => q.lathe([[0, 1.5], [.1, 1.2], [.24, .4], [.28, 0]], [H(0xffb067), H(0xff8f3a), H(0xf27d2a)], 9)); for (const s of [-1, 1]) { ball(g, s * .46, .32, .95, .2, .24, .13, DK, 10); ball(g, s * .42, .4, 1.07, .06, .06, .04, W, 5); brow(g, s, .48, .74, .88, .5, WOODD); ball(g, s * .75, -.12, .82, .22, .14, .1, PINK, 7); } for (let i = -2; i < 3; i++) ball(g, i * .22, -.52 + Math.abs(i) * .1, 1.0 - Math.abs(i) * .05, .09, .09, .07, DK, 6); });
    r.crown(h, 0, .92, -.05, .85); });

  /* 12 雙峰長頸王：四隻腳、兩座駝峰、脖子高過樹頂 */
  add('雙峰長頸王', '駝', ['sweep', 'jump'], 'dirt', r => {
    const c = H(0xe3b06b), d = H(0xa8703e), b = H(0xfff0d2); r.set({ atk: 'slam', die: 'side', dx: 3, ra: .3, c, w: [0, 2.9, -.3], ws: .8 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.9, -.45, 1.75, 1.3, 2.25, c, 22); for (const [z, y] of [[-.2, 4.35], [-1.75, 4.5]]) { ball(g, 0, y - .3, z, 1.15, 1.25, .72, c, 16); fringe(g, 0, y + .85, z, .3, .2, 9, .7, .28, d, 0, TAU2, 2.5); } });
    r.p('B', [0, 0, 0], 'none', 'rug', g => { const col = (u, v) => Math.abs(v - .5) > .4 ? GOLD : Math.sin(u * 44) > 0 ? RED : H(0x2f8f9a); for (const f of [1, -1]) g.grid(16, 6, (u, v) => { const w = f > 0 ? u : 1 - u, a = (w - .5) * 3.0, z = -1.05 + v * .95, R0 = 1.86; return [Math.sin(a) * R0, 2.92 + Math.cos(a) * 1.44, z, f * Math.sin(a), f * Math.cos(a), 0]; }, (u, v) => col(f > 0 ? u : 1 - u, v)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ball(g, s * 1.88, 2.55, -.95 + i * .38, .13, .16, .13, GOLD, 6); cone(g, [s * 1.88, 2.42, -.95 + i * .38], [0, -1, 0], .13, .5, GOLD, 5); } });
    const n = r.p('B', [0, 3.2, 1.35], { k: 'seg', a: .05, f: 1.3, u: 0 }, 'nk', g => { tube(g, [[0, -.4, -.3, .85], [0, .7, .45, .6], [0, 2.1, .55, .46], [0, 3.35, .35, .42]], c, 12); for (let i = 0; i < 9; i++) leaf(g, [0, .5 + i * .34, .1 - Math.abs(i - 4) * .02 - (i > 6 ? .15 : 0)], [0, .55, -1], .26, .75, d, .5); for (const y of [.9, 1.7]) ring(g, 0, y, .5, .62 - y * .05, .08, y < 1 ? RED : GOLD, .15, 0, 0, 14); });
    r.head(n, 0, 3.6, .75, .85, { tl: -.05 });
    for (const s of [-1, 1]) for (const f of [0, 1]) r.p('R', [s * 1.05, 2.4, f ? 1.0 : -1.8], { k: 'leg', a: f ? .8 * (s > 0 ? 1 : .3) : 0, ph: (s > 0) === !!f ? 0 : 3.14 }, 'lg', g => { tube(g, [[0, .3, 0, .55], [0, -.8, .08, .33], [0, -1.05, .12, .38], [0, -2.1, 0, .27]], c, 10); ball(g, 0, -2.22, .12, .45, .2, .55, d, 10); });
    r.p('B', [0, 3.1, -2.55], { k: 'tail', a: .4, f: 2.4 }, 'tl', g => { tube(g, [[0, 0, 0, .13], [0, -.6, -.35, .1], [0, -1.2, -.35, .09]], c, 6); ball(g, 0, -1.4, -.35, .22, .38, .22, d, 8); });
  }, (r, h) => { const c = H(0xe9ba78), d = H(0xa8703e);
    r.p(h, [0, 0, 0], 'none', 'camH', g => { ball(g, 0, .1, -.05, .92, .85, .95, c, 16); ball(g, 0, -.22, .85, .68, .56, .78, lt(c, .3), 14); ball(g, 0, -.6, .95, .55, .22, .5, lt(c, .2), 10); for (const s of [-1, 1]) { eye(g, s * .56, .34, .62, .27); brow(g, s, .55, .72, .66, .5, d); ball(g, s * .2, -.08, 1.55, .09, .07, .06, d, 6); rot(g, s * 1.0, .45, -.2, 0, 0, -s * .9, q => q.ball(.2, .5, .13, c, 9)); } for (let i = 0; i < 5; i++) tuft2(g, Math.sin(i * 1.3) * .3, .85, .15 + Math.cos(i * 1.3) * .2, d); });
    r.face(h, [[-.56, .34, .62, .27], [.56, .34, .62, .27]], { lid: c }); r.crown(h, 0, .92, -.2, .72); });

  /* 13 倒鉤冰蠍王：尾巴從背後翻過頭頂 */
  add('倒鉤冰蠍王', '蠍', ['rays', 'pincer'], 'blue', r => {
    const c = H(0x3f7fa8), a = H(0x8ff0ff), d = H(0x2b5677); r.set({ atk: 'charge', walk: 'slide', die: 'back', top: 2.4, c, w: [0, 1.4, 0], ws: .8 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 1.35, .7, 1.7, .8, 1.35, c, 20); for (let i = 0; i < 4; i++) ball(g, 0, 1.45 + i * .04, -.3 - i * .62, 1.6 - i * .22, .78 - i * .05, .62, i % 2 ? c : lt(c, .14), 18); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) cone(g, [s * (1.35 - i * .18), 1.75, -.3 - i * .62], [s * .9, .8, -.3], .2, .55, a, 5); });
    let p = r.p('B', [0, 1.75, -2.3], { k: 'seg', a: .06, f: 1.6, ph: 0, u: -.05 }, 't0', g => ball(g, 0, .15, -.25, .72, .6, .7, c, 12));
    const st = [[0, .6, -.5], [0, .95, -.1], [0, .9, .45], [0, .7, .8], [0, .4, 1.0]]; st.forEach((q, i) => { p = r.p(p, [q[0], q[1], q[2]], { k: 'seg', a: .05, f: 1.6, ph: .5 + i * .5, u: i > 1 ? -.1 : .06 }, 'tt' + i, g => { ball(g, 0, .2, 0, .62 - i * .045, .6 - i * .03, .6 - i * .045, i % 2 ? c : lt(c, .14), 12); ring(g, 0, -.1, 0, .5 - i * .04, .1, d, i * .3, 0, 0, 12); }); });
    r.p(p, [0, .45, .75], 'none', 'stg', g => { ball(g, 0, 0, 0, .62, .58, .66, lt(c, .2), 12); horn(g, [[0, 0, .3, .36], [0, -.1, .95, .28], [0, -.6, 1.35, .16], [0, -1.15, 1.35, .01]], a, W, 8); }, { gl: .35 });
    r.head('B', 0, 1.6, 1.85, .85, { tl: -.3 });
    for (const s of [-1, 1]) { const i = r.p('B', [s * 1.35, 1.35, 1.2], { k: 'swing', s, a: .45, ph: s }, 'pa' + s, g => { tube(g, [[0, 0, 0, .34], [s * 1.0, .4, .2, .28], [s * 1.35, .2, 1.1, .3]], c, 9); }); r.p(i, [s * 1.35, .25, 1.35], { k: 'arm', a: .5, s }, 'pc' + s, g => { ball(g, 0, 0, .3, .55, .45, .68, c, 12); horn(g, [[s * .25, 0, .75, .33], [s * .42, 0, 1.4, .24], [s * .02, 0, 1.95, .02]], c, a, 8); horn(g, [[-s * .25, 0, .75, .26], [-s * .4, 0, 1.25, .18], [-s * .08, 0, 1.75, .02]], c, a, 8); });
      for (let k = 0; k < 4; k++) r.p('R', [s * 1.35, 1.2, .5 - k * .62], { k: 'bug', s, ph: k * 2 + (s > 0 ? 3.1 : 0) }, 'lg' + s, g => tube(g, [[0, 0, 0, .23], [s * .85, .65, 0, .22], [s * 1.35, -.1, 0, .15], [s * 1.65, -1.15, 0, .03]], (u, v) => v > .8 ? a : c, 7), { rot: [0, s * (k * .36 - .35), 0] }); }
  }, (r, h) => { const c = H(0x4a8fba), a = H(0x8ff0ff);
    r.p(h, [0, 0, 0], 'none', 'scoH', g => { g.ball(1.15, .85, .95, c, 16); for (const s of [-1, 1]) { eye(g, s * .46, .26, .72, .3, H(0x10344a), a); ball(g, s * .98, .25, .42, .16, .16, .12, DK, 7); brow(g, s, .48, .66, .68, .6, H(0x2b5677), .5); horn(g, [[s * .35, -.35, .75, .24], [s * .55, -.6, 1.2, .2], [s * .12, -.8, 1.4, .02]], H(0x2b5677), a, 7, 8); } cone(g, [0, .55, .3], [0, .9, .5], .24, .65, a, 5); });
    r.face(h, [[-.46, .26, .72, .3], [.46, .26, .72, .3]], { lid: c }); r.crown(h, 0, .72, -.25, .78); });

  /* 14 鼓鼓河豚王：浮在雪上的一顆刺球 */
  add('鼓鼓河豚王', '河豚', ['rings', 'rain'], 'gold', r => {
    const c = H(0xffc64a), b = H(0xfff6e4), d = H(0xe08a34); r.set({ atk: 'puff', walk: 'fly', die: 'drop', low: .7, hit: 'soft', fl: .75, c, w: [0, 2.2, 0], ws: .9 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { g.at(0, 2.3, 0, q => q.ball(2.25, 2.0, 2.2, (u, v) => v > .56 ? b : v > .5 ? mixC(c, b, .5) : (Math.sin(u * 37) * Math.sin(v * 23) > .45 ? d : c), 26)); });
    r.p('B', [0, 2.3, 0], { k: 'puff', a: .05 }, 'spk', g => { const n = 60; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y), e = [Math.sin(a) * s, y, Math.cos(a) * s]; if (e[2] > .72 && Math.abs(e[1]) < .5) continue; cone(g, [e[0] * 2.2, e[1] * 1.95, e[2] * 2.15], e, .2, .6, y < -.1 ? b : c, 5, W); } });
    r.p('B', [0, 2.35, 1.7], 'none', 'fce', g => { for (const s of [-1, 1]) { eye(g, s * 1.05, .55, .22, .46, DK, W); brow(g, s, 1.05, 1.18, .12, .8, d); ball(g, s * 1.35, -.3, .1, .32, .2, .12, H(0xff9a7a), 8); } g.at(0, -.35, .58, q => q.tf(k => k.rx(1.5708).scale(1.25, 1, .85), v => v.torus(.38, .2, H(0xf08a78), 16, 8))); ball(g, 0, -.35, .5, .38, .3, .1, DK, 9); box(g, -.11, -.22, .62, .2, .2, .08, W, .03); box(g, .11, -.22, .62, .2, .2, .08, W, .03); });
    r.face(r.parts.length - 1, [[-1.05, .55, .22, .46], [1.05, .55, .22, .46]], { lid: c }); r.crown(r.p('B', [0, 4.1, .1], 'none', null), 0, 0, 0, 1.05);
    for (const s of [-1, 1]) r.p('B', [s * 2.1, 2.3, .2], { k: 'wing', s, a: .35, f: 6 }, 'fn' + s, g => { sheet(g, [[0, .5, .1], [s * .7, .95, .1], [s * 1.35, .75, 0]], [[0, -.5, 0], [s * .7, -.75, -.1], [s * 1.4, -.3, -.1]], (u, v) => Math.sin(v * 22) > .2 ? H(0xff8a5a) : H(0xffb27a), 8, 8, 0); });
    r.p('B', [0, 2.4, -2.1], { k: 'tail', a: .35, f: 4 }, 'tl', g => { ball(g, 0, 0, -.2, .5, .5, .7, c, 10); sheet(g, [[0, 0, -.5], [0, .8, -1.1], [0, 1.2, -1.8]], [[0, 0, -.5], [0, -.8, -1.1], [0, -1.0, -1.8]], H(0xff8a5a), 6, 6, 0); });
    r.p('B', [0, 4.2, -.7], 'none', 'df', g => { for (let i = 0; i < 5; i++) leaf(g, [0, -.1 - i * .12, -i * .3], [0, 1, -.6 - i * .1], .3, 1.1 - i * .1, H(0xff8a5a), .3); });
  }, null);

  /* 15 倒懸夜蝠王：身體小、翅膀大得遮天 */
  add('倒懸夜蝠王', '蝠', ['fan', 'cross'], 'purple', r => {
    const c = H(0x6a3f6e), m = H(0xd4617f), d = H(0x452a4c); r.set({ atk: 'cast', walk: 'fly', die: 'drop', low: 1.0, fl: .9, c, w: [0, 2.2, 0], ws: .7 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.2, -.1, 1.35, 1.6, 1.25, c, 20); ball(g, 0, 2.2, .45, 1.05, 1.25, .95, H(0xf0c6b4), 16); fringe(g, 0, 3.3, .1, 1.0, .95, 14, .85, .32, d, 0, TAU2, .7); for (const s of [-1, 1]) { ball(g, s * .55, .8, .2, .32, .45, .35, c, 9); for (const x of [-.18, .06, .3]) horn(g, [[s * .55 + x, .5, .35, .1], [s * .55 + x, .2, .7, .1], [s * .55 + x, -.12, .7, .02]], CR, CR, 5, 5); } });
    r.head('B', 0, 3.85, .55, 1.12);
    for (const s of [-1, 1]) r.p('B', [s * 1.0, 2.9, -.25], { k: 'wing', s, a: .22, f: 3.4 }, 'wg' + s, g => { const X2 = (x, y, z) => [s * x, y, z]; const tip = [[1.1, 1.75], [2.35, 1.55], [3.15, .55], [2.65, -.55], [1.85, -1.15], [.95, -1.45], [0, -1.35]]; tube(g, [[0, 0, 0, .22], [s * .7, 1.1, 0, .17], [s * 1.15, 1.75, 0, .15]], c, 7, 6); horn(g, [[s * 1.1, 1.7, 0, .15], [s * 1.0, 2.2, .1, .1], [s * 1.25, 2.5, .15, .01]], CR, CR, 6, 5); for (let i = 1; i < 6; i++) { const t = tip[i]; tube(g, [[s * 1.15, 1.75, .02, .12], [s * (1.15 + (t[0] - 1.15) * .5), 1.75 + (t[1] - 1.75) * .42 + .12, .1, .09], [s * t[0], t[1], .02, .02]], c, 6, 5); } for (let i = 0; i < 6; i++) { const A = i ? tip[i] : [1.15, 1.75], B = tip[i + 1], mid = [(A[0] + B[0]) / 2 * .86, (A[1] + B[1]) / 2 + .12]; if (!i) continue; sheet(g, [X2(1.15, 1.72, 0), X2((1.15 + A[0]) / 2, (1.72 + A[1]) / 2, .02), X2(A[0], A[1], 0)], [X2(1.15, 1.72, 0), X2((1.15 + mid[0]) / 2, (1.72 + mid[1]) / 2, -.05), X2(mid[0], mid[1], -.05)], i % 2 ? m : dk(m, .12), 4, 3, 0); sheet(g, [X2(1.15, 1.72, 0), X2((1.15 + mid[0]) / 2, (1.72 + mid[1]) / 2, -.05), X2(mid[0], mid[1], -.05)], [X2(1.15, 1.72, 0), X2((1.15 + B[0]) / 2, (1.72 + B[1]) / 2, .02), X2(B[0], B[1], 0)], i % 2 ? m : dk(m, .12), 4, 3, 0); } sheet(g, [X2(0, .2, 0), X2(.5, 1, 0), X2(1.15, 1.72, 0)], [X2(0, -1.35, 0), X2(.4, -.6, 0), X2(.95, -1.45, 0)], dk(m, .1), 5, 4, 0); });
  }, (r, h) => { const c = H(0x7a4a7e), m = H(0xe88aa2);
    r.p(h, [0, 0, 0], 'none', 'batH', g => { g.ball(1.12, 1.0, 1.0, c, 16); ball(g, 0, -.25, .78, .55, .42, .42, lt(c, .3), 12); rot(g, 0, -.05, 1.16, -.3, 0, 0, q => q.ball(.26, .3, .12, m, 9)); for (const s of [-1, 1]) { eye(g, s * .5, .2, .84, .28, H(0x40101a), H(0xffe27a)); brow(g, s, .52, .62, .85, .55, H(0x452a4c), .5); cone(g, [s * .24, -.48, 1.05], [0, -1, .1], .11, .5, W, 6); sheet(g, [[s * .35, .75, .15], [s * .75, 1.7, .25], [s * 1.35, 2.35, .2]], [[s * 1.0, .35, 0], [s * 1.5, 1.2, .1], [s * 1.35, 2.35, .2]], (u, v) => v < .2 || v > .8 ? c : m, 7, 6, 0); } });
    r.face(h, [[-.5, .2, .84, .28], [.5, .2, .84, .28]], { lid: c }); r.crown(h, 0, .88, 0, .66); });

  /* 16 慢吞冰蝸王：背一個大螺旋殼 */
  add('慢吞冰蝸王', '蝸', ['snake', 'rings'], 'green', r => {
    const c = H(0xf0cf9a), sA = H(0xe5738f), sB = H(0xffd98a), sC = H(0x8d5bb5); r.set({ atk: 'charge', walk: 'slide', die: 'flat', hit: 'soft', c, w: [0, 2.6, -.5], ws: .9 });
    r.p('R', [0, 0, 0], 'none', 'foot', g => { ball(g, 0, .55, .1, 1.75, .6, 2.8, c, 20); fringe(g, 0, .55, .1, 1.7, 2.75, 22, .5, .34, lt(c, .25), 0, TAU2, .9); });
    r.p('B', [0, 0, 0], 'body', 'body', g => { rot(g, 0, 2.75, -.7, 0, -.85, .3, q => { const P = []; for (let i = 0; i <= 44; i++) { const k = i / 44, a = -k * 14.2 + 2.2, R0 = 1.42 * (1 - k * .93); P.push([k * .55, Math.sin(a) * R0 + .1 * k, Math.cos(a) * R0, 1.0 * (1 - k * .82)]); } q.tube(P, (u, v) => { const b2 = Math.sin(u * 18.85); return b2 > .45 ? sB : b2 < -.75 ? sC : mixC(sA, sC, v * .6); }, 14); ball(q, -.1, 0, 0, .9, 1.3, 1.3, sA, 12); }); });
    r.p('B', [0, 0, 0], 'none', 'nk', g => { tube(g, [[0, .7, .4, 1.1], [0, 1.4, 1.5, .85], [0, 2.4, 1.95, .7]], c, 12); });
    r.p('B', [0, 4.75, -.9], 'none', 'sn', g => { ball(g, 0, 0, 0, 1.0, .25, .9, SNOW, 12); for (const [x, z] of [[-.5, .1], [.35, -.3]]) { box(g, x, .3, z, .12, .4, .12, WOODD, .03); lathe(g, x, .4, z, [[0, .7], [.36, 0], [0, .03]], H(0x3f8f6a), 6); } });
    r.head('B', 0, 2.95, 2.2, .98, { tl: -.12 });
  }, (r, h) => { const c = H(0xf6d9a8);
    r.p(h, [0, 0, 0], 'none', 'snlH', g => { g.ball(1.05, .88, .98, c, 16); g.tube(smooth([[-.55, -.28, .82, .05], [0, -.45, .95, .06], [.55, -.28, .82, .05]], 8), H(0x8a5636), 5); for (const s of [-1, 1]) { ball(g, s * .62, -.12, .78, .22, .14, .1, PINK, 7); tube(g, [[s * .4, .55, .3, .22], [s * .55, 1.15, .4, .17], [s * .7, 1.7, .5, .2]], c, 8, 7); eye(g, s * .72, 1.95, .55, .42); brow(g, s, .72, 2.45, .55, .66, H(0x8d5bb5)); cone(g, [s * .3, -.55, .75], [s * .3, -.6, .7], .12, .42, c, 5); } });
    r.face(h, [[-.72, 1.95, .55, .42], [.72, 1.95, .55, .42]], { lid: c }); r.crown(h, 0, .75, -.2, .66); });

  /* 17 獨眼冰磚王：一整塊冰，手是飄著的冰磚 */
  add('獨眼冰磚王', '冰磚', ['checker', 'cross'], '', r => {
    const c = H(0x8fdcff), d = H(0x4fb0e6), w = H(0xe9fbff); r.set({ atk: 'spin', walk: 'hop', die: 'crumble', hit: 'hard', c, w: [0, 2.3, 0] });
    r.p('B', [0, 0, 0], 'body', 'body', g => { rot(g, 0, 2.35, 0, 0, .0, 0, q => q.box(3.7, 3.5, 3.3, (p, n) => n[1] > .5 ? w : n[2] > .6 ? c : d, .5, 1)); for (const [x, y, z, s] of [[1.6, .75, 1.2, 1.1], [-1.6, .7, 1.0, 1.2], [1.5, .7, -1.2, 1.2], [-1.5, .8, -1.2, 1.1]]) box(g, x, y, z, s, s * .95, s, d, .2, 0, x * .3, 0); }, { gl: .12 });
    r.p('B', [0, 4.35, 0], 'none', 'fro', g => { box(g, 0, 0, 0, 3.3, .35, 2.9, SNOW, .16); for (let i = 0; i < 9; i++) cone(g, [-1.5 + i * .375, -.1, 1.5], [0, -1, .05], .2, .5 + (i % 3) * .3, w, 6); }, { gl: .15 });
    r.p('B', [0, 2.35, 1.6], 'none', 'eye1', g => { eye(g, 0, .2, .05, .85, H(0x173a63), W); g.at(0, .2, .1, q => q.tf(k => k.rx(1.5708), v => v.torus(.92, .14, d, 20, 7))); for (let i = -2; i < 3; i++) box(g, i * .36, -1.0, .1, .3, .36 + (i % 2) * .1, .2, W, .06, 0, 0, i * .06); box(g, 0, -.98, .0, 1.95, .55, .16, H(0x173a63), .14); });
    r.face(r.parts.length - 1, [[0, .2, .05, .85, .001]], { lid: d, a: 0, sh: .1 }); r.crown(r.p('B', [0, 4.45, .3], 'none', null), 0, 0, 0, 1.1);
    for (const s of [-1, 1]) { const i = r.p('B', [s * 2.75, 2.5, .6], { k: 'bob', a: .22, ph: s, u: 1.1 }, 'hd', g => { rot(g, 0, 0, 0, .15, .3, .1, q => q.box(1.35, 1.35, 1.35, c, .24, 1)); for (let k = 0; k < 3; k++) box(g, -.4 + k * .4, -.55, .75, .34, .6, .4, d, .1); }, { gl: .12 }); void i; }
    r.p('B', [0, 2.6, 0], { k: 'spin', f: .5, u: .3 }, 'orb', g => { for (let i = 0; i < 6; i++) { const a = i * 1.047; box(g, Math.sin(a) * 3.0, Math.sin(i * 2.3) * 1.2 + .6, Math.cos(a) * 3.0 - .4, .5, .5, .5, w, .1, i, i * 2, 0); } }, { gl: .3 });
  }, null);

  /* 18 雙鐮螳螂王：站得筆直，兩把大鐮刀 */
  add('雙鐮螳螂王', '螳', ['cross', 'sweep'], 'green', r => {
    const c = H(0xa6e36a), d = H(0x2f8f6a), y = H(0xf4ffc0); r.set({ atk: 'sweep', walk: 'slide', die: 'side', dx: 2.8, c, w: [0, 1.9, -.8], ws: .75 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { rot(g, 0, 1.75, -1.2, -.35, 0, 0, q => q.ball(1.35, 1.05, 2.2, c, 20)); for (let i = 0; i < 4; i++) rot(g, 0, 1.75, -1.2, -.35, 0, 0, q => ring(q, 0, 0, -1.2 + i * .75, 1.18 - Math.abs(i - 1.8) * .16, .1, d, 1.5708, 0, 0, 16)); ball(g, 0, 2.3, .55, .95, .95, .95, c, 14); });
    r.p('B', [0, 2.4, -.2], { k: 'puff', a: .05 }, 'wgs', g => { for (const s of [-1, 1]) { leaf(g, [s * .35, .2, .2], [s * .95, .75, -1], .85, 3.3, c, .12, s * .5, y); leaf(g, [s * .3, .1, .1], [s * 1.3, .45, -.9], .75, 2.8, H(0xffb0c8), .1, s * .5); } });
    const t = r.p('B', [0, 2.5, .7], { k: 'seg', a: .04, f: 1.7, u: .12 }, 'thx', g => tube(g, [[0, -.2, -.1, .7], [0, .9, .3, .5], [0, 2.0, .35, .42], [0, 2.4, .4, .4]], c, 11));
    r.head(t, 0, 2.85, .65, .95, { tl: -.2 });
    for (const s of [-1, 1]) { const i = r.p(t, [s * .5, 1.75, .5], { k: 'arm', s, a: .75, ph: s }, 'ar' + s, g => { tube(g, [[0, 0, 0, .27], [s * .9, -.25, .4, .32], [s * 1.5, .5, .85, .27]], c, 9); }); r.p(i, [s * 1.5, .5, .85], { k: 'swing', s, a: .7 }, 'sc' + s, g => { ball(g, 0, 0, 0, .34, .34, .34, d, 9); sheet(g, [[s * .1, -.2, 0], [s * 1.0, .9, .1], [s * .95, 2.2, .3], [-s * .1, 3.0, .6], [-s * 1.0, 2.9, .9]], [[-s * .25, .1, .1], [s * .3, 1.0, .2], [s * .25, 1.75, .4], [-s * .3, 2.35, .65], [-s * 1.0, 2.9, .9]], (u, v) => v > .55 ? [1.1, 1.1, 1.1] : v < .25 ? d : H(0xffd45e), 14, 5, 0); sheet(g, [[s * .1, -.2, -.14], [s * 1.0, .9, -.04], [s * .95, 2.2, .16], [-s * .1, 3.0, .5], [-s * 1.0, 2.9, .9]], [[s * .1, -.2, 0], [s * 1.0, .9, .1], [s * .95, 2.2, .3], [-s * .1, 3.0, .6], [-s * 1.0, 2.9, .9]], d, 14, 1, 0); for (let k = 0; k < 4; k++) cone(g, [s * (.2 + k * .06), .75 + k * .36, .2 + k * .08], [-s, .1, .2], .12, .4, CR, 4); });
      for (let k = 0; k < 2; k++) r.p('R', [s * .9, 1.7, k ? -1.5 : .1], { k: 'bug', s, ph: k * 2 + (s > 0 ? 3.1 : 0) }, 'lg' + s, g => tube(g, [[0, 0, 0, .24], [s * 1.0, 1.0, 0, .19], [s * 1.5, .1, 0, .13], [s * 1.8, -1.65, 0, .06]], (u, v) => v > .8 ? d : c, 7), { rot: [0, s * (k ? .5 : -.4), 0] }); }
  }, (r, h) => { const c = H(0xc2f08a), d = H(0x2f8f6a);
    r.p(h, [0, 0, 0], 'none', 'manH', g => { aim(g, [0, .1, 0], [0, -1, .35], q => q.lathe([[0, 1.05], [.3, .85], [.75, .2], [.95, -.2], [.6, -.55], [0, -.62]], [d, c, c, c, c], 14)); for (const s of [-1, 1]) { ball(g, s * .85, .45, .25, .55, .62, .5, H(0xffe88a), 14); ball(g, s * .92, .42, .66, .2, .26, .12, DK, 8); ball(g, s * .86, .55, .74, .07, .07, .05, W, 5); brow(g, s, .82, 1.02, .4, .7, d, .5); tube(g, [[s * .25, .7, .2, .07], [s * .6, 1.7, .5, .05], [s * 1.35, 2.2, .7, .02]], d, 5, 8); horn(g, [[s * .2, -.75, .5, .14], [s * .3, -1.05, .7, .1], [s * .08, -1.2, .75, .01]], d, CR, 6, 5); } });
    r.face(h, [[-.85, .45, .3, .56], [.85, .45, .3, .56]], { lid: c, a: .3 }); r.crown(h, 0, .68, 0, .68); });

  /* 19 八爪雪章王：圓頭、八條會捲的腳 */
  add('八爪雪章王', '章魚', ['spiral', 'rays'], 'purple', r => {
    const c = H(0xd86aa0), d = H(0x9c3f78), b = H(0xffd3e2); r.set({ atk: 'cast', walk: 'slide', die: 'flat', hit: 'soft', c, w: [0, 3.3, -.4] });
    r.p('B', [0, 0, 0], 'body', 'body', g => { rot(g, 0, 3.7, -.65, -.3, 0, 0, q => q.ball(1.95, 2.1, 1.95, c, 24)); ball(g, 0, 1.8, 0, 1.6, 1.25, 1.5, c, 18); for (const [x, y, z, q] of [[-1.0, 5.1, -.5, .42], [.8, 5.35, -.7, .36], [1.5, 4.4, -.4, .3], [-1.65, 4.1, -.5, .32], [.1, 5.7, -1.2, .34]]) ball(g, x, y, z, q, q * .7, q, d, 9); });
    r.p('B', [0, 2.6, 1.15], 'none', 'fce', g => { for (const s of [-1, 1]) { ball(g, s * .82, .3, .1, .66, .66, .5, c, 14); eye(g, s * .82, .3, .38, .5, H(0x3a1030), H(0xfff2a8)); brow(g, s, .82, .98, .42, .85, d); } g.at(0, -.55, .5, q => q.tf(k => k.rx(1.35), v => v.lathe([[.3, .6], [.42, .55], [.34, .1], [.5, -.2]], [d, c, c], 12))); });
    r.face(r.parts.length - 1, [[-.82, .3, .38, .5], [.82, .3, .38, .5]], { lid: c }); r.crown(r.p('B', [0, 5.55, -.55], 'none', null), 0, 0, 0, 1.05, -.1);
    for (let i = 0; i < 8; i++) { const a = (i + .5) * .785, s = i % 2 ? 1 : -1; const j = r.p('B', [Math.sin(a) * 1.1, 1.1, Math.cos(a) * 1.05], { k: 'seg', a: .07, f: 1.8, ph: i * 1.7, u: i === 0 || i === 7 ? .5 : .12 }, 'ta' + s, g => { tube(g, [[0, .1, 0, .62], [0, -.35, .95, .5], [s * .15, -.7, 1.7, .4], [s * .5, -.6, 2.35, .32], [s * .95, -.05, 2.55, .24], [s * 1.0, .45, 2.2, .16], [s * .65, .5, 1.95, .03]], (u, v) => u > .3 && u < .7 ? b : c, 9, 18); for (let k = 0; k < 4; k++) ball(g, s * (.3 + k * .18), -.35 + k * k * .06, 2.35 + k * .1, .13, .13, .13, W, 6); }, { rot: [0, a, 0], sc: .95 }); void j; }
  }, null);

  /* 20 蒸汽鐵牛王：鍋爐當身體、輪子當腳、煙囪會冒煙 */
  add('蒸汽鐵牛王', '鐵牛', ['charge', 'rings'], 'flame', r => {
    const c = H(0xb84a3e), m = H(0x4d5670), br = H(0xe0a84a); r.set({ atk: 'charge', walk: 'slide', die: 'crumble', hit: 'hard', c, w: [0, 2.6, -.3], ws: .85 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { rot(g, 0, 2.7, -.4, 1.5708, 0, 0, q => q.lathe([[0, 2.35], [1.3, 2.3], [1.65, 2.0], [1.75, 1.6], [1.75, -1.8], [1.5, -2.15], [0, -2.25]], [m, br, c, c, br, m], 20)); for (const z of [1.35, .1, -1.2]) ring(g, 0, 2.7, z, 1.78, .12, br, 1.5708, 0, 0, 22); for (let i = 0; i < 10; i++) { const a = i * .628; ball(g, Math.sin(a) * 1.5, 2.7 + Math.cos(a) * 1.5, 1.72, .13, .13, .12, br, 6); } box(g, 0, 1.2, -.3, 2.6, .6, 4.2, m, .12); });
    r.p('B', [0, 4.3, 0], 'none', 'chm', g => { for (const [x, z, h2] of [[-.55, .55, 1.4], [.6, -.35, 1.05], [-.5, -1.2, .8]]) { lathe(g, x, 0, z, [[.5, h2 + .1], [.55, h2], [.5, h2 - .3], [.32, h2 - .45], [.36, -.3]], [DK, br, m, m], 12); ball(g, x, h2 + .06, z, .42, .08, .42, DK, 9); } });
    r.p('B', [-.55, 5.9, .55], { k: 'bob', a: .3, f: 1.3, u: .6 }, 'smk', g => { for (const [x, y, z, q] of [[0, .1, 0, .45], [.3, .6, -.2, .5], [-.1, 1.1, -.4, .38]]) ball(g, x, y, z, q, q * .85, q, H(0xf2eefb), 9); });
    r.p('B', [0, 2.7, 0], { k: 'spin', x: 'x', f: 0 }, 'none', g => ball(g, 0, 0, 0, .1, .1, .1, m, 5));
    for (const s of [-1, 1]) for (const z of [1.25, -1.6]) r.p('R', [s * 1.95, 1.05, z], { k: 'spin', x: 'x', f: 1.3, u: 1 }, 'whl', g => { rot(g, 0, 0, 0, 0, 0, 1.5708, q => { q.torus(.92, .2, m, 20, 7); q.torus(.72, .08, br, 18, 5); q.at(0, -.14, 0, v => v.cyl(.3, .3, .28, br, 10)); }); for (let i = 0; i < 6; i++) { const a = i * 1.047; tube(g, [[0, 0, 0, .09], [0, Math.sin(a) * .85, Math.cos(a) * .85, .09]], c, 5, 2); } });
    r.p('B', [0, 1.25, 2.2], 'none', 'plw', g => { for (let i = -3; i < 4; i++) tube(g, [[i * .16, .35, -.1, .12], [i * .42, -.65, .75 - Math.abs(i) * .16, .12]], br, 6, 3); box(g, 0, .38, -.1, 1.5, .22, .3, m, .06); });
    r.head('B', 0, 3.35, 2.15, 1.05, { tl: -.12 });
  }, (r, h) => { const c = H(0x6a7492), br = H(0xe0a84a), m = H(0x4d5670);
    r.p(h, [0, 0, 0], 'none', 'bulH', g => { box(g, 0, .05, 0, 1.9, 1.7, 1.6, c, .4); rot(g, 0, -.3, .85, 1.45, 0, 0, q => q.tf(k => k.scale(1.3, 1, .9), v => v.lathe([[0, .62], [.6, .6], [.72, .45], [.78, -.3]], [br, br, m], 14))); for (const s of [-1, 1]) { ball(g, s * .5, -.25, 1.46, .15, .12, .08, DK, 7); ball(g, s * .52, .32, .78, .3, .26, .14, DK, 10); box(g, s * .52, .66, .82, .75, .2, .3, br, .06, 0, 0, s * .4); horn(g, [[s * .75, .55, -.1, .32], [s * 1.5, .6, 0, .3], [s * 2.05, 1.15, .3, .2], [s * 1.95, 1.85, .55, .02]], m, br, 10); ball(g, s * .98, -.05, .1, .2, .2, .2, br, 8); } ring(g, 0, -.72, 1.5, .26, .07, br, 1.4, 0, 0, 14); });
    r.p(h, [0, 0, 0], 'none', 'bulE', g => { for (const s of [-1, 1]) ball(g, s * .52, .3, .92, .17, .15, .07, [1, .62, .2], 8); }, { gl: 1, sh: 0, cast: false });
    r.crown(h, 0, .86, -.15, .85); });
  /* 21 千眼孔雀王：尾屏一開整個螢幕都是眼睛 */
  add('千眼孔雀王', '孔雀', ['fan', 'spiral'], 'blue', r => {
    const c = H(0x2f7fd0), t = H(0x2fae8f), g0 = H(0xffd45e), n = H(0x2b3f9a); r.set({ atk: 'cast', walk: 'step', die: 'side', c, w: [0, 2.1, .1], ws: .7 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.1, -.2, 1.35, 1.3, 1.7, c, 20); ball(g, 0, 2.4, .6, 1.05, 1.15, 1.0, lt(c, .12), 16); for (let k = 0; k < 3; k++) for (let i = -2; i < 3; i++) leaf(g, [i * .36, 2.85 - k * .45, 1.2 + k * .16 - Math.abs(i) * .14], [i * .2, -1, .35], .24, .55, k % 2 ? t : g0, .35); });
    r.p('B', [0, 1.9, -1.2], { k: 'puff', a: .045 }, 'fan', g => { for (let L = 0; L < 2; L++) { const N = L ? 9 : 13; for (let i = 0; i < N; i++) { const a = (i - (N - 1) / 2) * (L ? .27 : .225), l = L ? 2.7 : 4.0, d = [Math.sin(a), Math.cos(a), -.28 + L * .12], q = [d[0] * l, d[1] * l, d[2] * l + L * .3]; tube(g, [[0, 0, L * .3, .09], [q[0] * .5, q[1] * .5, q[2] * .5 + .1, .06], [...q, .05]], L ? g0 : t, 5, 3); rot(g, q[0], q[1], q[2], -.25, 0, -a, k => { k.ball(.52, .72, .12, L ? H(0x39c0a0) : t, 10); k.at(0, .1, .08, v => v.ball(.36, .42, .1, g0, 9)); k.at(0, .1, .15, v => v.ball(.24, .28, .08, n, 8)); k.at(0, .16, .21, v => v.ball(.1, .11, .05, H(0x8ff0ff), 6)); }); } } });
    const k = r.p('B', [0, 3.0, .8], { k: 'seg', a: .06, f: 1.8, u: .12 }, 'nk', g => tube(g, [[0, -.3, -.1, .72], [0, .7, .3, .42], [0, 1.5, .2, .36], [0, 1.9, .3, .36]], c, 11)); r.head(k, 0, 2.15, .5, .72, { tl: -.1 });
    for (const s of [-1, 1]) { r.p('B', [s * 1.15, 2.4, .1], { k: 'wing', s, a: .08 }, 'wg' + s, g => { for (let i = 0; i < 4; i++) leaf(g, [s * .1, .1 - i * .15, -i * .2], [s * (.55 - i * .08), -.4 + i * .1, -.8], .34, 1.7, i % 2 ? g0 : n, .3); }); r.p('R', [s * .6, 1.1, .1], { k: 'leg', a: .5, ph: s > 0 ? 0 : 3.14 }, 'lg', g => { tube(g, [[0, .1, 0, .2], [0, -.9, .05, .12]], g0, 7, 3); for (const x of [-.5, 0, .5]) tube(g, [[0, -.9, .05, .11], [x * .8, -1.02, .6, .04]], g0, 5, 2); }); }
  }, (r, h) => { const c = H(0x3f8fe0), g0 = H(0xffd45e);
    r.p(h, [0, 0, 0], 'none', 'peaH', g => { g.ball(1.05, 1.0, 1.05, c, 16); aim(g, [0, -.1, .85], [0, -.25, 1], q => q.lathe([[0, .95], [.2, .5], [.36, 0]], [dk(g0, .25), g0], 9)); for (const s of [-1, 1]) { ball(g, s * .55, .1, .68, .42, .34, .24, W, 12); eye(g, s * .56, .14, .82, .25); brow(g, s, .55, .54, .8, .6, H(0x2b3f9a), .5); } for (let i = -2; i < 3; i++) { const e = [i * .42, 2.1 - Math.abs(i) * .18, -.35]; tube(g, [[i * .1, .8, -.1, .06], [e[0], e[1], e[2], .05]], g0, 5, 2); ball(g, e[0], e[1], e[2], .2, .24, .12, H(0x2fae8f), 8); } });
    r.face(h, [[-.56, .14, .82, .25], [.56, .14, .82, .25]], { lid: c }); r.crown(h, 0, .85, 0, .75); });

  /* 22 千年雪松王：整棵樹自己走過來 */
  add('千年雪松王', '松', ['spiral', 'rain'], 'dirt', r => {
    const b = H(0x8f5d42), d = H(0x6b4230), g0 = H(0x3f9a72), g1 = H(0x58b888); r.set({ atk: 'shake', walk: 'step', die: 'side', dx: 2.9, c: b, w: [0, 1.6, 0], ws: .75 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { lathe(g, 0, 0, 0, [[0, 3.9], [1.2, 3.8], [1.35, 2.4], [1.55, 1.1], [2.0, .3], [2.3, .05]], (u, v) => Math.sin(u * 56) > .5 ? d : b, 24); ball(g, 0, 1.35, 1.2, .55, .5, .7, lt(b, .1), 10); });
    r.p('B', [0, 1.5, 1.28], 'none', 'fce', g => { for (const s of [-1, 1]) { ball(g, s * .62, .62, .1, .42, .38, .2, DK, 11); eye(g, s * .62, .62, .15, .34, H(0x5a2a10), H(0xfff0a8)); box(g, s * .62, 1.08, .2, .95, .32, .4, d, .1, -.2, 0, s * .42); } box(g, 0, -.72, .42, 1.5, .5, .2, DK, .16); for (let i = -2; i < 3; i++) cone(g, [i * .28, -.5, .5], [0, -1, .1], .12, .3, CR, 4); for (let i = -4; i < 5; i++) leaf(g, [i * .24, -.85, .35 - Math.abs(i) * .03], [i * .12, -1, .4], .22, .9 - Math.abs(i) * .1, H(0x7fc46a), .4); });
    r.face(r.parts.length - 1, [[-.62, .62, .15, .34], [.62, .62, .15, .34]], { lid: b });
    let p = 'B', y = 3.4; [[2.35, 1.5], [1.9, 1.35], [1.45, 1.2], [.95, 1.15]].forEach(([R0, h2], i) => { p = r.p(p, [0, y, 0], { k: 'seg', a: .025, f: 1.6, ph: i * .5 }, 'tr' + i, g => { lathe(g, 0, 0, 0, [[.1, h2 + .35], [R0 * .5, h2 * .55], [R0 * .92, .12], [R0, -.12], [0, -.02]], [i % 2 ? g1 : g0, i % 2 ? g1 : g0, dk(g0, .15), dk(g0, .45)], 14); const N = 12 - i * 2; for (let k = 0; k < N; k++) { const a = k / N * 6.283 + i; cone(g, [Math.sin(a) * R0 * .86, .08, Math.cos(a) * R0 * .86], [Math.sin(a), -.35, Math.cos(a)], .36, .75, i % 2 ? g1 : g0, 5); if (k % 2) ball(g, Math.sin(a) * R0 * .62, h2 * .42, Math.cos(a) * R0 * .62, .5 - i * .06, .2, .45 - i * .06, SNOW, 8); else ball(g, Math.sin(a) * R0 * .98, -.22, Math.cos(a) * R0 * .98, .17, .19, .17, [RED, GOLD, H(0x7fd0ff)][k / 2 % 3 | 0], 7); } }); y = .86 - i * .04; });
    r.crown(p, 0, 1.32, 0, .8);
    for (const s of [-1, 1]) { r.p('B', [s * 1.3, 2.1, .4], { k: 'arm', s, a: 1.1, ph: s }, 'ar' + s, g => { tube(g, [[0, 0, 0, .36], [s * 1.2, .1, .5, .28], [s * 1.9, -.6, 1.1, .26]], b, 8); for (const [x, y2, z] of [[.55, -.5, .3], [.2, -.75, .6], [-.3, -.6, .6]]) tube(g, [[s * 1.9, -.6, 1.1, .16], [s * (1.9 + x), -.6 + y2, 1.1 + z, .04]], d, 6, 4); for (let k = 0; k < 4; k++) cone(g, [s * 1.2, .25, .5], [s * (k - 1.2) * .5, 1, k * .3 - .3], .2, .7, g1, 5); }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5; r.p('R', [Math.sin(a) * 1.5, .5, Math.cos(a) * 1.5], { k: 'bug', s: Math.sin(a) > 0 ? 1 : -1, ph: i * 2.1 }, 'rt', g => tube(g, [[0, .2, -.2, .42], [0, .15, .6, .32], [.15, -.4, 1.2, .1]], d, 7, 6), { rot: [0, a, 0] }); }
  }, null);

  /* 23 飛毯冰魟王：貼著雪飛的一大片 */
  add('飛毯冰魟王', '魟', ['sweep', 'charge'], 'blue', r => {
    const c = H(0x3a5fb0), b = H(0xdfeaff), a = H(0x7fe8ff); r.set({ atk: 'charge', walk: 'fly', die: 'drop', low: .3, fl: 1.5, hit: 'soft', c, w: [0, 1.0, 0], ws: .95 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 1.0, -.1, 1.75, .72, 2.4, c, 22); ball(g, 0, .72, .1, 1.6, .5, 2.2, b, 16); for (const [x, z, q] of [[-.7, -.2, .3], [.7, -.2, .3], [0, -.9, .34], [-.5, -1.4, .22], [.5, -1.4, .22], [0, .4, .22]]) ball(g, x, 1.66 - Math.abs(x) * .16 - Math.abs(z) * .09, z, q, .1, q, a, 8); });
    for (const s of [-1, 1]) { const w = r.p('B', [s * 1.25, 1.0, 0], { k: 'wing', s, a: .22, f: 2.2 }, 'w1' + s, g => sheet(g, [[0, .15, 2.0], [s * .8, .2, 1.75], [s * 1.6, .1, 1.1]], [[0, .15, -2.0], [s * .8, .2, -1.6], [s * 1.6, .1, -.9]], (u, v) => v < .08 ? a : v > .93 ? b : Math.sin(v * 21) * Math.sin(u * 9) > .5 ? a : c, 8, 10, .3)); r.p(w, [s * 1.6, .1, 0], { k: 'wing', s, a: .4, f: 2.2, ph: -.9 }, 'w2' + s, g => sheet(g, [[0, 0, 1.1], [s * .8, .1, .5], [s * 1.55, .25, -.55]], [[0, 0, -.9], [s * .8, .1, -.95], [s * 1.55, .25, -.6]], (u, v) => v < .12 ? a : v > .88 ? b : c, 8, 6, .1)); }
    r.p('B', [0, 1.0, 2.1], { k: 'head', tl: -.18, a: .5, ph: 0, ry: 0 }, 'fce', g => { ball(g, 0, .1, -.1, 1.45, .62, .75, c, 16); for (const s of [-1, 1]) { eye(g, s * .85, .38, .32, .32, H(0x10224a), H(0xfff2a0)); brow(g, s, .85, .82, .35, .75, H(0x24407f), .5); horn(g, [[s * 1.15, .05, .3, .32], [s * 1.35, -.05, 1.0, .28], [s * 1.05, .1, 1.6, .06]], c, a, 8, 8); } g.tube(smooth([[-.7, -.22, .55, .05], [0, -.32, .72, .08], [.7, -.22, .55, .05]], 8), DK, 5); });
    r.face(r.parts.length - 1, [[-.85, .38, .32, .32], [.85, .38, .32, .32]], { lid: c }); r.parts[r.parts.length - 1].crown = [0, .6, -.45, .85, -.1, 0];
    let p = 'B', z = -2.2; for (let i = 0; i < 4; i++) { p = r.p(p, [0, i ? 0 : 1.0, z], { k: 'tail', a: .16, f: 2, ph: -i * .8 }, 'tl' + i, g => { tube(g, [[0, 0, .1, .3 - i * .065], [0, .1 + i * .06, -.95, .24 - i * .065]], c, 7, 3); if (i === 3) shard(g, [0, .2, -.8], [0, .4, -1], .3, 1.2, a); else cone(g, [0, .2, -.4], [0, 1, -.5], .16, .5, a, 5); }, {}); z = -.95; }
    r.p('B', [0, 1.5, -.6], 'none', 'ice', g => { for (let i = 0; i < 5; i++) shard(g, [0, .15 - i * .06, .3 - i * .42], [0, 1, -.55], .22, 1.15 - i * .12, a); }, { gl: .4 });
  }, null);

  /* 24 長吻冰鱷王：一張長嘴佔半個身體 */
  add('長吻冰鱷王', '鱷', ['pincer', 'charge'], '', r => {
    const c = H(0x5f9a6a), d = H(0x3c6b58), b = H(0xe9e6b0); r.set({ atk: 'slam', walk: 'slide', die: 'back', top: 2.6, ra: .7, c, w: [0, 1.5, -.7], ws: .9 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 1.4, -.8, 1.85, 1.1, 2.2, c, 22); ball(g, 0, 1.1, -.6, 1.7, .85, 2.1, b, 16); ball(g, 0, 1.6, .9, 1.5, 1.0, 1.1, c, 16); for (let k = 0; k < 6; k++) for (const x of [-.75, 0, .75]) cone(g, [x, 2.35 - Math.abs(x) * .22 - Math.pow((k - 1.8) * .2, 2), 1.0 - k * .62], [x * .3, 1, -.45], .3, x ? .55 : .85, x ? d : ICE, 4); });
    r.head('B', 0, 2.05, 1.6, 1.12, { tl: -.12 });
    let p = 'B', z = -2.6; for (let i = 0; i < 4; i++) { p = r.p(p, [0, i ? 0 : 1.35, z], { k: 'tail', a: .22, f: 1.6, ph: -i * .7 }, 'tl' + i, g => { tube(g, [[0, 0, .25, .95 - i * .2], [0, 0, -.7, .76 - i * .2]], c, 10, 3); cone(g, [0, .72 - i * .15, -.2], [0, 1, -.5], .26, .7 - i * .08, ICE, 4); if (i === 3) cone(g, [0, 0, -.6], [0, .15, -1], .22, .8, c, 6); }); z = -.72; }
    for (const s of [-1, 1]) for (const f of [0, 1]) r.p('R', [s * 1.6, 1.1, f ? .7 : -1.9], { k: 'leg', a: f ? .5 : 0, ph: (s > 0) === !!f ? 0 : 3.14 }, 'lg' + s, g => { ball(g, s * .2, -.05, .1, .62, .6, .7, c, 11); tube(g, [[s * .35, -.2, .15, .42], [s * .65, -.85, .4, .36]], c, 8, 3); for (const x of [-.3, 0, .3]) horn(g, [[s * .65 + x, -.88, .6, .17], [s * .65 + x * 1.3, -.92, 1.05, .12], [s * .65 + x * 1.5, -1.0, 1.3, .02]], c, CR, 6, 5); });
  }, (r, h) => { const c = H(0x6caa78), d = H(0x3c6b58), b = H(0xe9e6b0);
    r.p(h, [0, 0, 0], 'none', 'croH', g => { ball(g, 0, .1, -.1, 1.1, .72, 1.0, c, 16); rot(g, 0, .02, 1.25, -.04, 0, 0, q => q.box(1.25, .52, 2.3, c, .24, 2)); ball(g, 0, .22, 2.25, .62, .34, .42, c, 12); for (const s of [-1, 1]) { ball(g, s * .24, .5, 2.4, .15, .12, .14, d, 8); ball(g, s * .58, .62, .15, .42, .42, .42, c, 12); eye(g, s * .62, .72, .4, .3, H(0x2a1a10), H(0xffe066)); brow(g, s, .6, 1.12, .4, .7, d, .5); for (let i = 0; i < 6; i++) cone(g, [s * .58, -.18, .6 + i * .34], [s * .25, -1, .05], .12, .42 + (i % 2) * .12, W, 4); } });
    r.p(h, [0, -.3, .25], { k: 'jaw', a: .55 }, 'croJ', g => { rot(g, 0, -.18, 1.05, .05, 0, 0, q => q.box(1.12, .34, 2.1, b, .15, 2)); box(g, 0, .0, 1.05, .8, .08, 1.7, RED, .03); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) cone(g, [s * .46, .0, .55 + i * .36], [s * .15, 1, 0], .1, .34, W, 4); });
    r.face(h, [[-.62, .72, .4, .3], [.62, .72, .4, .3]], { lid: c }); r.crown(h, 0, .78, -.35, .74); }, { hs: .9 });

  /* 25 雙頭霜狼王：兩顆頭各看各的 */
  add('雙頭霜狼王', '狼', ['cross', 'snake'], '', r => {
    const c = H(0x8b9cc4), b = H(0xf2f6ff), d = H(0x55648f); r.set({ atk: 'slam', die: 'side', c, w: [0, 2.6, -.6], ws: .85 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 2.6, -.8, 1.55, 1.35, 2.0, c, 22); ball(g, 0, 2.95, .7, 1.75, 1.5, 1.3, lt(c, .1), 18); fringe(g, 0, 3.7, .75, 1.5, 1.15, 20, 1.5, .42, b, 0, TAU2, .55); fringe(g, 0, 4.0, .7, 1.05, .85, 16, 1.2, .38, lt(b, .5), 0, TAU2, .75); for (let i = 0; i < 6; i++) leaf(g, [0, 3.75 - i * .1, -.4 - i * .4], [0, .8, -.8], .3, .85, d, .5); });
    r.head('B', -1.0, 4.15, 1.45, .92, { ry: -.3 }); r.head('B', 1.0, 4.35, 1.3, .92, { ry: .3 });
    for (const s of [-1, 1]) for (const f of [0, 1]) r.p('R', [s * 1.05, 1.9, f ? .9 : -1.9], { k: 'leg', a: f ? .9 * (s > 0 ? 1 : .4) : 0, ph: (s > 0) === !!f ? 0 : 3.14 }, 'lg', g => { tube(g, [[0, .4, 0, .62], [0, -.6, .1, .4], [0, -1.5, .05, .36]], c, 10, 6); ball(g, 0, -1.65, .22, .5, .28, .62, b, 11); for (const x of [-.24, 0, .24]) cone(g, [x, -1.7, .7], [0, -.3, 1], .1, .32, DK, 4); });
    r.p('B', [0, 3.0, -2.6], { k: 'tail', a: .35, f: 2.2 }, 'tl', g => tube(g, [[0, 0, 0, .3], [0, .5, -.7, .6], [0, 1.5, -1.0, .66], [0, 2.4, -.6, .04]], (u, v) => v > .65 ? b : c, 11));
  }, (r, h) => { const c = H(0x9aabd2), b = H(0xf2f6ff), d = H(0x55648f);
    r.p(h, [0, 0, 0], 'none', 'wolH', g => { g.ball(1.08, .98, 1.0, c, 16); ball(g, 0, -.28, .85, .55, .42, .8, b, 13); ball(g, 0, -.02, 1.6, .22, .17, .15, DK, 8); for (const s of [-1, 1]) { eye(g, s * .5, .2, .8, .24, H(0x143a66), H(0xbdf2ff)); brow(g, s, .5, .56, .84, .55, d, .5); leaf(g, [s * .58, .6, -.05], [s * .35, 1, -.05], .4, 1.15, c, .5, 0, d); leaf(g, [s * .57, .66, .1], [s * .33, 1, .02], .22, .8, PINK, .4); for (let i = 0; i < 3; i++) cone(g, [s * .85, -.1 - i * .25, .2], [s, -.35, .1], .3, .7, b, 5); cone(g, [s * .26, -.5, 1.35], [0, -1, .1], .09, .4, W, 5); } g.tube(smooth([[-.4, -.42, 1.15, .04], [0, -.35, 1.5, .05], [.4, -.42, 1.15, .04]], 6), DK, 5); });
    r.face(h, [[-.5, .2, .8, .24], [.5, .2, .8, .24]], { lid: c }); r.crown(h, 0, .85, -.05, .66); });

  /* 26 百足長蜈王：前半身立起來，一節一節都有腳 */
  add('百足長蜈王', '蜈', ['snake', 'rays'], 'flame', r => {
    const c = H(0xf0643f), d = H(0x8f2f48), y = H(0xffb84a); r.set({ atk: 'charge', walk: 'slide', die: 'side', dx: 2.6, c, w: [0, 1.2, -.3], ws: .85 });
    const seg = (g, R0, a) => { g.tf(k => k.rx(a), q => { q.ball(R0, .62, R0 * .8, c, 14); q.at(0, .1, -.1, v => v.torus(R0 * .82, .14, d, 16, 6)); }); };
    r.p('B', [0, 0, 0], 'body', 'body', g => { for (let i = 0; i < 9; i++) { const a = 2.4 + i * .52, R0 = 2.0 - (i > 6 ? (i - 6) * .4 : 0); g.at(Math.sin(a) * R0, .95 + (i > 5 ? (i - 5) * .22 : 0), -.35 + Math.cos(a) * R0, q => q.tf(k => k.ry(a + 1.57), v => { v.ball(.78, .72, .8, i % 2 ? c : lt(c, .12), 12); for (const s of [-1, 1]) horn(v, [[s * .6, -.1, 0, .16], [s * 1.15, .1, .1, .14], [s * 1.4, -.75, .15, .02]], y, d, 6, 5); })); } });
    let p = r.p('B', [0, 1.6, -.5], { k: 'seg', a: .05, f: 1.7, ph: 0, u: .04 }, 's0', g => seg(g, 1.1, -.2)); const st = [[0, .75, -.1], [0, .8, .0], [0, .8, .12], [0, .75, .3]]; st.forEach((q, i) => { p = r.p(p, q, { k: 'seg', a: .05, f: 1.7, ph: (i + 1) * .5, u: .05 }, 'sg' + i, g => { seg(g, 1.12 - i * .04, i * .08); for (const s of [-1, 1]) horn(g, [[s * .9, 0, .1, .2], [s * 1.7, .35, .35, .17], [s * 2.15 - s * i * .1, -.35, .75, .02]], y, d, 7, 8); }); });
    r.head(p, 0, .85, .45, 1.0, { tl: -.15 });
    r.p('B', [-1.5, 1.6, -2.2], { k: 'tail', a: .3, f: 3 }, 'tl', g => { ball(g, 0, 0, 0, .55, .5, .6, d, 10); for (const s of [-1, 1]) horn(g, [[s * .2, .1, -.3, .2], [s * .7, .8, -.9, .14], [s * .5, 1.7, -1.2, .02]], y, RED, 7, 8); });
  }, (r, h) => { const c = H(0xff7a52), d = H(0x8f2f48), y = H(0xffb84a);
    r.p(h, [0, 0, 0], 'none', 'cenH', g => { g.ball(1.2, .85, 1.0, c, 16); ball(g, 0, .35, -.1, 1.0, .6, .8, d, 14); for (const s of [-1, 1]) { eye(g, s * .56, .22, .74, .32, H(0x3a1010), H(0xfff0a0)); brow(g, s, .56, .68, .72, .66, d, .5); tube(g, [[s * .35, .75, .3, .1], [s * .9, 1.7, .7, .08], [s * 1.8, 1.9, .9, .03]], y, 6, 10); horn(g, [[s * .6, -.35, .7, .28], [s * 1.0, -.7, 1.15, .22], [s * .35, -.9, 1.55, .02]], d, y, 8, 9); } });
    r.face(h, [[-.56, .22, .74, .32], [.56, .22, .74, .32]], { lid: c }); r.crown(h, 0, .82, -.15, .78); });

  /* 27 霜蜂女王：四片翅膀、一根大針、蜂窩護肩 */
  add('霜蜂女王', '蜂', ['spiral', 'fan'], 'gold', r => {
    const y = H(0xffc93f), k = H(0x4a3550), w = H(0xe6f6ff); r.set({ atk: 'cast', walk: 'fly', die: 'drop', low: .6, fl: .8, c: y, w: [0, 1.8, 0], ws: .75 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { ball(g, 0, 3.35, .1, 1.15, 1.05, 1.05, y, 18); fringe(g, 0, 3.9, .1, .95, .9, 16, .9, .34, W, 0, TAU2, .8); rot(g, 0, 1.75, .1, .2, 0, 0, q => q.lathe([[0, 1.35], [.8, 1.15], [1.35, .6], [1.5, 0], [1.3, -.65], [.85, -1.15], [.3, -1.5], [0, -1.55]], [k, y, k, y, k, y, k], 18)); });
    r.p('B', [0, .35, -.15], { k: 'tail', a: .12, f: 3, u: -.6 }, 'stg', g => { horn(g, [[0, .15, 0, .32], [0, -.35, .15, .2], [0, -.95, .6, .01]], IRONL, W, 8, 8); });
    for (const s of [-1, 1]) { r.p('B', [s * .7, 4.0, -.5], { k: 'wing', s, a: .3, f: 24 }, 'wu' + s, g => { sheet(g, [[0, .1, 0], [s * 1.2, 1.3, -.1], [s * 2.7, 1.7, -.2], [s * 3.3, 1.0, -.2]], [[0, -.1, 0], [s * 1.1, -.1, -.1], [s * 2.4, .1, -.2], [s * 3.3, 1.0, -.2]], (u, v) => v < .1 || Math.abs(Math.sin(u * 9 + v * 4)) < .12 ? H(0x8fc4e8) : w, 12, 6, 0); }); r.p('B', [s * .7, 3.5, -.6], { k: 'wing', s, a: .3, f: 24, ph: 1.2 }, 'wd' + s, g => sheet(g, [[0, .1, 0], [s * 1.0, .3, -.1], [s * 2.3, 0, -.2]], [[0, -.2, 0], [s * .9, -.9, -.1], [s * 2.3, 0, -.2]], (u, v) => v > .88 ? H(0x8fc4e8) : w, 8, 5, 0));
      r.p('B', [s * 1.05, 3.75, .1], 'none', 'pd' + s, g => rot(g, s * .1, .1, 0, 0, 0, -s * .6, q => { q.lathe([[0, .42], [.55, .32], [.78, 0]], [H(0xffe08a), H(0xf0a02e)], 6); q.at(0, .36, 0, v => v.lathe([[0, .16], [.28, .1], [.34, 0]], k, 6)); }));
      r.p('B', [s * .95, 3.0, .6], { k: 'arm', s, a: 1.0, ph: s }, 'ar' + s, g => { tube(g, [[0, 0, 0, .2], [s * .7, -.3, .3, .17], [s * .75, -.9, .9, .15]], k, 7, 7); ball(g, s * .75, -.95, .95, .22, .22, .22, y, 7); }); }
    r.p('B', [1.7, 2.1, 1.55], { k: 'arm', s: 1, a: .7 }, 'spr', g => { tube(g, [[0, -1.6, .3, .09], [0, 2.6, -.5, .09]], H(0xf0a02e), 7, 2); shard(g, [0, 2.5, -.48], [0, 1, -.19], .36, 1.3, ICE, 5); });
    r.head('B', 0, 4.65, .45, 1.0);
  }, (r, h) => { const y = H(0xffd45e), k = H(0x4a3550);
    r.p(h, [0, 0, 0], 'none', 'beeH', g => { g.ball(1.08, .98, .95, y, 16); ball(g, 0, -.35, .6, .6, .4, .42, k, 12); for (const s of [-1, 1]) { rot(g, s * .72, .18, .48, 0, s * .35, s * .2, q => q.ball(.42, .58, .4, k, 13)); ball(g, s * .74, .4, .8, .13, .16, .08, W, 7); ball(g, s * .88, .08, .78, .07, .08, .05, H(0xb9a0ff), 6); tube(g, [[s * .3, .8, .2, .08], [s * .6, 1.5, .55, .06], [s * 1.0, 1.75, 1.0, .06]], k, 5, 8); ball(g, s * 1.0, 1.75, 1.0, .19, .19, .19, y, 8); } });
    r.face(h, [[-.72, .18, .5, .46], [.72, .18, .5, .46]], { lid: y, a: .5, sh: .06 }); r.crown(h, 0, .82, -.05, .85); });

  /* 28 古鐘怪王：一口會咬人的大銅鐘 */
  add('古鐘怪王', '鐘', ['rings', 'jump'], 'gold', r => {
    const c = H(0xc79a4a), d = H(0x8a6a3a), g0 = H(0x5fae9a); r.set({ atk: 'puff', walk: 'hop', die: 'drop', low: .3, hit: 'hard', fl: .55, c, w: [0, 2.6, 0], ws: .85 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { lathe(g, 0, .35, 0, [[0, 4.45], [.75, 4.35], [1.3, 3.8], [1.5, 2.9], [1.62, 1.9], [1.85, 1.0], [2.35, .25], [2.5, 0], [2.2, -.05], [1.6, .9], [0, 1.2]], [c, c, c, c, c, lt(c, .15), d, d, DK, DK], 24); ring(g, 0, 3.2, 0, 1.55, .13, d); ring(g, 0, 1.55, 0, 1.86, .13, d); for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) { const a = i * 1.571 + .785 + (k % 3 - 1) * .2, y = 2.55 + (k / 3 | 0) * .26; ball(g, Math.sin(a) * 1.6, y, Math.cos(a) * 1.6, .1, .1, .1, H(0xffe08a), 5); } for (let i = 0; i < 7; i++) { const a = i * .9 + .3; ball(g, Math.sin(a) * 1.95, 1.0 + (i % 3) * .14, Math.cos(a) * 1.95, .4, .16, .16, g0, 7); } });
    r.p('B', [0, 4.75, 0], 'none', 'top', g => { g.tf(k => k.rx(1.5708), q => q.torus(.55, .2, d, 16, 8)); for (const s of [-1, 1]) horn(g, [[s * .5, .1, 0, .28], [s * 1.2, .35, 0, .24], [s * 1.75, .95, .1, .16], [s * 1.6, 1.5, .2, .02]], d, H(0xffe08a), 9); });
    r.p('B', [0, 2.5, 1.35], 'none', 'fce', g => { for (const s of [-1, 1]) { ball(g, s * .68, .25, .1, .5, .42, .22, DK, 12); eye(g, s * .68, .25, .16, .36, H(0x6a1a10), H(0xffd45e)); box(g, s * .68, .74, .3, .95, .24, .36, d, .08, -.2, 0, s * .42); } box(g, 0, -.65, .35, 2.0, .62, .25, DK, .2); for (let i = -3; i < 4; i++) { cone(g, [i * .27, -.4, .45], [0, -1, .08], .14, .36, CR, 4); cone(g, [i * .27 + .13, -.95, .5], [0, 1, .08], .12, .28, CR, 4); } });
    r.face(r.parts.length - 1, [[-.68, .25, .16, .36], [.68, .25, .16, .36]], { lid: d }); r.crown(r.p('B', [0, 5.25, 0], 'none', null), 0, 0, 0, .8);
    r.p('B', [0, 1.6, .3], { k: 'tail', a: .2, f: 2.4, u: .5 }, 'ton', g => { tube(g, [[0, 0, 0, .14], [0, -1.0, .2, .14]], d, 6, 2); ball(g, 0, -1.25, .25, .55, .55, .55, RED, 12); });
    for (const s of [-1, 1]) { const i = r.p('B', [s * 1.75, 3.0, .3], { k: 'arm', s, a: .8, ph: s }, 'ch', g => { for (let k = 0; k < 4; k++) rot(g, 0, -.2 - k * .42, k * .12, 0, k % 2 * 1.57, 0, q => q.tf(e => e.rx(1.57), v => v.torus(.24, .08, IRONL, 10, 5))); ball(g, 0, -2.15, .5, .62, .62, .62, IRON, 12); for (let k = 0; k < 8; k++) { const a = k * .785, e = k % 2 ? .6 : -.4; cone(g, [Math.sin(a) * .5, -2.15 + e * .5, .5 + Math.cos(a) * .5], [Math.sin(a), e, Math.cos(a)], .16, .4, IRONL, 4); } }, { rot: [0, 0, s * .35] }); void i; }
  }, null);

  /* 29 獨角巨甲王：油亮的殼、向上翻的大叉角 */
  add('獨角巨甲王', '甲蟲', ['charge', 'jump'], 'rock', r => {
    const c = H(0x7a3f8f), d = H(0x3a2550), h2 = H(0xf0a030); r.set({ atk: 'slam', walk: 'slide', die: 'back', top: 3, ra: .8, c, w: [0, 2.0, -.6], ws: .9 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { for (const s of [-1, 1]) rot(g, s * .5, 1.75, -.85, 0, -s * .04, 0, q => q.ball(1.75, 1.6, 2.15, (u, v) => v > .6 ? d : v < .42 && Math.abs(u - .5) < .04 ? h2 : c, 22)); ball(g, 0, 1.85, 1.1, 1.75, 1.25, 1.05, d, 18); box(g, 0, 3.12, -1.0, .14, .3, 3.2, h2, .05); for (const s of [-1, 1]) for (const [z, q] of [[-.2, .34], [-1.1, .4], [-1.9, .28]]) ball(g, s * 1.25, 2.95 - Math.abs(z + .8) * .16, z, q, .16, q, h2, 9); });
    for (const s of [-1, 1]) r.p('B', [s * .5, 2.6, 1.0], { k: 'swing', s: -s, a: .1 }, 'sh' + s, g => horn(g, [[s * .7, .1, .1, .3], [s * 1.2, .6, .4, .22], [s * 1.25, 1.2, .9, .02]], d, h2, 8, 8));
    r.head('B', 0, 1.95, 2.0, 1.08, { tl: -.42 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) r.p('R', [s * 1.5, 1.4, 1.0 - i * 1.15], { k: 'bug', s, ph: i * 2 + (s > 0 ? 3.1 : 0), a: i ? 0 : .3 }, 'lg' + s, g => { tube(g, [[0, 0, 0, .34], [s * .9, .35, 0, .32], [s * 1.35, -.6, 0, .22], [s * 1.75, -1.3, .1, .14]], d, 8, 9); cone(g, [s * 1.05, .3, 0], [s, .4, 0], .14, .4, h2, 4); for (const z of [-.2, .2]) cone(g, [s * 1.75, -1.25, .1], [s * .7, -.1, z * 3], .1, .4, h2, 4); }, { rot: [0, s * (i * .55 - .5), 0] });
  }, (r, h) => { const d = H(0x4a3066), h2 = H(0xf0a030);
    r.p(h, [0, 0, 0], 'none', 'betH', g => { g.ball(1.1, .8, .95, d, 16); horn(g, [[0, .42, .55, .42], [0, .95, 1.35, .34], [0, 2.1, 1.75, .27], [0, 3.0, 1.45, .22]], d, h2, 11, 14); for (const s of [-1, 1]) { horn(g, [[0, 2.7, 1.6, .22], [s * .6, 3.4, 1.4, .2], [s * 1.25, 3.7, .9, .02]], h2, h2, 8, 8); eye(g, s * .68, .2, .66, .3, H(0x3a1010), H(0xffb0d0)); brow(g, s, .68, .62, .66, .62, h2, .5); tube(g, [[s * .4, -.3, .8, .12], [s * .8, -.6, 1.2, .08], [s * 1.2, -.35, 1.4, .1]], h2, 6, 6); } });
    r.face(h, [[-.68, .2, .66, .3], [.68, .2, .66, .3]], { lid: d }); r.crown(h, 0, .95, -.95, 1.0, .1); });

  /* 30 幽光水母王：發光的傘、一整圈觸手 */
  add('幽光水母王', '水母', ['rain', 'spiral'], 'bolt', r => {
    const c = H(0x8f7bf0), p = H(0xffa6e0), l = H(0xbdf4ff); r.set({ atk: 'puff', walk: 'fly', die: 'flat', hit: 'soft', fl: .9, c, w: [0, 3.4, 0], ws: .8 });
    r.p('B', [0, 2.6, 0], { k: 'puff', a: .05 }, 'bellx', g => { lathe(g, 0, 0, 0, [[2.35, .12], [2.45, -.1], [2.2, -.35], [1.2, -.1], [0, 0]], [p, l, H(0x6a55c8), H(0x6a55c8)], 24); for (let i = 0; i < 18; i++) { const a = i * .349; ball(g, Math.sin(a) * 2.35, -.12, Math.cos(a) * 2.35, .34, .32, .34, i % 2 ? p : l, 7); } }, { gl: .3 });
    r.p('B', [0, 0, 0], 'body', 'body', g => { g.at(0, 2.6, 0, q => q.grid(26, 10, (u, v) => { const a = u * TAU2, b = v * 1.62, s = Math.sin(b), k = 1 + .03 * Math.sin(a * 9) * v; return [Math.sin(a) * s * 2.4 * k, Math.cos(b) * 2.35, Math.cos(a) * s * 2.4 * k, Math.sin(a) * s, Math.cos(b), Math.cos(a) * s]; }, (u, v) => { const q2 = Math.sin(u * TAU2 * 9); return v < .22 ? l : q2 > .82 ? l : mixC(c, p, v * .7); })); for (const [a, y, q] of [[.5, .5, .3], [-.6, .75, .24], [2.4, .6, .3], [-2.2, .5, .26], [1.6, .8, .2], [-1.4, .9, .22]]) ball(g, Math.sin(a) * Math.sin(y) * 2.4, 2.6 + Math.cos(y) * 2.3, Math.cos(a) * Math.sin(y) * 2.35, q, q * .7, q, l, 8); }, { gl: .22 });
    r.p('B', [0, 3.1, 1.9], 'none', 'fce', g => { for (const s of [-1, 1]) { eye(g, s * .72, .2, .22, .42, H(0x2a1a60), W); brow(g, s, .72, .82, .12, .7, H(0x5a45b0), .5); ball(g, s * 1.15, -.25, .15, .24, .15, .1, H(0xff8fd0), 7); } g.tube(smooth([[-.32, -.28, .5, .05], [0, -.16, .52, .06], [.32, -.28, .5, .05]], 6), H(0x2a1a60), 5); }); r.face(r.parts.length - 1, [[-.72, .2, .22, .42], [.72, .2, .22, .42]], { lid: c });
    r.crown(r.p('B', [0, 4.85, 0], 'none', null), 0, 0, 0, 1.0);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; const j = r.p('B', [Math.sin(a) * .7, 2.4, Math.cos(a) * .7], { k: 'seg', a: .12, f: 1.7, ph: i * 1.3 }, 'arm', g => { for (let k = 0; k < 5; k++) ball(g, (k % 2 ? .16 : -.16), -.25 - k * .42, k * .06, .4 - k * .045, .34, .36 - k * .04, k % 2 ? p : lt(p, .4), 9); }, { gl: .25, rot: [0, a, 0] }); void j; }
    for (let i = 0; i < 10; i++) { const a = i * .628 + .314; const j = r.p('B', [Math.sin(a) * 2.0, 2.45, Math.cos(a) * 2.0], { k: 'seg', a: .14, f: 2, ph: i * .9 }, 'tn', g => tube(g, [[0, 0, 0, .13], [0, -.7, .12, .11], [0, -1.4, -.05, .09]], l, 6, 5), { gl: .45, rot: [0, a, 0] }); r.p(j, [0, -1.4, -.05], { k: 'seg', a: .22, f: 2, ph: i * .9 + 1 }, 'tn2', g => { tube(g, [[0, 0, 0, .09], [0, -.6, .1, .08], [0, -1.2, .3, .05]], l, 6, 5); ball(g, 0, -1.25, .32, .15, .15, .15, p, 7); }, { gl: .55 }); }
  }, null);
  /* ---- 出場資料 ---- */
  const N0 = () => BOOK.length, campOff = c => 12 * c + 2.5 * c * (c - 1), PRE2 = ['霜火', '極光', '暗星', '赤潮', '翠影', '紫雷', '琥珀', '蒼月', '虹晶', '深淵', '流金', '白夜'];
  const pickOf = (n) => { if (n < N0()) return { i: n, key: 'b' + n }; const rn = seeded(n * 7919 + 13); for (let k = 0; k < 6; k++) rn(); const A = BOOK.map((b, i) => i).filter(i => BOOK[i].hd), k = n - N0(), i = (k * (N0() % 3 ? 3 : 7) + 2 + Math.floor(k / N0()) * 5) % N0(), swap = !!BOOK[i].hd; let j = i; while (swap && j === i) j = A[Math.floor(rn() * A.length)]; /* 身體照順序輪，不會連續兩隻一樣 */ return { i, j, hue: .9 + rn() * 4.4, sat: .9 + rn() * .4, back: Math.floor(rn() * BACKS.length), pre: PRE2[Math.floor(rn() * PRE2.length)], atk: Math.floor(rn() * 12), key: 'x' + n }; };
  const bossInfo = (i, camp = 0) => { const n = Math.floor(i.stageN / 5) + campOff(camp), q = pickOf(n), b = BOOK[q.i], K = Object.keys(MOVES); i.bk = q; i.id = 'book'; i.name = q.pre ? q.pre + (q.j !== q.i ? BOOK[q.j].hn + '首' + b.hn + '王' : b.n) : b.n; i.mvs = q.pre ? [K[q.atk], b.mv[0]] : b.mv; i.fx = b.fx; i.size = Math.min(1.4, i.size) * (b.sz || 1); return i; };
  const build = (q) => { const b = BOOK[q.i], h = q.j === undefined ? b : BOOK[q.j], r = new Rig(h.hd); if (q.j !== undefined && q.j !== q.i) r.hs = (b.hs || 1) / (h.hs || 1); b.f(r); if (q.pre) BACKS[q.back](r); if (q.hue) { for (const k in r.geos) hue(r.geos[k], q.hue, q.sat); const tw = c => { const g = { c: c.slice() }; hue(g, q.hue, q.sat); return g.c; }; r.o.c = tw(r.o.c); for (const p of r.parts) if (p.face) for (const f of p.face) { if (f.lid) f.lid = tw(f.lid); if (f.gl) f.gl = tw(f.gl); } } return r; };

  /* 傷口貼在身體表面：從外面往身體中心打線，打到哪裡就貼哪裡，什麼體型都對得準 */
  const WD = [[0, .75, 1], [.95, .45, .7], [-.95, .45, .7], [.45, 1, .3], [-.5, 1, .1], [1, .25, .05], [-1, .25, .05], [.15, 1, -.5], [.75, .8, -.4], [-.75, .8, -.4]];
  const wounds = (r) => { const o = [], c = r.o.w, T = []; for (const p of r.parts) if (p.par === 'B' && p.an.k === 'body' && r.geos[p.key]) T.push([r.geos[p.key], p.pos, p.sc]); for (const d of WD) { const l = Math.hypot(...d), D = d.map(v => -v / l), O = c.map((v, i) => v - D[i] * 9); let best = 1e9, nn = null; for (const [g, m, sc] of T) for (let i = 0; i < g.i.length; i += 3) { const V = [0, 1, 2].map(k => { const e = g.i[i + k] * 3; return [g.p[e] * sc + m[0], g.p[e + 1] * sc + m[1], g.p[e + 2] * sc + m[2]]; }), a = V[1].map((v, k) => v - V[0][k]), b = V[2].map((v, k) => v - V[0][k]), h = [D[1] * b[2] - D[2] * b[1], D[2] * b[0] - D[0] * b[2], D[0] * b[1] - D[1] * b[0]], det = a[0] * h[0] + a[1] * h[1] + a[2] * h[2]; if (Math.abs(det) < 1e-7) continue; const s = O.map((v, k) => v - V[0][k]), u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < 0 || u > 1) continue; const q = [s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]], v = (D[0] * q[0] + D[1] * q[1] + D[2] * q[2]) / det; if (v < 0 || u + v > 1) continue; const t = (b[0] * q[0] + b[1] * q[1] + b[2] * q[2]) / det; if (t > 0 && t < best) { best = t; const e = g.i[i] * 3; nn = [g.n[e], g.n[e + 1], g.n[e + 2]]; } } if (nn) o.push([O[0] + D[0] * best, O[1] + D[1] * best, O[2] + D[2] * best, Math.atan2(nn[0], nn[2]), Math.acos(clampB(nn[1], -1, 1))]); } return o; };

  /* 模型用到才捏，前兩隻巨獸的時候就先一塊一塊捏好；用完的丟掉，不佔手機記憶體 */
  const cache = new Map();
  const drop = (G, e) => { for (const m of Object.values(e.M)) { G.gl.deleteBuffer(m.vb); G.gl.deleteBuffer(m.eb); const i = G.meshes.indexOf(m); if (i >= 0) G.meshes.splice(i, 1); } };
  const get = (G, q, now) => { let e = cache.get(q.key); if (e && e.G !== G) { cache.delete(q.key); e = null; } if (!e) { const r = build(q); e = { G, r, M: {}, left: Object.keys(r.geos), wd: null }; cache.set(q.key, e); if (cache.size > 3) { const k = cache.keys().next().value, o = cache.get(k); cache.delete(k); if (o.G === G) drop(G, o); } if (!now) return e; } while (e.left.length) { const k = e.left.shift(), p = e.r.parts.find(v => v.key === k); e.M[k] = G.mesh(e.r.geos[k], { cast: !(p && p.cast === false) }); if (!now) return e; } if (!e.wd) { e.wd = wounds(e.r); e.r.parts.forEach((p, i) => { p.i = i; if (typeof p.par === 'number') e.r.parts[p.par].kids.push(p); }); e.r.geos = null; } return e; };

  /* ---- 動作：每種零件怎麼動 ---- */
  const AN = {
    body() { }, none() { },
    head(X, a, S) { X.move(0, -S.crouch * .25 - S.slam * .2, S.slam * .35).ry(a.ry + Math.sin(S.t * .7 + a.ph) * .16 * (1 - S.q) + S.lean * .3).rx(a.tl + Math.sin(S.t * 1.3 + a.ph) * .05 + S.crouch * .3 - S.up * .4 * a.a + S.slam * .32 + S.pu * .1 + S.fall * .25).rz(Math.sin(S.t * .9 + a.ph) * .04); },
    leg(X, a, S) { const w = S.en ? Math.sin(S.wk + (a.ph || 0)) * .5 : S.fall ? Math.sin(S.t * 26 + (a.ph || 0)) * .3 * S.fall : 0; X.rx(w - S.up * (a.a || 0) + S.slam * (a.a || 0) * .2).scale(1 + S.crouch * .06, 1 - S.crouch * .1, 1 + S.crouch * .06); },
    bug(X, a, S) { const w = S.en ? Math.sin(S.wk * 1.6 + (a.ph || 0)) : S.fall ? Math.sin(S.t * 30 + (a.ph || 0)) * S.fall : Math.sin(S.t * 1.4 + (a.ph || 0)) * .08; X.ry(w * .28).rz(a.s * (Math.max(0, Math.cos(S.wk * 1.6 + (a.ph || 0))) * (S.en ? .22 : 0) - S.crouch * .08 + S.up * (a.a || 0) + S.fall * .35)); },
    arm(X, a, S) { X.rx((S.en ? Math.sin(S.wk + (a.ph || 0)) * .35 : Math.sin(S.t * 1.5 + (a.ph || 0)) * .06) - S.up * a.a + S.slam * a.a * .35 + S.fall * .5).rz((a.s || 0) * (S.up * .22 + Math.sin(S.t * 1.8) * .03)); },
    swing(X, a, S) { X.ry(-(a.s || 1) * (S.up * a.a - S.slam * a.a * .9)).rz((a.s || 1) * (Math.sin(S.t * 1.7 + (a.ph || 0)) * .05 + S.up * .25)); },
    wing(X, a, S) { const f = a.f || 2.4, v = S.en ? Math.sin(S.t * 11) * .5 : Math.sin(S.t * f + (a.ph || 0)) * (a.a || .14); X.rz(a.s * (v + S.up * .55 - S.slam * .75 - S.fall * .5)).ry(-a.s * (S.crouch * .2 - S.slam * .25)); },
    tail(X, a, S) { X.ry(Math.sin(S.t * (a.f || 1.7) + (a.ph || 0)) * (a.a || .2) * (1 + S.pu)).rx(-(a.u || 0) * S.up + Math.sin(S.t * 1.1 + (a.ph || 0)) * .04 + S.slam * (a.u || 0) * .6); },
    seg(X, a, S) { const k = (a.a || .1) * (1 + S.up * 1.2 + S.pu); X.rz(Math.sin(S.t * (a.f || 2) - (a.ph || 0)) * k).rx(Math.cos(S.t * (a.f || 2) * .8 - (a.ph || 0)) * k * .7 - S.up * (a.u || 0)); },
    jaw(X, a, S) { X.rx(Math.max(0, Math.sin(S.t * 1.1)) * .05 + S.up * (a.a || .5) + S.pu * .15 + S.fall * .4); },
    spin(X, a, S) { const v = S.t * (a.f || 1) + S.upT * (a.u || 0) * 6; a.x === 'x' ? X.rx(v) : a.x === 'z' ? X.rz(v) : X.ry(v); },
    bob(X, a, S) { X.move(0, Math.sin(S.t * (a.f || 1.6) + (a.ph || 0)) * (a.a || .12) + S.up * (a.u || 0) - S.fall * (a.d || 0), 0); },
    ear(X, a, S) { const q = Math.max(0, Math.sin(S.t * .9 + (a.ph || 0)) - .93) * 5; X.rz(a.s * (q * .3 - S.up * .1 + S.crouch * .25)).rx(-S.crouch * .4 + S.up * .15 + Math.sin(S.t * 1.7 + (a.ph || 0)) * .04 - S.slam * .5); },
    puff(X, a, S) { const k = 1 + (a.a || .1) * (Math.max(0, Math.sin(S.t * 2.2)) * .5 + S.up * 1.6); X.scale(k); },
  };
  /* 出手時整隻的動作 */
  const POSE = {
    slam(X, S) { X.move(0, 0, -2).rx(-(S.up * .28 - S.slam * .07) * S.ra - S.rc).move(0, 0, 2); },
    hop(X, S) { X.move(0, S.up * 1.7, S.up * .3).rx(-S.up * .1 - S.rc); },
    charge(X, S) { X.move(0, 0, -S.up * .9 + S.slam * 1.1).rx(S.up * .06 + S.slam * .1 - S.rc); },
    spin(X, S) { X.ry(S.upT * TAU2).move(0, S.up * .25, 0).rx(-S.rc); },
    cast(X, S) { X.move(0, S.up * .55, 0).rx(-S.up * .1 + S.slam * .08 - S.rc); },
    puff(X, S) { const k = 1 + S.up * .13 - S.slam * .07; X.scale(k, k, k).rx(-S.rc); },
    sweep(X, S) { X.ry(-S.up * .5 + S.slam * .6).rx(-S.rc); },
    dig(X, S) { X.move(0, -S.up * 2.6, 0).rx(-S.up * .5 - S.rc); },
    shake(X, S) { X.move(Math.sin(S.t * 55) * (S.crouch + S.up) * .08, S.up * .15, 0).rx(-S.up * .08 - S.rc); },
  };
  let fxM = null; const fxMesh = (G) => { if (fxM && fxM.G === G) return fxM; const mk = f => { const g = new Geo(); f(g); return G.mesh(g, { cast: false }); }; fxM = { G }; fxM.spike = mk(g => { for (const [x, z, h, r, t] of [[0, 0, 1.7, .3, .05], [.35, .1, 1.1, .22, -.35], [-.32, .12, 1.2, .2, .35], [.05, -.32, 1, .2, .1]]) g.at(x, -.1, z, q => q.tf(k => k.rz(t), v => v.lathe([[0, h], [r * .7, h * .55], [r, 0]], [W, [.8, .8, .85]], 5))); });
    fxM.rock = mk(g => { for (const [x, z, h, r] of [[0, 0, .75, .42], [.5, .15, .45, .26], [-.45, .2, .5, .28], [.1, -.45, .4, .25], [-.1, .5, .35, .22]]) rot(g, x, h * .5, z, x * 2, z * 3, x, q => q.box(r * 1.6, h * 1.2, r * 1.5, W, .1, 1)); });
    fxM.flame = mk(g => { for (const [x, z, h, r] of [[0, 0, 1.9, .42], [.38, .1, 1.2, .28], [-.36, .1, 1.3, .27], [0, -.35, 1.1, .25]]) g.at(x, 0, z, q => q.lathe([[0, h], [r * .5, h * .6], [r, h * .22], [r * .6, 0]], [[1, .95, .6], W, [.9, .55, .5]], 7)); });
    fxM.bolt = mk(g => { let p = [0, 7, 0]; for (const n of [[.5, 5.2, .1], [-.3, 4.6, 0], [.35, 2.8, .1], [-.2, 2.2, 0], [0, 0, 0]]) { g.tube([[...p, .1], [...n, .1]], W, 5); p = n; } }); return fxM; };
  const FXC = { rock: ['rock', .62, .58, .68, 0], dirt: ['rock', .72, .5, .36, 0], flame: ['flame', 1, .5, .2, .9], blue: ['flame', .35, .75, 1, .9], bolt: ['bolt', 1, .9, .4, 1], purple: ['spike', .72, .42, .95, .45], green: ['spike', .42, .85, .5, .35], pink: ['spike', 1, .55, .78, .35], gold: ['spike', 1, .8, .32, .4] };

  function drawBoss(V) {
    const S = V.sim, b = S.b, G = V.g, M = V.M, X = V.x, t = V.t, s = b.size, ice = b.sh > 0, fl = b.flash > 0 ? b.flash * .28 : 0, e = get(G, b.info.bk, true), r = e.r, o = r.o, B0 = MAP.beast, R1 = Math.random;
    if (t - V.boneT < 2.4) { const a = t - V.boneT, y = Math.max(.35, 3.5 + 6 * a - 14 * a * a); X.reset().move(0, y, B0[1] + .5).ry(.5).rx(Math.min(a, 1) * 6.28).scale(1.15 * (a > 1.9 ? Math.max(.01, 1 - (a - 1.9) * 2) : 1)); G.draw(M.bone, X); }
    const fx = FXC[b.info.fx]; if (fx) { const m = fxMesh(G)[fx[0]]; for (const h of S.hazards) if (h.done && h.fx) { const a = (h.t - h.T) / .55, up = a < .15 ? a / .15 : a > .55 ? Math.max(.02, 1 - (a - .55) / .45) : 1; X.reset().move(h.x, 0, h.z).ry(h.x * 3 + h.z); fx[0] === 'bolt' ? X.scale(a < .5 ? 1 : .01) : X.scale(h.r * 1.05, up * 1.1, h.r * 1.05); G.draw(m, X, fx[1], fx[2], fx[3], fx[4]); } }
    const dead = b.st === 'dead', dt = b.t; if (dead && dt > 1.45) return;
    const fall = dead ? clampB((dt - .16) / .42, 0, 1) : 0, fk = fall * fall, bnc = dead && dt > .58 ? Math.exp(-(dt - .58) * 7) * Math.abs(Math.sin((dt - .58) * 13)) : 0, gone = dead ? clampB((dt - 1) / .42, 0, 1) : 0;
    if (dead && dt > .56 && V.thud !== b) { V.thud = b; V.cam.shake = Math.max(V.cam.shake, 1); V.burst(B0[0], .3, b.z + .6, 34, () => { const a = R1() * 6.28, v = 3 + R1() * 6; return { vx: Math.cos(a) * v, vy: 1 + R1() * 3, vz: Math.sin(a) * v * .8, k: 10, s: .9 + R1() * 1.1, c: [.97, .98, 1], a: .85, life: .7 + R1() * .4, grow: 1.4 }; }); }
    const en = b.st === 'enter', wk = en ? b.t * 6.6 : 0, tl = b.tl || 1.35, ak = b.atk > 0 && !dead ? clampB((tl + .35 - b.atk) / tl, 0, 1.3) : 0;
    const crouch = ak ? sm(0, .28, ak) * (1 - sm(.36, .6, ak)) : 0, up = ak ? sm(.34, .7, ak) * (1 - sm(.9, 1, ak)) : 0, slam = ak > .9 ? sm(.92, 1, ak) * (1 - sm(1.03, 1.28, ak)) : 0, pu = b.punch, soft = o.hit === 'soft' ? 2 : o.hit === 'hard' ? .3 : 1;
    const A = { t, en, wk, crouch, up, slam, pu, fall, q: Math.min(1, ak * 3), upT: ak ? sm(.36, 1, ak) : 0, lean: b.lean, rc: V.knock * .07 + (dead ? Math.sin(clampB(dt / .2, 0, 1) * 3.14) * .12 : 0) };
    if (ice) { const k = b.sh / b.shM; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * .7, y = 1.1 + (i % 3) * 1.35 + Math.sin(t * 2 + i) * .15; X.reset().move(B0[0] + Math.sin(a) * 3.05 * s, y * s, B0[1] + Math.cos(a) * 3.4 * s).ry(a).rz(i).scale((i + 1) / 12 <= k + .08 ? 1.5 : .01); G.draw(M.ibrick, X, 1, 1, 1, .25); } }
    const br = Math.sin(t * 1.8) * .018, cr = ice ? .74 : 1, cg = ice ? 1.04 : 1, cb = ice ? 1.34 : 1, fly = o.fl > 0, crumble = o.die === 'crumble';
    const hop = en ? (o.walk === 'hop' ? Math.abs(Math.sin(wk * .8)) * 1.5 : o.walk === 'slide' || fly ? 0 : Math.abs(Math.sin(wk)) * .4) : bnc * .5, y0 = fly ? (o.fl + Math.sin(t * 1.6) * .16) * (1 - fk) : 0;
    X.reset().move(B0[0] + Math.sin(t * 60) * pu * .05 * (o.hit === 'hard' ? 2 : 1), hop + y0 - gone * 1.2, b.z - V.knock * .45).scale(s * (1 - gone * .75));
    if (fk) { if (o.die === 'side') X.move((o.dx || 2.5) * fk, (o.dy || .35) * fk, 0).rz(fk * 1.42); else if (o.die === 'back') X.move(0, (o.top || 3.6) * fk + Math.sin(fall * 3.14) * 1.2, 0).rz(fk * 3.0).rx(.1 * fk); else if (o.die === 'flat') X.scale(1 + fk * .3 + bnc * .15, 1 - fk * .72 + bnc * .3, 1 + fk * .3); else if (o.die === 'drop') X.move(0, -(o.low || 0) * fk + bnc * .6, 0).rz(fk * .5).rx(-fk * .35); }
    X.ry(b.lean * .1 + (en ? Math.sin(wk * (o.walk === 'slide' ? .7 : 1)) * (o.walk === 'slide' ? .2 : .06) : 0)); if (fly && en) X.rx(.18); A.ra = o.ra === undefined ? 1 : o.ra; (POSE[o.atk] || POSE.slam)(X, A);
    const draw = (p) => {
      X.push().move(p.pos[0], p.pos[1], p.pos[2]);
      if (crumble && fall && typeof p.par !== 'number') { const q = dt - .16, g2 = Math.min(1, q * 1.7); if (!p.i) X.move(0, -.35 * g2, 0).rx(.14 * g2).rz(.1 * g2); else { const sd = p.pos[0] > .3 ? 1 : p.pos[0] < -.3 ? -1 : p.i % 2 ? 1 : -1, a = p.i * 2.4, v = 1.15 + (p.i * 7 % 5) * .25, y = Math.max(.7 - p.pos[1], 3.4 * q - 13 * q * q); X.move(sd * v * g2 + (Math.abs(p.pos[0]) < 1 ? sd * 1.3 * g2 : 0), y, (.7 + Math.cos(a) * .9) * g2).rz(-sd * g2 * 1.4).rx(Math.sin(a) * g2); } }
      if (o.hit === 'hard' && pu) X.move(p.pos[0] * pu * .05, pu * .05, 0);
      if (p.rot) X.ry(p.rot[1]).rx(p.rot[0]).rz(p.rot[2]); AN[p.an.k](X, p.an, A); if (p.sc !== 1) X.scale(p.sc);
      const m = e.M[p.key]; if (m) { const g3 = Math.max(fl, ice ? .22 : 0, p.gl ? p.gl * (.82 + .18 * Math.sin(t * 2.6 + p.i)) : 0); G.draw(m, X, cr, cg, cb, g3); }
      if (p.face) for (const f of p.face) { const bl = (t + p.i * .13) % 3.7, shut = dead || pu > .55 ? 1 : bl < .14 ? Math.sin(bl / .14 * 3.14) : f.sh === undefined ? .3 : f.sh, l = f.lid || o.c; for (const q of f.E) { const sd = q[4] === undefined ? Math.sign(q[0]) : q[4]; X.push().move(q[0], q[1], q[2]); if (f.gl && !dead) { X.push().move(0, 0, q[3] * .5).scale(q[3] * .62, q[3] * .68, q[3] * .5); G.draw(M.glowE, X, f.gl[0], f.gl[1], f.gl[2], 1); X.pop(); } X.rz(sd * f.a).rx(-.95 + shut * 1.35).move(0, 0, -q[3] * .12).scale(q[3] * 1.17); G.draw(M.lid, X, l[0] * .82 * cr, l[1] * .82 * cg, l[2] * .82 * cb, fl); X.pop(); } }
      if (p.crown) { const c = p.crown; X.push().move(c[0], c[1], c[2]).rx(c[4]).rz(c[5]).scale(c[3]); G.draw(M.crown, X, 1, 1, 1, .15); X.pop(); }
      for (const k of p.kids) draw(k); X.pop();
    };
    for (const p of r.parts) if (p.par === 'R') draw(p);
    const sq = (pu * .06 + crouch * .1 + slam * .09 - up * .03) * soft; X.push().move(0, -crouch * .16 - slam * .12, 0).scale(1 + pu * .05 * soft + sq * .5, 1 - sq + br, 1 + pu * .03 + sq * .3);
    for (const p of r.parts) if (p.par === 'B') draw(p);
    if (!crumble || !fall) { const lost = 1 - b.hp / b.max; e.wd.forEach((w, i) => { const k = clampB(lost * 11 - i, 0, 1) * o.ws; if (k <= 0) return; X.push().move(w[0], w[1], w[2]).ry(w[3]).rx(w[4]).scale(.8 * k * (.85 + (i % 3) * .14), 1, .92 * k); G.draw(M.wound, X, 1, 1, 1, fl); X.pop(); }); } X.pop();
    if (b.mad && b.st === 'on' && R1() < .35) V.part({ x: B0[0] + (R1() - .5) * 4 * s, y: 2 + R1() * 2.5, z: B0[1] + (R1() - .3) * 4, vy: 2.5 + R1() * 2, k: 10, s: .3 + R1() * .3, c: R1() < .5 ? [1, .3, .15] : [1, .6, .2], a: .8, life: .6 });
    const au = o.au || b.info.bk.i >= 40 && o.c; if (au && !dead) { G.dec(B0[0], .04, b.z, 7.6 * s, 7.6 * s, 0, 0, au[0], au[1], au[2], .3 + .1 * Math.sin(t * 3), t * .2, .3); if (R1() < .3) { const a = R1() * 6.28; V.part({ x: B0[0] + Math.sin(a) * 2.9 * s, y: .6 + R1() * 2.6, z: b.z + Math.cos(a) * 2.6 * s, vy: 1.4 + R1() * 1.6, k: 14, s: .28 + R1() * .3, c: lt(au, .2), add: .35, life: .8, rot: R1() * 6 }); } }
  }

  /* ---- 接到遊戲上 ---- */
  const attack = (S) => { const b = S.b, c = MAP.beast, P = S.p, inF = P.z < MAP.gateZ - 1, f = S.fighters.length ? S.fighters[Math.floor(Math.random() * S.fighters.length)] : null, x = inF ? P.x : f ? f.x : 0, z = Math.min(-8.9, inF ? P.z : f ? f.z : -12), L = [], key = b.info.mvs[b.half ? 1 : 0], ice = !FXC[b.info.fx]; const q = { x, z, a: clampB(Math.atan2(x - c[0], z - c[1]), -1.25, 1.25), r0: 3.35 * b.size, pr: Math.hypot(x - c[0], z - c[1]), r: Math.random(), dif: clampB(S.s.stage / 40, 0, 1), add: (X, Z, r, d = 0) => { if (Z > -8.2 || Z < -23 || Math.abs(X) > 9.4) return; L.push({ x: X, z: Z, r, t: 0, T: b.tl + d, ice, fx: !ice }); }, pol(a, R, r, d) { this.add(c[0] + Math.sin(a) * R, c[1] + Math.cos(a) * R, r, d); } }; MOVES[key].f(q); b.mvk = key; return L; };
  const hook = () => {
    if (typeof Sim !== 'undefined' && !Sim.prototype.bookIn) { const P = Sim.prototype, sp = P.spawnBeast, sb = P.stepBeast; P.bookIn = 1;
      P.spawnBeast = function (now) { const ev = this.ev; this.ev = (e, d) => { if ((e === 'beastIn' || e === 'beastNow') && d.boss) { d.stageN = this.s.stage; bossInfo(d, this.s.camp); this.b.size = d.size; this.b.name = d.name; } ev(e, d); }; try { sp.call(this, now); } finally { this.ev = ev; } };
      P.stepBeast = function (dt) { if (!this.b.info.bk) return sb.call(this, dt); const ev = this.ev; this.ev = (e, d) => { if (e === 'warn') this.hazards = this.hazards.filter(h => h.t > 0).concat(attack(this)); ev(e, d); }; try { sb.call(this, dt); } finally { this.ev = ev; } }; }
    if (typeof View !== 'undefined' && !View.prototype.bookIn) { const P = View.prototype, db = P.drawBeast; P.bookIn = 1;
      P.drawBeast = function (vis) { const b = this.sim.b, st = this.sim.s.stage; if (b.info.bk) return drawBoss(this); if (st % 5 >= 2 && b.st === 'on') get(this.g, pickOf(Math.floor(st / 5) + campOff(this.sim.s.camp || 0)), false); return db.call(this, vis); }; }
  };
  const BACKS = [
    r => r.p('B', [0, 0, 0], 'none', 'xbk', g => { for (let i = 0; i < 7; i++) shard(g, [(i % 2 ? .5 : -.5) * (i > 1 ? 1 : .4), r.o.w[1] + 1.2, .4 - i * .35], [(i % 2 ? .5 : -.5), 1, -.3], .3, 1.6 - i * .1, ICE); }, { gl: .4 }),
    r => { for (const s of [-1, 1]) r.p('B', [s * .9, r.o.w[1] + 1, -.6], { k: 'wing', s, a: .12 }, 'xw' + s, g => { for (let i = 0; i < 6; i++) leaf(g, [s * i * .25, i * .1, -i * .08], [s * (1 - i * .08), .35 + i * .16, -.35], .3, 2.6 - i * .22, H(0x7fd0ff), .2); }); },
    r => r.p('B', [0, r.o.w[1], -.4], { k: 'spin', f: .7, u: .4 }, 'xor', g => { for (let i = 0; i < 8; i++) { const a = i * .785; shard(g, [Math.sin(a) * 3.1, Math.sin(i * 2) * .4, Math.cos(a) * 3.1], [Math.sin(a) * .3, 1, Math.cos(a) * .3], .24, .8, GOLD); } }, { gl: .5 }),
    r => { for (const s of [-1, 0, 1]) r.p('B', [s * .5, r.o.w[1] + .4, -1.8], { k: 'tail', a: .22, ph: s, f: 2.1 }, 'xt', g => tube(g, [[0, 0, 0, .42], [0, 1.1, -1.1, .55], [0, 2.4, -1.2, .5], [0, 3.4, -.6, .05]], (u, v) => v > .72 ? SNOW : H(0xe88a5c), 10), { rot: [0, 0, -s * .5] }); },
  ];
  hook();
  return { BOOK, MOVES, pickOf, campOff, bossInfo, get, build, cache, attack };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BB;
