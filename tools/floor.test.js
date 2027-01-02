// 野外的層數：紀錄很高的人也爬得上去；打完王、回營地、重開都接著打；難度不看傷害的數字。node --test tools/floor.test.js
const test = require('node:test'), assert = require('node:assert'), vm = require('vm');
const X = require('./bot.js'), V = n => vm.runInThisContext(n), { Sim, PADS, WEAPONS, freshState } = X, OW = V('OW'), Lay = V('Lay'), WILD = V('WILD'), MAP = V('MAP'); if (V("typeof NEST !== 'undefined'")) V('NEST').off = true;
const DT = 1 / 30, J = q => JSON.parse(JSON.stringify(q));
const seeded = f => { const o = Math.random; let s = 7; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; try { return f(); } finally { Math.random = o; } };
const mk = (b, o = {}, ev = () => { }) => { const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 31, kills: 60, wep: 'blade', fighters: 0, camp: 1 }, o); s.set.auto = false; s.own = {}; for (const w of WEAPONS) s.own[w.id] = 1; Object.assign(s.up, { dmg: 15, aspd: 4 }); s.arm = { old: 1 }; s.wl = WILD.fresh(); Object.assign(s.wl, { o: 1, b, m: b }); const S = new Sim(s, ev); S.s.wep = 'blade'; S.recalc(); return S; };
const put = (S, k) => { const c = k === 'home' ? { x: MAP.storeIn[0], z: MAP.storeIn[1] } : Lay.now.cells[k]; S.p.x = S.p.px = c.x; S.p.z = S.p.pz = c.z; };
/* 一直打牛；calm：不讓王來 */
const go = (S, sec, calm) => { for (let t = 0; t < sec; t += DT) { const p = S.p; p.hp = S.st.php; if (calm && S.s.stage % 5 >= 3) S.s.stage -= 3; let b = null, q = 1e9; for (const r of S.ow.C) { const e = Math.hypot(r.x - p.x, r.z - p.z); if (r.hp > 0 && e < q) { q = e; b = r; } } S.step(DT, b && q > 1.5 ? { x: (b.x - p.x) / q, z: (b.z - p.z) / q } : { x: 0, z: 0 }); } };

test('紀錄第 131 層、傷害數字很小的存檔：從下一層接著打，而且爬得上去', () => seeded(() => {
  const S = mk(131); put(S, 'wild'); go(S, 1, 1); assert.equal(S.ow.L, 132); let n = 0; while (S.s.wl.b < 133 && n < 300) { go(S, 10, 1); n += 10; } assert.ok(S.s.wl.b >= 133, '打了 ' + n + ' 秒還在 ' + S.s.wl.b); assert.ok(n > 30, '太快了：' + n + ' 秒兩層');
}));
test('一層要倒幾隻只看層數：傷害變一百倍，需要的隻數一樣；越高越多', () => seeded(() => {
  const a = OW.need(132), S = mk(131); S.s.up.dmg = 400; S.recalc(); put(S, 'wild'); go(S, 1, 1); assert.equal(OW.need(S.ow.L), a); for (let L = 1; L < 400; L++) assert.ok(OW.need(L + 1) > OW.need(L)); assert.ok(OW.need(300) < 5000);
}));
test('打完王、回營地再久，層數和倒到一半的都留著', () => seeded(() => {
  const S = mk(41); put(S, 'wild'); go(S, 6, 1); const L = S.ow.L, f = S.s.wl.fp; assert.equal(L, 42); assert.ok(f > 20, '沒有算到 ' + f); put(S, 'home'); for (let t = 0; t < 60; t += DT) { S.p.hp = S.st.php; S.step(DT, { x: 0, z: 0 }); } assert.equal(S.s.wl.fp, f, '在營地不會變'); put(S, 'wild'); go(S, 1, 1); assert.equal(S.ow.L, L); assert.ok(S.s.wl.fp >= f);
  S.s.stage = 39; S.spawnBeast(false); assert.ok(S.b.info.boss); for (let t = 0; t < 30; t += DT) { S.p.hp = S.st.php; S.step(DT, { x: 0, z: 0 }); } assert.ok(S.ow.L >= L, '打王以後掉到 ' + S.ow.L);
}));
test('存檔、重開：接著同一層；舊存檔沒有那一格也照樣開', () => seeded(() => {
  const S = mk(41); put(S, 'wild'); go(S, 6, 1); const a = J(S.save()), T = new Sim(J(a), () => { }); put(T, 'wild'); go(T, .2, 1); assert.equal(T.ow.L, 42); assert.ok(T.s.wl.fp >= a.wl.fp); for (const bad of [undefined, null, 'x', -5, 1e9]) { const c = J(a); c.wl.fp = bad; if (bad === undefined) delete c.wl.fp; const U = new Sim(c, () => { }); put(U, 'wild'); go(U, .5, 1); assert.equal(U.ow.L, 42); assert.ok(Number.isFinite(U.s.wl.fp) && U.s.wl.fp <= OW.need(42)); assert.equal(U.s.wl.b, 41); }
}));
test('「新紀錄」只在這一趟真的往上爬了才寫；第一次來照火力挑一層', () => seeded(() => {
  const S = mk(5); put(S, 'wild'); go(S, 1, 1); assert.equal(OW.top(S), '野外第 6 層'); S.s.wl.fp = 1e6; S.ow.lt = 99; go(S, .2, 1); assert.match(OW.top(S), /新紀錄/); const N = mk(0); put(N, 'wild'); go(N, 1, 1); assert.ok(N.ow.L >= 1); assert.equal(N.s.wl.b, 0);
}));
