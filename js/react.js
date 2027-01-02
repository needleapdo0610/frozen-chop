/* 砍到天荒地凍 — 被打到的反應（react.js）。放在 flow.js 後面、main.js 前面。所有武器共用。
   線上版量到的：一次倒六隻跟倒一隻一樣大聲；倒下的怪只飛兩公尺、不到半秒就不見；小怪沒有停頓。
   這裡只管看起來、聽起來、摸起來，傷害、血量、掉的東西都不動：
   1. 打死：扁一下停住 → 整排飛出去 → 彈一下、撞倒別隻 → 炸成肉塊
   2. 打不死：壓扁、跳起來、往後歪
   3. 同一格倒幾隻，就合成「一聲」更大更沉的，再接一串往上爬的音，不會互相蓋掉
   4. 連續收拾越多：音越高、飛越遠、帶火花尾巴 */
'use strict';
const RC = {
  on: true, only: null, /* 只開哪幾把：null＝全部 */ F: [], ring: [], cam: 0, camT: -9, n: 0, MAXF: 26, lv: 0, kt: -9, vib: -9,
  /* 每把武器自己的飛法：out 往外、up 往上、hold 停多久、sw 甩的方向。寫在這裡的武器，倒下的樣子由這支管 */ FEEL: { gun: {} },
  use(S) { const w = S.wep(); return this.on && !!w && (!this.only || !!this.only[w.id]); },
  calm: () => typeof IMP !== 'undefined' && IMP.calm,
  /* 連續收拾幾隻 → 第幾級 */ level: n => n < 5 ? 0 : n < 12 ? 1 : n < 25 ? 2 : n < 45 ? 3 : 4,
  buzz(ms) { /* 安卓手機會震；iPhone 的瀏覽器不給網頁震動，叫了也沒事 */ try { if (this.t - this.vib > .11 && typeof navigator !== 'undefined' && navigator.vibrate && RC.shake !== false) { this.vib = this.t; navigator.vibrate(ms); } } catch (e) { } },
  t: 0,
  /* 牛群那支可能排在這支後面，等開始玩了才去改它的範圍 */ late() { this.lt = 1; if (typeof HERD === 'undefined' || !HERD.C) return; for (const id in this.NEAR) { const q = this.NEAR[id].area, a = HERD.C.AREA && HERD.C.AREA[id]; if (q && a) Object.assign(a, { r: q.r, a: q.a, n: q.n + 2, m: .85 }); } },
  herds(S) { if (!this.lt) this.late(); const o = []; if (S.wld && S.wld.on) o.push({ k: 'w', dead: S.wld.dead, live: S.wld.C, com: S.wld.combo }); if (S.hd && typeof HERD !== 'undefined' && HERD.drawOne && HERD.on(S)) o.push({ k: 'c', dead: S.hd.dead, live: S.hd.C, com: S.hd.com }); return o; },
  /* ---- 這一格有誰倒下、誰被打到 ---- */
  scan(v) {
    const S = v.sim, p = S.p, use = this.use(S); for (const h of this.herds(S)) {
      for (const c of h.live) { if (c.flash > (c.rf || 0) + .06 && c.hp > 0 && c.st !== 'dead' && use) this.poke(v, c, h); c.rf = c.flash; }
      if (!use) continue; const L = []; for (const q of h.dead) if (!q.rc) { q.rc = 1; if (this.FEEL[S.wep().id]) delete q.dr; if (!q.dr) L.push(q); } if (!L.length) continue; for (const q of L) h.dead.splice(h.dead.indexOf(q), 1); this.kill(v, L, h, p);
    }
  },
  /* 沒打死：扁、跳、往後仰 */
  poke(v, c, h) { const p = v.sim.p, a = Math.atan2(c.x - p.x, c.z - p.z), big = c.k === 'boss' || c.k === 'bull'; c.rq = { t: 0, T: big ? .26 : .34, a, s: big ? .35 : 1 }; },
  live(S, dt) { for (const h of this.herds(S)) for (const c of h.live) { const q = c.rq; if (!q) continue; q.t += dt; const k = q.t / q.T; if (k >= 1) { c.rq = null; c.rv = null; continue; } const w = c.rv || (c.rv = { y: 0, rx: 0, rz: 0, sq: 0 }), up = Math.sin(Math.min(1, k * 1.15) * 3.1416), f = Math.sin(q.a - c.rot), g = Math.cos(q.a - c.rot); w.y = k < .16 ? 0 : up * .62 * q.s; w.sq = (k < .16 ? 1.5 : Math.cos((k - .16) * 9) * -1.1 * (1 - k)) * q.s; w.rx = g * .75 * up * q.s; w.rz = -f * .75 * up * q.s; } },
  /* 倒下一群 */
  kill(v, L, h, p) {
    const n = L.length, S = v.sim, lv = this.lv = this.level(h.com || 1), cm = this.calm() ? .4 : 1, sup = this.sup > this.t - .05, heavy = n >= 4 || sup, B = L.some(q => q.k === 'boss' || q.k === 'bull' || q.k === 'gold'); let cx = 0, cz = 0; for (const q of L) { cx += q.x / n; cz += q.z / n; }
    const E = this.FEEL[S.wep().id] || {}, base = (E.out || 1) * (8.5 + Math.min(n, 8) * .55 + lv * .7 + (sup ? 2.5 : 0)), hold = (E.hold || 1) * (.045 + Math.min(n, 8) * .006 + (sup ? .02 : 0)) * (cm < 1 ? .5 : 1), M = PEN.pal('meat'), sd = v.sd || 1;
    L.forEach((q, i) => {
      if (this.F.length >= this.MAXF) this.pop(v, this.F.shift(), 1); const big = q.k === 'boss' || q.k === 'bull', dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, sw = (R() - .5) * .5 + (this.arc ? sd * .22 : 0) + (E.sw || 0) * sd, c = Math.cos(sw), s = Math.sin(sw), ux = (dx * c + dz * s) / l, uz = (dz * c - dx * s) / l, w = base * (big ? .55 : .8 + R() * .5);
      const f = { q, h: h.k, x: q.x, y: 0, z: q.z, vx: ux * w, vz: uz * w, vy: (E.up || 1) * (big ? 7 : 7.5 + R() * 4.5) + Math.min(n, 8) * .2, rot: q.rot, a: Math.atan2(ux, uz), sp: (big ? 6 : 11 + R() * 9), rx: 0, ry: (R() - .5) * 8, t: 0, hold: hold + i * .0035, b: 0, hit: 0, sq: 1, big, tr: lv > 1, sd: R() * 99 };
      /* 偶爾一隻黏在螢幕上再滑下去。一分鐘最多一次；打王、有紅圈、怕晃的時候不出現，大隻的也不會 */ if (!big && (q.r || 0) < .85 && n > 2 && cm === 1 && this.t - this.camT > 60 && !(S.b.info.boss && S.b.st === 'on' && Math.hypot(p.x - MAP.beast[0], p.z - MAP.beast[1]) < 24 && !(S.wld && S.wld.on)) && !S.hazards.some(z => !z.done) && R() < .3) { this.camT = this.t; f.cam = 1; f.vx *= .3; f.vz = 9; f.vy = 14; } this.F.push(f);
      if (i < 7) { PEN.B = 2; FLO.glow(q.x, .75, q.z + .3, big ? 2.6 : 1.25, this.hot(lv), { T: .13, d: i * .003 }); PEN.B = 0; }
    });
    /* 肉：一群合起來噴一把，不是每隻各噴一把 */ const m = Math.min(16, 3 + n * 2); for (let i = 0; i < Math.min(5, 1 + (n >> 1)); i++) { const q = L[i % n], a = Math.atan2(q.x - p.x, q.z - p.z) + (R() - .5) * 1.2, w = 5 + R() * 6; v.deb && v.deb(i % 3 === 2 && n > 3 ? 'steak' : 'meat', { x: q.x, y: .8, z: q.z, vx: Math.sin(a) * w, vz: Math.cos(a) * w, vy: 6 + R() * 5, s: .75 + R() * .5, life: .8 + R() * .3 }); } PEN.B = 2; for (let i = 0; i < Math.min(4, n); i++) { const q = L[i]; FLO.sparks(q.x, .8, q.z, Math.ceil(m / Math.min(4, n)), i % 2 ? M : this.hot(lv), { dir: Math.atan2(q.x - p.x, q.z - p.z), fan: .9, v: 13 + lv, up: 6, w: .12, T: .45, d: hold }); }
    if (n > 1) { FLO.ring(cx, cz, 1.8 + Math.min(n, 9) * .42, this.snow(), { T: .34, d: hold * .6 }); for (let i = 0; i < Math.min(6, n + 1); i++) { const a = Math.atan2(cx - p.x, cz - p.z) + (R() - .5) * 2.4, w = 5 + R() * 5; FLO.smoke(cx + (R() - .5) * 2, .25, cz + (R() - .5), .55, this.snow(), { vx: Math.sin(a) * w, vz: Math.cos(a) * w, vy: .8, T: .6, d: hold }); } } PEN.B = 0;
    /* 停、推、聲音、震動，全在這一格 */ v.imF = Math.max(v.imF || 0, hold); v.imSw = .42; const d = Math.hypot(cx - p.x, cz - p.z) || 1, kk = Math.min(.55, .1 * n + (sup ? .15 : 0)) * cm; v.kick = { x: (cx - p.x) / d * kk, z: (cz - p.z) / d * kk }; v.cam.shake = Math.max(v.cam.shake, Math.min(.34, .045 + .035 * n) * cm); if (heavy) PEN.push = Math.max(PEN.push || 0, Math.min(.05, .008 * n) * cm);
    if (this.snd) this.say(this.snd, 'kill', n + (B ? 3 : 0) + (sup ? 2 : 0), lv, h.com || n); this.buzz(n > 3 ? 28 : n > 1 ? 18 : 10); this.kt = this.t;
  },
  hot(lv) { return PEN.pal('rc' + lv, [[0xffffff, 0xffb9a0, 0xe8505a], [0xffffff, 0xffc98a, 0xe8604a], [0xffffff, 0xffdc7a, 0xf08a2c], [0xffffff, 0xffe66a, 0xff9a1f], [0xffffff, 0xffef8a, 0xffb21f]][lv]); }, snow: () => PEN.pal('fs', [0xffffff, 0xe6e6fb, 0xa9a6d6]),
  /* ---- 飛 ---- */
  step(v, dt) {
    this.t = v.t; const S = v.sim, K = []; if (!this.F.length) return; const H = this.herds(S);
    for (const f of this.F) {
      if (f.hold > 0) { f.hold -= dt; if (f.hold > 0) { K.push(f); continue; } } f.t += dt;
      if (f.stick !== undefined) { f.stick += dt; if (f.stick > .75) continue; K.push(f); continue; }
      f.vy -= 25 * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; f.rx += f.sp * dt; f.rot += f.ry * dt * .3; f.sq = Math.max(0, f.sq - dt * 6);
      if (f.cam) { if (f.t > .42) { f.stick = 0; this.snd && this.say(this.snd, 'splat', 1, 0, 0); this.buzz(20); } K.push(f); continue; }
      /* 撞到還站著的：把牠也撞歪，自己慢一點 */ if (f.hit < 2 && f.y < 1.4) { const g = H.find(q => q.k === f.h); if (g) for (const c of g.live) { if (c.st === 'dead' || c.hp <= 0 || c.t < 0) continue; const ex = c.x - f.x, ez = c.z - f.z, r = c.r + .5; if (ex * ex + ez * ez > r * r) continue; f.hit++; const big = c.k === 'boss' || c.k === 'bull', m = big ? .06 : .32; c.kx += clamp(f.vx * m, -4, 4); c.kz += clamp(f.vz * m, -4, 4); c.sq = 1; c.flash = Math.max(c.flash, .7); this.poke(v, c, g); c.rf = c.flash; f.vx *= .72; f.vz *= .72; f.vy = Math.max(f.vy, 3.4); f.sq = .8; if (this.snd) this.say(this.snd, 'bump', 1, this.lv, 0); break; } }
      if (f.y <= 0 && f.vy < 0) { f.y = 0; const n = this.F.length; if (!f.b && (n < 15 || f.big) && f.vy < -4) { f.b = 1; f.vy *= -.46; f.vx *= .62; f.vz *= .62; f.sq = 1; f.sp *= .8; if (n < 10) FLO.smoke(f.x, .2, f.z, f.big ? 1 : .45, this.snow(), { T: .5, vy: .8 }); if (f.big) { v.cam.shake = Math.max(v.cam.shake, .2 * (this.calm() ? .4 : 1)); FLO.ring(f.x, f.z, 3, this.snow(), { T: .4 }); } if (this.snd) this.say(this.snd, f.big ? 'thud' : 'land', 1, this.lv, 0); } else { this.pop(v, f); continue; } }
      if (f.t > 1.7) { this.pop(v, f, 1); continue; } K.push(f);
    } this.F = K;
  },
  /* 最後炸成肉塊 */
  pop(v, f, quiet) { if (!f || f.stick !== undefined) return; const n = this.F.length, M = PEN.pal('meat'); if (!quiet && n < 18) { FLO.glow(f.x, f.y + .5, f.z + .2, f.big ? 2.4 : 1, this.hot(this.lv), { T: .12 }); FLO.sparks(f.x, f.y + .5, f.z, f.big ? 12 : n < 8 ? 4 : 2, M, { v: 6, up: 7, w: .13, T: .5 }); } if (n < 12 || f.big) FLO.smoke(f.x, .35, f.z, f.big ? 1.2 : .5, this.snow(), { T: .5, vy: 1 }); if (v.deb && (n < 9 || f.big)) for (let i = 0; i < (f.big ? 4 : 1); i++) v.deb(i % 2 ? 'steak' : 'meat', { x: f.x, y: .6, z: f.z, vx: (R() - .5) * 5 + f.vx * .3, vz: (R() - .5) * 5 + f.vz * .3, vy: 5 + R() * 3, s: .7 + R() * .4, life: .7 }); if (!quiet && this.snd) this.say(this.snd, 'pop', 1, this.lv, 0); },
  /* ---- 畫：扁 → 拉長 → 翻滾；同一隻怪、同一個模，不多一種 ---- */
  draw(v) {
    const S = v.sim, P = S.p; for (const f of this.F) {
      const q = f.q, h0 = f.hold > 0; let x = f.x, y = f.y, z = f.z, s = q.sc, sq = 0, rx = 0, fl = 0, rot = f.rot; if (h0) { sq = 1.7; fl = 1.5; x += Math.sin(v.t * 120 + f.sd) * .07; } else { const w = Math.min(1, Math.hypot(f.vx, f.vy, f.vz) / 16); sq = f.sq > .05 ? f.sq * 1.2 : -.75 * w; rx = f.rx; fl = Math.max(0, .9 - f.t * 6) + (f.tr && !f.b ? .12 : 0); }
      if (f.stick !== undefined) { const e = PEN.E, k = f.stick, c = v.cam; /* 貼在鏡頭前，往下滑，掉出去 */ if (!e) continue; const cx = c.x + (f.sd % 2 < 1 ? -1 : 1) * Math.min(7, (v.hw || 4) * (1.02 + f.sd % 1 * .1)) /* 黏在左右兩邊，不蓋到主角 */, cz = c.z - Math.min(9, (v.hw || 4) * 1.9), u = .66, X0 = [lerp(cx, e[0], u), lerp(1.2 - k * k * 5, e[1], u), lerp(cz + k * k * 3, e[2], u)]; x = X0[0]; y = X0[1]; z = X0[2]; rot = Math.PI; rot = 0; rx = -.8; sq = k < .12 ? 1.8 : 1.1; s = q.sc * 1.15; fl = k < .06 ? 1 : 0; }
      else if (f.cam) s *= 1 + f.t * .8;
      if (f.h === 'w') WILD.drawOne(v, q.k, x, y, z, rot, s * (q.k === 'boss' ? 2.25 : 1.12), { c: WILD.col(q.k, q.el), rx, sq, f: fl }); else HERD.drawOne(v, q, x, y, z, rot, s, { rx, sq, f: fl });
      if (f.stick === undefined && !h0 && y < 3) v.g.dec(x, .02, z, 1.1 * s, .95 * s, 5, 0, .25, .22, .45, .2 * (1 - y / 3));
      if (f.tr && !h0 && !f.b && f.stick === undefined) { const u = .07; PEN.B = 1; PEN.ribbon(3, [[x - f.vx * u, Math.max(.1, y + .5 - f.vy * u), z - f.vz * u], [x - f.vx * u * .5, y + .5 - f.vy * u * .5, z - f.vz * u * .5], [x, y + .5, z]], w => .5 * w * (PEN.far || 1), f.sd, 0, this.hot(this.lv), { kind: 11, a: .5, x0: .6, bias: .2 }); PEN.B = 0; }
    } void P;
  },
  /* ================= 聲音 =================
     手機喇叭放不出很低的聲音，所以「重」要靠 200～900 Hz 那一段；低音只給戴耳機的人。同一格只發一次。 */
  N: (f, i) => f * Math.pow(2, ([0, 2, 4, 7, 9][((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12),
  say(s, k, n, lv, com) {
    if (!s || !s.ac || !s.ok) return; const A = Math.min(1, n / 7);
    if (k === 'kill') { if (!s.ok('rcK', .03)) return; const v = .62 + .38 * A;
      /* 啪（肉）＋咚（中音）＋轟（低音），越多隻越長越沉 */ s.noise(2900 - 900 * A, 520, .05 + .05 * A, .75 * v, .8); s.tone(760 - 200 * A, 210, .06 + .04 * A, .62 * v, 'triangle'); s.tone(390 - 90 * A, 120, .1 + .08 * A, .6 * v, 'triangle', .004); s.tone(150, 48, .12 + .12 * A, .42 * v, 'sine'); s.noise(980, 330, .08 + .1 * A, .55 * v, 1.1, 'bandpass', .018); s.duck = s.ac.currentTime + .05 + .06 * A;
      if (n > 3) { s.noise(1900, 260, .26 + .16 * A, .4 * v, .6, 'lowpass', .02); s.tone(82, 32, .34, .36, 'sine', .015); s.tone(330, 110, .16, .2, 'square', .01); }
      /* 一串往上爬的音：倒幾隻響幾聲，連續收拾越多起點越高 */ const c = Math.min(6, n), k0 = Math.floor((com || 0) / 4), b = k0 < 9 ? k0 : 4 + (k0 - 4) % 5; /* 爬到頂就回到中間再爬，不會一直停在很尖的地方 */ for (let i = 0; i < c; i++) { const f = this.N(392, b + i); s.tone(f, f * 1.5, .08, .2 - i * .015, i % 2 ? 'triangle' : 'sine', .03 + i * .03); } if (lv > 2 && s.ok('rcH', .25)) s.tone(this.N(784, b), this.N(784, b + 2), .16, .07, 'triangle', .06 + c * .03); s.last.hit = s.ac.currentTime; return; }
    if (k !== 'splat' && k !== 'thud' && s.ac.currentTime < (s.duck || 0)) return; /* 大的那一聲剛響，小的讓開 */
    if (k === 'bump') { if (s.ok('rcB', .07)) { s.noise(1100, 380, .04, .14, 1); s.tone(300, 150, .05, .15, 'triangle'); } return; }
    if (k === 'land') { if (s.ok('rcL', .1)) { s.tone(230, 120, .05, .11, 'triangle'); s.noise(620, 300, .04, .08, .9); } return; }
    if (k === 'pop') { if (s.ok('rcP', .08)) { const f = 300 + R() * 160; s.tone(f, f * 2.1, .06, .13, 'sine'); s.noise(1700, 700, .04, .13, 1.4); } return; }
    if (k === 'thud') { if (s.ok('rcT', .1)) { s.tone(190, 48, .22, .7, 'triangle'); s.noise(600, 110, .2, .4, .7, 'lowpass'); } return; }
    if (k === 'splat') { s.noise(1400, 300, .12, .55, .7); s.tone(520, 150, .16, .3, 'sine'); s.tone(900, 260, .5, .08, 'sine', .14); }
  },
};
globalThis.RC = RC;
if (typeof View !== 'undefined' && typeof FLO !== 'undefined') {
  const V = View.prototype, wrap = (O, k, f) => { const o = O[k]; if (typeof o !== 'function') { console.warn('react.js：找不到 ' + k); return; } O[k] = function (...a) { return f.call(this, o, ...a); }; };
  wrap(V, 'update', function (o, dt, ...a) { const r = o.call(this, dt, ...a); if (RC.on) { RC.t = this.t; RC.scan(this); RC.live(this.sim, dt); RC.step(this, dt); } return r; });
  wrap(V, 'drawPets', function (o, ...a) { const r = o.apply(this, a); if (RC.F.length) RC.draw(this); return r; });
  wrap(V, 'on', function (o, e, d) { if (e === 'wildIn' || e === 'wildOut' || e === 'migrate') RC.F = []; if (e === 'slash' && d.sup || e === 'arm' && (d.big || d.sup)) RC.sup = this.t; if (e === 'slash') RC.arc = d.k === 'blade' || d.k === 'axe' || d.k === 'twin'; return o.call(this, e, d); });
  if (typeof Game !== 'undefined') wrap(Game.prototype, 'on', function (o, e, d) { RC.snd = this.snd; return o.call(this, e, d); });
  /* 舊的「噗」跟我們的合成一聲，不要疊兩次 */ if (typeof Sound !== 'undefined') wrap(Sound.prototype, 'play', function (o, e, d) { if ((e === 'wildPop' || e === 'cowDown' || e === 'wildSweep') && RC.on && RC.act) return; return o.call(this, e, d); });
  if (typeof Sim !== 'undefined') wrap(Sim.prototype, 'step', function (o, ...a) { RC.act = RC.use(this); return o.apply(this, a); });
}

/* ================= 近的武器更早出手、第一下就掃一大片 =================
   雷雲風箏是使用者說爽的標準：遠遠就開打、一出手就是一片。近的武器不變成遠程，
   是「刀風」變長：人還是在怪堆裡，只是還差兩步的時候就先揮出去。王的傷害一秒多少不變。 */
RC.NEAR = {
  blade: { R: 3.7, tr: 2.7, reach: 3.3, area: { r: 4.3, a: 1.4, n: 9, m: .45, kb: 5, s: [4, 1.2] }, arc: 3.6 },
};
if (typeof WILD !== 'undefined') for (const id in RC.NEAR) { const q = RC.NEAR[id], W = WEAPONS.find(w => w.id === id); if (RC.only && !RC.only[id] || !W) continue; if (q.tr) W.tr = [q.tr, Math.max(q.tr, W.tr[1]), ...W.tr.slice(2)]; if (!q.area) continue; W.reach = Math.max(W.reach, q.reach); Object.assign(WILD.AREA[id], q.area, { R: q.R }); }
if (typeof View !== 'undefined' && typeof FLO !== 'undefined') {
  /* 刀風：一道從這邊刷到那邊的光，前緣最亮，尾巴散掉；邊緣帶起雪 */
  RC.slash = (v, d) => {
    const q = RC.NEAR[d.k], T = d.tr || 0, sd = v.sd || 1, sup = d.sup, r = q.arc * (sup ? 1.28 : 1) * (1 + (RC.lv || 0) * .03), P = PEN.pal('rb' + T + (sup ? 's' : ''), sup ? [0xffffff, 0xffe27a, 0xff8a3c] : [[1, 1, 1], T ? mixC(TCOL[d.k][T], [1, 1, 1], .35) : [.86, .93, 1], T ? TCOL[d.k][T] : [.55, .66, .96]]), M = RC.snow(), al = RC.calm() ? .5 : 1, w0 = sup ? 2.0 : 1.7;
    PEN.B = 1.5; for (let k = 0; k < (sup ? 2 : 1); k++) FLO.add({ ty: 'c', x: d.x, y: 1.0 + k * .25, z: d.z, a0: d.rot - sd * w0, a1: d.rot + sd * w0, r: r * (1 - k * .22), w: (sup ? 1.35 : 1) * (1 - k * .3), pal: P, T: sup ? .3 : .22, d: k * .03, a: al, tilt: sd * (sup ? .1 : .2) });
    for (let i = 0; i < (sup ? 9 : 5); i++) { const u = (i + .5) / (sup ? 9 : 5), a = d.rot + sd * w0 * (u * 1.7 - .85), c = r * .92; FLO.smoke(d.x + Math.sin(a) * c, .2, d.z + Math.cos(a) * c, sup ? .7 : .48, M, { vx: Math.sin(a) * 4 + Math.cos(a) * sd * 5, vz: Math.cos(a) * 4 - Math.sin(a) * sd * 5, vy: 1, T: .5, d: u * .06 }); } FLO.sparks(d.x + Math.sin(d.rot) * r * .8, 1, d.z + Math.cos(d.rot) * r * .8, sup ? 12 : 5, P, { dir: d.rot + sd * .9, fan: 1.6, v: 13, up: 3, w: .1, T: .35, d: .03 }); PEN.B = 0;
  };
  const dr = FLO.draw; FLO.draw = function () { const L = this.p; let any = 0; for (const q of L) if (q.ty === 'c') { any = 1; if (q.t < 0) continue; const k = q.t / q.T, h = Math.min(1, k / .42), e = 1 - (1 - h) * (1 - h), tl = Math.max(0, (k - .22) / .78), a1 = lerp(q.a0, q.a1, e), a0 = lerp(q.a0, q.a1, Math.min(.97, tl * tl * .5 + tl * .5)), r = q.r * (.86 + .2 * k), P = [], n = 14; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), s = Math.sin(a - (q.a0 + q.a1) / 2); P.push([q.x + Math.sin(a) * r, q.y + s * q.tilt, q.z + Math.cos(a) * r]); } PEN.cb = q.b || 0; const far = PEN.far || 1, W = u => q.w * far * Math.pow(u, .75) * (u > .94 ? (1 - u) / .06 * .8 + .2 : 1) * (1 - k * .5); PEN.hold = PEN.y(q.x, q.z); PEN.ribbon(3, P, W, q.sd, 0, q.pal, { kind: 10, a: q.a * (1 - k * k) * .9, x0: .25 * (1 - k), bias: 1 }); PEN.ribbon(4, P, u => W(u) * .42, q.sd, 0, q.pal, { kind: 11, a: q.a * (1 - k * k * k), x0: 1, bias: 1.2 }); PEN.hold = null; } PEN.cb = 0; if (any) this.p = L.filter(q => q.ty !== 'c'); try { return dr.apply(this); } finally { if (any) this.p = L; } };
  const on = View.prototype.on; View.prototype.on = function (e, d) { if (e === 'slash' && RC.NEAR[d.k] && RC.NEAR[d.k].arc && RC.use(this.sim) && PEN.on) { const n = this.sl.length, c = this.cut.length, r = on.call(this, e, d); this.sl.length = Math.min(this.sl.length, n); this.cut.length = Math.min(this.cut.length, c); RC.slash(this, d); return r; } return on.call(this, e, d); };
  for (const id in RC.NEAR) if (RC.NEAR[id].arc) FLO.ids[id] = 1;
}
/* 大招延長 */ // 收尾打過了、時間又變長，就重新開一輪
if (typeof RM !== 'undefined' && typeof ARM !== 'undefined') for (const id in RM.ids) { const D = ARM.ults[id] || ARM.by[id]; if (!D || !D.step || D.again) continue; D.again = 1; const st = D.step; D.step = function (S, p, A, dt, c) { const u = A.u; if (c.rage && u && p.rage > .95) { if (u.fin) A.u = null; else if (u.hs) u.hs = 0; } return st.call(this, S, p, A, dt, c); }; }
