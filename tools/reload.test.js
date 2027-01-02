// 同一頁再載一次進度（輸入換機碼、切回舊分頁）：讀進去什麼樣子，出來就要什麼樣子
require('./dice.js');
/* 亂數固定下來，同一個版本每次跑都一樣。sim.js 一載入就把 Math.random 記住，所以要在載入前換 */
let seed = +process.env.SEED || 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const test = require('node:test'), assert = require('node:assert'); const { Sim, PADS, UPS, PACE } = require('./bot.js'); PACE.all = 0; if (typeof NEST !== 'undefined') NEST.off = true; // 小營地自己的在 simple.test.js
const cp = q => JSON.parse(JSON.stringify(q)), go = (s, n) => { for (let i = 0; i < n * 30; i++) s.step(1 / 30, { x: Math.sin(i / 50), z: Math.cos(i / 70) }); }, big = (st, camp = 0) => { const s = new Sim(null).save(), q = cp(s); q.stage = st; q.kills = st; q.camp = camp; q.time = 9000; for (const p of PADS) q.pads[p.id] = 1; for (const u of UPS) if (!u.hide) q.up[u.id] = 3; q.fighters = 9; delete q.pc; return q; };
for (const [n, st, camp] of [['新玩家', 0, 0], ['第 40 隻', 40, 0], ['第 160 隻、搬過家', 160, 1]]) test('玩過之後再載一次，開過的東西都還在：' + n, () => {
  const s = new Sim(st ? big(st, camp) : null, () => { }); go(s, 40); const a = cp(s.save()); s.load(cp(a)); const b = cp(s.save()); assert.equal(b.pc.o, a.pc.o); assert.deepEqual(b.pc.c, a.pc.c); if (st) assert.ok(a.pc.o.length > 10);
  for (const k of Object.keys(a)) if (!['time', 'last', 'ts', 't', 'rate'].includes(k)) assert.deepEqual(b[k], a[k], '再載一次之後 ' + k + ' 不一樣'); go(s, 5); assert.ok(cp(s.save()).pc.o.length >= a.pc.o.length);
});
test('已經被洗掉開放順序的存檔，一打開就還回來；正常的存檔不會被多開', () => {
  const s = new Sim(big(160, 1), () => { }); go(s, 5); const a = cp(s.save()), hit = cp(a); hit.pc = { o: 'bq', c: { b: 1, u: 2 }, l: 5 }; const r = new Sim(cp(hit), () => { }), o = r.s.pc.o; for (const c of a.pc.o) assert.ok(o.includes(c), '少了 ' + c); assert.ok(r.s.pc.c.b >= a.pc.c.b); const r2 = new Sim(cp(r.save()), () => { }); assert.equal(r2.s.pc.o, o);
  const el = cp(hit); el.pc.eh = 5; el.el = { h: 0, w: {} }; const e = new Sim(el, () => { }); assert.equal(e.s.el.h & 5, 5); assert.ok(!e.s.pc.eh);
  const f = new Sim(null, () => { }); f.s.kills = 30; f.s.pc = { o: 'bqcd', c: { b: 6, u: 40, t: 20 }, l: 100 }; const g = new Sim(cp(f.save()), () => { }); assert.equal(g.s.pc.o, 'bqcd');
});
test('更早版本的老玩家被洗掉開放順序：什麼設施都沒蓋，也一個都不少', () => { for (const k of [150, 300]) { const o = big(k, 0); for (const p in o.pads) if (/^f_/.test(p)) delete o.pads[p]; const s = new Sim(o, () => { }); go(s, 2); const a = cp(s.save()), hit = cp(a); hit.pc = { o: 'bqc', c: { b: 0 }, l: 5 }; const r = new Sim(hit, () => { }); for (const c of a.pc.o) assert.ok(r.s.pc.o.includes(c), k + ' 少了 ' + c); } });
test('新玩家被洗掉開放順序：打開跟原本一樣，不會多拿還沒開過的', () => {
  const { Bot } = require('./bot.js');
  const s = new Sim(null, () => { }), b = new Bot(s, {}); for (let t = 0; t < 22 * 60; t += .05) { s.step(.05, b.input(.05)); if (Math.abs(t % 420 - 419.99) > .026) continue;
    const a = cp(s.save()), k = Math.floor(a.kills / 5); if (!k) continue; const hit = cp(a); hit.pc = { o: '', c: {}, l: -99 }; const r = new Sim(cp(hit), () => { }), set = x => [...x].sort().join(''); /* 開放一分鐘只開一個；存檔時條件已經到、還在排隊的，補回來時先開了不算多拿 */ const due = PACE.LIST.filter(d => PACE.met(r.s, d)).map(d => d.c), more = set(r.s.pc.o).split('').filter(c => !a.pc.o.includes(c)); for (const c of a.pc.o) assert.ok(r.s.pc.o.includes(c), '第 ' + Math.round(t / 60) + ' 分少了 ' + c); assert.deepEqual(more.filter(c => !due.includes(c)), [], '第 ' + Math.round(t / 60) + ' 分多拿了條件沒到的');
    const n = new Sim(cp(a), () => { }); assert.equal(n.s.pc.o, a.pc.o); }
});
