/* 砍到天荒地凍 — 第一次來的人看得懂、不會一次跳太多（在 silly.js 之後、main.js 之前載入）
   一、手機上教怎麼走路。二、「繼續砍」改成說下一樣會開什麼、還差多少。三、通知太多時，同類的併成一則，不急的先不說。
   不改數值；存檔只多 s.seen.td_*。拿掉這個檔遊戲照常跑。 */
'use strict';
const TIDY = {
  /* 下一樣要開的東西：先說打巨獸的條件（箭頭就指著牠），打夠了才說別的 */
  SAY: { k: n => `再打倒 ${n} 隻巨獸`, b: n => `再打倒 ${n} 隻獸王`, u: n => `按「升級」再買 ${n} 次`, t: n => `再砍倒 ${n} 棵樹`, c: n => `隊伍再多 ${n} 名`, s: n => `再賣出 ${n} 份`, h: n => `店鋪再擴 ${n} 次`, r: n => `廚師再升 ${n} 階`, w: n => `再拿 ${n} 把武器`, f: n => `再釣 ${n} 條魚`, x: n => `再開 ${n} 個寶箱`, m: n => `再搬 ${n} 次營地` },
  next(S) {
    if (typeof PACE === 'undefined' || !PACE.next || !S.s.pc) return null; const q = PACE.next(S, 1)[0]; if (!q) return null; const L = PACE.needs(S, q.id).filter(d => !d.ok), nm = PACE.name(q); if (!L.length) return `「${nm}」快開了，繼續砍`;
    const d = L.find(v => v.k === 'k') || L.find(v => v.k === 'b') || L[0], f = TIDY.SAY[d.k]; return f ? `${f(fmt(Math.ceil(d.n - d.a)))}，就有「${nm}」` : null;
  },
  /* 通知：回傳要顯示的字；null = 這次不說 */
  rule(H, s, icon) {
    const S = H.sim, t = H.t, L = H.toasts, M = H.td || (H.td = { at: {}, tier: null }), seen = S.s.seen, every = (k, sec) => { if (M.at[k] !== undefined && t - M.at[k] < sec) return false; M.at[k] = t; return true; }, busy = L.length > 1; let m;
    /* 好幾把武器一起升階（管家會一次升到頂）：併成一則 */
    if ((m = /^(.+?) ([1-5]) 階：/.exec(s)) && WEAPONS.some(w => w.name === m[1])) { const T = M.tier && t - M.tier.t < 15 ? M.tier : M.tier = { n: 0, set: new Set() }; T.t = t; T.n++; T.set.add(m[1]); if (T.n < 3) return s; for (let i = L.length - 1; i > 0; i--) if (/ [1-5] 階：|把武器變強了/.test(L[i].s)) L.splice(i, 1); return (T.set.size > 1 ? T.set.size + ' 把武器變強了' : m[1] + '升到 ' + m[2] + ' 階') + '，按「武器」看'; }
    if (/^可以選一條路了/.test(s)) return M.tier && M.tier.n > 2 || !every('path', 90) ? null : s;
    if (/^任務完成！/.test(s)) { for (let i = L.length - 1; i > 0; i--) if (/^任務完成！/.test(L[i].s)) L.splice(i, 1); return s; }
    if (/店員報到，自己會賣$/.test(s)) { seen.td_c = (seen.td_c || 0) + 1; return seen.td_c > 1 ? null : s; }
    if (/鋪開張了！$/.test(s)) { seen.td_o = (seen.td_o || 0) + 1; return seen.td_o > 2 ? null : s; }
    if (S.s.kills < 10 && !S.s.camp && /^(每一區都有自己的工人|搬肉工有空就堆冰牆|刀夠用了，鐵匠開始磨刀|隊伍滿了，後備)/.test(s)) return null; /* 一開始要記的已經夠多；隊伍頁都查得到 */
    if (/^(到一半了|就差一點|整場沒被打到)/.test(s) && typeof PACE !== 'undefined' && !PACE.open(S, 'fit')) return null; /* 造型還沒開，說了也看不懂 */
    if (/^貴客來了/.test(s)) return !busy && every('vip', 150) ? s : null; if (/^釣魚工帶回/.test(s)) return !busy && every('fisher', 90) ? s : null; if (/^只差木材了/.test(s)) return every('wood', 240) ? s : null; if (/^極光出現了/.test(s)) return !busy && every('aur', 420) ? s : null;
    if (busy && /^金毛雪兔跑來了|^新菜 | [0-9]+ 層$| [0-9]+ 級$/.test(s)) return null; return s;
  },
};
if (typeof Hud !== 'undefined' && !TIDY.on) {
  TIDY.on = 1; const wrap = (C, k, f) => { const o = C.prototype[k]; if (o) C.prototype[k] = function (...a) { return f.call(this, o, a); }; };
  wrap(Hud, 'toast', function (o, a) { if (typeof a[0] === 'string') { let s = a[0]; try { s = TIDY.rule(this, s, a[1]); } catch (e) { s = a[0]; } if (s === null) return; a[0] = s; } return o.apply(this, a); });
  wrap(Sim, 'goal', function (o, a) { const g = o.apply(this, a); if (g && g.txt === '繼續砍') { let n = null; try { n = TIDY.next(this); } catch (e) { /* 照舊 */ } if (n) g.txt = n; } return g; });
  /* 教走路：手機的版面把這段拿掉了。真的走了一小段才收起來，不小心碰到不算 */
  wrap(Hud, 'bottom', function (o, a) {
    const S = this.sim, s = S.s, [c, w, h] = a, p = S.p, mv = s.seen.move, tch = !s.kills && s.time < 240 && !s.seen.td_w; if (tch) s.seen.move = 1; try { o.apply(this, a); } finally { if (tch) { if (mv) s.seen.move = mv; else delete s.seen.move; } } if (!tch || this.modal || this.panel !== null) return;
    const q = this.tdP || (this.tdP = [p.x, p.z, 0]); q[2] += Math.min(1, Math.hypot(p.x - q[0], p.z - q[1])); q[0] = p.x; q[1] = p.z; if (q[2] > 3) { s.seen.td_w = 1; return; } if (this.joy) return;
    const x = w / 2, y = h * (h < 520 ? .72 : .74), k = (this.t * .55) % 1, e = k < .7 ? 1 - Math.pow(1 - k / .7, 3) : 1; c.save(); c.globalAlpha = .9; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, h < 520 ? 30 : 44, 0, 7); c.stroke(); c.globalAlpha = k > .85 ? (1 - k) / .15 * .95 : .95; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - e * (h < 520 ? 22 : 34), h < 520 ? 14 : 19, 0, 7); c.fill(); c.globalAlpha = 1; this.T(c, this.keys ? '按住滑鼠拖曳，或用方向鍵走路' : '按住畫面往上拖，走過去砍肉', x, y + (h < 520 ? 50 : 74), h < 520 ? 16 : 19, '#fff', 'center', 900, [INK, 6]); c.restore();
  });
}
