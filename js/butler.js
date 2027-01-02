/* 砍到天荒地凍 — 管家：每一類都照顧到、錢多時一次買好幾級、看得懂它在做什麼。
   放在所有零件之後、menu.js 和 main.js 之前載入。自己包到 Sim / Hud 上，拿掉它就回到原本的管家。
   介面和接法看 README.md。 */
'use strict';
const BUTL = (() => {
  const CU = ['meat', 'coin', 'wood'];
  /* 要調的數字都在這裡 */
  const T = {
    tick: .35, buys: 60,                              // 幾秒看一次；一次最多買幾級，存款很多時也不會卡
    big: .12,                                         // 新花的錢裡，存給「最久沒輪到的」那一份
    work: { meat: .15, coin: .1, wood: .35 },          // 新花的錢裡，投進大工程的那一份
    ahead: 2,                                         // 同一棟大工程最多比最低的那棟高幾級
    old: 45, far: 45, gap: 1.6,                               // 幾秒沒買算「很久沒輪到」；超過幾秒收入的先不存，等收入變多；比最便宜的貴幾倍才算落後
    dir: .3, bench: 3, side: 1.8, one: .7,            // 價格打折：玩家選的方向 / 沒帶在身上的武器 / 帶在身上但沒拿著的 / 只買一次的（進化、新建築）
    tell: 6,                                          // 幾秒整理一次「管家買了」
  };
  /* 分類。has 說哪些升級、踏板算這一類；順序就是頁面上的順序 */
  const GROUPS = [
    { id: 'chef', name: '廚師', icon: 'cleaver', say: '你自己的攻擊、血量、速度' },
    { id: 'crew', name: '隊伍', icon: 'recruit', say: '隊員人數、攻擊、血量' },
        { id: 'auto', name: '機器', icon: 'mrok', say: '自動武器的等級和進化' },
    { id: 'camp', name: '工人', icon: 'hauler', say: '工人、肉價、木材' },
    { id: 'biz', name: '生意', icon: 'shop', say: '店鋪、菜色、售價、弩和投石機' },
    { id: 'pet', name: '夥伴', icon: 'dog', say: '雪橇犬、海豹這些動物' },
    { id: 'fac', name: '設施', icon: 'f_train', say: '訓練場、研究所這些設施' },
    { id: 'build', name: '建築', icon: 'pot', say: '蓋新東西、大火鍋、圖騰柱' },
    { id: 'work', name: '大工程', icon: 'store', say: '六棟大樓，一點一點投錢' },
  ];
  const by = {}; for (const g of GROUPS) by[g.id] = g;
  const TAB = { 0: 'chef', 1: 'crew', 2: 'camp', 3: 'biz', 7: 'pet', 9: 'wep', 10: 'fac' };
  const groupOf = u => u.butl || (u.au ? 'auto' : u.fac ? 'fac' : TAB[u.tab] || 'camp');
  const padGroup = d => d.butl || (d.fac ? 'fac' : d.shop !== undefined || d.id === 'menu' ? 'biz' : 'build');
  const MORE = [], WAIT = [];
  const on = (S, g) => !(g === 'work' && typeof TRIM !== 'undefined') && !(S.s.set.bg && S.s.set.bg[g] === 0);
  const flip = (S, g) => { const b = S.s.set.bg || (S.s.set.bg = {}); if (b[g] === 0) delete b[g]; else b[g] = 0; S.buyT = 0; const q = of(S); q.big = {}; q.sim = null; return on(S, g); };
  /* 這局的狀態，不進存檔：last 上次買的時間、got 買了幾級、big 正在存的那一項、purse 存了多少、log 最近買的 */
  const of = S => S.bu || (S.bu = { last: {}, got: {}, big: {}, purse: {}, was: {}, dig: {}, digT: T.tell, log: [], gLast: {}, sim: null });
  const rateOf = (S, c) => { const r = S.s.rate; return Math.max(.5, c === 'coin' ? r.c : c === 'wood' ? r.w || 0 : r.m); };

  /* ---- 名單：現在能買的每一樣。w 越小越先買 ---- */
  const upItem = (S, u, dir, sl) => { const cur = u.cur || 'meat', arm = u.tab === 9 && !u.au, w = (dir && (GAIN[u.id] || [])[0] === dir ? T.dir : 1) * (arm ? S.wep().up === u.id ? 1 : sl.includes(u.id) ? T.side : T.bench : 1) * (u.one ? T.one : 1); return { key: u.id, g: groupOf(u), u, icon: u.icon, name: nameOf(u), cur, left: S.cost(u), w }; };
  const nameOf = u => /^(加雇|[^：]+進化$)/.test(u.name) || u.tab === 7 || u.au || u.fac ? u.name : u.eff;
  const padItem = (S, d) => ({ key: 'p:' + d.id, g: padGroup(d), d, icon: d.icon, name: d.name.replace(/ \d+ [級層]$/, ''), cur: d.cur || 'meat', left: d.cost - (S.s.paid[d.id] || 0), w: ['pot', 'totem', 'menu'].includes(d.id) || d.step === 'l' ? 1 : T.one });
  const list = S => { if (typeof TRIM !== 'undefined' && TRIM.jobs) return TRIM.jobs(S, padItem);
    const o = [], bt = S._bt, dir = [0, 'a', 'm'][S.s.set.dir || 0], sl = S.slots().map(k => (WEAPONS.find(q => q.id === k) || {}).up); S._bt = 1; // 隊伍零件看到 _bt 就會把「人手夠了」的藏起來
    for (const u of UPS) if (S.canUp(u)) o.push(upItem(S, u, dir, sl)); S._bt = bt; for (const d of S.padList()) o.push(padItem(S, d));
    for (const f of MORE) for (const q of f(S) || []) o.push({ w: 1, cur: 'coin', ...q }); return o;
  };
  const cost2 = q => q.left * q.w;
  const note = (S, q, n = 1, t = S.time) => { const B = of(S); B.last[q.key] = B.gLast[q.g] = t; B.got[q.key] = (B.got[q.key] || 0) + n; B.some = 1; const D = B.dig[q.g] || (B.dig[q.g] = { n: 0, k: {} }); D.n += n; const e = D.k[q.key] || (D.k[q.key] = { name: q.name, icon: q.icon, n: 0, d: q.d }); e.n += n; };
  /* 買一次。同一輪裡重複蓋同一塊踏板（火鍋連加五級）只放第一次的特效 */
  const buy = (S, q, seen) => {
    if (S.has(q.cur) < q.left) return false; let ok = true;
    if (q.u) { S.silent = true; ok = S.buy(q.u); S.silent = false; } else if (q.d) { S.spend(q.cur, q.left); S.butl = true; const e = S.ev; if (seen[q.key]) S.ev = (k, d) => S.tally(k, d); seen[q.key] = 1; S.finishPad(q.d); S.ev = e; S.butl = false; } else ok = q.buy(S) !== false;
    if (ok) note(S, q); return ok;
  };

  /* ---- 大工程：每種素材各投各的，投給還缺這種素材、又最落後的那棟 ---- */
  const invest = (S, c, amt) => {
    let used = 0; for (let k = 0; k < 20 && amt > 1e-9; k++) {
      let lo = Infinity, b = null, bl = 0, bn = null; for (const w of WORKS) lo = Math.min(lo, S.wl(w.id)); for (const w of WORKS) { const l = S.wl(w.id); if (l > lo + T.ahead) continue; const n = S.wneed(w).find(q => q.c === c); if (n && n.n - n.a > n.n * 1e-9 && (!b || l < bl)) { b = w; bl = l; bn = n; } } if (!b) break;
      const a = Math.min(amt, bn.n - bn.a), q = S.s.work[b.id] || (S.s.work[b.id] = { l: 0, p: {} }); S.spend(c, a); q.p[c] = (q.p[c] || 0) + a; amt -= a; used += a;
      if (S.wneed(b).every(e => e.a >= e.n * (1 - 1e-9))) { q.l++; q.p = {}; S.recalc(); S.ev('work', b); note(S, { key: 'w:' + b.id, g: 'work', name: b.name, icon: b.icon }); }
    } return used;
  };

  /* ---- 每 .35 秒看一次 ---- */
  const step = (S, dt) => {
    if (!S.butlerOn) { S.bh = null; return; } S.buyT -= dt; const B = of(S); tell(S, dt); if (S.buyT > 0) return; S.buyT = T.tick; if (S.s.pads.gong && S.gongCd <= 0 && S.b.st === 'on') S.ring();
    const R0 = S.s.res, k = KEEP[S.s.set.keep || 0][2], first = !S.bh; if (first) S.bh = {};
    for (const c of CU) { const h = S.has(c), d = first ? 0 : h - S.bh[c]; R0[c] = k ? clamp((R0[c] || 0) + (d > 0 ? d * k : d), 0, Math.min(h, S.wantOf(c))) : 0; }
    const G = S.target(), pd = S.p.pad && S.padList().find(q => q.id === S.p.pad), pc = pd && (pd.cur || 'meat'), lock = c => (G && G.cur === c) || pc === c; // 站在踏板上，或指定要先存的那種素材，管家都不碰
    if (G && pc !== G.cur && S.has(G.cur) >= G.left) { S.s.tgt = null; S.butlerBuy(G); S.ev('saved', G); }
    else {
      let L = null, left = T.buys; const seen = {}; const get = () => L || (L = list(S).filter(q => on(S, q.g)));
      for (const c of CU) {
        if (lock(c)) { B.was[c] = S.budget(c); continue; } let have = S.budget(c); const was = B.was[c] === undefined ? 0 : B.was[c], inc = Math.max(0, have - was); // inc = 這次新進來、可以花的錢
        if (S.s.pads.street && on(S, 'work') && inc > 0) have -= invest(S, c, inc * T.work[c]);
        const mine = q => q.cur === c, rt = rateOf(S, c); let A = get().filter(mine); for (const q of A) if (B.last[q.key] === undefined) B.last[q.key] = S.time - Math.min(T.old, 20) * Math.random(); // 剛出現的也開始計時
        /* 存給最久沒輪到的 */
        let g = B.big[c] && A.find(q => q.key === B.big[c]); if (!g) { B.big[c] = null; let lo = Infinity; for (const q of A) lo = Math.min(lo, q.left); for (const q of A) if (S.time - B.last[q.key] > T.old && q.left < rt * T.far && q.left > lo * T.gap && q.w <= 1 && (!g || B.last[q.key] < B.last[g.key])) g = q; if (g) B.big[c] = g.key; } // 差不多便宜的自己就會輪到，不用另外存
        if (g) { B.purse[c] = Math.min(g.left, have, Math.max((B.purse[c] || 0) + inc * T.big, have * T.big)); if (B.purse[c] >= g.left) { if (buy(S, g, seen)) { have -= g.left; left--; } B.big[c] = null; B.purse[c] = 0; L = null; } }
        else B.purse[c] = 0;
        /* 其他的從最便宜的買起，買得起就一直買 */
        while (left > 0) { A = get().filter(mine); let b = null, bc = Infinity; for (const q of A) { const v = cost2(q); if (v < bc) { bc = v; b = q; } } const me = b && b.key === B.big[c]; if (!b || b.left > have - (me ? 0 : B.purse[c] || 0)) break; if (!buy(S, b, seen)) break; have = S.budget(c); left--; if (me) { B.big[c] = null; B.purse[c] = 0; } if (b.u && !b.u.one && S.canUp(b.u)) b.left = S.cost(b.u); else L = null; }
        B.was[c] = S.budget(c);
      }
    }
    if (B.some) { B.some = 0; S.tally('butler', {}); } /* 讓「我的數值」知道這些變化是管家買的，不算在玩家頭上 */ for (const c of CU) S.bh[c] = S.has(c);
  };
  /* ---- 買了什麼：幾秒整理一次，一類一行，不會一直跳 ---- */
  const tell = (S, dt) => {
    const B = of(S); if ((B.digT -= dt) > 0) return; B.digT = T.tell; const L = Object.keys(B.dig).map(g => [g, B.dig[g]]).sort((a, b) => b[1].n - a[1].n); B.dig = {}; if (!L.length) return;
    for (const [g, d] of L) { const K = Object.values(d.k).sort((a, b) => b.n - a.n); B.log.unshift({ t: S.time, g, n: d.n, k: K }); } B.log.length = Math.min(B.log.length, 24);
    for (const [g, d] of L.slice(0, 3)) { const K = Object.values(d.k), q = K[0], one = K.length === 1, nw = one && q.d && d.n === 1 && !['pot', 'totem', 'menu'].includes(q.d.id) && q.d.step !== 'l'; S.ev('butler', { g, n: d.n, icon: one ? q.icon : by[g].icon, name: nw ? '蓋好' + q.name : (one ? q.name : by[g].name) + ' +' + d.n + ' 級' }); }
  };

  /* ---- 接下來會買什麼、大約多久：照同一套規則往前推一遍，頁面開著時每秒算一次 ---- */
  const flow = (S, c) => rateOf(S, c) * (S.s.res[c] >= S.wantOf(c) * .999 || !KEEP[S.s.set.keep || 0][2] ? 1 : 1 - KEEP[S.s.set.keep || 0][2]);
  const plan = S => {
    const B = of(S); if (B.sim && S.time - B.sim.t < 1 && S.time >= B.sim.t) return B.sim; const P = { t: S.time, eta: {}, next: {}, q: {}, item: {} }; const all = list(S); for (const q of all) P.item[q.key] = q;
    for (const c of CU) {
      const A = all.filter(q => q.cur === c && on(S, q.g)).map(q => ({ ...q })), w = S.s.pads.street && on(S, 'work') ? T.work[c] : 0, f = flow(S, c), big = B.big[c]; let have = Math.max(0, S.budget(c) - (B.purse[c] || 0)), sum = 0; P.q[c] = [];
      const lane = f * (1 - w - (big ? T.big : 0)); for (let i = 0; i < 240 && A.length; i++) { let b = null, bc = Infinity; for (const q of A) { const v = cost2(q); if (v < bc) { bc = v; b = q; } } if (!b) { break; } sum += b.left; const t = Math.max(0, sum - have) / Math.max(1e-9, lane); if (P.eta[b.key] === undefined) { P.eta[b.key] = t; P.q[c].push(b.key); } if (t > 3600) break; b.n = (b.n || 0) + 1; if (b.u && !b.u.one && !(b.u.max && S.lv(b.u.id) + b.n >= b.u.max)) b.left = costAt(b.u, S.lv(b.u.id) + b.n); else if (b.d && (b.w === 1)) b.left *= 1.08; else A.splice(A.indexOf(b), 1); }
      if (big && P.item[big]) P.eta[big] = Math.min(P.eta[big] === undefined ? 1e9 : P.eta[big], Math.max(0, P.item[big].left - (B.purse[c] || 0)) / Math.max(1e-9, f * T.big));
      P.next[c] = P.q[c][0] || null;
    }
    return B.sim = P;
  };
  const span = t => t < 8 ? '馬上' : t < 90 ? '大約 ' + Math.ceil(t / 10) * 10 + ' 秒後' : t < 3600 ? '大約 ' + Math.round(t / 60) + ' 分鐘後' : '要很久';

  /* 這一項為什麼還沒買 */
  const why = (S, q) => {
    const B = of(S), P = plan(S), pd = S.p.pad && S.padList().find(k => k.id === S.p.pad), G = S.target(); if (!on(S, q.g)) return '你叫管家先別買這一類';
    if (G && (G.u ? G.u.id === q.key : 'p:' + G.d.id === q.key)) return '你指定的，正在存'; if (G && G.cur === q.cur) return '先存「' + G.name + '」，其他' + CURN[q.cur] + '的先停'; if (pd && (pd.cur || 'meat') === q.cur) return '你站在踏板上，' + CURN[q.cur] + '先不動';
    if (B.big[q.cur] === q.key) return '很久沒輪到，正在存 ' + Math.floor(clamp((B.purse[q.cur] || 0) / q.left, 0, 1) * 100) + '%，' + span(P.eta[q.key]); const t = P.eta[q.key]; return t === undefined ? '太貴了，等收入變多' : span(t) + '買';
  };

  /* ---- 要玩家自己決定的：管家不代選，只提醒 ---- */
  const waits = S => {
    const s = S.s, o = [], go = (f) => H => { H.modal = null; f(H); };
    const pk = S.weps().filter(w => S.wantPick(w.id)), me = pk.find(w => w === S.wep()) || pk[0]; if (me) o.push({ icon: me.icon, t: pk.length > 1 ? pk.length + ' 把武器可以選一條路了' : me.name + '可以選一條路了', d: pk.length > 1 ? me.name + '、' + pk.filter(w => w !== me).slice(0, 2).map(w => w.name).join('、') + (pk.length > 3 ? '…' : '') + '，選完可以換' : '選完可以隨時換', b: '去選', go: go(H => { H.panel = null; H.openWep(me.id); }) });
    if (s.pick && s.offer) o.push({ icon: 'star', t: '升階獎勵還沒選', d: '三選一，永久有效', b: '去選', go: go(H => { H.openBoon(); }) });
    if (S.boneGain()) o.push({ icon: 'camp', t: '可以搬營地了', d: '要不要搬由你決定', b: '去看', go: go(H => { H.panel = null; H.open(4); }) });
    if (typeof TRIM === 'undefined' && s.bone > 0 && PERKS.some(u => !(u.max && S.plv(u.id) >= u.max) && S.pcost(u) <= s.bone)) o.push({ icon: 'bone', t: '獸骨夠買永久升級了', d: '獸骨管家不會動', b: '去看', go: go(H => { H.panel = null; H.open(4); }) });
    if (typeof FAC !== 'undefined' && s.pads.f_port !== undefined && FAC.by.port && s.fac && !s.fac.ship && !s.fac.last && FAC.built(S, 'port')) o.push({ icon: 'f_port', t: '船塢的船還沒出海', d: '派過一次，之後管家會照著派', b: '帶我去', go: go(H => { H.panel = null; S.guide = { at: FAC.front('port'), txt: '去船塢派船', t: S.time + 60 }; }) });
    for (const f of WAIT) for (const q of f(S) || []) o.push(q); return o;
  };

  /* ---- 每一類現在怎樣 ---- */
  const status = S => GROUPS.map(g => {
    const B = of(S), P = plan(S), open = Object.values(P.item).filter(q => q.g === g.id), o = { g, on: on(S, g.id), n: open.length, open }; const recent = B.log.filter(l => l.g === g.id && S.time - l.t < 300); o.got = recent.reduce((a, l) => a + l.n, 0);
    if (g.id === 'work') { o.n = S.s.pads.street ? WORKS.length : 0; o.txt = !o.n ? '開了商店街才有' : !o.on ? '你叫管家先別投' : '每次收入投一小份，最低 ' + Math.min(...WORKS.map(w => S.wl(w.id))) + ' 級'; return o; }
    if (!open.length) { const any = UPS.some(u => groupOf(u) === g.id && S.lv(u.id)); o.txt = any ? '現在能買的都買完了' : '還沒開放'; o.done = 1; return o; }
    if (!o.on) { o.txt = '你叫管家先別買'; return o; } const L = open.map(q => ({ q, t: P.eta[q.key] === undefined ? 1e9 : P.eta[q.key] })).sort((a, b) => a.t - b.t); o.next = L[0].q; const c = o.next.cur; o.txt = B.big[c] === o.next.key && !S.target() && !S.p.pad ? '正在存「' + o.next.name + '」' + Math.floor(clamp((B.purse[c] || 0) / o.next.left, 0, 1) * 100) + '%，' + span(P.eta[o.next.key]) : '下一個：' + o.next.name + '，' + why(S, o.next).replace(/買$/, ''); return o;
  });

  /* 其他零件登記 */
  const add = f => MORE.push(f), wait = f => WAIT.push(f);
  /* 研究所：一項一項研究完，不是二選一，所以跟著排隊 */
  add(S => { if (typeof FAC === 'undefined' || !FAC.by.lab || !FAC.built(S, 'lab') || S.s.fac.res) return []; const F = FAC.by.lab, k = F.list(S).sort((a, b) => F.cost(S, a) - F.cost(S, b))[0]; return k ? [{ key: 'lab', g: 'fac', icon: 'f_lab', name: '研究：' + LABS[k].t, cur: 'coin', left: F.cost(S, k), w: T.one, buy: s => F.start(s, k) }] : []; });

  Sim.prototype.stepButler = function (dt) { step(this, dt); };
  { const P = Sim.prototype, o = P.load; P.load = function (s) { this.bu = null; return o.call(this, s); }; }
  return { T, GROUPS, by, on, flip, of, list, plan, why, waits, status, groupOf, padGroup, add, wait, span, flow, invest };
})();
{ const Q = globalThis.BUTLQ || []; globalThis.BUTLQ = { push: f => f(BUTL) }; for (const f of Q) f(BUTL); }

/* ================= 頁面 ================= */
if (typeof Hud !== 'undefined') {
  const B = BUTL, GR = '#5b5488', GR2 = '#8a82b3', OKC = '#15877a', LINE = '#e4dcf4', PALE = '#efe7fb', H0 = Hud.prototype;
  const card = (c, x, y, w, h, col = '#fff') => { c.fillStyle = col; rr(c, x, y, w, h, 16); c.fill(); };
  const bar = (c, x, y, w, f, col = SUN) => { c.fillStyle = LINE; rr(c, x, y, w, 8, 4); c.fill(); if (f > .02) { c.fillStyle = col; rr(c, x, y, Math.max(8, w * Math.min(1, f)), 8, 4); c.fill(); } };
  const sw = (H, c, x, y, on, fn, id) => { c.fillStyle = on ? TEAL : '#cfc9de'; rr(c, x, y - 13, 48, 26, 13); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + (on ? 35 : 13), y, 10, 0, 7); c.fill(); H.hit(x - 6, y - 22, 60, 44, fn, { id }); };
  const head = (H, c, x, y, w, t, r) => { H.T(c, t, x + 4, y + 14, 17, INK, 'left', 900); H.font(c, 17, 900); const a = c.measureText(t).width; if (r) H.fit(c, r, x + 14 + a, y + 15, 13, GR, 'left', 700, w - a - 18); return y + 32; };
  const seg = (H, c, x, y, w, L, v, set, id) => { const W = (w - (L.length - 1) * 6) / L.length; L.forEach((q, i) => H.btn(c, x + i * (W + 6), y, W, 36, q[0], true, () => { set(i); H.act('tap'); }, { col: i === v ? INK : '#ece4fa', sh: i === v ? '#1d1842' : '#cfc3ea', tc: i === v ? '#fff' : INK, size: 14.5, id: id + i })); return y + 44; };
  const CN = { coin: '銀魚幣', meat: '肉', wood: '木材' }, wantName = (S, k) => { let b = null, m = -1; for (const d of S.padList()) if ((d.cur || 'meat') === k) { const v = d.cost - (S.s.paid[d.id] || 0); if (v > m) { m = v; b = d; } } return b ? b.name.replace(/ \d+ [級層]$/, '') : ''; };

  /* 一種素材一張卡：現在存給誰、還差多少、留多少給玩家 */
  const curH = (S, k) => 74 + (B.of(S).big[k] && B.plan(S).item[B.of(S).big[k]] ? 40 : 0) + (S.s.res[k] >= 1 ? 26 : 0);
  const curCard = (H, c, x, y, w, k) => {
    const S = H.sim, Q = B.of(S), P = B.plan(S), h = curH(S, k), G = S.target(), pd = S.p.pad && S.padList().find(q => q.id === S.p.pad), big = P.item[Q.big[k]], nx = P.item[P.next[k]]; card(c, x, y, w, h); H.I(c, CURI[k], x + 26, y + 22, 30); H.T(c, fmt(Math.floor(S.has(k))), x + 46, y + 23, 19, INK, 'left', 900); H.fit(c, '管家可以花 ' + fmt(Math.floor(S.budget(k))), x + w - 14, y + 23, 13.5, GR, 'right', 800, w - 160);
    const line = (yy, icon, t, r, f, col) => { H.I(c, icon, x + 26, yy + 7, 27); H.font(c, 13, 800); const rw = Math.min(w * .42, c.measureText(r).width); H.fit(c, t, x + 46, yy, 14.5, INK, 'left', 900, w - 46 - 22 - rw); H.fit(c, r, x + w - 14, yy, 13, OKC, 'right', 800, w * .42); bar(c, x + 46, yy + 12, w - 60, f, col); };
    if (G && G.cur === k) line(y + 48, G.icon, '你指定的：' + G.name, '存到 ' + Math.floor(clamp(S.has(k) / G.left, 0, 1) * 100) + '%', S.has(k) / G.left);
    else if (pd && (pd.cur || 'meat') === k) line(y + 48, pd.icon, '你站在「' + pd.name + '」上，先不動', '讓你先付', 0);
    else if (nx) line(y + 48, nx.icon, '下一個：' + nx.name, B.span(P.eta[nx.key]), Math.max(0, S.budget(k) - (big ? Q.purse[k] || 0 : 0)) / nx.left); else H.T(c, '這種素材能買的都買完了', x + 46, y + 50, 14.5, GR, 'left', 800);
    let yy = y + 48 + 40; if (big) { line(yy, big.icon, '另外存著：' + big.name, B.span(P.eta[big.key]), (Q.purse[k] || 0) / big.left, '#8fb4ff'); yy += 40; }
    if (S.s.res[k] >= 1) { const r = Math.min(S.s.res[k], S.has(k)), full = r >= S.wantOf(k) * .999; H.fit(c, '留給你 ' + fmt(Math.floor(r)) + (full ? '，夠買「' : '，存到夠買「') + wantName(S, k) + '」', x + 16, yy - 8, 13, OKC, 'left', 800, w - 30); }
    return h;
  };

  /* 一類一張卡：點開看每一項，右邊可以叫管家別買這一類 */
  const rows = (S, g) => { const L = [], P = B.plan(S), Q = B.of(S); if (g.id === 'work') { for (const w of WORKS) L.push({ icon: w.icon, name: w.name, lv: S.wl(w.id), t: S.wneed(w).filter(q => q.a < q.n * (1 - 1e-9)).map(q => '還差 ' + fmt(Math.ceil(q.n - q.a)) + ' ' + CN[q.c]).join('、'), s: 0 }); return L; }
    for (const k in P.item) { const q = P.item[k]; if (q.g === g.id) L.push({ icon: q.icon, name: q.name, lv: q.u ? S.lv(q.u.id) : null, t: B.why(S, q), s: P.eta[k] === undefined ? 1e8 : P.eta[k], c: q.left, cur: q.cur, n: Q.got[k] }); }
    for (const u of UPS) if (B.groupOf(u) === g.id && !P.item[u.id]) { const l = S.lv(u.id), mx = u.max && l >= u.max; if (mx) L.push({ icon: u.icon, name: u.au || u.fac || u.tab === 7 ? u.name : u.eff, lv: l, t: '滿級了', s: 2e9, ok: 1 }); else if (S.canUp(u)) L.push({ icon: u.icon, name: u.eff, lv: l, t: '人手夠了，先不用加', s: 1e9 }); else if (u.evo && S.lv('m' + u.au)) { const m = AUTO.by[u.au]; L.push({ icon: u.icon, name: u.name, lv: l, t: '打倒 ' + m.need[l + 1] + ' 隻巨獸後才能進化，還差 ' + Math.max(1, m.need[l + 1] - S.s.stage) + ' 隻', s: 1.5e9 }); } }
    return L.sort((a, b) => a.s - b.s); };
  const grpH = (H, S, o) => 64 + (H.bOpen === o.g.id && o.n + (o.done || 0) ? rows(S, o.g).length * 38 + 8 : 0);
  const grpCard = (H, c, x, y, w, o) => {
    const S = H.sim, g = o.g, h = grpH(H, S, o), op = h > 64; card(c, x, y, w, h, o.n && o.on ? '#fff' : '#f1edf8'); c.fillStyle = PALE; rr(c, x + 7, y + 8, 46, 48, 13); c.fill(); c.globalAlpha = o.on && (o.n || o.done) ? 1 : .45; H.I(c, g.icon, x + 30, y + 32, 36); c.globalAlpha = 1; H.T(c, g.name, x + 62, y + 21, 16.5, INK, 'left', 900); H.font(c, 16.5, 900); const nw = c.measureText(g.name).width; if (o.got) H.T(c, '五分鐘內 +' + o.got + ' 級', x + 70 + nw, y + 22, 12.5, OKC, 'left', 800); H.fit(c, o.txt, x + 62, y + 44, 13.5, o.on ? GR : '#b0573f', 'left', 700, w - 62 - 70);
    H.hit(x, y, w, 64, () => { H.bOpen = H.bOpen === g.id ? null : g.id; H.act('tap'); }, { id: 'bg' + g.id }); sw(H, c, x + w - 60, y + 32, o.on, () => { B.flip(S, g.id); H.act('tap'); }, 'bs' + g.id);
    if (op) rows(S, g).forEach((q, i) => { const yy = y + 66 + i * 38; if (H.bClip && (yy > H.bClip[1] || yy + 38 < H.bClip[0])) return; c.fillStyle = '#ece6f7'; c.fillRect(x + 12, yy, w - 24, 1); H.I(c, q.icon, x + 28, yy + 19, 26); const nm = q.name + (q.lv === null || q.lv === undefined ? '' : '　Lv ' + q.lv); H.fit(c, nm, x + 48, yy + 11, 14, INK, 'left', 900, w - 48 - 96); H.fit(c, q.t, x + 48, yy + 28, 12.5, q.ok ? OKC : GR, 'left', 700, w - 62); if (q.c !== undefined) { const tx = fmt(q.c); H.font(c, 13, 900); H.T(c, tx, x + w - 14, yy + 11, 13, INK, 'right', 900); H.I(c, CURI[q.cur], x + w - 24 - c.measureText(tx).width, yy + 11, 17); } }); return h;
  };
  const grid = (w, L, df, y) => { const n = w > 620 ? 2 : 1, cw = (w - (n - 1) * 8) / n, Y = Array(n).fill(y); L.forEach(q => { let k = 0; for (let i = 1; i < n; i++) if (Y[i] < Y[k] - 1) k = i; const h = df(q, k * (cw + 8), Y[k], cw); Y[k] += h + 6; }); return Math.max(...Y); };

  /* 整頁。x、y、w 是可以畫的地方，回傳畫到哪裡；選單和下面的單獨視窗都用這個 */
  BUTL.draw = (H, c, x, y, w, S = H.sim) => {
    const s = S.s; if (!s.pads.butler) { H.fit(c, s.pads.hauler ? '蓋好「管家小屋」，升級就會自動買' : '雇了搬肉工之後，可以蓋管家小屋自動升級', x + 4, y + 12, 14.5, GR, 'left', 700, w - 8); return y + 34; }
    const on = S.butlerOn; card(c, x, y, w, 60, on ? '#d9f3ec' : '#f1edf8'); H.I(c, 'butler', x + 32, y + 30, 42); H.T(c, on ? '管家工作中' : '管家休息中', x + 62, y + 21, 17, INK, 'left', 900); H.fit(c, on ? '便宜的先買，太久沒輪到的另外存錢買' : '打開以後會自動買升級、蓋東西', x + 62, y + 42, 13.5, GR, 'left', 700, w - 62 - 70); sw(H, c, x + w - 60, y + 30, on, () => { s.set.auto = !s.set.auto; H.act('tap'); }, 'auto'); y += 68;
    const W = B.waits(S); if (W.length) { y = head(H, c, x, y, w, '等你決定', '這些管家不會替你選'); y = grid(w, W, (q, X, Y, cw) => { X += x; card(c, X, Y, cw, 54, '#fff1c9'); H.I(c, q.icon, X + 28, Y + 27, 36); H.fit(c, q.t, X + 54, Y + 18, 15, INK, 'left', 900, cw - 54 - 100); H.fit(c, q.d, X + 54, Y + 38, 13, GR, 'left', 700, cw - 54 - 100); H.btn(c, X + cw - 88, Y + 9, 76, 34, q.b, true, () => { q.go(H); H.act('tap'); }, { size: 15, id: 'bw' + q.t }); return 54; }, y) + 4; }
    if (!on) return y; const K = ['coin', 'meat', 'wood'].filter(k => k === 'meat' || (k === 'coin' ? s.pads.street || s.pads.market : s.pads.forest));
    y = head(H, c, x, y, w, '正在存什麼'); y = grid(w, K, (k, X, Y, cw) => curCard(H, c, x + X, Y, cw, k), y) + 6;
    y = head(H, c, x, y, w, '先買哪一種', ['便宜的先補，每一類都輪得到', '打得更痛的優先', '賺得更多的優先'][s.set.dir || 0]); y = seg(H, c, x, y, w, DIRS, s.set.dir || 0, i => { s.set.dir = i; H.b3 = null; B.of(S).sim = null; }, 'dir') + 2;
    y = head(H, c, x, y, w, '留多少給你', KEEP[s.set.keep || 0][1]); y = seg(H, c, x, y, w, KEEP, s.set.keep || 0, i => { s.set.keep = i; B.of(S).sim = null; }, 'keep') + 2;
    y = head(H, c, x, y, w, '每一類', '點開看每一項，關掉就不買'); y = grid(w, B.status(S), (o, X, Y, cw) => grpCard(H, c, x + X, Y, cw, o), y) + 6;
    const L = B.of(S).log.slice(0, 6); if (L.length) { y = head(H, c, x, y, w, '剛剛買了'); card(c, x, y, w, L.length * 28 + 10); L.forEach((l, i) => { const yy = y + 19 + i * 28, a = Math.max(1, Math.round(S.time - l.t)); H.I(c, B.by[l.g].icon, x + 22, yy, 23); H.fit(c, l.k.slice(0, 4).map(q => q.name + (q.d && q.n === 1 ? '' : ' +' + q.n)).join('、') + (l.k.length > 4 ? '…' : ''), x + 40, yy + 1, 13.5, INK, 'left', 800, w - 40 - 78); H.T(c, a < 60 ? a + ' 秒前' : Math.floor(a / 60) + ' 分鐘前', x + w - 12, yy + 1, 12.5, GR2, 'right', 700); }); y += L.length * 28 + 16; }
    return y;
  };
  BUTL.show = H => { const S = H.sim; S.s.seen.butl = 1; H.modal = null; if (typeof NAV !== 'undefined' && NAV.go) return NAV.go(H, 'up/butl'); if (H.panel === null) H.open('butl'); else { if (H.tab < 8) H.last = H.tab; H.tab = 'butl'; H.scroll = 0; H.act('tap'); } };

  /* 沒有 menu.js 時自己開一張：同一個升級面板，換成管家的內容 */
  const dp = H0.drawPanel; H0.drawPanel = function (c, w, h) {
    if (this.tab !== 'butl') return dp.call(this, c, w, h); const e = this.k, wide = w >= 760, pw = wide ? Math.min(w - 40, 820) : Math.min(w, 460), ph = wide ? Math.min(h - 24, 660) : h * .9, x0 = (w - pw) / 2, y0 = h - ph * e - (wide ? Math.max(0, (h - ph) / 2) * e : 0); this.pH = ph; c.fillStyle = `rgba(35,30,71,${.38 * e})`; c.fillRect(0, 0, w, h); this.hit(0, 0, w, h, () => this.close());
    c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x0 - 1, y0, pw + 2, ph + (wide ? 0 : 40), 26); c.fill(); c.stroke(); this.hit(x0, y0, pw, ph, null); this.T(c, '管家', x0 + 22, y0 + 32, 23, INK, 'left', 900); this.btn(c, x0 + pw - 168, y0 + 15, 102, 32, '‹ 推薦', true, () => { this.tab = 8; this.scroll = 0; this.act('tap'); }, { col: '#ffe9ac', sh: '#e8c869', tc: INK, size: 15, id: 'rec' });
    c.save(); c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; const cx = x0 + pw - 32, cy = y0 + 32; c.beginPath(); c.moveTo(cx - 8, cy - 8); c.lineTo(cx + 8, cy + 8); c.moveTo(cx + 8, cy - 8); c.lineTo(cx - 8, cy + 8); c.stroke(); c.restore(); this.hit(cx - 24, cy - 24, 48, 48, () => this.close());
    const y1 = y0 + 58, bot = Math.min(h - this.safe.b, y0 + ph) - 8; c.save(); c.beginPath(); c.rect(x0, y1, pw, bot - y1); c.clip(); const n = this.hits.length; this.bClip = [y1, bot]; const y = BUTL.draw(this, c, x0 + 14, y1 + 4 - this.scroll, pw - 28); this.bClip = null; c.restore(); this.maxSc = Math.max(0, y + this.scroll - bot + 6); this.scroll = Math.min(this.scroll, this.maxSc);
    for (let i = this.hits.length - 1; i >= n; i--) { const q = this.hits[i], a = Math.max(q.y, y1), b = Math.min(q.y + q.h, bot); if (b - a < 6) { this.hits.splice(i, 1); continue; } q.y = a; q.h = b - a; } if (this.maxSc > 4) { const L = bot - y1, bh = L * L / (L + this.maxSc); c.fillStyle = '#cfc6e8'; rr(c, x0 + pw - 8, y1 + (L - bh) * this.scroll / this.maxSc, 4, bh, 2); c.fill(); }
  };
  /* 左下角「管家買了」和「先存」點下去就開這一頁 */
  const df = H0.drawFeed; H0.drawFeed = function (...a) { if (this.w < 700 && this.supI && this.supI.t > this.t) { this.fdR = null; return; } /* 補給說明卡開著時先讓開 */ const n = this.hits.length; df.apply(this, a); for (let i = n; i < this.hits.length; i++) if (this.hits[i].id === 'tgt') this.hits[i].fn = () => BUTL.show(this); const q = this.fdR; if (q && this.fd.length && this.fd.every(k => !k.me) && this.sim.s.pads.butler) this.hit(q[0], q[1] + q[3] - 30, 112, 34, () => BUTL.show(this), { id: 'bfeed', soft: 1 }); };
  /* 選單來了就自己排進「升級」那一類 */
  (globalThis.NAVQ = globalThis.NAVQ || []).push(M => M.add({ group: 'up', id: 'butl', name: '管家', full: '管家', icon: 'butler', ord: 1.5, req: S => !!S.s.pads.butler, say: '自動買升級，看它在存什麼', draw: (H, c, x, y, w, S) => BUTL.draw(H, c, x, y, w, S) }));
}
