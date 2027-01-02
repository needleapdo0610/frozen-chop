/* 砍到天荒地凍 — 特效畫筆（pen.js）。放在 camps.js 之後、remake.js 之前。
   遊戲原本只有「圓點貼紙」可以拿來做特效，所以每把武器看起來都一樣。這裡多一支畫筆：
   會變細會轉彎的筆觸、有深色邊的雲團、參差不齊的爆點、地上的焦痕和裂縫。
   每一筆都有三層顏色（最亮的芯、主色、深色邊），全部一次畫完，手機只多一個繪圖指令。
   規則寫在 ART.md。顏色用 PEN.pal(名字, [芯, 主色, 深邊]) 登記。 */
'use strict';
const PEN = {
  on: true, F: 14, MAXQ: 1500, fx: [], marks: [], n: 0, dimA: 0, dimC: [.3, .3, .62], t: 0, P: new Float32Array(48 * 4), nm: {}, np: 0, st: { q: 0 },
  hex: c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255],
  /* 登記一組顏色，拿到號碼；同一個名字再叫一次就是換色 */
  pal(name, c) { /* 顏色只有 16 格：一場裡換很多把武器會用完，把最久沒用的那一格讓出來 */ let i = this.nm[name]; const U = this.us || (this.us = {}), D = this.df || (this.df = {}); if (i === undefined) { if (this.np < 16) i = this.np++; else { let k, m = Infinity; for (const n in this.nm) if ((U[n] || 0) < m) { m = U[n] || 0; k = n; } i = this.nm[k]; delete this.nm[k]; } this.nm[name] = i; c = c || D[name]; } U[name] = this.uc = (this.uc || 0) + 1; if (c) { D[name] = c; c.forEach((q, k) => { const v = typeof q === 'number' ? this.hex(q) : q; this.P.set(v, (i * 3 + k) * 4); }); } return i; },
  L: [0, 1, 2, 3, 4].map(() => ({ a: new Float32Array(14 * 4 * 256), n: 0 })),
  /* 一個四邊形：p=四個角（12 個數），uv=四組 */
  /* 營地的地面有高有低，跟模型一樣要墊高 */ hold: null, y(x, z) { return this.hold !== null ? this.hold : typeof Lay !== 'undefined' && Lay.y ? Lay.y(x, z) : 0; }, B: 0, cb: 0, h1: null, gk: 1,
  quad(l, p, u, kind, seed, life, pal, a = 1, add = 0, bias = 0, x0 = 0, x1 = 0) {
    if (this.n >= this.MAXQ || a <= .004) return; this.n++; const Q = this.L[l], F = this.F, h1 = this.h1; if (l > 2) bias += this.cb; else if (!l) { a *= this.gk; if (a <= .004) { this.n--; return; } } if ((Q.n + 1) * 4 * F > Q.a.length) { const o = Q.a; Q.a = new Float32Array(o.length * 2); Q.a.set(o); }
    let o = Q.n++ * 4 * F; const A = Q.a; for (let i = 0; i < 4; i++) { A[o] = p[i * 3]; A[o + 1] = p[i * 3 + 1] + (h1 !== null ? h1 : this.y(p[i * 3], p[i * 3 + 2])); A[o + 2] = p[i * 3 + 2]; A[o + 3] = u[i * 2]; A[o + 4] = u[i * 2 + 1]; A[o + 5] = kind; A[o + 6] = seed; A[o + 7] = life; A[o + 8] = pal; A[o + 9] = a; A[o + 10] = add; A[o + 11] = bias; A[o + 12] = x0; A[o + 13] = x1; o += F; }
  },
  UV: [-1, -1, 1, -1, -1, 1, 1, 1], q: new Float32Array(12),
  /* 面向鏡頭的一張 */
  face(l, x, y, z, w, h, kind, seed, life, pal, o = {}) { const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), U = this.U, q = this.q; for (let i = 0; i < 4; i++) { const a = this.UV[i * 2] * w, b = this.UV[i * 2 + 1] * h, e = a * c - b * s, f = a * s + b * c; q[i * 3] = x + e; q[i * 3 + 1] = y + U[1] * f; q[i * 3 + 2] = z + U[2] * f; } this.h1 = this.y(x, z); this.quad(l, q, this.UV, kind, seed, life, pal, o.a ?? 1, o.add || 0, o.bias || 0, o.x0 || 0, o.x1 || 0); this.h1 = null; },
  /* 往鏡頭方向移近：畫面上的位置不變，但不會埋進王的身體裡 */ near(q, f) { const h = this.y(q[0], q[2]), E = this.E, r = [q[0] + (E[0] - q[0]) * f, 0, q[2] + (E[2] - q[2]) * f]; r[1] = q[1] + h + (E[1] - q[1] - h) * f - this.y(r[0], r[2]); return r; },
  /* 貼在地上的一張 */
  flat(l, x, z, w, h, kind, seed, life, pal, o = {}) { const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), q = this.q, y = o.y || .05; for (let i = 0; i < 4; i++) { const a = this.UV[i * 2] * w, b = this.UV[i * 2 + 1] * h; q[i * 3] = x + a * c + b * s; q[i * 3 + 1] = y; q[i * 3 + 2] = z + a * s - b * c; } this.quad(l, q, this.UV, kind, seed, life, pal, o.a ?? 1, o.add || 0, 0, o.x0 || 0, o.x1 || 0); },
  /* 一條筆觸：pts=[[x,y,z],…]，w(u)=寬度 */
  ribbon(l, pts, w, seed, life, pal, o = {}) {
    const n = pts.length; if (n < 2) return; const fk = o.flat ? 1 : 1 + ((this.far || 1) - 1) * .8, E = this.E, E0 = E[0], E1 = E[1], E2 = E[2], kind = o.kind ?? 0, fw = typeof w === 'function', flat = !!o.flat, add = o.add || 0, x0 = o.x0 || 0, x1 = o.x1 || 0, h1 = this.h1, F = this.F, Q = this.L[l];
    let a = o.a ?? 1, bias = o.bias || 0; if (a <= .004) return; if (l > 2) bias += this.cb; else if (!l) a *= this.gk; if (a <= .004) return;
    /* 直接寫進要送出去的那一排數字；前一點的左右兩個角接著用，不用算兩次，也不用丟掉一堆小陣列 */
    while ((Q.n + n) * 4 * F > Q.a.length) { const z = Q.a; Q.a = new Float32Array(z.length * 2); Q.a.set(z); } const A = Q.a; let lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0, pu = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i], c = pts[i > 0 ? i - 1 : 0], b = pts[i < n - 1 ? i + 1 : n - 1], px = p[0], py = p[1], pz = p[2], dx = b[0] - c[0], dz = b[2] - c[2]; let sx, sy, sz;
      if (flat) { sx = dz; sy = 0; sz = -dx; } else { const dy = b[1] - c[1], ex = E0 - px, ey = E1 - py, ez = E2 - pz; sx = dy * ez - dz * ey; sy = dz * ex - dx * ez; sz = dx * ey - dy * ex; }
      const m = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1, u = i / (n - 1), W = (fw ? w(u, i) : w) * fk / m;
      const Lx = Math.fround(px - sx * W), Lz = Math.fround(pz - sz * W), Rx = Math.fround(px + sx * W), Rz = Math.fround(pz + sz * W), Ly = Math.fround(py - sy * W) + (h1 !== null ? h1 : this.y(Lx, Lz)), Ry = Math.fround(py + sy * W) + (h1 !== null ? h1 : this.y(Rx, Rz));
      if (i) {
        if (this.n >= this.MAXQ) return; this.n++; let k = Q.n++ * 4 * F;
        A[k] = lx; A[k + 1] = ly; A[k + 2] = lz; A[k + 3] = pu; A[k + 4] = -1; A[k + 14] = rx; A[k + 15] = ry; A[k + 16] = rz; A[k + 17] = pu; A[k + 18] = 1; A[k + 28] = Lx; A[k + 29] = Ly; A[k + 30] = Lz; A[k + 31] = u; A[k + 32] = -1; A[k + 42] = Rx; A[k + 43] = Ry; A[k + 44] = Rz; A[k + 45] = u; A[k + 46] = 1;
        for (let j = 0; j < 4; j++, k += 14) { A[k + 5] = kind; A[k + 6] = seed; A[k + 7] = life; A[k + 8] = pal; A[k + 9] = a; A[k + 10] = add; A[k + 11] = bias; A[k + 12] = x0; A[k + 13] = x1; }
      } lx = Lx; ly = Ly; lz = Lz; rx = Rx; ry = Ry; rz = Rz; pu = u;
    }
  },

  h: (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); },
  /* 活一下下的特效：f(k, e) 每格畫一次，k=0→1 */
  add(T, f, o = {}) { if (!this.on) return; if (this.fx.length > 110) this.fx.shift(); this.fx.push({ t: -(o.d || 0), T, f, s: R() * 100, b: this.B, ...o }); },
  mark(T, f) { if (!this.on) return; if (this.marks.length > 15) this.marks.shift(); this.marks.push({ t: 0, T, f, s: R() * 100 }); },
  /* 時間感：快進、停一下、慢慢散 */ pop: k => k < .18 ? 1 - Math.pow(1 - k / .18, 3) : 1,

  /* ---------- 成品筆刷 ---------- */
  /* 之字閃電：頭粗尾尖，帶分岔 */
  zig(a, b, w, seed, life, pal, o = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || .01, n = Math.max(3, Math.min(9, Math.round(L * 1.15 + 1.5))), E = this.E; let sx = d[1] * (E[2] - a[2]) - d[2] * (E[1] - a[1]), sy = d[2] * (E[0] - a[0]) - d[0] * (E[2] - a[2]), sz = d[0] * (E[1] - a[1]) - d[1] * (E[0] - a[0]); const m = Math.hypot(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m; const P = [], arch = o.arch || 0, am = Math.min(1.05, L * (o.amp || .13));
    for (let i = 0; i <= n; i++) { const u = i / n, e = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * am * (.45 + this.h(seed, i) * .75) * Math.min(1, (1 - u) * 2.4 + .25), back = i && i < n ? (this.h(seed + 3, i) - .5) * .7 / n : 0, v = u + back; P.push([a[0] + d[0] * v + sx * e, a[1] + d[1] * v + sy * e + Math.sin(u * 3.1416) * arch, a[2] + d[2] * v + sz * e]); }
    const tp = o.taper ?? .72; this.ribbon(o.l || 3, P, u => w * (1 - tp * u) * (o.both ? Math.min(1, u * 5 + .35) : 1), seed, life, pal, { ...o, bias: o.bias ?? 1.2 }); if (o.fork) for (let k = 0; k < o.fork; k++) { const i = 1 + k * 2 + (this.h(seed, 50 + k) > .5 ? 1 : 0), p = P[Math.min(n - 1, i)], sg = this.h(seed, 60 + k) > .5 ? 1 : -1, f = L * (.2 + this.h(seed, 70 + k) * .16), q = [p[0] + sx * sg * f + d[0] / L * f * .7, p[1] + sy * sg * f + d[1] / L * f * .7, p[2] + sz * sg * f + d[2] / L * f * .7], mid = [(p[0] + q[0]) / 2 + sx * sg * f * .22, (p[1] + q[1]) / 2 + sy * sg * f * .22 + .1, (p[2] + q[2]) / 2 + sz * sg * f * .22]; this.ribbon(o.l || 3, [p, mid, q], u => w * .55 * (1 - u * .95), seed + k, life, pal, { ...o, bias: o.bias ?? 1.2 }); }
    return P;
  },
  /* 一團雲：先畫全部的深邊，再畫全部的身體，看起來是一整朵 */
  mass(L, pal, o = {}) { const w = o.edge ?? .13; for (const q of L) this.face(o.l ?? 1, q[0], q[1], q[2], q[3] + w, (q[3] + w) * (q[6] || 1), 3, q[4], q[5] || 0, pal, { a: o.a, rot: o.rot }); for (const q of L) this.face((o.l ?? 1) + 1, q[0], q[1], q[2], q[3], q[3] * (q[6] || 1), 2, q[4], q[5] || 0, q[7] ?? pal, { a: o.a, rot: o.rot, x0: q[8] || 0 }); },
  /* 爆點 */ burst(x, y, z, r, pal, o = {}) { const rot = o.rot ?? R() * 6; r *= 1 + ((this.far || 1) - 1) * .5; this.add(o.T || .2, (k, e) => { const s = r * (.45 + .55 * this.pop(k)) * (1 + k * .14); this.face(o.l || 4, x, y, z, s * (o.w || 1), s, 1, e.s, k, pal, { rot, bias: 1.6 }); }, o); },
  /* 畫面上劃一刀：兩頭尖、中間胖、微微彎 */ cut(x, y, z, len, ang, w, pal, o = {}) { const cx = Math.cos(ang), sx = Math.sin(ang), b = o.bend ?? .22; this.add(o.T || .16, (k, e) => { const U = this.U, g = Math.min(1, k / .3), a0 = k > .35 ? (k - .35) * 1.1 : 0, P = []; for (let i = 0; i <= 7; i++) { const u = lerp(a0, g, i / 7) * 2 - 1, X = u * len, Y = (1 - u * u) * len * b, r = X * cx - Y * sx, h = X * sx + Y * cx; P.push([x + r, y + U[1] * h, z + U[2] * h]); } this.ribbon(o.l || 3, P, u => w * Math.pow(Math.sin(clamp(u, .001, .999) * 3.1416), .7) * (1.15 - k * .5), e.s, Math.max(0, (k - .5) * 2), pal, { bias: o.bias ?? 1.8 }); }, o); },
  /* 槍口火光：往前噴的一把尖刺 */ flash(a, dir, r, pal, o = {}) { const S0 = R() * 99, c = Math.cos(dir), s = Math.sin(dir); this.add(o.T || .1, k => { const e = this.pop(k) * (1 - k * .5); for (let i = -2; i <= 2; i++) { const l = r * (i ? .62 + .3 * this.h(S0, i + 5) : 1.25) * e, t = i * .42 + (this.h(S0, i) - .5) * .2, x = Math.sin(t) * l, z = Math.cos(t) * l; this.ribbon(4, [a, [a[0] + (s * z + c * x) * .5, a[1] + (i % 2 ? .12 : -.02) * l, a[2] + (c * z - s * x) * .5], [a[0] + s * z + c * x, a[1] + (i % 2 ? .3 : -.05) * l, a[2] + c * z - s * x]], u => r * .3 * (u < .5 ? .5 + u : (1 - u) * 2) * (1 - k * .6), S0 + i, 0, pal, { bias: 1.8 }); } }, o); },
  /* 向外射的速度線：大動作的那一下 */ rays(x, y, z, r0, r1, n, w, pal, o = {}) { const S0 = R() * 99; this.add(o.T || .24, k => { const U = this.U, e = 1 - Math.pow(1 - k, 3); for (let i = 0; i < n; i++) { const a = (i + this.h(S0, i) * .8) * 6.2832 / n, q = lerp(r0, r1 * (.7 + .5 * this.h(S0, i + 20)), e), l = (r1 - r0) * .55 * (1 - k * .7), c = Math.cos(a), s = Math.sin(a), f = d => [x + c * d, y + U[1] * s * d, z + U[2] * s * d]; this.ribbon(3, [f(q - l), f(q)], u => w * (.15 + u) * (1 - k * .8), S0 + i, 0, pal, { bias: 1.8, kind: 8 }); } }, o); },
  /* 一道往前推的雪浪 */ wave(x, z, a, wd, h, sp, pal, o = {}) { const S0 = R() * 99, n = o.n || 9, ca = Math.cos(a), sa = Math.sin(a); this.add(o.T || .8, k => { const d = sp * k * (o.T || .8), L = [], g = Math.sin(Math.min(1, k * 1.15 + .08) * 3.1416); for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, c = 1 - u * u * .4, r = Math.max(h, wd / n * .95) * c * (.85 + .35 * this.h(S0, i)) * (.35 + .65 * g), X = u * wd, F = d - u * u * wd * .35; L.push([x + sa * F + ca * X, r * .55 + Math.abs(Math.sin(k * 14 + i * 2)) * .12, z + ca * F - sa * X, r, S0 + i, clamp((k - .6) / .4, 0, 1), .95]); } this.mass(L, pal, { l: 1, edge: .09 }); }, o); },
  /* 煙：幾團一起往外推，再從旁邊被吃掉 */ smoke(x, y, z, r, pal, o = {}) { const n = o.n || 4, S0 = R() * 99, up = o.up ?? 1, out = o.out ?? 1; this.add(o.T || .55, k => { const e = 1 - Math.pow(1 - k, 3), L = []; for (let i = 0; i < n; i++) { const a = i * 6.2832 / n + S0, q = r * (.62 + .5 * this.h(S0, i)); L.push([x + Math.cos(a) * r * e * out + (o.vx || 0) * e, y + (r * .5 * this.h(S0, i + 9) + e * up) * 1, z + Math.sin(a) * r * .5 * e * out + (o.vz || 0) * e, q * (.55 + .6 * e), S0 + i, clamp((k - .25) / .75, 0, 1)]); } this.mass(L, pal, { l: o.l ?? 1, edge: .05 + r * .05 }); }, o); },
  /* 地上一圈被推開的雪／電：邊緣是破的，不會跟紅圈搞混 */ shock(x, z, r, pal, o = {}) { const rot = R() * 6; this.add(o.T || .38, (k, e) => { const s = r * (.25 + .75 * (1 - Math.pow(1 - k, 3))); this.flat(0, x, z, s, s, 5, e.s, k, pal, { rot, y: .07 }); }, o); },
  /* 焦痕／裂縫：留在地上一陣子 */ scorch(x, z, r, pal, o = {}) { const rot = R() * 6; this.mark(o.T || 2.6, (k, e) => this.flat(0, x, z, r * Math.min(1, k * 30 + .4), r * Math.min(1, k * 30 + .4), 6, e.s, k, pal, { rot, a: k > .7 ? (1 - k) / .3 : 1, x0: o.crack || 0 })); },
  /* 地上的光（或影子） */ pool(x, z, r, pal, a, o = {}) { this.flat(0, x, z, r, r * (o.sq || 1), 4, 0, 0, pal, { a, x0: o.dark || 0, y: .04 }); },
  /* 碎片：順著飛的方向拉長 */ spray(x, y, z, n, pal, o = {}) { const S0 = R() * 99, v = o.v || 7, g = o.g ?? 13, w = o.w || .09, sz = o.s || 1; this.add(o.T || .42, (k, e) => { const t = k * (o.T || .42); for (let i = 0; i < n; i++) { const a = o.a === undefined ? this.h(S0, i) * 6.283 : o.a + (this.h(S0, i) - .5) * (o.fan || 1.2), q = v * (.45 + .8 * this.h(S0, i + 40)), vx = Math.sin(a) * q, vz = Math.cos(a) * q * .8, vy = (o.vy ?? 5) * (.3 + this.h(S0, i + 80)); const f = u => { const T = Math.max(0, u), d = (1 - Math.exp(-T * 3.2)) / 3.2; return [x + vx * d * 1.6, Math.max(.06, y + vy * T - g * T * T / 2), z + vz * d * 1.6]; }; const p1 = f(t), p0 = f(t - .045 * sz); this.ribbon(4, [p0, p1], u => w * sz * (1 - k) * (.25 + u), S0 + i, 0, pal, { kind: 8, bias: 1 }); } void e; }, o); },
  /* 一道弧形筆觸：c=圓心，r=半徑，a0→a1，tilt=幾度立起來 */
  slash(x, y, z, r, a0, a1, w, pal, o = {}) { const T = o.T || .26, tx = o.tilt || 0, ct = Math.cos(tx), st = Math.sin(tx), n = o.n || 12; this.add(T, (k, e) => { const g = Math.min(1, k / .3), h0 = lerp(a0, a1, clamp((k - .3) * 1.1, 0, .85)), h1 = lerp(a0, a1, 1 - Math.pow(1 - g, 2)), P = []; for (let i = 0; i <= n; i++) { const a = lerp(h0, h1, i / n), X = Math.sin(a) * r, Z = Math.cos(a) * r; P.push([x + X, y + Z * st, z + Z * ct]); } this.ribbon(o.l || 3, P, u => w * Math.pow(Math.sin(Math.min(1, u * .93 + .02) * 3.1416 * .62 + .02), .8) * (u > .93 ? (1 - u) / .07 : 1) * (1 - k * .4), e.s, Math.max(0, (k - .3) / .7), pal, { kind: 7, bias: 1.2, flat: o.flat }); }, o); },
};
globalThis.PEN = PEN;
PEN.pal('meat', [0xffd0c0, 0xf4574f, 0x6e1838]); PEN.pal('snow', [0xffffff, 0xdfe6ff, 0x8d95d8]); PEN.pal('char', [0x7d7799, 0x4b4568, 0x221d3d]);
const VS_INK = `
attribute vec4 a0,a1,a2; attribute vec2 a3; uniform mat4 uVP; uniform vec3 uE; uniform vec4 uPal[48];
varying vec2 vU; varying vec4 vK; varying vec2 vX; varying vec3 v0,v1,v2; varying float vAdd;
void main(){ int p=int(a2.x+.5)*3; v0=uPal[p].rgb; v1=uPal[p+1].rgb; v2=uPal[p+2].rgb; vU=vec2(a0.w,a1.x); vK=vec4(a1.y,a1.z,a1.w,a2.y); vAdd=a2.z; vX=a3;
 vec3 w=a0.xyz; gl_Position=uVP*vec4(w,1.); if(a2.w>0.){ vec4 q=uVP*vec4(w+normalize(uE-w)*a2.w,1.); gl_Position.z=q.z/q.w*gl_Position.w; } }`;
const FS_INK = `precision highp float;
varying vec2 vU; varying vec4 vK; varying vec2 vX; varying vec3 v0,v1,v2; varying float vAdd; uniform vec4 uS;
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*1.37); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
vec4 band(float d,float a,float b,float s){ vec3 c=mix(v0,v1,smoothstep(a-s,a+s,d)); c=mix(c,v2,smoothstep(b-s,b+s,d)); return vec4(c,1.-smoothstep(1.-s*1.6,1.,d)); }
void main(){ float k=vK.x,sd=vK.y*7.31,L=vK.z,al=vK.w; vec4 o=vec4(0.); vec2 p=vU;
 if(k<.5){ float n=ns(vec2(p.x*9.+sd,p.y*1.5+sd)); float d=abs(p.y)+(n-.5)*.16; if(L>.0&&ns(vec2(p.x*7.-sd,p.y*2.+sd))<L*1.25-.2) discard; o=band(d,.30*(1.-L*.9),.68-L*.1,.06); }
 else if(k<1.5){ float N=7.+floor(h(vec2(vK.y,2.))*3.),r=length(p),x=(atan(p.y,p.x)/6.28318+.5)*N,i=floor(x),f=abs(fract(x)-.5)*2.; float q=h(vec2(i+sd,3.7)); float Rr=.42+(.26+.32*q)*pow(1.-f,1.15); float d=r/Rr; float ho=smoothstep(.35,1.,L)*1.02; if(d<ho) discard; o=band(d,.46-.3*L,.76,.05); }
 else if(k<3.5){ float r=length(p),n=ns(p*1.7+sd),d=r+(n-.5)*.22; if(L>0.&&ns(p*2.6-sd)*.75+dot(p,vec2(.22,-.26))+.2<L*1.2) discard; if(k>2.5) o=vec4(v2,1.-smoothstep(.93,1.,d)); else { float l=dot(p,vec2(-.42,.78))+(n-.5)*.7+vX.x; o=vec4(mix(v2,mix(v1,v0,smoothstep(.20,.28,l)),smoothstep(-.62,-.5,l)),1.-smoothstep(.95,1.,d)); } }
 else if(k<4.5){ float r=length(p),a=max(0.,1.-r); a=a*a*(3.-2.*a); o=vec4(vX.x>.5?v2:v1,a); }
 else if(k<5.5){ float r=length(p); vec2 e=p/max(r,.01); float n=ns(e*2.6+vec2(sd+r*2.,sd)),m=ns(e*1.9+vec2(r*4.-sd,sd)); float w=.34*(1.-L)+.05,c=.70+(n-.5)*.16,d=abs(r-c)/(w*(.45+m)); if(m<L*.85) discard; o=band(d+max(0.,c-r)*.8,.34,.72,.09); }
 else if(k<6.5){ float r=length(p),a=atan(p.y,p.x)/6.28318+.5,n=ns(p*3.+sd),N=vX.x>.5?7.:9.; float x=a*N+(n-.5)*(vX.x>.5?.16:.4),i=floor(x),f=abs(fract(x)-.5)*2.,q=h(vec2(mod(i,N)+sd,9.)); float hot=max(0.,1.-L*(vX.x>.5?2.2:5.)); float Rr=vX.x>.5?.20+(.42+.38*q)*pow(1.-f,1.9):.30+(.18+.42*q)*pow(1.-f,1.7); float d=r/Rr; vec3 c=mix(v2,mix(v1,v0,hot*hot),hot*(1.-smoothstep(.45,.6,d))); o=vec4(c,(1.-smoothstep(.9,1.,d))*mix(.55,.95,hot)); }
 else if(k<7.5){ float n=ns(vec2(p.x*2.2+sd,p.y*7.)),v=p.y*.5+.5; if(n*.8+p.x*.4<L*1.25) discard; float d=v>.62?(v-.62)/.38:(.62-v)/.62; o=band(d+(n-.5)*.3,.30,.72,.07); }
 else if(k>9.){
  if(k<10.5){ float r=dot(p,p),g=exp(-r*3.6)*(1.-smoothstep(.7,1.,r)); vec3 c=mix(v2,v1,smoothstep(.02,.45,g)); c=mix(c,v0,smoothstep(.5,.95,g)*vX.x); o=vec4(c,min(1.,g*1.25)); }
  else if(k<11.5){ float u=clamp(p.x,0.,1.),w=pow(u,.75)*sqrt(max(0.,1.-u*u*u*u)),d=abs(p.y)/max(w,.02),g=exp(-d*d*2.6)*step(d,1.3); vec3 c=mix(v2,v1,smoothstep(.1,.6,g*(.35+u))); c=mix(c,v0,smoothstep(.55,1.,g)*smoothstep(.25,.8,u)*vX.x); o=vec4(c,g*smoothstep(0.,.35,u)); }
  else if(k<12.5){ float r=length(p); vec2 q=p*1.5+vec2(sd,sd*.7-L*1.6); float n=ns(q)*.55+ns(q*2.3+L)*.3+ns(q*4.9-L*2.)*.15; float e=n+.62-r*(.85+L*.25)-L*.72; float g=smoothstep(.12,.52,e),ht=clamp((e-.18)*2.1*(1.15-L*.9),0.,1.); vec3 c=mix(v2,v1,smoothstep(.05,.45,ht)); c=mix(c,v0,smoothstep(.45,.9,ht)); o=vec4(c,g*(1.-smoothstep(.75,1.,r))); }
  else if(k<13.5){ float r=length(p); vec2 q=p*1.25+vec2(sd-L*.35,sd*.6-L*.6); float n=ns(q)*.6+ns(q*2.4)*.28+ns(q*5.1)*.12,n2=ns(q+vec2(-.16,.2))*.6+ns(q*2.4+vec2(-.3,.36))*.28; float e=n+.5-r*.95-L*.62; o=vec4(mix(v2,mix(v1,v0,smoothstep(.35,.95,p.y*.35-p.x*.2+.6+(n-n2)*1.4)),clamp(.35+p.y*.45+(n-n2)*3.+.2,0.,1.)),smoothstep(.02,.4,e)*(1.-smoothstep(.7,1.,r))*.92); }
  else if(k<14.5){ float r=length(p); vec2 e=p/max(r,.01); float n=ns(e*2.2+vec2(sd,L*2.)),w=.16*(1.-L)+.03,d=abs(r-.78+(n-.5)*.14)/w,g=exp(-d*d*.9)*(.45+n); o=vec4(mix(v1,v0,g*g*(1.-L)),g*(1.-smoothstep(.92,1.,r))); }
  else if(k>15.5){ /* 光刃：最外面一圈深色邊（雪地上才跳得出來），再來一道亮邊，往裡面越來越淡，裡面有一絲一絲的光在流 */ float u=clamp(p.x,0.,1.),v=p.y*vX.x,th=pow(u,.62)*pow(max(0.,1.-pow(u,3.5)),.6)+.02,d=(.62-v)/(1.45*th); float n=ns(vec2(u*3.2-vX.y+sd,v*7.+sd))*.6+ns(vec2(u*7.-vX.y*1.7,v*15.-sd))*.4; float dt=d*th,o0=exp(-pow(max(0.,-dt)/.06,2.)),b=d<0.?o0:exp(-d*d*1.9)*(.5+.95*n),e=(d<0.?o0:exp(-pow(dt/.1,2.)))*smoothstep(.1,.5,u); float rm=exp(-pow((dt+.13)/.13,2.))*min(1.,th*2.2),A=smoothstep(0.,.22,u)*smoothstep(L*1.25-.25,L*1.25,n*.55+u*.5); vec3 c=mix(v2,v1,smoothstep(.04,.42,b+u*.1)); c=mix(c,v0,clamp(e*1.05,0.,1.)); float al2=min(1.,max(b*1.2,e)); float rA=rm*.6*(1.-e); c=mix(c,v2,clamp(rA/(al2+rA+.001),0.,1.)); o=vec4(c,min(1.,max(al2,rA))*A); }
  else { float d=abs(p.y),cr=vX.x,co=1.-smoothstep(cr*.55,cr*1.05+.02,d),ha=pow(max(0.,1.-d),2.4)*vX.y; vec3 c=mix(mix(v2,v1,smoothstep(.0,.55,ha)),v0,co); o=vec4(c,max(co,ha)); }
 }
 else { float d=abs(p.y)+max(0.,abs(p.x-.62)-.38)*2.6+(1.-p.x)*.25; o=band(d,.45,.8,.08); }
 if(uS.x>.5&&uS.x<1.5&&k<1.5){ }
 float a=o.a*al; if(a<.01) discard; gl_FragColor=vec4(o.rgb*a,a*(1.-vAdd)); }`;
PEN.VS = VS_INK; PEN.FS = FS_INK;
{
  const P = Gfx.prototype;
  /* 收集這一格要畫的，回傳連在一起的一包 */
  PEN.pack = () => { const F = PEN.F * 4; let n = 0; for (const q of PEN.L) n += q.n; if (!PEN.buf || PEN.buf.length < n * F) PEN.buf = new Float32Array(Math.max(256, n * 2) * F); let o = 0; for (const q of PEN.L) { if (q.n) PEN.buf.set(q.a.subarray(0, q.n * F), o * F); o += q.n; } return n; };
  PEN.clear = () => { for (const q of PEN.L) q.n = 0; PEN.n = 0; };
  /* 著色器和索引先做好，第一次出招才不會頓 */
  PEN.ready = G => { const gl = G.gl; if (G.pI) return true; try { G.pI = G.prog(VS_INK, FS_INK, ['a0', 'a1', 'a2', 'a3']); } catch (e) { console.warn('pen.js：這支手機畫不出筆刷特效', e); PEN.on = false; PEN.bad = 1; return false; } G.kb = gl.createBuffer(); G.kx = gl.createBuffer(); const ix = new Uint16Array(PEN.MAXQ * 6); for (let i = 0; i < PEN.MAXQ; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.kx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);  return true; };
  PEN.paint = G => {
    const n = PEN.pack(); PEN.st.q = n; if (!n) return; const gl = G.gl, F = PEN.F * 4; if (!PEN.ready(G)) return;
    const u = G.pI.u; if (G.vx) G.vx.bindVertexArrayOES(null); gl.useProgram(G.pI.p); G.attrs(4); gl.uniformMatrix4fv(u.uVP, false, G.VP); gl.uniform3fv(u.uE, G.eye); gl.uniform4fv(u.uPal, PEN.P); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.kb); gl.bufferData(gl.ARRAY_BUFFER, PEN.buf.subarray(0, n * F), gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.vertexAttribPointer(i, i < 3 ? 4 : 2, gl.FLOAT, false, PEN.F * 4, i * 16); G.inst.vertexAttribDivisorANGLE(i, 0); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.kx); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); G.stats.calls++;
  };
  /* 開柔光（Bloom）時，畫面先畫在另一張上：筆刷要在合成之前畫上去，才會被王和樹擋住 */ { const be = P.bloomEnd; if (be) P.bloomEnd = function (...a) { if (this.bloomOn && this._sfbo && this.cap === undefined && PEN.mainV) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this._sfbo.f); PEN.paint(this); PEN.did = 1; } return be.apply(this, a); }; }
  const f0 = P.flush; P.flush = function (w, h, tex) {
    const E = this.env, k = PEN.mainV ? PEN.dimA : 0; let sv = null; if (k > .01 && E) { sv = [E.sun, E.amb, E.sky, E.fog]; const c = PEN.dimC, m = (q, s) => q.map((v, i) => v * (1 - k * s) + v * c[i] * k * s); E.sun = m(E.sun, .95); E.amb = m(E.amb, .5); E.sky = m(E.sky, .6); E.fog = m(E.fog, .8); }
    try { f0.call(this, w, h, tex); } finally { if (sv) [E.sun, E.amb, E.sky, E.fog] = sv; } if (this.cap === undefined && PEN.mainV && !PEN.did) PEN.paint(this); PEN.did = 0; PEN.clear();
  };
}
if (typeof View !== 'undefined') {
  const V = View.prototype, rn = V.render, up = V.update;
  V.render = function (...a) { PEN.mainV = this; PEN.far = clamp(this.far || 1, 1, 1.8); const z0 = this.zoom; this.zoom = z0 * (1 - (PEN.pz || 0)); const G = this.g; PEN.E = G.eye; PEN.U = G.U; try { return rn.apply(this, a); } finally { PEN.mainV = null; PEN.clear(); this.zoom = z0; } };
  V.update = function (dt, ...a) { const r = up.call(this, dt, ...a); PEN.t += dt; for (const L of [PEN.fx, PEN.marks]) { for (const q of L) q.t += dt; } if (PEN.fx.length) PEN.fx = PEN.fx.filter(q => q.t < q.T); if (PEN.marks.length) PEN.marks = PEN.marks.filter(q => q.t < q.T); const w = (PEN.dimW || 0) * (PEN.wn ? .4 : 1); PEN.dimA += (w - PEN.dimA) * Math.min(1, dt * (w > PEN.dimA ? 9 : 4)); PEN.dimW = 0; PEN.pz = lerp(PEN.pz || 0, PEN.push || 0, Math.min(1, dt * 14)); PEN.push = Math.max(0, (PEN.push || 0) - dt * .16); return r; };
  /* 在主角後面、煙火前面畫；鏡頭這時候已經放好了 */
  const top = V.drawTop; V.drawTop = function (...a) { const r = top.apply(this, a); if (PEN.on) { PEN.E = this.g.eye; PEN.U = this.g.U; /* 地上有紅圈的時候，自己的地面特效讓開，紅圈一定看得清楚 */ const S = this.sim, wn = (S.hazards || []).some(q => !q.done) || S.wld && S.wld.on && S.wld.C.some(c => c.st === 'wind'); PEN.wn = wn; PEN.gk = lerp(PEN.gk, wn ? .28 : 1, .35); for (const q of PEN.marks) q.f(q.t / q.T, q); for (const q of PEN.fx) if (q.t >= 0) { PEN.cb = q.b || 0; q.f(q.t / q.T, q); } PEN.cb = 0; } return r; };
}
