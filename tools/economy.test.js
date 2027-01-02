require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'); const { Bot, Sim, PADS, UPS } = require('./bot.js'); const { SaveCode } = globalThis.X;
if (typeof OW !== 'undefined') OW.C.off = true; // 野外自己的測試在 openwild.test.js
if (typeof NEST !== 'undefined') NEST.off = true; // 新玩家的第一群是野牛，血量算法不一樣，這裡比的是原本的巨獸
const big = (o = {}) => ({ v: 1, hv: 3, meat: 5e8, coin: 1.8e11, wood: 5e6, bone: 40, totem: 30, menu: 100, fish: [[3, 1], [2, 1]], wep: 'blade', adj: 1, stage: 200, hpFrac: 1, pads: Object.fromEntries(PADS.map(p => [p.id, 1])), paid: { pot: 1e6, sl2: 5e6 }, up: { dmg: 170, adm: 140, val: 70, price: 110, axe: 70, acnt: 26, crit: 20 }, perk: { pcoin: 3, pval: 2, pdmg: 4 }, pot: 18, stock: { cash: 5e5 }, fighters: 20, made: 99, sold: 999, kills: 260, camp: 1, best: 200, time: 7300.25, earned: 4e10, bonesEver: 90, rate: { m: 3e5, c: 1.1e7, w: 4e4 }, shop: [75, 61, 44, 31, 21, 14].map(l => ({ o: 1, h: 1, l, st: 9, cash: 1e6 })), star: 1, rank: 20, pick: 0, boon: { coin: 2, meat: 1 }, qs: [], trait: 1, work: { hall: { l: 7, p: { meat: 1e6 } }, dock: { l: 7, p: {} } }, res: { meat: 1e6, coin: 1e8, wood: 0 }, set: { snd: true, auto: true }, seen: {}, t: 1, ...o });
const J = o => JSON.parse(JSON.stringify(o));
test('經濟換算：等級都在、只換一次、備份是原樣、舊版玩過會重算', () => {
  const o = big(), s = new Sim(J(o)); assert.deepEqual(s.before, o); assert.ok(s.s.coin < 6e8 && s.s.coin > 1e5, 'coin ' + s.s.coin); assert.ok(s.s.meat < 5e7 && s.s.meat > 1e4); for (const k of ['up', 'pads', 'perk', 'boon', 'fish']) assert.deepEqual(s.s[k], o[k]); assert.equal(s.s.pot, 18); assert.equal(s.s.bone, 40); assert.deepEqual(s.s.shop.map(q => q.l), o.shop.map(q => q.l)); assert.equal(s.s.conv, 2);
  for (const d of s.padList()) assert.ok((s.s.paid[d.id] || 0) <= d.cost, d.id); assert.ok(s.s.work.hall.p.meat > 0 && s.s.work.hall.p.meat < 1e6);
  const a = J(s.save()), b = new Sim(J(a)); assert.equal(b.before, null); assert.equal(b.s.coin, a.coin); assert.equal(b.s.meat, a.meat); assert.equal(b.s.rate.c, a.rate.c);
  const c = SaveCode.decode(SaveCode.encode(a)), d = new Sim(c); assert.equal(d.before, null, '進度碼搬過去不會再換一次'); assert.ok(Math.abs(d.s.coin / a.coin - 1) < 1e-6);
  const e = SaveCode.decode(SaveCode.encode(o)), f = new Sim(e); assert.ok(f.before, '改版前的進度碼會換算'); assert.ok(Math.abs(f.s.coin / s.s.coin - 1) < .01);
  const old = { ...a, coin: a.coin + 5e10, time: a.time + 600 }, g = new Sim(J(old)); assert.ok(g.before, '拿去舊版玩過'); assert.ok(g.s.coin < 2e9);
});
test('經濟換算：新玩家和很小的進度幾乎不變，也不跳說明', () => {
  const n = new Sim(null); assert.equal(n.before, null); assert.equal(n.s.conv, undefined); const s = new Sim(J(big({ meat: 300, coin: 80, wood: 5, stage: 6, kills: 6, camp: 0, up: { dmg: 4 }, perk: {}, boon: {}, pot: 0, totem: 0, menu: 0, trait: 0, work: {}, paid: { market: 100 }, pads: { store: 1, furnace: 1, anvil: 1, table: 1, miner: 1, stall: 1, smith: 1, courier: 1, hauler: 1, street: 1 }, shop: [{ o: 1, h: 0, l: 0, st: 3, cash: 9 }] }))); assert.equal(s.s.conv, undefined); assert.ok(Math.abs(s.s.meat - 300) < 1 && Math.abs(s.s.coin - 80) < 1); assert.ok(Math.abs(s.s.paid.market - 100) < 1);
});
test('加成是相加的，一次升一段，數字看得到的跟算的一樣', () => {
  const s = new Sim(J(big())); const v0 = s.shopVal(0), k0 = s.st.coinK, dish = s.dishVal(); assert.ok(dish > 0); s.s.up.price = 130; s.recalc(); const add = UPS.find(u => u.id === 'price'); assert.ok(Math.abs((s.st.coinK - k0) - (add.f(130) - add.f(110))) < 1e-9); assert.ok(s.shopVal(0) > v0 && s.shopVal(0) < v0 * 1.2);
  const u = UPS.find(q => q.id === 'dmg'); s.s.meat = 1e12; const c = s.cost(u), m = s.has('meat'); assert.ok(s.buy(u)); assert.equal(s.lv('dmg'), 171, '升級一次就是一級'); assert.ok(Math.abs(m - c - s.has('meat')) < 1);
  const M = { cur: 'coin', base: 400, c: [.6, 4.2] }; s.s.rate.c = 0; assert.equal(s.stepTo(M, 110), 111); s.s.rate.c = 1e12; assert.equal(s.stepTo(M, 110), 120); assert.equal(s.stepTo(M, 5), 6); assert.equal(s.stepTo({ ...M, max: 20 }, 12), 13);
  s.eco = { coinP: .1 }; const p = s.st.coinP; s.recalc(); assert.ok(s.st.coinP > p && s.st.coinP / p < 1.1 + 1e-9, '永久加成越多越平緩'); s.s.rate.c = 12345; assert.equal(s.fairPrice(100), 1300000);
});
test('離線：有上限，回來會說最多幾小時', () => { const s = new Sim(null); s.s.pads.hauler = 1; s.s.rate = { m: 10, c: 10, w: 0 }; const a = s.offline(3600), b = s.offline(99 * 3600), c = s.offline(4 * 3600); assert.equal(a.cap, 0); assert.equal(b.cap, 4); assert.equal(b.c, c.c); });
test('收帳員不會一直繞圈，錢會進錢箱', () => { const s = new Sim(null); for (const p of ['store', 'furnace', 'anvil', 'table', 'stall', 'street', 'hauler', 'cashier', 'porter']) s.s.pads[p] = 1; s.s.shop.forEach(q => { q.o = q.h = 1; q.st = 20; }); s.load(s.s); s.s.set.auto = false; for (let t = 0; t < 240; t += .05) s.step(.05, { x: 0, z: 0 }); assert.ok(s.s.coin > 200, '四分鐘只收到 ' + s.s.coin); });
test('搬家後巨獸比較耐打，現有進度這座營地不變', () => { const s = new Sim(J(big())), h = s.b.max; assert.equal(s.s.cold, undefined); s.migNeed = () => [['', 1, 1, '']]; assert.ok(s.migrate()); assert.ok(s.s.cold > 1); const n = new Sim(null); assert.ok(s.b.max > n.b.max * 1.05 && h > 0); });
test('設施的價格跟著收入換，寶箱不再花錢', () => {
  const o = big({ rate: { m: 1e6, c: 9e9, w: 4e3 }, fac: { c: { train: 5.4e11, stage: 6e11 }, drill: 'pow' }, ch: { n: 3, m: 0, d: 0, q: [0, 0, 0, 0], f: 0, w: -1, au: 0, e: 9e9, b: [] } }); delete o.pads.f_stage; o.up.ftrain = 5; const s = new Sim(J(o)), sec = v => v / s.s.rate.c, d = s.padList().find(q => q.id === 'f_stage');
  assert.ok(Math.abs(sec(s.s.fac.c.train) / 60 - 1) < .1, '訓練場 ' + s.s.fac.c.train); if (d) assert.ok(Math.abs(sec(d.cost) / 66.7 - 1) < .1); assert.ok(s.s.ch.n >= 3); assert.equal(s.lv('ftrain'), 5); const u = UPS.find(q => q.id === 'ftrain'), c = sec(s.cost(u)); assert.ok(c > 10 && c < 400, '升級 ' + c + ' 秒'); const b = new Sim(J(s.save())); assert.equal(b.s.fac.c.train, s.s.fac.c.train);
});
test('每一隻獸王至少打 20 秒：剛換算的、火力超高的、大招和炸肉桶全開的都一樣', () => {
  for (const [stage, dmg, all] of [[13, 60, 0], [98, 200, 1], [304, 900, 1], [499, 5000, 1]]) {
    const o = big({ stage, camp: stage > 200 ? 1 : 0 }); o.up.dmg = dmg; o.up.adm = dmg; o.bm = null; const T = []; let t0 = -1; const s = new Sim(J(o), e => { if (e === 'roar' && s.b.info.boss) t0 = s.time; if (e === 'kill' && s.b.info.boss && t0 >= 0) { T.push(s.time - t0); t0 = -1; } }); s.s.set.auto = false;
    for (let t = 0; t < 150; t += .05) { const B = globalThis.MAP.beast; if (s.b.st === 'on') { s.p.x = s.p.px = B[0]; s.p.z = s.p.pz = B[1] + 3 * s.b.size + 1; s.p.hp = s.st.php; if (all) { s.might = 9; s.b.sh = 0; s.hurt(s.b.max / 60, B[0], B[1], 0); } } s.step(.05, { x: 0, z: 0 }); }
    assert.ok(T.length >= (all ? 2 : 1), '第 ' + stage + ' 隻：獸王打不完 ' + T); for (const v of T) assert.ok(v >= 19.9, '第 ' + stage + ' 隻附近的獸王只打了 ' + v.toFixed(1) + ' 秒');
  }
});
void fs; void path;
test('換算後又被舊版接去玩：換算過的錢、收入、造型進度不會再縮一次', () => {
  const s = new Sim(J(big())), a = J(s.save()); assert.ok(Array.isArray(a.em) && a.em[0] > 0);
  const same = new Sim({ ...J(a), time: a.time + 5 }); assert.ok(same.before); assert.ok(Math.abs(same.s.coin / a.coin - 1) < 1e-4 && Math.abs(same.s.meat / a.meat - 1) < 1e-4, '沒賺沒花就一樣多'); assert.ok(same.s.rate.c >= a.rate.c * .999);
  const more = new Sim({ ...J(a), time: a.time + 5, coin: a.coin + 5e9 }); assert.ok(more.s.coin >= a.coin * .999 && more.s.coin < a.coin + 5e8, '多賺的照舊價格換');
  const less = new Sim({ ...J(a), time: a.time + 5, coin: a.coin * .5 }); assert.ok(Math.abs(less.s.coin / a.coin / .5 - 1) < 1e-4, '在舊版花掉的就是花掉了');
});
