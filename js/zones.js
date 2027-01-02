/* 砍到天荒地凍 — 每一區有自己的工人；跨區的貨交給雪橇和纜車。
   在 camps.js（和 wonders.js）之後、menu.js 之前載入，要先有 crew.js。拿掉它，工人照原本的走法。
   強弱都在 ZN.T。運送量照「原本自己走全程」的公式算出來，所以換地圖、升級都對得上。 */
'use strict';
const ZN = typeof CR === 'undefined' || typeof Lay === 'undefined' ? null : (() => {
  const T = {
    sled: 5.6, cable: 7,   // 雪橇、纜車一秒走幾步
    stop: 1.1,             // 每站停幾秒
    amt: { hauler: 1, runner: 1, porter: 1, stoker: 1, courier: 1 }, // 每種工人一趟搬幾倍（1 = 跟原本一樣多）
    edge: 14,              // 雪橇送到前線的利刀，能用幾秒
  };
  const ZONE = {
    gate: { name: '入口', icon: 'hauler', col: [.95, .38, .32], roles: ['hauler'], main: 'hauler', say: '撿肉、堆冰牆' },
    camp: { name: '村子', icon: 'courier', col: [.3, .52, .95], roles: ['courier'], main: 'courier', say: '把刀發給新兵、煮湯' },
    forge: { name: '鐵匠區', icon: 'smith', col: [.62, .4, .27], roles: ['miner', 'smith', 'stoker'], main: 'smith', say: '挖礦、煉鐵、打刀' },
    forest: { name: '林場', icon: 'jack', col: [.3, .66, .4], roles: ['jack'], main: 'jack', say: '砍樹' },
    market: { name: '市集', icon: 'waiter', col: [.98, .74, .25], roles: ['runner', 'waiter'], main: 'runner', say: '烤肉、上菜' },
    street: { name: '商店街', icon: 'porter', col: [.62, .42, .9], roles: ['porter', 'cashier'], main: 'porter', say: '補貨、收錢' },
  };
  const OF = {}; for (const k in ZONE) for (const r of ZONE[k].roles) OF[r] = k;
  const NM = { hauler: '搬肉工', courier: '送刀工', miner: '礦工', smith: '鐵匠', stoker: '添柴工', jack: '伐木工', runner: '送肉工', waiter: '跑堂', porter: '補貨工', cashier: '收帳員' };
  const FL = { raw: { role: 'runner', fac: 'market' }, crate: { role: 'porter', fac: 'street' }, log: { role: 'stoker' }, blade: { role: 'courier' } };
  const D = (a, b, c, d) => Math.hypot(a - c, b - d), rnd = Math.random;
  const cable = S => !!S.s.pads.f_cart && typeof FAC !== 'undefined';
  const on = S => !!(S.s && S.s.crew && Lay.now);

  /* ================= 交貨點和路線 ================= 蓋了新東西、換地圖才重算 */
  const geom = S => {
    const P = S.s.pads, cb = cable(S); let n0 = 0, o0 = 0; for (const k in P) n0++; for (const q of S.s.shop) o0 += +q.o; { const k = S._znK; if (k && k[0] === Lay.ver && k[1] === n0 && k[2] === o0 && k[3] === cb) return S._znG; } S._znK = [Lay.ver, n0, o0, cb]; S._crK = null; const b0 = S._znB; S._znB = 1;
    const M = MAP, U = [[...M.anvil, 2.1], [...M.fire, 2.9], [...M.table, 1.9], [...M.recruit, 1.2], [M.recruit[0] + 3, M.recruit[1], 1.8], [...M.home, .8]], G = { f: {}, h: {}, u: U }; for (const g of M.gates) U.push([...g.muster, 1.5]);
    const at = (x, z, r = .85, R = 6) => { let q = CR.free(S, x, z, r, S.region(x, z), U, R); if (!q) { const p = { x, z }; Lay.confine(p, P, r); q = [p.x, p.z]; } U.push([q[0], q[1], r + .15]); return q; };
    const unit = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [x / l, z / l, l]; };
    const entry = (a, b, m) => { const r = Lay.route(a[0], a[1], b[0], b[1], P), e = r.length > 1 ? r[r.length - 2] : a, u = unit(e, b), d = Math.min(m, u[2] * .5); return [e[0] + u[0] * d, e[1] + u[1] * d]; };
    const path = (a, b) => { const r = [a, ...Lay.route(a[0], a[1], b[0], b[1], P)], s = [0]; for (let i = 1; i < r.length; i++) s.push(s[i - 1] + D(...r[i - 1], ...r[i])); return { p: r, s, l: s[s.length - 1] }; };
    const add = (id, q) => { q.id = id; q.air = cable(S) && !q.fac; const side = (d, o) => { const e = entry(o, d, 0), u = unit(d, e); return at(d[0] + u[0] * 1.9, d[1] + u[1] * 1.9, 1.05, 5); }; q.sa = q.kind === 'meat' && !q.air && !q.fac ? side(q.a, q.b) : q.a; q.sb = !q.air && !q.fac ? side(q.b, q.a) : q.b; q.way = path(q.sa, q.sb); q.len = Math.max(2, q.air || q.fac ? D(...q.a, ...q.b) : q.way.l); G.f[id] = q; };
    const store = [M.storeIn[0] + .8, M.storeIn[1] + 1.3];
    if (P.hauler) { const b = at(...store, .85, 7); M.gates.forEach((g, i) => { if (g.need && !P[g.need]) return; const u = unit(g.beast, g.muster), a = at(g.muster[0] - u[1] * 3.4 - u[0] * .6, g.muster[1] + u[0] * 3.4 - u[1] * .6, .85, 6); add('meat' + i, { kind: 'meat', role: 'hauler', gate: i, a, b }); }); }
    const sh = SHOPS.reduce((o, d) => [o[0] + d.x / 6, o[1] + d.z / 6], [0, -2.4]);
    if (P.runner) { const b0 = cable(S) && FAC.at('cart_market') ? FAC.front('cart_market') : entry(store, M.grillIn, 2.8), a = cable(S) && FAC.at('cart_camp') ? FAC.front('cart_camp') : at(M.store[0] - 2.4, M.storeIn[1] + .6, .8, 7); add('raw', { kind: 'raw', role: 'runner', fac: cable(S) ? 'market' : null, a, b: at(...b0, .85, 6) }); }
    if (P.porter) { const b0 = cable(S) && FAC.at('cart_street') ? FAC.front('cart_street') : entry(store, sh, 2.6), a = cable(S) && FAC.at('cart_camp') ? FAC.front('cart_camp') : at(M.store[0] + 3.2, M.storeIn[1] - .4, .8, 7); add('crate', { kind: 'crate', role: 'porter', fac: cable(S) ? 'street' : null, a, b: at(...b0, .85, 6) }); }
    if (P.stoker) { const e = entry(M.shedIn, M.fuelIn, 1e9), u = unit(M.fuelIn, e), a = at(M.shedIn[0] + 1.6, M.shedIn[1] + 1, .85, 6), b = at(M.fuelIn[0] + u[0] * 2.4, M.fuelIn[1] + u[1] * 2.4, .85, 5); add('log', { kind: 'log', role: 'stoker', a, b }); }
    if (P.courier && (Lay.cell(...M.rack) !== Lay.cell(...M.table) || Lay.len(M.rack, M.tblIn, P) > 17)) { const e = entry(M.rack, M.tblIn, 1e9), u = unit(M.tblIn, e), a = at(M.rack[0] - 1.8, M.rack[1] + 1.6, .85, 6), b = at(M.tblIn[0] + u[0] * 3, M.tblIn[1] + u[1] * 3, .85, 6); add('blade', { kind: 'blade', role: 'courier', a, b }); }
    /* 每區一個聚在一起休息的地方 */
    const hang = (k, x, z) => { const c = at(x, z, .7, 7), s = []; for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5, q = CR.free(S, c[0] + Math.sin(a) * 1.35, c[1] + Math.cos(a) * 1.25, .34, S.region(...c), U.slice(0, -1), 1.6); if (q) { s.push(q); U.push([q[0], q[1], .34]); } } G.h[k] = { c, s, k }; };
    if (P.hauler) M.gates.forEach((g, i) => { if (g.need && !P[g.need]) return; const u = unit(g.beast, g.muster); hang('gate' + i, g.muster[0] + u[1] * 4.6 - u[0] * .4, g.muster[1] - u[0] * 4.6 - u[1] * .4); });
    { const c = M.fire, s = []; for (let i = 0; i < 7; i++) { const a = [2.5, 3.5, 4.4, 5.3, 1.6, .8, -.2][i], q = CR.free(S, c[0] + Math.sin(a) * 1.95, c[1] + Math.cos(a) * 1.95, .4, S.region(...c), U.filter((q, j) => j !== 1), 2.5); if (q) { s.push(q); U.push([q[0], q[1], .4]); } } G.h.camp = { c, s, k: 'fire' }; }
    if (P.furnace) hang('forge', (M.furnace[0] + M.anvil[0]) / 2, Math.max(M.furnace[1], M.anvil[1]) + 3.4); if (P.forest) hang('forest', M.shedIn[0] + 2, M.shedIn[1] + 3.6); if (P.market) hang('market', M.grill[0] + 2.4, M.grill[1] + 4); if (P.street) hang('street', M.light ? M.light[0] + 3 : sh[0], M.light ? M.light[1] + .5 : sh[1]);
    S._znB = b0; return S._znG = G;
  };
  /* 路線上第 k（0~1）段的位置和方向 */
  const pos = (f, k) => {
    if (f.air) { const x = f.a[0] + (f.b[0] - f.a[0]) * k, z = f.a[1] + (f.b[1] - f.a[1]) * k; return [x, z, Math.atan2(f.b[0] - f.a[0], f.b[1] - f.a[1])]; }
    const w = f.way, s = w.l * k; let i = 0; while (i < w.p.length - 2 && w.s[i + 1] < s) i++; const a = w.p[i], b = w.p[i + 1], t = (s - w.s[i]) / (w.s[i + 1] - w.s[i] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
  };

  /* ================= 運送量 ================= 照原本的走法算：一個人從頭搬到尾，每秒搬幾份 */
  const rate = (S, r) => {
    const M = MAP, P = S.s.pads, wc = S.st.wcap, ov = S.over ? S.over() : 1, z0 = 2.5 * MAP.walk * S.st.wspd, j = BAL.jog || 1e9, v = p => Math.min(z0 * p, j * Math.min(1.2, p)), k = S._znK + r; let d = S._znD || (S._znD = {}); if (d.k0 !== S._znK) S._znD = d = { k0: S._znK };
    const len = (a, b) => d[r] === undefined ? d[r] = Lay.len(a, b, P) : d[r]; void k;
    const go = (cap, a, b, p1, p2, t) => { const c = Math.round((cap + wc) * ov * (r === 'porter' ? 1.35 : 1)), L = len(a, b); return c / (L / v(p1) + L / v(p2) + c * t); };
    if (r === 'runner') return go(4, M.storeIn, M.grillIn, 1.25, 1.25, .2); if (r === 'porter') return go(8, M.storeIn, [SHOPS[2].x - 1.1, SHOPS[2].z - 1.3], 1.7, 1.5, .067 / S.st.wspd + .1); if (r === 'stoker') return go(5, M.shedIn, M.fuelIn, 1.2, 1.2, .2); if (r === 'courier') return go(3, M.rack, M.tblIn, 1, 1, .23); return 1;
  };
  const count = (S, r) => { let n = 0; for (const w of S.workers) if (w.role === r) n++; return n; };

  /* ================= 雪橇和纜車 ================= */
  const st = S => S.zn || (S.zn = { fl: {}, gh: {}, gi: undefined, t: 0 });
  const fl = (S, id) => { const z = st(S); return z.fl[id] || (z.fl[id] = { n: 0, v: 0, sh: 0, car: [{ k: 0, d: 1, w: rnd(), n: 0, v: 0 }], back: { sh: 0, soup: 0, am: 0 } }); };
  const cyc = f => f.fac ? 2 * (Math.max(2, Math.min(24, f.len)) / 3.4 + .7) : 2 * (f.len / (f.air ? T.cable : T.sled) + T.stop);
  const want = (S, f, q) => { let n = q.n; for (const c of q.car) n += c.n; if (f.fac && S.F && S.F.cab && S.F.cab[f.fac]) n += S.F.cab[f.fac].z || 0; const r = rate(S, f.role) * T.amt[f.role] * count(S, f.role) * Math.max(.4, busy(S, f.role)); return Math.max(0, r * cyc(f) * 1.7 + 4 - n); };
  /* 從來源拿貨：肉和木頭要花錢，跟原本一樣 */
  const take = (S, f, n) => {
    const s = S.s, K = s.stock; n = Math.floor(n); if (n < 1) return 0;
    if (f.kind === 'raw') { if (K.raw > 60) return 0; const c = S.sliceVal() * .4; n = Math.min(n, Math.floor(s.meat / c)); s.meat -= n * c; } if (f.kind === 'log') { if (K.fuel > 60) return 0; const c = S.logVal() * .5; n = Math.min(n, Math.floor(s.wood / c)); s.wood -= n * c; }
    if (f.kind === 'blade') { if (K.tbl > (CR.full(S) ? 24 : 40)) return 0; n = Math.min(n, K.blade); K.blade -= n; } return Math.max(0, n);
  };
  const SRC = { raw: 'store', crate: 'store', log: 'shed', blade: 'rack' }, KIND = { meat: 'meat', raw: 'meat', crate: 'crate', log: 'log', blade: 'blade' };
  const show = (S, k, a, b, n, h) => { for (let i = 0; i < Math.min(5, Math.ceil(n)); i++) S.fly(k, [a[0] + (rnd() - .5) * .5, (a[2] || .7) + i * .1, a[1] + (rnd() - .5) * .4], [b[0] + (rnd() - .5) * .5, b[2] || .7, b[1] + (rnd() - .5) * .4], { d: .34 + i * .06, h: h || 1.3 }); };
  const stepFlows = (S, dt) => {
    const G = geom(S), fz = S.frenzy > 0 ? 1.4 : 1;
    for (const id in G.f) {
      const f = G.f[id], q = fl(S, id), y = f.air ? 2.2 : .8; if (f.fac) { for (const c of q.car) if (c.n) { q.n += c.n; c.n = 0; } continue; } if (f.air && q.car.length < 2) q.car.push({ k: 1, d: -1, w: .5, n: 0, v: 0 });
      for (const c of q.car) {
        if (c.w > 0) { c.w -= dt; continue; } if (c.k <= 0 && c.d < 0) { /* 回到起點：卸下帶回來的東西 */ c.d = 1; if (f.kind === 'meat') front(S, f, c); }
        if (c.k <= 0) { // 起點裝貨
          if (f.kind === 'meat') { if (q.n > 0) { c.n = q.n; c.v = q.v; q.n = q.v = 0; show(S, 'meat', [...f.a, .5], [...pos(f, 0), 0].slice(0, 2).concat(y), c.n); } } else { const n = take(S, f, want(S, f, q)); if (n) { c.n = n; const a = MAP[SRC[f.kind]]; show(S, KIND[f.kind], [a[0], a[1], 1], [...pos(f, 0).slice(0, 2), y], n, 2); } if (f.kind === 'blade' && S.s.crew.sh > 0) { c.sh = S.s.crew.sh; S.s.crew.sh = 0; } }
          const bk = f.kind === 'meat' && f.gate === MAP.gi && (q.back.sh + q.back.soup + q.back.am > 0); if (!c.n && !c.sh && !bk) { c.w = .4 + rnd() * .3; continue; }
        }
        c.k += c.d * (f.air ? T.cable : T.sled) * fz * dt / f.len;
        if (c.k >= 1) { c.k = 1; c.d = -1; c.w = T.stop; const e = [...pos(f, 1).slice(0, 2), y]; // 終點卸貨
          if (f.kind === 'meat') { if (c.n) { const m = MAP.store; S.s.meat += c.v; S.gainM(c.v); S.bankPop = S.time; show(S, 'meat', e, [m[0] + .9, m[1] + .7, .7], c.n, 1.8); } const b = q.back; if (f.gate === MAP.gi) { c.bk = { ...b }; b.sh = b.soup = b.am = 0; } } else { if (c.n) { q.n += c.n; show(S, KIND[f.kind], e, [...f.b, .5], c.n); } if (c.sh) { q.sh += c.sh; c.sh = 0; } } c.n = c.v = 0; }
        else if (c.k <= 0) { c.k = 0; c.w = T.stop; }
      }
    }
  };
  /* 雪橇到前線：利刀發給隊員、熱湯給受傷的、箭給瞭望台 */
  const front = (S, f, c) => { const b = c.bk; c.bk = null; if (!b) return; const p = pos(f, 0), W = S.s.crew;
    if (b.sh) { const L = S.fighters.filter(q => q.st === 'run' && !(q.edge > 4)).sort((x, y) => y.n - x.n); for (const q of L) if (b.sh > 0) { b.sh--; q.edge = T.edge; S.fly('blade', [p[0], 1.1, p[1]], [q.x, 1, q.z], { d: .4, h: 2 }); S.ev('crewEdge', q); } W.sh = Math.min(CR.T.edge.max, W.sh + b.sh); }
    if (b.soup) { const L = S.fighters.filter(q => q.st === 'run' && q.hp < q.max * .9).sort((x, y) => x.hp / x.max - y.hp / y.max); for (const q of L) if (b.soup > 0) { b.soup--; q.hp = Math.min(q.max, q.hp + q.max * CR.T.soup.heal * 1.5); CR.of(S).pj.push({ k: 'bowl', a: [p[0], 1.1, p[1]], b: [q.x, 1.2, q.z], t: 0, d: .45, h: 1.6, dmg: 0 }); S.ev('crewSoup', q); } }
    if (b.am) { W.am = Math.min(CR.T.ammo.max, W.am + b.am); show(S, 'blade', [p[0], p[1], 1], [...MAP.tower, 2.8], 3, 2); } };

  /* ================= 工人 ================= 只在自己那一區做事 */
  const zoneOf = (S, w) => w.role === 'hauler' ? 'gate' + (w.gi === undefined ? MAP.gi || 0 : w.gi) : OF[w.role];
  const shelf = S => { let m = 99; for (const q of S.s.shop) if (q.o && q.st < m) m = q.st; return m; };
  const flowOf = (S, r) => geom(S).f[r === 'hauler' ? 'meat' + (MAP.gi || 0) : { runner: 'raw', stoker: 'log', porter: 'crate', courier: 'blade' }[r]];
  /* 現在有沒有正事 */
  const work = (S, w, lazy) => { const K = S.s.stock, r = w.role, f = flowOf(S, r), q = f && fl(S, f.id), z = lazy ? 1 : 0;
    switch (r) {
      case 'hauler': return CR.meatN(S) > z * 2; case 'runner': return !!q && q.n >= 1 && K.raw <= 24 - z * 6; case 'porter': return !!q && q.n >= 1 && shelf(S) < 60 - z * 15; case 'stoker': return !!q && q.n >= 1 && K.fuel <= 24 - z * 8;
      case 'courier': return (q ? q.n >= 1 : K.blade > 0) && K.tbl < (CR.full(S) ? CR.T.enough.tbl : 40);
      case 'waiter': return w.n > 0 || K.dish > 0 && K.cnt < 24; case 'cashier': return w.n > 0 || [0, 1, 2, 3, 4, 5].some(i => S.bundles(i) > 3); case 'jack': return w.n > 0 || S.trees.some(t => t.st === 'up' && t.hp > 0) || !!(S.K && S.K.st === 'up' && S.K.hitT < 6);
      case 'miner': return K.ore < CR.T.enough.ore - z * 15; } return CR.base[r] ? CR.base[r](S) : true; };
  /* 沒正事時做什麼：先挑幫得上忙的，真的沒有才掃雪、烤火、聊天 */
  const pick = (S, w) => {
    const r = w.role, K = S.s.stock, C = S.s.crew, P = S.s.pads, c = CR.of(S), G = geom(S), hot = S.b.st === 'on', mf = G.f['meat' + (MAP.gi || 0)], T2 = CR.T;
    if (work(S, w)) return null;
    if (r === 'smith') { if (K.blade > 2 && C.sh < T2.edge.max - 1 && CR.jobs(S, 'hone') < (S.st.nsmith > 2 && C.sh < 5 ? 2 : 1)) return { k: 'hone', s: S.workers.some(v => v.job && v.job.k === 'hone' && v.job.s === 0) ? 1 : 0 }; if (K.ain > 0) return { k: 'forge', s: [0, 1, 2].find(i => !S.workers.some(v => v.job && v.job.k === 'forge' && v.job.s === i)) || 0 }; }
    if (r === 'courier' && mf && hot) { const b = fl(S, mf.id).back, sh = G.f.blade ? fl(S, 'blade').sh : C.sh; if (sh > 1 && CR.dull(S) > 0 && !CR.jobs(S, 'zsh')) return { k: 'zsh', ph: 0 }; if (CR.hurtN(S) > 0 && b.soup < 4 && !CR.jobs(S, 'zsoup')) return { k: 'zsoup', ph: 0 }; if (P.tower && C.am + b.am < T2.ammo.max * .6 && K.blade > 6 && !G.f.blade && !CR.jobs(S, 'zam')) return { k: 'zam', ph: 0 }; }
    if (r === 'hauler') { if (P.cata && c.brk < 2 && c.ice > 0 && !CR.jobs(S, 'brick')) return { k: 'brick', ph: 0 }; if (c.ice > 0) { const i = CR.gap(S); if (i >= 0) return { k: 'wall', ph: 0, i }; } let n = c.ice; for (const v of S.workers) if (v.job && v.job.k === 'ice') n += 3; if (n < T2.ice) return { k: 'ice', ph: 0 }; }
    return idle(S, w);
  };
  const idle = (S, w, L) => {
    const G = geom(S), z = zoneOf(S, w), h = G.h[z]; if (!h || !h.s.length) return { k: 'sweep', z, t: 0, w: 0 }; const all = L || S.workers; const s = h.s.findIndex((q, i) => !all.some(v => v !== w && v.job && v.job.k === 'rest' && v.job.z === z && v.job.s === i));
    if (s < 0 || (w.i + Math.floor(S.time / 23) + w.role.length) % 3 === 0) return { k: 'sweep', z, t: 0, w: 0 }; return { k: 'rest', a: h.k, z, s, m: (s + w.i) % 5, t: 0, c: 0 };
  };
  const face = (S, w, p, dt) => S.face(w, p[0], p[1], dt);
  /* 休息、掃雪：真的工人和其他入口的留守人員共用 */
  const chill = (S, w, dt, slow) => {
    const j = w.job, G = geom(S), h = G.h[j.z]; if (!h) return false; j.t += dt;
    if (j.k === 'rest') { const p = h.s[j.s]; if (!p) return false; if (!j.on) { if (!S.go(w, p[0], p[1], dt, .62)) return true; j.on = 1; } w.spd = 0; face(S, w, h.c, dt); if (j.t > 15 + w.i * 3) { j.t = 0; j.m = (j.m + 1) % 5; } return true; }
    if (j.w > 0) { j.w -= dt; w.spd = 0; return slow || j.t < 22 + w.i * 2; }
    if (!j.p) { for (let i = 0; i < 12 && !j.p; i++) { const a = rnd() * 6.28, r = 2 + rnd() * 4.5, x = h.c[0] + Math.sin(a) * r, z = h.c[1] + Math.cos(a) * r; if (S.region(x, z) === S.region(...h.c) && Lay.dist(x, z, S.s.pads) < -.8 && !S.cols().some(c => D(x, z, c[0], c[1]) < c[2] + .5)) j.p = [x, z]; } if (!j.p) { j.w = 1; return true; } j.g = 0; }
    j.g += dt; if (S.go(w, j.p[0], j.p[1], dt, .3) || j.g > 7) { j.p = null; j.w = .8 + rnd() * 1.6; } return true;
  };
  /* crew.js 的工作：這裡只改掉會跨區的幾種，其他照原本的（回傳 undefined） */
  const run = (S, w, dt) => {
    const j = w.job, K = S.s.stock, C = S.s.crew, G = geom(S), mf = G.f['meat' + (MAP.gi || 0)], c = CR.of(S), go = (p, sp = 1) => S.go(w, p[0], p[1], dt, sp);
    if (j.z !== undefined) { w.t += dt; w.n = 0; j.c = (j.c || 0) + dt; if (j.c > 1) { j.c = 0; if (work(S, w, 1)) return false; const n = pick(S, w); if (n && n.k !== 'rest' && n.k !== 'sweep') { w.job = n; w.t = 0; w.n = 0; return true; } } return chill(S, w, dt); }
    if (j.k === 'ice') { // 入口的人自己在旁邊鋸冰磚
      w.t += dt; const o = CR.place(S), a = w.i * 1.25 - 1.2, p = [o.pile[0] + Math.sin(a) * 1.1, o.pile[1] + Math.cos(a) * 1]; if (!go(p)) { w.t = 0; return true; } face(S, w, o.pile, dt); j.on = 1; if (w.t > .75) { w.t = 0; w.act = .3; S.ev('mine', w); j.c2 = (j.c2 || 0) + 1; if (j.c2 % 2 === 0) c.ice++; if (j.c2 >= 6 || c.ice >= CR.T.ice) return false; } return true; }
    if (j.k === 'zsh' || j.k === 'zsoup' || j.k === 'zam') { // 送刀工把東西放到雪橇站，讓雪橇帶去前線
      if (!mf) return false; w.t += dt; const b = fl(S, mf.id).back, o = CR.place(S), max = j.k === 'zsh' ? 6 : j.k === 'zam' ? 3 : 4;
      if (j.ph === 0) { const p = j.k === 'zsoup' ? o.pot : j.k === 'zam' ? [MAP.rack[0] - 1.1, MAP.rack[1]] : G.f.blade ? near(G.f.blade.b, w) : [o.grind[0] - .1, o.grind[1] - .8]; if (!go(p)) { w.t = 0; return true; } face(S, w, j.k === 'zsoup' ? MAP.fire : j.k === 'zam' ? MAP.rack : G.f.blade ? G.f.blade.b : o.grind, dt); if (w.t > .16) { w.t = 0; const q = G.f.blade && fl(S, 'blade'); let ok = w.n < max; if (ok && j.k === 'zsh') { if (q) { if (q.sh > 0) q.sh--; else ok = false; } else if (C.sh > 0) C.sh--; else ok = false; } if (ok && j.k === 'zam') { if (K.blade > 0) K.blade--; else ok = false; } if (ok) w.n++; else if (w.n) j.ph = 1; else return false; } return true; }
      if (!go(near(mf.b, w))) { w.t = 0; return true; } face(S, w, mf.b, dt); if (w.t > .12) { w.t = 0; if (w.n > 0) { w.n--; w.act = .2; if (j.k === 'zsh') b.sh++; else if (j.k === 'zsoup') b.soup++; else b.am += CR.T.ammo.per; } else return false; } return true; }
  };
  const near = (p, w, r = 1.15) => { const a = (w.i || 0) * 1.3 + 2.4; return [p[0] + Math.sin(a) * r, p[1] + Math.cos(a) * r]; };

  /* 五種原本要跑很遠的工人：從交貨點搬到要用的地方 */
  const zstep = (S, w, dt) => {
    const r = w.role, f = flowOf(S, r), q = fl(S, f.id), K = S.s.stock, M = MAP; w.act = Math.max(0, w.act - dt); w.t += dt;
    if (r === 'hauler') return haul(S, w, dt, f, q);
    if (!w.zs) { // 去交貨點拿
      if (!w.zq && !work(S, w)) { const j = pick(S, w); if (j) { w.job = j; w.t = 0; w.n = 0; return; } }
      if (!S.go(w, ...near(f.b, w), dt)) { w.t = 0; return; } face(S, w, f.b, dt); if (w.t < .35) return; w.t = 0; if (!work(S, w)) return;
      const R0 = rate(S, r) * T.amt[r] * (S.frenzy > 0 ? 1.3 : 1), e = Math.min(w.zt === undefined ? 8 : S.time - w.zt, 14), x = Math.min(q.n, R0 * e + (w.zr || 0)); w.zq = Math.floor(x); w.zr = Math.min(.99, x - w.zq); if (!w.zq) { w.zr = Math.max(w.zr, 0); w.t = -.4; return; }
      w.zt = S.time; q.n -= w.zq; w.n = Math.min(r === 'porter' ? 6 : 9, w.zq); w.zm = w.n; w.zs = 1; w.act = .15; return;
    }
    let p, a, k = 'raw'; if (r === 'runner') { p = [M.grillIn[0] - w.i * .3, M.grillIn[1] + w.i * .5]; a = [M.grill[0] - .5, 1.1, M.grill[1] + .3]; } else if (r === 'stoker') { p = [M.fuelIn[0] - .6, M.fuelIn[1] + .1]; a = [M.furnace[0] - .6, 1, M.furnace[1] - .8]; k = 'fuel'; } else if (r === 'courier') { p = [M.tblIn[0] - .3 - w.i * .6, M.tblIn[1]]; a = [M.table[0], 1.1, M.table[1]]; k = 'tbl'; }
    else { const Q = S.s.shop; if (w.tg === null || !(w.tg >= 0) || !Q[w.tg].o) { let b = 1e9; w.tg = -1; for (let i = 0; i < 6; i++) if (Q[i].o) { let e = Q[i].st; for (const v of S.workers) if (v.role === 'porter' && v !== w && v.zs && v.tg === i) e += 10; if (e < b) { b = e; w.tg = i; } } if (w.tg < 0) { q.n += w.zq; w.zq = w.n = 0; w.zs = 0; return; } } const d = SHOPS[w.tg]; p = [d.x - 1.1, d.z - 1.3]; a = [d.x - .5, 1.1, d.z]; }
    if (!S.go(w, ...p, dt)) { w.t = 0; return; } S.face(w, a[0], a[2], dt); if (w.t < .07) return; w.t = 0; const u = Math.ceil(w.zq / Math.max(1, w.n)); w.n--; w.zq -= u; S.fly(KIND[f.kind], [w.x, 1, w.z], a, { d: .22 });
    if (r === 'porter') { const h = S.s.shop[w.tg], g = Math.min(u, 60 - h.st); h.st += g; const more = u - g; if (more > 0) { w.zq += more; w.n++; w.hop = (w.hop || 0) + 1; w.tg = null; if (w.hop > 3) { q.n += w.zq; w.zq = w.n = 0; } } } else K[k] += u;
    if (w.zq <= 0 || w.n <= 0) { w.zq = w.n = 0; w.zs = 0; w.hop = 0; w.tg = null; }
  };
  /* 搬肉工：一直待在自己的入口，撿滿就放到交貨點 */
  const haul = (S, w, dt, f, q) => {
    const cap = Math.round((5 + S.st.wcap) * (S.over ? S.over() : 1) * T.amt.hauler), ov = S.over ? S.over() : 1; w.cap = cap;
    if (!w.zs) {
      if (w.tg && (w.tg.dead || w.tg.fly)) w.tg = null;
      if (!w.tg) { let b = null, bd = 1e9; for (const it of S.items) if (it.rest && !it.fly && !it.dead && !it.claim) { const d = D(w.x, w.z, it.x, it.z) + rnd() * .8; if (d < bd) { bd = d; b = it; } } if (b) { b.claim = w; w.tg = b; } }
      if (w.tg) { const g = w.tg; if (D(w.x, w.z, g.x, g.z) < .55 || S.go(w, g.x, g.z, dt, 1.1)) { for (const it of S.items) if (it.rest && !it.fly && !it.dead && w.val.length < cap && D(w.x, w.z, it.x, it.z) < .8 * ov) { it.dead = true; if (it.old) S.gainM(-it.val); if (it.claim && it.claim !== w) it.claim.tg = null; if (D(w.x, w.z, it.x, it.z) > .9) S.fly('meat', [it.x, .2, it.z], [w.x, 1.1, w.z], { d: .25 }); w.val.push(it.val); w.act = .15; } w.tg = null; if (w.val.length >= cap) w.zs = 1; } }
      else if (w.val.length) w.zs = 1; else { const j = pick(S, w); if (j) { w.job = j; w.t = 0; } else S.face(w, ...MAP.beast, dt); }
    } else if (S.go(w, ...near(f.a, w), dt)) { face(S, w, f.a, dt); if (w.t > .2) { let v = 0; for (const x of w.val) v += x; q.v += v; q.n += w.val.length; show(S, 'meat', [w.x, w.z, 1], [...f.a, .5], w.val.length); w.val = []; w.zs = 0; w.t = 0; } } else w.t = 0;
    w.n = w.val.length;
  };

  /* ================= 每個入口自己的人 ================= 換入口時，舊入口的人留下來，新入口的人接手 */
  const swap = (S) => {
    const z = st(S), gi = MAP.gi || 0, G = geom(S), H = S.workers.filter(w => w.role === 'hauler'); if (!H.length || !G.f['meat' + gi]) return;
    if (z.gi !== gi) { const first = z.gi === undefined, old = z.gi; z.gi = gi; const N = z.gh[gi]; if (!first && G.f['meat' + old]) { z.gh[old] = H.map(w => { const q = fl(S, 'meat' + old); for (const v of w.val) { q.v += v; q.n++; } return ghost(S, old, w.i, w); }); }
      H.forEach((w, i) => { const h = G.h['gate' + gi], o = N && N[i], p = o || (h && h.s.length ? { x: h.s[i % h.s.length][0], z: h.s[i % h.s.length][1], rot: 0 } : { x: MAP.muster[0], z: MAP.muster[1], rot: 0 }); if (first && Lay.inF(w)) return; w.x = p.x; w.z = p.z; w.rot = p.rot || 0; w.way = null; w.job = null; w.val = []; w.n = 0; w.zs = 0; if (w.tg) { w.tg.claim = null; w.tg = null; } }); delete z.gh[gi]; }
    for (const id in G.f) { const f = G.f[id]; if (f.gate === undefined || f.gate === gi) continue; const L = z.gh[f.gate] || (z.gh[f.gate] = []), h = G.h['gate' + f.gate]; while (h && L.length < Math.min(H.length, 6)) { const i = L.length, p = h.s[i % Math.max(1, h.s.length)] || h.c; L.push(ghost(S, f.gate, i, { x: p[0], z: p[1], rot: 0 })); } }
  };
  const ghost = (S, g, i, w) => ({ role: 'hauler', i, gi: g, x: w.x, z: w.z, rot: w.rot || 0, walk: 0, n: 0, val: [], t: 0, st: 0, act: 0, spd: 0, born: 0, job: null });
  const stepGhost = (S, dt) => { const z = st(S); for (const g in z.gh) { const L = z.gh[g]; for (const w of L) { if (!w.job) w.job = idle(S, w, L); if (!chill(S, w, dt, 1) || w.job.k === 'sweep' && w.job.t > 30) w.job = null; else if (w.job.k === 'rest' && rnd() < dt / 45) w.job = null; } } };
  const step = (S, dt) => { if (!on(S)) return; st(S).t += dt; stepFlows(S, dt); swap(S); stepGhost(S, dt); };

  /* 調人：從最閒的那一區借一位 */
  const MV = 2, base0 = (S, r) => S._rc ? S._rc(r) : S.roleCount(r);
  const busy = (S, r) => { const b = CR.of(S).busy[r]; return b === undefined ? 1 : b; };
  const zones = S => Object.keys(ZONE).filter(k => ZONE[k].roles.some(r => S.roleCount(r) > 0)).map(k => { const Z = ZONE[k], L = Z.roles.filter(r => S.roleCount(r) > 0); let n = 0, b = 0; for (const r of L) { const c = S.roleCount(r); n += c; b += busy(S, r) * c; } return { id: k, ...Z, L, n, busy: b / Math.max(1, n) }; });
  const donor = (S, to) => { let b = null, bs = .8; for (const z of zones(S)) if (z.id !== to) for (const r of z.L) { const c = S.roleCount(r), m = (S.s.crew.mv || {})[r] || 0; if (c > 1 && m > -MV && r !== 'stoker' && busy(S, r) < bs) { bs = busy(S, r); b = r; } } return b; };
  const lend = (S, to) => { const r = ZONE[to].main, mv = S.s.crew.mv || (S.s.crew.mv = {}); if (!(S.roleCount(r) > 0) || (mv[r] || 0) >= MV) return false; const d = donor(S, to); if (!d) return false; mv[d] = (mv[d] || 0) - 1; mv[r] = (mv[r] || 0) + 1; S.syncWorkers(); return [d, r]; };
  const reset = S => { S.s.crew.mv = {}; S.syncWorkers(); };
  const block = S => { const G = geom(S), o = []; for (const id in G.f) for (const p of [G.f[id].a, G.f[id].b]) o.push([p[0], p[1], 1]); for (const k in G.h) if (k !== 'camp') o.push([G.h[k].c[0], G.h[k].c[1], 1.7]); return o; };
  return { T, ZONE, OF, NM, geom, pos, rate, fl, st, cable, on, pick, run, block, work, zstep, chill, step, zones, donor, lend, reset, busy, flowOf, want, take, zoneOf, show };
})();

/* ================= 接到規則上 ================= */
if (ZN) {
  CR.zone = ZN; const P = Sim.prototype, wrap = CR.wrap, Z5 = { hauler: 1, runner: 1, stoker: 1, porter: 1, courier: 1 }, LAZY = { waiter: 1, cashier: 1, jack: 1 };
  wrap(P, 'load', function (o, s) { this.zn = null; this._znK = null; o.call(this, s); this.s.crew.mv = this.s.crew.mv || {}; this.syncWorkers(); });
  wrap(P, 'roleCount', function (o, r) { const n = o.call(this, r), m = n && this.s.crew && this.s.crew.mv && this.s.crew.mv[r] || 0; return n ? Math.max(1, n + m) : n; });
  wrap(P, 'syncWorkers', function (o) { this.workers = this.workers.filter(w => { if (w.i < this.roleCount(w.role)) return true; if (w.tg && w.tg.claim) w.tg.claim = null; if (w.tg && w.tg.by === w) w.tg.by = null; if (w.role === 'cashier' && w.val[0]) this.gainC(w.val[0]); if (w.role === 'hauler') for (const v of w.val) this.s.meat += v; return false; }); const old = new Set(this.workers); o.call(this); const G = this.s.crew && Lay.now ? ZN.geom(this) : null; if (G) for (const w of this.workers) if (!old.has(w)) { const h = G.h[ZN.zoneOf(this, w)]; if (h && h.s.length) { const p = h.s[w.i % h.s.length]; w.x = p[0]; w.z = p[1]; } } });
  wrap(P, 'stepWorker', function (o, w, dt) {
    const r = w.role; if (!ZN.on(this) || !Z5[r] && !LAZY[r]) return o.call(this, w, dt); const f = Z5[r] ? ZN.flowOf(this, r) : null; if (Z5[r] && !f) return o.call(this, w, dt); // 刀架和刀桌在同一區：送刀工照原本的走
    { const B = CR.of(this).busy, v = w.job && w.job.z !== undefined ? 0 : 1, k = dt / 40 / Math.max(1, this.roleCount(r)); B[r] = (B[r] === undefined ? 1 : B[r]) + (v - (B[r] === undefined ? 1 : B[r])) * k; }
    if (w.job) { w.act = Math.max(0, w.act - dt); if (CR.run(this, w, dt)) return; w.job = null; w.n = 0; w.t = 0; w.st = 0; return; }
    if (f) return ZN.zstep(this, w, dt); if (!w.n && !w.val.length && !ZN.work(this, w)) { w.think = (w.think || 0) + dt; if (w.think > 1.5) { w.think = 0; const j = ZN.pick(this, w); if (j) { w.job = j; w.tg = null; return; } } } else w.think = 0; return o.call(this, w, dt);
  });
  wrap(P, 'stepArmy', function (o, dt) { o.call(this, dt); ZN.step(this, dt); });
  /* 路上的貨也算你的：存檔時先入庫 */
  wrap(P, 'save', function (o) { const s = o.call(this), z = this.zn; if (!z) return s; let box = 0; const cab = this.F && this.F.cab || {};
    for (const id in z.fl) { const q = z.fl[id], k = id.replace(/\d/g, ''); let n = q.n + (k === 'raw' && cab.market && cab.market.z || k === 'crate' && cab.street && cab.street.z || 0), v = q.v; for (const c of q.car) { n += c.n; v += c.v; }
      if (k === 'meat') s.meat += v; else if (k === 'raw') s.stock.raw += n; else if (k === 'log') s.stock.fuel += n; else if (k === 'blade') s.stock.blade += n; else if (k === 'crate') box += n; }
    for (const w of this.workers) if (w.role === 'hauler') for (const x of w.val) s.meat += x;
    /* 路上的貨箱先擺到最缺貨的店 */ for (; box >= 1; box--) { let m = null; for (const q of s.shop) if (q.o && q.st < 60 && (!m || q.st < m.st)) m = q; if (!m) break; m.st++; }
    if (s.em) s.em[1] = Number((s.meat || 0).toPrecision(6)); /* 路上的肉也算進「已經換算過」的那一份 */ return s; });
  /* 交貨點擋一下路，才不會走進去 */
  wrap(P, 'cols', function (o) { const b = o.call(this); if (!ZN.on(this) || this._znB) return b; if (this._znC === b && this._znCK === this._znK && this._znD2) return this._znD2; this._znB = 1; try { const G = ZN.geom(this); this._znC = b; this._znCK = this._znK; const L = b.slice(); for (const id in G.f) for (const [p, e] of [[G.f[id].a, 0], [G.f[id].b, 1]]) if (!(G.f[id].fac && !e)) L.push(e || G.f[id].kind === 'meat' ? [p[0], p[1], .62] : [p[0] - .72, p[1] - .52, .16]); return this._znD2 = L; } finally { this._znB = 0; } });
  /* 原本的纜車：市集和商店街那兩條，除了原本順便帶的，也載工人要用的貨 */
  if (typeof FAC !== 'undefined' && FAC.by.cart) { const o = FAC.by.cart.drop; FAC.by.cart.drop = function (S, q, h, out, c, n) { const id = { market: 'raw', street: 'crate' }[q.a], f = id && ZN.on(S) ? ZN.geom(S).f[id] : null; if (f && f.fac) { const z = ZN.fl(S, id); if (out) { if (c.z) { z.n += c.z; ZN.show(S, id === 'raw' ? 'meat' : 'crate', [q.p.x, q.p.z, 3], [...f.b, .5], c.z, .6); c.z = 0; } } } o.call(this, S, q, h, out, c, n); if (f && f.fac && !out) { const z = ZN.fl(S, id); c.z = (c.z || 0) + ZN.take(S, f, ZN.want(S, f, z)); if (c.z) { c.n = Math.max(c.n, 0); ZN.show(S, id === 'raw' ? 'meat' : 'crate', [h.p.x, h.p.z + 1.2, .6], [h.p.x, h.p.z, 3], c.z, .4); } } }; }
}

/* ================= 畫面 ================= */
if (ZN && typeof View !== 'undefined') {
  const wrap = CR.wrap, V = View.prototype, T = ZN.T, FC_ = typeof facM !== 'undefined';
  const HAT = { porter: 'hatPort', cashier: 'hatCash', jack: 'hatJack', stoker: 'hatStok', miner: 'hatMine', smith: 'hatSmith', courier: 'hatCour', hauler: 'hatHaul', runner: 'zwCap', waiter: 'hatCook' }, KIND = { porter: 'crate', cashier: 'bundle', jack: 'log', stoker: 'log', miner: 'ore', smith: 'ingot', courier: 'blade', hauler: 'meat', runner: 'meat', waiter: 'dish' }, STEP = { meat: .12, log: .24, crate: .25, bundle: .15 };
  const build = (M, G) => {
    if (M.zwVest) return; const C = hex, W = [1, 1, 1], mk = (k, f, o) => { const g = new Geo(); f(g); M[k] = G.mesh(g.face(), o); };
    const wood = C(0xb0764a), woodD = C(0x8a5636), woodL = C(0xd29a63), gold = C(0xffc94d), cream = C(0xfff6e6), red = C(0xe2574c), dark = C(0x2a2740), iron = C(0x5d6480), snow = C(0xfafcff), fur = C(0xb98a5e), furD = C(0x8f6440), furL = C(0xf0dcc0), teal = C(0x3fb6a8);
    const rad = y => Math.sqrt(Math.max(.02, 1 - Math.pow((y - .47) / .47, 2)));
    /* 背心：前面開襟，顏色由哪一區決定 */
    mk('zwVest', g => { g.grid(20, 6, (u, v) => { const a = .62 + u * (6.2832 - 1.24), y = .78 - v * .6, r = rad(y), x = Math.sin(a), z = Math.cos(a); return [x * (r * .4 + .035), y, z * (r * .385 + .035), x, .15, z]; }, (u, v) => v > .84 ? [.72, .72, .74] : W); for (const s of [-1, 1]) g.at(s * .385, .7, 0, q => q.ball(.1, .1, .15, W, 8)); }, { cast: false });
    /* 毛領、滾邊、背後的圓徽章：不染色 */
    mk('zwTrim', g => { g.at(0, .79, -.01, q => q.torus(.275, .075, cream, 16, 7)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = .7 - i * .11, r = rad(y), a = .6 * s; g.at(Math.sin(a) * (r * .4 + .045), y, Math.cos(a) * (r * .385 + .045), q => q.ball(.04, .06, .04, cream, 6)); } g.at(0, .5, -.425, q => q.tf(k => k.rx(1.5708), z => z.cyl(.12, .12, .04, cream, 14, .01))); g.at(.13, .52, .4, q => q.ball(.035, .035, .03, gold, 6)); }, { cast: false });
    mk('zwCap', g => { g.at(0, 1.13, 0, q => q.torus(.28, .05, cream, 16, 6)); g.at(0, 1.19, 0, q => q.lathe([[0, .14], [.2, .12], [.3, 0], [.27, -.07]], [C(0xffb43c), C(0xffb43c), cream], 14)); g.at(0, 1.34, 0, q => q.ball(.06, .06, .06, red, 7)); g.at(0, .42, .33, q => q.box(.4, .42, .08, cream, .04)); g.at(0, .47, .375, q => q.box(.2, .12, .03, C(0xffb43c), .01)); });
    /* 掃把 */
    mk('zwBroom', g0 => g0.tf(k => k.rx(1.5708), g => { g.at(0, -.3, 0, q => q.cyl(.03, .035, 1.25, woodL, 7)); g.at(0, .95, 0, q => q.cyl(.07, .07, .1, red, 8)); g.at(0, 1.02, 0, q => q.lathe([[0, .42], [.2, .42], [.16, .3], [.06, .02]], [C(0xc99a3c), C(0xd9ae4c), C(0xe8c46a)], 9)); }));
    /* 交貨點：木棧板、兩根短柱、招牌 */
    mk('zwDock', g => { g.at(0, .06, 0, q => q.box(1.5, .06, 1.15, woodD, .02)); for (let i = 0; i < 5; i++) g.at(-.6 + i * .3, .12, 0, q => q.box(.26, .07, 1.22, i % 2 ? wood : woodL, .02)); g.at(-.72, 0, -.52, q => q.cyl(.05, .06, 1.5, woodD, 7)); g.at(-.72, 1.5, -.52, q => q.ball(.09, .06, .09, snow, 8)); for (const p of [[.66, -.48], [.66, .48], [-.66, .48]]) g.at(p[0], .1, p[1], q => { q.cyl(.05, .06, .26, wood, 7); q.at(0, .28, 0, z => z.ball(.07, .045, .07, snow, 7)); }); }, { cast: false });
    mk('zwPost', g => { g.cyl(.05, .06, 1.5, woodD, 7); g.at(0, 1.5, 0, q => q.ball(.09, .06, .09, snow, 8)); g.at(0, .06, 0, q => q.ball(.2, .1, .2, snow, 8)); });
    mk('zwSign', g => { g.at(-.72, 1.24, -.45, q => { q.box(.62, .5, .07, W, .06, 1); q.at(0, 0, .035, z => z.box(.48, .37, .03, [1.6, 1.6, 1.6], .04, 1)); }); });
    /* 影子用低面數的替身：主畫面仍是原本的精緻模型，影子在陰影圖解析度下看不出差別 */
    /* 雪橇：彎滑軌、貨箱、鈴鐺 */
    mk('zwSled', g => { for (const s of [-1, 1]) { g.tube([[s * .4, .1, -.95, .04], [s * .4, .06, 0, .045], [s * .4, .08, .8, .045], [s * .4, .26, 1.12, .04], [s * .4, .48, 1.08, .035]], red, 7); for (const z of [-.6, .1, .7]) g.at(s * .4, .05, z, q => q.cyl(.035, .035, .24, woodD, 6)); } for (let i = 0; i < 5; i++) g.at(-.36 + i * .18, .31, -.05, q => q.box(.17, .05, 1.75, i % 2 ? wood : woodL, .02)); for (const s of [-1, 1]) g.at(s * .47, .46, -.1, q => q.box(.05, .24, 1.6, C(0x3f9a78), .02)); g.at(0, .5, -.92, q => q.box(.98, .34, .06, C(0x3f9a78), .03)); g.at(0, .42, .73, q => q.box(.98, .18, .06, C(0x3f9a78), .03)); for (const s of [-1, 1]) g.at(s * .5, .6, .74, q => q.ball(.06, .06, .06, gold, 7)); });
    { const g = new Geo(); g.at(0, .34, -.08, q => q.box(.98, .5, 1.8, red, .02, 1)); M.zwSled.shMesh = G.mesh(g, { cast: false }); }
    /* 馴鹿：圓身體、短腳、鹿角、紅圍巾 */
    mk('zwDeer', g => { g.at(0, .72, -.05, q => q.ball(.3, .3, .5, fur, 14)); g.at(0, .62, -.02, q => q.ball(.24, .22, .42, furL, 12)); g.at(0, .98, .4, q => q.tf(k => k.rx(.5), z => z.cyl(.15, .2, .36, fur, 9))); g.at(0, 1.32, .52, q => q.ball(.23, .22, .24, fur, 12)); g.at(0, 1.25, .72, q => q.ball(.16, .13, .17, furL, 10)); g.at(0, 1.3, .88, q => q.ball(.06, .05, .05, red, 8)); for (const s of [-1, 1]) { g.at(s * .15, 1.39, .7, q => q.ball(.045, .055, .03, dark, 7)); g.at(s * .25, 1.42, .42, q => q.ball(.12, .06, .05, furD, 7)); g.tube([[s * .1, 1.5, .46, .035], [s * .22, 1.78, .4, .032], [s * .38, 1.96, .42, .02]], furD, 6); g.tube([[s * .19, 1.7, .42, .028], [s * .14, 1.92, .5, .016]], furD, 5); g.tube([[s * .27, 1.84, .4, .024], [s * .24, 2.04, .34, .014]], furD, 5); } g.at(0, 1.02, .36, q => q.torus(.2, .06, red, 12, 6)); g.at(0, .9, .56, q => q.ball(.07, .07, .06, gold, 8)); g.at(0, .86, -.54, q => q.ball(.09, .1, .09, furL, 7)); g.at(0, .76, .02, q => q.torus(.31, .03, red, 14, 5)); });
    { const g = new Geo(); g.at(0, .74, -.02, q => q.ball(.32, .32, .52, fur, 6)); g.at(0, 1.05, .42, q => q.cyl(.14, .18, .34, fur, 5)); g.at(0, 1.34, .54, q => q.ball(.22, .22, .26, fur, 6)); M.zwDeer.shMesh = G.mesh(g, { cast: false }); }
    mk('zwLeg', g => { g.at(0, -.44, 0, q => q.cyl(.075, .06, .46, fur, 7)); g.at(0, -.47, .01, q => q.cyl(.065, .075, .1, dark, 7)); }, { cast: false });
    mk('zwRope', g => { for (const s of [-1, 1]) g.tube([[s * .3, .78, 0, .015], [s * .36, .5, -1.0, .015]], C(0x6b4a35), 5); }, { cast: false });
  };
  const paint = { hauler: 'gate', courier: 'camp', miner: 'forge', smith: 'forge', stoker: 'forge', jack: 'forest', runner: 'market', waiter: 'market', porter: 'street', cashier: 'street' };
  /* 每次畫工人時多穿一件背心 */
  wrap(V, 'peng', function (o, x, y, z, rot, q) {
    o.call(this, x, y, z, rot, q); const v = q.vest || this._vest; if (!v) return; const X = this.x, G = this.g, M = this.M, s = q.s || 1, w = (q.walk || 0) * 5.2, mv = q.mv || 0, sq = 1 + (q.sq || 0), wa = Math.sin(w) * .13 * mv, bob = Math.abs(Math.cos(w)) * .07 * mv, br = Math.sin(this.t * 2.4 + (q.ph || 0)) * .012;
    X.reset().move(x, y + bob, z).ry(rot); X.scale(s / Math.sqrt(sq), s * sq * (1 + br), s / Math.sqrt(sq)).rz(wa); if (q.lean) X.rx(q.lean); G.draw(M.zwVest, X, ...v); G.draw(M.zwTrim, X);
  });
  /* 一般在工作的工人（跟原本的畫法一樣，多了背心） */
  V.zMan = function (q, t) {
    const S = this.sim, X = this.x, G = this.g, M = this.M, bn = clamp((S.time - q.born) * 2.2, 0, 1), sc = .92 * (bn < 1 ? 1 + Math.sin(bn * 9) * .2 * (1 - bn) : 1) * Math.min(1, bn * 3 + .05), back = q.role === 'hauler', carry = q.n > 0 && !back, sw = q.act > 0 ? q.act / .3 : 0, st = q.zs === undefined ? q.st : 1, tool = q.spd ? null : q.role === 'jack' && st === 0 ? 'axe' : q.role === 'miner' && st === 0 ? 'pick' : q.role === 'smith' && st === 0 ? 'hammer' : null;
    this.peng(q.x, 0, q.z, q.rot, { s: sc, tint: PG[(q.i + q.role.length) % 6], hat: HAT[q.role], vest: ZN.ZONE[paint[q.role]].col, walk: q.walk, mv: q.spd ? 1 : 0, ph: q.i * 2 + q.role.length, ar: tool ? this.swingArm(sw) : carry ? [-1.25, -.15] : null, al: carry ? [-1.25, -.15] : null, held: tool, hs: 1.25 }); if (!q.n) return;
    const vn = q.n > 9 ? Math.round(9 + Math.sqrt(q.n - 9) * 1.2) : q.n, sn = Math.sin(q.rot), cs = Math.cos(q.rot), k = KIND[q.role]; if (back) for (let i = 0; i < Math.min(vn, 12); i++) { X.reset().move(q.x - sn * .42, .75 + i * .115, q.z - cs * .42).ry(i * .7).scale(.85); G.draw(M.slice, X); } else this.held(k, k === 'crate' ? Math.min(vn, 5) : vn, q.x + sn * .5, .62, q.z + cs * .5, q.rot, STEP[k] || .16);
  };
  wrap(V, 'crewJob', function (o, w, t) {
    this._vest = ZN.ZONE[paint[w.role]].col; const j = w.job; try {
      if (j.k === 'sweep') { const a = Math.sin(t * 4.2 + w.i), mv = w.spd ? 1 : 0; this.peng(w.x, 0, w.z, w.rot + a * .22, { s: .92, tint: PG[(w.i + w.role.length) % 6], hat: HAT[w.role], walk: w.walk, mv, ph: w.i * 2, held: 'zwBroom', hs: .95, ar: [-.75 + a * .2, -.35 + a * .3], al: [-.95 - a * .2, -.45], lean: .12 }); if (Math.abs(a) > .9 && rand() < .5 * this.frK) this.part({ x: w.x + Math.sin(w.rot + a * .5) * .8, y: .12, z: w.z + Math.cos(w.rot + a * .5) * .8, vx: Math.sin(w.rot + a) * 1.2, vy: .7, vz: Math.cos(w.rot + a) * 1.2, k: 10, s: .26, c: [.97, .98, 1], a: .7, life: .45, grow: 1 }); return; }
      if (j.k === 'rest' && j.on && j.m === 4) { const h = ZN.geom(this.sim).h[j.z], s = h ? h.s[(j.s + 1) % h.s.length] : null, r = s && w.i % 2 ? Math.atan2(s[0] - w.x, s[1] - w.z) : w.rot, k = Math.max(0, Math.sin(t * 1.3 + w.i * 2.1)); this.peng(w.x, k > .8 ? Math.abs(Math.sin(t * 9)) * .1 : 0, w.z, r, { s: .92, tint: PG[(w.i + w.role.length) % 6], hat: HAT[w.role], ph: w.i, ar: [-.5 - k * 1.3, .3 + Math.sin(t * 6 + w.i) * .25 * k], al: [-.3, .2] }); return; }
      if (w.role === 'jack' || !['smith', 'courier', 'miner', 'stoker', 'hauler'].includes(w.role)) { const r = w.role; this._hat = HAT[r]; } o.call(this, w, t);
    } finally { this._vest = null; this._hat = null; }
  });
  const rand = Math.random;
  wrap(V, 'peng', function (o, x, y, z, rot, q) { return o.call(this, x, y, z, rot, this._hat && !q.hat ? { ...q, hat: this._hat } : q); });
  /* 全部工人都由這裡畫：先把沒有新工作的藏起來 */
  wrap(V, 'render', function (o, w, h) { if (!ZN.on(this.sim)) return o.call(this, w, h); const S = this.sim, W = S.workers; build(this.M, this.g); this.zIn = W; S.workers = W.filter(q => q.job); try { o.call(this, w, h); } finally { S.workers = W; this.zIn = null; } });
  wrap(V, 'drawPets', function (o, s, t, ...a) { const W = this.zIn; if (W) { const vis = (x, z, m = 3) => Math.abs(x - this.cam.x) < this.hw * 1.35 + m && z > this.cam.z - 29 && z < this.cam.z + 14; for (const w of W) if (!w.job && vis(w.x, w.z)) this.zMan(w, t); const z = ZN.st(this.sim); for (const g in z.gh) for (const w of z.gh[g]) if (w.job && vis(w.x, w.z)) this.crewJob(w, t); this.zSet(t, vis); } return o.call(this, s, t, ...a); });

  const COL = { meat: [.95, .38, .32], raw: [.98, .62, .3], crate: [.62, .42, .9], log: [.3, .66, .4], blade: [.62, .4, .27] }, ITEM = { meat: 'slice', raw: 'slice', crate: 'crate', log: 'log', blade: 'blade' };
  V.zItem = function (k, x, y, z, i, s = 1) { const X = this.x; X.reset().move(x, y, z).ry(i * 1.3).scale(s); if (k === 'blade') { X.rx(1.5708).move(0, -.25, 0); const b = this.bc; this.bc = [.8, .9, 1]; this.blade(X); this.bc = b; } else this.g.draw(this.M[ITEM[k]], X); };
  /* 鋼索：camps.js 會照兩頭地面的高度拉直線（FAC_CAR.pt）。原本每一截是從中間長出來，尾巴少半截、接不到柱子，這裡改成從頭長到尾 */
  if (FC_ && typeof FACM !== 'undefined') FACM.fWire[0] = g => { const K = FK; g.tf(k => k.rx(1.5708), q => q.cyl(.055, .055, 1, K.wl, 6, .001)); /* 一截會被拉長到 4 公尺左右，小旗子先畫扁 */
    [K.red, K.cream, K.teal].forEach((c, i) => { const z = .17 + i / 3, w = .055; for (const e of [1, -1]) { const a = g.v(0, -.04, z - w, e, .2, 0, c), b = g.v(0, -.04, z + w, e, .2, 0, c), d = g.v(0, -.52, z, e, .2, 0, c); if (e > 0) g.i.push(a, b, d); else g.i.push(a, d, b); } }); };
  const line = (A, E, H) => c => { const q = FAC_CAR.pt(A, E, c); q[1] += H - FAC_CAR.H; return q; };
  const wire = (V, A, E, H, vis) => { const at = line(A, E, H), X = V.x, L = Math.hypot(E.x - A.x, E.z - A.z), n = Math.max(4, Math.min(14, Math.round(L / 4))); let o = at(0); for (let i = 1; i <= n; i++) { const p = at(i / n); if (vis((o[0] + p[0]) / 2, (o[2] + p[2]) / 2, 5)) { const dx = p[0] - o[0], dy = p[1] - o[1], dz = p[2] - o[2], l = Math.hypot(dx, dy, dz); X.reset().move(o[0], o[1], o[2]).ry(Math.atan2(dx, dz)).rx(-Math.asin(dy / l)).scale(1, 1, l); V.g.draw(facM(V, 'fWire'), X); } o = p; } return at; };
  const heap = (V, k, n, x, z, y0) => { const m = Math.min(12, Math.ceil(n > 6 ? 6 + Math.sqrt(n - 6) : n)); for (let i = 0; i < m; i++) { const l = Math.floor(i / 4), c = i % 4; V.zItem(k, x + (c % 2 - .5) * .55 + (l % 2) * .08, y0 + l * (k === 'crate' ? .25 : k === 'log' ? .24 : .12) + (k === 'meat' || k === 'raw' ? .06 : 0), z + (c > 1 ? .24 : -.24), k === 'log' ? 0 : i, k === 'log' ? .8 : .95); } };
  V.zSet = function (t, vis) {
    const S = this.sim, X = this.x, G = this.g, M = this.M, B = ZN.geom(S), z = ZN.st(S), done = new Set();
    for (const id in B.f) { const f = B.f[id], q = ZN.fl(S, id), k = f.kind;
      for (const e of [0, 1]) { const p = e ? f.b : f.a, key = p[0].toFixed(1) + p[1].toFixed(1); if (f.fac && !e || done.has(key) || !vis(p[0], p[1], 5)) continue; done.add(key); X.reset().move(p[0], 0, p[1]); if (e || k === 'meat') G.draw(M.zwDock, X); else { X.move(-.72, 0, -.52); G.draw(M.zwPost, X); X.reset().move(p[0], 0, p[1]); } G.draw(M.zwSign, X, ...COL[k]); this.zItem(k, p[0] - .72, k === 'log' ? 1.24 : k === 'blade' ? 1.24 : 1.16, p[1] - .36, 0, k === 'crate' ? .62 : .5);
        const n = k === 'meat' ? (e ? 0 : q.n) : e ? q.n : 0; if (n > 0) heap(this, k, n, p[0], p[1], k === 'crate' ? .17 : .2); if (k === 'blade' && e && q.sh > 0) { const b = this.bc; this.bc = [.7, 1.2, 1.5]; for (let i = 0; i < Math.min(5, q.sh); i++) { X.reset().move(p[0] + .5, .22 + i * .1, p[1]).ry(.4 + i * .2).rx(1.5708).move(0, -.25, 0); this.blade(X); } this.bc = b; }
        if (k === 'meat' && e) { const b = z.fl['meat' + (MAP.gi || 0)]; if (b) { for (let i = 0; i < Math.min(4, b.back.sh); i++) { const c = this.bc; this.bc = [.7, 1.2, 1.5]; X.reset().move(p[0] - .2 + i * .12, .2 + i * .1, p[1]).ry(i * .3).rx(1.5708).move(0, -.25, 0); this.blade(X); this.bc = c; } for (let i = 0; i < Math.min(4, b.back.soup); i++) { X.reset().move(p[0] + .45, .2 + i * .17, p[1] + .2); G.draw(M.bowl, X); } } }
        if (f.air && FC_) { X.reset().move(p[0] + 1.25, 0, p[1] - .55).scale(.92); G.draw(facM(this, 'fCable'), X); X.reset().move(p[0] + 1.25, 4.15, p[1] - .6).rz(t * 2.2); G.draw(facM(this, 'fWheel'), X); } }
      if (f.fac) continue;
      if (f.air && FC_) { // 新拉的貨運纜線：跟原本的纜車同一種柱子、鋼索、傘籃
        const A = { x: f.a[0] + 1.25, z: f.a[1] - .85 }, E = { x: f.b[0] + 1.25, z: f.b[1] - .85 }, at = wire(this, A, E, 4.12, (x, z, m) => Math.abs(x - this.cam.x) < this.hw * 1.5 + m && Math.abs(z - this.cam.z - 2) < 32); q.car.forEach((c, i) => { const p = at(clamp(c.k, .02, .98)); if (!vis(p[0], p[2] - 5, 4) && !vis(p[0], p[2], 4)) return; const sw = Math.sin(t * 2.4 + c.k * 9 + i) * .07 * (c.w > 0 ? 1.8 : 1); X.reset().move(p[0], p[1], p[2]).rz(sw).scale(.92); G.draw(facM(this, 'fGondola'), X); this.zLoad(f, c, (j, y) => X.reset().move(p[0], p[1], p[2]).rz(sw).scale(.92).move((j % 3 - 1) * .24, -1.78 + Math.floor(j / 3) * .2, j % 2 ? .14 : -.14).ry(j * 1.3).scale(k === 'crate' ? .72 : .8)); });
      } else q.car.slice(0, 1).forEach(c => { const p = ZN.pos(f, c.k), mv = !(c.w > 0) && (c.k > 0 && c.k < 1), r = p[2] + (c.d < 0 && (c.k < 1 || !(c.w > .5)) ? Math.PI : 0); if (!vis(p[0], p[1], 4)) return; c.r = c.r === undefined ? r : angLerp(c.r, r, .14); c.wk = (c.wk || 0) + (mv ? this.frK * .016 * T.sled : 0); const sn = Math.sin(c.r), cs = Math.cos(c.r), hop = mv ? Math.abs(Math.sin(c.wk * 2.6)) * .07 : 0;
        X.reset().move(p[0], 0, p[1]).ry(c.r); G.draw(M.zwSled, X); const dx = p[0] + sn * 2.15, dz = p[1] + cs * 2.15; X.reset().move(dx, hop, dz).ry(c.r).rx(mv ? Math.sin(c.wk * 2.6) * .05 : 0); G.draw(M.zwDeer, X); X.reset().move(dx, hop, dz).ry(c.r); G.draw(M.zwRope, X);
        for (let i = 0; i < 4; i++) { const a = mv ? Math.sin(c.wk * 2.6 + (i === 0 || i === 3 ? 0 : 3.14)) * .55 : 0; X.reset().move(dx, hop, dz).ry(c.r).move(i % 2 ? .16 : -.16, .5, i > 1 ? .28 : -.36).rx(a); G.draw(M.zwLeg, X); }
        this.zLoad(f, c, j => X.reset().move(p[0], 0, p[1]).ry(c.r).move((j % 2 - .5) * .48, .4 + Math.floor(j / 6) * (k === 'crate' ? .25 : .2), -.62 + Math.floor((j % 6) / 2) * .5).ry(k === 'log' ? 0 : j * 1.3).scale(k === 'crate' ? .92 : .95)); if (mv && rand() < .5 * this.frK) for (const e of [-1, 1]) this.part({ x: p[0] - sn * .9 + cs * .4 * e, y: .08, z: p[1] - cs * .9 - sn * .4 * e, vx: -sn * .6, vy: .5 + rand() * .5, vz: -cs * .6, k: 10, s: .24, c: [.97, .98, 1], a: .7, life: .4, grow: 1.1 }); });
    }
    /* 每區休息的地方：火盆 */
    for (const k in B.h) { const h = B.h[k]; if (k === 'camp' || !vis(...h.c, 2)) continue; X.reset().move(h.c[0], 0, h.c[1]); G.draw(M.cwBraz, X); for (let i = 0; i < 3; i++) { const a = i * 2.1 + t; X.reset().move(h.c[0] + Math.sin(a) * .1, .12, h.c[1] + Math.cos(a) * .1).ry(t * 2 + i).scale(.62 + Math.sin(t * 9 + i * 2) * .08); if (M.flame) G.draw(M.flame, X, 1, 1, 1, .9); } G.dec(h.c[0], .05, h.c[1], 3.4, 3.4, 0, 0, 1, .62, .25, .3 + Math.sin(t * 7) * .04, 0, .5); }
  };
  V.zLoad = function (f, c, at) { const X = this.x, G = this.g, M = this.M, k = f.kind; let m = c.n > 0 ? Math.min(f.air ? 7 : 11, Math.ceil(c.n > 5 ? 5 + Math.sqrt(c.n - 5) : c.n)) : 0; for (let i = 0; i < m; i++) { at(i); if (k === 'blade') { X.rx(1.5708).move(0, -.25, 0); const b = this.bc; this.bc = [.8, .9, 1]; this.blade(X); this.bc = b; } else G.draw(M[ITEM[k]], X); } const b = c.bk; if (b) for (let i = 0; i < Math.min(6, b.sh + b.soup); i++) { at(i); if (i < b.sh) { X.rx(1.5708).move(0, -.25, 0); const q = this.bc; this.bc = [.7, 1.2, 1.5]; this.blade(X); this.bc = q; } else G.draw(M.bowl, X); } };
}
if (ZN && typeof Game !== 'undefined') CR.wrap(Game.prototype, 'step', function (o, ...a) { const r = o.apply(this, a), S = this.sim, H = this.hud, n = S && S.s.seen; if (n && ZN.on(S) && H && !H.modal && !H.panel && !(H.toasts || []).length) { const f = Object.keys(ZN.geom(S).f); if (f.length && !n.zwA) { n.zwA = 1; H.toast('每一區都有自己的工人，遠的貨交給雪橇送', 'hauler'); } else if (f.length && !n.zwB && ZN.cable(S)) { n.zwB = 1; H.toast('纜車開始載肉、木材和刀，看看天上的籃子', 'f_cart'); } } return r; });

/* ================= 選單：營地 > 工作區 ================= 照 parts/menu/INTERFACE.md 登記 */
if (ZN && CR.JOB) Object.assign(CR.JOB, { ice: '鋸冰磚', brick: '搬冰磚', zsh: '送利刀', zsoup: '端熱湯', zam: '補箭', sweep: '掃雪' });
if (ZN) (globalThis.NAVQ = globalThis.NAVQ || []).push(M => {
  const off = j => !!j && (j.k === 'rest' || j.k === 'sweep'), mood = (S, z) => { let n = 0, f = 0; for (const w of S.workers) if (ZN.OF[w.role] === z.id) { n++; if (off(w.job)) f++; } return !f ? ['每個人都在忙', '#15877a'] : f < n / 2 ? ['大多在忙', '#15877a'] : f < n ? ['有人有空', '#5b5488'] : ['都有空', '#5b5488']; };
  const doing = (S, z) => { const m = {}; for (const w of S.workers) if (ZN.OF[w.role] === z.id) { const j = w.job, k = !j ? { hauler: '撿肉', courier: '發刀', miner: '挖礦', smith: '打刀', stoker: '添柴', jack: '砍樹', runner: '送肉上架', waiter: '上菜', porter: '補貨', cashier: '收錢' }[w.role] : CR.jobName(S, j); m[k] = (m[k] || 0) + 1; } return Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, 3).map(k => k + ' ' + m[k]).join('、'); };
  M.add({ group: 'camp', id: 'zone', name: '分區', icon: 'hauler', ord: 4, req: S => ZN.on(S) && ZN.zones(S).length > 1, say: '哪一區有幾個人，忙不忙',
    draw(H, c, x, y, w, S) {
      const L = ZN.zones(S), mv = S.s.crew.mv || {}, moved = Object.keys(mv).filter(r => mv[r]), G = ZN.geom(S); let n = 0; for (const z of L) n += z.n;
      y = M.head(H, c, x, y, w, '每一區自己的工人', '共 ' + n + ' 位');
      for (const z of L) { const q = mood(S, z), can = (mv[z.main] || 0) < 2 && z.busy > .5 && !!ZN.donor(S, z.id); y = M.row(H, c, x, y, w, { icon: z.icon, t: z.name, lv: z.n + ' 位', d: doing(S, z) || z.say, v: q[0], vcol: q[1], key: z.id, btn: can ? (bx, by) => H.btn(c, bx, by, 96, 38, '調一位來', true, () => { const r = ZN.lend(S, z.id); if (r) { H.toast(ZN.NM[r[0]] + '過來當' + ZN.NM[r[1]] + '了', z.icon); H.act('tap'); } else H.act('no'); }, { size: 14.5, id: 'zm' + z.id, col: '#fff1c9', sh: '#e8d49a', tc: INK }) : undefined }); }
      if (moved.length) y = M.row(H, c, x, y, w, { icon: 'recruit', t: '調過人', d: moved.map(r => ZN.NM[r] + (mv[r] > 0 ? ' +' : ' ') + mv[r]).join('、'), v: '', key: 'back', btn: (bx, by) => H.btn(c, bx, by, 96, 38, '恢復原樣', true, () => { ZN.reset(S); H.act('tap'); }, { size: 14.5, id: 'zmr', col: '#ece4fa', sh: '#cfc3ea', tc: INK }) });
      const air = ZN.cable(S); y = M.head(H, c, x, y, w, '遠的貨誰來送', air ? '纜車' : '雪橇'); const T = { meat: ['meat', '肉', '入口到肉庫；回程帶利刀和熱湯去前線'], raw: ['runner', '生肉', '肉庫到市集'], crate: ['porter', '貨箱', '肉庫到商店街'], log: ['log', '木材', '林場到熔爐'], blade: ['cleaver', '刀', '鐵匠區到村子'] }, seen = {};
      for (const id in G.f) { const f = G.f[id], q = ZN.fl(S, id); if (f.kind === 'meat' && f.gate !== (MAP.gi || 0) || seen[f.kind]) continue; seen[f.kind] = 1; let m = 0; for (const e of q.car) m += e.n; const t = T[f.kind]; y = M.row(H, c, x, y, w, { icon: t[0], t: t[1], d: t[2], v: Math.floor(q.n) > 0 ? '等著搬 ' + fmt(Math.floor(q.n)) : '送得剛好', key: 'fl' + f.kind }); }
      if (!air) y = M.row(H, c, x, y, w, { icon: 'f_cart', t: '蓋了雪地纜車以後', d: '貨會改掛在天上的籃子裡，送得更快', v: '', key: 'cart' }); return y; } });
});
