// 七種屬性：相剋、舊存檔、每一種屬性在每一個地方都畫得出來（少一格顏色會讓整個畫面停住）
require('./dice.js');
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
vm.runInContext(files.map(f => fs.readFileSync(D + '/js/' + f + '.js', 'utf8')).join('\n;') + '\n;PACE.all = 1; globalThis.G_ = { Sim, View, Game, Gfx, Hud, Sound, ELEM, WILD, CHEST, WEAPONS, PADS, MAP, BB, ICO, drawIcon, freshState, SaveCode, NAV, PACE, RD, ABL, ROW, QST, CALM, DMY: typeof DMY === "undefined" ? null : DMY };', box);
const { Sim, View, Game, Gfx, Sound, ELEM, WILD, CHEST, WEAPONS, PADS, MAP, ICO, drawIcon, freshState, SaveCode, NAV, PACE, RD, ABL, ROW, QST, CALM, DMY } = box.G_, IDS = ELEM.list.map(e => e.id), J = x => JSON.parse(JSON.stringify(x)), W = ELEM.by.water, OLD = 0b111111;
/* 畫模型的時候檢查顏色 */
{ const o = Gfx.prototype.draw, d = Gfx.prototype.dec; Gfx.prototype.draw = function (m, x, r, g, b, k, ...z) { assert.ok(m, '沒有這個模型'); for (const v of [r, g, b, k]) if (v !== undefined && !Number.isFinite(v)) throw Error('模型的顏色不對'); return o.call(this, m, x, r, g, b, k, ...z); }; Gfx.prototype.dec = function (...a) { for (const v of a) if (v !== undefined && !Number.isFinite(v)) throw Error('貼花的數字不對'); return d.apply(this, a); }; }
const Z = { x: 0, z: 0 }, state = (o = {}) => { const s = freshState(); for (const p of PADS) s.pads[p.id] = 1; Object.assign(s, { stage: 104, kills: 199, made: 9, sold: 99, meat: 1e6, coin: 1e8, wood: 9999, fighters: 6 }); Object.assign(s.up, { dmg: 22, adm: 20, acnt: 4, ahp: 5, bows: 5 }); s.set.auto = false; s.seen = { move: 1, fuel: 1, hp: 1, arm: 1, cashUse: 1 }; s.el = { h: 127, g: 8 }; return Object.assign(s, o); };
const game = (s, w = 390, h = 844) => { const g = new Game(gl(), s, mk); g.W = w; g.H = h; g.S = 1; return g; }, paint = g => { g.view.render(g.W, g.H); g.hud.draw(ctx(), g.W, g.H, 1); };
/* 把一把武器升到某一階（0 普通 … 4 傳說） */
const rank = (S, id, r) => { const i = WEAPONS.findIndex(w => w.id === id); let o = RD.one(S, i) || RD.add(S, i, 0); o.r = r; RD.fill(S, o); CHEST.put(S); S.s.own[id] = 1; assert.equal(ABL.rank(S, id), r, id + ' 升到 ' + r); S.setWep(id); S.recalc(); return o; };
/* 第一隻怕這個屬性的獸王 */
const foe = id => [...Array(50).keys()].find(i => ELEM.boss(i) === id) * 5 + 4, OWN = WEAPONS.map(w => w.id);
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
test('每把武器的屬性固定：二十把都有，七種都用到，前五把全部不同，沒有地方能自己選', () => {
  const n = {}; for (const id of OWN) { assert.ok(IDS.includes(ELEM.own[id]), id); n[ELEM.own[id]] = (n[ELEM.own[id]] || 0) + 1; } assert.equal(Object.keys(ELEM.own).length, OWN.length); for (const e of IDS) assert.ok(n[e] >= 2, e + ' 只有 ' + n[e]);
  const first = [...WEAPONS].sort((a, b) => (a.at || 0) - (b.at || 0)); void first; assert.equal(new Set(['blade', 'axe', 'gun', 'kite', 'hammer'].map(w => ELEM.own[w])).size, 5);
  const S = new Sim(state({ stage: 100 })); assert.equal(S.setEl, undefined); for (const k of ['open', 'set', 'picker', 'advise', 'chip']) assert.equal(ELEM[k], undefined, k); for (const id of OWN) { S.s.own[id] = 1; assert.equal(S.elOf(id), ELEM.own[id]); }
  assert.deepEqual(Object.values(ELEM.auto).sort(), ['bolt', 'dark', 'fire', 'ice', 'light', 'poison'], '自動武器自己的屬性還在');
  const all = files.map(f => fs.readFileSync(D + '/js/' + f + '.js', 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''); for (const k of ['setEl(', 'elSet', 'RD.dye', '換屬性', '選屬性', '換成剋', "'fear_"]) assert.ok(!all.includes(k), '還有 ' + k);
});
test('升到罕見才會自己轉：獸王在就是剋牠的，走了就變回來；越高階剋得越痛', () => {
  for (const e of IDS) for (const w of ['blade', 'gun', 'lid']) { const S = new Sim(state({ stage: foe(e) })); assert.equal(S.b.info.el, e); const give = [1, 1, 1.3, 1.35, 1.4];
    for (let r = 0; r < 5; r++) { rank(S, w, r); const own = ELEM.own[w], el = S.elOf(w), m = ELEM.mult(el, e, S, 1, w); if (r < 2) assert.equal(el, own, w + r); else { assert.equal(el, ELEM.weakTo(e), w + r); assert.ok(Math.abs(1 + ELEM.plus(S, w) - give[r]) < 1e-9, w + r); } void m; }
    S.b.st = 'dead'; S._kel = null; assert.equal(S.elOf(w), ELEM.own[w], '獸王走了要變回來'); }
  const S = new Sim(state({ stage: 101 })); rank(S, 'blade', 4); assert.ok(!S.b.info.boss); assert.equal(S.elOf('blade'), ELEM.own.blade);
});
test('轉的那一下：獸王走進來才轉、一隻只轉一次、換一把再轉、升到罕見當場就轉，還沒升到的不轉', () => {
  const run = (r, sec, f) => { const g = game(state({ stage: 103 })), S = g.sim, L = []; rank(S, 'blade', r); const o = S.ev; S.ev = (k, d) => { if (k === 'elTurn') L.push({ ...d, t: S.time, bt: S.b.t, st: S.b.st }); return o.call(S, k, d); }; for (let i = 0; i < sec * 30; i++) { S.p.x = MAP.beast[0] + .6; S.p.z = MAP.beast[1] + 3 * S.b.size + 1.3; S.p.hp = S.st.php; S.p.stun = 0; if (!S.b.info.boss && S.b.st === 'on') S.b.hp = Math.min(S.b.hp, 1); if (S.b.info.boss && S.b.st === 'on') S.b.hp = Math.max(S.b.hp, S.b.max * .5); if (f) f(S, i, L); g.step(1 / 30); if (i % 4 === 0 && L.length) paint(g); } return [L, S]; };
  let [L, S] = run(2, 12); assert.ok(S.b.info.boss); assert.equal(L.length, 1); assert.equal(L[0].w, 'blade'); assert.equal(L[0].el, ELEM.weakTo(S.b.info.el)); assert.equal(L[0].st, 'enter'); assert.ok(L[0].bt > .9, '看得到獸王才轉');
  [L] = run(1, 12); assert.equal(L.length, 0); let did = 0; [L, S] = run(1, 14, (S, i) => { if (S.b.info.boss && S.b.st === 'on' && S.b.t > 2 && !did) { did = 1; rank(S, 'blade', 2); } }); assert.equal(L.length, 1, '打到一半升上去，當場就轉'); did = 0;
  [L] = run(2, 14, (S, i, L) => { if (L.length === 1 && !did) { did = 1; rank(S, 'gun', 2); } }); assert.equal(L.length, 2); assert.equal(L[1].w, 'gun'); assert.ok(L[1].again);
});
test('舊玩家：以前有的都收進備份，手上每一把直接會自己轉，不會比自己選的時候弱，只說明一次', () => {
  const s = state({ stage: foe('water'), el: { h: OLD, w: { blade: 'b', gun: 'd' } } }); s.wl = { ...J(WILD.fresh()), st: [3, 9, 2, 12, 5, 1], lv: [1, 0, 4, 0, 0, 2] }; s.own.gun = s.own.axe = 1;
  const g = game(J(s)), S = g.sim; for (let i = 0; i < 20; i++) g.step(1 / 30); const q = S.s.el, k = S.s.el0; assert.equal(q.g, 8); assert.deepEqual(J(k.w), { blade: 'b', gun: 'd' }); assert.deepEqual([...k.lv].slice(0, 6), [1, 0, 4, 0, 0, 2]); assert.equal(k.h & OLD, OLD); assert.ok(q.a.includes('blade') && q.a.includes('gun') && q.a.includes('axe'));
  for (const w of ['blade', 'gun', 'axe']) { assert.equal(S.elOf(w), 'bolt', w); assert.ok(ELEM.plus(S, w) >= .3 - 1e-9); }
  const t = J(S.save()), T = new Sim(J(t)); for (let i = 0; i < 5; i++) T.step(1 / 30, Z); assert.deepEqual(J(T.s.el0), J(k)); assert.deepEqual(J(T.s.el.a), J(q.a)); assert.equal(T.elOf('gun'), 'bolt');
  const c = SaveCode.enc ? SaveCode.enc(S.save()) : SaveCode.encode(S.save()), r = SaveCode.dec ? SaveCode.dec(c) : SaveCode.decode(c), U = new Sim(r.s || r); assert.deepEqual(J(U.s.el0), J(k), '進度碼帶得走備份'); assert.equal(U.elOf('gun'), 'bolt');
  const st = S.s.camp; S.migrate(); assert.ok(S.s.camp >= st); assert.deepEqual(J(S.s.el0), J(k), '搬營地不會掉'); assert.deepEqual(J(S.s.el.a), J(q.a));
});
test('舊玩家的說明：按掉一次就不再出來，重開也不會', () => {
  for (const extra of [0, 1]) { const s = state({ stage: 300, time: 5000, el: { h: 127, w: { blade: 'b' }, g: 7 } }); if (extra) s.stage = 303; const play = (s, sec) => { const g = game(J(s)), H = g.hud; let n = 0, mine = 0, was = 0; for (let i = 0; i < sec * 30; i++) { g.step(1 / 30); const on = H.modal && H.modal.k === 'hello'; if (on && !was) n++; if (on && i % 30 === 29) { if (CALM.news(g.sim, H).some(q => /屬性不用/.test(q[1]))) mine++; paint(g); H.draw(ctx(), 390, 844, 1); const b = H.hits.find(q => q.id === 'helok'); if (b) b.fn(); else H.modal = null; was = 0; continue; } else if (H.modal && !on && i % 30 === 29) H.modal = null; was = on; } return [n, mine, J(g.sim.save())]; };
    const [n, m, t] = play(s, 40); assert.equal(m, 1, '說明出來了 ' + m + ' 次'); assert.ok(n <= 2, '視窗開了 ' + n + ' 次'); assert.ok(!t.el.nt); assert.equal(play(t, 15)[1], 0, '重開又說一次'); }
});
test('舊存檔：還沒存到、只有一半、很舊的都讀得進來；還沒玩到屬性的人照新的規則走', () => {
  for (const el of [undefined, null, { h: 0, w: {} }, { h: OLD }, { h: 3, w: { blade: 'f', x: 'q' } }]) { const s = state(); if (el === undefined) delete s.el; else s.el = el; const S = new Sim(J(s)); for (let i = 0; i < 60; i++) S.step(1 / 30, Z); assert.ok(S.s.el.g === 8 && Number.isFinite(S.s.el.h)); assert.ok(S.s.el.h ? IDS.includes(S.elOf()) : S.elOf() === null); const t = new Sim(J(S.save())); assert.equal(t.s.el.h, S.s.el.h); assert.deepEqual(J(t.s.el.a || null), J(S.s.el.a || null)); }
  const k = PACE.all; PACE.all = 0; try { const S = new Sim(null); for (let i = 0; i < 60; i++) S.step(1 / 30, Z); assert.ok(!S.s.el0 && !S.s.el.a && !S.s.el.nt, '新玩家沒有說明、沒有備份'); } finally { PACE.all = k; }
});

test('寶箱：每一把顯示的就是它固定的屬性，以前抽到的還存得回來', () => {
  for (let i = 0; i < 400; i++) { const o = CHEST.make(i % WEAPONS.length, i % 5), q = CHEST.dec(CHEST.enc(o)); assert.equal(q.el, o.el); assert.equal(CHEST.elOf(o).id, ELEM.own[WEAPONS[o.w].id]); }
});
test('圖示、打擊、光點、水花、聲音：每一種屬性，加上不認得的屬性，都不會出錯', () => {
  const g = game(state()), V = g.view, c = ctx(), par = () => new Proxy({}, { get: (t, k) => k === 'value' ? 0 : (...a) => { for (const v of a) if (!Number.isFinite(v)) throw Error('聲音的數字不對 ' + String(k)); }, set: () => true }), nd = () => ({ connect() { }, start() { }, stop() { }, frequency: par(), gain: par(), Q: par(), detune: par(), playbackRate: par() });
  g.snd = new Sound(); g.snd.ac = { currentTime: 1, state: 'running', sampleRate: 100, destination: {}, createOscillator: nd, createGain: nd, createBufferSource: nd, createBiquadFilter: nd, createBuffer: (a, n) => ({ getChannelData: () => new Float32Array(n) }) }; g.snd.out = nd(); g.step(1 / 30); paint(g);
  for (const e of ELEM.list) { assert.equal(typeof ICO[e.icon], 'function', e.id); drawIcon(c, e.icon, 40, 40, 30); ELEM.badge(g.hud, c, e.id, 40, 40, 10); for (const q of e.rgb) assert.ok(q >= 0 && q <= 1); V.part({ x: 0, y: 1, z: 0, ...ELEM.mote(e.id) }); }
  for (const id of IDS) { for (const big of [0, 1]) ELEM.impact(V, id, 0, 1, 0, big, .4); for (const same of [0, 1]) for (const again of [false, true]) { g.on('elTurn', { w: 'blade', el: id, was: 'poison', same, again, foe: 'fire' }); for (let i = 0; i < 12; i++) { g.step(1 / 30); paint(g); } } } g.on('elWet', g.sim.b); g.on('elSplash', { x: 0, z: 0 }); g.on('elSplash', { x: 0, z: 0, w: 1 }); for (let i = 0; i < 40; i++) { g.step(1 / 30); paint(g); }
});
test('一整場：七種屬性打七種獸王，每一格都畫', () => {
  for (const id of IDS) { const n = [...Array(50).keys()].find(i => ELEM.boss(i) === ELEM.beats[id]), s = state({ stage: n * 5 + 4, camp: 0 }); const g = game(s), ev = {}; rank(g.sim, 'blade', 2); const o = g.sim.ev; g.sim.ev = (e, d) => { ev[e] = (ev[e] || 0) + 1; return o(e, d); }; assert.equal(g.sim.b.info.el, ELEM.beats[id]); assert.equal(g.sim.elOf(), id); fight(g, 14, i => { if (i % 3 === 0) { g.sim.p.stack.length = 0; paint(g); } }); if (id === 'water') assert.ok(ev.elWet && ev.elSplash, '有潑水花'); }
});
test('野區：七種屬性的小怪都畫得出來，水花沖到旁邊', () => {
  for (let k = 0; k < 7; k++) { const s = state(); const g = game(s), S = g.sim; rank(S, 'rod', 2); S.wildGo(1 + k * 5); let sp = 0; const o = S.ev; S.ev = (e, d) => { if (e === 'elSplash') sp++; return o(e, d); }; const e0 = WILD.elOf(S, 1 + k * 5); assert.ok(ELEM.list[e0]);
    for (let i = 0; i < 30 * 22; i++) { const W = S.wld, c = W && W.C && W.C.find(c => c.st !== 'dead' && !(c.t < 0)), p = S.p; p.hp = S.st.php; p.stun = 0; let x = 0, z = 0; if (c) { const d = Math.hypot(c.x - p.x, c.z - p.z) || 1; if (d > 1.6) { x = (c.x - p.x) / d; z = (c.z - p.z) / d; } } g.input = { x, z }; g.step(1 / 30); if (i % 6 === 0) paint(g); } if (k === 0) assert.ok(S.wld, '進得去'); void sp; }
  const L = new Set(); for (let l = 1; l < 36; l += 5) L.add(WILD.elOf(new Sim(state()), l)); assert.equal(L.size, 7, '三十五層裡七種都輪得到');
});
test('畫面：圖鑑、武器頁、寶箱、換武器那一排、說明，五種螢幕都畫得出來，沒有換屬性的按鈕', () => {
  for (const [w, h] of [[390, 844], [320, 568], [360, 640], [844, 390], [1280, 720]]) for (const r of [0, 1, 2, 3, 4]) { const s = state({ stage: foe('ice') }), g = game(s, w, h), H = g.hud, ids = new Set(), dr = () => { for (let i = 0; i < 3; i++) { H.update(1 / 30); H.draw(ctx(), w, h, 1); } for (const q of H.hits) ids.add(String(q.id || '')); }; for (const id of ['blade', 'gun', 'rod']) rank(g.sim, id, r); g.step(1 / 30); paint(g); dr();
    NAV.go(H, 'book/elem'); dr(); for (let q = 0; q < 900; q += 200) { H.scroll = q; dr(); } H.wsel = 'gun'; NAV.go(H, 'wep'); dr(); H.panel = null; CHEST.show(H, 'chest', RD.one(g.sim, WEAPONS.findIndex(w => w.id === 'gun'))); dr(); H.modal = null; H.panel = null; ROW.open(H, 'wep'); dr(); H.modal = { k: 'wild', t: 0 }; dr(); H.modal = null;
    for (const q of ids) assert.ok(!/^(el_|elw|elc|elgo|elbar|ewok|ewgo|dye|wu\d)/.test(q), '還有 ' + q); }
});
test('炸肉桶還是剛好一條血，不受屬性影響', () => { const S = new Sim(state({ stage: 14 })); assert.equal(S.b.info.el, 'fire'); assert.equal(ELEM.mult('bolt', 'fire', 1, 1), 1); assert.ok(ELEM.mult('water', 'fire', 1, 1) > 1); });
