/* 砍到天荒地凍 — 懸賞（bounty.js）　先放在試玩頁，正式版等減量和經濟過關再接
   打倒獸王的那一刻，手邊跳出三張，點一下就接。拿不到只是沒有獎，什麼都不會少。
   放在 row.js 後面、main.js 前面。 */
'use strict';
/* 獎有多大：算「上一輪獸王隔多久」的幾成收入。所以打得越快，每張越小，整體永遠是這個比例。
   easy 八成的人拿得到；hard 大約一半；hide 的題目看得到、獎看不到：[機率, 幾成] */
/* 預算（parts/economy/BUDGET.md 第 6 節）：一次最多 45 秒收入，一小時加起來不超過一成 */
const BOUNTY_PAY = { easy: .06, hard: .16, hide: [[.5, .03], [.3, .08], [.15, .16], [.05, .3]], streak: .1, cap: 5, sec: 45 };
/* 每把武器一秒出手幾下（打巨獸 10 秒量的，test/swing.js）。題目照手上這把出，換武器就照比例換，拿哪一把都一樣難 */
const SWING = { blade: 7, axe: 0.5, gun: .7, spear: 1.8, twin: 11.5, hammer: 1.8, bow: 4.5, staff: 5.2, ball: .5, lid: .6, rod: 2.6, fish: 3.1, pan: 2.4, stick: 1.4, mochi: 1, skate: 1.2, kettle: 4.2, kite: 1.4, whis: 2, sled: 2.7 };
const BNT = (() => {
  const D = {
    cut: { lv: 'easy', i: 'cleaver', t: n => '親手打 ' + n + ' 下', c: 'cut', sec: [5, 30] },
    slice: { lv: 'easy', i: 'meat', t: n => '親手撿 ' + n + ' 片肉', c: 'slice', min: 20, max: 400 },
    tree: { lv: 'easy', i: 'log', t: n => '砍倒 ' + n + ' 棵樹', c: 'tree', min: 3, max: 30, req: s => s.pads.forest },
    race: { lv: 'hard', i: 'speed', t: n => n + ' 秒內打倒獸王', king: 1 },
    dodge: { lv: 'hard', i: 'heart', t: () => '打獸王不被打中', king: 1 },
    rush: { lv: 'hard', i: 'fire', t: n => '打獸王 ' + n + ' 下', king: 1, c: 'kcut', sec: [6, 60] },
  };
  const of = S => S.s.bnt || (S.s.bnt = { L: [], k: null, n: 0, ok: 0, no: 0, auto: 0, cy: 0, t0: 0, kt: 0, c: {}, h: {}, last: {}, kings: 0 });
  const curs = S => { const L = typeof TRIM !== 'undefined' ? TRIM.L.filter(g => TRIM.open(S, g)).map(g => ({ c: TRIM.cur(S, g), f: S.has(TRIM.cur(S, g)) / TRIM.price(S, g) })) : [{ c: 'meat', f: 0 }]; const o = []; for (const q of L.sort((a, b) => (a.f >= 1) - (b.f >= 1) || b.f - a.f)) if (!o.includes(q.c) && FAC.rateOf(S, q.c) > .05) o.push(q.c); return o.length ? o : ['meat']; };
  const amount = (S, c, k, n) => FAC.round2(Math.max(150 * k, FAC.rateOf(S, c) * Math.min(BOUNTY_PAY.sec, Math.max(45, Math.min(240, of(S).cy || 120)) * k * (1 + BOUNTY_PAY.streak * Math.min(BOUNTY_PAY.cap, n)))));
  const r5 = v => v < 20 ? Math.round(v) : Math.round(v / 5) * 5;
  const rt = S => SWING[S.wep().id] || 3, num = (S, sec) => Math.max(3, r5(sec * rt(S)));
  /* 出手秒數 → 下數；換了武器，還沒接的和正在做的都換成新武器的下數，做到幾成不變 */
  const secs = (S, id) => { const q = of(S), d = D[id], h = q.h[d.c + 's'] || 7; return Math.max(d.sec[0], Math.min(d.sec[1], h * (id === 'rush' ? 1.2 : .7))); };
  const refit = S => { const q = S.s.bnt, w = S.wep().id; if (!q) return; for (const k of [...q.L, q.k]) if (k && k.sec && k.w !== w && k.st !== 'ok' && k.st !== 'no') { const n = num(S, k.sec), c = D[k.id].c; if (k === q.k) q.c[c] = (q.c[c] || 0) / k.n * n; k.n = n; k.w = w; } };
  const target = (S, id) => { const q = of(S), d = D[id]; if (id === 'race') return Math.max(12, r5((q.kt || 45) * .85)); if (id === 'dodge') return 1; return Math.max(d.min, Math.min(d.max, r5((q.h[d.c] || d.min / .7) * .7))); };
  const make = (S, lv, not, cu) => { const L = Object.keys(D).filter(k => D[k].lv === lv && !not.includes(k) && (!D[k].req || D[k].req(S.s))), id = L[Math.floor(R() * L.length)]; const o = { id, lv, c: cu }; if (D[id].sec) { o.sec = secs(S, id); o.w = S.wep().id; o.n = num(S, o.sec); } else o.n = target(S, id); return o; };
  /* 翻新的三張：一張穩的、一張難的、第三張偶爾是看不到獎的。上次差一點的，排第一張再來一次 */
  const deal = S => { const q = of(S), C = curs(S), near = q.near; q.near = null; const a = near && D[near.id].lv === 'easy' ? { ...near, again: 1 } : make(S, 'easy', [], C[0]), b = near && D[near.id].lv === 'hard' ? { ...near, c: C[1] || C[0], again: 1 } : make(S, 'hard', [], C[1] || C[0]), hide = q.kings <= 2 || R() < .4, x = make(S, hide ? (R() < .5 ? 'easy' : 'hard') : R() < .5 ? 'easy' : 'hard', [a.id, b.id], C[Math.floor(R() * C.length)]); if (hide) x.hide = 1; q.L = [a, b, x]; q.fresh = 1; };
  const val = (S, k, n = of(S).n) => amount(S, k.c, BOUNTY_PAY[k.lv], n);
  const take = (S, k) => { const q = of(S); q.k = { ...k, a: 0, st: 'go' }; q.fresh = 0; q.L = []; q.c = {}; if (k.king || D[k.id].king) q.kc = 0; S.ev('bntTake', q.k); return true; };
  const roll = () => { let r = R(); for (const [p, k] of BOUNTY_PAY.hide) if ((r -= p) < 0) return k; return BOUNTY_PAY.hide[0][1]; };
  const end = (S, ok, miss) => { const q = of(S), k = q.k; if (!k || k.st !== 'go') return; k.st = ok ? 'ok' : 'no'; if (ok) { const m = k.hide ? roll() : 0, v = k.hide ? amount(S, k.c, m, q.n) : val(S, k); q.n++; q.best = Math.max(q.best || 0, q.n); q.ok++; k.v = v; k.m = m; if (k.c === 'coin') S.gift(v); else S.s[k.c] += v; } else { q.no++; k.miss = miss; q.near = { id: k.id, lv: k.lv, n: k.n, c: k.c, ...(k.sec ? { sec: k.sec, w: k.w } : {}) }; } q.res = { ...k }; S.ev('bntEnd', q.res); };
  const prog = S => { const q = of(S), k = q.k; if (!k) return null; const d = D[k.id]; if (k.id === 'race') { const t = q.kon || 0; return { f: 1 - Math.min(1, t / k.n), t: S.b.info.boss && S.b.st === 'on' ? t > k.n ? '超過 ' + Math.ceil(t - k.n) + ' 秒了' : '剩 ' + Math.max(0, Math.ceil(k.n - t)) + ' 秒' : k.n + ' 秒內打倒獸王', hot: k.n - t < 10 && t > 0 && t <= k.n, bad: t > k.n }; } if (k.id === 'dodge') return { f: 1, t: '別被獸王打中' }; const a = Math.min(k.n, Math.floor(q.c[d.c] || 0)); return { f: a / k.n, s: a + '/' + k.n, t: (k.hide ? '神祕：' : '') + (k.id === 'cut' ? '親手打 ' : k.id === 'slice' ? '親手撿肉 ' : k.id === 'tree' ? '砍樹 ' : '打獸王 ') + a + '/' + k.n, hot: a / k.n > .75 }; };
  if (typeof Sim !== 'undefined') {
    const wrap = (k, f) => { const o = Sim.prototype[k]; Sim.prototype[k] = function (...a) { return f.call(this, o, ...a); }; };
    const add = (S, k, n = 1) => { const q = of(S); q.c[k] = (q.c[k] || 0) + n; q.hh = q.hh || {}; q.hh[k] = (q.hh[k] || 0) + n; const b = q.k; if (b && b.st === 'go' && D[b.id].c === k && q.c[k] >= b.n - 1e-6) end(S, true); };
    /* 出手幾下只看一個數字（p.hits），二十把武器都照它算；一次出手不管打出幾段都只算一下 */
    const swings = (S, king) => { const h = S.p.hits, d = h >= (S._bh || 0) ? h - (S._bh || 0) : h; S._bh = h; if (!(d > 0) || !S.s.pads.stall || S.D && S.D.on) return; const q = of(S), t = d / rt(S); refit(S); q.hh = q.hh || {}; q.hh.cuts = (q.hh.cuts || 0) + t; add(S, 'cut', d); if (king && S.time - (S._kh ?? -9) < 3) { /* 要真的打到獸王，站在旁邊砍樹不算 */ q.hh.kcuts = (q.hh.kcuts || 0) + t; add(S, 'kcut', d); } };
    wrap('tally', function (o, e, d) {
      o.call(this, e, d); const s = this.s; if (!s || !s.pads || !s.pads.stall) return; const q = of(this), king = this.b && this.b.info && this.b.info.boss && this.b.st === 'on', up = k => add(this, k);
      if (e === 'kill') swings(this, !!d.boss); if (e === 'pick') up('slice'); else if (e === 'timber') up('tree');
      else if (e === 'ouch' && king && q.k && q.k.st === 'go' && q.k.id === 'dodge') end(this, false, '被打中一下');
      else if (e === 'kill' && d.boss) { const b = q.k, t = q.kon || 0; if (b && b.st === 'go') { if (b.id === 'race') t <= b.n ? end(this, true) : end(this, false, '差 ' + Math.max(1, Math.ceil(t - b.n)) + ' 秒'); else if (b.id === 'dodge') end(this, true); else end(this, false, '差 ' + Math.ceil(b.n - (q.c[D[b.id].c] || 0)) + (b.id === 'slice' ? ' 片' : b.id === 'tree' ? ' 棵' : ' 下')); } if (q.t0) q.cy = s.time - q.t0; q.t0 = s.time; q.kt = t || q.kt; q.kon = 0; q.kings++; q.h = { ...q.h, ...(q.hh || {}) }; if (!(q.hh && q.hh.tree)) q.h.tree = 0; q.hh = {}; q.k = null; if (q.kings >= 2) { deal(this); if (q.auto) { const k = q.L.find(k => q.auto === 'hide' ? k.hide : k.lv === q.auto && !k.hide) || q.L[0]; take(this, k); q.k.au = 1; } } this.ev('bntNew', q); }
    });
    wrap('hurt', function (o, d, x, z, k, ...a) { if (k === 0 && this.b.info.boss && this.b.st === 'on') this._kh = this.time; return o.call(this, d, x, z, k, ...a); });
    wrap('step', function (o, dt, inp) { o.call(this, dt, inp); swings(this, this.b.info.boss && this.b.st === 'on'); const q = this.s.bnt; if (q) refit(this); if (q && this.b.st === 'on' && this.b.info.boss) { q.kon = (q.kon || 0) + dt; if (q.k && q.k.st === 'go' && q.k.id === 'race' && q.kon > q.k.n + 60) end(this, false, '差很多'); } });
    wrap('migrate', function (o, a) { const q = this.s.bnt, r = o.call(this, a); if (q) this.s.bnt = { ...q, k: null, L: [], t0: 0, kon: 0 }; return r; });
  }
  /* 原本的懸賞板：不用再走過去，板子留著當招牌 */
  if (typeof FAC !== 'undefined' && FAC.by.board) { const b = FAC.by.board; b.on = () => { }; b.step = () => { }; b.tag = () => null; b.card = S => ({ sub: '打倒獸王，懸賞會直接跳到手邊', rows: [{ i: 'fire', t: '連續拿到 ' + of(S).n + ' 張', s: '最多連過 ' + (of(S).best || 0) + ' 張' }] }); }
  return { D, of, refit, deal, take, val, prog, end, curs, amount, target };
})();
if (typeof ROW !== 'undefined' && typeof Hud !== 'undefined') {
  const NM = { coin: 'coin', meat: 'meat', wood: 'log' }, IT = { coin: '銀魚幣', meat: '肉', wood: '木材' }, AU = { easy: '穩的', hard: '難的', hide: '神祕的' };
  const res = H => { const r = H.bnR; return r && H.t - (r.sn || r.t) < 3.6 ? r : null; };
  ROW.add('bnt', { ord: 2, life: 11, war: 3, req: H => { const q = BNT.of(H.sim); return q.L.length > 0 || q.auto || q.k && q.k.st === 'go'; },
    head: H => { const r = res(H), q = BNT.of(H.sim); if (r && r.st === 'ok') { const k = H.t - (r.sn || r.t), spin = r.hide && k < 1.1; return { t: (r.hide ? '神祕獎！' : '拿到了！') + IT[r.c] + ' +' + (spin ? fmt(r.v * (.3 + (Math.floor(H.t * 14) * 7 % 10) / 5)) : fmt(r.v)), i: NM[r.c], bg: 'rgba(21,120,108,.95)' }; } if (r) return { t: r.miss + '！再挑一張', i: BNT.D[r.id].i, bg: 'rgba(196,78,62,.95)' }; if (!q.L.length) return { t: '正在做的懸賞', i: 'f_board' }; return { t: '懸賞，挑一張' + (q.n > 1 ? '　連 ' + q.n + ' 張' : ''), i: 'f_board' }; },
    right: H => { const q = BNT.of(H.sim); return { t: q.auto ? '自動接：開' : '自動接：關', col: q.auto ? '#8ff0d8' : 'rgba(255,255,255,.75)', fn: () => { q.auto = q.auto ? 0 : q.L.length ? 'ask' : q.k ? (q.k.hide ? 'hide' : q.k.lv) : 0; H.act('tap'); } }; },
    cards: H => { const S = H.sim, q = BNT.of(S); if (!q.L.length) { const k = q.k && q.k.st === 'go' ? q.k : null, p = k && BNT.prog(S); return [k ? { icon: BNT.D[k.id].i, t: BNT.D[k.id].t(k.n).replace('親手', ''), s: p.s || p.t, sc: p.bad ? '#c4442e' : undefined, b: k.hide ? '？？？' : '+' + fmt(BNT.val(S, k)), bi: k.hide ? null : NM[k.c], bc: k.hide ? '#7b5bd6' : undefined, col: '#fff8ec', fn: () => true } : { icon: 'f_board', t: '下一張', s: '打倒獸王就有', col: '#fff8ec', fn: () => true }]; } return q.L.map(k => { const d = BNT.D[k.id]; return { icon: d.i, t: k.id === 'race' ? k.n + ' 秒內打倒' : k.id === 'dodge' ? '不被打中' : k.id === 'rush' ? '打獸王 ' + k.n + ' 下' : d.t(k.n).replace('親手', ''), b: k.hide ? '？？？' : '+' + fmt(BNT.val(S, k)), bi: k.hide ? null : NM[k.c], bc: k.hide ? '#7b5bd6' : k.lv === 'hard' ? '#e8663f' : undefined, col: k.hide ? '#ece2ff' : k.lv === 'hard' ? '#ffe9de' : '#e9f8f2', tag: k.again ? '再試一次' : k.hide ? '神祕' : k.lv === 'hard' ? '難' : null, tc: k.hide ? '#7b5bd6' : k.again ? '#c07a00' : '#e8663f', fn: () => { if (q.auto) q.auto = k.hide ? 'hide' : k.lv; BNT.take(S, k); H.act('claim'); H.bnT = H.t; return true; } }; }); },
    on: H => { const q = BNT.of(H.sim); if (H.bnR && !H.bnR.sn) H.bnR.sn = H.t; if (q.auto === 'ask') q.auto = 0; }, off: H => { const q = BNT.of(H.sim); if (q.auto === 'ask') q.auto = 0; },
    /* 收起來以後，或接了以後：左下角一顆小的 */
    idle: (H, c) => {
      const S = H.sim, q = S.s.bnt; if (!q || ROW.st(H).k || H.modal || H.panel || H.quiet || S.fs && S.fs.near || typeof WILD !== 'undefined' && WILD.inside(S)) return; const slim = H.w < 700, x = (slim ? 10 : 16) + (H.safe.l || 0), y = H.h - H.safe.b - 16 - 40;
      const rs = H.bnR && !H.bnR.sn && H.t - H.bnR.t < 2.8 ? H.bnR : null; if (rs || q.k && q.k.st === 'go') { const r = rs, k = r || q.k, p = !r ? BNT.prog(S) : { f: 1, t: k.st === 'ok' ? IT[k.c] + ' +' + fmt(k.v) : k.miss + '，下次再來' }, W = slim ? 172 : 200, a = r ? 1 + Math.max(0, .12 - (H.t - r.t) * .3) : 1; c.save(); c.translate(x, y + 20); c.scale(a, a); c.translate(-x, -y - 20); c.fillStyle = 'rgba(53,47,99,.35)'; rr(c, x, y + 3, W, 40, 14); c.fill(); c.fillStyle = r ? (k.st === 'ok' ? '#d6f5ea' : '#ffe4dc') : p.bad ? '#ffe4dc' : '#fff8ec'; c.strokeStyle = p.hot ? '#ff8a3d' : INK; c.lineWidth = 2.5; rr(c, x, y, W, 40, 14); c.fill(); c.stroke(); H.I(c, BNT.D[k.id].i, x + 21, y + 20, 27); H.fit(c, p.t, x + 40, y + 14.5, 14, INK, 'left', 900, W - 48); if (r) H.fit(c, k.st === 'ok' ? (k.hide ? '神祕獎打開了' : '懸賞拿到了') + (q.n > 1 ? '，連 ' + q.n + ' 張' : '') : '獎下次再拿，什麼都沒少', x + 40, y + 30, 12.5, ROW.GR, 'left', 800, W - 48); else { c.fillStyle = '#e4dcf4'; rr(c, x + 40, y + 26, W - 52, 7, 3.5); c.fill(); if (p.f > .01) { c.fillStyle = p.hot ? '#ff8a3d' : SUN; rr(c, x + 40, y + 26, Math.max(7, (W - 52) * p.f), 7, 3.5); c.fill(); } } c.restore(); H.bnB = [x, y, W, 40]; H.hit(x - 6, y - 8, W + 12, 56, () => ROW.open(H, 'bnt'), { id: 'bntP', soft: 1 }); return; }
      if (q.auto && q.auto !== 'ask' && !q.L.length) { const W = 118; c.fillStyle = 'rgba(53,47,99,.35)'; rr(c, x, y + 3, W, 40, 14); c.fill(); c.fillStyle = '#d6f5ea'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, x, y, W, 40, 14); c.fill(); c.stroke(); H.I(c, 'f_board', x + 22, y + 20, 27); H.T(c, '自動接中', x + 40, y + 21, 15, INK, 'left', 900); H.hit(x - 6, y - 8, W + 12, 56, () => ROW.open(H, 'bnt'), { id: 'bntP', soft: 1 }); return; }
      if (q.L.length && !q.fresh && !ROW.busy(H)) { const W = 104; c.fillStyle = 'rgba(53,47,99,.35)'; rr(c, x, y + 3, W, 40, 14); c.fill(); c.fillStyle = '#ffe3a3'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, x, y + (H.press === 'bntO' ? 2 : 0), W, 40, 14); c.fill(); c.stroke(); H.I(c, 'f_board', x + 22, y + 20, 27); H.T(c, '懸賞 ' + q.L.length, x + 41, y + 21, 15, INK, 'left', 900); H.hit(x - 6, y - 8, W + 12, 56, () => ROW.open(H, 'bnt'), { id: 'bntO', soft: 1 }); }
    },
    tick: H => { const S = H.sim, q = S.s.bnt; if (!q) return; if (q.res) { H.bnR = { ...q.res, t: H.t }; q.res = null; if (H.bnR.st === 'ok') { const B = H.bnB || [20, H.h - 60, 170, 40]; ROW.shower(H, NM[H.bnR.c], [B[0] + 60, B[1]]); H.act('claim'); } } if (q.fresh && (S.b.st !== 'on' && S.b.t > .9 || S.b.st === 'on' && !S.b.info.boss)) { q.fresh = 0; ROW.ask(H, 'bnt'); } } });
}
