/* 砍到天荒地凍 — 手機打王的鏡頭：拉遠，讓主角和獸王都整隻留在畫面裡；字不再疊成一團。
   只管手機：鏡頭只在直的手機，字的整理直橫都有。電腦照舊。放在所有零件後面、main.js 前面。不改數值。
   存檔只多 s.set.bcam（0 近、1 中、2 遠；沒有就是遠）。拿掉這個檔遊戲照常跑。 */
'use strict';
const BCAM = (() => {
  /* 每隻獸王左右伸多寬、有多高（量模型量出來的，單位是十分之一個身體） */
  const SIZE = { b0: [37, 76], b1: [17, 61], b2: [41, 42], b3: [44, 67], b4: [23, 62], b5: [23, 55], b6: [20, 48], b7: [36, 58], b8: [37, 57], b9: [33, 59], b10: [35, 76], b11: [20, 80], b12: [17, 63], b13: [35, 55], b14: [41, 71], b15: [21, 57], b16: [35, 54], b17: [32, 78], b18: [38, 64], b19: [22, 74], b20: [46, 77], b21: [27, 78], b22: [44, 45], b23: [18, 36], b24: [24, 58], b25: [33, 78], b26: [41, 73], b27: [25, 66], b28: [36, 61], b29: [27, 63], b30: [25, 58], b31: [22, 57], b32: [31, 58], b33: [43, 68], b34: [33, 66], b35: [26, 61], b36: [27, 54], b37: [34, 74], b38: [41, 83], b39: [32, 67], b40: [41, 66], b41: [36, 66], b42: [43, 87], b43: [41, 69], b44: [42, 73], b45: [50, 86], b46: [36, 73], b47: [43, 74], b48: [36, 75], b49: [45, 76] };
  /* 最少拉多遠、最多拉多遠（1 = 場上最近的距離；原本打王大約是 1.2） */
  const MODE = [null, { min: 1.22, max: 1.6 }, { min: 1.36, max: 2.3 }], NAME = ['近', '中', '遠'];
  const PH = .80, TH = Math.tan(.5585 / 2), SP = Math.sin(PH), CP = Math.cos(PH), ease = v => v * v * (3 - 2 * v);
  const mode = S => { const v = S.s.set.bcam; return v === 0 || v === 1 ? v : 2; };
  const phone = (w, h) => typeof SLIM !== 'undefined' && SLIM.on(w, h), up = (w, h) => phone(w, h) && w < h;
  const B = S => S.b && S.b.info && S.b.info.boss ? S.b : null, wild = S => typeof WILD !== 'undefined' && WILD.inside(S);
  const inField = S => S.region(S.p.x, S.p.z) === 0;
  /* 正在打王：王站好了，人在場上 */
  const fight = S => { const b = B(S); return !!b && b.st === 'on' && inField(S) && !wild(S); };
  const g0 = (x, z) => typeof Lay !== 'undefined' && Lay.y ? Lay.y(x, z) : 0;

  /* 一定要留在畫面裡的點 [x, y, z] */
  const heroPts = (S, V, r) => { const p = S.p, y = g0(p.x, p.z), h = Math.min(9.5, Math.max(2.4, (p.stack.length ? V.topY || 0 : 0) + .9)); return [[p.x - r, y, p.z + r * .8], [p.x + r, y, p.z + r * .8], [p.x - r, y, p.z - r * .6], [p.x + r, y, p.z - r * .6], [p.x, y + h, p.z - .3]]; };
  const bossPts = (S, V) => { const b = B(S), s = b.size, M = MAP.beast, y = g0(M[0], M[1]), q = SIZE[b.info.bk && b.info.bk.key] || [38, 66], w = q[0] / 10 * s, h = Math.max(q[1] / 10 * s, V.bTop ? V.bTop[0] : 0); return [[M[0] - w, y + h * .55, M[1] + .4], [M[0] + w, y + h * .55, M[1] + .4], [M[0], y + h, M[1] + 1.2 * s], [M[0] - w * .55, y, M[1] + 3 * s], [M[0] + w * .55, y, M[1] + 3 * s]]; };

  /* 解鏡頭：把點全部放進畫面裡的一塊 R（-1 到 1），回傳鏡頭要看哪、離多遠。式子是準的，不用試 */
  const box = (P, R, kx) => { let xl = -1e9, xh = 1e9, yl = -1e9, yh = 1e9; for (const [x, y, z] of P) { const u = y * CP - z * SP, w = -(y * SP + z * CP); xl = Math.max(xl, x - R.r * kx * w); xh = Math.min(xh, x - R.l * kx * w); yl = Math.max(yl, u - R.t * TH * w); yh = Math.min(yh, u - R.b * TH * w); } return { xl, xh, yl, yh }; };
  const solve = (hero, boss, R, asp, ty, near, far, old, pull = 0) => {
    const kx = TH * asp, a = box(hero.concat(boss || []), R, kx), h = box(hero, R, kx); let ew = Math.min((a.xh - a.xl) / ((R.r - R.l) * kx), (a.yh - a.yl) / ((R.t - R.b) * TH)), ex, eu, D, tz;
    const pick = (lo, hi, hl, hh, k, o) => { if (lo > hi) { const m = (lo + hi) / 2; return clamp(m, Math.min(hl, hh), Math.max(hl, hh)); } const s = Math.min((hi - lo) / 2, k); const m = (lo + hi) / 2; return o === undefined ? m : clamp(o + (m - o) * pull, lo + s, hi - s); };
    for (let i = 0; i < 4; i++) {
      ex = pick(a.xl + R.r * kx * ew, a.xh + R.l * kx * ew, h.xl + R.r * kx * ew, h.xh + R.l * kx * ew, 1.2, old && old.x); const ou = old && ty * CP - old.z * SP; eu = pick(a.yl + R.t * TH * ew, a.yh + R.b * TH * ew, h.yl + R.t * TH * ew, h.yh + R.b * TH * ew, 1.5, old ? ou : undefined);
      tz = (ty * CP - eu) / SP; D = -(ty * SP + tz * CP) - ew; const want = clamp(D, near, far); if (Math.abs(want - D) < .02) break; ew -= want - D;
    }
    return { x: ex, z: tz, D };
  };

  /* ================= 鏡頭 ================= */
  if (typeof View !== 'undefined') {
    const o = View.prototype.update;
    View.prototype.update = function (dt) {
      const c = this.cam, S = this.sim, q = this.bcm || (this.bcm = { w: 0, hold: 0 }), sc = this.bcS;
      /* 原本的鏡頭照自己的步調走，這裡只在最後把兩個混起來；別的零件中間推了鏡頭一下，也還給它 */
      if (q.out) { const dx = c.x - q.out.x, dz = c.z - q.out.z; if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5) { q.w = 0; q.cur = null; } else { c.x = q.o.x + dx; c.z = q.o.z + dz; } c.d = q.out.w ? q.o.d + c.d - q.out.d : c.d; q.out = null; }
      o.call(this, dt); const asp = this.asp, m = mode(S), M = MODE[m];
      const on = !!M && !!sc && up(sc.w, sc.h) && !this.look && !this.fitStage && isFinite(asp), b = B(S), wd = wild(S); let want = 0, hero, boss = null;
      if (on && wd) { const L = S.wld.C || []; hero = heroPts(S, this, 2.6); boss = L.filter(k => k.x !== undefined && Math.hypot(k.x - S.p.x, k.z - S.p.z) < 8).map(k => [k.x, g0(k.x, k.z) + .6, k.z]); want = 1; }
      else if (on && b && inField(S)) { if (b.st === 'on' || b.st === 'enter' && b.t > .4) { hero = heroPts(S, this, 2.3); boss = bossPts(S, this); want = 1; q.hold = 1.1; } else if (q.cur && (q.hold -= dt) > 0) want = 2; /* 剛打倒：先看牠倒下，再慢慢靠回來 */ }
      if (want === 1) {
        const base = Math.max(5.7 / (.2867 * asp), 31), zm = this.hw && q.ld ? clamp(this.hw / (.2867 * asp) / (base * q.ld), .7, 1.6) : 1.08, n0 = base * 1.16 * zm, H = sc.h, px = v => 1 - 2 * v / H, mg = 1 - 2 * 12 / sc.w, R = { l: -mg, r: mg, t: px(sc.top), b: px(H - sc.bot) };
        const T = solve(hero, boss, R, asp, c.y || 0, n0 * (wd ? (m === 2 ? 1.22 : 1.1) : M.min), n0 * (wd ? (m === 2 ? 1.42 : 1.25) : M.max), q.cur, Math.min(.2, dt * 1.2)); T.d = T.D / (base * zm); q.k = T.D / n0;
        if (!q.cur || q.w <= 0) q.cur = { x: T.x, z: T.z, d: T.d }; else { const e = 1 - Math.exp(-dt * 3.6); q.cur.x += (T.x - q.cur.x) * e; q.cur.z += (T.z - q.cur.z) * e; q.cur.d += (T.d - q.cur.d) * (1 - Math.exp(-dt * (T.d > q.cur.d ? 3.2 : .7))); } /* 拉遠要快、靠近要慢，來回跑的時候畫面才不會一直縮放 */
      }
      q.w = clamp(q.w + (want ? dt / .9 : -dt / 1.1), 0, 1); if (!q.w) q.cur = null; q.o = { x: c.x, z: c.z, d: c.d }; const e = ease(q.w); if (e > 0 && q.cur && isFinite(q.cur.x + q.cur.z + q.cur.d)) { c.x = lerp(c.x, q.cur.x, e); c.z = lerp(c.z, q.cur.z, e); c.d = lerp(c.d, q.cur.d, e); } else q.cur = null;
      q.out = { x: c.x, z: c.z, d: c.d, w: 1 }; q.ld = c.d; this.far = this.hw ? Math.max(1, lerp(1, q.k || 1, e)) : 1; /* 別的零件要知道現在拉多遠：1 = 原本 */
    };
  }

  /* ================= 字 ================= */
  if (typeof Hud !== 'undefined') {
    const P = Hud.prototype, ref = (w, h) => h < 560, NUM = /^[+\-−]?[\d.,]+[萬億兆京垓秭穰溝澗正載極]*[！!]?$/, PAY = /銀魚幣|^\+.*肉|^\+[\d.,]+[萬億兆京垓秭穰溝澗]*$/;
    const od = P.draw; P.draw = function (c, w, h, ...a) { const S = this.sim, low = ref(w, h), y = SLIM.frame(this, w).slot; this.view.bcS = { w, h, top: y + (h < 700 ? 66 : 74), bot: (this.safe.b || 0) + (h < 700 ? 116 : 150) }; if (!phone(w, h)) this.view.bcS = null; void S; void low; return od.call(this, c, w, h, ...a); };
    /* 打王時的傷害：每一下都算進同一個數字（一秒內打掉多少），跟著打擊跳一下。武器喊的招式名一次一句，在它上面 */
    const M = H => H.bcM || (H.bcM = { L: [], sum: 0, hp: null, pop: 0, say: null, col: '#fff' });
    const feed = (H, dt) => { const S = H.sim, m = M(H), b = S.b, on = fight(S), v = on ? b.hp + Math.max(0, b.sh || 0) : null; if (!on) { m.hp = null; m.L = []; m.sum = 0; m.say = null; return; } if (m.b === b && m.hp !== null && v < m.hp) { m.L.push([H.t, m.hp - v]); } m.b = b; m.hp = v; while (m.L.length && H.t - m.L[0][0] > 1) m.L.shift(); let s = 0; for (const q of m.L) s += q[1]; m.sum = s > m.sum ? s : m.sum + (s - m.sum) * Math.min(1, dt * 6); m.pop = Math.max(0, m.pop - dt * 5); if (m.say && (m.say.t += dt) > m.say.life) m.say = null; };
    const ou = P.update; P.update = function (dt) { ou.call(this, dt); if (this.w && phone(this.w, this.h)) feed(this, dt); };
    if (typeof View !== 'undefined') { const on = View.prototype.on; View.prototype.on = function (e, d) { const r = on.call(this, e, d); if (e === 'hit' && d && d.kind === 0) { const big = d.cr || d.far && d.far.sup || d.sup; this.bcHit = { n: (this.bcHit ? this.bcHit.n : 0) + 1, big, rage: this.sim.p.rage > 0 }; } return r; }; }
    /* 場上的字分三種：傷害數字和賞金不畫（一個大數字、上面的錢會跳），招式名排隊，跟主角有關的留在主角旁邊 */
    const sift = (H, L) => { const S = H.sim, m = M(H), p = S.p, keep = []; let own = null; for (const t of L) { if (t._bc === undefined) { const s = String(t.s); t._bc = NUM.test(s) || PAY.test(s) || /入帳/.test(s) || Math.min(Math.hypot(t.x - p.x, t.z - p.z), Math.hypot(t.x - MAP.beast[0], t.z - MAP.beast[1])) > 9 ? 0 : t.size < 25 && Math.hypot(t.x - p.x, t.z - p.z) < 2.2 || /被打倒|愛心|閃/.test(s) ? 1 : 2; if (t._bc === 2 && (!m.say || m.say.t > .35 || t.size >= m.say.size)) m.say = { s: s.replace(/^\+/, '＋'), col: t.col, size: t.size, t: 0, life: Math.max(.9, Math.min(1.6, t.life)) }; } if (t._bc === 1) own = t; } if (own) keep.push(own); return keep; };
    const ow = P.world; P.world = function (c, w, h) {
      const S = this.sim; if (!phone(w, h) || !fight(S) || this.modal || this.panel !== null) return ow.call(this, c, w, h);
      const V = this.view, p = S.p, T = V.texts, Z = S.Z, sy = typeof SILLY !== 'undefined' ? SILLY : null, bu = sy && sy.bub, got = p.gotT, cb = p.combo; V.texts = sift(this, T); p.gotT = 0; p.combo = 0; if (sy) sy.bub = []; if (Z) S.Z = { ...Z, cg: [], hot: 0, dl: null, dig: [], kid: null };
      try { ow.call(this, c, w, h); } finally { V.texts = T; p.gotT = got; p.combo = cb; if (sy) sy.bub = bu; if (Z) S.Z = Z; }
    };
    if (P.hintPick) { const oh = P.hintPick; P.hintPick = function () { const r = oh.call(this); return this.w && phone(this.w, this.h) && fight(this.sim) ? { ...r, d: null, off: 1 } : r; }; }
    /* 大數字：直的在獸王頭上、上面那排下面；橫的靠左，不蓋住中間 */
    const meter = (H, c, w, h) => {
      const S = H.sim, V = H.view, m = M(H), low = ref(w, h), F = SLIM.frame(H, w); H.bcR = null; if (!fight(S)) return; const hit = V.bcHit; if (hit && hit.n !== m.n) { m.n = hit.n; m.pop = Math.max(m.pop, hit.big ? 1 : .5); m.col = hit.rage ? '#ffb35c' : hit.big ? '#ffe45c' : '#fff'; }
      const pill = H.gR && H.gR[1] < F.slot + 12 ? 34 : 0, base = F.slot + (low ? 0 : pill); let x, y; const nz = h < 700 ? 30 : 34;
      if (low) { x = F.x0 + 84; y = Math.max(F.y + 100, (H.arP || 0) + 42); } else { const M0 = MAP.beast, sz = SIZE[S.b.info.bk && S.b.info.bk.key] || [38, 66], t = H.P(M0[0], Math.max(sz[1] / 10 * S.b.size, V.bTop ? V.bTop[0] : 0), M0[1]); x = clamp(t[0], 104, w - 104); y = clamp(t[1] - nz * .85, base + 20 + nz * .5, h * .5); if (m.xs === undefined || Math.abs(m.xs - x) > 90) { m.xs = x; m.ys = y; } m.xs += (x - m.xs) * .2; m.ys += (y - m.ys) * .2; x = m.xs; y = m.ys; }
      if (m.sum >= 1) { const ice = S.b.sh > 0, s = fmt(Math.round(m.sum)), z = nz * (1 + m.pop * .22); H.T(c, s, x, y, z, ice ? '#a5ecff' : m.col, 'center', 900, [INK, 7]); }
      if (m.say && !(pill && !low)) { const q = m.say, a = clamp((q.life - q.t) / .25, 0, 1), k = q.t < .1 ? 1.35 - q.t * 3.5 : 1; c.globalAlpha = a; H.fit(c, q.s, x, y - nz * .95, 18 * k, q.col, 'center', 900, Math.min(230, w - 40), [INK, 5]); c.globalAlpha = 1; }
      const cb = S.p.combo; if (cb >= 5 && !low) { const q = H.P(S.p.x, 1.2, S.p.z); H.T(c, '×' + cb, clamp(q[0] + 34, 20, w - 26), q[1], 14, cb >= 24 ? '#ff8a5c' : SUN, 'left', 900, [INK, 4.5]); }
      H.bcR = [x - 90, y - nz * 1.5, 180, nz * 2.1];
    };
    const oj = P.drawJoy; P.drawJoy = function (c, ...a) { if (this.w && phone(this.w, this.h) && !this.modal && this.panel === null) meter(this, c, this.w, this.h); return oj.call(this, c, ...a); };
  }

  /* ================= 設定：打王鏡頭 近／中／遠（直的手機才有） ================= */
  if (typeof PERF !== 'undefined' && PERF.row) {
    const rh = PERF.rowH, rw = PERF.row; let H0 = null; const show = () => H0 && H0.w && up(H0.w, H0.h), tight = () => H0.h < 690;
    if (typeof Hud !== 'undefined') { const om = Hud.prototype.drawModal; Hud.prototype.drawModal = function (...a) { H0 = this; return om.apply(this, a); }; }
    PERF.rowH = function (low) { return rh.call(this, low) + (show() && !this._bc ? tight() ? 26 : 54 : 0); };
    PERF.row = function (H, c, x, yy, W, low) {
      if (!show()) return rw.call(this, H, c, x, yy, W, low); this._bc = 1; let y; try { y = rw.call(this, H, c, x, yy, W, tight() ? true : low); } finally { this._bc = 0; }
      const S = H.sim, x0 = x + 104, w = W - 104 - 22, bw = w / 3, m = mode(S); H.T(c, '打王鏡頭', x + 26, y + 20, 17, '#352f63', 'left', 900); c.fillStyle = '#dcd4ee'; rr(c, x0, y, w, 40, 20); c.fill(); NAME.forEach((n, i) => { const on = m === i; if (on) { c.fillStyle = '#23b3a2'; rr(c, x0 + i * bw + 3, y + 3, bw - 6, 34, 17); c.fill(); } H.T(c, n, x0 + (i + .5) * bw, y + 21, 16, on ? '#fff' : '#5b5488', 'center', 900); H.hit(x0 + i * bw, y - 4, bw, 48, () => { S.s.set.bcam = i; H.act('tap'); }, { id: 'bcam' + i }); }); return yy + this.rowH(low);
    };
  }
  return { MODE, SIZE, mode, fight, solve, heroPts, bossPts };
})();
