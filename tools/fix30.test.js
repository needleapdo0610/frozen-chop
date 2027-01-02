// 12-30 驗收抓到的：拉遠時地面被切掉、時間倒退時介面整格掉、帶路箭頭頂著欄杆
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'); require('./bot.js'); const V = n => vm.runInThisContext(n), src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
test('鏡頭拉多遠，畫面最上面的地面都還在', () => {
  const C = V('Gfx.prototype.camera'), P = V('Gfx.prototype.project'); for (const asp of [.46, .75, 1.78, 2.16]) for (const d of [31, 45, 60, 77, 90, 110, 124, 140]) {
    const g = { eye: [0, 0, 0], VP: new Float32Array(16) }; C.call(g, 0, 0, 0, d, .80, .5585, asp); /* 從下往上找地面上剛好在畫面頂端的那一點，它的深度要在範圍裡 */
    let z = 0; while (P.call(g, 0, 0, z)[1] < 1 && z > -900) z -= .5; const Q = g.VP, w = Q[3] * 0 + Q[11] * z + Q[15], dep = (Q[10] * z + Q[14]) / w; assert.ok(dep < 1, '距離 ' + d + ' 的地面被切掉，深度 ' + dep.toFixed(3)); const near = (Q[10] * 0 + Q[14]) / (Q[15]); assert.ok(near > -1 && near < 1); }
});
test('時間不會倒著走，還沒開始的字不畫', () => { assert.match(src('main.js'), /if \(!\(raw > 0\) \|\| raw > 1\)/); assert.match(src('hud.js'), /for \(const t of V\.texts\) \{ if \(t\.t < 0\) continue;/); });
test('每座營地的每條路上，照著箭頭走都走得到', () => {
  const Lay = V('Lay'), LAYOUTS = V('LAYOUTS'), body = src('game.js').match(/const w = this\.wy = [\s\S]*?V\.goalV = n \? \[n\[0\], n\[1\]\] : \[g\.x, g\.z\];/)[0], step = new Function('Lay', 'S', 'V', body); const now = Lay.now, pads = new Proxy({}, { get: (o, k) => k === 'length' ? undefined : 1 });
  try { for (const id of Object.keys(LAYOUTS)) { Lay.use(LAYOUTS[id]); const L = Lay.now; for (const l of L.links) for (let i = 0; i < l.p.length - 1; i++) for (const t of [.2, .7]) for (const k of new Set([l.a, l.b, 'field', 'camp'])) { const c = L.cells[k], p = { x: l.p[i][0] + (l.p[i + 1][0] - l.p[i][0]) * t, z: l.p[i][1] + (l.p[i + 1][1] - l.p[i][1]) * t }, x0 = p.x, z0 = p.z, H = {}, S = { p, s: { pads } }, W = { goal: { x: c.x, z: c.z } }; let ok = false; for (let f = 0; f < 1500 && !ok; f++) { if (f % 5 === 0) step.call(H, Lay, S, W); const g = W.goalV, d = Math.hypot(g[0] - p.x, g[1] - p.z) || 1, s = Math.min(d, .2); p.x += (g[0] - p.x) / d * s; p.z += (g[1] - p.z) / d * s; Lay.confine(p, pads, .35); ok = Math.hypot(c.x - p.x, c.z - p.z) < 2.5; } assert.ok(ok, `${id} 從 ${x0.toFixed(1)},${z0.toFixed(1)} 走不到 ${k}，停在 ${p.x.toFixed(1)},${p.z.toFixed(1)}`); } } } finally { Lay.use(now || LAYOUTS.dawn); }
});
test('橫放手機的設定頁：按特效按鈕不會按到別的', () => {
  const Hud = V('Hud'), Sim = V('Sim'), s = new Sim(); s.s.pads.butler = 1; const cx = new Proxy({ measureText: t => ({ width: String(t).length * 9 }), createLinearGradient: () => ({ addColorStop() { } }) }, { get: (o, k) => k in o ? o[k] : () => { }, set: () => true });
  for (const [w, h] of [[844, 390], [667, 375], [390, 844], [1200, 720]]) { const H = new Hud(s, { stats: {}, texts: [], pops: {} }); H.I = () => { }; H.w = w; H.h = h; H.hits = []; H.modal = { k: 'set' }; H.drawModal(cx, w, h, { t: 0, b: 0, l: 0, r: 0 });
    const top = (x, y) => { let r = null; for (const q of H.hits) if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) r = q; return r && r.id; };
    for (const id of ['fxTrail', 'fxParts', 'fxBloom']) { const q = H.hits.find(a => a.id === id); assert.ok(q, w + '×' + h + ' 沒有 ' + id); for (const k of [.05, .5, .95]) for (const j of [.03, .5, .97]) assert.equal(top(q.x + q.w * k, q.y + q.h * j), id, w + '×' + h); } }
});
