'use strict';
require('./dice.js');
/* 看原始碼：同一個物件的同一個名字不能寫兩次，後面的會悄悄把前面的蓋掉 */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const J = path.join(__dirname, '..', 'js'), files = fs.readdirSync(J).filter(f => f.endsWith('.js'));
/* 字串和註解拿掉，括號才數得準 */
const strip = s => { let o = '', i = 0; const n = s.length; while (i < n) { const c = s[i]; if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; o += ' '; continue; } if (c === '/' && s[i + 1] === '/') { while (i < n && s[i] !== '\n') i++; continue; } if (c === '/' && /[=(,:;!&|?{}[\n]\s*$|return\s*$/.test(o.slice(-12) || '\n')) { i++; let k = 0; while (i < n && (s[i] !== '/' || k) && s[i] !== '\n') { if (s[i] === '\\') i++; else if (s[i] === '[') k = 1; else if (s[i] === ']') k = 0; i++; } i++; o += '0'; continue; } if (c === "'" || c === '"') { i++; while (i < n && s[i] !== c) { if (s[i] === '\\') i++; i++; } i++; o += "''"; continue; } if (c === '`') { i++; let d = 0; while (i < n && (s[i] !== '`' || d)) { if (s[i] === '\\') i++; else if (s[i] === '$' && s[i + 1] === '{') { d++; i++; } else if (s[i] === '}' && d) d--; i++; } i++; o += "''"; continue; } o += c; i++; } return o; };
const members = (s, at) => { const out = []; let d = 0, q = true; for (let i = at; i < s.length; i++) { const c = s[i]; if (d === 1 && q) { const m = /^\s*(?:async |get |set |\*)?([A-Za-z_$][\w$]*)\s*([:(,}])/.exec(s.slice(i, i + 80)); if (m && !/^(get|set) /.test(s.slice(i, i + 12).trim()) && !/^\s*[\w$]+: null\b/.test(s.slice(i, i + 60))) out.push(m[1]); /* 寫 null 的是留給別人填的位子 */ q = false; } if ('{[('.includes(c)) { d++; if (d === 1) q = true; } else if ('}])'.includes(c)) { d--; if (!d) return out; if (d === 1 && c === '}') q = true; } else if (c === ',' && d === 1) q = true; } return out; };
const OBJ = /(?:(?:const|let|var) ([A-Z][A-Z0-9_]*) = |Object\.assign\(([A-Z][A-Z0-9_]*), )\{/g;
const scan = src => { // 回傳 [物件.名字, 次數]；重寫前有先把舊的存起來（const o = X.名字）就是刻意包一層，不算
  const s = strip(src), N = {}, hit = (o, k) => { if (o === 'MAP') return; /* 地圖是資料，換營地本來就會改 */ const q = o + '.' + k; N[q] = (N[q] || 0) + 1; }; for (const m of s.matchAll(OBJ)) for (const k of members(s, m.index + m[0].length - 1)) hit(m[1] || m[2], k);
  for (const m of s.matchAll(/(?<![\w$.])([A-Z][A-Z0-9_]+)\.([A-Za-z_$][\w$]*) = (?:async )?(?:function\b|\([^()]*\) =>|[\w$]+ =>)/g)) { const re = new RegExp('(?:= |, |\\()' + m[1] + '\\.' + m[2].replace(/\$/g, '\\$') + '\\b(?!\\()'); if (!re.test(s.slice(Math.max(0, m.index - 400), m.index))) hit(m[1], m[2]); }
  return Object.entries(N).filter(q => q[1] > 1);
};
test('檢查本身抓得到：同名寫兩次會被找出來', () => { assert.deepEqual(scan('const AB = { slim(q) { return q; }, x: 1 };\nAB.slim = () => 2;'), [['AB.slim', 2]]); assert.deepEqual(scan('const AB = { slim(q) { return q; } };\n{ const o = AB.slim; AB.slim = q => o(q); }'), []); assert.deepEqual(scan('Object.assign(AB, { slim(q) { return q; } });\nAB.slim = () => 2;'), [['AB.slim', 2]]); assert.deepEqual(scan('const AB = {}; AB.f = q => 1; AB.f = q => 2;'), [['AB.f', 2]]); });
test('每個檔案：同一個物件的同一個名字只寫一次', () => { const bad = []; for (const f of files) for (const [k, n] of scan(fs.readFileSync(path.join(J, f), 'utf8'))) bad.push(f + ' ' + k + ' ×' + n); assert.deepEqual(bad, []); });
test('不同檔案之間：後面的檔案要換掉別人的函式，得先把舊的留著', () => {
  const own = {}, bad = []; const order = [...fs.readFileSync(path.join(J, '..', 'index.html'), 'utf8').matchAll(/<script src="js\/(\w+\.js)"/g)].map(m => m[1]); for (const f of order) { const s = strip(fs.readFileSync(path.join(J, f), 'utf8')), mine = {}; for (const m of s.matchAll(OBJ)) for (const k of members(s, m.index + m[0].length - 1)) { const q = (m[1] || m[2]) + '.' + k; if (q.startsWith('MAP.')) continue; if (own[q] && own[q] !== f && m[2]) bad.push(f + ' 蓋掉 ' + own[q] + ' 的 ' + q); mine[q] = f; } for (const m of s.matchAll(/(?<![\w$.])([A-Z][A-Z0-9_]+)\.([A-Za-z_$][\w$]*) = (?:async )?(?:function\b|\([^()]*\) =>|[\w$]+ =>)/g)) { const k = m[1] + '.' + m[2]; if (new RegExp(m[1] + '\\.' + m[2] + '\\b(?! =)').test(s.slice(Math.max(0, m.index - 400), m.index))) continue; /* 有留舊的：包一層 */ if (own[k] && own[k] !== f) bad.push(f + ' 蓋掉 ' + own[k] + ' 的 ' + k); mine[k] = f; } Object.assign(own, mine); }
  const MEANT = ['redo.js 蓋掉 chest.js 的 CHEST.ui', 'redo.js 蓋掉 chest.js 的 CHEST.feed', 'redo.js 蓋掉 chest.js 的 CHEST.gain', 'trim.js 蓋掉 redo.js 的 CHEST.gain', 'trim.js 蓋掉 chest.js 的 CHEST.purse', 'trim.js 蓋掉 chest.js 的 CHEST.perMin', 'trim.js 蓋掉 aurora.js 的 AUR.lost']; // 新的抽寶箱、搬營地那一頁：舊的整個不用了
  assert.deepEqual(bad.filter(q => !MEANT.includes(q)), []);
});
/* 玩、存檔一萬次：函式不能一直多包一層（玩久了會越來越慢，最後當掉），獎牌這些也要真的寫進存檔 */
test('邊玩邊存一萬次：函式沒有越包越多，也沒有越疊越深', () => {
  const { X } = require('./save-loop.js'); const { Sim, Hud, PACE, protos } = X, snap = () => protos.map(([n, P]) => [n, Object.fromEntries(Object.getOwnPropertyNames(P).filter(k => typeof Object.getOwnPropertyDescriptor(P, k).value === 'function').map(k => [k, P[k]]))]), objs = () => X.objs.map(([n, o]) => [n, Object.fromEntries(Object.keys(o).filter(k => typeof o[k] === 'function').map(k => [k, o[k]]))]);
  const same = (a, b) => { const bad = []; a.forEach(([n, q], i) => { for (const k in { ...q, ...b[i][1] }) if (q[k] !== b[i][1][k]) bad.push(n + '.' + k); }); return bad; };
  const s = new Sim(null); s.s.stage = 30; for (const k of ['stall', 'table', 'store']) s.s.pads[k] = 1; const a = PACE.of(s); a.kid = 4; a.bag = 1; a.med = { blade: 2 }; const step = n => { for (let i = 0; i < n; i++) s.step(1 / 20, { x: Math.sin(i), z: -1 }); }; step(200); s.save(); /* 第一次會接上的先接好 */ const p0 = snap(), o0 = objs(), t0 = process.hrtime.bigint(); for (let i = 0; i < 200; i++) s.save(); const t1 = process.hrtime.bigint(); let last; for (let i = 0; i < 10000; i++) { s.step(1 / 20, { x: 0, z: 0 }); last = s.save(); } const t2 = process.hrtime.bigint(); for (let i = 0; i < 200; i++) s.save(); const t3 = process.hrtime.bigint();
  assert.deepEqual([...same(p0, snap()), ...same(o0, objs())], []); void t2; assert.ok(Number(t3 - t2) < Number(t1 - t0) * 4 + 5e7, '存檔變慢了');
  const q = JSON.parse(JSON.stringify(last)); assert.ok(q.pa && q.pa.kid >= 4 && q.pa.med && q.pa.med.blade === 2, '獎牌和小企鵝沒有寫進存檔'); const r = new Sim(q); assert.equal(PACE.of(r).med.blade, 2); assert.ok(PACE.of(r).kid >= 4); void Hud;
});
test('S.W 是營地大事（漲潮、噴發），野區是 S.wld：只有 wonders.js 可以讀 S.W', () => { const bad = []; for (const f of files) if (f !== 'wonders.js') strip(fs.readFileSync(path.join(J, f), 'utf8')).split('\n').forEach((l, i) => { if (/(?<![\w$])(?:S|S2|sim|this)\.W\b/.test(l)) bad.push(f + ':' + (i + 1)); }); assert.deepEqual(bad, []); });
test('舊一點的 iPhone 也讀得懂：不用 Safari 15 沒有的寫法', () => {
  const bad = [], NO = [[/\(\?<[=!]/, 'lookbehind'], [/\/[a-z]*[dv][a-z]*(?=[.,;)\s])(?<=[^\\]\/[a-z]+)/, ''], [/\bstatic\s*\{/, 'static 區塊'], [/\bstructuredClone\s*\(/, 'structuredClone'], [/\.findLast(Index)?\s*\(/, 'findLast'], [/\b(Object|Map)\.groupBy\s*\(/, 'groupBy'], [/\.(toSorted|toReversed|toSpliced|with)\s*\(/, '新陣列函式'], [/\bObject\.hasOwn\s*\(/, 'hasOwn'], [/\.replaceAll\s*\(/, 'replaceAll'], [/\bOffscreenCanvas\b/, 'OffscreenCanvas'], [/\bArray\.fromAsync|Promise\.withResolvers/, '新的非同步']].filter(q => q[1]);
  for (const f of files.concat('../index.html')) { const t = strip(fs.readFileSync(path.join(J, f), 'utf8')); t.split('\n').forEach((l, i) => { for (const [r, n] of NO) if (r.test(l)) bad.push(f + ':' + (i + 1) + ' ' + n); if (/\.roundRect\s*\(/.test(l) && !/\w+\.roundRect( \?|\))/.test(l)) bad.push(f + ':' + (i + 1) + ' roundRect 沒有備案'); }); }
  assert.deepEqual(bad, []);
});
/* Gfx.draw 永遠留在原型上：每幀把 G.draw 換成自己的函式、畫完再 delete，會讓 V8 把物件降成字典模式。要改畫法請用 G.hook 串起來 */
const drawSwaps = src => {
  const s = strip(src), alias = new Set(['prototype']), bad = [];
  for (const m of s.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*Gfx\.prototype\b/g)) alias.add(m[1]);
  s.split('\n').forEach((l, i) => {
    if (/\bdelete\s+[\w$.]+\.draw\b/.test(l)) bad.push((i + 1) + ' delete');
    for (const m of l.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\.draw\s*=(?![=>])/g)) if (!alias.has(m[1]) && /^(?:G|g|gfx|this\.g)$/.test(m[1])) bad.push((i + 1) + ' ' + m[1] + '.draw =');
    if (/\.g\.draw\s*=(?![=>])/.test(l)) bad.push((i + 1) + ' .g.draw =');
  });
  return bad;
};
test('檢查本身抓得到：每幀換掉 G.draw、畫完 delete', () => {
  assert.deepEqual(drawSwaps('G.draw = function (m, X, ...a) { return od.call(this, m, X, ...a); };\ntry { f(); } finally { delete G.draw; }'), ['1 G.draw =', '2 delete']);
  assert.deepEqual(drawSwaps('const g = Gfx.prototype, d0 = g.draw;\ng.draw = function (m, x) { return d0.call(this, m, x); };'), []);
  assert.deepEqual(drawSwaps('const G = Gfx.prototype;\nG.draw = function (m, x) { return d0.call(this, m, x); };'), []);
  assert.deepEqual(drawSwaps('MM.draw = (H, c) => {}; FAC.by.train.draw = (V) => {};'), []);
});
test('每個檔案：不換掉、不刪掉 Gfx 的 draw', () => { const bad = []; for (const f of files) for (const b of drawSwaps(fs.readFileSync(path.join(J, f), 'utf8'))) bad.push(f + ':' + b); assert.deepEqual(bad, []); });
/* hook 可以一層包一層（巨獸皇冠＋打擊震動＋武器縮放）：每一層都要畫到，順序由內而外，畫完乾淨還原 */
test('Gfx hook：巢狀兩三層都照順序畫，結束後乾淨還原', () => {
  const vm = require('vm'), D = path.join(__dirname, '..');
  const order = [...fs.readFileSync(path.join(D, 'index.html'), 'utf8').matchAll(/<script src="js\/(\w+)\.js"/g)].map(m => m[1]).filter(f => f !== 'main');
  const box = { console, Math, Date, JSON, performance: { now: () => 0 }, navigator: {}, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, document: { createElement: () => ({}), addEventListener() { } }, addEventListener() { }, matchMedia: () => ({ matches: false }) };
  box.window = box; vm.createContext(box);
  vm.runInContext(order.map(f => fs.readFileSync(path.join(D, 'js', f + '.js'), 'utf8')).join('\n;') + '\n;globalThis.__Gfx = Gfx;', box);
  const Gfx = box.__Gfx, log = [];
  const g = Object.create(Gfx.prototype); g.hook = null;
  Object.defineProperty(g, 'draw', { value: Gfx.pass, writable: true, configurable: true });
  const proto = Gfx.prototype.draw, tag = (h, name) => (hh, gg, m, x, r, gr, b, gl) => { log.push(name + '>' + m); const v = Gfx.next(hh, gg, m, x, r, gr, b, gl); log.push(name + '<' + m); return v; };
  Gfx.prototype.draw = function (m, x, r, gr, b, gl) { log.push('base:' + m + ':' + [r, gr, b, gl].join(',')); return 'r' + m; };
  try {
    assert.equal(g.hook, null);
    g.draw('a', null); assert.deepEqual(log.splice(0), ['base:a:,,,']); /* 沒給的參數原樣往下傳，預設值由原型上的 draw 補 */
    const outer = Gfx.hook(g, tag(0, 'A'));
    assert.equal(outer, null);
    assert.equal(g.draw('b', null, 2, 3, 4, 5), 'rb'); assert.deepEqual(log.splice(0), ['A>b', 'base:b:2,3,4,5', 'A<b']);
    const mid = Gfx.hook(g, tag(0, 'B'));
    const inner = Gfx.hook(g, tag(0, 'C'));
    g.draw('c', null);
    assert.deepEqual(log.splice(0), ['C>c', 'B>c', 'A>c', 'base:c:,,,', 'A<c', 'B<c', 'C<c']);
    g.hook = inner; /* inner 是裝上 C 之前的串（B → A） */
    g.draw('d', null); assert.deepEqual(log.splice(0), ['B>d', 'A>d', 'base:d:,,,', 'A<d', 'B<d']);
    g.hook = mid; g.draw('e', null); assert.deepEqual(log.splice(0), ['A>e', 'base:e:,,,', 'A<e']);
    g.hook = outer; assert.equal(g.hook, null);
    g.draw('f', null); assert.deepEqual(log.splice(0), ['base:f:,,,']);
    assert.equal(Object.getPrototypeOf(g).draw, Gfx.prototype.draw);
    assert.equal(Object.prototype.hasOwnProperty.call(g, 'draw'), true);
  } finally { Gfx.prototype.draw = proto; }
});
