'use strict';
/* 安靜一點：一分鐘最多四則通知，其他的先排隊、放太久就只留在「我 → 通知」裡；舊玩家回來時，三個說明視窗合成一個。
   放在 tidy.js 後面。拿掉這個檔遊戲照常跑，不動數值，不多存東西 */
const CALM = {
  max: 4, win: 60, hold: 3, old: 80,
  /* 馬上要知道的不排隊：受傷、冰甲、背包滿、存檔 */
  now: /管家花|獸骨換成|被抬回|結冰甲|結了冰甲|看到紅圈|快撿|背包滿|不倒|進度|存檔|救援|備份|網路/,
  of: H => H.cal || (H.cal = { at: [], q: [], log: [], tap: -9 }),
  room(H) { const C = this.of(H); C.at = C.at.filter(t => H.t - t < this.win); return C.at.length < this.max; },
};
if (typeof Hud !== 'undefined') {
  const wrap = (C, k, f) => { const o = C.prototype[k]; if (typeof o === 'function') C.prototype[k] = function (...a) { return f.call(this, o, a); }; };
  const put = (H, o, a) => { const C = CALM.of(H), L = H.toasts, l0 = L[L.length - 1]; const r = o.apply(H, a); if (L.length && L[L.length - 1] !== l0) C.at.push(H.t); return r; };
  wrap(Hud, 'up', function (o, a) { const C = CALM.of(this); C.tap = this.t; C.on = 1; try { return o.apply(this, a); } finally { C.on = 0; } });
  wrap(Hud, 'toast', function (o, a) {
    const C = CALM.of(this), s = String(a[0]); if (!C.log.length || C.log[0].s !== s) { C.log.unshift({ s, i: a[1], t: this.sim.s.time }); if (C.log.length > 24) C.log.length = 24; } CALM.put = o;
    /* 寶箱開著：只說這一頁剛按的那一下，營地的消息等關掉再講 */ const ch = this.modal && this.modal.k === 'chest'; if ((ch ? C.on : this.t - C.tap < .8) || CALM.now.test(s)) return put(this, o, a); if (!ch && !C.q.length && CALM.room(this)) return put(this, o, a); if (C.q.some(q => q.a[0] === a[0])) return; C.q.push({ a, t: this.t }); while (C.q.length > CALM.hold) C.q.shift();
  });
  wrap(Hud, 'update', function (o, a) {
    const r = o.apply(this, a), C = CALM.of(this); if (C.q.length) { C.q = C.q.filter(q => this.t - q.t < CALM.old); if (C.q.length && !this.toasts.length && !this.modal && CALM.room(this)) put(this, CALM.put, C.q.shift().a); }
    if (this.modal && this.modal.k === 'hello') this.autoT = this.t; return r;
  });
  /* 舊玩家第一次看到新版：地圖變大、選單搬家、新武器，一個視窗講完 */
  CALM.news = (S, H) => {
    const s = S.s, L = []; if (!s.seen.big || !s.seen.pl17 && Lay.now.id !== 'dawn') L.push(['camp', Lay.now.id === 'dawn' ? '營地變大了' : '營地換了新地形', '建築和升級都在，跟著紅箭頭找獸王']); if (s.seen.mn === 0) L.push(['mnme', '選單整理好了', '東西都在，紅點代表有新的']);
    const N = [...(H.calW || []), ...(H.nwq || []).map(q => q.name)].filter((q, i, A) => q && A.indexOf(q) === i); if (L.length && N.length) L.push(['w:axe', '多了 ' + N.length + ' 把武器', N.slice(0, 3).join('、') + (N.length > 3 ? '…' : '') + '，按「武器」換']); const f = s.fit, F = f && f.q ? f.q.filter(k => OUTFIT.by[k]) : []; if (L.length && F.length) L.push(['fit', '多了 ' + F.length + ' 套造型', F.slice(0, 2).map(k => OUTFIT.by[k].name).join('、') + (F.length > 2 ? '…' : '') + '，在「收集」裡換']); return L;
  };
  if (typeof Game !== 'undefined') {
    wrap(Game, 'on', function (o, a) { const [e, d] = a, H = this.hud, S = this.sim; if (e === 'armOld' && H && S && d && d.L && H.calP) { H.calW = d.L.slice(); return; } return o.apply(this, a); });
    wrap(Game, 'step', function (o, a) {
      const S = this.sim, H = this.hud; if (S && H && S.s.time > 90 && !H.modal && H.panel === null && !S.s.conv && H.calm && H.t > 1.5 && !(S.b.info.boss && S.b.st === 'on')) { const L = CALM.news(S, H); if (L.length) { const s = S.s.seen; s.big = s.pl17 = 1; if (s.mn === 0) s.mn = 1; H.nwq = []; H.calW = null; const f = S.s.fit; if (f && f.q) { f.n = (f.n || '') + f.q.map(k => (OUTFIT.by[k] || {}).c || '').join(''); f.q = null; } H.modal = { k: 'hello', L }; H.tmO = S.s; } }
      else if (S && H && S.s.time > 90 && !H.modal && H.panel === null && CALM.news(S, H).length) { const s = S.s.seen, m = [s.big, s.pl17, s.mn], t0 = H.autoT; s.big = s.pl17 = 1; if (s.mn === 0) s.mn = 1; H.autoT = H.t; H.calP = 1; try { return o.apply(this, a); } finally { H.calP = 0; if (!H.modal) H.autoT = t0; if (S === this.sim) [s.big, s.pl17, s.mn] = m; } } /* 還不是時候：別讓舊的視窗自己先跳 */
      return o.apply(this, a);
    });
  }
  wrap(Hud, 'drawModal', function (o, a) {
    const m = this.modal; if (!m || m.k !== 'hello') return o.apply(this, a); const [c, w, h] = a, H = this, sf = H.safe || { t: 0, b: 0, l: 0, r: 0 }, room = h - sf.t - sf.b - 12, two = 64 + m.L.length * 58 + 66 > room && w >= 560 ? 2 : 1, rw = Math.ceil(m.L.length / two), W = Math.min(w - 28 - (sf.l || 0) - (sf.r || 0), two > 1 ? 720 : 370), rh = Math.max(44, Math.min(58, (room - 130) / rw)), cw = (W - 24 - (two - 1) * 8) / two, Hh = 64 + rw * rh + 66, x = (w - W) / 2, y = Math.max(6, (h - Hh) / 2); c.fillStyle = 'rgba(35,30,71,.55)'; c.fillRect(0, 0, w, h); H.hits = []; H.hit(0, 0, w, h, null); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, W, Hh, 26); c.fill(); c.stroke(); H.T(c, '你不在的時候變了這些', w / 2, y + 34, 21, INK, 'center', 900);
    m.L.forEach((q, i) => { const Y = y + 58 + (i % rw) * rh, X = x + 12 + Math.floor(i / rw) * (cw + 8), mid = (rh - 6) / 2; c.fillStyle = '#fff'; rr(c, X, Y, cw, rh - 6, 14); c.fill(); H.I(c, q[0], X + 26, Y + mid, Math.min(36, rh - 12)); H.fit(c, q[1], X + 52, Y + mid - 9, 16, INK, 'left', 900, cw - 64); H.fit(c, q[2], X + 52, Y + mid + 10, 13.5, '#5b5488', 'left', 700, cw - 64); }); H.btn(c, x + 20, y + Hh - 58, W - 40, 46, '繼續砍', true, () => { H.modal = null; H.act('close'); }, { size: 19, id: 'helok' });
  });
  if (typeof NAV !== 'undefined') NAV.add({ group: 'me', id: 'log', name: '通知', full: '剛剛的通知', icon: 'gong', ord: 6, req: S => S.s.pads.stall, draw(H, c, x, y, w, S) {
    const L = CALM.of(H).log; y = NAV.head(H, c, x, y, w, '剛剛的通知', '這次打開遊戲以後的'); if (!L.length) { H.T(c, '還沒有通知', x + w / 2, y + 30, 15, '#5b5488', 'center', 800); return y + 60; } const ago = t => { const d = Math.max(0, S.s.time - t); return d < 60 ? '剛剛' : Math.floor(d / 60) + ' 分鐘前'; };
    return NAV.grid(H, c, x, y, w, L, 50, (q, X, Y, W) => { NAV.card(c, X, Y, W, 44); if (q.i) H.I(c, q.i, X + 24, Y + 22, 29); H.fit(c, q.s, X + 46, Y + 23, 14, INK, 'left', 800, W - 122); H.T(c, ago(q.t), X + W - 10, Y + 23, 12, '#8a82b3', 'right', 700); });
  } });
}
