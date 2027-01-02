/* 砍到天荒地凍 — 小企鵝哨：企鵝大雪崩（slide.js）。放在 soft.js 後面。還沒說好，先不要併。
   平常吹哨，一排小企鵝趴著滑過去，撞到怪的會回來排在你後面；排得越長，大招的雪牆越寬、上面的企鵝越多。
   大招：先安靜半秒，雪牆一道接一道從背後壓過整個畫面，最後一道是企鵝國王。王會被撞、被踩、被埋。 */
'use strict';
if (typeof FLO !== 'undefined' && typeof RC !== 'undefined' && RM.ids.whis) {
  const D = ARM.by.whis, W0 = WEAPONS.find(w => w.id === 'whis'), M = () => PEN.pal('fs', [0xffffff, 0xe6e6fb, 0xa9a6d6]), ICE = () => PEN.pal('sl', [0xffffff, 0xcfe9ff, 0x7fa8ee]), Y = () => PEN.pal('fg', [0xfffbe0, 0xffd34a, 0xc86a1a]), cmf = v => RM.calm(v) ? .4 : 1;
  const col = T => PEN.pal('sl_' + T, T ? [[1, 1, 1], mixC(TCOL.whis[T], [1, 1, 1], .3), TCOL.whis[T].map(q => q * .7)] : [0xffffff, 0xbfe2ff, 0x5f8fe6]);
  /* 一道雪牆只停一次、只叫一次使用者的特效（wfx.js）：一次撞倒二十隻也不會一頓一頓，肉塊也不會滿畫面 */ if (FLO.gap) FLO.gap.whis = [.5, .045]; if (typeof WFX !== 'undefined' && WFX.onHit && !WFX.wh1) { WFX.wh1 = 1; const o = WFX.onHit; WFX.onHit = function (v, id, d) { if (id === 'whis' && v.sim.p.rage > 0) { if (v.whT !== undefined && v.t >= v.whT && v.t - v.whT < .42) { const p = WFX.profile(id); return { pop: p.pop, popCol: p.popCol }; } v.whT = v.t; } return o.call(this, v, id, d); }; }
  FLO.ids.whis = 1; RC.FEEL.whis = { out: 1.25, up: 1.15, hold: .8, sw: .8 }; W0.rage = '企鵝大雪崩'; W0.need = 13; W0.note = '一直吹哨，企鵝一排一排滑過去；撞到怪的會來排隊，排越長，大招的雪牆越寬';
  const SP = 17, BACK = 6.5, dead = f => f.wild && f.wild.st === 'dead';
  const wood = (S, p) => S.s.pads.forest && S.region(p.x, p.z) === 3, body = (f, x, z) => { if (!f) return 0; const s = f.r / 2.6, u = (x - f.x) / (3 * s), v = (z - f.z) / (3.5 * s), q = 1 - u * u - v * v; return q > 0 ? 5.1 * s * Math.pow(q, .4) : 0; };
  const st0 = D.step;
  D.KB = 1.25; D.KM = .42; D.KN = 1.5; /* 大招打王、打一群的份量 */
  D.step = function (S, p, A, dt, c) {
    const W = c.W, now = S.time; if (!A.V) A.V = []; if (!A.Q) A.Q = [];
    /* 雪牆往前推：碰到誰就撞誰一次；牆上的企鵝再一隻一隻跳上去踩 */
    if (A.V.length || A.Q.length) {
      const F = ARM.foes(S), BT = F.find(f => f.beast); A.bt2 = BT || null;
      for (const w of A.V) {
        w.t += dt; w.d = -BACK + SP * w.sp * Math.max(0, w.t); if (w.t < 0) continue; const sa = Math.sin(w.a), ca = Math.cos(w.a); let n = 0;
        for (const f of F) {
          if (w.hit[f.key] || dead(f)) continue; const ex = f.x - w.x, ez = f.z - w.z, al = ex * sa + ez * ca, la = ex * ca - ez * sa; if (Math.abs(la) > w.w / 2 + f.r || al - f.r * (f.beast ? .8 : 1) > w.d + .5 || al < w.d - 3.5) continue; w.hit[f.key] = 1; n++;
          const v = w.v * (f.beast ? D.KB : D.KM), q = v * (f.beast ? w.king ? .6 : .34 : 1), at = f.at(f.x - sa * 3, f.z - ca * 3);
          if (w.king || n === 1) RM.beat(S, f, Math.max(.01, q), Math.max(q, c.rate * .3), { free: 1, soft: 1, x: f.x - sa * 2, z: f.z - ca * 2 }); else RM.tick(S, f, q, { x: f.x - sa * 2, z: f.z - ca * 2 });
          f.push(sa * (w.king ? 20 : 13) + (la > 0 ? 1 : -1) * ca * 2, ca * (w.king ? 20 : 13)); if (f.beast || n < 5) ARM.say(S, W, 'crash', { x: at[0], y: f.beast ? 1.6 * S.b.size : at[1], z: at[2] + (f.beast ? .4 : 0), beast: f.beast, king: w.king, i: n, a: w.a, s: S.b.size });
          if (f.beast) { const k = w.king ? 9 : 7; for (let i = 0; i < k; i++) A.Q.push({ t: .05 + i * (w.king ? .035 : .05), k: f.key, q: v * (w.king ? .4 : .66) / k, i }); if (w.king) RM.stagger(S, .8); }
        }
        /* 樹跟著雪牆的邊一棵一棵倒 */ if (w.wd && w.d > -3 && w.d < 9.5) { const g = A.gv; if (g) { g.x = w.x + sa * w.d; g.z = w.z + ca * w.d; } RM.fell(S, A, dt, { every: .1, n: 1, r: 9 }); if (w.king && !w.f9 && w.d > 3) { w.f9 = 1; const H = RM.fell(S, A, dt, { fin: 1, r: 9.5 }); if (H && H.length) ARM.say(S, W, 'crash', { x: w.x + sa * 4, y: .6, z: w.z + ca * 4, king: 1, i: 1, a: w.a, s: 1, tree: 1 }); } }
      }
      A.V = A.V.filter(w => w.d < 14.5); for (const q of A.Q) { q.t -= dt; if (q.t <= 0) { q.x = 1; const f = F.find(o => o.key === q.k); if (f && !dead(f)) { RM.tick(S, f, q.q); const s = S.b.size; ARM.say(S, W, 'bump', { x: f.x + (PEN.h(q.i, now * 7) - .5) * 4.4 * s, y: (1.1 + PEN.h(q.i + 5, now * 3) * 2.6) * s, z: f.z + 2.7 * s, beast: 1, n: q.i, h: 1, ult: 1 }); } } } if (A.Q.length) A.Q = A.Q.filter(q => !q.x);
    }
    if (!c.rage || !c.on) { /* 打王的份量跟斧頭、鎚子差不多 */ if (S.b.st === 'on' && !(S.wld && S.wld.on)) c.rate *= D.KN; const r = st0.call(this, S, p, A, dt, c); if (typeof A.wt === 'object') A.wt = A.hot > 0 ? .5 : .62; /* 砍樹會把計時器蓋掉 */ return r; }
    /* ---- 大招 ---- */
    A.at = now; S._rm = A; A.bl = Math.max(0, A.bl - dt * 3); for (const m of A.P) { m.t += dt; m.x += Math.sin(m.a) * m.v * dt; m.z += Math.cos(m.a) * m.v * dt; } A.P = A.P.filter(m => m.t < m.T);
    let u = A.u; if (u && u.fin && p.rage > .95) u = A.u = null; /* 潛能把大招延長：再來一輪 */
    const F = ARM.foes(S), L = F.filter(f => !dead(f) && f.gap(p.x, p.z) < 11); const aim = () => { let x = 0, z = 0, w = 0; for (const f of L.slice(0, 14)) { const k = f.beast ? 5 : 1; x += f.x * k; z += f.z * k; w += k; } if (w) return Math.atan2(x / w - p.x, z / w - p.z); const G = RM.grove(S, p.x, p.z, 8.5).slice(0, 8); if (!G.length) return p.rot; for (const t of G) { x += t.x; z += t.z; } return Math.atan2(x / G.length - p.x, z / G.length - p.z); };
    if (!u) { u = A.u = { t: 0, n: Math.max(4, Math.floor(A.L)), b: 0, a: aim(), k: 0, tk: p.rage > 2.5 ? .5 : .1, fin: 0 }; u.L = A.L; ARM.say(S, W, 'horn', { x: p.x, z: p.z, n: u.n }); A.bl = 1.4; }
    u.t += dt; u.b += c.rate * dt; if (L.length) u.a = angLerp(u.a, aim(), Math.min(1, dt * 4)); A.L = Math.max(0, u.L * (1 - u.t / .45)); if (!c.mv) p.rot = angLerp(p.rot, u.a, Math.min(1, dt * 6));
    const go = king => { u.k++; const wd = !L.length && wood(S, p), full = Math.min(1, u.n / D.MAX), w = { x: p.x, z: p.z, a: u.a, t: 0, d: -BACK, sp: king ? 1.12 : 1, w: king ? 21 : 13.5 + full * 4 + Math.min(2, u.k * .5), h: king ? 2.5 : 1.3 + full * .4 + Math.min(.3, u.k * .07), v: u.b * (king ? 1.25 + .5 * full : 1), hit: {}, king: king ? 1 : 0, wd, sd: R() * 90, P: [] }; u.b = 0; const m = king ? 14 : 7 + Math.round(full * 6); for (let i = 0; i < m; i++) w.P.push({ o: ((i + .5) / m - .5) * (w.w - 1.6) + (R() - .5) * .7, d: -.9 * R(), s: 1.15 + R() * .35, w: R() * 6, m: R() < .25 ? 1 : R() < .3 ? 2 : 0 }); if (king) w.P = w.P.filter(q => Math.abs(q.o) > 1.9); A.V.push(w); A.bl = 1; ARM.say(S, W, king ? 'king' : 'roar', { x: p.x, z: p.z, a: u.a, w: w.w, k: u.k }); };
    u.tk -= dt; if (!u.fin && u.tk <= 0 && p.rage > 1.15) { u.tk = Math.max(.42, .6 - u.k * .035); go(0); }
    if (!u.fin && p.rage < .92) { u.fin = 1; go(1); }
  };

  /* ================= 畫 ================= */
  D.draw = function (K, A, S, p, t) { if (FLO.warn) FLO.warn(S);
    if (!A.on && !(A.V && A.V.length)) return; const { X } = K, T = S.wtier('whis'), me = K.put('slider', T), P = col(T), far = PEN.far || 1, big = 1 + (far - 1) * .3, dt = clamp(t - (A.sm0 ?? t), 0, .05); A.sm0 = t; A.sm = (A.sm || 0) + dt; const puff = A.sm > .045; if (puff) A.sm = 0; if (A.u) { PEN.dimW = RM.calm(this.V) ? .15 : .34; PEN.dimC = [.45, .6, 1]; }
    for (const m of A.P) {
      const k = m.t < .1 ? m.t / .1 : m.t > m.T - .15 ? Math.max(.01, (m.T - m.t) / .15) : 1, s = m.s * k, sa = Math.sin(m.a), ca = Math.cos(m.a), out = clamp((m.t - m.T + .3) / .3, 0, 1);
      if (m.y < .5) { const l = Math.min(4, m.t * m.v * .9), q = d => [m.x - sa * d + ca * Math.sin(m.t * 13 - d * .9 + m.w) * .1, .06, m.z - ca * d - sa * Math.sin(m.t * 13 - d * .9 + m.w) * .1], Lp = [q(l), q(l * .75), q(l * .5), q(l * .25), q(-.1)]; PEN.ribbon(0, Lp, u => .42 * m.s * (.2 + .8 * u), m.w, 0, PEN.pal('scr', [0x7d86c8, 0x5a5fa8, 0x3b3c80]), { flat: 1, kind: 10, a: .34 * (1 - out), x0: .1 }); PEN.ribbon(0, Lp, u => .2 * m.s * u * u, m.w, 0, P, { flat: 1, kind: 11, a: .75 * (1 - out), x0: 1, bias: 1 }); }
      if (puff && R() < (m.big ? .8 : .2)) FLO.smoke(m.x + sa * .4 * m.s, .2, m.z + ca * .4 * m.s, (m.big ? .55 : .32) * m.s, M(), { vx: sa * 4 + ca * FLO.r(-2.5, 2.5), vz: ca * 4 - sa * FLO.r(-2.5, 2.5), vy: .9, T: .42 });
      X.reset().move(m.x, m.y + (m.up ? Math.sin(m.up * 3.14) * .5 : 0), m.z).ry(m.a + Math.sin(m.t * 13 + m.w) * .16).rx((m.up && !m.gy ? -m.up * 1.2 : 0) - (m.pi || 0)).rz(Math.sin(m.t * 9 + m.w) * .14).scale(s * big); K.d(me); if (m.big) { X.move(0, .8, .38).scale(.27); K.d(K.put('crownS'), null, .15); }
    }
    /* 雪牆：一整排雪團往前滾，最高的地方捲下來；企鵝趴在上面、有的站著、有的翻跟斗 */
    for (const w of A.V || []) {
      if (w.t < 0) continue; const sa = Math.sin(w.a), ca = Math.cos(w.a), life = clamp((w.d + BACK) / 2.2, 0, 1) * clamp((14.5 - w.d) / 4.5, 0, 1); if (life <= .02) continue; const al0 = PEN.wn ? .62 : 1, H = w.h * (.35 + .65 * life) * (PEN.wn ? .7 : 1) /* 有紅圈的時候雪薄一點，看得到要躲哪裡 */, n = Math.round(w.w / 1.15), BT = A.bt2, y0 = PEN.y(w.x, w.z); PEN.hold = y0;
      const at = (o, al, y) => { const d = w.d + al - o * o * (w.king ? .022 : .034); return [w.x + sa * d + ca * o, y, w.z + ca * d - sa * o]; }, env = o => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(o) / (w.w / 2), 3)), .6);
      /* 後面蓋過去的雪地 */ for (const q of [-.28, .28]) { const c = at(w.w * q, -2.6, 0); PEN.flat(0, c[0], c[2], w.w * .42, 3.4 + H, 10, w.sd, 0, M(), { a: .5 * life * al0, x0: .15, y: .05, rot: -w.a }); }
      { const c = at(0, 1.4, 0); PEN.flat(0, c[0], c[2], w.w * .46, 1.9, 4, 0, 0, PEN.pal('fd', [0x5a4a9a, 0x5a4a9a, 0x3a2c78]), { a: .3 * life, x0: 1, y: .04, rot: -w.a }); }
      for (let i = 0; i < n; i++) { const o = ((i + .5) / n - .5) * w.w, e = env(o) * H, b = body(BT, ...((q) => [q[0], q[2]])(at(o, 0, 0))), f = b ? .55 : 1, r = w.t * 9 + i * 1.7 + w.sd, j = PEN.h(w.sd, i); if (e < .12) continue; const c0 = at(o, 0, 0), nr = clamp(Math.hypot(c0[0] - p.x, (c0[2] - p.z - .7) * .8) / 1.7, .22, 1); /* 蓋到主角的那幾團變淡，一直看得到自己在哪 */ for (let l = 0; l < 3; l++) { const ph = r + l * 2.1, al = [-.75, .05, .5][l] * H * .8 + Math.sin(ph) * .16, y = ([.38, .8, 1.12][l] + Math.cos(ph) * .07) * e * f + Math.min(b, 2.6) * .6, s = [1.05, .92, .6][l] * e * (.85 + .3 * j) * f, q = at(o + (j - .5) * .5, al, Math.max(y, s * .4)); PEN.face(l ? 2 : 1, q[0], q[1], q[2], s, s, 13, w.sd + i * 3.1 + l, .12 + .16 * (1 - life), l === 2 ? ICE() : M(), { a: life * al0 * nr, rot: Math.sin(ph * .5) * .5, bias: .5 + l * .25 }); } }
      /* 浪頭的亮邊 */ { const Lc = []; for (let i = 0; i <= 16; i++) { const o = (i / 16 - .5) * w.w * .94, e = env(o) * H; Lc.push(at(o, .55 * H, .25 + 1.28 * e + Math.sin(i * 1.3 + t * 11) * .07)); } PEN.ribbon(3, Lc, v => .3 * H * far * Math.sin(clamp(v, .02, .98) * 3.1416), w.sd, 0, P, { kind: 10, a: .7 * life, x0: .2, bias: 1.2 }); PEN.ribbon(4, Lc, v => .1 * H * far * Math.sin(clamp(v, .02, .98) * 3.1416), w.sd, 0, P, { kind: 11, a: .9 * life, x0: 1, bias: 1.4 }); }
      PEN.hold = null; if (puff) for (let i = 0; i < (w.king ? 5 : 3); i++) { const o = (R() - .5) * w.w, q = at(o, .6, .3 + R() * H); FLO.smoke(q[0], q[1], q[2], .5 + R() * .4 * H, M(), { vx: sa * 7, vz: ca * 7, vy: 1.5 + R() * 2.5, g: 3, T: .6 }); if (i < 2) FLO.sparks(q[0], q[1] + .4, q[2], 1, i ? P : M(), { v: 6, up: 9, w: .1, T: .55 }); }
      for (const q of w.P) { const e = env(q.o) * H, c = at(q.o, .25 + q.d * .5, 0), b = body(BT, c[0], c[2]), hop = Math.abs(Math.sin(w.t * 7 + q.w)) * .3, y = 1.15 * e + hop + Math.min(b, 4.5) * .8, k = clamp(life * 1.6, .01, 1); X.reset().move(c[0], y0 + y - (typeof Lay !== 'undefined' && Lay.y ? Lay.y(c[0], c[2]) : 0), c[2]).ry(w.a + Math.sin(w.t * 8 + q.w) * .22); if (q.m === 1) X.rx(-1.25 + Math.sin(w.t * 9 + q.w) * .15).move(0, -.1, .4); else if (q.m === 2) X.rx(w.t * 11 + q.w); else X.rx(.18 + Math.sin(w.t * 9 + q.w) * .2); X.rz(Math.sin(w.t * 10 + q.w) * .2).scale(q.s * k * big); K.d(me); }
      if (w.king) { const c = at(0, .5, 0), b = body(BT, c[0], c[2]), k = clamp(life * 1.5, .01, 1), y = .75 * H + Math.min(b, 4) * .7 + Math.abs(Math.sin(w.t * 6)) * .25; X.reset().move(c[0], y0 + y - (typeof Lay !== 'undefined' && Lay.y ? Lay.y(c[0], c[2]) : 0), c[2]).ry(w.a + Math.sin(w.t * 6) * .1).rx(.1 + Math.sin(w.t * 7) * .1).scale(4.8 * k * big); K.d(me, null, .08); X.move(0, .74, .4).scale(.34, .2, .34); K.d(K.put('crownS'), null, .2); }
    }
    /* 後面那條隊伍：看得到大招有多大 */ const n = Math.floor(A.L), H = A.H; for (let i = 0; i < n; i++) { const d = (i + 1) * .56 + .5, j = Math.floor(d / .28), q = H[j]; let x, z, a; if (q) { const o = H[j - 1] || [p.x, p.z]; x = q[0]; z = q[1]; a = Math.atan2(o[0] - x, o[1] - z); } else { const e = H[H.length - 1] || [p.x, p.z], g = p.rot + Math.PI + Math.sin(i * .5) * .25, l = d - (H.length - 1) * .28; x = e[0] + Math.sin(g) * l; z = e[1] + Math.cos(g) * l; a = p.rot; } X.reset().move(x, Math.abs(Math.sin(t * 9 + i * .9)) * .13, z).ry(a).rz(Math.sin(t * 9 + i * .9) * .16).rx(-1.35).move(0, -.1, .42).scale(.78); K.d(me); }
  };

  /* ================= 光、停頓、震動 ================= */
  D.fx = function (v, d) {
    const P = col(d.tr), cm = cmf(v), S = v.sim, dx = S.b ? MAP.beast[0] - S.p.x : 0, dz = MAP.beast[1] - S.p.z, l = Math.hypot(dx, dz) || 1;
    if (d.k === 'blow') { /* 吹哨：嘴邊一小圈聲音 */ FLO.add({ ty: 'o', x: d.x, y: 2.1, z: d.z + .5, s: 1.1, pal: P, T: .26, a: .7 }); FLO.sparks(d.x, 2.1, d.z + .5, 3, Y(), { v: 5, up: 5, w: .08, T: .3 }); FLO.smoke(d.x, .25, d.z + .2, .4, M(), { T: .45 }); return; }
    if (d.k === 'horn') { /* 安靜一下，地上的雪開始抖 */ for (let i = 0; i < 3; i++) FLO.add({ ty: 'o', x: d.x, y: 2.2, z: d.z + .5, s: 2 + i * 1.5, pal: P, T: .42, d: i * .12, a: .7 }); for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = FLO.r(1.5, 6); FLO.add({ ty: 's', x: d.x + Math.sin(a) * r, y: .2, z: d.z + Math.cos(a) * r, vy: FLO.r(3, 7), g: 12, k: 1, T: .5, w: .08, len: .05, pal: M(), d: R() * .3 }); } PEN.push = Math.max(PEN.push || 0, .06 * cm); ARM.shake(v, .1 * cm); return; }
    if (d.k === 'roar') { ARM.shake(v, .14 * cm); PEN.push = Math.max(PEN.push || 0, .025 * cm); return; }
    if (d.k === 'king') { v.text(d.x, .4, d.z + 3.5, '讓開讓開！', '#fff', 26, .9); ARM.shake(v, .3 * cm); PEN.push = Math.max(PEN.push || 0, .09 * cm); PEN.dimA = cm; return; }
    const S1 = Math.sin(d.a || 0), C1 = Math.cos(d.a || 0);
    if (d.k === 'crash') { /* 雪牆撞上去：停一格、雪往上噴、往兩邊捲 */ const K = d.king, B = d.beast; if (d.i === 1) { if (K || v.t - (FLO.gt ?? -9) >= .4) { FLO.gt = v.t; v.imF = Math.max(v.imF || 0, K ? .1 : .045); } ARM.shake(v, (K ? .5 : .2) * cm); } const n = B ? K ? 14 : 8 : 3; for (let i = 0; i < n; i++) { const a = (d.a || 0) + (R() - .5) * 3, q = FLO.r(4, K ? 12 : 8); FLO.smoke(d.x + (R() - .5) * (B ? 3 : 1), d.y * FLO.r(.3, 1), d.z + .2, FLO.r(.6, 1.1) * (K ? 1.4 : B ? 1 : .6), M(), { vx: Math.sin(a) * q, vz: Math.cos(a) * q * .6, vy: FLO.r(3, K ? 10 : 7), g: 7, T: .75, l: 3 }); } FLO.glow(d.x, d.y, d.z + .4, B ? K ? 4 : 2.4 : 1.2, P, { T: K ? .24 : .15, l: 3 }); FLO.sparks(d.x, d.y, d.z + .3, K ? 18 : B ? 9 : 4, P, { v: K ? 14 : 10, up: 10, w: .12, T: .6 });
      if (K) { FLO.ring(d.x, d.z, 8, M(), { T: .55 }); PEN.push = Math.max(PEN.push || 0, .1 * cm); } if (B) { FLO.hit(dx / l * .5, dz / l, K ? 6.5 : 3); FLO.shove(S1, C1, K ? 1.6 : .6, K ? .4 : .14); v.imHop = Math.max(v.imHop || 0, (K ? 1.1 : .35) * cm); ARM.knock(v, K ? 1.6 : .8); ARM.chips(v, d.x, d.y, d.z + .3, K ? 14 : 5, ARM.meat, 10, .2); } return; }
    if (d.k === 'boom') { /* 平常每四次的大企鵝 */ if (v.t - (v.rmO || -9) < .05) return; v.rmO = v.t; if (v.t - (FLO.gt ?? -9) >= .4) { FLO.gt = v.t; v.imF = Math.max(v.imF || 0, .035); } ARM.shake(v, .14 * cm); FLO.glow(d.x, 1, d.z + .4, 1.9, P, { T: .17 }); FLO.ring(d.x, d.z, 2.6, M(), { T: .32 }); for (let i = 0; i < 5; i++) { const a = R() * 6.28; FLO.smoke(d.x, .4, d.z, .6, M(), { vx: Math.sin(a) * 5, vz: Math.cos(a) * 4, vy: 2, T: .55 }); } FLO.sparks(d.x, .9, d.z, 7, Y(), { v: 9, up: 8, w: .11 }); if (d.beast) { ARM.knock(v, .9); FLO.hit(dx / l * .5, dz / l, 2.4); ARM.chips(v, d.x, 1.6, d.z, 4, ARM.meat, 8, .18); } if (d.tr > 3) v.bolt(d.x, d.z, d.c, 1); return; }
    /* 撞到：叮叮咚咚 */ if (d.h > 3 && d.n % 2) return; FLO.glow(d.x, d.y + .1, d.z + .35, d.beast ? d.ult ? 1.35 : 1.15 : .8, d.n % 3 ? P : Y(), { T: .13, l: d.beast ? 3 : 4 }); if (d.beast || d.n % 2) FLO.sparks(d.x, d.y, d.z + .3, d.ult ? 4 : 3, d.n % 2 ? Y() : P, { v: 9, up: 6, w: .1, T: .36 }); if (d.beast) { if (d.n % 2) FLO.smoke(d.x, d.y, d.z + .4, .45, M(), { T: .4, l: 3 }); if (d.ult && d.n % 3 === 0) ARM.chips(v, d.x, d.y, d.z, 2, ARM.meat, 7, .17); ARM.knock(v, .16); FLO.hit((d.n % 2 ? 1 : -1) * .5, dz / l, d.ult ? 1 : .7); } ARM.shake(v, .025 * cm);
  };
  D.snd = function (s, d) {
    if (d.k === 'blow') { s.tone(2050, 2250, .08, .085, 'square'); s.noise(5200, 4200, .07, .07, 3, 'bandpass'); s.noise(900, 2200, .16, .16, .8, 'bandpass', .05); }
    else if (d.k === 'horn') { [0, .13, .26].forEach((q, i) => { s.tone(1900 + i * 200, 2200 + i * 260, .1, .13, 'square', q); }); s.noise(120, 420, .55, .5, .7, 'lowpass', .05); }
    else if (d.k === 'roar') { s.noise(300, 1500, .3, .42, .7, 'bandpass'); s.noise(1500, 260, .35, .4, .6, 'lowpass', .28); s.tone(95, 60, .45, .4, 'sine'); }
    else if (d.k === 'king') { s.tone(100, 210, .5, .45, 'sawtooth'); s.noise(260, 1800, .5, .6, .7, 'bandpass'); [0, .1, .2].forEach((q, i) => s.tone(2100 + i * 260, 2500 + i * 260, .09, .1, 'square', q)); }
    else if (d.k === 'crash') { if (d.i > 1) return; s.tone(d.king ? 210 : 260, d.king ? 32 : 70, d.king ? .5 : .16, d.king ? .95 : .55, 'sine'); s.noise(1900, 180, d.king ? .5 : .2, d.king ? .85 : .5, .6, 'lowpass'); if (d.king) [0, 1, 2, 3, 4, 5].forEach(i => s.tone(523 * Math.pow(2, [0, 4, 7, 12, 16, 19][i] / 12), 523 * Math.pow(2, [0, 4, 7, 12, 16, 19][i] / 12), .16, .1, 'triangle', .1 + i * .05)); }
    else if (d.k === 'boom') { s.tone(300, 60, .16, .6, 'triangle'); s.noise(1300, 200, .14, .45, .6, 'lowpass'); }
    else if (d.k === 'bump') { const f = 523 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19][d.n % 9] / 12); s.tone(f, f * .85, .06, .12, 'triangle'); s.noise(1700, 600, .035, .22, .9); }
  };
}
