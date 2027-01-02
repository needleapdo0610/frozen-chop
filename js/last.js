/* 砍到天荒地凍 — 大招的最後一擊（last.js，規則）。放在 arms.js 後面、dummy.js 前面，練習場才算得到；畫面和聲音在 lastfx.js。
   原本八把武器的大招只是「砍快一點」，從頭到尾每一下一樣大。現在前面少打一點，存起來，最後一次打出去：
   安靜一下 → 大傢伙從天上（或正面）轟下去 → 王被掀翻、壓扁、撞飛，暈一下。一整個大招的總傷害差不多，只是重新分配。
   前面打的每一下都看得到存在哪：手邊那個東西越長越大，最後砸出去的就是它。
   只管 LAST.W 裡的八把；已經重做過的（RM.ids）和選了第二大招的都不碰。關掉：LAST.on = false。 */
'use strict';
const LAST = {
  on: true, W: {}, REST: .4, /* 打完之後大招還剩幾秒：讓人看清楚王怎麼倒 */
  use(S) { const W = S.wep(), d = LAST.on && W && LAST.W[W.id]; return d && !RM.ids[W.id] && !S.U2 && !(ARM.ultOn && ARM.ultOn(S, W.id)) ? d : null; },
  /* 王的身體：照著劇本動，不影響規則 */
  M: null, go(k, d, a, T, o = {}) { this.M = { k, dx: Math.sin(d), dz: Math.cos(d), a, T, t: 0, ...o }; },
  body(s) {
    const m = this.M; if (!m) return null; const k = clamp(m.t / m.T, 0, 1), o = { x: 0, y: 0, z: 0, t: 0, r: 0, q: 0 }, out = 1 - Math.pow(1 - Math.min(1, m.t / .13), 3), bk = k < .45 ? 1 : 1 - Math.pow((k - .45) / .55, 2) * (3 - 2 * (k - .45) / .55), wob = Math.exp(-m.t * 6) * Math.cos(m.t * 26);
    if (m.k === 'back') { const e = m.a * out * bk; o.x = m.dx * e; o.z = m.dz * e; o.t = m.dz * .26 * out * bk + wob * .05; o.r = -m.dx * .22 * out * bk + wob * .05; o.y = Math.sin(Math.min(1, m.t / .34) * 3.1416) * .9 * s; o.q = -wob * .16; }
    else if (m.k === 'cross') { const e = m.a * out * bk; o.x = m.dx * e + Math.sin(m.t * 34) * .3 * Math.exp(-m.t * 6); o.z = m.dz * e; o.t = m.dz * .2 * out * bk; o.r = Math.sin(m.t * 30) * .16 * Math.exp(-m.t * 5); o.q = -wob * .2; }
    else if (m.k === 'squash') { const h = m.t < .07 ? m.t / .07 : Math.exp(-(m.t - .07) * 5.5) * Math.cos((m.t - .07) * 17); o.q = -m.a * h; }
    else if (m.k === 'flip') { const T = m.T - .4, u = Math.min(1, m.t / T); o.y = Math.sin(u * 3.1416) * m.a * s; o.t = -6.2832 * (u * u * (3 - 2 * u)); if (u >= 1) { const w = m.t - T; o.y = Math.abs(Math.sin(w * 11)) * .5 * Math.exp(-w * 7) * s; o.t = 0; o.q = -.42 * Math.exp(-w * 7) * Math.cos(w * 19); } }
    return o;
  },
};
globalThis.LAST = LAST;
{
  const TAU = 6.2832, dead = f => RM.kit.dead(f), ad = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), OK = (S, p) => S.s.pads.forest && S.region(p.x, p.z) === 3, busy = () => typeof DMY !== 'undefined' && DMY.busy;

  /* ================= 規則 ================= */
  const SP = Sim.prototype, sp0 = SP.stepPlayer, mix0 = SP.mix, st0 = SP.strike, ld0 = SP.load;
  SP.load = function (...a) { this.LS = null; this._lk = 0; return ld0.apply(this, a); };
  /* 前面每一下打輕一點，差的那些存起來 */ SP.mix = function (k) { const v = mix0.call(this, k); return k === 0 && this._lk ? v * this._lk : v; };
  SP.strike = function (...a) { if (this.LS) this.LS.at = this.time; return st0.apply(this, a); };
  /* 傷害照「份」算，跟其他武器走同一條路；屬性相剋、暴擊、寶箱都算得到 */
  const deal = (S, f, q) => { if (!(q > 0) || dead(f)) return; const p = S.p, W = S.wep(), h = f.at(p.x, p.z), go = () => { const pw = S.power(W) * q; if (f.beast) S.chip(BAL.chop * q * W.ice); const mn = S.b.max * BAL.mine * q * W.mine, ow = S.st.pd * pw; S.mS = mn / (ow + mn); const d = (ow + mn) * S.mix(0); S._l1 = 1; try { f.hurt(d, { hx: h[0], hz: h[2], sup: true }, p.x, p.z); } finally { S._l1 = 0; } }; if (busy() && !DMY._last) { /* 練習場打一群：每隻各算一次，不要再分給旁邊的 */ const o = DMY.sweep; DMY._last = 1; DMY.sweep = (s, w) => s._l1 ? 1 : o(s, w); } f.wild ? WILD.hit(S, f.wild, go) : go(); if (f.wild) { if (f.wild.st === 'dead') S.wld.C = S.wld.C.filter(c => c !== f.wild); } };
  /* 一條路，或一個圓 */
  const shape = (d, u, F, p) => { const s = Math.sin(u.d), c = Math.cos(u.d); return F.filter(f => { if (dead(f)) return false; if (f.beast) return f.gap(p.x, p.z) < u.R + 3; if (d.lane) { const x = f.x - p.x, z = f.z - p.z, a = x * s + z * c; return a > -1.6 && a < d.lane[0] && Math.abs(x * c - z * s) < f.r + d.lane[1] * (.75 + .25 * clamp(a / 4, 0, 1)); } return Math.hypot(f.x - u.x, f.z - u.z) < d.disc + f.r; }).sort((a, b) => a.gap(p.x, p.z) - b.gap(p.x, p.z)).slice(0, 24); };
  /* 瞄哪裡：打得到王就打王，不然找怪最多的那一邊，再不然找樹 */
  const aim = (S, d, u) => {
    const p = S.p, F = ARM.foes(S).filter(f => !dead(f)), B = F.find(f => f.beast && f.gap(p.x, p.z) < u.R + 2.5); u.beast = !!B; u.tree = false; if (B) { u.x = B.x; u.z = B.z; u.d = Math.atan2(B.x - p.x, B.z - p.z); u.far = Math.max(.6, B.gap(p.x, p.z)); u.s = busy() ? .4 : S.b.size; u.dm = busy(); return true; }
    let b = null, bs = 0; for (const f of F) { const g = f.gap(p.x, p.z); if (g > (d.lane ? d.lane[0] * .7 : u.R + 3.5)) continue; const a = Math.atan2(f.x - p.x, f.z - p.z); let n = 1; for (const o of F) if (o !== f && (d.lane ? Math.abs(ad(Math.atan2(o.x - p.x, o.z - p.z), a)) < .3 : Math.hypot(o.x - f.x, o.z - f.z) < d.disc)) n++; n -= g * .08; if (n > bs) { bs = n; b = f; } } if (b) { u.x = b.x; u.z = b.z; u.d = Math.atan2(b.x - p.x, b.z - p.z); u.far = Math.max(1, Math.hypot(b.x - p.x, b.z - p.z)); u.s = .5; return true; }
    if (!OK(S, p)) return false; let t = null, ts = -1e9; const T = RM.grove(S, p.x, p.z, d.lane ? 8 : 6).filter(q => !q.king); for (const q of T) { let n = 0; for (const o of T) if (Math.hypot(o.x - q.x, o.z - q.z) < 3.4) n++; n -= Math.hypot(q.x - p.x, q.z - p.z) * .6; if (n > ts) { ts = n; t = q; } } if (!t) return false; u.tree = true; u.x = t.x; u.z = t.z; u.d = Math.atan2(t.x - p.x, t.z - p.z); u.far = Math.max(1.6, Math.hypot(t.x - p.x, t.z - p.z)); u.s = .5; return true;
  };
  SP.stepPlayer = function (dt, inp) {
    const p = this.p, W = this.wep(), d = p.rage > 0 ? LAST.use(this) : null; let u = this.LS; if (!d) { this.LS = null; this._lk = 0; return sp0.call(this, dt, inp); }
    if (!u || u.id !== W.id || p.rage > u.pr + .5) u = this.LS = { id: W.id, t: 0, q: 0, at: -9, fin: 0, ft: 0, hit: 0, T: p.rage, R: W.reach, x: p.x, z: p.z, d: p.rot, w: d.w, far: 3, s: 1, k: 0 }; u.pr = p.rage; u.t += dt; const rate = ARM.rate(this, W) * d.b * (W.arm ? 1 : 1 + (W.sup - 1) / W.every), S = this;
    if (!u.fin) {
      if (this.time - u.at < .9) u.q += rate * (1 - d.keep) * dt; u.k = clamp(u.t / Math.max(.5, u.T - 1), 0, 1); const w = d.wb && ARM.foes(this).some(f => f.beast && !busy() && f.gap(p.x, p.z) < W.reach + 2.5) ? d.wb : d.w;
      if (p.rage <= w + LAST.REST && p.stun <= 0) { if ((u.q > 0 || OK(this, p)) && p.rage > .3) { /* 太晚才碰到目標：準備得快一點，一定來得及打出去 */ u.w = Math.min(w, p.rage - .1); if (aim(this, d, u)) { u.fin = 1; u.ft = 0; u.px = p.x; u.pz = p.z; this.ev('last', { k: 'hush', id: W.id, u }); } } if (!u.fin && p.rage <= .3) u.fin = 9; }
    }
    if (!u.fin || u.fin === 9) { this._lk = d.keep; try { return sp0.call(this, dt, inp); } finally { this._lk = 0; } }
    /* 收尾：手上的先停下來，人照樣可以跑 */
    u.ft += dt; const r0 = p.swT; p.swT = -1e6; this._lh = 1; try { sp0.call(this, dt, inp); } finally { this._lh = 0; p.swT = Math.min(0, r0); } p.near = true; if (!u.hit) { u.q += rate * dt; if (u.ft < u.w - .14 || u.beast) { const a = Math.atan2(u.x - p.x, u.z - p.z); u.d = a; } u.px = p.x; u.pz = p.z; p.rot = angLerp(p.rot, u.d, Math.min(1, dt * 18)); }
    if (u.pre === undefined && d.pre && u.beast && !u.dm && u.ft >= d.pre) { u.pre = 1; this.ev('last', { k: 'pre', id: W.id, u }); }
    if (!u.hit && u.ft >= u.w) {
      u.hit = 1; u.ht = 0; p.swing = 1; const L = u.tree ? [] : shape(d, u, ARM.foes(S), p); let n = 0; for (const f of L) { const g = f.beast ? 1 : d.mob; deal(S, f, u.q * g); n++; if (f.beast) { RM.stagger(S, .8); for (let i = 0; i < W.drop + 2; i++) S.dropSlice(p.x, p.z, S.sliceVal() * .5, 0); } else { const a = d.lane ? u.d + ad(Math.atan2(f.x - p.x, f.z - p.z), u.d) * .6 : Math.atan2(f.x - u.x, f.z - u.z); f.push(Math.sin(a) * 22, Math.cos(a) * 22); } }
      let T = []; if (OK(S, p) && !u.beast) { const A = { x: u.x, z: u.z, gv: { at: S.time, wb: d.wood * S.st.aspd / 1.2155, tk: 0, x: u.x, z: u.z, tot: 1 } }; T = (RM.fell(S, A, 0, { fin: 1, r: 8.5 }) || []).map(t => [t.x, t.z]); }
      u.n = n; this.ev('last', { k: 'hit', id: W.id, u, n, T });
    }
    if (u.hit) u.ht += dt;
  };

  /* ================= 每一把 =================
     keep 前面留幾成、b 存起來的那份再校正多少（讓整個大招的總傷害跟原本一樣）、w 安靜多久才砸下來、wb 打王時（沒寫就一樣）、lane 一條路 [長, 半寬]、disc 一個圓、mob 打小怪時每隻吃幾成、wood 最後那下的木頭 */
  const w8 = LAST.W = {
    blade: { keep: .74, b: 1, w: .46, lane: [6.4, 1.9], mob: .5, wood: 12 },
    twin: { keep: .74, b: .62, w: .42, disc: 3.6, mob: .3, wood: 12 },
    spear: { keep: .74, b: 1.12, w: .46, lane: [12, 1.5], mob: .6, wood: 12 },
    bow: { keep: .74, b: 1.35, w: .5, lane: [12.5, 1.7], mob: .28, wood: 16 },
    staff: { keep: .74, b: 1.3, w: .46, disc: 4.3, mob: .6, wood: 12 },
    fish: { keep: .74, b: 1.35, w: .6, disc: 4, mob: .9, wood: 14 },
    pan: { keep: .74, b: 1.5, w: .46, wb: .74, pre: .2, disc: 3.8, mob: .4, wood: 14 },
    sled: { keep: .74, b: 1.2, w: .44, lane: [12, 2.3], mob: .5, wood: 13 },
  };
  /* 新武器自己的那一套，收尾時先停 */
  for (const id of ['fish', 'pan', 'sled']) { const D = ARM.by[id], st = D.step, dr = D.draw; D.step = function (S, p, A, dt, c) { if (S._lh) { if (id === 'sled') { A.dr *= .9; A.F.forEach(f => f.t += dt); A.F = A.F.filter(f => f.t < 1.7); } if (id === 'fish') { A.j = 1; A.at = A.go || A.at || [p.x, 1, p.z]; } return; } return st.call(this, S, p, A, dt, c); }; if (dr && id !== 'sled') D.draw = function (K, A, S, p, t) { if (S.LS && S.LS.fin === 1) return; return dr.call(this, K, A, S, p, t); }; }
}
