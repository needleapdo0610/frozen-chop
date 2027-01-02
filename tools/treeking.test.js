// 樹王的血是 10 億：會「整棵直接倒」的能力不能拿血量當木頭數
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), { Sim } = require('./bot.js'), CHEST = (0, eval)('CHEST');
(0, eval)("if (typeof NEST !== 'undefined') NEST.off = true"); // 小營地的樹王要等第一次長好，這裡測的是把牠直接擺起來
for (const [n, fx, uq] of [['順勢倒木', { timber: 100 }, null], ['沒有能力', {}, null]]) test('砍樹王一下不會掉出一大堆木頭：' + n, () => {
  const S = new Sim(null, () => { }); S.s.pads.forest = 1; S.s.stage = 40; S.load(S.s); for (let i = 0; i < 30; i++) S.step(1 / 30, { x: 0, z: 0 }); const t = S.trees.find(q => q.king); assert.ok(t); t.st = 'up'; const o = CHEST.cur; CHEST.cur = () => ({ fx, uq, o: { w: 0 } });
  try { const a = t.hp; for (let i = 0; i < 20; i++) assert.ok((S.chopTree(t, S.p) || 0) < 1000); assert.ok(t.hp > a * .9); } finally { CHEST.cur = o; }
});
test('一般的樹照樣整棵倒', () => { const S = new Sim(null, () => { }); for (let i = 0; i < 30; i++) S.step(1 / 30, { x: 0, z: 0 }); const t = S.trees.find(q => !q.king && q.st === 'up' && q.hp > 1), o = CHEST.cur; assert.ok(t); CHEST.cur = () => ({ fx: { timber: 100 }, uq: null, o: { w: 0 } }); try { S.chopTree(t, S.p); assert.notEqual(t.st, 'up'); } finally { CHEST.cur = o; } });
/* 有七把武器砍樹王時不算揮刀，砍一整天也不掉血（12-31 驗收抓到） */
for (const w of WEAPONS) test('站在旁邊砍得倒樹王，一到兩分鐘：' + w.name, () => {
  const S = new Sim(null, () => { }); for (const p of PADS) if (!p.fac) S.s.pads[p.id] = 1; for (const q of WEAPONS) S.s.own[q.id] = 1; S.s.stage = 40; S.s.kills = 600; S.load(S.s); S.weps = () => WEAPONS; S.setWep(w.id); const K = S.K, p = S.p; K.st = 'up'; let t = 0;
  while (K.st === 'up' && t < 130) { p.x = p.px = K.x; p.z = p.pz = K.z + 2.2; p.hp = 9; p.stun = 0; p.stack.length = 0; S.step(1 / 30, { x: 0, z: 0 }); t += 1 / 30; } assert.ok(t >= 59 && t < 112, t.toFixed(0) + ' 秒');
});
