// 野外的層數：紀錄很高的人也爬得上去；打完王、回營地、重開都接著打；難度不看傷害的數字。node --test tools/floor.test.js
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), vm = require('vm');
const X = require('./bot.js'), V = n => vm.runInThisContext(n), { Sim, PADS, WEAPONS, freshState } = X, OW = V('OW'), Lay = V('Lay'), WILD = V('WILD'), MAP = V('MAP'); if (V("typeof NEST !== 'undefined'")) V('NEST').off = true;
const DT = 1 / 30, J = q => JSON.parse(JSON.stringify(q));
const seeded = f => { const o = Math.random; let s = 7; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; try { return f(); } finally { Math.random = o; } };
const mk = (b, o = {}, ev = () => { }) => { const s = freshState(); for (const p of PADS) if (!p.fac) s.pads[p.id] = 1; Object.assign(s, { stage: 31, kills: 60, wep: 'blade', fighters: 0, camp: 1 }, o); s.set.auto = false; s.own = {}; for (const w of WEAPONS) s.own[w.id] = 1; Object.assign(s.up, { dmg: 15, aspd: 4 }); s.arm = { old: 1 }; s.wl = WILD.fresh(); Object.assign(s.wl, { o: 1, b, m: b, c: b, cm: b }); const S = new Sim(s, ev); S.s.wep = 'blade'; S.recalc(); return S; };
const put = (S, k) => { const c = k === 'home' ? { x: MAP.storeIn[0], z: MAP.storeIn[1] } : Lay.now.cells[k]; S.p.x = S.p.px = c.x; S.p.z = S.p.pz = c.z; };
/* 一直打牛；calm：不讓王來 */
const go = (S, sec, calm) => { for (let t = 0; t < sec; t += DT) { const p = S.p; p.hp = S.st.php; if (calm && S.s.stage % 5 >= 3) S.s.stage -= 3; let b = null, q = 1e9; for (const r of S.ow.C) { const e = Math.hypot(r.x - p.x, r.z - p.z); if (r.hp > 0 && e < q) { q = e; b = r; } } S.step(DT, b && q > 1.5 ? { x: (b.x - p.x) / q, z: (b.z - p.z) / q } : { x: 0, z: 0 }); } };

test('紀錄第 131 層、傷害數字很小的存檔：從下一層接著打，而且爬得上去', () => seeded(() => {
  const S = mk(131); put(S, 'wild'); go(S, 1, 1); assert.equal(S.ow.L, 132); let n = 0; while (S.s.wl.c < 133 && n < 300) { go(S, 10, 1); n += 10; } assert.ok(S.s.wl.c >= 133, '打了 ' + n + ' 秒還在 ' + S.s.wl.c); assert.ok(n > 30, '太快了：' + n + ' 秒兩層');
}));
test('一層要倒幾隻只看層數：傷害變一百倍，需要的隻數一樣；越高越多', () => seeded(() => {
  const a = OW.need(132), S = mk(131); S.s.up.dmg = 400; S.recalc(); put(S, 'wild'); go(S, 1, 1); assert.equal(OW.need(S.ow.L), a); for (let L = 1; L < 400; L++) assert.ok(OW.need(L + 1) > OW.need(L)); assert.ok(OW.need(300) < 5000);
}));
test('打完王、回營地再久，層數和倒到一半的都留著', () => seeded(() => {
  const S = mk(41); put(S, 'wild'); go(S, 6, 1); const L = S.ow.L, f = S.s.wl.fp; assert.equal(L, 42); assert.ok(f > 20, '沒有算到 ' + f); put(S, 'home'); for (let t = 0; t < 60; t += DT) { S.p.hp = S.st.php; S.step(DT, { x: 0, z: 0 }); } assert.equal(S.s.wl.fp, f, '在營地不會變'); put(S, 'wild'); go(S, 1, 1); assert.equal(S.ow.L, L); assert.ok(S.s.wl.fp >= f);
  S.s.stage = 39; S.spawnBeast(false); assert.ok(S.b.info.boss); for (let t = 0; t < 30; t += DT) { S.p.hp = S.st.php; S.step(DT, { x: 0, z: 0 }); } assert.ok(S.ow.L >= L, '打王以後掉到 ' + S.ow.L);
}));
test('存檔、重開：接著同一層；舊存檔沒有那一格也照樣開', () => seeded(() => {
  const S = mk(41); put(S, 'wild'); go(S, 6, 1); const a = J(S.save()), T = new Sim(J(a), () => { }); put(T, 'wild'); go(T, .2, 1); assert.equal(T.ow.L, 42); assert.ok(T.s.wl.fp >= a.wl.fp); for (const bad of [undefined, null, 'x', -5, 1e9]) { const c = J(a); c.wl.fp = bad; if (bad === undefined) delete c.wl.fp; const U = new Sim(c, () => { }); put(U, 'wild'); go(U, .5, 1); assert.equal(U.ow.L, 42); assert.ok(Number.isFinite(U.s.wl.fp) && U.s.wl.fp <= OW.need(42)); assert.equal(U.s.wl.c, 41); }
}));
test('每五層有關主：打滿了還要打倒牠才過；最快二十秒，打得再輕也一定會過', () => seeded(() => {
  for (const [b, dmg] of [[4, 400], [4, 1], [24, 60]]) { const S = mk(b); S.s.up.dmg = dmg; S.recalc(); put(S, 'wild'); go(S, 2, 1); S.s.wl.fp = 1e9; let t0 = null, n = 0; while (S.s.wl.c === b && n < 120) { go(S, .5, 1); n += .5; if (S.ow.gk && t0 === null) t0 = S.time; assert.ok(!S.ow.gk || S.s.wl.c === b); } assert.ok(t0 !== null, '關主沒有來'); assert.equal(S.s.wl.c, b + 1, '沒有過'); const d = S.time - t0; assert.ok(d >= (b === 24 ? 27 : 19) && d < 75, '打了 ' + d.toFixed(1) + ' 秒'); }
}));
test('不是五的倍數的層：打滿就過，沒有關主', () => seeded(() => { const S = mk(5); put(S, 'wild'); go(S, 1, 1); assert.equal(S.ow.L, 6); S.s.wl.fp = 1e9; S.ow.lt = 99; go(S, .2, 1); assert.equal(S.s.wl.c, 6); assert.ok(!S.ow.gk); }));
test('關主打到一半回營地、獸王來了：剩多少血記著，回來接著打，不會白打也不會卡住', () => seeded(() => {
  const S = mk(9); put(S, 'wild'); go(S, 2, 1); S.s.wl.fp = 1e9; go(S, 15, 1); assert.ok(S.ow.gk); const v = S.ow.gk.hp / S.ow.gk.max; assert.ok(v < .9); put(S, 'home'); for (let t = 0; t < 5; t += DT) S.step(DT, { x: 0, z: 0 }); assert.equal(S.ow.gk, null); assert.ok(!S.ow.C.some(c => c.gate)); put(S, 'wild'); go(S, 3, 1); assert.ok(S.ow.gk && S.ow.gk.hp / S.ow.gk.max <= v + 1e-6);
  const u = S.ow.gk.hp / S.ow.gk.max; S.s.stage = 39; S.spawnBeast(false); go(S, 2); assert.ok(!S.ow.C.some(c => c.gate)); S.b.hp = 0; S.killBeast(); go(S, 12, 1); assert.ok(S.ow.gk && S.ow.gk.hp / S.ow.gk.max <= u + 1e-6 || S.s.wl.c >= 10, '關主沒有回來');
}));
test('獎勵：每五層鯛魚燒 10 條、每十層 30 條，五十層正好 200 條；每一層只給一次', () => seeded(() => {
  let n = 0; for (let L = 1; L <= 50; L++) { const g = WILD.prize(L); if (g) n += g.d; assert.equal(!!g, L % 5 === 0); } assert.equal(n, 200); const got = [], S = mk(8, {}, (k, d) => { if (k === 'wildPrize') got.push(d.L + ':' + d.d); }); put(S, 'wild'); go(S, 1, 1); OW.rise(S); OW.rise(S); OW.rise(S); assert.deepEqual(got, ['10:30']); assert.equal(S.s.wl.cm, 11); const T = new Sim(J(S.save()), (k, d) => { if (k === 'wildPrize') got.push(d.L); }); put(T, 'wild'); go(T, 3, 1); assert.equal(got.length, 1);
}));
test('每十層攻擊力永久 +1%：加的不是乘的；舊紀錄一打開就有，鯛魚燒不重複給', () => seeded(() => {
  const a = mk(0), b = mk(131), c = mk(300); const g = S => S.fb && S.fb.pd || 0; assert.equal(OW.pw(a), 0); assert.ok(Math.abs(OW.pw(b) - .13) < 1e-9); assert.ok(Math.abs(OW.pw(c) - .3) < 1e-9); a.s.fit = J(b.s.fit); a.recalc(); assert.ok(Math.abs(b.st.pd / a.st.pd - (1 + g(a) + .13) / (1 + g(a))) < 1e-9);
  const S = mk(9); put(S, 'wild'); go(S, 1, 1); const p0 = S.st.pd; OW.rise(S); assert.ok(Math.abs(S.st.pd / p0 - (1 + g(S) + .01) / (1 + g(S))) < 1e-9, '過第 10 層要馬上變強');
}));
test('造型：25、50、100、200 層各一套，只看紀錄；舊玩家一打開就補給', () => seeded(() => {
  const O = V('OUTFIT'), L = O.LIST.filter(o => o.k === 'wild'); assert.deepEqual(L.map(o => o.n), [25, 50, 100, 200]); for (const [b, n] of [[24, 0], [25, 1], [131, 3], [200, 4]]) { const S = mk(b); for (let i = 0; i < 40; i++) S.step(DT, { x: 0, z: 0 }); assert.equal(L.filter(o => O.has(S, o.id)).length, n, b + ' 層'); const T = new Sim(J(S.save()), () => { }); assert.equal(L.filter(o => O.has(T, o.id)).length, n); } assert.equal(new Set(O.LIST.map(o => o.c)).size, O.LIST.length);
  for (const o of L) for (const k in O.LOOK[o.id].g) { const g = O.draw.geoOf(o.id + '/' + k); assert.ok(g.i.length > 0 && g.p.every(Number.isFinite), o.id + k); }
}));
test('每十層換一種帶頭，五種輪流；帶頭的那種最多', () => seeded(() => {
  assert.deepEqual([1, 11, 21, 31, 41, 51].map(OW.lead), ['cow', 'boar', 'ram', 'berry', 'nut', 'cow']); const N = {}; for (let i = 0; i < 5; i++) { const S = mk(12); put(S, 'wild'); go(S, 12, 1); for (const c of S.ow.C) N[c.k] = (N[c.k] || 0) + 1; } /* 一場會看運氣（44 場有 4 場野牛比較多），五場加起來才比 */ assert.equal(Object.entries(N).sort((a, b) => b[1] - a[1])[0][0], 'boar', JSON.stringify(N));
}));
test('第一次來從第 1 層開始；打倒野外的獸王，這一層多半格', () => seeded(() => {
  const N = mk(0); put(N, 'wild'); go(N, 1, 1); assert.equal(N.ow.L, 1); const S = mk(41); put(S, 'wild'); go(S, 1, 1); S.s.stage = 39; S.spawnBeast(false); go(S, 1); const f = S.s.wl.fp; S.b.hp = 0; S.killBeast(); assert.ok(S.s.wl.fp >= Math.min(OW.need(42), f + OW.need(42) / 2 - 1));
}));
test('野外的收入不會因為永久加成變多：除回來以後，跟沒有加成的時候一樣', () => seeded(() => {
  const a = mk(0), b = mk(300); for (const S of [a, b]) { S.s.fit = J(a.s.fit); S.recalc(); put(S, 'wild'); } assert.ok(b.st.pd > a.st.pd * 1.1); assert.ok(Math.abs(OW.even(b) * OW.refP(b) / OW.refP(a) - 1) < 1e-6); assert.equal(OW.even(a), 1);
}));
/* ---- 第一座小營地：沒有大野外，坐雪橇去的是原本那一種 ---- */
const OLD = L => L % 50 === 0 ? 60 : L % 25 === 0 ? 30 : L % 10 === 0 ? 15 : 0; /* 線上那張表（第 5 層是 4 顆碎的，另外算） */
test('第一座小營地：雪橇照舊給原本的獎勵，不算進爬層；搬了營地從第 1 層開始，原本的紀錄還在', () => seeded(() => {
  const s = freshState(); for (const q of PADS) if (!q.fac) s.pads[q.id] = 1; Object.assign(s, { stage: 50, kills: 90, camp: 0, wep: 'blade', fighters: 0 }); s.seen.pl = ['home']; s.set.auto = false; for (const w of WEAPONS) s.own[w.id] = 1; Object.assign(s.up, { dmg: 60, aspd: 10 }); s.arm = { old: 1 }; if (V("typeof NEST !== 'undefined'")) V('NEST').off = false; const got = []; let S; try { S = new Sim(s, (k, d) => { if (k === 'wildPrize') got.push([d.L, d.d || 0]); }); assert.equal(OW.has(), false, '第一座小營地不該有大野外'); const w = WILD.of(S); w.o = 1; const p0 = S.st.pd, f0 = S.s.fit.o; for (let t = 0; t < 90 && w.b < 27; t += DT) { const X0 = S.wld, p = S.p; p.hp = S.st.php; p.stun = 0; if (!X0.on) S.wildGo(); let b = null, q = 1e9; for (const c of X0.C) { if (c.st === 'dead' || c.t < 0) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < q) { q = d; b = c; } } S.step(DT, b && q > b.r + .9 ? { x: (b.x - p.x) / q, z: (b.z - p.z) / q } : { x: 0, z: 0 }); }
    assert.ok(w.b >= 25, '雪橇只打到 ' + w.b); assert.equal(w.c, 0); assert.equal(w.cm, 0); assert.equal(OW.pw(S), 0); S.recalc(); for (const o of V('OUTFIT').LIST.filter(o => o.k === 'wild')) assert.ok(!V('OUTFIT').has(S, o.id)); assert.deepEqual(got.map(q => q[0]), got.map((q, i) => (i + 1) * 5)); for (const [L, d] of got) assert.equal(d, OLD(L), '第 ' + L + ' 層');
  } finally { if (V("typeof NEST !== 'undefined'")) V('NEST').off = true; }
  const a = J(S.save()); a.camp = 1; const T = new Sim(a, () => { }); T.s.set.auto = false; assert.equal(OW.has(), true); assert.equal(T.s.wl.c, 0); assert.equal(T.s.wl.b, S.s.wl.b); put(T, 'wild'); go(T, 1, 1); assert.equal(T.ow.L, 1); OW.rise(T); assert.equal(T.s.wl.c, 1); assert.equal(T.s.wl.b, S.s.wl.b, '雪橇的紀錄不能變小');
}));
test('這一版之前就有的紀錄：第一次打開整個算進爬層，加成和造型馬上有，鯛魚燒不重複給；以後也不會再算一次', () => seeded(() => {
  for (const camp of [0, 1]) { const s = J(mk(0).save()); delete s.wl.c; delete s.wl.cm; Object.assign(s.wl, { b: 60, m: 60 }); s.camp = camp; const n = []; const S = new Sim(J(s), (k, d) => { if (k === 'wildPrize') n.push(d); }); assert.equal(S.s.wl.c, 60); assert.equal(S.s.wl.cm, 60); assert.ok(Math.abs(OW.pw(S) - .06) < 1e-9); assert.equal(n.length, 0); S.s.wl.b = 90; const T = new Sim(J(S.save()), () => { }); assert.equal(T.s.wl.c, 60); assert.equal(T.s.wl.b, 90); }
  const S = mk(0); assert.equal(WILD.fresh().c, 0); delete S.s.wl; S.wlR = null; assert.equal(WILD.of(S).c, 0);
}));
test('關主打到一半存檔重開：剩多少血記著；過了以後下一隻是滿的', () => seeded(() => {
  const S = mk(9); put(S, 'wild'); go(S, 2, 1); S.s.wl.fp = 1e9; go(S, 15, 1); assert.ok(S.ow.gk); const v = S.ow.gk.hp / S.ow.gk.max; assert.ok(v < .9); const T = new Sim(J(S.save()), () => { }); T.s.set.auto = false; put(T, 'wild'); let n = 0; while (!T.ow.gk && n++ < 150) go(T, .1, 1); assert.ok(T.ow.gk); assert.ok(T.ow.gk.hp / T.ow.gk.max <= v + .02, '血滿回去了'); OW.rise(T); assert.equal(T.s.wl.gh, undefined); assert.equal(T.ow.gf, 1);
}));
test('打關主的時候：先不來一大群；別的牛離主角有距離；關主不站在主角和鏡頭中間', () => seeded(() => {
  let rush = 0; const S = mk(4, {}, k => { if (k === 'owRush') rush++; }); S.s.up.dmg = 1; S.recalc(); put(S, 'wild'); go(S, 2, 1); S.s.wl.fp = 1e9; let n = 0; while (!S.ow.gk && n++ < 200) go(S, .1, 1); assert.ok(S.ow.gk); S.ow.pt = .01; rush = 0; go(S, 3, 1); let bad = 0, near = 0, m = 0; for (let i = 0; i < 20 && S.ow.gk; i++) { go(S, .5, 1); const g = S.ow.gk, p = S.p; if (!g) break; m++; if (g.z > p.z + .3 && Math.abs(g.x - p.x) < g.r * .8) bad++; near += S.ow.C.filter(c => c !== g && c.z > p.z && Math.hypot(c.x - p.x, c.z - p.z) < c.r + 1).length; } assert.ok(m > 10); assert.equal(rush, 0); assert.ok(bad <= m * .2, '擋在前面 ' + bad + '/' + m); assert.ok(near / m < 1.5, '太擠 ' + near / m);
}));
test('挑最近的武器：關主打得到就先打關主', () => seeded(() => {
  const S = mk(4); put(S, 'wild'); go(S, 2, 1); S.s.wl.fp = 1e9; let n = 0; while (!S.ow.gk && n++ < 200) go(S, .1, 1); const g = S.ow.gk; assert.ok(g); g.x = S.p.x + 2; g.z = S.p.z - 1; const L = V('ARM').near(S, S.p.x, S.p.z, 6); assert.ok(L.length > 1); assert.equal(L[0].wild, g); g.x = S.p.x + 30; assert.ok(V('ARM').near(S, S.p.x, S.p.z, 6).every(f => f.wild !== g));
}));
