// 永久檢查：所有模型都不能有「翻面」和「疊面」。DIR=遊戲資料夾 node --test faces.test.js（不用瀏覽器、不用顯示卡，幾秒鐘）
// 主線決定留著的寫在 faces.known.json（名字：原因），修好就拿掉；多出新的就會擋下來。node faces.test.js list 印出全部
require('./dice.js');
const fs = require('fs'), vm = require('vm'), path = require('path'), { flips, overlaps, inside } = require('./faces.js');
const D = process.env.DIR || path.join(__dirname, '..'), files = [...fs.readFileSync(D + '/index.html', 'utf8').matchAll(/<script src="js\/([\w-]+)\.js"/g)].map(m => m[1]).filter(f => f !== 'main');
const any = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === 'width' || k === 'height' ? 40 : any(), apply: () => any(), set: () => true });
const box = { console, Math, Date, JSON, setTimeout, clearTimeout, performance: { now: () => 0 }, navigator: {}, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, document: { createElement: () => any(), addEventListener() { } }, addEventListener() { }, matchMedia: () => ({ matches: false }), Image: function () { }, btoa, atob, TextEncoder, TextDecoder }; box.window = box.self = box; vm.createContext(box);
vm.runInContext(files.map(f => fs.readFileSync(D + '/js/' + f + '.js', 'utf8')).join('\n;'), box); const ev = c => vm.runInContext(c, box), opt = c => { try { return ev(c); } catch (e) { return null; } }, Geo = ev('Geo');
const all = []; const add = (n, f) => { try { const r = f(); if (r) for (const g of Array.isArray(r) ? r : [r]) if (g && g.i && g.i.length) all.push([n, g]); } catch (e) { console.log('捏不出來', n, e.message); } }, one = f => () => { const g = new Geo(); f(g); return g; };
const GM = { mesh: g => ({ g, r: 1 }), gl: {}, meshes: [] };
const M = ev('buildModels')(GM); for (const k in M) if (M[k] && M[k].g) add('基本 ' + k, () => M[k].g);
for (const w of ev('WEAPONS')) for (let T = 0; T <= 5; T++) for (const pk of T < 5 ? ['--'] : ['--', 'aa', 'bb']) add('武器 ' + w.name + ' ' + T + '階' + pk, () => M.wgeo(w.id, T, pk));
const A = opt('ARM'); if (A) for (const k in A.geo) for (const T of [0, 3, 5]) add('道具 ' + k + ' ' + T, one(g => A.geo[k](g, T)));
const W = opt('WLK'); if (W) for (const id in W.G) for (const T of [0, 5]) add('武器造型 ' + id + ' ' + T, () => { const L = [new Geo(), new Geo()]; W.G[id](L[0], L[1], T, W.GLOW[T], (n, x, y, z, f) => { const a = new Geo(), b = new Geo(); f(a, b); L.push(a, b); }); return L; });
for (const [t, n] of [['FACM', '設施'], ['WILDM', '野區']]) { const F = opt(t); if (F) for (const k in F) add(n + ' ' + k, one(F[k][0])); }
const F = opt('FISHY'); if (F) ev('FISH').forEach((f, i) => add('魚 ' + f.name, () => F.kit.geo('f' + i)));
const O = opt('OUTFIT'); if (O) for (const a in O.LOOK || O.LOOKS || {}) for (const b in (O.LOOK || O.LOOKS)[a].g) add('衣服 ' + a + '/' + b, () => O.draw.geoOf(a + '/' + b));
const B = opt('BB'); if (B) B.BOOK.forEach((b, i) => add('獸王 ' + b.n, () => { const r = B.build({ i, key: 'b' + i }); return Object.entries(r.geos).map(([k, g]) => (g.part = k, g)); }));
{ const H = require('./headless.js')(D), old = new Set(Object.keys(M)); H.camp('dawn', 1); const N = H.names(); for (const [g, m] of H.rec) { const k = N.get(m); if (k && !m.abs && !old.has(k) && !/^ground/.test(k) && !all.some(q => q[0].split(' ')[1] === k)) add('現場 ' + k, () => g); } } // 工人、寶箱攤、樹王這些，遊戲開起來才捏的
const L = opt('LOOKS'); if (L) for (const k in L.def) { const q = L.def[k]; (Array.isArray(q) ? q : [q]).forEach((f, i) => { if (typeof f !== 'function') return; add('造型 ' + k + i, () => { const g = [new Geo(), new Geo(), new Geo()]; f(...g); return g; }); }); }
const out = {}; for (const [n, g] of all) { const f = flips(g), o = overlaps(g), v = /ground/.test(n) ? { bad: 0 } : inside(g), k = n + (g.part ? '/' + g.part : ''); const q = out[k] = out[k] || { flip: 0, over: 0, all: 0, in: 0 }; q.all += f.all; q.flip += f.bad; q.in += v.bad; q.at = q.at || (f.bad > 1e-3 && f.at) || (v.bad && v.at) || undefined; q.over += o.area; if (o.area && !q.oat) q.oat = o.at; }
const pc = (a, b) => +(a / b * 100).toFixed(1), bad = Object.entries(out).filter(([k, q]) => q.flip > Math.max(1e-3, q.all * .004) || q.in > 1e-3 || q.over > Math.max(8e-4, q.all * .002)).map(([k, q]) => ({ k, 翻面: pc(q.flip, q.all), 朝裡: pc(q.in, q.all), 疊面: pc(q.over, q.all), at: q.at, oat: q.oat })), line = b => b.k + ' | 翻面 ' + b.翻面 + '% 朝裡 ' + b.朝裡 + '% 在 ' + JSON.stringify(b.at || '') + ' | 疊面 ' + b.疊面 + '% 在 ' + JSON.stringify(b.oat || '');
/* faces.known.json：{ "名字開頭": "為什麼可以留" }，只放主線決定留著的 */
const kf = path.join(__dirname, 'faces.known.json'), known = fs.existsSync(kf) ? JSON.parse(fs.readFileSync(kf, 'utf8')) : {}, why = k => Object.keys(known).find(q => k === q || k.startsWith(q + ' '));
if (process.argv[2] === 'list') { console.log(Object.keys(out).length + ' 個模型，' + bad.length + ' 個有問題，其中 ' + bad.filter(b => why(b.k)).length + ' 個在已知清單'); for (const b of bad) console.log((why(b.k) ? '（已知）' : '★ ') + line(b)); }
else { const test = require('node:test'), assert = require('node:assert'); test('沒有新的翻面、朝裡和疊面', () => { const n = bad.filter(b => !why(b.k)); assert.equal(n.length, 0, '\n' + n.map(line).join('\n')); }); test('已知清單有沒有可以拿掉的（只提醒，不擋）', t => { for (const q of Object.keys(known)) if (!bad.some(b => b.k === q || b.k.startsWith(q + ' '))) t.diagnostic('修好了，可以從 faces.known.json 拿掉：' + q); }); }
module.exports = { bad, out, all };
