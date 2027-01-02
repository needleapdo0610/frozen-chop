/* 抽寶箱重新整理（試做一輪）：沒有包包，每種武器一把，餵的每一條都變成某一把的經驗。放在 main.js 前面最後載入。
   數字全部在 RD，要調快慢只改這裡。這一支還不能直接放進正式遊戲：少了舊存檔換算。 */
'use strict';
const RD = (() => {
const RD = {
  first: ['blade', 'gun', 'kite', 'axe', 'hammer'],          // 一開始就有的五把，前三把帶在身上
  more: ['bow', 'twin', 'spear', 'staff', 'mochi', 'rod', 'fish', 'stick', 'whis', 'sled', 'pan'], // 之後吃到第幾條會吐出新的一把
  moreAt: [60, 350, 900, 1700, 2800, 4500, 7000, 9500, 12500, 16000, 20000],
  size: [[1, .8], [3, .16], [10, .0365], [0, .0035]],         // 長多少、多常發生；0 是大爆
  must: 200, boomMin: 30, boomPct: .02,                       // 幾條內一定大爆一次（所以每一輪都有）；大爆長這一階的幾成
  jack: .1, jackMin: 120, jackPct: .15,                       // 大爆裡面有一成是超級大爆
  cell: [50, 70, 140, 240, 250],                              // 每一階裡面再分小格，滿一格送一次免費洗
  bar: [50, 700, 2800, 9600, 3000],                          // 普通→稀有→罕見→深淵→傳說→每顆星，各要多少經驗
  gate: [0, 0, 2000, 7000, 18000],                            // 總共吃滿幾條，才開得到那一階
  carry: .5, lag: 3,                                          // 身上三把吃掉幾成；落後兩階以上長幾倍
  wash: 5, lock: 5, free: 3, elem: 30,                        // 都花鯛魚燒：洗一次幾條、每鎖一條多幾條；升階送幾次免費洗；換火冰毒雷暗光水幾條
  inset: 0,                                                   // 下面有別的東西（像選單的五個分頁）要讓出多高
  round: 200, minutes: 12,                                    // 一輪幾條、大約玩多久存滿
};
const { RANKS, ATTRS, POTS, PGR, FAM, UNIQ } = CHEST, wi = id => WEAPONS.findIndex(q => q.id === id), nameW = o => WEAPONS[o.w].name;
/* ---------- 規則 ---------- */
Object.assign(RD, {
  of(S) { const c = CHEST.of(S).raw; if (!c.rd) c.rd = { m: 0, nw: 0, x: {}, st: {}, fr: {} }; for (const k of ['fr', 'pd', 'ud']) if (!c.rd[k]) c.rd[k] = {}; return c.rd; },
  list(S) { return CHEST.of(S).L; }, one(S, w) { return CHEST.of(S).L.find(q => q.w === w) || null; },
  carried(S) { return S.slots().map(wi); },
  top(n) { let r = 4; while (r > 1 && n < RD.gate[r]) r--; return r; },                 // 現在最高開到哪一階
  nextGate(n) { const r = RD.top(n) + 1; return r > 4 ? null : { r, at: RD.gate[r], from: RD.gate[r - 1] }; },
  nextNew(S) { const d = RD.of(S); return d.nw < RD.more.length ? RD.moreAt[d.nw] - CHEST.of(S).raw.n : 0; },
  x(S, o) { return RD.of(S).x[o.w] || 0; }, stars(S, o) { return RD.of(S).st[o.w] || 0; },
  part(S, o) { return Math.min(1, RD.x(S, o) / RD.bar[o.r]); },
  full(S, o) { return o.r < 4 && RD.x(S, o) >= RD.bar[o.r]; },                          // 點數滿了，在等那一階開放
  cellN(r, x) { return Math.floor(Math.min(x, RD.bar[r]) / RD.cell[r] + 1e-9); },
  /* 這一小格：滿了幾成、還差幾點 */
  cellP(S, o) { const x = RD.x(S, o), c = RD.cell[o.r]; return RD.full(S, o) ? 1 : (x % c) / c; }, cellLeft(S, o) { const c = RD.cell[o.r]; return c - RD.x(S, o) % c; },
  /* 眼前最近的好事，永遠有一個。給一句話 */
  soon(S) {
    const n = CHEST.of(S).raw.n, nw = RD.nextNew(S), g = RD.nextGate(n), C = RD.carried(S).map(w => RD.one(S, w)).filter(Boolean); if (nw > 0 && nw <= 150) return '再餵 ' + nw + ' 條，拿到新武器'; if (g && g.at - n <= 300) return '再餵 ' + (g.at - n) + ' 條，開放' + RANKS[g.r].name;
    const L = C.concat(RD.list(S)).filter(o => !RD.full(S, o)).map(o => [o, RD.cellLeft(S, o), RD.x(S, o) + RD.cellLeft(S, o) >= RD.bar[o.r]]).sort((a, b) => a[1] - b[1] - (a[2] ? 40 : 0) + (b[2] ? 40 : 0)), q = L[0]; if (!q) return g ? '再餵 ' + (g.at - n) + ' 條，開放' + RANKS[g.r].name : ''; return nameW(q[0]) + '再 ' + q[1] + ' 點' + (q[2] ? q[0].r === 4 ? '多一顆星' : '升' + RANKS[q[0].r + 1].name : '滿一格');
  },
  /* 威力：跟原本同一種算法，乘十讓每一輪都看得到數字在動；經驗條長的時候也跟著變強 */
  pw(S, o, p = o.p, a = o.a) {
    const N = RANKS[Math.min(4, o.r + 1)], k = RANKS[o.r].atk + (N.atk - RANKS[o.r].atk) * RD.part(S, o); let v = k * 80 + (o.r === 4 ? 10 + RD.stars(S, o) * .4 : 0);
    for (const q of a) v += CHEST.aval(o, q) * ATTRS[q[0]].e; for (const q of p) v += POTS[q[0]].v[q[1] - 1] * POTS[q[0]].e; if (CHEST.pairOf(p)) v += 3; const st = CHEST.setOf(o, p); if (st) v += st.e; return Math.round((100 + v) * 10);
  },
  /* 把屬性補到這一階該有的條數，回傳多了哪幾條的說明 */
  fill(S, o) {
    const T = [], R0 = RANKS[o.r]; o.g = Math.max(o.g, [1, 1, 1, 2, 2][o.r]);
    while (o.a.length < R0.na) { const L = ATTRS.map((_, i) => i).filter(i => !o.a.some(q => q[0] === i)), q = [L[Math.floor(R() * L.length)], Math.floor(R() * 10)]; o.a.push(q); T.push(CHEST.atext(o, q)); }
    while (o.p.length < R0.np) { const q = CHEST.rollLine(o, o.p.length, o.p); o.p.push(q); T.push(POTS[q[0]].k ? CHEST.ptext(S, o, q) : POTS[q[0]].n); }
    for (const k of ['pd', 'ud']) { const q = RD.of(S)[k][o.w]; if (!q) continue; for (let i = q.a.length; i < o.a.length; i++) q.a.push(q.a.some(v => v[0] === o.a[i][0]) ? [ATTRS.findIndex((_, j) => !q.a.some(v => v[0] === j) && !o.a.some(v => v[0] === j)), o.a[i][1]] : o.a[i]); for (let i = q.p.length; i < o.p.length; i++) q.p.push(o.p[i]); }
    if (o.r === 4) T.push('專屬「' + UNIQ[WEAPONS[o.w].id].n + '」'); return T;
  },
  add(S, w, r = 0) { const o = { w, r, lock: 0, on: 1, nu: 0, el: 0, a: [], p: [], g: 1, gp: 0 }; RD.fill(S, o); CHEST.of(S).L.push(o); CHEST.put(S); return o; },
  /* 經驗滿了、那一階也開了，就升。一次最多升一階 */
  climb(S, o) {
    const d = RD.of(S), n = CHEST.of(S).raw.n, x = d.x[o.w] || 0; if (x < RD.bar[o.r]) return null; if (o.r === 4) { d.x[o.w] = x - RD.bar[4]; d.st[o.w] = (d.st[o.w] || 0) + 1; return { k: 'star', o, n: d.st[o.w] }; }
    if (o.r + 1 > RD.top(n)) return null; const a = o.r; d.x[o.w] = x - RD.bar[a]; o.r++; d.fr[o.w] = (d.fr[o.w] || 0) + RD.free; const t = RD.fill(S, o); CHEST.put(S); return { k: 'rank', o, a, b: o.r, t };
  },
  /* 餵一條。回傳：給了哪一把、長多少、是不是大爆、有沒有大事 */
  feed(S) {
    const c = CHEST.of(S).raw, d = RD.of(S), L = RD.list(S); if (c.f < 1) return null; const t0 = RD.top(c.n), ev = []; c.f--; c.n++; d.m++;
    const C = RD.carried(S).map(w => RD.one(S, w)).filter(Boolean), P = R() < RD.carry && C.length ? C : L, o = P[Math.floor(R() * P.length)]; let k = R(), z = 0; while (z < 3 && (k -= RD.size[z][1]) >= 0) z++; if (d.m >= RD.must) z = 3; if (z === 3) d.m = 0;
    const jk = z === 3 && R() < RD.jack; let v = z === 3 ? Math.max(jk ? RD.jackMin : RD.boomMin, Math.round(RD.bar[o.r] * (jk ? RD.jackPct : RD.boomPct))) : RD.size[z][0]; if (o.r <= Math.max(...C.map(q => q.r)) - 2) v *= RD.lag; const x0 = d.x[o.w] || 0, cn = RD.cellN(o.r, x0 + v) - RD.cellN(o.r, x0); d.x[o.w] = x0 + v; if (cn > 0) d.fr[o.w] = (d.fr[o.w] || 0) + cn;
    if (z === 3) ev.push({ k: jk ? 'jack' : 'boom', o, v });
    const t1 = RD.top(c.n); if (t1 > t0) { ev.push({ k: 'gate', r: t1 }); for (const q of L) { const e = RD.climb(S, q); if (e) ev.push(e); } } else { const e = RD.climb(S, o); if (e) ev.push(e); }
    if (d.nw < RD.more.length && c.n >= RD.moreAt[d.nw]) { const w = wi(RD.more[d.nw++]), r = Math.max(0, Math.min(...C.map(q => q.r)) - 1), q = RD.add(S, w, r); ev.push({ k: 'new', o: q }); }
    return { o, v, z, ev, cells: Math.max(0, cn) };
  },
  /* 洗屬性：鎖住的不動，其他全部換新，看過再決定要不要換 */
  cost(S, o, n) { return RD.of(S).fr[o.w] > 0 ? 0 : RD.wash + RD.lock * n; },
  wash1(S, o, keep) {
    const c = CHEST.of(S).raw, na = o.a.length, n = RD.cost(S, o, keep.length); if (c.f < n || keep.length >= na + o.p.length) return null; c.f -= n; if (!n) RD.of(S).fr[o.w]--; let up = false;
    if (PGR[o.g].must) { o.gp++; if (o.gp >= PGR[o.g].must || R() * 100 < PGR[o.g].up) { up = true; o.g++; o.gp = 0; } }
    const a = o.a.map((q, i) => keep.includes(i) ? q : 0); for (let i = 0; i < na; i++) if (!a[i]) { const L = ATTRS.map((_, j) => j).filter(j => !a.some(q => q && q[0] === j)); a[i] = [L[Math.floor(R() * L.length)], Math.floor(R() * 10)]; }
    const p = CHEST.rollAll(o, keep.filter(i => i >= na).map(i => i - na)); CHEST.put(S); const d = RD.of(S); d.pd[o.w] = { a, p }; delete d.ud[o.w]; return { up };
  },
  /* 換上洗出來的那一組。原本的先收著，下一次洗之前都可以換回來 */
  take(S, o) { const d = RD.of(S), q = d.pd[o.w]; if (!q) return false; d.ud[o.w] = { a: o.a, p: o.p }; o.a = q.a; o.p = q.p; delete d.pd[o.w]; CHEST.put(S); return true; },
  back(S, o) { const d = RD.of(S), q = d.ud[o.w]; if (!q) return false; d.pd[o.w] = { a: o.a, p: o.p }; o.a = q.a; o.p = q.p; delete d.ud[o.w]; CHEST.put(S); return true; },
  /* 洗出來的值不值得停下來看：威力比較高，或湊到組合 */
  better(S, o) { const q = RD.of(S).pd[o.w]; return !!q && (RD.pw(S, o, q.p, q.a) > RD.pw(S, o) || !!CHEST.setOf(o, q.p) && !CHEST.setOf(o)); },
  /* 換成第 i 種屬性（1 起算） */
  dye(S, o, i) { const c = CHEST.of(S).raw; if (o.el === i || c.f < RD.elem) return false; c.f -= RD.elem; o.el = i; CHEST.put(S); return true; },
  /* 帶上這一把，換掉身上第三把 */
  wear(S, w) { const L = S.slots(), id = WEAPONS[w].id; if (L.includes(id)) return null; const old = L[2]; L[2] = id; S.s.ws = L; if (!L.includes(S.s.wep)) S.s.wep = L[0]; return wi(old); },
});

/* ---------- 畫面 ---------- */
const css = CHEST.css, LT = ['#eef1f8', '#e3f2ff', '#f1e5ff', '#ffe3ea', '#fff1d0'], DK = ['#5d6886', '#1668ad', '#6b2bc0', '#b8174a', '#a86400'], RC = RANKS.map(q => css(q.col)), G1 = '#6a638f', G2 = '#9a93b8', UPX = '#12876a', DNX = '#c93b2e';
const st = H => H.rd || (H.rd = { pg: 'main', run: null, sum: null, w: 0, lock: {}, spin: 0, fl: {}, fly: [], ev: null, q: [], pops: [], at: {}, key: '', kt: -9, lt: -9, open: 1 });
const box = (c, x, y, w, h, r, f, s, lw) => { c.fillStyle = f; rr(c, x, y, w, h, r); c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = lw || 2.5; c.stroke(); } };
const bar = (c, x, y, w, h, f, col, old) => { box(c, x, y, w, h, h / 2, '#ddd3f0'); if (f > .004) box(c, x, y, Math.max(h, w * Math.min(1, f)), h, h / 2, col); if (old > .004) { c.globalAlpha = .4; box(c, x, y, Math.max(h, w * Math.min(1, old)), h, h / 2, INK); c.globalAlpha = 1; } };
const big = (H, c, x, y, w, h, t, s, on, fn, o = {}) => {
  const pr = on && H.press === o.id ? 3 : 0, col = on ? o.col || '#ece4fa' : '#d3cee0', tc = on ? o.tc || INK : '#7c759c', so = tc === '#fff' ? o.sh : 0; box(c, x, y + 5, w, h, 20, on ? o.sh || '#cfc3ea' : '#b9b3cc'); y += pr; box(c, x, y, w, h, 20, col); const ic = o.ic, X = ic ? x + 64 : x + w / 2, al = ic ? 'left' : 'center', mw = w - (ic ? 74 : 14); if (ic) H.I(c, ic, x + 35, y + h / 2, 44);
  H.fit(c, t, X, y + h / 2 - (s ? 11 : 0), o.fs || 21, tc, al, 900, mw, so ? [so, 4] : undefined); if (s) H.fit(c, s, X, y + h / 2 + 14, 14, tc, al, 900, mw, so ? [so, 3] : undefined); H.hit(x, y - 3, w, h + 8, on ? fn : () => H.act('no'), { id: o.id });
};
const ORANGE = { col: '#ff9a3d', sh: '#c9601f', tc: '#fff' }, GREEN = { col: TEAL, sh: '#15877a', tc: '#fff' }, VIOLET = { col: '#7a5be0', sh: '#5a3fc0', tc: '#fff' };
const paper = (H, c, x, y, w, h) => { box(c, x, y, w, h + 40, 26, PAPER, INK, 3); H.hit(x, y, w, h + 40, null); };
const cross = (H, c, x, y, fn, id) => { box(c, x - 23, y - 23, 46, 46, 23, PAPER, INK, 3); c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7); c.stroke(); H.hit(x - 26, y - 26, 52, 52, fn, { id }); };
const lockI = (c, X, Y, on) => { c.strokeStyle = on ? SUN : G2; c.lineWidth = 3.5; c.beginPath(); if (on) c.arc(X, Y - 3, 7, Math.PI, 0); else c.arc(X + 5, Y - 5, 7, Math.PI, -.3); c.stroke(); box(c, X - 11, Y - 3, 22, 16, 4, on ? SUN : G2); };
const icon = o => 'w:' + WEAPONS[o.w].id;
/* 版面：直的在下面；寬螢幕靠右；橫著拿的手機靠右、一排八格 */
const isLand = (w, h) => h < 520 && w > h * 1.2;
const frame = (H, w, h) => { if (isLand(w, h)) { const W = Math.min(520, Math.round(w * .66)); return [w - W - 12, W, 8]; } const W = Math.min(w, 460); return [w > 760 ? w - W - 24 : (w - W) / 2, W, 5]; };
/* 換畫面的時候，還在連點的手指不算數：要停一下（.35 秒）才收，結果頁至少先看一秒 */
const SLOW = .9, SURE = .7, PAUSE = .35, WAIT = { run: 1.2, sum: 1, main: .25, w: .25, dye: .25 };
const keyOf = H => { const u = st(H); return u.run ? 'run' : u.sum ? 'sum' : u.dye ? 'dye' : u.pg === 'w' ? 'w' : 'main' + (CHEST.of(H.sim).raw.f > 0 ? 1 : 0); };
const turn = H => { const u = st(H), k = keyOf(H); if (k !== u.key) { u.key = k; u.kt = H.t; u.open = 0; u.arm = 0; } return u; };
/* 結果、單把武器這幾頁是整張蓋上來的，外面的分頁按鈕那時候不要畫 */
RD.cover = H => { const u = st(H); return !!(u.run || u.sum || u.dye || u.pg === 'w'); };
RD.ready = H => { const u = turn(H); return u.open || H.t - u.kt >= WAIT[u.key.replace(/\d/, '')]; };
CHEST.wrap(Hud, 'down', function (o, a) {
  if (!this.modal || this.modal.k !== 'chest') return o.apply(this, a); const u = turn(this), gap = this.t - u.lt; u.lt = this.t; u.gap = gap;
  if (!u.open) { if (!RD.ready(this) || gap < PAUSE) { this.dn = { md: this.modal, x: a[0], y: a[1], h: null, moved: 0, sc: this.scroll }; this.press = this.hold = null; return true; } u.open = 1; } return o.apply(this, a);
});
/* 潛能的字：太長的換短的，要在 360 寬的手機上也有 13 點 */
const SH = { ember: v => `每 4 秒點火，多你 ${v} 秒的傷害`, split: v => `爆擊再射三發，多 ${v} 秒的傷害`, quake: v => `收尾招再震一次，多 ${v}% 傷害`, bomb: v => `撿 40 片肉丟肉彈，多 ${v} 秒傷害`, charge: v => `每 10 秒重擊一次，多 ${v} 秒傷害`, shield: v => `放大招擋一次攻擊，${v} 秒一次`, mark: v => `爆擊 10 次炸開，多 ${v} 秒的傷害`, rift: v => `每 8 秒地面裂開，多 ${v} 秒傷害`, bolt: v => `每 6 秒落雷，多 ${v} 秒的傷害`, stack: v => `每 5 下傷害 +1%，最多 +${v}%`, maw: v => `大招中打掉血條，延長 ${v} 秒`, shatter: v => `打破冰甲炸開，多 ${v} 秒傷害`, ghost: v => `冰影一起打，每下多 ${v}% 傷害`, gold: v => `爆擊 ${v}% 掉金肉，一片抵三片`, freeze: v => `打掉血條，凍住巨獸 ${v} 秒` };
const UQ = { axe: '每 9 下劈出大斧，樹也一起倒', hammer: '每 4 下砸下巨鎚，打斷巨獸', spear: '收尾招釘一把光矛，再炸開', bow: '第 5 箭起，每箭帶一顆流星', staff: '每 10 下，巨獸腳下開冰花', rod: '每 3 下，天上垂下大魚鉤' };
/* 一條變成 [名字, 說明]；數字型的只有一行 */
const words = (S, o, q, A) => { if (A) return [CHEST.atext(o, q), '']; const P = POTS[q[0]], v = P.v[q[1] - 1]; return P.k ? [CHEST.ptext(S, o, q), ''] : [P.n, SH[P.id] ? SH[P.id](v) : P.t(v, S, WEAPONS[o.w])]; };
const row = (H, c, x, y, w, h, t, was) => { // was=原本那一條的字，有就是洗出來的。矮的手機字小一點，還是兩行
  const X = x + (h < 38 ? 17 : 22), mw = x + w - 8 - X, two = h >= 28, k = h >= 38 ? 1 : 0, A = y + h / 2 - (k ? 9 : 6.6), B = y + h / 2 + (k ? 10.5 : 8), z = k ? 16 : 14; if (!two) { H.fit(c, t[0], X, y + h / 2 + .5, 15, INK, 'left', 900, mw); return; }
  if (!was) { if (t[1]) { H.fit(c, t[0], X, A, z, INK, 'left', 900, mw); H.fit(c, t[1], X, B, 13, G1, 'left', 800, mw); } else H.fit(c, t[0], X, y + h / 2 + .5, k ? 17 : 16, INK, 'left', 900, mw); return; }
  if (t[1]) { H.font(c, z, 900); const a = c.measureText(t[0]).width, q = '原本 ' + was[0].replace(/ [+].*/, ''); H.T(c, t[0], X, A, z, INK, 'left', 900); H.font(c, 13, 800); if (c.measureText(q).width < mw - a - 10) H.T(c, q, x + w - 10, A, 13, G1, 'right', 800); H.fit(c, t[1], X, B, 13, G1, 'left', 800, mw); }
  else { H.fit(c, t[0], X, A, z, INK, 'left', 900, mw); H.fit(c, '原本 ' + was[0], X, B, 13, G1, 'left', 800, mw); }
};
/* 武器牆：一把一格。顏色和字是階級，% 是離下一階多遠；下面的條滿一次＝滿一格，送一次免費洗 */
const wall = (H, c, x0, W, y, n, CH) => {
  const S = H.sim, u = st(H), L = RD.list(S), g = 7, cw = (W - 28 - g * (n - 1)) / n, C = RD.carried(S), run = u.run, tx = CH >= 64, z = Math.min(44, CH - (tx ? 34 : 20)), iy = tx ? 5 + z / 2 : 4 + z / 2, D = RD.of(S); u.at = {};
  L.forEach((o, i) => {
    const x = x0 + 14 + (i % n) * (cw + g), yy = y + Math.floor(i / n) * (CH + 9), k = u.fl[o.w] || 0, r = o.r, on = C.indexOf(o.w) + 1, full = RD.full(S, o), p = RD.cellP(S, o), ty = yy + CH - 24; u.at[o.w] = [x + cw / 2, yy + iy];
    box(c, x, yy, cw, CH, 14, LT[r], RC[r], on ? 4 : 2.5); if (k > 0) { c.globalAlpha = .75 * Math.min(1, k); box(c, x, yy, cw, CH, 14, '#fff'); c.globalAlpha = 1; } H.I(c, icon(o), x + cw / 2, yy + iy - k * 3, 44 * z / 44); if (o.el && ELEM.badge) ELEM.badge(H, c, ELEM.list[o.el - 1].id, x + cw - 11, yy + 12, 9);
    const gn = run && run.g[o.w] && run.g[o.w].n; if (gn) H.T(c, '+' + gn, x + cw / 2, tx ? ty : yy + iy, tx ? 16 : 14, UPX, 'center', 900, tx ? undefined : ['#fff', 4]); else if (tx) H.fit(c, RANKS[r].name + (cw < 60 ? '' : full ? '滿' : r < 4 ? Math.floor(RD.part(S, o) * 100) + '%' : RD.stars(S, o) ? '+' + RD.stars(S, o) : ''), x + cw / 2, ty, 13.5, DK[r], 'center', 900, cw - 6); bar(c, x + 6, yy + CH - 13, cw - 12, 8, p, full || p >= .8 ? SUN : RC[r]);
    if (on) { box(c, x - 4, yy - 5, 23, 23, 11.5, INK); H.T(c, on, x + 7.5, yy + 7, 14, '#fff', 'center', 900); } if (!run && (D.pd[o.w] || D.fr[o.w])) { const t = D.pd[o.w] ? '選' : '洗' + D.fr[o.w], w9 = 34; box(c, x + cw - w9 + 5, yy - 7, w9, 22, 11, D.pd[o.w] ? '#ff6b57' : '#7a5be0', '#fff', 2); H.T(c, t, x + cw - w9 / 2 + 5, yy + 4.5, 13, '#fff', 'center', 900); }
    if (!run) H.hit(x - 3, yy - 4, cw + 6, CH + 8, () => { u.pg = 'w'; u.w = o.w; H.act('tap'); }, { id: 'rw' + o.w });
  });
};
const header = (H, c, x0, W) => { // 上面一條：下一階什麼時候開
  const S = H.sim, n = CHEST.of(S).raw.n, g = RD.nextGate(n), y = H.safe.t + 10, u = st(H); if (u.ev && u.y0 < 260) return y + 58; box(c, x0 + 12, y, W - 24, 50, 17, 'rgba(45,40,87,.92)'); H.fit(c, g ? '再餵 ' + (g.at - n) + ' 條，開放' + RANKS[g.r].name : '每一階都開了', x0 + 28, y + 18, 17, '#fff', 'left', 900, W - 150); H.T(c, '餵過 ' + n + ' 條', x0 + W - 28, y + 18, 14, '#ffe3a3', 'right', 900); const p = g ? (n - g.from) / (g.at - g.from) : 1; box(c, x0 + 28, y + 33, W - 56, 9, 5, 'rgba(255,255,255,.22)'); if (p > .01) box(c, x0 + 28, y + 33, Math.max(9, (W - 56) * p), 9, 5, SUN); return y + 58;
};
const pgMain = (H, c, w, h) => {
  const S = H.sim, u = st(H), raw = CHEST.of(S).raw, land = isLand(w, h), [x0, W, n] = frame(H, w, h), run = u.run, top = header(H, c, x0, W); if (!run && RD.trial) land ? RD.trial.chips(H, c, 0, x0, H.safe.t + 6) : RD.trial.chips(H, c, x0, W, top);
  const by = h - H.safe.b - RD.inset - (land ? 78 : 90), rows = Math.ceil(RD.list(S).length / n), lo = H.safe.t + (land ? 64 : h < 700 ? 150 : 236), CH = clamp(Math.floor((by - 64 - lo) / rows) - 9, 48, 82), y0 = Math.round(by - 14 - rows * (CH + 9) - 50); u.y0 = land ? h * .6 : y0; paper(H, c, x0, y0, W, h - y0);
  if (run) { H.T(c, '連吃 ' + run.n + ' 條', x0 + 16, y0 + 25, 22, '#d9601a', 'left', 900); if (W > 350) H.T(c, '剩 ' + raw.f, x0 + 150, y0 + 26, 15, G1, 'left', 900); }
  else H.fit(c, RD.soon(S), x0 + 16, y0 + 25, 17, INK, 'left', 900, W - 30);
  wall(H, c, x0, W, y0 + 50, n, CH); const bh = land ? 58 : 68, must = RD.must - RD.of(S).m;
  if (run) { /* 拇指下面這一塊不放按鈕，連點也不會跳掉 */
    H.fit(c, run.booms ? '大爆 ' + run.booms + ' 次！' : '最慢再 ' + must + ' 條，一定大爆', x0 + W / 2, by + 14, 18, run.booms ? '#d9601a' : INK, 'center', 900, W - 40); bar(c, x0 + 14, by + 34, W - 28, 16, run.n / run.N, '#ff8a3a');
if (u.rt > WAIT.run) u.skip = () => { box(c, x0 + W - 138, y0 + 3, 126, 42, 15, PAPER, INK, 2.5); H.T(c, '直接看結果', x0 + W - 75, y0 + 24.5, 16, INK, 'center', 900); H.hit(x0 + W - 140, y0 + 1, 130, 46, () => RD.finish(H), { id: 'rskip' }); }; else u.skip = null; return;
  }
  if (raw.f > 0) { const all = raw.f >= must ? (W < 380 ? '' : '還有 ' + raw.f + ' 條，') + '一定有大爆' : '還有 ' + raw.f + ' 條，中間不停', half = Math.ceil(raw.f / 2); big(H, c, x0 + 14, by, W - 28 - 114, bh, '全部餵完', all, true, () => RD.go(H, raw.f), { ...ORANGE, ic: 'food', id: 'rall' }); big(H, c, x0 + W - 116, by, 102, bh, '餵一半', '其他留著洗', true, () => RD.go(H, half), { id: 'rten', fs: 19 }); }
  else if (RD.trial) big(H, c, x0 + 14, by, W - 28, bh, '再拿 ' + RD.round + ' 條', '真的遊戲大約要打 ' + RD.minutes + ' 分鐘', true, () => { raw.f += RD.round; H.act('claim'); }, { ...ORANGE, ic: 'food', id: 'rmore' });
};
/* 大事：大爆、升階、新武器、開放新的一階。自己會過去，點上面一下就跳過 */
const evNews = (e, s) => typeof ABL !== 'undefined' && ABL.news && e.o && (e.k === 'rank' || e.k === 'new') ? ABL.news(WEAPONS[e.o.w].id, e.k === 'new' ? 0 : e.b || 0, s) : '';
const evDraw = (H, c, w, h) => {
  const u = st(H), e = u.ev; if (!e) return; const [x0, W] = frame(H, w, h), side = x0 > 200, cx = u.cx, mw = side ? x0 - 20 : W - 30, k = clamp(e.tm / .16, 0, 1), fz = Math.min(1, mw / 330), z = (.6 + .4 * k + Math.sin(k * 3.14) * .18) * fz * (e.k === 'jack' ? 1.12 : 1), y = side ? h * .3 : Math.min(Math.max(H.safe.t + 122, u.y0 * .46), u.y0 - (e.k === 'rank' ? 112 : 66) - (evNews(e) ? 40 : 0)), o = e.o; H.hit(0, 0, side ? x0 : w, side ? h : u.y0, () => { e.tm = 9; }, { id: 'revs' });
  const T = { boom: ['大爆！', '#ffd23f', o && nameW(o) + ' +' + e.v], jack: ['超級大爆！', '#ff8f6b', o && nameW(o) + ' +' + e.v], rank: o && [nameW(o) + '升階！', '#fff', RANKS[e.b || 0].name], new: ['拿到新武器！', '#ffd23f', o && nameW(o)], gate: ['開放新的一階！', '#ffd23f', RANKS[e.r || 0].name], star: ['傳說加一顆星！', '#ffd23f', o && nameW(o)] }[e.k];
  c.save(); c.translate(cx, y); c.scale(z, z); H.T(c, T[0], 0, 0, 38, T[1], 'center', 900, [INK, 10]); c.restore(); const r = e.k === 'rank' ? e.b : e.k === 'gate' ? e.r : -1; H.T(c, T[2], cx, y + 42, 27, r < 0 ? '#fff' : LT[r], 'center', 900, [r < 0 ? INK : DK[r], 8]); const nw = evNews(e); [nw && [nw, '#ffe9a0'], e.k === 'rank' && !(nw && !side && y + 142 > u.y0) && ['多一條：' + (e.o.r === 4 ? e.t[e.t.length - 1] : e.t[0]), '#a8f0d2']].filter(Boolean).forEach(([s, col], i) => { H.font(c, 16, 900); const tw = Math.min(mw, c.measureText(s).width + 30), Y = y + 64 + i * 40; box(c, cx - tw / 2, Y, tw, 34, 17, 'rgba(45,40,87,.92)'); H.fit(c, s, cx, Y + 18, 16, col, 'center', 900, tw - 22); });
};
const flyDraw = (H, c) => { const u = st(H); for (const q of u.pops) { const k = q.t / .9, a = q.w === undefined ? null : u.at[q.w]; if (q.w !== undefined && !a) continue; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 3); if (a) c.translate(a[0], a[1] - 6 - k * 26); else c.translate(u.cx + q.x, u.cy - 60 - k * 46); { const z = (.7 + Math.min(1, q.t / .1) * .3) * (a ? .72 : 1); c.scale(z, z); } H.T(c, q.s, 0, 0, 25, q.c || '#e6ccff', 'center', 900, [INK, 7]); c.restore(); } for (const q of u.fly) { const a = u.at[q.w]; if (!a) continue; const k = clamp(q.t / .34, 0, 1), e = k * k, x = lerp(q.x, a[0], e), y = lerp(q.y, a[1], e) - Math.sin(k * 3.14) * 46; c.fillStyle = ['#ffffff', '#8fd6ff', '#d9b3ff', '#ffd23f'][q.z]; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, y, [5, 7, 11, 14][q.z], 0, 7); c.fill(); c.stroke(); } };
/* 吃完的結果：升階的放大，其他列出長最多的幾把。最後一行永遠是下一件快到手的事 */
const pgSum = (H, c, w, h) => {
  const S = H.sim, u = st(H), q = u.sum, raw = CHEST.of(S).raw, land = isLand(w, h), [x0, W] = frame(H, w, h), by = h - H.safe.b - (land ? 74 : 90), hd = land ? 46 : 58, nx = land ? 2 : 1, cw = (W - 28 - (nx - 1) * 10) / nx, room = by - H.safe.t - 16 - hd - 34 - 52, big1 = q.ups.concat(q.news.map(o => ({ k: 'new', o }))), n1 = Math.min(big1.length, nx * Math.max(1, Math.floor((room - (land ? 0 : 60)) / 92))), h1 = Math.ceil(n1 / nx) * 92, left = room - h1, G = q.gain.filter(g => !big1.slice(0, n1).some(e => e.o === g.o)), n2 = Math.max(0, Math.min(5 * nx, G.length, nx * Math.floor((left - 30) / 40))), h2 = n2 ? 32 + Math.ceil(n2 / nx) * 40 : 0;
  c.fillStyle = 'rgba(35,30,71,.55)'; c.fillRect(0, 0, w, h); H.hits = []; let y = Math.max(H.safe.t + 6, by - hd - h1 - h2 - 34 - 58); paper(H, c, x0, y, W, h - y); H.T(c, '這一輪吃了 ' + q.n + ' 條', x0 + W / 2, y + hd / 2 + 3, land ? 20 : 23, INK, 'center', 900); y += hd; const rk = q.t;
  big1.slice(0, n1).forEach((e, i) => { const o = e.o, k = clamp((rk - .1 - i * .12) / .2, 0, 1), X = x0 + 14 + (i % nx) * (cw + 10), Y = y + Math.floor(i / nx) * 92, iz = cw < 230 ? 48 : 68, tx = X + iz + 22, tw = cw - iz - 32, g = q.g[o.w]; c.save(); c.globalAlpha = k; box(c, X, Y, cw, 84, 18, LT[o.r], RC[o.r], 3); H.I(c, icon(o), X + 12 + iz / 2, Y + 42, iz);
    if (e.k === 'new') { H.T(c, '新武器', tx, Y + 24, 16, UPX, 'left', 900); H.fit(c, nameW(o), tx, Y + 54, 24, INK, 'left', 900, tw); }
    else { H.fit(c, nameW(o) + (e.k === 'star' ? ' 傳說 ' + e.n + ' 顆星' : ' 升到' + RANKS[e.b].name), tx, Y + 22, 18, DK[o.r], 'left', 900, tw); const nw = e.k === 'rank' && e.b < 3 ? evNews(e, cw < 340) : ''; H.fit(c, nw ? nw : e.k === 'star' ? '又多一點威力' : (cw < 252 ? '' : '多一條：') + e.t[o.r === 4 ? e.t.length - 1 : 0], tx, Y + 44, 15, UPX, 'left', 900, tw); if (g) H.fit(c, '威力 ' + g.p0 + ' → ' + RD.pw(S, o), tx, Y + 66, 15, INK, 'left', 900, tw); } c.restore(); H.hit(X, Y, cw, 84, () => { u.sum = null; u.pg = 'w'; u.w = o.w; H.act('tap'); }, { id: 'su' + i }); }); y += h1;
  if (n2) { H.T(c, n1 ? '其他也長了' : '這幾把長最多', x0 + 18, y + 12, 16, INK, 'left', 900); y += 32; G.slice(0, n2).forEach((g, i) => { const o = g.o, X = x0 + 14 + (i % nx) * (cw + 10), Y = y + Math.floor(i / nx) * 40, k = clamp((rk - .4) / .5, 0, 1), p = RD.part(S, o), a = o.r === g.r0 ? Math.min(1, g.x0 / RD.bar[g.r0]) : 0; H.I(c, icon(o), X + 20, Y + 17, 36); H.fit(c, nameW(o), X + 44, Y + 17, 16, INK, 'left', 900, 68); H.T(c, RANKS[o.r].name, X + 118, Y + 17, 15, DK[o.r], 'left', 900); if (cw > 250) bar(c, X + 156, Y + 11, cw - 156 - 58, 13, lerp(a, p, k), RC[o.r], a); H.T(c, '+' + g.n, X + cw - 2, Y + 17, 16, UPX, 'right', 900); }); y += Math.ceil(n2 / nx) * 40; }
  const m = G.length - n2 + big1.length - n1; H.fit(c, (q.cells ? '滿了 ' + q.cells + ' 格，送 ' + q.cells + ' 次免費洗' : '') + (m > 0 ? (q.cells ? '。' : '') + '還有 ' + m + ' 把也長了' : ''), x0 + W / 2, y + 12, 15, UPX, 'center', 900, W - 30); y += 34; box(c, x0 + 14, y, W - 28, 44, 14, '#fff1c2'); H.fit(c, '差一點：' + RD.soon(S), x0 + W / 2, y + 22.5, 16, INK, 'center', 900, W - 50);
  /* 先去免費洗最多的那一把；剛升階的優先 */ const D = RD.of(S), F = o => D.fr[o.w] || 0, L = big1.map(e => e.o).concat(RD.carried(S).map(v => RD.one(S, v)), RD.list(S)).filter(Boolean), f = L.slice().sort((a, b) => Math.min(3, F(b)) - Math.min(3, F(a)))[0], can = Math.floor(raw.f / RD.wash), fr = F(f), bh = land ? 56 : 68; c.save(); c.globalAlpha = RD.ready(H) ? 1 : .35;
  big(H, c, x0 + 14, by, 130, bh, '好', '', true, () => { u.sum = null; H.act('tap'); }, { id: 'rok' }); big(H, c, x0 + 154, by, W - 168, bh, fr || can ? '洗潛能' : '看看' + nameW(f), fr ? (W < 340 ? '' : nameW(f)) + '可以免費洗 ' + fr + ' 次' : can ? '從' + nameW(f) + '開始，可以洗 ' + can + ' 次' : '', true, () => { u.sum = null; u.pg = 'w'; u.w = f.w; H.act('tap'); }, { ...VIOLET, id: 'rsee' }); c.restore();
};
/* 單把武器：階級、還差多少、潛能，洗潛能就在同一頁。「洗潛能」永遠在右邊、「換成新的」永遠在左邊，連點不會按到另一顆 */
const pgW = (H, c, w, h) => {
  const S = H.sim, u = st(H), raw = CHEST.of(S).raw, D = RD.of(S), L = RD.list(S), o = RD.one(S, u.w) || L[0], land = isLand(w, h), na = o.a.length, uq = o.r === 4 ? 1 : 0, N = na + o.p.length, r = o.r, keep = u.lock[o.w] || (u.lock[o.w] = []), res = D.pd[o.w], spin = u.spin > 0, C = RD.carried(S), ci = C.indexOf(o.w), st0 = H.safe.t, sb = H.safe.b; let [x0, W] = frame(H, w, h); if (land) { W = Math.min(w - 90, 760); x0 = (w - W) / 2; }
  const by = h - sb - (land ? 72 : 90), H0 = 300 + (N + uq) * 50, sm = land || by - H0 < st0 + 58, tiny = sm && !land && (by - st0 - 220) / (N + uq) < 42, HD = tiny ? 168 : 208, room = land ? h - sb - st0 - 68 : by - st0 - 12 - HD, stp = Math.min(land ? 50 : sm ? 54 : N > 4 ? 50 : 56, Math.floor((sm ? room : 999) / (N + uq))), y0 = land ? st0 + 6 : sm ? Math.max(st0 + 8, by - HD - (N + uq) * stp) : by - 300 - (N + uq) * stp, out = () => { u.pg = 'main'; H.act('close'); };
  c.fillStyle = 'rgba(35,30,71,.5)'; c.fillRect(0, 0, w, h); H.hit(0, 0, w, h, out); paper(H, c, x0, y0, W, h - y0); const X = x0 + 14, iw = land ? Math.min(310, Math.round(W * .42)) : W - 28, RX = land ? X + iw + 16 : X, rw = land ? x0 + W - 14 - RX : iw, z = sm ? 78 : 104, zy = y0 + (sm ? 12 : 16), hx = X + z + 14;
  cross(H, c, x0 + W - (sm ? 32 : 36), sm ? y0 + 31 : y0 - 32, out, 'rx'); box(c, X, zy, z, z, 22, LT[r], RC[r], 4); H.I(c, icon(o), X + z / 2, zy + z / 2, sm ? 64 : 84); const ny = y0 + (sm ? 26 : 33), wy = y0 + (sm ? 46 : 80), p0 = RD.pw(S, o), side = sm && !land ? 46 : 0; H.T(c, RANKS[r].name, hx, ny, 21, DK[r], 'left', 900); H.fit(c, nameW(o), hx + 50, ny, W < 350 ? 17 : 21, INK, 'left', 900, X + iw - side - hx - 50 - (RD.stars(S, o) && W >= 350 ? 60 : 0)); if (!sm) H.T(c, '威力 ' + p0, hx, y0 + 63, 18, INK, 'left', 900); if (RD.stars(S, o) && W >= 350) H.T(c, RD.stars(S, o) + ' 顆星', X + iw - side, ny, 15, DK[4], 'right', 900);
  { const e = o.el ? ELEM.list[o.el - 1] : null, bx = X + z - 13, bY = zy + z - 13; box(c, bx - 19, bY - 19, 38, 38, 19, PAPER, INK, 2.5); if (e) ELEM.badge(H, c, e.id, bx, bY, 13); else H.T(c, '+', bx, bY, 26, INK, 'center', 900); H.hit(X, y0 + 8, z + 10, z + 14, () => { u.dye = 1; H.act('tap'); }, { id: 'rel' }); }
  const low = sm && !land ? 12 : 0, bw0 = iw - z - 14 - 104 - (low ? 8 : 0); box(c, hx, wy, bw0, 44, 14, ci >= 0 ? INK : '#ece4fa'); H.fit(c, ci >= 0 ? (bw0 < 90 ? '' : '帶在') + '身上 ' + (ci + 1) : bw0 < 80 ? '帶上' : '帶上這把', hx + bw0 / 2, wy + 22.5, bw0 < 90 ? 14 : 16, ci >= 0 ? '#fff' : INK, 'center', 900, bw0 - 4); H.hit(hx, wy - 2, bw0, 48, () => { if (ci >= 0) { H.toast('換武器：到別把那一頁按「帶上這把」', 'up'); H.act('tap'); return; } const e = RD.wear(S, o.w); H.toast('帶上' + nameW(o) + '，換掉' + WEAPONS[e].name, icon(o)); H.act({ e: 'chestOn' }); }, { id: 'rwear' });
  const go = d => { const i = L.indexOf(o); u.w = L[(i + d + L.length) % L.length].w; u.arm = 0; H.act('tap'); }; for (const [t, x, d] of [['‹', X + iw - 98, -1], ['›', X + iw - 46, 1]]) { const ay = wy + low, ah = low ? 34 : 44; box(c, x, ay, 46, ah, 14, '#ece4fa'); H.T(c, t, x + 23, ay + ah / 2 - 1, 26, INK, 'center', 900); H.hit(x - 2, ay - (low ? 5 : 4), 50, low ? 45 : 52, () => go(d), { id: 'rgo' + d }); }
  let y = y0 + (sm ? 102 : 140); const sw = (iw - 16) / 5; if (tiny) y -= 40; else for (let i = 0; i < 5; i++) { const xx = X + i * (sw + 4), on = i <= r; box(c, xx, y, sw, 34, 11, on ? LT[i] : '#f0ebf9', i === r ? RC[i] : null, 3); H.T(c, RANKS[i].name, xx + sw / 2, y + 17.5, 15, on ? DK[i] : G2, 'center', 900); } y += sm ? 40 : 44;
  /* 上面細的一條是整階，下面是這一小格 */ const x = RD.x(S, o), full = RD.full(S, o), lf = RD.cellLeft(S, o); bar(c, X, y, iw, 6, RD.part(S, o), RC[Math.min(4, r + 1)]); bar(c, X, y + 9, iw, 11, RD.cellP(S, o), SUN);
  H.fit(c, full ? '點數滿了，再餵 ' + (RD.gate[r + 1] - raw.n) + ' 條開放' + RANKS[r + 1].name + '就升' : '再 ' + lf + ' 點滿一格，再 ' + (RD.bar[r] - x) + ' 點' + (r === 4 ? '多一顆星' : '升' + RANKS[r + 1].name), X + iw / 2, y + 34, 15, INK, 'center', 900, iw); y += sm ? 44 : 52;
  if (land) y = y0 + 12; const p1 = res ? RD.pw(S, o, res.p, res.a) : 0, tr = RX + rw - (land ? 50 : 0), show = res && !spin; H.T(c, show ? (rw < 330 && land ? '新潛能' : '洗出來的新潛能') : '潛能', RX + 2, y + 14, 17, INK, 'left', 900); if (show) { const d = p1 - p0; H.T(c, '威力 ' + p0 + ' → ' + p1, tr, y + 14, 17, d > 0 ? UPX : d < 0 ? DNX : G1, 'right', 900); } else H.T(c, sm ? '威力 ' + p0 : '鎖住的不會變', tr, y + 14, sm ? 17 : 14, sm ? INK : G1, 'right', 900); y += land ? 45 : sm ? 28 : 34;
  for (let i = 0; i < N; i++) {
    const A = i < na, q = A ? o.a[i] : o.p[i - na], k = keep.includes(i), nq = show && !k ? (A ? res.a[i] : res.p[i - na]) : null, col = A ? TEAL : css(FAM[POTS[(nq || q)[0]].f].c), bh = stp - 7, tw = rw - 52, sp = spin && !k; box(c, RX, y, tw, bh, 13, nq ? '#e9fbf3' : '#fff', nq ? '#8fdcc0' : null, 2.5); box(c, RX, y, 9, bh, 4, col);
    if (sp) { const T = POTS[Math.floor(H.t * 24 + i * 7) % POTS.length]; c.globalAlpha = .45; H.fit(c, T.n, RX + 22, y + bh / 2, 17, INK, 'left', 900, tw - 34); c.globalAlpha = 1; } else row(H, c, RX, y, tw, bh, words(S, o, nq || q, A), nq ? words(S, o, q, A) : null);
    box(c, RX + rw - 46, y, 46, bh, 14, k ? INK : '#ece4fa'); lockI(c, RX + rw - 23, y + bh / 2 - 1, k); H.hit(RX, y - 3, rw + 2, stp, () => { if (res) { H.toast('先決定要不要換這一組', 'up'); H.act('no'); return; } if (k) keep.splice(keep.indexOf(i), 1); else if (keep.length >= N - 1) { H.toast('至少留一條可以洗', 'up'); H.act('no'); return; } else keep.push(i); H.act('tap'); }, { id: 'rk' + i }); y += stp;
  }
  if (uq) { const U = UNIQ[WEAPONS[o.w].id], bh = Math.min(43, stp - 7); box(c, RX, y, rw, bh, 13, '#ffe9b0', '#ffa91f', 2.5); row(H, c, RX - 8, y, rw + 6, bh, ['專屬：' + U.n, UQ[WEAPONS[o.w].id] || U.t]); }
  const n = RD.cost(S, o, keep.length), can = raw.f >= n, fr = D.fr[o.w] || 0, undo = D.ud[o.w], bw = (iw - 10) / 2, bh = land ? 56 : 68, bx2 = X + bw + 10; if (!sm) { H.I(c, 'food', X + iw / 2 - 40, by - 19, 26); H.T(c, '有 ' + raw.f + ' 條', X + iw / 2 - 20, by - 18, 16, INK, 'left', 900); }
  if (u.dye) { pgDye(H, c, w, h, o); return; }
  /* 洗到更好的就停：手指要停 .9 秒，再按一次才算不要 */
  const good = show && RD.better(S, o), hold = good && H.t - Math.max(u.rt2 || -9, u.lt) < SLOW, wash = () => { if (u.spin > 0) return; if (RD.better(S, o) && (u.gap < SLOW || H.t - (u.rt2 || -9) < SLOW)) { u.nag = H.t; H.act('no'); return; } if (!RD.wash1(S, o, keep)) { H.act('no'); return; } u.spin = .42; u.arm = 0; H.act({ e: 'cube', c: u.wn = (u.wn || 0) + 1 }); };
  const take = () => { const d = D.pd[o.w]; if (!d || u.spin > 0) return; if (RD.pw(S, o, d.p, d.a) < RD.pw(S, o)) { if (!(u.arm && H.t - u.arm > SURE && u.gap > SURE)) { if (!u.arm) u.arm = H.t; H.act('no'); return; } } u.arm = 0; RD.take(S, o); H.act('cubeOk'); };
  if (show) big(H, c, X, by, bw, bh, p1 < p0 && u.arm ? '真的要換？' : '換成新的', p1 > p0 ? '威力 +' + (p1 - p0) : p1 < p0 ? (u.arm ? '再按一次，' : '') + '威力少 ' + (p0 - p1) : '威力一樣', true, take, { ...(good ? GREEN : {}), id: 'rtake' }); else if (undo && !spin) big(H, c, X, by, bw, bh, '換回原本的', '下次洗之前都可以', true, () => { if (u.gap < SURE || !D.ud[o.w] || D.pd[o.w]) return; RD.back(S, o); H.act('tap'); }, { id: 'rback', fs: 19 }); else big(H, c, X, by, bw, bh, '換成新的', '先洗一次', false, null, { id: 'rtake0' });
  const pay = n ? n + ' 條' + (sm ? '，有 ' + raw.f : '鯛魚燒') : '免費，還有 ' + fr + ' 次'; big(H, c, bx2, by, bw, bh, !can && !spin ? '鯛魚燒不夠' : good ? '不要，再洗' : show ? '再洗一次' : '洗潛能', !can && !spin ? '洗一次 ' + n + ' 條' : good && (hold || H.t - (u.nag || -9) < .8) ? '比較強，先看一下' : pay, can || spin, wash, { ...(good && hold ? { col: '#b7a9e8', sh: '#8f7fcb', tc: '#fff' } : VIOLET), id: 'rwash' });
};
/* 換屬性：七種排開，寫清楚剋誰 */
const pgDye = (H, c, w, h, o) => {
  const S = H.sim, u = st(H), raw = CHEST.of(S).raw, land = isLand(w, h), n = land ? 4 : 2; let [x0, W] = frame(H, w, h); if (land) { W = Math.min(w - 90, 640); x0 = (w - W) / 2; } const L = ELEM.list, rh = 58, rows = Math.ceil(L.length / n), Hh = 66 + rows * (rh + 8) + 60, y0 = h - H.safe.b - Hh - 12, cw = (W - 28 - 10 * (n - 1)) / n, out = () => { u.dye = 0; H.act('close'); }; c.fillStyle = 'rgba(35,30,71,.45)'; c.fillRect(0, 0, w, h); H.hits = []; H.hit(0, 0, w, h, out); paper(H, c, x0, y0, W, h - y0); H.T(c, '幫' + nameW(o) + '換屬性', x0 + 18, y0 + 34, 20, INK, 'left', 900); cross(H, c, x0 + W - 34, y0 + 34, out, 'rdx');
  L.forEach((e, i) => { const x = x0 + 14 + (i % n) * (cw + 10), y = y0 + 66 + Math.floor(i / n) * (rh + 8), on = o.el === i + 1, b = ELEM.beats && ELEM.by[ELEM.beats[e.id]]; box(c, x, y, cw, rh, 16, on ? '#fff1c2' : '#fff', on ? SUN : '#d8cfec', on ? 4 : 2.5); ELEM.badge(H, c, e.id, x + 30, y + rh / 2, 17); H.T(c, e.n, x + 56, y + (b ? 20 : rh / 2), 19, INK, 'left', 900); if (b) H.T(c, '剋' + b.n, x + 56, y + 42, 14, UPX, 'left', 900); if (on) H.T(c, '現在', x + cw - 12, y + 20, 14, '#8a5a00', 'right', 900); H.hit(x, y - 2, cw, rh + 4, () => { if (RD.dye(S, o, i + 1)) { u.dye = 0; H.act({ e: 'chestOn' }); H.toast('帶上' + e.n + '屬性了', 'food'); } else if (on) out(); else H.act('no'); }, { id: 'rd' + i }); });
  H.I(c, 'food', x0 + 34, y0 + Hh - 30, 28); H.fit(c, raw.f >= RD.elem ? '換一次 ' + RD.elem + ' 條，你有 ' + raw.f + ' 條' : '換一次要 ' + RD.elem + ' 條，還差 ' + (RD.elem - raw.f) + ' 條', x0 + 56, y0 + Hh - 29, 16, raw.f >= RD.elem ? INK : DNX, 'left', 900, W - 80);
};
/* ---------- 一輪的進行：越吃越快，大事停一下自己過去 ---------- */
RD.go = (H, n) => { const S = H.sim, u = st(H); if (u.run || n < 1) return; const g = {}; for (const o of RD.list(S)) g[o.w] = { o, n: 0, r0: o.r, x0: RD.x(S, o), p0: RD.pw(S, o) }; u.run = { N: n, n: 0, t: 0, a: 0, g, ups: [], news: [], cells: 0, booms: 0 }; u.rt = 0; u.skip = null; u.pops = []; u.fly = []; u.q = []; u.ev = null; H.act({ e: 'chestFeed', c: 0 }); };
RD.eat = (H, quiet) => {
  const u = st(H), q = u.run, e = RD.feed(H.sim); if (!e) { q.n = q.N; return; } q.n++; q.cells += e.cells; if (e.z === 3) q.booms++; const g = q.g[e.o.w] || (q.g[e.o.w] = { o: e.o, n: 0, r0: e.o.r, x0: 0, p0: RD.pw(H.sim, e.o) }); g.n += e.v; for (const v of e.ev) { if (v.k === 'rank' || v.k === 'star') { const i = q.ups.findIndex(p => p.o === v.o); if (i >= 0 && v.k === 'star') q.ups[i] = v; else q.ups.push(v); } if (v.k === 'new') q.news.push(v.o); if (!quiet) u.q.push(v); }
  if (quiet) return; if (e.cells) { u.pops.push({ s: '滿一格', t: 0, w: e.o.w, c: '#ffe27a' }); H.act({ e: 'chestStep', r: Math.min(4, e.o.r) }); } u.fly.push({ w: e.o.w, z: e.z, t: 0, x: u.cx, y: u.cy }); H.act({ e: 'chestSpit', r: e.z, c: Math.min(30, q.n * .22) }); if (e.z > 1) { CHEST.spit(H.view, e.z, .5); if (e.z === 2) u.pops.push({ s: '大口 +' + e.v, t: 0, x: (R() - .5) * 90 }); }
};
RD.finish = H => { const u = st(H), q = u.run; if (!q) return; let k = 0; while (q.n < q.N && k++ < 1e5) RD.eat(H, 1); u.q = []; u.ev = null; u.fly = []; u.pops = []; H.view.chF = H.view.chA = null; const G = Object.values(q.g).filter(g => g.n).sort((a, b) => b.n - a.n); q.ups.sort((a, b) => (b.b || 5) - (a.b || 5)); u.sum = { n: q.n, cells: q.cells, g: q.g, ups: q.ups, news: q.news, gain: G, t: 0 }; u.run = null; H.act({ e: 'chestDone' }); if (H.view.cam) H.view.cam.shake = 0; if (RD.onEnd) RD.onEnd(H); };
const EVT = { boom: 1, jack: 1.7, rank: 1.25, new: 1.6, gate: 1.3, star: .8 };
RD.step = (H, dt) => {
  const u = st(H), V = H.view, q = u.run; for (const k in u.fl) if ((u.fl[k] -= dt * 5) <= 0) delete u.fl[k]; for (const f of u.fly) { f.t += dt; if (f.t >= .34 && !f.end) { f.end = 1; u.fl[f.w] = 1; } } u.fly = u.fly.filter(f => !f.end); for (const p of u.pops) p.t += dt; u.pops = u.pops.filter(p => p.t < .9); if (u.run) u.rt += dt; turn(H); if (u.sum) u.sum.t += dt; if (u.spin > 0 && (u.spin -= dt) <= 0) { u.spin = 0; u.rt2 = H.t; const o = RD.one(H.sim, u.w); if (o) H.act(RD.better(H.sim, o) ? 'cubeHit' : 'cubeOk'); }
  if (!q) { V.chF = V.chA = null; return; }
  if (u.ev) { const e = u.ev; e.tm += dt; if (V.chA) V.chA.t += dt; if (e.tm < EVT[e.k] * (u.q.length > 2 ? .7 : 1)) return; u.ev = null; V.chA = null; }
  if (u.q.length) { const e = u.ev = u.q.shift(), r = e.k === 'rank' ? e.b : e.k === 'new' ? Math.max(3, e.o.r) : e.k === 'gate' ? e.r : 4; e.tm = 0; V.chF = null; CHEST.burst(V, Math.min(4, r)); H.act({ e: 'chestOpen', r: Math.min(4, r) }); if (e.o) u.fl[e.o.w] = 2; if (e.k === 'rank' || e.k === 'new') V.chA = { t: CHEST.TOPEN(Math.min(4, r)), best: Math.min(4, r), one: e.o, n: 1, L: [e.o], boom: true }; return; }
  if (q.n >= q.N) { if (!u.fly.length) RD.finish(H); return; }
  q.t += dt; const few = q.N <= 20, v = few ? 7 : Math.min(14, 4 + q.t * .9); q.a += dt * v; while (q.a >= 1 && q.n < q.N && !u.q.length) { q.a--; RD.eat(H); }
  if (!V.chF) V.chF = { t: 0, T: Math.max(.3, 1.6 / Math.sqrt(v)), hot: Math.min(1, q.n / 120), n: 3 }; else { const F = V.chF, p = F.t / F.T; F.t += dt; if (p < .34 && F.t / F.T >= .34) H.act({ e: 'chestBite', c: Math.min(30, q.n * .2) }); if (F.t >= F.T) V.chF = null; }
};
/* ---------- 接上去：打開寶箱就是新的一頁，舊的包包、洗法、武器升級頁都不再出現 ---------- */
CHEST.ui = (H, c, w, h) => { const u = turn(H); H.hits = []; const [x0, W] = frame(H, w, h), side = x0 > 200; u.cx = side ? x0 / 2 : x0 + W / 2; if (u.sum) { pgMain(H, c, w, h); pgSum(H, c, w, h); } else if (u.pg === 'w' && !u.run) pgW(H, c, w, h); else { pgMain(H, c, w, h); u.cy = side ? h * .45 : u.y0 * .52; if (u.run) { flyDraw(H, c); evDraw(H, c, w, h); if (u.skip) u.skip(); } } };
/* 給選單和升級頁用：手上這把的一張小卡、直接全部餵完 */
CHEST.card = S => { const o = RD.one(S, wi(S.wep().id)) || RD.list(S)[0]; return o && { name: nameW(o), icon: icon(o), rank: o.r, rankName: RANKS[o.r].name, col: RC[o.r], xp: RD.x(S, o), need: RD.bar[o.r], pw: RD.pw(S, o), food: CHEST.of(S).raw.f }; };
CHEST.feedAll = H => { CHEST.show(H, 'chest'); RD.go(H, CHEST.of(H.sim).raw.f); };
const show0 = CHEST.show; CHEST.show = (H, pg, o) => { const u = st(H); show0(H, 'chest'); u.pg = o ? 'w' : 'main'; if (o) u.w = o.w; }; Hud.prototype.openWep = function () { CHEST.show(this, 'chest'); };
CHEST.wrap(Hud, 'update', function (o, a) { o.apply(this, a); if (!this.modal || this.modal.k !== 'chest') return; RD.step(this, a[0]); const V = this.view; if (V.look) V.look.z += this.w > 760 || isLand(this.w, this.h) ? 0 : .9 * clamp((this.h || 800) / 844, .7, 1.1) + clamp((.57 - (this.rd.y0 || 500) / (this.h || 800)) * 7, 0, 1.5); });
CHEST.feed = () => null; CHEST.gain = () => { }; // 掉落先關著：試做只管吃的這一段
CHEST.wrap(Sim, 'weps', function (o, a) { const L = this.s.ch && this.s.ch.rd ? CHEST.of(this).L : null; return L && L.length ? L.map(q => WEAPONS[q.w]) : o.apply(this, a); });
return RD;
})();
