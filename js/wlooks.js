/* 砍到天荒地凍 — 武器造型（在 game.js 和所有會包 wepCard 的零件之後、main.js 之前載入；impact.js 前後都可以）
   使用者挑中的四個：冷凍大魚刀、布丁鎚、冰箱門斧、冰眼杖。只換樣子和小動作，傷害、速度、範圍一個數字都不改。
   那把武器升到 2 階就拿到，免費，永久留著（遷營也在）。存檔多一個 s.wlk = [拿到哪幾個, 現在換上哪幾個]，都是位元，進度碼只多十幾個字。
   刃口、寶石的顏色跟著武器階級，所以升階還是看得出來。拿掉這個檔遊戲照常跑。 */
'use strict';
const WLK = {
  TIER: 2, // 那把武器幾階拿到造型
  /* 順序就是存檔裡的位元，只能往後加，不能換位置 */
  list: [
    { id: 'fishk', w: 'blade', n: '冷凍大魚刀' },
    { id: 'pudding', w: 'hammer', n: '布丁鎚' },
    { id: 'fridge', w: 'axe', n: '冰箱門斧' },
    { id: 'eye', w: 'staff', n: '冰眼杖' },
  ],
  G: {}, A: {}, by: {}, pv: null, on: { fishk: 1, pudding: 1, fridge: 1, eye: 1 },
  GLOW: [[1, 1, 1], [.4, .75, 1], [1, .8, .25], [1, .42, .15], [.8, .5, 1], [.5, 1, .85]],
  wrap(C, k, f) { const o = C.prototype[k]; if (typeof o !== 'function') { console.warn('wlooks.js：找不到 ' + C.name + '.' + k); return; } C.prototype[k] = function (...a) { return f.call(this, o, a); }; },
  bit(id) { return 1 << WLK.list.findIndex(q => q.id === id); },
  of(w) { return WLK.list.filter(q => q.w === w && WLK.on[q.id]); },
  has(S, id) { return !!(S.s.wlk && S.s.wlk[0] & WLK.bit(id)); },
  /* 這把武器現在穿哪個造型；原本的樣子回傳空字串 */
  cur(S, w) { const k = S.s.wlk; if (!k || !k[1]) return ''; for (const q of WLK.list) if (q.w === w && WLK.on[q.id] && k[0] & k[1] & WLK.bit(q.id)) return q.id; return ''; },
  wear(S, w, id) { const k = S.s.wlk; if (id && !WLK.has(S, id)) return false; for (const q of WLK.list) if (q.w === w) k[1] &= ~WLK.bit(q.id); if (id) k[1] |= WLK.bit(id); S.ev('wlk', { w, id }); return true; },
  /* 階級到了就送。回傳這次新拿到的 */
  grant(S) { const k = S.s.wlk, own = S.weps(), L = []; for (const q of WLK.list) if (WLK.on[q.id] && !WLK.has(S, q.id) && own.some(v => v.id === q.w) && S.wtier(q.w) >= WLK.TIER) { k[0] |= WLK.bit(q.id); L.push(q); } return L; },
};
for (const q of WLK.list) WLK.by[q.id] = q;
/* ---------- 規則：存檔、解鎖 ---------- */
WLK.wrap(Sim, 'load', function (o, a) { const r = o.apply(this, a), k = this.s.wlk; if (!Array.isArray(k) || k.length !== 2 || !k.every(v => Number.isInteger(v) && v >= 0)) this.s.wlk = [0, 0]; this.wlkT = 0; return r; });
WLK.wrap(Sim, 'migrate', function (o, a) { const k = this.s.wlk, r = o.apply(this, a); if (r && k) this.s.wlk = k; return r; });
WLK.wrap(Sim, 'step', function (o, a) { const r = o.apply(this, a); this.wlkT = (this.wlkT || 0) + a[0]; if (this.wlkT > 4 && this.s.wlk) { this.wlkT = 3; if (this.b.st !== 'on' || !this.b.info.boss) { const L = WLK.grant(this); if (L.length) { this.wlkT = -60; this.ev('wlkNew', L); } } } return r; }); // 打獸王的時候先不吵，兩次之間至少隔一分鐘
/* ---------- 造型。每個函式收 (g 本體, e 發亮的邊, T 階級, c 階級色, sub 會動的零件) ---------- */
{
  const C = hex, W = [1, 1, 1], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), gold = C(0xffc94a), cream = C(0xfff3dc), dark = C(0x2b2640), steel = C(0xb9c4dc), steelD = C(0x7d88a8), boneC = C(0xf3e6c8), pink = C(0xff9fbd), red = C(0xf0484f), ice = C(0x9fe6ff), iceL = C(0xdcf7ff);
  const tr = (g, f, h) => g.tf(f, h), gem = (e, x, y, z, r, c) => e.at(x, y, z, q => q.lathe([[0, r * 1.3], [r, 0], [0, -r * 1.3]], c, 6)), spike = (g, x, y, z, rz, l, w, c, rx = 0) => g.at(x, y, z, q => tr(q, k => k.rx(rx).rz(rz), v => v.cone(w, l, c, 6)));
  const G = WLK.G;
  /* 扁扁的一條魚：肚子磨成刀刃，尾巴纏上布條當刀柄。跟新武器「大凍魚」（圓滾滾、灰色、整條抓著打）分得開 */
  G.fishk = (g, e, T, c, sub) => {
    const L = 1.04 + T * .07, b = [0x7fc4c9, 0x8fa9d8, 0x4fa9b8, 0x4a82c8, 0xb48cf5, 0x3fcdb0].map(C)[T], bd = mix(b, [.35, .05, .2], .3), bl = mix(b, W, .62), fin = C([0xfff0d0, 0xdff1ff, 0xfff0d0, 0xcfe9ff, 0xffa6d8, 0xfff0d0][T]), Y = .66 * L, rx = .29 * L, ry = .45 * L, P = [];
    /* 刀柄：尾巴根部纏布條，底下是尾鰭 */
    for (let i = 0; i < 6; i++) g.at(0, -.25 + i * .075, 0, q => tr(q, k => k.rz(i % 2 ? .12 : -.12), v => v.cyl(.058, .058, .076, i % 2 ? cream : C(0x4fb3bf), 10, .012))); for (const s of [-1, 1]) g.at(s * .015, -.27, 0, q => tr(q, k => k.rz(3.1416 + s * .62), v => v.slab([[-.05, 0], [.05, 0], [.1, .2], [0, .27], [-.09, .18]], .05, fin, mix(fin, [.4, .1, 0], .25)))); g.at(.02, .215, 0, q => q.box(.25, .07, .15, T > 3 ? gold : C(0x4fb3bf), .03, 1));
    /* 身體：一片扁的，外圈深、中間淺 */
    const N = 22; for (let i = 0; i < N; i++) { const a = i / N * 6.28318, s = Math.sin(a), o = Math.cos(a), k = o < 0 ? .82 + .18 * (1 + o) : 1; P.push([.02 + s * -rx * k * (s > 0 ? .95 : 1.02), Y + o * ry]); } const sh = (k, dx = 0, dy = 0) => P.map(([x, y]) => [(x - .02) * k + .02 + dx, (y - Y) * k + Y + dy]); g.slab(sh(1), .1, bd); g.slab(sh(.93), .135, b, bd); g.slab(sh(.62, .085 * L, -.1 * L), .15, bl, b);
    /* 刀刃：從下巴一路磨到肚子底 */
    const q0 = a => [.02 + Math.cos(a) * rx * .97, Y + Math.sin(a) * ry * .97], q1 = (a, w) => [.02 + Math.cos(a) * (rx + w), Y + Math.sin(a) * (ry + w * .75)], A0 = -1.12, A1 = .98, n = 10; for (let i = 0; i < n; i++) { const a = A0 + (A1 - A0) * i / n, z = A0 + (A1 - A0) * (i + 1) / n, w = k => .115 * L * Math.sin(Math.min(1, Math.max(0, .1 + (k - A0) / (A1 - A0) * .95)) * 2.6 + .25), wa = w(a), wz = w(z); g.slab([q0(a), q1(a, wa), q1(z, wz), q0(z)], .05, C(0xeaf2ff), steel); e.slab([q1(a, wa), q1(a, wa + .035), q1(z, wz + .035), q1(z, wz)], .03, c); }
    /* 背鰭：一格一格的扇子 */
    for (let i = 0; i < 6; i++) { const a = 2.05 + i * .36, l = (.13 + .05 * Math.sin(i / 5 * 3.14)) * L; g.at(.02 + Math.cos(a) * rx * .93, Y + Math.sin(a) * ry * .95, 0, q => tr(q, k => k.rz(a - 1.5708), v => v.slab([[-.07 * L, -.03], [.07 * L, -.03], [.035 * L, l], [-.02 * L, l * 1.12]], .045, i % 2 ? fin : mix(fin, W, .3)))); }
    for (const z of [-1, 1]) {
      for (const [x, y] of [[-.155, .0], [-.075, -.075], [-.165, -.13], [-.09, -.2]]) g.at(x * L, Y + y * L, z * .068, q => q.ball(.05 * L, .038 * L, .016, bd, 8)); // 鱗片
      g.at(.045 * L, Y + .045 * L, z * .083, q => q.tube([[.075 * L, .085 * L, 0, .008], [.02 * L, .055 * L, .003, .017], [.0, .0, .004, .019], [.02 * L, -.055 * L, .003, .017], [.075 * L, -.085 * L, 0, .008]], bd, 6)); // 鰓
      g.at(.05 * L, Y - .11 * L, z * .095, q => tr(q, k => k.rz(-.95).rx(z * -.3), v => v.slab([[-.035, 0], [.045, 0], [.085, .15 * L], [.0, .2 * L], [-.085, .15 * L]], .028, fin, mix(fin, [.4, .1, 0], .25)))); // 胸鰭
      g.at(-.03 * L, Y + .245 * L, z * .062, q => { q.ball(.1 * L, .1 * L, .05, W, 13); }); g.at(.115 * L, Y + .15 * L, z * .074, q => q.ball(.04 * L, .028 * L, .014, pink, 7));
      sub('pup' + (z > 0 ? 'A' : 'B'), -.03 * L, Y + .245 * L, z * .108, (q) => { q.ball(.052 * L, .056 * L, .022, dark, 9); q.at(.016, .02, z * .017, v => v.ball(.018 * L, .018 * L, .009, W, 6)); });
    }
    g.at(.1 * L, Y + ry * .86, 0, q => { tr(q, k => k.rz(-.55), v => { v.at(0, .028, 0, u => u.torus(.078 * L, .036, C(0xff6f86), 14, 7)); v.ball(.07 * L, .035, .07 * L, C(0x7c2740), 9); }); });
    /* 冰：升階越結越多 */
    for (let i = 0; i < 2 + T; i++) { const a = 1.9 + i * .5, z = i % 2 ? 1 : -1; g.at(.02 + Math.cos(a) * rx * .8, Y + Math.sin(a) * ry * .8, z * .06, q => tr(q, k => k.rz(i).rx(i * .7), v => v.box(.11, .085, .07, i % 2 ? iceL : ice, .02, 1))); } if (T > 1) for (let i = 0; i < 3; i++) spike(g, (-.02 + i * .07) * L, Y + ry * (1 - i * .03), 0, .5 - i * .42, .13 + T * .012, .036, iceL); if (T > 4) for (let i = 0; i < 3; i++) gem(e, -.3 * L - Math.sin(i * 1.57) * .06, Y + (i - 1) * .2 * L, 0, .045, c);
  };
  G.pudding = (g, e, T, c, sub) => {
    const L = 1.1 + T * .07, b = C(0xffd86a), cr = C(0xa8501a), Y = .42; g.at(0, -.5, 0, q => q.cyl(.05, .05, .95, C(0xffe2b8), 9, .02)); for (const y of [-.38, -.2]) g.at(0, y, 0, q => q.cyl(.075, .075, .08, C(0xff8a9a), 10, .02)); g.at(0, Y - .05, 0, q => q.lathe([[.2, .06], [.42 * L, .08], [.44 * L, .05], [.3 * L, -.03], [0, -.04]], W, 18)); e.at(0, Y + .035, 0, q => q.torus(.375 * L, .025, c, 22, 5));
    sub('jel', 0, Y, 0, (g, e) => {
      g.lathe([[0, .46 * L], [.22 * L, .46 * L], [.27 * L, .42 * L], [.29 * L, .3 * L], [.36 * L, .04], [.34 * L, 0], [0, 0]], [cr, cr, cr, b, b, b], 18); for (let i = 0; i < 7; i++) { const a = i * .8976; g.at(Math.sin(a) * .295 * L, (.24 + (i % 3) * .035) * L, Math.cos(a) * .295 * L, q => q.ball(.055, .1 - (i % 3) * .015, .05, cr, 8)); } g.at(0, .5 * L, 0, q => q.ball(.14, .07, .14, W, 11)); g.at(0, .6 * L, 0, q => q.ball(.075, .075, .075, red, 10)); g.tube([[0, .65 * L, 0, .014], [.03, .75 * L, 0, .012], [.09, .8 * L, 0, .01]], C(0x58b957), 5);
      for (const z of [1, -1]) g.at(0, .15 * L, z * .325 * L, q => { for (const k of [-1, 1]) { q.at(k * .1, .03, 0, v => v.ball(.028, .038, .02, dark, 8)); q.at(k * .16, -.02, -z * .012, v => v.ball(.03, .02, .014, C(0xffa36b), 7)); } q.at(0, -.035, .005, v => v.ball(.04, .022, .02, C(0xc2475c), 8)); }); if (T > 2) for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.at(Math.sin(a) * .2, .49 * L, Math.cos(a) * .2, q => q.ball(.05, .05, .05, i % 2 ? pink : C(0x8fd8ff), 7)); } if (T > 4) for (let i = 0; i < 4; i++) { const a = i * 1.571; gem(e, Math.sin(a) * .42 * L, .3, Math.cos(a) * .42 * L, .055, c); }
    });
  };
  /* 整台小冰箱的門：門板是另一塊，重劈時甩開，裡面的東西看得到 */
  G.fridge = (g, e, T, c, sub) => {
    const L = 1 + T * .06, d = [0x8fe0c4, 0x7fb8f0, 0xffd05c, 0xff8a6a, 0xb99af5, 0x4fd8c0].map(C)[T], dk = mix(d, [0, 0, 0], .22), Y = .56, X = .14, X0 = X - .31 * L; g.at(0, .0, 0, q => q.box(.08, 1.15, .08, steelD, .035)); for (const y of [-.35, -.2]) g.at(0, y, 0, q => q.box(.12, .08, .12, C(0xff6b57), .03, 1)); for (const y of [.36, .78]) g.at(-.02, y, -.02, q => q.box(.14, .07, .18, steel, .02, 1));
    g.at(X, Y, -.05, q => q.box(.6 * L, .9 * L, .09, W, .04, 1)); e.at(X + .315 * L, Y, -.03, q => q.box(.05, .88 * L, .09, c, .015, 1)); g.at(X, Y, .005, q => q.box(.52 * L, .8 * L, .02, C(0xd7ecff), .006, 1));
    for (const y of [-.2, .1]) g.at(X, Y + y * L, .03, q => q.box(.5 * L, .025, .05, steel, .008, 1)); g.at(X - .14 * L, Y + .17 * L, .035, q => { q.box(.1, .15, .05, W, .02, 1); q.at(0, .09, 0, v => v.box(.07, .04, .045, C(0x5b8def), .015, 1)); }); g.at(X + .06 * L, Y + .165 * L, .035, q => q.ball(.06, .05, .035, C(0xff7f5c), 8)); g.at(X + .17 * L, Y + .165 * L, .035, q => q.ball(.04, .06, .03, C(0x58b957), 7)); for (let i = 0; i < 4; i++) g.at(X - .16 * L + i * .1 * L, Y - .14 * L, .035, q => q.ball(.038, .048, .03, cream, 8)); g.at(X, Y - .3 * L, .035, q => q.box(.3 * L, .1, .045, C(0xffd98f), .02, 1));
    sub('door', X0, Y, .055, (g) => {
      const x = .31 * L; g.at(x, 0, .035, q => q.box(.62 * L, .92 * L, .07, d, .05, 2)); g.at(x, .19 * L, .078, q => q.box(.62 * L, .02, .012, dk, .004, 1)); g.at(x, 0, -.012, q => q.box(.54 * L, .82 * L, .03, W, .012, 1)); g.at(x + .22 * L, -.02, .1, q => q.box(.045, .3, .05, steel, .02, 1)); g.at(x + .22 * L, .32 * L, .1, q => q.box(.045, .13, .05, steel, .02, 1));
      g.at(x - .12, -.1 * L, .078, q => tr(q, k => k.rz(.12), v => v.box(.17, .2, .012, C(0xfff7c0), .004, 1))); g.at(x - .12, -.02 * L, .09, q => q.ball(.03, .03, .02, red, 7)); const mg = [red, gold, C(0x5b8def), C(0x58b957), pink]; for (let i = 0; i < Math.min(5, 1 + T); i++) g.at(x - .22 * L + (i % 3) * .14, (.32 - (i > 2 ? .22 : 0)) * L + (i % 2) * .05, .085, q => q.ball(.045, .045, .025, mg[i], 8));
    });
    if (T > 2) for (let i = 0; i < 4; i++) g.at(X - .2 * L + i * .14, Y + .47 * L, .0, q => q.ball(.09, .055, .09, W, 9)); if (T > 3) for (let i = 0; i < 4; i++) spike(g, X - .22 * L + i * .14, Y - .45 * L, -.03, 3.1416, .1 + (i % 2) * .09, .035, iceL); if (T > 4) for (const y of [.36, .78]) gem(e, -.1, y, .0, .055, c);
  };
  /* 眼珠和眼皮是分開的：眼珠會轉，眼皮會眨 */
  G.eye = (g, e, T, c, sub) => {
    const L = 1.05 + T * .07, R = .235 * L, Y = .86, m = [0x5a5478, 0x4a5c9c, 0x8a6a34, 0x7a3232, 0x4f3a96, 0x1f6f68].map(C)[T]; g.tube([[0, -.62, 0, .03], [.05, -.35, 0, .045], [-.04, -.05, 0, .045], [.03, .3, 0, .05], [0, .55, 0, .07]], mix(m, [0, 0, 0], .25), 8); for (const [y, s] of [[-.3, 1], [.05, -1], [.35, 1]]) spike(g, s * .04, y, 0, -s * .9, .14, .035, m); g.at(0, Y, 0, q => q.ball(R, R, R, C(0xf4f6ff), 18));
    const nc = 4 + (T > 2 ? 2 : 0); for (let i = 0; i < nc; i++) { const a = i / nc * 6.283 + (nc === 4 ? .785 : .52), s = Math.sin(a), o = Math.cos(a); g.tube([[s * .05, Y - R * 1.3, o * .05, .05], [s * R * 1.05, Y - R * .75, o * R * 1.05, .05], [s * R * 1.22, Y, o * R * 1.22, .038], [s * R * .95, Y + R * .3, o * R * 1.02, .006]], m, 6); }
    sub('iris', 0, Y, 0, (g, e) => { e.at(0, 0, R * .8, q => q.ball(R * .56, R * .56, R * .26, T ? c : C(0x8fd0ff), 14)); g.at(0, 0, R * 1.02, q => q.ball(R * .13, R * .42, R * .08, dark, 9)); g.at(R * .16, R * .24, R * 1.06, q => q.ball(R * .09, R * .09, R * .04, W, 7)); }, { icon: [-.15, -.35] });
    sub('lid', 0, Y, 0, (g) => { const lc = mix(m, W, .12), r = R * 1.09; g.grid(16, 5, (u, w) => { const a = u * 6.28318, b = w * (.98 - T * .06), s = Math.sin(b); return [Math.sin(a) * s * r, Math.cos(b) * r, Math.cos(a) * s * r, Math.sin(a) * s, Math.cos(b), Math.cos(a) * s]; }, lc); if (T > 1) for (const s of [-1, 0, 1]) spike(g, s * .1, R * .97, 0, -s * .5, .15 + T * .015, .045, boneC, -.25); });
    if (T > 4) e.at(0, Y + R + .22, 0, q => q.lathe([[0, .2], [.05, .04], [0, -.08]], c, 6));
  };
  /* 圖示、展示用：會動的零件畫在平常的位置，全部併成一份 */
  WLK.flat = (id, T) => { const g = new Geo(), e = new Geo(); G[id](g, e, T, WLK.GLOW[T], (k, x, y, z, f, o = {}) => { const r = o.icon || [0, 0]; g.at(x, y, z, a => a.tf(X => X.ry(r[1]).rx(r[0]), a2 => e.at(x, y, z, b => b.tf(X => X.ry(r[1]).rx(r[0]), b2 => f(a2, b2))))); }); return [g, e]; };
}
/* ---------- 小動作。A[id](V 畫面, X 武器位置, m 模型, 畫零件(k)) ---------- */
{
  const A = WLK.A, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  /* 打中之後過了幾秒；大下和一般分開記 */
  const since = V => V.t - (V.wlT || -9), sinceB = V => V.t - (V.wlB || -9);
  A.fishk = { pre(V, X) { const d = since(V); if (d < .5) { const k = Math.exp(-d * 9) * Math.sin(d * 46); X.move(0, .2, 0).ry(k * .5).rx(k * .12).move(0, -.2, 0); } }, post(V, X, P) { const d = since(V), k = d < 1.1 ? (1 - d / 1.1) : 0, a = V.t * 31, r = .034 * k; for (const n of ['pupA', 'pupB']) P(n, X => X.move(Math.cos(a) * r, Math.sin(a * 1.13) * r - .012 * (1 - k), 0)); } };
  A.pudding = { post(V, X, P) { const d = since(V) - .02, p = V.sim.p, sp = Math.min(1, Math.hypot(p.vx, p.vz) / 5), h = sinceB(V) < .8 ? 1.35 : 1; let q = 0; if (d > 0 && d < 1) q = Math.exp(-d * 3.6) * Math.cos(d * 19.5) * .34 * h; const w = Math.sin(V.t * 11) * .035 * sp + Math.sin(V.t * 2.2) * .012, y = cl(1 - q, .6, 1.45), z = 1 / Math.sqrt(y); P('jel', X => X.rz(w + (d < 1 ? q * .16 : 0)).scale(z, y, z)); } };
  A.fridge = { post(V, X, P) { const d = sinceB(V), e = since(V); let a = 0; if (d < .75) { const k = d < .12 ? d / .12 : d < .42 ? 1 : 1 - (d - .42) / .33; a = 1.9 * k * k * (3 - 2 * k) + (d > .12 && d < .42 ? Math.sin((d - .12) * 34) * .09 : 0); } else if (e < .3) a = Math.abs(Math.sin(e * 21)) * .16 * (1 - e / .3); P('door', X => X.ry(-a)); } };
  /* 眼睛看著巨獸：方向混一點鏡頭方向，不然面對巨獸時只看得到眼白。眼皮永遠在畫面上那一側 */
  A.eye = { post(V, X, P) {
    const S = V.sim, b = S.b, E = V.g.eye, t = V.t, H = MAP.beast, o = X.pt(0, WLK.Y.eye, 0), see = Math.hypot(H[0] - o[0], H[1] - o[2]) < 15 && b.st !== 'dead', n = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, B = n([H[0] - o[0], 2.4 * b.size - o[1], (b.z === undefined ? H[1] : b.z) - o[2]]), K = n([E[0] - o[0], E[1] - o[1], E[2] - o[2]]), r = Math.floor(t / 1.7), w = see ? .4 : 0, wx = see ? 0 : Math.sin(r * 12.9) * .55, wy = see ? 0 : Math.sin(r * 7.3) * .3;
    const k = 1 - Math.exp(-Math.max(0, t - (V.wlE || t)) * 11), g0 = [K[0] + B[0] * w + wx, K[1] + B[1] * w - wy, K[2] + B[2] * w + wy], q = V.wlD || (V.wlD = g0.slice()); V.wlE = t; for (let i = 0; i < 3; i++) q[i] += (g0[i] - q[i]) * k; const f = n(q), d0 = f[2] * -.72 + f[1] * .69, u = n([-f[0] * d0, .69 - f[1] * d0, -.72 - f[2] * d0]), R = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
    const m0 = X.m, c = Math.hypot(m0[0], m0[4], m0[8]), face = X => { const m = X.m; for (let i = 0; i < 3; i++) { m[i * 4] = R[i] * c; m[i * 4 + 1] = u[i] * c; m[i * 4 + 2] = f[i] * c; } return X; }, d = since(V), hit = d > 0 && d < .35 ? 1 - d / .35 : 0, bl = t % 4.3, bk = bl < .22 ? Math.sin(bl / .22 * 3.14) : 0;
    P('iris', X => face(X).scale(1 + hit * .22, 1 + hit * .22, 1)); P('lid', X => face(X).rx(bk * 1.05 - .1 - hit * .25)); } };
}
/* ---------- 接到畫面 ---------- */
if (typeof View !== 'undefined') {
  WLK.Y = { eye: .86 };
  WLK.mesh = (V, id, T) => {
    const q = V.wlC || (V.wlC = {}), k = id + T; if (q[k]) return q[k]; const mk = (g, o) => g.p.length ? V.g.mesh(g, o) : null, g = new Geo(), e = new Geo(), P = {}; WLK.G[id](g, e, T, WLK.GLOW[T], (n, x, y, z, f) => { const a = new Geo(), b = new Geo(); f(a, b); P[n] = [x, y, z, mk(a), mk(b, { cast: false })]; });
    const A = V.g.mesh(g), E = V.g.mesh(e, { cast: false }), an = WLK.A[id];
    /* 本體畫下去的時候，順便把會動的零件一起畫。武器拿在手上、大招拿兩把、別的零件借去畫都有效 */
    WLK.arm(); A.wlk = (G, X, r, gg, bb, gl) => { X.push(); if (an.pre) an.pre(V, X); WLK.o.call(G, A, X, r, gg, bb, gl); an.post(V, X, (n, f) => { const s = P[n]; X.push().move(s[0], s[1], s[2]); f(X); if (s[3]) WLK.o.call(G, s[3], X, r, gg, bb, gl); if (s[4]) WLK.o.call(G, s[4], X, r, gg, bb, Math.max(gl, .85)); X.pop(); }); X.pop(); };
    if (an.pre) E.wlk = (G, X, r, gg, bb, gl) => { X.push(); an.pre(V, X); WLK.o.call(G, E, X, r, gg, bb, gl); X.pop(); }; return q[k] = [A, E];
  };
  WLK.o = Gfx.prototype.draw; WLK.arm = () => { if (WLK.armed) return; WLK.armed = 1; const d = WLK.o = Gfx.prototype.draw; Gfx.prototype.draw = function (m, X, r, g, b, gl) { if (m.wlk) m.wlk(this, X, r === undefined ? 1 : r, g === undefined ? 1 : g, b === undefined ? 1 : b, gl || 0); else d.call(this, m, X, r, g, b, gl); }; }; // 換上會動的造型才接上，平常不多花力氣
  /* view 要武器模型、hud 要武器圖示時，換成玩家選的造型 */
  WLK.hook = V => { const M = V.M; if (M.wlk) return; M.wlk = 1; const o = M.weapon, w = M.wgeo; M.weapon = (id, T, pk) => { const k = WLK.cur(V.sim, id); return k ? WLK.mesh(V, k, T) : o(id, T, pk); }; M.wgeo = (id, T, pk) => { const v = WLK.pv, k = v && v.w === id ? v.id : WLK.cur(V.sim, id); return k ? WLK.flat(k, T) : w(id, T, pk); }; };
  WLK.wrap(View, 'render', function (o, a) { WLK.hook(this); return o.apply(this, a); });
  WLK.wrap(View, 'on', function (o, a) { const [e, d] = a; if (e === 'slash' && d) { this.wlT = this.t + (d.k === 'hammer' ? .06 : 0); if (d.sup) this.wlB = this.wlT; } return o.apply(this, a); });
}
/* ---------- 武器畫面：左上那張會轉的圖，右下角一顆「換造型」。整張圖都按得到，卡片不變高 ---------- */
if (typeof Hud !== 'undefined') {
  /* 圖示是畫好存起來的，換了造型要把那把的丟掉重畫 */
  WLK.fresh = (H, w) => { for (const k of [...H.sp.keys()]) if (k.startsWith('iw:' + w) || k.startsWith('tn' + w)) H.sp.delete(k); };
  WLK.tap = (H, w) => {
    const S = H.sim, L = WLK.of(w), got = L.filter(q => WLK.has(S, q.id)), W = WEAPONS.find(q => q.id === w); if (H.wlkN) delete H.wlkN[w]; if (!got.length) { const q = L[0]; WLK.pv = { w, id: q.id, t: H.t + 2.2 }; WLK.fresh(H, w); H.toast(W.name + '升到 ' + WLK.TIER + ' 階就拿到「' + q.n + '」', W.icon); H.act('tap'); return; }
    const c = WLK.cur(S, w), i = got.findIndex(q => q.id === c), nx = got[i + 1]; WLK.wear(S, w, nx ? nx.id : ''); H.toast(nx ? '換成「' + nx.n + '」，威力一樣' : '換回原本的' + W.name, 'w:' + w); H.act('tap');
  };
  if (Hud.prototype.wepCard) WLK.wrap(Hud, 'wepCard', function (o, a) {
    WLK.hook(this.view); if (WLK.pv && (this.t > WLK.pv.t || this.t < WLK.pv.t - 5 || WLK.pv.w !== this.wsel)) { const w = WLK.pv.w; WLK.pv = null; WLK.fresh(this, w); }
    const r = o.apply(this, a), [c, ix, , y] = a, S = this.sim, w = this.wsel, L = WLK.of(w); if (!L.length || !S.weps().some(q => q.id === w)) return r; const got = L.some(q => WLK.has(S, q.id)), nw = this.wlkN && this.wlkN[w], tx = got ? '換造型' : WLK.TIER + ' 階換造型', bw = got ? 60 : 84, x = ix + 132 - bw - 5, yy = y + 103;
    c.fillStyle = got ? '#15877a' : '#b9b3cc'; rr(c, x, yy + 2, bw, 23, 11.5); c.fill(); c.fillStyle = got ? TEAL : '#8a82b3'; rr(c, x, yy, bw, 23, 11.5); c.fill(); this.T(c, tx, x + bw / 2, yy + 12, 13.5, '#fff', 'center', 900); if (nw) { c.fillStyle = CORAL; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x + bw - 2, yy + 1, 6, 0, 7); c.fill(); c.stroke(); } this.hit(ix + 8, y + 8, 124, 124, () => WLK.tap(this, w), { id: 'wlk' }); return r;
  });
}
if (typeof Game !== 'undefined') WLK.wrap(Game, 'on', function (o, a) {
  const [e, d] = a; if (e !== 'wlk' && e !== 'wlkNew') return o.apply(this, a); const H = this.hud, S = this.sim; if (!H) return;
  if (e === 'wlk') { WLK.fresh(H, d.w); if (this.view && S.wep().id === d.w) { this.view.wepT = this.view.t; const p = S.p; this.view.ringT = { x: p.x, z: p.z - .6, t: this.view.t, c: [1, .8, .35] }; } }
  else { H.toast(d.length > 1 ? '拿到 ' + d.length + ' 個武器造型，按「武器」換上' : '拿到造型「' + d[0].n + '」，按「武器」換上', WEAPONS.find(q => q.id === d[0].w).icon); H.wlkN = H.wlkN || {}; for (const q of d) { H.wlkN[q.w] = 1; if (typeof NAV !== 'undefined' && NAV.news) NAV.news(S, 'wep/arm', q.w); } }
  if (this.dirty) this.dirty();
});
(globalThis.NAVQ = globalThis.NAVQ || []).push(M => { M.collect({ id: 'wlk', name: '武器造型', icon: 'w:blade', n: S => WLK.list.filter(q => WLK.on[q.id] && WLK.has(S, q.id)).length, of: () => WLK.list.filter(q => WLK.on[q.id]).length, go: ['wep/arm'] }); });
