// 大野外的畫面（openwild.js）：牛群裡主角身上不疊字、數字只有一個、有亮邊；回來的玩家只看一個說明視窗，不會在野外打到一半跳出來
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), path = require('path');
const D = path.join(__dirname, '..'), { ev } = require('./headless.js')(D), Z = { x: 0, z: 0 };
const back = (more = '') => ev(`(() => { const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 100, best: 100, kills: 100, wep: 'cleaver', camp: 2, time: 30000 }); s.up.dmg = 20; s.seen.pl17 = 1; ${more}; __g.reset(s); __g.hud.modal = null; __g.hud.panel = null; return __g; })()`);
const wild = (g, k = 'wild') => { const c = ev('Lay.now').cells[k]; Object.assign(g.sim.p, { x: c.x, px: c.x, z: c.z, pz: c.z, hp: 9, safe: 9 }); };
const run = (g, n, f) => { for (let i = 0; i < n; i++) { g.sim.p.safe = 9; g.input = f ? f(i) : Z; g.step(1 / 30, g.input); } };
const see = g => { const H = g.hud, A = [], T = H.T; H.w = 390; H.h = 844; H.T = function (c, s, x, y, z, ...a) { A.push({ s: String(s), x, y, z }); }; try { H.world(ev('__mk()'), 390, 844); } finally { H.T = T; } return A; };

test('牛群裡：主角附近只有一個傷害數字，其他的字不壓在身上', () => {
  const g = back(); wild(g); run(g, 90, i => ({ x: Math.sin(i / 9), z: Math.cos(i / 9) })); const S = g.sim, V = g.view; assert.ok(ev('OW').crowd(S), '沒有走進牛群');
  V.owN = { s: 0, n: 5e4, t: 0, a: .1, pop: 1, big: 0, av: 5e4, w: 0 }; const p = S.p; g.hud.P = (x, y, z) => [195 + (x - p.x) * 40, 420 - y * 30 + (z - p.z) * 30];
  V.topY = 9; V.texts = [1, 2, 3, 4].map(i => ({ s: i + '234', x: p.x, y: 1 + i * .2, z: p.z, size: 30, t: .1, life: 1, dur: 1, c: '#fff' })).concat([{ s: '亂斬！', x: p.x, y: 1, z: p.z, size: 30, t: .1, life: 1, dur: 1, c: '#fff' }]); p.combo = 40; p.stack.length = 0; /* 背上幾塊肉也是一個數字，不是傷害 */ const n0 = V.texts.length;
  const A = see(g), near = A.filter(q => Math.abs(q.x - 195) < 150 && Math.abs(q.y - 400) < 150), num = near.filter(q => /^[\d.,]+\D{0,2}$/.test(q.s)); assert.equal(num.length, 1, '數字有 ' + num.map(q => q.s)); assert.ok(Math.abs(num[0].x - 195) > 15, '數字壓在身上'); assert.ok(!A.some(q => /連砍/.test(q.s))); for (const q of A) assert.ok(Number.isFinite(q.x + q.y + q.z), JSON.stringify(q));
  assert.equal(V.texts.length, n0, '別人的字被拿掉了'); assert.equal(p.combo, 40);
});
test('旁邊那個數字是砍在一頭身上的：一次掃再多頭，也不會大過最重的那一下', () => {
  const g = back(), S = g.sim, V = g.view; wild(g); V.owN = null; let top = 0, seen = 0, many = 0, hd = 0; run(g, 1); Object.defineProperty(S.ow, 'hd', { configurable: true, get: () => hd, set: v => { hd = v; top = Math.max(top, v); } }); /* 每出一下手，記下砍在一頭身上多少 */ const e0 = S.ev; S.ev = function (e, q) { if (e === 'cowDown') many = Math.max(many, q.n); return e0.call(this, e, q); };
  for (let i = 0; i < 600; i++) { run(g, 1, () => ({ x: Math.sin(i / 9), z: Math.cos(i / 9) })); const n = V.owN && V.owN.n; if (n > 0) { seen++; assert.ok(n <= top * 1.0001, n + ' 大過最重的一下 ' + top); } } delete S.ev; S.ev = e0; assert.ok(seen > 100, '沒有數字'); assert.ok(many > 2, '沒有一次倒很多');
});
test('不在牛群裡、打王的時候：照原本的樣子', () => {
  const g = back(), S = g.sim, C = ev('OW').crowd; run(g, 5); assert.ok(!C(S), '在營地裡也變了'); wild(g); run(g, 30); assert.ok(C(S)); S.s.stage = 99; S.s.kills = 99; for (let i = 0; i < 40 && !(S.b.info.boss && S.b.st === 'on'); i++) { S.s.stage++; S.spawnBeast(false); run(g, 5); } assert.ok(S.b.info.boss, '王沒有來'); assert.ok(!C(S), '打王也變了');
});
test('正飛過臉前面的肉先不畫，可是一片都沒有少', () => {
  const g = back(), S = g.sim, V = g.view; wild(g); run(g, 60); const n = S.items.length, I = S.items, d = S.ow.dead, G = V.goal = { k: 'beast', x: S.p.x + 1, z: S.p.z }; V.render(390, 844); assert.equal(V.goal, G); assert.equal(S.items, I); assert.equal(S.items.length, n); assert.equal(S.ow.dead, d);
});
test('回來的玩家只看一個視窗，錢重新標價也寫在裡面，關掉就不再出來', () => {
  const g = back('s.conv = 2; s.cv = [1e9, 1e5]'), H = g.hud, L = []; let last = null; for (let i = 0; i < 30 * 90; i++) { run(g, 1); const m = H.modal; if (m && m !== last) { L.push(m); if (i % 2) { } } last = m; if (m && i % 40 === 39) H.modal = null; }
  assert.deepEqual(L.map(m => m.k), ['hello'], '視窗：' + L.map(m => m.k)); const t = L[0].L.map(q => q[1]); assert.ok(t.includes('錢重新標價了')); assert.equal(new Set(t).size, t.length); assert.equal(g.sim.s.conv, undefined);
});
test('玩到一半才貼存檔碼：一樣只有一個視窗', () => {
  const g0 = back(); g0.sim.s.seen.ow = 1; run(g0, 900); const g = back('s.conv = 2; s.cv = [1e9, 1e5]'), H = g.hud, L = []; let last = null; for (let i = 0; i < 1200; i++) { run(g, 1); const m = H.modal; if (m && m !== last) L.push(m.k); last = m; if (m && i % 40 === 39) H.modal = null; } assert.deepEqual(L, ['hello']);
});
test('錯過了一開始那一下：在野外打牛的時候不跳，回到營地才說', () => {
  const g = back(), S = g.sim, H = g.hud, N = ev('CALM'); const o = N.news; let on = 0; N.news = (...a) => on ? o.apply(N, a) : []; try { run(g, 700); wild(g); run(g, 30); on = 1; H.modal = null; for (let i = 0; i < 1200; i++) { wild(g); run(g, 1); assert.ok(!H.modal, '在野外跳出 ' + (H.modal || {}).k); } } finally { N.news = o; }
});
test('全新的玩家不會看到說明視窗', () => { ev('__g.reset(freshState())'); const g = ev('__g'); for (let i = 0; i < 600; i++) { run(g, 1); assert.ok(!(g.hud.modal && /hello|conv/.test(g.hud.modal.k))); } });
test('遠的怪換成省面的樣子：一隻平均面數壓得住，畫完把原本的網格放回去', () => {
  const g = back('s.wl = { ...(s.wl || {}), b: 30, m: 30 }'), S = g.sim, V = g.view, OW = ev('OW'), G = ev('Gfx').prototype; ev('WILD').of(S).o = 1; wild(g, 'wild2'); run(g, 150, i => ({ x: Math.sin(i / 9), z: Math.cos(i / 9) })); S.ow.vw = { hw: 19, up: 20, dn: 12 }; run(g, 240, i => ({ x: Math.sin(i / 9), z: Math.cos(i / 9) })); V.render(1688, 780); V.render(1688, 780);
  const m = { ...V.M }; let t = 0, n = 0; const d = G.draw; G.draw = function (q, ...a) { const k = Object.keys(V.M).find(k => V.M[k] === q); if (/^(hd(_|Far|Lo_|Leg)|wl_|owLo_)/.test(k || '')) { t += q.ct / 3; if (!/^hdLeg|F$/.test(k)) n++; } return d.call(this, q, ...a); };
  try { V.render(1688, 780); } finally { G.draw = d; } assert.ok(n > 100, '只畫了 ' + n + ' 隻'); assert.ok(S.ow.C.some(c => c.sm), '沒有小怪'); assert.ok(t / n < 560, '一隻平均 ' + (t / n).toFixed(0) + ' 面');
  for (const k in OW.FARS.MK) assert.equal(V.M[k], m[k], k + ' 沒有換回來');
});
