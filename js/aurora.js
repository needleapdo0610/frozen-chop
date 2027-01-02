'use strict';
/* ================= 極光石和遷營 =================
   極光石只有搬營地才拿得到。三條路線：打王、生意、生活，各有一個慢慢加的加成和特殊能力。
   加成全部是「加起來」，不會互相乘。能力買了就是自己的，一次帶兩個（搬滿三次帶三個），搬家後可以免費重新分配一次。
   存檔 s.au = { n 手上的石頭, p [三個加成的級數], u [學會的能力], e [帶著的能力], r 上次重新分配是在第幾座營地, s 老營地還要寄幾次補給, t 總共拿過 } */
const AUR = {
  WAY: [{ n: '打王', c: '#ff8a7a', bg: '#ffe9e4' }, { n: '生意', c: '#e8a020', bg: '#fff3d2' }, { n: '生活', c: '#25a99a', bg: '#dff5ee' }],
  P: [
    { id: 'm', icon: 'aurm', n: '極光之力', eff: '提高全隊傷害', per: 4 }, { id: 'g', icon: 'aurg', n: '極光生意', eff: '提高銀魚幣、肉、木材收入', per: 3 }, { id: 'h', icon: 'aurh', n: '極光腳程', eff: '你和工人走得更快', per: 2, max: 10 },
  ],
  A: [
    { id: 'echo', w: 0, n: '殘影', say: '影子跟著你再補一刀，傷害是你的 25%', how: '出手就有，不用等' },
    { id: 'storm', w: 0, n: '極光風暴', say: '六道極光砸在巨獸身上，合起來是全隊 3 秒的傷害', how: '打巨獸時每 40 秒一次' },
    { id: 'clone', w: 1, n: '分身店長', say: '半透明的你站在店門口招呼，客人多買 20%', how: '一直都在，你去打獵也不休息' },
    { id: 'dice', w: 1, n: '命運骰', say: '擲一顆大骰子，六面都是好東西', how: '每打倒一隻獸王擲一次' },
    { id: 'up', w: 2, n: '不倒', say: '血打光時原地跳起來，補 3 顆心', how: '每 90 秒一次' },
  ],
  by: {}, max: 60,
  gain(st) { return Math.min(this.max, 8 + Math.floor(Math.max(0, st - 60) / 6)); },
  next(st) { return st < 60 ? 0 : (Math.floor((st - 60) / 6) + 1) * 6 + 60 - st; }, // 再打幾隻多一顆
  st0() { return { n: 0, p: [0, 0, 0], u: [], e: [], r: -1, s: 0, t: 0 }; },
  of(S) { return S.s.au || (S.s.au = this.st0()); },
  fix(q) { const o = this.st0(), n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; if (!q || typeof q !== 'object') return o; o.n = Math.min(9999, n(q.n)); o.t = n(q.t); o.s = Math.min(3, n(q.s)); o.r = Number.isFinite(q.r) ? q.r : -1; o.p = [0, 1, 2].map(i => Math.min(this.P[i].max || 999, n((q.p || [])[i]))); const ok = L => [...new Set((Array.isArray(L) ? L : []).filter(k => this.by[k]))]; o.u = ok(q.u); o.e = ok(q.e).filter(k => o.u.includes(k)); return o; },
  slots(S) { return S.s.camp >= 3 ? 3 : 2; },
  on(S, id) { const q = S.s.au; return !!q && q.e.includes(id); },
  open(S) { const q = S.s.au; return S.s.camp > 0 || !!q && q.t > 0; },
  pc(S, i) { return this.of(S).p[i] + 1; }, // 加成：一級比一級多一顆
  ac(S) { return 8 + 4 * this.of(S).u.length; }, // 能力：第一個 8 顆，之後每個多 4 顆
  badges(S) { const m = S.s.seen && S.s.seen.pl; return [...new Set((Array.isArray(m) ? m : []).slice(0, S.s.camp + 1).filter(k => k && LAYOUTS[k]))]; },
  pct(S, i) { return this.of(S).p[i] * this.P[i].per + (i === 0 ? this.badges(S).length - (S.s.camp > 0 ? 0 : 1) : 0); },
  spent(S) { const q = this.of(S); let a = 0; for (const l of q.p) a += l * (l + 1) / 2; for (let i = 0; i < q.u.length; i++) a += 8 + 4 * i; return a; },
  buyP(S, i) { const q = this.of(S), c = this.pc(S, i), P = this.P[i]; if (q.n < c || P.max && q.p[i] >= P.max) return false; q.n -= c; q.p[i]++; S.recalc(); S.ev('aurBuy', P); return true; },
  buyA(S, id) { const q = this.of(S), c = this.ac(S); if (q.u.includes(id) || q.n < c) return false; q.n -= c; q.u.push(id); if (q.e.length < this.slots(S)) q.e.push(id); S.recalc(); S.ev('aurBuy', this.by[id]); return true; },
  wear(S, id) { const q = this.of(S), i = q.e.indexOf(id); if (!q.u.includes(id)) return false; if (i >= 0) q.e.splice(i, 1); else { while (q.e.length >= this.slots(S)) q.e.shift(); q.e.push(id); } S.recalc(); return true; },
  canReset(S) { const q = this.of(S); return S.s.camp > 0 && q.r !== S.s.camp && this.spent(S) > 0; },
  reset(S) { if (!this.canReset(S)) return false; const q = this.of(S); q.n += this.spent(S); q.p = [0, 0, 0]; q.u = []; q.e = []; q.r = S.s.camp; S.recalc(); return true; },
  /* 搬家時跟著走的升級：武器和動物夥伴 */
  keepUp: () => UPS.filter(u => u.tab === 9 && !u.au && !u.evo || u.tab === 7).map(u => u.id),
  DICE: [['coin', '銀魚幣'], ['meat', '肉'], ['wood', '木材'], ['fire', '全隊傷害 +50%，45 秒'], ['bone', '永久變強的骨頭'], ['star', '全部都來一份']],
};
for (const a of AUR.A) AUR.by[a.id] = a;
AUR.wrap = (C, k, fn) => { if (!C) return; const o = C.prototype[k]; if (typeof o !== 'function') { console.warn('aurora.js 找不到 ' + k); return; } C.prototype[k] = function (...a) { return fn.call(this, o, a); }; };

/* ---------- 規則 ---------- */
{
  const W = (k, f) => AUR.wrap(Sim, k, f);
  W('load', function (o, a) {
    const q = a[0] && a[0].au; this._aurIn = q; const r = o.apply(this, a), s = this.s; s.au = AUR.fix(q || s.au);
    if (!q && s.camp > 0 && !this._aurMv) { const n = Math.min(40, 8 * s.camp); s.au.n = s.au.t = n; this.aurBack = n; } // 以前搬過家的補給他
    this.aurE = []; this.aurS = null; this.aurT = 12; this.aurD = 0; this.aurP = 100; this.recalc(); return r;
  });
  W('recalc', function (o, a) {
    const r = o.apply(this, a), q = this.s.au; if (!q) return r; const st = this.st, m = 1 + AUR.pct(this, 0) / 100, g = 1 + AUR.pct(this, 1) / 100, h = 1 + AUR.pct(this, 2) / 100; st.pd *= m; st.ad *= m; st.coinMul *= g; st.meatMul *= g; st.woodMul *= g; st.spd *= h; st.wspd *= h; if (q.e.includes('clone')) st.lure *= 1.2; return r;
  });
  W('migrate', function (o, a) {
    if (!this.boneGain()) return o.apply(this, a); const s = this.s, q = AUR.fix(s.au), g = AUR.gain(s.stage), up = {}; for (const id of AUR.keepUp()) if (s.up[id]) up[id] = s.up[id]; this._aurMv = 1; let r; try { r = o.apply(this, a); } finally { this._aurMv = 0; } if (!r) return r;
    q.n += g; q.t += g; q.s = 3; this.s.au = q; for (const id in up) this.s.up[id] = Math.max(this.s.up[id] || 0, up[id]); this.aurT = 90; this.recalc(); this.p.hp = this.st.php; this.ev('aurGot', { n: g, up: Object.keys(up).length }); return r;
  });
  /* 殘影：把主角這 0.3 秒打出去的傷害記下來，影子照著再打一次 */
  W('hurt', function (o, a) {
    if (a[3] === 0 && !this._aurE && AUR.on(this, 'echo') && this.b.st === 'on') { const q = this.aurQ || (this.aurQ = { d: 0, t: 0, x: 0, z: 0 }); if (!q.d) q.t = .28; q.d += a[0]; q.x = a[1]; q.z = a[2]; }
    return o.apply(this, a);
  });
  W('down', function (o, a) {
    if (AUR.on(this, 'up') && (this.aurP || 0) >= 90) { const p = this.p; this.aurP = 0; p.hp = Math.min(3, this.st.php); p.stun = 0; p.safe = 3; p.hurt = 0; this.ev('aurUp', { x: p.x, z: p.z }); return; } return o.apply(this, a);
  });
  W('killBeast', function (o, a) {
    const k = this.b.info.boss && this.b.st === 'on', r = o.apply(this, a); if (!k || !AUR.on(this, 'dice')) return r; const i = Math.floor(Math.random() * 6), s = this.s, sec = 20, got = [], c = Math.ceil(Math.max(50, s.rate.c * sec)), m = Math.ceil(Math.max(50, s.rate.m * sec)), w = Math.ceil(Math.max(20, (s.rate.w || 0) * sec)), all = i === 5;
    if (i === 0 || all) { this.gift(c); got.push('銀魚幣 +' + fmt(c)); } if (i === 1 || all) { s.meat += m; got.push('肉 +' + fmt(m)); } if (i === 2 || all) { s.wood += w; got.push('木材 +' + fmt(w)); } if (i === 3 || all) { this.might = Math.max(this.might || 0, 45); got.push('全隊傷害 +50%，45 秒'); } if (i === 4 || all) { const n = Math.max(1, Math.round(this.boneAt() * .004)); s.bone += n; s.bonesEver += n; got.push('骨頭 +' + n); }
    this.ev('aurDice', { i, t: got }); return r;
  });
  W('step', function (o, a) {
    const r = o.apply(this, a), dt = a[0], q = this.s.au, b = this.b; if (!q) return r; this.aurP = (this.aurP || 0) + dt;
    const E = this.aurQ; if (E && E.d > 0 && (E.t -= dt) <= 0) { const d = E.d * .25; E.d = 0; if (b.st === 'on' && AUR.on(this, 'echo')) { this._aurE = 1; try { this.hurt(d, E.x, E.z, 0); } finally { this._aurE = 0; } this.ev('aurEcho', E); } }
    if (this.aurS) { const g = this.aurS; g.t -= dt; if (g.t <= 0) { g.t = .32; g.n--; if (b.st === 'on') { const x = MAP.beast[0] + (Math.random() - .5) * 3 * b.size, z = MAP.beast[1] + (Math.random() - .3) * 2 * b.size; this.hurt(this.might0() * .5, x, z, 10); this.ev('aurHit', { x, z, i: g.n }); } if (g.n <= 0 || b.st !== 'on') this.aurS = null; } }
    else if (b.st === 'on' && AUR.on(this, 'storm')) { this.aurT2 = (this.aurT2 === undefined ? 6 : this.aurT2) - dt; if (this.aurT2 <= 0 && b.hp / b.max > .1) { this.aurT2 = 40; this.aurS = { n: 6, t: .4 }; this.ev('aurStorm'); } }
    if (q.s > 0 && this.s.pads.store && (this.aurT -= dt) <= 0) { q.s--; this.aurT = 150; const s = this.s, m = Math.ceil(Math.max(80, s.rate.m * 40)), c = s.pads.market ? Math.ceil(Math.max(40, s.rate.c * 40)) : 0, w = s.pads.forest ? Math.ceil(Math.max(30, (s.rate.w || 0) * 40)) : 0; s.meat += m; if (c) this.gift(c); s.wood += w; this.ev('aurSend', { t: ['肉 +' + fmt(m), c ? '銀魚幣 +' + fmt(c) : '', w ? '木材 +' + fmt(w) : ''].filter(Boolean).join('、'), left: q.s }); }
    return r;
  });
}
if (typeof PACE !== 'undefined') PACE.here.aurora = 1;

/* ---------- 圖示 ---------- */
if (typeof ICO !== 'undefined') {
  const gem = (c, x, y, k, a = '#7af0d8', b = '#c79bff') => { const P = L => L.map((v, i) => (i % 2 ? y : x) + (v - 50) * k); ICO._p(c, a, P([50, 6, 78, 34, 66, 92, 34, 92, 22, 34])); ICO._n(c, 0, () => { ICO._p(c, b, P([50, 6, 78, 34, 66, 92, 52, 92, 56, 36])); ICO._p(c, 'rgba(255,255,255,.75)', P([50, 12, 54, 34, 44, 60, 30, 36])); }); };
  ICO.aur = c => gem(c, 50, 50, 1); ICO.aurm = c => { gem(c, 50, 54, .82, '#ffb1a5', '#ff7a6b'); }; ICO.aurg = c => { gem(c, 50, 54, .82, '#ffe08a', '#f0a830'); }; ICO.aurh = c => { gem(c, 50, 54, .82, '#9ff0d0', '#25a99a'); };
  ICO.aecho = c => { c.save(); c.globalAlpha = .45; c.translate(-14, 4); ICO.cleaver(c); c.restore(); c.save(); c.translate(12, -4); ICO.cleaver(c); c.restore(); };
  ICO.astorm = c => { ICO._p(c, '#7af0d8', [20, 8, 40, 8, 34, 92, 24, 92]); ICO._p(c, '#c79bff', [46, 4, 66, 4, 58, 78, 48, 78]); ICO._p(c, '#8fb4ff', [72, 12, 90, 12, 80, 90, 72, 90]); };
  ICO.aclone = c => { c.save(); c.globalAlpha = .55; ICO._peng(c, () => ICO._c(c, '#7af0d8', 50, 24, 26, 12)); c.restore(); };
  ICO.adice = c => { ICO._r(c, '#fff', 14, 14, 72, 72, 16); ICO._n(c, 0, () => { for (const [x, y] of [[32, 32], [68, 32], [50, 50], [32, 68], [68, 68]]) ICO._c(c, x === 50 ? '#e2574c' : INK, x, y, 7); }); };
  ICO.aup = c => { ICO.heart(c); ICO._p(c, '#7af0d8', [50, 22, 72, 50, 59, 50, 59, 76, 41, 76, 41, 50, 28, 50]); };
}
AUR.icon = a => 'a' + a.id;

/* ---------- 畫面 ---------- */
if (typeof View !== 'undefined') {
  const C1 = [.35, 1, .82], C2 = [.75, .5, 1];
  AUR.wrap(View, 'on', function (o, a) {
    const [e, d] = a, S = this.sim, r = o.apply(this, a);
    if (e === 'aurEcho') { this.aurG = { t: 0, x: S.p.x, z: S.p.z, r: S.p.rot }; this.cut.push({ x: d.x + (Math.random() - .5), y: 2, z: d.z + 1.2, a: Math.random() * 6.28, r: 2.4, c: C1, t: 0 }); }
    if (e === 'aurHit') { (this.aurB = this.aurB || []).push({ x: d.x, z: d.z, t: 0, c: d.i % 2 ? C1 : C2 }); this.cam.shake = Math.max(this.cam.shake, .16); this.burst(d.x, .6, d.z + .6, 7, i => { const q = Math.random() * 6.28; return { vx: Math.cos(q) * 4, vy: 3 + Math.random() * 3, vz: Math.sin(q) * 3, g: 9, k: 14, s: .14 + Math.random() * .12, c: i & 1 ? C1 : C2, add: .4, life: .6, rot: q, sp: 6 }; }); }
    if (e === 'aurUp') { this.ringT = { x: d.x, z: d.z, t: this.t, c: C1 }; this.burst(d.x, .4, d.z, 16, i => { const q = i * .39; return { vx: Math.cos(q) * 5, vy: 3, vz: Math.sin(q) * 5, g: 7, k: 14, s: .2, c: i & 1 ? C1 : C2, add: .4, life: .8, rot: q, sp: 5 }; }); }
    return r;
  });
  AUR.wrap(View, 'drawPets', function (o, a) {
    const r = o.apply(this, a), S = this.sim, G = this.g, t = this.t, p = S.p, q = S.s.au; if (!q) return r;
    const g = this.aurG; if (g) { const k = (t - (g.t0 = g.t0 || t)) / .3; if (k >= 1) this.aurG = null; else { const s = (Math.floor(g.t0 * 9) & 1 ? 1 : -1) * 1.15, x = g.x + Math.cos(g.r) * s, z = g.z - Math.sin(g.r) * s; this.peng(x, Math.sin(k * 3.14) * .25, z, g.r, { s: .98 - k * .3, tint: [.3, 1.1, .95], hat: 'hatChef', flash: .45 }); G.dec(x, .04, z, 1.7, 1.7, 0, 0, ...C1, .6 * (1 - k), 0, .4); } }
    if (this.aurB && this.aurB.length) { const dt = Math.min(.05, t - (this.aurL || t)); for (const b of this.aurB) { b.t += dt; const k = b.t / .55, f = Math.sin(Math.min(1, k) * 3.14); G.dec(b.x, 4.4, b.z + .9, 1.5 * f + .1, 10, 10, 0, ...b.c, .85 * f, 0, .8); G.dec(b.x, 4.4, b.z + .95, .5 * f, 10, 10, 0, 1, 1, 1, .8 * f, 0, .8); G.dec(b.x, .06, b.z + .4, 3.4 * k + .4, 2.8 * k + .4, 4, .1, ...b.c, .8 * (1 - k), 0, .4); } this.aurB = this.aurB.filter(b => b.t < .55); } this.aurL = t;
    if (q.e.includes('clone') && S.s.shop[0].h) { const d = SHOPS[0], x = d.x + 1.9, z = d.z + 1.7; if (Math.abs(x - this.cam.x) < 14 && Math.abs(z - this.cam.z) < 18) { const j = Math.abs(Math.sin(t * 3.2)); this.peng(x, j * .16, z, Math.sin(t * .8) * .5, { s: .95, tint: [.35, 1.05, .95], hat: 'hatChef', flash: .3, sq: -j * .05 }); G.dec(x, .04, z, 1.6 + j * .3, 1.4 + j * .3, 0, 0, ...C1, .45, 0, .4); } }
    return r;
  });
}

/* ---------- 說話 ---------- */
if (typeof Game !== 'undefined') {
  AUR.wrap(Game, 'on', function (o, a) {
    const [e, d] = a, H = this.hud, S = this.sim, r = o.apply(this, a); if (!H || !S) return r;
    if (e === 'aurGot') { this.aurNew = { t: 2.6, d }; H.aurSel = null; if (typeof NAV !== 'undefined') NAV.news(S, 'camp/aur', 'top'); }
    if (e === 'aurBuy') H.toast('學會「' + d.n + '」', d.per ? d.icon : AUR.icon(d)); if (e === 'aurSend') H.toast('老營地寄來補給：' + d.t, 'camp'); if (e === 'aurDice') { H.aurDi = { t: 0, i: d.i, s: d.t }; }
    if (e === 'aurUp') H.toast('不倒！原地跳起來，90 秒後再來一次', 'aup'); return r;
  });
  AUR.wrap(Game, 'step', function (o, a) {
    const r = o.apply(this, a), H = this.hud, S = this.sim, dt = Math.min(a[0], .1); if (!H) return r; const n = this.aurNew; if (n && (n.t -= dt) <= 0 && !H.modal && !H.panel) { this.aurNew = null; H.modal = { k: 'aurnew', d: n.d }; }
    if (S.aurBack && H.calm && !H.modal && !H.panel) { H.toast('以前搬過 ' + S.s.camp + ' 次營地，補你 ' + S.aurBack + ' 顆極光石', 'aur'); S.aurBack = 0; if (typeof NAV !== 'undefined') NAV.news(S, 'camp/aur', 'top'); } if (H.aurDi && (H.aurDi.t += dt) > 3.4) H.aurDi = null; return r;
  });
}
if (typeof Hud !== 'undefined') {
  /* 命運骰：右上角滾一顆，不擋路 */
  AUR.wrap(Hud, 'top', function (o, a) {
    const r = o.apply(this, a), q = this.aurDi, [c, w] = a; if (!q || this.panel || this.modal) return r; const k = clamp(q.t / .9, 0, 1), y = this.safe.t + (this.h < 560 ? 92 : 214), al = clamp((3.4 - q.t) / .3, 0, 1), tx = q.s.length > 1 ? '全部都來一份！' : q.s[0]; c.save(); c.globalAlpha = al; this.font(c, 15, 900); const W = Math.min(w - 40, c.measureText(tx).width + 66), x = (w - W) / 2;
    if (k >= 1) { c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, x, y - 20, W, 40, 20); c.fill(); c.stroke(); this.fit(c, tx, x + 50, y + 1, 15, INK, 'left', 900, W - 62); } c.translate(k < 1 ? w / 2 + (1 - k) * 90 : x + 24, y - Math.abs(Math.sin(k * 9)) * 26 * (1 - k)); c.rotate((1 - k) * 12); const z = 34 + (1 - k) * 14; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; rr(c, -z / 2, -z / 2, z, z, 9); c.fill(); c.stroke(); const f = k < 1 ? Math.floor(q.t * 14) % 6 : q.i, D = [[[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][f]; c.fillStyle = f ? INK : '#e2574c'; for (const [i, j] of D) { c.beginPath(); c.arc(i * z * .25, j * z * .25, z * (f ? .085 : .15), 0, 7); c.fill(); } c.restore(); return r;
  });
  /* 到了新營地：什麼是新的、什麼跟來了 */
  AUR.wrap(Hud, 'drawModal', function (o, a) {
    const m = this.modal; if (!m || m.k !== 'aurnew') return o.apply(this, a); const [c, w, h] = a, H = this, S = H.sim, land = h < 560, W = Math.min(w - 24, land ? 640 : 380), id = Lay.now.id, A = CampRun.about(id) || { name: '新營地', lines: [] }, n = m.d.n, L = [[A.special ? A.special.icon : 'camp', '這裡特別的', A.special ? A.special.name + '：' + A.special.line : A.lines[0] || ''], [S.camp.icon || 'camp', S.camp.name, S.camp.note], ['aur', '極光石 +' + n + ' 顆', '現在就能學第一個特殊能力'], ['w:' + S.wep().id, '跟著你來的', '武器和等級、夥伴、造型、寶箱、' + (S.s.bone >= 1 && typeof TRIM === 'undefined' ? fmt(Math.floor(S.s.bone)) + ' 根獸骨' : '永久加成')], ['store', '老營地會寄補給', '前 7 分鐘寄 3 次，先把肉庫蓋起來']];
    if (AUR.of(S).n < AUR.ac(S) && AUR.of(S).u.length) L[2][2] = '在「村莊」那一頁慢慢用'; const cols = land ? 2 : 1, rh = 54, mh = land ? 0 : 120, Hh = 58 + mh + Math.ceil(L.length / cols) * rh + 66, x = (w - W) / 2, y = Math.max(6, (h - Hh) / 2); c.fillStyle = 'rgba(35,30,71,.6)'; c.fillRect(0, 0, w, h); H.hits = []; H.hit(0, 0, w, h, null); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, W, Hh, 26); c.fill(); c.stroke(); H.fit(c, '到了：' + A.name, w / 2, y + 32, 23, INK, 'center', 900, W - 40); if (mh && A.map) A.map(c, x + 16, y + 54, W - 32, mh - 8);
    L.forEach((q, i) => { const cw = (W - 24 - (cols - 1) * 8) / cols, X = x + 12 + (i % cols) * (cw + 8), Y = y + 54 + mh + Math.floor(i / cols) * rh; c.fillStyle = i === 2 ? '#e2fbf3' : '#fff'; rr(c, X, Y, cw, rh - 6, 14); c.fill(); H.I(c, q[0], X + 26, Y + 24, 34); H.fit(c, q[1], X + 50, Y + 15, 15, INK, 'left', 900, cw - 58); H.fit(c, q[2], X + 50, Y + 34, 13, '#5b5488', 'left', 700, cw - 58); });
    const Y = y + Hh - 58, bye = () => { H.modal = null; H.act('close'); }; H.btn(c, x + 14, Y, W * .6 - 20, 46, '用極光石', true, () => { bye(); if (typeof NAV !== 'undefined') NAV.go(H, 'camp/aur'); }, { size: 18, id: 'aun1', icon: 'aur' }); H.btn(c, x + W * .6 + 2, Y, W * .4 - 16, 46, '先逛逛', true, bye, { size: 17, id: 'aun2', col: '#ece4fa', sh: '#cfc3ea', tc: INK });
  });
}

/* ---------- 選單的兩頁 ---------- */
if (typeof NAV !== 'undefined') {
  const GR = '#5b5488', OKC = '#15877a', NOC = '#d9483b', vis = (H, y, h) => { const b = H.mnB; return !b || y + h > b[0] - 4 && y < b[1] + 4; };
  const canMove = S => S.boneGain() || S.s.camp || S.s.stage >= 12, N = v => fmt(Math.floor(v));
  /* 一段說明：左邊一條色帶、大標題，讓三個部分一眼分得出來 */
  const part = (H, c, x, y, w, n, t, r, col) => { if (vis(H, y, 44)) { c.fillStyle = col; rr(c, x, y + 4, w, 36, 14); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 20, y + 22, 12, 0, 7); c.fill(); H.T(c, n, x + 20, y + 22.5, 15, INK, 'center', 900); H.T(c, t, x + 40, y + 23, 17, INK, 'left', 900); if (r) { H.font(c, 17, 900); H.fit(c, r, x + w - 12, y + 23, 13, INK, 'right', 800, w - 64 - c.measureText(t).width); } } return y + 46; };
  const lines = (H, c, t, w, z) => { H.font(c, z, 700); const L = []; let s = ''; for (const ch of t) { if (c.measureText(s + ch).width * (z / z) > w) { L.push(s); s = ''; } s += ch; } if (s) L.push(s); return L; };
  AUR.kept = S => {
    const s = S.s, own = S.weps().length, pets = UPS.filter(u => u.tab === 7 && S.lv(u.id)).length, pk = PERKS.reduce((a, u) => a + S.plv(u.id), 0), g = S.boneGain() || S.boneAt(), L = [['aur', '極光石', AUR.of(S).n + ' → ' + (AUR.of(S).n + AUR.gain(s.stage)) + ' 顆', 1], ['bone', '獸骨', N(s.bone) + ' → ' + N(s.bone + g) + ' 根', 1]];
    L.push(['w:' + S.wep().id, '武器和等級', own + ' 把']); if (pets) L.push(['dog', '動物夥伴', pets + ' 隻']); if (pk) L.push(['cleaver', '永久加成', pk + ' 級']); if (s.rank) L.push(['star', '廚師階和獎勵', s.rank + ' 階']); if (typeof OUTFIT !== 'undefined' && s.fit) L.push(['fit', '造型', '全部']); const fi = Object.keys(s.fish || {}).length; if (fi) L.push(['fish', '魚圖鑑', fi + ' 種']); return L;
  };
  AUR.lost = S => {
    const s = S.s, sh = s.shop.reduce((a, q) => a + (q.l || 0), 0), K = new Set(AUR.keepUp()), up = UPS.reduce((a, u) => a + (K.has(u.id) ? 0 : S.lv(u.id)), 0), pd = PADS.filter(p => s.pads[p.id]).length;
    return [['coin', '銀魚幣', N(s.coin) + ' → 0'], ['meat', '肉', N(S.wealth) + ' → 0'], ['log', '木材', N(s.wood) + ' → 0'], ['shop', '店鋪總等級', sh + ' → 0'], ['store', '蓋好的建築', pd + ' → ' + (S.plv('pstart') ? '老班底送的' : 0)], ['up', '其他升級', up + ' 級 → 0'], ['recruit', '隊伍', S.fighters.length + ' 人 → 重新招'], ['market', '大工程', S.workN + ' 級 → 0']];
  };
  const cells = (H, c, x, y, w, L, bg, vc) => { const n = w > 620 ? 3 : 2, cw = (w - (n - 1) * 6) / n; L.forEach((q, i) => { const X = x + (i % n) * (cw + 6), Y = y + Math.floor(i / n) * 50; if (!vis(H, Y, 46)) return; c.fillStyle = q[3] ? '#c9f5e8' : bg; rr(c, X, Y, cw, 45, 13); c.fill(); H.I(c, q[0], X + 21, Y + 22.5, 29); H.fit(c, q[1], X + 40, Y + 14, 13, GR, 'left', 800, cw - 46); H.fit(c, q[2], X + 40, Y + 32, 14.5, vc, 'left', 900, cw - 46); }); return y + Math.ceil(L.length / n) * 50 + 4; };
  const moveY = (H, c, x, y, w, S) => {
    const s = S.s, g = S.boneGain(), n = AUR.gain(s.stage), nx = AUR.next(s.stage), can = g > 0; s.seen.mnmv = can ? 1 : 0;
    /* 最上面：現在搬可以拿幾顆 */
    if (vis(H, y, 78)) { c.fillStyle = '#352f63'; rr(c, x, y, w, 72, 18); c.fill(); H.I(c, 'aur', x + 38, y + 36, 52); H.fit(c, can ? '現在搬可以拿 ' + n + ' 顆極光石' : '第一次搬就能學特殊能力', x + 72, y + 25, 18, '#fff', 'left', 900, w - 84); H.fit(c, can ? (n >= AUR.max ? '已經是最多了' : '再打 ' + nx + ' 隻巨獸，多 1 顆') : '搬營地才有極光石，現在搬會有 ' + n + ' 顆', x + 72, y + 49, 13.5, '#a9f0de', 'left', 800, w - 84); } y += 80;
    if (!can) { const Q = S.migNeed(), ok = Q.filter(q => q[1] >= q[2]).length; y = NAV.head(H, c, x, y, w, '還差這些就能搬', ok + '/' + Q.length); y = NAV.grid(H, c, x, y, w, Q, 50, (q, X, Y, W) => { if (!vis(H, Y, 44)) return; const k = q[1] >= q[2]; NAV.card(c, X, Y, W, 44, k ? '#dff5ee' : '#fff'); H.T(c, q[0], X + 14, Y + 15, 15, INK, 'left', 900); H.T(c, k ? '完成' : fmt(q[1]) + '/' + fmt(q[2]) + ' ' + q[3], X + W - 14, Y + 15, 14, k ? OKC : GR, 'right', 900); c.fillStyle = '#e4dcf4'; rr(c, X + 14, Y + 28, W - 28, 8, 4); c.fill(); c.fillStyle = k ? TEAL : SUN; rr(c, X + 14, Y + 28, Math.max(8, (W - 28) * Math.min(1, q[1] / q[2])), 8, 4); c.fill(); }); y += 4; }
    /* 1 新營地 */
    const O = S.campOffer(), sel = O.includes(H.aurSel) ? H.aurSel : H.aurSel = O[0], F = O.map(k => { const q = CampRun.offer ? CampRun.offer(S, k) : null; return { k, d: CAMPS[k], q, a: q && CampRun.about(q.id) }; });
    y = part(H, c, x, y, w, '1', '新營地有什麼不同', can ? '點一座來看' : '到時候三選一', '#d9f3ec'); { const cw = (w - 12) / 3, ch = Math.min(150, cw + 34); if (vis(H, y, ch)) F.forEach((f, i) => { const X = x + i * (cw + 6), on = f.k === sel; c.fillStyle = on ? '#fff1c2' : '#fff'; rr(c, X, y, cw, ch, 15); c.fill(); if (on) { c.strokeStyle = SUN; c.lineWidth = 3.5; c.stroke(); } if (f.a) f.a.map(c, X + 6, y + 6, cw - 12, ch - 40); else H.I(c, f.d.icon || 'camp', X + cw / 2, y + (ch - 30) / 2, 50); H.fit(c, f.q ? f.q.name : f.d.name, X + cw / 2, y + ch - 17, 14.5, INK, 'center', 900, cw - 10); H.hit(X, y, cw, ch, () => { H.aurSel = f.k; H.arm = 0; H.act('tap'); }, { id: 'auo' + i }); }); y += ch + 6; }
    const f = F.find(q => q.k === sel), T = f.a ? f.a.lines.filter(t => !t.startsWith('特色：')).slice(0, 3) : [], sp = f.a && f.a.special, tw = w - 28, bl = []; for (const t of T) for (const [i, q] of lines(H, c, t, tw - 14, 14).entries()) bl.push([i ? '' : '・', q]);
    { const hh = 44 + bl.length * 20 + (sp ? 46 : 0) + (f.a && f.a.gates.length ? 22 : 0) + 8; if (vis(H, y, hh)) { NAV.card(c, x, y, w, hh); H.I(c, f.d.icon || 'camp', x + 24, y + 22, 30); H.fit(c, f.d.name + '：' + f.d.note, x + 46, y + 22, 15, OKC, 'left', 900, w - 58); let Y = y + 50; for (const q of bl) { H.T(c, q[0], x + 12, Y, 14, GR, 'left', 900); H.T(c, q[1], x + 26, Y, 14, INK, 'left', 700); Y += 20; } if (f.a && f.a.gates.length) { H.fit(c, '獸王從這裡來：' + f.a.gates.join('、'), x + 14, Y, 13.5, GR, 'left', 800, w - 28); Y += 22; } if (sp) { c.fillStyle = '#efe7fb'; rr(c, x + 8, Y - 6, w - 16, 42, 12); c.fill(); H.I(c, sp.icon, x + 30, Y + 15, 30); H.fit(c, '只有這裡有：' + sp.name, x + 52, Y + 6, 14, INK, 'left', 900, w - 66); H.fit(c, sp.line, x + 52, Y + 24, 13, GR, 'left', 700, w - 66); } } y += hh + 8; }
    /* 2 帶得走 */
    y = part(H, c, x, y, w, '2', '帶得走', '一樣都不會少', '#c9f5e8'); y = cells(H, c, x, y, w, AUR.kept(S), '#e8faf5', OKC); if (typeof CHEST !== 'undefined' && CHEST.keepRow) y = CHEST.keepRow(H, c, x, y, w);
    /* 3 會重來 */
    y = part(H, c, x, y, w, '3', '會重來', '新營地從頭蓋', '#ffd9d0'); y = cells(H, c, x, y, w, AUR.lost(S), '#fff1ed', NOC);
    if (vis(H, y, 44)) { c.fillStyle = '#fff'; rr(c, x, y, w, 44, 14); c.fill(); H.I(c, 'camp', x + 24, y + 22, 30); H.fit(c, '老營地會再寄 3 次補給', x + 48, y + 14, 14, INK, 'left', 900, w - 60); H.fit(c, '前 7 分鐘，一次大約是新營地 40 秒的收入', x + 48, y + 31, 13, GR, 'left', 700, w - 60); } y += 52;
    if (can) { const on = H.arm > 0 && H.armK === 'mv' + sel, nm = f.q ? f.q.name : f.d.name; H.btn(c, x + 4, y, w - 8, 54, on ? '確定，出發！' : '搬去「' + nm + '」', true, () => { if (H.arm > 0 && H.armK === 'mv' + sel) { H.arm = 0; H.close(); S.migrate(sel); } else { H.arm = 4; H.armK = 'mv' + sel; H.act('tap'); } }, { size: 19, id: 'aumv', col: on ? '#ff6f5e' : undefined, sh: on ? '#c9483b' : undefined }); y += 64; H.T(c, on ? '再按一次就出發，不能反悔' : '不急，這座營地可以一直玩下去', x + w / 2, y + 4, 13.5, on ? NOC : GR, 'center', 800); y += 20; }
    return y;
  };
  NAV.add({ group: 'camp', id: 'move', name: '遷營', full: '搬去新營地', icon: 'camp', ord: 4, req: canMove, how: { ord: 8, f: S => ({ t: '打到第 12 隻巨獸', a: S.s.stage, n: 12 }) }, dot: S => S.boneGain() > 0 && !S.s.seen.mnmv, draw: (H, c, x, y, w, S) => moveY(H, c, x, y, w, S) });
  NAV.add({ group: 'camp', id: 'aur', name: '極光', full: '極光石，搬營地才有', icon: 'aur', ord: 4.5, req: canMove, dot: S => { const q = AUR.of(S); return AUR.open(S) && q.u.length < AUR.A.length && q.n >= AUR.ac(S); }, draw(H, c, x, y, w, S) {
    const q = AUR.of(S), op = AUR.open(S), sl = AUR.slots(S), ac = AUR.ac(S), G = AUR.gain(S.s.stage), key = 'camp/aur#top'; void key;
    if (vis(H, y, 78)) { c.fillStyle = '#352f63'; rr(c, x, y, w, 72, 18); c.fill(); H.I(c, 'aur', x + 38, y + 36, 52); H.fit(c, op ? '手上有 ' + q.n + ' 顆' : '搬一次營地就能開始用', x + 72, y + 25, 18, '#fff', 'left', 900, w - 84); H.fit(c, op ? '只有搬營地才拿得到，下次搬有 ' + G + ' 顆' : '第一次搬至少 8 顆，剛好學第一個能力', x + 72, y + 49, 13.5, '#a9f0de', 'left', 800, w - 84); } y += 80;
    y = NAV.head(H, c, x, y, w, '特殊能力', '帶著 ' + q.e.length + '/' + sl + (sl < 3 ? '，搬滿 3 次帶 3 個' : '')); y = NAV.grid(H, c, x, y, w, AUR.A, 90, (a, X, Y, W) => {
      if (!vis(H, Y, 84)) return; const has = q.u.includes(a.id), on = q.e.includes(a.id), way = AUR.WAY[a.w]; c.fillStyle = on ? way.bg : '#fff'; rr(c, X, Y, W, 84, 16); c.fill(); if (on) { c.strokeStyle = way.c; c.lineWidth = 3; c.stroke(); } c.fillStyle = way.bg; rr(c, X + 8, Y + 10, 50, 50, 14); c.fill(); if (!op) c.globalAlpha = .75; H.I(c, AUR.icon(a), X + 33, Y + 35, 40); c.globalAlpha = 1; c.fillStyle = way.c; rr(c, X + 13, Y + 63, 40, 16, 8); c.fill(); H.T(c, way.n, X + 33, Y + 71.5, 11.5, '#fff', 'center', 900);
      const tw = W - 176; H.fit(c, a.n, X + 66, Y + 17, 17, INK, 'left', 900, tw); const L = lines(H, c, a.say, tw, 13); L.slice(0, 2).forEach((t, i) => H.T(c, i === 1 && L.length > 2 ? t.slice(0, -1) + '…' : t, X + 66, Y + 36 + i * 16, 13, GR, 'left', 700)); H.fit(c, a.how, X + 66, Y + 71, 12.5, OKC, 'left', 800, tw);
      if (has) H.btn(c, X + W - 104, Y + 22, 96, 38, on ? '帶著' : '帶上', true, () => { AUR.wear(S, a.id); H.act('tap'); }, { size: 16, id: 'aa' + a.id, col: on ? TEAL : '#fff1c9', sh: on ? undefined : '#e8d49a', tc: on ? '#fff' : INK }); else H.btn(c, X + W - 104, Y + 22, 96, 38, String(ac), op && q.n >= ac, () => { if (!op || !AUR.buyA(S, a.id)) H.act('no'); }, { icon: 'aur', id: 'aa' + a.id });
    });
    y = NAV.head(H, c, x, y + 2, w, '慢慢加的', '每一級都一樣多，永遠有效'); y = NAV.grid(H, c, x, y, w, AUR.P, 82, (P, X, Y, W, i) => { const l = q.p[i], mx = P.max && l >= P.max, k = AUR.pc(S, i), v = AUR.pct(S, i), bd = i === 0 ? v - l * P.per : 0; NAV.row(H, c, X, Y, W, { key: P.id, icon: P.icon, t: P.eff, lv: 'Lv ' + l, d: P.n + (bd > 0 ? '：' + bd + '% 來自營地徽章' : '：搬營地不會不見'), v: mx ? '+' + v + '%' : '+' + v + '% → +' + (v + P.per) + '%', btn: (bx, by) => mx ? H.T(c, '已滿級', bx + 46, by + 20, 15, GR, 'center', 900) : H.btn(c, bx, by, 96, 38, String(k), op && q.n >= k, () => { if (!op || !AUR.buyP(S, i)) H.act('no'); }, { icon: 'aur', id: 'ap' + P.id }) }); });
    const B = AUR.badges(S); y = NAV.head(H, c, x, y + 2, w, '營地徽章', B.length + '/' + Object.keys(LAYOUTS).length + '，每座新地方全隊傷害 +1%'); { const n = Math.max(4, Math.floor((w + 6) / 82)), cw = (w - (n - 1) * 6) / n; B.forEach((id, i) => { const X = x + (i % n) * (cw + 6), Y = y + Math.floor(i / n) * (cw + 20); if (!vis(H, Y, cw + 16)) return; c.fillStyle = '#fff'; rr(c, X, Y, cw, cw + 14, 14); c.fill(); CampRun.thumb(c, id, X + 6, Y + 6, cw - 12, cw - 20); H.fit(c, CampRun.place(id).name, X + cw / 2, Y + cw + 1, 12.5, INK, 'center', 900, cw - 6); }); y += Math.ceil(B.length / n) * (cw + 20) + 4; }
    if (AUR.spent(S) > 0) { const can = AUR.canReset(S), arm = H.arm > 0 && H.armK === 'aur'; H.btn(c, x + 4, y + 2, w - 8, 42, can ? arm ? '確定？' + AUR.spent(S) + ' 顆全部退回來' : '免費重新分配' : '下次搬營地後可以再免費重新分配', can, () => { if (!can) { H.act('no'); return; } if (arm) { H.arm = 0; AUR.reset(S); H.act('tap'); } else { H.arm = 3; H.armK = 'aur'; H.act('tap'); } }, { size: 15.5, id: 'aure', col: can ? '#ece4fa' : undefined, sh: can ? '#cfc3ea' : undefined, tc: can ? INK : undefined }); y += 54; } return y;
  } });
}
