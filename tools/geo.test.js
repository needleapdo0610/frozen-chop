// 模型不能有翻面的面，也不能有兩塊不同顏色貼在同一面（畫面會一直閃，風箏破圖就是這樣）
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'); require('./bot.js'); const ev = s => (0, eval)(s), Geo = ev('Geo'), ARM = ev('ARM'), WLK = ev('WLK');
const tris = g => { const T = []; for (let i = 0; i < g.i.length; i += 3) { const P = [0, 1, 2].map(k => g.i[i + k] * 3).map(q => [g.p[q], g.p[q + 1], g.p[q + 2]]), u = P[1].map((v, k) => v - P[0][k]), v = P[2].map((q, k) => q - P[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), q = g.i[i] * 3; if (l < 1e-5) continue; T.push({ P, A: l / 2, n: n.map(k => k / l), N: [g.n[q], g.n[q + 1], g.n[q + 2]], c: [g.c[q], g.c[q + 1], g.c[q + 2]] }); } return T; };
const flip = g => tris(g).filter(t => t.n[0] * t.N[0] + t.n[1] * t.N[1] + t.n[2] * t.N[2] < -.6), mid = t => [0, 1, 2].map(k => (t.P[0][k] + t.P[1][k] + t.P[2][k]) / 3), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const inside = (p, t) => [0, 1, 2].every(k => { const a = t.P[k], b = t.P[(k + 1) % 3], e = b.map((v, i) => v - a[i]), q = p.map((v, i) => v - a[i]); return dot([e[1] * q[2] - e[2] * q[1], e[2] * q[0] - e[0] * q[2], e[0] * q[1] - e[1] * q[0]], t.n) > 1e-6; });
const fight = L => { const T = L.flatMap(tris).filter(t => t.A > .015); let n = 0; for (const a of T) for (const b of T) if (a !== b && dot(a.n, b.n) > .9998 && Math.abs(dot(a.n, a.P[0]) - dot(a.n, b.P[0])) < .003 && Math.max(...a.c.map((v, k) => Math.abs(v - b.c[k]))) > .1 && inside(mid(a), b)) n++; return n; };
test('擠出來的多邊形：順時針、逆時針、凹的都朝外', () => {
  const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]], star = Array.from({ length: 10 }, (_, i) => { const a = i * .62832, r = i % 2 ? .45 : 1; return [Math.sin(-a) * r, Math.cos(a) * r]; }), area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0)) / 2;
  for (const P of [sq, star, [[0, 0], [2, 0], [2, 2], [1, .5]]]) for (const Q of [P, P.slice().reverse()]) { const g = new Geo(); g.slab(Q, .2, [1, 1, 1]); assert.equal(flip(g).length, 0); const f = tris(g).filter(t => t.n[2] > .9); assert.ok(Math.abs(f.reduce((s, t) => s + t.A, 0) - area(P)) < 1e-6); assert.ok(f.every(t => Math.abs(t.P[0][2] - .1) < 1e-9)); }
});
test('每把武器每一階、每個造型：沒有翻面，也沒有貼在一起會閃的面', () => {
  const M = {}, bad = [], V = ev('buildModels')({ mesh: () => ({}) }), ids = ev('WEAPONS').map(w => w.id); for (const id of ids) for (const T of [0, 2, 3, 4, 5]) { const L = ARM.by[id] ? (() => { const g = new Geo(), e = new Geo(); ARM.by[id].geo(g, e, T, '--'); return [g, e]; })() : V.wgeo(id, T, '--'); const a = L.reduce((s, g) => s + flip(g).length, 0), b = fight(L); if (a || b) bad.push(id + T + ' 翻面 ' + a + ' 會閃 ' + b); }
  for (const id in WLK.G) for (const T of [0, 3, 5]) { const L = [].concat(WLK.flat(id, T)), a = L.reduce((s, g) => s + flip(g).length, 0); if (a) bad.push('造型 ' + id + T + ' 翻面 ' + a); } void M; assert.deepEqual(bad, []);
});
