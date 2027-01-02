// 新開局（simple.js）：從零玩、隨時存檔讀檔、舊進度不動、搬營地、拿掉零件都不能壞
require('./dice.js');
const random = Math.random; let rnd = random; Math.random = () => rnd(); const seeded = n => { let q = n * 7919 + 13; return () => { q |= 0; q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const test = require('node:test'), assert = require('node:assert'); const { Bot, Sim } = require('./bot.js'); const J = q => JSON.parse(JSON.stringify(q));
const run = (s, b, sec) => { for (let t = 0; t < sec; t += 1 / 20) s.step(1 / 20, b.input(1 / 20)); };
test('新玩家：15 秒內第一次擴地，先自己動手，工人一個一個來，最後村子自己會動', () => {
  for (const n of [1, 2]) { rnd = seeded(n); const T = {}; let s, steps = []; s = new Sim(null, (e, d) => { if (!s) return; const k = e === 'grow' ? 'land' + d.n : e === 'build' || e === 'hire' ? d.id : e; T[k] ??= s.s.time; if (e === 'tent') steps.push([s.s.time, d.u]); if (e === 'nestJob' && d.last) T.done = s.s.time; }); assert.equal(Lay.key(s.s), 'home'); run(s, new Bot(s), 1320);
    assert.ok(T.land1 < 15, '第一次擴地 ' + T.land1); assert.ok(T.kill < 60); assert.ok(T.table < 90, '第一個幫手 ' + T.table); assert.ok(T.land5 > 390 && T.land5 < 900, '第五次擴地 ' + T.land5);
    const J = NEST.JOBS.map(k => T[k]); assert.ok(J[0] > 100 && J[0] < 300, '第一個工人 ' + J[0]); for (let i = 1; i < J.length; i++) assert.ok(J[i] - J[i - 1] >= 99, NEST.JOBS[i] + ' 太快接手 ' + (J[i] - J[i - 1])); assert.ok(T.done > 600 && T.done < 1200, '村子自己會動 ' + T.done); assert.ok(T.stall > T.done && T.stall < 1320, '升級攤 ' + T.stall);
    assert.ok(steps.length >= 14, '變強 ' + steps.length + ' 次'); assert.ok(new Set(steps.map(q => q[1])).size === 4); }
});
test('開局任何時候存檔再讀，擴過的地、蓋好的東西、軍帳都還在', () => {
  rnd = seeded(3); let s = new Sim(null); for (let i = 0; i < 24; i++) { run(s, new Bot(s), 25); const a = J(s.save()), b = new Sim(J(a)); assert.equal(Lay.key(b.s), 'home'); assert.deepEqual(J(b.s.pads), J(s.s.pads)); assert.deepEqual(J(b.s.paid), J(s.s.paid)); assert.equal(b.s.tent, s.s.tent); assert.deepEqual(b.s.up, s.s.up); assert.ok(b.wealth >= s.wealth * .999, '肉變少 ' + s.wealth + '→' + b.wealth); { const n = NEST.lands(b.s); for (let i = 1; i <= n; i++) assert.ok(a.pads['land' + i]); }; s = b; }
  assert.ok(NEST.lands(s.s) >= 4, '一直重開也要玩得下去，擴了 ' + NEST.lands(s.s)); // 每次重開機器人都從頭走
});
test('玩過的人照舊在原本的地圖，拿不到小營地', () => {
  const old = { v: 1, meat: 60, stage: 2, kills: 2, pads: { tower: 1, store: 1, stall: 1 }, up: { dmg: 3 }, time: 90, seen: { move: 1 } }, s = new Sim(J(old)); assert.equal(Lay.key(s.s), 'dawn'); assert.ok(!Object.keys(s.s.pads).some(k => /^land/.test(k))); assert.ok(!s.padList().some(p => /^(land|tent)/.test(p.id))); assert.equal(s.s.tent, undefined);
});
test('小營地搬得走，下一座是原本的營地', () => {
  rnd = seeded(5); const s = new Sim(null); run(s, new Bot(s), 300); s.s.stage = Math.max(s.s.stage, 60); s.s.kills = 60; for (const p of ['stall', 'street', 'market']) s.s.pads[p] = 1; s.load(J(s.save())); assert.equal(Lay.key(s.s), 'home'); assert.ok(NEST.lands(s.s) >= 5, '開了市場卻沒有地'); s.migNeed = () => []; const b0 = s.s.bone; if (s.migrate()) { assert.equal(s.s.camp, 1); assert.notEqual(Lay.now, NEST.L); assert.ok(s.s.bone > b0); run(s, new Bot(s), 90); assert.ok(s.s.kills > 0 || s.s.stage > 0); } else assert.fail('搬不走 ' + JSON.stringify(s.migNeed()));
});
test('拿掉零件：小營地的進度回到原本的地圖，東西都在', () => {
  rnd = seeded(6); const s = new Sim(null); run(s, new Bot(s), 300); const a = J(s.save()), vm = require('vm'), fs = require('fs'), D = require('path').join(__dirname, '../'); const src = [...fs.readFileSync(D + 'index.html', 'utf8').matchAll(/<script src="js\/(\w+)\.js"/g)].map(m => m[1]).filter(f => f !== 'main' && f !== 'simple' && fs.existsSync(D + 'js/' + f + '.js')).map(f => fs.readFileSync(D + 'js/' + f + '.js', 'utf8')).join('\n;');
  const box = vm.createContext({ console, Math, Date, JSON, setTimeout, clearTimeout, performance, btoa, atob, TextEncoder, TextDecoder, nestSave: JSON.stringify(a) }); const r = JSON.parse(vm.runInContext(src + ';{ const s = new Sim(JSON.parse(nestSave)); for (let i = 0; i < 200; i++) s.step(1 / 20, { x: 0, z: -1 }); globalThis.nestR = { key: Lay.key(s.s), up: s.s.up, pads: s.s.pads, w: s.wealth }; } JSON.stringify(nestR)', box));
  assert.equal(r.key, 'dawn'); assert.ok(r.pads.table && r.pads.hauler); assert.equal(r.up.dmg, a.up.dmg); assert.ok(r.w >= a.meat * .99);
});
test('門外是一大群野牛：一直很多頭、倒了馬上補、每五群才來一隻王', () => {
  rnd = seeded(7); const C = [], B = []; let down = 0, S; const s = S = new Sim(null, (e, d) => { if (e === 'cowDown') down += d.n; if (e === 'beastIn' && d.boss) B.push([d.stage ?? S.s.stage, S.s.time]); }); const b = new Bot(s); let bad = 0;
  for (let i = 0; i < 20 * 480; i++) { s.step(1 / 20, b.input(1 / 20)); if (i % 20 === 0 && s.b.herd) C.push(s.hd.C.length); if (s.b.st === 'on' && !!s.b.info.boss !== (s.s.stage % 5 === 4)) bad++; }
  C.sort((x, y) => x - y); assert.ok(C[C.length >> 1] >= 30, '場上 ' + C[C.length >> 1]); assert.ok(C[0] >= 6, '最少 ' + C[0]); assert.ok(down > 1200, '八分鐘倒了 ' + down); assert.equal(bad, 0); assert.ok(s.s.stage >= 5 && s.s.stage < 14, '第幾群 ' + s.s.stage);
  while (!s.b.herd) s.step(1 / 20, b.input(1 / 20)); s.hd.C.length = 0; for (let i = 0; i < 60; i++) s.step(1 / 20, { x: 0, z: 0 }); assert.ok(s.hd.C.length >= 30, '三秒只補到 ' + s.hd.C.length);
  const t0 = process.hrtime.bigint(); for (let i = 0; i < 1200; i++) s.step(1 / 60, b.input(1 / 60)); const ms = Number(process.hrtime.bigint() - t0) / 1.2e9; assert.ok(ms < 3, '一格規則 ' + ms.toFixed(2) + ' 毫秒');
});

test('小營地的進度：同一頁再載一次、開放順序被洗掉、很舊的格式，都打得開也不會多拿', () => {
  rnd = seeded(8); const s = new Sim(null), b = new Bot(s);
  for (const m of [3, 10, 16, 24]) {
    while (s.s.time < m * 60) s.step(1 / 20, b.input(1 / 20)); const a = J(s.save()); s.load(J(a)); const c = J(s.save()); assert.equal(c.pc.o, a.pc.o); assert.deepEqual(c.pads, a.pads); assert.deepEqual(c.up, a.up);
    const hit = J(a); hit.pc = { o: '', c: {}, l: -99 }; const r = new Sim(hit); assert.ok(r.s.pc.o.startsWith('bc')); for (const k of r.s.pc.o) assert.ok(a.pc.o.includes(k), m + ' 分多拿了 ' + k);
  }
  const o = J(s.save()); delete o.e2; delete o.e3; delete o.eco; delete o.pc; const q = new Sim(o); assert.ok(q.wealth >= 0 && NEST.lands(q.s) === NEST.lands(s.s)); run(q, new Bot(q), 60);
  /* 升級攤還沒蓋好，整理版的四張卡買不到，踩一次踏板也只給一樣 */
  if (typeof TRIM !== 'undefined' && !TRIM.off) { const n = new Sim(null), nb = new Bot(n); run(n, nb, 400); assert.ok(!n.s.pads.stall); n.s.meat = 1e6; assert.ok(!TRIM.L.some(g => TRIM.open(n, g) || TRIM.buy(n, g.id, 1))); assert.ok(Object.keys(n.s.up).every(k => ['dmg', 'acnt', 'adm', 'wspd'].includes(k)), Object.keys(n.s.up).join()); }
});

test('數字要小：打牛群跳出來的是一頭的傷害，巨刀不會提早好', () => {
  rnd = seeded(5); let s, big = 0, n = 0, knife = 0; s = new Sim(null, (e, d) => { if (!s) return; if (e === 'crewMade') knife = s.s.time; if (e === 'hit' && d.kind === 0 && s.b.herd) { n++; big = Math.max(big, d.d); } }); const b = new Bot(s); run(s, b, 300);
  assert.ok(n > 100 && big < 60, '五分鐘內打牛群一下 ' + big);
  /* 一次掃到很多頭：扣掉的血照舊，跳出來的只算一頭 */
  const SP = Sim.prototype, h0 = SP.hurt, seen = []; /* 掛在原型上：大野外出手時會換掉、刪掉那一隻身上的 hurt */ SP.hurt = function (d, ...a) { const e = s.ev; let q = 0; s.ev = (k, v) => { if (k === 'hit') q = v.d; return e.call(s, k, v); }; const r = h0.call(this, d, ...a); s.ev = e; if (q && a[2] === 0 && s.b.herd) seen.push(q / d / (1 + s.st.powl)); return r; }; try { for (let i = 0; i < 8 && seen.length < 40; i++) run(s, b, 30); } finally { SP.hurt = h0; } assert.ok(seen.length > 20 && Math.max(...seen) <= 3 * 1.5 * 1.5 * 1.5 + .01, '一頭最多是一刀的 ' + Math.max(...seen).toFixed(1) + ' 倍');
  s.s.time = 1800; s.s.crew.p = .99; s.step(1 / 20, { x: 0, z: 0 }); assert.ok(s.s.crew.p < .5); assert.equal(knife, 0);
});
