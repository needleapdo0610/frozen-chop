// 走路也攻擊：每把武器走著都要打得到王、打得到小怪、打得到稻草人，而且從自己的射程就開打。新武器加進來會自動測到
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), vm = require('vm');
const X = require('./bot.js'), V = n => vm.runInThisContext(n), { Sim, UPS, PADS, WEAPONS, freshState } = X, MAP = V('MAP'), WILD = V('WILD'), DMY = V('DMY'), AH = globalThis.AH;
require('vm').runInThisContext("if (typeof OW !== 'undefined') OW.C.off = true"); // 野外自己的測試在 openwild.test.js
/* 貼上去撞的、要滑過去的：走法和別人不一樣，只要求走著打得到 */
const BUMP = { sled: 1, skate: WEAPONS.some(w => w.id === 'skate' && w.name === '冰刀鞋') /* 換成閃電手套以後就跟別把一樣嚴 */ }, DT = 1 / 60, Z = { x: 0, z: 0 }, nm = (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; };
const seeded = f => { const o = Math.random; let s = 7; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; try { return f(); } finally { Math.random = o; } };
const mk = (id, ev) => {
  const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 31, kills: 60, wep: id, fighters: 0, camp: 1 }); s.set.auto = false; s.own = {}; for (const w of WEAPONS) s.own[w.id] = 1; Object.assign(s.up, { dmg: 15, aspd: 4 }); s.arm = { old: 1 }; s.seen = { ...s.seen, pl: ['dawn', 'dawn'] };
  const S = new Sim(s, ev || (() => { })); S.s.wep = id; S.stepArmy = S.stepPets = S.stepHare = S.stepButler = () => { }; S.syncWorkers = () => { }; S.workers.length = 0; S.hitPlayer = () => { }; /* 爆擊靠運氣，關掉才比得準 */ const rc = S.recalc; S.recalc = function () { rc.call(this); this.st.crit = 0; }; S.recalc(); return S;
};
const calm = S => { const p = S.p; p.hp = p.safe = 9; p.stun = p.rage = p.heat = 0; S.items.length = S.workers.length = S.hazards.length = 0; };
const put = (S, x, z) => { const p = S.p; p.x = p.px = x; p.z = p.pz = z; p.vx = p.vz = 0; };
/* 打王：記每一下 */
const king = id => { const S = mk(id), b = S.b, B = MAP.beast, h = S.hurt, R = { S, d: 0, n: 0, t: 0 }; S.killBeast = S.breakBars = S.stepBeast = S.dropSlice = () => { }; b.st = 'on'; b.t = 3; S.hurt = function (v, x, z, k, ...a) { if (k !== 0) return; b.hp = b.max * .9; h.call(S, v, x, z, k, ...a); R.d += b.max * .9 - b.hp; R.n++; b.hp = b.max * .9; b.sh = 0; }; R.gap = () => AH.gap(S.p, B, b.size); R.at = g => put(S, B[0], B[1] + 3 * b.size + g); R.step = q => { calm(S); b.cd = 9; b.st = 'on'; S.step(DT, q || Z); R.t += DT; }; return R; };
const circle = (p, c, w, A) => { let q = 1; return () => { const a = Math.atan2(p.x - c[0], p.z - c[1]), d = w() * 1.5; if (a * q > A) q = -q; return nm(Math.cos(a) * q + Math.sin(a) * d, -Math.sin(a) * q + Math.cos(a) * d); }; };

test('走著打王，和站著打得差不多', async t => { for (const W of WEAPONS) await t.test(W.name, () => seeded(() => {
  const run = mv => { const R = king(W.id), r = R.S.wep().reach, k = Math.max(.5, r * .6); R.at(k); for (let i = 0; i < 100; i++) R.step(); R.d = R.n = 0; const go = mv && circle(R.S.p, MAP.beast, () => k - R.gap(), .9); let gap = 0, n = 0, m = 0; for (let i = 0; i < 480; i++) { R.step(go && go()); if (R.n > n) { n = R.n; gap = 0; } else gap += DT; m = Math.max(m, gap); } return [R.d, m, R.n]; };
  const a = run(0), b = run(1); assert.ok(b[2] > 0, '走著完全沒打到'); if (BUMP[W.id]) return; assert.ok(b[0] > a[0] * .8, '走著只剩 ' + (b[0] / a[0] * 100 | 0) + '%'); assert.ok(b[1] < Math.max(3.3, a[1] + .8), '走著有 ' + b[1].toFixed(1) + ' 秒沒打到');
})); });

test('走著打一群小怪，和站著打得差不多', async t => { for (const W of WEAPONS) await t.test(W.name, () => seeded(() => {
  const run = mv => {
    const S = mk(W.id), p = S.p; S.s.wl = WILD.fresh(); S.s.wl.o = 1; S.wlR = null; S.b.info = { ...S.b.info, boss: false }; S.wildGo(); for (let i = 0; i < 50; i++) S.step(DT, Z); const w = S.wld; w.C = []; w.D = []; const M = S.st.pd * S.mix(0) * 1e6, C = [];
    for (let i = 0; i < 12; i++) { const q = i * 2.4, r = 1.15 * Math.sqrt(i + .5), c = WILD.add(S, 'bun', WILD.CX + Math.sin(q) * r, WILD.CZ + Math.cos(q) * r); c.st = 'go'; c.t = 0; c.hp = c.max = M; C.push([c, c.x, c.z]); } w.st = 'fight'; put(S, WILD.CX, WILD.CZ + 4.6); let d = 0, n = 0; const go = mv && circle(p, [WILD.CX, WILD.CZ], () => 4.6 - Math.hypot(p.x - WILD.CX, p.z - WILD.CZ), 9);
    for (let i = 0; i < 390; i++) { calm(S); w.st = 'fight'; w.D.length = 0; for (const [c, x, z] of C) { c.x = x; c.z = z; c.kx = c.kz = c.stun = 0; c.cd = 9; c.st = 'go'; } S.step(DT, go ? go() : Z); for (const [c] of C) { if (i > 90 && c.hp < M) { d += M - c.hp; n++; } c.hp = M; } } return [d, n];
  }; const a = run(0), b = run(1); if (BUMP[W.id]) { assert.ok(b[1] > 0, '走著完全沒打到'); return; } assert.ok(b[1] > 0, '走著完全沒打到'); assert.ok(b[0] > a[0] * .75, '走著只剩 ' + (b[0] / a[0] * 100 | 0) + '%');
})); });

const dummy = id => { const R = { n: 0, g: null }, S = R.S = mk(id, e => { if (e === 'dmyHit') { R.n++; if (R.g === null) R.g = R.gap(); } }), p = S.p; for (let i = 0; i < 30; i++) S.step(DT, Z); const q = R.q = DMY.place(S); R.gap = () => Math.hypot(p.x - q[0], p.z - q[1]) - DMY.RAD; R.step = v => { calm(S); S.b.st = 'dead'; S.b.t = -1e9; S.step(DT, v || Z); }; return R; };
test('稻草人：走過去還沒停就開打，從自己的射程開始', async t => {
  let far = 0, da = 0; { const { S, q } = dummy('blade'), rg = S.region(q[0], q[1]); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; let r = 1.4; for (; r < 11; r += .3) { const x = q[0] + Math.sin(a) * r, z = q[1] + Math.cos(a) * r; if (S.region(x, z) !== rg) break; put(S, x, z); S.clampPlayer(S.p); if (Math.hypot(S.p.x - x, S.p.z - z) > .05) break; } if (r > far) { far = r; da = a; } } }
  const sx = Math.sin(da), cz = Math.cos(da);
  for (const W of WEAPONS) await t.test(W.name, () => seeded(() => {
    let R = dummy(W.id); const r = R.S.wep().reach, w = Math.min(far - .3, r + 3), room = far - .3 - DMY.RAD; put(R.S, R.q[0] + sx * w, R.q[1] + cz * w); let on = null; for (let i = 0; i < 240 && !R.n; i++) { R.step({ x: -sx, z: -cz }); if (R.S.D.on && on === null) on = R.gap(); }
    assert.ok(on !== null && on > Math.min(r, room) - .5, '射程 ' + r.toFixed(1) + ' 卻到 ' + (on === null ? '-' : on.toFixed(1)) + ' 才開打'); if (!BUMP[W.id]) assert.ok(R.n > 0, '走過去沒打到');
    R = dummy(W.id); put(R.S, R.q[0] + sx * 1.9, R.q[1] + cz * 1.9); const go = circle(R.S.p, R.q, () => 2.1 - R.gap() - DMY.RAD, 9); for (let i = 0; i < 60; i++) R.step(); R.n = 0; for (let i = 0; i < 300; i++) R.step(go()); assert.ok(R.n > 0, '繞著走沒打到');
  }));
});
test('稻草人：手上拿東西、在別區、王在旁邊的時候，路過不會開打', () => seeded(() => {
  const R = dummy('bow'), S = R.S, D = S.D, W = S.wep(), q = R.q, at = d => { put(S, q[0], q[1] + d); return AH.dummy(S, D, W, q, d, true, DT); }; D.on = 0; S.b.st = 'dead'; assert.equal(at(2.2), 1); S.p.hand = { k: 'x', n: 1 }; assert.equal(at(2.2), 0); S.p.hand = null; const rg = S.region; S.region = (x, z) => z > q[1] + 1 ? 77 : 1; assert.equal(at(2.2), 0); S.region = rg; S.p.rage = 1; assert.equal(at(2.2), 0); S.p.rage = 0; S.p.stun = 1; assert.equal(at(2.2), 0);
}));
test('身體轉向：怪在前面就對著打，怪在背後就照走的方向，中間不會突然跳', () => seeded(() => {
  for (const id of ['blade', 'bow']) { const R = king(id), S = R.S, B = MAP.beast; R.at(.8); R.step(); const to = Math.atan2(B[0] - S.p.x, B[1] - S.p.z); assert.ok(Math.abs(AH.turn(AH.body(S, to + .6) - to)) < .01, '前面的沒對準'); let l = null; for (let d = -3.1; d <= 3.1; d += .02) { const w = to - d, k = AH.turn(AH.body(S, w) - w); if (l !== null && id === 'blade') assert.ok(Math.abs(k - l) < .06, '跳了一下'); l = k; } if (id === 'blade') assert.ok(Math.abs(AH.turn(AH.body(S, to + 3.12) - to - 3.12)) < .1, '倒著跑了'); }
}));
test('畫面外的不打', () => seeded(() => { const R = king('bow'), S = R.S; R.at(8); R.step(); assert.ok(AH.at(S, S.wep())); S._eye = { VP: 1, project: () => [1.4, 0] }; assert.equal(AH.at(S, S.wep()), null); S._eye = null; }));
