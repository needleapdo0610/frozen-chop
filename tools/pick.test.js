'use strict';
require('./dice.js');
/* 升階獎勵任何時候都能選；一次買好幾級：不會多花、不會超過上限、連按不會按到別項 */
const { test } = require('node:test'), assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const D = path.join(__dirname, '..'), html = fs.readFileSync(path.join(D, 'index.html'), 'utf8'), names = [...html.matchAll(/<script src="js\/(\w+)\.js"/g)].map(m => m[1]).filter(f => !['main', 'cloud', 'keep'].includes(f));
globalThis.document = { createElement: () => mk(4, 64), getElementById: () => null, addEventListener() { } };
vm.runInThisContext(names.map(f => fs.readFileSync(path.join(D, 'js', f + '.js'), 'utf8')).join('\n') + ';globalThis.X={ROW,Game,PERKS,UPS,BOONS,MAP,rawCost,NAV,WEAPONS};', { filename: 'all.js' });
function ctx() { let f = 12; const g = { addColorStop() { } }, o = { measureText: t => ({ width: String(t).length * f * .9, actualBoundingBoxAscent: f, actualBoundingBoxDescent: 2 }), createLinearGradient: () => g, createRadialGradient: () => g, createPattern: () => g, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; return new Proxy(o, { get: (t, k) => k in t ? t[k] : () => { }, set: (t, k, v) => { if (k === 'font') f = parseFloat(/([\d.]+)px/.exec(v)?.[1] || 12); t[k] = v; return true; } }); }
function mk(w, h) { const c = ctx(); return { width: w, height: h, getContext: () => c, getContextData: () => new Uint8Array(w * h * 4) }; }
const ext = { vertexAttribDivisorANGLE() { }, drawElementsInstancedANGLE() { }, drawArraysInstancedANGLE() { } }, gl = () => new Proxy({ getExtension: n => n === 'OES_vertex_array_object' ? null : ext, getShaderParameter: () => true, getProgramParameter: (p, k) => k === 'L' ? true : 0, getUniformLocation: () => ({}), getAttribLocation: () => 0, getActiveUniform: () => ({ name: 'u' }), getParameter: () => 16, getShaderInfoLog: () => '', getProgramInfoLog: () => '', checkFramebufferStatus: () => 1, FRAMEBUFFER_COMPLETE: 1, LINK_STATUS: 'L' }, { get: (t, k) => k in t ? t[k] : /^[A-Z_0-9]+$/.test(String(k)) ? 1 : () => ({}) });
const game = (W = 390, H = 844) => {
  const g = new X.Game(gl(), null, mk), S = g.sim, s = S.s, c = ctx(); Object.assign(s, { stage: 60, meat: 1e7, coin: 1e7, wood: 1e6, time: 9999, kills: 60 }); for (const k of ['stall', 'mine', 'table', 'smith', 'street', 'market', 'forest']) s.pads[k] = 1; Object.assign(s.seen, { mn: 1, big: 1, pl17: 1, move: 1 }); S.recalc();
  const U = g.hud; g.calm = () => { U.title = U.pcB = null; U.nwq = []; U.toasts = []; S.p.hp = 9; }; g.d = () => U.draw(c, W, H, 2); g.run = n => { for (let i = 0; i < n; i++) { g.calm(); if (U.modal && !['boon', 'use'].includes(U.modal.k)) U.modal = null; g.step(1 / 30); } g.calm(); g.d(); };
  g.hit = id => [...U.hits].reverse().find(q => q.id === id); g.tap = id => { g.d(); const q = g.hit(id); assert(q, '沒有 ' + id + '：' + U.hits.map(k => k.id)); U.down(q.x + q.w / 2, q.y + q.h / 2); U.up(); g.d(); }; g.boss = () => { while (S.s.stage % 5 !== 4) S.s.stage++; S.spawnBeast(true); S.p.x = X.MAP.beast[0] + 1; S.p.z = X.MAP.beast[1] + 6; g.run(80); assert(S.b.info.boss && S.b.st !== 'dead', '獸王沒出來'); }; g.run(3); return g;
};
const three = [X.BOONS[0].id, X.BOONS[1].id, X.BOONS[2].id];
test('打王時也能選升階獎勵：不會自己跳出來，按了才出現在手邊，可以連著選，也可以先不選；打完會再拿出來', async () => {
  const beat = () => new Promise(r => setTimeout(r, 1));
  for (const [W, H] of [[390, 844], [360, 640], [844, 390], [1280, 800]]) {
    const g = game(W, H), S = g.sim, U = g.hud, s = S.s, at = [W, H].join('×') + ' ', k = () => X.ROW.st(U).k, sum = () => X.BOONS.reduce((a, b) => a + S.bo(b.id), 0); g.boss(); X.ROW.fold(U); g.run(12); s.pick = 3; s.rank = Math.max(s.rank, 5); s.offer = three.slice(); g.run(30); assert(!U.modal && k() !== 'pick', at + '自己跳出來');
    const q = g.hit('bnO'); assert(q && q.h >= 40 && q.w >= 120, at + '按鈕太小'); g.tap('bnO'); assert.equal(k(), 'pick'); assert(!U.modal, '不該再開視窗'); const t = S.time, n0 = sum(); g.run(25); assert(S.time > t, '遊戲不該停');
    for (let i = 0; i < 3; i++) { const b = g.hit('rw' + i); assert(b, at + '沒有第 ' + i + ' 張'); assert(b.w >= 60 && b.h >= 80 && b.x >= 0 && b.x + b.w <= W && b.y >= H * .4 && b.y + b.h <= H + 12, at + JSON.stringify([b.x, b.y, b.w, b.h])); }
    for (let i = 1; i <= 2; i++) { g.tap('rw1'); assert.equal(sum(), n0 + i); assert.equal(s.pick, 3 - i); await beat(); g.d(); assert(!g.hit('rw1'), at + '剛換的牌馬上就能按到'); if (k() !== 'pick') { g.run(12); if (k() !== 'pick') g.tap('bnO'); } g.run(25); }
    X.ROW.fold(U); g.run(12); assert.equal(s.pick, 1); assert(k() !== 'pick'); /* 打完再拿出來 */ S.b.t0 = -99; S.b.h0 = 1; for (let i = 0; i < 40 && S.b.info.boss; i++) { S.hurt(S.b.max, 0, -12, 1); g.run(8); } let seen = false; for (let i = 0; i < 60 && !seen; i++) { g.run(5); seen = k() === 'pick'; } assert(seen, at + '打完沒有再拿出來'); g.run(25); g.tap('rw0'); assert.equal(s.pick, 0); g.run(20); assert(!g.hit('bnO'));
  }
});
test('獸骨：×1、×10、×100、最多都不會多花，也不會超過上限；寫的價錢就是付的價錢', () => {
  const g = game(), S = g.sim, U = g.hud, s = S.s; for (const m of [1, 10, 100, 0]) for (const bone of [0, 1, 37, 5000, 184000, 3e7]) for (const u of X.PERKS) for (const l of [0, 3, 405]) {
    if (u.max && l > u.max) continue; U.setMult(m); U.hold = null; s.bone = bone; s.perk[u.id] = l; const q = U.pkBulk(u), full = u.max && l >= u.max; let want = 0; if (!full) for (let i = 0; i < q.n; i++) want += Math.ceil(X.rawCost(u, l + i)); const n = U.buyPk(u); assert(s.bone >= 0); assert(!u.max || S.plv(u.id) <= u.max); assert.equal(S.plv(u.id), l + n); if (full || bone < want) assert.equal(n, 0); else { assert.equal(n, q.n); assert.equal(bone - s.bone, want); } if (m) assert(n <= m); if (m === 0 && n && !u.max && n < 3000) assert(s.bone < Math.ceil(X.rawCost(u, l + n)), '最多沒有買到滿');
  }
});
test('用途那張卡：連按同一項，順序不動；按住越買越快；每一種素材、每一種畫面都放得下', () => {
  for (const [W, H] of [[390, 844], [360, 640], [320, 568], [844, 390], [667, 375], [1280, 800]]) for (const cur of ['meat', 'coin', 'wood', 'bone']) for (const m of [1, 10, 100, 0]) {
    const g = game(W, H), S = g.sim, U = g.hud, s = S.s; s.bone = 184000; U.setMult(m); U.modal = { k: 'use', cur }; g.d(); const L = U.hits.filter(q => q.fn && q.w < W * .9 && q.id !== 'usemore'), ids = () => U.hits.map(q => q.id).filter(q => q && !/^mx/.test(q)).join(); for (const q of L) assert(q.x >= 0 && q.y >= 0 && q.x + q.w <= W + 1 && q.y + q.h <= H + 1, [W, H, cur, q.id, q.y + q.h].join()); assert(g.hit('go')); assert(g.hit('mx10')); if (cur !== 'bone') continue;
    const a = ids(); for (let i = 0; i < 6; i++) g.tap('pdmg'); assert.equal(ids(), a); assert(S.plv('pdmg') >= Math.min(6, m || 6) || s.bone < 2e4); assert(U.gainTx(X.PERKS[0]).startsWith('升了 ' + S.plv('pdmg') + ' 級')); if (m !== 1) continue; const l = S.plv('pval'), q = g.hit('pval'); U.down(q.x + 9, q.y + 9); for (let i = 0; i < 90; i++) { U.update(1 / 30); g.d(); } U.up(); assert(S.plv('pval') - l > 60, '按住太慢 ' + (S.plv('pval') - l)); assert(s.bone >= 0);
  }
});
