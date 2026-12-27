// 樹王的血是 10 億：會「整棵直接倒」的能力不能拿血量當木頭數
const test = require('node:test'), assert = require('node:assert'), { Sim } = require('./bot.js'), CHEST = (0, eval)('CHEST');
for (const [n, fx, uq] of [['順勢倒木', { timber: 100 }, null], ['沒有能力', {}, null]]) test('砍樹王一下不會掉出一大堆木頭：' + n, () => {
  const S = new Sim(null, () => { }); S.s.pads.forest = 1; S.s.stage = 40; S.load(S.s); for (let i = 0; i < 30; i++) S.step(1 / 30, { x: 0, z: 0 }); const t = S.trees.find(q => q.king); assert.ok(t); t.st = 'up'; const o = CHEST.cur; CHEST.cur = () => ({ fx, uq, o: { w: 0 } });
  try { const a = t.hp; for (let i = 0; i < 20; i++) assert.ok((S.chopTree(t, S.p) || 0) < 1000); assert.ok(t.hp > a * .9); } finally { CHEST.cur = o; }
});
test('一般的樹照樣整棵倒', () => { const S = new Sim(null, () => { }); for (let i = 0; i < 30; i++) S.step(1 / 30, { x: 0, z: 0 }); const t = S.trees.find(q => !q.king && q.st === 'up' && q.hp > 1), o = CHEST.cur; assert.ok(t); CHEST.cur = () => ({ fx: { timber: 100 }, uq: null, o: { w: 0 } }); try { S.chopTree(t, S.p); assert.notEqual(t.st, 'up'); } finally { CHEST.cur = o; } });
