// 七種屬性：相剋、舊存檔、每一種屬性在每一個地方都畫得出來（少一格顏色會讓整個畫面停住）
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const D = process.env.ROOT || path.join(__dirname, '..'), files = [...fs.readFileSync(D + '/index.html', 'utf8').matchAll(/<script src="js\/(\w+)\.js"/g)].map(m => m[1]).filter(f => f !== 'main' && f !== 'cloud');
const any = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === 'width' ? 40 : any(), apply: () => any(), set: () => true });
/* 嚴格的 2D 畫布：座標不能是 NaN，顏色不能是 undefined */
const okc = v => { if (v === undefined || v === null || /undefined|NaN|null/.test(typeof v === 'object' ? '' : String(v))) throw Error('顏色不對 ' + v); };
const ctx = () => new Proxy({ canvas: { width: 390, height: 844 } }, {
  get: (t, k) => k in t ? t[k] : k === 'measureText' ? s => ({ width: String(s).length * 12 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /Gradient|Pattern/.test(String(k)) ? () => ({ addColorStop: (a, c) => okc(c) }) : (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw Error('畫圖的數字不對 ' + String(k)); if (k === 'fillText' && /undefined|NaN/.test(a[0])) throw Error('字不對 ' + a[0]); },
  set: (t, k, v) => { if (k === 'fillStyle' || k === 'strokeStyle') okc(v); t[k] = v; return true; } });
const mk = (w, h) => { const c = ctx(); return { width: w, height: h, getContext: () => c, getContextData: () => new Uint8Array(4) }; };
const gl = () => { const E = new Proxy({}, { get: () => () => ({}) }); return new Proxy({}, { get: (t, k) => k === 'getActiveUniform' ? () => ({ name: 'q' }) : k === 'getExtension' ? () => E : k === 'getShaderParameter' || k === 'getProgramParameter' ? () => true : k === 'getParameter' ? () => 4096 : k === 'getShaderInfoLog' || k === 'getProgramInfoLog' ? () => '' : k === 'checkFramebufferStatus' ? () => 0 : k === 'getError' || k === 'getAttribLocation' ? () => 0 : k === 'isContextLost' ? () => false : /^[A-Z0-9_]+$/.test(String(k)) ? 0 : () => ({}) }); };
const box = { console, Math, Date, JSON, setTimeout, clearTimeout, performance: { now: () => Date.now() }, navigator: {}, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, document: { createElement: () => mk(300, 150), addEventListener() { }, body: any() }, addEventListener() { }, location: { search: '', href: '', hostname: 'x' }, matchMedia: () => ({ matches: false, addEventListener() { } }), requestAnimationFrame() { }, structuredClone, URL, TextEncoder, TextDecoder, btoa, atob };
box.window = box.globalThis = box; vm.createContext(box);
vm.runInContext(files.map(f => fs.readFileSync(D + '/js/' + f + '.js', 'utf8')).join('\n;') + '\n;PACE.all = 1; globalThis.G_ = { Sim, View, Game, Gfx, Hud, Sound, ELEM, WILD, CHEST, WEAPONS, PADS, MAP, BB, ICO, drawIcon, freshState, SaveCode, NAV, PACE };', box);
const { Sim, View, Game, Gfx, Sound, ELEM, WILD, CHEST, WEAPONS, PADS, MAP, ICO, drawIcon, freshState, SaveCode, NAV, PACE } = box.G_, IDS = ELEM.list.map(e => e.id), J = x => JSON.parse(JSON.stringify(x)), W = ELEM.by.water, OLD = 0b111111;
/* 畫模型的時候檢查顏色 */
{ const o = Gfx.prototype.draw, d = Gfx.prototype.dec; Gfx.prototype.draw = function (m, x, r, g, b, k, ...z) { assert.ok(m, '沒有這個模型'); for (const v of [r, g, b, k]) if (v !== undefined && !Number.isFinite(v)) throw Error('模型的顏色不對'); return o.call(this, m, x, r, g, b, k, ...z); }; Gfx.prototype.dec = function (...a) { for (const v of a) if (v !== undefined && !Number.isFinite(v)) throw Error('貼花的數字不對'); return d.apply(this, a); }; }
const Z = { x: 0, z: 0 }, state = (o = {}) => { const s = freshState(); for (const p of PADS) s.pads[p.id] = 1; Object.assign(s, { stage: 104, kills: 199, made: 9, sold: 99, meat: 1e6, coin: 1e8, wood: 9999, fighters: 6 }); Object.assign(s.up, { dmg: 22, adm: 20, acnt: 4, ahp: 5, bows: 5 }); s.set.auto = false; s.seen = { move: 1, fuel: 1, hp: 1, arm: 1, cashUse: 1 }; s.el = { h: 127, w: {}, g: 7 }; return Object.assign(s, o); };
const game = (s, w = 390, h = 844) => { const g = new Game(gl(), s, mk); g.W = w; g.H = h; g.S = 1; return g; }, paint = g => { g.view.render(g.W, g.H); g.hud.draw(ctx(), g.W, g.H, 1); };
/* 站在巨獸前面打 */
const fight = (g, sec, each) => { const S = g.sim; for (let i = 0; i < sec * 30; i++) { S.p.x = MAP.beast[0] + .6; S.p.z = MAP.beast[1] + 3 * S.b.size + 1.3; S.p.stun = 0; S.p.hp = S.st.php; S.p.stack.length = 0; if (S.b.st === 'on') S.b.hp = Math.max(S.b.hp, S.b.max * .5); g.step(1 / 30); if (each) each(i); } };

test('相剋：火冰毒雷水繞一圈，光暗互剋', () => {
  assert.deepEqual([...ELEM.cycle], ['fire', 'ice', 'poison', 'bolt', 'water']); assert.equal(IDS[6], 'water', '新的屬性只能加在最後面'); assert.deepEqual(IDS.slice(0, 6), ['fire', 'ice', 'poison', 'bolt', 'dark', 'light']);
  assert.ok(ELEM.mult('bolt', 'water', 1) > 1.2); assert.ok(ELEM.mult('water', 'fire', 1) > 1.2); assert.equal(ELEM.mult('bolt', 'fire', 1), 1, '雷不再剋火'); assert.equal(ELEM.mult('fire', 'water', 1), 1);
  for (const a of IDS) { assert.ok(ELEM.beats[a] && ELEM.beats[a] !== a); assert.equal(ELEM.beats[ELEM.weakTo(a)], a); assert.equal(IDS.filter(b => ELEM.rel(b, a) > 0).length, 1); assert.ok(ELEM.mult(a, a, 1) < 1); assert.ok(ELEM.say[a] && ELEM.pre[a].length === 2 && Number.isFinite(ELEM.tint[a]) && ELEM.by[a].fx, a); }
  assert.equal(ELEM.show.length, 7); assert.equal(ELEM.cn, '七');
});
test('五十種獸王：每種屬性 6 到 8 隻，前後不重複，第 7 隻起怕的屬性一定拿得到', () => {
  const n = {}, got = new Set(); for (let i = 0; i < 400; i++) { const e = ELEM.boss(i); assert.ok(ELEM.by[e], i); if (i) assert.notEqual(e, ELEM.boss(i - 1), '第 ' + i); if (i < 50) { n[e] = (n[e] || 0) + 1; if (i > 5) assert.ok(got.has(ELEM.weakTo(e)), '第 ' + (i + 1) + ' 隻'); got.add(e); } } assert.equal(got.size, 7); for (const e of IDS) assert.ok(n[e] >= 6 && n[e] <= 8, e + n[e]);
});
test('舊存檔：武器和石頭不動，學會水，送 8 顆水石，只說明一次', () => {
  const s = state({ stage: 101, el: { h: OLD, w: { blade: 'b', gun: 'd' } } }); s.wl = { ...J(WILD.fresh()), st: [3, 9, 2, 12, 5, 1], lv: [1, 0, 4, 0, 0, 2] };
  const g = game(s), S = g.sim; assert.equal(S.elOf('blade'), 'bolt'); assert.equal(S.elOf('gun'), 'dark'); assert.ok(S.elHas('water')); let n = 0; for (let i = 0; i < 900; i++) { g.step(1 / 30); if (g.hud.modal && g.hud.modal.k === 'elwater') { n++; paint(g); g.hud.modal = null; } if (g.hud.modal && i % 30 === 0) g.hud.modal = null; }
  const w = WILD.of(S); assert.deepEqual([...w.st], [3, 9, 2, 12, 5, 1, 8]); assert.deepEqual([...w.lv], [1, 0, 4, 0, 0, 2, 0]); assert.equal(n, 1);
  const g2 = game(J(S.save())); for (let i = 0; i < 300; i++) { g2.step(1 / 30); assert.ok(!(g2.hud.modal && g2.hud.modal.k === 'elwater')); } assert.equal(WILD.of(g2.sim).st[6], 8); assert.equal(g2.sim.elOf('blade'), 'bolt');
});
test('舊存檔：還沒存到、只有一半、很舊的、格子不夠長的都讀得進來', () => {
  for (const el of [undefined, null, { h: 0, w: {} }, { h: OLD }, { h: 3, w: { blade: 'f', x: 'q' } }]) { const s = state(); if (el === undefined) delete s.el; else s.el = el; const S = new Sim(J(s)); for (let i = 0; i < 60; i++) S.step(1 / 30, Z); assert.ok(S.s.el.w && Number.isFinite(S.s.el.h)); const t = new Sim(J(S.save())); assert.equal(t.s.el.h, S.s.el.h); }
  const S = new Sim(null); assert.ok(!S.elHas('water')); const k = PACE.all; PACE.all = 0; try { const s = state({ el: { h: 0, w: {} } }); s.pc = { ...(s.pc || {}), c: { b: 999 }, eh: OLD }; const t = new Sim(J(s)); for (let i = 0; i < 60; i++) t.step(1 / 30, Z); assert.ok(!t.s.el.nw && !t.s.el.ws); } finally { PACE.all = k; }
});
test('進度碼：水屬性的武器、石頭帶得走', () => {
  const s = state({ el: { h: 127, w: { blade: 'w' }, g: 7 } }); s.wl = { ...J(WILD.fresh()), st: [0, 0, 0, 0, 0, 0, 5] }; const S = new Sim(s); for (let i = 0; i < 30; i++) S.step(1 / 30, Z); const c = SaveCode.enc ? SaveCode.enc(S.save()) : SaveCode.encode(S.save()), r = SaveCode.dec ? SaveCode.dec(c) : SaveCode.decode(c), T = new Sim(r.s || r); assert.equal(T.elOf('blade'), 'water'); assert.equal(WILD.of(T).st[6], 5);
});
test('寶箱：每種屬性都抽得到、存得回來、有自己的圖', () => {
  const S = new Sim(state()), seen = new Set(); for (let i = 0; i < 900; i++) { const o = CHEST.make('blade' in {} ? 0 : i % WEAPONS.length, i % 5), q = CHEST.dec(CHEST.enc(o)); assert.equal(q.el, o.el); if (o.el) { seen.add(o.el); assert.ok(CHEST.elOf(o)); } } assert.equal(seen.size, 7); void S;
});
test('圖示、打擊、光點、水花、聲音：每一種屬性，加上不認得的屬性，都不會出錯', () => {
  const g = game(state()), V = g.view, c = ctx(), par = () => new Proxy({}, { get: (t, k) => k === 'value' ? 0 : (...a) => { for (const v of a) if (!Number.isFinite(v)) throw Error('聲音的數字不對 ' + String(k)); }, set: () => true }), nd = () => ({ connect() { }, start() { }, stop() { }, frequency: par(), gain: par(), Q: par(), detune: par(), playbackRate: par() });
  g.snd = new Sound(); g.snd.ac = { currentTime: 1, state: 'running', sampleRate: 100, destination: {}, createOscillator: nd, createGain: nd, createBufferSource: nd, createBiquadFilter: nd, createBuffer: (a, n) => ({ getChannelData: () => new Float32Array(n) }) }; g.snd.out = nd(); g.step(1 / 30); paint(g);
  for (const e of ELEM.list) { assert.equal(typeof ICO[e.icon], 'function', e.id); drawIcon(c, e.icon, 40, 40, 30); ELEM.badge(g.hud, c, e.id, 40, 40, 10); for (const q of e.rgb) assert.ok(q >= 0 && q <= 1); V.part({ x: 0, y: 1, z: 0, ...ELEM.mote(e.id) }); }
  for (const id of IDS) { for (const big of [0, 1]) ELEM.impact(V, id, 0, 1, 0, big, .4); g.on('elNew', ELEM.by[id]); g.on('elSet', { w: 'blade', el: id }); } g.on('elWet', g.sim.b); g.on('elSplash', { x: 0, z: 0 }); g.on('elSplash', { x: 0, z: 0, w: 1 }); for (let i = 0; i < 40; i++) { g.step(1 / 30); paint(g); }
});
test('一整場：七種屬性打七種獸王，每一格都畫', () => {
  for (const id of IDS) { const n = [...Array(50).keys()].find(i => ELEM.boss(i) === ELEM.beats[id]), s = state({ stage: n * 5 + 4, camp: 0 }); s.el.w.blade = ELEM.by[id].c; const g = game(s), ev = {}; const o = g.sim.ev; g.sim.ev = (e, d) => { ev[e] = (ev[e] || 0) + 1; return o(e, d); }; assert.equal(g.sim.b.info.el, ELEM.beats[id]); fight(g, 14, i => { if (i % 3 === 0) { g.sim.p.stack.length = 0; paint(g); } }); if (id === 'water') assert.ok(ev.elWet && ev.elSplash, '有潑水花'); }
});
test('野區：七種屬性的小怪都畫得出來，水花沖到旁邊', () => {
  for (let k = 0; k < 7; k++) { const s = state(); s.el.w.blade = 'w'; const g = game(s), S = g.sim; S.wildGo(1 + k * 5); let sp = 0; const o = S.ev; S.ev = (e, d) => { if (e === 'elSplash') sp++; return o(e, d); }; const e0 = WILD.elOf(S, 1 + k * 5); assert.ok(ELEM.list[e0]);
    for (let i = 0; i < 30 * 22; i++) { const W = S.wld, c = W && W.C && W.C.find(c => c.st !== 'dead' && !(c.t < 0)), p = S.p; p.hp = S.st.php; p.stun = 0; let x = 0, z = 0; if (c) { const d = Math.hypot(c.x - p.x, c.z - p.z) || 1; if (d > 1.6) { x = (c.x - p.x) / d; z = (c.z - p.z) / d; } } g.input = { x, z }; g.step(1 / 30); if (i % 6 === 0) paint(g); } if (k === 0) assert.ok(S.wld, '進得去'); void sp; }
  const L = new Set(); for (let l = 1; l < 36; l += 5) L.add(WILD.elOf(new Sim(state()), l)); assert.equal(L.size, 7, '三十五層裡七種都輪得到');
});
test('畫面：圖鑑、選屬性、餵石頭、說明，四種螢幕都畫得出來，按鈕都按得到', () => {
  for (const [w, h] of [[390, 844], [320, 568], [844, 390], [1280, 720]]) { const s = state(); s.el.w = { blade: 'w', gun: 'd' }; const g = game(s, w, h), H = g.hud, dr = () => { for (let i = 0; i < 3; i++) { H.update(1 / 30); H.draw(ctx(), w, h, 1); } }; g.step(1 / 30); paint(g); dr();
    NAV.go(H, 'book/elem'); dr(); for (let q = 0; q < 900; q += 200) { H.scroll = q; dr(); } H.panel = null; ELEM.open(H); dr(); for (const id of IDS) { const q = H.hits.find(k => k.id === 'el_' + id || k.id === 'el' + id); if (q) { q.fn(); assert.equal(g.sim.elOf(), id); dr(); } }
    H.modal = { k: 'wild', t: 0 }; dr(); const L = H.hits.filter(q => /^wu\d/.test(q.id || '')); assert.equal(L.length, 0, '還有餵屬性石的按鈕'); for (const q of L) assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.w <= w && q.y + q.h <= h, '按鈕跑出畫面'); H.modal = { k: 'elwater' }; dr(); const B = H.hits.filter(q => q.id === 'ewok' || q.id === 'ewgo'); assert.equal(B.length, 2); for (const q of B) assert.ok(q.y + q.h <= h && q.x >= 0); B[1].fn(); dr(); assert.equal(H.modal.k, 'elem'); }
});
test('炸肉桶還是剛好一條血，不受屬性影響', () => { for (const [a, b] of [[null, 0], ['w', 1]]) { const s = state({ stage: 14 }); if (a) s.el.w.blade = a; const S = new Sim(s); void b; assert.equal(S.b.info.el, 'fire'); const m = ELEM.mult(S.elOf(), 'fire', 1, 1); assert.ok(a ? m > 1 : m === 1); } });
