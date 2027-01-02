/* 砍到天荒地凍 — 第一座營地的牛群（herdfx.js）。放在 zap.js、ice.js 後面。關掉：HFX.on = false。
   新開局的牛群（simple.js 的 HERD）在規則裡是「一隻看不見的巨獸」，武器只看得到一個目標，
   所以閃電手套的電不會一隻跳一隻，霜杖也凍不到牛。這裡只換畫面：電沿著畫面上真的牛跳過去，
   冰花開在牛身上、蓋三次變冰雕、敲一下碎掉。傷害、掉的肉還是照原本那一份算，一個數字都不改（同樣的亂數跑，有接跟沒接每一格都一樣）。 */
'use strict';
class Cow { constructor(c, key) { this.c = c; this.key = key; this.x = c.x; this.z = c.z; this.r = c.r; this.small = 1; } gap(x, z) { return Math.hypot(x - this.x, z - this.z) - this.r; } at() { return [this.x, .8, this.z]; } push() { } hurt() { } }
const HFX = {
  on: true, fl: 0, /* 冰雕畫在原地，離真的位置最多差這麼多 */ OFF: 1.1,
  /* 現在是不是在打那一群（王出來的時候不算，王照打王的樣子） */
  is(S) { return this.on && typeof HERD !== 'undefined' && HERD.on(S) && !!S.b.herd && S.b.st === 'on'; },
  id: 0, key(c) { return c.hk || (c.hk = 'h' + ++this.id); },
  /* 把畫面上的牛當成一隻一隻的目標，只給畫面用，打它不會扣血 */
  foes(S) { const p = S.p, h = S.hd.C; if (this.fT === S.time && this.fC === h && this.fS === S) return this.fL; const L = [], r = 17; for (const c of h) if (c.hp > 0 && c.t > .3 && Math.abs(c.x - p.x) < r && Math.abs(c.z - p.z) < r) L.push(new Cow(c, this.key(c))); this.fT = S.time; this.fC = h; this.fS = S; return this.fL = L; },
  /* 固定的亂數：不去動遊戲的亂數，掉東西的運氣才不會跟著變 */
  sd: 7, rn() { this.sd = this.sd * 16807 % 2147483647; return this.sd / 2147483647; },
};
globalThis.HFX = HFX;
{
  const say0 = ARM.say, foes0 = ARM.foes, W = {}, near = (F, p, r) => F.filter(f => f.gap(p.x, p.z) < r).sort((a, b) => a.gap(p.x, p.z) - b.gap(p.x, p.z));
  /* 畫畫面的時候，這兩把看到的是一隻一隻的牛 */
  ARM.foes = function (S, ...a) { return HFX.fl && HFX.is(S) ? HFX.foes(S) : foes0.call(this, S, ...a); };
  const see = (D, k) => { const o = D[k]; if (o) D[k] = function (...a) { HFX.fl++; try { return o.apply(this, a); } finally { HFX.fl--; } }; };
  ARM.say = function (S, w, k, d) { if (HFX.fl || !W[w.id] || !HFX.is(S)) return say0.call(this, S, w, k, d); const q = W[w.id](S, w, k, d || {}); if (q) return say0.call(this, S, w, k, q); };

  /* ================= 閃電手套 ================= */
  if (typeof ZAP !== 'undefined' && ARM.by.skate) {
    const D = ARM.by.skate, pt = f => [f.x, .8, f.z, 0, f.x, f.z], ad = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    /* 從手前面最近的那頭開始跳 */
    const chains = (S, d, n, duo) => { const p = S.p, F = HFX.foes(S), w = S.wep(), v = ZAP.more(S), far = w.reach + 2.2 + v * .55, r = ZAP.R * (1 + v * .06), seen = new Set(), O = []; const L = F.filter(f => f.gap(p.x, p.z) < w.reach + 1).map(f => { const a = Math.atan2(f.x - p.x, f.z - p.z); return [f.gap(p.x, p.z) + ad(a, d.rot) * 1.7, f, a]; }).sort((a, b) => a[0] - b[0]); if (!L.length) return O; const s = duo && L.find(q => q[1] !== L[0][1] && Math.abs(Math.sin(q[2] - L[0][2])) > .3); O.push(ZAP.walk(F, L[0][1], s ? Math.ceil((n + 3) / 2) : n, r, p, far, seen)); if (s && !seen.has(s[1].key)) O.push(ZAP.walk(F, s[1], Math.ceil((n + 3) / 2), r, p, far, seen)); return O; };
    const mark = (S, C) => { const A = S.A, now = S.time; if (!A || !A.zp) return; for (const k in A.zp) if (k[0] === 'h' && now - A.zp[k] > .7) delete A.zp[k]; for (const L of C) for (const f of L) A.zp[f.key] = now; };
    W.skate = (S, w, k, d) => {
      if (d.tree || k === 'wood' || k === 'net') return d;
      if (k === 'jab' || k === 'duo') { const T = S.wtier('skate'), n = Math.round(6 + (d.pow || 0) * 4) + (T > 2 ? 2 : 0) + (d.hot ? 2 : 0) + ZAP.more(S), C = chains(S, d, n, k === 'duo'); if (!C.length) return d; mark(S, C); return { ...d, beast: false, sz: 1, zap: 1, pow: d.pow || 0, C: C.map(L => L.map(pt)), hc: C.map(L => L.map(f => f.c)), m: C.reduce((a, L) => a + L.length, 0), B: 0, P: [pt(C[0][0])] }; }
      if (k === 'fist') { const p = S.p, F = near(HFX.foes(S), p, w.reach + 2).filter(f => ad(Math.atan2(f.x - p.x, f.z - p.z), d.rot) < .7), f = F.length ? F[Math.floor(HFX.rn() * Math.min(F.length, 7))] : null; if (!f) return { ...d, beast: false, sz: 1 }; mark(S, [[f]]); return { ...d, beast: false, sz: 1, b: [f.x, .9, f.z], P: [pt(f)], hc: [[f.c]], ht: d.T }; }
      if (k === 'go') return { ...d, beast: false, sz: 1, e: [d.e[0], 1, d.e[2]] };
      return { ...d, beast: false, sz: 1 };
    };
    /* 大電拳炸開後那張電網：走過旁邊的每一頭 */
    const net = ZAP.net; ZAP.net = function (S, p, c, q, dir) { if (!HFX.is(S)) return net.call(this, S, p, c, q, dir); const F = near(HFX.foes(S), p, c.W.reach + 5.5), seen = new Set(), C = [], v = this.more(S); for (let j = 0; j < 3 && seen.size < 22 + v; j++) { const s = F.find(f => !seen.has(f.key)); if (!s) break; C.push(this.walk(F, s, Math.min(14, 22 + v - seen.size), this.R * 1.5, p, 99, seen)); } if (!C.length) return; mark(S, C); say0.call(ARM, S, c.W, 'net', { px: p.x, pz: p.z, rot: dir, C: C.map(L => L.map(pt)), hc: C.map(L => L.map(f => f.c)), n: S.A && S.A.n || 0 }); };
    /* 電到哪一頭，那一頭就亮一下、縮一下 */
    const fx = D.fx; D.fx = function (v, d) { if (d.hc) for (const L of d.hc) L.forEach((c, i) => FLO.wait((d.ht || 0) + i * ZAP.HOP, () => { c.flash = Math.max(c.flash, .75); c.sq = Math.max(c.sq, .8); })); return fx.call(this, v, d); };
    see(D, 'fx'); see(D, 'draw');
  }

  /* ================= 霜杖 ================= */
  if (typeof ICE !== 'undefined' && ARM.ults.staff && ARM.ults.staff.pick) {
    const D = ARM.ults.staff, FU = ICE.FULL, fz = c => c.fz || 0, st = S => S.A && S.A.id === 'staff' ? S.A : null;
    const cold = (S, c, n) => { const v = fz(c); c.fz = Math.min(FU, v + n); c.ft = S.time; c.sq = Math.max(c.sq, .5); if (v < FU && c.fz >= FU) { c.f0 = S.time; return true; } return false; };
    /* 冰花開在還沒凍住的最多的地方 */
    const pick = (S, r) => { const A = S.A, p = S.p, L = near(HFX.foes(S), p, r).slice(0, 34), O = A.hl || (A.hl = []); let b = null, bs = -1e9; for (const f of L) { let s = -f.gap(p.x, p.z) * .06; for (const q of O) if (Math.hypot(f.x - q[0], f.z - q[1]) < 1.7) s -= 2.2; for (const o of L) if (Math.hypot(o.x - f.x, o.z - f.z) < ICE.R) s += fz(o.c) < FU ? 1 : .2; s += HFX.rn() * .8; if (s > bs) { bs = s; b = f; } } if (b) { O.push([b.x, b.z]); if (O.length > 4) O.shift(); } return b; };
    const crack = (S, L, sp, fin, w = 0) => { const A = S.A, K = A.hK || (A.hK = []), p = S.p; for (const f of L) if (!K.some(k => k.c === f.c)) K.push({ c: f.c, t: .03 + w + Math.max(0, f.gap(p.x, p.z)) / sp, i: K.length, fin }); };
    W.staff = (S, w, k, d) => {
      const A = st(S), p = S.p, V = ICE.v(S), RU = 1 + V.u / 100; if (!A || d.tree || d.wood) return d; const q = { ...d, beast: false };
      if (k === 'cast' || k === 'sky') { const f = pick(S, k === 'sky' ? 10 * RU : w.reach); if (f) { /* 同一份座標落地時還會用到，所以直接改在上面 */ d.b[0] = f.x; d.b[1] = .4; d.b[2] = f.z; } return q; }
      if (k === 'land') { const F = HFX.foes(S), n = p.rage > 0 ? 2 : 1, r = ICE.R, T = F.filter(f => Math.hypot(f.x - d.b[0], f.z - d.b[2]) < r + f.r).slice(0, 8); let nw = 0, cn = 0; for (const f of T) { if (n > 1 && fz(f.c) >= FU) { /* 暴風雪裡，已經凍住的再中一次就碎 */ if (S.time - f.c.ft > .3) crack(S, [f], 1e9, 0, cn++ * .03); continue; } nw += cold(S, f.c, n); } const J = V.n ? F.filter(f => !T.includes(f) && fz(f.c) < FU).map(f => [Math.hypot(f.x - d.b[0], f.z - d.b[2]), f]).filter(e => e[0] < r + 3).sort((a, b) => a[0] - b[0]).slice(0, V.n).map(e => e[1]) : []; for (const f of J) cold(S, f.c, 1); A.G.push({ x: d.b[0], z: d.b[2], t: 0, T: 1.5, r, s: HFX.rn() * 6 }); if (A.G.length > 14) A.G.shift(); return { ...q, h: T.length, nw, r, J: J.map(f => [f.x, .6, f.z]) }; }
      if (k === 'tap') { A.hb = 30; crack(S, near(HFX.foes(S), p, w.reach + 3).filter(f => fz(f.c) >= FU).slice(0, 26), 17, 0); return q; }
      if (k === 'hush') { for (const f of near(HFX.foes(S), p, 10 * RU).slice(0, Math.round(30 * RU))) { f.c.fz = FU; f.c.ft = f.c.f0 = S.time; } return q; }
      if (k === 'end') { crack(S, near(HFX.foes(S), p, 10.5 * RU).slice(0, 26 + Math.round(V.u / 5)), 24, 1); return q; }
      if (k === 'break') return null; /* 那一整隻的不演，換成一頭一頭的（下面） */
      if (k === 'punch') { for (const f of HFX.foes(S)) if (Math.hypot(f.x - d.b[0], f.z - d.b[2]) < 2.7) cold(S, f.c, 3); return { ...q, b: [d.b[0], .7, d.b[2]] }; }
      return q;
    };
    const boom = (S, w, c, i, fin, me) => { const V = ICE.v(S), A = S.A, F = HFX.foes(S), P = []; let SP = null; c.fz = 0; c.icy = 0; if (!fin && !me) { for (const f of F) { if (P.length > 2) break; if (f.c === c || fz(f.c) >= FU || Math.hypot(f.x - c.x, f.z - c.z) > 2.5) continue; cold(S, f.c, 1); P.push([f.x, .7, f.z]); } if (V.a && A.hb > 0) { const N = Math.min(V.a, A.hb), w0 = HFX.rn() * 6.28; A.hb -= N; SP = []; for (let j = 0; j < N; j++) SP.push(w0 + j * 6.28 / N); } } c.flash = Math.max(c.flash, .7); c.sq = 1; say0.call(ARM, S, w, 'break', { px: S.p.x, pz: S.p.z, s: 1, n: A.n, b: [c.vx ?? c.x, .7, c.vz ?? c.z], x: c.x, z: c.z, beast: false, i, P, SP, fin }); };
    const step = D.step; D.step = function (S, p, A, dt, c) {
      const r = step.call(this, S, p, A, dt, c); if (!HFX.is(S)) return r; const w = S.wep(), now = S.time, I0 = A.hI || (A.hI = new Set());
      /* 凍住的時候被打倒：整頭碎成冰 */ let n = 0; for (const c of I0) if (!(c.hp > 0)) { I0.delete(c); if (fz(c) >= FU && n++ < 8) { c.fz = 0; say0.call(ARM, S, w, 'break', { px: p.x, pz: p.z, s: 1, n: A.n, b: [c.vx ?? c.x, .7, c.vz ?? c.z], x: c.x, z: c.z, beast: false, i: n, P: [], SP: null }); } delete A.fz[c.hk]; }
      if (A.hK && A.hK.length) { for (const k of A.hK) { k.t -= dt; if (k.t <= 0 && k.c.hp > 0 && (k.fin || fz(k.c) >= FU)) boom(S, w, k.c, k.i, k.fin, k.me); } A.hK = A.hK.filter(k => k.t > 0); }
      A.nf = 0; const u = A.u; for (const c of S.hd.C) { if (!fz(c)) { if (c.hk && A.fz[c.hk]) { delete A.fz[c.hk]; I0.delete(c); } continue; } if (now - c.ft > 3.4) { c.fz = 0; continue; } I0.add(c); A.fz[HFX.key(c)] = c.fz; c.icy = c.fz / FU; c.icT = now; if (c.fz >= FU) { /* 走遠了、要衝過來了：自己裂開 */ if (!(u && (u.hs || u.fin)) && now - c.f0 > .12 && (c.st !== 'go' || c.vx !== undefined && Math.hypot(c.vx - c.x, c.vz - c.z) > HFX.OFF) && !(A.hK && A.hK.some(k => k.c === c))) (A.hK || (A.hK = [])).push({ c, t: 0, i: 1, fin: 0, me: 1 }); A.nf++; } } return r;
    };
    /* 冰雕站著不動：規則裡那頭牛照走，只有畫的時候留在原地；冰碎了再滑回去。離真的位置超過 OFF 就自己裂開 */
    if (typeof View !== 'undefined') { const o = View.prototype.render; View.prototype.render = function (...a) {
      const S = this.sim; if (!S || !HFX.is(S)) return o.apply(this, a); const now = S.time, dt = clamp(now - (HFX.t0 ?? now), 0, .1), L = []; HFX.t0 = now;
      for (const c of S.hd.C) { const ic = c.icy >= 1 && now - c.icT < .1; if (!ic && c.vx === undefined) continue; if (c.vx === undefined) { c.vx = c.x; c.vz = c.z; c.vr = c.rot; } if (!ic) { const k = Math.min(1, dt * 9); c.vx = lerp(c.vx, c.x, k); c.vz = lerp(c.vz, c.z, k); c.vr = angLerp(c.vr, c.rot, k); if (Math.hypot(c.vx - c.x, c.vz - c.z) < .04) { c.vx = c.vz = undefined; continue; } } L.push([c, c.x, c.z, c.rot]); c.x = c.vx; c.z = c.vz; c.rot = c.vr; }
      try { return o.apply(this, a); } finally { for (const [c, x, z, a] of L) { c.x = x; c.z = z; c.rot = a; } }
    }; }
    see(D, 'fx'); see(D, 'draw');
  }
}
