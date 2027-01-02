/* 砍到天荒地凍 — 遊戲規則（不碰畫面，可在 Node 裡快轉測試） */
'use strict';

/* 暫時換掉物件上的一個動作，用完還原：放回原型上的那一個。用 delete 會讓整個物件變慢 */
const undo = (o, k) => { o[k] = Object.getPrototypeOf(o)[k]; };
const R = Math.random, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const angLerp = (a, b, t) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * t; };
const upById = Object.fromEntries(UPS.map(u => [u.id, u])), perkById = Object.fromEntries(PERKS.map(u => [u.id, u])), padById = Object.fromEntries(PADS.map(u => [u.id, u]));

function freshState() {
  return { v: 1, meat: 0, coin: 0, wood: 0, bone: 0, totem: 0, menu: 0, fish: [], wep: 'blade', adj: 1, stage: 0, hpFrac: 1, pads: {}, paid: {}, up: {}, perk: {}, pot: 0, stock: { ore: 0, fin: 0, ain: 0, blade: 0, tbl: 0, raw: 0, dish: 0, cnt: 0, cash: 0, fuel: 0 },
    own: {}, fighters: 0, made: 0, sold: 0, kills: 0, camp: 0, best: 0, time: 0, earned: 0, bonesEver: 0, rate: { m: 0, c: 0, w: 0 }, shop: SHOPS.map(() => ({ o: 0, h: 0, l: 0, st: 0, cash: 0 })), star: 0, rank: 0, pick: 0, boon: {}, qs: [], miss: 0, trait: 0, work: {}, hv: 3, ec: -1, res: { meat: 0, coin: 0, wood: 0 }, tgt: null, set: { snd: true, auto: true, keep: 0, dir: 0 }, seen: {}, t: 0 };
}

const COL_PADS = ['store', 'furnace', 'anvil', 'table', 'stall', 'gong', 'cata', 'butler', 'gun', 'forest', 'tower', 'jack', 'street', 'market', 'pond', 'wheel'];
class Sim {
  constructor(state, ev) {
    /* 先把身上會有的欄位一次排好。以前一路零零散散加上去，又常常刪掉，瀏覽器就改用「翻字典」的慢方法存這個東西，每讀一個數字都要查一次、每寫一個小數都要丟一塊垃圾 */
    this.ev = this.raw0 = this.ow = this.owIn = this.owC = this.owDone = this.owK = this.hd = this._rm = this._aurIn = this.Z = this.qB = this.qT = this.qCall = this.pcT = this.bu = this.fsS = this.fsOp = this.zn = this._znK = this.wld = this.wlR = this.chN = this.chT = this.chR = this.chIn = this.au = this.K = this.F = this.D = this._abq = this.LS = this._lk = this.U2 = this.flatT = this.A = this.cw = this._crK = this.before = this.s = this.bh = this.sc = this.colN = this.time = this.inAir = this.bankPop = this._c = this.pw = this.bowT = this.items = this.logs = this.logAir = this.inW = this.flyers = this.hazards = this.fighters = this.workers = this.recruits = this.cust = this.shots = this.gone = this.fell = this.lost = this.bonesD = this.pets = this.supCd = this.fs = this.fh = this.wh = this.might = this.rush = this.rushT = this.vipT = this.p = this.frenzy = this.gongCd = this.hare = this.hareT = this.recT = this.custT = this.cataT = this.buyT = this.furT = this.griT = this.sellT = this.inM = this.inC = this.rateT = this.built = this.stallIn = this.trees = this.st = this.owPw = this.dN = this.dA = this.dE = this._en = this.b = this._et = this._kel = this._sp = this._fk = this._tkc = this._fitK = this.fT = this.fI = this.fG = this.fH = this.fB = this.fb = this.wlC = this._znB = this._cT = this._cS = this._colP = this._colS = this._colL = this._colG = this.colBuilds = this._dk = this._dq = this._dc = this._fb = this._fc = this._tkd = this._cL = this._znG = this._fsK = this.fsShow = this.fsBack = this._mnO = this._mnD = this._mnDm = this._mnL = this._mnV = this._mnK = this.wlkT = this.aurE = this.aurS = this.aurT = this.aurD = this.aurP = this.bWait = this.tmA = this._nk = this._nEco = this.chC = this._fshK = this._fshQ = this._fshC = this.aurBack = this._mnN = this._owT = this.chW = this.held = this._znC = this._znCK = this._znD2 = this._gC = this._gIdx = this._grid = this.frostT = this.fsW = this.fsNear = this.fsStay = this.lostN = this.owT = this._crP = this.recG = this._pc = this._cc = this._claimsOn = this.owTA = this.burnT = this.tb = this.lastQ = this.qh = this.armT = this._lkN = this.lkS = this.lkP = this.fAll = this.chGT = this.chMv = this.chQ = this.chY = this.chX = this.qTk = this._mnW = this._mnM = this._mnU = this.tmT = this._tmk = this._bh = this.tdA = this.fSafe = this.chPg = this.fsHold = this.fsPause = this.fsOpened = this._eye = this._ac = this.noD = this.butl = this.tbi = this.bankC = this._znD = this.cataAct = this.qLast = this.chG = this.fOw = this.fHit = this.fOn = this.mS = this.elR = this.elT = this.pcBag = this._lh = this._l1 = this.qA = this._abk = this._abn = this._bg = this._bt = this._crR = this._crV = this._hn = this._kh = this._mnQ = this._mnX = this._mt = this._nb = this._nd = this._pa = this._pcMv = this._rt = this._tnC = this._tnK = this._tnO = this.ain = this.blade = this.cash = this.chA = this.chB = this.chFl = this.chOff = this.chP = this.chUp = this.cnt = this.dish = this.fin = this.fitOff = this.fsHi = this.fsMiss = this.fsNews = this.fsSL = this.fsSw = this.fsTk = this.fsZ = this.fuel = this.gHot = this.guide = this.ore = this.owOff = this.padLean = this.place = this.qDg = this.qHz = this.raw = this.ringT = this.silent = this.slow = this.tbl = this.towA = this.view = this.wepT = this.wlS = this.zoom = undefined;
    const f = ev || (() => { }); this.ev = (e, d) => { this.tally(e, d); f(e, d); }; for (const k of ['armor', 'breakBars', 'killBeast', 'dropSlice', 'layers', 'count', 'hurt', 'item', 'chip', 'invest', 'padList', 'weps', 'slots', 'wep', 'wtier']) undo(this, k); /* 這幾個動作常常被暫時換掉再還原：一開始就放在身上，第一次換的時候才不會讓全部的程式重新認識這個物件 */ this.raw0 = state; this.load(state || freshState()); }
  /* 舊存檔換到新曲線：等級、建築一個都不少；素材照「值幾片肉、幾份貨、幾根木頭」換算 */
  fromOld(s) {
    const L = id => (s.up || {})[id] || 0, K = id => (s.perk || {})[id] || 0, U = id => (OLDF[id] || UPS.find(u => u.id === id).f)(L(id)), Q = id => (OLDF[id] || PERKS.find(u => u.id === id).f)(K(id)), st = s.stage || 0, pot = s.pot || 0, tot = s.totem || 0, T = OLD.t, sh = s.shop || [];
    const o = { meat: s.meat || 0, coin: s.coin || 0, wood: s.wood || 0 }; for (const k in s.paid || {}) { const d = padById[k], c = k === 'totem' ? 'wood' : /^s[ohl]\d/.test(k) ? 'coin' : d && d.cur || 'meat'; o[c] += s.paid[k]; }
    const oM = Math.pow(1.2, st) * T(1.06, 1.25)(L('val')) * Math.pow(1.4, K('pval')) * Math.pow(1.15, pot), nM = beastInfo(st).val * U('val') * Q('pval') * OLDF.pot(pot);
    const oW = Math.pow(1.13, st) * T(1.08, 1.25)(L('axe')) * Math.pow(1.4, K('pval') / 2), nW = Math.pow(1 + BAL.logC[0] * st, BAL.logC[1]) * U('axe') * Math.sqrt(Q('pval'));
    let a = 1, b = 1; SHOPS.forEach((d, i) => { const q = sh[i]; if (q && q.o) { a += d.m * OLD.shop(q.l); b += d.m * OLDF.shop(q.l); } }); const oC = T(1.13, 1.3)(L('price')) * Math.pow(1.35, K('pcoin')) * Math.pow(1.08, pot) * a, nC = U('price') * Q('pcoin') * OLDF.potc(pot) * b;
    const m = Math.min(1, nM / oM), c = Math.min(1, nC / oC), w = Math.min(1, nW / oW), D = T(1.16, 1.6), pd = Math.pow(1.5, K('pdmg')) * Math.pow(1.07, tot) * (s.adj || 1), nd = Q('pdmg') * TOTEM.f(tot), hp = OLD.hp(st) / (beastInfo(st).hp / beastInfo(st).x / BAL.hp0 / (st % 5 === 4 ? BAL.bossHp : 1));
    const x = (D(L('dmg')) + 3 * D(L('adm')) * 1.3 * Math.pow(1.06, L('heat'))) * pd, y = (U('dmg') + 3 * U('adm') * U('heat')) * nd, bo = s.bone || 0; let cum = 0, n = 0, have = 0; const p0 = K('pdmg'); while (cum + Math.pow(1.6, p0 + n) <= bo && n < 200) { cum += Math.pow(1.6, p0 + n); have += costAt(PERKS[0], p0 + n); n++; }
    const rt = s.rate || {}, sc = s.stock || {}; return { ...s, hv: 3, paid: {}, meat: o.meat * m, coin: o.coin * c, wood: o.wood * w, bone: n > 6 ? Math.min(bo, Math.ceil(have * 1.2)) : bo, adj: Math.max(.35, x / y / hp), rate: { m: (rt.m || 0) * m, c: (rt.c || 0) * c, w: (rt.w || 0) * w }, stock: { ...sc, cash: (sc.cash || 0) * c }, shop: sh.map(q => ({ ...q, cash: (q.cash || 0) * c })), conv: st >= 8 ? 1 : 0 };
  }
  /* 經濟改版：等級、建築、獸骨一個都不動，只換錢、肉、木材的單位。
     作法是用舊價格從最便宜的開始買，看手上的錢能買到哪幾級，再算同樣那幾級的新價格加起來是多少，所以買得到的東西一樣多 */
  toEco() {
    const s = this.s, st = this.st, L = id => this.lv(id), K = id => this.plv(id), W = (id, a) => 1 + a * this.wl(id), c = this.camp, w0 = Math.pow(1 + BAL.logC[0] * s.stage, BAL.logC[1]), sum = f => s.shop.reduce((a, q, i) => a + (q.o ? SHOPS[i].m * f(q.l) : 0), 0) || 1;
    const oC = OLDF.price(L('price')) * OLDF.pcoin(K('pcoin')) * OLDF.potc(s.pot) * (1 + .03 * this.fishN()) * W('dock', .15) * (1 + .2 * this.bo('coin')) * (c.coin || 1), oM = OLDF.val(L('val')) * OLDF.pval(K('pval')) * OLDF.pot(s.pot) * W('cold', .15) * (1 + .2 * this.bo('meat')) * (c.meat || 1), oW = OLDF.axe(L('axe')) * Math.sqrt(OLDF.pval(K('pval'))) * W('saw', .2) * (1 + .25 * this.bo('wood')) * (c.wood || 1) * OLDF.pwood(K('pwood')), v = beastInfo(s.stage).val;
    const b0 = 1.2 + s.stage * .125, kr = { coin: Math.min(1, soft(b0, ECO.base.coin) * st.coinP * sum(l => st.coinK + shopMul(l)) / (b0 * oC * sum(OLDF.shop))), meat: Math.min(1, soft(v, ECO.base.meat) * st.meatMul / (v * oM)), wood: Math.min(1, soft(w0, ECO.base.wood) * st.woodMul / (w0 * oW)) };
    /* 每樣東西現在這一級的 [舊價, 新價]；once = 只買一次 */
    const item = (u, l, max, u0 = u, pd) => ({ l, max, old: k => Math.ceil(rawCost(u0, k)), now: k => costAt(u, k), to: pd && (k => this.stepTo(u, k)), pay: pd && (k => sumCost(u, k, this.stepTo(u, k))) }), pad = {}, L0 = { coin: [], meat: [], wood: [] };
    /* 設施的價格是當時的收入定的，存在存檔裡：照收入的比例換 */
    this.padList(); const FC = s.fac && s.fac.c, F0 = { ...FC }; if (FC) for (const d of FACS) if (FC[d.id]) FC[d.id] = FAC.round2(FC[d.id] * kr[d.price[0]]);
    s.rate = { m: s.rate.m * kr.meat, c: s.rate.c * kr.coin, w: (s.rate.w || 0) * kr.wood }; if (s.em) ['c', 'm', 'w'].forEach((k, i) => { s.rate[k] = Math.max(s.rate[k], s.em[3 + i] || 0); }); if (s.em && s.fac && s.fac.c) s.fac.c = {}; /* 設施照現在的收入重新標價 */
    for (const d of this.padList()) { if (d.fac && !F0[d.fac.id]) continue; const cur = d.cur || 'meat', q = d.shop === undefined ? null : s.shop[d.shop], r = d.shop === undefined ? padById[d.id] && padById[d.id].raw : d.step === 'l' ? undefined : SHOPS[d.shop].raw[d.step === 'o' ? 'open' : 'hire']; const o = d.fac ? { l: 0, max: 1, old: () => F0[d.fac.id], now: () => d.cost } : d.step === 'l' ? item({ base: SHOPS[d.shop].ex, c: SHOPC, cur }, q.l, 0, undefined, 1) : r !== undefined ? { l: 0, max: 1, old: () => r, now: () => d.cost } : item({ pot: POT, totem: TOTEM, menu: MENUP }[d.id], s[d.id], 0, undefined, 1); pad[d.id] = o; L0[cur].push(o); }
    /* 先數舊價格從最便宜的買起能買幾級，再看新價格同樣從最便宜的買起，買一樣多級要多少（多給一成，零頭照比例）。新的踏板一次升一段，照一段算 */
    const buyN = (cur, k, m, N) => {
      /* 買了新機器才會出現它的進化，所以每次有東西從 0 變 1 就重看一次清單；看完把等級還原 */
      const pr = (o, l) => k === 'now' && o.pay ? o.pay(l) : o[k](l), to = (o, l) => k === 'now' && o.to ? o.to(l) : l + 1, up0 = s.up, Q = L0[cur].map(o => ({ o, l: o.l, p: pr(o, o.l) })), had = new Set(); s.up = { ...up0 }; const more = () => { for (const u of UPS) if (!had.has(u) && (u.cur || 'meat') === cur && this.canUp(u)) { had.add(u); const o = item(u, this.lv(u.id), u.max, u.fac ? { base: Math.ceil((F0[u.fac.id] || u.fac.price[1]) * (u.fac.up.k || .3)), c: u.c, cur: u.cur } : u); Q.push({ o, u, l: o.l, p: pr(o, o.l) }); } }; more(); let n = 0, a = 0, r = null;
      while (Q.length && n < 6000) { let b = Q[0]; for (const q of Q) if (q.p < b.p) b = q; const g = to(b.o, b.l) - b.l; if (N === undefined ? m < b.p : n + g > N) { r = N === undefined ? n + m / b.p * g : a + (N - n) / g * b.p; break; } m -= b.p; a += b.p; n += g; b.l += g; if (b.u) s.up[b.u.id] = b.l; if (b.o.max && b.l >= b.o.max) Q.splice(Q.indexOf(b), 1); else b.p = pr(b.o, b.l); if (b.l === 1 || b.u && b.u.evo) more(); }
      s.up = up0; return r !== null ? r : N === undefined ? n : a + ecoCost(m, cur);
    };
    const swap = (cur, m) => { const N = buyN(cur, 'old', m), v = buyN(cur, 'now', m, N * 1.1); return v < m ? v : Math.max(m, buyN(cur, 'now', m, N)); };
    const was = { coin: s.coin, meat: s.meat, wood: s.wood }; for (const cur in was) { s[cur] = this.ecoTop({ coin: 0, meat: 1, wood: 2 }[cur], was[cur], m => swap(cur, m)); const k = was[cur] > 0 ? s[cur] / was[cur] : 1; s.res[cur] = (s.res[cur] || 0) * k; }
    s.paid = Object.fromEntries(Object.entries(s.paid || {}).map(([id, a]) => { const o = pad[id]; return [id, o ? Math.min(1, a / o.old(o.l)) * o.now(o.l) : a]; }));
    s.work = JSON.parse(JSON.stringify(s.work || {})); for (const w of WORKS) { const q = s.work[w.id]; if (q && q.p) for (const cur in q.p) { const u = { base: w.base[cur], c: WORKC, cur }; q.p[cur] = Math.min(1, q.p[cur] / rawCost(u, q.l || 0)) * costAt(u, q.l || 0); } }
    for (const q of s.shop) q.cash = (q.cash || 0) * kr.coin; s.stock.cash = (s.stock.cash || 0) * kr.coin; s.earned = this.ecoTop(6, s.earned || 0, v => ecoTotal(v, 'meat'));
    if (s.ch && s.ch.e) s.ch.e = Math.max(s.ch.e * kr.coin, s.em ? Math.min(s.ch.e, s.em[3] || 0) : 0); /* 寶箱照收入定價 */ for (const f of ECO.hooks) f(this, this.before);
    if (was.coin > s.coin * 1.05 || was.meat > s.meat * 1.05) { s.conv = 2; s.cv = { coin: [was.coin, s.coin], meat: [was.meat, s.meat], wood: [was.wood, s.wood] }; } else if (s.conv === 2) s.conv = undefined;
  }
  load(s) {
    if (s.totem === undefined && s.stage > 8) { const o = s.stage; s = { ...s, adj: Math.pow(1.48 / 1.36, clampN(o - 8, 0, 8)) * Math.pow(1.66 / 1.52, clampN(o - 16, 0, 24)) * Math.pow(1.56 / 1.5, Math.max(0, o - 40)) }; } // 沒有林場的舊進度：補回血量調整的差距
    /* ec：這份存檔是新經濟的。存檔時寫成當下的遊戲時間；時間對不上，代表拿去舊版玩過，要再換算一次 */
    const eco = s.ec === -1 || (s.ec !== undefined && s.ec === s.time); const r0 = this.raw0; this.raw0 = null; this.before = null; if (!eco) { this.before = JSON.parse(JSON.stringify(r0 || s)); s = JSON.parse(JSON.stringify(s)); if (s.ec > 0 && !s.em && ECO.back) try { const m = ECO.back(s); if (m) s.em = m; } catch (e) { console.error(e); } }
    if (s.hv !== 3) s = this.fromOld(s);
    const f = freshState(); this.s = { ...f, ...s, stock: { ...f.stock, ...s.stock }, set: typeof ART !== 'undefined' ? ART.loadFx({ ...f.set, ...s.set }) : { ...f.set, ...s.set }, rate: { ...f.rate, ...s.rate }, res: { ...f.res, ...s.res } }; this.bh = null; if (!s.own) { this.s.own = {}; if (s.camp > 0 || s.kills >= 50) this.s.own = { gun: 1, axe: 1 }; } this.s.shop = f.shop.map((q, i) => ({ ...q, ...((s.shop || [])[i] || {}) })); this.sc = SHOPS.map(() => ({ cust: [], ct: 0, sv: 0, rf: 0 }));
    { /* 比較新的版本存的進度也讀得了：不認得的任務、獎勵、武器跳過，不要當掉 */ const q = this.s; q.qs = (Array.isArray(q.qs) ? q.qs : []).filter(v => v && QUESTS[v.k]); if (q.offer && !q.offer.every(v => BOONS.some(b => b.id === v))) q.offer = null; if (q.wep && !WEAPONS.some(w => w.id === q.wep)) q.wep = 'blade'; if (Array.isArray(q.wq)) q.wq = q.wq.filter(v => WEAPONS.some(w => w.id === v)); }
    Lay.load(this.s); this.colN = -1; this.time = 0; this.inAir = 0; this.bankPop = 0; this._c = null; this.pw = null; this.bowT = 0; this.items = []; this.logs = []; this.logAir = 0; this.inW = 0; this.flyers = []; this.hazards = []; this.fighters = []; this.workers = []; this.recruits = []; this.cust = []; this.shots = []; this.gone = []; this.fell = []; this.lost = 0; this.bonesD = []; this.pets = {}; this.supCd = {}; this.fs = { st: 0, t: 0, near: false }; this.fh = 3; this.wh = { a: 0, st: 0, t: 0, cd: 0 }; this.might = 0; this.rush = 0; this.rushT = 100; this.vipT = 60;
    this.p = { x: MAP.home[0], z: MAP.home[1], vx: 0, vz: 0, rot: 0, swing: 0, swT: 0, stack: [], logs: [], hand: null, stun: 0, act: 0, payT: 0, walk: 0, full: 0, bump: 0, hurt: 0, combo: 0, comT: 0, hits: 0, shell: 0, heat: 0, rage: 0, hp: 3, rg: 0 };
    this.frenzy = 0; this.gongCd = 0; this.hare = null; this.hareT = 70; this.recT = 0; this.custT = 0; this.cataT = 4; this.buyT = 0; this.furT = 0; this.griT = 0; this.sellT = 0; this.inM = 0; this.inC = 0; this.rateT = 0; this.built = {}; this.stallIn = false;
    this.trees = MAP.trees.map((q, i) => ({ x: q[0], z: q[1], i, big: !!q[2], st: 'up', t: 9, hp: 0, max: 0, shake: 0, dir: 0, by: null, king: 0, wild: 0 })); for (const t of this.trees) t.hp = t.max = t.big ? 26 : 4;
    this.recalc(); if (!eco) this.toEco(); this.s.ec = -1; if (s.e3 !== 1) { const r = this.s.rate, o = { ...r }; for (const k of ['c', 'm', 'w']) r[k] = ecoRate(k, r[k] || 0); const c = this.s.fac && this.s.fac.c; if (c && typeof FACS !== 'undefined') for (const d of FACS) if (c[d.id] && !(this.s.paid['f_' + d.id] > 0)) { const k = { coin: 'c', meat: 'm', wood: 'w' }[d.price[0]]; if (k && o[k] > 0) c[d.id] = FAC.round2(Math.max(Math.min(c[d.id], ecoCost(d.price[1], d.price[0])), c[d.id] * r[k] / o[k])); } this.s.pk = 0; this.s.bm = null; this.s.e3 = 1; } this.p.hp = this.st.php; this.dE = this.dA = this.dN = 0; { const q = this.s, m = this.might0() * 2; if ((q.pk || 0) > m) { q.pk = m; q.bm = null; } } /* 火力紀錄不能遠超過這座營地練得出來的，搬營地後才不會遇到打不完的王 */ this.spawnBeast(true); this.syncWorkers();
    for (let i = 0; i < Math.min(this.s.fighters, this.st.acnt); i++) this.addFighter(true);
    for (let i = 0; i < 4; i++) this.addRecruit(true);
  }
  /* ---- 任務與升階 ---- */
  tally(e, d) {
    const s = this.s; if (!s || !s.pads.stall) return; const k = { timber: 'tree', sale: 'sale', sell: 'sale', up: 'up', hareGot: 'hare', pick: 'slice', cash: 'cash', vip: 'vip', fish: 'fish' }[e] || (e === 'rage' ? 'rage' : e === 'build' && d && d.step === 'l' ? 'shop' : null); if (!k) return; this.count(k);
  }
  count(k) { for (const q of this.s.qs) if (q.k === k && q.a < q.n) { q.a++; if (q.a >= q.n) q.t = this.time; } }
  newQuest() { const s = this.s, L = Object.keys(QUESTS).filter(k => (!QUESTS[k].req || QUESTS[k].req(s)) && !s.qs.some(q => q.k === k) && k !== this.lastQ); const k = L[Math.floor(R() * L.length)], q = QUESTS[k]; s.qs.push({ k, n: Math.max(1, Math.round(q.n * (1 + q.g * Math.min(s.rank, 60)))), a: 0 }); }
  starNeed() { return Math.min(8, 2 + Math.floor(this.s.rank / 2)); }
  stepQuest() {
    const s = this.s; if (!s.pads.stall) return; const d = s.qs.find(q => q.a >= q.n && !(this.time - q.t < .6)); if (d) { s.qs = s.qs.filter(q => q !== d); this.lastQ = d.k; const m = Math.max(this.sliceVal() * 12, s.rate.m * 45), c = s.pads.street || s.pads.market ? Math.max(5, s.rate.c * 45) : 0; s.meat += m; s.coin += c; s.star++; this.ev('quest', { t: QUESTS[d.k].t(fmt(d.n)), m, c }); if (s.star >= this.starNeed()) { s.star = 0; s.rank++; s.pick++; this.ev('rank', s.rank); } }
    while (s.qs.length < 3) this.newQuest(); if (s.pick && !(s.offer && s.offer.length)) { const L = BOONS.filter(b => (!b.req || b.req(s)) && !(b.max && this.bo(b.id) >= b.max)), o = []; while (o.length < 3) o.push(L.splice(Math.floor(R() * L.length), 1)[0].id); s.offer = o; }
  }
  bo(id) { return this.s.boon[id] || 0; }
  takeBoon(id) { const s = this.s; if (!s.pick || !s.offer.includes(id)) return false; s.boon[id] = this.bo(id) + 1; s.pick--; s.offer = null; this.recalc(); this.stepQuest(); this.ev('boon', BOONS.find(b => b.id === id)); return true; }
  get camp() { return CAMPS[this.s.trait] || CAMPS[0]; }
  campOffer() { const c = this.s.camp, o = []; for (let i = 0; o.length < 3; i++) { const k = 1 + (c * 3 + i * 5) % 8; if (k !== this.s.trait && !o.includes(k)) o.push(k); } return o; }
  /* 這種素材現在能用在哪：升級、踏板、工程，便宜的排前面 */
  uses(cur) {
    if (cur === 'bone') return PERKS.filter(u => !(u.max && this.plv(u.id) >= u.max)).map(u => ({ k: u.id, pk: u, icon: u.icon, t: u.eff, c: this.pcost(u), buy: () => this.buyPerk(u) }));
    const U = UPS.filter(u => (u.cur || 'meat') === cur && this.canUp(u)).map(u => ({ k: u.id, u, icon: u.icon, t: u.eff, c: this.cost(u), buy: () => this.buy(u) })).sort((a, b) => a.c - b.c), D = this.padList().filter(d => (d.cur || 'meat') === cur).map(d => ({ icon: d.icon, t: d.name, c: d.cost - (this.s.paid[d.id] || 0), pad: d.id, k: 'p:' + d.id })).sort((a, b) => a.c - b.c), W = this.s.pads.street ? WORKS.filter(w => w.base[cur]).map(w => { const q = this.wneed(w).find(k => k.c === cur); return { icon: w.icon, t: w.name + '：' + w.eff, c: q.n - q.a, work: w, k: 'w:' + w.id }; }).filter(q => q.c > 0).sort((a, b) => a.c - b.c) : [];
    const o = [...(this.s.pads.stall ? U.slice(0, 2) : []), ...(cur === 'coin' ? U.filter((u, i) => i > 1 && /：/.test(u.t)).slice(0, 1) : []), ...D.slice(0, 2), ...W.slice(0, 1)]; for (const q of [...U.slice(2), ...D.slice(2)]) if (o.length < 5 && !o.includes(q)) o.push(q); return o.sort((a, b) => a.c - b.c);
  }
  /* 銀魚幣能買的東西，一類一列：最便宜的那項、多少錢、去哪裡買 */
  cashUses() {
    const o = [], P = this.s.pads, up = f => { let b = null, bc = Infinity; for (const u of UPS) if (u.cur === 'coin' && f(u) && this.canUp(u)) { const c = this.cost(u); if (c < bc) { bc = c; b = u; } } return b && { s: b.eff, c: bc }; }, pad = f => { let b = null, bc = Infinity; for (const d of this.padList()) if (d.cur === 'coin' && f(d)) { const c = d.cost - (this.s.paid[d.id] || 0); if (c < bc) { bc = c; b = d; } } return b && { s: b.name, c: bc, pad: b.id }; }, add = (icon, t, q, go) => { if (q) o.push({ icon, t, ...q, ...go }); }, war = ['bows', 'bowd', 'catd', 'crit', 'gongt'];
    add('market', '開店、擴店', pad(d => d.shop !== undefined)); add('cashier', '雇人、蓋新設施', pad(d => d.shop === undefined)); add('up', '生意升級', up(u => u.tab === 3 && !war.includes(u.id)), { tab: 3 }); add('bow', '弩箭、投石機、爆擊', up(u => war.includes(u.id)), { tab: 3 }); add('dog', '動物夥伴', this.s.shop[0].h ? up(u => u.tab === 7) : null, { tab: 7 });
    if (P.street && this.s.shop[0].h) { const q = SUPPLY.map(k => ({ s: k.name, c: this.supCost(k) })).sort((a, b) => a.c - b.c)[0]; add('barrel', '立刻有效的補給', q, { sup: 1 }); } if (P.wheel) add('wheel', '獎品轉盤', { s: '轉一次', c: this.spinCost() }, { at: MAP.wheelIn, txt: '去轉轉盤' });
    if (P.street) { let b = null; for (const w of WORKS) { const q = this.wneed(w).find(k => k.c === 'coin'); if (q && q.n > q.a && (!b || q.n - q.a < b.c)) b = { s: w.name + '：' + w.eff, c: q.n - q.a, ic: w.icon }; } add(b ? b.ic : 'up', '大工程', b, { tab: 6 }); } return o;
  }
  /* 現在買得起、又最划算的一項 */
  bestOf(cur) { const L = this.best(40).filter(u => (u.cur || 'meat') === cur); return L.find(u => this.cost(u) <= this.has(cur)) || L[0] || null; }
  /* ---- 大工程 ---- */
  wl(id) { return (this.s.work[id] || {}).l || 0; } get workN() { let n = 0; for (const w of WORKS) n += this.wl(w.id); return n; }
  wneed(w) { const l = this.wl(w.id), p = (this.s.work[w.id] || {}).p || {}; return Object.keys(w.base).map(c => ({ c, n: costAt({ base: w.base[c], c: WORKC, cur: c }, l), a: p[c] || 0 })); }
  invest(w, k = 1, lim) { const q = this.s.work[w.id] || (this.s.work[w.id] = { l: 0, p: {} }); let put = 0, full = true; for (const d of this.wneed(w)) { const a = Math.min(d.n - d.a, (lim ? lim(d.c) : this.has(d.c)) * k); if (a > 0) { this.spend(d.c, a); q.p[d.c] = d.a + a; put++; } if ((q.p[d.c] || 0) < d.n * (1 - 1e-9)) full = false; } if (full) { q.l++; q.p = {}; this.recalc(); this.ev('work', w); } return put > 0; }
  /* ---- 數值 ---- */
  lv(id) { return this.s.up[id] || 0; } plv(id) { return this.s.perk[id] || 0; }
  recalc() {
    const st = this.st = {}; for (const u of UPS) st[u.id] = u.f(this.lv(u.id)); for (const u of PERKS) st[u.id] = u.f(this.plv(u.id));
    st.potM = POT.f(this.s.pot); st.totM = TOTEM.f(this.s.totem) * (this.s.adj || 1); 
    { const nb = Math.max(0, Math.min(0.75, (Math.max(this.s.best || 0, this.s.stage) - 90 - 25 * (this.s.camp || 0)) / 80)), nc = Math.max(0, (this.s.camp || 0) - 1) + nb, cw = Math.max(this.s.b0 - 140 - 30 * this.s.camp, ((this.s.lvm || 0) - 150 - 130 * this.s.camp) * .67) / 100, cu = this.s.b0 ? 1 + 1.2 * 0.25 * Math.max(0, 1 - this.s.stage / (1.2 * this.s.b0)) + 1.2 * Math.max(0, Math.min(3, cw) + Math.max(0, Math.min(1.5, (cw - 3) * 0.4)) - 0.25) / (1 + this.s.stage / (1.5 * this.s.b0)) ** 2 : 1; const c = this.camp, b = id => this.bo(id), W = Object.fromEntries(WORKS.map(w => [w.id, w.f(this.wl(w.id))])), D = soft(st.pdmg + 0.05 * b('dmg'), [2.5,0.5]), H = st.totM + W.hall - 2; st.pd = soft(st.dmg + H, [120,0.6]); st.ad = BAL.army * soft(st.adm + H, [120,0.6]); st.wspd *= W.lodge; st.pd *= D * (c.pd || 1); st.ad *= D * (c.ad || 1); /* K = 這座營地的加成總和，搬家會重來；P = 帶著走的加成總和。之後的造型、潛能、設施要加收入，就加進 this.eco 的這六格 */
      const x = this.eco || {}; st.meatK = st.val + st.potM + W.cold - 3 + (x.meatK || 0); st.meatP = soft(st.pval + 0.06 * b('meat') + (x.meatP || 0), ECO.perm.meat) * (c.meat || 1) * (1 + 0.6 * Math.pow(nb, .8)) * cu; st.coinK = st.price + POT.fc(this.s.pot) + W.dock - 3 + (x.coinK || 0); st.coinP = soft(st.pcoin + 0.06 * b('coin') + .03 * this.fishN() + (x.coinP || 0), ECO.perm.coin) * (c.coin || 1) * (1 + 1.2 * Math.pow(nc, 0.65)) * cu;
      st.woodK = st.axe + W.saw - 2 + (x.woodK || 0); st.woodP = soft(Math.sqrt(st.pval) + 0.06 * b('wood') + st.pwood - 1 + (x.woodP || 0), ECO.perm.meat) * (c.wood || 1) * (1 + 0.8 * Math.pow(nc, 0.7)) * cu; st.meatMul = (1 + st.meatK) * st.meatP; st.coinMul = st.coin0 = (1 + st.coinK) * st.coinP; st.woodMul = (1 + st.woodK) * st.woodP; st.crit += .03 * b('crit'); st.wspd *= (1 + .08 * b('work')) * (c.work || 1); st.spd *= 1 + .05 * b('spd'); st.lure *= c.lure || 1; st.hpM = c.hp || 1; st.rageT = RAGE.sec + b('rage'); st.gongC = 38 - 4 * b('gong'); st.twin = .06 * b('twin'); st.boneP = .2 + .03 * Math.min(8, b('bone')); st.boneN = c.bone || 1; }
    for (const k in st) if (st[k] > 1e290) st[k] = 1e290; this.st = { ...st }; /* 上面一格一格加的，抄一份整齊的，之後每一格都在讀 */
  }
  cost(u) { return costAt(u, this.lv(u.id)); }
  pcost(u) { return Math.ceil(rawCost(u, this.plv(u.id))); } // 獸骨價格沒有改
  get sum() { const L = this.p.stack; let a = 0; for (let i = 0; i < L.length; i++) a += L[i]; return a; }
  get wealth() { return this.s.meat + this.sum; }
  get logSum() { let a = 0; for (const v of this.p.logs) a += v; return a; }
  has(cur) { return cur === 'coin' ? this.s.coin : cur === 'wood' ? this.s.wood + this.logSum : this.wealth; }
  get hot() { return this.s.stock.fuel > 0; } logVal() { return Math.min(1e290, soft(Math.pow(1 + BAL.logC[0] * this.s.stage, BAL.logC[1]), ECO.base.wood) * this.st.woodMul); }
  /* 誰出多少力：前面跟以前一樣，第 6 隻起慢慢變成主角最大、弩和投石機退到幫忙 */
  mix(k) { const q = clamp((this.s.stage - 6) / 34, 0, 1); return 1 + q * BAL.mix[k]; }
  ad() { return this.st.ad * (this.hot ? this.st.heat : 1); }
  spend(cur, n) {
    if (cur === 'coin') { this.s.coin = Math.max(0, this.s.coin - n); return; }
    const bk = cur === 'wood' ? 'wood' : 'meat', k = cur === 'wood' ? this.p.logs : this.p.stack; if (this.s[bk] >= n) { this.s[bk] -= n; return; } n -= this.s[bk]; this.s[bk] = 0;
    while (n > 1e-9 && k.length) { const v = k[k.length - 1]; if (v > n) { k[k.length - 1] = v - n; n = 0; } else { n -= v; k.pop(); } }
  }
  canUp(u) { return (!u.req || u.req(this.s)) && (u.tab !== 3 || this.s.pads.market || this.s.pads.street) && (!u.forest || this.s.pads.forest) && !(u.max && this.lv(u.id) >= u.max); }
  buy(u) {
    if (!this.canUp(u)) return false; const c = this.cost(u); if (this.has(u.cur) < c) return false; this.spend(u.cur, c); const tw = WEAPONS.find(q => q.up === u.id), t0 = tw && this.wtier(tw.id); this.s.up[u.id] = this.lv(u.id) + 1; if (tw && this.wtier(tw.id) > t0) this.ev('tier', { w: tw, n: this.wtier(tw.id) }); this.recalc(); this.syncWorkers(); this.ev('up', u); return true;
  }
  shopTo(i) { return this.stepTo({ base: SHOPS[i].ex, c: SHOPC, cur: 'coin' }, this.s.shop[i].l); }
  fairPrice(sec, min = 0, cur = 'coin') { const v = Math.max(min, sec * (this.s.rate[{ coin: 'c', meat: 'm', wood: 'w' }[cur]] || 0)), e = Math.pow(10, Math.max(0, Math.floor(Math.log10(v || 1)) - 1)); return Math.ceil(v / e) * e; } // 照收入訂價（寶箱、冰塊）：sec 是幾秒的收入，取兩位有效數字
  buyPerk(u) { const c = this.pcost(u); if (this.s.bone < c || (u.max && this.plv(u.id) >= u.max)) return false; this.s.bone -= c; this.s.perk[u.id] = this.plv(u.id) + 1; this.recalc(); this.ev('up', u); return true; }
  /* 一次買好幾級獸骨升級：一級一級算錢，不夠或滿級就停；數值最後才重算一次 */
  buyPerks(u, n) { const s = this.s, l0 = this.plv(u.id); let l = l0; for (; l < l0 + n && !(u.max && l >= u.max); l++) { const c = Math.ceil(rawCost(u, l)); if (s.bone < c) break; s.bone -= c; } if (l === l0) return 0; s.perk[u.id] = l; this.recalc(); this.ev('up', u); return l - l0; }
  gainM(v) { this.s.earned = Math.min(1e300, this.s.earned + v); this.inM += v; } gainW(v) { this.inW += v; } gift(v) { this.s.coin = Math.min(1e300, this.s.coin + v); } /* 禮物不算進每秒收入，不然照收入算的獎勵會自己滾大 */ gainC(v) { this.s.coin = Math.min(1e300, this.s.coin + v); this.inC += v; }
  /* ---- 踏板 ---- */
  /* 踏板（火鍋、火把柱、菜單、擴店）沒有「一次買幾級」，所以一次升一段：10 級前一次 1 級，之後挑整數停（12、20、25、50…），大約是一分半的收入買得起、最多多兩成五 */
  stepTo(u, l) { if (u.max || l < 10) return l + 1; const b = Math.min(90, l) * (this.s.rate[{ coin: 'c', wood: 'w' }[u.cur] || 'm'] || 0); let to = l + 1; for (let e = 1; e < l; e *= 10) for (const m of [2, 5, 10]) { const g = e * m, t = (Math.floor(l / g) + 1) * g; if (g > l * .25 || t <= to) continue; if (sumCost(u, l, t) > b) return to; to = t; } return to; }
  potCost() { return sumCost(POT, this.s.pot, this.stepTo(POT, this.s.pot)); }
  padList() {
    const o = []; for (const p of PADS) if (!this.s.pads[p.id] && p.req(this.s)) o.push(p.id === 'gun' && this.s.own.gun ? { ...p, desc: '獵槍已經是你的；蓋了隊員也能拿槍' } : p.up && this.s.camp ? { ...p, cost: Math.ceil(p.cost * campK(this.s.camp)) } : p);
    /* 地上那幾塊（trim.js 的 padList）不收鍋子、圖騰、菜單、擴店：問的是地上的時候就不用先把它們的說明和價錢全部寫好再丟掉 */ const lean = this.padLean;
    if (!lean && this.s.pads.hauler) o.push({ ...POT, desc: '肉價 ' + pct(POT.f(this.s.pot)) + ' → ' + pct(POT.f(this.stepTo(POT, this.s.pot))) + '，銀魚幣也提高', cost: this.potCost(), to: this.stepTo(POT, this.s.pot), name: POT.name + ' ' + this.stepTo(POT, this.s.pot) + ' 級' }); if (!lean && this.s.pads.tower && this.s.pads.jack) o.push({ ...TOTEM, desc: '全隊攻擊力 ×' + TOTEM.f(this.s.totem).toFixed(1) + ' → ×' + TOTEM.f(this.stepTo(TOTEM, this.s.totem)).toFixed(1), to: this.stepTo(TOTEM, this.s.totem), cost: sumCost(TOTEM, this.s.totem, this.stepTo(TOTEM, this.s.totem)), name: TOTEM.name + ' ' + this.stepTo(TOTEM, this.s.totem) + ' 層' }); if (!lean && this.s.pads.waiter) { const m = this.s.menu, m1 = this.stepTo(MENUP, m); o.push({ ...MENUP, desc: '新菜色，市集每份 ' + fmt(this.dishVal()) + ' → ' + fmt(this.dishVal(m1)) + ' 銀魚幣', to: m1, cost: sumCost(MENUP, m, m1), name: menuName(m1), icon: MENU[m1 % 6][1] }); } if (this.s.pads.street) this.shopPads(o); return o;
  }
  /* ---- 商店街：每家店一塊踏板，開店 → 請店員 → 一直擴店 ---- */
  shopPads(o) {
    let next = true; SHOPS.forEach((d, i) => {
      const q = this.s.shop[i], at = [d.x, d.z - 3.15], b = { at, cur: 'coin', shop: i };
      if (!q.o) { if (next && (i === 0 || this.s.shop[i - 1].h)) o.push({ ...b, id: 'so' + i, step: 'o', name: '開' + d.name, desc: '多一家店，每份賣 ' + fmt(this.shopVal(i)) + ' 銀魚幣', cost: Math.ceil(d.open * campK(this.s.camp)), icon: d.icon }); next = false; }
      else if (!q.h) o.push({ ...b, id: 'sh' + i, step: 'h', name: '請' + d.name + '店員', desc: '有店員就自動賣，你不用顧', cost: Math.ceil(d.hire * campK(this.s.camp)), icon: 'clerk' });
      else if (!this.padLean) o.push({ ...b, id: 'sl' + i, step: 'l', to: this.shopTo(i), name: d.name + '擴店 ' + this.shopTo(i) + ' 級', desc: (Math.floor(this.shopTo(i) / 5) > Math.floor(q.l / 5) && q.l < 15 ? '多一名店員，' : '') + '每份 ' + fmt(this.shopVal(i)) + ' → ' + fmt(this.shopVal(i, this.shopTo(i))) + ' 銀魚幣', cost: sumCost({ base: d.ex, c: SHOPC, cur: 'coin' }, q.l, this.shopTo(i)), icon: d.icon });
    });
  }
  dishVal(l) { return soft(1 + this.s.stage * .14, ECO.base.coin) * (this.st.coinK + MENUP.f(l === undefined ? this.s.menu : l)) * this.st.coinP * this.st.coinMul / this.st.coin0; } // 其他檔案直接乘 coinMul 也算得到
  /* ---- 冰釣池：站在池邊自動下竿，魚咬的時候按「拉」會釣到兩倍 ---- */
  fishN() { let n = 0; for (const q of this.s.fish) if (q && q[0]) n++; return n; }
  catchFish(good, who) {
    const L = FISH.map((f, i) => i < 2 ? f.w : f.w * this.st.rod * (good ? 1.4 : 1)); let k = R() * L.reduce((a, b) => a + b, 0), i = 0; while (i < 7 && (k -= L[i]) > 0) i++; if (who) i = Math.min(i, 4);
    const f = FISH[i], kg = f.kg * (.7 + R() * .8) * (good ? 1.3 : 1), o = this.s.fish[i] || [0, 0], isNew = !o[0], rec = !isNew && kg > o[1], v = Math.ceil(Math.max(f.base * (1 + this.s.stage * .05), this.s.rate.c * f.sec) * (good ? 2 : 1)); this.s.fish[i] = [o[0] + 1, Math.max(o[1], kg)]; this.gift(v); if (isNew) this.recalc(); this.ev('fish', { i, f, kg, v, good, isNew, rec, who });
  }
  stepFish(dt, moving) {
    const p = this.p, q = this.fs, d = dist(p.x, p.z, ...MAP.pond); if (this.s.pads.fisher) { this.fh -= dt * (this.frenzy > 0 ? 1.5 : 1); if (this.fh <= 0) { this.fh = 7; this.catchFish(false, 1); } }
    q.near = this.s.pads.pond && d < 2.35 && this.region(p.x, p.z) === 2; if (!q.near || moving || p.stun > 0) { q.st = 0; q.t = .5; return; }
    p.rot = angLerp(p.rot, Math.atan2(MAP.pond[0] - p.x, MAP.pond[1] - p.z), Math.min(1, dt * 9)); q.t -= dt; if (q.t > 0) return;
    if (q.st === 0) { q.st = 1; q.t = 1.3 + R() * 2; this.ev('cast'); } else if (q.st === 1) { q.st = 2; q.t = .95; this.ev('bite'); } else { q.st = 0; q.t = .7; this.catchFish(false); }
  }
  pull() { const q = this.fs; if (!q.near) return false; if (q.st === 2) { q.st = 0; q.t = .7; this.catchFish(true); return true; } if (q.st === 1) { q.t = Math.max(q.t, .9); this.ev('early'); } return false; }
  /* ---- 獎品轉盤 ---- */
  get atWheel() { return !!this.s.pads.wheel && dist(this.p.x, this.p.z, ...MAP.wheelIn) < 1.7; }
  spinCost() { return Math.ceil(Math.max(120, this.s.rate.c * 12)); }
  spin() { const w = this.wh, c = this.spinCost(); if (!this.atWheel || w.st || w.cd > 0 || this.s.coin < c) return false; this.spend('coin', c); w.c = c; w.k = Math.floor(R() * 8); w.a0 = w.a % TAU; w.a1 = TAU * 5 + Math.PI / 2 - (w.k + .5 + (R() - .5) * .7) * TAU / 8; w.t = 0; w.st = 1; this.ev('spin'); return true; }
  stepWheel(dt) {
    const w = this.wh; this.might = Math.max(0, this.might - dt); w.cd = Math.max(0, w.cd - dt); if (!w.st) return; w.t += dt / 3; const k = Math.min(1, w.t), a = lerp(w.a0, w.a1, 1 - Math.pow(1 - k, 3)); if (Math.floor(a / TAU * 8) !== Math.floor(w.a / TAU * 8)) this.ev('tick'); w.a = a; if (k < 1) return;
    w.st = 0; w.cd = 10; const q = WHEEL[w.k], s = this.s; let n = 0; if (q.id === 'bag') this.gift(n = Math.ceil(w.c * 1.7)); if (q.id === 'jack') this.gift(n = w.c * 5); if (q.id === 'meat') s.meat += n = Math.ceil(Math.max(60, s.rate.m * 40)); if (q.id === 'wood') s.wood += n = Math.ceil(Math.max(30, (s.rate.w || 0) * 40));
    if (q.id === 'bone') { n = Math.max(1, Math.round(this.boneAt() * .004)); s.bone += n; s.bonesEver += n; } if (q.id === 'might') this.might = 45; if (q.id === 'feast') this.frenzy = Math.max(this.frenzy, 15); if (q.id === 'rush') { this.rush = 22; this.ev('rush'); } this.ev('prize', { ...q, n });
  }
  act() { return this.fs.near ? this.pull() : this.atWheel ? this.spin() : false; } // 空白鍵或大按鈕
  shopVal(i, l) { const q = this.s.shop[i]; return Math.max(1, soft(1.2 + this.s.stage * .125, ECO.base.coin) * SHOPS[i].m * (this.st.coinK + shopMul(l === undefined ? q.l : l)) * this.st.coinP * this.st.coinMul / this.st.coin0); }
  clerks(i) { const q = this.s.shop[i]; return q.h ? 1 + Math.min(3, Math.floor(q.l / 5)) : 0; }
  get shopN() { let n = 0; for (const q of this.s.shop) n += q.o; return n; }
  bundles(i) { const q = this.s.shop[i]; return q.cash > 0 ? Math.min(84, Math.ceil(q.cash / this.shopVal(i) / 1.5)) : 0; }
  finishPad(p) {
    if (p.shop !== undefined) { delete this.s.paid[p.id]; const q = this.s.shop[p.shop]; if (p.step === 'o') { q.o = 1; q.st = 10; } else if (p.step === 'h') q.h = 1; else q.l = Math.max(q.l + 1, p.to || 0); this.ev(p.step === 'h' ? 'hire' : 'build', p); return; }

    delete this.s.paid[p.id]; if (p.id === 'pot' || p.id === 'totem' || p.id === 'menu') this.s[p.id] = Math.max(this.s[p.id] + 1, p.to || 0); else { this.s.pads[p.id] = 1; this.built[p.id] = this.time; }
    if (p.id === 'stall' && !this.s.camp) this.s.meat += 45; if (p.id === 'street') { this.s.shop[0].o = 1; this.s.shop[0].st = 12; } this.recalc(); const n = this.workers.length; this.syncWorkers(); this.ev(this.workers.length > n ? 'hire' : 'build', p);
  }
  /* ---- 工人 ---- */
  roleCount(r) { const P = this.s.pads, t = this.st; return { miner: P.miner ? t.nmine : 0, smith: P.smith ? t.nsmith : 0, courier: P.courier ? t.ncour : 0, hauler: P.hauler ? t.nhaul : 0, runner: P.runner ? t.nserve : 0, waiter: P.waiter ? t.nserve : 0, jack: P.jack ? t.njack : 0, stoker: P.stoker ? 1 : 0, porter: P.porter ? t.nport : 0, cashier: P.cashier ? Math.min(3, t.ncol) : 0 }[r]; }
  syncWorkers() {
    const home = { miner: MAP.furIn, smith: MAP.anvIn, courier: MAP.tblIn, hauler: MAP.storeIn, runner: MAP.storeIn, waiter: MAP.grillOut, jack: MAP.shedIn, stoker: MAP.shedIn, porter: MAP.storeIn, cashier: [MAP.bank[0], MAP.bank[1] + 1] };
    for (const r in home) { const c = this.roleCount(r); let n = 0; for (const w of this.workers) if (w.role === r) n++; for (; n < c; n++) this.workers.push({ role: r, i: n, x: home[r][0] + R() - .5, z: home[r][1] + R() - .5, rot: 0, walk: 0, n: 0, val: [], t: 0, st: 0, born: this.time, act: 0, spd: 0 }); }
  }
  region(x, z) { return Lay.region(x, z); }
  /* 走路有上限，多出來的速度換成一趟搬幾倍：運送量跟真的跑那麼快一樣 */
  over() { return Math.max(1, 2.5 * MAP.walk * this.st.wspd / BAL.jog * (this.frenzy > 0 ? 1.17 : 1)); }
  go(w, x, z, dt, sp = 1) { // 走到定點，會自己繞門口
    const q0 = Lay.way(w, x, z, this.s.pads), tx = q0[0], tz = q0[1];
    const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz), v = Math.min(2.5 * MAP.walk * this.st.wspd * sp * (this.frenzy > 0 ? 1.4 : 1), BAL.jog * Math.min(1.2, sp) * (this.frenzy > 0 ? 1.2 : 1)); w.spd = 0;
    if (d < .12) return q0[2]; const m = Math.min(d, v * dt); w.x += dx / d * m; w.z += dz / d * m; w.rot = angLerp(w.rot, Math.atan2(dx, dz), Math.min(1, dt * 12)); w.walk += m; w.spd = v;
    this.pushOut(w, tx, tz, dx, dz, m);
    return false;
  }

  /* Collider inputs: built pads, open shops. Compared without allocating (no Object.keys). */
  colSig() { const P = this.s.pads; let sig = 0, b = 1; for (const k of COL_PADS) { if (P[k]) sig |= b; b *= 2; } for (const q of this.s.shop) { if (q.o) sig |= b; b *= 2; } return sig; }
  /* 2D uniform grid (cell 4) over the collider list actually returned by cols(), including wrappers that append circles. */
  colGrid() {
    const C = this.cols(); if (this._gC === C && this._grid) return this._grid;
    const cells = new Map(); let maxR = 0;
    for (let i = 0; i < C.length; i++) { const c = C[i], k = (Math.floor(c[0] / 4) + 4096) * 8192 + Math.floor(c[1] / 4) + 4096; let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(i); if (c[2] > maxR) maxR = c[2]; }
    this._gC = C; this._gIdx = this._gIdx || []; return this._grid = { cells, maxR };
  }
  /* Indices >= from whose cell can overlap (x, z) within radius + pad, sorted in original order. */
  nearCols(x, z, pad, from) {
    const G = this.colGrid(), reach = G.maxR + pad, out = this._gIdx; let n = 0;
    const x0 = Math.floor((x - reach) / 4), x1 = Math.floor((x + reach) / 4), z0 = Math.floor((z - reach) / 4), z1 = Math.floor((z + reach) / 4);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) { const a = G.cells.get((ix + 4096) * 8192 + iz + 4096); if (!a) continue; for (let j = 0; j < a.length; j++) if (a[j] >= from) out[n++] = a[j]; }
    out.length = n;
    for (let i = 1; i < n; i++) { const v = out[i]; let j = i - 1; while (j >= 0 && out[j] > v) { out[j + 1] = out[j]; j--; } out[j + 1] = v; }
    return n;
  }
  pushOut(w, tx, tz, dx, dz, m) {
    const C = this.cols(); let from = 0;
    for (;;) {
      const n = this.nearCols(w.x, w.z, .15, from); if (!n) return; const idx = this._gIdx; let moved = false;
      for (let k = 0; k < n; k++) {
        const c = C[idx[k]]; from = idx[k] + 1;
        const q = dist(w.x, w.z, c[0], c[1]), r = c[2] + .15;
        if (q < r && q > .01 && dist(tx, tz, c[0], c[1]) > r) { const nx = (w.x - c[0]) / q, nz = (w.z - c[1]) / q, sd = (dx * nz - dz * nx) > 0 ? 1 : -1; w.x = c[0] + nx * r + nz * sd * m * .8; w.z = c[1] + nz * r - nx * sd * m * .8; moved = true; break; }
      }
      if (!moved) return;
    }
  }
  pushPlayer(p, r) {
    const C = this.cols(); let from = 0;
    for (;;) {
      const n = this.nearCols(p.x, p.z, r, from); if (!n) return; const idx = this._gIdx; let moved = false;
      for (let k = 0; k < n; k++) {
        const c = C[idx[k]]; from = idx[k] + 1;
        const d = dist(p.x, p.z, c[0], c[1]), q = c[2] + r;
        if (d < q && d > .001) { p.x = c[0] + (p.x - c[0]) / d * q; p.z = c[1] + (p.z - c[1]) / d * q; moved = true; break; }
      }
      if (!moved) return;
    }
  }
  recountClaims() {
    const pc = this._pc || (this._pc = [0, 0, 0, 0, 0, 0]), cc = this._cc || (this._cc = [0, 0, 0, 0, 0, 0]);
    for (let i = 0; i < 6; i++) { pc[i] = 0; cc[i] = 0; }
    const W = this.workers;
    for (let j = 0; j < W.length; j++) {
      const v = W[j], t = v.tg;
      if (v.st !== 1 || !(t >= 0 && t < 6)) continue;
      if (v.role === 'porter') pc[t]++; else if (v.role === 'cashier') cc[t]++;
    }
    this._claimsOn = 1;
  }
  claimN(role, i, w) {
    if (!this._claimsOn) this.recountClaims();
    const a = role === 'porter' ? this._pc : this._cc;
    let n = a[i] || 0;
    if (w.role === role && w.st === 1 && w.tg === i) n--;
    return n;
  }
  claimAdd(role, i, d) {
    if (!this._claimsOn || !(i >= 0 && i < 6)) return;
    const a = role === 'porter' ? this._pc : this._cc;
    a[i] += d;
  }
  cols() { // 建築碰撞圓
    const P = this.s.pads, sg = this.colSig(); if (this.colN !== -1 && this._c && this._colP === P && this._colS === sg && this._colL === Lay.ver && this._colG === (MAP.gi || 0)) return this._c; const M = MAP, o = [[...M.fire, 1.0], [...M.vein, 1.9]]; this.colN = 0; this._colP = P; this._colS = sg; this._colL = Lay.ver; this._colG = MAP.gi || 0; this.colBuilds = (this.colBuilds || 0) + 1; SHOPS.forEach((q, i) => { if (this.s.shop[i].o) for (const e of [-.85, 0, .85]) o.push([q.x + e, q.z, .42]); });
    if (P.store) o.push([...M.store, 1.75]); if (P.furnace) o.push([...M.furnace, 1.45]); if (P.anvil) o.push([...M.anvil, .75], [M.rack[0] + .4, M.rack[1], .7]); if (P.table) o.push([M.table[0] - .7, M.table[1], .75], [M.table[0] + .7, M.table[1], .75]); if (P.stall) o.push([...M.stall, 1.25]); if (P.gong) o.push([...M.gong, .55]); if (P.cata) o.push([...M.cata, 1.1]); if (P.butler) o.push([...M.butler, 1.2]); if (P.gun) o.push([...M.gun, 1.0]); if (P.forest) o.push([...M.shed, 1.15], ...M.trees.filter(q => q[2]).map(q => [q[0], q[1], .85])); if (P.tower && P.jack) o.push([...M.totem, .5]); if (P.street) o.push([...M.light, 1.05]); if (P.tower) for (const g of M.gates) { o.push([...g.tower, .9]); if (P.cata && g.beast !== M.beast) o.push([...g.cata, 1.1]); }
    if (P.market) o.push([M.grill[0], M.grill[1], 1.25], [M.counter[0], M.counter[1] - .8, .75], [M.counter[0], M.counter[1] + .8, .75]); if (P.pond) o.push([...M.pond, 1.4]); if (P.wheel) o.push([...M.wheel, .7]); return this._c = o;
  }
  face(w, x, z, dt) { w.rot = angLerp(w.rot, Math.atan2(x - w.x, z - w.z), Math.min(1, dt * 10)); w.spd = 0; }
  fly(kind, a, b, o = {}) { if (this.flyers.length < 160) this.flyers.push({ kind, a: [a[0], a[1], a[2]], b, t: 0, d: o.d || .32, h: o.h === undefined ? 1.2 : o.h, done: o.done, r: R() * 6 }); else if (o.done) o.done(); }
  stepWorker(w, dt) {
    const S = this.s.stock, M = MAP, ov = this.over(), cap = Math.round(({ miner: 3, smith: 3, courier: 3, hauler: 5, runner: 4, waiter: 4, jack: 5, stoker: 5, porter: 8, cashier: 0 }[w.role] + this.st.wcap) * ov * (w.role === 'porter' ? 1.35 : 1)), wk = dt * this.st.wspd * (this.frenzy > 0 ? 1.4 : 1); w.act = Math.max(0, w.act - dt); w.cap = cap;
    const idle = (x, z) => { if (this.go(w, x, z, dt, .7)) { w.spd = 0; w.idle = (w.idle || 0) + dt; } };
    switch (w.role) {
      case 'porter': { // 肉庫 → 最缺貨的店
        const Q = this.s.shop; if (w.st === 0) { if (this.go(w, M.storeIn[0] + .5 - (w.i % 3) * .5, M.storeIn[1] + 1 + (w.i >> 1) * .5, dt, 1.7)) { this.face(w, ...M.store, dt); w.t += wk; if (w.t > .06) { w.t = 0; w.n++; if (w.n >= cap) { w.st = 1; w.tg = -1; } } } }
        else { if (w.tg < 0 || w.tg === undefined) { let b = 1e9; for (let i = 0; i < 6; i++) if (Q[i].o) { let e = Q[i].st + 10 * this.claimN('porter', i, w); if (e < b) { b = e; w.tg = i; } } if (w.tg >= 0 && w.st === 1) this.claimAdd('porter', w.tg, 1); }
          if (!(w.tg >= 0)) break;
          const x = SHOPS[w.tg].x - 1.1, z = SHOPS[w.tg].z - 1.3; if (this.go(w, x, z, dt, 1.5)) { this.face(w, x, SHOPS[w.tg].z, dt); w.t += dt; if (w.t > .07) { w.t = 0; w.n--; Q[w.tg].st = Math.min(60, Q[w.tg].st + 1); this.fly('crate', [w.x, 1, w.z], [SHOPS[w.tg].x - .5, 1.1, SHOPS[w.tg].z], { d: .22 }); if (w.n <= 0) { w.n = 0; if (w.st === 1) this.claimAdd('porter', w.tg, -1); w.st = 0; } } } }
        break;
      }
      case 'cashier': { // 從錢堆最高的那家開始，一趟順路把每家都收完，再回去放進錢箱
        const free = i => this.claimN('cashier', i, w) === 0;
        if (w.st === 0) { let b = 3, g = -1; for (let i = 0; i < 6; i++) { const n = this.bundles(i); if (n > b && free(i)) { b = n; g = i; } } if (g >= 0) { w.tg = g; w.st = 1; this.claimAdd('cashier', g, 1); } else idle(M.bank[0] + 1.1 + w.i * .6, M.bank[1] + .5); }
        else if (w.st === 1) { const q = this.s.shop[w.tg], x = SHOPS[w.tg].x + 1.6; if (this.go(w, x, SHOPS[w.tg].z - 1.2, dt, 1.8)) { this.face(w, x, SHOPS[w.tg].z, dt); w.t += dt; if (w.t > .035) { w.t = 0; const n = this.bundles(w.tg), a = n <= 1 ? q.cash : Math.min(q.cash, Math.max(q.cash / n, q.cash / 14)); q.cash -= a; w.val[0] = (w.val[0] || 0) + a; w.n = Math.min(26, w.n + 1); this.fly('bundle', [x, .3 + n * .02, SHOPS[w.tg].z - .2], [w.x, .8 + w.n * .13, w.z], { d: .18 }); if (this.bundles(w.tg) <= 1) { w.val[0] += q.cash; q.cash = 0; let b = 1e9, g = -1; for (let i = 0; i < 6; i++) if (this.bundles(i) >= 3 && free(i)) { const d = Math.abs(SHOPS[i].x - SHOPS[w.tg].x); if (d < b) { b = d; g = i; } } if (g >= 0 && w.n < 26) { this.claimAdd('cashier', w.tg, -1); w.tg = g; this.claimAdd('cashier', g, 1); } else { this.claimAdd('cashier', w.tg, -1); w.st = 2; } /* 背滿就先回錢箱，不然店一直有錢可收，他就一直繞、錢永遠不入帳 */ } } } }
        else if (this.go(w, M.bank[0] + .2 + w.i * .5, M.bank[1] + .95, dt, 1.8)) { this.face(w, ...M.bank, dt); w.t += dt; if (w.t > .03) { w.t = 0; const v = (w.val[0] || 0) / Math.max(1, w.n); w.val[0] -= v; this.gainC(v); w.n--; this.bankC = this.time; this.fly('bundle', [w.x, .8 + w.n * .13, w.z], [M.bank[0], .7, M.bank[1]], { d: .2 }); this.ev('bank'); if (w.n <= 0) { this.gainC(w.val[0] || 0); this.ev('banked', w); w.val = []; w.n = 0; w.st = 0; } } }
        break;
      }
      case 'miner': {
        if (w.st === 0) { const a = -.15 + w.i * .36, r = 2.35, x = M.vein[0] + Math.cos(a) * r, z = M.vein[1] - Math.sin(a) * r; if (this.go(w, x, z, dt)) { this.face(w, ...M.vein, dt); w.t += wk; if (w.t > .85) { w.t = 0; w.act = .3; w.n++; this.ev('mine', w); if (w.n >= cap) w.st = 1; } } }
        else if (this.go(w, M.furIn[0] - w.i % 2 * .5, M.furIn[1] + (w.i >> 1) * .5, dt)) { this.face(w, ...M.furnace, dt); w.t += dt; if (w.t > .09 && S.ore < 60) { w.t = 0; w.n--; S.ore++; this.fly('ore', [w.x, .9, w.z], [M.furnace[0] - .6, 1.0, M.furnace[1] - .9]); if (w.n <= 0) { w.n = 0; w.st = 0; } } }
        break;
      }
      case 'smith': {
        const sx = M.anvil[0] - 1.05, sz = M.anvil[1] + .1 + (w.i - .5) * (w.i ? .9 : 0);
        if (w.st === 0) { if (S.ain > 0 && S.blade < 40) { if (this.go(w, sx, sz, dt)) { this.face(w, ...M.anvil, dt); this.hammer(w, dt * this.st.smelt * (this.frenzy > 0 ? 1.6 : 1), 1.35); } } else if (S.fin > 0 && S.ain < 30) w.st = 1; else idle(sx, sz); }
        else if (w.st === 1) { if (S.fin <= 0 && w.n === 0) w.st = 0; else if (this.go(w, ...M.furOut, dt)) { w.t += dt; if (w.t > .1) { w.t = 0; if (S.fin > 0 && w.n < cap) { S.fin--; w.n++; } else w.st = 2; } } }
        else if (this.go(w, ...M.anvIn, dt)) { w.t += dt; if (w.t > .08) { w.t = 0; w.n--; S.ain++; if (w.n <= 0) { w.n = 0; w.st = 0; } } }
        break;
      }
      case 'courier': {
        if (w.st === 0) { if (this.go(w, M.rack[0] - 1.1, M.rack[1] + (w.i - .5) * .8, dt)) { this.face(w, ...M.rack, dt); w.t += dt; if (w.t > .1) { w.t = 0; if (S.blade > 0 && w.n < cap && S.tbl < 40) { S.blade--; w.n++; } else if (w.n >= Math.min(cap, 2) || (w.n > 0 && S.tbl < 2)) w.st = 1; } } }
        else if (this.go(w, M.tblIn[0] - .3 - w.i * .6, M.tblIn[1], dt)) { this.face(w, ...M.table, dt); w.t += dt; if (w.t > .09 && S.tbl < 60) { w.t = 0; w.n--; S.tbl++; this.fly('blade', [w.x, .9, w.z], [M.table[0], 1.1, M.table[1]]); if (w.n <= 0) { w.n = 0; w.st = 0; } } }
        break;
      }
      case 'hauler': {
        if (w.st === 0) {
          if (w.tg && (w.tg.dead || w.tg.fly)) w.tg = null;
          if (!w.tg) { let b = null, bd = 1e9; for (const it of this.items) if (it.rest && !it.fly && !it.claim) { const d = dist(w.x, w.z, it.x, it.z) + R() * .8; if (d < bd) { bd = d; b = it; } } if (b) { b.claim = w; w.tg = b; } }
          if (w.tg) { const g = w.tg; if (dist(w.x, w.z, g.x, g.z) < .55 || this.go(w, g.x, g.z, dt, 1.1)) { for (const it of this.items) if (it.rest && !it.fly && !it.dead && w.val.length < cap && dist(w.x, w.z, it.x, it.z) < .8 * ov) { it.dead = true; if (it.old) this.gainM(-it.val); /* 主角掉的肉：放進倉庫時會再加一次收入，先扣掉 */ if (it.claim && it.claim !== w) { it.claim.tg = null; } if (dist(w.x, w.z, it.x, it.z) > .9) this.fly('meat', [it.x, .2, it.z], [w.x, 1.1, w.z], { d: .25 }); w.val.push(it.val); w.act = .15; } w.tg = null; if (w.val.length >= cap) w.st = 1; } }
          else if (w.val.length) w.st = 1; else idle(MAP.muster[0] - 1.4 + w.i * .55 % 3, MAP.muster[1] - (w.i % 2) * .8);
        } else if (this.go(w, M.storeIn[0] + (w.i % 3 - 1) * .5, M.storeIn[1] + (w.i >> 1) * .25 - .2, dt)) { this.face(w, ...M.store, dt); w.t += dt; if (w.t > .05) { w.t = 0; const v = w.val.pop(); if (v !== undefined) { this.s.meat += v; this.gainM(v); this.fly('meat', [w.x, 1.1, w.z], [M.store[0] + .9, .7, M.store[1] + .7]); this.bankPop = this.time; } if (!w.val.length) { w.st = 0; if (w.tg) { w.tg.claim = null; w.tg = null; } } } }
        w.n = w.val.length; break;
      }
      case 'jack': {
        if (w.st === 0) {
          if (!w.tg || w.tg.st !== 'up' || w.tg.hp <= 0) { let b = null, bd = 1e9; for (const t of this.trees) if (t.st === 'up' && t.hp > 0 && (!t.by || t.by === w || t.big)) { const d = dist(w.x, w.z, t.x, t.z) + (t.big ? 5 : 0) + (dist(this.p.x, this.p.z, t.x, t.z) < 3.4 ? 7 : 0); /* 玩家身邊的樹留給玩家 */ if (d < bd) { bd = d; b = t; } } if (w.tg && w.tg.by === w) w.tg.by = null; w.tg = b; if (b && !b.big) b.by = w; }
          const g = w.tg; if (!g) { w.n ? w.st = 1 : idle(M.shedIn[0] + 1, M.shedIn[1] + w.i * .4); break; } const a = g.big ? 1.2 + w.i * .8 : 1.1, r2 = g.big ? 1.45 : 1.05;
          if (this.go(w, g.x + Math.sin(a) * r2, g.z + Math.cos(a) * r2 * .8, dt)) { this.face(w, g.x, g.z, dt); w.t += wk * (1 + (ov - 1) * .14); if (w.t > .8) { w.t = 0; w.act = .3; const n = this.chopTree(g, w); for (let i = 0; i < n && w.n < cap; i++) { w.n++; this.fly('log', [g.x, 1.4 + R(), g.z], [w.x, 1, w.z], { d: .3 }); } if (w.n >= cap) { w.st = 1; if (g.by === w) g.by = null; w.tg = null; } } }
        } else if (this.go(w, M.shedIn[0] - w.i % 3 * .45, M.shedIn[1] + (w.i % 2) * .4, dt)) { this.face(w, ...M.shed, dt); w.t += dt; if (w.t > .07) { w.t = 0; w.n--; const v = this.logVal(); this.s.wood += v; this.gainW(v); this.fly('log', [w.x, 1, w.z], [M.shed[0], 1, M.shed[1]]); if (w.n <= 0) { w.n = 0; w.st = 0; } } }
        break;
      }
      case 'stoker': {
        if (w.st === 0) { if (S.fuel > 24) idle(M.shedIn[0] + 1.2, M.shedIn[1] + .9); else if (this.go(w, M.shedIn[0] + .9, M.shedIn[1] + .3, dt, 1.2)) { w.t += dt; if (w.t > .09) { w.t = 0; const c = this.logVal() * .5; if (w.n < cap && this.s.wood >= c) { this.s.wood -= c; w.n++; } else if (w.n) w.st = 1; } } }
        else if (this.go(w, M.fuelIn[0] - .6, M.fuelIn[1] + .1, dt, 1.2)) { this.face(w, ...M.furnace, dt); w.t += dt; if (w.t > .09) { w.t = 0; w.n--; S.fuel++; this.fly('log', [w.x, 1, w.z], [M.furnace[0] - .6, 1, M.furnace[1] - .8]); if (w.n <= 0) { w.n = 0; w.st = 0; } } }
        break;
      }
      case 'runner': {
        if (w.st === 0) { if (S.raw > 24) idle(M.storeIn[0] + .8, M.storeIn[1] + .6); else if (this.go(w, M.storeIn[0] + .6 + w.i * .5, M.storeIn[1] + .5, dt, 1.25)) { w.t += dt; if (w.t > .08) { w.t = 0; const c = this.sliceVal() * .4; if (this.s.meat >= c && w.n < cap) { this.s.meat -= c; w.n++; } else if (w.n) w.st = 1; } } }
        else if (this.go(w, M.grillIn[0] - w.i * .3, M.grillIn[1] + w.i * .5, dt, 1.25)) { w.t += dt; if (w.t > .08) { w.t = 0; w.n--; S.raw++; this.fly('meat', [w.x, 1, w.z], [M.grill[0] - .5, 1.1, M.grill[1] + .3]); if (w.n <= 0) { w.n = 0; w.st = 0; } } }
        break;
      }
      case 'waiter': {
        if (w.st === 0) { if (this.go(w, M.grillOut[0] + w.i * .5, M.grillOut[1] + w.i * .3, dt)) { w.t += dt; if (w.t > .1) { w.t = 0; if (S.dish > 0 && w.n < cap && S.cnt < 24) { S.dish--; w.n++; } else if (w.n >= 2 || (w.n && S.cnt < 2)) w.st = 1; } } }
        else if (this.go(w, M.cntIn[0], M.cntIn[1] + w.i * .5, dt)) { this.face(w, ...M.counter, dt); w.t += dt; if (w.t > .09) { w.t = 0; w.n--; S.cnt++; this.fly('dish', [w.x, .9, w.z], [M.counter[0], 1.1, M.counter[1]]); if (w.n <= 0) { w.n = 0; w.st = 0; } } }
        break;
      }
    }
  }
  hammer(w, d, need) { const S = this.s.stock; w.t += d; w.ham = w.t / need; if (w.t - (w.hh || 0) > need / 3) { w.hh = w.t; w.act = .22; this.ev('clink', w); } if (w.t > need) { w.t = 0; w.hh = 0; w.ham = 0; if (S.ain > 0) { S.ain--; S.blade++; this.s.made++; this.fly('blade', [MAP.anvil[0], 1, MAP.anvil[1]], [MAP.rack[0], 1.1, MAP.rack[1]], { h: 1.4 }); this.ev('forge'); } } }
  /* ---- 招募與隊伍 ---- */
  addRecruit(now) { const i = this.recruits.length; this.recruits.push({ x: MAP.recruit[0] + (now ? i * .95 : 8), z: MAP.recruit[1] + (R() - .5) * .2, rot: Math.PI, walk: R() * 9, c: R(), spd: 0 }); }
  addFighter(now) {
    const used = new Set(this.fighters.map(f => f.slot)); let sl = 0; while (used.has(sl)) sl++;
    const f = { slot: sl, x: MAP.recruit[0], z: MAP.recruit[1], rot: Math.PI, hp: this.st.ahp, max: this.st.ahp, st: now ? 'run' : 'gear', t: 0, walk: R() * 9, sw: 0, cd: R() * .8, c: R(), hit: 0, spd: 0 }; if (now) { const q = this.slotPos(f); f.x = q[0]; f.z = q[1] + 1; } this.fighters.push(f); return f;
  }
  isGun(f) { return f.slot % 3 === 2 && Math.floor(f.slot / 3) < this.st.agun; }
  slotPos(f) { if (this.isGun(f)) { const j = Math.floor(f.slot / 3), a = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .19, r = 3 * this.b.size + 4.6 + (j % 2) * .5; return [MAP.beast[0] + Math.sin(a) * r, MAP.beast[1] + Math.cos(a) * r]; } const b = this.b, row = f.slot < 11 ? 0 : f.slot < 22 ? 1 : 2, k = f.slot - row * 11, n = 11, o = ((k % 2 ? 1 : -1) * Math.ceil(k / 2)) / (n - 1) * 2, a = o * 1.32, s = b.size, r = 1 + row * .28; return [MAP.beast[0] + Math.sin(a) * (2.75 * s * r + .75), MAP.beast[1] + Math.cos(a) * (3.1 * s * r + .75)]; }
  stepArmy(dt) {
    const S = this.s.stock, fz = this.frenzy > 0 ? 1.8 : 1; this.recT -= dt; if (this.recT <= 0 && this.recruits.length < 6) { this.recT = 1.1; this.addRecruit(); }
    this.recruits.forEach((r, i) => { const tx = MAP.recruit[0] + i * .95, d = tx - r.x; r.spd = 0; if (Math.abs(d) > .05) { const m = clamp(d, -3.6 * dt, 3.6 * dt); r.x += m; r.walk += Math.abs(m); r.spd = 3; r.rot = angLerp(r.rot, d < 0 ? -Math.PI / 2 : Math.PI / 2, dt * 8); } else r.rot = angLerp(r.rot, i ? -Math.PI / 2 : 0, dt * 8); });
    const f0 = this.recruits[0]; if (this.s.pads.table && f0 && f0.x < MAP.recruit[0] + .3 && S.tbl > 0 && this.fighters.length < this.st.acnt && (this.recG = (this.recG || 0) - dt) <= 0) { S.tbl--; this.recG = this.fighters.length < 3 ? 0 : (this.b.info.boss && this.b.st === 'on' ? CREW.gapB : CREW.gap) / (this.frenzy > 0 ? 1.6 : 1); /* 補人要時間：打獸王時更慢，敲鑼會快一點 */ this.recruits.shift(); const f = this.addFighter(); f.x = f0.x; f.z = f0.z; f.c = f0.c; f.rot = f0.rot; this.fly('blade', [MAP.table[0], 1.1, MAP.table[1]], [f.x, .9, f.z], { d: .25 }); this.ev('recruit', f); }
    const b = this.b;
    for (const f of this.fighters) {
      f.t += dt; f.sw = Math.max(0, f.sw - dt * 3.2); f.hit = Math.max(0, f.hit - dt * 3); f.spd = 0; if (f.max !== this.st.ahp) { f.hp += this.st.ahp - f.max; f.max = this.st.ahp; }
      if (f.st === 'gear') { f.rot += dt * 9; if (f.t > .75) { f.st = 'run'; f.rot = Math.PI; } continue; }
      if (f.kx) { f.x += f.kx * dt; f.z += f.kz * dt; f.kx *= 1 - 6 * dt; f.kz *= 1 - 6 * dt; if (Math.abs(f.kx) + Math.abs(f.kz) < .4) f.kx = 0; }
      const q1 = b.st === 'on' ? this.slotPos(f) : [MAP.beast[0] + Math.sin(f.slot * 2.4) * (2 + f.slot * .14), MAP.beast[1] + 8 - (f.slot % 5) * .7], q = Lay.inF(f) ? q1 : Lay.way(f, q1[0], q1[1], this.s.pads), dx = q[0] - f.x, dz = q[1] - f.z, d = Math.hypot(dx, dz);
      if (d > .18) { const v = (Lay.inF(f) ? 3.7 : dist(f.x, f.z, this.p.x, this.p.z) > 20 ? 3.7 * MAP.walk : 5.2) * fz ** .4, m = Math.min(d, v * dt); f.x += dx / d * m; f.z += dz / d * m; f.walk += m; f.spd = v; f.rot = angLerp(f.rot, Math.atan2(dx, dz), Math.min(1, dt * 10)); }
      else if (b.st === 'on') { f.rot = angLerp(f.rot, Math.atan2(MAP.beast[0] - f.x, MAP.beast[1] - f.z), Math.min(1, dt * 10)); f.cd -= dt * this.st.arate * fz; if (f.cd <= 0) { const g = this.isGun(f); f.cd += BAL.armyT * (g ? 1.3 : 1) * (.9 + R() * .2); f.sw = 1; if (g) { const a = Math.atan2(f.x - MAP.beast[0], f.z - MAP.beast[1]); this.ev('bang', { x: f.x, z: f.z, tx: MAP.beast[0] + Math.sin(a) * 2.3 * b.size, ty: 1.6 + R() * 1.6, tz: MAP.beast[1] + Math.cos(a) * 2.8 * b.size, n: 1 }); } this.hurt(this.ad() * (g ? 1.45 : 1) * this.mix(1), f.x, f.z, 1); if (b.st !== 'on') break; } }
      else f.cheer = this.time;
    }
    this.s.fighters = this.fighters.length;
  }
  /* ---- 巨獸 ---- */
  sliceVal() { return Math.min(1e290, soft(this.b.info.val, ECO.base.meat) * this.st.meatMul); }
  /* 照升級算出來的火力：主角用最強的那把、隊伍滿編。跟實際打出來的比，取高的 */
  might0() {
    const t = this.st, P = this.s.pads, m = k => this.mix(k), a = this.ad(), cr = (1 + 2 * t.crit) * (1 + t.powl); let w = 0; for (const W of this.weps()) w = Math.max(w, W.dmg / W.cd);
    return 1.45 * cr * (a * (m(1) * t.acnt * t.arate / BAL.armyT + (P.tower ? m(2) * 1.3 * t.bowd * t.bows / 1.5 : 0) + (P.cata ? m(2) * 10 * t.catd / 6 : 0) + m(3) * (2.7 * (t.pseal || 0) + 3.6 * (t.pbear || 0))) + m(0) * t.pd * w * t.aspd / BAL.chop * 1.5);
  }
  /* 主角每秒靠「砍掉固定比例」打掉幾成血 */
  mineR() { const t = this.st; return BAL.mine * t.aspd / BAL.chop * (1 + 2 * t.crit) * (1 + t.powl) * this.mix(0) * 1.4; }
  /* 每打倒一隻獸王，下一輪（四隻巨獸後接一隻獸王）就換到下一個開放的入口；獸王會提早六秒預告 */
  gateOf(st) { if (st < 10 && !this.s.camp) return 0; /* 新玩家先都在最近的入口 */ const G = MAP.gates || [], O = G.map((g, i) => i).filter(i => !G[i].need || this.s.pads[G[i].need]); return O.length ? O[Math.floor((st + 1) / 5) % O.length] : 0; }
  spawnBeast(now) {
    const s = this.s, g0 = MAP.gi || 0, g1 = this.gateOf(s.stage), mv = !now && g0 !== g1; Lay.gate(g1); const i = beastInfo(s.stage); i.hp *= this.st.hpM * (this.s.cold || 1); i.hp0 = i.hp;
    if (i.boss) { const k = s.bm && s.bm[0] === s.stage && now ? s.bm[1] : Math.max(1, Math.max(Math.min(s.pk || 0, this.might0() * 3), this.might0()) * FLOOR / (1 - Math.min(.7, FLOOR * this.mineR())) / i.hp); s.bm = [s.stage, k]; if (k > 1) { i.hp *= k; const q = (FLOOR + 3.6) / (FLOOR / k + 3.6); i.rx *= q; i.pay = q; } else if (s.stage >= 20) { const L = Math.max(45, 1.2 * FLOOR / (1 - Math.min(.7, FLOOR * this.mineR()))), mx = Math.max(Math.min(s.pk || 0, this.might0() * 3), this.might0()) * L; if (i.hp > mx) { const q = (L + 3.6) / (L * i.hp / mx + 3.6); i.hp = mx; i.rx *= q; i.pay = q; } } } /* 出場時就定好，打到一半不會變；多打的時間照比例多給獎勵 */
    this.b = { info: i, size: i.size, hp: i.hp * (now ? clamp(this.s.hpFrac, .02, 1) : 1), max: i.hp, acc: 0, st: now ? 'on' : 'enter', t: 0, z: now ? MAP.beast[1] : MAP.beastIn[1], cd: 4.5, flash: 0, punch: 0, atk: 0, lean: 0, step: 0, name: i.name, bars0: undefined, sl: undefined, herd: undefined, ch: undefined, sh: undefined, brk: undefined, ai: undefined, atkK: undefined, cht: undefined, h0: undefined, half: undefined, hk: undefined, ice: undefined, mad: undefined, mv: undefined, mvk: undefined, shM: undefined, sht: undefined, t0: undefined, tl: undefined, who: undefined }; this.b.ly = this.layers(); this.hazards = []; if (mv) { this.b.t = -6; this.b.step = -99; this.gHot = true; this.ev('gate', MAP.gates[g1]); } this.ev(now ? 'beastNow' : 'beastIn', i); }
  /* 獸王冰甲：只有主角親手打得破，打破會暈 2.5 秒、全隊傷害 ×1.5；太久沒打破會自己化掉 */
  armor() {
    const b = this.b, st = this.s.stage; if (!b.info.boss || st < 9) return; const L = st >= 40 ? [.84, .68, .52, .36, .2] : [.75, .5, .25], i = b.ai || 0; if (b.sh > 0 || i >= L.length || b.hp > b.max * L[i]) return;
    b.hp = Math.max(b.hp, b.max * (L[i] - .01)); b.ai = i + 1; b.brk = 0; b.sh = b.shM = 4 + Math.min(4, st * .03); b.sht = 14; this.ev('armor', b);
  }
  /* 血條：總血量分成 bars 條，打完一條就掉一份獎勵。獸王剩一半會換招，剩四分之一會發狂 */
  layers() { const b = this.b; return b.hp <= 0 ? 0 : Math.min(b.info.bars, Math.ceil(b.hp / b.max * b.info.bars - 1e-9)); }
  breakBars(n) {
    const b = this.b, i = b.info, k = n * i.rx / i.bars, m = Math.max(3, Math.min(16, Math.round(i.n * .4 * k))), v = this.sliceVal() * i.n * .4 * k / m; for (let j = 0; j < m; j++) { const a = (R() - .5) * 2.6; this.item(MAP.beast[0] + Math.sin(a) * 1.8, 2 + R() * 2.5, MAP.beast[1] + 1.8 + R() * 1.5, Math.sin(a) * (2 + R() * 3), 5 + R() * 4, 2 + R() * 5, v); }
    for (let j = 0; j < n; j++) { this.count('kill'); if (i.boss) this.count('boss'); }
    let c = 0; if (i.boss) { c = this.bounty(k); } this.ev('layer', { n, left: b.ly, c });
    if (i.boss && this.s.stage >= 4) { const f = b.hp / b.max; if (!b.half && f <= .5) { b.half = 1; b.mv = { stomp: 'ring', ring: 'line', line: 'stomp' }[i.atk]; b.cd = Math.min(b.cd, 1); this.ev('newMove', b); } if (!b.mad && f <= .25) { b.mad = 1; this.ev('mad', b); } }
  }
  bounty(k) { if (!(this.s.pads.market || this.s.pads.street)) return 0; const c = Math.ceil(8 * soft(1 + this.s.stage * .19, ECO.base.coin) * this.st.coinMul * k); this.gainC(c); return c; }
  bones() { const n = Math.max(1, Math.round(this.boneAt() * .05)) * this.st.boneN, k = Math.min(5, n); for (let j = 0; j < k; j++) { const a = (j - (k - 1) / 2) * .5; this.bonesD.push({ x: MAP.beast[0] + Math.sin(a), y: 3, z: MAP.beast[1] + 2, vx: Math.sin(a) * 4, vy: 9, vz: 4 + R() * 2, n: n / k, t: 0, rot: R() * 6, rest: false }); } this.ev('boneDrop', n); }
  chip(v) { const b = this.b; if (!(b.sh > 0)) return; b.sh -= v; if (b.sh > 0) return; b.sh = 0; b.brk = 2.5; b.cd = Math.max(b.cd, 2.7); b.ch = 0; this.hazards = []; for (let i = 0; i < 10; i++) this.dropSlice(this.p.x, this.p.z, this.sliceVal(), 0); this.ev('armorBreak', b); }
  /* 獸王至少撐 STEADY 秒：打得比這快的部分只算兩成。屬性、寶箱、野區加成怎麼疊，王都不會幾秒就倒 */
  /* 這一刻最多還能扣多少（二十秒那條線） */
  room(b) { return b.t0 === undefined ? b.hp : Math.max(0, b.hp - b.max * Math.max(0, b.h0 - .02 - (this.time - b.t0) * .98 / 20)); }
  steady(b, d) {
    if (typeof DMY !== 'undefined' && DMY.busy) return d; if (b.t0 === undefined) { b.t0 = this.time; b.h0 = b.hp / b.max; }
    const free = Math.max(0, b.hp - b.max * (b.h0 - (this.time - b.t0) / STEADY)); const line = this.room(b); return Math.min(d <= free || this.held ? d : free + (d - free) * .2, line); /* held：千層切是把好幾秒的傷害存著一次爆，不算打太快；二十秒那條線照樣守 */
  }
  hurt(d, x, z, kind, far) {
    const b = this.b; if (b.st !== 'on') return; let cr = false; d *= (1 + this.st.powl) * (this.might > 0 ? 1.5 : 1) * (kind !== 0 && this.frostT > 0 ? 1.15 : 1); if (R() < this.st.crit) { d *= 3; cr = true; } if (b.info.hp0 && !this.noD) this.dA = (this.dA || 0) + d * (kind === 0 ? 1 - (this.mS || 0) : 1); if (b.ice > 0) d *= 1.5; if (b.sh > 0) d *= kind === 0 ? .5 : .1; else if (b.brk > 0) d *= 1.5;
    if (b.info.boss) d = this.steady(b, d); b.hp -= d; this.armor(); b.flash = 1; b.punch = Math.min(1, b.punch + (kind === 0 ? .8 : .25)); b.lean = clamp((MAP.beast[0] - x) * .1, -.5, .5);
    b.acc += Math.min(d, b.max) / b.max * b.info.n * b.info.rx; const c = Math.min(Math.floor(b.acc), 14); if (b.acc >= 1) { const v = Math.floor(b.acc) * this.sliceVal() / c; b.acc -= Math.floor(b.acc); for (let i = 0; i < c; i++) { this.dropSlice(x, z, v, kind); if (this.st.twin && R() < this.st.twin) this.dropSlice(x, z, v, kind); } }
    this.ev('hit', { d, x, z, kind, cr, far }); { const l = this.layers(), n = b.ly - l; b.ly = l; if (n > 0) this.breakBars(n); } if (b.hp <= 0) this.killBeast();
  }
  dropSlice(x, z, v, kind) {
    const s = this.b.size, a = Math.atan2(x - MAP.beast[0], z - MAP.beast[1]) + (R() - .5) * .9, sx = MAP.beast[0] + Math.sin(a) * 2.2 * s, sz = MAP.beast[1] + Math.cos(a) * 2.7 * s, sp = 2.2 + R() * 3.0;
    if (kind === 0) { const y = 1.6 + R() * 1.6, vy = 4 + R() * 2.5, t = (vy + Math.sqrt(vy * vy + 34 * y)) / 17, b = R() * TAU, r = .3 + R() * 1.15; this.item(sx, y, sz, (x + Math.sin(b) * r - sx) / t, vy, (z + Math.cos(b) * r + .2 - sz) / t, v); return; } // 自己砍的肉落在自己腳邊
    this.item(sx, 1.6 + R() * 2.2, sz, Math.sin(a) * sp * .8, 3.5 + R() * 3, Math.abs(Math.cos(a)) * sp + 1.2, v);
  }
  item(x, y, z, vx, vy, vz, val, gold, old) { // old：原本就在背上、掉出來的，撿回來照原價，也不再算一次收入
    if (this.items.length > 170 && !old) { const it = this.items[Math.floor(R() * this.items.length)]; if (!it.dead && !it.old) { it.val += val; return; } }
    this.items.push({ x, y, z, vx, vy, vz, val, gold, old, rest: false, t: 0, rot: R() * 6, sp: (R() - .5) * 14, tilt: R() * 6 });
  }
  killBeast() {
    const b = this.b, i = b.info; for (const f of this.fighters) f.hp = f.max; /* 打贏了，活著的隊員補滿血 */ this.lost = 0; if (b.ice > 0) { b.ice = 0; this.ev('iceOut', b); } b.hp = 0; b.st = 'dead'; b.t = 0; this.hazards = []; const n = Math.round(i.n * .4), v = this.sliceVal(); for (let k = 0; k < n; k++) { const a = (R() - .5) * 2.6; this.item(MAP.beast[0] + Math.sin(a) * 1.5, 1.5 + R() * 3, MAP.beast[1] + 1.4 + R() * 2, Math.sin(a) * (2 + R() * 4), 5 + R() * 6, 2 + R() * 5.5, v); }
    if (i.boss) { const c = this.bounty(i.pay || 1); if (c) this.ev('coins', c); if (R() < this.st.boneP || this.s.miss >= 4) { this.s.miss = 0; this.bones(); } else this.s.miss++; } // 獸骨只在打倒獸王時抽一次，連四隻沒掉，第五隻一定掉
    { const k0 = this.weps().length; this.s.kills++; if (this.weps().length > k0) this.ev('newWep', WEAPONS.find(w => w.k0 === this.s.kills)); } this.s.stage++; this.s.best = Math.max(this.s.best, this.s.stage); this.s.hpFrac = 1; this.ev('kill', i);
  }
  stepBeast(dt) {
    const b = this.b; if (this.gHot && Lay.inF(this.p)) this.gHot = false; b.t += dt; b.flash = Math.max(0, b.flash - dt * 7); b.punch = Math.max(0, b.punch - dt * 5); b.atk = Math.max(0, b.atk - dt);
    if (b.st === 'dead') { if (b.t > 1.9) this.spawnBeast(false); return; }
    if (b.st === 'enter') { const k = clamp(b.t / 1.7, 0, 1); b.z = lerp(MAP.beastIn[1], MAP.beast[1], 1 - Math.pow(1 - k, 1.6)); const s = Math.floor(b.t / (b.t < 0 ? 1.2 : .34)); if (s !== b.step) { b.step = s; this.ev('stomp', b.t < 0 ? .1 : .35); } if (k >= 1) { b.st = 'on'; b.t = 0; this.ev('roar', b.info); } return; }
    /* 真的在打的時候才計時：20 秒左右的平均，記住最高的，慢慢才忘掉，換掉武器騙不到 */
    { const s = this.s, k = Math.min(1, dt / 20); this.dE = (this.dE || 0) * (1 - k) + (this.dA || 0) / 20; this.dA = 0; this.dN = Math.min(1, (this.dN || 0) + k * 1.6); s.pk = Math.max((s.pk || 0) * (1 - dt / 900), this.dN >= 1 ? this.dE : 0); }
    this.s.hpFrac = b.hp / b.max; b.cd -= dt * (this.frostT > 0 ? .8 : 1);
    if (b.ice > 0) { b.cd = Math.max(b.cd, 1); b.ch = 0; b.sht += dt; if ((b.ice -= dt) <= 0) this.ev('iceOut', b); }
    if (b.cd <= 0 && (this.fighters.length || Lay.inF(this.p))) {
      const st = this.s.stage, dif = clamp(st / 30, 0, 1), TT = b.tl = teleOf(st, b.info.boss), inF = Lay.inF(this.p); b.cd = (b.mad ? .72 : 1) * (BAL.atkCd[0] + BAL.atkCd[1] / (1 + st / 30) + R()) * this.st.spike; b.atk = TT + .35; b.ch = inF && st >= 6 ? Math.min(4, 1 + Math.floor(st / 35)) + (b.info.boss ? 1 : 0) : 0; b.cht = .7; /* 追擊：接著往主角腳下砸 */ const A = [], add = (x, z, r, d = 0) => A.push({ x, z, r, t: 0, T: TT + d, ice: (b.mv || b.info.atk) !== 'stomp' });
      const cx = MAP.beast[0], cz = MAP.beast[1], s = b.size;
      const atk = b.mv || b.info.atk; b.atkK = atk; if (atk === 'stomp') { const n = 3 + Math.round(dif * 5); for (let i = 0; i < n; i++) { const f = this.fighters[Math.floor(R() * this.fighters.length)], a = (R() - .5) * 2.4; const x = f && R() < .7 ? f.x + (R() - .5) * .8 : cx + Math.sin(a) * (3.4 * s + R() * 2.5), z = f && R() < .7 ? f.z + (R() - .5) * .8 : cz + Math.cos(a) * (3.6 * s + R() * 2.5); add(x, z, 1.05 + R() * .3, i * .06); } if (Lay.inF(this.p)) add(this.p.x, this.p.z, 1.15, .1); }
      else if (atk === 'line') { const lanes = 1 + Math.round(dif * 2), pl = Lay.inF(this.p); for (let l = 0; l < lanes; l++) { const a = l === 0 && pl ? Math.atan2(this.p.x - cx, this.p.z - cz) : (R() - .5) * 1.9; for (let i = 0; i < 5; i++) { const r = 3.2 * s + i * 1.55; add(cx + Math.sin(a) * r, cz + Math.cos(a) * r, .95, i * .12); } } }
      else { const n = 7 + Math.round(dif * 3), r = 3.5 * s + .5, gap = Math.floor(R() * n); for (let i = 0; i < n; i++) if (i !== gap && i !== gap + 1) { const a = -1.35 + 2.7 * i / (n - 1); add(cx + Math.sin(a) * r, cz + Math.cos(a) * r, .95, i * .05); } }
      for (const h of A) Lay.keep('field', h, .6); this.hazards.push(...A); this.ev('warn'); if (b.info.boss) this.crewWave(TT);
    }
    if (b.sh > 0) { b.sht -= dt; if (b.sht <= 0) { b.sh = 0; this.ev('armorOff', b); } } b.brk = Math.max(0, (b.brk || 0) - dt);
    if (b.ch > 0 && (b.cht -= dt) <= 0) { b.ch--; b.cht = .62; const p = this.p; if (Lay.inF(p) && p.stun <= 0) { this.hazards.push({ x: p.x + p.vx * .3, z: p.z + p.vz * .3, r: 1.1, t: 0, T: b.tl * .85, ice: b.atkK !== 'stomp' }); this.ev('chase'); } }
    let any = false;
    for (const h of this.hazards) { h.t += dt; if (h.t >= h.T && !h.done) { h.done = true; any = true; this.ev('boom', h); for (const f of this.fighters) if (f.st !== 'gear' && dist(f.x, f.z, h.x, h.z) < h.r + .1) this.hitFighter(f, h); if (this.p.stun <= 0 && this.p.safe <= 0 && dist(this.p.x, this.p.z, h.x, h.z) < h.r) this.hitPlayer(h); } }
    if (any) this.ev('stomp', .5); if (this.lost > (this.lostN || 0)) { const n = this.lost - (this.lostN || 0); if (this.hazards.every(h => h.done || h.T - h.t > .3)) { this.lostN = this.lost; this.ev('crewLost', n); } } else this.lostN = this.lost; this.hazards = this.hazards.filter(h => h.t < h.T + .55);
  }
  get pow() { return beastPow(this.s.stage, this.s.camp, this.b.info.boss); }
  /* 獸王掃隊伍：一次罩住好幾個隊員，剩一半、剩四分之一時罩更多；離主角遠一點，主角挨打跟以前一樣 */
  crewWave(T) {
    const b = this.b, p = this.p, F = this.fighters.filter(f => f.st !== 'gear'), k = F.length < 3 ? 0 : Math.round(F.length * CREW.wave[b.mad ? 2 : b.half ? 1 : 0] * (.3 + .7 * Math.min(2.4, this.s.stage / 100)) + .3);
    for (let i = 0; i < k && F.length; i++) { const q = this.slotPos(F.splice(Math.floor(R() * F.length), 1)[0]); if (!Lay.inF(p) || dist(q[0], q[1], p.x, p.z) > 2.6) this.hazards.push({ x: q[0], z: q[1], r: 1.35, t: 0, T: T + .1 + i * .05, ice: b.atkK !== 'stomp', crew: 1 }); }
  }
  /* 隊員挨一下扣多少血 */
  get fpow() { const b = this.b, n = crewRef(this.s.stage, this.s.camp), a = this.st.ahp; return a * Math.pow(n / a, a > n ? CREW.over : CREW.soft) * (b.info.boss ? CREW.boss * (.55 + .45 * Math.min(1.8, this.s.stage / 100)) * (b.mad ? CREW.mad : b.half ? CREW.half : 1) : CREW.beast); }
  hitFighter(f, h) { const a = Math.atan2(f.x - MAP.beast[0], f.z - MAP.beast[1]); if (f.inv > this.time) return; f.inv = this.time + .5; f.hp -= this.fpow; f.hit = 1; f.kx = Math.sin(a) * 5; f.kz = Math.cos(a) * 5; if (f.hp <= 0) { f.dead = true; this.gone.push({ x: f.x, y: .3, z: f.z, vx: Math.sin(a) * 5 + (R() - .5) * 3, vy: 11 + R() * 4, vz: 5 + R() * 4, t: 0, c: f.c }); this.fell.push({ x: f.x, z: f.z, t: 0, r: R() * 6 }); if (this.fell.length > 14) this.fell.shift(); this.lost++; this.ev('ko', f); } }
  hitPlayer() {
    const p = this.p, w = this.pow; p.stun = Math.min(1.4, .7 + .12 * (w - 1)); p.safe = p.stun + .9; p.hurt = 1; const n = Math.min(80, Math.floor(24 * w), Math.floor(p.stack.length * Math.min(.6, .25 + .05 * (w - 1)))); for (let i = 0; i < n; i++) { const a = R() * TAU; this.item(p.x, 1.6 + i * .06, p.z, Math.sin(a) * 3, 4 + R() * 2, Math.cos(a) * 2 + 1, p.stack.pop(), 0, 1); } p.hp -= w >= 5 ? 3 : w >= 2.6 ? 2 : 1; p.rg = 9; if (p.hp <= 0) this.down(); else this.ev('ouch', n);
  }
  /* 血打光：被抬回營火邊，背上的肉掉一半，巨獸趁機喘口氣 */
  down() {
    const p = this.p, b = this.b, m = Math.floor(p.stack.length / 2), n = Math.min(40, m); let v = 0; for (let i = 0; i < m; i++) v += p.stack.pop(); for (let i = 0; i < n; i++) { const a = R() * TAU; this.item(p.x, 1.6, p.z, Math.sin(a) * 3, 4 + R() * 3, Math.cos(a) * 2 + .5, v / n, 0, 1); }
    this.ev('down', { n: m, x: p.x, z: p.z }); b.hp = Math.min(b.max, b.hp + b.max / b.info.bars); b.ly = this.layers(); b.ch = 0; p.x = p.px = MAP.home[0]; p.z = p.pz = MAP.home[1]; p.vx = p.vz = 0; p.stun = 2; p.safe = 4; p.hp = this.st.php; p.heat = p.rage = p.combo = 0;
  }
  /* ---- 玩家 ---- */
  /* 頂著牆走、旁邊不遠就是門或橋：順著牆把人帶過去，不用對得很準 */
  slide(p, ix, iz, v) {
    let b = null, bd = 8; for (const l of Lay.now.links) if (Lay.open(l, this.s.pads)) for (const [m, o] of [[l.p[0], l.p[1]], [l.p[l.p.length - 1], l.p[l.p.length - 2]]]) { const dx = o[0] - m[0], dz = o[1] - m[1], L = Math.hypot(dx, dz) || 1; if ((dx * ix + dz * iz) / L < .55) continue; const ex = m[0] - p.x, ez = m[1] - p.z, a = ex * ix + ez * iz, s = Math.hypot(ex - ix * a, ez - iz * a); if (Math.abs(a) < 4 && s < bd) { bd = s; b = [ex - ix * a, ez - iz * a, s]; } }
    if (b && b[2] > .05) { const k = Math.min(v, b[2]) / b[2]; p.x += b[0] * k; p.z += b[1] * k; Lay.confine(p, this.s.pads, .35); } }
  clampPlayer(p) {
    const r = .35; Lay.confine(p, this.s.pads, r); const was = this.region(p.x, p.z);
    if (was === 3) for (const t of this.trees) if (!t.big && t.st === 'up') { const d = dist(p.x, p.z, t.x, t.z); if (d < .75 && d > .001) { p.x = t.x + (p.x - t.x) / d * .75; p.z = t.z + (p.z - t.z) / d * .75; } }
    this.pushPlayer(p, r);
    if (this.b.st !== 'dead') { const s = this.b.size, ex = (p.x - MAP.beast[0]) / (2.5 * s + .3), ez = (p.z - MAP.beast[1]) / (3.0 * s + .3), d = Math.hypot(ex, ez); if (d < 1 && d > .01) { p.x = MAP.beast[0] + ex / d * (2.5 * s + .3); p.z = MAP.beast[1] + ez / d * (3.0 * s + .3); } }
  }
  /* ---- 武器 ---- */
  /* 拿過的武器永遠是你的，遷營也不會鎖回去 */
  weps() { const o = this.s.own; return WEAPONS.filter(q => !q.req || o[q.id] || q.req(this.s)); }
  wep() { const l = this.weps(); return l.find(q => q.id === this.s.wep) || l[0]; }
  /* 隨身三把：玩家自己排，沒排過就照最近用的 */
  slots() { const s = this.s, own = this.weps().map(q => q.id), L = []; for (const k of [...(s.ws || s.wq || []), ...own]) if (own.includes(k) && !L.includes(k) && L.length < 3) L.push(k); const c = own.includes(s.wep) ? s.wep : own[0]; if (!L.includes(c)) L[L.length < 3 ? L.length : 0] = c; return L; }
  putSlot(id, i) { const L = this.slots(); if (!this.weps().some(q => q.id === id) || i >= Math.max(L.length, 1)) return false; const j = L.indexOf(id), o = L[i]; if (j === i) return false; L[i] = id; if (j >= 0) L[j] = o; this.s.ws = L; if (!L.includes(this.wep().id)) this.setWep(id); return true; }
  setWep(id) { const q = this.weps().find(k => k.id === id); if (!q || q === this.wep()) return false; const pre = this.wep().id, sl = (this.s.ws || []).includes(id) ? this.s.ws : this.slots(); if (!sl.includes(id)) { sl[Math.max(0, sl.indexOf(pre))] = id; this.s.ws = sl; } else this.s.ws = sl; this.s.wep = id; this.p.combo = this.p.heat = this.p.rage = this.p.hits = this.p.aimN = 0; this.p.swT = 0; this.s.wq = [id, pre, ...(this.s.wq || []).filter(k => k !== id && k !== pre)]; this.ev('wep', q); return true; }
  pk(W, i) { return this.wtier(W.id) >= PICKS[i].t && ((this.s.wpk || {})[W.id] || '')[i] || '-'; } // 選的路線：a、b，還沒選是 -
  setPick(id, i, c) { const o = this.s.wpk || (this.s.wpk = {}), q = (o[id] || '--').padEnd(2, '-').split(''); if (this.wtier(id) < PICKS[i].t) return false; q[i] = c; o[id] = q.join(''); this.ev('pickW', WEAPONS.find(w => w.id === id)); return true; }
  wantPick(id) { return PICKS.some((q, i) => this.wtier(id) >= q.t && this.pk({ id }, i) === '-'); }
  wcd(W) { return W.cd / (this.pkr(W, 0) === 'b' ? 1.1 : 1); } wneed2(W) { return Math.round(W.need * (this.pkr(W, 1) === 'b' ? .75 : 1)); }
  power(W) { const p = this.p, st = this.st, u = W.id === 'blade' ? 1 + Math.min(1, p.combo / 24) * st.combo : W.id === 'axe' ? st.cleave : W.id === 'gun' ? 4 + (st.multi - 4) * .6 : st[W.up]; return W.dmg * u * (this.pkr(W, 0) === 'a' ? 1.12 : 1) * (W.kind === 'bow' ? 1 + .12 * Math.min(5, p.aimN || 0) : 1); }
  gap(W) { return BAL.chop * this.wcd(W) / this.st.aspd / (this.frenzy > 0 ? 1.8 : 1) / (this.p.rage > 0 ? RAGE.rate : 1); }
  charge(W) { const p = this.p; if (p.rage <= 0 && ++p.heat >= this.wneed2(W)) { p.rage = this.st.rageT; this.ev('rage', { name: W.rage, w: W }); } }
  wtier(id) { const W = WEAPONS.find(q => q.id === id), u = UPS.find(q => q.id === W.up); return Math.max(0, Math.min(5, Math.floor(this.lv(u.id) / u.max * 5 + 1e-6) || 0)); }
  /* 獵槍每 6 發，最後一發是爆肉彈 */
  shot(x, y, z) { const p = this.p; p.shell = (p.shell + 1) % 6; const sup = p.shell === 0; this.ev('bang', { x: p.x, z: p.z, tx: x, ty: y, tz: z, n: this.st.multi + (sup ? 5 : 0), me: 1, tr: this.wtier('gun'), sup, rage: p.rage > 0, gap: this.gap(WEAPONS[2]) }); this.charge(WEAPONS[2]); return sup; }
  /* 打巨獸的一下：收尾招、大招、各把武器的特別效果都在這裡 */
  strike(W, b, s, cdW) {
    const p = this.p, M = MAP, a = Math.atan2(p.x - M.beast[0], p.z - M.beast[1]), hx = M.beast[0] + Math.sin(a) * 2.4 * s, hz = M.beast[1] + Math.cos(a) * 2.9 * s, rg = p.rage > 0; p.swT = 0; p.swing = 1; p.hits++; let pw = this.power(W); if (W.kind === 'bow') p.aimN = (p.aimN || 0) + 1; if (W.id === 'blade') { p.combo++; p.comT = 1.5; } if (rg) pw *= RAGE.dmg;
    const sup = W.kind === 'gun' ? this.shot(hx, 2.1 * s, hz) : p.hits % W.every === 0;
    if (sup) { pw *= W.sup * (this.pkr(W, 1) === 'a' ? 1.4 : 1); if (W.stag) b.cd = Math.max(b.cd, .3) + W.stag * (rg ? .3 : 1); for (let i = 0; i < W.drop; i++) this.dropSlice(p.x, p.z, this.sliceVal() * .5, 0); if (W.kind === 'twin' && p.heal <= 0 && p.hp < this.st.php) { p.hp++; p.heal = 7; this.ev('healed'); } }
    if (W.kind === 'cast') this.frostT = sup ? 6 : 3;
    if (W.kind !== 'gun') { this.ev('slash', { x: p.x, z: p.z, rot: a + Math.PI, w: W, k: W.id, tr: this.wtier(W.id), sup, rage: rg, hx, hz, hy: 2.1 * s, gap: this.gap(W), n: p.hits }); this.charge(W); }
    this.chip(cdW * W.ice * (sup ? 2 : 1)); const mn = b.max * BAL.mine * this.wcd(W) * W.mine, ow = this.st.pd * pw; this.mS = mn / (ow + mn); this.hurt((ow + mn) * this.mix(0), p.x, p.z, 0, W.far || W.kind === 'thrust' || sup ? { hx, hz, sup } : null);
  }
  bagCap() { return Infinity; } logCap() { return Infinity; } /* 自己的背架沒有上限 */ handCap() { return 6 + this.lv('bag'); }
  /* 趕路：離開戰鬥、朝差不多的方向跑半秒後越跑越快，最多快六成；轉彎、停下、靠近巨獸就恢復 */
  dash(p, inp, mg, dt) {
    const b = MAP.beast, hot = this.b.st !== 'dead' && Math.hypot(p.x - b[0], p.z - b[1]) < ((p.x - b[0]) * inp.x + (p.z - b[1]) * inp.z > 0 ? 6.5 : 13); let q = p.dash || 0; const l = Math.hypot(inp.x, inp.z) || 1, ux = inp.x / l, uz = inp.z / l, same = ux * (p.dx || 0) + uz * (p.dz || 0) > .6; p.dx = ux; p.dz = uz;
    q = mg < .5 || hot ? Math.max(0, q - dt * 5) : !same ? q * .4 : Math.min(1.4, q + dt * 1.4); p.dash = q; return clamp((q - .4) / 1, 0, 1);
  }
  stepPlayer(dt, inp) {
    const p = this.p, S = this.s.stock, P = this.s.pads, M = MAP; p.px = p.x; p.pz = p.z; p.stun = Math.max(0, p.stun - dt); p.safe = Math.max(0, (p.safe || 0) - dt); p.hurt = Math.max(0, p.hurt - dt * 2); p.bump = Math.max(0, p.bump - dt * 5); p.full = Math.max(0, p.full - dt);
    let mg = Math.min(1, Math.hypot(inp.x, inp.z)); const gd = Lay.surf(p.x, p.z), rn = this.dash(p, inp, mg, dt), v = p.stun > 0 ? 0 : 4.7 * MAP.pace * gd.v * this.st.spd * mg * (1 + rn * .6), l = Math.hypot(inp.x, inp.z) || 1, tx = inp.x / l * v, tz = inp.z / l * v, k = 1 - Math.exp(-dt * (mg > .12 ? 20 : 14) * gd.grip) /* 起步、轉彎快一點跟上手指；放手照舊滑一小步 */; p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k;
    p.x += p.vx * dt; p.z += p.vz * dt; const wx = p.x, wz = p.z; this.clampPlayer(p); { const k = Math.hypot(wx - p.x, wz - p.z); if (k > .003 && mg > .3) this.slide(p, inp.x / mg, inp.z / mg, Math.hypot(p.vx, p.vz) * dt * .8); } p.walk += Math.hypot(p.vx, p.vz) * dt; const moving = mg > .12 && p.stun <= 0; if (moving) p.rot = angLerp(p.rot, AH.body(this, Math.atan2(inp.x, inp.z)), Math.min(1, dt * 20));
    if (p.hp < this.st.php && (p.rg -= dt * ((Lay.inF(p) ? 1 : 3) + gd.heal)) <= 0) { p.hp++; p.rg = 5; }
    /* 揮刀 */
    const b = this.b, s = b.size, W = this.wep(), far = !!W.far, gun = W.kind === 'gun', cdW = BAL.chop * this.wcd(W), ex = (p.x - M.beast[0]) / (2.5 * s + W.reach), ez = (p.z - M.beast[1]) / (3.0 * s + W.reach), near = b.st === 'on' && ex * ex + ez * ez < 1; p.near = near; if (moving) p.aimN = 0; this.frostT = Math.max(0, (this.frostT || 0) - dt); p.heal = Math.max(0, (p.heal || 0) - dt);
    if (p.rage > 0) { p.rage -= dt; if (p.rage <= 0) { p.rage = 0; p.heat = 0; this.ev('rageEnd'); } } p.swT += dt * this.st.aspd * (this.frenzy > 0 ? 1.8 : 1) * (p.rage > 0 ? RAGE.rate : 1); p.swing = Math.max(0, p.swing - dt * ({ gun: 5.5, twin: 7, heavy: W.id === 'hammer' ? 2.4 : 3, thrust: 5 }[W.kind] || 4.2) * this.st.aspd ** .5); p.comT -= dt; if (p.comT <= 0) p.combo = 0;
    const face = (x, z) => !far || Math.cos(p.rot - Math.atan2(x - p.x, z - p.z)) > .94, turn = (x, z) => { if (!moving || far || W.kind === 'thrust') p.rot = angLerp(p.rot, Math.atan2(x - p.x, z - p.z), Math.min(1, dt * (far || W.kind === 'thrust' ? 22 : 12))); }; // 槍口、箭頭轉到位才出手
    p.aim = null; if (near && p.stun <= 0) { p.aim = 'beast'; turn(M.beast[0], M.beast[1]); if (p.swT >= cdW && face(M.beast[0], M.beast[1])) this.strike(W, b, s, cdW); }
    /* 砍樹 */
    if (P.forest && !near && this.region(p.x, p.z) === 3 && p.stun <= 0) {
      const cl = this.lv('cleave'), ax = W.id === 'axe', R0 = W.tr[0] + (ax ? cl * .1 : 0), R1 = W.tr[1] + (ax ? cl * .1 : 0); /* 巨斧的斧風會越掃越遠 */ const L = []; for (const t of this.trees) if (t.st === 'up' && t.hp > 0) { const d = dist(p.x, p.z, t.x, t.z) - (t.big ? .7 : 0); if (d < R1) L.push([d, t]); } L.sort((q, r) => q[0] - r[0]);
      if (L.length && L[0][0] < R0) {
        const t0 = L[0][1]; p.near = true; p.aim = 'tree'; turn(t0.x, t0.z);
        if (p.swT >= cdW && face(t0.x, t0.z)) {
          p.swT = 0; p.swing = 1; p.hits++; const k = ax ? (p.rage > 0 ? 12 : W.tr[2] + Math.floor(cl / 2)) : p.rage > 0 ? W.tr[2] + 2 : W.tr[2], v = this.logVal() * W.tr[4], sup = gun ? this.shot(t0.x, 1.3, t0.z) : p.hits % W.every === 0;
          if (!gun) { this.ev('slash', { x: p.x, z: p.z, rot: Math.atan2(t0.x - p.x, t0.z - p.z), w: W, k: W.id, tr: this.wtier(W.id), sup, rage: p.rage > 0, hx: t0.x, hz: t0.z, hy: 1.3, gap: this.gap(W), tree: 1, n: p.hits }); this.charge(W); }
          for (const [, t] of L.slice(0, gun && sup ? 3 : k)) for (let h = 0; h < (gun && sup ? 6 : ax ? W.tr[3] + Math.floor(cl / 5) : gun ? 1 + Math.floor(this.st.multi / 3) : W.tr[3]) && t.hp > 0; h++) { const n = this.chopTree(t, p); for (let i = 0; i < n; i++) this.dropLog(t, p, v); }
        }
      }
    }
    /* 站點動作：一次搬一件，間隔很短 */
    p.act -= dt; const at = (q, r) => dist(p.x, p.z, q[0], q[1]) < r, H = p.hand, top = [p.x, 1.2, p.z], cap = this.handCap(), quick = Math.max(.028, .075 - p.stack.length * .0006);
    p.mine = false;
    if (p.act <= 0 && p.stun <= 0) {
      const take = (k, stockKey, from) => { if (S[stockKey] > 0 && (!p.hand || (p.hand.k === k && p.hand.n < cap))) { S[stockKey]--; if (!p.hand) p.hand = { k, n: 0 }; p.hand.n++; this.fly(k, from, 'hand', { d: .2 }); this.ev('take', p.hand.n); p.act = .07; return true; } return false; };
      const give = (k, stockKey, to, mx = 60) => { if (H && H.k === k && S[stockKey] < mx) { H.n--; S[stockKey]++; if (H.n <= 0) p.hand = null; this.fly(k, top, to, { d: .25 }); this.ev('give', H.n); p.act = .06; return true; } return false; };
      if (P.furnace && at(M.vein, 3.0) && !moving && (!H || (H.k === 'ore' && H.n < cap))) { p.mine = true; p.mt = (p.mt || 0) + dt; p.rot = angLerp(p.rot, Math.atan2(M.vein[0] - p.x, M.vein[1] - p.z), dt * 12); if (p.mt > .42) { p.mt = 0; p.swing = 1; if (!p.hand) p.hand = { k: 'ore', n: 0 }; p.hand.n++; this.ev('mine', p); this.fly('ore', [M.vein[0] + .8, 1, M.vein[1] - .8], 'hand', { d: .22 }); } }
      else if (P.furnace && at(M.furnace, 2.7) && p.logs.length && S.fuel < 30) { p.logs.pop(); S.fuel++; this.fly('log', [p.x, 1.4, p.z], [M.furnace[0], 1, M.furnace[1] - .9], { d: .25 }); this.ev('give', p.logs.length); p.act = .07; }
      else if (P.forest && at(M.shedIn, 1.5) && p.logs.length) { const n = Math.ceil(p.logs.length / 20); for (let i = 0; i < n && p.logs.length; i++) { this.s.wood += p.logs.pop(); if (i < 3) this.fly('log', [p.x, 1.4 + Math.min(p.logs.length, 50) * .1, p.z], [M.shed[0], 1, M.shed[1]], { d: .28 }); } this.ev('give', p.logs.length); p.act = .045; }
      else if (P.furnace && at(M.furnace, 2.7) && give('ore', 'ore', [M.furnace[0], 1, M.furnace[1] - .9]));
      else if (P.anvil && at(M.anvIn, 1.7) && give('ingot', 'ain', [M.anvil[0], .9, M.anvil[1]]));
      else if (P.table && at(M.tblIn, 1.7) && give('blade', 'tbl', [M.table[0], 1.1, M.table[1]]));
      else if (P.market && at(M.cntIn, 1.7) && give('dish', 'cnt', [M.counter[0], 1.1, M.counter[1]]));
      else if (P.anvil && !P.smith && at(M.furOut, 1.35) && take('ingot', 'fin', [M.furOut[0], .6, M.furOut[1] + .5]));
      else if (P.table && !P.courier && at([M.rack[0] - .7, M.rack[1]], 1.6) && take('blade', 'blade', [M.rack[0], 1.1, M.rack[1]]));
      else if (P.market && !P.waiter && at(M.grillOut, 1.4) && take('dish', 'dish', [M.grillOut[0], .9, M.grillOut[1] - .6]));
      else if (P.market && !P.runner && at(M.grillIn, 1.5) && p.stack.length && S.raw < 30) { p.stack.pop(); S.raw++; this.fly('meat', [p.x, 1.4 + p.stack.length * .08, p.z], [M.grill[0] - .5, 1.1, M.grill[1] + .3], { d: .25 }); this.ev('give', 0); p.act = .09; }
      else if (P.street && this.region(p.x, p.z) === 4 && this.grab(p));
      else if (P.market && at(M.cash, 1.5) && S.cash > 0) { const c = Math.max(1, Math.ceil(S.cash / 12)), t = Math.min(c, S.cash); S.cash -= t; this.gainC(t); this.fly('coin', [M.cash[0], .4, M.cash[1]], 'hand', { d: .22 }); this.ev('coin'); p.act = .05; }
      else if (P.store && at(M.storeIn, 1.55) && p.stack.length) { const n = Math.ceil(p.stack.length / 24); for (let i = 0; i < n && p.stack.length; i++) { const v2 = p.stack.pop(); this.s.meat += v2; if (i < 3) this.fly('meat', [p.x, 1.2 + Math.min(p.stack.length, 90) * .09, p.z], [M.store[0] + .9, .7, M.store[1] + .7], { d: .28 }); } this.bankPop = this.time; this.ev('give', p.stack.length); p.act = quick; }
    }
    if (p.hand && !p.mine && P[{ ore: 'miner', ingot: 'smith', blade: 'courier', dish: 'waiter' }[p.hand.k]]) { p.hT = (p.hT || 0) + dt; if (p.hT > 8) { const q = p.hand, k = { ore: 'ore', ingot: 'ain', blade: 'tbl', dish: 'cnt' }[q.k]; S[k] = Math.min(60, S[k] + q.n); p.hand = null; p.hT = 0; this.ev('handOff', q); } } else p.hT = 0;
    p.ham = false; if (P.anvil && !P.smith && S.ain > 0 && S.blade < 40 && at(M.anvIn, 1.7) && !(p.hand && p.hand.k === 'ingot') && p.stun <= 0) { p.ham = true; if (!moving) p.rot = angLerp(p.rot, Math.atan2(M.anvil[0] - p.x, M.anvil[1] - p.z), dt * 12); this.hammer(this.pw || (this.pw = { t: 0 }), dt * this.st.smelt * 1.5, 1.2); if (this.pw.act > 0) { p.swing = 1; this.pw.act = 0; } }
    if (P.stall) { const q = at(M.stallIn, 1.25); if (q && !this.stallIn && !moving) { this.stallIn = true; this.ev('stall'); } if (!q) this.stallIn = false; }
    if (P.gong && this.gongCd <= 0 && at(M.gong, 1.5)) this.ring();
    this.stepFish(dt, moving); this.stepWheel(dt);
    /* 付踏板 */
    p.pad = null; if (p.stun <= 0) for (const d of this.padList()) if (Math.abs(p.x - d.at[0]) < 1.05 && Math.abs(p.z - d.at[1]) < 1.05) { p.pad = d.id; if (moving && mg > .5) break; const paid = this.s.paid[d.id] || 0, left = d.cost - paid, have = this.has(d.cur); if (have <= 0) break; const amt = Math.min(left, have, Math.max(d.cost / 1.05, 9) * dt); this.spend(d.cur, amt); this.s.paid[d.id] = paid + amt; p.payT += dt; if (p.payT > .055) { p.payT = 0; this.fly(d.cur === 'coin' ? 'coin' : d.cur === 'wood' ? 'log' : 'meat', [p.x, 1.3 + Math.min(p.stack.length, 40) * .08, p.z], [d.at[0] + (R() - .5), .1, d.at[1] + (R() - .5)], { d: .3, h: 1.6 }); this.ev('pay', (paid + amt) / d.cost); } if (d.cost - this.s.paid[d.id] < 1e-6 * d.cost + 1e-9) this.finishPad(d); break; }
  }
  grab(p) { // 走過去，錢整疊往頭上飛
    for (let i = 0; i < 6; i++) { const q = this.s.shop[i], x = SHOPS[i].x + 1.6; if (q.cash > 0 && Math.abs(p.x - x) < 1.55 && Math.abs(p.z - SHOPS[i].z) < 1.75) { const n = this.bundles(i), k = Math.ceil(n / 24), a = n <= k ? q.cash : q.cash * k / n; q.cash = n <= k ? 0 : q.cash - a; this.gainC(a); for (let j = 0; j < Math.min(3, k); j++) this.fly('bundle', [x + (R() - .5) * .5, .2 + n * .02, SHOPS[i].z - .2 + (R() - .5) * .4], 'head', { d: .24 + j * .05, h: 1.4 }); p.got = (p.gotT > 0 ? p.got : 0) + a; p.gotT = .7; p.cb = 1; this.ev('cash', n); p.act = .03; return true; } } return false;
  }
  ring() { if (this.gongCd > 0) return; this.frenzy = this.st.gongt; this.gongCd = this.st.gongt + this.st.gongC; this.ev('gong'); }
  stepItems(dt) {
    const p = this.p, mag = this.st.mag, cap = this.bagCap(); let free = cap - p.stack.length - (this.inAir || 0);
    for (const it of this.items) {
      it.t += dt; if (it.dead) continue;
      if (it.fly) { it.ft += dt / it.fd; const k = clamp(it.ft, 0, 1), h = 1.25 + Math.min(p.stack.length, 70) * .085; it.x = lerp(it.fx, p.x, k * k); it.z = lerp(it.fz, p.z, k * k); it.y = lerp(it.fy, h, k) + Math.sin(k * Math.PI) * 1.1; it.rot += dt * 12; if (k >= 1) { it.dead = true; this.inAir--; { const v = it.old ? it.val : it.val * (1 + this.st.bag * Math.min(1, p.stack.length / 100)); p.stack.push(v); if (!it.old) this.gainM(v); } p.bump = 1; this.ev('pick', p.stack.length); } continue; }
      if (!it.rest) { it.vy -= 17 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt; it.rot += it.sp * dt; if (it.y < .08) { it.y = .08; if (it.vy < -5) { it.vy *= -.28; it.vx *= .5; it.vz *= .5; it.sp *= .4; } else { it.rest = true; it.tilt = 0; } } if (Lay.fd(it.x, it.z) < 2) { if (Lay.keep('field', it, 1)) { it.vx *= -.3; it.vz *= -.3; } } }
      if (it.t > .32 && p.stun <= 0 && it.y < 1.3) { const d = dist(p.x, p.z, it.x, it.z); if (it.rest && free > 0 && d >= mag && d < mag * 1.7) { const m = Math.pow(1.7 - d / mag, 2) * 14 * dt; it.x += (p.x - it.x) / d * m; it.z += (p.z - it.z) / d * m; it.rot += m * 1.5; } // 外圈：貼著地滑過來
        if (d < mag) { if (free > 0) { it.fd = .17 + d * .045; free--; this.inAir = (this.inAir || 0) + 1; it.fly = true; it.ft = 0; it.fx = it.x; it.fy = it.y; it.fz = it.z; if (it.claim) it.claim.tg = null; } else if (d < 1.4 && p.full <= 0) { p.full = 5; this.ev('full'); } } }
    }
    if (this.items.some(i => i.dead)) this.items = this.items.filter(i => !i.dead);
  }
  /* ---- 林場 ---- */
  chopTree(t, w) { t.hp--; t.shake = 1; t.dir = Math.atan2(t.x - w.x, t.z - w.z); this.ev('chopTree', t); if (t.hp > 0) return t.big ? 2 : 1; t.st = 'fall'; t.t = 0; if (!t.wild) t.by = null; this.ev('timber', t); return t.big ? 14 : 4; }
  dropLog(t, w, v) { if (this.logs.length > 90) { this.logs[0].val += v; return; } const y = 1 + R() * 1.5, vy = 3.5 + R() * 2.5, k = (vy + Math.sqrt(vy * vy + 34 * y)) / 17, a = R() * TAU, r = .3 + R() * 1.1; this.logs.push({ x: t.x, y, z: t.z, vx: (w.x + Math.sin(a) * r - t.x) / k, vy, vz: (w.z + Math.cos(a) * r - t.z) / k, val: v, t: 0, rot: R() * 6, sp: (R() - .5) * 12, rest: false }); }
  stepForest(dt) {
    const few = this.trees.reduce((n, t) => n + (t.st === 'up' && t.hp > 0 ? 1 : 0), 0) < 12 ? 2.5 : 1; /* 快砍光時長得更快 */ for (const t of this.trees) { t.t += dt; t.shake = Math.max(0, t.shake - dt * 3.2); if (t.st === 'fall' && t.t > .85) { t.st = 'gone'; t.t = 0; this.ev('thud', t); } else if (t.st === 'gone' && t.t * this.st.grow * few > (t.big ? 9 : 3)) { t.st = 'up'; t.t = 0; t.hp = t.max; } }
    const p = this.p, cap = this.logCap(); let free = cap - p.logs.length - this.logAir;
    for (const it of this.logs) {
      it.t += dt; if (it.fly) { it.ft += dt / .24; const k = Math.min(1, it.ft); it.x = lerp(it.fx, p.x, k * k); it.z = lerp(it.fz, p.z, k * k); it.y = lerp(it.fy, 1.3, k) + Math.sin(k * Math.PI) * 1.1; it.rot += dt * 10; if (k >= 1) { it.dead = true; this.logAir--; p.logs.push(it.val); this.gainW(it.val); p.bump = .7; this.ev('pickLog', p.logs.length); } continue; }
      if (!it.rest) { it.vy -= 17 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt; it.rot += it.sp * dt; if (it.y < .14) { it.y = .14; it.rest = true; } }
      if (it.t > .3 && it.y < 1.3 && p.stun <= 0 && dist(p.x, p.z, it.x, it.z) < this.st.mag) { if (free > 0) { free--; this.logAir++; it.fly = true; it.ft = 0; it.fx = it.x; it.fy = it.y; it.fz = it.z; } else if (p.full <= 0) { p.full = 5; this.ev('full'); } }
    }
    if (this.logs.some(i => i.dead)) this.logs = this.logs.filter(i => !i.dead);
    const S = this.s.stock; if (S.fuel > 0 && this.b.st === 'on') { this.burnT = (this.burnT || 0) + dt; if (this.burnT > 4) { this.burnT = 0; S.fuel--; if (!S.fuel) this.ev('cold'); } }
  }
  stepStations(dt) {
    const S = this.s.stock, P = this.s.pads, fz = this.frenzy > 0 ? 1.6 : 1;
    if (P.furnace && S.ore > 0 && S.fin < 60) { this.furT += dt * this.st.smelt * fz * (this.hot ? 1.8 : 1); if (this.furT > 1.05) { this.furT = 0; S.ore--; S.fin++; this.fly('ingot', [MAP.furnace[0] + .9, .8, MAP.furnace[1] - .5], [MAP.furOut[0] + .3, .3, MAP.furOut[1] + .8], { h: .8 }); this.ev('smelt'); } }
    if (P.market) {
      if (S.raw > 0 && S.dish < 40) { this.griT += dt * this.st.gspd * fz; if (this.griT > 1.1) { this.griT = 0; S.raw--; S.dish++; this.ev('sizzle'); } }
      this.custT -= dt; if (this.custT <= 0 && this.cust.length < 6) { this.custT = 1.0 / Math.min(2, this.st.gspd ** .7); this.cust.push({ x: MAP.custIn[0], z: MAP.custIn[1], rot: Math.PI, walk: 0, c: R(), want: 1 + Math.floor(R() * 3), got: 0, spd: 0, st: 0 }); }
      let qi = 0; for (const c of this.cust) { c.spd = 0; let tx, tz; if (c.st === 0) { tx = MAP.queue[0]; tz = MAP.queue[1] + qi * 1.0; qi++; } else { tx = MAP.custOut[0]; tz = MAP.custOut[1]; } const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz); if (d > .08) { const m = Math.min(d, 2.5 * dt); c.x += dx / d * m; c.z += dz / d * m; c.walk += m; c.spd = 3; c.rot = angLerp(c.rot, Math.atan2(dx, dz), dt * 9); } else if (c.st === 0) c.rot = angLerp(c.rot, qi === 1 ? -Math.PI / 2 : Math.PI, dt * 9); if (c.st === 1 && d < .5) c.gone = true; }
      this.cust = this.cust.filter(c => !c.gone); const c = this.cust.find(q => q.st === 0); this.sellT -= dt;
      if (c && S.cnt > 0 && this.sellT <= 0 && dist(c.x, c.z, ...MAP.queue) < .4) { this.sellT = .34 / Math.min(3, this.st.gspd ** .6); S.cnt--; c.got++; this.s.sold++; const v = Math.max(1, Math.round(this.dishVal())); this.fly('dish', [MAP.counter[0], 1.1, MAP.counter[1]], [c.x, 1.0, c.z], { d: .22 }); if (P.waiter) { this.gainC(v); this.fly('coin', [c.x, 1, c.z], [MAP.cash[0], .4, MAP.cash[1]]); } else { S.cash += v; this.fly('coin', [c.x, 1, c.z], [MAP.cash[0], .4, MAP.cash[1]]); } this.ev('sell', v); if (c.got >= c.want) c.st = 1; }
    }
    if (P.street) this.stepShops(dt, fz);
    /* 弩手與投石機 */
    if (P.tower && this.b.st === 'on') { this.bowT = (this.bowT || 0) + dt * fz; const n = this.st.bows; if (this.bowT > 1.5 / n) { this.bowT = 0; const i = this.bowI = ((this.bowI || 0) + 1) % n; const o = [MAP.tower[0] + (i % 4 - 1.5) * .2, 3.2, MAP.tower[1] + (i % 4 - 1.5) * .3], e = MAP.tower[0] < MAP.beast[0] ? -1 : 1; const a = (R() - .5) * 1.2; this.shots.push({ k: 'arrow', a: o, b: [MAP.beast[0] + e * 1.9, 2 + R() * 2, MAP.beast[1] + .8 + Math.sin(a)], t: 0, d: .42, h: 1.2, dmg: this.ad() * 1.3 * this.st.bowd }); this.ev('shoot'); } }
    if (P.cata && this.b.st === 'on') { this.cataT -= dt * fz; if (this.cataT <= 0) { this.cataT = 6; this.cataAct = this.time; this.shots.push({ k: 'brick', a: [MAP.cata[0], 2.6, MAP.cata[1]], b: [MAP.beast[0] - .6, 3.4, MAP.beast[1] + 1.6], t: 0, d: .95, h: 5, dmg: this.ad() * 10 * this.st.catd }); this.ev('lob'); } }
    for (const q of this.shots) { q.t += dt / q.d; if (q.t >= 1) { q.dead = true; this.noD = q.k === 'barrel'; this.hurt(q.dmg * (q.k === 'barrel' ? 1 : this.mix(q.k === 'snow' ? 3 : 2)), q.b[0], q.b[2], q.k === 'brick' || q.k === 'barrel' ? 3 : 2); this.noD = false; if (q.k === 'brick') this.ev('brick', q); if (q.k === 'barrel') this.ev('blast', q); } } this.shots = this.shots.filter(q => !q.dead);
  }
  stepShops(dt, fz) {
    const p = this.p; this.rushT -= dt; if (this.rushT <= 0 && this.s.shop[0].h) { this.rushT = 150 + R() * 60; this.rush = 22; this.ev('rush'); } this.rush = Math.max(0, this.rush - dt); this.vipT -= dt; const rs = this.rush > 0, lu = this.st.lure * (rs ? 1.7 : 1), more = this.bo('cust'), ws = rs ? 2.9 : 2.3; // 客人用走的；生意好是買得更多，不是跑得更快
    p.gotT = Math.max(0, (p.gotT || 0) - dt); p.cb = Math.max(0, (p.cb || 0) - dt * 6);
    SHOPS.forEach((d, i) => {
      const q = this.s.shop[i], c = this.sc[i]; if (!q.o) return; const zq = d.z + 1.35;
      c.rf += dt * (1.1 + .1 * q.l) * fz * Math.sqrt(lu); if (rs) c.rf += dt * 3; while (c.rf > 1) { c.rf--; if (q.st < 24) q.st++; }
      c.ct -= dt; if (c.ct <= 0 && c.cust.length < (rs ? 7 : 5)) { c.ct = (c.cust.length < 3 ? .5 : 1.1) / lu; const vip = q.h && this.vipT <= 0; if (vip) { this.vipT = 55 + R() * 40; this.ev('vipIn', i); } c.cust.push({ x: d.in[0] + (R() - .5) * 2, z: d.in[1] + R(), rot: Math.PI, walk: 0, c: R(), vip, want: Math.round((vip ? 8 : 1 + R() * 2.3) * (1 + (lu - 1) * 1.15)) + more, got: 0, spd: 0, st: 0, t: 0 }); }
      let k = 0; for (const u of c.cust) { u.spd = 0; let tx = d.x, tz; if (u.st === 0) tz = zq + k++ * .95; else { u.t += dt; if (u.t < .18) continue; tx = d.x + 2.1; tz = u.z + .6; if (u.lf || Math.abs(u.x - tx) < .3) { u.lf = 1; tx = d.out[0]; tz = d.out[1]; } } const dx = tx - u.x, dz = tz - u.z, e = Math.hypot(dx, dz); if (e > .07) { const m = Math.min(e, ws * dt); u.x += dx / e * m; u.z += dz / e * m; u.walk += m; u.spd = ws; u.rot = angLerp(u.rot, Math.atan2(dx, dz), dt * 10); } else if (u.st === 0) u.rot = angLerp(u.rot, Math.PI, dt * 9); if (u.lf && e < .7) u.gone = true; }
      if (c.cust.some(u => u.gone)) c.cust = c.cust.filter(u => !u.gone); const me = !q.h && Math.abs(p.x - d.x) < 1.35 && p.z > d.z - 1.9 && p.z < d.z, u = c.cust.find(v => v.st === 0); c.me = me; c.sv -= dt; c.out = u && q.st <= 0;
      if (u && q.st > 0 && (q.h || me) && c.sv <= 0 && Math.abs(u.z - zq) < .2) {
        c.sv = (me ? .3 : .52 / Math.max(1, this.clerks(i) * .75)) / (lu * fz); q.st--; u.got++; this.s.sold++; const v = this.shopVal(i) * (u.vip ? 6 : 1); q.cash += v; c.hop = this.time; this.fly('good' + i, [d.x, 1.2, d.z], [u.x, 1.0, u.z], { d: .2 }); this.fly('bundle', [u.x, 1, u.z], [d.x + 1.6, .3 + this.bundles(i) * .024, d.z - .2], { d: .3 }); this.ev('sale', { i, v }); if (u.got >= u.want) { u.st = 1; u.t = 0; if (u.vip) this.ev('vip', { x: u.x, z: u.z, v: v * u.want }); }
      }
    });
  }
  /* ---- 夥伴 ---- */
  stepPets(dt) {
    const t = this.st, B = MAP.beast, on = this.b.st === 'on', fz = this.frenzy > 0 ? 1.5 : 1, G = (k, x, z) => this.pets[k] || (this.pets[k] = { x, z, rot: Math.PI, walk: 0, spd: 0, t: 0, act: 0 });
    const run = (q, x, z, v) => { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); q.spd = 0; if (d < .15) return true; const m = Math.min(d, v * dt); q.x += dx / d * m; q.z += dz / d * m; q.walk += m; q.spd = v; q.rot = angLerp(q.rot, Math.atan2(dx, dz), Math.min(1, dt * 12)); return d < .4; };
    for (const k in this.pets) this.pets[k].act = Math.max(0, this.pets[k].act - dt * 2.5);
    if (t.pdog) { const q = G('dog', ...MAP.muster); q.t -= dt; let g = null, gd = 1e9; for (const it of this.items) if (it.rest && !it.fly && !it.dead) { const d = dist(q.x, q.z, it.x, it.z); if (d < gd) { gd = d; g = it; } } if (g) { run(q, g.x, g.z, 7 * fz); if (gd < .9 && q.t <= 0) { let n = 0, v = 0, w = 0; for (const it of this.items) if (n < t.pdog && it.rest && !it.fly && !it.dead && dist(q.x, q.z, it.x, it.z) < 2.2) { it.dead = true; if (it.claim) it.claim.tg = null; v += it.val; if (!it.old) w += it.val; if (n++ < 4) this.fly('meat', [it.x, .2, it.z], [q.x, .8, q.z], { d: .18 }); } this.s.meat += v; this.gainM(w); q.t = .35; q.act = 1; this.ev('dogGot', { x: q.x, z: q.z, n }); } } else if (run(q, MAP.muster[0] + 2.4, MAP.muster[1], 4)) q.rot = angLerp(q.rot, 0, dt * 6); }
    if (t.pseal) { const q = G('seal', B[0] + 5.6 * this.b.size, B[1] + 3.4); q.x = lerp(q.x, B[0] + 5.4 * this.b.size, dt); q.rot = Math.atan2(B[0] - q.x, B[1] - q.z); q.t += dt * fz; if (on && q.t > 1.1) { q.t = 0; q.act = 1; this.shots.push({ k: 'snow', a: [q.x, 1.1, q.z], b: [B[0] + 1.2, 2 + R() * 1.4, B[1] + 1.6], t: 0, d: .4, h: 1, dmg: this.ad() * 3 * t.pseal }); this.ev('shoot'); } }
    if (t.pbear) { const q = G('bear', B[0] - 6.2, B[1] + 3.6), hx = B[0] - 5.6 * this.b.size, hz = B[1] + 3.8; q.t += dt * fz; if (q.st) { if (run(q, B[0] - 3.1 * this.b.size, B[1] + 1.5, 13)) { q.st = 0; q.act = 1; if (on) { this.hurt(this.ad() * 26 * t.pbear * this.mix(3), q.x + 1, q.z, 3); this.ev('bearHit', q); } } } else if (run(q, hx, hz, 5)) { q.rot = angLerp(q.rot, Math.atan2(B[0] - q.x, B[1] - q.z), dt * 8); if (on && q.t > 6) { q.t = 0; q.st = 1; } } }
    if (t.powl) { const q = G('owl', B[0], B[1]); q.t += dt; q.x = B[0] + Math.sin(q.t * .9) * 4.2; q.z = B[1] + 1 + Math.cos(q.t * .9) * 3; q.rot = q.t * .9 + 1.57; }
    if (t.pfox) { const q = G('fox', SHOPS[0].x, SHOPS[0].z + 5.4); q.t += dt; if (run(q, SHOPS[0].x + (q.dir ? 7 : -7), SHOPS[0].z + 5.4, 1.6)) q.dir = !q.dir; if (q.t > 45) { q.t = 0; const v = Math.max(40, this.s.rate.c * t.pfox); this.gift(v); q.act = 1; this.ev('foxGift', { x: q.x, z: q.z, v }); } }
  }
  /* ---- 補給 ---- */
  supList() { const s = this.s; if (!s.pads.street || !s.shop[0].h) return []; const r = this.region(this.p.x, this.p.z); return SUPPLY.filter(q => q.at === undefined || (q.at === 4 ? r === 4 || r === 2 : r !== 4 && r !== 2)); }
  supCost(q) { return Math.ceil(Math.max(q.base, this.s.rate.c * q.sec)); }
  /* 現在為什麼不能用；能用就回傳 null */
  supWhy(q) { const cd = this.supCd[q.id] || 0, c = this.supCost(q); return cd > 0 ? '還要等 ' + Math.ceil(cd) + ' 秒' : q.id === 'bomb' && this.b.st !== 'on' ? '巨獸還沒到，等牠站好再丟' : q.id === 'icy' && this.b.st !== 'on' ? '巨獸還沒到，等牠站好再凍' : this.s.coin < c ? '還差 ' + fmt(Math.ceil(c - this.s.coin)) + ' 銀魚幣' : null; }
  supply(id) {
    const q = SUPPLY.find(k => k.id === id), c = this.supCost(q); if ((this.supCd[id] || 0) > 0 || this.s.coin < c) return false; if ((id === 'bomb' || id === 'icy') && this.b.st !== 'on') return false; this.spend('coin', c); this.supCd[id] = q.cd; const p = this.p;
    if (id === 'bomb') this.shots.push({ k: 'barrel', a: [p.x, 2.4, p.z], b: [MAP.beast[0], 3, MAP.beast[1] + 1.5], t: 0, d: .8, h: 5, dmg: this.b.max / this.b.info.bars * 1.05 / (1 + this.st.powl) });
    if (id === 'icy') { const b = this.b; b.ice = 6; b.atk = 0; b.ch = 0; b.cd = Math.max(b.cd, 1); this.hazards = []; } /* 結冰：不出手、紅圈全消，全隊傷害 ×1.5（不算進下一隻獸王的血量） */
    if (id === 'feast') this.frenzy = Math.max(this.frenzy, 15); if (id === 'ad') { this.rush = 22; this.ev('rush'); } this.ev('supply', q); return true;
  }
  stepBones(dt) {
    const p = this.p; for (const b of this.bonesD) { b.t += dt; if (!b.rest) { b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; Lay.keep('field', b, 1.4); b.rot += dt * 7; if (b.y < .35) { b.y = .35; b.rest = true; } } const d = dist(p.x, p.z, b.x, b.z); if (b.t > .8 && (d < Math.max(2.6, this.st.mag) || b.t > 25)) { b.got = true; this.s.bone += b.n; this.s.bonesEver += b.n; this.ev('boneGot', b); } }
    if (this.bonesD.some(b => b.got)) { this.bonesD = this.bonesD.filter(b => !b.got); this.s.bone = Math.round(this.s.bone * 100) / 100; }
  }
  stepHare(dt) {
    if (!this.hare) { this.hareT -= dt; if (this.hareT <= 0 && this.s.pads.table) { const sd = R() < .5 ? -1 : 1; this.hare = { x: MAP.beast[0] + sd * (MAP.hareW + 1), z: lerp(MAP.hare[0], MAP.hare[1], R()), dir: -sd, t: 0, hop: 0, laps: 3 }; this.ev('hare'); } return; }
    const h = this.hare; h.t += dt; h.x += h.dir * 3.3 * dt; h.z = clamp(h.z + Math.sin(h.t * 1.7) * 1.6 * dt, MAP.hare[0], MAP.hare[1]); if (Math.abs(h.x - MAP.beast[0]) > MAP.hareW && Math.sign(h.x - MAP.beast[0]) === h.dir) { if (--h.laps <= 0) { this.hare = null; this.hareT = 90 + R() * 50; return; } h.dir *= -1; }
    if (dist(h.x, h.z, this.p.x, this.p.z) < 1.35) { const v = this.sliceVal() * 4; for (let i = 0; i < 14; i++) { const a = R() * TAU; this.item(h.x, .8, h.z, Math.sin(a) * 2.5, 5 + R() * 4, Math.cos(a) * 1.8, v, true); } this.ev('hareGot', h); this.hare = null; this.hareT = 90 + R() * 50; }
  }
  /* 收帳管：收帳員滿級後裝上，每家店的錢自己飛進錢箱 */
  get tube() { return !!(this.s.pads.cashier && this.st.ncol > 3); }
  stepTube(dt) { if (!this.tube) return; this.tb = (this.tb || 0) + dt; if (this.tb < .3) return; this.tb = 0; const i = this.tbi = ((this.tbi || 0) + 1) % 6, q = this.s.shop[i]; if (!(q.cash > 0)) return; const v = q.cash, n = Math.min(3, this.bundles(i)); q.cash = 0; this.gainC(v); this.bankC = this.time; for (let j = 0; j < n; j++) this.fly('bundle', [SHOPS[i].x + 1.6, 1.5, SHOPS[i].z - .85], [MAP.bank[0], .8, MAP.bank[1]], { d: .5 + j * .07, h: 1.2 }); }
  /* ---- 管家：收入先留一份給玩家，自己只花剩下的 ----
     s.res 是替玩家留著的錢，留到夠買地上最貴的踏板為止，之後多的才全部歸管家花。s.tgt 是玩家指定「先存這個」 */
  get butlerOn() { return !!(this.s.pads.butler && this.s.set.auto); }
  wantOf(cur) { let m = 0; for (const d of this.padList()) if ((d.cur || 'meat') === cur) m = Math.max(m, d.cost - (this.s.paid[d.id] || 0)); return m; }
  budget(cur) { return Math.max(0, this.has(cur) - Math.max(this.s.res[cur] || 0, cur === 'coin' && this.s.shop[0].h ? this.supCost(SUPPLY[3]) : 0)); }
  /* 指定的目標：{icon,name,cur,left,cost}；買完、滿級或搬走就自動取消 */
  target() {
    const t = this.s.tgt; if (!t) return null; if (t.u) { const u = UPS.find(q => q.id === t.u); if (u && this.canUp(u)) { const c = this.cost(u); return { u, icon: u.icon, name: u.eff + ' Lv ' + (this.lv(u.id) + 1), cur: u.cur || 'meat', left: c, cost: c }; } }
    else { const d = this.padList().find(q => q.id === t.p); if (d) return { d, icon: d.icon, name: d.name, cur: d.cur || 'meat', left: d.cost - (this.s.paid[d.id] || 0), cost: d.cost }; } this.s.tgt = null; return null;
  }
  setTarget(t) { const o = this.s.tgt; this.s.tgt = o && o.u === t.u && o.p === t.p ? null : t; this.buyT = 0; return this.s.tgt; }
  butlerBuy(o) { const e = { icon: o.icon, name: o.name, at: o.d && o.d.at }; if (o.d) { this.spend(o.cur, o.left); this.butl = true; this.finishPad(o.d); this.butl = false; } else { this.silent = true; this.buy(o.u); this.silent = false; } this.ev('butler', e); }
  stepButler(dt) {
    if (!this.butlerOn) { this.bh = null; return; } this.buyT -= dt; if (this.buyT > 0) return; this.buyT = .35; if (this.s.pads.gong && this.gongCd <= 0 && this.b.st === 'on') this.ring();
    const CU = ['meat', 'coin', 'wood'], R0 = this.s.res, k = KEEP[this.s.set.keep || 0][2], first = !this.bh; if (first) this.bh = {};
    for (const c of CU) { const h = this.has(c), d = first ? 0 : h - this.bh[c]; R0[c] = k ? clamp((R0[c] || 0) + (d > 0 ? d * k : d), 0, Math.min(h, this.wantOf(c))) : 0; }
    const T = this.target(), pd = this.p.pad && this.padList().find(q => q.id === this.p.pad), lock = c => (T && T.cur === c) || (pd && (pd.cur || 'meat') === c); // 站在踏板上，或指定要先存的那種素材，管家都不碰
    if (T && !(pd && (pd.cur || 'meat') === T.cur) && this.has(T.cur) >= T.left) { this.s.tgt = null; this.butlerBuy(T); this.ev('saved', T); }
    else {
      if (this.s.pads.street) { let b = WORKS[0]; for (const w of WORKS) if (this.wl(w.id) < this.wl(b.id)) b = w; this.invest(b, .025, c => lock(c) ? 0 : this.budget(c)); } // 撥一點給大工程
      const L = this.padList(), dir = [0, 'a', 'm'][this.s.set.dir || 0]; for (const cur of CU) {
        if (lock(cur)) continue; let b = null, bc = Infinity; const see = (w, o) => { if (o.left * w < bc) { bc = o.left * w; b = o; } };
        for (const u of UPS) if ((u.cur || 'meat') === cur && this.canUp(u)) { const c = this.cost(u); see((dir && (GAIN[u.id] || [])[0] === dir ? .3 : 1) * (u.tab === 9 && this.wep().up !== u.id ? 3 : 1), { u, icon: u.icon, name: u.eff + ' Lv ' + (this.lv(u.id) + 1), cur, left: c }); }
        for (const d of L) if ((d.cur || 'meat') === cur) see(1, { d, icon: d.icon, name: d.name, cur, left: d.cost - (this.s.paid[d.id] || 0) });
        if (b && b.left <= this.budget(cur)) this.butlerBuy(b);
      }
    }
    for (const c of CU) this.bh[c] = this.has(c);
  }
  /* 最划算的升級：同樣等幾秒的收入，哪個讓整體變強最多 */
  best(n = 3) {
    const rt = { meat: this.s.rate.m, coin: this.s.rate.c, wood: this.s.rate.w || 0 }, dir = [0, 'a', 'm'][this.s.set.dir || 0], L = []; for (const u of UPS) { const g = GAIN[u.id]; if (!g || !this.canUp(u)) continue; const l = this.lv(u.id), a = u.f(l), b = u.f(l + 1), cur = u.cur || 'meat', c = this.cost(u); let r = u.id === 'crit' ? 2 * (b - a) / (1 + 2 * a) : u.id === 'powl' ? (b - a) / (1 + a) : a ? b / a - 1 : .5; r = Math.min(.6, r) * g[1] * (u.tab === 9 ? this.wep().up === u.id ? 2 : .3 : 1) * (dir ? g[0] === dir ? 2.5 : .5 : 1); L.push({ u, c, v: r / (c / Math.max(.5, rt[cur], this.has(cur) / 60) + 6) }); }
    return L.sort((a, b) => b.v - a.v).slice(0, n).map(q => q.u);
  }
  /* ---- 遷營 ---- */
  migNeed() { // 遷營要先把這座營地經營起來，一座比一座要求多
    const s = this.s, c = Math.min(s.camp, 40), S = s.shop, l = S.reduce((a, q) => a + q.l, 0); return [['打倒巨獸', s.stage, 80 + 20 * c, '隻'], ['商店街開店', this.shopN, 6, '家'], ['村莊等級', this.lv('price'), 48 + 8 * c, '級']];
  }
  boneGain() { return this.migNeed().every(q => q[1] >= q[2]) ? this.boneAt() : 0; }
  boneAt() { return this.s.stage < 20 ? 0 : Math.floor((1 + .08 * this.wl('altar')) * BAL.boneC[0] * Math.pow(1 + BAL.boneC[1] * (this.s.stage - 20), BAL.boneC[2])); }
  migrate(tr) {
    const g = this.boneGain(); if (!g) return false; const o = this.s, s = freshState(); s.bone = o.bone + g; s.bonesEver = o.bonesEver + g; s.perk = o.perk; s.camp = o.camp + 1; s.cold = coldOf(s.camp); s.best = o.best; s.b0 = o.best; s.lvm = o.up.dmg || 0; s.kills = o.kills; s.time = o.time; s.set = o.set; s.seen = o.seen; for (const k of ['fish', 'star', 'rank', 'pick', 'boon', 'offer', 'miss', 'wpk', 'wep', 'wq', 'ws']) if (o[k] !== undefined) s[k] = o[k]; s.own = Object.fromEntries(this.weps().map(q => [q.id, 1])); s.trait = tr === undefined ? this.campOffer()[0] : tr; for (const b of this.bonesD) s.bone += b.n; this.load(s); this.applyStart(); this.ev('migrate', g); return true;
  }
  applyStart() { const l = this.plv('pstart'), P = this.s.pads; if (l >= 1) for (const k of ['store', 'furnace', 'anvil', 'table', 'miner', 'smith', 'courier']) P[k] = 1; if (l >= 1) this.s.made = 1; if (l >= 2) { P.hauler = 1; this.s.up.nhaul = 2; this.s.up.nmine = 1; } if (l >= 3) { P.stall = P.forest = P.jack = P.stoker = 1; this.s.stock.fuel = 20; this.s.up.adm = 5; this.s.up.dmg = 5; } if (l >= 4) { P.market = P.runner = P.waiter = P.street = 1; this.s.sold = 10; for (let i = 0; i < 2; i++) { this.s.shop[i].o = this.s.shop[i].h = 1; this.s.shop[i].st = 12; } } this.recalc(); this.syncWorkers(); }
  /* ---- 離線收成 ---- */
  offline(sec) { const t = Math.min(sec, this.st.pidle * 3600); if (t < 120 || !this.s.pads.hauler) return null; const m = Math.floor(this.s.rate.m * t * .35), c = Math.floor(this.s.rate.c * t * .35), w = this.s.pads.jack ? Math.floor((this.s.rate.w || 0) * t * .35) : 0; if (m < 1 && c < 1) return null; return { t, m, c, w, cap: sec > t ? this.st.pidle : 0 }; }
  /* ---- 目標指引 ---- */
  goal() {
    const s = this.s, P = s.pads, S = s.stock, p = this.p, M = MAP, W = this.wealth; const out = (x, z, txt, k) => ({ x, z, txt, k });
    const F = [M.beast[0] + clamp(p.x * .3, -1, 1), M.beast[1] + 3 * this.b.size + (this.wep().far ? this.wep().reach - 2.2 : this.wep().kind === 'thrust' ? 2.4 : 1.1)];
    const chop = (txt) => { let b = null, bd = 9; if (this.b.st !== 'on' || p.stack.length < this.bagCap() * .9) for (const it of this.items) if (it.rest && !it.fly) { const d = dist(p.x, p.z, it.x, it.z); if (d < bd) { bd = d; b = it; } } if (b && this.items.length > 7 && p.stack.length < this.bagCap()) return out(b.x, b.z, txt, 'item'); return out(F[0], F[1], txt, 'beast'); };
    if (this.guide && this.guide.at) { const g = this.guide; if (this.time < g.t && dist(p.x, p.z, ...g.at) > 1.6) return out(...g.at, g.txt, 'w'); this.guide = null; }
    if (this.guide) { const g = this.padList().find(q => q.id === this.guide.id); if (g && this.time < this.guide.t) return out(...g.at, '去踏板「' + g.name + '」', 'pad'); this.guide = null; }
    if (P.table && s.made < 1 || (P.table && !P.miner && S.tbl === 0 && this.fighters.length === 0)) {
      if (p.hand) { const k = p.hand.k; if (k === 'ore') return p.hand.n >= 3 || S.ore ? out(...M.furIn, '把冰鐵礦丟進熔爐', 'w') : out(M.vein[0] + 2.1, M.vein[1] - .9, '敲冰鐵礦', 'm'); if (k === 'ingot') return out(...M.anvIn, '把鐵錠放上鐵砧', 'w'); if (k === 'blade') return out(...M.tblIn, '把菜刀送到招募桌', 'w'); }
      if (S.blade > 0 && S.ain === 0) return out(M.rack[0] - 1.2, M.rack[1], '拿起打好的菜刀', 'w'); if (S.ain > 0) return out(...M.anvIn, '站在鐵砧旁敲打', 'w'); if (S.fin >= Math.min(3, S.fin + S.ore)&& S.fin > 0) return out(...M.furOut, '拿走燒紅的鐵錠', 'w'); if (S.ore > 0) return out(...M.furOut, '等鐵錠燒好', 'w'); return out(M.vein[0] + 2.1, M.vein[1] - .9, '敲冰鐵礦', 'm');
    }
    if (P.miner && !P.courier && this.fighters.length + S.tbl < this.st.acnt) {
      if (p.hand && p.hand.k === 'ingot') return out(...M.anvIn, '把鐵錠放上鐵砧', 'w'); if (p.hand && p.hand.k === 'blade') return out(...M.tblIn, '把菜刀送到招募桌', 'w');
      if (S.blade >= 3 || (S.blade > 0 && this.carry)) { this.carry = true; return out(M.rack[0] - 1.2, M.rack[1], '拿起打好的菜刀', 'w'); } this.carry = false;
      if (!P.smith) { if (S.ain > 0) return out(...M.anvIn, '站在鐵砧旁敲打', 'w'); if (S.fin >= 3) return out(...M.furOut, '拿走燒紅的鐵錠', 'w'); }
    }
    if (P.street) { // 商店街：先教站櫃台、收錢、請店員
      const q = s.shop[0], C = L => L.reduce((a, b) => a + b.cash, 0); if (!q.h && s.coin < SHOPS[0].hire) return s.coin + q.cash >= SHOPS[0].hire || (this.shC && q.cash > 0) ? (this.shC = true, out(SHOPS[0].x + 1.6, SHOPS[0].z - 1.15, '把錢收起來', 'w')) : (this.shC = false, out(SHOPS[0].x, SHOPS[0].z - 1.1, '站櫃台賣肉給客人', 'w'));
      if (!P.cashier && s.shop[0].h) { let b = 24, g = -1; for (let i = 0; i < 6; i++) { const n = this.bundles(i); if (n > (this.shG === i ? 0 : b)) { b = Math.max(b, n); g = i; } } this.shG = g; if (g >= 0 && C(s.shop) > 0) return out(SHOPS[g].x + 1.6, SHOPS[g].z - 1.15, '錢堆滿了，去收「' + SHOPS[g].name + '」的錢', 'w'); }
    }
    if (P.market && s.sold < 10 && !P.runner) {
      if (S.cash > 0 && (S.cnt === 0 || S.cash > 5)) return out(...M.cash, '收銀魚幣', 'w'); if (p.hand && p.hand.k === 'dish') return out(...M.cntIn, '把烤肉端上櫃台', 'w'); if (S.dish > 2 || (S.dish > 0 && S.raw === 0)) return out(...M.grillOut, '拿烤好的肉', 'w'); if (S.raw > 0 || S.cnt > 0) return S.cnt > 0 ? out(...M.cash, '等客人付銀魚幣', 'w') : out(...M.grillOut, '等肉烤好', 'w'); if (p.stack.length) return out(...M.grillIn, '把肉放上烤架', 'w'); return chop('砍點肉來烤');
    }
    const tree = (txt) => { let b = null, bd = 9; for (const it of this.logs) if (it.rest && !it.fly) { const d = dist(p.x, p.z, it.x, it.z); if (d < bd) { bd = d; b = it; } } if (b && this.logs.length > 5 && p.logs.length < this.logCap()) return out(b.x, b.z, txt, 'item'); bd = 1e9; for (const t of this.trees) if (t.st === 'up' && t.hp > 0) { const d = dist(p.x, p.z, t.x, t.z) + (t.big ? 3 : 0); if (d < bd) { bd = d; b = t; } } return b ? out(b.x + (b.big ? 1.5 : .75), b.z + .8, txt, 'item') : out(M.shedIn[0], M.shedIn[1] + 1.4, txt, 'item'); };
    if (P.forest && !P.jack && (typeof TRIM === 'undefined' || !TRIM.jobOpen || TRIM.jobOpen(s, 'jack'))) { const q = padById.jack, left = q.cost - (s.paid.jack || 0), w = this.has('wood'); if (w >= left) return out(...q.at, '踩上踏板「雇伐木工」', 'pad'); if (p.logs.length >= this.logCap()) return out(...M.shedIn, '木頭背滿了，放到木料棚', 'store'); return tree('砍樹！還差 ' + fmt(Math.ceil(left - w)) + ' 木材'); }
    if (P.jack && !P.stoker && S.fuel === 0 && p.logs.length >= 4) return out(...M.fuelIn, '把木頭丟進熔爐當柴火', 'w');
    const L = this.padList().map(d => ({ d, left: d.cost - (s.paid[d.id] || 0), cur: d.cur || 'meat' })), ml = L.filter(q => q.cur === 'meat').sort((a, b) => a.left - b.left), cl = L.filter(q => q.cur === 'coin' && (q.d.step !== 'l' || s.coin > q.left * 1.3)).sort((a, b) => a.left - b.left);
    const wl = L.filter(q => q.cur === 'wood').sort((a, b) => a.left - b.left); if (wl[0] && this.has('wood') >= wl[0].left) return out(...wl[0].d.at, (wl[0].d.id === 'totem' ? '去疊「' : '踩上踏板「') + wl[0].d.name + '」', 'pad'); { const n = cl.find(q => q.d.step !== 'l'), e = cl.find(q => q.d.step === 'l'), q = n && s.coin >= n.left ? n : e && s.coin >= e.left * (this.region(p.x, p.z) === 4 ? 1 : 8) && !(ml[0] && W >= ml[0].left) ? e : null; if (q) return out(...q.d.at, '踩上踏板「' + q.d.name + '」', 'pad'); }
    if (ml[0]) { const q = ml[0]; if (W >= q.left) return out(...q.d.at, (q.d.id === 'pot' ? '去加料「' : '踩上踏板「') + q.d.name + '」', 'pad'); if (p.stack.length >= this.bagCap() && P.store) return out(...M.storeIn, '背滿了，回肉庫卸貨', 'store'); if (p.stack.length >= this.bagCap() && !P.store) return out(...q.d.at, '背滿了，先付「' + q.d.name + '」', 'pad'); return chop(!P.store && !s.stage && !this.items.length && W < 1 ? '往前走，去砍那頭大牛' : '砍肉！「' + q.d.name + '」還差 ' + fmt(Math.ceil(q.left - W))); }
    return chop('繼續砍');
  }
  step(dt, inp) {
    this.time += dt; this.s.time += dt; this.frenzy = Math.max(0, this.frenzy - dt); this.gongCd = Math.max(0, this.gongCd - dt);
    this.stepPlayer(dt, inp); this.stepBeast(dt); this.stepArmy(dt); for (const q of this.fell) q.t += dt; if (this.fell[0] && this.fell[0].t > 7) this.fell.shift(); if (this.fighters.some(f => f.dead)) this.fighters = this.fighters.filter(f => !f.dead);
    this.recountClaims(); for (const w of this.workers) this.stepWorker(w, dt); this.stepItems(dt); this.stepStations(dt); this.stepForest(dt); this.stepHare(dt); this.stepBones(dt); this.stepPets(dt); this.stepTube(dt); for (const k in this.supCd) this.supCd[k] = Math.max(0, this.supCd[k] - dt); this.stepQuest(); this.stepButler(dt);
    for (const f of this.flyers) { f.t += dt / f.d; if (f.t >= 1 && f.done) f.done(); } { const L = this.flyers; let n = 0; for (let i = 0; i < L.length; i++) if (L[i].t < 1) L[n++] = L[i]; L.length = n; }
    for (const g of this.gone) { g.t += dt; g.vy -= 9 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; } { const L = this.gone; let n = 0; for (let i = 0; i < L.length; i++) if (L[i].t < 2.2) L[n++] = L[i]; L.length = n; }
    this.rateT += dt; if (this.rateT > 5) { const k = this.s.time < 60 ? .3 : .06; this.s.rate.m = lerp(this.s.rate.m, this.inM / this.rateT, k); this.s.rate.c = lerp(this.s.rate.c, this.inC / this.rateT, k); this.s.rate.w = lerp(this.s.rate.w || 0, this.inW / this.rateT, k); this.rateT = this.inM = this.inC = this.inW = 0; if (!this.s.mig && this.boneGain()) { this.s.mig = 1; this.ev('migReady'); } }
  }
  save() { const s = JSON.parse(JSON.stringify(this.s)); s.meat += this.sum; s.wood += this.logSum; const h = this.p.hand; if (h) s.stock[{ ore: 'ore', ingot: 'ain', blade: 'tbl', dish: 'cnt' }[h.k]] += h.n; for (const w of this.workers) if (w.role === 'cashier') s.coin += w.val[0] || 0; for (const b of this.bonesD) { s.bone += b.n; s.bonesEver += b.n; } s.t = Date.now(); s.ec = s.time; s.e3 = 1; { const c = s.fit && s.fit.c || {}; s.em = [s.coin, s.meat, s.wood, s.rate.c, s.rate.m, s.rate.w || 0, s.earned || 0, c.c || 0, c.m || 0].map(v => Number((+v || 0).toPrecision(6))); } return s; }
  /* 已經換算過的 b 不動，只換算在舊版多賺的那一段 */
  ecoTop(i, v, f) { const b = (this.s.em || [])[i]; return b > 0 ? Math.min(v, b) + (v > b ? f(v - b) : 0) : f(v); }
}
