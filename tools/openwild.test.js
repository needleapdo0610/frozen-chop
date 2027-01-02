// 大野外和密林（openwild.js）：二十把武器在野外都真的打得到、怪一直來、收入不暴漲、存讀檔、拿掉零件都不能壞
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), vm = require('vm');
const X = require('./bot.js'), V = n => vm.runInThisContext(n), { Bot, Sim, PADS, WEAPONS, freshState } = X, OW = V('OW'), Lay = V('Lay'), LAYOUTS = V('LAYOUTS'), MAP = V('MAP'), WILD = V('WILD'), NEST = V("typeof NEST !== 'undefined' ? NEST : null");
if (NEST) NEST.off = true;
const DT = 1 / 30, Z = { x: 0, z: 0 }, J = q => JSON.parse(JSON.stringify(q));
const seeded = (f, n = 7) => { const o = Math.random; let s = n; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; try { return f(); } finally { Math.random = o; } };
const mk = (id = 'cleaver', o = {}, ev = () => { }) => {
  const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 31, kills: 60, wep: id, fighters: 6, camp: 1 }, o); s.set.auto = false; s.own = {}; for (const w of WEAPONS) s.own[w.id] = 1; Object.assign(s.up, { dmg: 15, aspd: 4 }); s.arm = { old: 1 }; s.wl = WILD.fresh(); s.wl.o = 1;
  const S = new Sim(s, ev); S.s.wep = id; S.recalc(); return S;
};
const put = (S, x, z) => { S.p.x = S.p.px = x; S.p.z = S.p.pz = z; }, at = (S, k) => { const c = Lay.now.cells[k]; put(S, c.x, c.z); };
/* 往最近一群走，到了就站著打；王來了照機器人的打法 */
const herd = S => { const p = S.p; let b = null, bs = -1e9; for (const q of S.ow.C) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 22) continue; let n = 0; for (const r of S.ow.C) if (Math.abs(r.x - q.x) < 2.5 && Math.abs(r.z - q.z) < 2.5) n++; const s = n * 1.2 - d * .55; if (s > bs) { bs = s; b = q; } } if (!b) return Z; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1; return d < 1.6 ? Z : { x: dx / d, z: dz / d }; };
const go = (S, sec, bot, each) => { for (let t = 0; t < sec; t += DT) { const q = S.b.info.boss && S.b.st !== 'dead' && bot ? bot.input(DT) : herd(S); S.step(DT, q); if (each) each(t); } };
const okNum = S => { for (const k of ['meat', 'coin', 'wood']) assert.ok(Number.isFinite(S.s[k]), k); assert.ok(Number.isFinite(S.p.x) && Number.isFinite(S.b.hp)); for (const c of S.ow.C) assert.ok(Number.isFinite(c.x + c.z + c.hp), '牛的位置壞掉'); };

for (const w of WEAPONS) test(w.name + '：野外的一群、野外的獸王、野外的樹，普攻和大招都打得到', () => seeded(() => {
  for (const ult of [0, 1]) {
    const say = k => w.name + (ult ? '的大招' : '的普攻') + k, hold = S => { if (ult) { S.p.heat = 0; if (!(S.p.rage > 0)) /* 放完再放下一次：最後那一下也要算 */ { S.p.rage = S.st.rageT; S.ev('rage', { name: w.rage, w: S.wep() }); } } else S.p.rage = S.p.heat = 0; S.p.hp = 9; S.p.safe = 9; S.p.stun = 0; };
    { /* 一群：十秒內主角自己放倒十二隻以上，而且有一次放倒三隻以上 */ let n = 0, m = 0, me = 0; const S = mk(w.id, { fighters: 0 }, (e, d) => { if (e === 'cowDown' && me) { n += d.n; m = Math.max(m, d.n); } }); S.stepArmy = S.stepPets = S.stepHare = () => { }; at(S, 'wild'); me = 1; for (let t = 0; t < 10; t += DT) { hold(S); const a = t * 1.6; /* 停一下走一下：有的武器要走才打 */ S.step(DT, Math.floor(t) % 2 ? { x: Math.sin(a), z: Math.cos(a) } : herd(S)); } assert.ok(n >= 12, say('十秒只倒 ' + n)); assert.ok(m >= 3, say('一次最多 ' + m)); }
    { /* 獸王在野外衝出來，主角打得到 */ const S = mk(w.id, { stage: 38, fighters: 0 }); S.stepArmy = S.stepPets = S.stepHare = () => { }; at(S, 'wild'); S.s.stage = 39; S.spawnBeast(false); assert.ok(S.b.info.boss && OW.wildAt({ x: MAP.beast[0], z: MAP.beast[1] }), '王沒有出在野外'); let g = 0; const b = S.b; for (let t = 0; t < 20 && b.st !== 'on'; t += DT) { S.p.hp = 9; S.p.safe = 9; S.step(DT, Z); } assert.equal(b.st, 'on', '王沒有走到'); for (let t = 0; t < 20 && g < 3; t += DT) { hold(S); const h = b.hp; const B = MAP.beast, r = 1.9 * b.size + .6, dx = B[0] - S.p.x, dz = B[1] + r - S.p.z, d = Math.hypot(dx, dz), wig = Math.floor(t / 1.2) % 2 ? .8 : -.8; S.step(DT, t % 5 > 3.4 ? /* 往後拉：釣竿要拉 */ { x: 0, z: 1 } : d > .5 ? { x: dx / d, z: dz / d } : t % 2.4 < 1.2 ? Z : { x: wig, z: 0 }); if (S.b === b && b.hp < h) g++; } assert.ok(g >= 3, say('打不到野外的王')); }
    { /* 野外的小樹林：旁邊沒有牛的時候砍得倒 */ const S = mk(w.id, { fighters: 0 }); S.stepArmy = S.stepPets = S.stepHare = () => { }; const T = S.trees.filter(t => t.wild && t.st === 'up'); assert.ok(T.length > 10, '野外沒有樹'); let n = 0; const f = S.chopTree; S.chopTree = function (t, who) { const u = t.st, r = f.call(this, t, who); if (u === 'up' && t.st !== 'up') n++; return r; }; let c = T.map(t => [T.filter(o => Math.hypot(o.x - t.x, o.z - t.z) < 4).length, t]).sort((a, b) => b[0] - a[0])[0][1]; put(S, c.x + 1, c.z + .9); for (let t = 0; t < 12 && !n; t += DT) { hold(S); S.ow.C.length = 0; S.ow.acc = 0; const a = Math.atan2(S.p.x - c.x, S.p.z - c.z), d = Math.hypot(S.p.x - c.x, S.p.z - c.z) - 1.6, q = Math.floor(t / 1.5) % 2; S.step(DT, q ? { x: Math.cos(a) * .8 - Math.sin(a) * d, z: -Math.sin(a) * .8 - Math.cos(a) * d } : Z); } assert.ok(n, say('砍不倒野外的樹')); }
  }
}));

test('怪很多、一直來：掃一分鐘，手機直拿平常七十隻以上，不會清光，也不會超過上限', () => seeded(() => {
  for (const [w, st] of [['cleaver', 31], ['cyc', 31], ['spear', 121]]) { if (!WEAPONS.some(q => q.id === w)) continue; const M = []; /* 跑三次取中間那次：偶爾剛好遇到王，那一分鐘會比較空 */ for (let n = 0; n < 3; n++) { const S = mk(w, { stage: st }), bot = new Bot(S), A = []; at(S, 'wild2'); go(S, 60, bot, () => { assert.ok(S.ow.C.length <= OW.C.MAX + 8, '場上太多 ' + S.ow.C.length); if (S.b.herd) A.push(S.ow.C.filter(q => q.t >= 0 && Math.abs(q.x - S.p.x) < 6.5 && q.z > S.p.z - 15 && q.z < S.p.z + 7).length); }); A.sort((a, b) => a - b); M.push(A[A.length >> 1]); assert.ok(A.filter(v => v < 12).length / A.length < .06, w + ' 太常清光'); okNum(S); } M.sort((a, b) => a - b); assert.ok(M[1] >= 70, w + ' 平常只有 ' + M.join()); }
}));

test('刷肉是主要的收入，但不會暴漲：野外是站在大門口打巨獸的 0.7 到 1.9 倍', () => {
  const one = (off, cell) => { let sum = 0; for (const n of [3, 5]) seeded(() => { OW.C.off = off; try { const S = mk('cleaver', { stage: 60 }), bot = new Bot(S); put(S, MAP.beast[0], MAP.beast[1] + 3); if (cell) at(S, cell); else { S.goal = () => ({ k: 'beast', x: MAP.beast[0], z: MAP.beast[1] + S.b.size * 1.8 + .5 }); } bot.buyT = 1e9; const run = s => { for (let t = 0; t < s; t += DT) S.step(DT, cell && !(S.b.info.boss && S.b.st !== 'dead') ? herd(S) : bot.input(DT)); }; run(15); const e = S.s.earned, v = S.sliceVal(); run(150); sum += (S.s.earned - e) / v; } finally { OW.C.off = false; } }, n); return sum; };
  const c = one(true), a = one(false, 'wild') / c, b = one(false, 'wild3') / c; for (const [k, v] of [['近郊', a], ['天邊', b]]) assert.ok(v > .7 && v < 1.9, k + ' ' + v.toFixed(2));
});

test('人不在野外就沒有額外的收入：待在村子裡不會比原本多', () => {
  const one = off => { let sum = 0; for (const n of [3, 5, 9]) seeded(() => { OW.C.off = off; try { const S = mk('cleaver', { stage: 30, fighters: 14 }); Object.assign(S.s.up, { adm: 40, acnt: 14, arate: 4 }); S.s.stock.tbl = 400; S.recalc(); put(S, MAP.storeIn[0], MAP.storeIn[1]); for (let t = 0; t < 120; t += DT) S.step(DT, Z); sum += S.s.earned / S.sliceVal(); } finally { OW.C.off = false; } }, n); return sum; };
  const r = one(false) / one(true); assert.ok(r > .3 && r < 1.45, '待在村子裡 ' + r.toFixed(2));
});

test('每一座營地都有野外：三塊走得到、走得回來，森林有第二片，樹不長在路上', () => {
  const ids = Object.keys(LAYOUTS).filter(k => LAYOUTS[k].ow); assert.ok(ids.length >= 17, '只有 ' + ids.length + ' 座'); for (const id of ids) { const L = LAYOUTS[id]; for (const k of ['field', 'wild', 'wild2', 'wild3', 'forest', 'forest2']) assert.ok(L.cells[k], id + ' 少了 ' + k); const G = {}; for (const l of L.links) { (G[l.a] ||= []).push(l.b); (G[l.b] ||= []).push(l.a); } const S = new Set(['field']), q = ['field']; while (q.length) for (const k of G[q.pop()] || []) if (!S.has(k)) { S.add(k); q.push(k); } for (const k of ['wild', 'wild2', 'wild3', 'forest2']) assert.ok(S.has(k), id + ' 走不到 ' + k); }
});

test('打一打存檔、再打開：進度一樣，野牛馬上在', () => seeded(() => {
  const S = mk('cleaver'), bot = new Bot(S); at(S, 'wild2'); go(S, 40, bot); const a = J(S.save()), T = new Sim(J(a)), b = J(T.save()); for (const k of ['stage', 'coin', 'wood', 'kills', 'up', 'pads', 'own', 'wl', 'fish']) assert.deepEqual(b[k], a[k], k); assert.ok(b.meat >= a.meat * (1 - 1e-9)); if (T.b.herd) assert.ok(T.ow.C.length > 20, '打開沒有牛'); go(T, 20, new Bot(T)); okNum(T);
}));

test('倒在野外：不會掉東西，會回到營地繼續玩', () => seeded(() => {
  const S = mk('cleaver'); at(S, 'wild3'); const m = S.s.coin, w = S.s.wood; for (let t = 0; t < 60; t += DT) { if (t < 20) { S.p.hp = Math.min(S.p.hp, 1); S.p.safe = 0; } S.step(DT, Z); } assert.ok(S.s.coin >= m && S.s.wood >= w); okNum(S);
}));

test('關掉野外的牛群，還是原本的一隻巨獸', () => seeded(() => {
  OW.C.off = true; try { const S = mk('cleaver'); assert.ok(!S.b.herd); assert.ok(!S.ow); put(S, MAP.beast[0], MAP.beast[1] + 4); const h = S.b.hp; for (let t = 0; t < 8; t += DT) S.step(DT, Z); assert.ok(S.b.hp < h || S.s.stage > 31); } finally { OW.C.off = false; }
}));

test('第一座小營地還沒有野外：雪橇站照舊帶你去清小怪，不會叫你走出大門', () => { if (!NEST) return; seeded(() => {
  NEST.off = false; try { const S = new Sim(null, () => { }); assert.equal(Lay.key(S.s), 'home'); for (const p of PADS) if (!p.fac) S.s.pads[p.id] = 1; Object.assign(S.s, { stage: 41, kills: 60 }); S.s.wl = WILD.fresh(); S.s.wl.o = 1; S.load(J(S.save())); if (Lay.key(S.s) !== 'home') return; assert.ok(!OW.has() && !WILD.away); assert.ok(WILD.open(S), '野區沒有開'); assert.ok(WILD.place(), '沒有雪橇站'); S.wildGo(); for (let i = 0; i < 60; i++) S.step(DT, Z); assert.ok(S.wld && S.wld.on, '雪橇沒有帶過去'); } finally { NEST.off = true; } }); });
/* 主角掃牛拿到的：每一步加起來，跟「額度」的總和比 */
const paid = (id, stage, sec = 24) => seeded(() => { const S = mk(id, { stage, fighters: 0 }); S.stepArmy = S.stepPets = S.stepHare = () => { }; S.s.up.dmg = stage >> 1; S.s.up.aspd = Math.min(20, stage >> 3); S.recalc(); at(S, 'wild'); go(S, 1); const h = S.ow; let cur = h.pA || 0, got = 0, room = h.cap * OW.C.BANK; Object.defineProperty(h, 'pA', { configurable: true, get: () => cur, set: v => { if (v > cur) got += v - cur; cur = v; } }); for (let t = 0; t < sec; t += DT) { S.p.hp = 9; S.p.safe = 9; S.step(DT, herd(S)); room += h.cap * DT; } return { got, room, cap: h.cap }; });
test('一秒倒再多頭，賺的不會超過額度；二十把同一條規則，很後期額度少一點', () => {
  for (const w of WEAPONS) { const r = paid(w.id, 300, 12); assert.ok(r.got > 0, w.name + ' 沒賺到'); assert.ok(r.got <= r.room * 1.02, w.name + ' 超過額度 ' + (r.got / r.room).toFixed(2)); }
  const O = OW.C.OLD; try { for (const [st, lo, hi] of [[150, .99, 1.01], [300, 1 - O[0] - .01, 1 - O[0] + .01]]) { const a = paid('cleaver', st, 1).cap; OW.C.OLD = [0, 200, 300]; const b = paid('cleaver', st, 1).cap; OW.C.OLD = O; assert.ok(a / b > lo && a / b < hi, '第 ' + st + ' 隻的額度 ' + (a / b).toFixed(2)); } } finally { OW.C.OLD = O; }
});

test('在野外一直走著：不用停、不用按，每一把都自己打牛', async t => { for (const w of WEAPONS) await t.test(w.name, () => seeded(() => {
  let n = 0, gap = 0, m = 0; const S = mk(w.id, { fighters: 0 }, (e, q) => { if (e === 'cowDown') n += q.n; }); S.stepArmy = S.stepPets = S.stepHare = () => { }; at(S, 'wild'); go(S, 1); n = 0; const c = Lay.now.cells.wild; let k = 0;
  for (let i = 0; i < 15 / DT; i++) { S.p.hp = 9; S.p.safe = 9; S.p.stun = 0; S.p.rage = S.p.heat = 0; /* 往最近的一頭走，到了就繞著牠轉，腳一步都不停 */ let b = null, q = 1e9; for (const r of S.ow.C) { const e = Math.hypot(r.x - S.p.x, r.z - S.p.z); if (r.hp > 0 && e < q) { q = e; b = r; } } const f = b || c, x = f.x - S.p.x, z = f.z - S.p.z, l = Math.hypot(x, z) || 1; S.step(DT, l > 1.6 ? { x: x / l, z: z / l } : { x: z / l, z: -x / l }); if (n > k) { k = n; gap = 0; } else gap += DT; m = Math.max(m, gap); }
  assert.ok(n >= 12, '走十五秒只倒 ' + n + ' 頭'); assert.ok(m < 4, '走著有 ' + m.toFixed(1) + ' 秒一頭都沒倒'); if (process.env.SAY) console.log(w.name, n, m.toFixed(1));
})); });

test('寬螢幕：左右兩邊也有牛，不會只有中間一坨；走到哪裡都一樣', () => seeded(() => {
  const QA = [], QE = []; for (let r = 0; r < 5; r++) { /* 一場會看運氣（48 場有 3 場兩邊比較空，線上版也一樣），五場取中間 */
  const S = mk('cleaver', { stage: 60 }), bot = new Bot(S), A = [], E = [], vw = { hw: 19, up: 20, dn: 12 }; S.ow.vw = { ...vw }; at(S, 'wild2'); go(S, 40, bot, () => { const h = S.ow, p = S.p; if (!S.b.herd || h.t < 8) return; const V = h.C.filter(c => Math.abs(c.x - p.x) < vw.hw && c.z > p.z - vw.up && c.z < p.z + vw.dn); A.push(V.length); E.push(V.filter(c => Math.abs(c.x - p.x) > vw.hw / 3).length); });
  const mid = L => L.sort((a, b) => a - b)[L.length >> 1]; QA.push(mid(A)); QE.push(mid(E)); okNum(S);
  } const md = L => L.sort((a, b) => a - b)[2]; assert.ok(md(QA) >= 130, '平常只有 ' + QA); assert.ok(md(QE) >= 50, '兩邊只有 ' + QE);
}));

test('在野外打王：牛圍在旁邊看，打不到也不擋路；王倒了就衝回來', () => seeded(() => {
  const S = mk('cleaver', { stage: 38, fighters: 0 }); S.stepArmy = S.stepPets = S.stepHare = () => { }; at(S, 'wild'); go(S, 6); S.s.stage = 39; S.spawnBeast(false); const h = S.ow, B = MAP.beast; assert.ok(S.owK, '王沒有出在野外'); assert.ok(h.W.length >= 24 && h.W.length <= 64, '圍著看的 ' + h.W.length);
  for (let t = 0; t < 9; t += DT) { S.p.hp = 9; S.p.safe = 9; S.step(DT, Z); } assert.equal(S.b.st, 'on'); assert.ok(h.W.every(c => h.C.indexOf(c) < 0), '圍著看的不能被打到'); const n = h.W.length, near = h.W.filter(c => Math.hypot(c.x - B[0], c.z - B[1]) < 7).length; assert.ok(near <= n * .1, '擠到王腳邊 ' + near); assert.ok(h.W.every(c => isFinite(c.x + c.z) && OW.dep(c) > 0), '跑到外面去了');
  S.b.hp = S.b.max * 1e-9; S.killBeast(); for (let t = 0; t < 12 && !S.b.herd; t += DT) { S.p.hp = 9; S.p.safe = 9; S.step(DT, Z); } assert.ok(S.b.herd, '王倒了沒有換下一群'); assert.equal(h.W.length, 0); assert.ok(h.C.length >= n, '沒有衝回來'); go(S, 2); assert.ok(h.C.length > 60); okNum(S);
}));

test('在大門口打王：沒有圍觀的，跟原本一樣', () => seeded(() => {
  const S = mk('cleaver', { stage: 38, fighters: 0 }); put(S, MAP.beast[0], MAP.beast[1] + 3); go(S, 3); S.s.stage = 39; S.spawnBeast(false); assert.ok(S.b.info.boss && !S.owK, '王不在大門口'); go(S, 5); assert.equal(S.ow.W.length, 0);
}));

test('漩渦湯鍋的大招：鍋邊沒有怪了會收鍋再丟，不會停在空地上', () => { if (!WEAPONS.some(q => q.id === 'kettle')) return;
  for (let n = 1; n <= 12; n++) seeded(() => { let k = 0; const S = mk('kettle', { fighters: 0 }, (e, d) => { if (e === 'cowDown') k += d.n; }); S.stepArmy = S.stepPets = S.stepHare = () => { }; at(S, 'wild'); for (let t = 0; t < 10; t += DT) { S.p.heat = 0; S.p.rage = S.st.rageT; S.p.hp = S.p.safe = 9; S.p.stun = 0; const a = t * 1.6; S.step(DT, Math.floor(t) % 2 ? { x: Math.sin(a), z: Math.cos(a) } : herd(S)); } assert.ok(k >= 100, '十秒只倒 ' + k); }, n * 7919);
});
