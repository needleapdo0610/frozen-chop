/* 砍到天荒地凍 — 化繁為簡（trim.js）
   升級只剩四件事：主角、隊伍、村莊、武器。原本 84 條還在 s.up 裡，只是一次一起升，所以舊進度一級都不會少，拿掉這個檔案就回到原本的樣子。
   選單五頁：升級、武器、村莊、收集、設定。放在所有零件後面、main.js 前面。說明看 README.md。 */
'use strict';
/* 價格表：經濟第二輪的預算（parts/economy/BUDGET.md 第 3 節），要調節奏只動這裡。
   [起價, 每級, 次方, 第一段平緩, 第二段平緩]；平緩 [k, a] = 超過 k 以後只剩 a 次方。每搬一座不另外加價，雇人和開店才加 */
const TRIM_PRICE = { hero: [20, .2, 3.6, [8e4, .72], [6e5, .28]], crew: [16, .2, 3.6, [6e4, .72], [5e5, .34]], vill: [3, .2, 3.6, [12e3, .72], [1e5, .38]] };
const TRIM = (() => {
  const GR = '#5b5488', GR2 = '#8a82b3', OKC = '#15877a', PALE = '#efe7fb', LINE = '#e4dcf4', cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* ================= 四件事 =================
     lead 是代表那條，這一件的等級就是它的等級；其他的跟著它長（t = 代表 n 級時，這條至少幾級）。
     跟著長的速度是照 13 份舊進度量的，所以一般玩家換過來不會多也不會少；只會補上落後的，不會收回超過的。 */
  const lin = (k, b = 0) => n => Math.floor(n * k + b), cap = (m, at, p) => n => Math.floor(m * Math.min(1, Math.pow(n / at, p)) + 1e-6);
  /* 自動武器的進化：打到第幾隻才能進化的規則照舊，這裡換成隊伍等級 */
  const evo = {}; if (typeof AUTO !== 'undefined') for (const m of AUTO.list) evo['e' + m.id] = n => [1, 2, 3].filter(k => n >= m.need[k]).length;
  const G = {
    hero: { id: 'hero', name: '主角', say: '你自己：更痛、更快、更耐打', icon: 'mnme', col: '#dfe6ff', cur: 'coin', lead: 'dmg', show: ['hit', 'spd', 'hp', 'crit', 'aspd', 'mag'],
      t: { aspd: cap(15, 60, .8), crit: cap(20, 40, .8), bag: cap(25, 100, .6), spd: cap(14, 60, .75), php: cap(5, 60, .8), mag: cap(10, 44, .6) } },
    crew: { id: 'crew', name: '隊伍', say: '幫你打的：隊員、砲台、夥伴', icon: 'recruit', col: '#ffe0d8', cur: 'meat', lead: 'adm', show: ['crew', 'crewn', 'crewhp', 'crewa'],
      t: { acnt: cap(26, 120, .55), agun: cap(10, 50, .9), ahp: lin(.17), arate: cap(12, 65, .85), heat: lin(.42), spike: cap(10, 45, .8), gongt: cap(10, 20, .7), bows: cap(7, 18, 1), bowd: lin(.74), catd: lin(.6), pdog: cap(20, 90, 1), pseal: lin(.2), pfox: cap(20, 130, 1.1), pbear: lin(.08), powl: cap(25, 400, 1), mgat: lin(.15), mrok: lin(.13), mhok: lin(.1), mbal: lin(.1), mfro: lin(.09), mlas: lin(.08), ftrain: cap(15, 150, .9), fmed: cap(12, 150, .9), ftavern: cap(20, 170, .9), fgreen: cap(15, 170, .9), fsnowman: cap(16, 170, .9), fkennel: cap(15, 170, .9), ...evo } },
    vill: { id: 'vill', name: '村莊', say: '自己賺的：工人、店、設施', icon: 'market', col: '#d9f3ec', cur: 'wood', lead: 'price', show: ['coin', 'meat', 'work', 'wood'],
      t: { val: lin(.56), axe: lin(.66), wspd: cap(16, 150, 1), wcap: cap(12, 130, .9), smelt: cap(18, 75, .75), grow: cap(10, 34, .7), gspd: cap(15, 100, 1), lure: cap(15, 120, 1), rod: cap(12, 30, .6), nserve: cap(3, 90, 1), nport: cap(5, 100, 1), ncol: cap(3, 90, 1), fcart: cap(20, 110, .9), fcara: cap(15, 110, .9), flab: cap(12, 110, .9), fstage: cap(15, 110, .9), fport: cap(20, 110, .9), nhaul: cap(7, 200, 1), nmine: cap(4, 90, 1), nsmith: cap(2, 80, 1), ncour: cap(2, 80, 1), njack: cap(5, 120, 1) } },
  };
  const L = Object.values(G), lvOf = (S, g) => S.lv(g.lead), leadU = g => upById[g.lead], open = (S, g) => g.id === 'hero' ? !!S.s.pads.street : g.id === 'vill' ? !!S.s.pads.forest : !!(S.s.pads.table || S.s.kills > 0);
  /* 還沒開放的東西不會跟著長；一開放就直接跟上這一件的等級 */
  const may = (S, u) => S.lv(u.id) > 0 || !u.req || !!u.req(S.s);
  /* 地上那些可以一直升的（店、大火鍋、圖騰柱、菜單、大工程）也跟著長 */
  const SH = [.7, .56, .41, .29, .2, .13], has = (S, id) => typeof PACE === 'undefined' || PACE.has(S.s, id);
  const extra = (S, g) => { const s = S.s, o = []; const wk = (id, r) => { if (has(S, 'work') && s.pads.street) o.push([() => (s.work[id] || {}).l || 0, v => { s.work[id] = { ...(s.work[id] || { p: {} }), l: v }; }, lin(r)]); }; if (g.id === 'vill') { s.shop.forEach((q, i) => { if (q.o && q.h) o.push([() => q.l || 0, v => { q.l = v; }, lin(SH[i])]); }); if (has(S, 'pot') && s.pads.hauler) o.push([() => s.pot || 0, v => { s.pot = v; }, lin(.15)]); if (s.pads.market) o.push([() => s.menu || 0, v => { s.menu = v; }, lin(.42)]); for (const k of ['cold', 'dock', 'saw', 'lodge', 'altar']) wk(k, .06); } if (g.id === 'crew') { if (has(S, 'totem') && s.pads.forest) o.push([() => s.totem || 0, v => { s.totem = v; }, lin(.1)]); wk('hall', .045); } return o; };
  const raise = (S, g, n) => { const p = S.s.up; if (g.id === 'crew' && !S.s.pads.street) p.dmg = Math.max(S.lv('dmg'), n); /* 商店街開之前還沒有銀魚幣，主角的武藝跟著隊伍長 */ p[g.lead] = Math.max(S.lv(g.lead), n); for (const k in g.t) { const u = upById[k]; if (!u || !may(S, u)) continue; const v = Math.min(u.max || 1e9, g.t[k](n)); if (v > S.lv(k)) p[k] = v; } for (const [rd, wr, t] of extra(S, g)) { const v = t(n); if (v > rd()) wr(v); } };
  const cur = (S, g) => g.cur;
  const at = (k, n) => { const [b, q, e, u, v] = TRIM_PRICE[k]; return Math.ceil(soft(soft(b * Math.pow(1 + q * n, e), u), v)); };
  const price = (S, g, n = lvOf(S, g)) => at(g.id, n);
  const plan = (S, g, m) => { const l = lvOf(S, g), hv = S.has(cur(S, g)); let n = 0, c = 0; const lim = m || 500; while (n < lim) { const p = price(S, g, l + n); if (n && !m && c + p > hv) break; c += p; n++; if (!m && c > hv) break; } return { n, c, ok: hv >= c, l }; };
  const buy = (S, id, m) => { const g = G[id], q = plan(S, g, m); if (!q.ok) return false; S.spend(cur(S, g), q.c); raise(S, g, q.l + q.n); S.recalc(); S.syncWorkers(); S.ev('up', leadU(g)); return true; };
  /* 現在和升完的數字：真的升一次、量、再放回去 */
  const stats = () => Object.fromEntries(NAV.stats.map(q => [q.id, q]));
  const peek = (S, g, n) => { const T = stats(), Q = g.show.map(k => T[k]).filter(q => q && (!q.req || q.req(S))), s = S.s, k0 = { up: s.up, shop: s.shop, pot: s.pot, totem: s.totem, menu: s.menu, work: s.work }, a = Q.map(q => q.val(S)); let b; try { s.up = { ...s.up }; s.shop = s.shop.map(q => ({ ...q })); s.work = { ...s.work }; raise(S, g, n); S.recalc(); b = Q.map(q => q.val(S)); } finally { Object.assign(s, k0); S.recalc(); } const o = Q.map((q, i) => ({ q, a: a[i], b: b[i], A: q.show(a[i]), B: q.show(b[i]) })); /* 數字大到前後寫起來一樣：改寫「多多少」，按下去一定看得到差別 */ for (const e of o) if (e.A === e.B && typeof e.b === 'number' && e.b > e.a) { const d = e.b - e.a; e.B = '+' + (d < 1 ? Math.max(.01, d).toFixed(2) : fmt(Math.round(d))); e.d = 1; } const ch = o.filter(e => e.A !== e.B); return [...ch, ...o.filter(e => e.A === e.B)].slice(0, 2); };
  const cache = {}; const see = (S, g, n) => { const k = g.id, c = cache[k], key = n + '|' + S.lv(g.lead) + '|' + S.s.wep; if (c && c.key === key && S.time - c.t < 1 && S.time >= c.t) return c.v; const v = peek(S, g, n); cache[k] = { key, t: S.time, v }; return v; };
  const canN = S => L.filter(g => open(S, g) && S.has(cur(S, g)) >= price(S, g)).length;

  /* ================= 武器這一件：手上這把，吃鯛魚燒 ================= */
  const RN = ['普通', '稀有', '罕見', '深淵', '傳說'], RC = ['#7a86a8', '#2b8fe0', '#8a4fe0', '#d6294b', '#e08a00'];
  const wst = (S, id = S.wep().id) => { const i = WEAPONS.findIndex(q => q.id === id), o = typeof CHEST !== 'undefined' && CHEST.onOf ? CHEST.onOf(S, i) : null; return { r: cl(o ? o.r | 0 : 0, 0, 4), f: 0, left: 0 }; };

  /* 新蓋好、新開放的東西，馬上跟上這一件現在的等級，不用從頭補 */
  const sync = S => { for (const g of L) if (lvOf(S, g) > 0) raise(S, g, lvOf(S, g)); S.recalc(); S.syncWorkers(); };
  return { G, L, cur, sync, lvOf, leadU, open, may, raise, price, plan, buy, see, canN, wst, RN, RC, GR, GR2, OKC, PALE, LINE, cl };
})();

/* ================= 地上：一次最多亮三塊踏板 ================= */
if (typeof Sim !== 'undefined') {
  const o = Sim.prototype.padList, GONE = { pot: 1, totem: 1, menu: 1 };
  /* 已經開始付的先留著，再來照價錢從便宜的排；併進「村莊」「隊伍」的那幾塊不再出現在地上 */
  Sim.prototype.padAll = o; Sim.prototype.padList = function () { if (TRIM.off) return o.call(this); const s = this.s, L = this.padAll().filter(d => !GONE[d.id] && d.step !== 'l'); if (L.length <= TRIM.PADN) return L; const f = d => (/^land/.test(d.id) ? -1 : s.paid[d.id] > 0 ? 0 : 1), rk = d => d.fac ? 1 : 0; return L.sort((a, b) => f(a) - f(b) || rk(a) - rk(b) || a.cost - b.cost).slice(0, TRIM.PADN); };
  TRIM.PADN = 3;
}

/* ================= 村莊接手：打倒一隻獸王，村莊就能多接手一件你原本親手做的事 =================
   [踏板, 接手什麼, 第幾隻獸王以後才請得到]。第二座營地起起點往前四隻。要快要慢只動這張表 */
const TRIM_JOBS = [['miner', '挖礦', 0], ['smith', '打鐵', 1], ['courier', '送刀', 1], ['hauler', '搬肉', 2], ['sh0', '顧店', 3], ['cashier', '收帳', 3], ['jack', '砍樹', 4], ['stoker', '添柴', 5], ['porter', '補貨', 6]];
if (typeof Sim !== 'undefined') {
  const T = TRIM, by = Object.fromEntries(TRIM_JOBS.map(q => [q[0], q])), rq = (id, f) => { const p = PADS.find(q => q.id === id); if (p) p.req = f; };
  T.jobK = s => Math.floor((s.stage || 0) / 5) + (s.camp > 0 ? 4 : 0); T.jobHas = (s, id) => id === 'sh0' ? !!s.shop[0].h : !!s.pads[id]; T.jobOf = d => d ? by[d.shop === 0 && d.step === 'h' ? 'sh0' : d.id] : null;
  T.jobOpen = (s, id) => !by[id] || T.jobK(s) >= by[id][2]; T.jobN = s => TRIM_JOBS.filter(q => T.jobHas(s, q[0])).length; T.jobNext = s => TRIM_JOBS.find(q => !T.jobHas(s, q[0]));
  rq('street', s => s.pads.courier && (typeof PACE === 'undefined' || PACE.has(s, 'street'))); { const h = (s, id) => typeof PACE === 'undefined' || PACE.has(s, id); rq('gun', s => h(s, 'gun') && s.pads.courier); rq('tower', s => h(s, 'tower') && s.pads.hauler && s.pads.jack); } rq('stoker', s => s.pads.jack && s.pads.furnace); rq('cashier', s => s.pads.street && s.shop[0].h);
  const o = Sim.prototype.padAll; Sim.prototype.padAll = function () { return o.call(this).filter(d => { const q = T.jobOf(d); return !q || T.jobOpen(this.s, q[0]) || this.s.paid[d.id] > 0; }); };
}

/* ================= 開放順序：第一座營地只有主線，搬一座多一種設施 ================= */
if (typeof PACE !== 'undefined' && typeof Sim !== 'undefined') {
  const T = TRIM, by = PACE.by, set = (id, need, mute) => { const q = by[id]; if (q) { q.need = need; if (mute) q.mute = 1; } };
  /* 被 12-26 的舊錯誤洗掉開放順序的存檔：那時候還沒有這套條件，要照那時候的條件還，才不會多給也不會少給。seen.tm 是這套玩過才有的記號 */
  { const N0 = Object.fromEntries(PACE.LIST.map(q => [q.id, q.need])), V0 = PACE.val, m = PACE.mend; if (m) PACE.mend = s => { if (s.seen && s.seen.tm !== undefined) return m(s); const V = PACE.val, N = PACE.LIST.map(q => q.need); PACE.val = V0; PACE.LIST.forEach(q => q.need = N0[q.id]); try { return m(s); } finally { PACE.val = V; PACE.LIST.forEach((q, i) => q.need = N[i]); } }; }
  /* u 改算四件事的總等級，v 是村莊等級 */
  PACE.NEED.u = ['up', n => `升級總共 ${n} 級`, '級']; PACE.NEED.v = ['market', n => `村莊升到 ${n} 級`, '級'];
  const val = PACE.val, lv = (s, k) => s.up[k] || 0; PACE.val = (s, k) => k === 'v' ? lv(s, 'price') : k === 'u' ? Math.max(s.pc.c.u || 0, lv(s, 'dmg') + lv(s, 'adm') + lv(s, 'price')) : val(s, k);
  /* 併進四件事的：時候到了自己開，不出現在「接下來」，也不跳大字 */
  set('supply', { k: 10, s: 40 }, 1); set('pot', { k: 18, v: 6 }, 1); set('work', { b: 9, v: 20 }, 1); set('totem', { m: 1 }, 1); set('cube', { k: 60 }, 1); set('fit', { k: 56, r: 6 }); set('auto', { k: 48, u: 80 }); set('cata', { k: 54, t: 150 }); set('gate3', { b: 14 }); set('hammer', { k: 90 }); set('street', { b: 3 });
  for (const [id, k] of [['rok', 150], ['hok', 185], ['bal', 225], ['fro', 270], ['las', 320]]) set(id, { k });
  /* 搬一座，多一種 */
  T.FAC1 = ['market', 'pond', 'pet', 'port', 'train', 'yard', 'tavern', 'cart', 'cara', 'stage', 'green', 'lab', 'kennel', 'med', 'snowman']; T.FAC1.forEach((id, i) => set(id, { m: i + 1 })); set('gate2', { b: 4 }); set('tower', { k: 23 }); /* 一隻獸王一件新的；只看獸王，舊錯誤洗掉開放順序的存檔才算得回來 */ set('board', { m: 9999 }, 1); // 懸賞不用蓋，打倒獸王直接跳到手邊；順序看 BEHAVIOR.md
  set('butler', { m: 2 }); set('swap', { m: 2, f: 20 }); set('wheel', { m: 2, f: 45 });
  const F = new Set([...T.FAC1, 'butler', 'swap', 'wheel', 'aurora']); PACE.LIST.sort((a, b) => (F.has(a.id) ? 1 : 0) - (F.has(b.id) ? 1 : 0) || (F.has(a.id) ? a.need.m - b.need.m : 0));
  { const o = PACE.next; PACE.next = (S, n = 3) => { const s = S.s || S; return o(S, 99).filter(q => !q.mute && !(q.need.m > s.camp + 1)).slice(0, n); }; }
  const wrap = (k, f) => { const o = Sim.prototype[k]; Sim.prototype[k] = function (...a) { return f.call(this, o, ...a); }; };
  wrap('step', function (o, dt, inp) { o.call(this, dt, inp); if ((this.tmT = (this.tmT || 0) - dt) > 0) return; this.tmT = 1; const s = this.s; for (const q of PACE.LIST) if (q.mute && !PACE.has(s, q.id) && PACE.on(q) && PACE.met(s, q)) { const l = s.pc.l; this.paceOpen(q, 1); s.pc.l = l; break; } T.bones(this); });
  wrap('paceOpen', function (o, q, quiet) { const r = o.call(this, q, quiet || q.mute); T.sync(this); return r; });
  wrap('finishPad', function (o, d) { const r = o.call(this, d); T.sync(this); return r; });
  /* 管家不用先蓋市集；商店街開了就能蓋 */
  { const p = PADS.find(q => q.id === 'butler'); if (p) p.req = s => PACE.has(s, 'butler') && !!s.pads.street && !!s.pads.hauler; }

  /* ---------- 搬營地：三個條件，看得懂 ---------- */
  T.need0 = Sim.prototype.migNeed; Sim.prototype.migNeed = function () { const s = this.s, c = Math.min(s.camp, 40); return [['打倒巨獸', s.stage, 80 + 20 * c, '隻'], ['商店街開店', this.shopN, 6, '家'], ['村莊', this.lv('price'), 48 + 8 * c, '級']]; };
  Sim.prototype.boneGain = function () { const ok = L => L.every(q => q[1] >= q[2]); return ok(this.migNeed()) || ok(T.need0.call(this)) ? this.boneAt() : 0; }; // 照舊條件本來就能搬的，照樣能搬

  /* ---------- 獸骨：撿到就直接變成永久加成，不用再管一種素材 ---------- */
  T.pn = s => Object.values(s.perk || {}).reduce((a, b) => a + (+b || 0), 0);
  T.bones = S => { const s = S.s; if (!s.camp && !Object.keys(s.perk || {}).length) return; for (let i = 0; i < 400; i++) { let b = null, bc = 1e99; for (const u of PERKS) { if (u.max && S.plv(u.id) >= u.max) continue; const c = S.pcost(u); if (c < bc) { bc = c; b = u; } } if (!b || s.bone < bc) return; s.bone -= bc; s.perk[b.id] = S.plv(b.id) + 1; S.recalc(); S.ev('tmPerk', b); } };

  wrap('migrate', function (o, ...a) { const n0 = T.pn(this.s), r = o.apply(this, a); if (r) { T.bones(this); const n = T.pn(this.s); if (n > n0) this.ev('tmBones', { a: n0, b: n }); } return r; });
  /* 搬營地那一頁：帶得走、會重來，都只講四件事 */
  if (typeof AUR !== 'undefined') {
    T.boneLv = (S, n) => { const l = {}; let k = 0; for (; k < 400; k++) { let b = null, bc = 1e99; for (const u of PERKS) { const v = S.plv(u.id) + (l[u.id] || 0); if (u.max && v >= u.max) continue; const c = costAt(u, v); if (c < bc) { bc = c; b = u; } } if (!b || n < bc) break; n -= bc; l[b.id] = (l[b.id] || 0) + 1; } return k; };
    const kept = AUR.kept; AUR.kept = S => { const pk = PERKS.reduce((a, u) => a + S.plv(u.id), 0), n = T.boneLv(S, S.s.bone + (S.boneGain() || S.boneAt())), L = kept(S).filter(q => q[0] !== 'bone' && q[1] !== '永久加成'); L.splice(1, 0, ['cleaver', '永久加成', pk + ' → ' + (pk + n) + ' 級', 1]); return L; };
    AUR.lost = S => { const s = S.s; return [['meat', '肉', fmt(Math.floor(S.wealth)) + ' → 0'], ['log', '木頭', fmt(Math.floor(S.has('wood'))) + ' → 0'], ['coin', '銀魚幣', fmt(Math.floor(s.coin)) + ' → 0'], ['store', '蓋好的', PADS.filter(p => s.pads[p.id]).length + ' 座 → 重新蓋'], ...T.L.map(g => [g.icon, g.name, T.lvOf(S, g) + ' 級 → 0'])]; };
  }
  /* 任務裡用不到的先不出 */
  if (typeof QST !== 'undefined') for (const k of ['look', 'menu', 'tier', 'dmy']) if (QST.D[k]) QST.D[k].req = () => false;
  if (typeof QST !== 'undefined' && QST.D.up3) { QST.D.up3.t = (p, n) => `升級 ${n} 次`; QST.D.up3.s = () => '右下角「升級」，四張卡挑一張按'; }
}
/* ================= 武器：接上新的抽寶箱（parts/chest/redo） =================
   新寶箱只管「吃」那一段，這裡補上：舊存檔換算、掉多少、碎晶和屬性石變鯛魚燒、武器越升越會打。
   寶箱那邊自己做好以後設 RD.saves = 1，這一段就讓開。 */
if (typeof RD !== 'undefined' && !RD.saves) {
  const T = TRIM, wi = id => WEAPONS.findIndex(q => q.id === id), W = (k, f) => { const o = Sim.prototype[k]; Sim.prototype[k] = function (...a) { return f.call(this, o, ...a); }; };
  /* 一條多少：碎晶一顆換一條、屬性石一顆換三條、舊的鯛魚燒一條換五條；同一種的第二把換成經驗 */
  const V = { dust: 1, stone: 3, food: 5, xp: [15, 70, 600, 3000, 7000] };
  RD.first = ['blade', 'axe', 'gun', 'kite', 'hammer']; RD.more = ['kite', 'hammer', 'spear', 'twin', 'bow', 'staff', 'mochi', 'rod', 'fish', 'stick', 'whis', 'sled', 'pan']; RD.moreAt = [40, 150, 400, 900, 1700, 2800, 4500, 7000, 9500, 12500, 16000, 20000, 24000];
  const skip = S => { const d = RD.of(S); while (d.nw < RD.more.length && RD.one(S, wi(RD.more[d.nw]))) d.nw++; return d; };
  { const f = RD.feed, n = RD.nextNew; RD.feed = S => { skip(S); return f(S); }; RD.nextNew = S => { const v = (skip(S), n(S)); return RD.of(S).nw < RD.more.length ? Math.max(1, v) : 0; }; }
  { const d = RD.dye; RD.dye = (S, o, i) => { const r = d(S, o, i), e = S.s.el; if (r && e && e.w) delete e.w[WEAPONS[o.w].id]; return r; }; }
  const ready = S => !!(S.s.ch && S.s.ch.rd), own0 = S => WEAPONS.filter(q => !q.req || q.req(S.s));
  /* 換算一次。只加不減，換之前的樣子整份留在 s.ch0 */
  T.chest = S => {
    if (ready(S) || !CHEST.open(S)) return false; const C = CHEST.of(S), c = C.raw, s = S.s, L = C.L.slice(), own = own0(S).map(q => wi(q.id)); if (c.n || L.length) s.ch0 = JSON.parse(JSON.stringify(c)); for (const o of L) if (!own.includes(o.w)) own.push(o.w);
    C.L.length = 0; const d = RD.of(S); for (const w of own) { const M = L.filter(o => o.w === w), b = M.find(o => o.on) || M.sort((x, y) => CHEST.score(S, y) - CHEST.score(S, x))[0]; if (!b) { RD.add(S, w); continue; } b.r = Math.max(...M.map(o => o.r)); b.on = 1; b.lock = b.nu = 0; RD.fill(S, b); C.L.push(b); d.x[w] = M.filter(o => o !== b).reduce((a, o) => a + V.xp[o.r], 0); }
    c.n *= 5; c.f = c.f * V.food + Math.floor(c.d * V.dust); c.d = 0; CHEST.put(S); for (const o of C.L) for (let i = 0; i < 60 && RD.climb(S, o); i++); T.stones(S); T.arms(S); return true;
  };
  T.stones = S => { if (typeof WILD === 'undefined' || !ready(S)) return; const w = WILD.of(S), n = w && w.st ? w.st.reduce((a, v) => a + v, 0) : 0; if (n) { w.st.fill(0); CHEST.of(S).raw.f += n * V.stone; } };
  /* 階級和經驗帶著原本的武器等級一起長，樣子才會跟著進化；只會往上補 */
  T.arms = S => { let ch = 0; for (const o of RD.list(S)) { const u = upById[WEAPONS[o.w].up], n = u ? Math.min(u.max || 10, Math.floor((u.max || 10) * (o.r + RD.part(S, o)) / 4.2)) : 0; if (u && n > S.lv(u.id)) { S.s.up[u.id] = n; ch = 1; } } for (const q of S.weps()) for (const i of [0, 1]) if (S.wtier(q.id) >= PICKS[i].t && S.pk(q, i) === '-') { S.setPick(q.id, i, 'ab'[i]); ch = 1; } /* 兩條路先幫忙選好，想換再進去換 */ if (ch) S.recalc(); return ch; };
  CHEST.purse = (H, c, x, y) => y;
  { const o = Hud.prototype.upBtn; Hud.prototype.upBtn = function (c, u, bx, by, ...a) { if (u.cur !== 'dust') return o.call(this, c, u, bx, by, ...a); this.T(c, '跟著階級長', bx + 48, by + 20, 14, TRIM.GR2, 'center', 900); }; }
  { const o = RD.onEnd; RD.onEnd = H => { if (o) o(H); T.arms(H.sim); H.sim.recalc(); }; }
  /* 掉多少：量乘五，碎晶那一份也變成鯛魚燒。放著玩一樣有上限 */
  for (const k in CHEST.FOOD) { const x = q => [q[0] * 5 + q[1], 0], q = CHEST.FOOD[k]; CHEST.FOOD[k] = Array.isArray(q[0]) ? q.map(x) : x(q); }
  CHEST.FLOW.f = 20; CHEST.FLOW.y = 100; CHEST.idle = (CHEST.idle || 40) * 5; CHEST.ROUND = 200; CHEST.perMin = S => clamp(((S.chG || 0) + 90) / ((S.chGT || 0) / 60 + 6), 4, 60);
  { const g = CHEST.got; CHEST.got = (S, d = 0, f = 0, q = null, src = '') => ready(S) ? g(S, 0, Math.floor(f + d * V.dust), q, src) : g(S, d, f, q, src); }
  CHEST.gain = (S, k, i, at) => { const F = CHEST.FOOD[k], q = i === undefined ? F : F && F[i]; if (!q || !ready(S)) return; const c = CHEST.of(S).raw; let f = Math.min(q[0], c.y); if (CHEST.BIG.includes(k)) f = Math.max(f, 5); if ((S.chQ || 0) > CHEST.idleT) { f = Math.max(0, Math.min(f, CHEST.idle - c.z)); c.z += f; } c.y = Math.max(0, c.y - f); if (f > 0) CHEST.got(S, 0, f, null, at || k); };
  W('load', function (o, ...a) { const r = o.apply(this, a); if (this.s.ch && (this.s.ch.n > 0 || (this.s.ch.b || []).length)) T.chest(this); return r; });
  W('paceOpen', function (o, ...a) { const r = o.apply(this, a); if (a[0].id === 'chest') T.chest(this); return r; });
  W('step', function (o, ...a) { o.apply(this, a); if ((this._tmk = (this._tmk || 0) + a[0]) < 1) return; this._tmk = 0; if (!ready(this)) { if (typeof PACE === 'undefined' || PACE.has(this.s, 'chest')) T.chest(this); return; } T.stones(this); for (const q of own0(this)) if (!RD.one(this, wi(q.id))) RD.add(this, wi(q.id)); });
  if (typeof WILD !== 'undefined') WILD.hasEl = () => false;
  if (typeof WILD !== 'undefined') W('wildTake', function (o, q) { if (q.k !== 's' || !ready(this)) return o.call(this, q); const n = q.n * V.stone; if (this.wld) this.wld.gotS = (this.wld.gotS || 0) + n; CHEST.got(this, 0, n, null, 'wild'); this.ev('wildDust', { n }); });
  /* 武器只從寶箱來。做特別的事拿武器那一套先停，已經拿到的都在 */
  if (typeof ARM !== 'undefined') ARM.give = () => false;
  if (typeof PACE !== 'undefined') for (const id of ['spear', 'twin', 'hammer', 'bow', 'staff']) { const q = PACE.by[id]; if (q) { q.need = { m: 9999 }; q.mute = 1; } }
  T.wst = (S, id = S.wep().id) => { const o = ready(S) && RD.one(S, wi(id)); return o ? { o, r: o.r, f: RD.part(S, o), left: Math.max(0, RD.bar[o.r] - RD.x(S, o)), st: RD.stars(S, o) } : { r: 0, f: 0, left: RD.bar[0] }; };
}
/* ================= 管家：幫你按四件事、蓋踏板 ================= */
if (typeof BUTL !== 'undefined') {
  const T = TRIM; BUTL.GROUPS.splice(0, BUTL.GROUPS.length, ...T.L.map(g => ({ id: g.id, name: g.name, icon: g.icon, say: g.say })), { id: 'build', name: '蓋東西', icon: 'store', say: '地上亮著的踏板' }); for (const g of BUTL.GROUPS) BUTL.by[g.id] = g;
  T.jobs = (S, pad) => [...T.L.filter(g => T.open(S, g)).map(g => ({ key: 't:' + g.id, g: g.id, icon: g.icon, name: g.name, cur: T.cur(S, g), left: T.price(S, g), w: 1, buy: s => T.buy(s, g.id, 1) })), ...S.padList().map(d => ({ ...pad(S, d), g: 'build' }))];
}

/* ================= 畫面：升級、武器、村莊、收集、設定 ================= */
if (typeof NAV !== 'undefined' && typeof Hud !== 'undefined') {
  const T = TRIM, { GR, GR2, OKC, PALE, LINE, cl } = T, { card, head, row, go, U, to } = NAV, GS = NAV.GROUPS, gby = Object.fromEntries(GS.map(g => [g.id, g])), P = NAV.pages;
  const bar = (c, x, y, w, h, f, col = SUN) => { c.fillStyle = LINE; rr(c, x, y, w, h, h / 2); c.fill(); if (f > .01) { c.fillStyle = col; rr(c, x, y, Math.max(h, w * Math.min(1, f)), h, h / 2); c.fill(); } };
  const food = S => typeof CHEST !== 'undefined' && CHEST.open(S) ? CHEST.of(S).raw.f : -1;
  /* 一張大卡：圖、名字、等級、現在 → 升完、一顆大按鈕 */
  const big = (H, c, x, y, w, h, o) => {
    card(c, x, y, w, h); c.fillStyle = o.col; rr(c, x + 9, y + 9, 74, 74, 18); c.fill(); H.I(c, o.icon, x + 46, y + 46, 60);
    H.T(c, o.name, x + 94, y + 23, 21, INK, 'left', 900); H.font(c, 21, 900); const nw = c.measureText(o.name).width; H.T(c, o.lv, x + 102 + nw, y + 24, 14.5, o.lvc || GR2, 'left', 900); if (o.more) { H.T(c, '細看', x + w - 26, y + 23, 13.5, GR2, 'right', 800); c.strokeStyle = GR2; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + w - 19, y + 18); c.lineTo(x + w - 14, y + 23); c.lineTo(x + w - 19, y + 28); c.stroke(); H.hit(x + 4, y + 2, w - 8, 84, o.more, { id: 'tm' + o.id }); }
    (o.rows || []).forEach((r, i) => { const Y = y + 48 + i * 24, X = x + 94; H.I(c, r.icon, X + 9, Y, 19); H.T(c, r.t, X + 23, Y + .5, 14, GR, 'left', 800); const rx = x + w - 14; if (r.b && r.b !== r.a) { H.T(c, r.b, rx, Y + .5, 16, OKC, 'right', 900); H.font(c, 16, 900); const bw = c.measureText(r.b).width; if (!r.d) H.T(c, '→', rx - bw - 6, Y + .5, 14, GR2, 'right', 900); H.T(c, r.a, rx - bw - (r.d ? 8 : 26), Y + .5, 14.5, INK, 'right', 800); } else H.T(c, r.a, rx, Y + .5, 14.5, INK, 'right', 800); });
    if (o.bar !== undefined) { bar(c, x + 94, y + 66, w - 108, 10, o.bar, o.lvc); }
    const bx = x + 9, by = y + h - 53, bw = w - 18, bh = 44, pr = H.press === 'tb' + o.id && o.ok ? 2 : 0; c.fillStyle = o.ok ? o.sh || '#15877a' : '#d8d0ea'; rr(c, bx, by + 3, bw, bh, 15); c.fill(); c.fillStyle = o.ok ? o.bg || TEAL : '#ece6f7'; rr(c, bx, by + pr, bw, bh, 15); c.fill(); if (!o.ok && o.f > .02) { c.save(); rr(c, bx, by, bw, bh, 15); c.clip(); c.fillStyle = '#ffe3a3'; c.fillRect(bx, by, bw * Math.min(1, o.f), bh); c.restore(); }
    H.font(c, 18, 900); const a = o.btn, w1 = c.measureText(a).width, w2 = c.measureText(o.cost).width, tot = w1 + 14 + 28 + 6 + w2, X = bx + (bw - tot) / 2, col = o.ok ? '#fff' : INK; H.T(c, a, X, by + pr + bh / 2 + 1, 18, col, 'left', 900); H.I(c, o.ci, X + w1 + 28, by + pr + bh / 2, 28); H.T(c, o.cost, X + w1 + 48, by + pr + bh / 2 + 1, 18, col, 'left', 900); H.hit(bx, by - 2, bw, bh + 6, () => { if (!o.go || o.go() === false) H.act('no'); }, { id: 'tb' + o.id, hold: 1 });
  };
  const cardOf = (H, c, x, y, w, h, S, g) => { const on = T.open(S, g), m = H.mult, p = T.plan(S, g, m === 0 ? 0 : m), rows = T.see(S, g, p.l + p.n).map(e => ({ icon: e.q.icon, t: e.q.name.replace(/^你的|^每片|^每根/, ''), a: e.A !== e.B ? e.A.replace(/^每秒 | 下$| \/秒$/g, '') : e.A, b: e.B, d: e.d })); void on; big(H, c, x, y, w, h, { id: g.id, name: g.name, lv: p.l + ' 級', icon: g.icon, col: g.col, rows, more: () => { to(H, 'up/in_' + g.id); H.act('tap'); }, btn: p.ok ? (p.n > 1 ? '升 ' + p.n + ' 級' : '升級') : '還差', cost: fmt(p.ok ? p.c : p.c - S.has(T.cur(S, g))), ci: CURI[T.cur(S, g)], ok: p.ok, f: S.has(T.cur(S, g)) / p.c, go: () => { const r = T.buy(S, g.id, m === 0 ? 0 : m); if (r) H.act('buy'); return r; } }); };
  const wleft = q => q.r === 4 ? '再 ' + fmt(q.left) + ' 點多一顆星' : q.left > 0 ? '再 ' + fmt(q.left) + ' 點升' + T.RN[q.r + 1] : '等' + T.RN[q.r + 1] + '開放';
  const wepCard = (H, c, x, y, w, h, S) => { const W = S.wep(), q = T.wst(S), n = food(S); big(H, c, x, y, w, h, { id: 'wep', name: '武器', lv: T.RN[q.r] + W.name, lvc: T.RC[q.r], icon: W.icon, col: '#fff1c2', rows: [{ icon: 'up', t: '手上這把', a: wleft(q) }], bar: q.f, more: () => { to(H, 'wep'); H.act('tap'); }, btn: n > 0 ? '全部餵完' : '鯛魚燒吃完了', cost: fmt(Math.max(0, n)), ci: 'food', ok: n > 0, bg: '#ff9a3d', sh: '#d9702a', go: () => { if (CHEST.feedAll) CHEST.feedAll(H); else CHEST.show(H, 'chest'); } }); };

  /* 舊的頁都留著，從新的頁點進去；新的五頁各只有一頁 */
  const ROOT = (gid, o) => { const g = gby[gid]; g.all = g.pages.slice(); g.pages = [Object.assign({ group: gid, id: 'root', root: 1, ord: 0, key: gid + '/root' }, o)]; P[gid + '/root'] = g.pages[0]; };
  Object.assign(gby.camp, { name: '村莊', icon: 'market' }); Object.assign(gby.book, { name: '收集', icon: 'crown' }); Object.assign(gby.me, { name: '設定', icon: 'mngear' }); gby.wep.icon = 'w:blade@3'; GS.splice(0, 5, gby.up, gby.wep, gby.camp, gby.book, gby.me);
  ROOT('up', { name: '升級', icon: 'up', dot: () => 0, draw(H, c, x, y, w, S) {
    if (!S.s.pads.stall) { card(c, x, y, w, 76); H.I(c, 'up', x + 42, y + 38, 50); H.T(c, '先蓋升級攤', x + 78, y + 27, 19, INK, 'left', 900); H.fit(c, '砍肉，踩地上亮著的踏板就會蓋', x + 78, y + 52, 14.5, GR, 'left', 700, w - 92); return y + 84; }
    const L = T.L.filter(g => T.open(S, g)), n = L.length + (food(S) >= 0 ? 1 : 0), room = H.mnB[1] - H.mnB[0], h = cl(Math.floor((room - 6) / 4) - 8, 146, 166); for (const g of L) { cardOf(H, c, x, y, w, h, S, g); y += h + 8; } if (food(S) >= 0) { wepCard(H, c, x, y, w, h, S); y += h + 8; } void n; return y - 6;
  } });
  /* 細看：這一件裡面有什麼 */
  for (const g of T.L) NAV.add({ group: 'up', id: 'in_' + g.id, name: g.name, sub: 1, ord: 90, draw(H, c, x, y, w, S) {
    y = head(H, c, x, y, w, g.name + '現在', '按一次，全部一起長'); const L = [g.lead, ...Object.keys(g.t)].map(k => upById[k]).filter(u => u && S.lv(u.id) > 0); card(c, x, y, w, L.length * 38 + 8); L.forEach((u, i) => { const Y = y + 4 + i * 38; if (i) { c.fillStyle = PALE; c.fillRect(x + 12, Y, w - 24, 1.5); } H.I(c, u.icon, x + 26, Y + 19, 26); H.fit(c, u.eff.replace(/^(提高|增加|加快|延長|擴大)/, ''), x + 48, Y + 20, 15, INK, 'left', 800, w - 190); H.fit(c, String(u.show ? u.show(u.f(S.lv(u.id))) : S.lv(u.id)), x + w - 14, Y + 20, 15, OKC, 'right', 900, 140); }); return y + L.length * 38 + 16;
  } });
  for (const g of T.L) gby.up.pages = gby.up.pages.filter(p => !p.sub);

  /* 武器：拿到的才出現，最前面五把先給看 */
  const FIRST = ['blade', 'axe', 'gun', 'kite', 'hammer'];
  ROOT('wep', { name: '武器', icon: 'w:blade', dot: S => S.weps().some(q => S.wantPick(q.id)), draw(H, c, x, y, w, S) {
    const own = S.weps(), L = [...own, ...WEAPONS.filter(q => FIRST.includes(q.id) && !own.includes(q))], sel = WEAPONS.find(q => q.id === H.wsel) && own.some(q => q.id === H.wsel) ? WEAPONS.find(q => q.id === H.wsel) : S.wep(), q = T.wst(S, sel.id), n = 5, cw = (w - (n - 1) * 7) / n, ch = 78;
    card(c, x, y, w, 148); c.fillStyle = '#fff1c2'; rr(c, x + 9, y + 9, 100, 130, 18); c.fill(); H.I(c, sel.icon, x + 59, y + 70, 88); H.T(c, T.RN[q.r], x + 122, y + 26, 21, T.RC[q.r], 'left', 900); H.font(c, 21, 900); H.T(c, sel.name, x + 128 + c.measureText(T.RN[q.r]).width, y + 26, 21, INK, 'left', 900); H.fit(c, sel.best, x + 122, y + 50, 14, GR, 'left', 700, w - 134); bar(c, x + 122, y + 64, w - 136, 10, q.f, T.RC[q.r]); H.T(c, wleft(q), x + 122, y + 85, 13, GR, 'left', 800); const on = S.wep().id === sel.id; H.btn(c, x + 122, y + 98, (w - 142) / 2, 38, on ? '大招、造型' : '拿這把', true, () => { if (on) { H.wsel = sel.id; to(H, 'wep/arm'); H.act('tap'); } else { S.setWep(sel.id); H.act('claim'); } }, { size: on ? 15 : 16, id: 'twear', ...(on ? { col: PALE, sh: '#cfc3ea', tc: INK } : {}) }); H.btn(c, x + 128 + (w - 142) / 2, y + 98, (w - 142) / 2, 38, '洗潛能', !!q.o, () => { if (q.o) CHEST.show(H, 'chest', q.o); }, { size: 15, id: 'tlook', col: PALE, sh: '#cfc3ea', tc: INK }); y += 156; if (typeof ABL !== 'undefined' && ABL.card) y = ABL.card(H, c, x, y, w, S, sel.id);
    const low = H.h < 560 || typeof ABL !== 'undefined' && ABL.has(sel.id) && H.h - 66 < 522 + Math.ceil(L.length / n) * 85, feed = () => { const f = food(S); if (f >= 0) { const pr = H.press === 'tfeed' ? 2 : 0; c.fillStyle = '#d9702a'; rr(c, x, y + 3, w, 54, 18); c.fill(); c.fillStyle = '#ff9a3d'; rr(c, x, y + pr, w, 54, 18); c.fill(); H.I(c, 'food', x + w / 2 - 84, y + 27 + pr, 44); H.T(c, '全部餵完', x + w / 2 - 54, y + 19 + pr, 20, '#fff', 'left', 900); H.T(c, '還有 ' + fmt(f) + ' 條，中間不停', x + w / 2 - 54, y + 40 + pr, 13.5, '#fff', 'left', 800); H.hit(x, y, w, 58, () => { if (f > 0 && CHEST.feedAll) CHEST.feedAll(H); else CHEST.show(H, 'chest'); }, { id: 'tfeed' }); y += 64; } }; if (low) feed(); /* 橫放的時候最重要的鈕先出來 */
    y = head(H, c, x, y, w, '你的武器', '拿到新的才會多出來'); L.forEach((d, i) => { const X = x + i % n * (cw + 7), Y = y + Math.floor(i / n) * (ch + 7), has = own.includes(d), k = T.wst(S, d.id), s2 = d === sel; c.fillStyle = has ? '#fff' : '#f1ecfa'; rr(c, X, Y, cw, ch, 14); c.fill(); if (has) { c.strokeStyle = s2 ? SUN : T.RC[k.r]; c.lineWidth = s2 ? 4 : 2.5; rr(c, X + 1, Y + 1, cw - 2, ch - 2, 13); c.stroke(); H.I(c, d.icon, X + cw / 2, Y + 29, 42); H.fit(c, d.name, X + cw / 2, Y + 56, 13, INK, 'center', 900, cw - 8); bar(c, X + 9, Y + 66, cw - 18, 6, k.f, T.RC[k.r]); H.hit(X, Y, cw, ch, () => { H.wsel = d.id; H.act('tap'); }, { id: 'tw' + d.id }); } else { H.shade(c, d.id, X + cw / 2, Y + 29, 42); H.fit(c, d.name, X + cw / 2, Y + 56, 13, GR2, 'center', 900, cw - 8); } }); y += Math.ceil(L.length / n) * (ch + 7) + 6;
    if (!low) feed(); return y;
  } });

  /* 大招、造型：只講手上選的這一把。沒拿到的、放第幾格、2 階 4 階選，都不用管 */
  if (P['wep/arm']) P['wep/arm'].draw = (H, c, x, y, w, S) => {
    const own = S.weps(); if (!own.some(q => q.id === H.wsel)) H.wsel = S.wep().id; const W = own.find(q => q.id === H.wsel) || S.wep(), id = W.id, q = T.wst(S, id), t = S.wtier(id), looks = typeof WLK !== 'undefined' ? WLK.of(id) : [], got = looks.some(k => WLK.has(S, k.id));
    card(c, x, y, w, 142); c.fillStyle = '#efe7fb'; rr(c, x + 9, y + 9, 124, 124, 16); c.fill(); H.turn(c, id, x + 71, y + 71, 108); const X = x + 146, tw = w - 158;
    H.T(c, T.RN[q.r], X, y + 25, 20, T.RC[q.r], 'left', 900); H.font(c, 20, 900); H.fit(c, W.name, X + 6 + c.measureText(T.RN[q.r]).width, y + 25, 20, INK, 'left', 900, tw - 50);
    for (let i = 1; i <= 5; i++) { const k = TCOL[id][i]; c.fillStyle = i <= t ? `rgb(${k.map(v => Math.round(v * 255)).join()})` : '#e4dcf4'; c.strokeStyle = i <= t ? INK : '#cfc3ea'; c.lineWidth = 2; c.beginPath(); c.arc(X + 9 + (i - 1) * 22, y + 51, 8, 0, 7); c.fill(); c.stroke(); } H.T(c, t + ' 階', X + 118, y + 52, 14, GR, 'left', 900);
    H.fit(c, t >= 5 ? '樣子到頂了' : '下一階：' + TIERS[id][t + 1], X, y + 77, 14, INK, 'left', 800, tw);
    if (got) H.btn(c, X, y + 93, tw, 38, '換造型', true, () => WLK.tap(H, id), { size: 16, id: 'talook', col: PALE, sh: '#cfc3ea', tc: INK }); else H.fit(c, t >= 5 ? '多餵會多星星' : '餵鯛魚燒就會變', X, y + 108, 14, GR, 'left', 700, tw); y += 150;
    const D = typeof ARM !== 'undefined' && ARM.ultOf && !(typeof ABL !== 'undefined' && ABL.has(id)) ? ARM.ultOf(id) : null, on = D && ARM.ultOn(S, id), L = [[W.rage, W.best, true, !on, 0]]; if (D) L.push([D.name, D.say, t >= 3, !!on, 1]);
    y = head(H, c, x, y, w, '大招', '出手 ' + S.wneed2(W) + ' 下放一次'); for (const [n, d, open, sel, v] of L) { card(c, x, y, w, 66, sel ? '#ffe9de' : open ? '#fff' : '#f1ecfa'); if (sel) { c.strokeStyle = CORAL; c.lineWidth = 3; rr(c, x + 1.5, y + 1.5, w - 3, 63, 15); c.stroke(); } H.I(c, v ? 'star' : 'fire', x + 33, y + 33, 36); H.T(c, n, x + 62, y + 22, 18, open ? INK : GR, 'left', 900); H.fit(c, open ? d : '練到 3 階就能換這招', x + 62, y + 45, 14, GR, 'left', 700, w - 74); if (sel && L.length > 1) H.T(c, '用這招', x + w - 14, y + 22, 14, '#c4442e', 'right', 900); else if (!open) H.lock(c, x + w - 22, y + 24); H.hit(x, y, w, 66, () => { if (sel) return; if (open && ARM.ultSet(S, id, v)) H.act('tap'); else { H.act('no'); H.toast(open ? '大招放完再換' : '練到 3 階就能換這招', W.icon); } }, { id: 'tau' + v }); y += 74; }
    return y;
  };

  /* 村莊：地圖、下一步、蓋好的、搬營地 */
  ROOT('camp', { name: '村莊', icon: 'market', dot: S => S.boneGain() > 0 && !S.s.seen.mnmv, draw(H, c, x, y, w, S) {
    const s = S.s, mh = 236; H.drawMap(c, x, y, w, mh); y += mh + 8; const q = NAV.upNext(S), pl = (a, b, i, f, go2, hot) => { card(c, x, y, w, 60, hot ? '#fff1c2' : '#fff'); H.I(c, i, x + 33, y + 30, 40); H.T(c, a, x + 64, y + 19, 16, INK, 'left', 900); H.fit(c, b, x + 64, y + 39, 13.5, OKC, 'left', 800, w - 80); if (f !== undefined) bar(c, x + 64, y + 50, w - 80, 5, f); if (go2) H.hit(x, y, w, 60, go2, { id: 'tp' + i }); y += 68; };
    if (q) pl('下一步：' + q.name, q.t, q.icon, q.f !== undefined ? q.f : q.n ? q.a / q.n : 0);
    { const n = T.jobN(s), m = TRIM_JOBS.length; card(c, x, y, w, 66, n === m ? '#e2fbf3' : '#fff'); H.T(c, n === m ? '這座村莊自己會跑了' : '村莊接手的事', x + 14, y + 17, 15, INK, 'left', 900); H.T(c, n + '/' + m, x + w - 14, y + 17, 15, OKC, 'right', 900); const cw = (w - 16) / m; TRIM_JOBS.forEach((k, i) => { const X = x + 8 + cw * (i + .5), ok = T.jobHas(s, k[0]), p = PADS.find(e => e.id === k[0]); c.globalAlpha = ok ? 1 : .28; H.I(c, p ? p.icon : 'clerk', X, y + 37, 26); c.globalAlpha = 1; H.fit(c, k[1], X, y + 57, 12.5, ok ? INK : GR2, 'center', 800, cw - 2); }); y += 74; }
    const F = typeof FACS !== 'undefined' ? FACS : [], done = F.filter(d => s.pads['f_' + d.id]), base = PADS.filter(p => ['store', 'furnace', 'table', 'tower', 'cata', 'pot', 'gong'].includes(p.id) && s.pads[p.id]).concat([]), items = [...base.map(p => [p.name.replace(/冰磚|弩手/, ''), p.icon]), ...SHOPS.filter((d, i) => s.shop[i].o).map(d => [d.name, d.icon]), ...done.map(d => [d.name, d.icon])], next = F.filter(d => !done.includes(d)), n = 6, cw = (w - (n - 1) * 6) / n; y = head(H, c, x, y, w, '蓋好的', next.length ? '每搬一座，多一種新的' : ''); const show = items.slice(0, 11); show.push(null); show.forEach((d, i) => { const X = x + i % n * (cw + 6), Y = y + Math.floor(i / n) * 66; c.fillStyle = d ? '#fff' : '#f1ecfa'; rr(c, X, Y, cw, 60, 13); c.fill(); if (d) { H.I(c, d[1], X + cw / 2, Y + 24, 34); H.fit(c, d[0], X + cw / 2, Y + 49, 12.5, INK, 'center', 800, cw - 4); } else { H.lock(c, X + cw / 2, Y + 26); H.fit(c, '下一座', X + cw / 2, Y + 49, 12.5, GR2, 'center', 800, cw - 4); } }); y += Math.ceil(show.length / n) * 66 + 2;
    if (typeof AUR !== 'undefined' && AUR.open(S)) { const q = AUR.of(S), can = q.u.length < AUR.A.length && q.n >= AUR.ac(S); card(c, x, y, w, 58, can ? '#e2fbf3' : '#fff'); H.I(c, 'aur', x + 34, y + 29, 38); H.T(c, '極光能力', x + 66, y + 19, 17, INK, 'left', 900); H.fit(c, '手上 ' + q.n + ' 顆極光石' + (can ? '，可以學新的' : ''), x + 66, y + 40, 13.5, can ? OKC : GR, 'left', 800, w - 100); H.T(c, '›', x + w - 18, y + 28, 24, GR2, 'center', 900); H.hit(x, y, w, 58, () => { to(H, 'camp/aur'); H.act('tap'); }, { id: 'taur' }); y += 66; }
    const g = S.boneGain(), N = S.migNeed(), dn = N.filter(k => k[1] >= k[2]).length, pr = H.press === 'tmove' ? 2 : 0; c.fillStyle = g ? '#d99a0c' : '#d8d0ea'; rr(c, x, y + 3, w, 58, 18); c.fill(); c.fillStyle = g ? SUN : '#ece6f7'; rr(c, x, y + pr, w, 58, 18); c.fill(); H.I(c, 'camp', x + 38, y + 29 + pr, 42); H.T(c, g ? '可以搬營地了' : '搬營地', x + 70, y + 20 + pr, 19, INK, 'left', 900); H.fit(c, g ? '去新的地方，拿永久變強' : '完成 ' + dn + '/' + N.length + '，搬了會永久變強', x + 70, y + 42 + pr, 13.5, GR, 'left', 800, w - 90); H.hit(x, y, w, 62, () => { to(H, 'camp/move'); H.act('tap'); }, { id: 'tmove' }); return y + 68;
  } });

  /* 收集、設定：一列一樣，點進去才細看 */
  const rows = (H, c, x, y, w, L) => { for (const o of L) { card(c, x, y, w, 62); c.fillStyle = PALE; rr(c, x + 8, y + 8, 46, 46, 13); c.fill(); H.I(c, o.i, x + 31, y + 31, 36); H.T(c, o.t, x + 66, y + (o.d ? 22 : 32), 17, INK, 'left', 900); if (o.d) H.fit(c, o.d, x + 66, y + 43, 13.5, GR, 'left', 700, w - 150); if (o.v) H.T(c, o.v, x + w - 30, y + 32, 16, OKC, 'right', 900); c.strokeStyle = GR2; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + w - 19, y + 25); c.lineTo(x + w - 13, y + 31); c.lineTo(x + w - 19, y + 37); c.stroke(); H.hit(x, y, w, 62, () => { const p = P[o.p]; if (o.fn) return o.fn(); if (p) { to(H, o.p); H.act('tap'); } }, { id: 'tr' + o.t }); y += 70; } return y; };
  const ok = (S, k) => P[k] && NAV.shown(P[k], S);
  ROOT('book', { name: '收集', icon: 'crown', draw(H, c, x, y, w, S) { const s = S.s; return rows(H, c, x, y, w, [['me/fit', '造型', 'fit', '每套都有加成', s.fit && s.fit.o ? s.fit.o.length + '/' + (typeof OUTFIT !== 'undefined' ? OUTFIT.LIST.length : '') : ''], ['book/boss', '獸王', 'claws', '打過哪些、怕什麼屬性', ''], ['book/fish', '魚', 'fish', '釣到哪幾種', S.fishN ? S.fishN() + '' : ''], ['book/camps', '營地', 'camp', '住過的地方', ''], ['book/odd', '怪事', 'star', '沒有獎勵，但很光榮', '']].filter(q => ok(S, q[0])).map(q => ({ p: q[0], t: q[1], i: q[2], d: q[3], v: q[4] }))); } });
  ROOT('me', { name: '設定', icon: 'mngear', draw(H, c, x, y, w, S) { return rows(H, c, x, y, w, [{ t: '聲音、畫面、存檔', i: 'mngear', d: typeof ART !== 'undefined' && ART.loadFx ? '音量、3D 特效、省電、救援碼' : '音量、省電、救援碼', fn: () => { H.modal = { k: 'set' }; H.act('open'); } }, { t: '詳細數值', i: 'mnnum', d: '每個數字從哪裡來', p: 'me/num' }, { t: '最近的通知', i: 'shout', d: '剛剛跳出來的字', p: 'me/log' }, ...(ok(S, 'up/butl') ? [{ t: '管家', i: 'butler', d: '自動幫你按升級', p: 'up/butl' }] : []), { t: '關於這個遊戲', i: 'star', fn: () => H.act('about') }]); } });
  NAV.home0 = 'camp'; NAV.re = at => /^up\/(rec|pain|fast|rich|well|best)$/.test(at) ? 'up/root' : at;
  { const o = Hud.prototype.open; Hud.prototype.open = function (tab) { return o.call(this, tab === 9 ? 'wep/root' : tab === undefined ? 'up/root' : tab); }; }
  /* 標題右邊：一次升幾級 */
  T.headBtn = (H, c, x, y) => { const m = H.mult, W = H.w < 380 ? 88 : 104; H.btn(c, x - W, y - 17, W, 34, m === 0 ? '一次升滿' : '一次 ' + m + ' 級', true, () => { H.mult = m === 1 ? 10 : m === 10 ? 0 : 1; H.act('tap'); }, { col: '#ece4fa', sh: '#cfc3ea', tc: INK, size: 14.5, id: 'tmul' }); };
}

/* 獸骨不用管了，升階就不再抽「獸骨掉落機率」。已經挑過的照樣有效 */
if (typeof BOONS !== 'undefined' && typeof Sim !== 'undefined') { const b = BOONS.find(q => q.id === 'bone'); if (b) b.req = () => false; const o = Sim.prototype.load; Sim.prototype.load = function (...a) { const r = o.apply(this, a); if (this.s.offer && this.s.offer.includes('bone')) this.s.offer = null; return r; }; }

/* ================= 舊玩家第一次打開：一個視窗講完變了什麼 ================= */
if (typeof CALM !== 'undefined' && CALM.news && typeof Sim !== 'undefined') {
  const L0 = Sim.prototype.load; Sim.prototype.load = function (s, ...a) { const r = L0.call(this, s, ...a), q = this.s; if (q.seen && q.seen.tm === undefined) q.seen.tm = q.kills > 0 || q.camp > 0 ? 0 : 1; return r; };
  const n0 = CALM.news; CALM.news = (S, H) => { /* 視窗按掉了才算看過；開著就關掉遊戲，下次會再講一次，管家也還在等 */ if (H && H.tmO && !(H.modal && H.modal.k === 'hello')) { if (H.tmO === S.s) S.s.seen.tm = 1; H.tmO = null; } const L = n0(S, H).filter(q => q[1] !== '選單整理好了'); if (S.s.seen.tm === 0) L.unshift(...TRIM.told(S), ['up', '升級併成四張卡', '等級都在，按一次全部一起升'], ['food', '武器只吃鯛魚燒', '碎晶、屬性石、多的武器都換好了'], ['mnmenu', '選單剩五頁', '東西都在，蓋好的也都在'], ['mnnum', '傷害的數字變小了', '巨獸的血也一起變少，打一隻跟以前一樣久'], ['coin', '收入變慢了', '升級和建築都在']); return L; };
}

/* ================= 玩的時候：三種素材、一個選單、兩顆按鈕 ================= */
if (typeof SLIM !== 'undefined') {
  const BG = 'rgba(53,47,99,.8)';
  TRIM.status = (H, c, w) => {
    const S = H.sim, s = S.s, F = SLIM.frame(H, w), ft = NAV.fight(H), z = 48, X = F.x1 - z, Y = F.y - 1, mp = typeof MM !== 'undefined' && !ft && !(S.D && S.D.on) ? 81 : 0, L = [['meat', H.shown, H.meatPop || 0]]; if (s.pads.forest) L.push(['log', H.shownW || S.has('wood'), H.woodPop || 0]); if (s.pads.market || s.pads.street) L.push(['coin', H.shownC, S.p.cb || 0]); H.late = null;
    const room = (F.L ? (w - SLIM.bar(H, w)) / 2 - F.x0 - 6 : X - mp - F.x0 - 8), mx = F.L ? room : (room - (L.length - 1) * 5) / L.length, sz = mx < 88 ? 15.5 : 17; let x = F.x0, y = F.y; const tight = !F.L && mx < 82, sh = t => { const m = /^([\d.]+)(\D+)$/.exec(t); if (!m) return t; const v = +m[1]; return (v < 10 ? Math.floor(v * 10 + 1e-9) / 10 : Math.floor(v)) + m[2]; }; for (const [i, v, k] of L) { let t = fmt(Math.floor(v)); if (tight) { /* 小手機：圖小一點、寬度固定，字不縮到 12.5 以下，放不下就少寫一位 */ let q = 15; const wd = () => { H.font(c, q, 900); return c.measureText(t).width; }; while (q > 13 && wd() > mx - 28) q -= .5; if (wd() > mx - 28) t = sh(t); while (q > 12.5 && wd() > mx - 28) q -= .5; H.pill(c, x, y, mx, 30, BG); H.I(c, i, x + 13, y + 15, 19 * (1 + k * .18)); H.T(c, t, x + 24, y + 16, q, '#fff', 'left', 900); x += mx + 5; continue; } H.font(c, sz, 900); const W = Math.min(mx, c.measureText(t).width + 36); if (F.L && x > F.x0 && x + W - F.x0 > room) { x = F.x0; y += 36; } H.pill(c, x, y, W, 30, BG); H.I(c, i, x + 16, y + 15, 25 * (1 + k * .18)); H.fit(c, t, x + 30, y + 16, sz, '#fff', 'left', 900, W - 37); x += W + 5; }
    const q = !ft && SLIM.note(H); if (q) { H.font(c, 14, 900); const W = c.measureText(q[0]).width + 24, y2 = F.y + 35; c.fillStyle = q[2] ? SUN : PAPER; c.strokeStyle = INK; c.lineWidth = 2; rr(c, F.x0, y2, W, 25, 12.5); c.fill(); c.stroke(); H.T(c, q[0], F.x0 + W / 2, y2 + 13.5, 14, INK, 'center', 900); H.hit(F.x0 - 4, y2 - 3, W + 8, 40, () => H.act(q[1]), { id: 'cl' }); }
    const pr = H.press === 'menu' ? 2 : 0; c.globalAlpha = ft ? .6 : 1; c.fillStyle = 'rgba(53,47,99,.35)'; rr(c, X, Y + 3, z, z, 16); c.fill(); c.fillStyle = '#ffe3a3'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, X, Y + pr, z, z, 16); c.fill(); c.stroke(); H.I(c, 'mnmenu', X + z / 2, Y + z / 2 + pr, 30); c.globalAlpha = 1; if (!ft && S.boneGain() > 0 && !s.seen.mnmv) { c.fillStyle = CORAL; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X + z - 5, Y + 5, 7, 0, 7); c.fill(); c.stroke(); } H.hit(X - 4, Y - 5, z + 12, z + 10, () => NAV.go(H, 'camp'), { id: 'menu' });
  };
  /* 下一步：一行字，永遠只有一件事 */
TRIM.next = H => { const S = H.sim, s = S.s, g = S.goal(); if (!s.pads.stall) return g && g.txt ? [g.txt, g.k === 'pad' ? 'up' : 'meat'] : null; if (S.boneGain() > 0) return ['可以搬營地了，去看看新的地方', 'camp', () => NAV.go(H, 'camp')];
    if (g && g.txt && /^(w|m|store)$/.test(g.k)) return [g.txt, g.k === 'store' ? 'store' : 'anvil', 0]; const T = TRIM, L = S.padList(), CN = { meat: '肉', wood: '木材', coin: '銀魚幣' }, at = d => () => { S.guide = { id: d.id, t: S.time + 40 }; H.act('tap'); }, left = d => { const n = d.cost - (s.paid[d.id] || 0) - S.has(d.cur || 'meat'); return n > 0 ? '，還差 ' + fmt(Math.ceil(n)) + ' ' + CN[d.cur || 'meat'] : '，錢夠了'; };
    const j = L.find(d => T.jobOf(d)); if (j) return [j.name + left(j), j.icon, at(j)]; if (L[0]) return [(/^[雇請開打]/.test(L[0].name) ? '' : '蓋') + L[0].name + left(L[0]), L[0].icon, at(L[0])];
    const n = T.jobNext(s); if (n && !T.jobOpen(s, n[0])) { const k = 5 - s.stage % 5; return [(k > 1 ? '再 ' + k + ' 隻到獸王' : '打倒獸王') + '，村莊就能接手' + n[1], 'crown', () => NAV.go(H, 'camp')]; }
    const q = NAV.upNext(S); if (!q) return null; const m = /^(.+?)\s*([\d.萬億]+)\s*(.+?)就開，還差 ([\d.萬億]+)/.exec(q.t); return [m ? '再' + m[1].replace('升級總共', '升').replace('村莊升到', '升村莊').replace(/到$/, '') + ' ' + m[4] + ' ' + m[3] + '就開「' + q.name + '」' : q.name + '：' + q.t, q.icon, () => NAV.go(H, 'camp')]; };
  /* 請到人的那一刻：說清楚以後哪件事不用自己做了 */
  { const o = Hud.prototype.update; Hud.prototype.update = function (dt) { o.call(this, dt); const S = this.sim, T = TRIM; if (!S || !S.s.pads.stall) { this.jbN = undefined; return; } const d = TRIM_JOBS.filter(q => T.jobHas(S.s, q[0])), n = d.length; if (this.jbN !== undefined && n === this.jbN + 1) { const q = d.find(k => !this.jbL.includes(k[0])), p = PADS.find(k => k.id === q[0]); this.toasts = this.toasts.filter(k => k.icon !== (p ? p.icon : 'clerk')); this.title = { a: q[1] + '交給村莊了', b: n < TRIM_JOBS.length ? '以後不用自己做，村莊接手 ' + n + '/' + TRIM_JOBS.length + ' 件事' : '這座村莊自己會跑了', i: p ? p.icon : 'clerk', col: SUN, t: 0 }; this.act('claim'); } this.jbN = n; this.jbL = d.map(k => k[0]); }; }
}

/* ================= 舊玩家第一次打開：管家先等視窗看完；花了多少、獸骨換了幾級，都用真的數字講 ================= */
if (typeof TRIM !== 'undefined' && typeof Sim !== 'undefined') {
  const T = TRIM, P = Sim.prototype, ups = s => Object.values(s.up || {}).reduce((a, b) => a + (+b || 0), 0), pads = s => Object.keys(s.pads || {}).filter(k => s.pads[k]).length;
  /* 換之前的永久加成記在存檔裡，視窗還沒看就關掉遊戲，下次講的數字一樣對 */
  { const o = P.load; P.load = function (...a) { const r = o.apply(this, a), s = this.s, n = s.seen; this.bWait = false; this.tmA = n && n.tm === 0 ? { c: 0, m: 0, p: 0, u: 0 } : null; if (n && n.tm === 0 && n.tmb === undefined) n.tmb = T.pn(s); return r; }; }
  { const g = Object.getOwnPropertyDescriptor(P, 'butlerOn').get; Object.defineProperty(P, 'butlerOn', { configurable: true, get() { return !this.bWait && g.call(this); } }); T.hasB = S => g.call(S); }
  { const o = P.stepButler; P.stepButler = function (dt) { const A = this.tmA; if (!A || !this.butlerOn) return o.call(this, dt); const s = this.s, p = pads(s), u = ups(s); A.on = 1; o.call(this, dt); A.on = 0; const dp = pads(s) - p, du = ups(s) - u; A.p += dp; A.u += du; if (dp || du) A.q = 0; else A.q = (A.q || 0) + dt; A.t = (A.t || 0) + dt; }; }
  { const o = P.spend; P.spend = function (c, n, ...a) { const A = this.tmA; if (A && A.on && n > 0) { if (c === 'coin') A.c += n; else if (c === 'meat') A.m += n; } return o.call(this, c, n, ...a); }; }
  T.did = A => [A.p ? '蓋好 ' + A.p + ' 棟' : '', A.u ? '升了 ' + fmt(A.u) + ' 級' : ''].filter(Boolean).join('、');
  /* 總共花了多少，一則講完：蓋好了哪一棟的那幾則就收掉，這一則留久一點 */
  T.bill = (H, A) => { const t = '管家花 ' + fmt(A.c) + ' 銀魚幣，' + T.did(A).replace('蓋好', '蓋').replace('升了', '升'); H.toast(t, 'butler'); const q = H.toasts.find(k => k.s === t) || { s: t, icon: 'butler', col: INK, t: 0 }; q.t = -3; H.toasts = [q, ...H.toasts.filter(k => k !== q && !/蓋好了，走過去看看$/.test(k.s))]; };
  T.told = S => {
    T.bones(S); /* 先換完，視窗說的才是換完的級數 */ const s = S.s, A = S.tmA, L = [], n = T.pn(s); if (A && (A.p || A.u)) L.push(['butler', '管家花了 ' + fmt(A.c) + ' 銀魚幣', T.did(A)]); else if (T.hasB(S)) L.push(['butler', '管家等你看完再買', '你的 ' + fmt(s.coin) + ' 銀魚幣還沒動']);
    if (s.seen.tmb !== undefined && n > s.seen.tmb) L.push(['bone', '獸骨換成永久加成', s.seen.tmb + ' → ' + n + ' 級，以後撿到自動換']); return L;
  };
  if (typeof Game !== 'undefined') {
    const o = Game.prototype.step; Game.prototype.step = function (...a) {
      const S = this.sim, H = this.hud; if (S && H && S.tmA) {
        const A = S.tmA, n = S.s.seen, open = H.modal && H.modal.k === 'hello'; if (open) A.saw = 1; A.w = (A.w || 0) + (H.modal ? 0 : +a[0] || 0); S.bWait = open || !A.saw && n.tm === 0 && A.w < 90; // 一直沒機會講（打王打很久）就不再等
        if (A.saw && !open) { if (!A.z) { A.z = 1; n.tm = 1; A.t = A.q = A.c = A.m = A.p = A.u = 0; delete n.tmb; } else if (A.t > 1.5 && (A.q > 2 || A.t > 12)) { if (A.p || A.u) T.bill(H, A); S.tmA = null; } else if (!T.hasB(S)) S.tmA = null; }
      } const r = o.apply(this, a); if (H && H.modal && H.modal.k === 'hello' && this.sim) { if (this.sim.tmA) this.sim.tmA.saw = 1; } return r;
    };
    /* 新營地的名牌會蓋住通知：這一則等名牌和視窗收掉才開始算時間 */
    { const u = Hud.prototype.update; Hud.prototype.update = function (dt) { u.call(this, dt); if (this.title || this.modal || this.panel || this.pcB) { for (const q of this.toasts) if (q.hold) q.t = -3; } else { const q = this.toasts[0]; if (q && q.hold && this.toasts.length > 1) q.t -= dt * .4; /* 後面有人排隊也照原本的速度 */ } }; }
    const e = Game.prototype.on; Game.prototype.on = function (k, d, ...a) { if (k === 'tmBones' && this.hud) { const H = this.hud, t = '獸骨換成永久加成，' + d.a + ' → ' + d.b + ' 級'; H.toast(t, 'bone'); const q = H.toasts.find(k => k.s === t); if (q) { q.t = -3; q.hold = 1; H.toasts = [q, ...H.toasts.filter(k => k !== q)]; } return; } return e.call(this, k, d, ...a); };
  }
}
