// 寶箱潛能「深淵巨口」：大招中打掉一條血，大招延長 0.8 秒。最後那一下打掉血條時，多出來的時間也要打得到
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), X = require('./bot.js'), V = n => vm.runInThisContext(n), { Sim, PADS, WEAPONS, freshState } = X, MAP = V('MAP'), DT = 1 / 60;
if (typeof OW !== 'undefined') OW.C.off = true; // 野外自己的測試在 openwild.test.js
for (const w of WEAPONS) test('大招被延長時打得到王：' + w.name, { todo: w.id === 'ball' && '滾雪球的大招已知還沒修' }, () => {
  const o = Math.random; let q = 7; Math.random = () => { q = q * 16807 % 2147483647; return q / 2147483647; }; try {
    const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 31, kills: 60, wep: w.id, fighters: 0, camp: 1 }); s.set.auto = false; s.own = {}; for (const k of WEAPONS) s.own[k.id] = 1; Object.assign(s.up, { dmg: 15, aspd: 4 }); s.arm = { old: 1 };
    const S = new Sim(s, () => { }); S.s.wep = w.id; S.stepArmy = S.stepPets = S.stepHare = S.stepButler = () => { }; S.syncWorkers = () => { }; S.workers.length = 0; S.hitPlayer = () => { }; S.recalc(); const p = S.p, b = S.b, B = MAP.beast; let n = 0, ext = 0; const f = S.hurt; S.killBeast = S.breakBars = S.stepBeast = S.dropSlice = () => { }; S.hurt = function (v, x, z, k, ...a) { const h = b.hp, r = f.call(this, v, x, z, k, ...a); if (ext && k === 0 && b.hp < h) n++; return r; };
    p.x = p.px = B[0]; p.z = p.pz = B[1] + 3 * b.size + Math.min(S.wep().reach * .6, 4); const hold = () => { p.hp = p.safe = 9; p.stun = 0; S.items.length = S.workers.length = S.hazards.length = 0; b.st = 'on'; b.cd = 1; b.hp = b.max * .9; b.sh = 0; };
    for (let i = 0; i < 40; i++) { hold(); p.rage = p.heat = 0; S.step(DT, { x: 0, z: 0 }); } p.heat = 999; p.rage = S.st.rageT; S.ev('rage', { name: S.wep().rage, w: S.wep() });
    for (let i = 0; i < 1200 && p.rage > .4; i++) { hold(); S.step(DT, { x: 0, z: 0 }); } p.rage += .8; ext = 1; for (let i = 0; i < 200 && p.rage > 0; i++) { hold(); S.step(DT, { x: 0, z: 0 }); }
    assert.ok(n > 0, w.name + ' 延長的大招完全沒打到');
  } finally { Math.random = o; }
});
