'use strict';
/* 白天夜晚和天氣。只改光的顏色（不多花力氣），飄的東西每幀算位置、不留狀態；畫面慢下來會自己減量。
   DAY=一天幾秒，SLOT=天氣多久換一次，SKY.on=false 整個關掉 */
const SKY = {
  on: true, DAY: 600, SLOT: 90, q: 1, slow: 0,
  /* [時刻, 日光, 環境光, 天光, 霧的顏色, 霧混多少, 夜晚程度] */
  TOD: [[0, [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], 0, .3], [.42, [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], 0, .3], [.54, [1.14, .84, .66], [1, .87, .94], [1.05, .88, .88], [1, .66, .52], .4, .65], [.64, [.60, .74, 1.12], [.74, .80, 1.06], [.76, .88, 1.12], [.17, .23, .47], .7, 1], [.86, [.60, .74, 1.12], [.74, .80, 1.06], [.76, .88, 1.12], [.17, .23, .47], .7, 1], [.94, [1.04, .82, .72], [.94, .86, 1], [1, .88, .94], [1, .78, .72], .38, .6], [1, [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], 0, .3]],
  /* n=顆數 v=[橫飄, 落速] s=大小 fog=霧加多少 sun=日光剩多少 */
  WX: {
    snow: { n: 95, v: [.5, 1.5], s: [.1, .08], c: [[1, 1, 1]], fog: .08, sun: .96 }, blizz: { n: 120, v: [7, 3.4], s: [.11, .09], c: [[1, 1, 1]], fog: .3, sun: .9, long: 3 }, fog: { n: 24, v: [.4, .5], s: [.08, .06], c: [[1, 1, 1]], fog: .35, sun: .92, bank: 1 }, clear: { n: 0, v: [0, 0], s: [0, 0], c: [[1, 1, 1]], fog: 0, sun: 1.02 },
    ash: { n: 75, v: [.9, .8], s: [.1, .09], c: [[.36, .32, .38], [.55, .5, .55], [1, .5, .15]], fog: .14, sun: .95, up: 3 }, petal: { n: 60, v: [1.6, 1.1], s: [.2, .1], c: 'leaf', fog: 0, sun: 1, k: 12, flip: 1 }, dust: { n: 60, v: [5, .5], s: [.1, .1], c: 'gnd', fog: .2, sun: .96, long: 2.4 }, spore: { n: 60, v: [.4, -.5], s: [.13, .1], c: 'glow', fog: .04, sun: 1, add: 1, k: 10 }, storm: { n: 110, v: [3, 11], s: [.05, .03], c: [[.8, .88, 1]], fog: .2, sun: .8, tall: 9 },
  },
  theme(V) { return V.live && V.live.T; },
  hash(a, b) { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); },
  /* 現在幾點：0 到 .42 白天、.54 傍晚、.64 到 .86 晚上、.94 清晨。本來就偏暗的營地只在自己的時段裡來回 */
  hour(T, s) { const q = (s.time / this.DAY + .08) % 1, r = T.hours && T.hours.find(v => v); if (!r || T.id === 'dawn') return q; const k = .5 - .5 * Math.cos(q * 6.2832); return Math.min(.95, r[0] + (r[1] - r[0]) * k); },
  weather(T, s) { const W = T.wx || { clear: 1 }, ks = Object.keys(W), tot = ks.reduce((q, k) => q + W[k], 0); let r = this.hash(Math.floor(s.time / this.SLOT) + 3, (s.camp || 0) * 7 + (T.id || '').length) * tot; for (const k of ks) if ((r -= W[k]) <= 0) return this.WX[k] ? k : 'clear'; return 'clear'; },
  at(h) { const D = this.TOD; let i = 0; while (i < D.length - 2 && D[i + 1][0] <= h) i++; const A = D[i], B = D[i + 1], u = clamp((h - A[0]) / (B[0] - A[0]), 0, 1), k = u * u * (3 - 2 * u), m = (a, b) => a.map((v, j) => v + (b[j] - v) * k); return { sun: m(A[1], B[1]), amb: m(A[2], B[2]), sky: m(A[3], B[3]), fog: m(A[4], B[4]), fm: A[5] + (B[5] - A[5]) * k, night: A[6] + (B[6] - A[6]) * k }; },
  /* 畫面慢就少飄一點，再慢就不飄 */
  pace(dt) { this.slow += ((dt > 1 / 34 ? 1 : 0) - this.slow) * Math.min(1, dt * .4); if (this.slow > .6 && this.q > 0) { this.q = this.q > .5 ? .5 : 0; this.slow = 0; } },
  env(V) {
    const T = this.theme(V), s = V.sim.s, E = V.env; if (!T || !E || !E.sun) return null; const st = V._sky || (V._sky = { wx: {}, t: V.t }), dt = clamp(V.t - st.t, 0, .2); st.t = V.t; if (dt > 0) this.pace(dt); if (st.id !== T.id) { st.id = T.id; st.wx = {}; st.h = undefined; }
    const h = this.hour(T, s); st.h = st.h === undefined || Math.abs(h - st.h) > .02 ? h : st.h + (h - st.h) * .1; const want = this.weather(T, s), k = st.w ? 1 - Math.exp(-dt * .4) : 1; st.w = want; for (const w in this.WX) { const v = (st.wx[w] || 0) + ((w === want ? 1 : 0) - (st.wx[w] || 0)) * k; if (v > .004) st.wx[w] = v; else delete st.wx[w]; }
    const L = this.at(st.h); let sun = 1, fg = 0; for (const w in st.wx) { sun += (this.WX[w].sun - 1) * st.wx[w]; fg += this.WX[w].fog * st.wx[w]; }
    const o = { sun: E.sun, amb: E.amb, sky: E.sky, fog: E.fog, night: E.night }; E.sun = o.sun.map((v, j) => v * L.sun[j] * sun); E.amb = o.amb.map((v, j) => v * L.amb[j]); E.sky = o.sky.map((v, j) => v * L.sky[j]); E.fog = o.fog.map((v, j) => v * (1 - L.fm) + L.fm * (L.fog[j] * .72 + v * L.fog[j] * .4)); E.night = Math.max(L.night, o.night * (T.id === 'dawn' ? 1 : .5)); st.fg = fg; st.L = L; return o;
  },
  draw(V) {
    const st = V._sky, T = this.theme(V); if (!st || !T || this.q <= 0) return; const G = V.g, cm = V.cam, t = V.t, W = 20, D = 32, dim = 1 - .25 * ((st.L ? st.L.night : .3) - .3), base = Lay.y(cm.x, cm.z), leaf = hex(T.leaf || 0xffb0c0), dec = SKY.dec0;
    for (const w in st.wx) { const q = this.WX[w], k = st.wx[w], n = Math.ceil(q.n * k * this.q), P = T.PC || {}, cs = (q.c === 'leaf' ? [leaf, P.ac, P.cl] : q.c === 'glow' ? [P.gl, P.g2] : q.c === 'gnd' ? [hex(T.gnd[0]), hex(T.gnd[1])] : q.c).filter(Boolean); if (!cs.length) continue;
      for (let i = 0; i < n; i++) { const a = (i * .61803) % 1, b = (i * .7548777) % 1, e = (i * .5698403) % 1, sp = .6 + a * .8, up = q.up && i % q.up === 0 ? -1 : 1, vy = q.v[1] * sp * up, x = ((a * W * 3 + t * q.v[0] * sp - cm.x) % W + W) % W - W / 2 + cm.x + Math.sin(t * .9 + i) * .5, y = ((b * 13 - t * vy) % 13 + 13) % 13, z = ((e * D * 2 + t * .3 - cm.z) % D + D) % D - 21 + cm.z, s = (q.s[0] + b * q.s[1]) * 1.6, cc = cs[i % cs.length], hot = q.up && i % 3 === 2, fl = q.flip ? .35 + .65 * Math.abs(Math.sin(t * 2.2 + i)) : 1, Y = y + base; if (q.add) dec.call(G, x, Y, z, s * 1.7, s * 1.7, 10, 0, cc[0], cc[1], cc[2], .9 * (.55 + .45 * Math.sin(t * 2 + i)), 0, .55); else dec.call(G, x, Y, z, s * (q.long || 1), s * (q.tall || fl), q.k || 10, 0, cc[0] * dim, cc[1] * dim, cc[2] * dim, (q.tall ? .6 : .9) * Math.min(1, y / 1.2 + .2), q.flip ? t * 1.3 + i : q.long ? -.38 : 0, hot ? .5 : 0); }
      if (q.bank) for (let i = 0; i < 5; i++) { const x = ((i * 9.7 + t * .5) % 40) - 20 + cm.x, z = cm.z - 13 + ((i * 7.3) % 20), F = V.env.fog; dec.call(G, x, base + .8, z, 15, 5.5, 10, 0, F[0], F[1], F[2], .16 * k, 0, 0); } }
  },
};
/* 直接寫進貼圖清單：不查地形高度，省時間 */
SKY.dec0 = function (x, y, z, w, h, kind, par, r, g, b, a, rot = 0, d0 = 0) { if (this.decN * 16 >= this.decA.length) { const o = this.decA; this.decA = new Float32Array(o.length * 2); this.decA.set(o); } const o = this.decN++ * 16, A = this.decA; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = rot; A[o + 4] = w; A[o + 5] = h; A[o + 6] = kind; A[o + 7] = par; A[o + 8] = r; A[o + 9] = g; A[o + 10] = b; A[o + 11] = a; A[o + 12] = d0; A[o + 13] = A[o + 14] = A[o + 15] = 0; };
if (typeof View !== 'undefined') {
  const P = View.prototype, r0 = P.render, p0 = P.drawPets;
  P.render = function (w, h) { if (!SKY.on) return r0.call(this, w, h); const o = SKY.env(this), f = this.flk; if (o && SKY.q > 0) this.flk = []; try { return r0.call(this, w, h); } finally { this.flk = f; if (o) Object.assign(this.env, o); } };
  P.drawPets = function (...a) { const r = p0.apply(this, a); if (SKY.on) SKY.draw(this); return r; };
}
