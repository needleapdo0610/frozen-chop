/* 砍到天荒地凍 — 新玩家的開局：小營地（simple.js）
   只給全新的進度用：一小塊圍起來的地，旁邊就是樹，門外就是巨獸。
   規則一句話：木頭把圍牆往外推，肉請幫手、蓋東西。前面十分鐘只有地上的數字，沒有視窗。
   玩過的人（有打倒過巨獸、蓋過東西）照舊在原本的地圖，什麼都不變。
   放在所有零件後面、main.js 前面。拿掉這個檔案：小營地的玩家會回到原本的第一張地圖，進度都在。說明見 README.md。 */
'use strict';
const NEST = (() => {
  const L = {gap:0.35,cells:{field:{s:"rect",x:-2,z:-15.5,w:27,h:27,r:9,y:0},camp:{s:"rect",x:13.25,z:10,w:39.5,h:24,r:2.2,y:0},forest:{s:"rect",x:-21,z:13.5,w:29,h:29,r:7,y:0},market:{s:"rect",x:50.5,z:13,w:27,h:27,r:5,y:0},street:{s:"rect",x:21.5,z:36.6,w:47,h:20,r:5,y:0},field2:{s:"oval",x:43,z:-17.5,w:31,h:28,need:"forest",y:0},field3:{s:"oval",x:-21,z:44.5,w:31,h:28,need:"market",y:0},yard:{s:"oval",x:19,z:-9.6,w:12.6,h:12.6,y:0}},links:[{a:"camp",b:"field",p:[[-2,-0.6],[-2,-4]],w:6,k:"gate"},{a:"camp",b:"forest",p:[[-5,2.6],[-8.5,2.6]],w:6,k:"path",need:"forest"},{a:"camp",b:"market",p:[[31.4,12],[38.6,12]],w:5,k:"path",need:"market"},{a:"camp",b:"street",p:[[11,20.4],[11,28.2]],w:5.4,k:"path",need:"street"},{a:"camp",b:"field2",p:[[30,0],[36,-7]],w:5,k:"path",need:"forest"},{a:"camp",b:"field3",p:[[-3.6,19.8],[-11.5,33.5]],w:5,k:"path",need:"market"},{a:"camp",b:"yard",p:[[19,-0.6],[19,-4.6]],w:3.4,k:"path"}],roads:[],gates:[{id:"pass",cell:"field",name:"北風山口",theme:"pass"},{id:"cave",cell:"field2",name:"獸穴洞口",theme:"cave"},{id:"lake",cell:"field3",name:"冰鏡湖",theme:"lake"}],fit:[0],zones:[{k:"ice",s:"oval",x:-21,z:44.5,w:31,h:28}],id:"dawn",theme:"dawn",at:{beast:[-2,-12.2],store:[7,5.5],storeIn:[5,4.9],table:[2.4,0.3],tblIn:[2.4,1.9],recruit:[2.4,-2.9],furnace:[13,0.5],furIn:[14.4,2.5],furOut:[11.1,1.7],fuelIn:[15,1.1],fuel:[15.3,-0.6],anvil:[8.7,0.5],anvIn:[7.4,1.5],rack:[5.6,-0.8],vein:[12.6,6],fire:[-4.7,6.2],dummy:[19,-9.6],gong:[1.4,10.4],tower:[-0.15,5.4],stall:[-3.6,11.4],stallIn:[-1.8,11.7],totem:[1.6,18],gun:[19.45,4.9],butler:[-3.8,16.6],cata:[-10.1,-5.85],shed:[-10.7,7.65],shedIn:[-9.9,9.55],grill:[41,16.8],grillIn:[39.4,18.6],grillOut:[42.7,18],counter:[47.6,17.6],cntIn:[46.2,17.4],cash:[46,20],queue:[49.4,17.6],menuB:[47.9,24],pond:[40.75,6.25],wheel:[52.7,18.45],wheelIn:[52.7,20.95],bank:[6.75,30.1],light:[39.85,31.95]},pads:{forest:[-4.4,1.6],market:[30.2,11.85],street:[11.25,19.25],store:[4.2,4.4],table:[2.2,2.5],furnace:[9.9,3],miner:[9.9,3],stoker:[15.2,4.6],anvil:[9.9,3],smith:[9.9,3],courier:[5.2,2.4],pot:[-4.7,8.8],gong:[1.4,11.1],hauler:[4.2,4.4],tower:[-0.15,7.8],stall:[-2.2,11.5],totem:[1.6,19.8],gun:[18.05,3.3],butler:[-2.9,16.5],cata:[-9.1,-7.65],jack:[-4.4,1.6],runner:[41,21.1],waiter:[46,22.4],menu:[46,22.4],pond:[40.85,5.95],fisher:[40.55,3.45],wheel:[52.7,20.85],cashier:[6.75,31.45],porter:[15.5,29.45]},shops:[[10.05,37.85,[10.05,47.65],[12.15,48.65]],[17.45,37.75,[17.45,47.55],[19.55,48.55]],[2.65,38.45,[2.65,48.25],[4.75,49.25]],[24.85,38.35,[24.85,48.15],[26.95,49.15]],[32.25,38.7,[32.25,48.5],[34.35,49.5]],[39.65,38.35,[39.65,48.15],[41.75,49.15]]],trees:[[-7.93,4.61],[-10.24,3.1],[-8.53,6.22],[-10.38,0.11],[-11.53,1.6],[-11.51,4.57],[-8,7.6],[-12.11,2.96],[-12.38,-0.15],[-13.07,1.7],[-13.25,4.3],[-13.61,3.16],[-13.96,0.15],[-14.49,1.68],[-13.17,7.5],[-7.83,10.64],[-15.78,3.27],[-11.53,10.35],[-15.59,-0.13],[-13.71,9.22],[-8.7,12.05],[-10.33,11.87],[-12.78,10.74],[-14.47,10.69],[-7.92,13.6],[-12.33,12.27],[-9.52,13.76],[-14.04,11.92],[-11.22,13.74],[-18.1,7.32],[-18.99,5.91],[-16.68,10.51],[-8.61,15.02],[-15.51,11.91],[-13.2,13.61],[-10.4,14.92],[-12.36,15.06],[-14.78,13.77],[-19.74,7.56],[-19.1,9.15],[-18.34,10.78],[-8.05,16.55],[-20.58,6.05],[-17.28,12.17],[-20.8,-0.21],[-13.65,15.08],[-9.36,16.73],[-16.34,13.52],[-11.33,16.53],[-21.6,4.41],[-15.5,14.89],[-18.96,11.92],[-19.78,10.76],[-21.46,7.33],[-12.86,16.8],[-20.92,9.11],[-22.42,0.16],[-18.16,13.63],[-8.74,18.22],[-10.3,18.18],[-22.65,6.12],[-14.59,16.79],[-17.36,15.11],[-23.13,4.53],[-12.34,17.98],[-23.49,1.66],[-22.25,9.16],[-16.2,16.52],[-21.61,10.68],[-7.74,19.46],[-19.82,13.66],[-20.85,12.34],[-13.84,18.12],[-9.61,19.6],[-24.25,3.05],[-23.56,7.71],[-15.34,17.96],[-24.18,6.06],[-24.36,-0.06],[-19.24,15.28],[-18.09,16.41],[-11.29,19.88],[-24.82,1.41],[-13.08,19.49],[-24.88,4.47],[-22.47,12.07],[-23.38,10.8],[-17.09,17.95],[-24.25,8.92],[-21.67,13.86],[-8.89,21.04],[-25.74,2.83],[-14.89,19.62],[-25.07,7.69],[-20.95,15.32],[-10.22,21.22],[-19.77,16.54],[-26.04,0.11],[-25.92,5.96],[-12.09,21.32],[-23.98,12],[-16.48,19.59],[-23.24,13.51],[-24.81,10.79],[-26.65,1.67],[-26.66,4.43],[-25.72,9.08],[-19.15,18.31],[-22.59,15.02],[-17.93,19.44],[-7.9,22.67],[-14.08,21.41],[-9.55,22.59],[-21.38,16.74],[-15.7,20.95],[-26.8,7.57],[-11.44,22.83],[-27.63,-0.11],[-27.62,6.12],[-20.87,18.36],[-26.52,10.61],[-24.96,13.74],[-25.97,12.03],[-13.16,22.87],[-17.41,21.09],[-24.27,15.34],[-8.82,23.99],[-19.81,19.85],[-14.73,22.74],[-23.57,16.45],[-27.58,9.19],[-10.32,24.05],[-28.65,4.77],[-18.82,21.1],[-28.38,7.6],[-16.3,22.5],[-22.57,18.1],[-12,24.35],[-25.73,14.92],[-21.6,19.75],[-13.72,24.15],[-29.47,5.94],[-26.8,13.86],[-27.67,12.32],[-7.64,25.51],[-25.28,16.44],[-18.32,22.54],[-28.47,10.74],[-29.17,8.87],[-9.36,25.59],[-24.06,18.41],[-20.67,21.43],[-15.52,24.37],[-23.24,19.6],[-11.19,25.89],[-19.86,22.67],[-30.29,7.78],[-13.07,25.73],[-17.5,24.14],[-28.45,13.43],[-22.36,21.12],[-27.52,15.26],[-30.98,6.05],[-26.95,16.48],[-14.56,25.88],[-25.93,18.26],[-29.57,12.31],[-30.35,10.39],[-31.69,4.58],[-21.69,22.65],[-25.22,19.51],[-19.14,24.41],[-16.61,25.67],[-31.08,9.31],[-23.96,21.38],[-20.54,24.06],[-32.03,7.44],[-28.25,16.78],[-32.57,3.28],[-27.47,17.95],[-30.02,13.79],[-18.31,25.57],[-29.38,15.12],[-30.91,11.92],[-32.65,5.89],[-23.37,22.7],[-26.55,19.75],[-32,10.6],[-19.67,25.8],[-33.45,1.52],[-25.77,21.27],[-32.87,8.87],[-33.62,4.42],[-22.64,24.28],[-25.04,22.57],[-33.53,7.44],[-29.28,18.02],[-31.07,15.29],[-30.26,16.79],[-34.32,2.99],[-21.64,25.8],[-32.11,13.74],[-34.26,6.05],[-32.9,11.96],[-23.99,24.34],[-33.47,10.53],[-28.72,19.79],[-27.51,21.36],[-23.1,25.48],[-26.53,22.68],[-34.45,9.33],[-31.74,16.73],[-30.91,18.38],[-30.17,19.55],[-25.9,24.33],[-29.13,21.05],[-32.97,15.12],[-33.58,13.85],[-34.5,12.1],[-24.96,25.97],[-28.59,22.83],[-27.44,24.32],[-34.28,14.95],[-31.69,19.56],[-33.68,16.73],[-32.8,18.35],[-26.87,25.63],[-30.23,22.69],[-29.36,24.26],[-34.31,17.94],[-28.63,25.83],[-31.05,24.44],[-30.15,25.65],[-33,24.07],[-31.75,25.65],[-34.59,24.38],[-33.56,25.78],[-30,2.15,1],[-22.9,3.35,1]],fac:{board:[12.6,10.4],train:[6.4,11.4],med:[20.4,3.4],snowman:[5.45,-8.4],port:[60.75,13.85],cara:[61.15,6.95],tavern:[43.85,11.7],stage:[25.25,30.15],green:[-18.85,1.7],kennel:[-15.6,6.4],lab:[27,17.6],cart:[[31.25,16.15],[-33.2,21.75],[61.4,21.65],[43.1,31.15]]},lane:{recruit:[2.4,-2.9],custIn:[49.7,28.1],custOut:[65.7,13.1],beastIn:[-2,-41],muster:[-2,-4],hare:[-10.1,-6.3],hareW:8.65,home:[-1.2,3.4]},walk:1.68,rail:[[-33.2,21.75],[-8.5,2.6],[-5,2.6],[31.25,16.15],[31.4,12],[38.6,12],[61.4,21.65],[38.6,12],[31.4,12],[11,20.4],[11,28.2],[43.1,31.15]],cam:{x:[-34.5,62],z:[-29.5,57.5]}};
  Object.defineProperty(LAYOUTS, 'home', { value: L, enumerable: false }); // 不列進「有幾座營地」，搬營地也不會抽到
  const C = L.cells, X0 = -6.5, Z0 = -2, Z1ST = 8;
  /* 圍牆一次一次往外推：[右邊到哪, 下面到哪] */
  const RECT = [[5.5, 8], [10.5, 8], [17, 8], [17, 15], [24, 15], [24, 18.5], [24, 22], [28.5, 22], [33, 22]];
  /* 每次推牆要多少木頭、踏板放哪（一定放在要推的那一邊） */
  const LAND = [
    { cost: 14, at: [3.9, 4.6] }, { cost: 45, at: [9.1, 2] }, { cost: 340, at: [1.4, 6.5] }, { cost: 760, at: [15.4, 10.8] }, { cost: 1900, at: [16.4, 13.4] }, { cost: 900, at: [12.6, 16.9] }, { cost: 2600, at: [22.4, 17.4] }, { cost: 8000, at: [26.9, 14.6] },
  ].map((q, i) => ({ id: 'land' + (i + 1), n: i + 1, name: '擴大營地', desc: '圍牆往外推，地變大', cur: 'wood', icon: 'land', ...q }));
  /* 開局的踏板：照順序一塊一塊出來。give = 一起蓋好的 */
  const BUILD = [
    { id: 'store', name: '冰磚肉庫', desc: '肉堆在這裡，越堆越高', cost: 12, land: 1 },
    { id: 'table', name: '招募桌', desc: '一把刀換一個幫手', cost: 45, land: 2 },
    { id: 'furnace', name: '打鐵台', desc: '自己挖礦、煉鐵、敲成刀', cost: 90, land: 2, give: ['anvil'] },
    { id: 'hauler', name: '雇搬肉工', desc: '以後地上的肉他來搬', cost: 170, land: 2, wait: 60 },
    { id: 'smith', name: '雇鐵匠', desc: '以後刀他來打', cost: 340, land: 3, made: 4 },
    { id: 'miner', name: '雇礦工', desc: '以後礦他來挖', cost: 620, land: 3, made: 7 },
    { id: 'courier', name: '雇送刀工', desc: '以後刀他來送，幫手自己補滿', cost: 1000, land: 4, made: 9 },
    { id: 'jack', name: '雇伐木工', desc: '以後樹他來砍', cost: 1500, land: 5 },
    { id: 'stall', name: '升級攤', desc: '想練哪一樣，自己挑', cost: 1500, land: 5 },
  ];
  /* 會有人接手的五件事。一次只接走一件，兩個工人之間至少隔 GAP 秒；自己還沒做過的事不會先給工人 */
  const JOBS = ['hauler', 'smith', 'miner', 'courier', 'jack'], SAY = { hauler: '搬肉交給他了', smith: '打刀交給他了', miner: '挖礦交給他了', courier: '送刀交給他了', jack: '砍樹交給他了', stoker: '顧火交給他了' }, GAP = 125;
  const jobs = s => JOBS.filter(k => s.pads[k]).length;
  /* 開商店街以後也一樣：這些人一個一個來 */
  const LATER = d => d.step === 'h' || ['cashier', 'stoker', 'porter', 'runner', 'waiter', 'fisher'].includes(d.id);
  /* 真的全部交出去：六家店都有店員，還有人添柴、收帳、補貨 */
  const allIn = s => ['stoker', 'cashier', 'porter'].every(k => s.pads[k]) && s.shop.length > 5 && s.shop.every(q => q.o && q.h);
  /* 變強的踏板一次只給一樣，輪流。每一步小小的，但一直有 */
  const STEP = { dmg: ['磨刀', '你的刀更利 16%', 'cleaver', '你的刀 +16%'], acnt: ['軍帳', '可以多帶一個幫手', 'tent', '幫手上限 +1'], adm: ['練兵', '幫手的刀更利 16%', 'blade', '幫手的刀 +16%'], wspd: ['帶工人', '工人做事更熟練', 'skate', '工人更熟練了'] }, CYC = ['dmg', 'acnt', 'adm', 'wspd'];
  const TENT = [-1.9, 5.7];
  /* 蓋過的軍帳搭在哪：[x, z, 推到第幾次才有這塊地]。只是一頂頂看得到的帳篷，撞得到但不擋路 */
  const CAMPED = [[4.45,13.7,3], [1.65,13.7,3], [7.25,13.7,3], [-1.15,13.7,3], [13.9,13.7,4], [18.45,13.7,4], [5.85,17.2,5], [3.45,17.3,5], [-0.8,17.2,5], [6.55,20.35,6], [3.75,20.35,6], [-1.15,20.35,6], [13.9,20.35,7], [16.7,20.35,7], [19.5,20.35,7], [22.3,20.35,8], [25.1,20.35,8], [27.9,20.35,8]];

  const on = () => Lay.now === L, mine = S => on() && !!S.s;
  const lands = s => { let n = 0; while (n < LAND.length && s.pads['land' + (n + 1)]) n++; return n; };
  const early = s => on() && !s.pads.stall; // 開局還沒結束
  const rect = n => ({ x0: X0, z0: Z0, x1: RECT[n][0], z1: RECT[n][1] });
  const inside = (p, n, m = .9) => p[0] > X0 && p[0] < RECT[n][0] - m && p[1] < RECT[n][1] - m;
  const future = (p, n) => p[0] > X0 && p[0] < 33 && p[1] > Z0 && p[1] < 22 && !inside(p, n); // 以後才會圍進來的地
  const PADAT = { street: n => [11.25, RECT[n][1] - 1.6], market: n => [RECT[n][0] - 1.7, 11.8] }, FROM = { street: n => [11, RECT[n][1] - 1.6], market: n => [RECT[n][0] - 1.6, 12], field2: n => [RECT[n][0] - 3, 0], field3: n => [-3.6, RECT[n][1] - 2.2] };
  /* 最少要推到第幾次，那一區的路才接得到 */
  const REACH = { market: 4, field2: 4, field3: 6, yard: 4, street: 3 };
  const link = k => L.links.find(l => l.b === k);
  for (const [k, f] of [['field2', 'zg2'], ['field3', 'zg3'], ['yard', 'zy']]) { C[k].need0 = C[k].need; C[k].need = f; link(k).need = f; }

  /* 把營地那一塊改成現在的大小 */
  const apply = s => {
    const n = lands(s), r = rect(n), c = C.camp; c.x = (r.x0 + r.x1) / 2; c.z = (r.z0 + r.z1) / 2; c.w = r.x1 - r.x0; c.h = r.z1 - r.z0; L.rp = null; for (const k in FROM) link(k).p[0] = FROM[k](n); for (const k in PADAT) { L.pads[k] = PADAT[k](n); const p = PADS.find(q => q.id === k); if (on() && p) p.at = L.pads[k]; } return n;
  };
  const fresh = s => !s || !(s.kills || s.stage || s.camp || s.made || s.earned || Object.keys(s.pads || {}).some(k => k !== 'forest'));

  /* ================= 地圖 ================= */
  { const o = Lay.choose; Lay.choose = function (s, camp, ...a) { return !camp && !NEST.off && fresh(s) ? 'home' : o.call(this, s, camp, ...a); }; }
  { const o = Lay.key; Lay.key = function (s) { const m = this.mem(s); if (m.pl[s.camp] === 'home') return s.camp ? 'dawn' : 'home'; return o.call(this, s); }; }
  { const o = Lay.load; Lay.load = function (s) { if (this.key(s) === 'home') { apply(s); if (this.now === L) this.now = null; } return o.call(this, s); }; }
  L.at.chest = [9.2, 9]; L.at.wild = [18.4, 8.2]; { const o = Lay.use; Lay.use = function (q, ...a) { const r = o.call(this, q, ...a); if (this.now !== L && MAP.wild === L.at.wild) delete MAP.wild; return r; }; } // 寶箱和雪橇固定位置，不壓到擴地的踏板
  { const o = Lay.autoAt; Lay.autoAt = function (b) { if (b !== L.at.beast) return o.call(this, b); return { fro: [b[0] - 7.4, b[1] + 1.4], rok: [b[0] - 7.2, b[1] + 3.9], hok: [b[0] - 6.4, b[1] + 6.3], las: [b[0] + 7.4, b[1] + 1.4], gat: [b[0] + 7.2, b[1] + 3.9], bal: [b[0] + 6.4, b[1] + 6.3] }; }; } // 巨獸離門近，自動武器排到兩側

  /* ================= 規則 ================= */
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, ...a); }; };
  wrap('load', function (o, s) {
    if (s && !s.camp && !NEST.off && fresh(s) && (!s.seen || !s.seen.pl || !s.seen.pl[0])) s = { ...s, pads: { ...s.pads, forest: 1 }, pc: { o: 'bc', c: {}, l: 0 }, seen: { ...(s.seen || {}), big: 1, pl17: 1 } }; // 一開始就有林場，不跳地圖說明
    else if (s && !s.camp && s.pads && s.seen && s.seen.pl && s.seen.pl[0] === 'home') { const Q = s.pads, n = Math.max(Q.stall ? 5 : 0, ...[['zg2', 'field2'], ['zg3', 'field3'], ['zy', 'yard'], ['market', 'market'], ['street', 'street']].map(q => Q[q[0]] ? REACH[q[1]] : 0)); if (n > lands(s)) { s = { ...s, pads: { ...Q } }; for (let i = 1; i <= n; i++) s.pads['land' + i] = 1; } } // 已經開的區一定要有路接得到
    o.call(this, s); if (on()) { this._nk = ''; if (!this.s.kills) this.b.cd = 9; }
  });
  const tents = s => s.tent || 0, helped = s => (s.up && s.up.acnt) || 0;
  const stepOf = S => { const s = S.s, n = tents(s), ok = { dmg: 1, acnt: s.pads.furnace && S.lv('acnt') < upById.acnt.max, adm: s.pads.table, wspd: jobs(s) && S.lv('wspd') < upById.wspd.max }; if (s.nstp && s.paid.tent > 0) return s.nstp; for (let i = 0; i < 4; i++) { const k = CYC[(n + i) % 4]; if (ok[k]) return s.nstp = k; } return s.nstp = 'dmg'; };
  const tentCost = S => { const n = tents(S.s); return Math.ceil(Math.max(20 * Math.pow(1.36, Math.min(n, 8)) * Math.pow(1.26, Math.max(0, n - 8)), n > 16 ? S.cost(upById[stepOf(S)]) * .8 : 0)); };
  const tentPad = S => { const k = stepOf(S), q = STEP[k], u = S.s.up || {}; return { id: 'tent', name: q[0] + ' ' + ((u[k] || 0) + 1), desc: q[1], cost: tentCost(S), icon: q[2], cur: 'meat', at: TENT }; };
  /* 工人剛來的時候手腳慢，一級一級變熟練 */
  wrap('recalc', function (o, ...a) { const r = o.apply(this, a); if (mine(this) && this.st) this.st.wspd *= Math.min(1, .62 + .095 * this.lv('wspd')); return r; });
  { const d = Object.getOwnPropertyDescriptor(P, 'logVal') || {}; if (d.value) wrap('logVal', function (o) { return o.call(this) * (mine(this) && this.s.pads.stall ? .8 : 1); }); } /* 樹是原本的五倍多，升級攤開了以後每根少給一點 */
  const camped = s => { const n = lands(s); let k = helped(s) + jobs(s) + (s.pads.table ? 1 : 0); return CAMPED.filter(q => q[2] <= n && k-- > 0); };
  wrap('cols', function (o) { const c = o.call(this); if (!mine(this) || !this.s.pads.table) return c; const k = lands(this.s) * 99 + helped(this.s) * 9 + jobs(this.s); if (this._tnC === c && this._tnK === k) return this._tnO; this._tnC = c; this._tnK = k; return this._tnO = c.concat([[MAP.table[0], MAP.table[1], 1]], camped(this.s).map(q => [q[0], q[1], .75])); }); /* 招募桌兩個角中間補一顆，送刀工和你才不會卡在凹進去的地方 */
  /* 第六次以後，兩次擴地之間至少隔六分鐘，不會存夠木頭就連推三次 */
  const landPad = s => { const n = lands(s), l = LAND[n]; return l && (n < 5 || s.paid[l.id] > 0 || s.time - (s.nlt || 0) > 360) ? l : null; }, ready = (S, q) => !JOBS.includes(q.id) && !LATER(q) || S.s.time - Math.max(S.s.nhr || 0, q.wait && S.s.nfr ? S.s.nfr + q.wait - GAP : 0) > GAP;
  /* 開局：一塊擴地、一塊蓋東西、一塊變強，最多三個數字 */
  const list = S => {
    const s = S.s, Q = s.pads, n = lands(s), o = [], q = BUILD.find(q => !Q[q.id]), b = q && n >= q.land && (!q.made || s.made >= q.made) && ready(S, q) ? q : null; if (b) { const d = padById[b.id]; o.push({ ...d, ...b, at: L.pads[b.id], cur: 'meat' }); }
    const l = landPad(s); if (l && (l.n === 1 || Q.store) && (l.n < 3 || Q.furnace) && (l.n < 4 || Q.hauler) && (l.n < 5 || Q.miner)) o.push(l); if (Q.store) o.push(tentPad(S)); return o;
  };
  wrap('padList', function (o) {
    if (!mine(this) || this._nEco) return o.call(this); if (early(this.s)) return list(this);
    /* 接上 trim（升級只有四張卡、地上最多三塊）以後：軍帳的踏板收掉，先拿到全部再挑現在走得到的，才不會三塊都在還沒開的地方 */
    const T = typeof TRIM !== 'undefined' && !TRIM.off ? TRIM : null, m = T && T.PADN; if (T) T.PADN = 99; let r; try { r = o.call(this); } finally { if (T) T.PADN = m; }
    const s = this.s, n = lands(s), l = landPad(s); let q = r.filter(d => !future(d.at, n) && (!LATER(d) || ready(this, d)));
    if (T) { const k = m - (l ? 1 : 0), f = d => s.paid[d.id] > 0 ? 0 : 1, g = d => d.fac ? 1 : 0; if (q.length > k) q = q.sort((a, b) => f(a) - f(b) || g(a) - g(b) || a.cost - b.cost).slice(0, k); }
    if (l) q.push(l); if (!T) q.push(tentPad(this)); return q;
  });
  /* 舊存檔換算價錢的時候，擴地和軍帳的踏板沒有舊價格，不能算進去 */
  for (const k of ['toEco', 'ecoTop']) if (P[k]) wrap(k, function (o, ...a) { const q = this._nEco; this._nEco = 1; try { return o.apply(this, a); } finally { this._nEco = q; } });
  /* 補救舊錯誤（開放順序被洗掉）的時候，小營地只還最前面兩樣，其他的照平常一分鐘開一樣，不會一打開就多給 */
  if (PACE.mend) { const o = PACE.mend; PACE.mend = s => { if (s.camp || !(s.seen && s.seen.pl && s.seen.pl[0] === 'home') || !s.pc) return o(s); let q = s.pc.o || ''; for (const c of 'bc') if (!q.includes(c)) q += c; return q === s.pc.o ? s : { ...s, pc: { ...s.pc, o: q } }; }; }
  wrap('finishPad', function (o, p) {
    if (!mine(this)) return o.call(this, p); const s = this.s;
    if (p.id === 'tent') { delete s.paid.tent; const u = stepOf(this); s.nstp = null; s.tent = tents(s) + 1; s.up[u] = this.lv(u) + 1; this.recalc(); this.tally('up', upById[u]); this.colN = -1; this.ev('tent', { n: s.tent, u, more: u === 'acnt' }); return; }
    if (/^land/.test(p.id)) { delete s.paid[p.id]; const a = lands(s); s.pads[p.id] = 1; s.nlt = s.time; grow(this, a); return; }
    const b = early(s) && BUILD.find(q => q.id === p.id); if (b && b.give) for (const k of b.give) { s.pads[k] = 1; this.built[k] = this.time; } if (p.id === 'table') s.stock.tbl += 1; if (p.id === 'furnace') s.nfr = s.time; const J = JOBS.includes(p.id), last = J && jobs(s) === JOBS.length - 1; if (J || LATER(p) || p.id === 'market' || p.id === 'street') s.nhr = s.time; o.call(this, p); if (J) this.ev('nestJob', { id: p.id, n: jobs(s), of: JOBS.length, last }); else if (allIn(s) && !s.nall) { s.nall = 1; this.ev('nestAll', { id: p.id }); } if (p.id === 'stall') this.ev('nestDone');
  });
  const grow = (S, a) => { const n = apply(S.s); Lay.ver++; S.colN = -1; S._c = null; for (const w of S.workers) w.way = null; for (const f of S.fighters) f.way = null; PACE.flags(S); S.ev('grow', { a, n, from: rect(a), to: rect(n) }); };
  /* 前幾隻王打快一點：第一次遇到王，要在還覺得刺激的時候倒下 */
  const SOFT = [.2, .045, .05, .13, .2, .32, .48, .66, .85];
  wrap('spawnBeast', function (o, ...a) { o.apply(this, a); const b = this.b; if (!mine(this) || !b.info.boss || this.s.camp) return; const n = Math.round((this.s.stage + 1) / 5) - 1, k = SOFT[n]; if (k) { b.max *= k; b.hp *= k; } });
  /* 開局的爐子不用顧柴火；金毛兔、任務、開放順序都等開局結束 */
  wrap('step', function (o, dt, inp) { if (mine(this) && early(this.s)) { this.s.stock.fuel = Math.max(this.s.stock.fuel, 8); this.hareT = Math.max(this.hareT, 60); this.pcT = 1; this.s.pc.l = this.s.time - 40; } if (mine(this) && !this.s.pads.stoker && this.burnT > 0) this.burnT -= dt * .67; /* 還沒有添柴工，火燒慢一點，抱一趟木頭可以撐好幾分鐘 */ return o.call(this, dt, inp); });
  { const o = PACE.flags; PACE.flags = S => { o(S); if (!on()) return; const s = S.s, n = lands(s); PACE.slowCamp = false; for (const [k, f] of [['field2', 'zg2'], ['field3', 'zg3'], ['yard', 'zy']]) if (s.pads[f] && n < REACH[k]) delete s.pads[f]; }; }
  { const o = PACE.marks; PACE.marks = S => on() ? { S, t: S.time, L: Lay.now, o: S.s.pc.o, D: [], N: [] } : o(S); } // 小營地不堆雪、不立鎖頭牌：還沒開的地方根本還不是你的地
  { const o = PACE.where; PACE.where = (S, q) => { const w = o(S, q); if (!on() || !w) return w; const k = PACE.CELL[q.id]; if (k && REACH[k] !== undefined && lands(S.s) < REACH[k]) return null; return future([w.x, w.z], lands(S.s)) ? null : w; }; }

  /* 箭頭：開局只說兩件事，砍樹或砍肉；夠了就去踩 */
  /* 打鐵匠的特製巨刀一次砍掉王一整條血：新開局鐵匠比較早有空，第一把會早好幾分鐘拿到。讓它照著時間慢慢打，跟原本差不多一小時五分鐘才好 */
  const KNIFE = 3900; wrap('stepArmy', function (o, dt) { const C = this.s.crew; if (C && mine(this) && !this.s.camp && this.s.time < KNIFE) C.p = Math.min(C.p, this.s.time / KNIFE * .99); return o.call(this, dt); });
  wrap('goal', function (o) {
    if (!mine(this) || !early(this.s)) return o.call(this); const s = this.s, Q = s.pads, p = this.p, M = MAP, K = s.stock, out = (x, z, txt, k) => ({ x, z, txt, k }), crew = this.crew !== undefined ? this.crew : this.fighters.length;
    const D = list(this).map(d => ({ d, left: d.cost - (s.paid[d.id] || 0) })), rk = q => Math.max(0, q.left - this.has(q.d.cur)) * (q.d.cur === 'wood' ? .8 : 1) + q.left * .15 + (q.d.id === 'tent' ? q.left * .3 : 0); D.sort((a, b) => rk(a) - rk(b)); const can = D.filter(q => this.has(q.d.cur) >= q.left);
    if (!p.hand) this._nd = 0; else { if (p.hand.k === 'blade') return out(...M.tblIn, '把刀送到招募桌', 'w'); if (p.hand.k === 'ingot') return out(...M.anvIn, '把鐵錠放上鐵砧', 'w'); if (p.hand.k === 'ore') { if (p.hand.n >= 4 || K.ore + K.fin + K.ain > 5 || dist(p.x, p.z, ...M.vein) > 3.4) this._nd = 1; return this._nd ? out(...M.furIn, '把礦丟進爐子', 'w') : out(M.vein[0] - .4, M.vein[1] - 2.5, '敲冰鐵礦', 'm'); } }
    const T = can.find(q => q.d.id !== 'tent') || can[0]; if (T) return out(...T.d.at, '踩上去：' + (T.d.cur === 'wood' ? '營地變大' : T.d.name), 'pad');
    /* 自己打刀：挖礦、煉鐵、敲、送，哪一段有工人就不用管 */
    if (Q.furnace && !Q.courier && crew + K.tbl < this.st.acnt) {
      const need = this.st.acnt - crew - K.tbl, pipe = K.ore + K.fin + K.ain; if (K.blade > 0 && (K.blade >= Math.min(3, need) || !pipe)) return out(M.rack[0] - .9, M.rack[1] + .7, '拿起打好的刀', 'w');
      if (!Q.smith) { if (K.ain > 0) return out(...M.anvIn, '站在鐵砧旁敲刀', 'w'); if (K.fin > 0 && K.fin >= Math.min(3, K.fin + K.ore)) return out(...M.furOut, '拿走燒紅的鐵', 'w'); if (K.ore > 0) return out(...M.furOut, '等鐵燒好', 'w'); }
      if (!Q.miner && !pipe && !K.blade) return out(M.vein[0] - .4, M.vein[1] - 2.5, '敲冰鐵礦', 'm');
    }
    if (Q.store && !Q.hauler && p.stack.length > 25 && dist(p.x, p.z, ...M.storeIn) < 7) return out(...M.storeIn, '把肉堆進肉庫', 'w');
    const g = D[0]; if (!g) return o.call(this); const n = fmt(Math.ceil(g.left - this.has(g.d.cur)));
    const near = (A, m) => { let b = null, bd = m; for (const it of A) if (it.rest && !it.fly && !it.dead) { const d = dist(p.x, p.z, it.x, it.z); if (d < bd) { bd = d; b = it; } } return b; };
    if (g.d.cur === 'wood') { const i = near(this.logs, 7); if (i && this.logs.length > 3) return out(i.x, i.z, '砍樹，還差 ' + n, 'item'); let b = null, bd = 1e9; for (const t of this.trees) if (t.st === 'up' && t.hp > 0) { const d = dist(p.x, p.z, t.x, t.z) + (t.big ? 6 : 0) + dist(t.x, t.z, -7, 2.6) * .35; if (d < bd) { bd = d; b = t; } } return b ? out(b.x + (b.big ? 1.5 : .75), b.z + .8, '砍樹，還差 ' + n, 'item') : out(M.shedIn[0], M.shedIn[1] + 1.4, '砍樹', 'item'); }
    if (this.b.herd && this.hd) { const i = near(this.items, 5); if (i && this.items.length > 24) return out(i.x, i.z, '砍肉，還差 ' + n, 'item'); const c = M.beast, d = dist(p.x, p.z, c[0], c[1]) || 1, k = Math.min(d, 1.1) / d; return out(c[0] + (p.x - c[0]) * k, c[1] + (p.z - c[1]) * k, '砍肉，還差 ' + n, 'beast'); }
    const i = near(this.items, 9); if (i && this.items.length > 7) return out(i.x, i.z, '砍肉，還差 ' + n, 'item'); return out(M.beast[0] + clamp(p.x * .3, -1, 1), M.beast[1] + 3 * this.b.size + (this.wep().far ? this.wep().reach - 2.2 : 1.1), '砍肉，還差 ' + n, 'beast');
  });

  /* 整理版（trim）的四張升級卡：升級攤蓋好以前先不能買，開局只有地上的踏板 */
  if (typeof TRIM !== 'undefined') { const o = TRIM.open, n = TRIM.canN, by = TRIM.buy, sy = TRIM.sync, shut = S => !TRIM.off && mine(S) && early(S.s); TRIM.open = (S, g) => !shut(S) && o(S, g); TRIM.canN = S => shut(S) ? 0 : n(S); TRIM.buy = (S, ...a) => !shut(S) && by(S, ...a); if (sy) TRIM.sync = S => { if (!shut(S)) sy(S); }; /* 開局每踩一次只給一樣，不要跟著送別的 */ }

  const API = { L, LAND, BUILD, RECT, JOBS, SAY, jobs, lands, early: S => early(S.s || S), on, rect, inside, apply, list, off: false, tentCost, camped, STEP };
  return API;
})();
/* ================= 野牛群 =================
   前四隻「巨獸」換成一大群野雪牛，第五隻才是衝出來的王。
   作法：this.b 還是原本那隻巨獸（血量、階段、掉肉、開放順序都照舊算），只是看不到；
   MAP.beast 每一步指到離主角最近的那頭牛，所以武器、砲台、箭頭不用改就會打牛。
   一下打到幾頭就算幾份傷害，所以巨獸的血乘 HERD.K；牛倒下時，把這段時間該掉的肉從牠身上噴出來。 */
const HERD = (() => {
  const L = NEST.L, C = {
    N: 78, BOSS: 26, RATE: 34, MEAT: .85, /* 第十群以後每隻的肉少一點：隻數多了，一刀掃到的也多，總數照 BUDGET.md */ MIX: { calf: [.17, 0], boar: [.1, 0], ram: [.1, 0] }, // 其他都是母牛；後面的數字是第幾群開始混進來
     K: [2.7, 2.7, 2.7, 2.5, 2.5, 2.2, 2.05, 1.95, 1.9, 1.9, 1.9], // 場上幾頭、王在的時候幾頭、一秒補幾頭、一群的血放大幾倍
    HEAD: [90, 165, 230, 390, 550, 690, 830, 900, 980, 1020, 1090, 1190, 1300], // 第幾群的總血量切成幾頭的份：照大家那時候的力氣，一頭大約挨一到兩下
    AREA: { blade: { r: 2.9, a: 1.35, n: 6, m: .85 }, axe: { r: 3.7, a: 1.9, n: 11, m: .9 }, twin: { r: 2.7, a: 1.3, n: 6, m: .7 } },
    KIND: { calf: { r: .45, sc: .95, hp: .6, sp: 3.4 }, cow: { r: .62, sc: 1.32, hp: 1, sp: 2.5 }, bull: { r: .95, sc: 1.75, hp: 4.2, sp: 2.1 }, boar: { r: .46, sc: 1.2, hp: .6, sp: 4.4 }, ram: { r: .52, sc: 1.25, hp: .8, sp: 3 } },
  };
  const on = S => !!(NEST.on() && S.s && !S.s.camp && S.hd), herd = S => !!(S.b && S.b.herd);
  return { L, C, on, herd };
})();
{
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, ...a); }; }, H = HERD.C, L = NEST.L, nil = () => { };
  const gate = () => MAP.gates[MAP.gi || 0], home = () => gate().beast, G0 = () => (MAP.gi || 0) === 0;
  const mk = S => ({ C: [], dead: [], bank: 0, acc: 0, gi: MAP.gi || 0, ram: 6, k: S && S.hd ? S.hd.k : 0, com: 0, comT: 0, best: 0 });
  /* 不能走出那一區；營地門口那排等刀的企鵝也不能踩 */
  const keep = (c, m = 1.2) => { Lay.keep('field', c, m); if (G0()) c.z = Math.min(c.z, c.x > .4 && c.x < 8 ? -4.9 : -3.6); };
  const pick = st => { let u = R(); for (const k in H.MIX) { const [w, from] = H.MIX[k]; if (st < from) continue; if ((u -= w) < 0) return k; } return 'cow'; };
  const spawn = (S, o = {}) => {
    const h = S.hd, p = S.p, inn = Lay.inF(p), B = home(), cx = inn ? p.x : B[0], cz = inn ? p.z - 1.5 : B[1] + 1; let x = 0, z = 0; for (let i = 0; i < 12; i++) { const a = o.near ? R() * TAU : (R() - .5) * 4.6 + Math.PI, d = o.near ? 2.5 + Math.sqrt(R()) * 8.5 : 7.5 + R() * 3.5; const q = { x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d }; keep(q, 1.4); x = q.x; z = q.z; if (dist(x, z, p.x, p.z) > (o.near ? 3 : 5.5)) break; }
    const u = R(), late = S.s.stage >= 1, k = o.k || (late && u > .955 && !h.C.some(c => c.k === 'bull') ? 'bull' : pick(S.s.stage)), K = H.KIND[k], hp = h.u * K.hp * (.85 + R() * .3); h.C.push({ k, x, z, r: K.r, sc: K.sc * (.93 + R() * .14), hp, max: hp, rot: Math.atan2(p.x - x, p.z - z), t: o.near ? 9 : 0, walk: R() * 6, ph: R() * TAU, v: COAT[h.n0 = (h.n0 || 0) + 1 & 7], flash: 0, sq: 0, kx: 0, kz: 0, spd: 0, st: 'go', gx: 0, gz: 0, gt: 0, wt: 0, px: 0, pz: 0, pu: undefined, pw: 0, lo: false, lf: -999, rf: 0, rq: null, rv: null });
  };
  const fill = S => { const h = S.hd; while (h.C.length < H.N) spawn(S, { near: 1 }); };
  /* 離主角最近的那頭。帶一點黏性，箭頭才不會一直跳 */
  const COAT = [0, 1, 0, 2, 1, 0, 1, 0]; /* 毛色輪著來：一般一半、淺色三隻、深色一隻，才不會擠成一片棕色 */
  const near = (S, x, z, own) => { let b = null, bd = 1e9; for (const c of S.hd.C) { if (c.hp <= 0) continue; const d = dist(x, z, c.x, c.z) - c.r + (own && c === own ? -.5 : 0); if (d < bd) { bd = d; b = c; } } return b; };
  const KS = S => H.K[Math.min(H.K.length - 1, S.s.stage)], head = S => H.HEAD[Math.min(H.HEAD.length - 1, S.s.stage)];
  const aim = S => { const h = S.hd, B = home(), p = S.p, f = Lay.inF(p) || dist(p.x, p.z, B[0], B[1]) < 12 ? p : { x: B[0], z: B[1] + 7 }; h.tg = near(S, f.x, f.z, h.tg); h.at = h.tg ? [h.tg.x, h.tg.z] : B; };
  /* 平常 MAP.beast 不動（很多東西照它擺），只有出手、算傷害、畫箭頭的時候才指到那頭牛 */
  const at = (S, f) => { const B = MAP.beast; MAP.beast = S.hd.at || B; try { return f(); } finally { if (MAP.beast === S.hd.at) MAP.beast = B; } };

  /* ---- 倒下：這一下該掉的肉平分給倒下的牛 ---- */
  const fall = (S, L0, x, z) => {
    const h = S.hd, v0 = S.b.info.boss ? S.sliceVal() * .22 : S.sliceVal() * .05, sum = L0.reduce((a, c) => a + H.KIND[c.k].hp, 0), bank = h.bank; h.bank = 0; const p = S.p;
    for (const c of L0) {
      const dx = c.x - x, dz = c.z - z, l = Math.hypot(dx, dz) || 1, K = H.KIND[c.k], big = c.k === 'bull', v = big ? 3 : 3.5 + R() * 4; h.dead.push({ v: c.v, k: c.k, sc: c.sc, x: c.x, z: c.z, y: .1, vx: dx / l * v + (R() - .5) * 2, vz: dz / l * v + (R() - .5) * 2, vy: big ? 4.5 : 4 + R() * 2.4, t: 0, T: big ? 1 : .6 + R() * .16, rot: c.rot, side: R() < .5 ? -1 : 1, land: 0 }); if (h.dead.length > 34) h.dead.shift();
      const val = bank * K.hp / sum + v0 * K.hp, n = big ? 7 : K.hp < .7 ? 1 : 2, mine = dist(c.x, c.z, p.x, p.z) < 5; for (let i = 0; i < n; i++) { const y = .8, vy = 5 + R() * 3, T = (vy + Math.sqrt(vy * vy + 34 * y)) / 17, a = R() * TAU, r = mine ? .4 + R() * 1.2 : .3 + R() * 1.1, tx = mine ? p.x + Math.sin(a) * r : c.x + Math.sin(a) * r, tz = mine ? p.z + Math.cos(a) * r : c.z + Math.cos(a) * r; S.item(c.x, y, c.z, (tx - c.x) / T, vy, (tz - c.z) / T, val / n); }
      h.k++; h.com = h.comT > 0 ? h.com + 1 : 1; h.comT = 1.3;
    }
    h.C = h.C.filter(c => c.hp > 0); S.ev('cowDown', { L: L0, n: L0.length, x, z, com: h.com }); if (h.tg && h.tg.hp <= 0) h.tg = null;
  };
  /* 牛扣血。W = [[牛, 幾成]…] */
  const cut = (S, W, d, x, z, kb) => { const D = []; for (const [c, m] of W) { if (c.hp <= 0) continue; const ex = c.x - x, ez = c.z - z, l = Math.hypot(ex, ez) || 1, q = kb / (H.KIND[c.k].sc / 1.3) ** 2; c.flash = 1; c.sq = 1; c.kx = ex / l * q; c.kz = ez / l * q; if (c.st === 'wind') { c.st = 'go'; } c.hp -= d * m; if (c.hp <= 0) D.push(c); } if (D.length) fall(S, D, x, z); return D.length; };
  /* 這一刀掃到哪些 */
  const sweep = S => {
    const p = S.p, W0 = S.wep(), q = H.AREA[W0.id] || WILD.area(W0), g0 = WILD.area(W0), t = S.hd.tg, sup = W0.kind === 'gun' ? p.shell === 0 : p.hits % W0.every === 0, g = sup ? 1.25 : 1, rg = p.rage > 0; if (!t) return []; const dx = t.x - p.x, dz = t.z - p.z, d0 = Math.hypot(dx, dz) || 1, ux = dx / d0, uz = dz / d0, own = H.AREA[W0.id], k = own ? 'arc' : g0.k, n = (own ? q.n : Math.max(5, q.n + 3)) + (sup ? 4 : 0) + (rg ? 6 : 0), m = own ? q.m : Math.max(.6, q.m), O = [];
    for (const c of S.hd.C) { if (c === t || c.hp <= 0) continue; const ex = c.x - p.x, ez = c.z - p.z, d = Math.hypot(ex, ez); let ok = false, o = d; if (k === 'arc') ok = d < (q.r + (rg ? .8 : 0)) * g + c.r && (d < 1.1 || Math.acos(clamp((ex * ux + ez * uz) / (d || 1), -1, 1)) < q.a * (sup || rg ? 1.7 : 1)); else if (k === 'line') { const a = ex * ux + ez * uz, s = Math.abs(ex * uz - ez * ux); ok = a > -.2 && a < (q.r || q.R) * g + c.r && s < q.w * g + c.r; o = a; } else { o = Math.hypot(c.x - t.x, c.z - t.z); ok = o < Math.max(1.9, q.r) * g + c.r; } if (ok) O.push([c, m, o]); }
    O.sort((a, b) => a[2] - b[2]); return [[t, 1, 0], ...O.slice(0, n - 1)];
  };

  /* ---- 傷害：先照原本的算出這一下打掉多少，再分給牛 ---- */
  wrap('dropSlice', function (o, x, z, v, kind) { if (HERD.on(this) && this.b.herd) { this.hd.bank += this.s.stage < 10 ? v : v * H.MEAT; return; } return o.call(this, x, z, v, kind); });
  wrap('hurt', function (o, d, x, z, kind, far) {
    const h = this.hd, b = this.b; if (!HERD.on(this) || h.in || !b || b.st !== 'on' || typeof DMY !== 'undefined' && this.D && this.D.on) return o.call(this, d, x, z, kind, far);
    if (!b.herd) { /* 打王的時候，旁邊的牛一起掃到 */ const r = o.call(this, d, x, z, kind, far); if (kind === 0 && !h.px) { const p = this.p, W = []; for (const c of h.C) if (c.hp > 0 && dist(c.x, c.z, p.x, p.z) < 3 + c.r) W.push([c, .8]); if (W.length) cut(this, W, d, x, z, 3); } return r; }
    const W = kind === 0 ? sweep(this) : h.one ? [[h.one, 1]] : h.tg ? [[h.tg, 1]] : []; if (!W.length) return; const w = W.reduce((a, q) => a + q[1], 0), h0 = b.hp, nd = this.noD; h.in = 1; h.n = W.length; this.noD = true; /* 一刀掃很多頭不算進「你有多強」，王的血才不會跟著變厚 */
    const B0 = MAP.beast; if (!h.one) MAP.beast = h.at || B0; const own = Object.prototype.hasOwnProperty.call(this, 'ev'), e0 = this.ev; const own1 = kind === 0 ? 1 - (this.mS || 0) : 1; this.ev = function (e, q) { return e0.call(this, e, e === 'hit' ? { ...q, d: q.d / w * own1 } : q); }; /* 跳出來的數字是自己的力氣砍在一頭身上的：不把每一頭加起來，也不算「照整群總血量多扣」的那一份（一群的血是好幾十頭的，會變成打王的三倍）。只改數字，扣的血照舊 */
    try { o.call(this, d * w, x, z, kind, far); } finally { if (own) this.ev = e0; else undo(this, 'ev'); h.in = 0; this.noD = nd; MAP.beast = B0; } const got = b.st === 'on' && b === this.b ? h0 - b.hp : Math.max(h0, d * w); cut(this, W, got / w, x, z, kind === 0 ? 3.6 : 2);
    if (h.over) { h.over = 0; next(this); }
  });
  /* 一群打完：階段加一，下一群馬上接上；輪到王就先安靜兩秒 */
  wrap('killBeast', function (o, ...a) {
    if (!HERD.on(this) || h0(this)) return o.apply(this, a); const b = this.b; if (!b.herd) { let v = 0; this.item = (x, y, z, vx, vy, vz, q) => { v += q; }; try { o.apply(this, a); } finally { undo(this, 'item'); } this.hd.calm = 1.2; this.hd.boom = { v: v * 1.25, n: 96, t: 0, k: 0, x: MAP.beast[0], z: MAP.beast[1] }; this.ev('kingBoom'); return; }
    const h = this.hd; this.item = (x, y, z, vx, vy, vz, v) => { h.bank += v; }; try { o.apply(this, a); } finally { undo(this, 'item'); } if (h.in) h.over = 1; else next(this);
  });
  /* 王倒下：肉像噴泉一樣噴一秒多，落在四周一大圈 */
  wrap('stepBeast', function (o, dt) {
    const h = this.hd, q = HERD.on(this) && h && h.boom; if (q) { q.t += dt; const want = Math.min(q.n, Math.ceil(q.n * q.t / 1.3)); while (q.k < want) { const a = R() * TAU, r = 1.8 + Math.sqrt(R()) * 4.6, vy = 9 + R() * 5, T = vy * 2 / 17; q.k++; this.item(q.x + Math.sin(a) * .7, 1.6 + R(), q.z + Math.cos(a) * .7, Math.sin(a) * r / T, vy, (Math.cos(a) * r + 1) / T, q.v / q.n); } if (q.k >= q.n) h.boom = null; } return o.call(this, dt);
  });
  const h0 = S => !!(S.hd && S.hd.px);
  const next = S => { MAP.beast = home(); S.spawnBeast(false); };
  wrap('spawnBeast', function (o, now) {
    if (!this.hd || !NEST.on() || !this.s || this.s.camp) return o.call(this, now); const h = this.hd; MAP.beast = home(); o.call(this, now); const b = this.b;
    if (h.gi !== (MAP.gi || 0)) { h.C = []; h.gi = MAP.gi || 0; } if (b.info.boss) { b.herd = 0; if (!now) { b.t = Math.min(b.t, -2.4); this.ev('cowFlee'); } return; }
    { const k = KS(this); b.max *= k; b.hp *= k; } b.herd = 1; b.size = .16; b.st = 'on'; b.t = 0; b.name = '野牛群'; b.info = { ...b.info, name: '野牛群' }; b.ly = this.layers(); h.u = b.max / head(this); h.val = b; this.hazards = []; aim(this);
  });
  wrap('load', function (o, s) { this.hd = null; const r = o.call(this, s); if (NEST.on() && !this.s.camp) { this.hd = mk(this); this.hd.u = 1; if (!this.b.info.boss) { const b = this.b; { const k = KS(this); b.max *= k; b.hp *= k; } b.herd = 1; b.size = .16; b.name = '野牛群'; b.info = { ...b.info, name: '野牛群' }; b.ly = this.layers(); this.hd.u = b.max / head(this); } else this.hd.u = this.b.info.hp0 / 3 * KS(this) / head(this); fill(this); aim(this); } return r; });

  /* ---- 牛自己走 ---- */
  const walk = (S, dt) => {
    const h = S.hd, p = S.p, b = S.b, B = home(), boss = b.info.boss && b.st !== 'dead', inn = Lay.inF(p), A = h.C, spk = dt * 3; h.comT -= dt; h.calm = Math.max(0, (h.calm || 0) - dt);
    for (const q of h.dead) { q.t += dt; q.vy -= 18 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; if (q.y <= 0) { q.y = 0; if (!q.land) { q.land = q.t || .01; q.vy *= -.22; } else q.vy = 0; const f = Math.exp(-dt * 9); q.vx *= f; q.vz *= f; } if (q.t >= q.T) { q.pop = 1; S.ev('cowPuff', q); } } if (h.dead.some(q => q.pop)) h.dead = h.dead.filter(q => !q.pop);
    const want = boss ? H.BOSS : H.N; h.acc = A.length < want ? Math.min(2, h.acc + dt * H.RATE) : 0; while (h.acc >= 1 && A.length < want) { h.acc--; spawn(S); }
    h.ram -= dt; h.fr = (h.fr || 0) + 1; const n = A.length;
    for (let i = 0; i < n; i++) {
      const c = A[i], K = H.KIND[c.k]; c.t += dt; c.flash = Math.max(0, c.flash - dt * 7); c.sq = Math.max(0, c.sq - dt * 5); c.gt -= dt; if (c.kx || c.kz) { c.x += c.kx * dt; c.z += c.kz * dt; const f = Math.exp(-dt * 8); c.kx *= f; c.kz *= f; if (Math.abs(c.kx) + Math.abs(c.kz) < .2) c.kx = c.kz = 0; }
      const px = p.x - c.x, pz = p.z - c.z, pd = Math.hypot(px, pz) || 1; let sp = K.sp;
      /* 大公牛：低頭蓄力（地上有紅線），然後直直衝 */
      if (c.st === 'wind') { c.rot = angLerp(c.rot, Math.atan2(px, pz), dt * 3); if ((c.wt += dt) > 1) { c.st = 'ram'; c.wt = 0; } keep(c); continue; }
      if (c.st === 'ram') { c.wt += dt; c.x += Math.sin(c.rot) * 9 * dt; c.z += Math.cos(c.rot) * 9 * dt; c.walk += 9 * dt; c.spd = 9; if (pd < c.r + .55 && p.stun <= 0 && p.safe <= 0) { const hx = p.x + Math.sin(c.rot) * 1.2, hz = p.z + Math.cos(c.rot) * 1.2; p.x = hx; p.z = hz; if (p.hp > 1) { p.hp--; p.rg = 6; p.hurt = 1; p.stun = .35; p.safe = 3; S.ev('ouch', 0); } c.wt = 9; } if (c.wt > .75) { c.st = 'go'; } keep(c); continue; }
      if (c.k === 'bull' && h.ram <= 0 && inn && pd < 6 && pd > 2.2 && p.stun <= 0 && S.s.stage >= 2 && !boss) { h.ram = 13; c.st = 'wind'; c.wt = 0; c.rot = Math.atan2(px, pz); S.ev('cowRam', c); continue; }
      /* 平常：慢慢往主角旁邊靠，靠近了就停下來吃雪；半秒想一次要去哪 */
      if (c.gt <= 0) { c.gt = .5 + R() * .9; const a = R() * TAU, d = Math.sqrt(R()); if (inn) { const r = 1.9 + d * 6.2; c.gx = p.x + Math.sin(a) * r * 1.35; c.gz = p.z - 1.2 + Math.cos(a) * r; } else { /* 你還在營地裡：散開站，各自低頭吃草，一隻一隻看得清楚 */ c.gx = B[0] + Math.sin(a) * d * 12.5; c.gz = B[1] + .6 + Math.cos(a) * d * 9.5; c.gt += 2.5; } if (boss) { const bx = c.x - B[0], bz = c.z - B[1], bl = Math.hypot(bx, bz) || 1; if (bl < 7) { c.gx = B[0] + bx / bl * 9; c.gz = B[1] + bz / bl * 9; } } }
      let vx = c.gx - c.x, vz = c.gz - c.z; const gd = Math.hypot(vx, vz); if (gd > .5) { vx /= gd; vz /= gd; } else vx = vz = 0; if (pd > 9 && !boss) sp *= 2.1; if (boss) sp *= 1.5;
      const gap = c.r + (c.k === 'bull' ? 1.35 : .85); if (pd < gap) { vx -= px / pd * 2.4; vz -= pz / pd * 2.4; }
      /* 互相推開：三隻輪流算，中間慢慢轉過去，不會抖，手機省一點 */ if ((i + h.fr) % 3 === 0 || c.pu === undefined) { let ux = 0, uz = 0; for (let j = 0; j < n; j++) if (j !== i) { const q = A[j], ex = c.x - q.x, r = (c.r + q.r) * (inn ? 1.28 : 1.75); if (ex > r || ex < -r) continue; const ez = c.z - q.z; if (ez > r || ez < -r) continue; const e = ex * ex + ez * ez; if (e < r * r && e > 1e-6) { const m = Math.sqrt(e), k = (r - m) / r * 4; ux += ex / m * k; uz += ez / m * k; } } c.pu = ux; c.pw = uz; } const pk = Math.min(1, dt * 14); c.px += (c.pu - c.px) * pk; c.pz += (c.pw - c.pz) * pk; vx += c.px; vz += c.pz;
      const l = Math.hypot(vx, vz); if (l > .15) { const v = sp * Math.min(1, l); c.x += vx / l * v * dt; c.z += vz / l * v * dt; c.walk += v * dt; c.spd = v; c.rot = angLerp(c.rot, Math.atan2(vx, vz), Math.min(1, dt * 7)); } else { c.spd = 0; if (pd < 5) c.rot = angLerp(c.rot, Math.atan2(px, pz), Math.min(1, dt * 3)); } keep(c);
    }
    void spk;
  };
  /* ---- 隊員：各自找一頭，砍完換下一頭 ---- */
  const crew = (S, dt) => {
    const h = S.hd, B = home(), fz = S.frenzy > 0 ? 1.8 : 1; for (const f of S.fighters) {
      if (f.st !== 'run') continue; if (!f.cow || f.cow.hp <= 0 || !h.C.includes(f.cow)) { let b = null, bd = 1e9; for (const c of h.C) { if (c.hp <= 0) continue; const d = dist(f.x, f.z, c.x, c.z) + dist(c.x, c.z, B[0], B[1] + 4) * .45 + (c.who && c.who !== f && c.who.cow === c ? 2.5 : 0); if (d < bd) { bd = d; b = c; } } f.cow = b; if (b) b.who = f; }
      const c = f.cow; if (!c) continue; const g = S.isGun && S.isGun(f) || f.g, rch = (g ? 5.5 : 1) + c.r, inF = Lay.inF(f), d0 = dist(f.x, f.z, c.x, c.z); f.spd = 0; f.sl = 0;
      if (d0 > rch) { const q = inF ? [c.x, c.z] : Lay.way(f, c.x, c.z, S.s.pads), dx = q[0] - f.x, dz = q[1] - f.z, d = Math.hypot(dx, dz) || 1, v = 5 * fz ** .4, m = Math.min(d, v * dt); f.x += dx / d * m; f.z += dz / d * m; f.walk += m; f.spd = v; f.rot = angLerp(f.rot, Math.atan2(dx, dz), Math.min(1, dt * 10)); }
      else { f.rot = angLerp(f.rot, Math.atan2(c.x - f.x, c.z - f.z), Math.min(1, dt * 12)); f.cd -= dt * S.st.arate * fz; if (f.cd <= 0) { const n = f.n || 1; f.cd += BAL.armyT * (g ? 1.3 : 1) * (.9 + R() * .2); if (f.cd < 0) f.cd = .3; f.sw = 1; const B0 = MAP.beast; MAP.beast = [c.x, c.z]; h.one = c; if (g) S.ev('bang', { x: f.x, z: f.z, tx: c.x, ty: .7, tz: c.z, n: 1, crew: f }); try { S.hurt(S.ad() * n * (g ? 1.45 : 1) * S.mix(1), f.x, f.z, 1); } finally { h.one = null; MAP.beast = B0; } if (!S.b.herd) return; } }
    }
  };
  wrap('stepArmy', function (o, dt) {
    if (!HERD.on(this) || !this.b.herd) return o.call(this, dt); const b = this.b, st = b.st, F = this.fighters.slice(), P0 = F.map(f => [f.x, f.z, f.rot, f.walk]); b.st = 'graze'; try { o.call(this, dt); } finally { if (this.b === b) b.st = st; }
    F.forEach((f, i) => { if (f.st === 'run' && !f.kx) { [f.x, f.z, f.rot, f.walk] = P0[i]; f.cheer = -9; } }); crew(this, dt);
  });
  wrap('stepBeast', function (o, dt) {
    if (!HERD.on(this)) return o.call(this, dt); walk(this, dt); const b = this.b; if (b.herd) { b.cd = 9; b.ch = 0; aim(this); } o.call(this, dt);
  });
  /* 王在場時，主角還沒走到王旁邊就先砍身邊的牛：借一隻看不見的替身，不會扣到王的血 */
  wrap('stepPlayer', function (o, dt, inp) {
    if (!HERD.on(this)) return o.call(this, dt, inp); const h = this.hd, b = this.b, p = this.p; if (b.herd) { aim(this); return at(this, () => o.call(this, dt, inp)); }
    const W = this.wep(), B = home(), s = b.size, ex = (p.x - B[0]) / (2.5 * s + W.reach), ez = (p.z - B[1]) / (3 * s + W.reach); if (b.st === 'on' && ex * ex + ez * ez < 1.02 || !Lay.inF(p)) return o.call(this, dt, inp); const t = near(this, p.x, p.z, h.tg); if (!t || dist(p.x, p.z, t.x, t.z) > W.reach + 1.2) return o.call(this, dt, inp);
    const i = { ...b.info, boss: false, n: 0, rx: 1, bars: 1 }; h.tg = t; h.px = 1; this.b = { info: i, size: .16, hp: 1e9, max: 1, acc: 0, st: 'on', t: 9, z: t.z, cd: 9, flash: 0, punch: 0, atk: 0, lean: 0, ly: 1, sh: 0, name: '' }; MAP.beast = [t.x, t.z]; const hu = this.hurt; this.armor = this.breakBars = this.dropSlice = nil; this.layers = () => 1; this.noD = true;
    this.hurt = function (d, x, z, kind, far) { if (kind !== 0) return; cut(this, sweep(this), this.dmgOne ? d : d * (1 + this.st.powl), x, z, 3.6); this.ev('hit', { d, x, z, kind: 0, far }); };
    try { o.call(this, dt, inp); } finally { void hu; for (const k of ['armor', 'breakBars', 'dropSlice', 'layers', 'hurt']) undo(this, k); this.noD = false; this.b = b; MAP.beast = B; h.px = 0; }
  });

  /* ---- 一整片樹：長得快、一次砍到好幾棵 ---- */
  wrap('stepForest', function (o, dt) { if (HERD.on(this)) { const p = this.p; for (const t of this.trees) if (t.st === 'gone' && !t.king) { t.t += dt * (t.big ? 1.6 : 1.9); if (dist(p.x, p.z, t.x, t.z) < 1.5) t.t = Math.min(t.t, .2); } } return o.call(this, dt); });
  const TR = {}; wrap('stepPlayer', function (o, dt, inp) { if (!HERD.on(this) || this.region(this.p.x, this.p.z) !== 3) return o.call(this, dt, inp); const W = this.wep(), tr = W.tr; W.tr = TR[W.id] || (TR[W.id] = [tr[0] + .25, tr[1] + .75, tr[2] + 3, tr[3] + 1, ...tr.slice(4)]); try { return o.call(this, dt, inp); } finally { W.tr = tr; } });
  wrap('goal', function (o) {
    if (!(HERD.on(this) && this.b.herd)) return o.call(this); const g = at(this, () => o.call(this)); if (!g || g.k !== 'beast') return g;
    /* 原本的箭頭指在巨獸腳邊、照武器長短退後，牛群沒有巨獸那麼大，退太後面會站在門口打不到：改成指最近的那頭 */
    const p = this.p, W = this.wep(), c = near(this, p.x, p.z, null); if (!c) return g; const d = dist(p.x, p.z, c.x, c.z) || 1, k = Math.min(d, W.far ? Math.min(4, W.reach * .5) : 1.1) / d; return { ...g, x: c.x + (p.x - c.x) * k, z: c.z + (p.z - c.z) * k };
  });
  Object.assign(HERD, { spawn, near, sweep, home });
}

/* ================= 畫面 ================= */
if (typeof View !== 'undefined' && typeof CampLive !== 'undefined') {
  const L = NEST.L, V0 = View.prototype, wrap = (O, k, f) => { const o = O[k]; O[k] = function (...a) { return f.call(this, o, ...a); }; }, ease = k => { const q = k - 1; return 1 + 2.1 * q * q * q + 1.1 * q * q; };
  ICO.land = c => { for (const x of [14, 34]) ICO._p(c, '#b0764a', [x, 40, x + 7, 28, x + 14, 40, x + 14, 88, x, 88]); ICO._r(c, '#8a5636', 8, 56, 46, 10, 4); ICO._p(c, SUN, [56, 48, 72, 48, 72, 34, 96, 58, 72, 82, 72, 68, 56, 68]); };

  /* ---- 地形：只畫已經是你的地，還沒開的地方就是外面的雪坡 ---- */
  { const o = CampRun.theme; CampRun.theme = function (q) { const T = o.call(this, q); if (!q.nest) return T; const t0 = T.tint; return { ...T, per: { ...(T.per || {}), camp: 'none' }, tint: C => ({ ...(t0 ? t0(C) : {}), camp: q.cells.camp && q.cells.camp.nestC ? [C(0xe4e2f6), .85] : [C(0xf3dcc0), .9] }), low: ['cairn'] }; }; }
  { const o = CampWorld.scatter; CampWorld.scatter = function (q, ...a) { if (!q.nest) return o.call(this, q, ...a); const cells = {}; for (const k in q.cells) if (k !== 'camp') cells[k] = q.cells[k]; return o.call(this, { ...q, cells }, ...a); }; }
  { const o = CampLive.prototype.busy; CampLive.prototype.busy = function (x, z, r) { if (this.L.nest && r === 2.3) { const h = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1; if (h < .62 || [...NEST.LAND.map(q => q.at), [-1.9, 5.7], [-1.2, 3.4]].some(q => Math.hypot(q[0] - x, q[1] - z) < 2.6)) return true; } return o.call(this, x, z, r); }; }
  const LN = NEST.LAND.length, full = P => !!P['land' + LN]; /* 地形一開始就照最大的營地做好，推圍牆的時候不用重做，才不會頓一下 */
  { const o = CampWorld.rim; CampWorld.rim = function (q, d, ...a) { if (q && q.nestC && (d === 2.3 || d === 5.4)) return d === 2.3 ? [] : [[-6.45, 2.6, -1, 0]]; return o.call(this, q, d, ...a); }; }
  const sig = P => { let k = ''; for (const c in L.cells) { const n = Lay.need(c); if (!n || P[n]) k += c + ','; } return k + (full(P) ? 'F' : ''); };
  const slice = P => { const cells = {}, st = L.cells.street; for (const c in L.cells) { const n = Lay.need(c); if (!n || P[n]) cells[c] = L.cells[c]; } if (!full(P)) { const r = NEST.rect(LN); cells.camp = { ...L.cells.camp, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, h: r.z1 - r.z0, nestC: 1 }; } if (!cells.street) Object.defineProperty(cells, 'street', { value: st, enumerable: false }); return { ...L, cells, nest: 1, rp: null, links: L.links.filter(l => Lay.open(l, P)), gates: L.gates.filter(g => cells[g.cell]), zones: (L.zones || []).filter(z => !P.zg3 ? z.k !== 'ice' : 1) }; };
  { const o = CampRun.sync; CampRun.sync = function (V) {
    if (Lay.now !== L) { V.nk = ''; return o.call(this, V); } const P = V.sim.s.pads, k = sig(P); if (V.live && V.nk === k) return V.live;
    Lay.g.H.fill(0); const q = slice(P), y = V.cam.y; Lay.now = q; try { o.call(this, V); } finally { Lay.now = L; } const grew = V.nk && V.live; V.nk = k; if (grew) V.cam.y = y; V.nestT = null; return V.live;
  }; }

  /* ---- 圍牆和地板：自己畫，才能往外滑 ---- */
  const S1 = 1.6, tint = [[.93, .77, .58], [.96, .81, .62], [.90, .74, .55], [.95, .83, .66]], th = (i, j) => Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1;
  const tiles = r => { const o = []; for (let i = 0; ; i++) { const x = r.x0 + .55 + S1 / 2 + i * S1; if (x + S1 / 2 > r.x1 - .3) break; for (let j = 0; ; j++) { const z = r.z0 + .55 + S1 / 2 + j * S1; if (z + S1 / 2 > r.z1 - .3) break; o.push([x, z, tint[Math.floor(th(i, j) * 4)]]); } } return o; };
  const flat = (g, x, z, s, c) => { const o = g.p.length / 3, a = S1 * .47 * s, b = a * .74; for (const [u, v] of [[-b, -a], [b, -a], [a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b]]) g.v(x + u, .014, z + v, 0, 1, 0, c); for (let i = 1; i < 7; i++) g.i.push(o, o + i + 1, o + i); };
  const mesh = V => { const M = V.M; if (M.nsPost) return; const mk = (k, f, q) => { const g = new Geo(); f(g); M[k] = V.g.mesh(g, q); }, wd = hex(0xb0764a), wd2 = hex(0x8a5636), sn = hex(0xffffff);
    /* 圍牆和肉片一多就很重，都用省面的做法 */
    const bar = (g, w, h, d, c) => { for (const [a, b, e, s, k] of [[0, 1, 2, 1, .92], [0, 1, 2, -1, .8], [0, 2, 1, 1, 1.08], [2, 1, 0, 1, .9], [2, 1, 0, -1, .9]]) { const H = [w / 2, h / 2, d / 2], o = g.p.length / 3, n = [0, 0, 0]; n[e] = s; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = i * H[a]; p[b] = j * H[b]; p[e] = s * H[e]; g.v(...p, ...n, c.map(q => q * k)); } (a === 0 ? b === 1 ? s > 0 : s < 0 : s < 0) ? g.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : g.i.push(o, o + 2, o + 1, o, o + 3, o + 2); } };
    const meat = (g, N, top) => { const H = .062, cm = hex(0xe0484f), cf = hex(0xfff0e4), cz = hex(0xf6b79c), rd = (a, t) => { const q = .345 * (1 + .16 * Math.cos(a - .6) + .09 * Math.cos(2 * a + 1.1)); return [-.08 + (Math.sin(a) * q + .08) * t, .06 + (Math.cos(a) * q - .06) * t]; }, strip = (t0, y0, n0, c0, t1, y1, n1, c1) => { const o = g.p.length / 3; for (let i = 0; i <= N; i++) { const a = i / N * 6.28318, A = rd(a, t0), B = rd(a, t1), s = Math.sin(a), k = Math.cos(a); g.v(A[0], y0, A[1], s * (1 - Math.abs(n0)), n0, k * (1 - Math.abs(n0)), c0); g.v(B[0], y1, B[1], s * (1 - Math.abs(n1)), n1, k * (1 - Math.abs(n1)), c1); } for (let i = 0; i < N; i++) { const q = o + i * 2; g.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }; strip(1.02, H, .5, cf, 1.02, -H, -.4, cm.map((x, i) => (x + cf[i]) / 2)); strip(.84, H, 1, cf, 1.02, H, 1, cf); if (top) { strip(.24, H, 1, cm, .84, H, 1, cm); g.at(0, 0, 0, q => { const o = q.p.length / 3; q.v(-.08, H, .06, 0, 1, 0, cz); for (let i = 0; i <= N; i++) { const p = rd(i / N * 6.28318, .24); q.v(p[0], H, p[1], 0, 1, 0, cz); } for (let i = 0; i < N; i++) q.i.push(o, o + 1 + i, o + 2 + i); }); const o = g.p.length / 3; for (let i = 0; i < N; i++) { const p = rd(i / N * 6.28318, 1.02); g.v(p[0], -H, p[1], 0, -1, 0, cm); } for (let i = 1; i < N - 1; i++) g.i.push(o, o + i + 1, o + i); } };
    mk('nsSlice', g => meat(g, 10, 1)); mk('nsSliceS', g => meat(g, 14, 0), { cast: false }); M.nsSlice.shMesh = M.nsSliceS; for (const k of ['sliceS', 'nsSliceS']) if (M[k]) M[k].nf = 1;
    mk('nsPost', g => { g.lathe([[.17, 1.05], [.2, 0]], wd2, 6); g.at(0, 1.02, 0, q => q.lathe([[0, .25], [.19, .12], [.2, 0]], [sn, sn], 6)); }); mk('nsRail', g => { for (const y of [.42, .8]) g.at(0, y, 0, q => bar(q, 1, .15, .1, wd)); }); mk('nsTent', g => { const c = hex(0xffffff), h = 1.5, r = .98, P = [[-r, .02, r * .8], [r, .02, r * .8], [r, .02, -r * .8], [-r, .02, -r * .8]], R1 = [0, h, r * .72], R2 = [0, h, -r * .72], tri = (a, b2, d, n, q) => { const o = g.p.length / 3; for (const e of [a, b2, d]) g.v(e[0], e[1], e[2], n[0], n[1], n[2], q); g.i.push(o, o + 1, o + 2); }, n = r / Math.hypot(h, r), m = h / Math.hypot(h, r), dk = [.34, .28, .4]; tri(P[1], P[2], R2, [m, n, 0], c); tri(P[1], R2, R1, [m, n, 0], c); tri(P[3], P[0], R1, [-m, n, 0], c); tri(P[3], R1, R2, [-m, n, 0], c); tri(P[0], P[1], R1, [0, .1, 1], c.map(v => v * .86)); tri(P[2], P[3], R2, [0, .1, -1], c.map(v => v * .86)); tri([-.36, .03, r * .815], [.36, .03, r * .815], [0, 1.02, r * .775], [0, .1, 1], dk); });
    mk('nsTop', g => { g.at(0, 1.5, 0, q => q.box(.3, .16, 1.62, sn, .06, 1)); g.at(0, 1.2, .74, q => q.cyl(.05, .05, .8, wd2, 6)); }, { cast: false });
    /* 一疊幾十根的木頭、一排幾十把小刀的刀柄：只有幾個點大，用平的面就好 */
    { const bk = hex(0x9a6a48), bd = hex(0x7d5239), pi = hex(0xe8bf88), dk = hex(0x2a2740), gd = hex(0xffc94d); mk('nsLog', g => g.tf(x => x.rz(1.5708), q => { q.lathe([[.137, .36], [.137, -.36]], [bk, bk], 7); q.lathe([[0, .365], [.135, .36]], [pi, pi], 7); q.lathe([[.135, -.36], [0, -.365]], [pi, pi], 7); })); void bd;
      mk('nsHilt', g => { g.at(0, .02, 0, q => bar(q, .085, .34, .075, wd2)); g.at(0, .17, 0, q => bar(q, .11, .05, .09, gd)); g.at(.09, .57, .035, q => bar(q, .06, .06, .01, dk)); }); }
    mk('nsTile', g => flat(g, 0, 0, 1, [1, 1, 1]), { cast: false }); };
  HERD.mesh = mesh; /* 省面的肉片，別的營地也要用 */
  const live = V => { const A = V.nestA; if (!A) return { r: NEST.rect(NEST.lands(V.sim.s)), k: 1 }; const k = clamp((A.t - .18) / .95, 0, 1), e = k <= 0 ? 0 : ease(k), m = (a, b) => a + (b - a) * e; return { r: { x0: m(A.from.x0, A.to.x0), z0: A.from.z0, x1: m(A.from.x1, A.to.x1), z1: m(A.from.z1, A.to.z1) }, k }; };
  const STEP = 1.18; const fence = (V, r) => {
    const G = V.g, M = V.M, X = V.x, P = V.sim.s.pads, LK = L.links.filter(l => Lay.open(l, P)), gap = (x, z) => { for (const l of LK) if (Lay.sl(l, x, z) < .3) return true; return false; }, c = V.cam, vis = (x, z) => Math.abs(x - c.x) < V.hw * 1.35 + 2 && z > c.z - 28 && z < c.z + (V.nsWide > 0 ? 24 : 12);
    const run = (ax, az, bx, bz, low) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / STEP - .02)), ux = (bx - ax) / l, uz = (bz - az) / l, ry = ux > .5 ? 0 : 1.5708; let pv = true; for (let i = 0; i <= n; i++) { const d = Math.min(l, i * STEP), x = ax + ux * d, z = az + uz * d, g = gap(x, z); if (vis(x, z)) { if (!g) { X.reset().move(x, 0, z).scale(1, low, 1); G.draw(M.nsPost, X); if (!P['land' + LN]) { const b = BEAN[(i * 5 + Math.round(ax + az)) % BEAN.length & 7] || [1, .8, .4]; X.reset().move(x, 1.5 * low, z).scale(1.15); G.draw(V.M0.bulb, X, b[0], b[1], b[2], .75 + .25 * Math.sin(V.t * 2 + x + z)); } } if (!g && !pv) { const d0 = Math.min(l, (i - 1) * STEP), w = d - d0; if (w > .1) { X.reset().move(ax + ux * (d + d0) / 2, 0, az + uz * (d + d0) / 2).ry(ry).scale(w, low, 1); G.draw(M.nsRail, X); } } } pv = g; } };
    run(r.x0, r.z0, r.x1, r.z0, 1); run(r.x0, r.z0, r.x0, r.z1, .92); run(r.x1, r.z0, r.x1, r.z1, .92); run(r.x0, r.z1, r.x1, r.z1, .72);
  };
  wrap(V0, 'drawPets', function (o, s, t) {
    if (!NEST.on() || !this.live) return o.call(this, s, t); const S0 = this.sim, D0 = S0.D; if (!s.pads.zy && D0) { S0.D = null; try { o.call(this, s, t); } finally { S0.D = D0; } } else o.call(this, s, t); /* 練習場還沒開，稻草人先不出現 */ mesh(this); const G = this.g, X = this.x, A = this.nestA, q = live(this), n = NEST.lands(this.sim.s);
    const bake = r => { const g = new Geo(); for (const [x, z, c] of tiles(r)) flat(g, x, z, 1, c); return this.live.make(g, { cast: false }); };
    if (!this.nestT) this.nestT = { base: bake(A ? A.from : NEST.rect(n)), all: A ? null : 1, add: A ? tiles(A.to).filter(p => p[0] + S1 / 2 > A.from.x1 - .3 || p[1] + S1 / 2 > A.from.z1 - .3) : [] };
    const T = this.nestT; X.reset(); G.draw(T.base, X); if (A) for (const [x, z, c] of T.add) { const out = Math.max(x - A.from.x1, z - A.from.z1, 0), k = clamp((A.t - .3 - out * .075) / .3, 0, 1); if (k <= 0) continue; const e = ease(k); X.reset().move(x, .004 + (1 - k) * .5, z).scale(e, 1, e); G.draw(this.M.nsTile, X, ...c); }
    fence(this, q.r); NEST.camped(this.sim.s).forEach(([x, z], i, a) => { if (Math.abs(x - this.cam.x) > this.hw * 1.35 + 2 || Math.abs(z - this.cam.z) > 26) return; const k = i === a.length - 1 && this.nsUp ? clamp((this.t - this.nsUp) / .45, .01, 1) : 1, e = k < 1 ? ease(k) : 1, c = [[1, .62, .42], [.45, .78, .74], [1, .83, .42], [.72, .62, .92]][i % 4]; X.reset().move(x, 0, z).ry((th(i, 7) - .5) * .5).scale(1, e, 1); G.draw(this.M.nsTent, X, ...c); G.draw(this.M.nsTop, X); });
  });
  /* 牛群一次掉上百片肉：肉片換成省面的（遠看一樣），畫完換回來 */
  wrap(V0, 'render', function (o, ...a) { const M = this.M; if (!M.nsSlice || !HERD.on(this.sim)) return o.apply(this, a); for (const it of this.sim.items) if (it.rest && !it.ny) { it.ny = 1; it.y += .004 * (this.nyN = ((this.nyN || 0) + 1) % 11); } /* 疊在一起的肉差一點點高，才不會閃 */ const q = M.slice, s = M.sliceS; const lg = M.log, hl = M.clH; M.slice = M.nsSlice; M.sliceS = M.nsSliceS; M.log = M.nsLog; M.clH = M.nsHilt; try { return o.apply(this, a); } finally { M.slice = q; M.sliceS = s; M.log = lg; M.clH = hl; } });
  wrap(V0, 'render', function (o, ...a) { const k = this.nsWide > 0 ? Math.min(1, (3.8 - this.nsWide) / .7, this.nsWide / .7) : 0; if (!k) return o.apply(this, a); const z = this.zoom; this.zoom = z * (1 + .38 * k * k * (3 - 2 * k)); try { return o.apply(this, a); } finally { this.zoom = z; } });
  wrap(V0, 'update', function (o, dt) {
    if (this.nsWide > 0) this.nsWide -= dt; const A = this.nestA; if (A) { A.t += dt; const r = live(this), w = A.to.x1 > A.from.x1 ? 'x' : 'z'; if (r.k > 0 && r.k < .8) for (let i = 0; i < 3; i++) { const e = r.r, u = Math.random(); this.part({ x: w === 'x' ? e.x1 + .4 : lerp(e.x0, e.x1, u), y: .3, z: w === 'x' ? lerp(e.z0, e.z1, u) : e.z1 + .4, vx: w === 'x' ? 2.5 : (R() - .5) * 2, vy: 2 + R() * 3, vz: w === 'x' ? (R() - .5) * 2 : 2.5, g: 8, k: 10, s: .45 + R() * .6, c: [1, 1, 1], a: .9, life: .6, grow: .6 }); } if (!A.hit && r.k >= .55) { A.hit = 1; this.cam.shake = Math.max(this.cam.shake, .3); } if (A.t > 2.6) { this.nestA = null; this.nestT = null; } }
    return o.call(this, dt);
  });
  wrap(V0, 'on', function (o, e, d) {
    if (e === 'grow') { const S = this.sim, p = S.p, a = d.from, b = d.to; this.nestA = { t: 0, from: a, to: b }; this.nestT = null; const ex = b.x1 > a.x1; this.look = { x: ex ? (a.x1 + b.x1) / 2 - 1 : clamp(p.x, b.x0 + 5, b.x1 - 5), z: ex ? clamp(p.z, b.z0 + 4, b.z1 - 3) : (a.z1 + b.z1) / 2 - 1, t: 1.35 }; this.text(p.x, 3.2, p.z, '營地變大！', SUN, 30, 1.5); return; }
    if (e === 'nestJob') { this.texts = this.texts.filter(q => (q.s || q.t || q.str) !== '新員工報到！' && q.txt !== '新員工報到！'); /* 有人來接手：看他一眼，說清楚他接走什麼 */
      const S = this.sim, w = S.workers.find(q => q.role === d.id) || S.p; if (d.last) { const r = NEST.rect(NEST.lands(S.s)); this.look = { x: (r.x0 + r.x1) / 2 - 2, z: (r.z0 + r.z1) / 2 - 3, t: 3.6 }; this.nsWide = 3.8; for (const q of S.workers) this.burst(q.x, .4, q.z, 8, () => ({ vx: (R() - .5) * 3, vy: 4 + R() * 3, vz: (R() - .5) * 3, k: 14, s: .24, c: [1, .84, .36], add: .4, life: .9, g: 5 })); return; }
      this.look = { x: w.x, z: w.z + .6, t: 1.5 }; this.burst(w.x, .3, w.z, 8, i => ({ vx: Math.cos(i) * 1.6, vy: 3 + R() * 2, vz: Math.sin(i) * 1.6, k: 14, s: .22, c: [.6, .94, .78], add: .4, life: .7, g: 3 })); return; }
    if (e === 'tent') { const p = this.sim.p; if (d.more) this.nsUp = this.t; this.text(p.x, 3, p.z, NEST.STEP[d.u][3], d.more ? '#9af0c8' : SUN, 24, 1.3); for (const f of [p, ...this.sim.fighters.slice(0, 8)]) this.burst(f.x, .3, f.z, 6, i => ({ vx: Math.cos(i) * 1.2, vy: 3 + R() * 2, vz: Math.sin(i) * 1.2, k: 14, s: .22, c: [1, .84, .36], add: .4, life: .7, g: 3 })); return; }
    const r = o.call(this, e, d); if ((e === 'build' || e === 'hire') && NEST.on()) { const b = NEST.BUILD.find(q => q.id === d.id); if (b && b.give) for (const k of b.give) this.pops[k] = this.t; } return r;
  });
  if (typeof Sound !== 'undefined') wrap(Sound.prototype, 'play', function (o, e, d) { return e === 'grow' || e === 'nestAll' || e === 'nestJob' && d.last ? o.call(this, 'paceOpen', { area: 1 }) : e === 'tent' ? o.call(this, 'up') : o.call(this, e, d); });

  /* ---- 開局的介面：只有肉、木頭、一顆選單、巨獸頭上一條血 ---- */
  const calm = H => NEST.early(H.sim) && !(typeof WILD !== 'undefined' && WILD.inside(H.sim));
  /* 有人來接手的橫幅：五件事，接走一件亮一格 */
  const band = (H, c, w, y0) => { if (!H.nsB) return; const s = H.sim.s;
        const B = H.nsB, T2 = B.n === NEST.JOBS.length ? 5 : 3.4; const u = H.t - B.t0; if (u > T2) H.nsB = null; else {
          const a = Math.min(1, u / .2, (T2 - u) / .3), W = Math.min(330, w - 24), x = w / 2 - W / 2, y = y0 - (1 - a) * 18, k = NEST.JOBS.length, big = B.n === k; c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(53,47,99,.93)'; rr(c, x, y, W, 104, 22); c.fill(); c.strokeStyle = big ? SUN : 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.stroke(); H.T(c, B.a, w / 2, y + 27, 23, big ? SUN : '#fff', 'center', 900);
          NEST.JOBS.forEach((j, i) => { const on = !!s.pads[j], X = w / 2 + (i - (k - 1) / 2) * 52, now = on && j === B.id ? 1 + .25 * Math.max(0, 1 - u / .5) : 1; c.globalAlpha = a * (on ? 1 : .32); c.fillStyle = on ? '#5fcf8b' : 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(X, y + 69, 21 * now, 0, 7); c.fill(); H.I(c, j, X, y + 69, 30 * now); }); c.restore(); } }
  wrap(Hud.prototype, 'draw', function (o, c, w, h, dpr) {
    if (!calm(this)) { o.call(this, c, w, h, dpr); if (this.nsB && this.panel === null && !this.modal) { c.setTransform(dpr, 0, 0, dpr, 0, 0); band(this, c, w, h * .27); } return; } if (this.dpr !== dpr) { this.dpr = dpr; this.spClear(); } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); this.w = w; this.h = h; this.hits = []; const S = this.sim, s = S.s, T = this.safe.t + 10;
    this.title = this.pcB = null; if (this.nwq) this.nwq = []; this.toasts = this.toasts.filter(q => q.icon === 'heart' || q.icon === 'up' || q.icon === 'save'); this.fd = [];
    this.world(c, w, h); const x0 = 10 + (this.safe.l || 0), chip = (ic, v, y, k) => { const t = fmt(Math.floor(v)); this.font(c, 21, 900); const W = c.measureText(t).width + 52; this.pill(c, x0, y, W, 36, 'rgba(53,47,99,.72)'); this.I(c, ic, x0 + 20, y + 18, 32 * (1 + (k || 0) * .18)); this.T(c, t, x0 + 40, y + 19, 21, '#fff', 'left', 900); };
    chip('meat', this.shown, T, this.meatPop); if (s.pads.land1 || S.has('wood') > 0) chip('log', this.shownW || 0, T + 42);
    { const z = 42, X = w - z - 10 - (this.safe.r || 0); c.globalAlpha = .82; c.fillStyle = '#ffe3a3'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, X, T, z, z, 14); c.fill(); c.stroke(); this.I(c, 'mnmenu', X + z / 2, T + z / 2, 26); c.globalAlpha = 1; this.hit(X - 6, T - 6, z + 12, z + 12, () => { if (typeof NAV !== 'undefined') NAV.go(this, 'home'); }, { id: 'menu' }); }
    if (this.panel === null && !this.modal) {
      const b = S.b, i = b.info; if (!b.herd && (b.st === 'on' || b.st === 'enter' && b.t > .8)) { const f = clamp(b.hp / b.max, 0, 1); this.nbh = this.nbh === undefined || this.nbs !== s.stage ? f : this.nbh + (f - this.nbh) * .12; this.nbs = s.stage; const B = i.boss, W = B ? Math.min(210, w - 196) : 104, H = B ? 16 : 12, q = B ? [Math.max(w / 2, 130 + W / 2), T + 20] : this.P(MAP.beast[0], 4.6 * b.size, MAP.beast[1]); if (B || q[1] > T + 60 && q[0] > -40 && q[0] < w + 40) { const x = clamp(q[0], W / 2 + 6, w - W / 2 - 6) - W / 2, y = B ? q[1] - H / 2 : q[1]; c.fillStyle = INK; rr(c, x - 3, y - 3, W + 6, H + 6, H); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, x, y, W, H, H / 2); c.fill(); if (this.nbh > .02) { c.fillStyle = '#fff'; rr(c, x, y, Math.max(H, W * this.nbh), H, H / 2); c.fill(); } if (f > .01) { c.fillStyle = B ? '#ff5a4d' : '#5ecb4f'; rr(c, x, y, Math.max(H, W * f), H, H / 2); c.fill(); } if (B) this.I(c, 'crown', x - 4, y + H / 2, 30); } }
      const g = this.view.goal, tx = g && g.txt; if (tx !== this.ngT) { this.ngT = tx; const k = tx && tx.replace(/[\d.,萬億]+/g, ''); if (k !== this.ngK) { this.ngK = k; this.ngA = this.t; } } if (tx && s.seen.move && (s.time < 100 || this.t - this.ngA < 3.5) && !(i.boss && (b.st === 'on' || b.st === 'enter' && b.t > .8))) { this.font(c, 16, 900); const W = c.measureText(tx).width + 28, y = T + 2; this.pill(c, w / 2 - W / 2 + 8, y, W, 32, 'rgba(53,47,99,.72)'); this.T(c, tx, w / 2 + 8, y + 17, 16, '#fff', 'center', 900); }
      if (!s.seen.move) { const x = w / 2, y = h * .72, k = (this.t * .55) % 1, e = k < .7 ? 1 - Math.pow(1 - k / .7, 3) : 1; c.save(); c.globalAlpha = .92; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 44, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - e * 34, y, 19, 0, 7); c.fill(); this.T(c, this.keys ? '按住滑鼠拖曳，去砍樹' : '按住畫面拖曳，去砍樹', x, y + 74, 20, '#fff', 'center', 900, [INK, 6]); c.restore(); }
      for (const q of this.hits) q.soft = 1;
      band(this, c, w, T + 92);
    }
    this.drawJoy(c); this.pcP = null; if (this.nsB) for (const q of this.toasts) q.t = Math.min(q.t, .05); /* 有人接手的橫幅在的時候，別的提示排隊等，不要疊上去 */ else if (this.toasts.length) this.drawToasts(c, w, h); if (this.k > 0) this.drawPanel(c, w, h); if (this.modal) this.drawModal(c, w, h);
  });
  wrap(Hud.prototype, 'padTag', function (o, ...a) { if (calm(this)) { this.ptR = null; this.tagA = 0; return; } return o.apply(this, a); }); // 開局的踏板只看地上的數字
  if (typeof Game !== 'undefined') wrap(Game.prototype, 'on', function (o, e, d) { const r = o.call(this, e, d), H = this.hud; if (!this.view) return r; if ((e === 'grow' || e === 'tent') && this.dirty) this.dirty(); if (e === 'nestJob') { H.toasts = H.toasts.filter(q => q.icon !== d.id); H.nsB = d.last ? { n: 5, t: 0, a: '營地自己會動了', b: '搬、打、挖、送、砍，都有人做', i: 'up' } : { n: d.n, t: 0, a: NEST.SAY[d.id], b: '自動 ' + d.n + '／' + d.of + '，你去忙別的', i: d.id }; H.nsB.id = d.id; H.nsB.t0 = H.t; this.view.nsUp = this.view.t; } if (e === 'nestAll') { H.nsB = { n: 5, t: 0, a: '整座村子自己會動了', b: '有人賣、有人收、有人補，越堆越高', i: 'up', id: d.id, t0: H.t }; this.view.nsUp = this.view.t; } if (e === 'nestDone') { H.toasts = []; H.pcB = { t: 0, a: '升級攤開了', b: '站過去，想練哪一樣自己挑', i: 'up' }; } return r; });
}

/* ================= 野雪牛和樹林的樣子 ================= */
if (typeof View !== 'undefined' && typeof HERD !== 'undefined') {
  const V0 = View.prototype, wrap = (O, k, f) => { const o = O[k]; O[k] = function (...a) { return f.call(this, o, ...a); }; }, C = hex, W = [1, 1, 1];
  /* 雪原野獸：野牛（小牛、母牛、大公牛靠輪廓分）、雪山豬、捲角羊。身體是一條順順的管子，前半身深色長毛、後半身淺色短毛；腿另外畫才會跑 */
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), dk = (a, k) => a.map(v => v * k), INKC = C(0x2b2438), SN = C(0xfbfdff), SN2 = C(0xdfe6fb), HOOF = C(0x40313c), HORN = C(0xf7e6c4), HORN2 = C(0x6b5560), EYE = [1, 1, 1];
  const cat = (S, t) => { const q = t * (S.length - 1), k = Math.min(S.length - 2, Math.floor(q)), f = q - k, A = S[Math.max(0, k - 1)], B = S[k], D = S[k + 1], E = S[Math.min(S.length - 1, k + 2)]; return B.map((b, i) => .5 * (2 * b + (D[i] - A[i]) * f + (2 * A[i] - 5 * b + 4 * D[i] - E[i]) * f * f + (3 * b - A[i] - 3 * D[i] + E[i]) * f * f * f)); };
  /* S 每一站 [z, 頂, 底, 半寬]；lump 讓長毛有軟軟的起伏 */
  const loft = (g, S, n, m, col, lump) => {
    const P = (u, v) => { const [z, t, b, w] = cat(S, clamp(v, 0, 1)), a = u * 6.28318, y = (t + b) / 2, h = (t - b) / 2, k = 1 + (lump ? lump(a, z) : 0); return [Math.sin(a) * w * k, y + Math.cos(a) * h * k, z]; };
    /* 兩頭封起來，從屁股後面、倒下來都看不到洞 */
    for (const v of [0, 1]) { const o = g.p.length / 3; for (let i = 0; i < n; i++) { const p = P(i / n, v); g.v(...p, 0, .15, v ? 1 : -1, col(p[0], p[1], p[2], 0, v)); } for (let i = 1; i < n - 1; i++) v ? g.i.push(o, o + i + 1, o + i) : g.i.push(o, o + i, o + i + 1); }
    return g.grid(n, m, (u, v) => { const p = P(u, v), e = .012, v2 = Math.min(1, v + e), v1 = Math.max(0, v - e), A = P(u - e, v < .02 ? .03 : v > .98 ? .97 : v), B = P(u + e, v < .02 ? .03 : v > .98 ? .97 : v), D = P(u, v1), E = P(u, v2), du = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], dv = [E[0] - D[0], E[1] - D[1], E[2] - D[2]]; let N = [dv[1] * du[2] - dv[2] * du[1], dv[2] * du[0] - dv[0] * du[2], dv[0] * du[1] - dv[1] * du[0]]; if (v < .01) N = [0, .15, -1]; if (v > .99) N = [0, .1, 1]; return [...p, ...N]; }, (u, v, q) => col(q[0], q[1], q[2], u, v));
  };
  const disc = (g, x, y, z, r, nx, ny, nz, c, n = 7, sy = 1.15) => { const l = Math.hypot(nx, ny, nz), N = [nx / l, ny / l, nz / l], U0 = Math.hypot(N[2], N[0]) || 1, U = [N[2] / U0, 0, -N[0] / U0], W2 = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]], o = g.p.length / 3; for (let i = 0; i < n; i++) { const a = i / n * 6.28318, p = Math.cos(a) * r, q = Math.sin(a) * r * sy; g.v(x + U[0] * p + W2[0] * q, y + U[1] * p + W2[1] * q, z + U[2] * p + W2[2] * q, ...N, c); } for (let i = 1; i < n - 1; i++) g.i.push(o, o + i, o + i + 1); };
  /* 大眼睛：白底、黑眼珠、亮點，朝前上方，從遊戲的鏡頭看得到 */
  const eyes = (g, x, y, z, r, out = .75) => { for (const e of [-1, 1]) { const n = [e * out, .62, .8], l = Math.hypot(...n), k = i => [e * x + n[0] / l * i, y + n[1] / l * i, z + n[2] / l * i]; disc(g, ...k(.004), r, ...n, EYE, 8); disc(g, ...k(.012), r * .66, ...n, INKC, 7); const q = k(.02); disc(g, q[0] - r * .22, q[1] + r * .26, q[2], r * .24, ...n, EYE, 5, 1); } };
  /* 一坨一坨的雪：邊緣圓圓的、中間鼓起來 */
  const clump = (g, x, y, z, rx, rz, h, sd, n = 11) => { g.at(x, y, z, q => q.grid(n, 2, (u, v) => { const a = u * 6.28318, k = 1 + .1 * Math.sin(a * 3 + sd) + .05 * Math.sin(a * 2 + sd * 2), r = (v > .9 ? 1 : v * 1.35) * k, y1 = v > .9 ? -h * .9 : v > .1 ? h * .72 : h; return [Math.sin(a) * r * rx, y1, Math.cos(a) * r * rz, Math.sin(a) * v, 1.15 - v * .9, Math.cos(a) * v]; }, (u, v) => v > .9 ? SN2 : SN)); };
  const horns = (g, P, c0 = HORN, c1 = HORN2, s = 5) => { for (const e of [-1, 1]) g.tube(P.map(q => [q[0] * e, q[1], q[2], q[3]]), (u, v) => mix(c1, c0, Math.min(1, v * 1.7)), s); };
  const nose = (g, y, z, rx, ry, rz, c, d) => { g.at(0, y, z, q => q.ball(rx, ry, rz, c, 7)); for (const e of [-1, 1]) disc(g, e * rx * .42, y + ry * .35, z + rz * .92, rx * .2, e * .25, .45, 1, d, 5, .8); };
  const ears = (g, x, y, z, l, c, dr = .5) => { for (const e of [-1, 1]) g.at(e * x, y, z, q => q.tf(k => k.rz(-e * dr).ry(-e * .3), v => v.ball(l, l * .32, l * .55, c, 5))); };
  /* 長毛的邊界是一撮一撮的，不是一條直線 */
  const coat = (F, D, z0, lt) => (x, y, z) => { const a = Math.atan2(x, y - .5), k = clamp((z - z0 - .07 * Math.sin(a * 5) + (.5 - y) * .12) / .1, 0, 1), c = mix(F, D, k); return dk(c, .82 + .26 * clamp((y - .2) / .6, 0, 1) + (lt || 0)); }, shag = (z0, k) => (a, z) => z > z0 ? k * Math.sin(a * 6 + z * 9) * clamp((z - z0) * 5, 0, 1) : 0;
  const KIN = {
    cow: { F: C(0xc98a55), D: C(0x7d4a35), hip: [.14, .36, -.42, .24], leg: [.36, .085], far: 1, build(g, lo, sw) {
      const F = this.F, D = this.D, n = lo ? 6 : 10;
      loft(g, [[-.7, .6, .52, .05], [-.64, .75, .4, .19], [-.42, .82, .31, .27], [-.12, .85, .3, .28], [.12, 1.02, .26, .33], [.32, 1.06, .2, .36], [.5, .93, .24, .31], [.64, .74, .36, .2]], n, lo ? 5 : 8, coat(F, D, .02), lo ? null : shag(.05, .045));
      loft(g, [[.46, .8, .3, .16], [.56, .87, .27, .25], [.74, .82, .24, .25], [.9, .64, .22, .17], [.99, .5, .27, .1]], lo ? 5 : 8, lo ? 2 : 5, (x, y, z) => dk(z > .82 ? mix(D, [.93, .74, .6], .5) : D, y > .6 ? 1.12 : .95)); nose(g, .4, .97, .125, .1, .07, C(0xf3b9a2), C(0x7d3f45));
      horns(g, lo ? [[.18, .74, .62, .075], [.42, .82, .62, .055], [.42, 1.06, .68, .01]] : [[.17, .73, .62, .08], [.34, .74, .6, .075], [.46, .84, .61, .055], [.47, .98, .65, .035], [.4, 1.1, .7, .008]], HORN, HORN2, lo ? 3 : 5); if (lo) { for (const [z, q] of [[-.42, F], [.24, D]]) for (const e of [-1, 1]) g.at(e * .14, .4, z, v => v.tf(k => k.rx((e > 0) === (z > 0) ? sw : -sw), w => w.at(0, -.4, 0, u => u.lathe([[.095, .4], [.07, .09]], q, 3).lathe([[.07, .09], [.08, 0]], HOOF, 3)))); for (const e of [-1, 1]) { disc(g, e * .2, .68, .85, .085, e * .7, .6, .8, EYE, 5); disc(g, e * .209, .688, .861, .058, e * .7, .6, .8, INKC, 5); }; clump(g, .03, 1.03, .18, .19, .18, .06, 1, 5); return; }
      eyes(g, .205, .665, .82, .078); ears(g, .3, .64, .56, .13, dk(D, 1.25)); for (const [x, y, z, r] of [[0, .87, .66, .15], [-.1, .84, .72, .1], [.11, .85, .7, .1]]) g.at(x, y, z, q => q.ball(r, r * .75, r * 1.05, dk(D, 1.3), 5)); g.at(0, .2, .56, q => q.ball(.13, .16, .13, dk(D, .85), 5));
      clump(g, .02, 1.04, .17, .17, .16, .05, 1, 9); clump(g, -.13, .97, .0, .08, .08, .035, 3, 6); g.tube([[0, .7, -.66, .035], [0, .52, -.78, .03], [0, .34, -.78, .07], [0, .22, -.76, .01]], (u, v) => v > .5 ? D : F, 4); } },
    calf: { F: C(0xf2bb7c), D: C(0xc97a48), hip: [.17, .3, -.24, .2], leg: [.3, .09], build(g) {
      const F = this.F, D = this.D; loft(g, [[-.5, .54, .42, .06], [-.44, .7, .28, .21], [-.2, .76, .2, .29], [.12, .77, .2, .3], [.34, .7, .26, .24], [.42, .6, .36, .14]], 10, 7, (x, y, z) => mix(dk(F, .84 + .26 * clamp((y - .25) / .45, 0, 1)), [1, .93, .82], clamp((.36 - y) * 6, 0, .7)));
      g.at(0, .78, .46, q => q.ball(.32, .29, .29, D, 10)); g.at(0, .66, .68, q => q.ball(.19, .14, .12, C(0xffdfc4), 7)); for (const e of [-1, 1]) disc(g, e * .07, .72, .786, .028, 0, .5, 1, C(0x8a4a48), 5); eyes(g, .165, .87, .665, .09, .5); ears(g, .37, .82, .42, .15, D, .1); for (const e of [-1, 1]) g.at(e * .15, 1.02, .42, q => q.cone(.05, .1, HORN, 4));
      g.at(0, 1.04, .52, q => q.ball(.14, .08, .14, dk(F, 1.08), 5)); clump(g, 0, .77, -.1, .16, .17, .05, 2, 8); g.tube([[0, .62, -.46, .035], [0, .68, -.6, .03], [0, .56, -.68, .06]], F, 4); } },
    bull: { F: C(0x8a5a4a), D: C(0x3f2b36), hip: [.165, .36, -.44, .26], leg: [.36, .105], build(g) {
      const F = this.F, D = this.D; loft(g, [[-.72, .58, .5, .05], [-.66, .74, .38, .19], [-.44, .8, .3, .27], [-.14, .9, .27, .31], [.1, 1.18, .2, .41], [.3, 1.26, .12, .45], [.5, 1.08, .14, .4], [.66, .8, .3, .25]], 14, 12, coat(F, D, -.06), shag(-.02, .06));
      loft(g, [[.46, .8, .24, .2], [.6, .9, .2, .3], [.78, .84, .18, .3], [.95, .62, .16, .2], [1.05, .46, .22, .12]], 9, 6, (x, y, z) => dk(z > .88 ? mix(D, [.85, .62, .55], .45) : D, y > .6 ? 1.2 : 1)); nose(g, .35, 1.03, .15, .115, .08, C(0xd99a90), C(0x5a2b38));
      horns(g, [[.2, .8, .66, .12], [.46, .78, .62, .115], [.68, .92, .64, .085], [.7, 1.16, .72, .05], [.56, 1.34, .82, .008]], C(0xfff0cf), C(0x7a5a5c), 7); eyes(g, .245, .68, .87, .07); for (const e of [-1, 1]) g.at(e * .23, .775, .86, q => q.tf(k => k.rz(-e * .45).ry(e * .5), v => v.box(.2, .06, .08, dk(D, .8), .02, 1)));
      ears(g, .36, .62, .58, .14, dk(D, 1.3)); for (const [x, y, z, r] of [[0, .94, .68, .2], [-.15, .9, .74, .12], [.15, .9, .74, .12]]) g.at(x, y, z, q => q.ball(r, r * .75, r, dk(D, 1.35), 7)); g.at(0, .14, .66, q => q.ball(.15, .2, .15, dk(D, .85), 7)); for (const e of [-1, 1]) for (const z of [.2, .46]) g.at(e * .36, .2, z, q => q.ball(.1, .17, .13, dk(D, .9), 6));
      clump(g, .04, 1.235, .22, .24, .2, .06, 2, 10); clump(g, -.19, 1.12, .1, .13, .12, .05, 5, 7); clump(g, -.05, .82, -.34, .14, .15, .045, 1, 7); g.tube([[0, .7, -.68, .04], [0, .5, -.82, .035], [0, .3, -.82, .09], [0, .16, -.8, .01]], (u, v) => v > .5 ? D : F, 5); } },
    boar: { F: C(0xd9694a), D: C(0x8a3838), hip: [.13, .24, -.26, .22], leg: [.24, .065], build(g) {
      const F = this.F, D = this.D; loft(g, [[-.52, .46, .38, .05], [-.45, .6, .24, .18], [-.2, .68, .18, .25], [.1, .72, .17, .27], [.34, .66, .18, .24], [.52, .54, .2, .16], [.66, .44, .22, .11]], 11, 9, (x, y, z) => dk(F, .8 + .32 * clamp((y - .2) / .5, 0, 1)));
      nose(g, .33, .69, .115, .105, .05, C(0xffb6a8), C(0x8c3b48)); for (let i = 0; i < 5; i++) g.at(0, .66 + Math.sin(i / 4 * 3.14) * .05, .3 - i * .15, q => q.tf(k => k.rx(-.5), v => v.lathe([[0, .16], [.07, .02], [0, -.05]], D, 5)));
      eyes(g, .13, .56, .47, .062, .8); ears(g, .17, .7, .32, .1, D, -.7); horns(g, [[.09, .28, .62, .035], [.17, .3, .7, .032], [.18, .42, .73, .006]], [1, .98, .9], C(0xe8d3b0), 4); clump(g, .02, .7, -.12, .13, .15, .06, 3, 7); g.tube([[0, .5, -.5, .025], [.05, .58, -.58, .02], [-.03, .62, -.6, .012]], D, 4); } },
    ram: { F: C(0xf3eefc), D: C(0x6f6388), hip: [.15, .3, -.24, .22], leg: [.3, .055], build(g) {
      const F = this.F, D = this.D; g.at(0, .55, -.03, q => q.grid(13, 8, (u, v) => { const a = u * 6.28318, b = v * 3.14159, sb = Math.sin(b), k = 1 + .075 * Math.sin(a * 6) * sb * (v > .5 ? 1 : -1) + .05 * Math.sin(b * 7), x = Math.sin(a) * sb, y = Math.cos(b), z = Math.cos(a) * sb; return [x * .33 * k, y * .32 * k, z * .46 * k, x / .33, y / .32, z / .46]; }, (u, v) => dk(F, 1.02 - v * .2)));
      loft(g, [[.3, .8, .56, .1], [.4, .84, .5, .15], [.54, .78, .44, .14], [.66, .62, .42, .08]], 8, 5, () => D); eyes(g, .125, .7, .53, .062, .8); for (const e of [-1, 1]) disc(g, e * .03, .54, .675, .018, 0, .3, 1, INKC, 5); g.at(0, .85, .4, q => q.ball(.15, .1, .15, F, 7)); ears(g, .22, .66, .4, .1, D);
      horns(g, [[.1, .84, .38, .07], [.24, .9, .28, .07], [.36, .78, .22, .06], [.37, .62, .32, .05], [.32, .6, .46, .035], [.34, .7, .52, .008]], C(0xf2cf8e), C(0x9a7350), 6); g.at(0, .62, -.5, q => q.ball(.09, .08, .08, F, 5)); } },
  };
  /* ---- 省著畫 ----
     手機上一隻野獸大概 50～80 點寬，細的模只有主角旁邊那幾隻看得出來。其他用下面這份：輪廓、毛色、臉、角、雪都在，腿跟身體做成一個模。
     影子全部共用一個低面數的替身（shade），整群只多一次呼叫 */
  const legsLo = (g, K, sw) => { const [hx, hy, zb, zf] = K.hip, r = K.leg[1]; for (const [z, q, a] of [[zb, K.F, 1], [zf, K.D, -1]]) for (const e of [-1, 1]) g.at(e * hx, hy + .04, z, v => v.tf(k => k.rx(e * a * sw), w => w.at(0, -hy - .04, 0, u => { u.lathe([[r * 1.15, hy + .04], [r * .85, .08]], q, 3); u.lathe([[r * .9, .1], [r, 0]], HOOF, 3); }))); };
  const eyesLo = (g, x, y, z, r, out = .75) => { for (const e of [-1, 1]) { disc(g, e * x, y, z, r, e * out, .62, .8, EYE, 7); disc(g, e * (x + .008), y + .008, z + .01, r * .63, e * out, .62, .8, INKC, 6); } };
  const LOB = {
    cow(g, F, D) { loft(g, [[-.68, .62, .5, .07], [-.6, .77, .37, .21], [-.3, .84, .3, .28], [.02, .92, .28, .3], [.24, 1.06, .22, .36], [.48, .95, .25, .32], [.64, .74, .36, .2]], 8, 6, coat(F, D, .02)); loft(g, [[.46, .8, .3, .16], [.58, .87, .26, .26], [.76, .81, .24, .25], [.99, .54, .24, .12]], 6, 3, (x, y, z) => dk(z > .85 ? mix(D, [.93, .74, .6], .7) : D, y > .6 ? 1.12 : .95)); horns(g, [[.18, .74, .62, .075], [.38, .75, .61, .065], [.47, .9, .63, .045], [.41, 1.08, .69, .008]], HORN, HORN2, 3); eyesLo(g, .205, .67, .83, .08, .75); for (const [x, y, z, r] of [[-.07, .86, .67, .14], [.1, .87, .68, .12]]) g.at(x, y, z, q => q.ball(r, r * .75, r, dk(D, 1.3), 5)); g.at(0, .47, .97, q => q.ball(.12, .09, .06, C(0xf3b9a2), 5)); clump(g, .02, 1.035, .17, .18, .17, .06, 1, 7); },
    calf(g, F, D) { loft(g, [[-.5, .54, .42, .06], [-.4, .72, .26, .23], [-.1, .77, .2, .3], [.2, .74, .22, .28], [.42, .6, .36, .14]], 7, 4, (x, y, z) => mix(dk(F, .84 + .26 * clamp((y - .25) / .45, 0, 1)), [1, .93, .82], clamp((.36 - y) * 6, 0, .7))); g.at(0, .78, .46, q => q.ball(.32, .29, .29, D, 7)); g.at(0, .66, .68, q => q.ball(.19, .14, .12, C(0xffdfc4), 5)); eyesLo(g, .175, .88, .69, .095, .5); g.at(0, 1.04, .52, q => q.ball(.14, .08, .14, dk(F, 1.08), 5)); for (const e of [-1, 1]) g.at(e * .3, .84, .42, q => q.tf(k => k.rz(-e * 1.45), v => v.cone(.09, .24, D, 3))); clump(g, 0, .77, -.1, .16, .17, .05, 2, 6); },
    boar(g, F, D) { loft(g, [[-.52, .46, .38, .05], [-.42, .62, .22, .2], [-.05, .7, .17, .27], [.34, .66, .18, .24], [.52, .54, .2, .16], [.66, .44, .22, .11]], 7, 5, (x, y, z) => dk(F, .8 + .32 * clamp((y - .2) / .5, 0, 1))); disc(g, 0, .33, .72, .12, 0, .12, 1, C(0xffb6a8), 6, .95); for (const e of [-1, 1]) disc(g, e * .045, .345, .735, .024, 0, .12, 1, C(0x8c3b48), 4); for (let i = 0; i < 3; i++) g.at(0, .67, .22 - i * .24, q => q.tf(k => k.rx(-.5), v => v.lathe([[0, .17], [.09, 0]], D, 3))); eyesLo(g, .135, .57, .49, .066, .8); for (const e of [-1, 1]) g.at(e * .15, .62, .3, q => q.tf(k => k.rz(-e * .45), v => v.cone(.07, .2, D, 3))); for (const e of [-1, 1]) g.at(e * .15, .27, .66, q => q.tf(k => k.rz(-e * .3).rx(.3), v => v.cone(.035, .17, [1, .98, .9], 3))); clump(g, .02, .69, -.12, .13, .15, .06, 3, 5); },
    ram(g, F, D) { g.at(0, .55, -.03, q => q.grid(9, 5, (u, v) => { const a = u * 6.28318, b = v * 3.14159, sb = Math.sin(b), k = 1 + .08 * Math.sin(a * 4) * sb, x = Math.sin(a) * sb, y = Math.cos(b), z = Math.cos(a) * sb; return [x * .33 * k, y * .32 * k, z * .46 * k, x / .33, y / .32, z / .46]; }, (u, v) => dk(F, 1.02 - v * .2))); loft(g, [[.3, .8, .56, .1], [.44, .83, .48, .15], [.66, .62, .42, .08]], 6, 2, () => D); eyesLo(g, .128, .7, .54, .066, .8); g.at(0, .85, .4, q => q.ball(.15, .1, .15, F, 5)); horns(g, [[.1, .84, .38, .07], [.32, .86, .24, .07], [.38, .62, .32, .055], [.34, .68, .5, .008]], C(0xf2cf8e), C(0x9a7350), 4); },
    bull(g, F, D) { loft(g, [[-.72, .58, .5, .05], [-.62, .76, .36, .22], [-.3, .85, .28, .3], [.0, 1.06, .23, .38], [.26, 1.26, .12, .45], [.5, 1.08, .14, .4], [.66, .8, .3, .25]], 9, 7, coat(F, D, -.06)); loft(g, [[.46, .8, .24, .2], [.68, .9, .18, .31], [.9, .7, .16, .24], [1.05, .46, .22, .12]], 7, 3, (x, y, z) => dk(z > .88 ? mix(D, [.85, .62, .55], .45) : D, y > .6 ? 1.2 : 1)); nose(g, .35, 1.03, .15, .115, .08, C(0xd99a90), C(0x5a2b38)); horns(g, [[.2, .8, .66, .12], [.52, .8, .62, .11], [.7, 1.02, .67, .07], [.58, 1.33, .82, .008]], C(0xfff0cf), C(0x7a5a5c), 5); eyesLo(g, .25, .69, .88, .072); for (const [x, y, z, r] of [[0, .94, .68, .2], [-.15, .9, .74, .12], [.15, .9, .74, .12]]) g.at(x, y, z, q => q.ball(r, r * .75, r, dk(D, 1.35), 5)); g.at(0, .14, .66, q => q.ball(.15, .2, .15, dk(D, .85), 5)); clump(g, .04, 1.235, .22, .24, .2, .06, 2, 7); clump(g, -.19, 1.12, .1, .13, .12, .05, 5, 5); clump(g, -.05, .82, -.34, .14, .15, .045, 1, 5); g.tube([[0, .7, -.68, .04], [0, .5, -.82, .035], [0, .2, -.82, .07]], (u, v) => v > .7 ? D : F, 3); },
  };
  /* 影子的替身：一個身體、一顆頭、四條腿，照每種的寬、高、長拉一拉（比身體小一點點，才不會把自己的背照黑） */
  const shade = g => { loft(g, [[-.5, .7, .5, .08], [-.3, .78, .34, .33], [.12, .96, .3, .46], [.42, .8, .3, .26]], 5, 3, () => W); for (const e of [-1, 1]) for (const z of [-.3, .2]) g.at(e * .24, 0, z, q => q.lathe([[.12, .45], [.1, 0]], W, 3)); }, SHD = { cow: [.64, .98, 1.56, .12], calf: [.66, .96, 1.18, .12], bull: [.9, 1.12, 1.68, .14], boar: [.51, .68, 1.06, .06], ram: [.64, .86, 1.06, .06] };
  /* 噴出來的小肉丁：只有十幾個點大，圓角看不出來，改成平的切面 */
  if (typeof IMP !== 'undefined' && IMP.make) { const bx = (g, w, h, d, c) => g.slab([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, c); IMP.make.meat = () => { const g = new Geo(); bx(g, .34, .22, .3, C(0xe8505a)); g.at(0, .1, 0, q => bx(q, .35, .08, .31, C(0xffe6d2))); return g; }; }
  /* 每種的顏色再稍微偏一點，才不會每頭都一樣 */
  const TINT = { cow: [[1, 1, 1], [1.4, 1.52, 1.66], [.68, .66, .74]], calf: [[1, 1, 1], [1.08, 1.05, 1.06], [.92, .86, .84]], bull: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], boar: [[1, 1, 1], [.88, .84, .9], [1.06, 1.12, 1.1]], ram: [[1, 1, 1], [1, .96, .88], [.88, .92, 1]] };
  const pine = g => { for (const [y, r, h] of [[.62, 1.12, 1.5], [1.5, .88, 1.35], [2.3, .62, 1.3]]) g.at(0, y, 0, q => q.lathe([[r * .5, h * .5], [r, .04], [0, .1]], [W, [.74, .74, .74]], 7)); }, tip = g => { g.at(0, 2.3, 0, q => q.lathe([[0, 1.3], [.31, .64]], SN, 7)); g.at(0, 1.5, 0, q => q.lathe([[.34, .92], [.46, .66]], SN, 7)); g.lathe([[.16, .7], [.19, 0]], C(0x8a5636), 5); };
  const M = V => { const m = V.M; if (m.hdLeg) return m; const mk = (k, f, o) => { const g = new Geo(); f(g); m[k] = V.g.mesh(g, o); }; for (const k in KIN) mk('hd_' + k, g => KIN[k].build(g, 0)); for (const [k, w] of [['hdFar', .38], ['hdFar2', -.38]]) mk(k, g => { LOB.cow(g, KIN.cow.F, KIN.cow.D); legsLo(g, KIN.cow, w); }); for (const k in LOB) if (k !== 'cow') mk('hdLo_' + k, g => { LOB[k](g, KIN[k].F, KIN[k].D); legsLo(g, KIN[k], .3); });
    { const g = new Geo(), t = new Geo(); shade(g); for (let i = 0; i < 3; i++) t.v(0, .5, 0, 0, 1, 0, W); t.i.push(0, 1, 2); const q = m.hdShade = V.g.mesh(t); q.shMesh = V.g.mesh(g); q.cast = true; q.r = .75; q.cy = .5; for (const k in m) if (/^hd(_|Lo_|Far)/.test(k)) m[k].cast = false;
      /* 省面肉片的影子換成一塊七角餅 */ const d = new Geo(); d.lathe([[.34, .06], [.34, -.06]], W, 7); HERD.mesh(V); m.nsSlice.shMesh = V.g.mesh(d); } mk('hdLeg', g => g.at(0, -1, 0, q => q.lathe([[0, 1.3], [1.05, .96], [.86, .24], [1, 0], [0, 0]], [W, W, HOOF, HOOF], 5)), { cast: false }); mk('hdPine', pine); mk('hdTip', tip, { cast: false }); return m; };

  /* 畫一隻：o = { rx 低頭／後仰, rz 側傾, sq 壓扁, f 閃白, w 腳步, run 步伐大小 }
     細的模只給離主角最近的（大約 HERD.LOD.FINE 隻，範圍自己放大縮小）；飛在半空中、貼在鏡頭前的也用細的 */
  const LOD = HERD.LOD = { on: true, FINE: 9, r: 5, n: 0, f: 0, x: 0, z: 0, tick(V) { const q = this, p = V.sim.p, c = V.cam, near = dist(p.x, p.z, c.x, c.z) < 12; q.hot = q.n > q.FINE + 6; { const h = V.sim.hd, d = q.d || (q.d = []); d.length = 0; /* 只要知道第十近的有多遠：手上留最近的十個就好，不用兩百頭全部排隊 */ const N = q.FINE + 1; let n = 0; if (h) for (const k of h.C) { const v = (k.x - q.x) * (k.x - q.x) + (k.z - q.z) * (k.z - q.z); n++; if (d.length === N && v >= d[N - 1]) continue; let i = d.length < N ? d.length : N - 1; while (i > 0 && d[i - 1] > v) { d[i] = d[i - 1]; i--; } d[i] = v; } const w = clamp(n > q.FINE ? Math.sqrt(d[q.FINE]) : 14, 2.2, 14); q.r += clamp((w - q.r) * .06, -.3, .05); } /* 剛好讓最近的九隻用細的 */ q.n = 0; q.f++; V.M.slice = V.M.nsSlice; V.M.sliceS = V.M.nsSliceS; /* 有牛群的地方，肉片都用省面的 */ /* 看的是主角附近；主角不在畫面裡就看鏡頭中間 */ q.x = near ? p.x : c.x; q.z = near ? p.z : c.z; } }, BASE = new Float32Array(12);
  const draw = (V, c, x, y, z, rot, s, o = {}) => {
    const m = M(V), X = V.x, G = V.g, K = KIN[c.k], ex = x - LOD.x, ez = z - LOD.z, R0 = LOD.r + (c.lo ? -.7 : .7) + (c.k === 'bull' ? 1.6 : 0), lo = c.lo !== undefined && LOD.f - c.lf < (LOD.hot && !c.lo ? 30 : 70) ? c.lo : ex * ex + ez * ez > R0 * R0, far = LOD.on && y < 2.5 && lo, /* 遠近的樣子留一點緩衝，站在交界不會一直跳 */ q = o.sq || 0, T = c.tn || TINT[c.k][c.v || 0], f = o.f || 0, sx = s * (1 + q * .22), sy = s * (1 - q * .3), rx = o.rx || 0, rz = o.rz || 0;
    if (lo !== c.lo) { c.lo = lo; c.lf = LOD.f; } /* 換過就先待 40 格，跑來跑去才不會一直換樣子 */ if (!far) LOD.n++; X.reset().move(x, y, z).ry(rot); if (rx) X.move(0, .45 * s, 0).rx(rx).move(0, -.45 * s, 0); if (rz) X.move(0, .3 * s, 0).rz(rz).move(0, -.3 * s, 0); BASE.set(X.m); const h = SHD[c.k];
    X.scale(sx, sy, sx); G.draw(far ? c.k === 'cow' ? o.run > .15 && Math.sin(o.w || 0) < 0 ? m.hdFar2 : m.hdFar : m['hdLo_' + c.k] : m['hd_' + c.k], X, T[0], T[1], T[2], f);
    if (!far) { const [hx, hy, zb, zf] = K.hip, [L, r] = K.leg, run = o.run || 0, w = o.w || 0; for (let i = 0; i < 4; i++) { const e = i & 1 ? 1 : -1, fr = i > 1, a = run * Math.sin(w + (e > 0 === fr ? 0 : 3.14159)), D = fr ? K.D : K.F; X.m.set(BASE); X.scale(sx, sy, sx).move(e * hx, hy, fr ? zf : zb).rx(a).scale(r, L, r); G.draw(m.hdLeg, X, D[0] * T[0], D[1] * T[1], D[2] * T[2], f); } }
    X.m.set(BASE); X.move(0, 0, h[3] * s).scale(h[0] * sx, h[1] * sy, h[2] * sx); G.draw(m.hdShade, X);
  };
  HERD.M = M;
  HERD.drawOne = draw; /* 別的零件（打擊反應、大野外）可以拿去畫 */
  const herd = V => {
    LOD.tick(V); const S = V.sim, h = S.hd, t = V.t, c0 = V.cam, G = V.g, see = (x, z) => Math.abs(x - c0.x) < V.hw * 1.35 + 2 && z > c0.z - 26 && z < c0.z + 12;
    for (const c of h.C) {
      if (!see(c.x, c.z)) continue; const big = c.k === 'bull', hop = c.k === 'ram', w = c.walk * (big ? 2.4 : 5.2 / c.sc) + c.ph, go = Math.min(1, c.spd / 2), fast = clamp((c.spd - 4) / 3, 0, 1), fl = Math.max(0, c.flash); let y = 0, rx = 0, rz = 0, sq = c.sq * .7 + Math.sin(t * 3 + c.ph) * .025, run = Math.min(.8, c.spd * .22);
      if (c.t < .35) y = Math.sin(clamp(c.t / .35, 0, 1) * 3.14) * .5; if (go > .1) { y += Math.abs(Math.sin(w)) * (hop ? .2 : big ? .05 : .07) * go; rx = (Math.sin(w * 2) * .03 + Math.sin(w) * .15 * fast) * go; rz = Math.sin(w) * (big ? .05 : .035) * go; } else rx = Math.max(0, Math.sin(t * .7 + c.ph)) * .2; /* 站著就低頭拱雪 */
      if (c.st === 'wind') { rz = Math.sin(t * 40) * .035; rx = .24; sq = .16; run = .35 * Math.abs(Math.sin(t * 7)); } if (c.st === 'ram') rx = .16 + Math.sin(w) * .1; rx -= fl * .42; y += fl * (big ? .03 : .13); /* 被砍：頭一仰、整隻往後頓 */ if (c.rv) { y += c.rv.y; rx += c.rv.rx; rz += c.rv.rz; sq += c.rv.sq; }
      HERD.drawOne(V, c, c.x, y, c.z, c.rot, c.sc, { rx, rz, sq, run, w: c.st === 'wind' ? t * 7 : w, f: fl * .75 }); G.dec(c.x, .02, c.z, c.r * 2.5, c.r * 2.1, 5, 0, .25, .22, .45, .2);
      if (c.st === 'wind') for (let i = 1; i < 7; i++) G.dec(c.x + Math.sin(c.rot) * i * 1.05, .045, c.z + Math.cos(c.rot) * i * 1.05, .95, .95, 1, clamp(c.wt, 0, 1), 1, .28, .22, .85); }
    for (const q of h.dead) { if (!see(q.x, q.z)) continue; const k = Math.min(1, q.t / .26), e = 1 - (1 - k) * (1 - k), out = clamp((q.T - q.t) / .13, 0, 1), hit = q.land ? Math.max(0, 1 - (q.t - q.land) / .16) : 0; /* 翻過去、側身重重落地、彈一下再散掉 */ draw(V, q, q.x, q.y + e * .1 * q.sc, q.z, q.rot, q.sc * (.25 + .75 * out), { rx: -.35 * Math.sin(e * 3.14), rz: q.side * e * 1.62, sq: hit * .9, run: .5, w: q.side * 1.3, f: Math.max(0, .55 - q.t * 2.6) }); G.dec(q.x, .02, q.z, q.sc * 1.5, q.sc * 1.2, 5, 0, .25, .22, .45, .16 * out); }
  };
  wrap(V0, 'drawTop', function (o, vis) { const S = this.sim; if (!HERD.on(S)) return o.call(this, vis); herd(this); if (S.b.herd) { this.bTop = null; this.drawBeast = () => { }; try { return o.call(this, vis); } finally { undo(this, 'drawBeast'); } } return o.call(this, vis); });
  /* 樹多了，小樹改用簡單的樣子一次畫完；大樹、樹王照舊 */
  wrap(V0, 'forest', function (o, vis, P, s, t) {
    const S = this.sim; if (!HERD.on(S)) return o.call(this, vis, P, s, t); const T = S.trees, m = M(this), G = this.g, X = this.x, tr = this.env.tree, p = S.p; S.trees = T.filter(q => q.big || q.king); try { o.call(this, vis, P, s, t); } finally { S.trees = T; }
    for (const q of T) {
      if (q.big || q.king || !vis(q.x, q.z, 3)) continue; if (q.st === 'gone' || q.st === 'fall') { X.reset().move(q.x, 0, q.z).scale(.95); G.draw(m.stump, X); if (q.st === 'gone') continue; }
      const up = q.st === 'up', gr = up ? Math.min(1, q.t / .45) : 1, el = gr < 1 ? gr * (1.35 - .35 * gr) : 1, sc = .82 + (q.i * .37 % 1) * .24, dz = q.z - p.z, hide = up && dz > .3 && dz < 3 && Math.abs(q.x - p.x) < 1.3 ? -.7 : 0, sw = Math.sin(t * .9 + q.i) * .015 + Math.sin(t * 38) * q.shake * .07; X.reset().move(q.x, up ? 0 : .2, q.z); if (!up) { const k = Math.min(1, q.t / .55); X.ry(q.dir).rx(k * k * 1.5).ry(-q.dir); } X.rz(sw).ry(q.i * 1.7).scale(sc * el); const v = .92 + (q.i * .61 % 1) * .24, f = hide || (q.shake > .8 ? .22 : 0); G.draw(m.hdPine, X, tr[0] * v, tr[1] * v, tr[2] * v, f); G.draw(m.hdTip, X, 1, 1, 1, f);
    }
  });

  /* 圍牆外還沒開的地也是林子，推出去的時候一棵一棵讓開（只是風景，砍樹去林場） */
  const h1 = (i, j) => Math.abs(Math.sin(i * 91.7 + j * 47.3) * 43758.5) % 1;
  const outer = V => {
    const s = V.sim.s, P = s.pads, n = NEST.lands(s), k = V.nk + n; if (V.hdOk === k && V.hdO) return V.hdO; V.hdOk = k; const L = Lay.now, r = NEST.rect(n), o = [], LK = L.links.filter(l => Lay.open(l, P)), CE = Object.keys(L.cells).filter(c => c !== 'camp' && (!Lay.need(c) || P[Lay.need(c)])).map(c => L.cells[c]), hole = (x, z) => CE.some(c => Math.abs(x - c.x) < c.w / 2 + .6 && Math.abs(z - c.z) < c.h / 2 + .6);
    for (let i = 0; i < 26; i++) for (let j = 0; j < 24; j++) { const x = -7.5 + i * 1.95 + (j % 2) + (h1(i, j) - .5) * .8, z = -3.5 + j * 1.8 + (h1(j, i) - .5) * .7; if (x > r.x0 - 1.4 && x < r.x1 + 1.5 && z > r.z0 - 4.5 && z < r.z1 + 1.7 || z < r.z0 + 1 || Math.max(x - r.x1, z - r.z1) > 15.5 || hole(x, z) || LK.some(l => Lay.sl(l, x, z) < 1.3) || h1(i + 3, j) < .12) continue; o.push([x, z, h1(i, j + 9)]); }
    return V.hdO = o;
  };
  wrap(V0, 'forest', function (o, vis, P, s, t) {
    o.call(this, vis, P, s, t); if (!HERD.on(this.sim) || Lay.now !== NEST.L) return; const A = this.nestA, m = M(this), G = this.g, X = this.x, tr = this.env.tree; if (A && this.hdA !== A) { this.hdA = A; this.hdOld = (this.hdO || []).slice(); } const T = A && this.hdOld ? this.hdOld : outer(this);
    const c = this.cam, hw = this.hw * 1.3 + 3; for (const [x, z, h] of T) { if (Math.abs(x - c.x) > hw || z < c.z - 30 || z > c.z + (this.nsWide > 0 ? 25 : 16.5)) continue; let k = 1; if (A && x < A.to.x1 + 1.5 && z < A.to.z1 + 1.7) { k = 1 - clamp((A.t - Math.max(x - A.from.x1, z - A.from.z1, 0) * .06) / .28, 0, 1); if (k <= 0) continue; } const sc = (.85 + h * .4) * k, v = .86 + h * .2; X.reset().move(x, (1 - k) * .8, z).rz(Math.sin(t * .8 + x) * .012).ry(h * 6).scale(sc); G.draw(m.hdPine, X, tr[0] * v, tr[1] * v, tr[2] * v); G.draw(m.hdTip, X); }
  });

  /* ---- 事件：一群打完不演「巨獸倒下」，只有王才演 ---- */
  const HUSH = new Set(['beastIn', 'beastNow', 'layer', 'kill', 'roar', 'stomp', 'gate', 'warn']), mute = (S, e, d) => HERD.on(S) && (e === 'kill' ? d && !d.boss : e === 'beastIn' || e === 'beastNow' ? d && !d.boss : HUSH.has(e) && S.b.herd);
  const puff = (V, x, y, z, n, v, c, s) => V.burst(x, y, z, n, () => { const a = R() * 6.28; return { vx: Math.cos(a) * v * (.5 + R()), vy: .6 + R() * 1.8, vz: Math.sin(a) * v * (.5 + R()), k: 10, s: s * (.7 + R() * .7), c, a: .85, life: .35 + R() * .2, grow: 1.3 }; });
  /* 大招收招的「…連！」和最後那一爆：原本放在巨獸身上，牛群沒有巨獸，會跑到牛群中央（常在主角背後、畫面最下面）。改成爆在主角身前，字在頭上 */
  if (typeof IMP !== 'undefined' && V0.impact) {
    const a0 = IMP.at; IMP.at = (V, d, q) => { const S = V.sim, h = a0(V, d, q); if (h.dm || d.kind !== undefined || !HERD.on(S) || !S.b.herd) return h; const p = S.p, c = HERD.near(S, p.x, p.z, null), l = c ? dist(p.x, p.z, c.x, c.z) : 0, ux = l > .1 && l < 9 ? (c.x - p.x) / l : 0, uz = l > .1 && l < 9 ? (c.z - p.z) / l : -1; return { ...h, x: p.x + ux * 1.1, y: 1.6, z: p.z + uz * (uz > 0 ? .5 : 1.1), a: Math.atan2(-ux, -uz), nsEnd: [p.x + ux * 1.8, p.z + uz * 1.8] }; };
    wrap(V0, 'impact', function (o, l, h) { if (!h.nsEnd) return o.call(this, l, h); const B = MAP.beast; MAP.beast = h.nsEnd; try { return o.call(this, l, h); } finally { MAP.beast = B; } });
  }
  wrap(V0, 'on', function (o, e, d) {
    const S = this.sim, h = S.hd; if (mute(S, e, d)) return; if (e === 'hit' && HERD.on(S) && (S.b.herd || h.px)) { if (d.kind !== 0) return; const n = this.texts.length, sh = this.cam.shake, k = this.knock; o.call(this, e, d); this.knock = k; this.cam.shake = sh; this.texts.length = Math.min(this.texts.length, n); return; }
    if (e === 'cowDown') { const n = d.n, big = d.L.some(c => c.k === 'bull'); for (const c of d.L) this.part({ x: c.x, y: .7, z: c.z + .2, k: 14, s: .5, grow: 5, life: .13, c: [1, .97, .8], add: .4, rot: R() * 6 }); if (n >= 4 || big) { this.cam.shake = Math.max(this.cam.shake, Math.min(.3, .05 * n)); this.knock = Math.max(this.knock || 0, .5); }
      if (n >= 5 && this.t - (this.hdT || -9) > (S.s.time > 1200 ? 1.5 : .7)) { this.hdT = this.t; let tx = d.L[0].x, ty = 2.4, tz = d.L[0].z; const q = this.rmT; if (q && this.t - q.at < .6 && Math.abs(q.x - tx) < 2.6 && Math.abs(q.z - tz) < 2.6) { tx = q.x - 2.7; ty = q.y; tz = q.z; } /* 不要疊在傷害數字上 */ this.text(tx, ty, tz, '×' + n, '#ffe27a', Math.min(44, 24 + n * 2), .7); } return; }
    if (e === 'cowPuff') { puff(this, d.x, d.y + .3, d.z, h.dead.length > 8 ? 1 : 3, 1.6, W, d.k === 'bull' ? .9 : .5); return; }
    if (e === 'kingBoom') { this.cam.shake = Math.max(this.cam.shake, .45); const B = MAP.beast, p = S.p; if (dist(p.x, p.z, B[0], B[1]) < 16) this.look = { x: (B[0] * 2 + p.x) / 3, z: (B[1] * 2 + p.z) / 3 + 1, t: 1.6 }; for (let i = 0; i < 3; i++) this.part({ x: B[0], y: 1.2 + i * .8, z: B[1] + .5, k: 14, s: 1.2, grow: 9, life: .22 + i * .08, c: [1, .93, .7], add: .5, rot: i }); return; }
    if (e === 'cowRam') { this.text(d.x, 2, d.z, '哞！', '#ffb27a', 26, .9); return; } if (e === 'cowFlee') { this.cam.shake = Math.max(this.cam.shake, .25); return; } return o.call(this, e, d);
  });
  if (typeof Sound !== 'undefined') wrap(Sound.prototype, 'play', function (o, e, d) { const S = globalThis.game && game.sim; if (S && mute(S, e, d)) return; if (e === 'cowDown') { if (this.ok('cow', .07)) { const n = Math.min(6, d.n); this.noise(1400 - n * 90, 260, .1, .28 + n * .04, .7); this.tone(190 + R() * 60, 90, .12, .2 + n * .03); if (d.com > 3 && this.ok('cowC', .16)) this.tone(520 + Math.min(14, d.com % 15) * 38, 560 + Math.min(14, d.com % 15) * 40, .07, .1, 'triangle'); } return; } if (e === 'cowRam' || e === 'cowFlee') { if (this.ok('moo', .5)) this.tone(170, 120, .5, .35, 'sawtooth'); return; } return o.call(this, e, d); });
  if (typeof Hud !== 'undefined') for (const k of ['on']) if (Hud.prototype[k]) wrap(Hud.prototype, k, function (o, e, d) { if (mute(this.sim, e, d)) return; return o.call(this, e, d); });
  if (typeof Game !== 'undefined') wrap(Game.prototype, 'on', function (o, e, d) { const S = this.sim, H = this.hud; if (!S || !H || !mute(S, e, d)) return o.call(this, e, d); const t = H.title, n = H.toasts.length; o.call(this, e, d); H.title = t; H.toasts.length = Math.min(H.toasts.length, n); });
}

/* ================= 一次只說一件事 =================
   玩到半小時，大字、招牌、數字會同時冒出來。小營地裡：大字一次一個（新的來，舊的退場）；建築變身隔開來演；
   站遠了就看不到的招牌（敲鑼、野外、特製品進度）走近才掛；有大字或橫幅的時候企鵝先不聊天。每樣東西都還在，走過去就看得到 */
if (typeof Hud !== 'undefined' && typeof View !== 'undefined') {
  const wrap = (O, k, f) => { const o = O[k]; if (o) O[k] = function (...a) { return f.call(this, o, ...a); }; }, far = (S, p, r) => !!p && Math.hypot(S.p.x - p[0], S.p.z - p[1]) > r;
  const isW = q => q.size >= 22 && !q.rm && typeof q.s === 'string' && /[\u4e00-\u9fff]/.test(q.s) && !/^[+\d]/.test(q.s);
  /* 難得做到的、一定要看到的：先說完，後面的排隊。無傷整段說完，換招和破甲至少一秒 */
  const keep = q => /^無傷/.test(q.s) ? q.life : /換招了|發狂|^破甲|^冰甲/.test(q.s) ? Math.min(q.life, 1) : 0;
  const tame = (H, V) => {
    let a = V.nsCur; /* 畫面上的字最多十六個，數字多的時候會把前面的擠掉：還沒說完的放回來 */ for (const q of [a, ...(V.nsQ || [])]) if (q && !q.nsX && q.t < keep(q) && !V.texts.includes(q)) V.texts.push(q); if (a && (!V.texts.includes(a) || a.nsX)) a = null; const out = q => { q.nsX = 1; q.t = q.nsW ? q.life + 1 : Math.max(q.t, q.life * .8); q.nsW = 0; }, band = !!H.nsB, lock = () => a && a.t < keep(a);
    let L = V.texts.filter(q => q !== a && !q.nsX && isW(q) && (q.t >= 0 || q.nsW)); if (band) { for (const q of L) if (!keep(q)) out(q); if (a && !keep(a)) { out(a); a = null; } L = L.filter(q => !q.nsX); }
    if (!lock() && L.length) { const n = L.find(keep) || L[L.length - 1]; if (a) out(a); a = n; if (a.nsW) { a.nsW = 0; a.t = 0; a.y = a.nsY; } L = L.filter(q => q !== a); }
    const last = L.filter(q => !keep(q)).pop(); for (const q of L) if (keep(q) || lock() && q === last) { if (!q.nsW) { q.nsW = 1; q.nsY = q.y; } q.t = -.001; } else out(q);
    V.nsQ = L.filter(q => q.nsW && keep(q)); V.nsCur = a; V.nsWord = !!a && a.t < a.life * .75 || L.some(q => q.nsW); V.nsBand = band;
  };
  /* ×N 和傷害數字撞在一起就讓開，數字晚一步才出來也一樣 */
  const dodge = (H, V) => {
    const X = V.texts.filter(q => q.t >= 0 && /^×\d/.test(q.s)); if (!X.length) return; const N = V.texts.filter(q => q.t >= 0 && q.t < q.life && /^[\d.,]+[萬億兆]?$/.test(q.s)); if (!N.length) return; const k = clamp(H.w / 390, .85, 1.3);
    const box = (q, x, y, z) => { const a = H.P(x, y, z), W = (q.s.length * q.size * .31 + 5) * k, T = (q.size * .52 + 3) * k; return [a[0] - W, a[1] - T, a[0] + W, a[1] + T]; }, B = N.map(q => box(q, q.x, q.y, q.z)), bad = r => B.some(b => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]);
    for (const q of X) { if (!bad(box(q, q.x, q.y, q.z))) continue; let ok = 0; for (const [dx, dy] of [[-1.6, 0], [1.6, 0], [0, 1.2], [-2.8, 0], [2.8, 0], [-1.6, 1.4], [1.6, 1.4], [0, 2.4], [-4, .6], [4, .6], [0, 3.6]]) if (!bad(box(q, q.x + dx, q.y + dy, q.z))) { q.x += dx; q.y += dy; ok = 1; break; } if (!ok) q.t = q.life; /* 旁邊全是數字：這個就不跳了 */ } V.texts = V.texts.filter(q => q.t < q.life);
  };
  /* 前十分鐘只有地上的數字，本來就清爽，不動 */ let view = null; const busy = S => NEST.on() && !NEST.early(S);
  const hush = V => !!V && (V.nsWord || V.nsBand || !!V.nestA);
  wrap(Hud.prototype, 'world', function (o, ...a) {
    const S = this.sim, V = this.view, K = S.K, near = K && K.near, C = S.s.crew, cp = C && C.p, on = busy(S) && !(typeof WILD !== 'undefined' && WILD.inside(S)), own = {}; view = V; if (!on && V) V.nsWord = V.nsBand = false;
    const put = (k, f) => { own[k] = Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; this[k] = f; };
    /* 樹王還沒開放：倒數是停住的，牌子先不掛（每一種進度都一樣） */
    if (near && K.st === 'cd' && typeof PACE !== 'undefined' && PACE.has && !PACE.has(S.s, 'king')) K.near = false;
    /* 橫放時一排牌子會蓋到腳下的愛心：愛心移到牌子上緣（每一種進度都一樣） */
    const R = this.rwR; if (R && this.h < 560) { const I0 = this.I; put('I', function (c, id, x, y, z, ...q) { if ((id === 'heart' || id === 'heart0') && z < 24 && x > R[0] - 70 && x < R[0] + R[2] + 10 && y > R[1] - 10 && y < R[1] + R[3]) y = R[1] - 12; return I0.call(this, c, id, x, y, z, ...q); }); }
    if (V && NEST.on()) dodge(this, V);
    if (on) {
      tame(this, V); if (cp && cp < .9 && far(S, MAP.anvil, 6)) C.p = 0;
      const g = far(S, MAP.gong, 7), w = typeof WILD !== 'undefined' && far(S, WILD.place && WILD.place(), 9), T0 = this.T, top = this.safe.t + 152, tall = this.h >= 560;
      put('T', function (c, s, x, y, ...q) { if (tall && y === top && q[1] !== '#ffd9a8') y += 50; else if (tall && q[1] === '#ffd9a8') y = Math.max(y, top + 72); /* 背上幾片肉：疊到畫面外的時候原本壓在目標那一行上 */ if (g && s === '敲鑼！' || w && (s === '野外' || s === '新開的！' || /^最高 \d+ 層$/.test(s))) return; return T0.call(this, c, s, x, y, ...q); });
    }
    try { return o.apply(this, a); } finally { if (K) K.near = near; if (C) C.p = cp; for (const k in own) if (own[k]) this[k] = own[k]; else undo(this, k); }
  });
  /* 走近時跳的「這裡做什麼」：橫幅收了再說 */
  wrap(Hud.prototype, 'drawHint', function (o, ...a) { if (busy(this.sim) && this.nsB) { this.hintR = null; return; } return o.apply(this, a); });
  /* 建築變身：一次一棟，隔兩秒半；圍牆在推、王要出來、橫幅還在的時候先等（等著的不會丟掉） */
  if (typeof LOOKS !== 'undefined') wrap(LOOKS, 'seen', function (o, V) {
    if (!busy(V.sim)) return o.call(this, V); const S = V.sim, b = S.b; if (hush(V) || b.info.boss && b.st === 'enter') return; const n = V.lkN, l = V.texts.length, r = o.call(this, V); if (V.lkN !== n) { V.lkN = V.t + 2.5; const q = V.texts[V.texts.length - 1]; if (V.texts.length > l || q && q.t === 0) q.size = Math.min(q.size, 25); } return r;
  });
  if (typeof SILLY !== 'undefined') wrap(SILLY, 'say', function (o, who, s, q = {}) { if (!(q.pr > 0) && view && busy(view.sim) && hush(view)) return; return o.call(this, who, s, q); });
}
