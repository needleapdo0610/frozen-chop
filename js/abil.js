/* 砍到天荒地凍 — 每把武器自己的強化（abil.js，規則）。放在 arms.js、last.js 後面，dummy.js 前面，練習場才算得到。
   畫面、聲音、武器卡在 abilfx.js。說明和數字看 parts/idea-weapons/abilities/README.md。
   武器原本的五階就是梯子，沒有新材料、新選單：
     普通 n 普攻的本事 → 稀有 u 大招的本事 → 罕見 a 打一群／b 打王 二選一（隨時免費換）→ 傳說照舊有專屬
   只有 ABL.A 裡有的武器換成這一套；其他的照原本的猛攻、靈巧。關掉：ABL.on = false。 */
'use strict';
const ABL = {
  on: true, OPEN: { n: 0, u: 1, a: 2, b: 2 }, RN: ['普通', '稀有', '罕見', '深淵', '傳說'],
  /* [說明, 剛打開, 傳說, 寫法]：# 換成數字。每升一階平均長 */
  A: {
    blade: { n: ['連砍滿了，出手再更快', 6, 18, '+#%'], u: ['亂斬撐更久，刀越揮越大', .5, 1.5, '+# 秒'], a: ['刀光變大，一刀掃一片', 15, 40, '+#%'], b: ['大招換成千層切，刀痕一起爆', 4, 9, '# 道'] },
    gun: { n: ['射幾發就來一顆大爆彈', 6, 4, '每 # 發'], u: ['大招多塞彈殼，最後一槍更肥', 4, 12, '+# 顆'], a: ['大爆彈炸完再彈去旁邊', 1, 4, '# 隻'], b: ['盯著同一隻，越射越快', 6, 15, '+#%'] },
    kite: { n: ['一次多劈幾隻', 1, 4, '+# 隻'], u: ['大雷雨的電連得更遠', 15, 40, '+#%'], a: ['旁邊多一朵小雲，自己會劈', 3, 1.5, '每 # 秒'], b: ['同一隻劈滿，落一道大雷柱', 9, 5, '每 # 下'] },
    skate: { n: ['出拳更快', 5, 15, '+#%'], u: ['大電拳更快來', 7, 5, '打 # 拳'], a: ['電多跳幾隻，也跳更遠', 2, 6, '+# 隻'], b: ['大電拳打完，天上再補雷', 1, 3, '# 道'] },
    bow: { n: ['拉弓更快', 5, 18, '+#%'], u: ['箭雨更快來', 13, 10, '射 # 箭'], a: ['箭雨範圍更大，整片都下', 15, 50, '+#%'], b: ['王身上插滿箭，一起炸開', 14, 8, '# 支'] },
  },
  /* 升階、拿到新武器那一刻說的那一行：打開了什麼、做什麼 */
  news(id, r, short, turn) { if (!this.has(id)) return ''; const D = this.A[id], q = (k, t) => t + (short ? '強化 ' : '：' + D[k][0].replace(/^大招/, '') + ' ') + this.show(id, k, r); return r < 1 ? q('n', '普攻') : r === 1 ? q('u', '打開大招') : r === 2 ? '打開二選一' + (turn ? '，獸王來還會自己轉屬性' : '：打一群或打王' + (short ? '' : '，隨時能換')) : '專屬強化變強：普攻 ' + this.show(id, 'n', r) + '，大招 ' + this.show(id, 'u', r); },
  has(id) { return this.on && !!this.A[id]; },
  /* 這把現在第幾階（0 普通 … 4 傳說）。跟武器頁寫的是同一個數字；沒有新寶箱的時候照武器等級 */
  rank(S, id) { if (this.force !== undefined) return this.force; const T = typeof TRIM !== 'undefined' && TRIM.wst; if (T) { const q = TRIM.wst(S, id); return clamp(q && q.r || 0, 0, 4); } return clamp(S.wtier(id) - 1, 0, 4); },
  num(id, k, r) { const [, a, b] = this.A[id][k], o = this.OPEN[k], t = clamp((r - o) / (4 - o), 0, 1), v = a + (b - a) * t; return Number.isInteger(a) && Number.isInteger(b) ? Math.round(v) : Math.round(v * 10) / 10; },
  show(id, k, r) { return this.A[id][k][3].replace('#', this.num(id, k, r)); },
  /* 二選一。沒選過：以前開著第二大招的算打王，其他的先算打一群 */
  pick(S, id) { const q = S.s.abp && S.s.abp[id]; return q === 'a' || q === 'b' ? q : S.s.ult && S.s.ult[id] ? 'b' : 'a'; },
  /* 打開了沒。菜刀以前練到能選千層切的人，不管現在幾階都留著（賺到的不收回） */
  open(S, id, k) { return this.rank(S, id) >= this.OPEN[k] || k === 'b' && this.old(S, id); },
  old(S, id) { return id === 'blade' && S.wtier(id) >= (ARM.ultLv || 3); },
  /* 千層切只給王。菜刀選了「打王」，附近沒有王，這一次大招用原本的亂斬。放到一半不換 */
  crowd(S) { const p = S.p; if (p.rage > 0 && S._crR) return S._crV; const b = ARM.foes(S).find(f => f.beast), v = !(b && b.gap(p.x, p.z) < 16); S._crR = p.rage > 0 ? 1 : 0; return S._crV = v; },
  want(S, id) { return this.has(id) && this.rank(S, id) >= 2 && !(S.s.abp && /^[ab]$/.test(S.s.abp[id] || '')); },
  set(S, id, k) { if (!this.has(id) || k !== 'a' && k !== 'b' || !this.open(S, id, 'b')) return false; if (S.p.rage > 0 && S.wep().id === id) return false; /* 大招放完再換 */ (S.s.abp && typeof S.s.abp === 'object' ? S.s.abp : S.s.abp = {})[id] = k; this._c = null; S.ev('ablPick', { id, k }); return true; },
  /* 這把現在有的數字；還沒開的是 0 */
  of(S, id = S.wep().id) { const c = this._c; if (c && c.S === S && c.id === id && c.t === S.time) return c; const r = this.has(id) ? this.rank(S, id) : -1, p = r >= 2 || r >= 0 && this.old(S, id) && this.pick(S, id) === 'b' ? this.pick(S, id) : '', v = k => (k === 'a' || k === 'b' ? p === k : r >= this.OPEN[k]) ? this.num(id, k, r) : 0; return this._c = { S, id, t: S.time, r, p, n: r < 0 ? 0 : v('n'), u: r < 0 ? 0 : v('u'), a: r < 0 ? 0 : v('a'), b: r < 0 ? 0 : v('b') }; },
  /* 猛攻、靈巧、爆發、狂熱收掉了，但它們給過的留在武器裡：以前選靈巧、狂熱的一樣快（pkr 照舊回 b），其他的一樣有力，不用選 */
  kept(S, W) { const t = S.wtier(W.id); return (t >= 2 && S.pk(W, 0) !== 'b' ? 1.12 : 1) * (t >= 4 && S.pk(W, 1) !== 'b' ? 1 + .4 * W.sup / (W.every - 1 + W.sup) : 1); },
  /* 本事多打的，從力氣裡扣回來，每把差在打法不差在強弱。
     數字是 tools 量出來的：[打王][一群]，各是「選打一群」「選打王」時 普通…傳說 要乘多少 */
  in: 0, K: {
    blade: [[[1.14, 0.99, 0.99, 1.01, 1.01], [1.1, 1.08, 1.14, 1.05, 0.98]], [[0.98, 0.92, 0.9, 0.84, 0.72], [0.98, 0.92, 1.18, 1.24, 1.3]]],
    gun: [[[0.96, 0.98, 0.98, 0.95, 0.91], [0.96, 0.98, 0.97, 0.92, 0.86]], [[0.98, 0.92, 0.92, 0.8, 0.71], [0.98, 0.92, 0.88, 0.82, 0.7]]],
    kite: [[[1.02, 1.04, 0.92, 0.92, 0.9], [1.02, 1.04, 0.91, 0.93, 0.92]], [[1.06, 1.09, 1.11, 1.01, 1.0], [1.06, 1.09, 1.01, 0.87, 0.82]]],
    skate: [[[0.94, 0.91, 0.86, 0.82, 0.78], [0.94, 0.91, 0.85, 0.79, 0.76]], [[1.0, 0.93, 0.89, 0.81, 0.79], [1.0, 0.93, 0.82, 0.77, 0.73]]],
    bow: [[[0.96, 0.95, 0.87, 0.84, 0.84], [0.96, 0.95, 0.8, 0.74, 0.75]], [[0.73, 0.72, 0.59, 0.45, 0.41], [0.73, 0.72, 0.62, 0.47, 0.43]]]
  }, /*K*/
  /* 出手變快、肉不變多：自己打下來的每片肉照這個折（[選一群][選打王]，普通…傳說） */
  M: { blade: [[1, 0.9, 0.89, 0.89, 0.89], [1, 0.9, 1.29, 1.32, 1.29]], gun: [[1, 1, 1, 1, 1], [1, 1, 0.87, 0.8, 0.76]], bow: [[0.95, 0.91, 0.82, 0.78, 0.78], [0.95, 0.91, 0.81, 0.78, 0.76]] }, /*M*/
  small(S) { return !!(S.b.info && S.b.info.wild || typeof DMY !== 'undefined' && DMY.busy && S.D && S.D.tg === 2); },
  bal(S, W) { const k = this.K[W.id], c = this.of(S, W.id); if (!k || this.raw) return 1; return k[this.small(S) ? 1 : 0][c.p === 'b' ? 1 : 0][c.r]; },
  /* 多出來的小傷害：q 份。走跟快打同一條路，不算出手次數、不觸發「每幾下」 */
  tick(S, f, q) { if (typeof DMY !== 'undefined' && DMY.busy && !DMY._abl) { const o = DMY.sweep; DMY._abl = 1; DMY.sweep = (s, w) => s._l1 ? 1 : o(s, w); } S._l1 = 1; try { return RM.tick(S, f, q); } finally { S._l1 = 0; } },
  dead: f => !!(f.wild && (f.wild.st === 'dead' || !(f.wild.hp > 0))),
  /* 從一隻跳到旁邊最近、還沒打到的那一隻 */
  hop(F, x, z, r, seen) { let b = null, bd = r; for (const f of F) { if (seen.has(f.key) || this.dead(f)) continue; const d = f.beast ? Math.max(0, f.gap(x, z)) : Math.hypot(f.x - x, f.z - z) - f.r; if (d < bd) { bd = d; b = f; } } return b; },
  /* 等一下才發生的事：排隊，下一格起算 */
  later(S, t, f) { const Q = S._abq || (S._abq = []); if (Q.length < 60) Q.push({ t, f, b: S.b, d: typeof DMY !== 'undefined' && DMY.busy ? 1 : 0 }); },
  run(S, dt) { const Q = S._abq; if (!Q || !Q.length) return; const d = typeof DMY !== 'undefined' && DMY.busy ? 1 : 0; S._abq = []; for (const q of Q) { if (q.d !== d) continue; q.t -= dt; if (q.t > 0) S._abq.push(q); else q.f(); } },
  ev(S, k, d) { S.ev('abl', { k, id: S.wep().id, tr: S.wtier(S.wep().id), ...d }); },
};
globalThis.ABL = ABL;
{
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; if (typeof o !== 'function') { console.warn('abil.js：找不到 Sim.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; };
  /* 規則裡問「選了哪條路」的地方改問這個（apply.mjs 換的）；樣子還是照原本選的 */
  P.pkr = function (W, i) { const q = this.pk(W, i); return ABL.has(W.id) && q !== 'b' ? '-' : q; };
  wrap('wantPick', function (o, id) { return ABL.has(id) ? ABL.want(this, id) : o.call(this, id); });
  wrap('load', function (o, ...a) { this._abq = null; ABL._c = null; return o.apply(this, a); });
  wrap('migrate', function (o, ...a) { const k = this.s.abp, r = o.apply(this, a); if (r && k) this.s.abp = k; return r; });
  /* 出手快慢（菜刀要先連砍滿） */
  const quick = (S, id) => { const c = ABL.has(id) && ABL.of(S, id); return !c ? 1 : id === 'bow' ? 1 + c.n / 100 : id === 'blade' && S.p.combo >= 24 ? 1 + c.n / 100 : 1; };
  ABL.quick = quick;
  wrap('wcd', function (o, W) { const v = o.call(this, W); return ABL.has(W.id) && !W.arm ? v / quick(this, W.id) : v; });
  wrap('wneed2', function (o, W) { const v = o.call(this, W); if (!ABL.has(W.id) || W.id !== 'bow' && W.id !== 'skate') return v; const u = ABL.of(this, W.id).u; return u ? Math.min(v, Math.round(u * (this.pkr(W, 1) === 'b' ? .75 : 1))) : v; });
  wrap('power', function (o, W) { const v = o.call(this, W); return ABL.has(W.id) ? v * ABL.kept(this, W) : v; });
  /* 扣回來的算在整下傷害上：strike 和快打都會問 mix(0)，只有自己這把正在打的時候才算 */
  wrap('mix', function (o, k) { const v = o.call(this, k); if (k !== 0 || !(ABL.in > 0 || this._l1)) return v; const W = this.wep(); return ABL.has(W.id) ? v * ABL.bal(this, W) : v; });
  wrap('dropSlice', function (o, x, z, v, ...a) { const p = this.p, W = this.wep(); if (x === p.x && z === p.z && v === this.sliceVal() * .5 && ABL.has(W.id) && ABL.M[W.id] && !ABL.raw) { const c = ABL.of(this, W.id); v *= ABL.M[W.id][c.p === 'b' ? 1 : 0][c.r]; } return o.call(this, x, z, v, ...a); });
  /* 菜刀：亂斬撐更久 */
  wrap('charge', function (o, W) { const p = this.p, r = p.rage; o.call(this, W); if (r <= 0 && p.rage > 0 && W.id === 'blade' && ABL.has('blade')) p.rage += ABL.of(this, 'blade').u; });
  wrap('stepPlayer', function (o, dt, inp) {
    ABL.run(this, dt); const W = this.wep(), id = W.id; if (!ABL.has(id) || W.arm) return o.call(this, dt, inp);
    /* 出手快了木頭不變多：每根的價錢扣回來 */ const v = W.tr[4]; W.tr[4] = v / quick(this, id); try { return o.call(this, dt, inp); } finally { W.tr[4] = v; }
  });
  /* 千層切、壓扁扁、大雪人不再另外選，跟著「打王」 */
  { const on = ARM.ultOn, st = ARM.ultSet; ARM.ultOn = (S, id) => ABL.has(id) ? id === 'blade' && !!ABL.of(S, id).b && !ABL.crowd(S) : on(S, id); ARM.ultSet = (S, id, v) => ABL.has(id) ? ABL.set(S, id, v ? 'b' : 'a') : st(S, id, v); }

  wrap('strike', function (o, W, b, s, cdW) {
    const p = this.p, id = W.id, was = p.rage > 0, x = MAP.beast[0], z = MAP.beast[1], r = (ABL.in++, (() => { try { return o.call(this, W, b, s, cdW); } finally { ABL.in--; } })()); if (W.arm || !ABL.has(id) || this._l1) return r; const c = ABL.of(this, id), S = this, wild = !!(b.info && b.info.wild);
    if (id === 'bow') {
      /* 箭雨：一整片真的從天上下來。選了「打一群」就更大片、射到更多隻 */
      if (was && !(S.LS && S.LS.fin === 1)) { const R = 2.1 * (1 + c.a / 100), n = c.a ? 6 + Math.round(c.a / 8) : 5; ABL.ev(S, 'rain', { x, z, R, beast: !wild && !ABL.small(S), s, a: c.a }); ABL.later(S, .16, () => { const F = ARM.foes(S), L = F.filter(f => !ABL.dead(f) && (f.beast ? f.gap(x, z) < R : Math.hypot(f.x - x, f.z - z) < R + f.r)).slice(0, n); for (const f of L) ABL.tick(S, f, f.beast ? .16 : .3); }); }
      /* 插滿箭：一起炸 */
      if (c.b && !wild && !ABL.small(S)) { const n = S._abn = (S._abk === b ? S._abn || 0 : 0) + 1; S._abk = b; if (n >= c.b) { S._abn = 0; ABL.ev(S, 'stick', { n, N: c.b, x, z, s }); ABL.ev(S, 'pop', { n: c.b, x, z, s }); const q = c.b * .2; ABL.later(S, .14, () => { const f = ARM.foes(S).find(f => f.beast); if (f) { ABL.tick(S, f, q); RM.stagger(S, .25); } }); } else ABL.ev(S, 'stick', { n, N: c.b, x, z, s }); }
    } else if (id === 'blade' && !was && p.combo === 24 && c.n) ABL.ev(S, 'full', {});
    return r;
  });
  /* 千層切收刀之後，再補幾道大刀痕，一道接一道 */
  { const U = ARM.ultStep; ARM.ultStep = function (S, p, W, dt, run) {
    const u0 = S.U2, n0 = u0 ? u0.q : 0, id = W.id; S.held = id === 'blade' && u0 ? 1 : 0; let r; try { r = U(S, p, W, dt, run); } finally { S.held = 0; } if (id !== 'blade' || !r || !ABL.has(id)) return r; const u = S.U2 || u0; if (!u || !(n0 > .5) || u.q > .5 || u.ab === u.fired && u.fired) return r; u.ab = u.fired; const c = ABL.of(S, id), f = ARM.foes(S).find(f => f.key === u.k) || ARM.near(S, p.x, p.z, W.reach + 2.4)[0]; if (!c.b || !f) return r;
    const k = f.key, q = n0 * .06; for (let i = 0; i < c.b; i++) ABL.later(S, .1 + i * .055, () => { const F = ARM.foes(S), g = F.find(f => f.key === k && !ABL.dead(f)) || ARM.near(S, p.x, p.z, W.reach + 2.4)[0]; if (!g) return; ABL.ev(S, 'cut', { i, n: c.b, x: g.x, z: g.z, beast: !!g.beast, s: S.b.size }); S.held = 1; try { ABL.tick(S, g, q); } finally { S.held = 0; } if (!g.beast) for (const h of F) if (h.key !== g.key && !ABL.dead(h) && Math.hypot(h.x - g.x, h.z - g.z) < 2.2) ABL.tick(S, h, q * .4); }); return r;
  }; }
}
