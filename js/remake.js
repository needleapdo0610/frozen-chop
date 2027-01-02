/* 砍到天荒地凍 — 武器重製（remake.js）。放在 wlooks.js 後面、main.js 之前（一定要在 arms.js、impact.js 之後）。
   一條規則：普攻每秒打很多下，每一下都在「養」一樣看得到的東西；大招把養出來的全部收回來；收完有幾秒更猛。
     大釣竿：每扯一次多勾一條線 → 大招所有線一起把王扯上天、摔成四腳朝天
     小企鵝哨：撞到怪的企鵝會跑來排隊 → 大招整條隊伍帶頭，大暴走
     雷雲風箏：每一道雷在怪身上留電 → 大招把全部的電連起來
   很快的小傷害走 RM.tick（不算出手次數、不觸發「每幾下」的潛能），隔一陣子一下「重的」走 RM.beat（跟以前一樣算）。
   這樣一秒打十幾下，潛能、屬性、大招次數都不會跟著多十倍。傷害一樣用「份」算，總量由 ARM.rate 管著。 */
'use strict';
const RM = {
  on: true, busy: 0, /* 只開使用者說好的幾把：null＝全開；apply.mjs --two 會改成獵槍和風箏，其他武器維持線上的樣子 */ only: { gun: 1, kite: 1, axe: 1, hammer: 1, whis: 1, spear: 1, pan: 1 }, ids: {}, W1: [1, 1, 1],
  /* 武器屬性／潛能的共用倍率。寶箱那邊把數字放在 CHEST.cur(S) 裡，這裡統一讀；沒有就是預設，不會查到空的。
     wspd 攻速倍率、wrng 範圍倍率、wtgt 多打幾隻、whop 連鎖多跳幾次、wshot 多幾發、wfill 大招累積倍率 */
  MOD: { wspd: 1, wrng: 1, wtgt: 0, whop: 0, wshot: 0, wfill: 1 },
  mod(S) { const c = typeof CHEST !== 'undefined' && CHEST.cur ? CHEST.cur(S) : null, D = this.MOD, o = this._m || (this._m = {}); for (const k in D) { const v = c ? c[k] : undefined, x = +(v === undefined ? D[k] : v); o[k] = Number.isFinite(x) ? D[k] ? clamp(x, .5, 3) : clamp(x, 0, 12) : D[k]; } return o; },
  mine(S) { const W = S.wep(); return !!(W && this.ids[W.id]); },
  /* 小快打：q 份打在一個目標上 */
  tick(S, f, q, o = {}) { this.tk = f.key;
    if (!(q > 0) || f.wild && f.wild.st === 'dead') return false; const p = S.p, b = S.b; if (f.beast && b.st !== 'on') return false; const x = o.x ?? p.x, z = o.z ?? p.z;
    const go = () => {
      const W = S.wep(), h = f.at(x, z), pw = S.power(W) * q; if (f.beast) S.chip(BAL.chop * q * W.ice); const mn = S.b.max * BAL.mine * q * W.mine, ow = S.st.pd * pw; S.mS = mn / (ow + mn); let d = (ow + mn) * S.mix(0);
      /* 屬性相剋照算，但不會一秒疊十幾層毒；爆擊類的寶箱效果也只算一部分 */
      const T = S.chT, m = T && T.mark, c = T && T.crit, el = typeof ELEM !== 'undefined' && !ELEM._x; if (el) { ELEM._x = 1; if (S.elOf) d *= ELEM.mult(S.elOf(), ELEM.of(S.b.info), !!S.b.info.boss, 0); }
      try { f.hurt(d, { hx: h[0], hz: h[2], sup: false }, x, z); } finally { if (el) ELEM._x = 0; } if (T && R() < .8) { if (T.mark > m) T.mark = m; if (T.crit > c) T.crit = c; }
    };
    const pu = b.punch, fl = b.flash; this.busy++; try { f.wild ? WILD.hit(S, f.wild, go) : go(); } finally { this.busy--; }
    /* 一秒十幾下：巨獸是一直抖，不是一直白閃 */ if (f.beast) { b.punch = Math.max(pu, .3 + (S.time * 23 % 1) * .3); b.flash = Math.max(fl, .3); } this.sweep(S, f); return true;
  },
  /* 重的一下：q 份傷害，qv 是這一輪總共打了幾份（寶箱潛能照這個算） */
  beat(S, f, q, qv, o = {}) { this.tk = f.key; const p = S.p, g = { ...f, hurt(v, far, x, z) { if (p.pay) { p.pay.q = Math.max(q, qv || q); p.pay.k = 1; } f.hurt(v, far, x, z); } }; this.busy++; let r; try { r = ARM.pay(S, g, q, o); } finally { this.busy--; } if (o.free || r || S.wep().id === 'gun') (S._rt || (S._rt = {})).end = S.time; this.sweep(S, f); return r; },
  /* 掉肉補齊：原本每次重擊會多掉肉，現在重擊變少，改成邊打邊掉，一分鐘掉的跟以前一樣多 */
  MEAT: { whis: 25, kite: 12, gun: 68, bow: 42, staff: 47, hammer: 95, blade: 24, twin: 34, axe: 84, spear: 38 },
  meat(S, W, dt, c) { const m = RM.MEAT[W.id], b = S.b, B = MAP.beast; if (!m || !c.on || b.st !== 'on') return; if (Math.hypot(S.p.x - B[0], S.p.z - B[1]) - 2 * b.size > W.reach + 1) return; S._mt = (S._mt || 0) + dt * m / 30 * c.pace / RM.MP; /* 大招的時候先存著，最後那一下一次噴出來；總數不變 */ if (c.rage && RM.hold[W.id] && S.A && !(S.A.u && S.A.u.fin)) return; while (S._mt >= 1) { S._mt--; S.dropSlice(S.p.x, S.p.z, S.sliceVal() * .5, 0); } }, MP: 1.1, hold: { gun: 1, kite: 1 },
  /* 大招最後那一下打到王：王暈一下，下一招晚一點才出（已經畫出來的紅圈照樣會落下） */ stagger(S, sec) { const b = S.b; if (b.st === 'on') b.cd = Math.max(b.cd, .3) + sec; },
  /* 倒下的方式每把武器不一樣：wild.js 畫倒下的小獸時會先問 q.dr */
  fall(S) { const W = S.wld, D = ARM.by[S.wep().id]; if (!W || !W.dead) return; for (const q of W.dead) if (!q.rm) { q.rm = 1; if (D && D.die && this.on) D.die(S, q); } },
  sweep(S, f) { this.fall(S);  if (f.wild && f.wild.st === 'dead') { const w = WILD.now(S); w.C = w.C.filter(c => c !== f.wild); this.kills = (S.time - (this.kt || -9) < 1.1 ? this.kills : 0) + 1; this.kt = S.time; } },
  /* 砍樹：每秒砍幾下照每把武器原本的量（手速、升級照算），畫面怎麼揮都不影響木頭 */
  WOOD: { gun: 27.4, bow: 12.4, staff: 24, hammer: 70.3, whis: 11.4, kite: 7.4, rod: 3.2, blade: 27, twin: 24.7, axe: 71, spear: 31.6 },
  wood(S, A, x, z) {
    const p = S.p, W = S.wep(), g = S.gap(W), cl = S.lv('cleave'); if (S.time - (A.wd || -9) >= g) { A.wd = S.time; p.hits++; S.charge(W); } if (!S.s.pads.forest || S.region(p.x, p.z) !== 3) return 0;
    const f = W.id === 'gun' ? (1 + Math.floor(S.st.multi / 3)) / 2 : W.id === 'axe' ? (W.tr[2] + Math.floor(cl / 2)) * (W.tr[3] + Math.floor(cl / 5)) / 12 : 1, L = S.trees.filter(t => t.st === 'up' && t.hp > 0).map(t => [Math.hypot(p.x - t.x, p.z - t.z) - (t.big ? .7 : 0), t]).filter(q => q[0] < Math.max(W.tr[1], W.tr[0])).sort((a, b) => a[0] - b[0]).slice(0, W.id === 'axe' ? W.tr[2] + Math.floor(cl / 2) : W.tr[2]), v = S.logVal() * W.tr[4];
    if (!L.length) { const t = S.trees.find(t => t.st === 'up' && t.hp > 0 && Math.hypot(x - t.x, z - t.z) < .1); if (t) L.push([0, t]); else return 0; } const full = W.id === 'axe' ? W.tr[2] + Math.floor(cl / 2) : W.tr[2];
    A.wq = Math.min(24, (A.wq || 0) + Math.min(.6, S.time - (A.wl ?? S.time - .1)) * (this.WOOD[W.id] || 8) * f * S.st.aspd / 1.2155 * L.length / Math.max(1, full)); A.wl = S.time; let c = 0; for (; A.wq >= 1; A.wq--) { const t = L[(A.wi = (A.wi || 0) + 1) % L.length][1]; if (!(t.hp > 0) || t.st !== 'up') continue; const k = S.chopTree(t, p); A.wt = t; for (let i = 0; i < k; i++) S.dropLog(t, p, v); c = 1; } return c;
  },
  /* 大招打樹：附近沒有怪、身邊有樹，就從一棵跳到下一棵，整片放倒；最後 fin 那一下把剩下的一次放倒。
     木頭總量照「平常砍樹的七成五」慢慢存起來再分給掉下來的每一根，所以倒很多棵也不會一次大招就發財。
     回傳這一次砍到的樹（照順序），沒有樹就是 null */
  GROVE: { kite: 4.8, gun: 7, whis: 5, mochi: 2.6, fish: 2.2, lid: 2.2 }, GR: 8.5,
  grove(S, x, z, r) { if (!S.s.pads.forest || S.region(S.p.x, S.p.z) !== 3) return []; const L = []; for (const t of S.trees) if (t.st === 'up' && t.hp > 0) { const d = Math.hypot(t.x - x, t.z - z); if (d < r) L.push([d, t]); } return L.sort((a, b) => a[0] - b[0]).map(q => q[1]); },
  fell(S, A, dt, o = {}) {
    const p = S.p, W = S.wep(), g = A.gv && S.time - A.gv.at < .4 ? A.gv : (A.gv = { wb: 0, tk: .1, x: A.x ?? p.x, z: A.z ?? p.z, tot: 0 }); g.at = S.time; if (S.time - (A.wd || -9) >= S.gap(W)) { A.wd = S.time; p.hits++; } /* 樹王是數「出手幾下」扣血的 */ g.wb += (this.GROVE[W.id] || 2) * S.st.aspd / 1.2155 * dt; g.tk -= dt; if (g.tk > 0 && !o.fin) return null; g.tk = o.every || .1;
    let L = this.grove(S, p.x, p.z, o.r || this.GR); if (!L.length) return null; if (g.tot % 3 && L.length > 1) L = L.filter(t => !t.king); /* 樹王打不倒，不要一直卡在牠身上 */ const hit = []; if (o.fin) hit.push(...L.slice(0, 18)); else for (let i = 0; i < (o.n || 2) && L.length; i++) { let b = 0, bd = 1e9; L.forEach((t, j) => { const d = Math.hypot(t.x - g.x, t.z - g.z); if (d < bd) { bd = d; b = j; } }); const t = L.splice(b, 1)[0]; g.x = t.x; g.z = t.z; hit.push(t); }
    const D = []; let n = 0; for (const t of hit) { let k = 0; for (let h = 0; h < (t.king ? 1 : o.fin ? 30 : t.big ? 4 : 2) && t.hp > 0 && t.st === 'up'; h++) k += S.chopTree(t, p); D.push([t, k]); n += k; } g.tot += hit.length; if (n) { const m = Math.min(1.6, g.wb / n), v = S.logVal() * W.tr[4] * m; g.wb -= m * n; for (const [t, k] of D) for (let i = 0; i < k; i++) S.dropLog(t, p, v); } return hit;
  },
  /* 換一隻怪的時候，養到一半的東西留著 */
  keep(S, W, mk) { const o = S._rm; if (o && o.id === W.id && S.time - o.at < 9) return { ...mk, ...o }; return { at: S.time, ...mk }; },
  lim(L, n) { while (L.length > n) L.shift(); },
  /* 頭上只有一個數字，一直往上加；打一群的時候改成數幾隻 */
  /* 頭上那個總和什麼時候重新算：打完一輪（獵槍一句最後那一轟、風箏收尾的大落雷）、大招開始和結束、換一隻打。回傳 1＝重新算，2＝打到旁邊那幾隻，不算進來 */
  turn(S) {
    const g = S._rt || (S._rt = {}), k = this.tk + '/' + S.s.kills + '/' + S.wep().id, u = S.p.rage > 0, t = S.time, ago = t - (g.at ?? -9); if (k !== g.k && ago >= 0 && ago < .3) return 2;
    const nw = k !== g.k || u !== g.u || g.end !== undefined && t !== g.end; if (nw) g.end = undefined; g.k = k; g.u = u; g.at = t; return nw ? 1 : 0;
  },
  tally(v, d, x, y, z, S, nw) {
    if (nw && v.rmT) { /* 上一輪的數字往上飄走，新的從原來的位置開始加 */ for (const L of [v.texts, v.legacyTexts]) if (L) for (const k of L) if (k.rm) { k.rm = 0; k.t = .3; k.life = .8; k.y += 1.1; k.vx = .8; } v.rmT = null; }
    const t = v.t; let q = v.rmT; const col = typeof ELEM !== 'undefined' && S.elOf && S.elOf() && ELEM.by[S.elOf()] ? '#fff0b8' : '#ffe9a0'; if (!q || t - q.at > .55) { if (v.texts) v.texts = v.texts.filter(k => !k.rm); if (v.legacyTexts) v.legacyTexts = v.legacyTexts.filter(k => !k.rm); q = v.rmT = { sum: 0, n: 0, at: t, a: null }; } q.sum += d; q.n++; q.at = t; q.pop = 1; { const m = q.av || d; q.sv = Math.min(12, (q.sv || 0) + 2 * clamp(d / (m || 1), .4, 4)); q.sz = q.sz || 0; q.av = lerp(m, d, .12); } q.x = x; q.y = y; q.z = z; q.col = q.n > 60 ? '#ff9a4a' : q.n > 25 ? '#ffc94d' : col;
  },
};
globalThis.RM = RM;
/* 樹王旁邊有一圈（大約 0.7 公尺寬）什麼都打不到：規則那邊用樹幹邊緣算，已經只准砍樹王，武器這邊用樹幹中心算，還搆不到。這裡補起來 */
{ const o = ARM.tree; ARM.tree = function (S, x, z, r) { const t = o.call(this, S, x, z, r); if (t) return t; const K = S.K; return K && K.st === 'up' && K.tree && K.tree.hp > 0 && S.s.pads.forest && S.region(S.p.x, S.p.z) === 3 && Math.hypot(x - K.x, z - K.z) - .7 < r ? K.tree : null; }; }
{
  const P = Sim.prototype, ld = P.load; P.load = function (...a) { this._rm = null; return ld.apply(this, a); };
  const D3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), flat = (x, z, f) => Math.atan2(f.x - x, f.z - z);
  const set = (id, W, o) => { if (RM.only && !RM.only[id]) return; RM.ids[id] = 1; const q = ARM.by[id]; if (!q) { console.warn('remake.js：找不到武器 ' + id); return; } Object.assign(q.w, W); if (o.uq) { Object.assign(q.uq, o.uq); delete o.uq; } if (o.role) q.w.role = o.role; if (o.stat) WST[id] = o.stat; if (o.tiers) TIERS[id] = ['', ...o.tiers]; Object.assign(q, o); const fx = q.fx; q.fx = function (v, d) { PEN.B = d.beast ? 9 : 0; try { return fx.call(this, v, d); } finally { PEN.B = 0; } }; const st = q.step; q.step = function (S, p, A, dt, c) { const m = RM.mod(S); c.m = m; if (m.wspd !== 1) { c.pace *= m.wspd; c.rate *= m.wspd; } if (m.wrng !== 1) { const V = Object.create(c.W); V.reach = c.W.reach * m.wrng; c.W = V; } RM.meat(S, c.W, dt, c); return st.call(this, S, p, A, dt, c); }; };

  /* ================= 大釣竿（打王）=================
     勾住就狂收線，越收越快；線繃滿扯一次，多一條線 */
  /* 線勾在身上的哪裡（照巨獸大小縮放） */
  const HP = [[.1, 2.5, 3.9], [1.7, 2.3, 3.1], [-1.7, 2.4, 3.1], [1, 3.9, 2.6], [-1, 3.8, 2.6], [2.7, 3, 1.9], [-2.7, 2.9, 1.9], [0, 4.7, 1.7]];
  const B0 = () => ({ y: 0, r: 0, t: 0, x: 0, z: 0 });
  set('rod', { reach: 5.6, dmg: 1.6, mine: .98, need: 7, every: 1, sup: 1.35, drop: 1, stag: .35, rage: '大魚上鉤', nu: '扯 # 次', best: '黏著王一直收線，越收越快', weak: '一次只顧一隻，獸潮換別把', note: '勾住就狂收線，每扯一次多勾一條，大招全部一起扯' }, {
    role: 'boss', stat: [5, 5, 3, 1], MAX: 8, uq: { every: 4, k: .27, t: '每扯 4 次，天上垂下大魚鉤再扯一塊' }, tiers: ['釣線變藍，收線帶水花', '魚鉤變金，扯下來爆火星', '變成雙頭鉤，肉塊更大', '扯的時候引下落雷', '極光釣竿，每條線都發光'],
    init: (S, W) => ({ ...RM.keep(S, W, { L: 0, sp: 0, hot: 0 }), st: 0, k: null, q: 0, bank: 0, tn: 0, ta: 0, n: 0, big: [], B: B0(), V: B0(), u: null, on: false, act: 0, jerk: 0, lie: 0 }),
    tipAt(p) { const a = p.rot; return [p.x + Math.sin(a) * 1.25 + Math.cos(a) * .35, 3.4, p.z + Math.cos(a) * 1.25 - Math.sin(a) * .35]; },
    /* 第 i 條線勾在哪（世界座標，巨獸被甩來甩去時會跟著走） */
    hook(S, A, i, f) { if (!f.beast) return f.at(S.p.x, S.p.z); const s = S.b.size, h = HP[i % 8], dm = typeof DMY !== 'undefined' && DMY.busy; const q = dm ? [h[0] * .35, .9 + h[1] * .35, h[2] * .3] : [h[0] * s, h[1] * s, h[2] * s]; return RM.move(A.B, f.x, f.z, dm ? .5 : s, [f.x + q[0], q[1], f.z + q[2]]); },
    step(S, p, A, dt, c) {
      const W = c.W, b = S.b, D = this; A.at = S.time; S._rm = A; A.hot = Math.max(0, A.hot - dt); A.jerk = Math.max(0, A.jerk - dt * 4.5); for (const m of A.big) m.t += dt; if (A.big.length && A.big[0].t > .5) A.big = A.big.filter(m => m.t < .5);
      const sc = clamp(dt, 0, .04), G = A.B, V = A.V; /* 王的身體是一條彈簧：扯一下會歪過來再彈回去 */ if (!A.u && !(A.lie > 0)) { for (const k of ['y', 'r', 't', 'x', 'z']) { V[k] += (-G[k] * 170 - V[k] * 15) * sc; G[k] += V[k] * sc; } if (G.y < 0) { G.y = 0; V.y = Math.abs(V.y) * .3; } }
      if (!c.on) { if (p.rage > 0 && A.u) return; /* 大招放到一半被打暈：等一下接著放 */ A.lie = 0; A.k = null; A.st = 0; A.q = A.bank = 0; A.sp = Math.max(0, A.sp - dt); A.u = null; A.act = 0; return; }
      const F = ARM.foes(S); let f = A.k ? F.find(q => q.key === A.k) : null; if (f && f.gap(p.x, p.z) > W.reach + 3.6) f = null;
      if (!f) { f = F.map(q => [q.gap(p.x, p.z) - (q.beast ? 2 : 0), q]).filter(q => q[0] < W.reach).sort((a, d) => a[0] - d[0]).map(q => q[1])[0] || null; A.k = f ? f.key : null; if (f) { A.t = 0; A.L = Math.max(1, A.L); ARM.say(S, W, 'cast', {}); } }
      const tr = f ? null : ARM.tree(S, p.x, p.z, 5); A.tr = tr; A.act = f || tr ? 1 : 0;
      if (!f && !tr) { A.u = null; A.q = Math.min(A.q, c.rate * .4); A.sp = Math.max(0, A.sp - dt * .5); A.idle = (A.idle || 0) + dt; if (A.idle > 5) A.L = 0; return; } A.idle = 0;
      const tx = f ? f.x : tr.x, tz = f ? f.z : tr.z; p.near = true; if (!c.mv || c.rage) p.rot = angLerp(p.rot, Math.atan2(tx - p.x, tz - p.z), Math.min(1, dt * 18));
      if (tr) { A.sp = Math.min(1, A.sp + dt / 3); A.ta += dt * 9; A.h0 = [tr.x, 1.5, tr.z]; if (A.ta >= 1) { A.ta -= 1; A.n++; RM.wood(S, A, tr.x, tr.z, .9, 1 + (A.n % 3 === 0 ? 1 : 0), 2); ARM.say(S, W, 'tick', { x: tr.x, y: 1.5, z: tr.z, tree: 1, n: A.n, sp: A.sp }); } return; }
      const h = D.hook(S, A, A.n, f), say = (k, o) => ARM.say(S, W, k, { x: h[0], y: h[1], z: h[2], px: p.x, pz: p.z, beast: f.beast, s: f.beast ? b.size : .5, sp: A.sp, n: A.n, L: A.L, ...o }), chunk = s => { if (A.big.length < 16) A.big.push({ a: h.slice(), b: [p.x - Math.sin(p.rot) * .5 + (R() - .5) * 1.2, p.z - Math.cos(p.rot) * .5], t: 0, s, w: R() * 6 }); };

      /* ---- 大招：整隻釣起來，左邊摔、右邊摔，最後全部的線一起扯 ---- */
      if (c.rage) {
        let u = A.u; if (!u) { u = A.u = { t: 0, n: 0, sd: 1, L: Math.max(1, A.L), fin: 0, i: 0, b: 0, it: 0 }; A.bank = 0; say('up', {}); } u.t += dt; A.sp = 1; const wt = p.rage; if (!A.dm && f.beast) b.cd = Math.max(b.cd, 1);
        const q = c.rate * dt; u.b += q * .5; A.q += q * .5; A.ta += dt * 20; if (!u.fin && A.ta >= 1) { A.ta -= 1; A.n++; const v = A.q; A.q = 0; RM.tick(S, f, v); if (A.n % 2) chunk(1.1); say('tick', {}); }
        const s = f.beast ? 1 : .4; if (!u.fin) {
          /* 一拍 .46 秒：拉起來、翻過頭、砸下去 */ const T = .46, k = u.t / T % 1, n = Math.floor(u.t / T), e = k < .6 ? Math.sin(k / .6 * 1.5708) : 1 - Math.pow((k - .6) / .4, 2); G.y = (.35 + 2.7 * e) * s; G.x = lerp(-u.sd, u.sd, Math.min(1, k * 1.15)) * 1.9 * s; G.r = -lerp(-u.sd, u.sd, k) * .62; G.t = -.15; G.z = .5 * e;
          if (n > u.n) { u.n = n; u.sd = -u.sd; G.y = 0; const v = Math.min(u.b, c.rate * T * .5) * .55; u.b -= v; RM.tick(S, f, v); chunk(1.8); ARM.near(S, f.x, f.z, 3.2).filter(o => o.small && o.key !== f.key).slice(0, 5).forEach(o => RM.tick(S, o, v * .7)); say('slam', { sd: u.sd }); }
          if (wt < 1.25) { u.fin = 1; u.t = 0; u.i = 0; for (const k of ['y', 'r', 't', 'x', 'z']) V[k] = 0; }
        } else {
          /* 收線：一條一條繃斷，每斷一條扯下一大塊 → 整隻飛上天翻兩圈 → 四腳朝天落地 */
          const N = u.L, a = .42; if (u.t < a) { G.y = lerp(G.y, .2, dt * 14); G.r = Math.sin(u.t * 70) * .05; G.t = lerp(G.t, .28, dt * 14); G.x = lerp(G.x, 0, dt * 14); G.z = lerp(G.z, 1.1, dt * 10); while (u.i < N && u.t > a * (u.i + .5) / N) { A.n = u.i; u.i++; const v = u.b * .06; u.b -= v; RM.tick(S, f, v + A.q); A.q = 0; const g = D.hook(S, A, u.i - 1, f); chunk(2); ARM.say(S, W, 'snap', { x: g[0], y: g[1], z: g[2], i: u.i, N }); } }
          else { const k = Math.min(1, (u.t - a) / .55); G.y = Math.sin(k * 3.1416) * 4.6 * s; G.r = 0; G.t = -k * k * (3 - 2 * k) * 3.1416 * 3; G.z = lerp(1.1, 0, k); G.x = 0; if (k >= 1 && u.fin < 2) { u.fin = 2; const v = (u.b + A.q) * (.75 + .6 * N / D.MAX); A.q = u.b = 0; RM.beat(S, f, Math.max(.01, v), v, { free: 1, soft: 1, ice: 1.6 }); G.y = 0; G.t = -Math.PI; for (let i = 0; i < 6; i++) chunk(2.2); say('land', { L: N }); A.L = 0; } if (u.fin > 1) { G.y = 0; G.t = -Math.PI + Math.sin(u.t * 22) * .06; } }
        } return;
      }
      if (A.u) { /* 剛放完：王還四腳朝天，慢慢翻回來 */ A.lie = Math.abs(G.t) > 2 ? 1.5 : 0; A.u = null; A.hot = 5; A.L = 2; A.sp = .75; A.tn = 0; A.ta = 0; if (!A.dm && f.beast) b.cd = Math.max(b.cd, 1.6); }
      if (A.lie > 0) { A.lie -= dt; for (const k of ['y', 'r', 't', 'x', 'z']) V[k] = 0; G.x = G.z = 0; if (A.lie > .3) { G.t = -Math.PI + Math.sin(S.time * 26) * .07; G.r = Math.sin(S.time * 17) * .09; G.y = 0; } else { const k = 1 - Math.max(0, A.lie) / .3; G.t = -Math.PI * (1 - k); G.r = 0; G.y = Math.sin(k * 3.14) * 1.2; if (A.lie <= 0) { G.t = 0; V.y = 3; ARM.say(S, W, 'slam', { x: f.x, y: 1, z: f.z, px: p.x, pz: p.z, beast: f.beast, s: 1, sp: 1, n: A.n, L: A.L }); } } }
      /* ---- 平常：狂收線 ---- */
      const away = c.mv && (p.x - tx) * c.dx + (p.z - tz) * c.dz > 0; A.sp = clamp(A.sp + dt / (away ? 2.2 : 3.4), A.hot > 0 ? .7 : 0, 1);
      const hz = lerp(7, 15, A.sp) * Math.min(1.25, Math.sqrt(c.pace)), rt = c.rate * dt * lerp(.8, 1.18, A.sp) * (A.hot > 0 ? 1.15 : 1); A.q = Math.min(4, A.q + rt * .58); A.bank = Math.min(5, A.bank + rt * .42); A.hz = hz; A.ta += dt * hz;
      if (A.ta >= 1) { A.ta = Math.min(.9, A.ta - 1); A.n++; const v = A.q; A.q = 0; RM.tick(S, f, v); if (f.beast) { V.z += 1.8; V.r += (A.n % 2 ? 1 : -1) * (.6 + A.sp * .7); V.t += .5; } else f.push((p.x - f.x) * .8, (p.z - f.z) * .8); chunk(A.n % 3 ? .9 : 1.4); say('tick', {}); }
      A.tn += dt * lerp(.75, 1.25, A.sp) * Math.min(1.3, Math.sqrt(c.pace)) * (A.hot > 0 ? 1.25 : 1); if (A.tn < 1) return; A.tn = 0; A.jerk = 1; const v = A.bank; A.bank = 0; A.L = Math.min(D.MAX, A.L + (A.hot > 0 ? 2 : 1) * c.m.wfill); if (f.beast) { V.z += 9; V.t += 4.2; V.y += 5; } else f.push((p.x - f.x) * 3, (p.z - f.z) * 3); chunk(2.1); RM.beat(S, f, v / W.sup, v / .42); say('rip', {}); ARM.near(S, f.x, f.z, 2.2).filter(o => o.small && o.key !== f.key).slice(0, 4).forEach(o => RM.tick(S, o, v * .5));
    },
    PAL: { b: [0x2fd6c4, 0x35b4ff, 0x22e0d0, 0x22e0d0, 0xa98bff, 0x5cffb0], d: [0x123c7a, 0x142a80, 0x123c7a, 0x123c7a, 0x2c1a86, 0x14506e] },
    pals(T) { return { z: PEN.pal('w', [0xffffff, this.PAL.b[T], this.PAL.d[T]]), h: PEN.pal('w2', [0xfff6e8, 0xff6a5c, 0x7a1236]), g: PEN.pal('w4', [0xffffff, this.PAL.b[T], 0x5b5c9a]), s: PEN.pal('snow') }; },
    draw(K, A, S, p, t) {
      const { X, M } = K, T = S.wtier('rod'), c = T ? TCOL.rod[T] : [1, 1, 1], P = this.pals(T);
      /* 扯下來的肉塊拖著一道紅尾巴飛回背上 */ for (const m of A.big) { const at = k => { const e = k * k * (3 - 2 * k); return [lerp(m.a[0], m.b[0], e), lerp(m.a[1], 1, k) + Math.sin(k * 3.14) * (1.2 + m.s * .8), lerp(m.a[2], m.b[1], e)]; }, k = m.t / .5, g = m.s * (k > .8 ? (1 - k) * 5 : 1), q = at(k); if (m.s > 1.2) PEN.ribbon(2, [at(Math.max(0, k - .22)), at(Math.max(0, k - .11)), q], u => m.s * .13 * u * (1 - k * .6), m.w, .15, P.h); X.reset().move(...q).ry(t * 9 + m.w).rx(t * 7).scale(g); K.d(M.slice); }
      if (!A.on || !A.act) return; const tp = this.tipAt(p); if (A.tr) { PEN.ribbon(3, [tp, A.h0], .05, 1, 0, P.z); return; } const f = ARM.foes(S).find(q => q.key === A.k); if (!f) return; const u = A.u, n = Math.floor(u ? u.L : Math.max(1, A.L)), hot = u ? 1 : A.tn * .7 + A.sp * .3, far = PEN.far || 1;
      for (let i = u && u.fin ? u.i : 0; i < n; i++) { const e = this.hook(S, A, i, f), j = Math.sin(t * 60 + i * 2) * .07 * hot, sag = .55 * (1 - hot), L = []; for (let q = 0; q <= 6; q++) { const v = q / 6, w = Math.sin(v * 3.1416); L.push([lerp(tp[0], e[0], v) + j * w, lerp(tp[1], e[1], v) - sag * w + j * w * .6, lerp(tp[2], e[2], v)]); }
        /* 繃到最緊的線會發光，光從鉤子往手上跑 */ const run = (t * (1.6 + hot * 2.4) + i * .37) % 1; PEN.ribbon(3, L, v => .035 + hot * .025 + Math.max(0, 1 - Math.abs(1 - v - run) * 7) * .1 * hot, i + 1, 0, P.z, { bias: f.beast ? 7 : 1.4 }); X.reset().move(e[0], e[1] - .1, e[2] + .1).ry(3.14 + i).rx(-.4).scale((f.beast ? 1.5 : .7) * far); K.d(K.put('hook', T), null, T > 3 ? .2 : 0); }
      if (u) { PEN.dimW = RM.calm(this.V) ? .2 : .5; PEN.dimC = [.45, .62, .95]; const B = A.B; if (u.fin && B.y > .8) for (let i = 0; i < 9; i++) { /* 整隻飛上天：底下拖著往上衝的線 */ const x = f.x + (i - 4) * .75 * S.b.size, y = B.y * (.5 + .5 * PEN.h(i, 3)), z = f.z + 1.5; PEN.ribbon(1, [[x, Math.max(.1, y - 3 - PEN.h(i, 5) * 2), z], [x, y, z]], v => .16 * v, i, .1, P.z); } if (f.beast && B.y > .4) PEN.pool(f.x + B.x, f.z + .5, 3.6 * S.b.size, P.z, .4, { dark: 1, sq: .7 }); }
    },
    pose(A, o, p, t) { if (!A.on || !A.act) return; const j = A.jerk, w = t * (A.hz || 10) * 3.4; o.push = 0; if (A.u) { const k = Math.min(1, Math.max(0, A.B.y) / 3); o.ar = [-1.7 - k * .8, -.1]; o.al = [-1.6 - k * .8, -.4]; o.lean = -.12 - k * .3; return; } o.ar = [-1.55 - j * .8, -.1]; o.al = [-1.3 + Math.sin(w) * .35 - j * .5, -.35 + Math.cos(w) * .3]; o.lean = -.12 - A.sp * .16 - j * .3 + Math.sin(t * 40) * .02 * A.sp; },
    fx(v, d) {
      const P = this.pals(d.tr), cm = RM.calm(v) ? .4 : 1, far = v.far || 1; if (d.k === 'cast') return;
      if (d.k === 'tick') { const bs = d.beast ? 1.55 : .8, s = (1 + d.sp * .5) * far * bs, x = d.x + (R() - .5) * 1.2 * bs, y = d.y + (R() - .5) * bs, z = d.z + .5, an = (d.n % 2 ? .8 : 2.3) + (R() - .5) * .8; if (d.tree) { PEN.burst(x, y, z, .7, P.z, { T: .13 }); ARM.chips(v, d.x, d.y, d.z + .3, 2, [.8, .6, .4], 8, .24); return; } PEN.cut(x, y, z, 1.15 * s, an, .17 * s, d.n % 3 ? P.z : P.h, { T: .17 }); if (d.beast && d.sp > .4) PEN.cut(x + .3, y - .2, z, .9 * s, an + 1.5, .12 * s, P.h, { T: .15, d: .03 }); PEN.spray(d.x, d.y, d.z + .4, d.beast ? 5 : 3, P.h, { v: 9, w: .13 * far * bs }); if (d.n % 3 === 0) PEN.burst(x, y, z, .8 * s, P.h, { T: .15 }); if (d.beast) { ARM.knock(v, .16); ARM.shake(v, .035 * cm); } return; }
      if (d.k === 'snap') { PEN.burst(d.x, d.y, d.z + .5, 1.5 * far, P.z, { T: .22 }); PEN.spray(d.x, d.y, d.z + .4, 6, P.h, { v: 10, w: .12 * far }); ARM.shake(v, .12 * cm); if (d.i === 1) v.text(d.px !== undefined ? d.px : d.x, .4, (d.pz ?? d.z) + 3.5, '啪啪啪啪！', '#ffe08a', 26, .7); return; }
      if (d.k === 'up') { PEN.smoke(d.x, .4, d.z, 1.2, P.s, { n: 7, out: 1.8, T: .6 }); PEN.push = .07 * cm; return; }
      if (d.k === 'slam') { ARM.shake(v, .28 * cm); ARM.knock(v, .8); const z = d.z + 2.2; PEN.shock(d.x, d.z, 4.6, P.s, { T: .36 }); PEN.smoke(d.x + 2.2 * d.sd, .3, z - 1, .8, P.s, { n: 5, vx: d.sd * 2, T: .5 }); PEN.smoke(d.x - 2, .3, z - 1, .6, P.s, { n: 4, vx: -1.5, T: .45 }); PEN.scorch(d.x + d.sd * 1.5, d.z + .8, 2.6, P.g, { crack: 1, T: 3 }); PEN.burst(d.x + d.sd * 1.6, 1.2, z + .4, 1.9 * far, P.h, { T: .22 }); PEN.spray(d.x, 1.4, d.z + 1, 8, P.h, { v: 10, w: .13 * far }); return; }
      if (d.k === 'land') { ARM.shake(v, .6 * cm); ARM.knock(v, 1.6); v.stop = Math.max(v.stop, .08); PEN.push = Math.max(PEN.push || 0, .12 * cm); PEN.shock(d.x, d.z, 8, P.s, { T: .6 }); PEN.shock(d.x, d.z, 5.5, P.z, { T: .42, d: .05 }); PEN.scorch(d.x, d.z + .6, 5, P.g, { crack: 1, T: 5 }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4; PEN.smoke(d.x + Math.sin(a) * 2.8, .4, d.z + Math.cos(a) * 2, 1, P.s, { n: 4, vx: Math.sin(a) * 2.4, vz: Math.cos(a) * 1.6, up: 1.4, T: .85 }); } PEN.burst(d.x, 2.6, d.z + 2.4, 3.6, P.h, { T: .34 }); PEN.rays(d.x, 2.4, d.z + 2, 2.4, 6.5, 13, .2 * far, P.z, { T: .32 }); PEN.spray(d.x, 2, d.z + 1, 20, P.h, { v: 13, w: .17 * far, vy: 9, T: .7 }); ARM.chips(v, d.x, 2, d.z, 12, ARM.meat, 11, .32); v.text(d.px ?? d.x, .4, (d.pz ?? d.z) + 3.5, '四腳朝天！', '#ffe08a', 30, 1.1); if (d.tr > 3) v.bolt(d.x, d.z, d.c, 3); return; }
      /* 扯：一大道弧，肉跟著噴出來 */ ARM.shake(v, .15 * cm); ARM.knock(v, .9); const bs = d.beast ? 1.5 : .8; PEN.cut(d.x, d.y, d.z + .6, 2.6 * far * bs, (d.L % 2 ? .5 : 2.6), .4 * far * bs, P.z, { T: .28 }); PEN.burst(d.x, d.y, d.z + .7, 1.7 * far * bs, P.h, { T: .22 }); PEN.spray(d.x, d.y, d.z + .5, 10, P.h, { v: 11, w: .14 * far, vy: 7, T: .55 }); if (d.tr) PEN.spray(d.x, d.y, d.z + .5, 2 + d.tr, P.z, { v: 9 }); PEN.smoke(d.px, .2, d.pz + .2, .4, P.s, { n: 3, T: .4 }); if (d.tr > 3 && d.L % 2) v.bolt(d.x, d.z + .5, d.c, d.tr > 4 ? 2 : 1);
    },
    snd(s, d) {
      if (d.k === 'cast') { s.noise(1200, 5200, .12, .24, 2); return; } if (d.k === 'tick') { /* 捲線器：越收越快、越收越高 */ const f = 260 + d.sp * 420 + (d.n % 4) * 34; s.tone(f * 2.2, f * 1.7, .035, .07, 'square'); s.noise(1900 + d.sp * 1500, 700, .04, .24, 1); s.tone(190 + d.sp * 60, 80, .05, .28, 'triangle'); return; }
      if (d.k === 'snap') { s.tone(500 + d.i * 110, 240, .07, .22, 'sawtooth'); s.noise(3200, 700, .06, .45, .8); return; } if (d.k === 'up') { s.tone(180, 900, .4, .2, 'sawtooth'); s.noise(500, 3000, .35, .3, 1.2); return; }
      if (d.k === 'slam') { s.tone(105, 34, .24, .75); s.noise(700, 110, .16, .5, .6, 'lowpass'); return; } if (d.k === 'land') { s.tone(74, 22, .7, 1); s.noise(900, 60, .5, .8, .6, 'lowpass'); s.tone(148, 40, .3, .6, 'triangle', .02); [523, 784].forEach((f, i) => s.tone(f, f, .16, .08, 'triangle', .3 + i * .09)); return; }
      s.tone(320, 1000, .07, .16, 'sawtooth'); s.noise(1900, 280, .13, .6, .6, 'bandpass', .03); s.tone(140, 42, .2, .75, 'sine', .03);
    },
  });

  /* ================= 小企鵝哨（清怪）=================
     吹一聲，一整排小企鵝趴著滑過去，撞得東倒西歪；撞到的會回來排在你後面 */
  set('whis', { reach: 8.2, dmg: 1.74, need: 9, every: 4, sup: 1.6, drop: 3, stag: .3, rage: '企鵝大暴走', nu: '吹 # 次哨', best: '整排撞過去，一波小獸一下就清光', weak: '一隻王站著時比打王武器慢', note: '一直吹哨，企鵝一排一排滑過去；撞到怪的會來排隊，大招整隊一起衝' }, {
    role: 'mob', stat: [5, 2, 5, 3], MAX: 14, uq: { every: 4, k: .27, t: '每吹 4 次哨，天上掉下一支大哨子' }, tiers: ['小企鵝圍上藍圍巾', '哨子鑲金，撞中爆火星', '每一排多一隻', '大企鵝引下落雷', '每一排再多一隻，滑過留下極光'],
    init: (S, W) => ({ ...RM.keep(S, W, { L: 0, st: 0, hot: 0, H: [] }), P: [], wt: 0, wn: 0, bt: 0, bl: 0, u: null, on: false, last: {} }),
    step(S, p, A, dt, c) {
      const W = c.W, D = this, now = S.time; A.at = now; S._rm = A; A.hot = Math.max(0, A.hot - dt); A.bl = Math.max(0, A.bl - dt * 3);
      /* 你走過的路：隊伍照著走 */ { const h = A.H, q = h[0]; if (!q || D3(q, [p.x, p.z]) > 7) A.H = [[p.x, p.z]]; else if (D3(q, [p.x, p.z]) > .28) { h.unshift([p.x, p.z]); if (h.length > 40) h.pop(); } }
      if (!c.on) { if (p.rage > 0 && A.u) { for (const m of A.P) m.t += dt; A.P = A.P.filter(m => m.t < m.T); return; } A.P = []; A.u = null; return; } const F = ARM.foes(S); let L = F.map(f => [f.gap(p.x, p.z), f]).filter(q => q[0] < W.reach).sort((a, b) => a[0] - b[0]).map(q => q[1]); const tr = L.length ? null : ARM.tree(S, p.x, p.z, W.tr[0]);
      const pay = (f, m) => { /* 每個目標自己記「上次被撞是什麼時候」：撞得密就每下少一點，總量一樣 */ const l = A.last[f.key], g = l === undefined ? .3 : now - l; if (g < .05) return 0; A.last[f.key] = now; return c.rate * Math.min(g, .5) * m; };
      const aim = () => { /* 往怪最多的方向 */ let x = 0, z = 0, w = 0; for (const f of L.slice(0, 12)) { const k = f.beast ? 4 : 1; x += f.x * k; z += f.z * k; w += k; } if (!w && tr) return Math.atan2(tr.x - p.x, tr.z - p.z); return w ? Math.atan2(x / w - p.x, z / w - p.z) : p.rot; };
      const go = (x, z, a, o = {}) => { if (A.P.length < 56) A.P.push({ x, z, a, v: 14 + R() * 2.5, t: 0, T: 1.15, s: 1.25, y: 0, w: R() * 6, h: 0, hn: 0, i: A.wn++, ...o }); };
      if (c.rage) {
        let u = A.u; if (!u) { u = A.u = { t: 0, n: A.L, sp: 0, b: 0, a: aim(), fin: 0, i: 0 }; ARM.say(S, W, 'blow', { x: p.x, z: p.z, big: 1, n: A.L }); A.bl = 1; } u.t += dt; u.b += c.rate * dt * .3; if (L.length) u.a = angLerp(u.a, aim(), Math.min(1, dt * 3)); const ca = Math.cos(u.a), sa = Math.sin(u.a);
        /* 先是排好的那條隊伍衝出去，後面接著沒完沒了的企鵝潮 */ u.sp += dt * 32; while (u.sp >= 1) { u.sp -= 1; u.i++; if (u.i % 14 === 1 && p.rage > .7) ARM.say(S, W, 'wave', { x: p.x - sa * 2.5, z: p.z - ca * 2.5, a: u.a }); const o = ((u.i * 5) % 11 - 5) * .85 + (R() - .5) * .5; if (p.rage > .45) go(p.x - sa * (3.5 + R()) + ca * o, p.z - ca * (3.5 + R()) - sa * o, u.a, { u: 1, hop: u.i % 4 === 0 ? 1 : 0, s: u.i % 9 === 0 ? 1.9 : 1.25 }); if (u.i <= u.n) A.L = Math.max(0, A.L - 1); }
        if (!u.fin && p.rage < .9) { u.fin = 1; go(p.x - sa * 6, p.z - ca * 6, u.a, { king: 1, s: 4.2, v: 17, T: 1.3, u: 1 }); ARM.say(S, W, 'king', { x: p.x, z: p.z }); }
      } else {
        if (A.u) { A.u = null; A.hot = 5; A.L = 0; A.wt = 0; }
        A.wt -= dt * Math.min(1.35, c.pace); if (A.wt <= 0 && (L.length || tr)) {
          A.wt = A.hot > 0 ? .5 : .62; A.st = Math.min(4, A.st + .5); A.bl = 1; const a = aim(), ca = Math.cos(a), sa = Math.sin(a), big = (p.hits + 1) % W.every === 0, n = 5 + (c.tier > 2 ? 1 : 0) + (c.tier > 4 ? 1 : 0) + Math.floor(A.st) + (A.hot > 0 ? 2 : 0) + c.m.wshot; A.bt = 1; p.rot = c.mv ? p.rot : angLerp(p.rot, a, .8);
          for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .92, k = Math.abs(o) * .35 + 1.6 + R() * .4; go(p.x - sa * k + ca * o, p.z - ca * k - sa * o, a); } if (big) go(p.x - sa * 2.6, p.z - ca * 2.6, a, { big: 1, s: 2.1, v: 15 }); ARM.say(S, W, 'blow', { x: p.x, z: p.z, n: A.wn }); if (tr) RM.wood(S, A, tr.x, tr.z, 1.6, 2, 3);
        } if (!L.length && !tr) A.st = Math.max(0, A.st - dt);
      }
      let hits = 0; const dm = typeof DMY !== 'undefined' && DMY.busy, BT = dm ? null : F.find(f => f.beast); for (const m of A.P) {
        m.t += dt; const e = m.t < .12 ? m.t / .12 : 1; m.x += Math.sin(m.a) * m.v * e * dt; m.z += Math.cos(m.a) * m.v * e * dt; m.y = m.hop ? Math.max(0, Math.sin(m.t * 7)) * 1.1 : 0; if (BT) { const s = BT.r / 2.6, u = (m.x - BT.x) / (3 * s), v = (m.z - BT.z) / (3.5 * s), q = 1 - u * u - v * v, y = q > 0 ? 5.1 * s * Math.pow(q, .4) : 0; m.gy = lerp(m.gy || 0, y, Math.min(1, dt * 38)); m.y = Math.max(m.y, m.gy); m.pi = clamp((y - m.gy) * .5, -1.1, 1.1); } if (m.up) m.up = Math.max(0, m.up - dt * 3); const r = .42 * m.s;
        if (m.king) { m.dt = (m.dt || 0) + dt; if (m.dt > .05) { m.dt = 0; for (const f of F) { if (f.gap(m.x, m.z) > r + .5 || m['k' + f.key]) continue; m['k' + f.key] = 1; const u = A.u, v = (u ? u.b : c.rate * .6) * (.75 + .6 * Math.min(1, (u ? u.n : 6) / D.MAX)); RM.beat(S, f, Math.max(.01, v), v, { free: 1, soft: 1, x: m.x, z: m.z }); f.push(Math.sin(m.a) * 12, Math.cos(m.a) * 12); ARM.say(S, W, 'boom', { x: f.x, z: f.z, y: 1, beast: f.beast }); } } continue; }
        if (m.t - m.h < .07) continue; for (const f of F) {
          if (f.wild && f.wild.st === 'dead' || f.gap(m.x, m.z) > r + .1) continue; m.h = m.t; const k = f.beast ? .54 : .86, q = pay(f, k * (A.hot > 0 && !m.u ? 1.12 : 1) * (m.u ? .72 : 1)); if (!q) continue; hits++; m.hn++; m.up = 1; const at = f.at(m.x - Math.sin(m.a) * 2, m.z - Math.cos(m.a) * 2);
          if (A.bt && !m.u) { A.bt = 0; RM.beat(S, f, q, Math.max(q, c.rate * .62 * k), { x: m.x, z: m.z }); } else RM.tick(S, f, q, { x: m.x, z: m.z }); f.push(Math.sin(m.a) * (m.big ? 11 : 7.5) + (f.x - m.x) * 3, Math.cos(m.a) * (m.big ? 11 : 7.5) + (f.z - m.z) * 3);
          if (!m.u && !m.j) { m.j = 1; if (A.L < D.MAX) A.L = Math.min(D.MAX, A.L + .34 * c.m.wfill); } ARM.say(S, W, m.big ? 'boom' : 'bump', { x: f.beast ? m.x : at[0], y: f.beast ? Math.max(1.2, m.y + .3) : at[1], z: f.beast ? m.z + .3 : at[2], beast: f.beast, n: A.wn + hits, h: hits }); if (!m.big) break;
        } if (m.t > .25 && !m.w1) { m.w1 = 1; if (!ARM.ok(S, m.x + Math.sin(m.a) * 2, m.z + Math.cos(m.a) * 2)) m.T = Math.min(m.T, m.t + .25); }
      } if (A.P.length) A.P = A.P.filter(m => m.t < m.T); if (A.c0 === undefined || (A.c0 -= dt) < 0) { A.c0 = 6; for (const k in A.last) if (now - A.last[k] > 5) delete A.last[k]; }
    },
    PAL: { a: [0xff6f7d, 0xff6f7d, 0xff5c93, 0xff5c93, 0xc77dff, 0x4dffb0], e: [0x7a1f52, 0x2a2486, 0x7a1f52, 0x7a1f52, 0x3a1a86, 0x14606e] },
    pals(T) { return { s: PEN.pal('w', [0xffffff, 0xb9d6ff, 0x3f66c8]), h: PEN.pal('w2', [0xffffff, this.PAL.a[T], this.PAL.e[T]]), t: PEN.pal('w3', [0xdfeaff, 0xb4cbf8, 0x7d9ae4]) }; },
    draw(K, A, S, p, t) {
      if (!A.on) return; const { X } = K, T = S.wtier('whis'), me = K.put('slider', T), P = this.pals(T), far = PEN.far || 1; if (A.u) { PEN.dimW = RM.calm(this.V) ? .15 : .4; PEN.dimC = [.45, .62, 1]; }
      for (const m of A.P) {
        const k = m.t < .1 ? m.t / .1 : m.t > m.T - .15 ? Math.max(.01, (m.T - m.t) / .15) : 1, s = m.s * k, sa = Math.sin(m.a), ca = Math.cos(m.a), out = Math.max(0, m.t - m.T + .15) / .15;
        /* 雪地上犁出來的溝，前面推著一團雪 */ if (m.y < .5) { const l = Math.min(3.2, m.t * m.v * .8) * (m.king ? 1.6 : 1), q = d => [m.x - sa * d + ca * Math.sin(m.t * 13 - d * .9 + m.w) * .08, .055, m.z - ca * d - sa * Math.sin(m.t * 13 - d * .9 + m.w) * .08]; PEN.ribbon(0, [q(l), q(l * .66), q(l * .33), q(-.1)], u => .36 * m.s * (.25 + .75 * u), m.w, .12 + out * .7, P.t, { flat: 1 }); }
        if (m.big || m.king || (m.w * 7 | 0) % 3 === 0) { const r = (m.king ? .2 : .26) * m.s, L = []; for (const sd of [-1, 1]) L.push([m.x + sa * .3 * m.s + ca * sd * .36 * m.s, m.y + r * .5, m.z + ca * .3 * m.s - sa * sd * .36 * m.s, r * (.8 + .3 * Math.sin(t * 22 + sd + m.w)), m.w + sd, out, .9]); PEN.mass(L, P.s, { l: 1, edge: .07 }); }
        X.reset().move(m.x, m.y + (m.up ? Math.sin(m.up * 3.14) * .35 : 0), m.z).ry(m.a + Math.sin(m.t * 13 + m.w) * .16).rx((m.up && !m.gy ? -m.up * 1.1 : 0) - (m.pi || 0)).rz(Math.sin(m.t * 9 + m.w) * .14).scale(s * (1 + (far - 1) * .3)); K.d(me, null, m.king ? .12 : 0); if (m.king || m.big) { X.move(0, .8, .38).scale(.27); K.d(K.put('crownS'), null, .15); }
        if (m.king && !m.wv) { m.wv = 1; PEN.wave(m.x + sa * 1.4, m.z + ca * 1.4, m.a, 5.6, 1.5, m.v, P.s, { T: 1.15, n: 13 }); }
      }
      /* 後面那條隊伍：看得到大招有多大 */ const n = Math.floor(A.L), H = A.H; for (let i = 0; i < n; i++) { const d = (i + 1) * .56 + .5, j = Math.floor(d / .28), q = H[j]; let x, z, a; if (q) { const o = H[j - 1] || [p.x, p.z]; x = q[0]; z = q[1]; a = Math.atan2(o[0] - x, o[1] - z); } else { const e = H[H.length - 1] || [p.x, p.z], g = p.rot + Math.PI + Math.sin(i * .5) * .25, l = d - (H.length - 1) * .28; x = e[0] + Math.sin(g) * l; z = e[1] + Math.cos(g) * l; a = p.rot; } X.reset().move(x, Math.abs(Math.sin(t * 9 + i * .9)) * .13, z).ry(a).rz(Math.sin(t * 9 + i * .9) * .16).rx(-1.35).move(0, -.1, .42).scale(.78); K.d(me); }
    },
    pose(A, o) { if (!A.on) return; if (A.bl > 0 || A.u) { o.ar = [-2.35, -.75]; o.al = [-.2 - A.bl * 2.2, .9]; o.lean = -.1 - A.bl * .08; } },
    /* 被撞飛：像保齡球瓶一樣轉著飛遠，拖一道白尾巴；偶爾有一隻往鏡頭飛 */
    die(S, q) { const l = Math.hypot(q.vx, q.vz) || 1, cam = R() < .09 && !RM.calm(); q.T = cam ? .85 : .55 + R() * .2; q.vx = q.vx / l * (cam ? 1 : 9 + R() * 5); q.vz = cam ? 8 : q.vz / l * (9 + R() * 5); q.vy = cam ? 13 : 6 + R() * 4; q.H = []; q.w = R() * 9; q.dr = (dw, V, q) => { const s = q.sc * (q.k === 'boss' ? 2.25 : 1.12) * (cam ? 1 + q.t * 1.6 : 1), st = q.t < .07; q.H.push([q.x, q.y + .5, q.z]); if (q.H.length > 7) q.H.shift(); if (q.H.length > 2) PEN.ribbon(2, q.H, u => .3 * s * u, q.w, .1, PEN.pal('w')); dw(V, q.k, q.x, q.y, q.z, q.rot + q.t * 9, s, { c: [.8, .92, 1], rx: st ? 0 : -q.t * 17, sq: st ? 1 : 0, f: st ? 1.6 : .15 }); }; q.end = (V, q) => { PEN.burst(q.x, Math.max(.5, q.y), q.z + .3, .85, PEN.pal('meat'), { T: .18 }); PEN.spray(q.x, q.y + .4, q.z, 6, PEN.pal('meat'), { v: 6, w: .12 }); if (q.y < .6) PEN.smoke(q.x, .2, q.z, .36, PEN.pal('snow'), { n: 3, T: .4 }); }; },
    fx(v, d) {
      const P = this.pals(d.tr), cm = RM.calm(v) ? .4 : 1, far = v.far || 1; if (d.k === 'blow') { if (d.big) { PEN.shock(d.x, d.z, 5, P.s, { T: .5 }); PEN.rays(d.x, 2.6, d.z + .5, 1, 3.6, 10, .14, P.h, { T: .28 }); PEN.push = .05 * cm; } else { PEN.rays(d.x - .5, 2.7, d.z + .6, .5, 1.5, 6, .09 * far, P.h, { T: .2 }); } PEN.smoke(d.x, .3, d.z + .3, .5, P.s, { n: 4, out: 1.6, T: .42 }); return; }
      if (d.k === 'wave') { PEN.wave(d.x, d.z, d.a, 4.6, .85, 13, P.s, { T: 1, n: 10 }); return; }
      if (d.k === 'king') { v.text(d.x, .4, d.z + 3.5, '讓開讓開！', '#fff', 26, .9); ARM.shake(v, .25 * cm); PEN.push = Math.max(PEN.push || 0, .08 * cm); return; }
      if (d.k === 'boom') { if (v.t - (v.rmO || -9) > .05) { v.rmO = v.t; ARM.shake(v, .16 * cm); PEN.burst(d.x, 1.1, d.z + .4, 1.8 * far, P.h, { T: .24 }); PEN.smoke(d.x, .4, d.z, .7, P.s, { n: 5, out: 1.5, T: .55 }); PEN.spray(d.x, .9, d.z, 7, P.s, { v: 9, w: .13 }); if (d.beast) ARM.knock(v, 1); if (d.tr > 3) v.bolt(d.x, d.z, d.c, 1); } return; }
      if (d.h > 3 && d.n % 2) return; PEN.burst(d.x, d.y + .15, d.z + .35, (d.beast ? 1.7 : .85) * far, d.n % 3 ? P.h : P.s, { T: d.beast ? .2 : .16 }); if (d.beast && d.n % 2) PEN.smoke(d.x, d.y, d.z + .4, .5, P.s, { n: 3, T: .35, l: 3 }); if (d.n % 2 || d.beast) PEN.spray(d.x, d.y, d.z + .2, 3, d.beast && d.n % 2 ? PEN.pal('meat') : P.s, { v: 7, w: .1 * far }); if (d.beast) ARM.knock(v, .14); ARM.shake(v, .03 * cm);
    },
    snd(s, d) { if (d.k === 'blow') { const n = d.big ? 3 : 1; for (let i = 0; i < n; i++) { s.tone(2350, 2500, .1, d.big ? .15 : .08, 'square', i * .13); s.noise(5200, 4200, .09, .08, 3, 'bandpass', i * .13); } } else if (d.k === 'bump') { /* 保齡球瓶 */ const f = [523, 587, 659, 784, 880][d.n % 5]; s.tone(f, f * .8, .05, .1, 'triangle'); s.noise(1700, 600, .04, .26, .9); } else if (d.k === 'boom') { s.tone(130, 36, .26, .75); s.noise(900, 160, .16, .5, .6, 'lowpass'); } else if (d.k === 'king') { s.tone(90, 200, .5, .5, 'sawtooth'); s.noise(300, 900, .5, .5, .7, 'lowpass'); } },
  });

  /* ================= 雷雲風箏（清怪）=================
     雷雲自己飄去找怪，從第一隻一路劈到最後一隻；被劈過的身上留著電 */
  set('kite', { reach: 8.4, dmg: 1.52, mine: .9, need: 14, every: 5, sup: 1.7, drop: 3, stag: .2, rage: '大雷雨', nu: '劈 # 輪', best: '雷雲自己找怪，從頭一路劈到尾', weak: '一隻王站著時比打王武器慢', note: '站著也會劈。怪身上電越多，大招連起來越大' }, {
    role: 'mob', stat: [5, 2, 5, 4], MAX: 24, uq: { every: 6, k: .4, t: '每劈 6 輪，天上掉下一隻大風箏' }, tiers: ['雷變藍，風箏線會發光', '風箏鑲金邊，劈中爆火星', '每一輪多劈兩隻', '第五輪引下大落雷', '極光風箏，雷是極光色'],
    init(S, W) { const p = S.p; return { ...RM.keep(S, W, { ch: {}, cn: 0, st: 0, hot: 0, x: p.x + 1, z: p.z - 2 }), Z: [], Q: [], cd: 0, bt: 0, tg: 0, u: null, on: false, last: {}, fl: 0, n: 0 }; },
    step(S, p, A, dt, c) {
      const W = c.W, D = this, now = S.time; A.at = now; S._rm = A; A.hot = Math.max(0, A.hot - dt); A.fl = Math.max(0, A.fl - dt * 6); A.hy = lerp(A.hy || 0, A.gy || 0, Math.min(1, dt * 5)); for (const z of A.Z) z.t += dt; if (A.Z.length) A.Z = A.Z.filter(z => z.t < z.T); if (!c.on) { if (p.rage > 0 && A.u) return; A.Q = []; A.u = null; A.x = lerp(A.x, p.x + 1, dt * 5); A.z = lerp(A.z, p.z - 1.5, dt * 5); return; }
      const F = ARM.foes(S), L = F.filter(f => f.gap(p.x, p.z) < W.reach), tr = L.length ? null : ARM.tree(S, p.x, p.z, 6), B = L.find(f => f.beast);
      const pay = (f, m) => { const l = A.last[f.key], g = l === undefined ? .3 : now - l; A.last[f.key] = now; return c.rate * Math.min(g, .55) * m; }, add = z => { if (A.Z.length < 26) A.Z.push({ t: 0, T: .13, w: 3.4, s: R() * 99, ...z }); };
      const cap = f => f.beast ? 10 : 4, chg = f => { const v = A.ch[f.key] || 0; if (v < cap(f)) { A.ch[f.key] = v + (f.beast ? .34 : 1) * c.m.wfill; } }; let cn = 0; for (const f of F) cn += A.ch[f.key] || 0; A.cn = cn;
      /* 第一隻從雲裡劈下來，後面一隻跳一隻，跳過去是一道拱起來的弧 */ const zap = (f, m, o = {}) => {
        const h = f.at(p.x, p.z), s = S.b.size, e = f.beast ? D.spot(f, s) : [h[0], h[1], h[2]], q = pay(f, m), hop = o.i > 0 && A.lp && !f.beast && Math.hypot(A.lp[0] - e[0], A.lp[2] - e[2]) > .5;
        if (hop) add({ a: A.lp, b: e, w: .27, T: .26, arch: .5 + Math.hypot(A.lp[0] - e[0], A.lp[2] - e[2]) * .28, tp: .25 }); else add({ bi: f.beast ? 9 : 0, a: f.beast ? D.top(A) : [A.x + (R() - .5) * 1.6, 4.5, A.z + .5], b: e, w: o.big ? .62 : .4, T: o.big ? .34 : .27, g: 1, fork: o.big ? 3 : 2 }); A.lp = e;
        if (o.beat) RM.beat(S, f, q, Math.max(q, c.rate * .5)); else RM.tick(S, f, q); chg(f); if (f.small) f.push((R() - .5) * 5, (R() - .5) * 5); ARM.say(S, W, o.big ? 'big' : 'zap', { x: e[0], y: e[1], z: e[2], i: o.i || 0, beast: f.beast, n: A.n++, gx: f.x, gz: f.z });
      };
      /* 雲飄去怪最多的地方 */ A.tg -= dt; if (A.tg <= 0) { A.tg = .25; let b = null, bs = -1; for (const f of L) { let s = f.beast ? 3 : 0; for (const g of L) if (Math.hypot(g.x - f.x, g.z - f.z) < 3.4) s++; s -= Math.hypot(f.x - A.x, f.z - A.z) * .12; if (s > bs) { bs = s; b = f; } } A.gx = b ? b.x : tr ? tr.x : p.x + Math.sin(p.rot + 2.6) * 1.8; A.gy = b && b.beast ? S.b.size : 0; A.wo = !L.length && (tr || A.u && A.u.wd) ? 1 : 0; A.gz = b ? b.z + (b.beast ? .6 : 0) : tr ? tr.z : p.z + Math.cos(p.rot + 2.6) * 1.8; } { const dx = A.gx - A.x, dz = A.gz - A.z, l = Math.hypot(dx, dz), v = Math.min(l, 13 * dt); if (l > .1) { A.x += dx / l * v; A.z += dz / l * v; } }
      if (c.rage) {
        let u = A.u; if (!u) { u = A.u = { t: 0, tk: 0, b: 0, N: Math.min(D.MAX, cn), fin: 0, k: 0, net: [] }; A.Q = []; ARM.say(S, W, 'storm', { x: A.x, z: A.z }); A.gv = null; } u.t += dt; u.b += c.rate * dt * .3; u.tk += dt; const kr = typeof ABL !== 'undefined' && ABL.has('kite') ? 1 + ABL.of(S, 'kite').u / 100 : 1, G = ARM.near(S, p.x, p.z, 11 * kr).slice(0, Math.round(20 * kr));
        /* 樹林裡沒有怪：雷從一棵跳到下一棵，最後整片一起倒 */ const wood = !G.length && RM.grove(S, p.x, p.z, RM.GR).length > 0; if (wood) u.wd = 1; if (u.wd && !G.length) {
          const bolt = (a, t, q) => add({ a, b: [t.x, 1.5, t.z + .3], T: .27, fork: 2, w: .42, g: 1, tr: 1, ...q }), top = D.top(A); if (p.rage < .68 && !u.hs && !u.fin) { u.hs = 1; ARM.say(S, W, 'hush', { x: p.x, z: p.z, beast: 0 }); }
          if (!u.hs && !u.fin) { const g = A.gv, x0 = g && g.x, z0 = g && g.z, H = RM.fell(S, A, dt, { every: .14, r: Math.min(6.6, 3.6 + u.t * .9) }); if (H) { let q = x0 !== undefined && Math.hypot(H[0].x - x0, H[0].z - z0) < 5 && u.k % 3 ? [x0, 1.4, z0 + .3] : null; u.k++; A.fl = 1; for (const t of H) { bolt(q || top, t, q ? { arch: .5 + Math.hypot(q[0] - t.x, q[2] - t.z) * .22, w: .34, T: .3 } : {}); q = [t.x, 1.4, t.z + .3]; } ARM.say(S, W, 'zap', { x: H[0].x, y: 1.5, z: H[0].z, i: u.k % 8, n: A.n++, tree: 1 }); } }
          if (!u.fin && p.rage < .45) { u.fin = 1; const H = RM.fell(S, A, dt, { fin: 1, r: 10.5 }) || []; let cx = H.reduce((a, t) => a + t.x, 0) / (H.length || 1) - p.x, cz = H.reduce((a, t) => a + t.z, 0) / (H.length || 1) - p.z; if (!H.length) { cx = 0; cz = -2.6; } { const l = Math.hypot(cx, cz) || 1, m = clamp(l, 2.4, 3.8); cx = p.x + cx / l * m; cz = p.z + cz / l * m; } ARM.say(S, W, 'end', { x: cx, z: cz, n: H.length, wood: 1 }); add({ a: [top[0], 11, top[2]], b: [cx, .3, cz], w: .95, T: .6, fork: 3, tr: 1 }); H.forEach((t, i) => bolt([cx, .4, cz], t, { arch: .5 + Math.hypot(t.x - cx, t.z - cz) * .2, w: .36, T: .42, d: i * .012 })); } return;
        }
        /* 把每一隻連成一張網，網子一直放電 */ if (p.rage < .68 && !u.fin && !u.hs) { u.hs = 1; ARM.say(S, W, 'hush', { x: A.x, z: A.z, beast: 0 }); } if (u.tk > .1 && !u.fin && !u.hs) { u.tk = 0; u.k++; u.net = G.map(f => f.key); const od = G.slice(u.k % 2).filter((f, i) => i % 2 === 0 || G.length < 5); G.forEach((f, i) => { if (G.length > 4 && (i + u.k) % 2) return; RM.tick(S, f, pay(f, .8)); chg(f); }); (B && G.length < 4 ? [B, B, B] : [0, 1, 2].map(i => od.sort((a, b) => a.x - b.x)[Math.floor(od.length * (i + PEN.h(u.k, i)) / 3)]).filter((f, i, L) => f && L.indexOf(f) === i)).forEach((f, i) => { const h = f.at(p.x, p.z), e = f.beast ? D.spot(f, S.b.size) : h; add({ bi: f.beast ? 9 : 0, a: f.beast ? D.top(A) : [lerp(A.x, e[0], .7) + (R() - .5), 5.7, A.z - 2.8], b: e, w: .5, g: 1, T: .24, fork: 1 }); ARM.say(S, W, 'zap', { x: e[0], y: e[1], z: e[2], i, beast: f.beast, n: A.n++ }); }); }
        if (!u.fin && p.rage < .45) { u.fin = 1; const v = u.b * (.75 + .6 * Math.min(1, Math.max(u.N, cn) / D.MAX)); ARM.say(S, W, 'end', { x: A.x, z: A.z, n: G.length }); if (B) RM.stagger(S, .8); /* 一道最粗的打在正中間，再從那裡沿著地面跳到每一隻 */ const ct = B ? B.at(p.x, p.z) : G.length ? [G.reduce((a, f) => a + f.x, 0) / G.length, .6, G.reduce((a, f) => a + f.z, 0) / G.length] : [A.x, .6, A.z], top = [A.cx ?? A.x, 12, (A.cz ?? A.z) - 1]; if (B) add({ bi: 9, a: top, b: [ct[0], 3 * S.b.size, ct[2] + .4], w: 1.15, T: .55, g: 0, fork: 3 }); else { add({ a: top, b: ct, w: 1.25, T: .6, g: 1, fork: 3 }); for (const sd of [-1, 1]) add({ a: [top[0] + sd * 2.4, 10, top[2]], b: [ct[0] + sd * 2.6, .1, ct[2] - .4], w: .55, T: .46, g: 1, fork: 2 }); }
          G.forEach((f, i) => { const h = f.at(p.x, p.z); RM.beat(S, f, Math.max(.01, v * (i ? .95 : 1)), v, { free: 1, soft: 1 }); if (!f.beast) add({ a: ct, b: h, w: .3, T: .42, arch: .4 + Math.hypot(h[0] - ct[0], h[2] - ct[2]) * .22, tp: .4 }); if (i < 6) ARM.say(S, W, 'boom', { x: h[0], y: h[1], z: h[2], gx: f.x, gz: f.z, i, beast: f.beast }); f.push((f.x - p.x) * 2, (f.z - p.z) * 2); }); A.ch = {}; } return;
      }
      if (A.u) { A.u = null; A.hot = 5; A.cd = 0; }
      for (const q of A.Q) { q.t -= dt; if (q.t <= 0) { const f = F.find(g => g.key === q.k); if (f && !(f.wild && f.wild.st === 'dead')) { zap(f, q.m, q); if (q.z) { /* 收尾那道：旁邊一圈都電到 */ F.filter(g => g.small && g.key !== f.key && g.gap(f.x, f.z) < 2.2 && !(g.wild && g.wild.st === 'dead')).slice(0, 6).forEach(g => { RM.tick(S, g, pay(g, .9)); const h = g.at(p.x, p.z); add({ a: f.at(p.x, p.z), b: h, w: .5, T: .32, arch: .35, fork: 1 }); }); ARM.say(S, W, 'burst', { x: f.x, y: .7, z: f.z }); } } q.x = 1; } } if (A.Q.length) A.Q = A.Q.filter(q => !q.x);
      A.cd -= dt * Math.min(1.35, c.pace); if (A.cd > 0) return; const d0 = L.length && !A.Q.length;
      if (!d0) { if (tr && !A.Q.length) { A.cd = .22; A.wt = null; RM.wood(S, A, tr.x, tr.z, 2, 1, 4); const wt = A.wt || tr, e = [wt.x + (R() - .5) * .5, 1.5, wt.z + .3]; A.fl = 1; add({ a: D.top(A), b: e, w: .42, T: .27, fork: 2, g: 1, tr: 1 }); ARM.say(S, W, 'zap', { x: e[0], y: e[1], z: e[2], i: 0, n: A.n++, tree: 1 }); } if (!L.length) A.st = Math.max(0, A.st - dt * 2); return; }
      /* 一輪：從離雲最近的開始，一隻接一隻劈過去；越打越長 */
      const solo = L.length === 1 && B, n = solo ? 3 : Math.min(L.length, 6 + (c.tier > 2 ? 2 : 0) + Math.floor(A.st) + (A.hot > 0 ? 4 : 0) + c.m.wtgt + c.m.whop), beat = (A.bt += 1) % (solo ? 3 : 2) === 0, big = beat && (p.hits + 1) % W.every === 0; A.st = Math.min(8, A.st + 1); A.cd = solo ? (A.hot > 0 ? .13 : .165) : (A.hot > 0 ? .2 : .25); let x = A.x, z = A.z; const U = L.slice(); A.fl = 1;
      for (let i = 0; i < n; i++) { let f = B && solo ? B : null; if (!f) { let bd = 1e9, bi = 0; U.forEach((g, j) => { const d = Math.max(0, Math.hypot(g.x - x, g.z - z) - (g.beast ? 2.5 : 0)); if (d < bd) { bd = d; bi = j; } }); f = U.splice(bi, 1)[0]; if (!f) break; x = f.x; z = f.z; } A.Q.push({ k: f.key, t: i * (solo ? .05 : .024), m: (f.beast ? .47 : .72) * (A.hot > 0 ? 1.12 : 1), i, beat: beat && i === 0, big: big && i === n - 1 || big && solo, z: big && i === n - 1 ? 1 : 0 }); }
      if (A.c0 === undefined || --A.c0 < 0) { A.c0 = 30; const K = new Set(F.map(f => f.key)); for (const k in A.last) if (!K.has(k)) { delete A.last[k]; delete A.ch[k]; } }
    },
    /* 自己的配色：雷是黃配靛，不用橘紅（橘紅只留給警告） */
    PAL: { b: [0xffd21f, 0x3fc4ff, 0xffc21a, 0xffe14a, 0xc98bff, 0x5cffc0], d: [0x3a2a8c, 0x2438a8, 0x3a2a8c, 0x7a1f8c, 0x3a1f9c, 0x1f4a9c] },
    pals(T) { const b = this.PAL.b[T], d = this.PAL.d[T]; return { z: PEN.pal('w', [0xffffff, b, d]), c: PEN.pal('w2', [0x9c97ee, 0x5e56c0, 0x2a2460]), l: PEN.pal('w3', [0xffffff, T === 1 ? 0xb8e8ff : 0xd8ccff, 0x4a3fa6]), g: PEN.pal('w4', [0xffffff, b, 0x4d4880]) }; },
    /* 王很大：劈在看得到的背上和臉上；雲在牠頭頂 */ spot(f, s) { const y = 1.2 + R() * 3.2, x = (R() - .5) * 4.4, q = 1 - x * x / 9; return [f.x + x * s, y * s, f.z + (3.6 - Math.max(0, y - 1.6) * .75) * s * Math.sqrt(Math.max(.2, q))]; }, top: A => [(A.cx ?? A.x) + (R() - .5) * 2.4, (A.cy ?? 7) - .5, (A.cz ?? A.z) + .8],
    /* 雷雲：一堆會翻滾的雲團，劈的時候從裡面亮起來 */
    LUMP: [[0, .5, .95], [-1.05, .28, .8], [1.05, .3, .82], [-1.95, -.02, .62], [1.95, 0, .64], [-.55, -.2, .82], [.6, -.22, .84], [-1.45, -.32, .6], [1.5, -.32, .6], [-2.65, -.28, .4], [2.65, -.26, .42], [.05, -.42, .62]],
    storm(x, y, z, s, t, fl, P, big) { const L = this.LUMP.map((q, i) => { const w = 1 + Math.sin(t * 2.6 + i * 1.7) * .07 + fl * .08, lit = fl > .08 && PEN.h(Math.floor(t * 16), i) < fl * .85; return [x + q[0] * s * (1 + Math.sin(t * 1.4 + i) * .03), y + (q[1] + Math.sin(t * 2 + i * 2.1) * .05) * s * .9, z - i * .01, q[2] * s * w, i * 3.7, 0, .86, lit ? P.l : P.c, lit ? .25 : 0]; }); PEN.mass(L, P.c, { l: 1, edge: .1 + s * .05 }); void big; },
    draw(K, A, S, p, t) {
      if (!A.on && !A.u) return; const { X } = K, T = S.wtier('kite'), P = this.pals(T), c = PEN.hex(this.PAL.b[T]), u = A.u, bs = A.hy || 0, bob = Math.sin(t * 2.4) * .12, F = ARM.foes(S), g = u ? 1.15 + Math.min(1, u.t * 3.5) * .75 : .72 + Math.min(.26, A.st * .035) + (A.hot > 0 ? .12 : 0);
      /* 大招時雲退到後面、撐開，把整片天遮起來，底下的怪看得清清楚楚 */ const e = u ? Math.min(1, u.t * 4) : 0; A.ue = lerp(A.ue || 0, e, .3); const cx = A.x, cy = lerp(5 + bob, 6.6, A.ue) + bs * 1.9, cz = lerp(A.z - .7 - bs * 1.2, A.z - 4.4 + bs * 2.4, A.ue); A.cx = cx; A.cy = cy; A.cz = cz; /* 往鏡頭方向移近一點（畫面上位置不變），才不會埋進王的身體裡 */ const sf = bs > .05 ? .22 * Math.min(1, bs) : 0, c1 = PEN.near([cx, cy, cz], sf), g1 = g * (1 - sf); this.storm(...c1, g1, t, u ? .16 + .16 * Math.sin(t * 31) + (A.Z.length ? .16 : 0) : A.fl * .8, P);
      /* 眼睛還是那雙生氣的眼睛 */ X.reset().move(c1[0], c1[1] + .1 * g1, c1[2] + 1.1 * g1).rx(-.6).scale(g1 * 1.7); K.d(K.put('cloudF'), null, .2);
      const kx = lerp(p.x, cx, .4) + 2.1 + Math.sin(t * 1.3) * .5, kz = lerp(p.z, cz, .45), ky = lerp(3.4, cy, .45), h = [p.x + Math.cos(p.rot) * .4, 1.4, p.z - Math.sin(p.rot) * .4]; PEN.ribbon(3, [h, [(h[0] + kx) / 2 + Math.sin(t * 3) * .15, (h[1] + ky) / 2 - .3, (h[2] + kz) / 2], [kx, ky - .5, kz]], .035, 1, 0, P.c); X.reset().move(kx, ky, kz).ry(Math.sin(t) * .2).rx(-.7).rz(Math.sin(t * 1.7) * .25).scale(1.2); K.d(K.put('kite', T), null, T > 4 ? .15 : 0);
      /* 雲的影子：地上先暗下來，電才亮 */ PEN.pool(cx, cz + .8 + (u ? 3 : 0), u ? 5.6 : 4.4, P.c, u ? .3 : .42, { dark: 1, sq: .8 }); PEN.dimW = u ? RM.calm(this.V) ? .3 : .72 : .16; PEN.dimC = [.3, .28, .74];
      /* 身上的電：越多條，大招越大 */ const sd = Math.floor(t * 13); let n = 0; for (const f of F) { const q = A.ch[f.key]; if (!(q >= .9) || n > 26) continue; const m = Math.min(f.beast ? 6 : 2, Math.ceil(q * (f.beast ? .6 : .5))), s = f.beast ? S.b.size : 1; for (let i = 0; i < m; i++) { n++; const k = PEN.h(sd + i * 7, f.x) * 6.28, r = f.beast ? 2.5 * s : f.r + .12, y = f.beast ? (1.3 + PEN.h(sd, i) * 2.6) * s : .35 + PEN.h(sd, i + 3) * .6, a = [f.x + Math.sin(k) * r, y, f.z + Math.abs(Math.cos(k)) * r + (f.beast ? .9 * s : .25)], k2 = k + .75, b = [f.x + Math.sin(k2) * r, y + (PEN.h(sd, i + 5) - .3) * (f.beast ? 1.5 : .7), f.z + Math.abs(Math.cos(k2)) * r + (f.beast ? .9 * s : .25)]; PEN.zig(a, b, f.beast ? .13 : .085, sd + i, 0, P.z, { taper: .3, both: 1, amp: .22 }); } }
      /* 大招的網：每一隻都接在一起 */ if (u && !u.fin) { let q = null, i = 0; for (const f of F.filter(f => u.net.includes(f.key)).sort((a, b) => Math.atan2(a.x - p.x, a.z - p.z) - Math.atan2(b.x - p.x, b.z - p.z))) { if (i++ > 13) break; const b = f.beast ? [f.x, 2.4 * S.b.size, f.z + 2.6 * S.b.size] : [f.x, .75, f.z]; if (q) PEN.zig(q, b, .12, Math.floor(t * 18) + i, .1, P.z, { arch: .35, taper: .1, both: 1, amp: .1 }); q = b; } }
      for (const z of A.Z) { const k = z.t / z.T, w = z.w * (k < .16 ? 1.45 : 1.15 - k * .45), sd = z.s + Math.floor(z.t / .07), l = Math.max(0, (k - .42) / .58); PEN.zig(z.a, z.b, w, sd, l, P.z, { arch: z.arch, bias: z.bi || undefined, fork: z.fork, taper: z.tp ?? .55, both: z.arch ? 1 : 0 }); if (z.g) { if (!z.bi) PEN.pool(z.b[0], z.b[2], 1.7 + z.w * 2.2, P.z, .95 * (1 - k), { sq: .7 }); } }
    },
    /* 被電死：先定住變成黑白閃爍的骨架光，再變成一顆冒煙的焦麻糬掉下來 */
    die(S, q) { q.T = .62; q.vx *= .25; q.vz *= .25; q.vy = 3; q.sp = 0; q.w = R(); q.dr = (dw, V, q) => { const t = q.t, s = q.sc * (q.k === 'boss' ? 2.25 : 1.12), z = t < .2; if (z) { const on = Math.floor(t / .045) % 2; dw(V, q.k, q.x + (R() - .5) * .12, .35, q.z, q.rot, s * 1.12, { c: on ? [1, 1, 1] : [.12, .1, .28], sq: -.5, f: on ? 2 : 1, up: .1 }); } else { const k = (t - .2) / .42; dw(V, q.k, q.x, Math.max(0, .9 * Math.sin(Math.min(1, k * 1.7) * 3.14)), q.z, q.rot + k * 2, s * (k > .8 ? 1 - (k - .8) * 2 : 1), { c: [.2, .17, .3], sq: k > .6 ? .7 : 0, f: .05, rz: .25 }); if (!q.sm) { q.sm = 1; PEN.smoke(q.x, .8, q.z, .42, PEN.pal('char'), { n: 3, up: 1.5, T: .7 }); } } }; q.end = (V, q) => { PEN.spray(q.x, .5, q.z, 5, PEN.pal('meat'), { v: 5, w: .13 }); }; },
    pose(A, o) { if (!A.on) return; const M = ARM.by.kite; if (M.vm) o.mesh = [M.vm.arm('reel', M.vt)]; o.mesh2 = null; o.hs = 1.2; const k = A.fl; o.ar = [-1.8 - k * .5, -.2]; o.al = [-1.7 - k * .5, -.3]; o.lean = -.12; },
    fx(v, d) {
      const P = this.pals(d.tr), cm = RM.calm(v) ? .4 : 1; if (d.k === 'storm') { ARM.shake(v, .2 * cm); return; }
      if (d.k === 'hush') return; if (d.k === 'end') { ARM.shake(v, .55 * cm); ARM.knock(v, 1.3); v.stop = Math.max(v.stop, .07); PEN.push = Math.max(PEN.push || 0, .1 * cm); PEN.shock(d.x, d.z + .5, 6.5, P.z, { T: .5 }); PEN.dimA = 1 * cm; return; }
      const big = d.k === 'boom' || d.k === 'big', gz = d.beast ? d.gz + 3.2 : d.gz;
      if (big) { PEN.burst(d.x, d.y + .1, d.z + .4, (d.beast ? 2.3 : 1.7) * (v.far || 1), P.z, { T: .26 }); PEN.spray(d.x, d.y, d.z + .4, 9, P.z, { v: 9 }); if (!d.beast) PEN.scorch(d.gx ?? d.x, d.gz ?? d.z, 2, P.g, { T: 3.4 }); PEN.smoke(d.x, .5, (d.gz ?? d.z) + .3, .55, PEN.pal('snow'), { n: 5, T: .6, d: .08 }); if (!d.i || d.k === 'big') { ARM.shake(v, .16 * cm); if (d.beast) ARM.knock(v, .8); } return; }
      PEN.burst(d.x, d.y + .1, d.z + .35, (d.beast ? 1.35 : .95) * (v.far || 1), P.z, { T: .17 }); PEN.spray(d.x, d.y, d.z + .3, d.beast ? 4 : 3, d.n % 3 ? P.z : PEN.pal('meat'), { v: 7 }); if (!d.i && !d.beast) PEN.scorch(d.gx ?? d.x, d.gz ?? d.z, 1.1, P.g); if (d.beast) ARM.knock(v, .13); if (!d.i) ARM.shake(v, .03 * cm); void gz;
    },
    snd(s, d) { if (d.k === 'zap') { const f = 1500 + (d.i % 8) * 170; s.noise(6200, 1800, .05, .2, .9); s.tone(f, f * .35, .045, .07, 'sawtooth'); } else if (d.k === 'big' || d.k === 'boom') { s.noise(5200, 500, .2, .5, .7); s.tone(120, 34, .3, .7, 'triangle', .01); } else if (d.k === 'storm') { s.noise(300, 90, .8, .6, .7, 'lowpass'); s.tone(70, 45, .7, .5); } else if (d.k === 'end') { s.noise(7000, 300, .6, .8, .5); s.tone(90, 24, .8, 1, 'sine', .02); } },
  });
}

/* ================= 畫面 ================= */
RM.calm = v => !!(typeof IMP !== 'undefined' && IMP.calm);
/* 巨獸被扯動：以肚子為中心翻、歪、抬 */
RM.move = (B, x, z, s, q) => { const cy = 1.9 * s; let a = q[0] - x, b = q[1] - cy, c = q[2] - z; const c1 = Math.cos(B.t), s1 = Math.sin(B.t), b1 = b * c1 - c * s1, c2 = c * c1 + b * s1, c3 = Math.cos(B.r), s3 = Math.sin(B.r); return [x + B.x + a * c3 - b1 * s3, cy + B.y + b1 * c3 + a * s3, z + B.z + c2]; };
if (typeof View !== 'undefined') {
  const V = View.prototype, wrap = (O, k, f) => { const o = O[k]; if (typeof o !== 'function') { console.warn('remake.js：找不到 ' + k); return; } O[k] = function (...a) { return f.call(this, o, ...a); }; };
  RM.zig = (K, a, b, w, c, s) => { const n = 3; let q = a; for (let i = 1; i <= n; i++) { const k = i / n, j = i < n ? .5 : 0, e = [lerp(a[0], b[0], k) + Math.sin(s * 7.1 + i * 2.7) * j, lerp(a[1], b[1], k) + Math.sin(s * 3.3 + i) * j * .4, lerp(a[2], b[2], k) + Math.cos(s * 5.3 + i * 1.9) * j * .5]; K.line(q, e, w, c); K.line([q[0], q[1] + .06, q[2] + .1], [e[0], e[1] + .06, e[2] + .1], w * .5, RM.W1); q = e; } };
  Object.assign(ARM.geo, {
    /* 趴著滑的小企鵝：一隻約 140 個三角形，一次可以出現幾十隻 */
    slider(g, T = 0) {
      const nv = hex(0x4f68b8), wh = [1, 1, 1], sc = T ? TCOL.whis[T] : hex(0xe2574c), o = hex(0xff9a3a), dk = hex(0x2a2740), el = (x, y, z, a, b, d, c, n, m) => g.at(x, y, z, q => q.grid(n, m, (u, v) => { const i = u * 6.28318, j = v * 3.14159, k = Math.sin(j), X = Math.sin(i) * k, Y = Math.cos(j), Z = Math.cos(i) * k; return [X * a, Y * b, Z * d, X / a, Y / b, Z / d]; }, c));
      const tri = (p, c) => { const [a, b, d] = p, u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], s = n[1] < 0 ? -1 : 1, t = g.p.length / 3; for (const q of p) g.v(q[0], q[1], q[2], n[0] * s, n[1] * s, n[2] * s, c); g.i.push(t, t + 1, t + 2, t, t + 2, t + 1); };
      el(0, .29, -.02, .31, .27, .48, (u, v) => v > .6 ? wh : nv, 8, 4); el(0, .46, .42, .23, .22, .22, (u, v, q) => q[2] > .1 && q[1] < .08 ? wh : nv, 7, 4); g.at(0, .58, .39, q => q.lathe([[0, .24], [.2, 0]], sc, 6)); g.at(0, .42, .62, q => q.tf(x => x.rx(1.5708), v => v.lathe([[0, .17], [.07, 0]], o, 4)));
      for (const s of [-1, 1]) { tri([[s * .22, .34, .16], [s * .62, .22, -.1], [s * .24, .3, -.2]], nv); tri([[s * .05, .2, -.42], [s * .26, .17, -.72], [s * .04, .17, -.7]], o); tri([[s * .05, .49, .645], [s * .13, .49, .625], [s * .09, .58, .6]], dk); }
      g.at(0, .36, .24, q => q.tf(x => x.rx(1.35), v => v.lathe([[.27, .07], [.29, -.05]], sc, 7)));
      g.face();
    },
    cloudF(g) { const dk = hex(0x1f1a45), wh = [1, 1, 1]; for (const s of [-1, 1]) { g.at(s * .26, 0, 0, q => q.ball(.17, .2, .08, wh, 10)); g.at(s * .22, -.03, .06, q => q.ball(.075, .1, .05, dk, 8)); g.at(s * .25, .2, .06, q => q.tf(x => x.rz(s * .42), v => v.box(.36, .1, .06, dk, .02))); } },
    crownS(g) { const c = hex(0xffc94d); g.lathe([[.5, .34], [.62, 0]], c, 8); g.lathe([[.6, 0], [.48, .34]], mixC(c, [1, 1, 1], .3), 8); for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.at(Math.sin(a) * .52, .3, Math.cos(a) * .52, q => q.lathe([[0, .42], [.2, 0]], c, 4)); } },
    sparkS(g) { const c = [1, 1, 1]; for (let i = 0; i < 3; i++) g.tf(x => x.rz(i * 1.0472), q => { q.slab([[-.75, 0], [0, -.13], [.75, 0], [0, .13]], .12, c); }); },
  });
  ARM.geo.sparkS.flat = ARM.geo.crownS.flat = 1;
  const TMP = new Float32Array(12);
  wrap(V, 'drawTop', function (o, ...a) {
    const S = this.sim, A = S.A, B = A && A.id === 'rod' && !A.dm && S.b.st === 'on' ? A.B : null; if (!B || Math.abs(B.y) + Math.abs(B.r) + Math.abs(B.t) + Math.abs(B.x) + Math.abs(B.z) < .01) return o.apply(this, a);
    const G = this.g, x = MAP.beast[0], z = MAP.beast[1], cy = 1.9 * S.b.size, c1 = Math.cos(B.t), s1 = Math.sin(B.t), c3 = Math.cos(B.r), s3 = Math.sin(B.r); /* M = T·Rz·Rx·T⁻¹ */ const m = [c3, -s3 * c1, s3 * s1, s3, c3 * c1, -c3 * s1, 0, s1, c1];
    const hk = Gfx.hook(G, function (h, G2, me, X, r0, g0, b0, gl0) { const M = X.m; TMP.set(M); for (let i = 0; i < 4; i++) { const w = i === 3, e = TMP[i] - (w ? x : 0), f = TMP[i + 4] - (w ? cy : 0), g = TMP[i + 8] - (w ? z : 0); M[i] = m[0] * e + m[1] * f + m[2] * g + (w ? x + B.x : 0); M[i + 4] = m[3] * e + m[4] * f + m[5] * g + (w ? cy + B.y : 0); M[i + 8] = m[6] * e + m[7] * f + m[8] * g + (w ? z + B.z : 0); } try { return Gfx.next(h, G2, me, X, r0, g0, b0, gl0); } finally { M.set(TMP); } });
    try { return o.apply(this, a); } finally { G.hook = hk; }
  });
  /* 數字合成一個。小快打不跑原本那一大串特效，只加數字 */
  wrap(V, 'on', function (o, e, d) {
    /* 大招名字縮小，放到主角腳下，不蓋住畫面；特效那圈橘色也不要（橘紅只留給警告） */
    if (e === 'rage' && d && d.w && RM.ids[d.w.id]) { const n = this.texts.length, ln = this.legacyTexts ? this.legacyTexts.length : 0, r = o.call(this, e, d), q = this.texts[this.texts.length - 1]; if (this.legacyTexts) { const lt = this.legacyTexts[this.legacyTexts.length - 1]; if (lt && this.legacyTexts.length >= ln && lt.s === d.name + '！') { lt.size = 30; lt.y = .3; lt.z = this.sim.p.z + 3.5; lt.vx = 0; } } if (q && this.texts.length >= n && q.s === d.name + '！') { q.size = 30; q.y = .3; q.z = this.sim.p.z + 3.5; q.col = '#ffe27a'; q.vx = 0; } this.ringT = null; this.parts = this.parts.slice(0, -22); return r; }
    if (e === 'wildSweep' && RM.mine(this.sim)) { const q0 = this.texts[this.texts.length - 1], l0 = this.legacyTexts ? this.legacyTexts[this.legacyTexts.length - 1] : null, r = o.call(this, e, d), q = this.texts[this.texts.length - 1]; if (this.legacyTexts) { const lt = this.legacyTexts[this.legacyTexts.length - 1], p = this.sim.p; if (lt && lt !== l0) { lt.x = p.x; lt.z = p.z + 3.5; lt.y = .3; lt.size = Math.min(30, lt.size); lt.vx = 0; } if (this.legacyTexts.filter(q => q.y === .3 && q.t < .3).length > 1) this.legacyTexts = this.legacyTexts.filter((q, i, L) => q.y !== .3 || i === L.length - 1); } if (q && q !== q0) { const p = this.sim.p; q.x = p.x; q.z = p.z + 3.5; q.y = .3; q.size = Math.min(30, q.size); q.vx = 0; } if (this.texts.filter(q => q.y === .3 && q.t < .3).length > 1) this.texts = this.texts.filter((q, i, L) => q.y !== .3 || i === L.length - 1); this.ringT = null; return r; }
    if (e !== 'hit' || !RM.busy || !d || d.kind !== 0) return o.call(this, e, d); const S = this.sim, p = S.p, wild = typeof WILD !== 'undefined' && WILD.swing, B = MAP.beast, dm = typeof DMY !== 'undefined' && DMY.busy, s = S.b.size;
    if (p.pay) { /* 重的一下：照走原本的，數字拿掉 */ const n = this.texts.length, L = this.texts.slice(), LL = this.legacyTexts ? this.legacyTexts.slice() : null; o.call(this, e, d); if (this.texts.length !== n || this.texts[n - 1] !== L[n - 1]) this.texts = L.filter(q => q); if (LL && this.legacyTexts && (this.legacyTexts.length !== LL.length || this.legacyTexts[LL.length - 1] !== LL[LL.length - 1])) this.legacyTexts = LL; }
    if (wild) { /* 野區右上角已經有「連收」在數了，這裡不再疊一個 */ } else { const nw = RM.turn(S); if (nw > 1) return; if (dm) RM.tally(this, d.d, B[0] + .2, 3.7, B[1], S, nw); else RM.tally(this, d.d, B[0] + 1.3, 4.1 * Math.max(.8, s), B[1] + 2.4 * s, S, nw); }
  });
  wrap(V, 'update', function (o, dt, ...a) {
    const r = o.call(this, dt, ...a), q = this.rmT, S = this.sim; if (!q) return r; const age = this.t - q.at, wild = !!(S.wld && S.wld.on), dead = age > .55; q.pop = Math.max(0, (q.pop || 0) - dt * 9);
    (() => {
    if (!q.a || !this.texts.includes(q.a)) { if (dead) { this.rmT = null; return; } if (q.a && age > .3) return; this.texts.push(q.a = { x: q.x, y: q.y, z: q.z, s: '', col: q.col, size: 24, t: .1, life: 1, vx: 0, rm: 1 }); }
    const T = q.a, k = Math.min(1, q.n / 40); if (dead) { T.t = .35; T.life = .8; this.rmT = null; return; } /* 停在原地一直加；停手就淡出 */ T.t = .1; T.life = 1; T.x = lerp(T.x, q.x, .3); T.z = lerp(T.z, q.z, .3); T.y = q.y; T.col = q.col; { /* 被打到就彈一下，再慢慢停住；重的那一下彈得大 */ const h = Math.min(dt, .05) / 3; for (let i = 0; i < 3; i++) { q.sv += (-q.sz * 420 - q.sv * 19) * h; q.sz += q.sv * h; } } T.size = (wild ? 22 : 24 + k * 9) * (1 + clamp(q.sz, -.12, .7)); if ((q.st = (q.st || 0) - dt) <= 0) { q.st = .06; const kl = S.time - (RM.kt || -9) < 1.1 ? RM.kills : 0; T.s = wild && kl > 1 ? kl + ' 隻！' : fmt(q.sum); if (wild && kl > 1) { T.size += Math.min(14, kl); T.col = kl > 9 ? '#ffe45c' : '#fff'; } } return;
    })();
    if (typeof WFX !== 'undefined') {
      const legacy = this.legacyTexts || (this.legacyTexts = []);
      if (!q.legacyA || !legacy.includes(q.legacyA)) {
        if (dead || (q.legacyA && age > .3)) return r;
        legacy.push(q.legacyA = { x: q.x, y: q.y, z: q.z, s: '', col: q.col, size: 24, t: .1, life: 1, vx: 0, rm: 1 });
      }
      const T = q.legacyA, k = Math.min(1, q.n / 40);
      if (dead) { T.t = .35; T.life = .8; return r; }
      T.t = .1; T.life = 1; T.x = lerp(T.x, q.x, .3); T.z = lerp(T.z, q.z, .3); T.y = q.y;
      T.size = (wild ? 22 : 24 + k * 9) * (1 + clamp(q.sz, -.12, .7));
      if ((q.legacySt = (q.legacySt || 0) - dt) <= 0) {
        q.legacySt = .06;
        const kl = S.time - (RM.kt || -9) < 1.1 ? RM.kills : 0;
        if (wild && kl > 1) T.size += Math.min(14, kl);
      }
    }
    return r;
  });
}
if (typeof Sound !== 'undefined') { const o = Sound.prototype.play; Sound.prototype.play = function (e, d) { if (e === 'hit' && RM.busy && d && d.kind === 0 && !(typeof window !== 'undefined' && window.__game && window.__game.sim.p.pay)) return; return o.call(this, e, d); }; }
