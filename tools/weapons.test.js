// 每把武器真的拿去用：普攻和大招都要砍得倒樹、打得到王、一群、一隻。新武器加進來就會自動測到
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), vm = require('vm');
const X = require('./bot.js'), V = n => vm.runInThisContext(n), { Sim, UPS, PADS, WEAPONS, freshState } = X, MAP = V('MAP'), WILD = V('WILD');
vm.runInThisContext("if (typeof OW !== 'undefined') OW.C.off = true"); // 野外自己的測試在 openwild.test.js
/* 還沒修好的。修好就把那一行拿掉，之後再壞就會擋下來 */
const KNOWN = {};
const DT = 1 / 30, Z = { x: 0, z: 0 };
const seeded = f => { const o = Math.random; let s = 7; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; try { return f(); } finally { Math.random = o; } };
const mk = id => {
  const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 31, kills: 60, wep: id, fighters: 0, camp: 1 }); s.set.auto = false; s.own = {}; for (const w of WEAPONS) s.own[w.id] = 1; Object.assign(s.up, { dmg: 15, aspd: 4 }); s.arm = { old: 1 };
  const S = new Sim(s, () => { }); S.s.wep = id; S.stepArmy = S.stepPets = S.stepHare = S.stepButler = () => { }; S.syncWorkers = () => { }; S.workers.length = 0; S.hitPlayer = () => { }; S.recalc(); assert.equal(S.wep().id, id); return S;
};
const calm = (S, ult) => { const p = S.p; p.hp = 9; p.safe = 9; p.stun = 0; S.items.length = S.workers.length = S.hazards.length = 0; if (!ult) p.rage = p.heat = 0; };
const rage = S => { S.p.heat = 999; S.p.rage = S.st.rageT; S.ev('rage', { name: S.wep().rage, w: S.wep() }); };
/* 站著，或繞著目標小步走 */
const walk = (S, t, x, z, r) => { const p = S.p, a = Math.atan2(p.x - x, p.z - z), d = Math.hypot(p.x - x, p.z - z) - r, q = Math.floor(t / 1.6) % 2 ? 1 : -1, u = Math.cos(a) * q - Math.sin(a) * d, v = -Math.sin(a) * q - Math.cos(a) * d, l = Math.hypot(u, v) || 1; return { x: u / l, z: v / l }; };
const run = (S, ult, go, each, done) => { for (let i = 0; i < 30; i++) { calm(S, 0); each(); S.step(DT, Z); } if (ult) rage(S); /* 大招剛開的半秒不算：那時候打到的可能是普攻剩下的 */ for (let t = 0; t < (ult ? 12 : 9); t += DT) { S._cnt = !ult || t > .6 && S.p.rage > .06; calm(S, ult); each(); S.step(DT, go ? go(t) : Z); if (done() || ult && S.p.rage <= 0) break; } };
const CASES = {
  tree(id, ult, mv) { // 旁邊沒有動物的樹林
    const S = mk(id), p = S.p, up = S.trees.filter(t => t.st === 'up'), c = up.map(t => [up.filter(o => Math.hypot(o.x - t.x, o.z - t.z) < 4).length, t]).sort((a, b) => b[0] - a[0])[0][1]; p.x = p.px = c.x + 1; p.z = p.pz = c.z + .9; let n = 0; const f = S.chopTree;
    S.chopTree = function (t, w) { const u = t.st, r = f.call(this, t, w); if (this._cnt && w === p && u === 'up' && t.st === 'fall') n++; return r; };
    run(S, ult, mv && (t => walk(S, t, c.x, c.z, 1.7)), () => { S.b.st = 'dead'; S.b.t = -1e9; }, () => n); return n;
  },
  boss(id, ult, mv) {
    const S = mk(id), p = S.p, b = S.b, B = MAP.beast, f = S.hurt; S.killBeast = S.breakBars = S.stepBeast = S.dropSlice = () => { }; let n = 0; S.hurt = function (v, x, z, k, ...a) { const h = b.hp, r = f.call(this, v, x, z, k, ...a); if (this._cnt && k === 0 && b.hp < h) n++; return r; };
    const r = 3 * b.size + Math.min(S.wep().reach * .6, 4); p.x = p.px = B[0]; p.z = p.pz = B[1] + r; run(S, ult, mv && (t => walk(S, t, B[0], B[1], r - .4)), () => { b.st = 'on'; b.cd = 1; b.hp = b.max * .9; b.sh = 0; }, () => n > 2); return n;
  },
  herd: (id, ult, mv) => wild(id, ult, mv, 12), one: (id, ult, mv) => wild(id, ult, mv, 1),
};
const wild = (id, ult, mv, N) => {
  const S = mk(id), p = S.p; S.s.wl = WILD.fresh(); S.s.wl.o = 1; S.wlR = null; S.b.info = { ...S.b.info, boss: false }; S.wildGo(); for (let i = 0; i < 45; i++) S.step(DT, Z); const W = S.wld; p.x = p.px = WILD.CX; p.z = p.pz = WILD.CZ; W.C = []; const M = S.st.pd * S.mix(0) * 4e4;
  for (let i = 0; i < N; i++) { const a = i * 2.4, r = N > 1 ? 1.1 * Math.sqrt(i + .5) : 0, c = WILD.add(S, 'bun', p.x + Math.sin(a) * r, p.z - (N > 1 ? 3 : 2.2) + Math.cos(a) * r); c.st = 'go'; c.t = 0; c.hp = c.max = M; } W.st = 'fight';
  const C = W.C.slice(), hit = () => C.filter(c => c.hp < M).length, mid = () => [C.reduce((a, c) => a + c.x, 0) / N, C.reduce((a, c) => a + c.z, 0) / N], need = N > 1 ? 3 : 1;
  run(S, ult, mv && (t => walk(S, t, ...mid(), N > 1 ? 3 : 2)), () => { for (const c of C) { c.cd = 2; if (!S._cnt) c.hp = M; } }, () => hit() >= need); return hit() >= need ? hit() : 0;
};
const NAME = { tree: '砍倒樹', boss: '打到王', herd: '一次打到三隻以上', one: '打到一隻' };
for (const w of WEAPONS) test(w.name, async T => {
  for (const u of [0, 1]) for (const k in CASES) await T.test((u ? '大招' : '普攻') + NAME[k], { todo: u && KNOWN[w.id] && KNOWN[w.id][k] ? '已知還沒修' : false }, () => seeded(() => assert.ok(CASES[k](w.id, u, 0) || CASES[k](w.id, u, 1), w.name + '的' + (u ? '大招' : '普攻') + '沒有' + NAME[k])));
});
