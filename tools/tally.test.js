// 獵槍、雷雲風箏頭上的總和：每一輪、換一隻、大招前後都重新算；傷害本身不變。node --test tools/tally.test.js
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), vm = require('node:vm'); const { Sim, WEAPONS, freshState, PADS } = require('./bot.js'); const RM = vm.runInThisContext('RM'), MAP = () => vm.runInThisContext('MAP');
require('vm').runInThisContext("if (typeof OW !== 'undefined') OW.C.off = true"); // 野外自己的測試在 openwild.test.js
const go = (id, sec, f) => { let sd = 5; const r0 = Math.random; Math.random = () => (sd = sd * 16807 % 2147483647) / 2147483647; try {
  const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 44, kills: 44, wep: id, camp: 1 }); s.set.auto = false; s.own[id] = 1; s.up.dmg = 30; const R = []; let q = null, S = null, raw = 0;
  S = new Sim(s, (e, d) => { if (e !== 'hit' || !RM.busy || d.kind !== 0) return; raw += d.d; const nw = RM.turn(S); if (nw > 1) return; if (nw || !q) R.push(q = { sum: 0, n: 0, t0: S.time, u: S.p.rage > 0, k: S.s.kills }); q.sum += d.d; q.n++; q.t1 = S.time; q.k1 = S.s.kills; q.u1 = S.p.rage > 0; });
  S.s.wep = id; S.recalc(); for (let t = 0; t < sec; t += 1 / 60) { const p = S.p, B = MAP().beast; p.hp = 9; p.safe = 9; p.stun = 0; p.x = p.px = B[0]; p.z = p.pz = B[1] + 3 * S.b.size + 3; if (f) f(S); S.step(1 / 60, { x: 0, z: 0 }); } return { R, raw, S }; } finally { Math.random = r0; } };
for (const [id, lim] of [['gun', 2.2], ['kite', 4]]) test(id + '：一輪一輪算，不會一直加下去', () => {
  const { R, raw } = go(id, 60); assert.ok(R.length > 15, '只有 ' + R.length + ' 輪'); for (const q of R) { assert.equal(q.k, q.k1, '換了一隻還接著加'); assert.equal(q.u, q.u1, '大招跟平常加在一起'); }
  const N = R.filter(q => !q.u); assert.ok(Math.max(...N.map(q => q.t1 - q.t0)) < lim, '平常一輪最長 ' + Math.max(...N.map(q => q.t1 - q.t0)).toFixed(1) + ' 秒'); assert.ok(N.filter(q => q.n > 3).length > N.length * .6, '一輪只跳一兩下，看不到往上加'); assert.ok(R.reduce((a, q) => a + q.sum, 0) > raw * .97, '打同一隻的都要算到');
});
test('打一群：只算正在打的那一隻，旁邊的不加進來', () => { const S = { _rt: undefined, s: { kills: 1 }, p: { rage: 0 }, time: 1, wep: () => ({ id: 'gun' }) }; RM.tk = 'a'; assert.equal(RM.turn(S), 1); RM.tk = 'b'; assert.equal(RM.turn(S), 2); RM.tk = 'a'; S.time = 1.1; assert.equal(RM.turn(S), 0); RM.tk = 'b'; S.time = 1.5; assert.equal(RM.turn(S), 1); S.time = .2; RM.tk = 'c'; assert.equal(RM.turn(S), 1, '讀檔以後時間從頭算'); });
