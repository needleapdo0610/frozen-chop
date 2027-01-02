/* 砍到天荒地凍 — 樹王：林場的神木改成要站著砍一分鐘以上的大樹，砍爆噴一地木頭（game.js 之後、main.js 之前載入）
   作法：樹王是 sim.trees 裡的一棵「big」樹，血量無限大，主角照原本的砍樹程式揮刀，每一下交給 TK 算進度。
   位置：MAP.king = [x, z] 可指定；沒指定就用 MAP.trees 裡離木料棚最近的那棵大樹，其他大樹變普通樹。
   木頭直接進木料棚，不算進每秒收入（不然照收入算的東西會自己滾大）。存檔只多 s.tk。 */
'use strict';
const TKC = {
  sec: 78,                 // 站著不動大約砍幾秒
  min: 60,                 // 再厲害也至少要砍幾秒
  k: 1.25,                 // 獎勵 = 同樣時間拿巨斧砍普通樹的幾倍；加上松果、樹縫、松鼠，實拿 1.4 ~ 1.55 倍
  logs: [900, 45, 58],     // 拿巨斧砍普通樹一分鐘幾根：起點、每隻巨獸多幾根、到第幾隻封頂（用機器人量的）
  share: [.2, .05, .65],   // 邊砍邊掉、過一關掉（三次）、砍爆
  crack: .03, nut: .008, sqr: .02, bonus: .25, // 額外：樹縫、松果、松鼠，加起來最多幾成
  cd: 420,                 // 幾秒後長出下一棵
  keep: 45, heal: 90,      // 走開幾秒才開始回血、回滿要幾秒
  jack: .1,                // 伐木工最多幫到幾成
  hint: 240,               // 「只差木材」最多幾秒提醒一次
};
const TK = (() => {
  const KINDS = [
    { n: '呼嚕爺爺', c: null }, { n: '櫻花奶奶', c: [1, .56, .7] }, { n: '金杏老爹', c: [1, .74, .2] }, { n: '冰鬍子叔公', c: [.45, .78, .98] },
  ];
  const SAY = [
    ['呼……呼……', '再睡五分鐘……', '誰在幫我抓癢？', '嘶……呼嚕嚕……'],
    ['嗯？有蚊子嗎？', '喂，我的雪被子呢！', '輕一點，那是我的腰', '請你吃松果，走開啦'],
    ['我真的醒了喔！', '踩你喔！我認真的！', '松鼠們，快搬家！', '不要一直砍同一邊！'],
    ['有話好好說！', '我請客！木頭都給你！', '要倒了要倒了要倒了', '我年紀很大了啦！'],
  ];
  const big = () => MAP.trees.filter(q => q[2]);
  const site = () => { if (MAP.king) return MAP.king; const h = MAP.shedIn; let b = null, bd = 1e9; for (const q of big()) { const d = Math.hypot(q[0] - h[0], q[1] - h[1]); if (d < bd) { bd = d; b = q; } } if (!b) for (const q of MAP.trees) { let d = 99; for (const r of MAP.trees) if (r !== q) d = Math.min(d, Math.hypot(q[0] - r[0], q[1] - r[1])); if (99 - d < bd) { bd = 99 - d; b = q; } } return b || [-18, 1]; };
  const data = S => S.s.tk || (S.s.tk = { n: S.s.camp || 0, hp: 1, pd: 0, q: 0, c: 0, cd: 0, bo: 0 });
  const kind = n => KINDS[((n % KINDS.length) + KINDS.length) % KINDS.length];
  /* 這一棵總共值多少木材 */
  const worth = S => TKC.k * TKC.sec / 60 * (TKC.logs[0] + TKC.logs[1] * Math.min(S.s.stage, TKC.logs[2])) * S.logVal();
  const put = S => { // 每次讀檔、遷營：把樹排好
    const q = site(), D = data(S), K = S.K = { x: q[0], z: q[1], st: D.cd > 0 ? 'cd' : 'up', t: 9, ph: Math.min(3, Math.floor((1 - D.hp) * 4)), hitT: 9, away: 0, cb: 0, crk: null, crT: 3, nutT: 5, stT: 7, nut: [], hz: [], sq: [], L: [], acc: 0, shake: 0, dir: 0, say: null, sayT: 2, got: 0, gotT: 0, hs: -1, hint: 60, near: false, R: 1.35 };
    let t = S.trees.find(r => r.x === q[0] && r.z === q[1]); if (!t) { t = { x: q[0], z: q[1], i: S.trees.length, big: false, st: 'up', t: 9, hp: 0, max: 0, shake: 0, dir: 0, by: null, king: 0, wild: 0 }; S.trees.push(t); }
    for (const r of S.trees) if (r.big && r !== t) { r.big = false; r.hp = r.max = 4; } t.big = true; t.king = 1; t.hp = t.max = 1e9; t.st = K.st === 'up' ? 'up' : 'off'; K.tree = t; S._tkc = null; S.trees.xz = null;
  };
  return { KINDS, SAY, big, site, data, kind, worth, put };
})();

{
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; if (typeof o !== 'function') { console.warn('樹王：找不到 Sim.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; };
  wrap('load', function (o, ...a) { this.K = null; const r = o.apply(this, a); TK.put(this); return r; });
  wrap('cols', function (o) { const c = o.call(this), K = this.K; if (!K || !this.s.pads.forest) return c; if (this._tkc === c) return this._tkd; const B = TK.big(); this._tkc = c; return this._tkd = c.filter(q => !(q[2] === .85 && B.some(b => b[0] === q[0] && b[1] === q[1]))).concat([[K.x, K.z, K.R]]); });
  wrap('chopTree', function (o, t, w) {
    if (!t.king) return o.call(this, t, w); const K = this.K, D = TK.data(this), p = this.p;
    if (w === p) { if (this.wep().arm) { if (K.hitT >= .3) this.tkHit(); } /* 會自己出手的武器（雪球、鍋蓋、釣竿、手套……）不一定算揮刀，改看隔了多久打到 */ else if (K.hs !== p.hits) { K.hs = p.hits; this.tkHit(); } return 0; }
    if (K.hitT < 1.5 && D.hp > .1 && (K.jk || 0) < TKC.jack) { K.jk = (K.jk || 0) + .0035; D.hp -= .0035; } K.shake = Math.max(K.shake, .35); this.ev('tkChip', { x: K.x, z: K.z, a: Math.atan2(w.x - K.x, w.z - K.z) }); return 2;
  });
  /* 主角的一下。用「這把武器平常一下要幾秒」算進度，所以多強都差不多一分多鐘 */
  P.tkHit = function () {
    const K = this.K, D = TK.data(this), p = this.p, W = this.wep(), rg = p.rage > 0, gun = W.kind === 'gun', gap = K.hitT > 3 ? .6 : K.hitT, sup = W.arm ? K.cb % 5 === 4 : gun ? p.shell === 0 : p.hits % W.every === 0, a = Math.atan2(p.x - K.x, p.z - K.z); K.hitT = 0; K.away = 0; K.cb = Math.min(60, K.cb + 1); K.shake = Math.min(1.4, Math.max(K.shake, sup ? 1.2 : .8)); K.dir = a;
    let d = (W.arm ? gap * (rg ? 1.35 : 1) * 1.12 : BAL.chop * this.wcd(W) / this.st.aspd / (this.frenzy > 0 ? 1.6 : 1) * (rg ? 1.35 / RAGE.rate : 1) * (sup ? 1.5 : 1)) * (1 + .12 * Math.min(1, K.cb / 24)), hot = false;
    if (K.crk && this.tkIn()) { hot = true; K.crk.hp -= d; d *= 1.9; if (K.crk.hp <= 0) { this.tkPay(this.tkBonus(TKC.crack), 5, { x: K.x + Math.sin(K.crk.a) * 1.1, y: 1.2, z: K.z + Math.cos(K.crk.a) * 1.1, a: K.crk.a }); this.ev('tkCrack', { a: K.crk.a, x: K.x, z: K.z }); K.crk = null; K.crT = 2.5; } }
    d /= TKC.sec * 1.17; const lo = Math.max(0, 1 - D.c / TKC.min), hp = Math.min(D.hp, Math.max(D.hp - d, lo)); D.hp = hp < .001 ? 0 : hp;
    this.ev('tkHit', { x: K.x, z: K.z, a, sup, rg, hot, k: W.kind }); const pr = 1 - D.hp; if (pr > D.pd) { K.acc += TK.worth(this) * TKC.share[0] * (pr - D.pd); D.pd = pr; if (sup || ++K.hn > 2) { K.hn = 0; this.tkPay(K.acc, 1, { x: K.x + Math.sin(a) * 1.1, y: 1.3 + R(), z: K.z + Math.cos(a) * 1.1, a }); K.acc = 0; } } K.hn = K.hn || 0;
    const ph = Math.min(4, Math.floor(pr * 4 + 1e-6)); if (ph > K.ph) { K.ph = ph; K.sayT = 0; if (ph > D.q) { D.q = ph; if (ph < 4) { this.tkPay(TK.worth(this) * TKC.share[1], 7, { x: K.x, y: 4, z: K.z }); this.tkPhase(ph); } } } if (D.hp <= 0) this.tkBurst();
  };
  P.tkBonus = function (f) { const D = TK.data(this), v = Math.min(f, TKC.bonus - (D.bo || 0)); D.bo = (D.bo || 0) + Math.max(0, v); return Math.max(0, v) * TK.worth(this); };
  P.tkIn = function () { const K = this.K, a = Math.atan2(this.p.x - K.x, this.p.z - K.z); return Math.cos(a - K.crk.a) > .72; };
  /* 噴木頭：n 捆，總共值 v */
  P.tkPay = function (v, n, o = {}) {
    if (!(v > 0)) return; const K = this.K; for (let i = 0; i < n; i++) { if (K.L.length > 64) { K.L[Math.floor(R() * K.L.length)].val += v / n; continue; } const a = o.a === undefined ? i / n * TAU + R() * .6 : o.a + (R() - .5) * 1.3, w = (o.v || 1) * (o.a === undefined ? 1.6 + R() * 3.2 : 1.5 + R() * 1.8); K.L.push({ x: o.x + Math.sin(a) * .4, y: o.y, z: o.z + Math.cos(a) * .4, vx: Math.sin(a) * w, vz: Math.cos(a) * w, vy: (o.vy || 4) + R() * 3, val: v / n, t: 0, rot: R() * 6, sp: (R() - .5) * 14, s: o.s || 1, far: o.far || 0, rest: false }); }
  };
  P.tkPhase = function (ph) { const K = this.K; this.ev('tkPhase', { ph, x: K.x, z: K.z }); K.crk = null; K.crT = 1.6; if (ph === 2) for (let i = 0; i < 3; i++) K.sq.push({ x: K.x + (i - 1) * .9, z: K.z + 1.5, y: 4, vy: 3, rot: 0, walk: 0, t: 0, tx: K.x, tz: K.z, w: 0, st: 0, i }); };
  P.tkBurst = function () {
    const K = this.K, D = TK.data(this), V = TK.worth(this) * TKC.share[2] + K.acc; K.acc = 0; this.tkPay(V * .7, 30, { x: K.x, y: 2.4, z: K.z, vy: 7, v: 1.25, far: 1 }); this.tkPay(V * .3, 5, { x: K.x, y: 4, z: K.z, vy: 9, v: .8, s: 1.9, far: 1 }); K.st = 'burst'; K.t = 0; K.crk = null; K.hz = []; K.nut = []; K.tree.st = 'off'; K.cb = 0; K.jk = 0; K.say = null;
    const nm = TK.kind(D.n).n, n = D.n + 1; this.s.tk = { n, hp: 1, pd: 0, q: 0, c: 0, cd: TKC.cd, bo: 0, w: (D.w || 0) + 1 }; for (let i = 0; i < 5; i++) this.count('tree'); this.ev('tkBurst', { x: K.x, z: K.z, v: V, name: nm, n: D.n });
  };
  /* 頂主角一下：往外推，但不會推出砍得到的距離，站著不動也砍得完 */
  P.tkPush = function (v) { const K = this.K, p = this.p, W = this.wep(), dx = p.x - K.x, dz = p.z - K.z, d = Math.hypot(dx, dz) || 1, room = W.tr[0] + .55 - d; v = Math.min(v, Math.max(0, room) * 14); p.vx += dx / d * v; p.vz += dz / d * v; p.hurt = Math.max(p.hurt, .6); p.bump = 1; K.cb = 0; };
  wrap('stepWorker', function (o, w, dt) { const K = this.K; if (w.role === 'jack' && K && K.st === 'up' && K.hitT < 1.5 && w.i < 2 && w.st === 0 && w.tg !== K.tree) { if (w.tg && w.tg.by === w) w.tg.by = null; w.tg = K.tree; } else if (w.role === 'jack' && w.tg && w.tg.king && !(K.hitT < 6)) w.tg = null; return o.call(this, w, dt); });
  /* 砍得到樹王的時候只砍樹王，旁邊的小樹不會把刀搶走 */
  wrap('stepPlayer', function (o, dt, inp) {
    const K = this.K, p = this.p; if (!K || K.st !== 'up' || !this.s.pads.forest) return o.call(this, dt, inp); const W = this.wep(), d = Math.hypot(p.x - K.x, p.z - K.z) - .7, rc = W.tr[0] + .55; if (Math.hypot(inp.x, inp.z) < .12 && K.hitT < 4 && d + .7 > rc && d + .7 < rc + 1.2) { const v = Math.min(3 * dt, d + .7 - rc) / (d + .7); p.x -= (p.x - K.x) * v; p.z -= (p.z - K.z) * v; } /* 被頂開後站著不動，會自己走回砍得到的地方 */ if (d > W.tr[0] + (W.id === 'axe' ? this.lv('cleave') * .1 : 0) - .02) return o.call(this, dt, inp);
    const L = this.trees.filter(t => !t.king && t.hp > 0 && Math.abs(t.x - p.x) < 8 && Math.abs(t.z - p.z) < 8).map(t => [t, t.hp]); for (const q of L) q[0].hp = 0; try { return o.call(this, dt, inp); } finally { for (const q of L) q[0].hp = q[1]; }
  });
  wrap('stepForest', function (o, dt) { o.call(this, dt); if (this.K && this.s.pads.forest) this.stepTK(dt); });
  P.stepTK = function (dt) {
    const K = this.K, D = TK.data(this), p = this.p, far = Math.hypot(p.x - K.x, p.z - K.z); K.t += dt; K.shake = Math.max(0, K.shake - dt * 3.4); K.hitT += dt; K.gotT = Math.max(0, K.gotT - dt); K.near = this.region(p.x, p.z) === 3; K.on = K.st === 'up' && K.hitT < 1.3; if (K.say && (K.say.t += dt) > 2.4) K.say = null;
    if (K.st === 'burst' && K.t > 1.3) { K.st = 'cd'; K.t = 0; }
    if (K.st === 'cd' && D.cd > 0) { D.cd -= dt; if (D.cd <= 0) { D.cd = 0; K.st = 'up'; K.t = 0; K.ph = 0; K.crT = 3; K.tree.st = 'up'; if (far < K.R + .5) this.tkPush(9); this.ev('tkReady', { x: K.x, z: K.z, n: D.n }); } }
    if (K.on) {
      D.c += dt; K.away = 0; if (!K.crk && (K.crT -= dt) <= 0) { let a = 0; for (let i = 0; i < 12; i++) { a = (R() - .5) * 3.5; const x = K.x + Math.sin(a) * 1.95, z = K.z + Math.cos(a) * 1.95; if (Math.cos(a - Math.atan2(p.x - K.x, p.z - K.z)) < .8 && this.region(x, z) === 3 && !this.trees.some(t => !t.king && Math.hypot(t.x - x, t.z - z) < 1)) break; } K.crk = { a, t: 0, hp: 1.6 }; this.ev('tkMark', K.crk); }
      if (K.crk && (K.crk.t += dt) > 9) { K.crk = null; K.crT = 2; }
      if (K.ph >= 1 && (K.nutT -= dt) <= 0) { K.nutT = 6.5 - K.ph; for (let i = 0; i < 2 + K.ph; i++) { const a = R() * TAU, r = i ? 1 + R() * 1.6 : 0; K.nut.push({ x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, t: -i * .12, T: 1.05, rot: R() * 6 }); } this.ev('tkNuts'); }
      if (K.ph >= 2 && (K.stT -= dt) <= 0) { K.stT = 8.5 - K.ph; K.hz.push({ x: p.x, z: p.z, r: 1.35, t: 0, T: 1.2 }); this.ev('tkWarn'); }
      if ((K.sayT -= dt) <= 0) { K.sayT = 6 + R() * 3; const L = TK.SAY[Math.min(3, K.ph)]; let s; do s = L[Math.floor(R() * L.length)]; while (s === K.last); K.last = s; K.say = { s, t: 0 }; }
    } else { K.crk = null; if (K.hitT > 3) K.cb = 0; if (K.st === 'up' && D.hp < 1) { K.away += dt; if (K.away > TKC.keep) { D.hp = Math.min(1, D.hp + dt / TKC.heal); K.ph = Math.min(3, Math.floor((1 - D.hp) * 4)); if (D.hp >= 1) { D.c = 0; K.jk = 0; } } } }
    for (const n of K.nut) { n.t += dt; if (n.st !== 1 && n.t >= n.T) { n.st = 1; if (p.stun <= 0 && Math.hypot(p.x - n.x, p.z - n.z) < .62) { this.tkPush(4); n.dead = 1; this.ev('tkBonk', n); } else this.ev('tkNut', n); } else if (n.st === 1) { if (n.t > n.T + .35 && Math.hypot(p.x - n.x, p.z - n.z) < 1.15) { n.dead = 1; const v = this.tkBonus(TKC.nut); this.tkGet(v); this.ev('tkEat', { x: n.x, z: n.z, v }); } if (n.t > 9) n.dead = 1; } } if (K.nut.some(n => n.dead)) K.nut = K.nut.filter(n => !n.dead);
    for (const h of K.hz) { h.t += dt; if (!h.done && h.t >= h.T) { h.done = 1; const hit = p.stun <= 0 && Math.hypot(p.x - h.x, p.z - h.z) < h.r; if (hit) this.tkPush(9); this.ev('tkStomp', { x: h.x, z: h.z, hit }); } } K.hz = K.hz.filter(h => h.t < h.T + .5);
    for (const q of K.sq) { /* 松鼠抱著木頭亂跑，碰到就還你 */ q.t += dt; if (q.y > 0 || q.vy > 0) { q.vy -= 16 * dt; q.y = Math.max(0, q.y + q.vy * dt); if (!q.y) q.vy = 0; } const dx = q.tx - q.x, dz = q.tz - q.z, d = Math.hypot(dx, dz), v = q.st ? 6 : 3.4; if (d < .2 || (q.w -= dt) <= 0) { q.w = 1 + R() * 1.4; for (let i = 0; i < 9; i++) { const a = R() * TAU, r = q.st ? 9 : 2.6 + R() * 2.6; q.tx = K.x + Math.sin(a) * r; q.tz = K.z + Math.cos(a) * r * .8; if (this.region(q.tx, q.tz) === 3) break; } } else { const m = Math.min(d, v * dt); q.x += dx / d * m; q.z += dz / d * m; q.walk += m; q.rot = angLerp(q.rot, Math.atan2(dx, dz), Math.min(1, dt * 12)); }
      if (!q.st && q.t > .7 && Math.hypot(p.x - q.x, p.z - q.z) < 1.15) { q.st = 1; q.t = 0; q.w = 0; this.tkPay(this.tkBonus(TKC.sqr), 3, { x: q.x, y: .8, z: q.z }); this.ev('tkSqr', q); } if (q.t > (q.st ? 1.6 : 26)) q.dead = 1; } if (K.sq.some(q => q.dead)) K.sq = K.sq.filter(q => !q.dead);
    for (const it of K.L) {
      it.t += dt; if (it.fly) { it.ft += dt / it.fd; const k = Math.min(1, it.ft); it.x = lerp(it.fx, p.x, k * k); it.z = lerp(it.fz, p.z, k * k); it.y = lerp(it.fy, 1.3, k) + Math.sin(k * Math.PI) * 1.4; it.rot += dt * 11; if (k >= 1) { it.dead = 1; this.tkGet(it.val); p.bump = .8; this.ev('tkPick', it); } continue; }
      if (!it.rest) { it.vy -= 15 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt; it.rot += it.sp * dt; if (it.y < .15 * it.s) { it.y = .15 * it.s; if (it.vy < -4) { it.vy *= -.35; it.vx *= .5; it.vz *= .5; it.sp *= .4; } else it.rest = true; } }
      const d = Math.hypot(p.x - it.x, p.z - it.z); if (p.stun <= 0 && it.t > (it.far ? 1 + d * .05 : .4) && it.y < 1.6 && d < (it.far ? 13 : this.st.mag + .5)) { it.fly = true; it.ft = 0; it.fd = .22 + d * .035; it.fx = it.x; it.fy = it.y; it.fz = it.z; } else if (it.t > 25) { it.dead = 1; this.tkGet(it.val); } // 沒撿的，伐木工幫你收
    } if (K.L.some(q => q.dead)) K.L = K.L.filter(q => !q.dead);
    /* 只差木材的時候，偶爾提醒自己去砍比較快 */
    if ((K.hint -= dt) <= 0) { K.hint = 5; if (!K.near && this.region(p.x, p.z) !== 0 && this.p.stun <= 0) { const q = this.tkWant(); if (q) { K.hint = TKC.hint; this.ev('tkHint', q); } } }
  };
  P.tkGet = function (v) { const K = this.K; this.s.wood = Math.min(1e300, this.s.wood + v); K.got = (K.gotT > 0 ? K.got : 0) + v; K.gotT = 1.3; };
  P.tkWant = function () { const w = this.has('wood'), s = this.s; if (s.pads.street) for (const q of WORKS) { const L = this.wneed(q), k = L.find(n => n.c === 'wood'); if (k && k.a < k.n && L.every(n => n === k || n.a >= n.n * .999 || this.has(n.c) >= n.n - n.a) && k.n - k.a > w) return { name: q.name, icon: q.icon, left: k.n - k.a - w }; } let b = null; for (const q of this.uses('wood')) if (!q.work && (!b || q.c < b.c)) b = q; if (!b || b.c <= w || (b.c - w) < 25 * (s.rate.w || 0)) return null; return { name: b.t, icon: b.icon, left: b.c - w }; };
  P.tkGo = function () { const K = this.K, up = K.st === 'up'; let at = [K.x + .2, K.z + 2], tx = '去砍樹王，站在旁邊就會一直砍'; if (!up) { let bd = 1e9; for (const t of this.trees) if (!t.king && t.st === 'up') { const d = Math.hypot(t.x - MAP.shedIn[0], t.z - MAP.shedIn[1]); if (d < bd) { bd = d; at = [t.x + .7, t.z + 1]; } } tx = '自己砍樹，比伐木工快很多'; } this.guide = { at, txt: tx, t: this.time + 45 }; };
  wrap('goal', function (o) { const K = this.K, r = o.call(this); if (!K || !K.on || !K.near) return r; const c = K.crk; if (c && !this.tkIn()) return { x: K.x + Math.sin(c.a) * 1.95, z: K.z + Math.cos(c.a) * 1.95, txt: '站到發光的地方，砍得更快', k: 'w', tk: 1 }; return { x: this.p.x, z: this.p.z, txt: ['樹王還在睡，繼續砍', '小心松果，掉下來可以撿', '看到圈圈就讓開，松鼠抱著木頭跑', '快倒了，加油'][Math.min(3, K.ph)], k: 'w', tk: 1 }; });
}

/* ================= 造型 ================= */
const TKM = {};
if (typeof View !== 'undefined') {
  const C = hex, W = [1, 1, 1], bk = C(0x9a6a48), bd = C(0x6e4632), bl = C(0xb98558), pi = C(0xf0cf9c), pd = C(0xd9a86c), snow = C(0xfafcff), sb = C(0xdfe9ff), dark = C(0x2a2740), gold = C(0xffc94d), red = C(0xe2574c), moss = C(0x7fae5a);
  const bark = (u, v) => { const k = Math.sin(u * 6.283 * 9 + Math.sin(v * 7) * 1.1); return k > .55 ? bd : k < -.75 ? bl : bk; };
  /* 底座：樹根抓著地 */
  TKM.base = [g => {
    g.lathe([[0, .56], [.85, .56], [1.14, .55], [1.28, .46], [1.34, .28], [1.6, 0]], [pd, pi, bl, bk, bd], 20); for (const r of [.4, .75]) g.at(0, .555, 0, q => q.torus(r, .02, pd, 18, 4));
    for (let i = 0; i < 8; i++) { const a = i * .785 + .25, s = Math.sin(a), c = Math.cos(a), l = 1.95 + (i * .37 % 1) * .5, b = a + (i % 2 ? .22 : -.2); g.tube([[s * .8, .42, c * .8, .3], [s * 1.25, .2, c * 1.25, .24], [Math.sin(b) * l * .85, .06, Math.cos(b) * l * .85, .14], [Math.sin(b) * l * 1.1, -.04, Math.cos(b) * l * 1.1, .04]], i % 2 ? bk : bd, 7); }
    for (const a of [1.1, 2.6, 4.4]) g.at(Math.sin(a) * 1.35, .12, Math.cos(a) * 1.3, q => q.ball(.42, .13, .34, snow, 10));
  }];
  /* 樹腰：砍越久越細 */
  TKM.waist = [g => { g.lathe([[1, 1], [1, 0]], pi, 18); for (const y of [.2, .5, .8]) g.at(0, y, 0, q => q.lathe([[1.012, .03], [1.012, -.03]], pd, 18)); }];
  /* 樹幹：原點在樹腰上緣，臉朝 +z */
  TKM.trunk = [g => {
    const R0 = v => 1.3 - .34 * v + .12 * Math.sin(v * 3.1) + .14 * Math.pow(1 - v, 6); g.grid(36, 9, (u, v) => { const a = u * 6.28318, r = R0(1 - v) * (1 + .035 * Math.sin(a * 9 + Math.sin((1 - v) * 7) * 1.1)), y = (1 - v) * 3.75; return [Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(a), .1, Math.cos(a)]; }, (u, v) => bark(u, 1 - v)); g.tf(x => x.rx(Math.PI), q => q.lathe([[0, 0], [1.4, 0]], pi, 18));
    for (const [a, y, r] of [[2.3, 1.1, .3], [-2.1, 2.2, .26], [1.75, 2.5, .2]]) g.at(Math.sin(a) * 1.12, y, Math.cos(a) * 1.12, q => q.tf(x => x.ry(a), v => { v.ball(r, r * 1.1, .14, bd, 10); v.at(0, 0, .06, w => w.ball(r * .6, r * .7, .12, bk, 8)); }));
    /* 鼻子是一截斷掉的樹枝，臉頰紅紅的 */ g.at(0, 1.86, 1.2, q => q.tf(x => x.rx(1.42).scale(1.3), v => { v.cyl(.2, .27, .5, bl, 11, .05); v.at(0, .5, 0, w => w.lathe([[0, .015], [.1, .015], [.17, 0]], [pd, pi], 11)); })); for (const s of [-1, 1]) g.at(s * .86, 1.7, .98, q => q.tf(x => x.ry(s * .72), v => v.ball(.22, .16, .07, C(0xf08a72), 9)));
    for (const [a, y] of [[1.2, .5], [-1.4, .8], [2.9, .4], [-2.7, 1.4]]) g.at(Math.sin(a) * 1.25, y, Math.cos(a) * 1.25, q => q.ball(.3, .16, .3, moss, 8));
  }];
  /* 鬍子：一大把往下垂，兩撇翹起來 */
  TKM.beard = [g => { for (let row = 0; row < 2; row++) for (let i = 0; i < 9 - row * 2; i++) { const n = 9 - row * 2, k = (i - (n - 1) / 2) / ((n - 1) / 2), a = k * (.95 - row * .25), r = 1.32 + row * .1, l = 1.05 - Math.abs(k) * .5 - row * .2; g.at(Math.sin(a) * r, .98 + Math.abs(k) * .42 - row * .05, Math.cos(a) * r, q => q.tf(x => x.ry(a).rx(Math.PI + .1), v => v.lathe([[0, l], [.1, l * .75], [.23, l * .3], [.24, .05], [.12, -.1], [0, -.12]], (i + row) % 2 ? snow : sb, 9))); }
    for (const s of [-1, 1]) g.tube([[s * .04, 1.6, 1.5, .12], [s * .34, 1.5, 1.46, .17], [s * .72, 1.52, 1.24, .14], [s * 1.0, 1.72, 1.0, .08], [s * 1.08, 1.92, .9, .03]], snow, 8); }];
  /* 五官各自一塊，才能換表情 */
  TKM.eye = [g => { g.ball(.27, .3, .16, snow, 14); g.torus && 0; }];
  TKM.pup = [g => { g.ball(.13, .16, .07, dark, 11); g.at(-.045, .06, .055, q => q.ball(.042, .045, .03, W, 7)); }];
  TKM.lid = [g => { g.ball(.3, .32, .2, bl, 14); const L = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * 2.1; L.push([Math.sin(a) * .27, -.09 - Math.cos(a) * .1, .185 * Math.cos(a * .7), .032]); } g.tube(L, dark, 5); }];
  TKM.half = [g => g.ball(.305, .33, .2, bl, 14)];
  TKM.brow = [g => { for (let i = 0; i < 4; i++) g.at(-.27 + i * .18, .03 * Math.sin(i * 1.4), 0, q => q.tf(x => x.rz(.2 - i * .12), v => v.ball(.16, .1, .11, i % 2 ? snow : sb, 8))); }];
  TKM.mS = [g => { g.ball(.14, .13, .06, dark, 10); g.at(0, -.04, .03, q => q.ball(.08, .06, .04, red, 8)); }];
  TKM.mG = [g => { g.tf(x => x.rx(0), q => q.box(.62, .22, .1, dark, .09, 2)); for (let i = 0; i < 4; i++) g.at(-.2 + i * .135, i % 2 ? .045 : .05, .05, q => q.box(.105, .1, .05, i === 1 ? gold : snow, .02, 1)); }];
  TKM.mP = [g => { g.ball(.4, .33, .1, dark, 14); g.at(0, -.13, .06, q => q.ball(.2, .13, .06, red, 10)); for (const x of [-.11, .11]) g.at(x, .19, .07, q => q.box(.17, .12, .05, snow, .02, 1)); }];
  TKM.sweat = [g => g.lathe([[0, .3], [.07, .12], [.1, 0], [.07, -.08], [0, -.1]], C(0x8fdcff), 8), { cast: false }];
  /* 樹冠：往後收，臉才露得出來。白色頂點，畫的時候上色 */
  const TIER = [[0, 2.3, 1.75], [1.15, 1.8, 1.6], [2.2, 1.25, 1.55]], scal = (g, r, h, c0, c1, y0, inset) => g.grid(30, 5, (u, v) => { const a = u * 6.28318, f = Math.pow(v, .85), w = 1 + .09 * v * Math.abs(Math.sin(a * 5)) - .05 * v, z = Math.cos(a) * r * f * w, k = z > 0 ? .8 : 1; return [Math.sin(a) * r * f * w, h * (1 - v) + y0 - (v > .9 ? .16 * Math.abs(Math.sin(a * 5)) : 0), z * k, Math.sin(a) * .8, .55, Math.cos(a) * .8]; }, (u, v) => mixC(c0, c1, v));
  TKM.leaf = [g => { for (const [y, r, h] of TIER) g.at(0, y, 0, q => { scal(q, r, h, [1.18, 1.18, 1.18], [.74, .74, .74], 0); q.tf(x => x.scale(1, 1, .9).rx(Math.PI), v => v.lathe([[0, -.35], [r * .55, -.2], [r * .93, .05]], [.5, .5, .5], 20)); }); }];
  TKM.snow = [g => { for (const [y, r, h] of TIER) g.at(0, y + .07, 0, q => { scal(q, r * .62, h * .66, snow, snow, h * .38); for (let i = 0; i < 6; i++) { const a = i * 1.047 + y; q.at(Math.sin(a) * r * .78, h * .16, Math.cos(a) * r * .66, v => v.ball(.3, .11, .24, snow, 8)); } }); }];
  TKM.crown = [g => { g.lathe([[.5, .34], [.56, 0], [.5, 0], [.44, .34]], gold, 14); g.torus(.55, .08, C(0xffe39a), 16, 6); for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.at(Math.sin(a) * .5, .3, Math.cos(a) * .5, q => { q.tf(x => x.ry(a).rx(.18), v => { v.cone(.15, .55, gold, 6); v.at(0, .56, 0, w => { w.ball(.1, .11, .1, C(0xc8793c), 8); w.at(0, .07, 0, z => z.ball(.115, .055, .115, bd, 8)); }); }); }); g.at(Math.sin(a + .63) * .56, .16, Math.cos(a + .63) * .56, q => q.ball(.08, .08, .08, i % 2 ? red : C(0x5cc7e8), 8)); } }];
  /* 手：樹枝，原點在肩膀，往上長 */
  TKM.arm = [g => { g.tube([[0, 0, 0, .24], [.12, .55, 0, .19], [-.02, 1.1, .05, .15], [.1, 1.5, .1, .13]], bk, 8); for (const [x, z, l] of [[-.34, .05, .5], [.1, .2, .62], [.5, .02, .48]]) g.tube([[.1, 1.45, .1, .11], [.1 + x * .6, 1.45 + l * .6, .1 + z, .08], [.1 + x, 1.45 + l, .12 + z * 1.3, .03]], bk, 6); g.at(-.06, .85, .1, q => q.tf(x => x.rz(1), v => v.ball(.24, .07, .15, C(0x6fbf73), 8))); }];
  /* 每一種的裝飾，放在樹冠上 */
  TKM.k0 = [g => { g.at(1.15, 1.35, 1.0, q => { q.torus(.32, .13, C(0xc08a50), 12, 6); q.torus(.22, .1, bd, 10, 5); for (const [x, z] of [[-.12, 0], [.12, .04], [0, -.12]]) q.at(x, .12, z, v => v.ball(.12, .16, .12, C(0xbfe6ff), 8)); }); g.at(-1.2, .75, 1.35, q => { q.cyl(.09, .11, .3, snow, 8); q.at(0, .27, 0, v => v.lathe([[0, .24], [.2, .16], [.28, 0], [0, .02]], red, 10)); }); }];
  TKM.k1 = [g => { for (let i = 0; i < 11; i++) { const a = i * 2.4, y = i * .27, r = 2.05 - y * .52; g.at(Math.sin(a) * r, y + .22, Math.cos(a) * r * .84, q => { for (let k = 0; k < 5; k++) q.at(Math.sin(k * 1.257) * .13, 0, Math.cos(k * 1.257) * .13, v => v.ball(.12, .06, .12, C(0xfff0f5), 7)); q.at(0, .05, 0, v => v.ball(.07, .06, .07, gold, 6)); }); } }];
  TKM.k2 = [g => { for (let i = 0; i < 7; i++) { const a = i * .9 - 2.7, r = 2.05; g.at(Math.sin(a) * r, .15, Math.cos(a) * r * .84, q => { q.cyl(.02, .02, .25, dark, 5); q.at(0, -.18, 0, v => { v.ball(.19, .23, .19, i % 2 ? red : C(0xff9a3d), 10); v.at(0, .2, 0, w => w.cyl(.1, .1, .06, gold, 8)); v.at(0, -.26, 0, w => w.cyl(.1, .1, .06, gold, 8)); }); }); } }];
  TKM.k3 = [g => { for (let i = 0; i < 15; i++) { const a = i * .419 - 2.9, r = 2.12, l = .4 + (i * .61 % 1) * .45; g.at(Math.sin(a) * r, .02, Math.cos(a) * r * .84, q => q.tf(x => x.rx(Math.PI), v => v.cone(.1, l, i % 2 ? C(0x9fe6ff) : C(0xdaf6ff), 6))); } }];
  TKM.nut = [g => { g.ball(.24, .27, .24, C(0xd08a3e), 12); g.at(0, .14, 0, q => q.lathe([[0, .2], [.18, .14], [.28, 0], [0, .02]], bd, 12)); g.at(0, .32, 0, q => q.cyl(.03, .04, .12, bd, 6)); g.at(0, -.24, 0, q => q.tf(x => x.rx(Math.PI), v => v.cone(.05, .1, pi, 6))); }];
  TKM.sqr = [g => { const f = C(0xc4703a), l = C(0xffe6c4); g.at(0, .34, 0, q => q.ball(.24, .3, .24, f, 12)); g.at(0, .3, .1, q => q.ball(.17, .23, .17, l, 10)); g.at(0, .72, .1, q => { q.ball(.24, .21, .22, f, 12); q.at(0, -.05, .14, v => v.ball(.13, .1, .11, l, 8)); q.at(0, -.01, .25, v => v.ball(.035, .03, .03, dark, 6)); for (const s of [-1, 1]) { q.at(s * .12, .05, .17, v => v.ball(.045, .055, .035, dark, 7)); q.at(s * .14, .2, -.02, v => v.cone(.075, .2, f, 6)); q.at(s * .15, -.05, .15, v => v.ball(.05, .035, .03, C(0xff9f8a), 6)); } }); for (const s of [-1, 1]) g.at(s * .12, .06, .08, q => q.ball(.09, .06, .14, f, 7)); g.tube([[0, .15, -.2, .1], [0, .3, -.5, .2], [0, .75, -.58, .27], [0, 1.12, -.4, .2], [0, 1.18, -.18, .07]], (u, v) => v > .6 ? l : f, 9); }];
  /* 樹縫：發光的裂痕 */
  TKM.crk = [g => { const L = [[0, .75], [.14, .42], [-.08, .2], [.12, -.05], [-.1, -.3], [.03, -.62]]; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], r = .11 - Math.abs(i - 2) * .025; g.tube([[a, b, 0, r], [c, d, .02, r]], C(0xffe27a), 6); } }, { cast: false }];
}
const tkM = (V, k) => V.M['tk_' + k] || (V.M['tk_' + k] = (() => { const g = new Geo(); TKM[k][0](g); return V.g.mesh(g, TKM[k][1]); })());

/* ================= 畫面 ================= */
if (typeof View !== 'undefined') {
  TK.babyHook = (h, g, m, Q, r, gg, b, gl) => { const mm = Q.m, v = mm[7]; mm[7] += h.a; Gfx.next(h, g, m, Q, r, gg, b, gl); mm[7] = v; };
  const P = View.prototype, wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, ...a); }; }, WD = [[.94, .8, .55], [.82, .6, .36], [.6, .4, .26]];
  /* 一整棵樹王。s=大小, o={ph,hp,look,sw,shake,dir,awake,fl,snow,arm,talk} */
  P.tkDraw = function (x, z, s, n, o) {
    const G = this.g, X = this.x, t = this.t, E = this.env, kd = TK.kind(n), tr = kd.c || E.tree, fl = o.fl || 0, ph = o.ph, cut = clamp(1 - o.hp, 0, 1), wR = lerp(1.2, .5, Math.pow(cut, .85)), wH = .1 + cut * .42, bs = 1 - cut * .34, pn = ph >= 3, br = 1 + Math.sin(t * (ph ? 2.6 : 1.5)) * (ph ? .012 : .022);
    X.reset().move(x, 0, z).scale(s); X.push().scale(1, bs * (o.gr || 1), 1); G.draw(tkM(this, 'base'), X, 1, 1, 1, fl); X.pop(); if (o.stump) return;
    X.push().move(0, .55 * bs - .02, 0).scale(wR, wH + .06, wR); G.draw(tkM(this, 'waist'), X, 1, 1, 1, fl); X.pop();
    /* 樹腰以上跟著挨打的方向晃；越快倒晃越大 */
    const sh = o.shake * o.shake, w = Math.sin(t * 1.3) * .012 + (pn ? Math.sin(t * 7.3) * .035 : 0), rk = Math.sin(t * 34) * o.shake * .03; X.move(0, .55 * bs + wH, 0).ry(o.dir).rx(-sh * .07 + rk).ry(-o.dir).rz(w).rx(-.13).scale(br, 1 / br, br); if (o.sq) X.scale(1 + o.sq * .18, 1 - o.sq * .22, 1 + o.sq * .18);
    G.draw(tkM(this, 'trunk'), X, 1, 1, 1, fl); G.draw(tkM(this, 'beard'), X, 1, 1, 1, fl);
    /* 臉 */
    const lx = clamp(o.look || 0, -1, 1), bl = (t * .37 % 1) < .03; for (const e of [-1, 1]) { const open = ph >= 2 || (ph === 1 && e > 0), wide = pn ? 1.22 : 1; X.push().move(e * .52, 2.55, 1.02).ry(e * .34).scale(1.36); if (!open || bl) { X.push().move(0, 0, .05); G.draw(tkM(this, 'lid'), X, 1, 1, 1, fl); X.pop(); } else { X.scale(wide); G.draw(tkM(this, 'eye'), X, 1, 1, 1, .12); X.push().move(lx * .1 - e * .03, -.05 + (pn ? Math.sin(t * 23 + e) * .02 : 0), .13).scale(pn ? .72 : 1); G.draw(tkM(this, 'pup'), X); X.pop(); if (ph === 1) { X.push().move(0, .14, .02).scale(1, .8, 1); G.draw(tkM(this, 'half'), X, 1, 1, 1, fl); X.pop(); } } X.pop();
      X.push().move(e * .55, 3.03 + (pn ? .12 : ph === 2 ? -.1 : ph === 1 && e > 0 ? .06 : -.04), 1.1).ry(e * .3).rz(e * (pn ? -.42 : ph === 2 ? .42 : ph === 1 ? .1 : -.08)).scale(1.35); G.draw(tkM(this, 'brow'), X, 1, 1, 1, fl); X.pop(); }
    { const z0 = 1.44, k = ph === 0 ? .75 + .4 * Math.max(0, Math.sin(t * 1.5)) : 1, m = o.talk ? .85 + .3 * Math.abs(Math.sin(t * 13)) : 1; X.push().move(0, 1.2, z0 + .1).scale(ph === 0 ? k : 1, ph === 0 ? k : m, 1); G.draw(tkM(this, ph === 0 ? 'mS' : pn ? 'mP' : 'mG'), X); X.pop(); }
    if (ph === 0 && o.hp > .75) { const k = .5 + .5 * Math.sin(t * 1.5); X.push().move(.42, 1.75, 1.72).scale(.3 + k * .75); G.draw(this.M.ibrick ? tkM(this, 'sweat') : tkM(this, 'sweat'), X, 1.1, 1.1, 1.1, .3); X.pop(); }
    if (pn) for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i * .25) % 1, e = i % 2 ? 1 : -1; X.push().move(e * (1.1 + k * .6), 3 + Math.sin(k * 3.1) * .5 - k * .4, 1.1).rz(-e * .7).scale(1.1 * (1 - k * .5)); G.draw(tkM(this, 'sweat'), X, 1, 1, 1, .3); X.pop(); }
    /* 手：睡著垂下來，醒了插腰，最後亂揮 */
    for (const e of [-1, 1]) { const a = pn ? .55 + Math.sin(t * 15 + e) * .5 : ph === 2 ? .8 + Math.sin(t * 5 + e) * .22 : ph === 1 ? (e > 0 ? .5 + Math.sin(t * 9) * .15 : 1.9) : 1.95 + Math.sin(t * 1.5) * .05; X.push().move(e * 1.0, 2.1, .25).rz(-e * a); if (e < 0) X.ry(Math.PI); X.scale(1.12); G.draw(tkM(this, 'arm'), X, 1, 1, 1, fl); X.pop(); }
    /* 樹冠比樹幹慢半拍 */
    X.move(0, 3.72, -.55).ry(o.dir).rx(-sh * .06).ry(-o.dir).rz(Math.sin(t * 1.3 - .6) * .02 + (pn ? Math.sin(t * 7.3 - .8) * .05 : 0)).scale(.98); const lt = kd.c ? 1.12 : 1.18; G.draw(tkM(this, 'leaf'), X, tr[0] * lt, tr[1] * lt, tr[2] * lt, fl); if (o.snow > .01) { X.push().move(0, -(1 - o.snow) * 1.2, (1 - o.snow) * 1.4).scale(1, 1, 1); G.draw(tkM(this, 'snow'), X, 1, 1, 1, fl); X.pop(); } G.draw(tkM(this, 'k' + n % TK.KINDS.length), X, 1, 1, 1, fl);
    X.move(0, 3.5, 0).rz(pn ? .25 + Math.sin(t * 9) * .1 : .06).scale(1.15); G.draw(tkM(this, 'crown'), X, 1, 1, 1, Math.max(fl, .12 + .06 * Math.sin(t * 3)));
  };
  const SZ = 1.12;
  wrap('forest', function (o, vis, F, s, t) {
    const S = this.sim, K = S.K; if (!K) return o.call(this, vis, F, s, t); const T = S.trees, dk = this.tkZ || 0; /* 砍樹王的時候，前面的小樹嚇得縮起來，才不會擋住 */ S.trees = T.filter(q => !q.king); if (dk > .02) S.trees = S.trees.map(q => { const zz = q.z - K.z, xx = Math.abs(q.x - K.x); if (q.st !== 'up' || zz < .4 || zz > 9 || xx > 5) return q; const k = dk * Math.min(1, (9 - zz) / 2, (5 - xx) / 1.2); return { ...q, t: Math.min(q.t, .7 - .52 * k + Math.sin(t * 17 + q.i * 2) * .012 * k) }; }); try { o.call(this, vis, F, s, t); } finally { S.trees = T; }
    const G = this.g, X = this.x, D = TK.data(S), p = S.p, x = K.x, z = K.z; if (!vis(x, z, 9)) return; const up = K.st === 'up', dz = z - p.z, hide = up && dz > .5 && dz < 6.5 && Math.abs(x - p.x) < 2.6 ? -.62 : 0, look = Math.sin(Math.atan2(p.x - x, p.z - z));
    if (this.tkS === undefined) this.tkS = D.hp > .75 ? 1 : 0; this.tkS = up && K.ph === 0 ? Math.min(1, this.tkS + .02) : Math.max(0, this.tkS - .09);
    if (up) { const g = clamp(K.t / .8, 0, 1), el = g < 1 ? Math.max(.05, 1 + Math.pow(2, -9 * g) * Math.sin((g * 9 - .75) * 2.09) * 1.1) : 1; this.tkDraw(x, z, SZ * (.35 + .65 * el), D.n, { ph: K.ph, hp: D.hp, look, shake: K.shake, dir: K.dir, fl: hide || (this.tkF > 0 ? this.tkF * .3 : 0), snow: this.tkS, talk: K.say && K.say.t < 1.3 });
      /* 沒人砍的時候，腳邊一圈金光，遠遠就看得到 */
      if (!K.on && D.hp > .99) { const k = .5 + .5 * Math.sin(t * 2.6); G.dec(x, .05, z, 6.4 + k * .5, 6.4 + k * .5, 4, .07, 1, .85, .35, .55 + .3 * k, 0, .3); G.dec(x, .04, z, 7.5, 7.5, 0, 0, 1, .82, .3, .3, 0, .4); if (R() < .16) { const a = R() * 6.28; this.part({ x: x + Math.sin(a) * 2.6, y: .3, z: z + Math.cos(a) * 2.6, vy: 2.2 + R() * 1.5, k: 14, s: .2 + R() * .16, c: [1, .88, .4], add: .3, life: 1.4, rot: R() * 6, sp: 2 }); } }
    } else if (K.st === 'burst') { const k = K.t; if (k < .16) this.tkDraw(x, z, SZ, D.n - 1, { ph: 3, hp: .02, look, shake: 1.2, dir: K.dir, fl: 1.4, snow: 0, sq: -k * 4 }); else this.tkDraw(x, z, SZ, 0, { hp: 0, stump: 1 }); }
    else { this.tkDraw(x, z, SZ, 0, { hp: 0, stump: 1 }); const k = clamp(1 - D.cd / TKC.cd, 0, 1); this.tkDraw(x, z, 0.0001, 0, { hp: 1, stump: 1 }); X.reset(); /* 樹樁上長出下一棵的小寶寶，越來越大 */ const y = .62 * .66 * SZ, d0 = G.hook; Gfx.hook(G, TK.babyHook, y); try { this.tkBaby(x, z, .1 + .27 * k, D.n); } finally { G.hook = d0; } }
    /* 該站的位置 */
    const c = K.crk; if (c && up) { const inn = S.tkIn(), fx = x + Math.sin(c.a) * 2.05, fz = z + Math.cos(c.a) * 2.05, k = .5 + .5 * Math.sin(t * 8), a = Math.min(1, c.t * 4) * (c.t > 7.6 ? .5 + .5 * Math.sin(t * 22) : 1); G.dec(fx, .06, fz, 1.9 + k * .2, 1.9 + k * .2, 4, .13, inn ? .5 : 1, inn ? 1 : .85, inn ? .7 : .25, a, 0, .2); G.dec(fx, .055, fz, 1.8, 1.8, 0, 0, inn ? .4 : 1, inn ? 1 : .8, inn ? .6 : .2, .55 * a, 0, .3); for (const e of [-1, 1]) { const ca = Math.cos(c.a), sa = Math.sin(c.a); G.dec(fx + ca * e * .24, .065, fz - sa * e * .24, .3, .46, 5, 0, 1, 1, .92, .9 * a, c.a + Math.PI); } const g = 1.0 + (1.6 - c.hp) * .35, h = 1.0; X.reset().move(x + Math.sin(c.a) * 1.42 * SZ * .82, h, z + Math.cos(c.a) * 1.42 * SZ * .82).ry(c.a).scale(g * (1 + k * .1)); G.draw(tkM(this, 'crk'), X, 1, 1, 1, .9); G.dec(x + Math.sin(c.a) * 1.5, h, z + Math.cos(c.a) * 1.5, 2.1, 2.1, 10, 0, 1, .8, .3, .5 + .2 * k, 0, .6); }
    if (c && up && !S.tkIn() && this.M.guide) { X.reset().move(x + Math.sin(c.a) * 2.05, 1.5 + Math.sin(t * 6) * .2, z + Math.cos(c.a) * 2.05).rx(-.5).ry(Math.sin(t * 2.4) * .6).scale(.72); G.draw(this.M.guide, X, 1, 1, 1, .55); }
    for (const h of K.hz) { const k = clamp(h.t / h.T, 0, 1); if (!h.done) G.dec(h.x, .05, h.z, h.r * 2, h.r * 2, 1, k, 1, .5, .16, Math.min(1, h.t * 6)); else { const a = (h.t - h.T) / .5; G.dec(h.x, .05, h.z, h.r * (2 + a * 2), h.r * (2 + a * 2), 4, .3 * (1 - a), 1, .95, .85, 1 - a); if (a < .9) for (let i = 0; i < 5; i++) { const b = i * 1.257 + h.x, q = Math.sin(a * 3.3) * .9; X.reset().move(h.x + Math.sin(b) * .75, q - 1, h.z + Math.cos(b) * .75).ry(b).rx(.35).scale(.5, .9, .5); G.draw(tkM(this, 'arm'), X); } } }
    for (const n of K.nut) { if (n.t < 0) continue; const k = n.t / n.T; if (n.st !== 1) { const y = 9 * (1 - k * k); G.dec(n.x, .05, n.z, 1.15, 1.15, 1, k, 1, .5, .2, Math.min(.9, k * 3)); X.reset().move(n.x, y + .3, n.z).rx(n.t * 9 + n.rot).scale(1.25); G.draw(tkM(this, 'nut'), X); } else { const a = n.t - n.T, y = .3 + Math.abs(Math.sin(Math.min(1, a * 2.4) * 3.14)) * .5 * Math.max(0, 1 - a) + Math.sin(t * 4 + n.rot) * .05; if (n.t > 7.6 && Math.sin(t * 24) > 0) continue; X.reset().move(n.x, y, n.z).ry(t * 2 + n.rot).scale(1.3); G.draw(tkM(this, 'nut'), X, 1.1, 1.05, .9, .25); G.dec(n.x, .045, n.z, 1.3, 1.3, 0, 0, 1, .85, .35, .55, 0, .3); } }
    for (const q of K.sq) { const a = q.st ? clamp(1 - q.t / 1.6, 0, 1) : 1, h = Math.abs(Math.sin(q.walk * 3.4)) * .28; X.reset().move(q.x, q.y + h, q.z).ry(q.rot).rx(-.1 + Math.sin(q.walk * 6.8) * .12).scale(1.3 * (.4 + .6 * a)); G.draw(tkM(this, 'sqr'), X); G.dec(q.x, .04, q.z, .9, .9, 5, 0, .2, .2, .4, .25); if (!q.st) { X.move(0, 1.08, .08).scale(.95); G.draw(this.M.log, X, 1.15, 1.1, 1, .15); } }
    for (const it of K.L) { X.reset().move(it.x, it.y, it.z).ry(it.rot); if (!it.rest) X.rx(it.t * 9); X.scale(it.s * 1.15); G.draw(this.M.log, X); if (it.s < 1.5) { X.push().move(.05, .02, .27); G.draw(this.M.log, X); X.pop(); X.move(-.03, .24, .13); G.draw(this.M.log, X); } else if (it.rest) G.dec(it.x, .05, it.z, 2.6, 2.6, 0, 0, 1, .85, .4, .5, 0, .3); }
  });
  /* 站著砍的時候不畫指路箭頭，免得擋住臉 */
  wrap('render', function (o, ...a) { const g = this.goal; if (!this.M.guide) this.M.guide = this.mkGuide(); if (g && g.tk) this.goal = null; try { return o.apply(this, a); } finally { this.goal = g; } });
  P.tkBaby = function (x, z, s, n) { const g = this.g, X = this.x; this.tkDraw(x, z, s, n, { ph: 0, hp: .76, look: 0, shake: 0, dir: 0, snow: 0 }); void g; void X; };
  wrap('update', function (o, dt) {
    const S = this.sim, K = S.K; this.tkF = Math.max(0, (this.tkF || 0) - dt * 6); let g = 0; if (K && S.s.pads.forest && K.near && (K.on || K.st === 'burst' || (K.st === 'up' && Math.hypot(S.p.x - K.x, S.p.z - K.z) < 3.6))) { g = 1; if (!this.look || this.look.tk) this.look = { x: lerp(S.p.x, K.x, .5) * (typeof Lay === 'undefined' ? .97 : 1), z: lerp(S.p.z, K.z, .45) - 2.1, t: .08, tk: 1 }; } o.call(this, dt); this.tkZ = (this.tkZ || 0) + (g - (this.tkZ || 0)) * (1 - Math.exp(-dt * 2.4)); this.zoom = 1 + .13 * this.tkZ;
  });
  const chips = (V, x, y, z, a, n, v, big) => V.burst(x, y, z, n, () => { const b = a + (R() - .5) * 1.6, w = v * (.4 + R() * .8); return { vx: Math.sin(b) * w, vy: 2 + R() * v * .8, vz: Math.cos(b) * w, k: 12, s: (.09 + R() * .13) * (big || 1), c: WD[Math.floor(R() * 3)], life: .5 + R() * .35, g: 13 }; });
  wrap('on', function (o, e, d) {
    o.call(this, e, d); const S = this.sim, K = S.K; if (!K || e[0] !== 't' || e[1] !== 'k') return; const p = S.p, sh = v => { this.cam.shake = Math.max(this.cam.shake, v); }, kd = TK.kind(TK.data(S).n), lf = (kd.c || (this.env && this.env.tree) || [.3, .6, .5]);
    switch (e) {
      case 'tkChip': chips(this, d.x + Math.sin(d.a) * 1.2, 1, d.z + Math.cos(d.a) * 1.2, d.a, 3, 3); break;
      case 'tkHit': { const x = d.x + Math.sin(d.a) * 1.25, z = d.z + Math.cos(d.a) * 1.25; this.tkF = d.sup ? 1 : .6; chips(this, x, 1.05, z, d.a, d.sup ? 13 : 6, d.sup ? 6.5 : 4.2, d.sup ? 1.4 : 1); if (d.sup || d.hot) this.part({ x, y: 1.1, z: z + .3, k: 14, s: d.sup ? 1.5 : .9, grow: 6, life: .14, c: d.hot ? [1, .85, .3] : [1, .95, .8], add: .3, rot: R() * 6 }); if (R() < .5) this.part({ x: d.x + (R() - .5) * 3.4, y: 5 + R() * 2, z: d.z + R() * 1.6, vx: (R() - .5) * 2, vy: -.8, k: 12, s: .2 + R() * .14, c: lf, life: 1.5, sp: 5, g: 1.6 }); sh(d.sup ? .22 : d.rg ? .06 : .09); if (d.hot && d.sup) this.text(x, 2.4, z, '砍進去了！', '#ffe27a', 22, .7); break; }
      case 'tkCrack': { const x = d.x + Math.sin(d.a) * 1.4, z = d.z + Math.cos(d.a) * 1.4; sh(.4); chips(this, x, 1.2, z, d.a, 22, 8, 1.6); this.part({ x, y: 1.2, z: z + .5, k: 14, s: 2.2, grow: 9, life: .2, c: [1, .85, .35], add: .3, rot: R() * 6 }); this.text(x, 3, z, '樹縫裂開！木頭噴出來', '#ffe27a', 26, 1.1); break; }
      case 'tkBonk': this.text(p.x, 2.7, p.z, '叩！', '#ffb199', 34, .8); this.burst(p.x, 2, p.z, 7, i => ({ vx: Math.sin(i) * 3, vy: 2 + R() * 2, vz: Math.cos(i) * 3, k: 14, s: .24, c: [1, .85, .3], life: .5, g: 6, sp: 8 })); break;
      case 'tkEat': this.burst(d.x, .5, d.z, 8, () => ({ vx: (R() - .5) * 4, vy: 2 + R() * 3, vz: (R() - .5) * 4, k: 14, s: .2, c: [1, .85, .35], add: .2, life: .5, g: 6 })); if (d.v > 0) this.text(d.x, 1.6, d.z, '松果 +' + fmt(Math.ceil(d.v)), '#ffd9a8', 20, .9); break;
      case 'tkSqr': this.text(d.x, 2, d.z, '抓到了，木頭還來', '#ffe27a', 23, 1); break;
      case 'tkStomp': sh(d.hit ? .45 : .2); this.burst(d.x, .2, d.z, 14, () => { const a = R() * 6.28; return { vx: Math.cos(a) * 4.5, vy: 1.5 + R() * 2.4, vz: Math.sin(a) * 4, k: 10, s: .45 + R() * .45, c: [.98, .98, 1], a: .85, life: .55, grow: 1.2 }; }); this.text(d.x, 2.2, d.z, d.hit ? '被樹根頂開' : '閃過了！', d.hit ? '#ffb199' : '#9ff0c0', 23, .9); break;
      case 'tkPhase': { sh(.65); this.tkF = 1.6; if (d.ph === 1) { /* 一整頂雪滑下來 */ this.burst(d.x, 4.5, d.z + 1, 46, () => { const a = (R() - .5) * 3.6; return { x: d.x + Math.sin(a) * (1 + R() * 1.6), y: 3.2 + R() * 3.4, z: d.z + .6 + Math.cos(a) * (.8 + R()), vx: Math.sin(a) * 2.4, vy: 1 - R() * 2, vz: 1.4 + R() * 2.4, k: 10, s: .55 + R() * .75, c: [.99, .99, 1], a: .95, life: .9 + R() * .5, g: 11, grow: .25 }; }); this.tkCap = this.t; } chips(this, d.x, 1.4, d.z + 1.2, 0, 26, 8, 1.7); this.burst(d.x, 5, d.z + .6, 20, () => ({ x: d.x + (R() - .5) * 4, vx: (R() - .5) * 5, vy: 1 + R() * 3, vz: (R() - .3) * 4, k: 12, s: .2 + R() * .2, c: lf, life: 1.3, g: 4, sp: 6 })); break; }
      case 'tkBurst': { const l0 = TK.kind(d.n).c || (this.env && this.env.tree) || [.3, .6, .5]; sh(1.3); this.slow = .55; this.tkF = 0; this.part({ x: d.x, y: 2.6, z: d.z + 1.5, k: 14, s: 5, grow: 20, life: .28, c: [1, .9, .5], add: .3, rot: R() * 6 }); this.part({ x: d.x, y: 2.6, z: d.z + 1, k: 10, s: 6, grow: 22, life: .32, c: [1, .93, .7], add: .5 }); chips(this, d.x, 2, d.z, 0, 40, 13, 2.4); this.burst(d.x, 3.5, d.z, 60, () => { const a = R() * 6.28, v = 3 + R() * 8; return { y: 1.5 + R() * 5, vx: Math.cos(a) * v, vy: 3 + R() * 8, vz: Math.sin(a) * v, k: 12, s: .22 + R() * .3, c: R() < .75 ? l0 : [1, .8, .3], life: 1.2 + R() * .8, g: 9, sp: 7 }; }); this.burst(d.x, .4, d.z, 26, i => { const a = i * .242, v = 6 + R() * 5; return { vx: Math.cos(a) * v, vy: 1 + R() * 2.5, vz: Math.sin(a) * v * .85, k: 10, s: 1 + R() * .9, c: [.98, .98, 1], a: .9, life: .7 + R() * .4, grow: 1.6 }; }); this.ringT = { x: d.x, z: d.z, t: this.t, c: [1, .85, .4] }; break; }
      case 'tkReady': sh(.5); this.pops.king = this.t; this.burst(d.x, .3, d.z, 24, i => { const a = i * .262, v = 4 + R() * 3; return { vx: Math.cos(a) * v, vy: 2 + R() * 3, vz: Math.sin(a) * v, k: 10, s: .6 + R() * .6, c: [.98, .98, 1], a: .85, life: .6, grow: 1.4 }; }); break;
    }
  });
}

/* ================= 介面 ================= */
if (typeof ICO !== 'undefined') ICO.tking = c => { ICO._r(c, '#9a6a48', 32, 56, 36, 38, 8); ICO._p(c, '#3f9f8c', [50, 20, 90, 60, 10, 60]); ICO._p(c, SUN, [32, 30, 28, 6, 40, 16, 50, 2, 60, 16, 72, 6, 68, 30]); ICO._n(c, 0, () => { ICO._c(c, '#fff', 41, 68, 7); ICO._c(c, '#fff', 59, 68, 7); ICO._c(c, INK, 42, 69, 3.6); ICO._c(c, INK, 58, 69, 3.6); ICO._c(c, '#fff', 41, 83, 11, 6); ICO._c(c, '#fff', 59, 83, 11, 6); }); };
if (typeof Hud !== 'undefined') {
  const P = Hud.prototype, wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, ...a); }; }, QC = ['#ff6b57', '#ff9a3d', '#ffd23c', '#5fd6a6'], mmss = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0');
  wrap('world', function (o, c, w, h) {
    o.call(this, c, w, h); const S = this.sim, K = S.K, V = this.view; if (!K || !S.s.pads.forest) return; const D = TK.data(S), k = clamp(w / 390, .85, 1.2), top = this.safe.t + (w < 820 ? 200 : 120), near = Math.hypot(S.p.x - K.x, S.p.z - K.z);
    if (K.gotT > 0) { const q = this.P(S.p.x, 2.7, S.p.z), a = Math.min(1, K.gotT * 3), tx = '+' + fmt(Math.ceil(K.got)); c.globalAlpha = a; this.font(c, 24 * k, 900); const tw = c.measureText(tx).width, x = clamp(q[0] + 40 * k, 10, w - tw - 44); this.I(c, 'log', x + 12, q[1], 28 * k); this.T(c, tx, x + 30, q[1], 24 * k, '#ffd9a8', 'left', 900, [INK, 6]); c.globalAlpha = 1; }
    if (K.near && near < 11 && K.st === 'up') {
      const q = this.P(K.x, 7.1, K.z), W = 196 * k, H = 47 * k, x = clamp(q[0] - W / 2, 8, w - W - 8), y = clamp(q[1] - H / 2, top, h * .6); if (q[0] > -W && q[0] < w + W) {
        this.plR = [x, y, W, H]; c.fillStyle = 'rgba(44,32,82,.9)'; c.strokeStyle = SUN; c.lineWidth = 2; rr(c, x, y, W, H, 15 * k); c.fill(); c.stroke(); this.fit(c, '樹王・' + TK.kind(D.n).n, x + 12 * k, y + 14 * k, 15 * k, SUN, 'left', 900, W * .62); this.fit(c, K.on ? ['睡著了', '醒了一半', '生氣了', '快倒了！'][Math.min(3, K.ph)] : D.hp < 1 ? K.away > TKC.keep ? '慢慢補回來' : '回來繼續砍' : '站旁邊就會砍', x + W - 12 * k, y + 14 * k, 12 * k, '#cfc8f5', 'right', 800, W * .4);
        const bx = x + 12 * k, bw = W - 24 * k, g = 3 * k, sw = (bw - 3 * g) / 4, by = y + 26 * k, bh = 12 * k; this.tkH = this.tkH === undefined || this.tkH < D.hp ? D.hp : this.tkH + (D.hp - this.tkH) * .08; for (let i = 0; i < 4; i++) { const X = bx + i * (sw + g), f = clamp(D.hp * 4 - i, 0, 1), f2 = clamp(this.tkH * 4 - i, 0, 1); c.fillStyle = '#231e47'; rr(c, X, by, sw, bh, 5 * k); c.fill(); if (f2 > f + .01) { c.fillStyle = '#fff'; rr(c, X, by, Math.max(4, sw * f2), bh, 5 * k); c.fill(); } if (f > .01) { c.fillStyle = QC[i]; rr(c, X, by, Math.max(4, sw * f), bh, 5 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,.38)'; rr(c, X + 3, by + 2, Math.max(2, sw * f - 6), 3 * k, 2); c.fill(); } }
      }
      if (K.say) { const u = K.say.t, z = u < .15 ? u / .15 : u > 2.1 ? (2.4 - u) / .3 : 1, s = K.say.s, r = this.P(K.x + 1.5, 4.5, K.z + 1), e = K.ph > 2 ? Math.sin(this.t * 40) * 1.5 : 0; this.font(c, 16 * k, 900); const tw = c.measureText(s).width + 24 * k, x2 = clamp(r[0] + 10, 8, w - tw - (w < 700 ? 8 : 90)), y2 = r[1] - 32 * k; c.save(); c.globalAlpha = clamp(z, 0, 1); c.translate(x2 + e, y2); c.scale(z, z); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, 0, -16 * k, tw, 32 * k, 15 * k); c.fill(); c.stroke(); c.beginPath(); c.moveTo(14 * k, 14 * k); c.lineTo(4 * k, 27 * k); c.lineTo(28 * k, 15 * k); c.fill(); c.stroke(); c.fillRect(15 * k, 11 * k, 12 * k, 4 * k); this.T(c, s, tw / 2, 1, 16 * k, INK, 'center', 900); c.restore(); }
    } else if (K.st === 'cd' && K.near && near < 14) { const q = this.P(K.x, 3.9, K.z), tx = '下一棵 ' + mmss(D.cd); if (q[0] > 0 && q[0] < w && q[1] > top) { this.font(c, 16 * k, 900); const W = c.measureText(tx).width + 48 * k; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, q[0] - W / 2, q[1] - 16 * k, W, 32 * k, 16 * k); c.fill(); c.stroke(); this.I(c, 'tking', q[0] - W / 2 + 20 * k, q[1], 27 * k); this.T(c, tx, q[0] - W / 2 + 37 * k, q[1] + 1, 16 * k, INK, 'left', 900); } }
  });
  /* 消息不要蓋到樹王的臉和血條 */
  wrap('newsSpot', function (o, w, h, tw) {
    const S = this.sim, K = S.K, n = this.hits.length; if (K && K.near && K.st === 'up' && Math.hypot(S.p.x - K.x, S.p.z - K.z) < 9) { const a = this.P(K.x - 1.9, 8, K.z), b = this.P(K.x + 1.9, .6, K.z + 1.6); this.hits.push({ x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1], fn: 1 }); if (this.plR) this.hits.push({ x: this.plR[0], y: this.plR[1], w: this.plR[2], h: this.plR[3], fn: 1 }); } if (this.tkR) this.hits.push({ x: this.tkR[0], y: this.tkR[1], w: this.tkR[2], h: this.tkR[3], fn: 1 });
    try { return o.call(this, w, h, tw); } finally { this.hits.length = n; }
  });
  /* 右邊的小牌子：樹王可以砍了、只差木材。按一下箭頭就帶路 */
  wrap('top', function (o, c, w, h) {
    o.call(this, c, w, h); const S = this.sim, K = S.K; this.tkR = null; if (!K || !S.s.pads.forest || this.panel || this.modal || (K.near && (Math.hypot(S.p.x - K.x, S.p.z - K.z) < 9 || K.st !== 'up'))) return; const D = TK.data(S), rd = K.st === 'up', hint = this.tkHt > this.t; if (!rd && !hint) return;
    const fresh = hint || this.tkNew > this.t || !D.w, hold = S.region(S.p.x, S.p.z) === 0 && !hint, tx = hold || !fresh ? '' : hint ? '缺木材，去砍樹' : D.hp < 1 ? '樹王還沒倒' : '樹王可以砍了', busy = this.hits.some(q => ['cl', 'mv', 'bk'].includes(q.id)), fb = typeof OUTFIT !== 'undefined' && (S.s.pads.table || S.s.fit && S.s.fit.o) && OUTFIT.btnAt(this, w), side = this.h >= 560 && this.h < 760, y0 = fb && typeof MM !== 'undefined' ? fb[1] + (side ? -19 : 40) : this.safe.t + 10 + 54 + (w >= 820 ? 0 : S.b.info.boss ? 26 : 0) + (S.s.pads.table ? 80 : 49) + (busy ? 40 : 0) + (typeof OUTFIT !== 'undefined' && this.h >= 560 && (S.s.pads.table || S.s.fit && S.s.fit.o) ? 62 : 0), x1 = fb && typeof MM !== 'undefined' && (side || this.h < 560) ? fb[0] + (side ? -28 : 78) : w >= 820 ? w - 16 : (w + Math.min(w - 20, 430)) / 2;
    this.font(c, 15, 900); const W = tx ? c.measureText(tx).width + 50 : 40, H = 38, x = x1 - W, bob = fresh && !hold ? Math.sin(this.t * 5) * 1.5 : 0; c.fillStyle = 'rgba(53,47,99,.3)'; rr(c, x, y0 + 3, W, H, 19); c.fill(); c.fillStyle = hint ? '#ffd9a8' : fresh && !hold ? SUN : 'rgba(255,247,233,.92)'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, x, y0 + bob, W, H, 19); c.fill(); c.stroke(); this.I(c, hint && !rd ? 'tree' : 'tking', x + 20, y0 + 18 + bob, 31); if (tx) this.T(c, tx, x + 38, y0 + 20 + bob, 15, INK, 'left', 900); else { c.fillStyle = CORAL; c.beginPath(); c.arc(x + W - 5, y0 + 5 + bob, 6, 0, 7); c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); }
    this.tkR = [x, y0, W, H]; this.hit(x - 5, y0 - 4, W + 10, H + 8, () => { S.tkGo(); this.tkNew = this.tkHt = 0; this.act('tap'); this.toast(rd ? '跟著箭頭走，樹王就在林場' : '跟著箭頭去砍樹', rd ? 'tking' : 'tree'); }, { id: 'tkb' });
  });
}
if (typeof Game !== 'undefined') {
  const P = Game.prototype, o = P.on; P.on = function (e, d) {
    o.call(this, e, d); const H = this.hud, S = this.sim; if (!H || e[0] !== 't' || e[1] !== 'k') return; const sn = S.s.seen;
    if (e === 'tkReady') { H.tkNew = H.t + 9; H.toast('樹王・' + TK.kind(d.n).n + '長好了', 'tking'); if (this.dirty) this.dirty(); }
    if (e === 'tkHint') { H.tkHt = H.t + 10; H.toast('只差木材了：自己去砍，比伐木工快很多', 'log'); }
    if (e === 'tkMark' && !sn.tkm) { sn.tkm = 1; H.toast('站到發光的腳印上，砍得更快', 'tking'); }
    if (e === 'tkPhase') { if (d.ph === 1) H.toast('雪掉光了，樹王醒了一隻眼', 'tking'); if (d.ph === 2) H.toast('松鼠抱著木頭跑了，碰到就還你', 'log'); if (d.ph === 3) H.toast('樹王快倒了！', 'tking'); }
    if (e === 'tkBurst') { H.toasts = H.toasts.filter(q => q.icon !== 'tking'); H.title = { t: 0, a: d.name + '倒下了！', b: '噴出 ' + fmt(Math.ceil(d.v)) + ' 木材，' + Math.round(TKC.cd / 60) + ' 分鐘後長出下一棵' }; if (this.dirty) this.dirty(); }
    if (e === 'tkPick') H.woodPop = 1;
  };
}
if (typeof Sound !== 'undefined') {
  const P = Sound.prototype, o = P.play; P.play = function (e, d) {
    if (e[0] !== 't' || e[1] !== 'k') return o.call(this, e, d); const N = (...a) => this.noise(...a), T = (...a) => this.tone(...a);
    switch (e) {
      case 'tkHit': if (this.ok('tkh', .06)) { const v = d.rg ? .6 : 1; N(1300, 380, .09, .4 * v, 1.4); T(d.sup ? 130 : 175, d.sup ? 50 : 85, d.sup ? .2 : .11, .45 * v, 'triangle'); if (d.hot) T(880, 1320, .08, .14 * v, 'triangle'); } break;
      case 'tkChip': if (this.ok('tkc', .15)) N(1500, 500, .06, .12, 1.4); break;
      case 'tkMark': if (this.ok('tkm', .3)) [660, 990].forEach((f, i) => T(f, f, .1, .12, 'triangle', i * .07)); break;
      case 'tkCrack': if (this.ok('tkk', .2)) { N(500, 3200, .28, .45, .8); T(220, 60, .3, .5, 'sawtooth'); [660, 880, 1100].forEach((f, i) => T(f, f, .1, .16, 'triangle', .08 + i * .05)); } break;
      case 'tkNuts': if (this.ok('tkn', .5)) T(900, 300, .5, .08, 'sine'); break;
      case 'tkNut': if (this.ok('tkt', .07)) T(420, 240, .07, .16, 'triangle'); break;
      case 'tkBonk': if (this.ok('tkb', .1)) { T(620, 210, .16, .4, 'square'); T(980, 940, .3, .08, 'sine', .05); } break;
      case 'tkEat': if (this.ok('tke', .06)) [523, 784].forEach((f, i) => T(f, f * 1.1, .08, .18, 'triangle', i * .05)); break;
      case 'tkSqr': if (this.ok('tks', .1)) [1400, 1900, 1500].forEach((f, i) => T(f, f * 1.3, .06, .14, 'square', i * .06)); break;
      case 'tkWarn': if (this.ok('tkw', .3)) T(120, 170, .5, .22, 'sawtooth'); break;
      case 'tkStomp': if (this.ok('tkp', .1)) { T(90, 32, .3, .7); N(380, 80, .25, .4, .7, 'lowpass'); } break;
      case 'tkPhase': if (this.ok('tkq', .5)) { N(2600, 300, .7, .4, .6); T(110, 55, .6, .5, 'sawtooth'); if (d.ph === 3) T(260, 520, .5, .2, 'triangle', .2); } break;
      case 'tkBurst': if (this.ok('tkx', 1)) { N(4200, 160, .9, .9, .5); T(120, 26, .8, 1, 'triangle'); T(60, 24, 1, .8); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => T(f, f, .22, .2, 'triangle', .25 + i * .08)); for (let i = 0; i < 9; i++) T(200 + Math.random() * 160, 110, .09, .2, 'triangle', .5 + i * .07); } break;
      case 'tkReady': if (this.ok('tkr', 1)) { N(300, 90, .6, .4, .7, 'lowpass'); [392, 523, 659].forEach((f, i) => T(f, f, .18, .16, 'triangle', .15 + i * .1)); } break;
      case 'tkPick': if (this.ok('tkg', .035)) { const f = d.s > 1.5 ? 330 : 240 + Math.random() * 120; T(f, f * 1.4, .09, .2, 'triangle'); } break;
    }
  };
}
