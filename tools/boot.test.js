// 開遊戲的守門員（index.html 裡的 BOOT）：別人的錯不算、少檔改抓整包、真的壞掉要寫代號、遊戲開得起來就不能擋
require('./dice.js');
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), SRC = /<script>([\s\S]*?window\.BOOT[\s\S]*?)<\/script>/.exec(HTML)[1], URL0 = 'https://needleapdo0610.github.io/frozen-chop/', VER = /window\.VER = '(\d+)'/.exec(SRC)[1];
function page(ss = {}, host = URL0) {
  let now = 0, id = 0; const T = [], L = [], E = {}, P = { ss, reloads: 0, wrote: '' }, el = i => E[i] = E[i] || { hidden: i !== 'load', textContent: '' };
  const w = { document: { baseURI: host, getElementById: el, write: s => { P.wrote += s; } }, location: { href: host, hostname: new URL(host).hostname, reload: () => { P.reloads++; } }, sessionStorage: { getItem: k => ss[k] ?? null, setItem: (k, v) => { ss[k] = String(v); }, removeItem: k => { delete ss[k]; } }, addEventListener: (n, f) => { if (n === 'error') L.push(f); }, setTimeout: (f, m) => { T.push({ f, at: now + m, id: ++id }); return id; }, clearTimeout: i => { const k = T.findIndex(t => t.id === i); if (k >= 0) T.splice(k, 1); } };
  w.window = w; vm.runInNewContext(SRC, w); P.B = w.BOOT; P.el = el; P.err = e => { for (const f of L) f(e); }; P.run = ms => { const end = now + ms; for (;;) { T.sort((a, b) => a.at - b.at); if (!T[0] || T[0].at > end || P.reloads) break; const t = T.shift(); now = t.at; t.f(); } now = end; }; return P;
}
const K = 'chop-again-' + VER, own = { message: 'x is not defined', filename: URL0 + 'js/hud.js', lineno: 12, target: {} }, miss = { target: { tagName: 'SCRIPT', src: URL0 + 'js/pace.js' } };
test('擴充功能的錯、別人的檔案抓不到：不重開、不擋', () => {
  const p = page(); for (const e of [{ message: 'Script error.', filename: '' }, { message: 'boom', filename: 'safari-web-extension://AB/inject.js', lineno: 3 }, { target: { tagName: 'SCRIPT', src: 'safari-web-extension://AB/x.js' } }, { target: { tagName: 'SCRIPT', src: 'https://a.example/js/hud.js' } }, { message: 'boom', filename: URL0, lineno: 9 }]) p.err(e);
  p.run(15000); assert.equal(p.reloads, 0); assert.ok(p.el('again').hidden !== false); p.B.up(); p.run(60000); assert.equal(p.reloads, 0);
});
test('自己的錯，可是第一張畫面有出來：當沒事', () => { const p = page(); p.err(own); p.run(3000); assert.equal(p.reloads, 0); p.B.up(); p.run(60000); assert.equal(p.reloads, 0); assert.equal(p.ss[K], undefined); });
test('自己的檔案抓不到：馬上改抓整包', () => {
  const ss = {}, p = page(ss); p.err(miss); p.run(1000); assert.equal(p.reloads, 1); assert.equal(ss['chop-one'], VER); const q = page(ss); assert.match(q.wrote, /src="chop\.js\?\d+"/); assert.match(q.wrote, /<plaintext hidden>/); q.B.up(); q.run(60000); assert.equal(q.reloads, 0); assert.equal(ss['chop-one'], VER);
});
test('真的壞掉：自己重開三次，最後給按鈕和代號；再按一次重新算', () => {
  const ss = {}; for (let i = 0; i < 3; i++) { const p = page(ss); p.B.at('畫3D'); p.err(own); p.err(own); p.run(20000); assert.equal(p.reloads, 1, '第 ' + i + ' 次'); }
  const p = page(ss); p.err(own); p.run(7000); assert.equal(p.reloads, 0); assert.equal(p.el('again').hidden, false); assert.match(p.el('code').textContent, /hud\.js:12 x is not defined/); assert.match(p.el('msg').textContent, /進度都還在/); p.el('again').onclick(); assert.equal(p.reloads, 1); assert.equal(+ss[K], 0);
});
test('程式自己接到的錯：代號寫哪個檔、哪一行', () => { const ss = { [K]: '3' }, p = page(ss); p.B.at('蓋營地'); p.B.bad({ message: 'no gl', stack: 'boot@' + URL0 + 'js/view.js?x:88:4' }); p.run(7000); assert.match(p.el('code').textContent, /view\.js:88 no gl/); });
test('舊版卡在四次的人，新版重新算；別的網址不自己重開', () => { const p = page({ 'chop-again': '9' }); p.err(own); p.run(20000); assert.equal(p.reloads, 1); const q = page({}, 'https://x.example/a/'); q.err({ ...own, filename: 'https://x.example/a/js/hud.js' }); q.run(20000); assert.equal(q.reloads, 0); assert.equal(q.el('again').hidden, false); });
test('一直沒動靜：二十秒後給按鈕，寫停在哪一步', () => { const p = page(); p.B.at('讀進度'); p.run(21000); assert.equal(p.el('again').hidden, false); assert.match(p.el('code').textContent, /讀進度/); });
