/* 砍到天荒地凍：打擊分量（impact.js）。只管看起來、聽起來有多重，傷害和節奏完全不動。
   五段：1 一般、2 爆擊、3 收尾招、4 收尾招＋爆擊、大招收招、破冰甲、5 打倒。
   定格只停「武器和巨獸」，腳步、鏡頭、紅圈、按鈕都照常走，所以不會覺得卡。 */
'use strict';
/* 巨獸被打飛的高度和表情：畫巨獸時把每一塊往上抬 hv，順便記下眼皮在哪 */
const IMP = {
  // stop 定格秒數, shake 鏡頭, push 巨獸被推多遠, star 爆開的圖形, bits 肉塊, hop 巨獸離地, face 表情幾秒, zoom 鏡頭往前頂, num 數字放大
  LV: [null,
    { stop: 0, shake: .02, push: .14, star: .95, bits: 2, hop: 0, face: 0, zoom: 0, num: 1 },
    { stop: .045, shake: .07, push: .5, star: 1.75, bits: 5, hop: 0, face: .34, zoom: .008, num: 1.15 },
    { stop: .065, shake: .13, push: .85, star: 2.3, bits: 7, hop: .1, face: .3, zoom: .014, num: 1.2 },
    { stop: .1, shake: .26, push: 1.35, star: 2.7, bits: 12, hop: .34, face: .6, zoom: .03, num: 1.4 },
    { stop: .17, shake: .5, push: 1.6, star: 3.5, bits: 24, hop: .5, face: 9, zoom: .06, num: 1.5 }],
  W: { blade: 1, axe: 1.25, gun: .9, spear: .95, twin: .62, hammer: 1.5, bow: 1.1, staff: .85, ball: 1.3, lid: .8, rod: 1.4, fish: 1.3, pan: 1.1, stick: 1.35, mochi: 1.3, skate: .75, kettle: .9, kite: .8 }, // 每把的分量
  MARK: { blade: 'cut', axe: 'cut', twin: 'cut', spear: 'hole', gun: 'hole', bow: 'arrow', hammer: 'bump', staff: 'frost', rod: 'hole', skate: 'hole', kite: 'hole' }, // 留在巨獸身上的痕跡
  END: { blade: '亂斬', axe: '旋風斬', gun: '狂射', spear: '百裂突刺', twin: '旋舞', hammer: '地震', bow: '箭雨', staff: '暴風雪' },
  MAX: 84, calm: false, on: true,
};
try { IMP.calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
IMP.hopHook = (h, g, m, X, r, gg, b, gl) => { const y = X.m[7]; X.m[7] = y + h.a; Gfx.next(h, g, m, X, r, gg, b, gl); if (h.b && m === h.c.lid) { const q = X.m; h.d.push([q[3], q[7], q[11], Math.hypot(q[0], q[4], q[8])]); } X.m[7] = y; };
IMP.wrap = (C, k, f) => { const o = C.prototype[k]; if (typeof o !== 'function') { console.warn('impact.js 找不到 ' + C.name + '.' + k); return; } C.prototype[k] = function (...a) { return f.call(this, o, a); }; };
/* 這一下算第幾段 */
IMP.level = (d, sup, ice) => { let l = sup ? (d.cr ? 4 : 3) : d.cr ? 2 : 1; if (ice) l = Math.min(l, 3); return l; };

/* ================= 模型 ================= */
if (typeof View !== 'undefined') {
  const C = hex, W1 = [1, 1, 1], NV = C(0x2c2658);
  const starG = (n, r, z = 0) => { const g = new Geo(), P = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.28318, k = i % 2 ? r : 1 - (i % 4 === 2 ? .2 : 0); P.push([Math.sin(a) * k, Math.cos(a) * k]); } const b = g.v(0, 0, z, 0, 0, 1, W1), q = P.map(p => g.v(p[0], p[1], z, 0, 0, 1, W1)); for (let i = 0; i < q.length; i++) g.i.push(b, q[(i + 1) % q.length], q[i]); return g; };
  IMP.make = {
    star: () => starG(9, .52), core: () => starG(7, .6),
    meat: () => { const g = new Geo(); g.box(.34, .22, .3, C(0xe8505a), .05, 1); g.at(0, .1, 0, q => q.box(.35, .07, .31, C(0xffe6d2), .02, 1)); return g; },
    steak: () => { const g = new Geo(); g.tf(x => x.rx(1.5708), q => { q.lathe([[0, .09], [.34, .09], [.46, .06], [.46, -.06], [.34, -.09], [0, -.09]], [C(0xe8505a), C(0xffe6d2), C(0xf7c9b0), C(0xffe6d2), C(0xe8505a)], 11); }); g.box(.1, .3, .22, C(0xfff7e6), .04, 1); g.at(0, .16, 0, q => q.box(.3, .1, .22, C(0xfff7e6), .04, 1)); return g; },
    ham: () => { const g = new Geo(); g.lathe([[0, .62], [.26, .56], [.44, .3], [.46, 0], [.34, -.32], [.14, -.5], [0, -.52]], [C(0xc8643a), C(0xb9552f), C(0xc8643a), C(0xb9552f), C(0xd97b4a), C(0xf08a78)], 14); g.at(0, -.95, 0, q => q.cyl(.075, .085, .5, C(0xfff7e6), 8, .02)); for (const s of [-1, 1]) g.at(s * .08, -1.0, 0, q => q.ball(.11, .1, .1, C(0xfff7e6), 8)); g.at(0, .64, 0, q => q.ball(.08, .05, .08, C(0xfff7e6), 7)); return g; },
    bone: () => { const g = new Geo(); g.at(0, -.16, 0, q => q.cyl(.045, .045, .32, C(0xfff7e6), 6, .01)); for (const s of [-1, 1]) for (const e of [-1, 1]) g.at(e * .05, s * .17, 0, q => q.ball(.065, .06, .06, C(0xfff7e6), 6)); return g; },
    shard: () => { const g = new Geo(); g.lathe([[0, .34], [.13, .04], [.08, -.18], [0, -.24]], [C(0xf2fdff), C(0xa9e6ff), C(0x7fd0f5)], 4); return g; },
    plate: () => { const g = new Geo(); g.slab([[-.42, -.3], [.1, -.46], [.46, -.1], [.36, .34], [-.12, .46], [-.46, .16]], .13, C(0xc4f0ff), C(0x7fd0f5)); g.at(-.08, .1, .07, q => q.tf(x => x.rz(.6), v => v.box(.4, .06, .02, W1, .01, 1))); return g; },
    hoop: () => { const g = new Geo(); g.tf(x => x.rx(1.5708), q => q.torus(1, .035, W1, 30, 4)); return g; },
    cut: () => { const g = new Geo(), N = 10; for (const [k, c, z] of [[1.45, C(0xffe9dc), 0], [1, C(0xb01f38), .012]]) { const b = g.p.length / 3; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, w = .075 * (1 - u * u) * k, y = .1 * (1 - u * u); g.v(u * (k > 1 ? 1.05 : 1), y + w, z, 0, 0, 1, c); g.v(u * (k > 1 ? 1.05 : 1), y - w, z, 0, 0, 1, c); } for (let i = 0; i < N; i++) { const a = b + i * 2; g.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } return g; },
    hole: () => { const g = new Geo(); g.at(0, 0, 0, q => q.tf(x => x.rx(1.5708), v => v.lathe([[0, .05], [.09, .04], [.16, .02], [.2, -.03]], [C(0x5a1526), C(0xb01f38), C(0xffd9c8)], 9))); return g; },
    bump: () => { const g = new Geo(); g.ball(.3, .42, .3, (u, v) => v < .3 ? C(0xff6a78) : C(0xffa9a0), 11); g.at(0, .3, .16, q => q.tf(x => x.rz(.7), v => { v.box(.26, .07, .05, C(0xfff3dc), .02, 1); v.box(.07, .26, .05, C(0xfff3dc), .02, 1); })); return g; },
    arrow: () => { const g = new Geo(); g.tf(x => x.rx(1.5708), q => { q.cyl(.028, .028, .95, C(0xc98a55), 6, .005); }); for (const a of [0, 2.094, 4.189]) g.at(0, 0, .82, q => q.tf(x => x.rz(a), v => v.at(0, .09, 0, w => w.box(.02, .16, .24, W1, .005, 1)))); return g; },
    frost: () => { const g = new Geo(); for (let i = 0; i < 6; i++) g.tf(x => x.rz(i * 1.0472), q => { q.at(0, .2, 0, v => v.box(.05, .4, .04, W1, .01, 1)); for (const s of [-1, 1]) q.at(s * .06, .27, 0, v => v.tf(k => k.rz(-s * .8), w => w.box(.035, .16, .035, W1, .01, 1))); }); return g; },
    gt: () => { const g = new Geo(); for (const s of [-1, 1]) g.at(0, s * .27, 0, q => q.tf(x => x.rz(s * -.62), v => v.box(.95, .2, .1, NV, .06, 1))); return g; },
    ex: () => { const g = new Geo(); for (const s of [-1, 1]) g.tf(x => x.rz(s * .785), v => v.box(1.35, .24, .1, NV, .06, 1)); return g; },
    swirl: () => { const g = new Geo(), P = []; for (let i = 0; i <= 26; i++) { const a = i * .5, r = .06 + i * .031; P.push([Math.sin(a) * r, Math.cos(a) * r, 0, .075]); } g.tube(P, NV, 5); return g; },
    tear: () => { const g = new Geo(); g.lathe([[0, .3], [.09, .1], [.13, -.04], [.09, -.14], [0, -.17]], C(0x7fd8ff), 7); return g; },
    starB: () => { const g = new Geo(), P = []; for (let i = 0; i < 5; i++) { const a = i * 1.2566, k = .63; P.push([[Math.sin(a) * .3, Math.cos(a) * .3], [Math.sin(a - k) * .14, Math.cos(a - k) * .14], [Math.sin(a + k) * .14, Math.cos(a + k) * .14]]); } for (const p of P) g.slab([[0, 0], p[2], p[0], p[1]], .1, W1); return g; },
    /* 各造型專用的碎片 */
    cream: () => { const g = new Geo(); g.ball(.17, .14, .17, W1, 9); g.at(.03, .13, 0, q => q.ball(.09, .09, .09, W1, 7)); return g; }, sprk: () => { const g = new Geo(); g.box(.24, .075, .075, W1, .035, 1); return g; }, tooth: () => { const g = new Geo(); g.cone(.1, .34, C(0xfff3dc), 5); return g; }, honey: () => { const g = new Geo(); g.lathe([[0, .22], [.06, .1], [.13, -.02], [.1, -.12], [0, -.15]], C(0xffa21f), 8); return g; }, crumb: () => { const g = new Geo(); g.box(.2, .16, .16, C(0xe0a048), .05, 1); return g; },
    egg: () => { const g = new Geo(); g.ball(.14, .18, .14, C(0xfff3dc), 9); return g; }, milk: () => { const g = new Geo(); g.box(.2, .34, .2, W1, .03, 1); g.at(0, .2, 0, q => q.box(.16, .1, .16, C(0x5b8def), .03, 1)); return g; }, pop: () => { const g = new Geo(); for (const [x, y, z] of [[0, .09, 0], [.1, -.03, .03], [-.09, -.02, .05], [0, -.03, -.1]]) g.at(x, y, z, q => q.ball(.105, .1, .105, y > 0 ? C(0xffe9a8) : C(0xfffaea), 6)); return g; }, pearl: () => { const g = new Geo(); g.ball(.14, .14, .14, (u, v) => v < .3 ? C(0x7a5348) : C(0x35221f), 9); return g; }, mochi: () => { const g = new Geo(); g.ball(.18, .17, .18, W1, 10); return g; },
    coneS: () => { const g = new Geo(); g.box(.4, .06, .4, C(0x3a3550), .02, 1); g.lathe([[0, .52], [.04, .5], [.08, .34], [.12, .2], [.17, .03]], [C(0xff7a2a), C(0xff7a2a), W1, C(0xff7a2a)], 9); return g; }, sock: () => { const g = new Geo(); g.at(0, .12, 0, q => q.lathe([[0, .24], [.1, .24], [.1, .14], [.095, -.1], [0, -.14]], [C(0xfaf5ea), C(0xe2574c), C(0xfaf5ea), C(0xfaf5ea)], 9)); g.at(0, 0, .09, q => q.ball(.1, .09, .18, C(0xfaf5ea), 9)); g.at(0, 0, .23, q => q.ball(.085, .08, .07, C(0xe2574c), 8)); return g; }, pud: () => { const g = new Geo(); g.box(.26, .2, .26, C(0xffd86a), .07, 1); g.at(0, .1, 0, q => q.box(.27, .07, .27, C(0xa8501a), .03, 1)); return g; }, rock: () => { const g = new Geo(); g.box(.26, .22, .24, C(0x4a4458), .05, 1); g.at(0, 0, .1, q => q.box(.18, .05, .06, C(0xff8a2a), .01, 1)); return g; }, pawM: () => { const g = new Geo(); const p = C(0xff7fa5); g.at(0, -.08, 0, q => q.ball(.22, .18, .05, p, 10)); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .55; g.at(Math.sin(a) * .3, Math.cos(a) * .26 + .0, 0, q => q.ball(.08, .1, .05, p, 7)); } return g; },
  };
  IMP.mesh = (V, k) => { const q = V.imM || (V.imM = {}); return q[k] || (q[k] = V.g.mesh(IMP.make[k](), { cast: !/star|core|hoop|cut|hole|frost|gt|ex|swirl|pawM/.test(k) })); };
  /* 造型 → 噴什麼。[碎片, 顏色]，沒有造型就只噴肉 */
  const RB = [0xff6b6b, 0xffb03a, 0xffe45c, 0x6fd38a, 0x5fb8ff, 0xa98af5].map(C);
  IMP.THEME = {
    cake: [['cream', [W1, C(0xffb3c8)]], ['sprk', RB]], maw: [['tooth', [W1]]], fishk: [['shard', [W1]], ['tear', [W1]]], waffle: [['honey', [W1]], ['crumb', [W1]]], skull: [['bone', [W1]]], fridge: [['egg', [W1]], ['milk', [W1]], ['sprk', RB]], popcorn: [['pop', [W1]]], roar: [['tooth', [W1]]], boba: [['pearl', [W1]], ['tear', [C(0xffd9b0)]]], dango: [['mochi', [C(0xff9fbd), W1, C(0x9ed67a)]]], spine: [['shard', [W1]], ['bone', [W1]]], cone: [['coneS', [W1]]], paw: [['starB', [C(0xffd9e4)]]], mantis: [['shard', [C(0x9fffd0)]]], wok: [['starB', [C(0xffe27a)]]],
    pudding: [['pud', [W1]]], lava: [['rock', [W1]]], squeak: [['starB', RB]], rainbow: [['starB', RB]], antler: [['shard', [W1]]], hanger: [['sock', [W1]]], globe: [['frost', [W1, C(0xbfe9ff)]]], eye: [['shard', [C(0xc9a2ff)]]], fan: [['frost', [W1]]],
  };
  /* ================= 噴出來的東西 ================= */
  const VP = View.prototype;
  VP.deb = function (k, o) { const L = this.imD || (this.imD = []); if (L.length >= (this.imLite ? 44 : IMP.MAX)) L.shift(); L.push({ k, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 17, r: [R() * 6, R() * 6, R() * 6], w: [(R() - .5) * 16, (R() - .5) * 10, (R() - .5) * 16], s: 1, c: W1, t: 0, life: .8, b: .35, gl: 0, ...o }); };
  /* 爆開的圖形：深藍外框、顏色、白心三層，正面對著鏡頭 */
  VP.boom = function (x, y, z, s, c, life = .13, core = 1) { (this.imB || (this.imB = [])).push({ x, y, z, s, c, t: 0, life, r: R() * 6, core }); if (this.imB.length > 14) this.imB.shift(); };
  VP.hoopAt = function (x, y, z, s, c, life = .3, at = 0) { (this.imH || (this.imH = [])).push({ x, y, z, s, c, t: -at, life }); if (this.imH.length > 8) this.imH.shift(); };
  VP.mark = function (k, x, y, z, a, s, life, c) { const L = this.imK || (this.imK = []); if (L.length > 15) L.shift(); L.push({ k, x, y, z, a, s, t: 0, life, c: c || W1, dx: x - MAP.beast[0], dz: z - MAP.beast[1] }); };
  /* 肉往玩家這邊噴成一把扇子，不是四面八方散掉 */
  VP.meat = function (h, n, pw, ice) { const bx = Math.sin(h.a), bz = Math.cos(h.a); for (let i = 0; i < n; i++) { const w = (R() - .5) * 1.9, v = pw * (.55 + R() * .75), sx = bx * Math.cos(w) + bz * Math.sin(w), sz = bz * Math.cos(w) - bx * Math.sin(w); this.deb(ice ? 'shard' : i === n - 1 && n > 4 ? 'steak' : i % 6 === 5 ? 'bone' : 'meat', { x: h.x, y: h.y + R() * .4, z: h.z + .3, vx: sx * v, vy: 2.5 + R() * pw * .8, vz: Math.max(.4, sz) * v, s: (ice ? .8 : .62) + R() * .5 + pw * .025, life: .6 + R() * .3 + pw * .02 }); } };
  VP.themeBits = function (h, id, n, pw) { const T = IMP.THEME[id]; if (!T) return; for (let i = 0; i < n; i++) { const [k, cs] = T[i % T.length], w = (R() - .5) * 2.4, v = pw * (.6 + R() * .7), bx = Math.sin(h.a), bz = Math.cos(h.a); this.deb(k, { x: h.x, y: h.y + R() * .5, z: h.z + .4, vx: (bx * Math.cos(w) + bz * Math.sin(w)) * v, vy: 3 + R() * pw * .8, vz: Math.max(.4, bz * Math.cos(w) - bx * Math.sin(w)) * v, c: cs[Math.floor(R() * cs.length)], s: 1.25 + R() * .6, life: .85 + R() * .4, gl: k === 'starB' || k === 'frost' ? .5 : 0, b: k === 'mochi' || k === 'pearl' ? .6 : .35 }); } };
  VP.sparks = function (h, n, c, v) { for (let i = 0; i < n; i++) { const a = R() * 6.28, w = v * (.6 + R() * .6), A = [h.x + Math.cos(a) * .3, h.y + Math.sin(a) * .3, h.z + .5], B = [h.x + Math.cos(a) * w, h.y + Math.sin(a) * w * .8, h.z + .5 + R()]; this.trac.push({ a: A, b: B, t: 0, w: 1.5 + v * .22, c: i % 3 ? c : W1, T: .15 }); } };
  /* 一下命中，照段數把所有東西疊上去 */
  VP.impact = function (l, h) {
    const L = IMP.LV[l], k = IMP.W[h.k] || 1, S = this.sim, b = S.b, cm = IMP.calm ? .4 : 1, c = h.c, dm = h.dm, look = typeof WLK !== 'undefined' && WLK.cur(this.sim, h.k), rgK = h.rage ? .55 : 1, ice = h.ice, t = this.t;
    const cc = ice ? [.55, .88, 1] : c, sz = L.star * (l < 5 ? .75 + .25 * k : 1) * (dm ? .6 : 1) * (h.rage && l < 4 ? .8 : 1);
    { const dg = !dm && l < 5 && S.hazards.some(q => !q.done); /* 地上有紅圈時：圖形縮小、往上移，不蓋住紅圈 */ const v = dm ? .5 : (l < 3 ? 2.3 : 1.8) * (b.size > 1.3 ? 1.12 : 1); this.boom(h.x * .8 + MAP.beast[0] * .2, h.y + v * .72 - .2 + (dg ? 1.1 : 0), h.z - .35 + v * .7 - (dg ? .5 : 0), dg ? sz * .6 : sz, cc, l === 1 ? .1 : l === 5 ? .2 : .11 + l * .02, l > 3 ? .78 : l > 1 ? 1 : .85); } // 往鏡頭方向推出來一點，畫在鼻子前面，主角在它下面
    if (l > 1) this.sparks(h, 3 + l * 2, cc, 1.2 + l * .55); if (l > 2) this.hoopAt(h.x, h.y, h.z + .5, 1.1 + l * .7, W1, .2 + l * .035); if (l > 3) this.hoopAt(h.x, h.y, h.z + .4, 1.5 + l * .85, mixC(cc, W1, .55), .3, .06); // 圈圈一律偏白，不會跟地上的紅圈搞混
    if (!dm) { const n = Math.round(L.bits * (h.rage && l < 3 ? .5 : 1) * (this.imLite ? .5 : 1)); if (n) this.meat(h, ice ? n + 2 : look ? Math.ceil(n * .5) : n, 2.6 + l * 1.25, ice); if (look) this.themeBits(h, look, l === 1 ? 2 : l * 2 + 2, 3 + l * .9); }
    // 痕跡：刀痕、箭、腫包、霜花
    if (!dm && !ice && (l > 1 || h.rage) && l < 5) { const m = look === 'paw' ? 'pawM' : IMP.MARK[h.k] || 'bump', j = () => (R() - .5) * 1.7 * b.size; this.mark(m, h.x + j(), m === 'bump' ? 3.2 * b.size : h.y + .2 + R() * 1.1, h.z + .35, (this.sd || 1) * (.35 + R() * .5), (.75 + l * .16) * (m === 'cut' ? 1.15 : 1), h.rage ? 6 : 1.1 + l * .3, m === 'frost' ? cc : null); }
    // 定格＋巨獸反應
    const gap = t - (this.imT || -9), fz = L.stop * (.7 + .3 * k) * rgK * cm; if (fz > 0 && (l > 3 || gap > (h.rage ? .4 : .22))) { this.imT = t; this.imF = Math.max(this.imF || 0, fz); this.imSw = .42; }
    if (!dm) { const pu = L.push * (.55 + .45 * k) * rgK; if (this.imF > 0) this.imPush = Math.max(this.imPush || 0, pu); else this.knock = Math.max(this.knock, pu); if (L.hop && !IMP.calm) this.imHop = Math.max(this.imHop || 0, L.hop * k); if (L.face && !(this.imFx > t && this.imFk === 'swirl')) { this.imFk = l === 5 ? 'ex' : 'gt'; this.imFx = t + L.face; } if (l > 2) { const B = MAP.beast; this.burst(B[0], .15, B[1] + 2.4 * b.size, 4 + l * 2, i => { const s = i % 2 ? 1 : -1; return { x: B[0] + s * (1.6 + R()) * b.size, vx: s * (1.5 + R() * 2.5), vy: .6 + R(), vz: 1 + R() * 2, k: 10, s: .5 + R() * .5, c: [.96, .97, 1], a: .8, life: .5, grow: 1.6 }; }); } if (l === 2 || l === 4) for (const s of [-1, 1]) this.deb('tear', { x: MAP.beast[0] + s * .7 * b.size, y: 3.1 * b.size, z: MAP.beast[1] + 3.2 * b.size, vx: s * (2 + R() * 1.5), vy: 4 + R() * 2, vz: 1.5, s: .9, r: [0, 0, 0], w: [0, 0, s * 4], life: .55 }); }
    this.cam.shake = Math.max(this.cam.shake, L.shake * (.6 + .4 * k) * cm * rgK); if (L.zoom && !dm) this.cam.d -= L.zoom * cm;
  };
  /* 命中點：武器碰到巨獸的地方，偏向鏡頭這一側 */
  IMP.at = (V, d, q) => { const p = V.sim.p, B = MAP.beast, s = V.sim.b.size, dm = typeof DMY !== 'undefined' && DMY.busy, a = Math.atan2(p.x - B[0], p.z - B[1]); if (dm) return { x: d.far && d.far.hx || B[0], y: 1.6, z: (d.far && d.far.hz || B[1]) + .3, a, dm: true, k: q.k, c: q.c, rage: q.rage }; return { x: B[0] + Math.sin(a) * 2.3 * s, y: 2.0 + (s - 1) * .7, z: B[1] + Math.cos(a) * 2.9 * s + .1, a, k: q.k, c: q.c, rage: q.rage, ice: V.sim.b.sh > 0 }; };
  const colOf = (S, w) => { const T = S.wtier(w); return T ? TCOL[w][T] : [1, .72, .25]; };

  { const o = View.prototype.part; View.prototype.part = function (q) { if (this.imMute && (q.k === 12 && q.c[0] > .9 && q.c[2] < .95 || q.k === 14 && q.grow > 4.9)) return; return o.call(this, q); }; } // 舊的紅點和花朵形火花，換成肉塊和爆開的圖形
  IMP.wrap(View, 'on', function (o, a) {
    const [e, d] = a, S = this.sim, p = S.p; if (!IMP.on) return o.apply(this, a);
    if (e === 'slash' && !d.tree || e === 'bang' && d.me && !(p.aim === 'tree')) { this.imQ = { k: d.k || 'gun', sup: d.sup, rage: d.rage, c: colOf(S, d.k || 'gun') }; this.imMute = 1; o.apply(this, a); this.imMute = 0; this.stop = 0; this.knock = Math.min(this.knock, .3); return; }
    if (e === 'hit' && d.kind === 0) {
      const q = this.imQ || { k: S.wep().id, sup: false, rage: p.rage > 0, c: colOf(S, S.wep().id) }, h = IMP.at(this, d, q), l = d.imL || IMP.level(d, q.sup, h.ice), n = this.texts[this.texts.length - 1], legacySerial = this.legacyTextSerial; this.imMute = 1; o.apply(this, a); this.imMute = 0; if (this.legacyTexts && this.legacyTextSerial !== legacySerial) { const lt = this.legacyTexts[this.legacyTexts.length - 1]; if (lt) { lt.size *= IMP.LV[l].num; if (l > 2) lt.life = .95; } } const t = this.texts[this.texts.length - 1]; if (t && t !== n) { t.size *= IMP.LV[l].num; if (l > 2) { t.life = .95; t.col = l > 3 ? '#ffe45c' : t.col; } if (h.ice) t.col = '#c9f1ff'; }
      this.impact(l, h); if (q.rage) this.imN = (this.imN || 0) + 1; if (h.ice && !h.dm) { const b = S.b, k = Math.floor(b.sh / b.shM * 3); if (this.imIce !== undefined && k < this.imIce) { this.hoopAt(h.x, h.y + .8, h.z + .6, 2.6, [.75, .95, 1], .3); this.meat({ ...h, y: h.y + 1 }, 8, 6, 1); this.cam.shake = Math.max(this.cam.shake, .16); } this.imIce = k; } return;
    }
    if (e === 'armorBreak') { this.imMute = 1; o.apply(this, a); this.imMute = 0; const dm = typeof DMY !== 'undefined' && DMY.busy, B = MAP.beast, b = d, h = { x: B[0], y: 2.4 * (dm ? .7 : b.size), z: B[1] + (dm ? .8 : 3 * b.size), a: 0, k: 'hammer', c: [.6, .9, 1], dm, ice: true }; this.stop = 0; this.impact(4, h); this.imIce = undefined; if (!dm) { for (let i = 0; i < 12; i++) { const u = i / 12 * 6.283, s = b.size; this.deb('plate', { x: B[0] + Math.sin(u) * 2.6 * s, y: 1.4 + (i % 3) * 1.2 * s, z: B[1] + Math.cos(u) * 2.9 * s, vx: Math.sin(u) * (5 + R() * 4), vy: 4 + R() * 5, vz: Math.cos(u) * 4 + 3 + R() * 3, s: .9 + R() * .7, life: 1.3 + R() * .4, b: .3, g: 15, gl: .15 }); } this.imFk = 'swirl'; this.imFx = this.t + 2.4; this.imDz = this.t + 2.4; } return; }
    if (e === 'kill') { this.imMute = 1; o.apply(this, a); this.imMute = 0; const B = MAP.beast, s = S.b.size, near = Math.hypot(p.x - B[0], p.z - B[1]) < 12, q = this.imQ || { k: S.wep().id, c: [1, .72, .25] }; if (!near && !(S.region(p.x, p.z) === 0)) return; this.imN = 0; for (const m of this.imK || []) m.life = Math.min(m.life, m.t + .2); const h = { x: B[0], y: 2.5 * s, z: B[1] + 2.9 * s, a: 0, k: near ? q.k : 'blade', c: near ? q.c : [1, .72, .25] }; this.imT = -9; this.impact(5, h); for (let i = 0; i < 3; i++) this.deb('steak', { x: B[0], y: 3, z: B[1] + 2 * s, vx: (i - 1) * 3.4, vy: 9 + R() * 2, vz: 3 + R() * 2, s: 1.5, life: 1.5, b: .45 }); this.deb('ham', { x: B[0], y: 3.2, z: B[1] + 2 * s, vx: clamp((p.x - B[0]) * .8, -2.4, 2.4) + (p.x >= B[0] ? 1.3 : -1.3), vy: 12.5, vz: 4.2, g: 17, s: 1.35, r: [0, R() * 6, .5], w: [5, 0, 3], life: 2.3, b: .34, big: 1 }); return; }
    if (e === 'rage') { this.imN = 0; o.apply(this, a); this.stop = 0; const c = colOf(S, d.w ? d.w.id : S.wep().id); for (let i = 0; i < 3; i++) this.hoopAt(p.x, 1.2, p.z + .2, 1.6 + i * 1.3, i === 1 ? W1 : c, .34, i * .07); this.imF = Math.max(this.imF || 0, IMP.calm ? 0 : .07); return; }
    if (e === 'rageEnd') { o.apply(this, a); IMP.finish(this); return; }
    if (e === 'layer') { const m = this.knock; o.apply(this, a); this.knock = Math.max(m, .6); return; }
    o.apply(this, a); if (this.stop > 0) this.stop = 0;
  });
  /* 大招收招：大招裡留下的痕跡先一起亮，再一起爆開。只有畫面，沒有多的傷害 */
  IMP.finish = V => { const S = V.sim, n = V.imN || 0, dm = S.D && S.D.on; V.imN = 0; if (n < 3 || S.b.st !== 'on' || !S.p.near && !dm) return; if (dm) return; const k = S.wep().id; V.imEnd = { t: 0, n, k, c: colOf(S, k) }; for (const m of V.imK || []) if (m.life > 2) { m.life = m.t + .16 + R() * .1; m.hot = 1; } if (V.imFin) V.imFin(k); };

  IMP.wrap(View, 'update', function (o, a) {
    const dt = a[0], S = this.sim, F = this.imF > 0; if (F) { this.imF -= dt; if (this.imF <= 0) { this.imF = 0; this.knock = Math.max(this.knock, this.imPush || 0); this.imPush = 0; } }
    const kn = this.knock; o.apply(this, a); if (F && this.imF > 0) this.knock = kn; const u = F ? dt * .12 : dt; if (F) for (const L of [this.sl, this.cut]) for (const q of L) q.t -= dt * .85;
    if (this.imHop > 0 && !F) { this.imHv = this.imHv === undefined ? 1 : this.imHv; this.imHt = (this.imHt || 0) + dt; if (this.imHt > .3) { this.imHt = 0; this.imHop = 0; this.cam.shake = Math.max(this.cam.shake, .08); } }
    for (const k of ['imB', 'imH']) if (this[k] && this[k].length) { for (const q of this[k]) q.t += k === 'imB' ? (F ? dt * .5 : dt) : u; this[k] = this[k].filter(q => q.t < q.life); }
    if (this.imK && this.imK.length) { for (const q of this.imK) q.t += dt; this.imK = this.imK.filter(q => q.t < q.life); if (S.b.st === 'enter') this.imK = []; }
    if (this.imEnd) { const E = this.imEnd; E.t += dt; if (E.t > .2) { this.imEnd = null; if (S.b.st === 'on') { const h = IMP.at(this, {}, { k: E.k, c: E.c }); h.y += .4; this.imT = -9; this.impact(4, h); this.text(h.x, h.y + 2.2, h.z, (IMP.END[E.k] || (WEAPONS.find(w => w.id === E.k) || {}).rage || '大招') + ' ' + E.n + ' 連！', '#ffe45c', 38, 1.2); if (E.k === 'hammer' || E.k === 'axe') this.crack(S.p.x, S.p.z, Math.atan2(MAP.beast[0] - S.p.x, MAP.beast[1] - S.p.z), E.c, 5); } } }
    if (this.imD && this.imD.length) { for (const q of this.imD) { q.t += u; q.vy -= q.g * u; q.x += q.vx * u; q.y += q.vy * u; q.z += q.vz * u; for (let i = 0; i < 3; i++) q.r[i] += q.w[i] * u; const fl = .12 * q.s + (q.big ? .35 : 0); if (q.y < fl && q.vy < 0) { q.y = fl; if (q.big && q.vy < -4) { this.cam.shake = Math.max(this.cam.shake, .16); this.burst(q.x, .15, q.z, 9, i => ({ vx: Math.cos(i * .7) * 3.2, vy: .8, vz: Math.sin(i * .7) * 2.6, k: 10, s: .6, c: [.97, .98, 1], a: .8, life: .45, grow: 1.5 })); if (this.imThud) this.imThud(); q.sq = .28; } q.vy *= -q.b; q.vx *= .62; q.vz *= .62; for (let i = 0; i < 3; i++) q.w[i] *= .5; } if (q.sq) q.sq = Math.max(0, q.sq - u); } this.imD = this.imD.filter(q => q.t < q.life); }
  });
  /* 定格時，揮刀停在砍中的那一格，巨獸停在被壓扁的那一格 */
  IMP.wrap(View, 'render', function (o, a) { const p = this.sim.p, b = this.sim.b; if (!(this.imF > 0)) return o.apply(this, a); const s = p.swing, u = b.punch; if (s > 0) p.swing = Math.max(.02, this.imSw || .42); b.punch = 1; try { return o.apply(this, a); } finally { p.swing = s; b.punch = u; } });
  { const o = View.prototype.peng; View.prototype.peng = function (x, y, z, r, q) { if (q && q.coat && q.mesh && this.sim.p.rage > 0) q = { ...q, hs: (q.hs || 1) * 1.28 }; return o.call(this, x, y, z, r, q); }; } // 大招時武器變大
  /* 巨獸的表情和被打飛的高度：攔下眼皮，換成 > <、X、漩渦 */
  IMP.wrap(View, 'drawBeast', function (o, a) {
    const t = this.t, b = this.sim.b, face = this.imFx > t && b.st !== 'enter' ? this.imFk : null, hv = this.imHop > 0 ? Math.sin(Math.min(1, (this.imHt || 0) / .3) * 3.1416) * this.imHop : 0; if (!face && !hv) return o.apply(this, a);
    const G = this.g, M = this.M, od = G.hook, eyes = [], pu = b.punch; if (face) b.punch = Math.max(pu, .56);
    Gfx.hook(G, IMP.hopHook, hv, face, M, eyes);
    try { o.apply(this, a); } finally { G.hook = od; b.punch = pu; }
    if (face) { const me = IMP.mesh(this, face), X = this.x; for (const [x, y, z, s] of eyes) { const d = x > MAP.beast[0] ? 1 : -1; X.reset().move(x, y + s * .5, z + s * .9).rx(-.62); if (face === 'gt') X.scale(-d, 1, 1); if (face === 'swirl') X.rz(t * 7 * d); X.scale(s * (face === 'swirl' ? .72 : .78)); if (face === 'gt' && d > 0) X.scale(1, -1, 1); G.draw(me, X, 1, 1, 1, .2); } }
    if (this.imDz > t && b.st === 'on') { const X = this.x, s = b.size, y = ((this.bTop && this.bTop[0]) || 4.4 * s) + .4; for (let i = 0; i < 4; i++) { const k = t * 4 + i * 1.571; X.reset().move(MAP.beast[0] + Math.sin(k) * 1.5 * s, y + Math.sin(k * 2) * .12, MAP.beast[1] + 2.4 * s + Math.cos(k) * .8).rx(-.7).rz(t * 5).scale(1.15); G.draw(IMP.mesh(this, 'starB'), X, 1, .85, .3, .6); } }
  });
  IMP.wrap(View, 'drawPets', function (o, a) {
    o.apply(this, a); const G = this.g, X = this.x, B = this.sim.b; if (!IMP.on) return;
    for (const q of this.imK || []) { const k = q.t / q.life, pop = Math.min(1, q.t / .07), out = k > .8 && !q.hot ? (1 - k) / .2 : 1, s = q.s * (pop < 1 ? .4 + pop * .8 : 1 + Math.max(0, .2 - (q.t - .07) * 2)) * out, x = MAP.beast[0] + q.dx, z = MAP.beast[1] + q.dz - this.knock * .45; if (s <= .01) continue; X.reset().move(x, q.y, z); if (q.k === 'arrow') X.ry(q.a * .8).rx(-.35 + Math.sin(q.t * 60) * Math.max(0, .2 - q.t) * 1.2).scale(s * .9); else if (q.k === 'bump') X.rz(q.a * .4).scale(s, s * (1 + Math.sin(q.t * 26) * Math.max(0, .35 - q.t)), s); else X.rx(-.55).rz(q.a).scale(s * (B.size > 1.4 ? 1.2 : 1)); G.draw(IMP.mesh(this, q.k), X, ...(q.hot ? [1, 1, 1] : q.c), q.hot ? 2 : q.k === 'frost' ? .8 : .35); }
    for (const q of this.imD || []) { const k = q.t / q.life, s = q.s * (k > .78 ? (1 - k) / .22 : 1), sq = q.sq ? 1 - Math.sin(q.sq / .28 * 3.14) * .35 : 1; X.reset().move(q.x, q.y, q.z).scale(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)).ry(q.r[1]).rx(q.r[0]).rz(q.r[2]).scale(s); G.draw(IMP.mesh(this, q.k), X, q.c[0], q.c[1], q.c[2], q.gl); }
    const st = IMP.mesh(this, 'star'), co = IMP.mesh(this, 'core');
    for (const q of this.imB || []) { const k = q.t / q.life, s = q.s * (k < .25 ? .55 + k * 2.2 : 1.1 - Math.pow((k - .25) / .75, 2) * .85); if (s < .02) continue; const f = (m, z, w, c, g, r = 0) => { X.reset().move(q.x, q.y, q.z).rx(-.8).move(0, 0, z).rz(q.r + r).scale(s * w); G.draw(m, X, c[0], c[1], c[2], g); }; f(st, 0, 1.12, NV, 1); f(st, .05, 1, q.c, 1); f(co, .1, .62 * q.core, W1, 1, .4); }
    for (const q of this.imH || []) { if (q.t < 0) continue; const k = q.t / q.life, e = 1 - Math.pow(1 - k, 3), s = q.s * (.25 + e * .85); X.reset().move(q.x, q.y, q.z).rx(-.8).scale(s, s, s * Math.max(.05, 1 - k) * 2); const w = 1 - k; X.scale(1, 1, 1); const c = q.c || W1; G.draw(IMP.mesh(this, 'hoop'), X, c[0], c[1], c[2], 1); void w; }
  });
}

/* ================= 聲音：段數越高，疊越多層 ================= */
if (typeof Sound !== 'undefined') {
  IMP.snd = {
    /* 打到肉：1 啪；2 啪＋叮；3 咚；4 咚＋脆裂；5 先靜一下，再一聲大的 */
    1(s, v) { s.noise(2100, 480, .06, .42 * v, .8); s.tone(230, 78, .1, .5 * v, 'triangle'); s.noise(700, 260, .05, .2 * v, 1.2, 'bandpass', .02); },
    2(s, v) { IMP.snd[1](s, v * 1.1); s.tone(1760, 2640, .13, .13, 'triangle', .01); s.tone(2640, 2600, .2, .06, 'sine', .04); s.tone(120, 46, .18, .6 * v, 'sine'); },
    3(s, v) { s.noise(3000, 240, .16, .6 * v, .6); s.tone(150, 38, .3, .95 * v, 'sine'); s.tone(78, 30, .26, .5 * v, 'triangle', .02); s.noise(520, 90, .28, .34 * v, .7, 'lowpass', .05); },
    4(s, v) { IMP.snd[3](s, v * 1.1); s.tone(56, 24, .55, .95, 'sine', .03); s.noise(5200, 900, .22, .3, .7, 'highpass', .02); [1320, 1980, 2640].forEach((f, i) => s.tone(f, f * 1.03, .16, .08, 'triangle', .05 + i * .03)); [.09, .15, .22].forEach(t => s.noise(900, 300, .05, .16, 1.4, 'bandpass', t)); },
    5(s) { const a = .13; s.noise(7000, 2500, .09, .2, 1.2, 'highpass'); s.tone(62, 22, .9, 1, 'sine', a); s.tone(124, 34, .5, .8, 'triangle', a); s.noise(2400, 90, .7, .6, .6, 'lowpass', a); for (let i = 0; i < 7; i++) s.noise(1100 + (i % 3) * 260, 340, .05, .2, 1.3, 'bandpass', a + .16 + i * .055); },
    ice(s, l, v) { [2093, 2794, 1568][l % 3] && s.tone([2093, 2794, 1568][l % 3], 1400, .1, .13 * v, 'triangle'); s.noise(4800, 2400, .06, .34 * v, 1.8); s.tone(420, 260, .05, .3 * v, 'square'); if (l > 2) s.tone(130, 44, .24, .7 * v, 'sine'); },
    smash(s) { s.noise(6500, 700, .5, .6, .6); [2637, 2093, 3136, 1760, 2349, 1397].forEach((f, i) => s.tone(f, f * .72, .2, .11, 'triangle', .02 + i * .035)); s.tone(96, 26, .6, 1, 'sine'); for (let i = 0; i < 6; i++) s.noise(3800 - i * 300, 1500, .04, .18, 2.4, 'bandpass', .22 + i * .06); [880, 1175].forEach((f, i) => s.tone(f, f * .97, .5, .06, 'sine', .45 + i * .14)); },
    end(s) { s.noise(900, 7000, .2, .3, 1.4); s.tone(330, 1320, .2, .14, 'sawtooth'); }, // 收招前往上拉
    thud(s) { s.tone(105, 36, .26, .8, 'sine'); s.noise(420, 90, .2, .36, .7, 'lowpass'); s.noise(1500, 600, .05, .16, 1); },
    /* 造型自己的聲音 */
    cake: s => s.noise(900, 300, .12, .3, .6, 'lowpass'), maw: s => { s.noise(1500, 500, .05, .4, 2.5); s.tone(180, 120, .08, .25, 'square'); }, fishk: s => { s.noise(1300, 2600, .05, .7, .7); s.noise(500, 180, .09, .4, .8, 'lowpass', .02); }, waffle: s => s.noise(2600, 1700, .05, .3, 2), fridge: s => { s.tone(240, 200, .12, .22, 'square'); s.tone(1500, 1450, .1, .07, 'triangle', .03); }, popcorn: s => [0, .04, .07].forEach(t => s.noise(1700, 900, .025, .34, 2.4, 'bandpass', t)), roar: s => { s.tone(170, 70, .26, .32, 'sawtooth'); s.noise(500, 220, .24, .26, 1.2); }, boba: s => { s.tone(300, 720, .07, .3, 'sine'); s.tone(620, 260, .05, .2, 'sine', .05); }, dango: s => s.tone(260, 420, .09, .3, 'sine'), cone: s => { s.tone(392, 392, .1, .16, 'square'); s.tone(494, 494, .1, .12, 'square'); }, paw: s => s.tone(620, 980, .09, .2, 'sine'), wok: s => { s.tone(1180, 1120, .28, .14, 'triangle'); s.tone(1830, 1790, .2, .08, 'square'); }, pudding: s => [0, .07, .14].forEach((t, i) => s.tone(210 + i * 30, 330 + i * 20, .06, .26 - i * .06, 'sine', t)), squeak: s => { s.tone(900, 1700, .07, .24, 'triangle'); s.tone(1700, 800, .09, .2, 'triangle', .07); }, rainbow: s => [1047, 1319, 1568].forEach((f, i) => s.tone(f, f, .1, .09, 'triangle', i * .03)), hanger: s => { s.tone(140, 90, .16, .2, 'sawtooth'); }, globe: s => [2093, 2637].forEach((f, i) => s.tone(f, f, .18, .07, 'sine', i * .05)), fan: s => s.noise(700, 1500, .16, .2, 1),
  };
  IMP.wrap(Sound, 'play', function (o, a) {
    const [e, d] = a; if (!IMP.on || !this.ac) return o.apply(this, a);
    if (e === 'hit' && d.kind === 0) { const l = d.imL || (d.cr ? 2 : 1), k = d.imK || 'blade'; if (l < 3 ? !this.ok('hit', .05) : !this.ok('hitB', .07)) return; this.last.hit = this.ac.currentTime; const v = .75 + .25 * (IMP.W[k] || 1) * (d.imR ? .7 : 1); if (d.imI) IMP.snd.ice(this, l, v); else IMP.snd[l](this, v); const lk = d.imLk; if (lk && IMP.snd[lk] && this.ok('lk', .09)) IMP.snd[lk](this); return; }
    if (e === 'kill') { if (this.ok('killI', .3)) IMP.snd[5](this); return o.apply(this, a); }
    if (e === 'armorBreak') { if (this.ok('armb', .3)) IMP.snd.smash(this); return; }
    return o.apply(this, a);
  });
}
/* 段數先算好寫在事件裡，畫面和聲音看到的是同一個 */
if (typeof Game !== 'undefined') IMP.wrap(Game, 'on', function (o, a) {
  const [e, d] = a; if (this.view && IMP.on) { if (e === 'slash' && !d.tree) this.imS = [d.k, d.sup, d.rage]; else if (e === 'bang' && d.me) this.imS = ['gun', d.sup, d.rage]; else if (e === 'hit' && d.kind === 0) { const q = this.imS || [this.sim.wep().id, false, false]; d.imI = this.sim.b.sh > 0; d.imL = IMP.level(d, q[1], d.imI); d.imK = q[0]; d.imR = q[2]; if (typeof WLK !== 'undefined') d.imLk = WLK.cur(this.sim, d.imK); } if (!this.view.imThud) { const S = this.snd; this.view.imThud = () => { if (S.ac && S.ok('thudI', .1)) IMP.snd.thud(S); }; this.view.imFin = () => { if (S.ac && S.ok('endI', .3)) IMP.snd.end(S); }; } }
  return o.apply(this, a);
});
