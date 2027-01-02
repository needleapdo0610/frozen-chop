// 練習場的卡片不能再消失：站在稻草人旁邊，三種目標、大招充滿、換武器都要按得到；手機和電腦兩種寬度
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const D = path.join(__dirname, '..'), files = [...fs.readFileSync(D + '/index.html', 'utf8').matchAll(/src="js\/(\w+)\.js"/g)].map(m => m[1]).filter(f => f !== 'main');
const any = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === 'width' ? 40 : any(), apply: () => any(), set: () => true });
const box = { console, Math, Date, JSON, setTimeout, clearTimeout, performance: { now: () => Date.now() }, navigator: {}, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, document: { createElement: () => any(), addEventListener() { } }, addEventListener() { }, matchMedia: () => ({ matches: false }), Image: function () { }, btoa, atob, TextEncoder, TextDecoder }; box.window = box; box.globalThis = box; vm.createContext(box);
vm.runInContext(files.map(f => fs.readFileSync(D + '/js/' + f + '.js', 'utf8')).join('\n;') + '\n;if (typeof PACE !== "undefined") PACE.all = 1; globalThis.G_ = { Sim, Hud, MAP, PADS };', box); const { Sim, Hud, MAP, PADS } = box.G_;
const ctx = new Proxy({ measureText: s => ({ width: String(s).length * 12 }), createLinearGradient: () => ({ addColorStop() { } }), createRadialGradient: () => ({ addColorStop() { } }) }, { get: (t, k) => k in t ? t[k] : () => { }, set: (t, k, v) => { t[k] = v; return true; } });
for (const [w, h] of [[390, 844], [1280, 720]]) test('練習場的卡片都在：' + w + '×' + h, () => {
  const s = new Sim(null); for (const p of PADS) s.s.pads[p.id] = 1; s.s.stage = 40; s.s.kills = 60; s.s.set.auto = false; s.s.seen.big = 1; s.load(s.s); const view = { P: (x, y, z) => [w / 2 + (x - s.p.x) * 20, h / 2 + (z - s.p.z) * 14 - y * 14, 1], cam: { x: 0, z: 0 }, tex: {}, M: {}, g: any(), sim: s, mk: () => any() };
  const H = new Hud(s, view); H.I = () => { }; const go = (n = 1) => { for (let i = 0; i < n; i++) { s.p.x = MAP.dummy[0]; s.p.z = MAP.dummy[1] + 2; s.p.hp = 9; s.step(1 / 30, { x: 0, z: 0 }); H.update(1 / 30); H.modal = null; H.hits = []; H.w = w; H.h = h; H.drawFeed(ctx, h); if (H.quiet !== true) assert.fail('不在練習場裡'); } };
  go(60); const tap = id => { const q = H.hits.find(k => k.id === id); assert.ok(q, '沒有「' + id + '」'); assert.ok(q.x >= 0 && q.x + q.w <= w && q.y + q.h <= h, id + ' 出了畫面'); q.fn(); go(3); };
  assert.ok(s.D.on, '沒有開打'); for (const i of [1, 2, 0]) { tap('dt' + i); assert.equal(s.D.tg, i); go(60); assert.ok(s.D.n > 0, '打不到'); } tap('dr'); assert.ok(s.p.rage > 0, '大招沒開'); tap('dp'); assert.ok(H.hits.some(q => q.id === 'dwaxe'), '換武器沒打開');
  /* hud.js 的整張畫面也要真的呼叫它 */ assert.match(Hud.prototype.draw.toString() + fs.readFileSync(D + '/js/hud.js', 'utf8'), /!this\.quiet \|\| this\.sim\.D && this\.sim\.D\.on\) this\.drawFeed/);
});
