'use strict';
/* 砍到天荒地凍 — 用途提示：走近一間店、一座設施，頭上冒出一塊小牌子，寫「這是什麼、對你有什麼用」。
   PLACE 是全遊戲唯一一份地點說明（名字、圖示、一句話、位置），小地圖和選單也請讀這裡，同一個地方才不會有兩種說法。
   放在 facilities、auto、camps 和其他零件後面、main.js 前面。拿掉這個檔案，遊戲跟原本一樣。 */
const PLACE = (() => {
  const L = [], by = {}; let CHEST_S = null, KING_S = null;
  /* id 固定不要改（看過幾次是照 id 記的）。at: S => [[x, z], …] 第一個是建築，後面是站的位置；h 牌子要多高；on 什麼時候在 */
  const add = d => { if (by[d.id]) L[L.indexOf(by[d.id])] = d; else L.push(d); by[d.id] = d; return d; };
  const P = (id, name, icon, h, pos, on, say, more) => add({ id, name, icon, h, at: () => pos().filter(q => q && Number.isFinite(q[0])), on, say: typeof say === 'function' ? say : () => say, ...more });
  const M = MAP, pad = k => S => !!S.s.pads[k];

  /* ---- 營地 ---- */
  P('store', '冰磚肉庫', 'store', 2.6, () => [M.store, M.storeIn], pad('store'), S => S.s.pads.hauler ? '背上的肉放這裡，搬肉工也會送來' : '背上的肉放這裡存起來');
  P('vein', '冰鐵礦', 'miner', 2.2, () => [M.vein], pad('furnace'), S => S.s.pads.miner ? '礦工在挖，你站著也能一起敲' : '站在旁邊敲礦，拿去熔爐');
  P('furnace', '熔爐', 'furnace', 3.4, () => [M.furnace, M.furIn], pad('furnace'), S => S.s.pads.forest ? '冰鐵礦煉成鐵錠，加木頭煉更快' : '把冰鐵礦煉成鐵錠');
  P('anvil', '打刀鐵砧', 'anvil', 2, () => [M.anvil, M.anvIn], pad('anvil'), S => S.s.pads.smith ? '鐵匠把鐵錠打成菜刀' : '拿鐵錠過來，站著就會打成菜刀');
  P('rack', '菜刀架', 'cleaver', 2, () => [M.rack], S => S.s.pads.table && !S.s.pads.courier, '拿菜刀，送去招募桌');
  P('table', '招募桌', 'recruit', 2.2, () => [M.table, M.tblIn], pad('table'), '一把菜刀換一名隊員，幫你打巨獸');
  P('stall', '升級攤', 'up', 2.6, () => [M.stall, M.stallIn], pad('stall'), '花肉、木材、銀魚幣，買升級變強');
  P('pot', '大火鍋', 'pot', 2.6, () => [M.fire], pad('hauler'), '每煮高一級，肉價和銀魚幣都提高', { up: 'pot' });
  P('totem', '圖騰柱', 'totem', 3, () => [M.totem], S => S.s.pads.tower && S.s.pads.jack, '用木材疊高，全隊攻擊力提高', { up: 'totem' });
  P('gong', '開飯鑼', 'gong', 4.3, () => [M.gong], pad('gong'), '走過去敲一下，全員加速');
  P('tower', '弩手瞭望台', 'bow', 4.6, () => [M.tower], pad('tower'), '弩手會自己射巨獸');
  P('gun', '槍匠鋪', 'gun', 2.8, () => [M.gun], pad('gun'), '你拿到了獵槍，隊員也能拿槍');
  P('butler', '管家小屋', 'butler', 3, () => [M.butler], pad('butler'), '管家自動幫你買升級、蓋東西');
  /* ---- 林場 ---- */
  P('shed', '木料棚', 'log', 2.8, () => [M.shed, M.shedIn], pad('forest'), S => S.s.pads.jack ? '木頭放這裡，伐木工也會送來' : '砍下來的木頭放這裡存起來');
  /* ---- 烤肉市集 ---- */
  P('grill', '烤肉攤', 'dish', 2.4, () => [M.grill, M.grillIn], pad('market'), S => S.s.pads.runner ? '送肉工會送肉來，自動烤' : '把背上的肉放上來烤');
  P('counter', '上菜櫃台', 'steak', 2.2, () => [M.counter, M.cntIn], pad('market'), S => S.s.pads.waiter ? '跑堂上菜收錢，銀魚幣自動進來' : '把烤好的端過來，旁邊可以收錢');
  P('menu', '市集菜單', 'cake', 2, () => [M.menuB], pad('waiter'), '換更貴的菜，每份多賺銀魚幣', { up: 'menu' });
  P('pond', '冰釣池', 'fish', 1.8, () => [M.pond], pad('pond'), '站在池邊釣魚，賣成銀魚幣');
  P('wheel', '獎品轉盤', 'wheel', 3.8, () => [M.wheel, M.wheelIn], pad('wheel'), '花銀魚幣轉一次，每格都有獎');
  /* ---- 商店街 ---- */
  const GOOD = ['鮮肉', '柴火', '熱湯', '刀具', '毛帽', '冰雕'];
  SHOPS.forEach((d, i) => P('shop' + i, d.name, d.icon, 2.9, () => [[d.x, d.z], [d.x, d.z - 1.6]], S => S.s.pads.street && S.s.shop[i].o, S => !S.s.shop[i].h ? '站到櫃台後面，賣' + GOOD[i] + '換銀魚幣' : S.s.pads.cashier ? '自動賣' + GOOD[i] + '，村莊升級店就會變大' : '店員在賣' + GOOD[i] + '，記得來收錢', { up: 'sl' + i, up2: 'sh' + i, wide: 1 }));
  P('light', '工程燈塔', 'star', 5, () => [M.light], S => S.s.pads.street && S.workN > 0, '村莊升得越高，燈塔就越高');
  /* ---- 練習場、入口 ---- */
  if (typeof DMY !== 'undefined') P('yard', '練習場', 'cleaver', 2, () => { const y = M.yard; return y && y.path ? [y.path[0]] : []; }, S => !!M.yard && !!S.D, () => { const a = typeof MM !== 'undefined' && MM.areas().find(q => q.kind === 'yard'); return a && typeof a.say === 'string' && a.say.length <= 18 ? a.say : '稻草人打不倒，放心試武器和大招'; });
  for (let i = 0; i < 4; i++) add({ id: 'gate' + i, get name() { const g = (M.gates || [])[i]; return g ? g.name : ''; }, icon: 'claws', h: 2.4, area: 1, at: () => { const g = (M.gates || [])[i]; return g ? [g.door, g.muster] : []; }, on: S => { const g = (M.gates || [])[i]; return !!g && (!g.need || !!S.s.pads[g.need]); }, say: S => (M.gi || 0) === i && S.b.st !== 'dead' ? '巨獸就在裡面，打倒牠拿肉' : '巨獸有時會改從這裡來' });
  /* ---- 設施：說明直接用設施自己的那一句 ---- */
  if (typeof FACS !== 'undefined') for (const d of FACS) {
    if (d.stops) ['camp', 'forest', 'market', 'street'].forEach(a => P('f_' + d.id + '_' + a, FAC_CAR.NAME[a] + '纜車站', d.icon, 3.6, () => { const k = d.id + '_' + a, p = FAC.at(k); return p ? [[p.x, p.z], FAC.front(k)] : []; }, S => !!S.s.pads[d.pid] && (a === 'camp' || !!S.s.pads[a]), '坐上去，一下就到別的區', { see: 'f_' + d.id, kin: a !== 'camp' }));
    else P('f_' + d.id, d.name, d.icon, (d.ty || 2.9) + .95, () => { const p = FAC.at(d.id); return p ? [[p.x, p.z], FAC.front(d.id)] : []; }, S => !!S.s.pads[d.pid], ({ med: '被打飛的隊員包紮好，會自己歸隊', port: '派船出海載貨，關掉遊戲也會繼續' })[d.id] || d.desc);
  }
  /* 還沒併進來的零件：有檔案才會出現 */
  if (typeof CHEST !== 'undefined') P('chest', '武器寶箱', 'w:axe@2', 2.8, () => [CHEST.spot(CHEST_S)], S => { CHEST_S = S; return CHEST.open(S); }, '餵牠鯛魚燒，吐出更強的武器');
  if (typeof TK !== 'undefined') P('king', '樹王', 'tree', 6.5, () => KING_S && KING_S.K ? [[KING_S.K.x, KING_S.K.z]] : [], S => { KING_S = S; return !!S.s.pads.forest && !!S.K; }, '一直砍到倒，噴一大堆木頭');
  /* 進到一塊新地方時說一次 */
  const AREA = { camp: ['營地', 'camp', '收肉、打刀、招隊員，變強都在這裡'], forest: ['林場', 'tree', '砍樹拿木材，蓋房子和升級要用'], market: ['烤肉市集', 'dish', '把肉烤熟賣給客人，換銀魚幣'], street: ['商店街', 'shop', '開店賺銀魚幣，店越大賺越多'] };

  /* 腳下這塊地的名字和用途：有小地圖就讀小地圖的，兩邊才會一樣 */
  const area = S => { const k = Lay.cell(S.p.x, S.p.z), d = Lay.kind(k); if (!AREA[d]) return { k, A: null }; const a = typeof MM !== 'undefined' && MM.where && MM.where(S); if (a) { const t = typeof a.say === 'function' ? a.say(S) : a.say; return { k, A: t ? [a.name, a.icon, t] : null }; } return { k: d, A: AREA[d] }; };
  /* 手機上只有一行，用更短的說法；沒寫的取第一個逗號前面 */
  const SHORT = { store: '肉放這裡', vein: '站旁邊敲礦', furnace: '煉鐵錠', anvil: '打菜刀', rack: '拿菜刀去招募桌', table: '菜刀換隊員', stall: '買升級變強', pot: '肉價和銀魚幣提高', totem: '全隊攻擊力提高', gong: '敲一下全員加速', tower: '弩手自動射巨獸', gun: '拿獵槍', butler: '自動幫你買升級', shed: '木頭放這裡', grill: '把肉放上來烤', counter: '上菜收錢', menu: '換更貴的菜', pond: '站旁邊釣魚', wheel: '花銀魚幣轉獎品', light: '看大工程進度', yard: '試武器和大招', chest: '餵鯛魚燒，武器變強', king: '砍倒噴一堆木頭', f_train: '選操練，全隊變強', f_med: '隊員自動治好', f_cara: '多的素材換缺的', f_lab: '研究新本事', f_kennel: '夥伴做事更快', f_tavern: '請高手幫打 90 秒', f_stage: '定時帶來客人', f_green: '種東西對付獸王', f_snowman: '雪人替隊員挨打', f_board: '巨獸變強，多拿獎', f_port: '派船出海載貨', f_cart: '坐去別的區' }, SA = { '打鐵區': '敲礦、煉鐵、打菜刀', '村子': '放肉、招隊員、升級', '林場': '砍樹拿木材', '市集': '烤肉、釣魚、轉轉盤', '商店街': '開店賺銀魚幣' };
  const cut = t => { const j = t.search(/[，；。]/); return j > 3 ? t.slice(0, j) : t; };
  const brief = (S, d) => d.short || (/^shop/.test(d.id) ? cut(d.say(S)) : SHORT[d.see || d.id] || cut(d.say(S))), briefA = A => SA[A[0]] || cut(A[2]);
  /* 看過幾次：一個 id 一個字，寫成一串，存檔不會變胖。順序只能往後加 */
  const ORD = 'store vein furnace anvil rack table stall pot totem gong tower gun butler shed grill counter menu pond wheel shop0 shop1 shop2 shop3 shop4 shop5 light yard gate0 gate1 gate2 gate3 f_train f_cart f_med f_cara f_lab f_kennel f_tavern f_stage f_green f_snowman f_board f_port @camp @forest @market @street chest king @camp2 @camp3 @camp4'.split(' ');
  const seen = (S, id) => { const i = ORD.indexOf(id), t = S.s.seen.hn; return i < 0 || typeof t !== 'string' ? (S._hn && S._hn[id]) || 0 : +t[i] || 0; };
  const mark = (S, id) => { const i = ORD.indexOf(id), n = Math.min(9, seen(S, id) + 1); if (i < 0) { (S._hn = S._hn || {})[id] = n; return; } const t = (typeof S.s.seen.hn === 'string' ? S.s.seen.hn : '').padEnd(i + 1, '0'); S.s.seen.hn = t.slice(0, i) + n + t.slice(i + 1); };
  const list = S => L.filter(d => { try { return d.on(S) && d.at(S).length > 0; } catch (e) { return false; } }).map(d => ({ id: d.id, name: d.name, icon: d.icon, say: d.say(S), x: d.at(S)[0][0], z: d.at(S)[0][1], kin: !!d.kin }));
  return { L, by, add, AREA, area, seen, mark, list, brief, briefA, NEAR: 3.7, FAR: 4.9, MAX: 2 };
})();
/* 晚載入的零件排隊登記：(globalThis.PLACEQ = globalThis.PLACEQ || []).push(P => P.add({ id, name, icon, h, at: S => [[x, z]], on: S => true, say: S => '一句話' })) */
{ const Q = globalThis.PLACEQ || []; for (const f of Q) f(PLACE); globalThis.PLACEQ = { push: f => f(PLACE) }; }

if (typeof Hud !== 'undefined') {
  const H = Hud.prototype, wrap = (k, f) => { const o = H[k]; if (o) H[k] = function (...a) { return f.call(this, o, ...a); }; };
  /* 現在該說哪一個。只挑最近的；已經在說的要走遠一點、或別家明顯更近才換，才不會跳來跳去 */
  H.hintNew = function (q, id) { return PLACE.seen(this.sim, id) < PLACE.MAX && this.t - (q.last[id] === undefined ? -999 : q.last[id]) > 60; };
  H.hintPick = function () {
    const S = this.sim, p = S.p, q = this.hq || (this.hq = { d: null, a: 0, t: 0, ct: 0, pos: null, area: null, at: 0, last: {}, cell: null });
    const off = this.panel !== null || this.modal || this.title || p.stun > 0 || (S.F && S.F.ride) || Lay.inYard(p.x, p.z) || this.hTtl || !S.s.pads.store || (S.fs && S.fs.near) || this.hintBusy(q); if (off) return { q, off: 1 };
/* 旁邊是還沒蓋的踏板：它自己有說明，讓給它。擴店、火鍋、圖騰、菜單的踏板只寫漲多少，照樣說用途 */ const pd = this.hintPad, own = pd && PLACE.L.find(k => k.up === pd || k.up2 === pd); if ((pd && !own) || p.aim === 'tree' /* 正在砍樹 */) return { q, d: null, off: 0 }; const pa = own && S.padList().find(k => k.id === pd);
    const open = S.F && S.F.open && 'f_' + S.F.open; let b = null, bd = 1e9, cur = 1e9; for (const d of PLACE.L) { if (!d.on(S) || (d !== q.d && !this.hintNew(q, d.see || d.id))) continue; let m = 1e9; for (const [i, a] of d.at(S).entries()) m = Math.min(m, Math.hypot(p.x - a[0], p.z - a[1]) - (d.wide || i ? 0 : .5)); if (d === own && pa) m = Math.min(m, Math.hypot(p.x - pa.at[0], p.z - pa.at[1]) + .9); if (d === q.d) cur = m; if (m < bd) { bd = m; b = d; } }
    if (open && b && b.id === open) return { q, d: null }; if (q.d && q.d !== b && cur < PLACE.FAR && bd > cur - .7) return { q, d: q.d }; return { q, d: b && bd < (b === q.d ? PLACE.FAR : PLACE.NEAR) ? b : null };
  };
  /* 打架的時候一句都不說：在戰場裡、獸王還在、正在連砍或剛被打，停手兩秒後才算打完 */
  H.hintBusy = function (q) { const S = this.sim, p = S.p, b = S.b, on = Lay.inF(p) || (b.info.boss && b.st !== 'dead') || p.combo > 0 || p.hurt > 0 || p.aim === 'beast' || !!(S.wld && S.wld.on); if (on) q.fT = this.t; return on || this.t - (q.fT === undefined ? -9 : q.fT) < 2; };
  /* 找空位：不蓋按鈕、主角、價格牌、目標字。先試建築頭上，再試下面和兩旁 */
  H.hintSpot = function (x, y0, y1, W, h0, w, h) {
    const p = this.sim.p, O = this.hits.filter(k => k.fn).map(k => [k.x, k.y, k.w, k.h]), a = this.P(p.x, 1.9, p.z), e = this.P(p.x, 0, p.z); const me = O.length; O.push([a[0] - 26, a[1], 52, e[1] - a[1] + 12]); for (const k of ['ptR', 'fdR', 'gR', 'edR', 'scR']) if (this[k]) O.push(this[k]);
    const top = this.safe.t + (h < 480 ? 126 : w >= 820 ? 138 : 152), bot = h - this.safe.b - 20, hit = (X, Y) => { let s = 0; for (const [i, q] of O.entries()) { const ox = Math.min(X + W + 4, q[0] + q[2]) - Math.max(X - 4, q[0]), oy = Math.min(Y + h0 + 4, q[1] + q[3]) - Math.max(Y - 4, q[1]); if (ox > 0 && oy > 0) s += ox * oy * (i === me ? .3 : 1); } /* 稍微碰到主角沒關係 */ return s; };
    const cx = v => clamp(v, W / 2 + 8, w - W / 2 - 8) - W / 2, cy = v => clamp(v, top, bot - h0); let b = { x: cx(w / 2), y: top, i: 4 }, bs = 1e9; for (const [i, [X, Y]] of [[cx(x), cy(y0 - h0 - 9)], [cx(x), cy(y1 + 10)], [cx(e[0]), cy(e[1] + 16)], [cx(e[0]), cy(a[1] - h0 - 14)], [cx(x), cy(top)], [cx(e[0] - 55), cy(a[1] - h0 - 14)], [cx(e[0] + 55), cy(a[1] - h0 - 14)], [cx(e[0] - 90), cy(e[1] + 16)], [8, cy(y0 - h0)], [8, cy(e[1] + 16)], [8, cy(top + 40)], [w - W - 84, cy(y0 - h0)], [w - W - 84, cy(top)]].entries()) { const g = hit(X, Y), s = g + (g > 700 ? 5000 : 0) + i * 6 + Math.abs(X + W / 2 - x) + (i ? 8 : 0); if (s < bs) { bs = s; b = { x: X, y: Y, i, bad: g > 700 }; } } return b;
  };
  H.drawHint = function (c, w, h) {
    this.hintR = null; const r = this.hintPick(), q = r.q, S = this.sim, dt = Math.min(.1, Math.max(0, this.t - (q.lt === undefined ? this.t : q.lt))); q.lt = this.t; if (r.off) { q.d = null; q.a = 0; q.area = null; return; }
    const slim = w < 700 || h < 560, LEN = slim ? 3.6 : 5.5, say = id => { q.last[id] = this.t; PLACE.mark(S, id); };
    /* 走過一塊地的邊界：先說這是哪裡，兩三秒就收。每塊地一共兩次 */
    const { k: cell, A: Z } = PLACE.area(S); if (cell !== q.cell) { const was = q.cell; q.cell = cell; if (was && Z && this.hintNew(q, '@' + cell)) { q.area = Z; q.aid = '@' + cell; q.at = 0; q.am = 0; q.d = null; q.a = 0; q.pos = null; } }
    if (q.area) { q.at += dt; if (q.at > 2.9) { q.area = null; q.pos = null; } }
    if (q.area) { const A = q.area, a = Math.min(1, q.at * 6, (2.9 - q.at) * 4), o = { icon: A[1], name: A[0], a, area: 1, q }; if (slim) this.hintLine(c, w, h, { ...o, say: PLACE.briefA(A) }); else this.hintBox(c, w, h, { ...o, say: A[2] }); if (this.hintR) { if (!q.am && q.at > .25) { q.am = 1; say(q.aid); } } else if (q.am || q.at > .8) { q.area = null; q.pos = null; } return; }
    /* 換一家：先淡出再淡入；跑過去沒停的不跳。真的畫出來才算一次；說了就至少留一秒半，看得完 */ if (q.d && r.d !== q.d && q.t < 1.5) r.d = q.d;
    if (r.d !== q.d) { q.ct = r.d ? q.ct + dt : 0; q.a = Math.max(0, q.a - dt * 7); if (q.a <= 0 && (q.ct > .3 || !r.d)) { q.d = r.d; q.t = q.ct = q.m = 0; q.pos = null; } } else if (q.d) { q.t += dt; q.a = q.t > LEN ? Math.max(0, q.a - dt * 4) : Math.min(1, q.a + dt * 6); if (q.t > LEN && q.a <= 0) { q.d = null; q.pos = null; return; } }
    const d = q.d, did = () => { if (this.hintR && !q.m && q.a > .9) { q.m = 1; say(d.see || d.id); } else if (!this.hintR && q.m) { q.d = null; q.a = 0; q.pos = null; } /* 中途沒位置就收，不要一閃一閃 */ }; if (!d || q.a <= 0) return; if (slim) { this.hintLine(c, w, h, { icon: d.icon, name: d.name, say: PLACE.brief(S, d), a: q.a, q }); did(); return; }
    const A = d.at(S), at = d.area ? A.reduce((m, n) => Math.hypot(n[0] - S.p.x, n[1] - S.p.z) < Math.hypot(m[0] - S.p.x, m[1] - S.p.z) ? n : m, A[0]) : A[0]; if (!at) return; const u = this.P(at[0], d.h, at[1]), v = this.P(at[0], 0, at[1] + .9); if (!Number.isFinite(u[0] + u[1] + v[1])) return;
    this.hintBox(c, w, h, { icon: d.icon, name: d.name, say: d.say(S), a: q.a, x: u[0], y0: u[1], y1: v[1], q }); did();
  };
  /* 手機：上面一行小字，在任務那行下面、主角頭上，不碰拇指那邊；沒有空位就不畫 */
  H.hintLine = function (c, w, h, o) {
    const q = o.q, hh = 28, mx = Math.min(w - 24, 300); this.font(c, 14, 900); const nw = c.measureText(o.name).width; this.font(c, 13, 800); const W = Math.min(mx, nw + c.measureText(o.say).width + 52), s2 = typeof SLIM !== 'undefined' && SLIM.on(w, h), y0 = s2 ? SLIM.frame(this, w).slot + 34 : this.safe.t + (h < 560 ? 84 : 150), e = this.P(this.sim.p.x, 1.9, this.sim.p.z), y1 = Math.min(h * .42, e[1] - 6) - hh;
    const O = this.hits.filter(k => k.fn).map(k => [k.x, k.y, k.w, k.h]); for (const k of ['ptR', 'fdR', 'gR', 'edR', 'scR', 'dmR']) if (this[k]) O.push(this[k]); const free = (x, y) => y >= y0 && y <= y1 && !O.some(k => x < k[0] + k[2] + 3 && x + W + 3 > k[0] && y < k[1] + k[3] + 3 && y + hh + 3 > k[1]);
    let R = q.pos && free(q.pos.x, q.pos.y) ? q.pos : null; if (!R) for (let y = y0; y <= y1 && !R; y += 6) for (const x of [(w - W) / 2, 12, w - W - 12]) if (free(x, y)) { R = { x, y }; break; } if (!R) return; q.pos = R;
    const { x, y } = R; c.save(); c.globalAlpha = o.a; c.fillStyle = o.area ? 'rgba(53,47,99,.86)' : 'rgba(255,247,233,.95)'; c.strokeStyle = o.area ? SUN : INK; c.lineWidth = 2; rr(c, x, y, W, hh, 14); c.fill(); c.stroke(); this.I(c, o.icon, x + 17, y + 14, 21); this.fit(c, o.name, x + 31, y + 14.5, 14, o.area ? SUN : INK, 'left', 900, W * .5); this.fit(c, o.say, x + 39 + Math.min(nw, W * .5), y + 14.5, 13, o.area ? '#fff' : '#5b5488', 'left', 800, W - 49 - Math.min(nw, W * .5)); c.restore(); this.hintR = [x, y, W, hh];
  };
  H.hintBox = function (c, w, h, o) {
    const k = clamp(w / 390, .9, 1.12), ns = 15.5 * k, ss = 13 * k, ic = 25 * k, mx = Math.min(w - 110, 236 * k); this.font(c, ss, 800); let L = []; if (o.say) { if (c.measureText(o.say).width <= mx - 24) L = [o.say]; else { let cut = -1, bd = 1e9; [...o.say].forEach((ch, i) => { if ('，：、'.includes(ch) && Math.abs(i + 1 - o.say.length / 2) < bd) { bd = Math.abs(i + 1 - o.say.length / 2); cut = i + 1; } }); if (cut < 0 || cut > o.say.length - 2) cut = Math.ceil(o.say.length / 2); L = [o.say.slice(0, cut), o.say.slice(cut)]; } }
    let W = 0; for (const s of L) W = Math.max(W, c.measureText(s).width); this.font(c, ns, 900); const nw = c.measureText(o.name).width + ic + 6 * k; W = Math.min(mx, Math.max(W, nw) + 26 * k); const hh = 31 * k + L.length * 18 * k + (L.length ? 6 * k : 0);
    let R; if (o.area) { R = this.hintSpot(w / 2, h * .2, h * .2, W, hh, w, h); } else { const q = o.q; const n = this.hintSpot(o.x, o.y0, o.y1, W, hh, w, h); if (!q.pos || Math.hypot(n.x - q.pos.x, n.y - q.pos.y) > 90) { if (q.pos && !(q.mv > .25)) { q.mv = (q.mv || 0) + 1 / 60; R = q.pos; } else { q.pos = n; q.mv = 0; R = n; } } else { q.mv = 0; q.pos = { ...n, x: lerp(q.pos.x, n.x, .3), y: lerp(q.pos.y, n.y, .3) }; R = q.pos; } }
    if (R.bad) return; /* 真的沒空位就不畫，不蓋按鈕 */ const x = R.x, y = R.y + (1 - o.a) * 7; c.save(); c.globalAlpha = o.a; c.fillStyle = o.area ? 'rgba(53,47,99,.92)' : PAPER; c.strokeStyle = o.area ? SUN : INK; c.lineWidth = 2.5; rr(c, x, y, W, hh, Math.min(16 * k, hh / 2)); c.fill(); c.stroke();
    if (!o.area && R.i === 0 && o.x > x + 18 && o.x < x + W - 18) { c.fillStyle = PAPER; c.beginPath(); c.moveTo(o.x - 7, y + hh - 1.5); c.lineTo(o.x, y + hh + 8); c.lineTo(o.x + 7, y + hh - 1.5); c.fill(); c.stroke(); c.fillRect(o.x - 6, y + hh - 4, 12, 3.6); }
    const nx = x + W / 2 - nw / 2; this.I(c, o.icon, nx + ic / 2, y + 16.5 * k, ic); this.T(c, o.name, nx + ic + 6 * k, y + 17 * k, ns, o.area ? SUN : INK, 'left', 900); L.forEach((s, i) => this.fit(c, s, x + W / 2, y + (39 + i * 18) * k, ss, o.area ? '#fff' : '#5b5488', 'center', 800, W - 18 * k)); c.restore(); this.hintR = [x, y, W, hh];
  };
  /* 正在看哪塊踏板：要蓋新東西時踏板自己有說明，這裡就不說；擴店、火鍋、圖騰、菜單的踏板只寫漲多少，照樣說用途 */
  wrap('padTag', function (o, ...a) { this.hintPad = null; o.apply(this, a); if (this.ptR) this.hintPad = this.tagId; });
  wrap('draw', function (o, ...a) { this.hTtl = !!(this.title || this.pcB); o.apply(this, a); });
  wrap('drawToasts', function (o, c, w, h) { this.drawHint(c, w, h); o.call(this, c, w, h); });
  /* 消息不要蓋到牌子 */
  wrap('newsSpot', function (o, ...a) { const R = this.hintR; if (!R) return o.apply(this, a); this.hits.push({ x: R[0], y: R[1], w: R[2], h: R[3], fn: () => { } }); const r = o.apply(this, a); this.hits.pop(); return r; });
  /* 補給的說明卡在哪裡，別疊上去 */
  wrap('drawSup', function (o, ...a) { this.scR = null; o.apply(this, a); });
  wrap('supCard', function (o, c, w, h, L, A, row, r) { o.call(this, c, w, h, L, A, row, r); const q = this.supI && this.supI.t > this.t && this.supI.q, a = q && A[q.id]; if (!a) return; const W = row ? 250 : Math.min(224, a[0] - 52); this.scR = row ? [clamp(a[0] - W / 2, 8, w - W - 8), a[1] - r - 132, W, 128] : [a[0] - 44 - W, clamp(a[1] - 50, 200, h - 246), W + 12, 116]; });
}
/* 小地圖裡已經蓋好的東西，用途也寫同一句（店家留著地圖自己的「每份賣多少」） */
if (typeof MM !== 'undefined' && MM.things) { const o = MM.things, id = { market: 'grill' }; MM.things = S => { const L = o(S); for (const q of L) { if (!q.on) continue; const d = PLACE.by[id[q.id] || q.id.replace(/^f_cartcart_/, 'f_cart_')]; if (d && !d.wide) { try { q.desc = d.say(S); } catch (e) { /* 留原本的 */ } } } return L; }; }
