// 固定亂數用：要在讀遊戲檔案之前換掉
require('./dice.js');
const random = Math.random; let rnd = random; Math.random = () => rnd(); const seeded = n => { let q = n * 7919 + 13; return () => { q |= 0; q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const test = require('node:test'), assert = require('node:assert'); const { Bot, Sim, PADS, UPS, PACE } = require('./bot.js'); const G = k => require('vm').runInThisContext(k), TRIM = G('TRIM');
/* 四張升級卡的等級加起來 */ const cards = S => TRIM.L.reduce((a, g) => a + TRIM.lvOf(S, g), 0);
/* 大部分測試看的是規則本身：開放順序先全部當作開了，兩個從頭玩的測試才照順序開 */ PACE.all = 1; if (typeof NEST !== 'undefined') NEST.off = true; // 小營地自己的測試在 simple.test.js
if (typeof OW !== 'undefined') OW.C.off = true; // 野外自己的測試在 openwild.test.js
test('照著指引玩 110 分鐘，流程不會卡住，東西一樣一樣開', T => { PACE.all = 0; T.after(() => { PACE.all = 1; }); const opens = [];
  const built = {}; let last = 0, worst = 0, sim; sim = new Sim(null, (e, d) => { if (!sim) return; if (e === 'paceOpen') opens.push(sim.s.time); if (e === 'build' || e === 'hire') built[d.id] ??= sim.s.time / 60; if (e === 'kill') { worst = Math.max(worst, sim.s.time - last); last = sim.s.time; } }); const bot = new Bot(sim);
  for (let t = 0; t < 110 * 60; t += 1 / 20) { sim.step(1 / 20, bot.input(1 / 20)); /* 機器人不會的任務，當作一分鐘做完一個 */ if (t % 60 < .049) { const q = sim.s.qs.find(q => q.a < q.n); if (q) { q.a = q.n; q.t = sim.time; } } }
  for (const [id, n] of G('TRIM_JOBS')) assert.ok(TRIM.jobHas(sim.s, id), n + ' 還沒有人接手'); assert.ok(sim.s.shop.every(q => q.o), '店沒開完'); for (const id of ['butler', 'market', 'pond', 'totem']) assert.ok(!built[id], id + ' 第一座就出現了'); assert.ok(cards(sim) > 100, '升級太少 ' + cards(sim)); for (let i = 1; i < opens.length; i++) assert.ok(opens[i] - opens[i - 1] >= 60, '兩樣擠在一起'); assert.ok(opens.filter(q => q < 3600).length >= 8, '第一小時開太少 ' + opens.length); assert.ok(built.hauler > 3 && built.hauler < 14, '搬肉的時間不對 ' + built.hauler); assert.ok(built.porter > 20 && built.porter < 50, '第一座全自動的時間不對 ' + built.porter); assert.ok(worst < 240, '單隻太久 ' + worst); assert.ok(sim.s.stage >= 40);
  const s = JSON.parse(JSON.stringify(sim.save())), b = new Sim(s); assert.equal(b.s.stage, sim.s.stage); assert.deepEqual(b.s.up, sim.s.up); assert.ok(b.wealth >= sim.wealth * (1 - 1e-9) && Math.abs(b.wealth / s.meat - 1) < 1e-9); /* 在路上的貨（雪橇、纜車、搬肉工手上）存檔時算回來，所以只會多不會少 */
  const perks = S => G('PERKS').reduce((a, u) => a + S.plv(u.id), 0), pk = perks(sim); const g = sim.boneGain(), b0 = sim.s.bone + sim.bonesD.reduce((a, b) => a + b.n, 0); assert.ok(g > 0, JSON.stringify(sim.migNeed())); assert.ok(sim.migrate()); assert.ok(sim.s.bone < b0 + g && perks(sim) > pk, '獸骨沒有換成永久加成'); assert.equal(sim.s.stage, 0); for (let t = 0; t < 150; t += 1 / 20) sim.step(1 / 20, bot.input(1 / 20)); assert.ok(sim.s.stage > 0); PACE.all = 1;
});
test('打到很遠數字也不會壞掉', () => { const s = new Sim(null); s.s.stage = 6000; Object.assign(s.s.up, { dmg: 3000, adm: 3000, val: 4000 }); s.s.fighters = 9; s.load(s.s); for (let i = 0; i < 2000; i++) s.step(1 / 20, { x: 0, z: -1 }); assert.ok(Number.isFinite(s.wealth) && Number.isFinite(s.b.max) && Number.isFinite(s.b.hp)); });
test('血條一條一條打：每條都有獎勵，多的傷害接著算，中途存檔讀回來一樣', () => {
  let n = 0, meat = 0; const s = new Sim(null, (e, d) => { if (e === 'layer') n += d.n; }); s.s.stage = 49; s.s.pads.street = 1; s.load(s.s); s.recalc(); const N = s.b.info.bars, one = s.b.max / N; assert.ok(N >= 20 && N <= 30, 'N ' + N); assert.equal(s.b.ly, N);
  s.st.crit = 0; s.b.ai = 99; s.b.st = 'on'; s.b.t0 = -99; s.b.h0 = 1; /* 不受「至少撐 20 秒」影響 */ const c0 = s.s.coin; s.hurt(one * 2.5, 0, -12, 0); assert.equal(n, 2); assert.equal(s.b.ly, N - 2); assert.ok(s.s.coin > c0); s.stepBeast(1 / 60); const b = new Sim(JSON.parse(JSON.stringify(s.save()))); assert.equal(b.b.ly, N - 2); assert.ok(Math.abs(b.b.hp / b.b.max - s.b.hp / s.b.max) < 1e-6);
  s.hurt(s.b.max * .5, 0, -12, 0); assert.ok(s.b.half && s.b.mv); s.hurt(s.b.max, 0, -12, 0); assert.equal(n, N); assert.equal(s.s.stage, 50); void meat;
});
test('八把武器：解鎖、換手、選路線、存檔都記得', () => {
  const { WEAPONS } = globalThis.X, L = []; const s = new Sim(null, e => { if (e === 'newWep') L.push(1); }); assert.equal(s.weps().length, 1); s.s.pads.forest = s.s.pads.gun = 1; assert.equal(s.weps().length, 3); s.s.kills = 60; assert.equal(s.weps().length, 8);
  for (const q of s.weps()) { if (q !== s.wep()) assert.ok(s.setWep(q.id)); assert.ok(UPS.some(u => u.id === q.up && u.tab === 9), q.id); } assert.equal(s.setPick('spear', 0, 'a'), false); s.s.up.lspear = 4; assert.ok(s.setPick('spear', 0, 'a')); assert.equal(s.pk({ id: 'spear' }, 0), 'a'); s.setWep('spear');
  const b = new Sim(JSON.parse(JSON.stringify(s.save()))); assert.equal(b.wep().id, 'spear'); assert.equal(b.pk({ id: 'spear' }, 0), 'a'); assert.equal(b.s.wq[1], 'staff');
});
test('還沒有林場時的舊進度讀得回來，也不會突然變難', () => {
  const old = { v: 1, meat: 5000, coin: 80, bone: 7, stage: 26, hpFrac: .5, pads: Object.fromEntries(PADS.filter(p => !['forest', 'jack', 'stoker', 'butler'].includes(p.id)).map(p => [p.id, 1])), paid: { tower: 3 }, up: { dmg: 20, adm: 18, acnt: 9, mag: 2 }, perk: { pdmg: 2 }, pot: 3, stock: { ore: 3, fin: 2, ain: 1, blade: 4, tbl: 5, raw: 2, dish: 1, cnt: 3, cash: 9 }, fighters: 9, made: 40, sold: 50, kills: 40, camp: 1, best: 30, time: 2000, earned: 9e5, bonesEver: 7, rate: { m: 40, c: 2 }, set: { snd: false, auto: true }, seen: { move: 1 }, t: 1 };
  const s = new Sim(JSON.parse(JSON.stringify(old))); assert.equal(s.s.stage, 26); assert.ok(s.s.wood < 3); assert.equal(s.s.set.snd, false); assert.equal(s.s.hv, 3); assert.deepEqual(s.s.up, old.up); assert.deepEqual(s.s.perk, old.perk); assert.deepEqual(s.s.pads, old.pads); assert.equal(s.s.pot, 3); assert.equal(s.s.bone, 7); assert.ok(s.s.meat > 0 && s.s.meat <= 5000 && s.s.coin > 0 && s.s.coin <= 80); const twice = new Sim(JSON.parse(JSON.stringify(s.save()))); assert.equal(twice.s.meat, s.s.meat); assert.equal(twice.s.adj, s.s.adj);
  assert.ok(s.padList().some(p => p.id === 'forest')); let sim = s; const bot = new Bot(sim); for (let t = 0; t < 1500; t += 1 / 20) sim.step(1 / 20, bot.input(1 / 20)); assert.ok(sim.s.pads.forest && sim.s.pads.jack && sim.s.pads.stoker, '林場沒開起來'); assert.ok(sim.s.stage > 30, '卡住 ' + sim.s.stage); const again = new Sim(JSON.parse(JSON.stringify(sim.save()))); assert.equal(again.s.adj, sim.s.adj); assert.ok(Number.isFinite(again.wealth));
});
test('三種武器都打得到巨獸也砍得了樹，獵槍隊站在後面', () => {
  for (const [w, r] of [['blade', 1.2], ['axe', 1.2], ['gun', 6]]) {
    const s = new Sim(null); s.s.pads.forest = s.s.pads.gun = s.s.pads.stall = 1; s.s.stage = 30; s.s.up.agun = 3; s.load(s.s); s.s.wep = w; assert.equal(s.wep().id, w); s.p.x = s.p.px = MAP.beast[0]; s.p.z = MAP.beast[1] + 3 * s.b.size + r; const h = s.b.hp; for (let i = 0; i < 60; i++) s.step(1 / 30, { x: 0, z: 0 }); assert.ok(s.b.hp < h, w + ' 打不到');
    s.p.x = s.p.px = MAP.trees[0][0]; s.p.z = s.p.pz = MAP.trees[0][1] + 1.2; for (let i = 0; i < 120; i++) s.step(1 / 30, { x: 0, z: 0 }); assert.ok(s.logSum > 0, w + ' 砍不到樹');
    for (let i = 0; i < 9; i++) s.addFighter(true); const d = (f) => { const q = s.slotPos(f); return Math.hypot(q[0] - MAP.beast[0], q[1] - MAP.beast[1]); }; const g = s.fighters.filter(f => s.isGun(f)); assert.equal(g.length, 3); assert.ok(Math.min(...g.map(d)) > 7);
  }
  const s = new Sim(null); s.s.wep = 'gun'; assert.equal(s.wep().id, 'blade'); assert.equal(s.setWep('gun'), false);
});
test('刀、斧、槍打滿都會進大招，時間到會結束，換武器會歸零', () => {
  for (const [w, r] of [['blade', 1.2], ['axe', 1.2], ['gun', 6]]) {
    const ev = []; const s = new Sim(null, (e) => ev.push(e)); s.s.pads.forest = s.s.pads.gun = 1; s.load(s.s); s.setWep(w); s.b.max = s.b.hp = 1e12; s.p.x = s.p.px = MAP.beast[0]; s.p.z = s.p.pz = MAP.beast[1] + 3 * s.b.size + r; let t = 0; for (; t < 20 && !s.p.rage; t += 1 / 60) { s.b.cd = 9; s.step(1 / 60, { x: 0, z: 0 }); } assert.ok(s.p.rage > 0 && t < 16, w + ' 沒進大招 ' + t);
    for (let k = 0; k < 330; k++) { s.b.cd = 9; s.step(1 / 60, { x: 0, z: 0 }); } assert.ok(ev.includes('rageEnd')); s.p.heat = 5; s.setWep(w === 'gun' ? 'axe' : 'gun'); assert.equal(s.p.heat, 0);
  }
});

test('商店街：站櫃台、收錢、請店員、擴店都會動，舊存檔也開得起來', () => {
  const s = new Sim(null); s.s.pads.store = s.s.pads.hauler = s.s.pads.street = 1; s.s.shop[0].o = 1; s.s.shop[0].st = 12; s.s.stage = 15; s.load(s.s); const put = (x, z, n) => { for (let i = 0; i < n * 30; i++) { s.p.x = s.p.px = x; s.p.z = s.p.pz = z; s.step(1 / 30, { x: 0, z: 0 }); } };
  const [X, Z] = [SHOPS[0].x, SHOPS[0].z]; put(X, Z - 1.1, 14); assert.ok(s.s.shop[0].cash > 0, '站櫃台沒賣出去'); assert.equal(s.s.coin, 0); put(X + 1.6, Z - 1.2, 3); assert.equal(s.s.coin > 0, true); s.s.coin = 1e4; put(X, Z - 3.15, 6); assert.equal(s.s.shop[0].h, 1); s.s.pads.forest = 1; s.s.wood = 1e6; assert.ok(TRIM.buy(s, 'vill', 10)); assert.ok(s.s.shop[0].l > 0, '村莊升級，店沒有變大'); const c = s.s.shop[0].cash; put(X, Z - 8, 10); assert.ok(s.s.shop[0].cash > c, '店員沒在賣');
  const lv = s.shopVal(0); s.s.shop[0].l++; assert.ok(s.shopVal(0) > lv); const o = JSON.parse(JSON.stringify(s.save())); delete o.shop; assert.equal(new Sim(o).s.shop.length, 6);
});
test('管家會自動買升級，也會付踏板，關掉就不買', () => {
  const mk = (auto) => { const ev = []; const s = new Sim(null, (e, d) => ev.push([e, d])); for (const p of PADS) s.s.pads[p.id] = 1; s.s.shop[0].o = s.s.shop[0].h = 1; s.s.meat = 1e6; s.s.coin = 1e5; s.s.wood = 1e5; s.s.set.auto = auto; s.load(s.s); for (let i = 0; i < 60 * 30; i++) s.step(1 / 30, { x: 0, z: 0 }); return [s, Object.values(s.s.up).reduce((x, y) => x + y, 0)]; };
  const [a, n] = mk(true), [b, m] = mk(false); assert.ok(n > 60, '管家只買了 ' + n); assert.ok(a.lv('dmg') > 10 && a.s.pot > 0 && a.s.shop[1].h); assert.equal(m, 0); assert.equal(Object.keys(b.s.up).length, 0);
});

test('成長是平緩的：收入不會越滾越快，也不會卡住，開局也不會變慢', () => { PACE.all = 1;
  /* 固定三組亂數、取中間值：單一輪運氣差很多，會時好時壞 */
  const run = (seed) => {
    rnd = seeded(seed); let last = 0; const ks = [], at = []; const s = new Sim(null, (e) => { if (e === 'kill') { ks.push(s.time - last); last = s.time; } }), bot = new Bot(s);
    for (let t = 0, k = 1; t < 60 * 60; t += 1 / 20) { s.step(1 / 20, bot.input(1 / 20)); if (t >= k * 600) { at.push([s.s.rate.m, s.s.rate.c, s.st.pd, s.s.stage]); k++; } }
    rnd = random; return { at, tail: ks.slice(-20).reduce((a, b) => a + b, 0) / 20 };
  };
  const L = [1, 2, 3].map(run), mid = f => L.map(f).sort((a, b) => a - b)[1];
  for (const i of [0, 1, 2]) { const g = k => mid(q => q.at[k][i] / Math.max(1e-9, q.at[k - 1][i])), z = g(5 - 1), m = [1, 2, 3, 4].map(k => g(k).toFixed(1)); assert.ok(z < 4 && z > .8, '最後十分鐘成長 ' + i + '：' + m); assert.ok(z < Math.max(2.5, g(1)), '越滾越快 ' + i + '：' + m); assert.ok(i > 1 || mid(q => q.at[4][i]) < 1e5, '50 分鐘就賺太多'); }
  const st = [1, 2, 4].map(k => mid(q => q.at[k][3])); assert.ok(st[0] >= 17 && st[1] >= 30, '開局太慢：20、30、50 分鐘到第 ' + st + ' 隻');
  const tail = mid(q => q.tail); assert.ok(tail > 6 && tail < 60, '後期一隻 ' + tail);
  for (const u of UPS.filter(q => !q.max)) { assert.ok(u.c, u.id + ' 價格還是指數'); assert.ok(u.f(200) / u.f(100) < 2 ** 1.45, u.id + ' 強度還是指數'); }
});
test('夥伴：五種動物都會做事，存檔讀得回來', () => {
  const ev = {}; const s = new Sim(null, e => { ev[e] = (ev[e] || 0) + 1; }); for (const p of PADS) s.s.pads[p.id] = 1; s.s.set.auto = false; s.s.shop.forEach(q => { q.o = q.h = 1; }); s.s.rate.c = 100; s.s.coin = 1e8; s.load(s.s); s.p.x = s.p.px = 9; s.p.z = s.p.pz = 5;
  s.step(1 / 30, { x: 0, z: 0 }); assert.equal(Object.keys(s.pets).length, 0); for (const id of ['pdog', 'pseal', 'pbear', 'pfox', 'powl']) s.buy(UPS.find(u => u.id === id)); assert.equal(s.lv('pfox'), 1);
  for (let i = 0; i < 30 * 50; i++) { if (i % 60 === 0) for (let k = 0; k < 20; k++) s.dropSlice(MAP.beast[0], MAP.beast[1] + 5, 5, 0); s.b.hp = s.b.max = 1e9; s.b.cd = 9; s.step(1 / 30, { x: 0, z: 0 }); } for (const k of ['dogGot', 'bearHit', 'foxGift']) assert.ok(ev[k] > 0, k + ' 沒發生'); assert.equal(Object.keys(s.pets).length, 5);
  assert.equal(new Sim(JSON.parse(JSON.stringify(s.save()))).lv('pbear'), 1);
});
test('補給：扣銀魚、有冷卻、立刻有效果，管家會留一份錢', () => {
  const s = new Sim(null); for (const p of PADS) s.s.pads[p.id] = 1; s.s.set.auto = false; s.s.shop[0].o = s.s.shop[0].h = 1; s.s.coin = 1e6; s.load(s.s); assert.equal(s.supList().length, 3); s.b.st = 'on'; s.b.hp = s.b.max = 1e6;
  const c = s.s.coin; assert.ok(s.supply('bomb')); assert.ok(s.s.coin < c); assert.equal(s.supply('bomb'), false); for (let i = 0; i < 40; i++) s.step(1 / 30, { x: 0, z: 0 }); assert.ok(s.b.hp < 9e5);
  assert.ok(s.supply('feast')); assert.ok(s.frenzy > 14); assert.ok(s.supply('ad')); assert.ok(s.rush > 20); s.s.coin = 0; s.supCd = {}; assert.equal(s.supply('feast'), false);
  s.s.set.auto = true; s.s.coin = 5e4; for (let i = 0; i < 300; i++) s.step(1 / 30, { x: 0, z: 0 }); assert.ok(s.s.coin >= s.supCost(SUPPLY[3]) * .7, '管家沒留 ' + s.s.coin);
});
test('市集：釣魚、拉竿兩倍、釣魚工、菜單、轉盤都會動', () => {
  const ev = []; const s = new Sim(null, (e, d) => ev.push([e, d])); for (const p of PADS) s.s.pads[p.id] = 1; s.s.pads.fisher = 0; s.s.set.auto = false; s.s.coin = 1e6; s.s.rate.c = 100; s.load(s.s); const put = (x, z, n) => { for (let i = 0; i < n * 30; i++) { s.p.x = s.p.px = x; s.p.z = s.p.pz = z; s.b.cd = 9; s.step(1 / 30, { x: 0, z: 0 }); } };
  const fish = () => ev.filter(q => q[0] === 'fish'); put(MAP.pond[0] + 1.8, MAP.pond[1] - .6, 20); const n = fish().length; assert.ok(n >= 3, '只釣到 ' + n); s.fs.st = 2; s.fs.t = .9; s.fs.f = null; s.fs.big = 0; assert.ok(s.act()); assert.ok(fish().pop()[1].good); assert.ok(s.fishN() > 0 && s.st.coinMul > 1);
  put(...MAP.home, 20); assert.equal(fish().length, n + 1); s.s.pads.fisher = 1; put(...MAP.home, 15); assert.ok(fish().length > n + 1); const v = s.dishVal(), m0 = s.s.menu || 0; s.s.pads.forest = 1; s.s.wood = 1e7; assert.ok(TRIM.buy(s, 'vill', 10)); assert.ok(s.s.menu > m0, '村莊升級，菜單沒有跟著長'); assert.ok(s.dishVal() > v);
  for (let k = 0; k < 24; k++) { put(...MAP.wheelIn, .1); const c = s.s.coin; assert.ok(s.act(), '轉不動'); assert.ok(s.s.coin < c); put(...MAP.wheelIn, 3.4); s.wh.cd = 0; } const P = ev.filter(q => q[0] === 'prize'); assert.equal(P.length, 24); assert.ok(new Set(P.map(q => q[1].id)).size >= 4);
  const o = new Sim(JSON.parse(JSON.stringify(s.save()))); assert.equal(o.s.menu, s.s.menu); assert.equal(o.fishN(), s.fishN());
});
test('獸王殺傷力慢慢變高，不是指數；血量可以一直升', () => {
  const { beastPow } = require('./bot.js'); const P = [4, 24, 49, 99, 199].map(q => beastPow(q)); for (let i = 1; i < 5; i++) assert.ok(P[i] > P[i - 1]); assert.ok(P[0] < 1.15 && P[3] < 5.5 && P[4] / P[3] < 2.4); assert.ok(beastPow(48, 0, false) < beastPow(49));
  const s = new Sim(null); for (const p of PADS) s.s.pads[p.id] = 1; s.s.set.auto = false; s.s.stage = 99; s.s.up.ahp = 20; s.load(s.s); const f = s.addFighter(true); f.st = 'run'; s.hitFighter(f, {}); assert.ok(f.max === 22 && f.hp < 19 && f.hp > 13);
  const n = (l, st) => { const q = new Sim(null); for (const p of PADS) q.s.pads[p.id] = 1; q.s.stage = st; q.s.up.ahp = l; q.load(q.s); return q.st.ahp / q.fpow; }; assert.ok(n(400, 104) < 13, '血升再多也會倒'); assert.ok(n(20, 104) > n(2, 104) * 2, '升血要有感'); // 挨幾下會倒
  const w = new Sim(null); for (const p of PADS) w.s.pads[p.id] = 1; w.s.set.auto = false; w.s.stage = 99; Object.assign(w.s.up, { acnt: 20, ahp: 11 }); w.s.fighters = 24; w.load(w.s); w.s.stock.tbl = 60; let lo = 99; for (let i = 0; i < 30 * 45; i++) { w.b.hp = w.b.max * .4; w.b.ai = 9; w.b.sh = 0; w.step(1 / 30, { x: 0, z: 0 }); lo = Math.min(lo, w.crew); } assert.ok(lo < 20, '獸王戰最少剩 ' + lo); w.s.stage = 100; w.spawnBeast(true); w.s.stock.tbl = 60; for (let i = 0; i < 30 * 60; i++) { if (i % 540 === 539) w.killBeast(); if (w.b.info.boss) w.s.stage++, w.spawnBeast(true); w.step(1 / 30, { x: 0, z: 0 }); } assert.ok(w.crew > 20, '補得回來');
});
test('難度：獸王冰甲要親手砍破，血打光會回營地，存檔不會卡住', () => {
  const ev = []; const s = new Sim(null, (e, d) => ev.push(e)); for (const p of PADS) s.s.pads[p.id] = 1; s.s.set.auto = false; s.s.stage = 24; s.load(s.s); s.b.max = s.b.hp = 1e6; s.b.cd = 99; s.b.t0 = -99; s.b.h0 = 1; s.hurt(4e5, 0, 0, 1); assert.ok(s.b.sh > 0 && ev.includes('armor')); const h = s.b.hp; s.hurt(1000, 0, 0, 1); assert.ok(h - s.b.hp <= 301, '冰甲沒擋住隊員');
  s.p.z = s.p.pz = MAP.beast[1] + 3 * s.b.size + 1.2; s.p.x = s.p.px = MAP.beast[0]; for (let i = 0; i < 300 && s.b.sh > 0; i++) { s.b.cd = 9; s.p.z = MAP.beast[1] + 3 * s.b.size + 1.2; s.step(1 / 30, { x: 0, z: 0 }); } assert.ok(ev.includes('armorBreak')); assert.ok(s.b.brk > 0);
  s.b.sh = 5; s.b.shM = 5; s.b.sht = 1; [s.p.x, s.p.z] = MAP.home; for (let i = 0; i < 60; i++) { s.b.cd = 9; s.step(1 / 30, { x: 0, z: 0 }); } assert.equal(s.b.sh, 0); // 不打也會自己化掉
  s.p.x = s.p.px = 0; s.p.z = s.p.pz = -11; s.p.stack = Array(200).fill(5); for (let i = 0; i < 5 && !ev.includes('down'); i++) s.hitPlayer({}); assert.ok(ev.includes('down')); assert.ok(s.p.z > 0 && s.p.hp === s.st.php && s.p.stack.length < 120); assert.equal(new Sim(JSON.parse(JSON.stringify(s.save()))).p.hp, 3);
});
test('林場：伐木工雇滿、玩家一直砍，永遠有樹', () => {
  const s = new Sim(null); for (const p of PADS) s.s.pads[p.id] = 1; s.s.set.auto = false; s.s.up = { njack: 5, wspd: 16, wcap: 12, cleave: 10, dmg: 30 }; s.load(s.s); s.s.wep = 'axe'; s.p.x = s.p.px = MAP.shedIn[0]; s.p.z = s.p.pz = MAP.shedIn[1]; let mn = 99;
  for (let i = 0; i < 30 * 90; i++) { let b = null, bd = 99; for (const t of s.trees) if (t.st === 'up' && t.hp > 0) { const d = Math.hypot(t.x - s.p.x, t.z - s.p.z); if (d < bd) { bd = d; b = t; } } s.p.logs.length = 0; s.step(1 / 30, b && bd > 1.6 ? { x: (b.x - s.p.x) / bd, z: (b.z - s.p.z) / bd } : { x: 0, z: 0 }); mn = Math.min(mn, s.trees.filter(t => t.st === 'up' && t.hp > 0).length); } assert.ok(mn >= 8, '最少只剩 ' + mn);
});

test('進度碼：早期、中期、後期、舊版存檔都能原封不動搬過去', () => {
  const { SaveCode, SAVE_HOME } = require('./bot.js'), L = [];
  for (const m of [.3, 8, 25]) { const s = new Sim(null), b = new Bot(s, { buy: 1 }); for (let t = 0; t < m * 60; t += .05) s.step(.05, b.input(.05)); L.push(s.save()); }
  const late = new Sim(JSON.parse(JSON.stringify(L[2]))); for (const p of PADS) if (!p.max || p.max > 0) late.s.pads[p.id] = late.s.pads[p.id] || 1; for (const u of UPS) late.s.up[u.id] = u.max ? u.max : 137; Object.assign(late.s, { stage: 400, best: 999, kills: 123456, meat: 9.87e15, coin: 1.23e11, bone: 4567 }); L.push(late.save());
  const old = JSON.parse(JSON.stringify(L[1])); delete old.hv; L.push(old);
  for (const st of L) {
    const code = SaveCode.encode(st), url = SaveCode.link(st), J = JSON.stringify(st, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Number(v.toPrecision(7)) : v); assert.ok(url.startsWith(SAVE_HOME + '#CHOP1.')); assert.ok(url.length < 6000, '網址太長 ' + url.length); assert.match(code, /^[\w.-]+$/);
    for (const t of [code, url, '幫你存好了：\n' + url + '\n快來玩', url.replace(/(.{60})/g, '$1\n')]) assert.equal(JSON.stringify(SaveCode.decode(t)), J);
    const a = new Sim(JSON.parse(J)), b = new Sim(SaveCode.decode(url)); assert.equal(a.s.stage, b.s.stage); assert.equal(a.s.kills, b.s.kills); assert.deepEqual(b.s.pads, a.s.pads); assert.deepEqual(b.s.up, a.s.up); assert.equal(b.s.meat, a.s.meat); assert.equal(b.s.hv, 3);
    for (let i = 1; i < 40; i++) assert.equal(SaveCode.decode(url.slice(0, Math.floor(url.length * i / 40))), null);
    for (let i = 0; i < 60; i++) { const k = SAVE_HOME.length + 7 + Math.floor((code.length - 16) * i / 60), c = url[k] === 'A' ? 'B' : 'A'; assert.equal(SaveCode.decode(url.slice(0, k) + c + url.slice(k + 1)), null); }
  }
  for (const t of ['', null, 'CHOP1..', 'CHOP1.AAAA.0000000', SAVE_HOME]) assert.equal(SaveCode.decode(t), null);
  const fake = SaveCode.encode({ v: 1, stage: 3 }), nan = SaveCode.encode({ ...L[1], meat: 'x' }); assert.equal(SaveCode.decode(fake), null); assert.equal(SaveCode.decode(nan), null);
});

test('管家：會留一份給玩家，踩踏板時不搶錢，可以指定先存哪一個', () => {
  const s = new Sim(null); for (const p of PADS) if (!p.fac) s.s.pads[p.id] = 1; Object.assign(s.s, { stage: 40, camp: 2 }); s.s.shop.forEach((q, i) => { if (i < 3) { q.o = q.h = 1; q.l = 8; } }); s.recalc(); TRIM.sync(s); s.s.wood = s.s.meat = s.s.coin = 0; const c0 = cards(s);
  const run = (sec, inc) => { for (let t = 0; t < sec; t += .05) { s.p.x = 0; s.p.z = -9; for (const k in inc) s.s[k] += inc[k] * .05; s.stepButler(.05); } }, shop = () => s.padList().find(d => d.cur === 'coin' && d.shop !== undefined);
  /* 店還沒開完：錢會留一份，也會一直買 */ assert.ok(shop(), '沒有店可以開'); run(20, { coin: 300 }); assert.ok(s.s.res.coin > 0, '沒有留給玩家'); run(600, { meat: 3e4, coin: 3e4, wood: 6e3 }); assert.ok(cards(s) > c0 + 30, '管家沒在買 ' + cards(s)); assert.ok(s.s.shop.every(q => q.o), '管家沒把店開完');
  /* 指定先存：不拿去買別的，存到了就買 */ s.s.shop[5].o = s.s.shop[5].h = 0; s.recalc(); s.s.coin = 0; s.step(.05, { x: 0, z: 0 }); const d = shop(); assert.ok(d); s.s.coin = 0; s.setTarget({ p: d.id }); const need = s.target().left; s.s.coin = need * .5; run(5, {}); assert.equal(s.s.coin, need * .5, '指定之後不拿去買別的'); s.s.coin = need * 1.01; run(1, {}); assert.ok(s.s.shop[5].o, '存到了沒有買'); assert.equal(s.s.tgt, null);
  s.s.shop[5].o = s.s.shop[5].h = 0; s.recalc(); const e = shop(); s.s.coin = 1e12; s.p.pad = e.id; const c = s.s.coin; for (let i = 0; i < 40; i++) s.stepButler(.05); assert.equal(s.s.coin, c, '站在踏板上不花那種錢');
  s.p.pad = null; s.s.set.keep = 2; s.s.coin = 1e6; run(1, {}); assert.equal(s.s.res.coin, 0); const j = JSON.parse(JSON.stringify(s.save())); assert.equal(new Sim(j).s.set.keep, 2); assert.ok(s.best(3).length > 0);
});
test('收帳：一趟收好幾家；滿級裝上收帳管，錢自己進錢箱', () => {
  const mk = n => { const s = new Sim(null); for (const p of ['store', 'furnace', 'anvil', 'table', 'stall', 'street', 'cashier', 'porter']) s.s.pads[p] = 1; s.s.up.ncol = n; s.s.shop.forEach((q, i) => { q.o = 1; q.cash = s.shopVal(i) * 60; }); s.recalc(); s.syncWorkers(); s.p.z = 0; return s; };
  for (const [n, sec] of [[0, 45], [3, 6]]) { const s = mk(n); for (let t = 0; t < sec; t += .05) s.step(.05, { x: 0, z: 0 }); assert.ok(s.s.shop.every((q, i) => s.bundles(i) < 25), n + ' ' + s.s.shop.map((q, i) => s.bundles(i))); assert.ok(s.s.coin > 0); }
});

test('隨身三把：自己排、換武器會留在格子裡、舊存檔照最近用的', () => {
  const s = new Sim(null); for (const p of PADS) s.s.pads[p.id] = 1; s.s.kills = 60; s.s.wq = ['bow', 'gun']; s.s.wep = 'bow'; s.load(s.s); assert.deepEqual(s.slots(), ['bow', 'gun', 'blade']);
  assert.ok(s.putSlot('staff', 2)); assert.deepEqual(s.slots(), ['bow', 'gun', 'staff']); s.setWep('hammer'); assert.deepEqual(s.slots(), ['hammer', 'gun', 'staff']); s.setWep('gun'); assert.deepEqual(s.slots(), ['hammer', 'gun', 'staff']);
  s.putSlot('twin', 1); assert.equal(s.wep().id, 'twin'); assert.deepEqual(new Sim(JSON.parse(JSON.stringify(s.save()))).slots(), ['hammer', 'twin', 'staff']);
});
test('獸王至少撐 20 秒：第 200 到 400 隻，火力再大也一樣', () => {
  for (const st of [199, 249, 299, 349, 399]) { const s = new Sim(null); s.s.stage = st; s.s.pads.street = 1; s.load(s.s); s.recalc(); assert.ok(s.b.info.boss, st + ' 不是獸王'); s.b.st = 'on'; let t = 0; const n = s.s.stage; while (s.s.stage === n && s.b.st === 'on' && t < 60) { s.b.ai = 99; s.time += .1; t += .1; s.hurt(s.b.max * .02, 0, -12, 1); } assert.ok(t >= 20 && t < 30, st + ' 只撐 ' + t.toFixed(1)); }
});
test('極光石：搬營地才有，能力和加成跟著走，武器等級不會不見', () => {
  const s = new Sim(null); s.s.stage = 72; s.s.up.lspear = 6; s.s.up.pdog = 3; s.boneGain = () => 20; assert.ok(s.migrate(s.campOffer()[0])); delete s.boneGain; assert.equal(s.s.au.n, 10); assert.equal(s.lv('lspear'), 6); assert.equal(s.lv('pdog'), 3); assert.equal(s.s.coin, 0);
  const { AUR } = globalThis.X; assert.ok(AUR.buyA(s, 'echo')); assert.ok(!AUR.buyA(s, 'dice')); assert.ok(AUR.buyP(s, 0)); const k = new Sim(JSON.parse(JSON.stringify(s.save()))); assert.deepEqual(k.s.au, s.s.au); assert.ok(AUR.reset(k)); assert.equal(k.s.au.n, 10); assert.ok(!AUR.canReset(k));
});
