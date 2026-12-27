/* 砍到天荒地凍 — 新武器（arms.js）。放在 game.js 後面、dummy.js 前面。
   一把武器 = ARM.add({...}) 一筆，規則、造型、特效、聲音都寫在同一筆裡。
   傷害一律用「份」算：一份 = 出手間隔 1 的武器砍一下。武器自己決定什麼時候把累積的份數打出去，所以玩法再怪，每秒傷害也壓在同一條線上。 */
'use strict';
const ARM = (() => {
  const by = {}, list = [], more = [], C = hex, OLD = { blade: 'boss', twin: 'boss', gun: 'boss', bow: 'boss', axe: 'mob', hammer: 'mob', spear: 'mob', staff: 'mob' };
  const cx = (S, W) => S.pk(W, 0) + S.pk(W, 1);
  /* 離目標邊緣多遠。巨獸是橢圓，小怪是圓 */
  const beastR = (b, a) => 1 / Math.hypot(Math.sin(a) / (2.5 * b.size), Math.cos(a) / (3 * b.size));
  const mk = S => {
    const b = S.b, L = [], dm = typeof DMY !== 'undefined' && DMY.busy ? S.D : null; if (dm && !DMY._arm) { const o = DMY.sweep; DMY._arm = 1; DMY.sweep = (s, w) => w.arm ? 1 : o(s, w); }
    if (dm && dm.tg === 2) for (let i = 0; i < DMY.N; i++) { const q = DMY.spot(i); L.push({ x: q[0], z: q[1], r: .42, small: 1, key: 'd' + i, gap: (x, z) => Math.hypot(x - q[0], z - q[1]) - .42, at: () => [q[0], .9, q[1]], push: (dx, dz) => { const m = dm.mini[i]; m.vx += dx; m.vz += dz; }, hurt: (v, far) => S.hurt(v, q[0], q[1], 0, { ...far, hx: q[0], hz: q[1] }) }); }
    else if (b.st === 'on') { const B = MAP.beast; L.push({ x: B[0], z: B[1], r: 2.6 * b.size, beast: 1, key: 'b', gap: (x, z) => Math.hypot(x - B[0], z - B[1]) - beastR(b, Math.atan2(x - B[0], z - B[1])), at: (x, z, y = 2.1) => { const a = Math.atan2(x - B[0], z - B[1]), r = beastR(b, a) * .92; return [B[0] + Math.sin(a) * r, y * Math.max(.55, b.size), B[1] + Math.cos(a) * r]; }, push: () => { }, hurt: (v, far, x, z) => S.hurt(v, x, z, 0, far) }); }
    for (const f of more) for (const q of f(S) || []) L.push(q); return L;
  };
  return {
    by, list, more, C, foes: mk,
    /* 出手有多快：每秒幾份 */
    rate: (S, W) => S.st.aspd * (S.frenzy > 0 ? 1.8 : 1) * (S.pk(W, 0) === 'b' ? 1.1 : 1) / (W.cd * BAL.chop) * (S.p.rage > 0 ? RAGE.rate * RAGE.dmg : 1),
    /* 走路和出手的快慢：動作要跟著手速變快，但不要快到看不清楚 */
    pace: (S, W) => Math.min(2.2, Math.pow(S.st.aspd, .5) * (S.frenzy > 0 ? 1.35 : 1) * (S.pk(W, 0) === 'b' ? 1.08 : 1)),
    /* 把 q 份打到一個目標身上。所有傷害都從 Sim.strike 出去，寶箱、潛能、屬性才接得到 */
    pay(S, f, q, o = {}) { if (!(q > 0) || f.wild && f.wild.st === 'dead') return false; const p = S.p, b = S.b; if (f.beast && b.st !== 'on') return false; p.pay = { f, q, ...o }; const go = () => S.strike(o.w || S.wep(), S.b, S.b.size, BAL.chop); try { f.wild ? WILD.hit(S, f.wild, go) : go(); } finally { p.pay = null; } /* 倒下的馬上拿掉，不然野區同一格還會讓牠走一步、又活過來 */ if (f.wild && f.wild.st === 'dead') { const w = WILD.now ? WILD.now(S) : S.wld; w.C = w.C.filter(c => c !== f.wild); } return p.paySup; },
    /* 一次打一群：第一隻算完整的，後面每隻都算 k 份 */
    near(S, x, z, r) { return mk(S).map(f => [f.gap(x, z), f]).filter(q => q[0] < r).sort((a, b) => a[0] - b[0]).map(q => q[1]); },
    /* 砍樹：半徑 r 內每棵砍 n 下，回傳砍到幾棵 */
    trees(S, x, z, r, n, max = 9) { if (!S.s.pads.forest || S.region(S.p.x, S.p.z) !== 3) return 0; const W = S.wep(), v = S.logVal() * W.tr[4]; let c = 0; for (const t of S.trees) { if (t.st !== 'up' || !(t.hp > 0) || dist(x, z, t.x, t.z) - (t.big ? .7 : 0) > r) continue; for (let h = 0; h < n && t.hp > 0; h++) { const k = S.chopTree(t, S.p); for (let i = 0; i < k; i++) S.dropLog(t, S.p, v); } if (++c >= max) break; } return c; },
    tree(S, x, z, r) { if (!S.s.pads.forest || S.region(S.p.x, S.p.z) !== 3) return null; let b = null, d = r; for (const t of S.trees) if (t.st === 'up' && t.hp > 0) { const q = dist(x, z, t.x, t.z); if (q < d) { d = q; b = t; } } return b; },
    /* 這個點會不會被紅圈打到 */
    hot(S, x, z, m = .3) { return S.hazards.some(h => !h.done && Math.hypot(x - h.x, z - h.z) < h.r + m); },
    ok(S, x, z) { const r = S.region(S.p.x, S.p.z); return typeof DMY !== 'undefined' && DMY.busy || S.region(x, z) === r && (typeof Lay === 'undefined' || !Lay.cell || Lay.cell(x, z) === Lay.cell(S.p.x, S.p.z)); },
    say(S, W, k, d = {}) { S.ev('arm', { id: W.id, k, tr: S.wtier(W.id), c: TCOL[W.id][S.wtier(W.id)], rage: S.p.rage > 0, ...d }); },
    add(q) {
      const W = { kind: 'arm', cd: 1, dmg: 1.5, reach: 3, ice: 1.1, mine: 1, need: 6, every: 3, sup: 1.5, drop: 3, tr: [2.4, 3, 2, 2, 1], ...q.W, icon: 'w:' + q.W.id, up: 'l' + q.W.id, arm: q }; W.req = s => !!(s.own && s.own[W.id]); W.role = q.role; W.area = W.area || { k: 'ring', R: Math.min(6, W.reach), r: 1.4, n: 1, m: 1, s: [0, 1] };
      if (W.id.length > 6) console.warn('arms.js：武器代號最多六個字母 ' + W.id); by[W.id] = q; list.push(q); q.w = W; WEAPONS.push(W);
      const u = { id: W.up, tab: 9, name: q.up[0], eff: '提高' + W.name + '傷害', desc: '每 2 級進一階，造型和特效跟著變', icon: W.icon, base: q.up[1], g: 1.62, max: 10, f: l => 1 + .06 * l, show: pct, req: W.req }; UPS.push(u); if (typeof upById !== 'undefined') upById[u.id] = u;
      WST[W.id] = q.stat; TIERS[W.id] = ['', ...q.tiers]; TCOL[W.id] = [q.col, ...TC0]; if (typeof WHS !== 'undefined') WHS[W.id] = q.hs || 1.6;
    },
    ROLE: { boss: ['打王', '#e8573f'], mob: ['清怪', '#1fa08f'], both: ['都行', '#7a5cff'] },
    /* 舊的八把也分類，武器畫面才排得下二十把 */
    role: id => by[id] ? by[id].role : OLD[id] || 'both',
    prog(S, W) { const a = W.arm; if (!a) return null; const n = a.get(S, ARM.stat(S)); return [Math.min(a.need, Math.floor(n)), a.need]; },
    stat(S) { const s = S.s; if (!s.arm || typeof s.arm !== 'object') s.arm = {}; const a = s.arm; for (const k of ['tree', 'mob', 'boss', 'ouch', 'walk', 'pack', 'row', 'at']) if (!Number.isFinite(a[k])) a[k] = 0; return a; },
    /* 直接給一把（商店、釣魚攤兌換都用這個）。已經有就回傳 false */
    give(S, id) { const q = by[id]; if (!q || S.s.own[id]) return false; S.s.own[id] = 1; this.stat(S).at = Math.max(1, S.s.time); if (S.s.pc) S.s.pc.l = S.s.time; S.ev('newWep', q.w); return true; },
    /* 野區的小怪：WILD.hit(S, 小怪, fn) 把 fn 裡打出去的傷害算到那一隻身上 */
    hookWild() { if (this.wlOn || typeof WILD === 'undefined' || !WILD.hit) return; this.wlOn = 1; let n = 0; const now = S => WILD.now ? WILD.now(S) : S.wld || null, on = S => { const w = now(S); return w && w.on ? w : null; }; this.zone = (rg, p, S) => rg === 9 && !!on(S); more.push(S => { const w = on(S); return w && w.st === 'fight' ? w.C.filter(c => c.st !== 'dead' && c.t >= 0).map(c => ({ x: c.x, z: c.z, r: c.r, small: 1, wild: c, gold: c.k === 'gold', key: c.ak || (c.ak = 'w' + ++n), gap: (x, z) => Math.hypot(x - c.x, z - c.z) - c.r, at: () => [c.x, .35 + c.r, c.z], push: (dx, dz) => { if (c.k !== 'boss') { c.kx = dx; c.kz = dz; } }, hurt: (v, far) => S.hurt(v, c.x, c.z, 0, { ...far, hx: c.x, hz: c.z }) })) : []; }); for (const q of list) if (q.wild) q.wild(q.w, q); },
  };
})();
globalThis.ARM = ARM;
/* 舊的八把也標好定位，選單、野區、武器畫面都看同一個欄位 */
for (const q of WEAPONS) q.role = ARM.role(q.id);

/* ================= 規則 ================= */
{
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; if (typeof o !== 'function') { console.warn('arms.js：找不到 Sim.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; };
  wrap('strike', function (o, W, b, s, cdW) {
    if (!W.arm) return o.call(this, W, b, s, cdW); const p = this.p, y = p.pay; if (!y) return; const f = y.f, h = f.at(y.x ?? p.x, y.z ?? p.z); p.hits++; const sup = p.hits % W.every === 0 && !y.soft; p.paySup = sup; let pw = this.power(W) * y.q * (y.k || 1);
    if (sup) { pw *= W.sup * (this.pk(W, 1) === 'a' ? 1.4 : 1); if (f.beast && W.stag) b.cd = Math.max(b.cd, .3) + W.stag * (p.rage > 0 ? .3 : 1); if (f.beast) for (let i = 0; i < W.drop; i++) this.dropSlice(p.x, p.z, this.sliceVal() * .5, 0); }
    if (!y.free) this.charge(W); if (f.beast) this.chip(BAL.chop * y.q * W.ice * (y.ice || 1) * (sup ? 1.6 : 1)); const mn = b.max * BAL.mine * y.q * W.mine * (y.k || 1), ow = this.st.pd * pw; this.mS = mn / (ow + mn); f.hurt((ow + mn) * this.mix(0), { hx: h[0], hz: h[2], sup }, y.x ?? p.x, y.z ?? p.z);
  });
  wrap('load', function (o, ...a) { this.A = null; const r = o.apply(this, a); ARM.stat(this); return r; });
  wrap('stepPlayer', function (o, dt, inp) {
    const W = this.wep(), p = this.p; if (!W.arm) { this.A = null; if (p.swT < -9) p.swT = 0; if (ARM.ultStep && ARM.ultStep(this, p, W, dt, () => o.call(this, dt, inp))) return; return o.call(this, dt, inp); }
    const D = W.arm, x0 = p.x, z0 = p.z; if (D.inp && this.A && this.A.id === W.id && this.A.on && p.stun <= 0) inp = D.inp(this, p, this.A, inp, dt); p.swT = -1e6; o.call(this, dt, inp); p.swT = 0;
    let A = this.A; if (!A || A.id !== W.id || A.host !== this.b && A.dm !== (typeof DMY !== 'undefined' && DMY.busy)) A = this.A = { id: W.id, t: 0, ...D.init(this, W) }; A.host = this.b; A.dm = typeof DMY !== 'undefined' && DMY.busy; A.t += dt;
    const rg = this.region(p.x, p.z), on = p.stun <= 0 && !p.hand && (A.dm || rg === 0 || rg === 3 || !!(ARM.zone && ARM.zone(rg, p, this))), mg = Math.hypot(inp.x, inp.z), r0 = p.rage > 0; A.on = on;
    D.step(this, p, A, dt, { W, on, mv: mg > .12 && p.stun <= 0, dx: mg ? inp.x / mg : 0, dz: mg ? inp.z / mg : 0, v: Math.hypot(p.x - x0, p.z - z0) / dt, rate: ARM.rate(this, W), pace: ARM.pace(this, W), rage: r0 && on, tier: this.wtier(W.id) });
  });
  /* 解鎖條件要數的東西 */
  wrap('chopTree', function (o, t, w) { const r = o.call(this, t, w); if (r && w === this.p) ARM.stat(this).tree++; return r; });
  wrap('killBeast', function (o) { const i = this.b.info, a = ARM.stat(this); if (i.boss) a.boss++; a.row++; return o.call(this); });
  wrap('hitPlayer', function (o, ...a) { const b = this.b.info.boss, h = this.p.hp, r = o.apply(this, a); if (b && this.p.hp < h || b && this.p.stun > 0) ARM.stat(this).ouch++; return r; });
  wrap('down', function (o, ...a) { ARM.stat(this).row = 0; return o.apply(this, a); });
  wrap('migrate', function (o, ...a) { const k = this.s.arm, r = o.apply(this, a); if (r) this.s.arm = k; return r; });
  wrap('step', function (o, dt, inp) {
    const r = o.call(this, dt, inp), a = ARM.stat(this), p = this.p, s = this.s; a.walk += Math.min(1, Math.hypot(p.x - (p.ax ?? p.x), p.z - (p.az ?? p.z))); p.ax = p.x; p.az = p.z; a.pack = Math.max(a.pack, p.stack.length);
    /* 一次只開一把，隔一陣子才開下一把 */
    /* 舊進度第一次進來，條件早就達到的一次給完，只說一句，不一把一把跳視窗 */
    if (!s.arm.old) { s.arm.old = 1; if (s.kills >= 30 && !a.at) { const L = ARM.list.filter(q => !s.own[q.w.id] && s.kills >= (q.min || 0) && (g => g[0] >= g[1])(ARM.prog(this, q.w))); if (L.length > 1) { for (const q of L) s.own[q.w.id] = 1; a.at = Math.max(1, s.time); this.ev('armOld', { n: L.length, L: L.map(q => q.w.name), w: L[0].w }); } } }
    this.armT = (this.armT || 0) - dt; if (this.armT <= 0) { this.armT = .7; /* 跟開放順序（PACE）輪流：剛開過別的就等一下，打獸王時也等 */ if (s.pc && s.time - (s.pc.l || 0) < 60 || this.b.info.boss && this.b.st === 'on') return r; if (s.kills >= 8 && s.time - a.at > 75 || !a.at && s.kills >= 8) for (const q of ARM.list) { const W = q.w; if (s.own[W.id] || s.kills < (q.min || 0)) continue; const g = ARM.prog(this, W); if (g[0] >= g[1]) { ARM.give(this, W.id); break; } } }
    return r;
  });
}

/* ================= 造型、畫面、介面、聲音 ================= */
if (typeof View !== 'undefined') {
  const bm = buildModels; buildModels = function (G) {
    const M = bm(G), wg = M.wgeo, wp = M.weapon, geo = (id, T, pk) => { const g = new Geo(), e = new Geo(); ARM.by[id].geo(g, e, T, pk || '--'); return [g, e]; };
    M.wgeo = (id, T, pk) => ARM.by[id] ? geo(id, T, pk) : wg(id, T, pk); M.weapon = (id, T, pk) => { if (!ARM.by[id]) return wp(id, T, pk); const k = 'wp_' + id + T + pk; if (!M[k]) { const [g, e] = geo(id, T, pk); M[k] = G.mesh(g); M[k + 'e'] = G.mesh(e, { cast: false }); } return [M[k], M[k + 'e']]; };
    /* 道具：第一次用到才做 */
    M.arm = (k, ...a) => { const n = 'ar_' + k + a.join('_'); if (!M[n]) { const g = new Geo(), f = ARM.geo[k]; f(g, ...a); M[n] = G.mesh(g, f.flat ? { cast: false } : undefined); } return M[n]; }; return M;
  };
  const V = View.prototype, wrap = (k, f) => { const o = V[k]; if (typeof o !== 'function') { console.warn('arms.js：找不到 View.' + k); return; } V[k] = function (...a) { return f.call(this, o, ...a); }; };
  /* 畫道具用的小幫手 */
  const kit = v => v.akit || (v.akit = {
    v, X: v.x, G: v.g, M: v.M, put(k, ...a) { return v.M.arm(k, ...a); }, d(k, c, gl) { v.g.draw(typeof k === 'string' ? v.M.arm(k) : k, v.x, c ? c[0] : 1, c ? c[1] : 1, c ? c[2] : 1, gl || 0); },
    line(a, b, w, c, gl = 1) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); if (L < .001) return; v.x.reset().move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2).ry(Math.atan2(dx, dz)).rx(-Math.asin(dy / L)).scale(w, w, L); v.g.draw(v.M.tracerW, v.x, c[0], c[1], c[2], gl); },
    ring(x, z, r, c, a = 1, w = .12) { v.g.dec(x, .045, z, r * 2, r * 2, 4, w, c[0], c[1], c[2], a, 0, .15); }, disc(x, z, r, c, a) { v.g.dec(x, .03, z, r * 2, r * 2, 0, 0, c[0], c[1], c[2], a, 0); },
  });
  ARM.kit = kit;
  wrap('drawPets', function (o, ...a) { const r = o.apply(this, a), S = this.sim, A = S.A, W = S.wep(); const F = this.arF; if (F && F.length) { const K = kit(this); this.arF = F.filter(f => { const k = (this.t - f.t) / .22; if (k > 1.5) return false; const e = Math.min(1, k); K.X.reset().move(f.x, lerp(8, 1.6, e * e), f.z + .8).ry(this.t * 3).scale(f.s * (k > 1 ? 1 - (k - 1) * 2 : 1)); K.d(K.put(...f.p), null, .1); if (k >= 1 && !f.b) { f.b = 1; ARM.star(this, f.x, 1.8, f.z + 1, 2, f.c); ARM.chips(this, f.x, 1.8, f.z + 1, 14, f.c, 8, .22, 14); ARM.puff(this, f.x, f.z + 1.2, 8, { s: .8 }); ARM.shake(this, .16); } return true; }); } if (S.U2 && ARM.ults[S.U2.id].draw) ARM.ults[S.U2.id].draw(kit(this), S.U2, S, S.p, this.t); if (A && W.arm && A.id === W.id && W.arm.draw) W.arm.draw(kit(this), A, S, S.p, this.t); return r; });
  wrap('render', function (o, ...a) {
    const S = this.sim, A = S.A, W = S.wep(); const Z = S.U2 && !W.arm ? ARM.ults[S.U2.id] : A && W.arm && A.id === W.id ? W.arm : null, zs = S.U2 && !W.arm ? S.U2 : A; if (!Z || !Z.pose || S.p.hand || S.fs.near) return o.apply(this, a); const own = Object.prototype.hasOwnProperty.call(this, 'peng'), p0 = this.peng, me = this;
    this.peng = function (x, y, z, r, q) { if (q && q.coat === true && !q.held && !q._arm) { q = { ...q, _arm: 1 }; const e = Z.pose(zs, q, S.p, me.t, S) || {}; return p0.call(me, x + (e.x || 0), y + (e.y || 0), z + (e.z || 0), e.rot ?? r, q); } return p0.call(me, x, y, z, r, q); }; try { return o.apply(this, a); } finally { if (own) this.peng = p0; else delete this.peng; }
  });
  wrap('on', function (o, e, d) { if (e !== 'arm') return o.call(this, e, d); const q = ARM.by[d.id] || ARM.ults && ARM.ults[d.id]; if (q && q.fx) q.fx(this, d, kit(this)); });
  /* 特效積木 */
  Object.assign(ARM, {
    /* 極光階專屬潛能：天上掉下大道具 */
    fall(v, id, x, z, c) { const q = ARM.by[id]; if (q && q.prop) (v.arF || (v.arF = [])).push({ x, z, c, p: q.prop, t: v.t, s: { ball: 1.3, lid: 4, hook: 3.4, fish: 2.8, whis: 6, sled: 1.5 }[q.prop[0]] || 2 }); },
    puff: (v, x, z, n, o = {}) => v.burst(x, o.y || .3, z, n, () => { const b = R() * 6.28, w = (o.v || 4) * (.5 + R() * .6); return { vx: Math.cos(b) * w, vy: .6 + R() * (o.u || 2), vz: Math.sin(b) * w, k: 10, s: (o.s || .6) * (.6 + R() * .7), c: o.c || [.96, .98, 1], a: .85, life: o.life || .55, grow: 1.4 }; }),
    chips: (v, x, y, z, n, c, w = 7, s = .24, k = 12) => v.burst(x, y, z, n, () => { const b = R() * 6.28, q = w * (.5 + R() * .7); return { vx: Math.cos(b) * q, vy: 2 + R() * w * .8, vz: Math.sin(b) * q * .7 + 1, k, s: s * (.6 + R() * .8), c: typeof c === 'function' ? c() : c, add: k === 14 ? .3 : 0, life: .55 + R() * .3, g: 13, rot: R() * 6, sp: 8 }; }),
    star: (v, x, y, z, s, c, life = .18) => v.part({ x, y, z, k: 14, s, grow: 6, life, c, add: .25, rot: R() * 6 }), meat: () => R() < .6 ? [1, .42, .42] : [1, .88, .8],
    ringAt: (v, x, z, c) => { v.ringT = { x, z, t: v.t, c }; }, shake: (v, n) => { v.cam.shake = Math.max(v.cam.shake, n); }, knock: (v, n) => { v.knock = Math.max(v.knock, n); },
  });
}
if (typeof Sound !== 'undefined') { const o = Sound.prototype.play; Sound.prototype.play = function (e, d) { if (e !== 'arm') return o.call(this, e, d); const q = ARM.by[d.id] || ARM.ults && ARM.ults[d.id]; if (q && q.snd && this.ok('a' + d.id + d.k, .05)) q.snd(this, d); }; }
/* ================= 道具造型 ================= */
{
  const C = hex, W = [1, 1, 1], wood = C(0xb0764a), woodD = C(0x8a5636), woodL = C(0xd29a63), snow = C(0xfafcff), snowB = C(0xd6e4ff), iron = C(0x5d6480), ironL = C(0x8b94b4), gold = C(0xffc94d), red = C(0xe2574c), cream = C(0xfff3dc), dark = C(0x2a2740), ice = C(0x9fe6ff), coral = C(0xff6b57);
  /* 每階的主色和光色，跟舊武器同一套 */
  const MT = [null, 0x9cc8ff, 0xffd166, 0xff9a62, 0xc9a2ff, 0x9affdc].map(c => c && C(c)), GW = [W, ...TC0], PK = { a: C(0xff6b4a), b: C(0x4fd8ff) };
  const gem = (e, x, y, z, r, c) => e.at(x, y, z, q => q.lathe([[0, r * 1.3], [r, 0], [0, -r * 1.3]], c, 6));
  ARM.pal = { MT, GW, PK, gem };
  const eyes = (g, y, z, w, s = 1, wh = true) => { for (const e of [-1, 1]) { if (wh) g.at(e * w, y, z, q => q.ball(.1 * s, .12 * s, .05 * s, W, 9)); g.at(e * w * .96, y - .01 * s, z + .04 * s, q => q.ball(.05 * s, .065 * s, .035 * s, dark, 7)); } };
  const Gm = ARM.geo = {
    /* 雪球：半徑 1，表面坑坑疤疤。T 越高冰塊越多 */
    ball(g, T = 0) {
      const r = seeded(7), B = []; for (let i = 0; i < 16; i++) { const a = r() * 6.28, b = Math.acos(1 - 2 * r()); B.push([Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b), .75 + r() * .2, r() < .55 ? .07 : -.06]); } const Rr = (x, y, z) => { let k = 1; for (const q of B) { const d = x * q[0] + y * q[1] + z * q[2]; if (d > q[3]) k += q[4] * (d - q[3]) / (1 - q[3]); } return k; }, tint = T ? mixC(C(0xa9c4f5), GW[T], .45) : C(0xa9c4f5);
      g.grid(20, 12, (u, v) => { const a = u * 6.28318, b = v * 3.14159, s = Math.sin(b), x = Math.sin(a) * s, y = Math.cos(b), z = Math.cos(a) * s, k = Rr(x, y, z); return [x * k, y * k, z * k, x, y, z]; }, (u, v, q) => { const k = Math.hypot(q[0], q[1], q[2]); return mixC(snow, tint, Math.max(0, Math.min(1, (1.02 - k) * 9 + (Math.sin(u * 37) * Math.sin(v * 23) > .55 ? .4 : 0)))); });
      for (let i = 0; i < 6 + T * 2; i++) { const q = B[i % 16], k = i > 15 ? -1 : 1; g.at(q[0] * k, q[1] * k, q[2] * k, z => z.box(.13, .13, .13, T > 1 && i % 2 ? GW[T] : ice, .03)); }
    },
    mitt(g, T = 0) { const c = T ? mixC(coral, MT[T], .55) : coral; for (const s of [-1, 1]) { g.at(s * .16, .04, 0, q => q.ball(.14, .17, .12, c, 9)); g.at(s * .28, .1, .02, q => q.ball(.05, .08, .05, c, 6)); g.at(s * .16, -.14, 0, q => q.torus(.11, .05, T > 1 ? gold : cream, 10, 5)); } },
    lid(g, T = 0) { const a = T ? mixC(C(0xffc14d), MT[T], .7) : C(0xffc14d), b = mixC(a, W, .35); g.lathe([[0, .16], [.18, .15], [.42, .07], [.5, .0], [.52, -.03], [.47, -.05], [.4, .0], [0, .08]], [b, a, b, gold, gold, ironL, iron], 18); g.at(0, .15, 0, q => q.cyl(.05, .07, .07, woodD, 8, .01)); g.at(0, .25, 0, q => q.ball(.09, .07, .09, red, 9)); for (let i = 0; i < 4; i++) { const n = i * 1.5708 + .4; g.at(Math.sin(n) * .33, .1, Math.cos(n) * .33, q => q.ball(.045, .025, .045, W, 6)); } if (T > 2) for (let i = 0; i < 8; i++) g.tf(x => x.ry(i * .785), q => q.at(0, -.02, .55, v => v.tf(k => k.rx(1.5708), u => u.cone(.05, .14, GW[T], 5)))); },
    hook(g, T = 0) { const c = T ? MT[T] : ironL; g.tube([[0, .5, 0, .035], [0, .1, 0, .045], [.02, -.12, 0, .05], [.16, -.24, 0, .05], [.3, -.14, 0, .04], [.33, .02, 0, .008]], c, 7); if (T > 2) g.tube([[0, .1, 0, .04], [-.02, -.12, 0, .045], [-.16, -.24, 0, .045], [-.3, -.14, 0, .035], [-.33, .02, 0, .008]], c, 7); g.at(0, .56, 0, q => q.tf(x => x.rx(1.5708), v => v.torus(.07, .025, gold, 9, 5))); g.at(0, .22, 0, q => q.box(.13, .12, .13, red, .03)); },
    fish(g, th = 0, T = 0) {
      const t0 = T ? MT[T] : null, b = th ? mixC(C(0x5aa9c9), t0 || C(0x5aa9c9), .35) : mixC(C(0x8fd3f2), t0 || C(0x8fd3f2), .45), bl = th ? C(0xf3e6d6) : C(0xe9fbff), f = th ? C(0xf08a5d) : T > 1 ? gold : C(0x5cbfe8);
      g.tube([[0, -.02, 0, .07], [0, .16, 0, .09], [th ? .03 : 0, .45, 0, .21], [th ? .1 : 0, .8, 0, .27], [th ? .22 : 0, 1.12, 0, .23], [th ? .34 : 0, 1.36, 0, .13], [th ? .4 : 0, 1.45, 0, .03]], (u, v) => u > .35 && u < .65 ? bl : u > .28 && u < .72 ? mixC(b, bl, .5) : b, 12);
      for (const s of [-1, 1]) g.at(0, -.08, 0, q => q.tf(x => x.rz(s * .75 + 3.14159), v => v.slab([[-.06, 0], [.06, 0], [.12, .28], [-.02, .22]], .05, f))); g.at(th ? -.13 : -.24, .8, 0, q => q.tf(x => x.rz(1.2), v => v.slab([[-.16, -.02], [.16, -.02], [.1, .15], [-.04, .2]], .05, f))); const X0 = th ? .27 : .04; for (const s of [-1, 1]) { g.at(X0, 1.14, s * .19, q => q.ball(.08, .08, .05, W, 8)); g.at(X0 + .01, 1.15, s * .235, q => q.ball(.045, .045, .025, dark, 6)); g.at(th ? .12 : 0, .84, s * .25, q => q.tf(x => x.rx(s * .5).rz(-.5), v => v.slab([[-.05, 0], [.07, 0], [.02, -.2]], .03, f))); }
      if (!th) { for (const [x, y, z, s] of [[.16, .62, .1, .26], [-.14, .98, .12, .22], [.12, 1.24, -.06, .2], [-.1, .5, -.14, .2]].slice(0, T > 2 ? 4 : 3)) g.at(x, y, z, q => q.tf(k => k.ry(x * 9).rz(y), v => v.box(s, s * .9, s, ice, .04))); if (T > 2) for (const [x, y, r] of [[.2, .75, -1.1], [-.2, .62, 1.1], [.18, 1.05, -.9]]) g.at(x, y, 0, q => q.tf(k => k.rz(r), v => v.cone(.07, .3, GW[T], 5))); }
    },
    rodB(g, T = 0) { const c = T ? mixC(wood, MT[T], .6) : wood; g.at(0, -.12, 0, q => q.cyl(.055, .065, .42, C(0x3f8f86), 8)); for (const y of [-.08, .06, .2]) g.at(0, y, 0, q => q.cyl(.068, .068, .035, gold, 8, .005)); g.tube([[0, .28, 0, .045], [0, .75, .02, .036], [0, 1.2, .1, .026], [0, 1.6, .26, .017], [0, 1.85, .46, .01]], c, 6); g.at(.1, .22, .06, q => { q.tf(x => x.rz(1.5708), z => z.cyl(.12 + T * .01, .12 + T * .01, .12, T > 1 ? gold : red, 12, .02)); q.at(-.13, 0, 0, z => z.tf(x => x.rz(1.5708), v => v.cyl(.035, .035, .09, gold, 7, .005))); q.at(-.19, .07, 0, z => z.ball(.04, .04, .04, cream, 6)); }); for (const [y, z] of [[.8, .06], [1.25, .16], [1.6, .3]]) g.at(0, y, z, q => q.tf(x => x.rx(.4), v => v.torus(.04, .012, gold, 8, 4))); },
    bigS(g) { for (const r of [0, 1.5708]) g.tf(x => x.rz(r), q => q.box(.5, .05, .05, W, .01)); },
  };
  Gm.bigS.flat = 1; ARM.eyes = eyes;
}
/* ================= 1 滾雪球 =================
   推著走就變大，碰到巨獸整顆爆開；小怪和樹直接輾過去。A.q 是累積的份數，A.r 是半徑。 */
ARM.add({
  W: { id: 'ball', name: '滾雪球', dmg: 1.62, mine: 1.24, reach: 3.2, ice: 1.25, need: 5, every: 3, sup: 1.45, drop: 4, stag: .7, rage: '雪崩', tr: [2.6, 3, 3, 3, 1.1], best: '越滾越大，小怪和樹直接輾過去', weak: '剛開始滾的時候很弱，站著不會變大', note: '推著走會變大，撞上巨獸整顆爆開', how: '親手砍倒 60 棵樹' },
  uq: { n: '天降雪球', every: 4, k: .27, t: '每 4 下，天上掉下一顆大雪球' }, pot: 'quake', prop: ['ball', 0],
  role: 'mob', stat: [2, 2, 4, 5], hs: 1.5, col: [.8, .9, 1], up: ['滾球術', 160], need: 60, min: 29, unit: '棵', get: (S, a) => a.tree,
  tiers: ['雪球帶藍光，拖出雪痕', '雪球帶金邊，爆開噴火星', '第三顆爆開時長出一圈冰柱', '第三顆引下落雷', '極光雪球，爆開一圈光'],
  MAX: 5.2, rad: q => .34 + 1.42 * Math.pow(clamp(q / 5.2, 0, 1), .62),
  init: () => ({ q: 0, r: .34, a: null, x: 0, z: 0, roll: 0, boom: 0, big: 0, hit: {}, tt: 0 }),
  geo(g, e, T, p) { const P = ARM.pal; ARM.geo.mitt(g, T); g.at(0, .36, .02, q => q.ball(.25, .25, .25, hex(0xfafcff), 12)); g.at(.1, .45, .2, q => q.ball(.05, .05, .03, hex(0xd6e4ff), 6)); if (T > 1) for (const s of [-1, 1]) g.at(s * .2, .3, .1, q => q.box(.09, .09, .09, P.GW[T], .02)); if (T > 3) P.gem(e, 0, .68, 0, .08, P.GW[T]); if (p[0] !== '-') e.at(0, .36, .02, q => q.tf(k => k.rx(.5), v => v.torus(.27, .022, P.PK[p[0]], 16, 4))); if (p[1] !== '-') for (const s of [-1, 1]) P.gem(e, s * .16, -.24, 0, .06, P.PK[p[1]]); },
  step(S, p, A, dt, c) {
    const D = this, W = c.W; A.boom = Math.max(0, A.boom - dt); for (const k in A.hit) if ((A.hit[k] -= dt) <= 0) delete A.hit[k]; if (A.a === null) A.a = p.rot; if (!c.on) { A.q = Math.max(0, A.q - dt * 6); A.big = 0; A.r = D.rad(A.q); return; }
    A.big = clamp(A.big + (c.rage ? dt * 2.5 : -dt * 3), 0, 1); if (c.mv) A.a = angLerp(A.a, Math.atan2(c.dx, c.dz), Math.min(1, dt * (c.rage ? 6 : 9)));
    if (c.mv && A.boom <= 0) A.q = Math.min(D.MAX * (c.rage ? 1.6 : 1), A.q + c.rate * dt); else if (!c.rage && !c.mv) { /* 站著不動：捏小雪球丟出去，比推著滾弱很多 */ if (A.q > 1.3) A.q = Math.max(1.3, A.q - dt * .5); else A.q = Math.min(1.3, A.q + c.rate * dt * .5); A.idle = (A.idle || 0) + dt; if (A.idle > .8 && A.q >= 1.1) { const f = ARM.near(S, p.x, p.z, W.reach + .8)[0]; if (f) { const h = f.at(p.x, p.z), q = Math.min(A.q, 1.3); A.toss = { a: [A.x, A.r + .3, A.z], b: h, t: 0, r: A.r }; A.q = 0; A.boom = .18; p.rot = A.a = Math.atan2(h[0] - p.x, h[2] - p.z); ARM.pay(S, f, q, { k: .8, soft: 1, free: 1 }); ARM.say(S, W, 'mob', { x: h[0], z: h[2] + .3, r: .4 }); } } } if (c.mv) A.idle = 0; if (A.toss && (A.toss.t += dt / .18) >= 1) A.toss = null;
    A.r = D.rad(A.q) * (1 - A.big) + 2.5 * A.big; const d = A.r + .5; A.x = p.x + Math.sin(A.a) * d; A.z = p.z + Math.cos(A.a) * d; A.roll += c.v * dt / Math.max(.4, A.r); if (A.boom > 0) return;
    /* 輾小怪和樹：碰到就算，同一隻半秒算一次 */
    for (const f of ARM.foes(S)) { const g = f.gap(A.x, A.z) - A.r; if (g > (f.beast ? .12 : .6) || A.hit[f.key]) continue; if (!f.beast) { const k = c.rate * (.34 + .52 * clamp(A.q / D.MAX, 0, 1)); if (A.q < .4) continue; A.hit[f.key] = .45; ARM.pay(S, f, k, { x: A.x, z: A.z, free: 1, soft: 1 }); const a = Math.atan2(f.x - p.x, f.z - p.z); f.push(Math.sin(a) * 7, Math.cos(a) * 7); A.mob = (A.mob || 0) + 1; if (A.mob % 6 === 0) S.charge(W); ARM.say(S, W, 'mob', { x: f.x, z: f.z, r: A.r }); if (!c.rage) A.q = Math.max(0, A.q - .08); continue; }
      if (c.rage) { if (A.q < .55) continue; const q = A.q; A.q = 0; A.hit.b = .3; ARM.pay(S, f, q, { x: A.x, z: A.z, free: 1 }); ARM.say(S, W, 'grind', { x: A.x, z: A.z, r: A.r }); continue; }
      if (A.q < .85) continue; const q = A.q, full = clamp(q / D.MAX, 0, 1), sup = ARM.pay(S, f, q, { x: A.x, z: A.z, k: .7 + .4 * full, ice: 1 + .3 * full }); ARM.say(S, W, 'boom', { x: A.x, z: A.z, r: A.r, sup, full }); A.q = 0; A.boom = .22; A.hit.b = .3; }
    A.tt -= dt; if (A.tt <= 0 && A.q > .3) { const n = ARM.trees(S, A.x, A.z, A.r + .45, 1 + Math.floor(A.r * 2.2), 6); if (n) { A.tt = .3; A.q = Math.max(.35, A.q - .12 * n); ARM.say(S, W, 'tree', { x: A.x, z: A.z, r: A.r }); if ((A.trn = (A.trn || 0) + 1) % 4 === 0) S.charge(W); } }
  },
  draw(K, A, S, p, t) { const { X, G } = K, T = S.wtier('ball'), c = TCOL.ball[T]; if (!A.on) return; if (A.toss) { const q = A.toss, k = q.t; X.reset().move(lerp(q.a[0], q.b[0], k), lerp(q.a[1], q.b[1], k) + Math.sin(k * 3.14) * .5, lerp(q.a[2], q.b[2], k)).rx(k * 9).scale(q.r); K.d(K.put('ball', T)); } if (A.boom > .05) return; X.reset().move(A.x, A.r * .97, A.z).ry(A.a).rx(A.roll).scale(A.r); K.d(K.put('ball', T), null, T > 4 ? .16 : 0); if (T && A.r > .7) K.ring(A.x, A.z, A.r * 1.05, c, .55, .1); if (R() < .5 && Math.hypot(p.vx, p.vz) > 1.5) K.v.part({ x: A.x + (R() - .5) * A.r * 1.5, y: .12, z: A.z + (R() - .5) * A.r, vx: (R() - .5) * 2, vy: .8 + R(), vz: (R() - .5) * 2, k: 10, s: .25 + A.r * .3, c: T > 1 && R() < .3 ? c : [.95, .97, 1], a: .8, life: .4, grow: 1.2 }); },
  pose(A, o, p, t) { if (!A.on) return; o.mesh = null; o.mesh2 = null; const k = clamp(A.r / 1.7, 0, 1), s = Math.sin(p.walk * 4) * .12; o.ar = [-1.45 + s, .05 + k * .3]; o.al = [-1.45 - s, .05 + k * .3]; o.lean = .1 + k * .24; if (A.boom > 0) { o.ar = o.al = [-2.6, .5]; o.lean = -.2; } return { rot: A.a }; },
  fx(v, d) {
    const c = d.c, sn = [.93, .96, 1], hot = d.tr ? c : [1, .75, .35], big = d.r || 1; if (d.k === 'mob') { ARM.puff(v, d.x, d.z, 5, { s: .5 }); ARM.chips(v, d.x, .8, d.z, 5, sn, 7, .2); ARM.star(v, d.x, 1, d.z, .9, hot); return; } if (d.k === 'tree') { ARM.puff(v, d.x, d.z, 4, { s: .5 }); return; }
    if (d.k === 'grind') { ARM.shake(v, .12); ARM.knock(v, .5); ARM.puff(v, d.x, d.z, 7, { s: .9, v: 6 }); ARM.chips(v, d.x, 2, d.z - 1.4, 8, () => R() < .5 ? sn : ARM.meat(), 8, .26); return; }
    ARM.shake(v, .14 + .22 * d.full); ARM.knock(v, .4 + d.full * .8); v.stop = .03 * d.full; ARM.ringAt(v, d.x, d.z, d.tr ? c : [.7, .88, 1]); ARM.puff(v, d.x, d.z, 6 + Math.round(12 * d.full), { s: .5 + big * .35, v: 4 + big * 2.4, y: .5 }); ARM.chips(v, d.x, big, d.z, 10 + Math.round(18 * d.full), () => R() < .7 ? sn : [.6, .85, 1], 6 + big * 4, .18 + big * .12); ARM.chips(v, d.x, 1.8, d.z - .6, 5 + Math.round(6 * d.full), ARM.meat, 7, .22); ARM.star(v, d.x, big, d.z, 1 + big * .8, hot); if (d.tr > 1) ARM.chips(v, d.x, big, d.z, 6 + d.tr * 2, c, 9, .22, 14);
    if (d.sup) { v.text(d.x, 3.4, d.z, '大爆開！', '#9fe0ff', 30); if (d.tr > 2) for (let i = 0; i < 8; i++) { const a = i * .785; v.crk.push({ x: d.x + Math.sin(a) * 2.1, z: d.z + Math.cos(a) * 1.7, t: -i * .015, c, s: .7 + d.tr * .05, r: i }); } if (d.tr > 3) v.bolt(d.x, d.z - .3, c, d.tr > 4 ? 3 : 1); }
  },
  snd(s, d) { const b = d.r || 1; if (d.k === 'boom') { s.tone(150 - b * 40, 34, .3 + b * .1, .8, 'sine'); s.noise(900, 120, .28, .7, .6, 'lowpass'); s.noise(4200, 1400, .22, .28, .8, 'bandpass', .03); if (d.sup) s.tone(60, 24, .5, .8, 'triangle', .04); } else if (d.k === 'mob') { s.noise(1400, 300, .1, .4, .8); s.tone(260, 120, .09, .3, 'triangle'); } else if (d.k === 'grind') { s.noise(500, 90, .2, .5, .6, 'lowpass'); s.tone(90, 40, .16, .5); } else s.noise(800, 200, .12, .3, .7); },
});

/* ================= 2 鍋蓋飛盤 =================
   自己丟、會在小怪之間彈，飛回來時地上有圈，跑進圈裡接住就多一個（最多 5 個），漏接少一個。 */
ARM.add({
  W: { id: 'lid', name: '鍋蓋飛盤', dmg: 1.12, mine: .92, reach: 7.2, ice: .95, need: 16, every: 6, sup: 1.8, drop: 3, stag: .3, rage: '滿天鍋蓋', tr: [5, 5, 1, 2, 1], best: '怪越多彈越多下，接住就多一個', weak: '漏接一個就少一個', note: '飛回來的圈圈要去接，最多同時五個', how: '打倒 40 隻巨獸' },
  uq: { n: '巨鍋罩頂', every: 8, k: .53, t: '每 8 下，天上罩下一個大鍋蓋' }, pot: 'chase', prop: ['lid', 2],
  role: 'mob', stat: [4, 4, 2, 3], hs: 1.5, col: [1, .85, .45], up: ['飛盤手', 240], need: 40, min: 10, unit: '隻', get: S => S.s.kills, wild(W, q) { W.how = '打倒 40 隻野區小怪'; q.get = S => S.s.wl && S.s.wl.k || 0; },
  tiers: ['鍋蓋帶藍光，拖出光尾', '鍋蓋變金，打中爆火星', '第六下切出十字光', '第六下引下落雷', '極光鍋蓋，一路留下光痕'],
  F: [0, .72, .88, 1, 1.1, 1.18], init: () => ({ n: 1, hand: 1, L: [], cd: 0, turn: R() * 6, pop: 0, combo: 0, orb: 0, tk: 0, hand0: 1 }),
  geo(g, e, T, p) { const P = ARM.pal; g.at(0, .42, 0, q => q.tf(k => k.rx(1.5708), v => ARM.geo.lid(v, T))); if (T > 3) P.gem(e, 0, .42, .36, .08, P.GW[T]); if (p[0] !== '-') e.at(0, .42, .02, q => q.tf(k => k.rx(1.5708), v => v.torus(.55, .02, P.PK[p[0]], 20, 4))); if (p[1] !== '-') P.gem(e, 0, -.12, 0, .07, P.PK[p[1]]); },
  /* 落點接著上一個落點往前排，跑一條線就能一路接下去 */
  spot(S, p, A) { const fs = ARM.foes(S), pr = A.L.filter(l => l.to && l.st === 1 && l.t < 1).pop(), o = pr ? { x: pr.to[0], z: pr.to[1] } : p; for (let i = 0; i < 9; i++) { A.turn += (R() - .5) * .9 + (i ? 1.1 : 0); const d = pr ? 1 + R() * .5 : 1.4 + R() * .9, x = o.x + Math.sin(A.turn) * d, z = o.z + Math.cos(A.turn) * d; if (Math.hypot(x - p.x, z - p.z) > 3.6) { A.turn = Math.atan2(p.x - o.x, p.z - o.z); continue; } if (ARM.hot(S, x, z, .5) || !ARM.ok(S, x, z)) continue; if (fs.length && i < 7 && !fs.some(f => f.gap(x, z) < (A.dm ? 2.4 : 5.5))) { A.turn = Math.atan2(fs[0].x - o.x, fs[0].z - o.z); continue; } if (S.b.st === 'on') { const B = MAP.beast; if (Math.hypot((x - B[0]) / (2.5 * S.b.size + .9), (z - B[1]) / (3 * S.b.size + .9)) < 1) continue; } return [x, z]; } return [p.x, p.z]; },
  /* 一個鍋蓋：先飛去打，再彈幾下，最後飛回圈圈 */
  aim(S, p, A, used, from) { const L = ARM.near(S, from.x, from.z, from === p ? this.w.reach + .6 : 5.5).filter(f => !used.includes(f.key)); return L[0] || null; },
  step(S, p, A, dt, c) {
    const D = this, W = c.W, pc = c.pace; A.cd -= dt * pc; A.pop = Math.max(0, A.pop - dt * 4); A.q = Math.min(3, (A.q || 0) + c.rate * dt); if (!c.on) { A.L = []; A.hand = A.n; A.orb = 0; return; } A.orb = clamp(A.orb + (c.rage ? dt * 3 : -dt * 3), 0, 1);
    if (c.rage) { A.L = []; A.hand = 0; A.tk += c.rate * dt; A.tk = Math.min(A.tk, 2.5); if (A.tk > .42) { const L = ARM.near(S, p.x, p.z, 4.6); if (L.length) { const q = A.tk; A.tk = 0; L.slice(0, 6).forEach((f, i) => { ARM.pay(S, f, q * (i ? .75 : 1), { free: 1 }); const h = f.at(p.x, p.z); ARM.say(S, W, 'hit', { x: h[0], y: h[1], z: h[2], big: f.beast }); }); } } return; }
    if (!A.L.length && A.hand < A.n) A.hand = A.n;
    if (A.hand > 0 && A.cd <= 0) { let f = D.aim(S, p, A, [], p), tr = f ? null : ARM.tree(S, p.x, p.z, 5); if (f || tr) { A.cd = .34; A.hand--; A.L.push({ st: 0, t: 0, x: p.x, y: 1.3, z: p.z, f, tr, used: [], b: 0, s: R() * 6, born: 0 }); p.swing = 1; p.rot = Math.atan2((f || tr).x - p.x, (f || tr).z - p.z); ARM.say(S, W, 'throw', { x: p.x, z: p.z }); } }
    for (const l of A.L) {
      l.s += dt * 16; l.born += dt; if (l.st === 0) { const h = l.f ? l.f.at(l.x, l.z, 1.7) : [l.tr.x, 1.3, l.tr.z], dx = h[0] - l.x, dy = h[1] - l.y, dz = h[2] - l.z, d = Math.hypot(dx, dy, dz), v = 15 * pc * dt; if (d > v + .15) { l.x += dx / d * v; l.y += dy / d * v; l.z += dz / d * v; continue; }
        l.x = h[0]; l.y = h[1]; l.z = h[2]; if (l.tr) ARM.trees(S, l.tr.x, l.tr.z, 1.2, 2 + A.n, 2); else { if (!l.b) { l.q = A.q * D.F[A.n]; A.q = 0; } const sup = ARM.pay(S, l.f, l.q * (l.b ? .85 : 1), { x: l.x, z: l.z, free: l.b > 0 }); l.f.push(dx / (d || 1) * 3, dz / (d || 1) * 3); ARM.say(S, W, 'hit', { x: l.x, y: l.y, z: l.z, big: l.f.beast, sup }); }
        l.used.push(l.f ? l.f.key : 'tree'); l.b++; const g = l.b < 5 && l.f ? D.aim(S, p, A, l.used, l) : null; if (g && !g.beast) { l.f = g; continue; } l.st = 1; l.t = 0; l.a = [l.x, l.y, l.z]; l.T = .95 / Math.pow(pc, .35); l.to = D.spot(S, p, A); }
      else if (l.st === 1) { l.t += dt / l.T; const k = Math.min(1, l.t); l.x = lerp(l.a[0], l.to[0], k); l.z = lerp(l.a[2], l.to[1], k); l.y = lerp(l.a[1], .9, k) + Math.sin(k * 3.1416) * 2; const d = Math.hypot(p.x - l.to[0], p.z - l.to[1]); if (k > .7 && d < 1.3) { l.st = 3; A.hand++; A.combo++; A.pop = 1; const up = A.n < 5; A.n = Math.min(5, A.n + 1); if (up) A.hand++; ARM.say(S, W, 'catch', { x: p.x, z: p.z, n: A.n, up, n5: A.combo % 5 === 0 }); if (A.n > 4 && A.combo % 5 === 0) S.charge(W); } else if (k >= 1) { l.st = 2; l.t = 0; A.combo = 0; A.n = Math.max(1, A.n - 1); ARM.say(S, W, 'miss', { x: l.x, z: l.z, n: A.n }); } }
      else { l.t += dt; l.y = .1 + Math.abs(Math.sin(l.t * 12)) * .3 * Math.max(0, 1 - l.t * 1.4); if (l.t > .75) { l.st = 3; } }
    }
    A.L = A.L.filter(l => l.st < 3); const all = A.hand + A.L.length; if (all > A.n) A.hand = Math.max(0, A.n - A.L.length); else if (all < A.n && !A.L.some(l => l.st === 2)) A.hand = A.n - A.L.length;
  },
  draw(K, A, S, p, t) {
    const { X } = K, T = S.wtier('lid'), c = TCOL.lid[T], m = K.put('lid', T); if (!A.on) return; if (A.orb > .02) { for (let i = 0; i < 8; i++) { const a = t * 6.5 + i * .785, r = 2.9 * A.orb; X.reset().move(p.x + Math.sin(a) * r, 1.05 + Math.sin(t * 5 + i) * .2, p.z + Math.cos(a) * r).ry(t * 16 + i).rx(.18).scale(1.35); K.d(m, null, T > 2 ? .18 : 0); } K.ring(p.x, p.z, 2.9 * A.orb, c, .55, .05); }
    for (const l of A.L) { X.reset().move(l.x, l.y, l.z).rx(.22).ry(l.s).scale(1.3); K.d(m, null, T > 2 ? .15 : 0); if (l.st === 0 || l.st === 1 && l.t < .8) { const q = l.pv || [l.x, l.y, l.z]; K.line(q, [l.x, l.y, l.z], 2.6, c); if (T > 0) K.line(q, [l.x, l.y, l.z], 1.1, [1, 1, 1]); } l.pv = [lerp((l.pv || [l.x])[0], l.x, .45), lerp((l.pv || [0, l.y])[1], l.y, .45), lerp((l.pv || [0, 0, l.z])[2], l.z, .45)];
      if (l.st === 1) { const k = l.t, near = Math.hypot(p.x - l.to[0], p.z - l.to[1]) < 1.3, first = !A.L.some(o => o !== l && o.st === 1 && o.t > k), col = near ? [.35, 1, .6] : [1, .78, .2]; K.ring(l.to[0], l.to[1], first ? 1.15 : .8, col, first ? .95 : .5, first ? .16 : .1); if (first) { K.disc(l.to[0], l.to[1], 1.15, col, .3 + .25 * k); K.ring(l.to[0], l.to[1], 1.15 + (1 - k) * 1.4, col, .6, .07); } } }
  },
  pose(A, o, p) { if (!A.on) return; if (A.orb > .1) { o.mesh = null; o.ar = o.al = [-2.7, .6]; return; } if (!A.hand) { o.mesh = null; o.ar = p.swing > .3 ? [-1.5, -.6] : [-1.9, .5]; o.al = [-1.9, .5]; } else { o.tilt = .2; o.ar = [-1.55, .55]; } if (A.pop > 0) { o.ar = [-2.9, .2]; o.sq = -.08 * A.pop; } },
  fx(v, d) {
    const c = d.c, hot = d.tr ? c : [1, .8, .3]; if (d.k === 'throw') { ARM.puff(v, d.x, d.z, 2, { s: .35 }); return; }
    if (d.k === 'catch') { if (d.up || d.n5) v.text(d.x, 3.1, d.z, d.up ? '接住！' + d.n + ' 個' : '接住！', '#8df0c4', d.up ? 28 : 22, .7); v.burst(d.x, 1.4, d.z, 9, i => ({ vx: Math.cos(i * .7) * 3, vy: 2.4, vz: Math.sin(i * .7) * 3, k: 14, s: .2, c: [.5, 1, .7], add: .3, life: .45, g: 6 })); return; }
    if (d.k === 'miss') { v.text(d.x, 1.8, d.z, d.n > 1 ? '漏接，剩 ' + d.n + ' 個' : '漏接', '#ffd1c4', 19, .7); ARM.puff(v, d.x, d.z, 5, { s: .4 }); return; }
    ARM.star(v, d.x, d.y, d.z + .3, d.sup ? 1.7 : 1, hot); ARM.chips(v, d.x, d.y, d.z + .3, d.big ? 5 : 3, ARM.meat, 6, .17); if (d.tr > 1) ARM.chips(v, d.x, d.y, d.z + .3, 3 + d.tr, c, 7, .17, 14); ARM.shake(v, .04); ARM.knock(v, .2); if (d.sup) { ARM.shake(v, .12); for (const s of [.8, -.8]) v.cut.push({ x: d.x, y: d.y + .3, z: d.z + 1, a: s, r: 1.3 + d.tr * .1, c, t: 0 }); if (d.tr > 3) v.bolt(d.x, d.z + .5, c, d.tr > 4 ? 3 : 1); }
  },
  snd(s, d) { if (d.k === 'hit') { s.tone(1250, 900, .16, .16, 'triangle'); s.tone(2480, 2300, .1, .07, 'sine'); s.noise(2600, 800, .05, .3, .9); if (d.sup) s.tone(160, 50, .24, .6); } else if (d.k === 'throw') s.noise(900, 3600, .12, .22, 1.6); else if (d.k === 'catch') [880, 1175, 1568].slice(0, d.up ? 3 : 2).forEach((f, i) => s.tone(f, f, .09, .16, 'triangle', i * .045)); else { s.tone(520, 200, .16, .2, 'square'); s.tone(900, 860, .2, .06, 'triangle', .08); } },
});

/* ================= 3 大釣竿 =================
   靠近會自動甩鉤，鉤住以後往外跑，線繃滿就扯下一大塊肉。站著不動只會小力拉。 */
ARM.add({
  W: { id: 'rod', name: '大釣竿', dmg: 1.72, mine: 1.18, reach: 5.2, ice: 1, need: 6, every: 3, sup: 1.45, drop: 5, stag: .8, rage: '大魚上鉤', tr: [5, 5, 1, 4, 1], best: '單下最痛，掉肉最多，打王很兇', weak: '一次只能鉤一隻，要一直往外跑', note: '鉤住以後往外跑，線繃滿就扯下大塊肉', how: '釣到 30 條魚' },
  uq: { n: '龍宮釣鉤', every: 3, k: .2, t: '每 3 下，天上垂下大魚鉤再扯一塊' }, pot: 'chase', prop: ['hook', 3],
  role: 'boss', stat: [1, 4, 3, 2], hs: 1.5, col: [.75, .95, .9], up: ['釣竿功', 380], need: 30, min: 18, unit: '條', get: S => Array.isArray(S.s.fish) ? S.s.fish.reduce((a, q) => a + (q && +q[0] || 0), 0) : 0,
  tiers: ['釣線變藍，扯下來帶水花', '魚鉤變金，扯下來爆火星', '變成雙頭鉤，第三下多扯一塊', '第三下引下落雷', '極光釣竿，釣線發光'],
  PULL: 3.1, init: () => ({ st: 0, t: 0, q: 0, ten: 0, k: null, hx: 0, hy: 0, hz: 0, lift: 0, up: 0, sl: 0, jerk: 0, big: [] }),
  geo(g, e, T, p) { const P = ARM.pal; ARM.geo.rodB(g, T); if (T > 2) for (const y of [.6, 1]) e.at(0, y, .03, q => q.torus(.055, .016, P.GW[T], 10, 4)); if (T > 3) P.gem(e, 0, -.2, 0, .08, P.GW[T]); if (p[0] !== '-') e.at(.17, .22, .06, q => q.tf(k => k.rz(1.5708), v => v.torus(.13, .02, P.PK[p[0]], 12, 4))); if (p[1] !== '-') P.gem(e, 0, .4, .06, .05, P.PK[p[1]]); },
  tip(p) { const a = p.rot; return [p.x + Math.sin(a) * 1.25 + Math.cos(a) * .35, 3, p.z + Math.cos(a) * 1.25 - Math.sin(a) * .35]; },
  step(S, p, A, dt, c) {
    const D = this, W = c.W, b = S.b; A.t += dt; A.jerk = Math.max(0, A.jerk - dt * 3.2); for (const m of A.big) m.t += dt; A.big = A.big.filter(m => m.t < .6); const rage = c.rage && b.st === 'on' && ARM.foes(S).some(f => f.beast && f.gap(p.x, p.z) < 11);
    if (!c.on) { A.st = 0; A.ten = 0; A.q = 0; A.lift = 0; return; } A.q = Math.min(7, A.q + c.rate * dt * (A.st || rage ? 1 : .55));
    /* 大招：整隻釣起來再摔下去 */
    if (rage) { A.st = 0; A.sl += dt * 1; const T = 1.15, k = A.sl / T % 1; if (!A.dm) b.cd = Math.max(b.cd, .9); A.lift = k < .55 ? Math.sin(k / .55 * 1.5708) : k < .72 ? 1 - Math.pow((k - .55) / .17, 2) : 0; const n = Math.floor((A.sl + T * .28) / T); if (n > A.up) { A.up = n; const f = ARM.foes(S).find(q => q.beast), h = f.at(p.x, p.z), q = A.q; A.q = 0; ARM.pay(S, f, q, { free: 1, ice: 1.6 }); ARM.say(S, W, 'slam', { x: f.x, z: f.z, hx: h[0], hz: h[2] }); } A.ten = 1; const f = ARM.foes(S).find(q => q.beast); if (f) { const h = f.at(p.x, p.z); A.hx = h[0]; A.hy = h[1] + A.lift * 3; A.hz = h[2]; p.rot = Math.atan2(h[0] - p.x, h[2] - p.z); } return; }
    A.lift = Math.max(0, A.lift - dt * 5); A.sl = 0; A.up = 0;
    if (A.st === 0) { A.ten = 0; if (A.t < .16 / c.pace) return; const f = ARM.near(S, p.x, p.z, W.reach)[0], tr = f ? null : ARM.tree(S, p.x, p.z, 5); if (!f && !tr) return; A.st = 1; A.t = 0; A.k = f ? f.key : null; A.tr = tr; const h = f ? f.at(p.x, p.z) : [tr.x, 1.5, tr.z]; [A.hx, A.hy, A.hz] = h; A.from = D.tip(p); p.rot = Math.atan2(h[0] - p.x, h[2] - p.z); p.swing = 1; ARM.say(S, W, 'cast', { x: p.x, z: p.z }); return; }
    const f = A.k ? ARM.foes(S).find(q => q.key === A.k) : null; if (A.k ? !f : !(A.tr && A.tr.st === 'up' && A.tr.hp > 0)) { A.st = 0; A.t = 0; return; }
    if (A.st === 1) { if (A.t > .17) { A.st = 2; A.t = 0; A.d0 = Math.hypot(p.x - A.hx, p.z - A.hz); A.ten = 0; ARM.say(S, W, 'hook', { x: A.hx, y: A.hy, z: A.hz }); } return; }
    if (f && !f.beast) { const h = f.at(p.x, p.z); [A.hx, A.hy, A.hz] = h; } const d = Math.hypot(p.x - A.hx, p.z - A.hz); A.d0 = Math.min(A.d0, d); const out = clamp((d - A.d0) / (f && f.small ? 1.6 : D.PULL), 0, 1); p.rot = angLerp(p.rot, Math.atan2(A.hx - p.x, A.hz - p.z), Math.min(1, dt * 16)); A.ten = lerp(A.ten, out, Math.min(1, dt * 14)); if (d > 13) { A.st = 0; A.t = 0; return; }
    const rip = out >= .97, tug = !c.mv && A.t > 1.5 / c.pace; if (!rip && !tug) return; const q = A.q, sup = f ? ARM.pay(S, f, q, { k: rip ? 1.12 : .55, free: !rip, soft: !rip }) : 0; if (A.tr) { ARM.trees(S, A.tr.x, A.tr.z, .9, rip ? 7 : 3, 2); if (rip) S.charge(W); } A.q = 0; A.st = 0; A.t = -.14; A.jerk = rip ? 1 : .4; if (f) f.push((p.x - f.x) * (rip ? 2.6 : 1.2), (p.z - f.z) * (rip ? 2.6 : 1.2)); /* 小怪被扯過來的路上，會撞翻旁邊的 */ if (rip && f && f.small) { const ux = p.x - f.x, uz = p.z - f.z, l = Math.hypot(ux, uz) || 1; ARM.foes(S).filter(o => { if (!o.small || o.key === f.key) return false; const a = ((o.x - f.x) * ux + (o.z - f.z) * uz) / l; return a > -1.4 && a < l + .5 && Math.abs((o.x - f.x) * uz - (o.z - f.z) * ux) / l < 1.5; }).slice(0, 5).forEach(o => { ARM.pay(S, o, q * .6, { free: 1, soft: 1 }); o.push(ux / l * 7, uz / l * 7); }); } if (rip && f) A.big.push({ a: [A.hx, A.hy, A.hz], b: [p.x - Math.sin(p.rot) * .4, p.z - Math.cos(p.rot) * .4], t: 0, s: sup ? 2.6 : 1.9 }); ARM.say(S, W, rip ? 'rip' : 'tug', { x: A.hx, y: A.hy, z: A.hz, px: p.x, pz: p.z, sup, tree: !!A.tr });
  },
  draw(K, A, S, p, t) {
    const { X, M } = K, T = S.wtier('rod'), c = TCOL.rod[T]; for (const m of A.big) { const k = m.t / .6, x = lerp(m.a[0], m.b[0], k), z = lerp(m.a[2], m.b[1], k); X.reset().move(x, lerp(m.a[1], 1, k) + Math.sin(k * 3.14) * 2.6, z).ry(t * 9).rx(t * 7).scale(m.s * (k > .8 ? (1 - k) * 5 : 1)); K.d(M.slice); }
    if (!A.on || !A.st && A.lift <= .02) return; const tp = this.tip(p), k = A.st === 1 ? Math.min(1, A.t / .17) : 1, e = [lerp(tp[0], A.hx, k), lerp(tp[1], A.hy, k) + (A.st === 1 ? Math.sin(k * 3.14) * .8 : 0), lerp(tp[2], A.hz, k)], col = A.ten > .7 ? [1, .5 - A.ten * .2, .3] : T ? c : [1, 1, 1];
    if (A.ten < .35 && A.st === 2) { const m = [(tp[0] + e[0]) / 2, (tp[1] + e[1]) / 2 - .5 + A.ten, (tp[2] + e[2]) / 2]; K.line(tp, m, .8, col); K.line(m, e, .8, col); } else K.line(tp, e, .8 + A.ten * .8, col); X.reset().move(e[0], e[1] - .15, e[2]).ry(p.rot + 3.14).rx(-.5).scale(1.3); K.d(K.put('hook', T), null, T > 3 ? .2 : 0);
    if (A.st === 2) { const r = 1.5; K.ring(p.x, p.z, r, [1, 1, 1], .35, .16); const n = 14; for (let i = 0; i < n * A.ten; i++) { const a = p.rot + 3.14 - 2.4 + 4.8 * i / (n - 1); K.G.dec(p.x + Math.sin(a) * r, .05, p.z + Math.cos(a) * r, .55, .55, 0, 0, 1, .85 - A.ten * .5, .2, 1, 0); } }
  },
  pose(A, o, p, t) { if (!A.on) return; const j = A.jerk, k = A.ten; o.tilt = .05; o.push = 0; if (A.lift > 0) { o.ar = [-1.5 - A.lift * .45, -.1]; o.al = [-1.35 - A.lift * .45, -.4]; o.lean = -.05 - A.lift * .2; return; } o.ar = [A.st === 1 ? -1.2 : -1.55 - k * .5 - j * .7, -.1]; o.al = [-1.4 - k * .4 - j * .7, -.4]; o.lean = -k * .32 - j * .25 + (k > .8 ? Math.sin(t * 50) * .03 : 0); },
  fx(v, d) {
    const c = d.c, hot = d.tr ? c : [1, .8, .35]; if (d.k === 'cast') return; if (d.k === 'hook') { ARM.star(v, d.x, d.y, d.z + .3, .8, [1, 1, 1]); ARM.chips(v, d.x, d.y, d.z + .3, 3, ARM.meat, 4, .14); return; }
    if (d.k === 'slam') { ARM.shake(v, .45); ARM.knock(v, 1.4); ARM.ringAt(v, d.x, d.z + 1.5, hot); for (let i = 0; i < 8; i++) ARM.puff(v, d.x + Math.sin(i * .785) * 3, d.z + 1 + Math.cos(i * .785) * 3, 2, { s: .9 }); ARM.chips(v, d.hx, 2, d.hz, 14, ARM.meat, 9, .26); return; }
    if (d.k === 'tug') { ARM.knock(v, .3); ARM.chips(v, d.x, d.y, d.z + .3, 4, ARM.meat, 5, .15); return; }
    ARM.shake(v, d.sup ? .28 : .18); ARM.knock(v, d.sup ? 1.3 : .9); v.stop = .03; ARM.star(v, d.x, d.y, d.z + .4, d.sup ? 2.1 : 1.5, hot); if (!d.tree) ARM.chips(v, d.x, d.y, d.z + .4, d.sup ? 16 : 10, ARM.meat, 9, .24); if (d.tr) ARM.chips(v, d.x, d.y, d.z + .4, 4 + d.tr * 2, c, 8, .18, 14); ARM.puff(v, d.px, d.pz, 5, { s: .5 }); v.text(d.px, 3.3, d.pz, d.sup ? '扯下一大塊！' : '扯！', d.sup ? '#ffb35c' : '#ffe08a', d.sup ? 30 : 23, .7); if (d.sup && d.tr > 3) v.bolt(d.x, d.z + .5, c, d.tr > 4 ? 3 : 1);
  },
  snd(s, d) { if (d.k === 'cast') s.noise(1200, 5200, .14, .26, 2); else if (d.k === 'hook') { s.tone(1600, 900, .06, .16, 'square'); s.noise(3000, 900, .05, .25, 1); } else if (d.k === 'rip') { s.tone(300, 900, .1, .22, 'sawtooth'); s.noise(1800, 260, .2, .7, .6, 'bandpass', .05); s.tone(130, 40, .28, .8, 'sine', .05); if (d.sup) s.tone(70, 26, .45, .8, 'triangle', .07); } else if (d.k === 'slam') { s.tone(80, 24, .5, 1, 'sine'); s.noise(600, 70, .45, .8, .6, 'lowpass'); } else s.noise(1500, 500, .07, .25, .8); },
});

/* ================= 4 大凍魚 =================
   結冰：慢、重、破冰甲快。退冰：軟趴趴，左右連甩，一次掃一片。打一打自己會變。 */
ARM.add({
  W: { id: 'fish', name: '大凍魚', dmg: 1.55, mine: 1.1, reach: 2.2, ice: 1.2, need: 15, every: 7, sup: 2, drop: 4, stag: .6, rage: '活過來了', tr: [2.4, 3.4, 3, 3, 1.05], best: '結冰破冰甲很快，退冰甩一片', weak: '什麼時候變軟不是你決定的', note: '打一打退冰變軟，再打一打又結冰', how: '釣到小鯨魚，或總共釣到 60 條魚' },
  uq: { n: '鯉躍龍門', every: 6, k: .4, t: '每 6 下，一條大魚從天上跳下來' }, pot: 'gale', prop: ['fish', 1, 0],
  role: 'both', stat: [3, 2, 5, 4], hs: 1.45, col: [.55, .88, 1], up: ['魚拳道', 520], need: 60, min: 25, unit: '條', get(S) { const f = S.s.fish; if (!Array.isArray(f)) return 0; return f[7] && +f[7][0] > 0 ? 60 : f.reduce((a, q) => a + (q && +q[0] || 0), 0); },
  tiers: ['冰塊更藍，砸中噴冰花', '魚鰭變金，砸中爆火星', '長出冰刺，第七下震出冰柱', '第七下引下落雷', '極光大魚，一甩一道光'],
  init: () => ({ soft: 0, n: 0, cd: 0, q: 0, sd: 1, flip: 0, j: 0, jt: 0, wob: 0 }), HARD: 5, SOFT: 13,
  geo(g, e, T, p) { const P = ARM.pal; ARM.geo.fish(g, 0, T); if (T > 3) for (const s of [-1, 1]) P.gem(e, .02, .78, s * .3, .07, P.GW[T]); if (p[0] !== '-') e.at(0, .3, 0, q => q.torus(.17, .022, P.PK[p[0]], 14, 4)); if (p[1] !== '-') P.gem(e, 0, -.14, .06, .07, P.PK[p[1]]); },
  step(S, p, A, dt, c) {
    const D = this, W = c.W; A.cd -= dt * c.pace; A.flip = Math.max(0, A.flip - dt * 3); A.wob += dt * 9; if (!c.on) { A.j = 0; A.q = 0; return; } A.q = Math.min(2.6, A.q + c.rate * dt);
    if (c.rage) { /* 大招：魚自己跳上去打，你可以去撿肉 */ const L = ARM.near(S, p.x, p.z, 9); if (!A.j) { A.j = 1; A.at = [p.x, 1, p.z]; A.jt = 0; } A.jt -= dt; A.fly = Math.min(1, (A.fly || 0) + dt / (A.fd || .3)); if (A.jt <= 0) { A.fd = .3; A.jt = .3; const f = L.length ? L[Math.floor(R() * Math.min(5, L.length))] : null; if (A.go && A.gf) { const g = ARM.foes(S).find(q => q.key === A.gf); if (g) { const q = A.q; A.q = 0; ARM.pay(S, g, q, { x: A.go[0], z: A.go[2], free: 1 }); ARM.near(S, A.go[0], A.go[2], 1.6).filter(o => !o.beast && o.key !== g.key).slice(0, 3).forEach(o => ARM.pay(S, o, q * .6, { free: 1, soft: 1 })); ARM.say(S, W, 'flop', { x: A.go[0], y: A.go[1], z: A.go[2] }); } } A.at = A.go || A.at; if (f) { const an = R() * 6.28, h = f.beast ? f.at(f.x + Math.sin(an) * 3, f.z + Math.abs(Math.cos(an)) * 3 + .5, 1.6 + R() * 1.6) : f.at(p.x, p.z); A.go = h; A.gf = f.key; } else { A.go = [p.x + (R() - .5) * 2, .8, p.z + (R() - .5) * 2]; A.gf = null; } A.fly = 0; } return; }
    A.j = 0; A.go = null; if (A.cd > 0) return; const L = ARM.near(S, p.x, p.z, W.reach + (A.soft ? .8 : .3)), tr = L.length ? null : ARM.tree(S, p.x, p.z, W.tr[0]); if (!L.length && !tr) return; A.n++; const soft = A.soft, lim = soft ? D.SOFT : D.HARD; A.sd = -A.sd; A.cd = (soft ? .3 : .82) / 1; p.swing = 1; const q = A.q, t0 = L[0] || tr, rot = Math.atan2(t0.x - p.x, t0.z - p.z); if (!c.mv) p.rot = rot; A.q = 0; let sup = false;
    if (tr) { ARM.trees(S, p.x, p.z, soft ? W.tr[1] : 2.8, soft ? 2 : 5, soft ? 4 : 2); if (A.n % 2) S.charge(W); } else { const M = soft ? L.slice(0, 8) : L[0].beast ? [L[0]] : [L[0], ...ARM.near(S, L[0].x, L[0].z, 1.7).filter(f => f.key !== L[0].key).slice(0, 8)]; M.forEach((f, i) => { const r = ARM.pay(S, f, q * (f.small ? 1.1 : 1), { free: i > 0 || soft && A.n % 2 === 0, ice: soft ? .55 : 1.7, soft: i > 0 }); if (!i) sup = r; const a = Math.atan2(f.x - p.x, f.z - p.z) + (soft ? A.sd * .7 : 0); f.push(Math.sin(a) * (soft ? 1.6 : 4), Math.cos(a) * (soft ? 1.6 : 4)); }); }
    const h = L[0] ? L[0].at(p.x, p.z) : [tr.x, 1.3, tr.z]; ARM.say(S, W, soft ? 'slap' : 'smash', { x: h[0], y: h[1], z: h[2], px: p.x, pz: p.z, rot, sup, tree: !!tr, sd: A.sd }); if (A.n >= lim) { A.n = 0; A.soft = soft ? 0 : 1; A.flip = 1; A.cd += .12; ARM.say(S, W, soft ? 'freeze' : 'thaw', { x: p.x, z: p.z }); }
  },
  draw(K, A, S, p, t) { if (!A.j || !A.on || !A.go) return; const { X } = K, T = S.wtier('fish'), k = clamp(A.fly || 0, 0, 1), a = A.at || A.go, x = lerp(a[0], A.go[0], k), z = lerp(a[2], A.go[2], k) + .5, y = lerp(a[1], A.go[1], k) + Math.sin(k * 3.14) * 1.6; X.reset().move(x, y, z).ry(t * 5).rz(Math.sin(t * 22) * .9 + 1.2).scale(2.5).move(0, -.7, 0); K.d(K.put('fish', 1, T), null, T > 3 ? .15 : .04); },
  pose(A, o, p, t) {
    if (!A.on) return; const v = o; if (A.j) { o.mesh = null; o.ar = o.al = [-2.6, .6]; return; } const sw = p.swing, S = o; if (A.soft) { const M = this.vm; if (M) o.mesh = [M.arm('fish', 1, this.vt), o.mesh ? o.mesh[1] : M.weapon('fish', this.vt, '--')[1]]; o.ar = [-1.45, .2 + A.sd * (sw > 0 ? (1 - sw * 2) * .9 : .2)]; o.tilt = .5 + Math.sin(A.wob) * .12 + A.sd * sw * .5; } else { o.ar = [sw > 0 ? lerp(-3, -.45, Math.min(1, sw * sw * 1.3)) : -2.1, .2]; o.al = [o.ar[0] * .94, -.35]; o.tilt = .2; } if (A.flip > 0) o.hs = o.hs * (1 + Math.sin(A.flip * 3.14) * .35); void v; void S; },
  fx(v, d) {
    const c = d.c, icy = [.72, .93, 1], hot = d.tr > 1 ? c : icy; if (d.k === 'thaw') { v.text(d.x, 3.2, d.z, '退冰了！連甩', '#ffc08a', 24, .9); ARM.chips(v, d.x, 1.6, d.z, 12, icy, 6, .2); return; } if (d.k === 'freeze') { v.text(d.x, 3.2, d.z, '結冰了！重砸', '#9fe6ff', 24, .9); v.burst(d.x, 1.4, d.z, 12, i => ({ vx: Math.cos(i * .52) * 3, vy: 1 + R() * 2, vz: Math.sin(i * .52) * 3, k: 14, s: .22, c: icy, add: .4, life: .5 })); return; }
    if (d.k === 'smash') { ARM.shake(v, d.sup ? .24 : .13); ARM.knock(v, d.sup ? 1.1 : .7); v.stop = .02; ARM.star(v, d.x, d.y, d.z + .4, d.sup ? 2.1 : 1.4, hot); ARM.chips(v, d.x, d.y, d.z + .3, 10, () => R() < .6 ? icy : ARM.meat(), 8, .24); ARM.puff(v, d.x, d.z + .6, 5, { s: .5 }); } else { v.sl.push({ rot: d.rot, roll: d.sd * .15, d: d.sd, r: 2.5 + d.tr * .1, c: d.tr ? c : [.75, .92, 1], t: 0, T: .13, y: 1.15 }); ARM.star(v, d.x, d.y, d.z + .3, d.sup ? 1.6 : .8, hot); ARM.chips(v, d.x, d.y, d.z + .3, 4, () => R() < .5 ? icy : ARM.meat(), 6, .16); ARM.knock(v, .25); ARM.shake(v, .04); }
    if (d.tr > 1) ARM.chips(v, d.x, d.y, d.z + .3, 2 + d.tr, c, 7, .17, 14); if (d.sup) { if (d.tr > 2) for (let i = 0; i < 6; i++) { const a = (i / 5 - .5) * 2.6 + d.rot; v.crk.push({ x: d.px + Math.sin(a) * 2.9, z: d.pz + Math.cos(a) * 2.9, t: -i * .02, c: icy, s: .75, r: i }); } if (d.tr > 3) v.bolt(d.x, d.z + .5, c, d.tr > 4 ? 3 : 1); }
  },
  snd(s, d) { if (d.k === 'smash') { s.tone(140, 38, .26, .85); s.noise(3400, 900, .14, .5, .8); [1900, 2500].forEach((f, i) => s.tone(f, f * .8, .1, .06, 'triangle', .02 + i * .03)); } else if (d.k === 'slap' || d.k === 'flop') { s.noise(1500, 420, .07, .6, .7); s.tone(420, 190, .07, .3, 'triangle'); if (d.sup) s.tone(110, 40, .25, .6); } else if (d.k === 'thaw') [900, 700, 520].forEach((f, i) => s.tone(f, f * .7, .09, .14, 'sine', i * .06)); else [1200, 1700, 2300].forEach((f, i) => s.tone(f, f, .1, .1, 'triangle', i * .04)); },
});
/* 畫巨獸時暫時改位置或大小：大釣竿大招往上抬、大錘大招壓扁 */
ARM.liftHook = (h, g, m, X, r, gg, b, gl) => { const k = X.m[7]; X.m[7] += h.a; try { return Gfx.next(h, g, m, X, r, gg, b, gl); } finally { X.m[7] = k; } };
const SQ = new Float32Array(12);
ARM.squashHook = (h, g, m, X, r, gg, b, gl) => { const M = X.m, k = SQ, w = h.a, s = h.b, B = MAP.beast; k.set(M); for (let i = 0; i < 4; i++) { M[i] *= w; M[i + 4] *= s; M[i + 8] *= w; } M[3] += B[0] * (1 - w); M[11] += B[1] * (1 - w); try { return Gfx.next(h, g, m, X, r, gg, b, gl); } finally { for (let i = 0; i < k.length; i++) M[i] = k[i]; } };
if (typeof View !== 'undefined') { const o = View.prototype.render; View.prototype.render = function (...a) { const f = ARM.by.fish; f.vm = this.M; f.vt = this.sim.wtier('fish'); return o.apply(this, a); }; /* 大釣竿的大招：把巨獸整隻往上抬 */
  const d = View.prototype.drawTop; if (d) View.prototype.drawTop = function (...a) { const A = this.sim.A, l = A && A.id === 'rod' && !A.dm ? A.lift : 0; if (!(l > .01)) return d.apply(this, a); const G = this.g, g0 = G.hook, y = l * 3; Gfx.hook(G, ARM.liftHook, y); try { return d.apply(this, a); } finally { G.hook = g0; } }; }
/* ================= 第二輪六把：平底鍋、疊肉大棒、年糕炸彈、冰刀鞋、漩渦湯鍋、雷雲風箏 ================= */
{
  const C = hex, W1 = [1, 1, 1], wood = C(0xb0764a), woodL = C(0xd29a63), iron = C(0x5d6480), ironL = C(0x8b94b4), gold = C(0xffc94d), red = C(0xe2574c), teal = C(0x2fb8a6), coral = C(0xff6b57), cream = C(0xfff3dc), dark = C(0x2a2740), ice = C(0x9fe6ff), purp = C(0x7a5cff);
  const P = ARM.pal, mt = (c, T, k = .6) => T ? mixC(c, P.MT[T], k) : c, eyes = ARM.eyes, stars = [1, .8, .35];
  Object.assign(ARM.geo, {
    pan(g, T = 0, egg = 1) { const m = mt(ironL, T); g.at(0, .1, 0, q => q.box(.08, .62, .06, C(0x3b3560), .03)); g.at(0, -.17, 0, q => q.tf(x => x.rx(1.5708), v => v.torus(.05, .02, gold, 9, 5))); g.at(0, .78, 0, q => q.tf(x => x.rx(1.5708), v => v.lathe([[0, .06], [.4, .06], [.47, .14], [.5, .13], [.42, -.03], [0, -.04]], [C(0x5a5f7e), m, m, mixC(m, dark, .25), mixC(m, dark, .1)], 20))); if (egg) g.at(0, .78, .085, q => { q.tf(x => x.rx(1.5708), v => v.ball(.26, .03, .22, W1, 13)); q.at(.03, .02, .03, v => v.ball(.1, .1, .06, C(0xffb629), 10)); if (T > 2) q.at(-.14, -.1, .03, v => v.ball(.08, .08, .05, C(0xffb629), 9)); }); if (T > 3) for (let i = 0; i < 6; i++) g.tf(x => x.move(0, .78, 0).rz(i * 1.047), q => q.at(0, .52, .02, v => v.cone(.05, .14, P.GW[T], 5))); },
    stick(g, T = 0) { g.at(0, -.3, 0, q => q.cyl(.05, .06, .6, mt(C(0x5d8f4a), T, .4), 8)); for (const y of [-.2, 0, .18]) g.at(0, y, 0, q => q.cyl(.062, .062, .03, C(0x3f6b34), 8, .005)); g.at(0, .3, 0, q => q.cyl(.03, .035, 1.5, cream, 7, .005)); g.at(0, .3, 0, q => q.cyl(.22, .12, .1, T > 1 ? P.MT[T] : gold, 12, .02)); },
    meatS(g, T = 0) { for (let i = 0; i < 5; i++) g.at(Math.sin(i * 2) * .03, .52 + i * .19, Math.cos(i * 2) * .03, q => q.tf(x => x.ry(i * 1.3).rx(i % 2 ? .1 : -.1), v => v.cyl(.27 - (i > 3 ? .04 : 0), .27, .13, i % 2 ? C(0xf08a86) : C(0xd9564f), 12, .04))); g.at(0, 1.46, 0, q => q.cone(.05, .16, T > 2 ? P.GW[T] : cream, 6)); },
    mochi(g, T = 0) { g.at(0, .2, 0, q => q.ball(.27, .21, .27, T ? mixC(C(0xfffdf6), P.MT[T], .3) : C(0xfffdf6), 12)); eyes(g, .23, .23, .09, .6, false); g.at(0, .14, .26, q => q.ball(.03, .018, .02, coral, 6)); for (const s of [-1, 1]) g.at(s * .15, .15, .22, q => q.ball(.045, .03, .02, C(0xffb3b8), 6)); g.at(0, .38, 0, q => q.box(.26, .05, .2, T > 1 ? P.MT[T] : C(0x3d6b45), .02)); g.at(0, .4, 0, q => q.tube([[0, 0, 0, .02], [.03, .12, 0, .018], [.1, .2, 0, .015]], C(0xd9a35f), 5)); },
    skate(g, T = 0) { const b = mt(C(0x6d5be0), T, .55), k = T ? mixC(C(0xc9efff), P.GW[T], .4) : C(0xc9efff); g.at(0, .03, .05, q => q.box(.035, .1, .56, k, .01, 1)); g.at(0, .1, .36, q => q.tube([[0, -.05, 0, .02], [0, .0, .06, .02], [0, .08, .06, .015]], k, 5)); for (const z of [-.12, .18]) g.at(0, .1, z, q => q.box(.05, .1, .06, ironL, .01)); g.at(0, .2, .04, q => q.box(.24, .14, .44, b, .06, 1)); g.at(0, .32, -.06, q => q.box(.23, .2, .24, b, .06, 1)); g.at(0, .43, -.06, q => q.torus(.12, .045, W1, 11, 5)); for (const z of [.05, .13]) g.at(0, .285, z, q => q.box(.16, .025, .03, T > 2 ? gold : W1, .008, 1)); },
    kettle(g, T = 0) { const m = mt(C(0x4a4f70), T, .45), r = T > 1 ? P.MT[T] : gold; g.lathe([[.86, .82], [.92, .78], [.9, .7], [1.02, .45], [.9, .14], [.6, .02], [0, 0]], [r, iron, m, m, mixC(m, dark, .3), mixC(m, dark, .3)], 20); for (const s of [-1, 1]) g.at(s * 1.0, .6, 0, q => q.tf(x => x.rz(1.5708), v => v.torus(.16, .05, r, 11, 5))); eyes(g, .48, .96, .24, 1.3); g.at(0, .28, .97, q => q.tf(x => x.rx(.35), v => v.ball(.14, .06, .05, coral, 9))); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; g.at(Math.sin(a) * .6, -.1, Math.cos(a) * .6, q => q.cyl(.09, .07, .2, iron, 7)); } },
    swirl(g) { g.lathe([[0, .0], [.84, .02], [.84, -.04]], [C(0xff9d5c), C(0xe5743b)], 22); for (let k = 0; k < 3; k++) { const L = []; for (let i = 0; i <= 12; i++) { const a = k * 2.094 + i * .28, r = .1 + i * .058; L.push([Math.sin(a) * r, .035, Math.cos(a) * r, .012 + i * .0035]); } g.tube(L, C(0xffe0a8), 5); } },
    kite(g, T = 0) { const a = mt(C(0xffd23c), T, .5); g.slab([[0, -.75], [.5, .12], [0, .55], [-.5, .12]], .05, a, mixC(a, dark, .2)); g.at(0, 0, .035, q => { q.slab([[-.02, .14], [.5, .12], [0, .55]], .02, purp); q.slab([[-.5, .12], [.02, .1], [0, -.75]], .02, purp); }); eyes(g, .16, .08, .15, 1.1); g.at(0, -.04, .06, q => q.ball(.06, .035, .03, coral, 8)); g.at(0, -.1, -.03, q => q.box(.03, 1.25, .03, woodL, .01)); for (let i = 0; i < 3 + (T > 2 ? 2 : 1); i++) g.at(Math.sin(i * 1.4) * .12, -.95 - i * .24, 0, q => q.tf(x => x.rz(i % 2 ? .4 : -.4), v => { v.slab([[-.17, -.07], [0, 0], [-.17, .07]], .03, i % 2 ? coral : teal); v.slab([[.17, .07], [0, 0], [.17, -.07]], .03, i % 2 ? coral : teal); })); },
    reel(g, T = 0) { g.at(0, .1, 0, q => q.tf(x => x.rz(1.5708), v => v.cyl(.09, .09, .3, cream, 11, .01))); for (const s of [0, .3]) g.at(-s + .02, .1, 0, q => q.tf(x => x.rz(1.5708), v => v.cyl(.17, .17, .04, mt(purp, T), 13, .01))); },
    cloud(g) { for (const [x, y, z, r] of [[0, 0, 0, .62], [.6, -.05, .05, .46], [-.6, -.06, 0, .48], [.28, .3, -.05, .45], [-.3, .26, 0, .42], [1.0, -.14, 0, .28], [-1.0, -.15, .05, .28]]) g.at(x, y, z, q => q.ball(r, r * .8, r * .85, mixC(C(0x6a6aa8), C(0x9a9ad6), Math.max(0, y * 2 + .3)), 11)); eyes(g, -.02, .55, .2, 1.2); for (const s of [-1, 1]) g.at(s * .2, .16, .56, q => q.tf(x => x.rz(s * .35), v => v.box(.2, .04, .04, dark, .01))); },
    gong(g) { g.torus(1, .05, W1, 32, 5); },
  });
  const flat = (x, z, f) => Math.atan2(f.x - x, f.z - z), zig = (K, a, b, w, c) => { let q = a; for (let i = 1; i <= 4; i++) { const k = i / 4, o = i < 4 ? (i % 2 ? .3 : -.3) : 0, e = [a[0] + (b[0] - a[0]) * k + o, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + o * .6]; K.line(q, e, w, c); K.line(q, e, w * .45, W1); q = e; } };
  const pick = (g, e, p, a, b) => { if (p[0] !== '-') e.at(a[0], a[1], a[2], q => q.tf(k => k.rx(1.5708), v => v.torus(a[3] || .3, .022, P.PK[p[0]], 16, 4))); if (p[1] !== '-') P.gem(e, ...b, .07, P.PK[p[1]]); };

  /* ---- 5 平底鍋：紅圈爆之前那一下停住，整個彈回去 ---- */
  ARM.add({
    W: { id: 'pan', name: '平底鍋', dmg: 1.5, mine: 1.05, reach: 2.0, ice: 1.1, need: 18, every: 5, sup: 1.8, drop: 3, stag: .5, rage: '完美擺盤', tr: [2.2, 3, 2, 3, 1], best: '紅圈爆前一刻停住，就能彈回去', weak: '太早站著等，一樣會被打到', note: '紅圈快爆時停下腳步，攻擊整個彈回去', how: '被獸王打到 20 次' },
    role: 'boss', stat: [3, 2, 3, 3], hs: 1.95, col: [.85, .9, 1], up: ['掌鍋術', 700], need: 20, min: 24, unit: '次', get: (S, a) => a.ouch, uq: { n: '太陽蛋', every: 6, k: .4, t: '每 6 下，天上掉下一個大平底鍋' }, pot: 'gale', prop: ['pan', 3, 1],
    tiers: ['鍋子帶藍光，敲出藍圈', '鍋邊變金，彈回去噴火星', '變成雙蛋黃，第五下震出音波', '第五下引下落雷', '極光鍋，彈回去整圈發光'],
    init: () => ({ q: 0, cd: 0, sd: 1, st: 9, buf: 0, par: 0, warn: 0, n: 0 }),
    geo(g, e, T, p) { ARM.geo.pan(g, T, 1); if (T > 2) P.gem(e, 0, -.3, 0, .07, P.GW[T]); pick(g, e, p, [0, .78, 0, .53], [0, .42, .06]); },
    step(S, p, A, dt, c) {
      const W = c.W; A.cd -= dt * c.pace; A.par = Math.max(0, A.par - dt * 2.5); A.buf = Math.max(0, A.buf - dt); A.st = c.mv ? 0 : A.st + dt; A.warn = 0; if (!c.on) { A.q = 0; return; } A.q = Math.min(3, A.q + c.rate * dt);
      for (const h of S.hazards) { if (h.done || Math.hypot(p.x - h.x, p.z - h.z) > h.r) continue; const l = h.T - h.t; if (l < .75) A.warn = Math.max(A.warn, 1 - l / .75); if (l > dt * 2.2 || p.safe > .05) continue; if (!c.rage && !(A.st > 0 && A.st < .6)) continue; p.safe = Math.max(p.safe, .45); A.par = 1; A.buf = 4; A.n++; const f = ARM.foes(S).filter(q => q.beast || q.gap(p.x, p.z) < 6)[0]; if (f) { ARM.pay(S, f, Math.min(5, c.rate * .75), { free: 1, soft: 1 }); if (f.beast) S.b.cd = Math.max(S.b.cd, .35); } for (let i = 0; i < 3; i++) S.charge(W); ARM.say(S, W, 'parry', { x: p.x, z: p.z, fx: f && f.x, fz: f && f.z, n: A.n }); }
      if (A.cd > 0) return; const L = ARM.near(S, p.x, p.z, W.reach + (c.rage ? 1.2 : 0)), tr = L.length ? null : ARM.tree(S, p.x, p.z, W.tr[0]); if (!L.length && !tr) return; A.cd = c.rage ? .42 : .52; A.sd = -A.sd; p.swing = 1; const q = A.q, t = L[0] || tr; A.q = 0; if (!c.mv) p.rot = flat(p.x, p.z, t); let sup = 0;
      if (tr) { ARM.trees(S, p.x, p.z, W.tr[1], 3, 2); S.charge(W); } else L.slice(0, c.rage ? 7 : 4).forEach((f, i) => { const r = ARM.pay(S, f, q * (i ? .75 : 1) * (A.buf > 0 ? 1.12 : 1), { free: i > 0, soft: i > 0 }); if (!i) sup = r; f.push(Math.sin(p.rot) * 3, Math.cos(p.rot) * 3); });
      const h = L[0] ? L[0].at(p.x, p.z) : [tr.x, 1.3, tr.z]; ARM.say(S, W, 'bonk', { x: h[0], y: h[1], z: h[2], sup, buf: A.buf > 0 });
    },
    draw(K, A, S, p, t) { if (!A.on) return; const T = S.wtier('pan'), c = TCOL.pan[T]; if (A.warn > 0 && S.p.rage <= 0) { const k = A.warn; K.ring(p.x, p.z, .75 + (1 - k) * 2.2, k > .25 ? [.4, 1, .6] : [1, .85, .3], .95, .12); } if (A.buf > 0) K.ring(p.x, p.z, .95, c, .5, .1); if (S.p.rage > 0) for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.57; K.X.reset().move(p.x + Math.sin(a) * 1.7, .9 + Math.sin(t * 6 + i) * .15, p.z + Math.cos(a) * 1.7).ry(a).scale(1.5); K.d(K.put('pan', T, 1), null, .1); } },
    pose(A, o, p) { if (!A.on) return; if (A.warn > .2 && !p.vx) o.ar = [-1.75, 0]; if (A.par > 0) { o.ar = [-1.8, -.1]; o.al = [-1.4, .1]; o.sq = -.12 * A.par; o.lean = -.15 * A.par; } },
    fx(v, d) {
      const c = d.c, hot = d.tr ? c : stars; if (d.k === 'parry') { ARM.shake(v, .3); v.stop = .05; ARM.knock(v, 1.4); ARM.ringAt(v, d.x, d.z, hot); v.text(d.x, 3.2, d.z, '彈回去！', '#ffe27a', 36, .9); for (let i = 0; i < 3; i++) ARM.star(v, d.x, 1.4, d.z - .3, 2.4 - i * .6, i ? W1 : hot, .2 + i * .05); ARM.chips(v, d.x, 1.4, d.z, 16, hot, 9, .22, 14); if (d.fx !== undefined) v.trac.push({ a: [d.x, 1.4, d.z], b: [d.fx, 2, d.fz + 1], t: 0, w: 7, c: hot, T: .18, full: 1 }); return; }
      ARM.star(v, d.x, d.y, d.z + .3, d.sup ? 1.9 : 1.1, hot); ARM.chips(v, d.x, d.y, d.z + .3, d.sup ? 10 : 5, ARM.meat, 7, .19); ARM.knock(v, d.sup ? .9 : .45); ARM.shake(v, d.sup ? .2 : .06); if (d.tr > 1) ARM.chips(v, d.x, d.y, d.z + .3, 3 + d.tr, c, 7, .16, 14); if (d.sup) { ARM.ringAt(v, d.x, d.z + .8, hot); if (d.tr > 3) v.bolt(d.x, d.z + .5, c, d.tr > 4 ? 3 : 1); }
    },
    snd(s, d) { if (d.k === 'parry') { s.tone(980, 940, .5, .3, 'triangle'); s.tone(1480, 1430, .4, .16, 'sine'); s.tone(140, 40, .25, .7); } else { s.tone(620, 590, .22, .22, 'triangle'); s.tone(1240, 1180, .14, .08, 'sine'); s.noise(1800, 500, .06, .4, .8); if (d.sup) s.tone(110, 38, .25, .6); } },
  });

  /* ---- 8 疊肉大棒：背的肉越多越長越痛 ---- */
  const big = S => Math.min(1, Math.sqrt(S.p.stack.length / 240));
  ARM.add({
    W: { id: 'stick', name: '疊肉大棒', dmg: 1.52, mine: 1.1, reach: 2.3, ice: 1.15, need: 9, every: 4, sup: 1.65, drop: 5, stag: .7, rage: '肉山倒下', tr: [2.6, 3.4, 3, 4, 1.1], best: '背的肉越多，棒子越長越痛', weak: '肉一賣掉就變回小肉串', note: '背上的肉越多越強，滿背再來打', how: '一次背 300 片肉' },
    role: 'boss', stat: [2, 3, 4, 4], hs: 1.35, col: [1, .72, .6], up: ['串燒功', 950], need: 300, min: 26, unit: '片', get: (S, a) => a.pack, uq: { n: '加大一份', every: 4, k: .27, t: '每 4 下，天上掉下一大串肉' }, pot: 'quake', prop: ['meatS', 3],
    tiers: ['肉串帶藍光', '籤子變金，砸下去爆火星', '多一塊尖尖的肉，第四下震出冰柱', '第四下引下落雷', '極光肉串，一棒一道光'],
    init: () => ({ q: 0, cd: .3, L: 0, wind: 0, down: 0, f: null }),
    geo(g, e, T, p) { ARM.geo.stick(g, T); ARM.geo.meatS(g, T); if (T > 3) P.gem(e, 0, -.68, 0, .08, P.GW[T]); pick(g, e, p, [0, .42, 0, .25], [0, -.02, .08]); },
    step(S, p, A, dt, c) {
      const W = c.W, k = c.rage ? 1.6 : big(S); A.L = lerp(A.L, k, Math.min(1, dt * 6)); A.down = Math.max(0, A.down - dt * (c.rage ? 2 : 3.2)); if (!c.on) { A.q = 0; A.wind = 0; return; } A.q = Math.min(4.5, A.q + c.rate * dt); A.cd -= dt * Math.min(1.7, c.pace);
      const R = W.reach + 1.7 * Math.min(1, A.L), L = ARM.near(S, p.x, p.z, c.rage ? R + 2.5 : R), tr = L.length ? null : ARM.tree(S, p.x, p.z, W.tr[0] + A.L), t = L[0] || tr; if (!t) { A.wind = 0; return; } const a = flat(p.x, p.z, t); if (A.down <= 0 || !c.mv) p.rot = angLerp(p.rot, a, Math.min(1, dt * (c.mv ? 6 : 16))); A.wind = clamp(1 - A.cd / .35, 0, 1); if (A.cd > 0) return;
      A.cd = c.rage ? 1.05 : .85; A.down = 1; p.swing = 1; const q = A.q, f0 = c.rage ? 1.02 : .7 + .46 * big(S); A.q = 0; let sup = 0; if (tr) { ARM.trees(S, p.x, p.z, W.tr[1] + A.L, 4 + Math.round(3 * A.L), 3); S.charge(W); }
      else { const ux = Math.sin(a), uz = Math.cos(a), H = L[0].beast ? [L[0]] : ARM.foes(S).filter(f => { const x = f.x - p.x, z = f.z - p.z, s = x * ux + z * uz; return s > -.3 && s < R + 1.2 && Math.abs(x * uz - z * ux) < (c.rage ? 1.7 : .95); }).slice(0, 8); if (!H.includes(L[0])) H.unshift(L[0]); H.forEach((f, i) => { const r = ARM.pay(S, f, q * f0 * (i ? .9 : 1), { free: i > 0, soft: i > 0 }); if (!i) sup = r; f.push(ux * 5, uz * 5); }); }
      const h = L[0] ? L[0].at(p.x, p.z) : [t.x, 1.2, t.z]; ARM.say(S, W, 'slam', { x: h[0], y: h[1], z: h[2], px: p.x, pz: p.z, a, R: Math.min(R, 5), sup, big: A.L, mt: c.rage });
    },
    /* 棒子跟著手，肉另外一節一節疊上去 */
    draw(K, A, S, p, t) { if (!A.on) return; const { X } = K, T = S.wtier('stick'), L = A.L, n = 1 + Math.floor(L * 3.2), m = K.put('meatS', T), sc = 1.45 * (1 + .35 * L), up = A.down > .35 ? lerp(1.32, 1.5, A.down) : lerp(-.35, -.75, A.wind), tilt = A.down > 0 && A.down <= .35 ? lerp(-.35, 1.32, A.down / .35) : up, sx = Math.cos(p.rot), sz = -Math.sin(p.rot); X.reset().move(p.x + sx * .7 + Math.sin(p.rot) * .3, 1.0, p.z + sz * .7 + Math.cos(p.rot) * .3).ry(p.rot).rz(.55 * (1 - Math.max(0, tilt) / 1.5)).rx(tilt).scale(sc); K.d(K.put('stick', T)); X.reset().move(p.x + sx * .7 + Math.sin(p.rot) * .3, 1.0, p.z + sz * .7 + Math.cos(p.rot) * .3).ry(p.rot).rz(.55 * (1 - Math.max(0, tilt) / 1.5)).rx(tilt).scale(sc); for (let i = 0; i < n; i++) { K.d(m, null, T > 4 ? .1 : 0); X.move(0, .92, 0).ry(.7).scale(.97); } },
    pose(A, o) { if (!A.on) return; o.mesh = null; o.mesh2 = null; const k = A.down > 0 ? A.down : 0; o.ar = [lerp(-2.6 - A.wind * .4, -1.2, k), .15]; o.al = [lerp(-2.5 - A.wind * .4, -1.15, k), -.3]; o.lean = lerp(-.08 - A.wind * .12, .3, k); },
    fx(v, d) {
      const c = d.c, hot = d.tr > 1 ? c : [1, .62, .4], b = .5 + d.big * .6; ARM.shake(v, (d.sup ? .24 : .12) * b + (d.mt ? .15 : 0)); ARM.knock(v, d.sup ? 1.3 : .8); v.stop = .025; for (let i = 1; i <= 4; i++) { const r = d.R * i / 4; ARM.puff(v, d.px + Math.sin(d.a) * r, d.pz + Math.cos(d.a) * r, d.mt ? 4 : 2, { s: .45 + b * .4 }); } ARM.star(v, d.x, d.y, d.z + .4, 1.2 + b, hot); ARM.chips(v, d.x, d.y, d.z + .3, Math.round(8 + 10 * b), ARM.meat, 8, .24); if (d.tr) ARM.chips(v, d.x, d.y, d.z + .3, 3 + d.tr * 2, c, 7, .17, 14);
      if (d.mt) ARM.ringAt(v, d.x, d.z + 1, hot); if (d.sup && d.tr > 2) for (let i = 0; i < 5; i++) v.crk.push({ x: d.px + Math.sin(d.a) * (1.6 + i * .8), z: d.pz + Math.cos(d.a) * (1.6 + i * .8), t: -i * .03, c, s: .8, r: i }); if (d.sup && d.tr > 3) v.bolt(d.x, d.z + .5, c, d.tr > 4 ? 3 : 1);
    },
    snd(s, d) { const b = d.big || 0; s.tone(170 - b * 60, 34, .24 + b * .12, .8); s.noise(1000, 160, .2, .6, .6, 'lowpass'); s.noise(2600, 900, .06, .3, .8); if (d.sup) s.tone(62, 26, .4, .7, 'triangle', .03); },
  });

  /* ---- 9 年糕炸彈：靠近黏，跑遠爆 ---- */
  ARM.add({
    W: { id: 'mochi', name: '年糕炸彈', dmg: 2.2, mine: 1.45, reach: 3.3, ice: 1.2, need: 4, every: 3, sup: 1.35, drop: 5, stag: .8, rage: '整串鞭炮', tr: [3, 4, 3, 3, 1], best: '黏越多顆，一起爆得越痛', weak: '一直貼著不跑開，就爆不出來', note: '靠近會一直黏上去，跑遠就一起爆', how: '打倒 15 隻獸王' },
    role: 'boss', stat: [4, 3, 3, 3], hs: 1.7, col: [1, .95, .85], up: ['搗麻糬', 1500], need: 15, min: 40, unit: '隻', get: (S, a) => a.boss, uq: { n: '搗年糕', every: 3, k: .2, t: '每 3 次爆開，天上再掉一顆大年糕' }, pot: 'quake', prop: ['mochi', 3], MAX: 10, SLOT: [[0, 1, 4.9], [1.5, 1.9, 4.2], [-1.5, 1.9, 4.2], [.75, 3.2, 3.8], [-.75, 3.2, 3.8], [2.4, .9, 3.9], [-2.4, .9, 3.9], [1.7, 3.7, 3.1], [-1.7, 3.7, 3.1], [0, 4.4, 3.2]],
    tiers: ['年糕帶藍光', '海苔變金，爆開噴火星', '一起爆的時候長出冰柱', '一起爆的時候引下落雷', '極光年糕，爆開一圈光'],
    init: () => ({ q: 0, cd: 0, L: [], go: 0, gt: 0, gn: 0, hand: 1, toss: [], fuse: 0 }),
    geo(g, e, T, p) { ARM.geo.mochi(g, T); if (T > 2) P.gem(e, 0, .62, 0, .06, P.GW[T]); pick(g, e, p, [0, .2, 0, .3], [0, .05, .27]); },
    boom(S, W, A, m) { const f = ARM.foes(S).find(q => q.key === m.k), n = A.gn, last = !A.L.length; let sup = 0, x = m.x, z = m.z, y = m.y; if (f) { x = f.x + m.dx; z = f.z + m.dz; const k = (m.weak ? .5 : .84 + .036 * Math.min(10, n)) * (typeof DMY !== 'undefined' && DMY.busy ? .5 : 1); /* 練習場跑兩步就爆，省下跑路的時間，算回來才跟打王一樣 */ sup = ARM.pay(S, f, m.q * k, { x: x, z: z, free: !last, soft: !last }); if (f.small) ARM.near(S, x, z, 1.7).filter(q => q.key !== f.key && q.small).slice(0, 5).forEach(q => ARM.pay(S, q, m.q * k * .6, { free: 1, soft: 1 })); } ARM.say(S, W, 'boom', { x, y, z, n, last, sup, i: n - A.L.length }); },
    step(S, p, A, dt, c) {
      const D = this, W = c.W; A.cd -= dt * c.pace; for (const m of A.L) m.t += dt; if (!c.on) { A.q = 0; A.L = []; A.go = 0; return; } A.q = Math.min(9, A.q + c.rate * dt);
      /* 一顆接一顆爆 */ if (A.go && (A.gt -= dt) <= 0) { A.gt = typeof DMY !== 'undefined' && DMY.busy ? .03 : .055; const m = A.L.shift(); if (m) D.boom(S, W, A, m); if (!A.L.length) A.go = 0; if (A.go) return; }
      const yd = typeof DMY !== 'undefined' && DMY.busy, L = ARM.near(S, p.x, p.z, (yd ? 1.8 : W.reach) + (c.rage ? 3 : 0)), f = L[0]; /* 練習場比較小，跑幾步就爆 */
      if (c.rage) { if (A.cd > 0 || !f || A.q < .3) return; A.cd = .2; const q = A.q; A.q = 0; const r = f.beast ? 2.2 * S.b.size : .3, a = R() * 6.28, g = L[Math.floor(R() * Math.min(4, L.length))], x = g.x + Math.sin(a) * r, z = g.z + Math.abs(Math.cos(a)) * r * 1.2; A.gn = 5; D.boom(S, W, A, { k: g.key, q, dx: x - g.x, dz: z - g.z, x, z, y: g.beast ? 1.2 + R() * 2.4 : .7, t: 1 }); return; }
      const tr = f ? null : ARM.tree(S, p.x, p.z, W.tr[0]); if (tr && A.cd <= 0) { A.cd = .6; p.swing = 1; A.q = 0; ARM.trees(S, tr.x, tr.z, 1.6, 4, 3); S.charge(W); A.gn = 1; ARM.say(S, W, 'boom', { x: tr.x, y: 1, z: tr.z, n: 2, last: 1, i: 0 }); return; }
      const T = A.L[0] && ARM.foes(S).find(q => q.key === A.L[0].k); if (A.L.length && !A.go) { A.fuse = A.L[0].t; const far = T ? T.gap(p.x, p.z) > (yd ? 2.1 : 4.4) : 1; if (far || A.fuse > 9) { if (!far) for (const m of A.L) m.weak = 1; A.go = 1; A.gt = 0; A.gn = A.L.length; if (far) p.swing = 1; return; } }
      if (!f || A.cd > 0 || A.go || A.L.length >= D.MAX) return; A.cd = .36; p.swing = 1; if (!c.mv) p.rot = flat(p.x, p.z, f); const q = A.q, o = D.SLOT[A.L.length % 10], z0 = S.b.size; A.q = 0; const m = { k: f.key, q, x: f.x + (f.beast ? o[0] * z0 : 0), z: f.z + (f.beast ? o[2] * z0 : .15), y: f.beast ? o[1] * z0 : .75, t: 0, r: R() * .8 - .4, a: [p.x, 1.4, p.z] }; m.dx = m.x - f.x; m.dz = m.z - f.z; A.L.push(m); ARM.say(S, W, 'stick', { x: m.x, y: m.y, z: m.z, n: A.L.length });
    },
    draw(K, A, S, p, t) { if (!A.on) return; const { X } = K, T = S.wtier('mochi'), m = K.put('mochi', T), F = {}; for (const q of ARM.foes(S)) F[q.key] = q; for (const l of A.L) { const f = F[l.k], x = f ? f.x + l.dx : l.x, z = f ? f.z + l.dz : l.z, k = Math.min(1, l.t / .14), wob = 1 + Math.sin(t * (A.go ? 40 : 9) + l.r * 20) * (A.go ? .12 : .04); X.reset().move(lerp(l.a[0], x, k), lerp(l.a[1], l.y, k) + Math.sin(k * 3.14) * .6, lerp(l.a[2], z, k)).ry(l.r).rx(.3).scale(1.75 * wob, 1.75 / wob, 1.75 * wob); K.d(m, A.go ? [1, .7, .6] : null, A.go ? .35 : 0); if (R() < .1) K.v.part({ x: x + .15, y: l.y + 1, z, vy: 1, k: 14, s: .16, c: [1, .8, .3], add: .3, life: .25 }); } if (A.L.length && !A.go && S.p.rage <= 0) { const f = F[A.L[0].k]; if (f && f.beast) { const d = f.gap(p.x, p.z); const far = typeof DMY !== 'undefined' && S.D && S.D.on ? 2.4 : 4.7; if (d < far - .1) { const a = Math.atan2(p.x - f.x, p.z - f.z), n = A.L.length / this.MAX, x = p.x + Math.sin(a) * (far - d), z = p.z + Math.cos(a) * (far - d); if (n > .45) K.ring(x, z, .8 + Math.sin(t * 6) * .08, n >= 1 ? [1, .4, .3] : [1, .85, .3], .85, .12); } } } },
    pose(A, o, p) { if (!A.on) return; if (A.go) { o.mesh = null; o.mesh2 = null; o.ar = [-2.6, .3]; o.al = [-2.6, .3]; } else if (A.L.length >= 10) o.mesh = o.mesh2 = null; },
    fx(v, d) {
      const c = d.c, hot = d.tr > 1 ? c : [1, .72, .3]; if (d.k === 'stick') { ARM.puff(v, d.x, d.z + .2, 2, { s: .3, y: d.y }); if (d.n === 10) v.text(d.x, 3.8, d.z, '黏滿了，快跑！', '#ffb0a0', 28, 1); return; }
      const k = Math.min(1, (d.n || 1) / 10); ARM.star(v, d.x, d.y, d.z + .4, 1.1 + k, hot); ARM.star(v, d.x, d.y, d.z + .5, .7 + k * .5, W1, .12); ARM.puff(v, d.x, d.z + .4, 4, { s: .5 + k * .3, y: d.y, c: [1, .96, .9] }); ARM.chips(v, d.x, d.y, d.z + .3, 5, () => R() < .5 ? [1, .99, .94] : ARM.meat(), 8, .2); if (d.tr) ARM.chips(v, d.x, d.y, d.z + .3, 1 + d.tr, c, 7, .16, 14); ARM.shake(v, .08 + k * .1); ARM.knock(v, .4 + k * .5);
      if (d.last && d.n > 3) { ARM.shake(v, .34); ARM.knock(v, 1.4); ARM.ringAt(v, d.x, d.z + .8, hot); v.text(d.x, 4, d.z, d.n + ' 連爆！', '#ffcf5c', 26 + d.n * 1.4, 1); if (d.tr > 2) for (let i = 0; i < 6; i++) v.crk.push({ x: d.x + Math.sin(i) * 1.8, z: d.z + 1 + Math.cos(i) * .8, t: -i * .02, c, s: .8, r: i }); if (d.tr > 3) v.bolt(d.x, d.z + .5, c, d.tr > 4 ? 3 : 1); }
    },
    snd(s, d) { if (d.k === 'stick') { s.tone(500 + d.n * 45, 300 + d.n * 45, .07, .22, 'sine'); s.noise(700, 300, .05, .2, .8); } else { s.tone(200 + (d.i || 0) * 14, 50, .16, .5); s.noise(2200, 300, .14, .5, .7); if (d.last && d.n > 3) s.tone(80, 26, .45, .9, 'sine', .03); } },
  });

  /* ---- 10 冰刀鞋：滑出一個圈，圈裡一起凍爆 ---- */
  const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }, inside = (P2, x, z) => { let r = false; for (let i = 0, j = P2.length - 1; i < P2.length; j = i++) if (P2[i][1] > z !== P2[j][1] > z && x < (P2[j][0] - P2[i][0]) * (z - P2[i][1]) / (P2[j][1] - P2[i][1]) + P2[i][0]) r = !r; return r; };
  ARM.add({
    W: { id: 'skate', name: '冰刀鞋', dmg: 2.1, mine: 1.45, reach: 2.2, ice: 1.4, need: 4, every: 3, sup: 1.4, drop: 4, stag: .6, rage: '花式旋轉', tr: [2.6, 3, 4, 3, 1], best: '被包圍時最強，滑一圈全部凍爆', weak: '站著不動、沒空間繞就沒用', note: '滑出一個圈，圈裡的全部凍住爆開', how: '走滿 5 公里' },
    role: 'mob', stat: [3, 2, 4, 4], hs: 1.7, col: [.6, .9, 1], up: ['冰上舞', 1900], need: 5000, min: 30, unit: '公尺', get: (S, a) => a.walk, uq: { n: '冰雪女王', every: 3, k: .2, t: '每 3 圈，天上掉下一把大冰刀' }, pot: 'quake', prop: ['skate', 3],
    tiers: ['冰痕變藍，留得更亮', '鞋帶變金，凍爆噴火星', '圈裡多長一圈冰柱', '凍爆時引下落雷', '極光冰刀，滑過都是光'],
    LIFE: 3.4, init: () => ({ q: 0, P: [], ph: 0, cd: 0, spin: 0, tk: 0, flash: null }),
    geo(g, e, T, p) { for (const s of [-1, 1]) g.at(s * .17, s * .06 + .1, 0, q => ARM.geo.skate(q, T)); if (T > 3) P.gem(e, 0, .72, 0, .07, P.GW[T]); pick(g, e, p, [0, .55, -.05, .3], [0, .08, .3]); },
    step(S, p, A, dt, c) {
      const D = this, W = c.W; A.cd -= dt; for (const q of A.P) q[2] += dt; while (A.P.length && A.P[0][2] > D.LIFE) A.P.shift(); A.ph += c.v * dt; if (A.flash && (A.flash.t += dt) > .5) A.flash = null; if (!c.on) { A.q = 0; A.P = []; A.spin = 0; return; } A.q = Math.min(10, A.q + c.rate * dt); A.spin = clamp(A.spin + (c.rage ? dt * 1.2 : -dt * 3), 0, 1);
      if (c.rage) { A.P = []; A.tk += dt; if (A.tk > .32) { A.tk = 0; const L = ARM.near(S, p.x, p.z, 1.6 + 3.6 * A.spin); if (L.length) { const q = A.q; A.q = 0; L.slice(0, 12).forEach((f, i) => { ARM.pay(S, f, q * (i ? .95 : 1), { free: 1, soft: 1 }); const h = f.at(p.x, p.z); if (i < 6) ARM.say(S, W, 'cut', { x: h[0], y: h[1], z: h[2] }); }); } ARM.trees(S, p.x, p.z, 2 + 2 * A.spin, 2, 6); } return; }
      const l = A.P[A.P.length - 1]; if (!l || Math.hypot(p.x - l[0], p.z - l[1]) > .3) { const n = [p.x, p.z, 0]; if (l && A.P.length > 7) for (let i = 0; i < A.P.length - 6; i++) if (cross(A.P[i], A.P[i + 1], l, n)) { const G = A.P.slice(i + 1); let len = 0; for (let k = 1; k < G.length; k++) len += Math.hypot(G[k][0] - G[k - 1][0], G[k][1] - G[k - 1][1]); if (len < 3) break; D.close(S, W, A, p, G); A.P = []; break; } A.P.push(n); }
      if (!c.mv && A.cd <= 0) { const f = ARM.near(S, p.x, p.z, W.reach)[0], tr = f ? null : ARM.tree(S, p.x, p.z, 2.2); if (f && A.q > 1) { A.cd = .8; p.swing = 1; const q = Math.min(A.q, 2); A.q = 0; ARM.pay(S, f, q * .5, { free: 1, soft: 1 }); const h = f.at(p.x, p.z); ARM.say(S, W, 'cut', { x: h[0], y: h[1], z: h[2] }); } else if (tr) { A.cd = .5; p.swing = 1; ARM.trees(S, p.x, p.z, 2.6, 3, 3); } }
    },
    close(S, W, A, p, G) { let cx = 0, cz = 0; for (const q of G) { cx += q[0]; cz += q[1]; } cx /= G.length; cz /= G.length; let rr2 = 0; for (const q of G) rr2 = Math.max(rr2, Math.hypot(q[0] - cx, q[1] - cz)); const L = ARM.foes(S).filter(f => f.beast ? inside(G, f.x, f.z) || f.gap(cx, cz) < rr2 + .4 : inside(G, f.x, f.z) || G.some(q => Math.hypot(q[0] - f.x, q[1] - f.z) < f.r + .5)), q = A.q; let sup = 0; A.flash = { G: G.map(k => [k[0], k[1]]), t: 0 }; const n = ARM.trees(S, cx, cz, rr2 + .5, 6, 8); if (L.length || n) { A.q = 0; if (n) S.charge(W); L.slice(0, 14).forEach((f, i) => { const r = ARM.pay(S, f, q * (f.beast ? .87 : i ? .95 : 1), { x: cx, z: cz, free: i > 0, soft: i > 0, ice: 1.2 }); if (!i) sup = r; f.push(0, 0); }); } ARM.say(S, W, 'loop', { x: cx, z: cz, r: rr2, n: L.length, sup, b: L.some(f => f.beast) }); },
    draw(K, A, S, p, t) { if (!A.on) return; const { X, G } = K, T = S.wtier('skate'), c = TCOL.skate[T], P2 = A.P; for (let i = 0; i < P2.length; i++) { const q = P2[i], a = Math.min(1, (this.LIFE - q[2]) * 1.2); G.dec(q[0], .045, q[1], .85, .85, 0, 0, .3, .66, 1, .95 * a, .1); G.dec(q[0], .05, q[1], .34, .34, 0, 0, 1, 1, 1, .9 * a, .2); } if (P2.length > 12) { const q = P2[0]; if (Math.hypot(q[0] - p.x, q[1] - p.z) < 3.4) K.ring(q[0], q[1], .5, [.4, 1, .6], .9, .16); } if (A.flash) for (const q of A.flash.G) G.dec(q[0], .06, q[1], .9 * (1 - A.flash.t * 1.6), .9 * (1 - A.flash.t * 1.6), 0, 0, 1, 1, 1, .9, .5); if (A.spin > .02) { const r = 1.6 + 3.6 * A.spin; K.ring(p.x, p.z, r, c, .9, .06); K.disc(p.x, p.z, r, c, .22); for (let i = 0; i < 10; i++) { const a = t * 7 + i * .628; X.reset().move(p.x + Math.sin(a) * r * .92, 0, p.z + Math.cos(a) * r * .92).ry(a).scale(.7, .75, .7); K.d(K.M.spike, null, .25); } } for (const s of [-1, 1]) { const rot = A.spin > 0 ? t * 16 : p.rot; X.reset().move(p.x, .02, p.z).ry(rot).move(s * .2, Math.max(0, Math.sin(A.ph * 1.3 + (s > 0 ? 0 : 3.14))) * .12, s * Math.sin(A.ph * 1.3) * .22).scale(1.25); K.d(K.put('skate', T)); } },
    pose(A, o, p, t) { if (!A.on) return; o.mesh = null; o.mesh2 = null; const s = Math.sin(A.ph * 1.3); if (A.spin > 0) { o.ar = [-2.9, .15]; o.al = [-2.9, .15]; return { y: .3, rot: t * 16 }; } o.ar = [s * .5, 1.2]; o.al = [-s * .5, 1.2]; o.lean = .2; return { y: .3 }; },
    fx(v, d) {
      const c = d.c, icy = [.72, .94, 1], hot = d.tr > 1 ? c : icy; if (d.k === 'cut') { ARM.star(v, d.x, d.y, d.z + .3, .9, hot); ARM.chips(v, d.x, d.y, d.z + .3, 4, () => R() < .6 ? icy : ARM.meat(), 6, .16); ARM.knock(v, .3); return; }
      const n = Math.max(6, Math.round(d.r * 6)); for (let i = 0; i < Math.min(16, n); i++) { const a = i * 2.4, r = d.r * Math.sqrt((i + .5) / Math.min(16, n)) * .9; v.crk.push({ x: d.x + Math.sin(a) * r, z: d.z + Math.cos(a) * r, t: -.02 * i * .5, c: hot, s: .75 + d.tr * .05, r: i }); } ARM.ringAt(v, d.x, d.z, hot); ARM.shake(v, d.n ? .16 + Math.min(.16, d.n * .02) : .04); if (!d.n) return; ARM.knock(v, 1); ARM.chips(v, d.x, .8, d.z, 14 + d.n * 2, icy, 8, .24); if (d.tr > 1) ARM.chips(v, d.x, .8, d.z, 6 + d.tr, c, 8, .18, 14); if (d.n > 2 || d.sup) v.text(d.x, 3, d.z, d.n > 2 ? '一圈凍 ' + d.n + ' 隻！' : '凍爆！', '#a5ecff', 26 + Math.min(12, d.n), 1); if (d.sup && d.tr > 3) v.bolt(d.x, d.z, c, d.tr > 4 ? 3 : 1);
    },
    snd(s, d) { if (d.k === 'cut') { s.noise(5200, 2600, .07, .22, 2); return; } s.noise(4200, 900, .3, d.n ? .6 : .25, .8); [1500, 2100, 2800].forEach((f, i) => s.tone(f, f * .7, .14, .1, 'triangle', i * .03)); if (d.n) s.tone(130, 36, .3, .75, 'sine', .03); },
  });

  /* ---- 11 漩渦湯鍋：丟一口鍋，把附近的都吸進去煮 ---- */
  ARM.add({
    W: { id: 'kettle', name: '漩渦湯鍋', dmg: 1.5, mine: 1.05, reach: 6.2, ice: .95, need: 5, every: 3, sup: 1.4, drop: 4, stag: .4, rage: '滿漢大鍋', tr: [5, 4, 3, 3, 1.05], best: '最會聚怪，吸成一堆一起煮', weak: '打單獨一隻王比較慢', note: '丟出一口鍋，四周的小怪全吸過來煮', how: '大火鍋煮到 10 級' },
    role: 'mob', stat: [2, 4, 2, 4], hs: .62, col: [1, .75, .45], up: ['火候', 2300], need: 10, min: 34, unit: '級', get: S => S.s.pot, uq: { n: '加湯不加價', every: 3, k: .2, t: '每煮完 3 鍋，天上再倒下一口鍋' }, pot: 'chase', prop: ['kettle', 3],
    tiers: ['湯冒藍煙', '鍋邊變金，煮好噴火星', '吸得更遠，煮好長出冰柱', '煮好時引下落雷', '極光湯鍋，湯會發光'],
    init: () => ({ q: 0, st: 0, t: 0, x: 0, z: 0, tk: 0, b: 0, a: [0, 0, 0] }),
    geo(g, e, T, p) { ARM.geo.kettle(g, T); g.at(0, .74, 0, q => ARM.geo.swirl(q)); if (T > 3) P.gem(e, 0, 1.1, 0, .13, P.GW[T]); if (p[0] !== '-') e.at(0, .5, 0, q => q.torus(1.05, .04, P.PK[p[0]], 20, 4)); if (p[1] !== '-') P.gem(e, 0, .1, 1.0, .12, P.PK[p[1]]); },
    step(S, p, A, dt, c) {
      const W = c.W, pc = Math.min(1.6, c.pace), T = c.tier; if (!c.on) { A.st = 0; A.q = 0; A.b = 0; return; } A.q = Math.min(3.2, A.q + c.rate * dt); A.b = clamp(A.b + (c.rage ? dt * 3 : -dt * 3), 0, 1); A.t += dt;
      if (A.st === 0) { const L = ARM.near(S, p.x, p.z, W.reach), tr = L.length ? null : ARM.tree(S, p.x, p.z, W.tr[0]); if (!L.length && !tr || A.t < .22) return; /* 丟到怪最多的地方 */ let b = L[0] || tr, bn = -1; for (const f of L.slice(0, 8)) { let n = 0; for (const g of L) if (Math.hypot(g.x - f.x, g.z - f.z) < 3) n++; if (n > bn) { bn = n; b = f; } } let x = b.x, z = b.z; if (b.beast) { const a = Math.atan2(p.x - b.x, p.z - b.z), h = b.at(p.x, p.z); x = h[0] + Math.sin(a) * 1.1; z = h[2] + Math.cos(a) * 1.1; } A.st = 1; A.t = 0; A.x = x; A.z = z; A.a = [p.x, 1.6, p.z]; p.swing = 1; p.rot = Math.atan2(x - p.x, z - p.z); ARM.say(S, W, 'throw', { x: p.x, z: p.z }); return; }
      if (A.st === 1) { if (A.t > .3) { A.st = 2; A.t = 0; A.tk = 0; ARM.say(S, W, 'land', { x: A.x, z: A.z }); } return; }
      if (c.rage && A.st === 2) { A.t = Math.min(A.t, .5); const f = ARM.near(S, A.x, A.z, 7)[0]; if (f && f.small) { const k = Math.min(1, dt * 1.6); A.x = lerp(A.x, f.x, k); A.z = lerp(A.z, f.z, k); } }
      const R0 = (T > 2 ? 4.6 : 4) + 4 * A.b, r1 = 1.7 + 1.9 * A.b; for (const f of ARM.foes(S)) { if (!f.small) continue; const dx = A.x - f.x, dz = A.z - f.z, d = Math.hypot(dx, dz); if (d < R0 && d > .5) { const v = 4.2 + 3 * A.b; f.push(dx / d * v + dz / d * 1.6, dz / d * v - dx / d * 1.6); } }
      A.tk -= dt * pc; const T2 = 1.7 / pc, end = A.t > T2; if (A.tk > 0 && !end) return; A.tk = .3; const H = ARM.near(S, A.x, A.z, r1), tr = ARM.trees(S, A.x, A.z, 2.4, 2, 5), q = A.q; if (H.length) { A.q = 0; let sup = 0; H.slice(0, 12).forEach((f, i) => { const r = ARM.pay(S, f, q * (f.beast ? .87 : i ? .95 : 1), { x: A.x, z: A.z, free: !end || i > 0, soft: !end || i > 0 }); if (!i) sup = r; }); ARM.say(S, W, end ? 'serve' : 'boil', { x: A.x, z: A.z, n: H.length, sup, big: A.b }); } else if (tr) { if (end) S.charge(W); ARM.say(S, W, 'boil', { x: A.x, z: A.z, n: 0, big: 0 }); } if (end) { A.st = 0; A.t = 0; }
    },
    draw(K, A, S, p, t) { if (!A.on || !A.st) return; const { X } = K, T = S.wtier('kettle'), c = T ? TCOL.kettle[T] : [1, .72, .38], s = 1.05 + 1.05 * A.b; if (A.st === 1) { const k = Math.min(1, A.t / .3); X.reset().move(lerp(A.a[0], A.x, k), lerp(A.a[1], 0, k) + Math.sin(k * 3.14) * 1.8, lerp(A.a[2], A.z, k)).rx(k * 6.28).scale(s * (.5 + .5 * k)); K.d(K.put('kettle', T)); return; } const w = 1 + Math.sin(t * 16) * .03; X.reset().move(A.x, .1, A.z).ry(Math.atan2(p.x - A.x, p.z - A.z) * .3).scale(s * w, s / w, s * w); K.d(K.put('kettle', T)); X.move(0, .74, 0).ry(t * 6); K.d(K.put('swirl'), null, T > 4 ? .6 : .3); const R0 = (T > 2 ? 4.6 : 4) + 4 * A.b; for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const f = ((i / 9 + t * .7) % 1), r = s + (R0 - s) * (1 - f), a = k * 2.094 + t * 1.5 + f * 2.6; K.G.dec(A.x + Math.sin(a) * r, .05, A.z + Math.cos(a) * r, .85, .45, 0, 0, 1, .55, .15, .85 * f, 0, 0); } if (R() < .4) K.v.part({ x: A.x + (R() - .5) * s, y: .9 * s, z: A.z + (R() - .5) * s, vy: 1.4 + R(), k: 10, s: .35 * s, c: T ? c : [1, .95, .88], a: .5, life: .6, grow: 1.2 }); },
    pose(A, o, p) { if (!A.on) return; if (A.st) { o.mesh = null; o.mesh2 = null; o.ar = o.al = p.swing > .2 ? [-1.4, .2] : [-2.3 + Math.sin(A.t * 12) * .2, .6]; } else { o.ar = [-2.7, .2]; o.al = [-2.7, .2]; } },
    fx(v, d) {
      const c = d.c, hot = d.tr > 1 ? c : [1, .75, .4], b = 1 + (d.big || 0) * .8; if (d.k === 'throw') return; if (d.k === 'land') { ARM.puff(v, d.x, d.z, 8, { s: .6 }); ARM.shake(v, .08); return; } if (d.k === 'boil') { ARM.chips(v, d.x, .9 * b, d.z, 4, () => R() < .5 ? [1, .7, .4] : ARM.meat(), 5 * b, .16); if (d.n) { ARM.star(v, d.x, 1 * b, d.z + .4, .8 * b, hot); ARM.knock(v, .25); } return; }
      ARM.shake(v, .2); ARM.knock(v, .9); ARM.ringAt(v, d.x, d.z, hot); ARM.star(v, d.x, 1.2, d.z + .5, 2, hot); ARM.puff(v, d.x, d.z, 10, { s: .7, y: .9, c: [1, .95, .88] }); ARM.chips(v, d.x, 1.1, d.z, 14, () => R() < .5 ? [1, .65, .35] : ARM.meat(), 9, .22); if (d.tr > 1) ARM.chips(v, d.x, 1.1, d.z, 4 + d.tr, c, 8, .18, 14); if (d.n > 2) v.text(d.x, 3, d.z, '煮好 ' + d.n + ' 份！', '#ffcf8a', 27, 1); if (d.tr > 2) for (let i = 0; i < 6; i++) v.crk.push({ x: d.x + Math.sin(i * 1.05) * 1.6, z: d.z + Math.cos(i * 1.05) * 1.4, t: -i * .015, c, s: .7, r: i }); if (d.sup && d.tr > 3) v.bolt(d.x, d.z, c, d.tr > 4 ? 3 : 1);
    },
    snd(s, d) { if (d.k === 'throw') s.noise(500, 1500, .14, .25, 1); else if (d.k === 'land') { s.tone(240, 120, .2, .5, 'triangle'); s.tone(760, 720, .25, .12, 'triangle'); } else if (d.k === 'boil') { s.tone(300 + R() * 200, 520, .07, .16); s.noise(900, 400, .08, .2, .7); } else { s.tone(130, 40, .32, .8); s.noise(2400, 400, .25, .5, .7); s.tone(880, 1320, .12, .14, 'triangle', .05); } },
  });

  /* ---- 12 雷雲風箏：風箏飛在你跑的反方向，雷會一隻跳一隻 ---- */
  ARM.add({
    W: { id: 'kite', name: '雷雲風箏', dmg: 1.52, mine: 1.05, reach: 7.4, ice: .9, need: 18, every: 6, sup: 1.8, drop: 3, stag: .3, rage: '大雷雨', tr: [6, 4, 3, 2, 1], best: '不用靠近，怪越密雷跳越多', weak: '風箏飛反方向，要練一下', note: '你往左跑，風箏就飛到右邊打雷', how: '連續打倒 10 隻巨獸沒倒下' },
    role: 'mob', stat: [4, 5, 2, 3], hs: 1.15, col: [1, .9, .4], up: ['追風術', 2900], need: 10, min: 46, unit: '隻', get: (S, a) => a.row, uq: { n: '雷神的線', every: 8, k: .53, t: '每 8 下，天上掉下一隻大風箏' }, pot: 'chase', prop: ['kite', 3], LEN: 5.2,
    tiers: ['雷變藍，線會發光', '風箏鑲金邊，打中爆火星', '雷多跳兩隻', '第六下引下大落雷', '極光風箏，整片天都是光'],
    init(S) { const p = S.p; return { q: 0, cd: 0, a: p.rot, x: p.x + Math.sin(p.rot) * 4, z: p.z + Math.cos(p.rot) * 4, Z: [], tk: 0 }; },
    geo(g, e, T, p) { g.at(0, .62, 0, q => q.tf(k => k.scale(.95), v => ARM.geo.kite(v, T))); if (T > 2) P.gem(e, 0, 1.28, 0, .07, P.GW[T]); pick(g, e, p, [0, .62, 0, .5], [0, .05, .08]); },
    step(S, p, A, dt, c) {
      const W = c.W, pc = c.pace; for (const z of A.Z) z.t += dt; A.Z = A.Z.filter(z => z.t < .16); if (!c.on) { A.q = 0; A.x = p.x + Math.sin(A.a) * 2; A.z = p.z + Math.cos(A.a) * 2; return; } A.q = Math.min(2.6, A.q + c.rate * dt); A.cd -= dt * pc;
      /* 跑起來風箏拖到反方向，停下來才慢慢飄去找怪 */ if (c.mv) A.a = angLerp(A.a, Math.atan2(-c.dx, -c.dz), Math.min(1, dt * 5)); A.l = A.l || this.LEN; let far = this.LEN; if (!c.mv) { const f = ARM.near(S, p.x, p.z, W.reach)[0] || ARM.tree(S, p.x, p.z, W.tr[0]); if (f) { A.a = angLerp(A.a, flat(p.x, p.z, f), Math.min(1, dt * 1.8)); far = clamp(Math.hypot(f.x - p.x, f.z - p.z) - (f.beast ? 2 : 0), 1.8, this.LEN); } } A.l = lerp(A.l, far, Math.min(1, dt * 3)); const f0 = ARM.near(S, A.x, A.z, 3.2)[0], tx = p.x + Math.sin(A.a) * A.l, tz = p.z + Math.cos(A.a) * A.l, k = Math.min(1, dt * 7); A.x = lerp(A.x, tx, k); A.z = lerp(A.z, tz, k);
      if (c.rage) { A.tk += dt; if (A.tk < .4) return; A.tk = 0; const L = ARM.near(S, p.x, p.z, 9).slice(0, 14); if (!L.length) return; const q = A.q; A.q = 0; L.forEach((f, i) => { ARM.pay(S, f, q * (i ? .95 : 1), { free: 1, soft: 1 }); const h = f.at(p.x, p.z); if (i < 8) ARM.say(S, W, 'storm', { x: f.beast ? h[0] + (R() - .5) * 2 : f.x, y: h[1], z: h[2], i }); }); return; }
      if (A.cd > 0) return; if (!f0) { const tr = ARM.tree(S, A.x, A.z, 2.6); if (tr) { A.cd = .5; A.q = 0; ARM.trees(S, tr.x, tr.z, 2, 3, 3); S.charge(W); const h = [tr.x, 1.4, tr.z]; A.Z.push({ a: [A.x, 2.9, A.z], b: h, t: 0, w: 4 }); ARM.say(S, W, 'zap', { x: h[0], y: 1.4, z: h[2], n: 1, i: 0 }); } return; }
      A.cd = .5; const q = A.q, n = 5 + (c.tier > 2 ? 2 : 0), hit = [f0]; A.q = 0; while (hit.length < n) { const l = hit[hit.length - 1], g = ARM.near(S, l.x, l.z, 3).find(f => f.small && !hit.includes(f) && !hit.some(h => h.key === f.key)); if (!g) break; hit.push(g); } let from = [A.x, 2.9, A.z], sup = 0; hit.forEach((f, i) => { const h = f.at(A.x, A.z), r = ARM.pay(S, f, q * (i ? .95 : 1), { x: A.x, z: A.z, free: i > 0, soft: i > 0 }); if (!i) sup = r; A.Z.push({ a: from, b: h, t: -i * .025, w: i ? 2.8 : 4.4 }); from = h; ARM.say(S, W, 'zap', { x: h[0], y: h[1], z: h[2], n: hit.length, i, sup: r }); });
    },
    draw(K, A, S, p, t) { if (!A.on) return; const { X } = K, T = S.wtier('kite'), c = T ? TCOL.kite[T] : [1, .88, .25], bob = Math.sin(t * 2.4) * .2, y = 4.0 + bob, h = [p.x + Math.cos(p.rot) * .4, 1.4, p.z - Math.sin(p.rot) * .4]; K.line(h, [A.x, y - .3, A.z], .7, T ? c : W1); X.reset().move(A.x, y, A.z).ry(Math.sin(t) * .2).rx(-.7).rz(Math.sin(t * 1.7) * .2 - Math.sin(A.a) * .3).scale(1.25); K.d(K.put('kite', T), null, T > 4 ? .15 : 0); const st = S.p.rage > 0; X.reset().move(A.x + (st ? 0 : .1), 2.95 + bob * .5, A.z + .1).rx(-.35).scale(st ? 2 : 1); K.d(K.put('cloud'), st ? [.8, .75, 1] : null, A.Z.length ? .25 : 0); K.ring(A.x, A.z, 1.7 + Math.sin(t * 5) * .1, c, .45, .07); for (const z of A.Z) if (z.t >= 0) zig(K, z.a, z.b, z.w * (1 - z.t * 3), c); },
    pose(A, o) { if (!A.on) return; const M = ARM.by.kite; if (M.vm) o.mesh = [M.vm.arm('reel', M.vt), M.vm.arm('reel', M.vt)]; o.mesh2 = null; o.hs = 1.2; o.ar = [-1.7, -.2]; o.al = [-1.6, -.3]; o.lean = -.12; },
    fx(v, d) {
      const c = d.tr ? d.c : [1, .9, .4]; if (d.k === 'storm') { v.bolt(d.x, d.z + .3, c, d.i < 3 ? 2 : 1); ARM.star(v, d.x, d.y, d.z + .3, 1.2, c); ARM.chips(v, d.x, d.y, d.z + .3, 3, c, 6, .16, 14); if (!d.i) { ARM.shake(v, .14); ARM.knock(v, .6); } return; }
      ARM.star(v, d.x, d.y, d.z + .3, d.i ? .9 : 1.3, c); ARM.chips(v, d.x, d.y, d.z + .3, d.i ? 3 : 5, () => R() < .5 ? c : ARM.meat(), 6, .16); ARM.knock(v, .25); if (!d.i) ARM.shake(v, .06); if (d.tr > 1) ARM.chips(v, d.x, d.y, d.z + .3, 2, c, 6, .15, 14); if (d.sup) { ARM.shake(v, .16); ARM.ringAt(v, d.x, d.z + .5, c); if (d.tr > 3) v.bolt(d.x, d.z + .5, c, 3); if (d.n > 3) v.text(d.x, 3.4, d.z, d.n + ' 連鎖！', '#ffe27a', 25, .8); }
    },
    snd(s, d) { if (d.i > 2) return; s.noise(6200, 1400, .09, .4, .9); s.tone(1800, 200, .08, .16, 'sawtooth'); if (d.sup || d.k === 'storm') s.tone(100, 36, .3, .6, 'triangle', .02); },
  });
}
if (typeof View !== 'undefined') { const o = View.prototype.render; View.prototype.render = function (...a) { const f = ARM.by.kite; f.vm = this.M; f.vt = this.sim.wtier('kite'); return o.apply(this, a); }; }
/* ================= 第三輪兩把：小企鵝哨、火箭雪橇 ================= */
{
  const C = hex, W1 = [1, 1, 1], iron = C(0x5d6480), ironL = C(0x8b94b4), gold = C(0xffc94d), red = C(0xe2574c), teal = C(0x2fb8a6), coral = C(0xff6b57), cream = C(0xfff3dc), dark = C(0x2a2740);
  const P = ARM.pal, mt = (c, T, k = .6) => T ? mixC(c, P.MT[T], k) : c, eyes = ARM.eyes, flat = (x, z, f) => Math.atan2(f.x - x, f.z - z), fire = [1, .62, .25];
  const pick = (g, e, p, a, b) => { if (p[0] !== '-') e.at(a[0], a[1], a[2], q => q.tf(k => k.rx(1.5708), v => v.torus(a[3], .022, P.PK[p[0]], 16, 4))); if (p[1] !== '-') P.gem(e, ...b, .07, P.PK[p[1]]); };
  Object.assign(ARM.geo, {
    whis(g, T = 0) { const b = mt(gold, T, .5); g.at(0, .1, 0, q => q.tf(x => x.rx(1.5708), v => v.cyl(.17, .17, .18, b, 16, .03))); g.at(.17, .19, 0, q => q.box(.32, .14, .15, b, .03)); g.at(.35, .19, 0, q => q.box(.07, .16, .17, red, .02)); g.at(.03, .285, 0, q => q.box(.1, .04, .1, dark, .01)); eyes(g, .13, .09, .07, .55); g.at(0, .06, .1, q => q.ball(.035, .022, .02, coral, 6)); g.at(-.21, .1, 0, q => q.tf(x => x.rx(1.5708), v => v.torus(.055, .017, ironL, 9, 4))); if (T > 2) for (const s of [-1, 1]) g.at(-.05, .27, s * .06, q => q.tf(x => x.rx(s * .5).rz(.3), v => v.cone(.04, .14, P.GW[T], 5))); },
    flame(g) { g.at(0, 0, 0, q => q.lathe([[0, 1], [.1, .62], [.17, .3], [.15, .08], [0, 0]], W1, 8)); },
    sled(g, T = 0) {
      const r = mt(red, T, .5), k = T > 1 ? P.MT[T] : gold, tk = mt(C(0xf4f0e2), T, .25);
      for (const s of [-1, 1]) { g.tube([[s * .36, .05, -.95, .05], [s * .36, .05, .7, .05], [s * .36, .16, 1.02, .05], [s * .36, .42, 1.14, .045], [s * .36, .56, 1.02, .02]], k, 7); for (const z of [-.6, .1, .6]) g.at(s * .36, .16, z, q => q.box(.07, .24, .07, iron, .02)); }
      for (let i = 0; i < 4; i++) g.at(-.3 + i * .2, .32, -.05, q => q.box(.17, .08, 1.7, i % 2 ? r : mixC(r, dark, .12), .03, 1)); g.at(0, .5, .86, q => q.tf(x => x.rx(-.5), v => v.box(.82, .5, .1, r, .05, 1))); g.at(0, 0, 0, q => q.tf(x => x.move(0, .5, .93).rx(-.5), v => { eyes(v, .06, .02, .18, 1.2); v.at(0, -.1, .03, w => w.ball(.09, .04, .03, cream, 7)); }));
      for (const s of [-1, 1]) g.at(s * .3, .5, -.72, q => { q.tf(x => x.rx(-1.5708), v => { v.cyl(.15, .15, .75, tk, 12, .04); v.at(0, -.44, 0, w => w.cyl(.2, .12, .16, iron, 12, .02)); v.at(0, .12, 0, w => w.cyl(.16, .16, .1, teal, 12, .01)); }); q.at(0, 0, .36, w => w.tf(x => x.rx(1.5708), v => v.cone(.15, .28, T > 2 ? P.GW[T] : teal, 12))); if (T > 3) q.at(s * .16, .1, -.1, w => w.tf(x => x.rz(-s * .9), v => v.slab([[-.02, -.2], [.02, .2], [.26, -.22]], .04, P.GW[T]))); });
    },
  });

  ARM.geo.flame.flat = 1;

  /* ---- 6 小企鵝哨：吹一聲，小企鵝自己跑去爬到身上敲；你可以站遠遠的 ---- */
  const SL = [[1.75, 1.7, 4.4], [-1.75, 1.7, 4.4], [.7, 3.4, 4.0], [-.8, 3.1, 4.1], [2.6, 3.2, 3.2], [-2.6, 3.2, 3.2]];
  ARM.add({
    W: { id: 'whis', name: '小企鵝哨', dmg: 1.74, mine: 1.05, reach: 7.5, ice: 1, need: 18, every: 14, sup: 2, drop: 3, stag: .4, rage: '疊羅漢', tr: [6, 4, 3, 2, 1], best: '小企鵝自己打，你可以專心躲', weak: '被紅圈掃到會飛走，要等牠回來', note: '吹哨派小企鵝去打，你別站在牠們旁邊', how: '隊員有 20 名' },
    role: 'mob', stat: [4, 5, 2, 3], hs: .75, col: [1, .85, .4], up: ['集合口令', 1700], need: 20, min: 32, unit: '名', get: S => Math.max(S.s.fighters || 0, S.crew || 0), uq: { n: '緊急集合', every: 16, k: .5, t: '每 16 下，天上掉下一支大哨子' }, pot: 'chase', prop: ['whis', 3],
    tiers: ['小企鵝圍上藍圍巾', '哨子鑲金，敲中爆火星', '多一隻小企鵝', '第十四下引下落雷', '再多一隻，敲中有極光'],
    N: T => 4 + (T > 2 ? 1 : 0) + (T > 4 ? 1 : 0),
    init(S) { const p = S.p; return { P: [], bl: 0, ch: 0, wt: 0, hop: 0, tw: null, px: p.x, pz: p.z }; },
    geo(g, e, T, p) { g.tf(k => k.scale(1.5), q => ARM.geo.whis(q, T)); pick(g, e, p, [0, .15, 0, .34], [-.32, .15, 0]); },
    step(S, p, A, dt, c) {
      const W = c.W, D = this, n = D.N(c.tier); while (A.P.length < n) { const i = A.P.length; A.P.push({ st: 'home', x: p.x - Math.sin(p.rot) * (1 + i * .3), z: p.z - Math.cos(p.rot) * (1 + i * .3), y: 0, rot: p.rot, q: 0, cd: i * .12, t: 0, w: 0, i }); } A.P.length = n; A.bl = Math.max(0, A.bl - dt * 1.6); A.ch -= dt; A.wt -= dt; const F = c.on ? ARM.foes(S) : [], L = F.map(f => [f.gap(p.x, p.z), f]).filter(q => q[0] < W.reach).sort((a, b) => a[0] - b[0]).map(q => q[1]), tr = c.on && !L.length ? ARM.tree(S, p.x, p.z, W.tr[0]) : null;
      const to = (m, x, z, v, stop = .15) => { const dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz), s = Math.min(l, v * dt); if (l > stop) { m.x += dx / l * s; m.z += dz / l * s; m.rot = angLerp(m.rot, Math.atan2(dx, dz), Math.min(1, dt * 12)); m.w += s; m.mv = 1; return false; } m.mv = 0; return true; };
      /* 大招：全部疊成一座塔，一跳一跳壓過去 */
      if (c.rage) {
        if (!A.tw) { const f = L[0]; A.tw = { x: p.x, z: p.z + 1, y: 0, t: 0, a: [p.x, p.z + 1], b: null, sq: 0 }; ARM.say(S, W, 'blow', { x: p.x, z: p.z, big: 1 }); void f; } const T = A.tw; T.t += dt; T.sq = Math.max(0, T.sq - dt * 4); A.q = Math.min(4, (A.q || 0) + c.rate * dt); if (!T.b) { if (T.t < .16) return; const f = L[0]; if (!f) { T.x = lerp(T.x, p.x, dt * 3); T.z = lerp(T.z, p.z + 1.2, dt * 3); return; } const h = f.beast ? f.at(p.x, p.z) : [f.x, 0, f.z]; T.a = [T.x, T.z]; T.b = [h[0], h[2] + (f.beast ? .9 : 0)]; T.t = 0; return; }
        const k = Math.min(1, T.t / .5); T.x = lerp(T.a[0], T.b[0], k); T.z = lerp(T.a[1], T.b[1], k); T.y = Math.sin(k * 3.1416) * 3.2; if (k < 1) return; T.y = 0; T.b = null; T.t = 0; T.sq = 1; const q = A.q; A.q = 0; const H = ARM.near(S, T.x, T.z, 2.9).slice(0, 14); H.forEach((f, i) => { ARM.pay(S, f, q * (i ? .95 : 1), { free: 1, soft: 1, x: T.x, z: T.z }); f.push((f.x - T.x) * 2, (f.z - T.z) * 2); }); ARM.trees(S, T.x, T.z, 3, 5, 6); ARM.say(S, W, 'stomp', { x: T.x, z: T.z, n: H.length }); return;
      } if (A.tw) { for (const m of A.P) { m.x = A.tw.x + (R() - .5) * 2; m.z = A.tw.z + R(); m.y = 0; m.st = 'home'; m.k = m.tree = null; } A.tw = null; }
      let send = 0; for (const m of A.P) {
        m.t += dt; m.cd -= dt * c.pace; /* 傳送、過橋：直接跟上來 */ if (Math.hypot(p.x - m.x, p.z - m.z) > 15) { m.x = p.x - Math.sin(p.rot) * 1.5 + (m.i % 3 - 1) * .5; m.z = p.z - Math.cos(p.rot) * 1.5; m.y = 0; m.st = 'home'; m.k = m.tree = null; }
        if (m.st === 'ko') { const k = Math.min(1, m.t / .7); m.y = Math.sin(k * 3.14) * 2.6; if (k < 1) { m.x += m.vx * dt; m.z += m.vz * dt; } else if (m.t > 3) m.st = 'home'; continue; }
        const f = m.k && F.find(q => q.key === m.k), T0 = m.tree && m.tree.st === 'up' && m.tree.hp > 0 && tr ? m.tree : null;
        /* 換目標：先挑沒人顧的 */
        if (!f && !T0) { m.k = m.tree = null; m.q = Math.min(m.q, c.rate / n * .5); if (L.length) { const cnt = q => A.P.filter(o => o !== m && o.k === q.key).length, B = L.slice(0, 8).sort((a, b) => cnt(a) - cnt(b))[0]; m.k = B.key; if (m.st === 'home') send++; m.st = 'run'; } else if (tr) { m.tree = tr; if (m.st === 'home') send++; m.st = 'run'; } else m.st = 'home'; }
        const g = m.k && F.find(q => q.key === m.k); if ((m.k || m.tree) && Math.hypot(p.x - m.x, p.z - m.z) > 12) { m.k = m.tree = null; m.st = 'home'; }
        if (m.st === 'home') { m.y = lerp(m.y, 0, Math.min(1, dt * 8)); const a = p.rot + 3.1416 + (m.i - (n - 1) / 2) * .5; to(m, p.x + Math.sin(a) * 1.5, p.z + Math.cos(a) * 1.5, 9, .25); continue; }
        const s = S.b.size, o = SL[m.i % 6], tx = g ? g.beast ? g.x + o[0] * s : g.x + Math.sin(m.i * 1.7) * (g.r + .4) : m.tree ? m.tree.x + Math.sin(m.i * 1.3) * .9 : p.x, tz = g ? g.beast ? g.z + o[2] * s : g.z + Math.cos(m.i * 1.7) * (g.r + .4) : m.tree ? m.tree.z + .3 + Math.cos(m.i * 1.3) * .7 : p.z, ty = g && g.beast ? o[1] * s : 0;
        if (m.st === 'run') { m.q = Math.min(m.q + c.rate / n * dt, c.rate / n * .9); const near = Math.hypot(tx - m.x, tz - m.z); m.y = lerp(m.y, 0, Math.min(1, dt * 8)); if (to(m, tx, tz, 11, ty ? 1.4 : .25)) { m.st = 'on'; m.t = 0; m.cd = Math.min(m.cd, .1); } void near; continue; }
        /* 掛在身上敲 */
        const k = Math.min(1, dt * 12); m.x = lerp(m.x, tx, k); m.z = lerp(m.z, tz, k); m.y = lerp(m.y, ty, k); m.mv = 0; m.rot = angLerp(m.rot, g ? g.beast ? 3.1416 : flat(m.x, m.z, g) : flat(m.x, m.z, m.tree), Math.min(1, dt * 10)); m.q = Math.min(m.q + c.rate / n * dt, c.rate / n * 1.5); m.bk = Math.max(0, (m.bk || 0) - dt * 4);
        if (g && g.beast) { let hit = 0; for (const h of S.hazards) if (!h.done && h.T - h.t < dt * 1.5 && Math.hypot(m.x - h.x, m.z + .5 - h.z) < h.r + .2) hit = 1; if (hit) { m.st = 'ko'; m.t = 0; m.k = null; m.q = 0; const a = R() * 2 - 1; m.vx = a * 5; m.vz = 5 + R() * 3; ARM.say(S, W, 'ko', { x: m.x, y: m.y, z: m.z }); continue; } }
        if (m.cd > 0) continue; m.cd = .5; m.bk = 1; if (!g) { ARM.trees(S, m.tree.x, m.tree.z, .4, 1, 1); if (A.ch <= 0) { A.ch = .5; S.charge(W); } ARM.say(S, W, 'tap', { x: m.x, y: .9, z: m.z, tree: 1 }); continue; }
        const first = A.ch <= 0; if (first) A.ch = .5; const q = m.q; m.q = 0; const sup = ARM.pay(S, g, q, { x: m.x, z: m.z, free: !first }); if (g.small) ARM.near(S, g.x, g.z, 1.5).filter(e => e.key !== g.key && e.small).slice(0, 3).forEach(e => ARM.pay(S, e, q * .85, { free: 1, soft: 1 })); g.push((g.x - m.x) * 1.5, (g.z - m.z) * 1.5); ARM.say(S, W, 'tap', { x: m.x, y: m.y + .7, z: m.z + (g.beast ? 0 : .2), sup });
      }
      if (send && A.wt <= 0) { A.wt = 1.2; A.bl = 1; ARM.say(S, W, 'blow', { x: p.x, z: p.z }); }
    },
    draw(K, A, S, p, t) {
      const v = K.v, T = S.wtier('whis'), sc = T ? TCOL.whis[T] : [.9, .35, .3], peng = View.prototype.peng, one = (x, y, z, rot, i, o) => peng.call(v, x, y, z, rot, { s: .92, tint: PG[i % 6], hat: 'hatBean', hc: BEAN[(i * 2 + 1) % 6], scarf: sc, ph: i, ...o });
      if (A.tw) { const w = A.tw, n = this.N(T) + 2, q = w.sq * .3; for (let i = 0; i < n; i++) one(w.x + Math.sin(t * 5 + i * .7) * .05 * i, w.y + i * .68 * (1 - q), w.z, Math.sin(t * 3) * .2, i, { s: .92, sq: -q, ar: i === n - 1 ? [-2.9, .3] : [-.3, 1.3], al: i === n - 1 ? [-2.9, .3] : [-.3, 1.3] }); K.disc(w.x, w.z, 1.1, [.1, .1, .3], .25); return; } if (!A.on) return;
      for (const m of A.P) { const b = m.bk || 0, on = m.st === 'on'; one(m.x, m.y, m.z, m.rot, m.i, m.st === 'ko' ? m.t < .7 ? { tum: m.t * 14, flap: true } : { sq: -.25, ar: [-.4, 1.5], al: [-.4, 1.5] } : { walk: m.w * 1.6, mv: m.mv ? 1 : 0, lean: on ? .1 + b * .25 : .08, ar: on ? [-2.7 + b * 1.8, .1] : null, al: on ? [-2.7 + b * 1.8, .1] : null }); if (m.st === 'ko' && m.t > .7) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; K.X.reset().move(m.x + Math.sin(a) * .35, m.y + .95, m.z + Math.cos(a) * .35).scale(.12); K.d(K.M.star || K.put('gem1'), [1, .85, .3], .6); } }
    },
    pose(A, o) { if (!A.on) return; if (A.bl > 0 || A.tw) { o.ar = [-2.35, -.75]; o.al = [-.2, .9]; o.lean = -.1; } },
    fx(v, d) {
      const c = d.tr ? d.c : [1, .88, .4]; if (d.k === 'blow') { ARM.ringAt(v, d.x, d.z, c); v.text(d.x, 2.9, d.z, d.big ? '疊起來！' : '嗶——！', '#ffe27a', d.big ? 36 : 26, .8); return; } if (d.k === 'ko') { v.text(d.x, d.y + 1.5, d.z, '哎呀！', '#ffb0a0', 24, .8); ARM.puff(v, d.x, d.z, 5, { s: .5, y: d.y }); return; }
      if (d.k === 'stomp') { ARM.shake(v, .3); ARM.knock(v, 1.3); ARM.ringAt(v, d.x, d.z, c); ARM.puff(v, d.x, d.z, 12, { s: .8, v: 7 }); ARM.star(v, d.x, 1, d.z + .4, 2.2, c); ARM.chips(v, d.x, .8, d.z + .3, 12, () => R() < .5 ? c : ARM.meat(), 9, .22); return; }
      ARM.star(v, d.x, d.y, d.z + .4, d.sup ? 1.7 : .7, c); ARM.chips(v, d.x, d.y, d.z + .3, d.sup ? 8 : 2, d.tree ? () => [.8, .6, .4] : ARM.meat, 5, .16); if (d.tr > 1) ARM.chips(v, d.x, d.y, d.z + .3, 1, c, 6, .15, 14); ARM.knock(v, d.sup ? .8 : .12); if (d.sup) { ARM.shake(v, .14); if (d.tr > 3) v.bolt(d.x, d.z + .4, c, d.tr > 4 ? 3 : 1); }
    },
    snd(s, d) { if (d.k === 'blow') { for (let i = 0; i < (d.big ? 3 : 1); i++) { s.tone(2350, 2500, .16, .16, 'square', i * .2); s.tone(2900, 2820, .16, .08, 'square', i * .2); s.noise(5200, 4200, .14, .12, 3); } } else if (d.k === 'ko') s.tone(700, 1500, .22, .2, 'triangle'); else if (d.k === 'stomp') { s.tone(120, 32, .32, .9); s.noise(900, 160, .2, .6, .6, 'lowpass'); } else { s.tone(420 + R() * 160, 260, .06, .13, 'triangle'); s.noise(1500, 500, .04, .16, .8); if (d.sup) s.tone(110, 40, .22, .5); } },
  });

  /* ---- 7 火箭雪橇：停不下來，轉彎甩尾撞一排 ---- */
  ARM.add({
    W: { id: 'sled', name: '火箭雪橇', dmg: 1.32, mine: 1.05, reach: 2.4, ice: 1.1, need: 12, every: 7, sup: 1.7, drop: 4, stag: .6, rage: '超載', tr: [2.4, 3, 4, 3, 1], best: '跑最快，急轉彎會甩尾掃一排', weak: '停不下來，小心衝進紅圈', note: '一直衝、一直撞，轉彎時尾巴掃得更寬', how: '搬一次營地' },
    role: 'mob', stat: [4, 2, 3, 5], hs: .8, col: [1, .7, .4], up: ['火箭燃料', 2600], need: 1, min: 14, unit: '次', get: S => S.s.camp || 0, uq: { n: '備用火箭', every: 7, k: .34, t: '每撞 7 下，天上再掉下一台雪橇' }, pot: 'quake', prop: ['sled', 3],
    tiers: ['尾火變藍，多一條光', '滑橇鑲金，撞上噴火星', '甩尾更寬，撞出冰柱', '第七下引下落雷', '極光火箭，一路留下光'],
    CAP: 1.5, init: (S) => ({ a: S.p.rot, v: 0, dr: 0, H: {}, F: [], ft: 0, tk: 0, ch: 0, cd: 0, bmp: 0 }),
    geo(g, e, T, p) { g.at(0, .35, 0, q => q.tf(k => k.scale(.62).ry(.5).rx(-.25), v => ARM.geo.sled(v, T))); if (T > 3) P.gem(e, 0, 1.05, 0, .08, P.GW[T]); if (p[0] !== '-') e.at(0, .3, 0, q => q.torus(.62, .025, P.PK[p[0]], 18, 4)); if (p[1] !== '-') P.gem(e, 0, .1, .75, .08, P.PK[p[1]]); },
    /* 搖桿只管方向：車頭慢慢轉過去，放開還會滑一段 */
    inp(S, p, A, i, dt) { const m = Math.hypot(i.x, i.z), rg = p.rage > 0, yd = !!(S.D && S.D.on); /* 練習場小，慢一點、好轉一點 */ if (m > .12) { const w = Math.atan2(i.x, i.z); let d = w - A.a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (A.v < .15) A.a = w; else { const k = (rg ? 5.4 : 4.4) * (1 + Math.min(1, Math.abs(d) / 1.6) * .55) * (yd ? 1.7 : 1); A.a += clamp(d, -dt * k, dt * k); /* 差一點點就撞到的，車頭自己偏過去，才不會一直繞著最後一隻轉 */ const f = ARM.near(S, p.x, p.z, 3.4).find(f => !f.beast); if (f) { let e = flat(p.x, p.z, f) - A.a; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) < 1.9) A.a += clamp(e, -dt * 3.4, dt * 3.4); } } A.dr = lerp(A.dr, clamp(d * 1.6, -1, 1) * A.v, Math.min(1, dt * 9)); const vm = (yd ? .72 : 1) - .38 * Math.min(1, Math.max(0, Math.abs(d) - .5)); A.v = A.v > vm ? Math.max(vm, A.v - dt * 3) : Math.min(vm, A.v + dt * 2.4); } else { A.dr *= 1 - Math.min(1, dt * 6); A.v = Math.max(0, A.v - dt * 1.15); } const k = A.v * A.v < .02 ? 0 : A.v; return { x: Math.sin(A.a) * k, z: Math.cos(A.a) * k }; },
    step(S, p, A, dt, c) {
      const W = c.W, D = this, H = A.H, now = S.time; A.ch -= dt; A.cd -= dt; A.bmp = Math.max(0, A.bmp - dt * 4); for (const f of A.F) f.t += dt; A.F = A.F.filter(f => f.t < 1.7); if (!c.on) { A.v = 0; A.a = p.rot; A.F = []; return; }
      if (A.v > .5 && p.stun <= 0) { const b = (S.D && S.D.on ? 0 : c.rage ? 2.6 : 1.5) * A.v * dt; p.x += Math.sin(A.a) * b; p.z += Math.cos(A.a) * b; S.clampPlayer(p); } if (A.v > .1) p.rot = A.a;
      const pay = (f, k, i) => { const l = H[f.key] ?? -9, t = Math.min(D.CAP, now - l); H[f.key] = now; const first = A.ch <= 0; if (first) A.ch = .32; return ARM.pay(S, f, c.rate * t * k, { free: !first, soft: i > 0 }); }, sw = Math.abs(A.dr), rr = .75 + sw * (c.tier > 2 ? 1.5 : 1.15);
      if (c.v > 2.2 || c.rage) {
        const L = ARM.near(S, p.x, p.z, c.rage ? 1.9 : rr).filter(f => now - (H[f.key] ?? -9) > (c.rage ? .3 : .42)).slice(0, 12); if (L.length) { let sup = 0, bs = 0; L.forEach((f, i) => { sup = pay(f, (f.beast ? .93 : 1.02) * (1 + sw * .15), i) || sup; if (f.beast) bs = 1; const a = f.beast ? 0 : flat(p.x, p.z, f); f.push(Math.sin(a) * 2.6 + Math.sin(A.a) * 1.4, Math.cos(a) * 2.6 + Math.cos(A.a) * 1.4); const h = f.at(p.x, p.z); if (i < 5) ARM.say(S, W, 'ram', { x: h[0], y: f.beast ? 1.3 : h[1], z: h[2], i, n: L.length, sup, sw, bs }); }); A.bmp = 1; if (bs && !c.rage) A.v = Math.max(.55, A.v - .12); }
        if (A.cd <= 0 && ARM.trees(S, p.x, p.z, c.rage ? 2.3 : 1.7, 4, 5)) { A.cd = .4; S.charge(W); A.bmp = 1; ARM.say(S, W, 'ram', { x: p.x + Math.sin(A.a), y: 1, z: p.z + Math.cos(A.a), i: 0, n: 1, sw: 0 }); }
      } else if (A.cd <= 0) { const f = ARM.near(S, p.x, p.z, W.reach)[0], tr = f ? null : ARM.tree(S, p.x, p.z, 2.4); if (f) { A.cd = 1; A.bmp = 1; p.rot = A.a = flat(p.x, p.z, f); H[f.key] = Math.max(H[f.key] ?? -9, now - 1); pay(f, .32, 0); const h = f.at(p.x, p.z); ARM.say(S, W, 'ram', { x: h[0], y: 1.1, z: h[2], i: 0, n: 1, sw: 0 }); } else if (tr) { A.cd = .55; A.bmp = 1; ARM.trees(S, p.x, p.z, 2.8, 3, 3); } }
      /* 大招：一路燒 */
      if (c.rage) { A.ft -= dt; if (A.ft <= 0) { A.ft = .13; A.F.push({ x: p.x - Math.sin(A.a) * .9, z: p.z - Math.cos(A.a) * .9, t: 0 }); } A.tk -= dt; if (A.tk <= 0 && A.F.length) { A.tk = .3; let i = 0; for (const f of ARM.foes(S)) { if (i > 9 || now - (H[f.key] ?? -9) < .28 || !A.F.some(q => f.gap(q.x, q.z) < .9)) continue; pay(f, f.beast ? .8 : .95, 1); i++; } } }
      if (Object.keys(H).length > 200) A.H = {};
    },
    draw(K, A, S, p, t) {
      if (!A.on) return; const { X, G } = K, T = S.wtier('sled'), c = T ? TCOL.sled[T] : fire, rg = p.rage > 0, sc = 1.3; for (const f of A.F) { const k = 1 - f.t / 1.7; G.dec(f.x, .05, f.z, 1.6 * k + .5, 1.6 * k + .5, 0, 0, 1, .5, .2, .75 * k, .4); for (const [w, h, q, z] of [[1.7, 1.1, c, 0], [.95, .62, [1, .93, .6], .2]]) { X.reset().move(f.x, 0, f.z + z).rz(Math.sin(t * 9 + f.x * 5) * .18).scale(w * k, h * k * (1 + Math.sin(t * 23 + f.z * 7) * .18), w * k); G.draw(K.put('flame'), X, q[0], q[1], q[2], .9); } }
      const r = p.rot + A.dr * .55; X.reset().move(p.x, .06 + A.bmp * .12, p.z).ry(r).rz(-A.dr * .22).rx(-A.bmp * .12 - A.v * .05).scale(sc); K.d(K.put('sled', T), null, T > 4 ? .1 : 0);
      if (A.v > .15 || rg) for (const s of [-1, 1]) { const l = (.5 + A.v * 1.1 + (rg ? 1 : 0)) * (1 + Math.sin(t * 40 + s) * .15), sn = Math.sin(r), cs = Math.cos(r), x = p.x - sn * 1.7 + cs * s * .39, z = p.z - cs * 1.7 - sn * s * .39; for (const [w, h, q, u] of [[1.25, l * 1.15, c, 0], [.75, l * .72, [1, .93, .6], .13]]) { X.reset().move(x, .72 + u, z).ry(r).rx(-1.5708).scale(w, h, w); G.draw(K.put('flame'), X, q[0], q[1], q[2], .9); } }
      if (Math.abs(A.dr) > .35) K.ring(p.x, p.z, .75 + Math.abs(A.dr) * (T > 2 ? 1.5 : 1.15), c, .35, .08); if (A.v > .5 && R() < .5) K.v.part({ x: p.x - Math.sin(r) * 1.4 + (R() - .5), y: .15, z: p.z - Math.cos(r) * 1.4, vy: .8, k: 10, s: .35 + Math.abs(A.dr) * .3, c: [.97, .98, 1], a: .7, life: .45, grow: 1.6 });
    },
    pose(A, o, p, t) { if (!A.on) return; o.mesh = null; o.mesh2 = null; o.mv = 0; o.ar = [-1.2, .1]; o.al = [-1.2, .1]; if (p.rage > 0) { o.ar = [-2.8, .3]; o.al = [-2.8, .3]; } o.lean = .1 - A.bmp * .15; return { y: .5 + A.bmp * .12, rot: p.rot + A.dr * .55 }; },
    fx(v, d) {
      const c = d.tr ? d.c : fire; ARM.star(v, d.x, d.y, d.z + .3, d.sup ? 1.9 : 1.1, c); ARM.puff(v, d.x, d.z, 3, { s: .5, y: d.y * .5 }); ARM.chips(v, d.x, d.y, d.z + .3, d.sup ? 9 : 4, ARM.meat, 8, .2); if (d.tr > 1) ARM.chips(v, d.x, d.y, d.z + .3, 2, c, 7, .16, 14); if (d.i) return; ARM.shake(v, d.sup ? .22 : .1); ARM.knock(v, d.sup ? 1.1 : .55); if (d.n > 3) v.text(d.x, 3, d.z, '甩飛 ' + d.n + ' 隻！', '#ffcf5c', 26, .8);
      if (d.tr > 2 && d.sw > .5) for (let i = 0; i < 4; i++) v.crk.push({ x: d.x + Math.sin(i * 1.6) * .9, z: d.z + Math.cos(i * 1.6) * .7, t: -i * .02, c, s: .6, r: i }); if (d.sup) { ARM.ringAt(v, d.x, d.z + .4, c); if (d.tr > 3) v.bolt(d.x, d.z + .4, c, d.tr > 4 ? 3 : 1); }
    },
    snd(s, d) { if (d.i) return; s.tone(190, 46, .16, .55); s.noise(1300, 260, .13, .5, .7); s.noise(3600, 1800, .2, .14, .8); if (d.sup) s.tone(80, 28, .35, .7, 'triangle', .02); },
  });
}
/* ================= 武器畫面：分成打王和清怪兩頁，二十把也排得下 ================= */
for (const q of ARM.list) if (typeof GAIN !== 'undefined') GAIN[q.w.up] = GAIN[q.w.up] || ['a', .06];
if (typeof Hud !== 'undefined') {
  const P = Hud.prototype, wrap = (k, f) => { const o = P[k]; if (typeof o !== 'function') { console.warn('arms.js：找不到 Hud.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; };
  /* 畫的時候暫時只留下這一頁的武器；規則問的答案先算好，畫完馬上還原 */
  const only = (H, L, f) => { const S = H.sim, all = WEAPONS.slice(), own = S.weps(), sl = S.slots(), w = S.wep(), wt = S.wtier, T = {}; for (const q of all) T[q.id] = S.wtier(q.id); const kp = ['weps', 'slots', 'wep', 'wtier'].map(k => [k, Object.prototype.hasOwnProperty.call(S, k), S[k]]); WEAPONS.length = 0; WEAPONS.push(...L); S.weps = () => own; S.slots = () => sl; S.wep = () => w; S.wtier = id => T[id]; try { return f(all); } finally { WEAPONS.length = 0; WEAPONS.push(...all); for (const [k, h, v] of kp) if (h) S[k] = v; else delete S[k]; } };
  const inTab = (id, t) => { const r = ARM.role(id); return r === 'both' || r === t; };
  ARM.tabOf = t => WEAPONS.filter(q => inTab(q.id, t)); ARM.cells = {};
  wrap('openWep', function (o, id) { const r = o.call(this, id); const k = ARM.role(this.wsel || this.sim.wep().id); if (k !== 'both') this.wrole = k; return r; });
  wrap('wepGrid', function (o, c, x0, gw, y, n, ch) {
    const S = this.sim, s = S.s; if (WEAPONS.length <= 8) return o.call(this, c, x0, gw, y, n, ch); if (!this.wrole) { const k = ARM.role(this.wsel); this.wrole = k === 'both' ? 'boss' : k; } if (!inTab(this.wsel, this.wrole)) this.wrole = ARM.role(this.wsel);
    const own = S.weps(), tw = (gw - 8) / 2; ['boss', 'mob'].forEach((k, i) => { const on = this.wrole === k, L = ARM.tabOf(k), x = x0 + i * (tw + 8), R = ARM.ROLE[k]; c.fillStyle = on ? R[1] : '#efe9f9'; rr(c, x, y, tw, 34, 12); c.fill(); this.T(c, R[0] + '　' + L.filter(q => own.includes(q)).length + '/' + L.length, x + tw / 2, y + 18, 15.5, on ? '#fff' : '#5b5488', 'center', 900); this.hit(x, y - 2, tw, 39, () => { if (this.wrole === k) return; this.wrole = k; if (!inTab(this.wsel, k)) { const l = ARM.tabOf(k), cur = S.wep(); this.wsel = (l.find(q => q.id === cur.id) || l.find(q => own.includes(q)) || l[0]).id; } this.scroll = 0; this.act('tap'); }, { id: 'wr' + k }); }); y += 42;
    const L = ARM.tabOf(this.wrole), rows = Math.ceil(L.length / n); if (rows > 2 && ch > 100) ch = Math.max(86, (ch * 2 + 6 - 42 - 6 * (rows - 1)) / rows); const r = only(this, L, () => o.call(this, c, x0, gw, y, n, ch)), cw = (gw - (n - 1) * 6) / n; ARM.cells = {};
    L.forEach((q, i) => { const x = x0 + (i % n) * (cw + 6), yy = y + Math.floor(i / n) * (ch + 6); ARM.cells[q.id] = [x, yy, cw, ch]; const has = own.includes(q); if (has || !q.arm) return; const g = ARM.prog(S, q), f = g[0] / g[1]; c.fillStyle = q.id === this.wsel ? '#fff1c2' : '#f0ebf9'; c.fillRect(x + 5, yy + ch - 32, cw - 10, 26); this.fit(c, g[0] + '/' + g[1] + ' ' + q.arm.unit, x + cw / 2, yy + ch - 23, 12.5, '#5b5488', 'center', 900, cw - 6); c.fillStyle = '#d8cfec'; rr(c, x + 10, yy + ch - 13, cw - 20, 6, 3); c.fill(); if (f > .03) { c.fillStyle = SUN; rr(c, x + 10, yy + ch - 13, Math.max(6, (cw - 20) * f), 6, 3); c.fill(); } }); return r;
  });
  wrap('wepCard', function (o, c, ix, iw, y) {
    const r = o.call(this, c, ix, iw, y), S = this.sim, W = WEAPONS.find(q => q.id === this.wsel); if (!W || !W.arm) return r; const has = S.weps().includes(W); if (has) return r;
    const g = ARM.prog(S, W), f = g[0] / g[1], yy = y + 176, wait = f >= 1; c.fillStyle = '#fff'; c.fillRect(ix + 10, yy - 2, iw - 20, 44); this.fit(c, wait ? '條件到了，馬上就送來' : '還沒拿到：' + W.how + '（' + g[0] + '/' + g[1] + '）', ix + 14, yy + 10, 15, INK, 'left', 900, iw - 28); c.fillStyle = '#e4dcf4'; rr(c, ix + 14, yy + 26, iw - 28, 11, 5.5); c.fill(); if (f > .02) { c.fillStyle = SUN; rr(c, ix + 14, yy + 26, Math.max(11, (iw - 28) * f), 11, 5.5); c.fill(); } return r;
  });
  /* 舊版 hud.js 在練習場裡會漏畫試打面板，這裡補；新版已經修好，也不會畫兩次 */
  wrap('bottom', function (o, c, w, h) { const r = o.call(this, c, w, h); if (this.quiet && !this.modal && this.dmyCard && this.sim.D && this.sim.D.on) this.dmyCard(c, w, h); return r; });
  /* 試打場挑武器：一頁八把，舊的八把在第一頁 */
  ARM.hookDummy = () => {
    if (ARM.dmOn || !P.dmyCard) return; ARM.dmOn = 1; const o = P.dmyCard; P.dmyCard = function (c, w, h) {
      const S = this.sim, D = S.D; if (this._dmD === this.hits) return; this._dmD = this.hits; if (!D || !D.pick || WEAPONS.length <= 8 || typeof SLIM !== 'undefined' && SLIM.on(w, h)) { /* 手機版面自己會把全部排出來 */ this.dmP = undefined; return o.call(this, c, w, h); } const all = WEAPONS.slice(), sl = typeof SLIM !== 'undefined' && SLIM.on(w, h), cn = h < 560 ? 5 : 6, pg = sl ? cn * 2 - 1 : 8, n = Math.ceil(all.length / pg); if (this.dmP === undefined) this.dmP = Math.floor(all.findIndex(q => q.id === S.wep().id) / pg); this.dmP %= n; const cm = DMY.cmp(S), f = DMY.cmp; DMY.cmp = () => cm; try { only(this, all.slice(this.dmP * pg, this.dmP * pg + pg), () => o.call(this, c, w, h)); } finally { DMY.cmp = f; }
      /* 手機版（slim.js）：最後一格放「下一頁」 */ if (sl) { const Z = this.dmR; if (!Z) return; const k = Math.min(pg, all.length - this.dmP * pg), cw = (Z[2] - 16 - (cn - 1) * 5) / cn, X = Z[0] + 8 + (k % cn) * (cw + 5), Y = Z[1] + 96 + Math.floor(k / cn) * 55; this.btn(c, X, Y, cw, 48, '下一頁', true, () => { this.dmP = (this.dmP + 1) % n; this.act('tap'); }, { size: 13.5, id: 'dpg' }); return; }
      if (!this.dmH) return; const W = Math.min(w - 24 - 82, 330), H = 236, x = w >= 820 ? (w - W) / 2 : 12, al = clamp((this.t - this.dmT) / .16, 0, 1), y = h - this.safe.b - 12 - H + (1 - al) * 26; c.save(); c.globalAlpha = al; c.fillStyle = PAPER; c.fillRect(x + 8, y + H - 34, W - 92, 28); this.fit(c, '綠字：每秒傷害紀錄', x + 14, y + H - 20, 12.5, '#5b5488', 'left', 700, W - 190); this.btn(c, x + W - 172, y + H - 38, 92, 28, '下一頁 ' + (this.dmP + 1) + '/' + n, true, () => { this.dmP = (this.dmP + 1) % n; this.act('tap'); }, { size: 13.5, id: 'dpg' }); c.restore();
    };
  };
}
/* 後面才載入的零件：試打場和野區都在第一次開局時接上 */
{
  /* 釣魚攤（fish.js）有在的話，大凍魚改成拿魚去換 */
  const fishy = () => { const q = ARM.by.fish; if (ARM.fiOn || !q || typeof FISHY === 'undefined' || !FISHY.owned) return; ARM.fiOn = 1; q.need = 1; q.unit = '次'; q.w.how = '拿魚去魚攤換'; q.get = S => FISHY.owned(S, 'cold') ? 1 : 0; };
  const o = Sim.prototype.load; Sim.prototype.load = function (...a) { fishy(); if (ARM.hookDummy) ARM.hookDummy(); if (ARM.hookWild) ARM.hookWild(); return o.apply(this, a); };
}
/* ================= 舊武器的第二個大招：武器 3 階開，在武器畫面換 =================
   原本的大招一下都沒動。選了第二個，大招時間裡出手改成這裡的打法，總傷害跟原本的一樣，只是打法不同。 */
{
  const C = hex, W1 = [1, 1, 1], snow = C(0xfafcff), red = C(0xe2574c), dark = C(0x2a2740), coral = C(0xff6b57), cream = C(0xfff3dc), woodD = C(0x8a5636), gold = C(0xffc94d), hat = C(0x3a3f5e);
  Object.assign(ARM.geo, {
    sman(g) { g.at(0, .95, 0, q => q.ball(1.15, 1.0, 1.05, snow, 18)); g.at(0, 2.35, 0, q => q.ball(.85, .78, .8, snow, 16)); g.at(0, 1.78, 0, q => q.torus(.72, .16, red, 18, 8)); g.at(.45, 1.35, .82, q => q.tf(x => x.rx(-.2).rz(-.15), v => v.box(.3, .8, .12, red, .05, 1))); for (const e of [-1, 1]) { g.at(e * .27, 2.52, .72, q => q.ball(.1, .13, .07, dark, 9)); g.at(e * .27, 2.76, .7, q => q.tf(x => x.rz(e * .35), v => v.box(.3, .07, .07, dark, .02))); } g.at(0, 2.32, .75, q => q.tf(x => x.rx(1.45), v => v.cone(.12, .62, C(0xff8a3a), 9))); for (let i = 0; i < 3; i++) g.at(0, 1.35 - i * .36, 1.02 - Math.abs(i - 1) * .06, q => q.ball(.09, .09, .05, dark, 8)); g.at(0, 3.02, 0, q => { q.cyl(.62, .66, .1, hat, 18, .02); q.at(0, .08, 0, v => v.cyl(.42, .46, .6, hat, 16, .04)); q.at(0, .12, 0, v => v.cyl(.475, .475, .14, gold, 16, .01)); }); },
    fist(g) { g.at(0, 0, 0, q => q.ball(.48, .46, .5, coral, 14)); g.at(-.34, .12, .2, q => q.ball(.18, .16, .2, coral, 9)); g.at(0, 0, -.42, q => q.tf(x => x.rx(1.5708), v => v.torus(.32, .12, cream, 14, 7))); g.at(0, 0, -.6, q => q.tf(x => x.rx(-1.5708), v => v.cyl(.09, .12, 1.0, woodD, 8))); },
  });
  const TMP = new Float32Array(12), LV = 3, U = ARM.ults = {}, px = {};
  ARM.ultLv = LV; ARM.ultOf = id => U['u_' + id] || null; ARM.ultOn = (S, id) => !!(U['u_' + id] && S.s.ult && S.s.ult[id] && S.wtier(id) >= LV);
  ARM.ultSet = (S, id, v) => { if (!U['u_' + id] || S.p.rage > 0 || v && S.wtier(id) < LV) return false; (S.s.ult || (S.s.ult = {}))[id] = v ? 1 : 0; return true; };
  /* 用原本那把武器的數字出手，只是份數自己算 */
  const proxy = W => px[W.id] || (px[W.id] = { ...W, arm: 1, mine: W.mine * W.cd, ice: W.ice * W.cd }), ev = W => 1 + (W.sup - 1) / W.every;
  const hit = (S, u, W, f, q, o = {}) => ARM.pay(S, f, q * ev(W), { w: proxy(W), free: 1, soft: 1, ...o });
  const say = (S, u, k, d = {}) => { const T = S.wtier(u.w); S.ev('arm', { id: u.id, k, tr: T, c: TCOL[u.w][T], ...d }); };
  const key = (S, k) => k ? ARM.foes(S).find(f => f.key === k) : null;
  ARM.ultStep = (S, p, W, dt, run) => {
    const D = U['u_' + W.id]; if (S.flatT > 0) S.flatT -= dt; let u = S.U2; if (!D || !(p.rage > 0) || !ARM.ultOn(S, W.id) || p.stun > 0 && !u) { S.U2 = null; return false; } if (u && u.id !== 'u_' + W.id) u = S.U2 = null;
    if (!u) { const f = ARM.near(S, p.x, p.z, W.reach + (W.far ? .3 : 1.2))[0]; if (!f) return false; u = S.U2 = { id: 'u_' + W.id, w: W.id, t: 0, dur: Math.max(1, p.rage), q: 0, k: f.key, ...D.init(S, f) }; say(S, u, 'go', { x: f.x, z: f.z }); }
    const left = p.rage; u.t += dt; u.q += ARM.rate(S, W) * dt; u.left = left; p.swT = -1e6; run(); p.swT = 0; if (S.U2 !== u) return true; p.combo = Math.max(p.combo, 12); p.comT = 1.5; p.near = true;
    let f = key(S, u.k); if (!f) { f = ARM.near(S, p.x, p.z, W.reach + 5)[0]; u.k = f ? f.key : null; } if (f && p.stun <= 0) p.rot = angLerp(p.rot, Math.atan2(f.x - p.x, f.z - p.z), Math.min(1, dt * 14));
    D.step(S, p, u, dt, { W, f, end: left <= dt * 2.5 && !u.fin }); if (left <= dt * 2.5) u.fin = 1; if (!(p.rage > 0)) S.U2 = null; return true;
  };
  /* 收下目前累積的份數，打在一群上：第一隻完整，其他照 k */
  const area = (S, u, W, L, q, k = .95, o = {}) => { L.slice(0, 12).forEach((f, i) => { hit(S, u, W, f, q * (i ? k : 1), o); if (f.small) { const a = Math.atan2(f.x - S.p.x, f.z - S.p.z); f.push(Math.sin(a) * 5, Math.cos(a) * 5); } }); };

  /* ---- 破甲鎚：壓扁扁 ---- */
  U.u_hammer = {
    name: '壓扁扁', old: '地震', say: '一鎚壓成餅，暫時不能出手，隊員打牠更痛',
    init: () => ({ n: 0, drop: 0, sq: 1, v: 0, at: null }),
    step(S, p, u, dt, c) {
      const { W, f } = c; if (f) u.at = [f.x, f.z, f.beast ? S.b.size : .45]; const T = .55 + u.n * .95; u.drop = clamp((u.t - T + .3) / .3, 0, 1); const flat = u.n > 0 && !c.end; if (flat && !S.D_on && f && f.beast && !(typeof DMY !== 'undefined' && DMY.busy)) S.b.cd = Math.max(S.b.cd, .5);
      /* 被壓扁的彈性 */ const goal = u.n ? .3 : 1; u.v += ((goal - u.sq) * 190 - u.v * 15) * dt; u.sq = clamp(u.sq + u.v * dt, .16, 1.35);
      if (u.t >= T && f) { u.n++; const q = u.n === 1 ? ARM.rate(S, W) * u.dur * .38 : u.q; if (u.n === 1) u.debt = q - u.q; else if (u.debt > 0) { const m = Math.min(u.debt, u.q * .45); u.debt -= m; u.q -= m; } const pay = u.n === 1 ? q : u.q; u.q = 0; u.sq = .2; u.v = 0; if (f.beast) S.flatT = 1.3; area(S, u, W, f.beast ? [f] : ARM.near(S, f.x, f.z, 3.2), pay * .92, .95, { ice: 1.3 }); say(S, u, 'slam', { x: f.x, z: f.z, big: u.n === 1, s: u.at[2] }); }
      else if (c.end && f && u.n) { const q = Math.max(0, u.q - (u.debt || 0)); u.q = 0; if (q > 0) area(S, u, W, f.beast ? [f] : ARM.near(S, f.x, f.z, 3.2), q * .92); say(S, u, 'pop', { x: f.x, z: f.z }); }
    },
    draw(K, u, S, p, t) { if (!u.at) return; const { X, M, G } = K, T = S.wtier('hammer'), [x, z, s] = u.at, m = M.weapon('hammer', T, S.pk({ id: 'hammer' }, 0) + S.pk({ id: 'hammer' }, 1)), k = u.drop, up = u.n ? 2.6 : 5, b = Math.max(.75, s), y = lerp(1.6 + up, 1.2, k * k) * b, a = lerp(-.75, .62, k * k); X.reset().move(x + 5.1 * b, y, z + 1.1 * b).ry(.3).rz(a).scale(4.6 * b); G.draw(m[0], X); G.draw(m[1], X, 1, 1, 1, .7); K.ring(x, z + .3, (3.4 - .5 * k) * b, TCOL.hammer[T], .3 + .5 * k, .06); },
    pose(u, o) { o.mesh = null; o.mesh2 = null; const k = u.drop; o.ar = [lerp(-2.9, -1.1, k * k), .35]; o.al = [lerp(-2.9, -1.1, k * k), .35]; o.lean = lerp(-.12, .25, k * k); },
    fx(v, d) {
      const c = d.c; if (d.k === 'go') return; const s = Math.max(.6, d.s || 1); if (d.k === 'pop') { v.text(d.x, 3.4, d.z + 1, '啵！', '#fff2a8', 34, .9); ARM.puff(v, d.x, d.z + 1, 12, { s: .9, v: 6 }); ARM.shake(v, .15); return; }
      ARM.shake(v, d.big ? .5 : .22); ARM.knock(v, d.big ? 1.6 : .8); v.stop = d.big ? .06 : .02; ARM.ringAt(v, d.x, d.z + .6, d.tr ? c : [1, .8, .4]); for (let i = 0; i < 8; i++) ARM.puff(v, d.x + Math.sin(i * .785) * 3.1 * s, d.z + .6 + Math.cos(i * .785) * 2.6 * s, 2, { s: .8, v: 5 }); ARM.chips(v, d.x, 1.4, d.z + 2 * s, d.big ? 20 : 9, ARM.meat, 10, .26); for (let i = 0; i < 4; i++) ARM.star(v, d.x + Math.sin(i * 1.57 + .6) * 2.3 * s, 2, d.z + 1.4 + Math.cos(i * 1.57 + .6) * 1.2, d.big ? 1.5 : .9, d.tr ? c : [1, .8, .35], .22); if (d.big) v.text(d.x, 3.8, d.z + 1, '壓扁了！', '#ffb35c', 40, 1.1);
    },
    snd(s, d) { if (d.k === 'slam') { s.tone(d.big ? 110 : 150, 26, .5, d.big ? 1 : .6); s.noise(700, 80, .4, d.big ? .9 : .5, .6, 'lowpass'); s.tone(420, 140, .16, .25, 'triangle', .05); } else if (d.k === 'pop') { s.tone(280, 900, .12, .4); s.tone(900, 1300, .08, .2, 'sine', .1); } },
  };

  /* ---- 菜刀：千層切 ---- */
  U.u_blade = {
    name: '千層切', old: '亂斬', say: '一直畫刀痕先不扣血，收刀那一刻一起爆',
    init: () => ({ L: [], cut: 0, sd: 1, n: 0 }),
    step(S, p, u, dt, c) {
      const { W, f } = c, pc = Math.min(1.6, Math.pow(S.st.aspd, .35)); for (const l of u.L) l.t += dt; if (u.L.length > 26) u.L.shift(); u.cut -= dt * pc; const fire = c.end || u.left < .3 && !u.fired;
      /* 已經夠打死就提早收刀，不會白等 */ const b = S.b, est = f && f.beast && !(typeof DMY !== 'undefined' && DMY.busy) ? S.st.pd * S.power(W) * u.q * ev(W) * S.mix(0) : 0;
      if (f && !u.fired && u.left >= .3 && u.cut <= 0) { u.cut = .15; u.n++; u.sd = -u.sd; p.swing = 1; const G = f.beast ? [f] : ARM.near(S, p.x, p.z, W.reach + 1.4).slice(0, 5); for (const g of G) { const r = g.beast ? 2.7 * S.b.size : .8, h = g.beast ? (2.7 + R() * 1.9) * S.b.size : .8, a = (.25 + R() * .85) * u.sd, x = g.x + (R() - .5) * r * .5, z = g.z + (g.beast ? 3.9 * S.b.size : .8); u.L.push({ a: [x - Math.cos(a) * r, h - Math.sin(a) * r * .85, z], b: [x + Math.cos(a) * r, h + Math.sin(a) * r * .85, z], t: 0, k: g.key, s: g.beast ? 1 : .5 }); } say(S, u, 'cut', { x: f.x, z: f.z, n: u.n }); }
      if (f && u.q > .5 && (fire || est > b.hp * 1.02 && u.n > 3)) { const q = u.q; u.q = 0; u.fired = fire ? 1 : 0; const L = f.beast ? [f] : ARM.near(S, p.x, p.z, W.reach + 2.4); area(S, u, W, L, q, .8); if (f.beast) for (let i = 0; i < 6; i++) S.dropSlice(p.x, p.z, S.sliceVal() * .5, 0); say(S, u, 'boom', { x: f.x, z: f.z, n: u.n, L: u.L.slice(-14).map(l => [l.a, l.b]), s: f.beast ? S.b.size : .5 }); u.L = []; u.n = 0; }
    },
    draw(K, u, S, p, t) { const T = S.wtier('blade'), c = T ? TCOL.blade[T] : [1, .8, .3]; for (const l of u.L) { const k = clamp(l.t / .07, 0, 1), e = [lerp(l.a[0], l.b[0], k), lerp(l.a[1], l.b[1], k), l.a[2]], w = (l.t < .16 ? 7 : 2.4 + Math.sin(t * 20 + l.a[1] * 9) * .4) * l.s; K.line(l.a, e, w, c); K.line(l.a, e, w * .4, W1); } },
    fx(v, d) {
      if (d.k === 'go') return; if (d.k === 'cut') { if (d.n % 5 === 0) v.text(d.x, 4, d.z + 2, d.n + ' 層', '#ffe08a', 20 + Math.min(14, d.n * .5), .5); return; } const c = d.c, hot = d.tr ? c : [1, .8, .35]; ARM.shake(v, .42); ARM.knock(v, 1.5); v.stop = .05; ARM.ringAt(v, d.x, d.z + 1, hot);
      for (const [a, b] of d.L) { v.trac.push({ a, b, t: 0, w: 3.2 * Math.max(.6, d.s), c: hot, T: .16, full: 1 }); const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; ARM.star(v, x, y, a[2] + .2, 1.1, hot); } ARM.chips(v, d.x, 2.2 * d.s, d.z + 3 * d.s, 34, ARM.meat, 11, .27); if (d.tr > 1) ARM.chips(v, d.x, 2, d.z + 3 * d.s, 10 + d.tr * 2, c, 10, .2, 14); v.text(d.x, 4.2, d.z + 1, '千層切！', '#ffcf5c', 44, 1.2);
    },
    snd(s, d) { if (d.k === 'cut') { s.noise(2600, 7000, .05, .22, 2); s.tone(1500 + d.n * 40, 2200 + d.n * 40, .05, .05, 'triangle'); } else if (d.k === 'boom') { s.tone(2400, 3600, .12, .16, 'triangle'); s.noise(5200, 700, .35, .7, .7, 'bandpass', .05); s.tone(130, 30, .45, .95, 'sine', .06); } },
  };

  /* ---- 霜杖：大雪人 ---- */
  U.u_staff = {
    name: '大雪人', old: '暴風雪', say: '叫出大雪人幫你出拳，還替你擋一次',
    init(S, f) { const a = Math.atan2(S.p.x - f.x, S.p.z - f.z) + .72; this.place = null; return { a, x: 0, z: 0, up: 0, pun: .5, sd: 1, ex: 0, guard: 1, set: 0 }; },
    step(S, p, u, dt, c) {
      const { W, f } = c; u.up = clamp(u.up + (u.left < .4 ? -dt * 3 : dt * 3.2), 0, 1); u.ex = Math.max(0, u.ex - dt * 3.4); S.frostT = Math.max(S.frostT || 0, 1);
      if (f) { const r = f.beast ? 3.5 * S.b.size + 1.3 : 1.9, tx = f.x + Math.sin(u.a) * r, tz = f.z + Math.cos(u.a) * r, k = u.set ? Math.min(1, dt * 4) : 1; u.x = lerp(u.x, tx, k); u.z = lerp(u.z, tz, k); u.set = 1; u.h = f.at(u.x, u.z, 2.5); u.rot = Math.atan2(f.x - u.x, f.z - u.z); }
      u.pun -= dt * Math.min(1.5, Math.pow(S.st.aspd, .3)); if (f && (u.pun <= 0 || c.end) && u.q > .2) { u.pun = .5; u.sd = -u.sd; u.ex = 1; const q = u.q; u.q = 0; area(S, u, W, f.beast ? [f] : ARM.near(S, f.x, f.z, 2.8), q * .95, 1); say(S, u, 'punch', { x: u.h[0], y: u.h[1], z: u.h[2] }); } if (c.end) say(S, u, 'bye', { x: u.x, z: u.z });
    },
    draw(K, u, S, p, t) { if (!u.set || u.up <= .01) return; const { X } = K, T = S.wtier('staff'), c = TCOL.staff[T], sm = u.k && u.k !== 'b' ? .75 : 1.2, e = u.up < 1 ? u.up * (1.25 - .25 * u.up) : 1, bob = Math.sin(t * 7) * .05, s = sm * e, L = u.ex > .5 ? (1 - u.ex) * 2 : u.ex * 2, cs = Math.cos(u.rot), sn = Math.sin(u.rot); X.reset().move(u.x, 0, u.z).ry(u.rot).rz(bob).rx(L * .18).scale(s, s * (1 + bob), s); K.d(K.put('sman'), null, T > 4 ? .12 : 0); for (const q of [-1, 1]) { const on = q === u.sd, k = on ? L : 0, bx = u.x + cs * q * 1.35 * s, bz = u.z - sn * q * 1.35 * s, h = u.h || [u.x, 1, u.z]; X.reset().move(lerp(bx + sn * .5 * s, h[0], k), lerp((1.55 + bob) * s, h[1], k), lerp(bz + cs * .5 * s, h[2] + .5, k)).ry(u.rot).scale(s * (1.05 + k * .5)); K.d(K.put('fist'), null, k * .12); } K.ring(u.x, u.z, 1.35 * s, u.guard ? [.6, .95, 1] : c, .5, .1); },
    pose(u, o) { o.ar = [-2.7, .3]; o.al = [-2.5, .4]; },
    fx(v, d) { const c = d.c, icy = [.8, .95, 1]; if (d.k === 'go') { v.text(d.x, 4, d.z + 2, '大雪人來了！', '#bfeaff', 34, 1.1); return; } if (d.k === 'bye') { ARM.puff(v, d.x, d.z, 16, { s: .9, v: 4 }); ARM.chips(v, d.x, 1.6, d.z, 14, icy, 6, .26); return; } if (d.k === 'guard') { v.text(d.x, 3.4, d.z, '雪人幫你擋下來了', '#a5ecff', 26, 1.1); ARM.puff(v, d.x, d.z, 10, { s: .6 }); return; } ARM.shake(v, .16); ARM.knock(v, 1); v.stop = .015; ARM.star(v, d.x, d.y, d.z + .7, 1.7, d.tr ? c : [1, .85, .45]); ARM.puff(v, d.x, d.z + .6, 4, { s: .5, y: 1.4 }); ARM.chips(v, d.x, d.y, d.z + .6, 9, () => R() < .5 ? icy : ARM.meat(), 9, .22); },
    snd(s, d) { if (d.k === 'punch') { s.tone(190, 48, .2, .75); s.noise(900, 220, .12, .5, .7); } else if (d.k === 'go') [330, 440, 550].forEach((f, i) => s.tone(f, f, .12, .16, 'triangle', i * .07)); else if (d.k === 'guard') { s.tone(900, 1300, .1, .2, 'triangle'); s.noise(3000, 900, .15, .3); } else s.noise(1600, 300, .25, .35, .7, 'lowpass'); },
  };

  /* ---- 接到規則和畫面 ---- */
  const P = Sim.prototype, wrap = (O, k, f) => { const o = O[k]; if (typeof o !== 'function') { console.warn('arms.js：找不到 ' + k); return; } O[k] = function (...a) { return f.call(this, o, ...a); }; };
  wrap(P, 'charge', function (o, W, ...a) { return o.call(this, ARM.ultOn(this, W.id) ? { ...W, rage: ARM.ultOf(W.id).name } : W, ...a); });
  wrap(P, 'hurt', function (o, d, x, z, kind, far) { if (this.flatT > 0 && kind !== 0) d *= 1.3; return o.call(this, d, x, z, kind, far); });
  wrap(P, 'hitPlayer', function (o, ...a) { const u = this.U2; if (u && u.id === 'u_staff' && u.guard) { u.guard = 0; this.p.safe = 1.2; say(this, u, 'guard', { x: this.p.x, z: this.p.z }); return; } return o.apply(this, a); });
  wrap(P, 'load', function (o, ...a) { this.U2 = null; this.flatT = 0; return o.apply(this, a); });
  wrap(P, 'migrate', function (o, ...a) { const k = this.s.ult, r = o.apply(this, a); if (r && k) this.s.ult = k; return r; });
  if (typeof View !== 'undefined' && View.prototype.drawTop) wrap(View.prototype, 'drawTop', function (o, ...a) {
    const u = this.sim.U2, s = u && u.id === 'u_hammer' && u.k === 'b' && !(this.sim.D && this.sim.D.on) ? u.sq : 1; if (Math.abs(s - 1) < .01) return o.apply(this, a); const G = this.g, g0 = G.hook, B = MAP.beast, w = 1 + (1 - s) * .42;
    Gfx.hook(G, ARM.squashHook, w, s); try { return o.apply(this, a); } finally { G.hook = g0; }
  });
  /* 武器畫面：兩個大招並排，點了就換 */
  if (typeof Hud !== 'undefined') wrap(Hud.prototype, 'wepCard', function (o, c, ix, iw, y) {
    const r = o.call(this, c, ix, iw, y), S = this.sim, id = this.wsel, D = ARM.ultOf(id), W = WEAPONS.find(q => q.id === id); if (!D || !W || !S.weps().includes(W)) return r; const tx = ix + 142, tw = iw - 152, on = ARM.ultOn(S, id), open = S.wtier(id) >= LV, bw = (tw - 6) / 2; c.fillStyle = '#fff'; c.fillRect(tx - 2, y + 88, tw + 6, 46); this.fit(c, on ? D.say : '大招：出手 ' + S.wneed2(W) + ' 下', tx, y + 96, 12.5, '#5b5488', 'left', 800, tw);
    [[W.rage, !on, 0], [open ? D.name : D.name + ' ' + LV + ' 階開', on, 1]].forEach(([n, s, v]) => { const x = tx + v * (bw + 6); c.fillStyle = s ? '#ffd9cf' : v && !open ? '#f1eef8' : '#f4effd'; rr(c, x, y + 106, bw, 27, 10); c.fill(); if (s) { c.strokeStyle = CORAL; c.lineWidth = 2.5; c.stroke(); } this.fit(c, n, x + bw / 2, y + 120, 13.5, v && !open ? '#a59dc4' : INK, 'center', 900, bw - 8); this.hit(x, y + 100, bw, 38, () => { if (s) return; if (ARM.ultSet(S, id, v)) this.act('tap'); else { this.act('no'); this.toast(S.p.rage > 0 ? '大招放完再換' : W.name + '升到 ' + LV + ' 階就能換', W.icon); } }, { id: 'ult' + v }); }); return r;
  });
}
/* 撞昏時頭上的星星 */
if (typeof ARM !== 'undefined' && !ARM.geo.gem1) ARM.geo.gem1 = g => g.slab(Array.from({ length: 10 }, (_, i) => { const a = i * .62832, r = i % 2 ? .45 : 1; return [Math.sin(-a) * r, Math.cos(a) * r]; }), .3, [1, 1, 1]);
