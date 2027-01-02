/* 砍到天荒地凍 — 手邊那一排（row.js）
   會一直按的東西都出現在大拇指旁邊的同一個地方，一次只出一種，用完自己收起來：
   打倒獸王 → 升階三選一 → 懸賞；平常按「升級」→ 三件事加武器；打王按「補給」；按武器 → 換一把。
   放在 trim.js 後面、main.js 前面。 */
'use strict';
const ROW = (() => {
  const K = {}, GR = '#5b5488', GR2 = '#8a82b3', OKC = '#15877a', PALE = '#ece4fa';
  const st = H => H.rw || (H.rw = { k: null, t0: 0, end: 0, q: [], fly: [], out: null, ty: 0, tap: {} });
  const calmNow = H => !H.modal && !H.panel && !H.quiet && !(H.sim.fs && H.sim.fs.near) && !(H.sim.F && H.sim.F.ride) && !H.sim.atWheel && !(typeof WILD !== 'undefined' && WILD.inside(H.sim));
  const add = (id, o) => { K[id] = o; o.id = id; };
  const open = (H, id, o = {}) => { const q = K[id], u = st(H); if (!q || q.req && !q.req(H)) return false; if (H.sl) H.sl.fan = null; u.k = id; u.t0 = H.t; u.ok = 0; u.end = H.t + (o.life || q.life || 8); u.out = null; u.auto = !!o.auto; u.q = u.q.filter(k => k !== id); if (q.on) q.on(H); if (!o.auto) H.act('tap'); return true; };
  const fold = (H, tap) => { const u = st(H); if (!u.k) return; u.out = { k: u.k, t: H.t }; if (K[u.k].off) K[u.k].off(H); u.k = null; if (tap) H.act('close'); };
  const tog = (H, id) => { if (st(H).k === id) fold(H, 1); else open(H, id); };
  /* 自己跳出來的都先排隊：畫面空了才輪到，一次一種 */
  const ask = (H, id) => { const u = st(H); if (!u.q.includes(id) && u.k !== id) { u.q.push(id); u.q.sort((a, b) => K[a].ord - K[b].ord); } };
  const busy = H => { const u = st(H); return !!u.k || u.q.length > 0; };
  const box = (H, h0 = 88) => { const w = H.w, h = H.h, r = H.safe.r || 0, l = H.safe.l || 0, slim = typeof SLIM !== 'undefined' && SLIM.on(w, h), x1 = w - r - (slim ? 90 : 176), W = Math.min(x1 - 10 - l, slim ? 420 : 460); const nar = w < 700 && h >= 560; return { nar, x: nar ? 10 + l : x1 - W, w: nar ? x1 - 10 - l : W, y: h - H.safe.b - 14 - h0, h: h0, slim }; };
  const ease = k => { const q = 1 - k; return 1 - q * q * q * (1 - 1.6 * k); };
  /* 一張牌：圖、名字、一行說明、下面一顆按鈕 */
  /* 價錢一定要看得清楚：放得下就 14.5；放不下先縮到 12.5，再少寫一位（往上進），最後才把素材的圖收掉 */
  const short = tx => { const m = /^([\d.]+)(\D+)$/.exec(tx); if (!m) return tx; const v = +m[1], n = v < 10 ? Math.ceil(v * 10 - 1e-9) / 10 : Math.ceil(v - 1e-9); return n + m[2]; };
  const price = (H, c, tx, icon, bw) => { const wd = (t, z) => { H.font(c, z, 900); return c.measureText(t).width; }, s = short(tx); for (const [t, i] of [[tx, icon], [s, icon], [s, null]]) { const ro = bw - (i ? 21 : 4); for (let z = 14.5; z >= 12.5; z -= .5) if (wd(t, z) <= ro) return { t, i, z, w: wd(t, z) }; } return { t: s, i: null, z: 12.5, w: Math.min(bw - 2, wd(s, 12.5)) }; };
  const cardAt = (H, c, x, y, w, h, o, pr) => {
    c.fillStyle = 'rgba(53,47,99,.35)'; rr(c, x, y + 3, w, h, 16); c.fill(); c.fillStyle = o.dim ? '#ece6f7' : o.col || '#fff8ec'; c.strokeStyle = o.hot ? SUN : INK; c.lineWidth = o.hot ? 3.5 : 2.5; rr(c, x, y + pr, w, h, 16); c.fill(); c.stroke(); y += pr; const m = x + w / 2, bh = o.b ? 27 : 0;
    if (o.q) { H.T(c, '？', m, y + 23, 32, '#7b5bd6', 'center', 900); } else { const big = o.lv && String(o.lv).length > 3; H.I(c, o.icon, big ? x + 15 : m - (o.lv ? 7 : 0), y + (o.b ? 21 : big ? 31 : 28), big ? 24 : o.b ? 33 : 40); } if (o.lv) { H.T(c, o.lv, x + w - 7, y + 13, 12.5, GR2, 'right', 900); }
    H.fit(c, o.t, m, y + (o.b ? (o.s || h < 100 ? 44 : 51) : 58), 14, INK, 'center', 900, w - 8); let os = o.s; if (os && / /.test(os)) { H.font(c, 12.5, 900); if (c.measureText(os).width > w - 8) os = os.split(' ').pop(); } if (os) H.fit(c, os, m, y + (o.b ? 61 : 75), o.b ? 12.5 : 13, o.sc || OKC, 'center', 900, w - 8);
    if (o.b) { const by = y + h - bh - 5, pd = w < 80 ? 3 : 5, bx = x + pd, bw = w - pd * 2; c.fillStyle = o.bc || (o.ok === false ? '#ded6ef' : TEAL); rr(c, bx, by, bw, bh, 10); c.fill(); if (o.ok === false && o.f > .02) { c.save(); rr(c, bx, by, bw, bh, 10); c.clip(); c.fillStyle = '#ffdf8f'; c.fillRect(bx, by, bw * Math.min(1, o.f), bh); c.restore(); } const q = price(H, c, o.b, o.bi, bw), z = q.i ? 18 : 0, X = m - (q.w + (z ? z + 1 : 0)) / 2; if (z) H.I(c, q.i, X + 8, by + bh / 2, z); H.fit(c, q.t, X + (z ? z + 1 : 0), by + bh / 2 + 1, q.z, o.ok === false ? INK : '#fff', 'left', 900, q.w + 2); }
    if (o.cd > 0) { c.fillStyle = 'rgba(35,30,71,.5)'; rr(c, x, y, w, h, 16); c.fill(); H.T(c, Math.ceil(o.cd), m, y + 26, 24, '#fff', 'center', 900, [INK, 5]); }
    if (o.el) ELEM.badge(H, c, o.el, x + 15, y + 15, 9.5);
    if (o.tag) { H.font(c, 12, 900); const W = c.measureText(o.tag).width + 14; c.fillStyle = o.tc || CORAL; c.strokeStyle = INK; c.lineWidth = 2; rr(c, m - W / 2, y - 11, W, 20, 10); c.fill(); c.stroke(); H.T(c, o.tag, m, y - .5, 12, '#fff', 'center', 900); }
  };
  const draw = (H, c) => {
    const u = st(H), id = u.k || (u.out && H.t - u.out.t < .22 ? u.out.k : null), B = box(H, id && K[id].h); H.rwR = null;
    if (id) {
      const q = K[id], L = q.cards(H), n = L.length, t = H.t - u.t0, gap = B.w < 270 && n > 3 ? 4 : 6, cw = Math.min(118, (B.w - (n - 1) * gap) / n), W = cw * n + gap * (n - 1), x0 = B.nar ? B.x + (B.w - W) / 2 : B.x + B.w - W, o = u.k ? 0 : (H.t - u.out.t) / .22, live = u.k && n && (u.ok || t > .4 && H.t - (H.rwD === undefined ? -9 : H.rwD) > .42 && (u.ok = 1)); if (!n) { if (u.k) fold(H); } else {
        c.save(); if (o) { c.globalAlpha = 1 - o; c.translate(0, o * 34); }
        const hd = q.head ? q.head(H) : null, hy = B.y - 38; if (hd) { const a = ease(Math.min(1, t / .22)), hw = B.nar ? B.w : Math.max(W, 250), hx = B.nar ? B.x : B.x + B.w - hw; c.save(); c.globalAlpha *= Math.min(1, t / .15); c.translate(0, (1 - a) * 16); c.fillStyle = hd.bg || 'rgba(53,47,99,.88)'; rr(c, hx, hy, hw, 30, 15); c.fill(); let rx = hx + hw - 12; const R = q.right && q.right(H); if (R) { H.font(c, 14, 900); const rw = c.measureText(R.t).width; H.T(c, R.t, rx, hy + 15.5, 14, R.col || '#ffe28a', 'right', 900); if (live) H.hit(rx - rw - 14, hy - 8, rw + 30, 44, () => { u.end = H.t + 6; R.fn(); }, { id: 'rwR', soft: 1 }); rx -= rw + 12; } if (hd.i) H.I(c, hd.i, hx + 17, hy + 15, 23); H.fit(c, hd.t, hx + (hd.i ? 32 : 13), hy + 15.5, 15, hd.tc || '#fff', 'left', 900, rx - hx - (hd.i ? 34 : 15)); c.restore(); }
        L.forEach((d, i) => { const k = Math.min(1, Math.max(0, (t - (q.lag || 0) - .05 - i * .07) / .26)); if (k <= 0) return; const z = ease(k), X = x0 + i * (cw + gap), p = u.tap.i === i && u.tap.k === id && H.t - u.tap.t < .25 ? 1 - (H.t - u.tap.t) / .25 : 0, s = .7 + .3 * z + p * .07; c.save(); c.globalAlpha *= Math.min(1, k * 2.5); c.translate(X + cw / 2, B.y + B.h + (1 - z) * 26); c.scale(s, s); c.translate(-X - cw / 2, -B.y - B.h); cardAt(H, c, X, B.y, cw, B.h, d, H.press === 'rw' + i ? 2 : 0); if (H.keys && !B.nar) { c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2; rr(c, X + 5, B.y + 5, 20, 20, 6); c.fill(); c.stroke(); H.T(c, i + 1, X + 15, B.y + 15.5, 13, INK, 'center', 900); } c.restore(); if (live && k >= 1) H.hit(X - 2, B.y - 6, cw + 4, B.h + 16, () => press(H, i), { id: 'rw' + i, soft: 1, ...(d.hold ? { hold: 1 } : {}) }); });
        /* 還會開多久：上緣一條細線，不寫秒數 */ if (u.k && u.auto && t > .4) { const f = clamp((u.end - H.t) / (q.life || 8), 0, 1), lw = W - 28; c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, x0 + 14, B.y + B.h + 5, lw, 4, 2); c.fill(); c.fillStyle = SUN; rr(c, x0 + 14 + lw * (1 - f) / 2, B.y + B.h + 5, Math.max(4, lw * f), 4, 2); c.fill(); }
        c.restore(); H.rwR = [B.x, hy - 4, B.w, B.h + 50]; }
    }
    /* 飛出去的獎：從這一排飛到上面的素材 */ u.fly = u.fly.filter(f => H.t - f.t < f.d); for (const f of u.fly) { const k = (H.t - f.t) / f.d; if (k < 0) continue; const e = k * k * (3 - 2 * k), x = lerp(f.a[0], f.b[0], e) + Math.sin(k * 3.14) * f.w, y = lerp(f.a[1], f.b[1], e) - Math.sin(k * 3.14) * 40; H.I(c, f.i, x, y, 26 * (1.25 - .45 * k)); }
  };
  /* 剛冒出來的東西不能馬上被按到：手指連點的時候，要先停 0.42 秒才收 */
  { const o = Hud.prototype.down; Hud.prototype.down = function (x, y) { this.rwD = this.t; return o.call(this, x, y); }; }
  const press = (H, i) => { const u = st(H), id = u.k; if (!id) return false; const d = K[id].cards(H)[i]; if (!d) return false; u.tap = { k: id, i, t: H.t }; if (d.fn && d.fn() !== false) { if (u.k === id) { if (K[id].keep) u.end = H.t + (K[id].life || 8); else fold(H); } } else { H.hold = null; H.act('no'); } return true; };
  const shower = (H, icon, from, n = 8) => { const u = st(H), F = typeof SLIM !== 'undefined' && SLIM.on(H.w, H.h) ? SLIM.frame(H, H.w) : { x0: 14, y: H.safe.t + 60 }, ix = { meat: 0, log: 1, coin: 2, food: 1 }[icon] || 0, to = [F.x0 + 18 + ix * 92, F.y + 15]; for (let i = 0; i < n; i++) u.fly.push({ i: icon, t: H.t + i * .055, d: .65 + (i % 3) * .06, a: [from[0] + (i % 4 - 1.5) * 12, from[1] + (i % 3 - 1) * 8], b: to, w: (i % 2 ? 1 : -1) * (14 + i * 3) }); };
  if (typeof Hud !== 'undefined') {
    const o = Hud.prototype.bottom; Hud.prototype.bottom = function (c, w, h) { o.call(this, c, w, h); if (this.modal || this.panel !== null) return; for (const id in K) if (K[id].idle && st(this).k !== id) K[id].idle(this, c); draw(this, c); };
    const up = Hud.prototype.update; Hud.prototype.update = function (dt) { up.call(this, dt); if (!this.sim) return; const u = st(this), ok = calmNow(this), ft = NAV.fight(this), kin = this.sim.b.info.boss && this.sim.b.st === 'enter'; /* 獸王正要站起來：自己跳出來的都先等 */ for (const id in K) if (K[id].tick) K[id].tick(this, dt); if (u.k && (!ok || kin && u.auto || this.t > u.end && !this.hold || ft && (!K[u.k].war || K[u.k].war === 3 && u.auto) || !ft && K[u.k].war === 2 || this.sl && this.sl.fan)) fold(this); if (this.hold && u.k) u.end = Math.max(u.end, this.t + 2.5); if (!u.k && ok && !ft && !kin && u.q.length && !(u.out && this.t - u.out.t < .3)) { const id = u.q.shift(); open(this, id, { auto: 1 }); } if (u.q.length && this.sim.b.st === 'on' && ft) u.q = []; };
  }
  return { K, add, open, fold, tog, ask, busy, st, box, press, shower, draw, GR, GR2, OKC, PALE };
})();

/* ================= 升級：不用離開畫面，按一下就升，按住一直升 ================= */
if (typeof TRIM !== 'undefined') {
  const T = TRIM;
  const food = S => typeof CHEST !== 'undefined' && CHEST.open(S) ? CHEST.of(S).raw.f : -1;
  /* 離下一次升級多近：那顆按鈕外圈的進度 */
  T.near = S => { let f = 0; for (const g of T.L) if (T.open(S, g)) f = Math.max(f, S.has(T.cur(S, g)) / T.price(S, g)); return Math.min(1, f); };
  ROW.add('up', { ord: 3, life: 7, h: 104, keep: 1, req: H => H.sim.s.pads.stall, head: H => ({ t: ROW.st(H).auto ? '收成可以拿來升級' : '升級', i: 'up' }), right: H => H.w < 420 && H.rwG && H.t - H.rwG.t < 2.2 ? null : { t: '看全部 ›', fn: () => { ROW.fold(H); H.open(); } },
    cards: H => { const S = H.sim, L = T.L.filter(g => T.open(S, g)).map(g => { const p = T.price(S, g), hv = S.has(T.cur(S, g)), ok = hv >= p, l = T.lvOf(S, g), r = T.see(S, g, l + 1)[0]; const df = r && r.A !== r.B ? r.q.name.replace(/^你的|^每片|^每根/, '').replace(/^隊員攻擊力$|攻擊力/, '攻擊').replace('銀魚幣收入', '收入').replace(/的價錢/, '') + ' ' + r.B.replace(/^每秒 | \/秒$/g, '') : ''; return { s: df, icon: g.icon, col: g.col, t: g.name, lv: l + '', b: fmt(p), bi: CURI[T.cur(S, g)], ok, f: hv / p, hold: 1, fn: () => { const r0 = T.see(S, g, l + 1).filter(q => q.A !== q.B)[0]; if (!T.buy(S, g.id, H.hold && H.hold.n > 24 ? 0 : 1)) return false; H.act('buy'); H.rwG = { t: H.t, i: g.id, s: r0 ? r0.q.name.replace(/^你的|^每片|^每根/, '').replace('銀魚幣收入', '收入').replace('隊員攻擊力', '攻擊力') + '　' + r0.A.replace(/^每秒 |\/秒$/g, '') + (r0.d ? '　' : ' → ') + r0.B.replace(/^每秒 |\/秒$/g, '') : g.name + ' ' + (l + 1) + ' 級' }; return true; } }; }); const f = food(S); if (f >= 0) L.push({ icon: S.wep().icon, col: '#fff1c2', t: '餵武器', b: f > 0 ? fmt(f) : '吃完了', bi: 'food', ok: f > 0, bc: f > 0 ? '#ff9a3d' : undefined, f: 0, fn: () => { if (f <= 0) return false; ROW.fold(H); CHEST.feedAll ? CHEST.feedAll(H) : CHEST.show(H, 'chest'); } }); return L; } });
  /* 錢剛好夠的那一秒：按鈕旁邊說一次是哪一件，兩秒就收，不會一直催 */
  ROW.K.up.tick = H => { const S = H.sim, u = ROW.st(H); if (!S.s.pads.stall || u.rt > H.t) return; u.rt = H.t + .5; const L = T.L.filter(g => T.open(S, g) && S.has(T.cur(S, g)) >= T.price(S, g)), k = L.map(g => g.id).join(), nw = L.find(g => !(u.rk || '').split(',').includes(g.id)); if (nw && u.rk !== undefined && !u.k && !NAV.fight(H) && !(H.t - (u.ry || -99) < 40)) { u.ry = H.t; u.rn = nw; } u.rk = k; };
  ROW.K.up.idle = (H, c) => { const u = ROW.st(H), a = H.t - (u.ry || -99); if (a > 2.6 || !u.rn || u.k || NAV.fight(H)) return; const tx = u.rn.name + '可以升了', k = Math.min(1, a / .2, (2.6 - a) / .3), x1 = H.w - (H.safe.r || 0) - 86, y = H.h - H.safe.b - 16 - 33; H.font(c, 14, 900); const W = c.measureText(tx).width + 20; c.save(); c.globalAlpha = k; c.translate((1 - k) * 12, 0); c.fillStyle = 'rgba(21,120,108,.95)'; rr(c, x1 - W, y - 15, W, 30, 15); c.fill(); c.beginPath(); c.moveTo(x1 - 6, y - 6); c.lineTo(x1 + 5, y); c.lineTo(x1 - 6, y + 6); c.fill(); H.T(c, tx, x1 - W / 2, y + 1, 14, '#fff', 'center', 900); c.restore(); H.hit(x1 - W, y - 20, W, 40, () => ROW.open(H, 'up'), { id: 'rwN', soft: 1 }); };
  /* 剛升的那一項：標題那一行換成現在 → 升完 */
  { const q = ROW.K.up, h0 = q.head; q.head = H => H.rwG && H.t - H.rwG.t < 2.2 ? { t: H.rwG.s, i: 'up', bg: 'rgba(21,120,108,.95)' } : h0(H); }

  /* ================= 升階：打倒獸王那一刻，三選一直接在手邊 ================= */
  ROW.add('pick', { ord: 1, life: 14, req: H => { const s = H.sim.s; return s.pick && s.offer && s.offer.length; }, war: 3, head: H => ({ t: '升到 ' + (H.sim.s.rank - H.sim.s.pick + 1) + ' 階，挑一個永久加成', i: 'star', bg: 'rgba(190,128,0,.95)' }),
    cards: H => { const S = H.sim; return S.s.pick ? (S.s.offer || []).map(id => { const q = BOONS.find(k => k.id === id); return q && { icon: q.icon, t: ({ twin: '多掉一片肉', cust: '客人多買', gong: '敲鑼更快' })[id] || q.eff.replace(/^(提高|延長|增加|加快|擴大|降低)/, ''), s: q.per, col: '#fff1c2', hot: 1, fn: () => { S.takeBoon(id); H.act('claim'); if (S.s.pick && S.s.offer && S.s.offer.length) setTimeout(() => ROW.ask(H, 'pick'), 0); return true; } }; }).filter(Boolean) : []; },
    tick: H => { const s = H.sim.s, u = ROW.st(H), n = s.pick || 0; if (u.pk === undefined) u.pk = n; const ft = NAV.fight(H); if (n > u.pk || u.pf && !ft && n) ROW.ask(H, 'pick'); /* 打完獸王，還沒挑的再拿出來 */ u.pf = ft; u.pk = n; } });

  /* ================= 補給、換武器 ================= */
  ROW.add('sup', { war: 2, life: 5, head: () => ({ t: '補給：馬上有用', i: 'barrel' }), cards: H => { const S = H.sim; return S.supList().slice(0, 4).map(q => { const cd = S.supCd[q.id] || 0, p = S.supCost(q), ok = S.s.coin >= p; return { icon: q.icon, t: q.s || q.name, col: '#e6f8ff', cd, b: fmt(p), bi: 'coin', ok, f: S.s.coin / p, fn: () => { const why = S.supWhy && S.supWhy(q); H.useSup(q); return !why; } }; }); } });
  ROW.add('wep', { war: 1, life: 5, head: () => ({ t: '換一把武器', i: 'w:axe@2' }), right: H => ({ t: '全部武器 ›', fn: () => { ROW.fold(H); H.wsel = H.sim.wep().id; NAV.go(H, 'wep'); } }), cards: H => { const S = H.sim, cur = S.wep().id, foe = ELEM.king(S), hit = id => ELEM.rel(S.elOf(id), foe) > 0, sg = foe && !hit(cur); /* 手上這把剋不到獸王，才標出哪一把可以 */ return S.slots().map(id => WEAPONS.find(q => q.id === id)).map(d => ({ icon: 'w:' + d.id, t: d.name, el: S.elOf(d.id), tag: sg && hit(d.id) ? '剋得到牠' : '', tc: '#15877a', s: d.id === cur ? '拿著' : '換這把', sc: d.id === cur ? ROW.GR2 : ROW.OKC, col: d.id === cur ? '#fff1c2' : undefined, hot: d.id === cur, fn: () => { if (d.id !== cur && S.setWep(d.id)) H.toast(d.name + '：' + d.best, 'w:' + d.id); H.act('claim'); return true; } })); } });

  /* 回來的時候：收下夜班成果，下一步就在手邊 */
  { const o = Hud.prototype.update; Hud.prototype.update = function (dt) { o.call(this, dt); const k = this.modal && this.modal.k; if (this.rwM === 'off' && !k && this.sim && T.canN(this.sim) > 0) ROW.ask(this, 'up'); this.rwM = k; }; }
}
if (typeof addEventListener !== 'undefined' && typeof window !== 'undefined') addEventListener('keydown', e => { const g = window.__game, m = /^(Digit|Numpad)([1-4])$/.exec(e.code); if (!g || !m || e.repeat || !ROW.st(g.hud).k || g.hud.panel || g.hud.modal) return; e.stopImmediatePropagation(); ROW.press(g.hud, +m[2] - 1); }, true);
