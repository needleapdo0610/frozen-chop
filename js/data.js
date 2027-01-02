/* 砍到天荒地凍 — 數值表：建築踏板、升級、巨獸、地區。要調整節奏改這裡就好。 */
'use strict';

const UNITS = ['', '萬', '億', '兆', '京', '垓', '秭', '穰', '溝', '澗', '正', '載', '極'];
function fmt(n) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '-' + fmt(-n);
  if (n < 10) return String(n % 1 > .05 && n % 1 < .95 ? n.toFixed(1) : Math.round(n)); if (n < 1e4) return String(Math.floor(n));
  const u = Math.floor(Math.log10(n) / 4 + 1e-9); if (u >= UNITS.length) { const e = Math.floor(Math.log10(n)); return (n / Math.pow(10, e)).toFixed(2) + 'e' + e; }
  const v = n / Math.pow(1e4, u); return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + UNITS[u];
}

/* 地圖座標（x 右、z 往鏡頭） */
const MAP = {
  gateZ: -7, gateX: 3.0, campX: 7.4, campZ: 14, fieldX: 9.5, fieldZ: -24, eastX: 7.5, eastZ0: 0.4, eastZ1: 4.8, mktX: 19.5, mktZ0: -5.5, mktZ1: 10,
  beast: [0, -19], vein: [-5.4, 12.2], furnace: [0.1, 12], furIn: [-1.7, 10.6], furOut: [2.3, 10.7], anvil: [5.3, 8.2], anvIn: [4.0, 8.9], rack: [5.6, 5.2], table: [5.0, -6.3], tblIn: [5.0, -4.7],
  store: [-5.6, -4.6], storeIn: [-3.7, -3.2], stall: [-6.0, 4.6], stallIn: [-4.2, 4.9], fire: [0, 3.4], gong: [2.7, -2.6], cata: [-6.6, -9.2], butler: [-5.9, 8.4], gun: [5.9, 12.5], tower: [7.4, -7.2],
  grill: [11.6, -1.8], grillIn: [10.0, 0.0], grillOut: [13.3, -0.6], counter: [15.6, 3.2], cntIn: [14.2, 3.0], cash: [14.0, 5.6], queue: [17.4, 3.2], pond: [10.6, 7.7], wheel: [15.2, -4.3], wheelIn: [15.2, -1.8],
  /* 南邊商店街：櫃台一字排開，客人從鏡頭這邊來 */
  southZ: 14.4, gateSX: 2.7, gateSW: 1.1, stX0: -11.6, stX1: 17, stZ1: 26.4, shopZ: 19.2, bank: [-1.5, 15.25], light: [-10.9, 17.4],
  /* 西邊林場 */
  westX: -7.9, westZ0: -1.7, westZ1: 1.9, lotX: -28, lotZ0: -6.2, lotZ1: 13.4, shed: [-10.8, -3.4], shedIn: [-10.0, -1.5], fuelIn: [-1.7, 10.6], fuel: [-2.1, 13.1], totem: [3.0, 4.9],
  trees: [[-13.6, -4.2], [-16.6, -4.6], [-19.4, -3.6], [-15.2, -1.3], [-12.4, 4.4], [-15.6, 4.6], [-10.6, 7.2], [-14.0, 7.4], [-17.4, 7.6], [-12.2, 9.8], [-15.8, 9.9], [-19.8, 9.4], [-22.4, -4.8], [-25.4, -4.0], [-21.8, -1.4], [-21.7, 2.2], [-23.2, 4.8], [-26.5, 4.0], [-20.4, 5.6], [-22.6, 8.0], [-25.6, 7.2], [-26.4, 10.4], [-23.4, 11.0], [-20.6, 12.2], [-17.6, 12.2], [-14.7, 12.4], [-12.0, 12.4], [-18.6, 1.4, 1], [-25.2, .4, 1]], /* 第三個數字 1 = 大樹 */
};

/* 強度曲線：等級的 1.2 ~ 1.4 次方，慢慢往上彎，不用每級乘倍數，才不會越滾越爆炸 */
const grow = (a, p = 1.3) => l => 1 + a * Math.pow(l, p);
/* 價格曲線：也是次方。c = [k, q]，價格 = 起價 × (1 + k × 等級) 的 q 次方；有上限的小升級維持原本的 g */
/* ---- 經濟（2026-12 改版）----
   賺錢 = 基本價 × (1 + 這座營地的加成總和) × (1 + 帶著走的加成總和)。同一類加成用加的，不再一層乘一層。
   soft(x, [k, a])：k 以內照原樣，超過之後只剩 a 次方，越後面越平緩。cost 是價格，base 是隨巨獸隻數上漲的基本價 */
const soft = (x, q) => x <= q[0] ? x : q[0] * Math.pow(x / q[0], q[1]);
const ECO = { v: 2, cost: { meat: [2000,0.55], coin: [1600,0.5], wood: [2000,0.7] }, base: { meat: [6,0.33], coin: [3,0.3], wood: [5,0.48] }, perm: { meat: [1.6,0.45], coin: [1.6,0.45] } };
/* 一項加成：a × 等級的 p 次方，累積到 k 之後變平緩 */
const gain = (a, p, k, q = 0.36) => l => 1 + soft(a * Math.pow(l, p), [k, q]);
const rawCost = (u, l) => u.base * (u.c ? Math.pow(1 + u.c[0] * l, u.c[1]) : Math.pow(u.g, l)); // 改版前的價格，換算舊存檔也用它
const ecoCost = (v, cur) => cur === 'bone' ? v : soft(v, ECO.cost[cur || 'meat']);
const unCost = (v, cur) => { const q = ECO.cost[cur || 'meat']; return v <= q[0] ? v : q[0] * Math.pow(v / q[0], 1 / q[1]); }; // ecoCost 倒過來
/* 擴店另外算：8 級以前照漲，之後只慢慢漲（等級的 0.22 次方），遷營要的店鋪等級才不會卡住 */
const costAt = (u, l) => u.dc ? u.dc[Math.min(l, u.dc.length - 1)] : u.c === SHOPC ? Math.ceil(ecoCost(rawCost(u, Math.min(l, 8)), u.cur) * 3.9 * Math.pow(Math.max(1, l / 8), .22)) : Math.ceil(ecoCost(rawCost(u, l), u.cur));
/* 從 l 級升到 to 級一共多少 */
const SUMC = new Map(), sumCost = (u, l, to) => { if (to === l + 1) return costAt(u, l); const k = (u.cur || 'm') + u.base + ':' + l + ':' + to; let v = SUMC.get(k); if (v === undefined) { v = 0; for (let i = l; i < to; i++) v += costAt(u, i); if (SUMC.size > 9000) SUMC.clear(); SUMC.set(k, v); } return v; };
/* 地上的踏板。cost=價格, cur=貨幣, req=出現條件 */
const PADS = [
  { id: 'store', name: '冰磚肉庫', desc: '肉有地方放，才能蓋別的', at: [-3.6, -2.7], cost: 8, icon: 'store', req: () => true },
  { id: 'furnace', name: '熔爐', desc: '把冰鐵礦煉成鐵錠', at: [0.1, 10.2], cost: 14, icon: 'furnace', req: s => s.pads.store },
  { id: 'anvil', name: '打刀鐵砧', desc: '把鐵錠打成菜刀', at: [4.6, 8.0], cost: 18, icon: 'anvil', req: s => s.pads.furnace },
  { id: 'table', name: '招募桌', desc: '一把刀換一名隊員', at: [4.8, -4.3], cost: 24, icon: 'recruit', req: s => s.pads.anvil },
  { id: 'miner', name: '雇礦工', desc: '自動敲冰鐵礦、送進熔爐', at: [-2.5, 7.5], cost: 30, icon: 'miner', req: s => s.pads.table && s.made >= 1 },
  { id: 'stall', name: '升級攤', desc: '打開升級選單', at: [-4.6, 4.7], cost: 40, icon: 'up', req: s => s.pads.miner },
  { id: 'forest', name: '打開西邊林場', desc: '可以砍樹、拿木材', at: [-5.7, .1], cost: 45, icon: 'tree', req: s => s.pads.stall },
  { id: 'jack', name: '雇伐木工', desc: '自動砍樹、送進木料棚', at: [-9.9, 1.6], cost: 26, cur: 'wood', icon: 'jack', req: s => s.pads.forest },
  { id: 'smith', name: '雇鐵匠', desc: '自動把鐵錠打成菜刀', at: [2.6, 7.4], cost: 55, icon: 'smith', req: s => s.pads.stall },
  { id: 'courier', name: '雇送刀工', desc: '自動送刀，隊伍自己補人', at: [3.4, 1.4], cost: 75, icon: 'courier', req: s => s.pads.smith },
  { id: 'gun', name: '槍匠鋪', desc: '拿到獵槍，可以遠遠打', at: [4.5, 10.9], cost: 90, icon: 'gun', req: s => s.pads.courier },
  { id: 'hauler', name: '雇搬肉工', desc: '自動撿肉回肉庫', at: [-1.9, -4.5], cost: 100, icon: 'hauler', req: s => s.pads.courier },
  { id: 'stoker', name: '雇添柴工', desc: '自動添柴，隊員更痛、煉鐵更快', at: [-2.5, 7.5], cost: 90, cur: 'wood', icon: 'stoker', req: s => s.pads.jack && s.pads.smith },
  { id: 'gong', name: '開飯鑼', desc: '敲一下，全員加速', at: [2.7, -1.9], cost: 300, icon: 'gong', req: s => s.pads.hauler },
  { id: 'street', name: '開商店街', desc: '開店收銀魚幣，雇人、擴店', at: [2.8, 12.9], cost: 130, icon: 'shop', req: s => s.pads.hauler },
  { id: 'cashier', name: '雇收帳員', desc: '自動把每家店的錢收回來', at: [-1.5, 16.6], cost: 150, cur: 'coin', icon: 'cashier', req: s => s.pads.street && s.shop[1].h },
  { id: 'porter', name: '雇補貨工', desc: '自動扛貨到店裡，不怕賣到缺貨', at: [6.9, 16.6], cost: 260, cur: 'coin', icon: 'porter', req: s => s.pads.cashier },
  { id: 'market', name: '開闢烤肉市集', desc: '把肉烤來賣，賺銀魚幣', at: [6.0, 1.9], cost: 480, icon: 'market', req: s => s.pads.hauler },
  { id: 'runner', name: '雇送肉工', desc: '自動把肉送上烤架', at: [10.2, 4.0], cost: 1000, icon: 'runner', req: s => s.pads.market && s.sold >= 3 },
  { id: 'waiter', name: '雇跑堂', desc: '自動上菜、收錢', at: [12.2, 7.6], cost: 1700, icon: 'waiter', req: s => s.pads.runner },
  { id: 'pond', name: '冰釣池', desc: '站在池邊釣魚，釣到的魚賣成銀魚幣', at: [10.7, 7.4], cost: 600, cur: 'coin', icon: 'fish', req: s => s.pads.waiter },
  { id: 'wheel', name: '獎品轉盤', desc: '花銀魚幣轉一次，每格都有獎', at: [15.2, -1.9], cost: 1500, cur: 'coin', icon: 'wheel', req: s => s.pads.pond },
  { id: 'fisher', name: '雇釣魚工', desc: '自動幫你釣魚', at: [10.4, 4.9], cost: 3500, cur: 'coin', icon: 'fisher', req: s => s.pads.wheel },
  { id: 'tower', name: '弩手瞭望台', desc: '弩手自動射巨獸', at: [6.0, -1.5], cost: 220, cur: 'wood', icon: 'bow', req: s => s.pads.stoker && s.pads.hauler },
  { id: 'cata', name: '冰磚投石機', desc: '定時對巨獸砸冰磚', at: [-5.6, -11.0], cost: 700, cur: 'wood', icon: 'cata', req: s => s.pads.tower },
  { id: 'butler', name: '管家小屋', desc: '自動幫你買升級', at: [-5.0, 8.3], cost: 5000, icon: 'butler', req: s => s.pads.waiter },
];
for (const p of PADS) { p.raw = p.cost; p.cost = Math.ceil(ecoCost(p.cost, p.cur)); }
for (const [k, v] of Object.entries({"smith":90,"courier":260,"jack":160,"hauler":900,"stoker":600,"cashier":3000,"porter":25000,"runner":6000,"waiter":15000,"butler":120000})) { const p = PADS.find(p => p.id === k); p.cost = v; if (!['smith', 'courier', 'jack', 'hauler'].includes(k)) p.up = 1; }
/* 商店街的店。open=開店價, hire=請店員價, ex=擴店起價（都是銀魚幣），m=每份商品的價錢倍率 */
const SHOPS = [
  { name: '鮮肉鋪', icon: 'meat', x: .6, col: 0xff8a7a, open: 0, hire: 15, ex: 30, m: 1 },
  { name: '柴火鋪', icon: 'log', x: 4.8, col: 0xffc65c, open: 45, hire: 40, ex: 80, m: 1.05 },
  { name: '熱湯鋪', icon: 'pot', x: -3.6, col: 0x7fd6b0, open: 220, hire: 150, ex: 320, m: 1.1 },
  { name: '刀具鋪', icon: 'blade', x: 9.0, col: 0x8fb4ff, open: 1200, hire: 700, ex: 1500, m: 1.2 },
  { name: '毛帽鋪', icon: 'cap', x: -7.8, col: 0xd2a6f5, open: 7000, hire: 4000, ex: 8000, m: 1.3 },
  { name: '冰雕鋪', icon: 'ice', x: 13.2, col: 0x9fe6ff, open: 45000, hire: 24000, ex: 48000, m: 1.4 },
];
for (const d of SHOPS) { d.raw = { open: d.open, hire: d.hire }; d.open = Math.ceil(ecoCost(d.open, 'coin')); d.hire = Math.ceil(ecoCost(d.hire, 'coin')); }
[0,120,900,6000,30000,120000].forEach((v, i) => { SHOPS[i].open = v; SHOPS[i].hire = [15,80,500,3000,15000,60000][i]; });
/* 任務：完成一個得一顆星，星星集滿就升階選獎勵。n=基本數量, g=每階多要幾成 */
const QUESTS = {
  kill: { t: n => `打掉 ${n} 條血`, icon: 'cleaver', n: 8, g: .08 }, boss: { t: n => `獸王血條打 ${n} 條`, icon: 'bone', n: 10, g: .05 }, slice: { t: n => `親手撿 ${n} 片肉`, icon: 'meat', n: 120, g: .08 },
  rage: { t: n => `放 ${n} 次大招`, icon: 'fire', n: 3, g: .08 }, up: { t: n => `買 ${n} 次升級`, icon: 'up', n: 12, g: .1 }, hare: { t: () => '抓到金毛雪兔', icon: 'coin', n: 1, g: 0, req: s => s.pads.table },
  tree: { t: n => `砍倒 ${n} 棵樹`, icon: 'tree', n: 6, g: .06, req: s => s.pads.forest }, sale: { t: n => `賣出 ${n} 份商品`, icon: 'shop', n: 60, g: .15, req: s => s.pads.street }, shop: { t: n => `店鋪擴店 ${n} 次`, icon: 'market', n: 3, g: .06, req: s => s.shop[0].h }, cash: { t: n => `親手收 ${n} 疊錢`, icon: 'coin', n: 40, g: .06, req: s => s.pads.street }, fish: { t: n => `釣到 ${n} 條魚`, icon: 'fish', n: 8, g: .06, req: s => s.pads.pond }, vip: { t: n => `招待 ${n} 位貴客`, icon: 'crown', n: 1, g: .04, req: s => s.shop[0].h },
};
/* 升階獎勵：三選一，可以一直疊，搬營地也帶著走 */
const BOONS = [
  { id: 'dmg', eff: '提高全隊攻擊力', icon: 'cleaver', per: '+5%', show: n => '+' + 5 * n + '%' }, { id: 'meat', eff: '提高肉價', icon: 'meat', per: '+6%', show: n => '+' + 6 * n + '%' }, { id: 'coin', eff: '提高銀魚幣收入', icon: 'coin', per: '+6%', show: n => '+' + 6 * n + '%' }, { id: 'wood', eff: '提高木材價值', icon: 'log', per: '+6%', show: n => '+' + 6 * n + '%' },
  { id: 'rage', eff: '延長大招時間', icon: 'fire', per: '+1 秒', max: 6, show: n => (5 + n) + ' 秒' }, { id: 'crit', eff: '提高爆擊機率', icon: 'eye', per: '+3%', max: 10, show: n => '+' + 3 * n + '%' }, { id: 'work', eff: '提高工人速度', icon: 'skate', per: '+8%', max: 10, show: n => '+' + 8 * n + '%' }, { id: 'spd', eff: '提高移動速度', icon: 'boot', per: '+5%', max: 6, show: n => '+' + 5 * n + '%' },
  { id: 'cust', eff: '客人每次多買', icon: 'shop', per: '+1 份', max: 6, show: n => '+' + n + ' 份', req: s => s.pads.street }, { id: 'bone', eff: '提高獸骨掉落機率', icon: 'bone', per: '+3%', max: 8, show: n => 20 + 3 * n + '%' }, { id: 'twin', eff: '肉片多掉一片的機率', icon: 'bag', per: '+6%', max: 10, show: n => 6 * n + '%' }, { id: 'gong', eff: '敲鑼冷卻縮短', icon: 'gong', per: '-4 秒', max: 6, show: n => (38 - 4 * n) + ' 秒', req: s => s.pads.gong },
];
/* 大工程：要同時投入兩三種素材，沒有上限。base=第一級要多少, WORKC=價格曲線 */
const WORKC = [1, 4];
const WORKS = [
  { id: 'hall', name: '獵人大廳', eff: '提高全隊攻擊力', icon: 'recruit', base: { meat: 3000, wood: 250 }, f: l => 1 + .15 * l }, { id: 'cold', name: '冷凍倉儲', eff: '提高肉價', icon: 'store', base: { meat: 4000, coin: 600 }, f: gain(0.1,1,1) },
  { id: 'dock', name: '貿易碼頭', eff: '提高銀魚幣收入', icon: 'coin', base: { coin: 900, wood: 350 }, f: gain(0.1,1,1) }, { id: 'saw', name: '水力鋸木廠', eff: '提高木材價值', icon: 'log', base: { meat: 6000, wood: 300 }, f: gain(0.1,1,1) },
  { id: 'lodge', name: '工人宿舍', eff: '提高工人效率', icon: 'hauler', base: { wood: 500, coin: 1500 }, f: l => 2 - 1 / (1 + .06 * l) }, { id: 'altar', name: '獸骨祭壇', eff: '提高遷營帶走的獸骨', icon: 'bone', base: { meat: 9000, coin: 2500, wood: 700 }, f: l => 1 + .08 * l },
];
const CURN = { meat: '肉', coin: '銀魚幣', wood: '木材', bone: '獸骨' }, CURI = { meat: 'meat', coin: 'coin', wood: 'log', bone: 'bone' };
/* 每座營地的特色：搬家時三選一 */
const CAMPS = [
  { name: '起點營地', note: '沒有特別的加成' }, { name: '豐收漁港', icon: 'coin', note: '銀魚幣收入 +50%，巨獸血量 +30%', coin: 1.5, hp: 1.3 }, { name: '黑森林', icon: 'tree', note: '木材 +60%，隊員攻擊力 +25%，肉價 -15%', wood: 1.6, ad: 1.25, meat: .85 }, { name: '獸王谷', icon: 'cleaver', note: '肉價 +50%，巨獸血量 +60%', meat: 1.5, hp: 1.6 },
  { name: '商隊大道', icon: 'shop', note: '客人購買量 +40%，隊員攻擊力 -10%', lure: 1.4, ad: .9 }, { name: '古戰場', icon: 'recruit', note: '隊員攻擊力 +60%，你的攻擊力 -25%', ad: 1.6, pd: .75 }, { name: '獨行雪嶺', icon: 'gun', note: '你的攻擊力 +120%，隊員攻擊力 -25%', pd: 2.2, ad: .75 }, { name: '骨頭荒原', icon: 'bone', note: '獸王多掉一倍骨頭，巨獸血量 +40%', bone: 2, hp: 1.4 }, { name: '工匠聚落', icon: 'hauler', note: '工人速度 +35%，銀魚幣收入 -15%', work: 1.35, coin: .85 },
];
const SHOPC = [.4, 4.6]; // 擴店的價格曲線
const shopMul = l => 1 + soft(0.03 * Math.pow(l, 1.2) + 0.06 * Math.floor(l / 5), [1.5, 0.36]); // 這家店自己的加成，跟招牌、火鍋、碼頭加在一起
/* 市集菜單：一直加新菜色，每加一道市集就賣更貴 */
const MENU = [['炭烤肉串', 'dish'], ['香辣肉排', 'steak'], ['鯛魚燒', 'fcake'], ['起司火鍋', 'pot'], ['雪蟹拼盤', 'crab'], ['極光蛋糕', 'cake']], MPRE = ['', '特級', '黃金', '傳說', '夢幻', '神仙'];
const MENUP = { id: 'menu', at: [14.0, 7.5], base: 400, c: [.6, 4.2], cur: 'coin', f: gain(0.14,1.2,4) };
const menuName = l => (MPRE[Math.min(5, Math.floor(l / 6))] || '') + MENU[l % 6][0] + (l >= 36 ? ' ' + (Math.floor(l / 6) - 4) + ' 代' : '');
/* 冰釣池的魚。w=出現機率, sec=值幾秒的銀魚幣收入, base=最低價, kg=重量 */
const FISH = [
  { name: '小銀魚', col: 0xbfd8f5, w: 40, sec: .3, base: 6, kg: .3, s: .8 }, { name: '胖胖魚', col: 0xffc65c, w: 22, sec: .5, base: 10, kg: 1.2, s: 1 }, { name: '紅尾魚', col: 0xff7a66, w: 14, sec: .8, base: 16, kg: 2, s: 1.05 }, { name: '條紋魚', col: 0x5fd6a6, w: 10, sec: 1.2, base: 24, kg: 3.5, s: 1.15 },
  { name: '燈籠魚', col: 0xb78cf0, w: 6, sec: 2, base: 40, kg: 5, s: 1.25 }, { name: '冰晶魚', col: 0x6fe6ff, w: 4, sec: 3.5, base: 70, kg: 8, s: 1.4 }, { name: '黃金魚', col: 0xffd23c, w: 2.5, sec: 6, base: 120, kg: 12, s: 1.5 }, { name: '小鯨魚', col: 0x4f7fe0, w: 1.5, sec: 11, base: 220, kg: 60, s: 2 } ];
/* 轉盤八格，機率一樣，每格都有獎 */
const WHEEL = [
  { id: 'bag', name: '一袋銀魚幣', icon: 'coin', col: 0x7fc4ff }, { id: 'meat', name: '一車肉', icon: 'meat', col: 0xff8a7a }, { id: 'might', name: '全隊攻擊 ×1.5', icon: 'cleaver', col: 0xffc65c }, { id: 'wood', name: '一車木材', icon: 'log', col: 0x7fd6b0 },
  { id: 'jack', name: '大獎！滿滿銀魚幣', icon: 'crown', col: 0xffe27a }, { id: 'feast', name: '全員大餐', icon: 'pot', col: 0xd2a6f5 }, { id: 'bone', name: '獸骨', icon: 'bone', col: 0xfff3dc }, { id: 'rush', name: '客人湧進來', icon: 'shout', col: 0xff9fc0 } ];
/* 可無限重複的踏板：大火鍋 */
const POT = { id: 'pot', name: '大火鍋', at: [0, 5.9], base: 900, c: [.6, 3.8], icon: 'pot', f: gain(0.07,1.2,2), fc: gain(0.03,1.2,1.2) };

/* 主角的三種打法。cd=出手間隔倍率, dmg=單下倍率, reach=離巨獸多遠打得到 */
/* 武器：kind 怎麼打、every 幾下一次收尾招、sup 收尾招倍率、need 幾下進大招、tr 砍樹 [起手距離, 掃到的距離, 幾棵, 一下幾斧, 木頭加值] */
const WEAPONS = [
  { id: 'blade', name: '菜刀', icon: 'w:blade', kind: 'cut', cd: .9, dmg: 1.08, reach: 1.95, ice: 1.35, mine: 1.1, up: 'combo', need: 24, rage: '亂斬', every: 6, sup: 1.8, drop: 2, tr: [1.9, 2.9, 2, 2, 1], best: '連砍不停，越砍越痛', weak: '停手就要重新累積', note: '連砍越久越痛，24 刀進入亂斬' },
  { id: 'axe', name: '巨斧', icon: 'w:axe', kind: 'heavy', cd: 1.45, dmg: 1.85, reach: 2.2, ice: 1.2, mine: 1, up: 'cleave', need: 12, rage: '旋風斬', every: 3, sup: 2.2, drop: 3, stag: .5, tr: [2.7, 4, 3, 3, 1.25], best: '砍樹最快，一次掃一片', weak: '揮得比較慢', note: '砍樹最快，一次掃一片，12 下進入旋風斬', req: s => s.pads.forest, how: '開林場就有' },
  { id: 'gun', name: '獵槍', icon: 'w:gun', kind: 'gun', far: 1, cd: .95, dmg: .33, reach: 7.8, ice: 1, mine: .95, up: 'multi', need: 18, rage: '狂射', every: 6, sup: 3, drop: 4, stag: .5, tr: [4.8, 4.8, 1, 1, 1], best: '邊躲邊打，第 6 發會爆', weak: '破冰甲比較慢', note: '站遠遠打、邊躲邊打，18 發進入狂射', req: s => s.pads.gun, how: '蓋獵槍架就有' },
  { id: 'spear', name: '長矛', icon: 'w:spear', kind: 'thrust', cd: 1, dmg: 1.2, reach: 4.4, ice: 1.05, mine: 1, up: 'lspear', need: 20, rage: '百裂突刺', every: 5, sup: 2, drop: 2, tr: [2.4, 3.2, 1, 2, 1], best: '邊走邊刺，隔著紅圈也打得到', weak: '砍樹慢', note: '走動時也一直刺，20 下進入百裂突刺', req: s => s.kills >= 5, how: '打倒 5 隻巨獸' },
  { id: 'twin', name: '雙刀', icon: 'w:twin', kind: 'twin', cd: .5, dmg: .68, reach: 1.75, ice: .9, mine: 1, up: 'ltwin', need: 26, rage: '旋舞', every: 8, sup: 2, drop: 2, tr: [1.8, 2.7, 2, 1, 1], best: '大招最常來，收尾招會補一顆愛心', weak: '要貼很近，破冰甲慢', note: '出手最快、大招最常來，收尾招補愛心', req: s => s.kills >= 12, how: '打倒 12 隻巨獸' },
  { id: 'hammer', name: '破甲鎚', icon: 'w:hammer', kind: 'heavy', cd: 1.9, dmg: 1.6, reach: 2.2, ice: 2.4, mine: 1, up: 'lhammer', need: 8, rage: '地震', every: 2, sup: 1.6, drop: 3, stag: .9, tr: [2.1, 3.2, 3, 4, 1], best: '破冰甲最快，重擊會打斷巨獸出手', weak: '出手最慢', note: '破冰甲最快，每 2 下一記震地', req: s => s.kills >= 22, how: '打倒 22 隻巨獸' },
  { id: 'bow', name: '冰弓', icon: 'w:bow', kind: 'bow', far: 1, cd: 1.3, dmg: 1.05, reach: 9.6, ice: .8, mine: 1, up: 'lbow', need: 14, rage: '箭雨', every: 4, sup: 2.2, drop: 3, tr: [5.6, 5.6, 1, 2, 1], best: '射最遠，站著不動一箭比一箭痛', weak: '一走動就重新蓄力', note: '站定連射會越來越痛，14 箭進入箭雨', req: s => s.kills >= 35, how: '打倒 35 隻巨獸' },
  { id: 'staff', name: '霜杖', icon: 'w:staff', kind: 'cast', far: 1, cd: 1.05, dmg: .58, reach: 5.6, ice: 1.1, mine: 1, up: 'lstaff', need: 15, rage: '暴風雪', every: 5, sup: 1.8, drop: 2, tr: [3.6, 4, 2, 1, 1], best: '巨獸變慢，隊友打牠多 15% 傷害', weak: '自己的傷害最低', note: '讓巨獸變慢、隊友更痛，15 下進入暴風雪', req: s => s.kills >= 50, how: '打倒 50 隻巨獸' },
];
for (const [w, k] of [['spear', 5], ['twin', 12], ['hammer', 22], ['bow', 35], ['staff', 50]]) WEAPONS.find(q => q.id === w).k0 = k;
/* 練到 2 階、4 階各選一條路，隨時可以換；外型也跟著變 */
/* 武器分頁的小格子，滿分 5：出手、距離、破冰甲、砍樹 */
const WST = { blade: [4, 2, 4, 3], axe: [3, 2, 3, 5], gun: [4, 4, 2, 4], spear: [4, 3, 3, 2], twin: [5, 1, 2, 2], hammer: [1, 2, 5, 4], bow: [3, 5, 2, 3], staff: [3, 4, 3, 2] }, WSN = ['出手', '距離', '破冰甲', '砍樹'];
const PICKS = [{ t: 2, a: ['猛攻', '傷害 +12%'], b: ['靈巧', '出手快 10%'] }, { t: 4, a: ['爆發', '收尾招傷害 +40%'], b: ['狂熱', '大招早 25% 來'] }];

/* 武器階級：專屬升級（連砍、重劈、霰彈…）練到五分之幾就是幾階。顏色和特效一階一階往上加 */
const TIERS = { spear: ['', '矛尖變藍，刺出殘影', '矛尖變金，刺中爆火星', '收尾招三連刺', '收尾招引下落雷', '極光矛，一刺一道光'], twin: ['', '雙刀變藍，刀光交錯', '雙刀變金，砍中爆火星', '收尾招飛出十字刀氣', '收尾招引下落雷', '極光雙刀，刀氣連發'], hammer: ['', '鎚頭變藍，震出冰塵', '鎚頭變金，砸中濺火花', '震地裂出冰柱', '震地引下落雷', '極光鎚，冰柱掃一片'], bow: ['', '箭變藍，拖出光尾', '箭變金，射中會爆', '收尾招一次五箭', '收尾招引下落雷', '極光弓，箭變成光束'], staff: ['', '冰球變大，留下雪花', '冰球變金，炸出碎冰', '收尾招長出一圈冰柱', '收尾招引下落雷', '極光杖，冰球三連發'], blade: ['', '刀光變藍，拖出殘影', '刀光變金，砍中會爆火星', '第 6 刀飛出一道刀氣', '第 6 刀引下落雷', '極光刀，刀氣三連發'], axe: ['', '斧風變青，帶起殘影', '斧風變金，砍中濺火花', '重劈震出地裂', '重劈引下落雷', '極光斧，地裂掃到整片'], gun: ['', '子彈變藍，更粗更亮', '子彈變金，打中會爆', '爆肉彈炸出火圈', '爆肉彈引下落雷', '極光彈，全部變光束'] };
const TC0 = [[.4, .75, 1], [1, .8, .25], [1, .42, .15], [.8, .5, 1], [.5, 1, .85]], TCOL = { spear: [[.85, .92, 1], ...TC0], twin: [[1, .7, .8], ...TC0], hammer: [[.75, .85, 1], ...TC0], bow: [[.6, .92, 1], ...TC0], staff: [[.55, .85, 1], ...TC0], blade: [[.55, .8, 1], [.35, .75, 1], [1, .8, .25], [1, .42, .15], [.8, .5, 1], [.5, 1, .85]], axe: [[1, .85, .5], [.4, .95, .8], [1, .8, .25], [1, .42, .15], [.8, .5, 1], [.5, 1, .85]], gun: [[1, .62, .16], [.4, .8, 1], [1, .82, .3], [1, .4, .15], [.8, .5, 1], [.5, 1, .85]] };

/* 圖騰柱：吃木材的無限踏板，全員傷害往上疊 */
/* 大招：打滿 need 下，接下來 sec 秒出手速度乘 rate */
const RAGE = { sec: 5, rate: 2.4, dmg: .85 };
const TOTEM = { id: 'totem', name: '圖騰柱', at: [3.0, 6.7], base: 320, c: [.6, 3.8], f: grow(.08, 1.2), cur: 'wood', icon: 'totem' };

/* 升級。cost = base * g^Lv */
const mul = v => '×' + (v < 10 ? v.toFixed(2) : fmt(v));
const pct = v => '+' + Math.round((v - 1) * 100) + '%';
const UPS = [
  { id: 'dmg', tab: 0, name: '武藝', eff: '提高攻擊力', desc: '每一把武器都算', icon: 'cleaver', base: 14, c: [.15, 3.8], f: grow(.16), show: mul },
  { id: 'aspd', tab: 0, name: '手速', eff: '提高攻擊速度', desc: '每一把武器都算', icon: 'speed', base: 45, g: 1.62, max: 15, f: l => Math.pow(1.05, l), show: pct },
  { id: 'bag', tab: 0, name: '疊肉高手', eff: '提高撿肉價值', desc: '疊越多越值錢，100 片封頂', icon: 'bag', base: 25, g: 1.5, max: 25, f: l => .03 * l, show: v => '最多 +' + Math.round(v * 100) + '%' },
  { id: 'combo', tab: 9, name: '連砍', eff: '提高菜刀連砍傷害', desc: '每升 2 到 3 級進一階，造型和刀光跟著變', icon: 'w:blade', base: 60, g: 1.7, max: 12, f: l => .3 + .08 * l, show: v => '最多 +' + Math.round(v * 100) + '%' },
  { id: 'multi', tab: 9, name: '霰彈', eff: '增加獵槍子彈', desc: '傷害也更高；每級進一階，造型和彈道跟著變', icon: 'w:gun', base: 260, g: 3.2, max: 5, f: l => 4 + l, show: v => '每槍 ' + v + ' 發', req: s => s.pads.gun || (s.own && s.own.gun) },
  ...[['spear', '長矛', '矛術', 130, 1.62], ['twin', '雙刀', '雙刀流', 420, 1.62], ['hammer', '破甲鎚', '鎚法', 1100, 1.62], ['bow', '冰弓', '箭術', 2600, 1.62], ['staff', '霜杖', '霜咒', 6000, 1.62]].map(([w, n, nm, base, g]) => ({ id: 'l' + w, tab: 9, name: nm, eff: '提高' + n + '傷害', desc: '每 2 級進一階，造型和特效跟著變', icon: 'w:' + w, base, g, max: 10, f: l => 1 + .06 * l, show: pct, req: s => s.kills >= WEAPONS.find(q => q.id === w).k0 })),
  { id: 'spd', tab: 0, name: '雪靴', eff: '提高移動速度', desc: '你走路更快', icon: 'boot', base: 40, g: 1.7, max: 14, f: l => 1 + .045 * l, show: pct },
  { id: 'php', tab: 0, name: '厚圍裙', eff: '提高主角血量', desc: '血打光會被抬回營地，掉一半的肉', icon: 'heart', base: 150, c: [1.2, 3.2], max: 5, f: l => 3 + l, show: v => v + ' 顆心' },
  { id: 'mag', tab: 0, name: '吸肉圍巾', eff: '擴大吸肉範圍', desc: '更遠的肉自己飛過來', icon: 'magnet', base: 35, g: 1.8, max: 10, f: l => 3.0 + .35 * l, show: v => v.toFixed(1) + ' 步' },
  { id: 'adm', tab: 1, name: '軍刀', eff: '提高隊員攻擊力', desc: '全隊每個人都算', icon: 'blade', base: 32, c: [.15, 3.8], f: grow(.16), show: mul },
  { id: 'acnt', tab: 1, name: '營帳', eff: '增加隊員上限', desc: '隊伍能帶更多人', icon: 'tent', base: 80, g: 1.5, max: 26, f: l => 4 + l, show: v => v + ' 名' },
  { id: 'agun', tab: 1, name: '獵槍隊', eff: '增加獵槍隊員', desc: '站在後面遠遠打', icon: 'gun', base: 260, g: 1.9, max: 10, f: l => l, show: v => v + ' 名', req: s => s.pads.gun },
  { id: 'ahp', tab: 1, name: '鍋蓋盾', eff: '提高隊員血量', desc: '獸王一次會掃倒好幾個人，血多才撐得住', icon: 'shield', base: 90, c: [1.1, 3.1], f: l => 2 + l, show: v => v + ' 滴血' },
  { id: 'arate', tab: 1, name: '戰吼', eff: '提高隊員攻擊速度', desc: '全隊每個人都算', icon: 'shout', base: 160, g: 1.95, max: 12, f: l => 1 + .06 * l, show: pct },
  { id: 'val', tab: 2, name: '祕製醃料', eff: '提高肉價', desc: '每片肉都更值錢', icon: 'spice', base: 70, c: [.2, 4], f: gain(0.036,1.2,2.5), show: pct },
  { id: 'wspd', tab: 2, name: '工人雪橇鞋', eff: '提高工人效率', desc: '做事更快，一趟搬更多；走路不會變快', icon: 'skate', base: 110, g: 1.62, max: 16, f: l => 0.6 + .055 * l, show: pct },
  { id: 'wcap', tab: 2, name: '工人背簍', eff: '增加工人搬運量', desc: '每趟多搬幾個', icon: 'basket', base: 120, g: 1.75, max: 12, f: l => l, show: v => '多搬 ' + v + ' 個' },
  { id: 'smelt', tab: 2, name: '爐火與鐵鎚', eff: '提高打刀速度', desc: '煉鐵和打刀都更快', icon: 'furnace', base: 100, g: 1.6, max: 18, f: l => 1 + .12 * l, show: pct },
  { id: 'nhaul', tab: 2, name: '加雇搬肉工', eff: '增加搬肉工', desc: '自動撿肉回肉庫', icon: 'hauler', base: 320, g: 3.1, max: 7, f: l => 1 + l, show: v => v + ' 名', req: s => s.pads.hauler },
  { id: 'nmine', tab: 2, name: '加雇礦工', eff: '增加礦工', desc: '自動挖礦送進熔爐', icon: 'miner', base: 220, g: 3.0, max: 4, f: l => 1 + l, show: v => v + ' 名', req: s => s.pads.miner },
  { id: 'nsmith', tab: 2, name: '加雇鐵匠', eff: '增加鐵匠', desc: '自動打刀', icon: 'smith', base: 900, g: 5, max: 2, f: l => 1 + l, show: v => v + ' 名', req: s => s.pads.smith },
  { id: 'ncour', tab: 2, name: '加雇送刀工', eff: '增加送刀工', desc: '自動送刀、補隊員', icon: 'courier', base: 700, g: 5, max: 2, f: l => 1 + l, show: v => v + ' 名', req: s => s.pads.courier },
  { id: 'cleave', tab: 9, forest: 1, cur: 'wood', name: '重劈', eff: '提高巨斧傷害', desc: '每 2 級多劈一棵樹、進一階，造型跟著變', icon: 'w:axe', base: 40, g: 1.8, max: 10, f: l => 1 + .06 * l, show: pct },
  { id: 'axe', tab: 2, forest: 1, cur: 'wood', name: '利斧', eff: '提高木材價值', desc: '每根木頭都更值錢', icon: 'axe', base: 16, c: [.2, 4], f: gain(0.036,1.2,3), show: pct },
  { id: 'heat', tab: 2, forest: 1, cur: 'wood', name: '炭火淬刀', eff: '提高爐火加成', desc: '爐子有柴時，隊員傷害更高', icon: 'fire', base: 40, c: [.2, 4], f: l => 1.3 * soft(grow(.06, 1.2)(l), [1.3,0.3]), show: mul },
  { id: 'njack', tab: 2, forest: 1, cur: 'wood', name: '加雇伐木工', eff: '增加伐木工', desc: '自動砍樹送木頭', icon: 'jack', base: 70, g: 3.0, max: 5, f: l => 1 + l, show: v => v + ' 名', req: s => s.pads.jack },
  { id: 'grow', tab: 2, forest: 1, cur: 'wood', name: '雪地樹肥', eff: '加快樹木再生', desc: '砍倒的樹更快長回來', icon: 'tree', base: 35, g: 1.7, max: 10, f: l => 1 + .18 * l, show: pct },
  { id: 'spike', tab: 2, forest: 1, cur: 'wood', name: '木樁拒馬', eff: '降低巨獸攻擊頻率', desc: '巨獸更久才打一次', icon: 'spike', base: 60, g: 1.9, max: 10, f: l => 1 + .06 * l, show: v => '間隔 +' + Math.round((v - 1) * 100) + '%' },
  { id: 'price', tab: 3, cur: 'coin', name: '招牌貨色', eff: '提高商品售價', desc: '所有店的銀魚幣收入都增加', icon: 'dish', base: 12, c: [.25, 5], f: gain(0.03,1.2,4,0.5), show: pct },
  { id: 'gspd', tab: 3, cur: 'coin', name: '大烤架', eff: '提高烤肉速度', desc: '市集烤肉和出菜更快', req: s => s.pads.market, icon: 'fire', base: 15, g: 1.55, max: 15, f: l => 1 + .14 * l, show: pct },
  { id: 'nserve', tab: 3, cur: 'coin', name: '加雇市集人手', eff: '增加市集員工', desc: '一組是送肉工和跑堂各一名', icon: 'waiter', base: 60, g: 4, max: 3, f: l => 1 + l, show: v => v + ' 組', req: s => s.pads.waiter },
  { id: 'lure', tab: 3, cur: 'coin', name: '叫賣大聲公', eff: '提高客人購買量', desc: '商店街每位客人買更多份', icon: 'shout', base: 25, g: 1.6, max: 15, f: l => 1 + .1 * l, show: pct, req: s => s.pads.street },
  { id: 'rod', tab: 3, cur: 'coin', name: '好釣竿', eff: '提高稀有魚機率', desc: '冰釣池更容易釣到大魚', icon: 'fish', base: 300, g: 1.8, max: 12, f: l => 1 + .12 * l, show: v => '×' + v.toFixed(2), req: s => s.pads.pond },
  { id: 'nport', tab: 3, cur: 'coin', name: '加雇補貨工', eff: '增加補貨工', desc: '店裡不缺貨', icon: 'porter', base: 300, g: 3, max: 5, f: l => 1 + l, show: v => v + ' 名', req: s => s.pads.porter },
  { id: 'ncol', tab: 3, cur: 'coin', name: '加雇收帳員', eff: '增加收帳員', desc: '一趟收好幾家店；滿級裝上收帳管，錢自己飛進錢箱', icon: 'cashier', base: 400, g: 4, max: 3, f: l => 1 + l, show: v => v > 3 ? '自動收帳管' : v + ' 名', req: s => s.pads.cashier },
  { id: 'crit', tab: 3, cur: 'coin', name: '弱點圖鑑', eff: '提高爆擊機率', desc: '爆擊時傷害三倍，全隊都算', icon: 'eye', base: 20, g: 1.5, max: 20, f: l => .02 * l, show: v => Math.round(v * 100) + '% 機率' },
  { id: 'bows', tab: 3, cur: 'coin', name: '弩手', eff: '增加弩手', desc: '在瞭望台自動射巨獸', icon: 'bow', base: 30, g: 2.1, max: 7, f: l => 1 + l, show: v => v + ' 名', req: s => s.pads.tower },
  { id: 'bowd', tab: 3, cur: 'coin', name: '冰晶弩箭', eff: '提高弩箭傷害', desc: '瞭望台弩手用的', icon: 'arrow', base: 26, c: [.3, 4.6], f: l => soft(grow(.13)(l), [8,0.6]), show: mul, req: s => s.pads.tower },
  { id: 'catd', tab: 3, cur: 'coin', name: '巨型冰磚', eff: '提高投石機傷害', desc: '每塊冰磚更痛', icon: 'cata', base: 60, c: [.3, 4.6], f: l => soft(grow(.14)(l), [8,0.6]), show: mul, req: s => s.pads.cata },
  { id: 'gongt', tab: 3, cur: 'coin', name: '大銅鑼', eff: '延長敲鑼加速', desc: '全員加速更久', icon: 'gong', base: 35, g: 1.8, max: 10, f: l => 12 + 1.5 * l, show: v => v + ' 秒', req: s => s.pads.gong },
  /* 夥伴：用銀魚幣請來的動物，會自己在場上幫忙 */
  { id: 'pdog', tab: 7, cur: 'coin', name: '雪橇犬', eff: '雪橇犬：自動撿肉', desc: '跑遍戰場，撿到的直接進肉庫', icon: 'dog', base: 800, c: [.7, 3.4], max: 20, f: l => l ? 3 + l : 0, show: v => v ? '每次撿 ' + v + ' 片' : '還沒來', req: s => s.shop[0].h },
  { id: 'pseal', tab: 7, cur: 'coin', name: '海豹', eff: '海豹：連續丟雪球', desc: '在旁邊一直打巨獸', icon: 'seal', base: 5000, c: [.6, 3.6], f: l => l ? grow(.2, 1.2)(l - 1) : 0, show: v => v ? '雪球傷害 ×' + v.toFixed(1) : '還沒來', req: s => s.shop[0].h },
  { id: 'pfox', tab: 7, cur: 'coin', name: '狐狸商人', eff: '狐狸：帶錢回來', desc: '每 45 秒送一袋銀魚幣', icon: 'fox', base: 25000, c: [.6, 3.4], max: 20, f: l => l ? 3 + Math.round(0.3 * l) : 0, show: v => v ? '一袋是 ' + v + ' 秒的收入' : '還沒來', req: s => s.shop[1].h },
  { id: 'pbear', tab: 7, cur: 'coin', name: '白熊', eff: '白熊：重擊巨獸', desc: '每 6 秒撲上去拍一掌', icon: 'bear', base: 90000, c: [.6, 3.6], f: l => l ? grow(.2, 1.2)(l - 1) : 0, show: v => v ? '重擊傷害 ×' + v.toFixed(1) : '還沒來', req: s => s.shop[2].h },
  { id: 'powl', tab: 7, cur: 'coin', name: '雪鴞', eff: '雪鴞：巨獸受傷更重', desc: '在頭上盤旋，全隊傷害都算', icon: 'owl', base: 400000, c: [.6, 3.6], max: 25, f: l => .06 * l, show: v => v ? '全部傷害 +' + Math.round(v * 100) + '%' : '還沒來', req: s => s.shop[3].h },
];
/* 補給：花銀魚幣立刻生效。價格跟著收入走，sec=幾秒的收入 */
const SUPPLY = [
  { id: 'bomb', key: 'E', name: '炸肉桶', icon: 'barrel', base: 60, sec: 14, cd: 20, at: 0, s: '炸一條血', note: '直接炸掉巨獸一條血', len: '馬上' }, { id: 'icy', key: 'R', name: '冰封巨獸', icon: 'iceb', base: 90, sec: 24, cd: 50, at: 0, s: '凍住巨獸', note: '巨獸結冰不能動，全隊傷害 ×1.5', len: '6 秒' },
  { id: 'ad', key: 'C', name: '發傳單', icon: 'shout', base: 60, sec: 12, cd: 75, at: 4, s: '客人湧進', note: '客人馬上湧進商店街', len: '22 秒' }, { id: 'feast', key: 'F', name: '全員大餐', icon: 'pot', base: 80, sec: 20, cd: 60, s: '全員加速', note: '你、隊員和工人全部加速', len: '15 秒' },
];
/* 升級的用途與份量：推薦清單和管家的方向看這裡。a 攻擊、m 賺錢、u 其他；數字是它大約影響整體的多少 */
const GAIN = { lspear: ['a', .06], ltwin: ['a', .06], lhammer: ['a', .06], lbow: ['a', .06], lstaff: ['a', .06], dmg: ['a', .3], aspd: ['a', .3], combo: ['a', .1], multi: ['a', .1], cleave: ['a', .1], adm: ['a', .45], acnt: ['a', .45], agun: ['a', .15], arate: ['a', .4], heat: ['a', .45], crit: ['a', .5], bows: ['a', .12], bowd: ['a', .12], catd: ['a', .12], gongt: ['a', .06], pseal: ['a', .1], pbear: ['a', .1], powl: ['a', 1], ahp: ['a', .12], spike: ['a', .06],
  bag: ['m', .15], val: ['m', .8], wspd: ['m', .3], wcap: ['m', .2], smelt: ['m', .12], nhaul: ['m', .2], nmine: ['m', .12], nsmith: ['m', .12], ncour: ['m', .1], axe: ['m', .4], njack: ['m', .25], grow: ['m', .1], price: ['m', .8], gspd: ['m', .12], nserve: ['m', .12], lure: ['m', .4], nport: ['m', .2], ncol: ['m', .2], rod: ['m', .06], pdog: ['m', .15], pfox: ['m', .15], spd: ['u', .15], php: ['u', .1], mag: ['u', .1] };
const DIRS = [['均衡', '哪個划算就先買哪個'], ['攻擊優先', '先買打得更痛的'], ['賺錢優先', '先買賺得更多的']], KEEP = [['幫你留一半', '一半收入留到夠買地上任何一塊踏板', .5], ['幫你留多一點', '八成收入先留著，管家慢慢買', .8], ['全部交給管家', '賺多少花多少，不幫你留', 0]];
const TABS = ['廚師', '隊伍', '營地', '生意', '遷營', '林場', '工程', '夥伴', '推薦', '武器'];

/* 遷營後永久保留的加成，用獸骨買 */
const PERKS = [
  { id: 'pdmg', name: '祖傳刀譜', icon: 'cleaver', base: 1, c: [.8, 1.6], f: grow(0.1, 1.2), show: mul, eff: '提高全隊傷害', desc: '你和隊員都算，永久保留' },
  { id: 'pval', name: '百年老滷', icon: 'spice', base: 1, c: [.8, 1.6], f: l => soft(grow(0.12, 1.2)(l), ECO.perm.meat), show: pct, eff: '提高肉價', desc: '永久保留' },
  { id: 'pcoin', name: '回頭客', icon: 'coin', base: 2, c: [.8, 1.6], f: l => soft(grow(0.12, 1.2)(l), ECO.perm.coin), show: pct, eff: '提高銀魚幣收入', desc: '永久保留' },
  { id: 'pwood', name: '神木年輪', icon: 'log', base: 1, c: [.8, 1.6], f: l => soft(grow(0.12, 1.2)(l), ECO.perm.meat), show: pct, eff: '提高木材收入', desc: '你砍的和工人砍的都算，永久保留' },
  { id: 'pstart', name: '老班底', icon: 'courier', base: 3, g: 2.4, max: 4, f: l => l, show: v => ['從頭蓋起', '開局有鐵匠線', '再加工人', '再加林場', '再加市集'][v], eff: '開局送設施', desc: '遷營後不用從頭蓋' },
  { id: 'pidle', name: '夜班輪值', icon: 'moon', base: 2, g: 1.9, max: 8, f: l => 4 + 2 * l, show: v => v + ' 小時', eff: '延長離線收成', desc: '你不在時幫你賺的時間上限' },
];

for (const u of PERKS) u.cur = 'bone';

/* 地區：每 5 隻巨獸換一區，四種地景輪流出現，名字和難度一直往上 */
const ZONES = [
  { name: '晨光雪原', snow: 0xf7f3ff, sun: [.46, .39, .28], amb: [.36, .37, .56], sky: [.50, .54, .70], fog: [.80, .85, .97], camp: 0xe9c9a4, camp2: 0xd6ab82, tree: 0x3f8f86 },
  { name: '極光夜谷', snow: 0xdfe4f0, sun: [.36, .38, .42], amb: [.33, .34, .43], sky: [.41, .47, .56], fog: [.29, .34, .49], camp: 0xc9a58c, camp2: 0xa98068, tree: 0x2c6f86 },
  { name: '碧藍冰湖', snow: 0xeaf8ff, sun: [.46, .42, .34], amb: [.32, .42, .56], sky: [.46, .56, .66], fog: [.62, .86, .93], camp: 0xecd6a8, camp2: 0xd8b67e, tree: 0x2f9a7e },
  { name: '緋霞火山', snow: 0xffe6df, sun: [.50, .36, .24], amb: [.40, .30, .46], sky: [.50, .44, .54], fog: [.86, .56, .58], camp: 0xd8a184, camp2: 0xb87a62, tree: 0x7a4a74 },
];

const BEASTS = [
  { id: 'yak', name: '長毛雪牛', tint: 0xa9714b, atk: 'stomp' },
  { id: 'boar', name: '獠牙雪豬', tint: 0x6f7fa8, atk: 'line' },
  { id: 'mam', name: '暴走猛獁', tint: 0x9a5a56, atk: 'stomp' },
  { id: 'rhino', name: '冰甲巨犀', tint: 0x8fb6c4, atk: 'ring' },
  { id: 'deer', name: '巨角鹿王', tint: 0xc98f5a, atk: 'line' },
];
/* 每種巨獸固定的強調色：毛色怎麼換都認得出來。gl=會不會發光 */
const ACC = { yak: { c: 0xf3dcb4, h: 0xf7e6c6 }, boar: { c: 0xff7d5c, h: 0xff7d5c }, mam: { c: 0xf0b06a, h: 0xf6bf7c }, rhino: { c: 0x7fe0ff, h: 0x8fe8ff, gl: .42 }, deer: { c: 0xf4f6ff, h: 0x7ff0e0, gl: .7 } };
const BOSSES = [4, 2, 3, 1, 0], BOSSC = [0xffc94d, 0x5cc7e8, 0xb06fe0, 0x4fd39a, 0xf27ac0, 0xf4f6ff];
const TINT2 = [null, 0x9fd4ea, 0x8d5fb0, 0x3f9a8b, 0xd0a23e, 0xc65a6a, 0x4a4f66];
const PRE = ['', '冰霜', '紫晶', '翡翠', '黃金', '熔岩', '暗夜', '星辰', '遠古', '混沌'];
const BLADES = [0xcfd8e6, 0xa9c6ff, 0xffd166, 0x7ff0ff, 0xff8a5c, 0xd59bff, 0x8affc1, 0xff6fae];

const BAL = {
  jog: 5, // 工人看得見的走路速度上限，超過的變成一趟搬更多
  mix: [1, .2, -.75, -.5], // 主角、隊員、弩和投石機、夥伴：到第 40 隻時比原本多或少幾成
  hp0: 24, hpC: [.07, 5], n0: 26, nPer: 2, nMax: 64, valC: [.16, 1.2], logC: [.1, 1.1], boneC: [6, .05, 1.8], bossHp: 2.4, bossN: 1.8,
  chop: .46, army: 1.0, armyT: .85, atkCd: [2.4, 2.8], tele: [.8, .55], mine: .0006, rx: .4,
};
/* 預警時間：越後面越短，最快 .8 秒 */
const teleOf = (st, boss) => (BAL.tele[0] + BAL.tele[1] / (1 + st / 45)) * (boss ? .94 : 1);
/* 第 c 次搬家後，巨獸血量的倍數。跟祖傳刀譜一起長，所以每座營地的手感差不多 */
const campK = c => 1 + 1.5 * Math.min(c, 20); // 雇人和開店：一座比一座貴，每座村莊都要慢慢接手
const coldOf = c => 1 + 0.1 * Math.pow(c, 1.5);
/* 殺傷力：獸王照隻數的 1.25 次方慢慢變痛，普通巨獸只漲四成；每搬一次營地多算 20 隻 */
const beastPow = (st, camp = 0, boss = true) => 1 + .012 * Math.pow(st + 20 * camp, 1.25) * (boss ? 1 : .4);
/* 隊員挨打：照「打到這隻時大家通常練到的血量」算，練得比別人多就比較耐打，但永遠不會打不死。獸王一下約四成血，剩一半、剩四分之一時更痛 */
const crewRef = (st, camp = 0) => (2 + .06 * Math.pow(st, 1.15)) * (1 + Math.min(.6, .06 * camp));
const CREW = { boss: .27, half: 1.2, mad: 1.45, beast: .28, soft: .9, over: .2, wave: [.1, .15, .2], gap: 1.7, gapB: 6.5 };
/* 獸王至少要打這麼久：血量不會低於「最近實際打出來的最高每秒傷害」× FLOOR 秒 */
const FLOOR = 27, STEADY = 22;
/* 血量倍數：前幾隻從 2 倍慢慢加到 10 倍，之後都是 10 倍。血條分成好幾條，一條大約是以前的一隻 */
const hpX = st => [2, 3, 4, 6, 7, 9][st] || 10, hpN = (st, boss) => Math.round(hpX(st) * (1 + Math.min(1, st / 60)) * (boss ? 1.5 : 1));
const clampN = (v, a, b) => v < a ? a : v > b ? b : v;
const beastInfo = (st) => {
  const cyc = Math.floor(st / BEASTS.length), boss = st % 5 === 4, b0 = BEASTS[boss ? BOSSES[cyc % 5] : st % BEASTS.length], b = boss && b0.id !== 'deer' ? { ...b0, name: b0.name + '王' } : b0; // 獸王輪流當，不會永遠是鹿
  return { ...b, boss, cyc, tint: cyc ? TINT2[(cyc - 1) % (TINT2.length - 1) + 1] : b.tint, name: (PRE[cyc % PRE.length] || '') + b.name + (cyc >= PRE.length ? ' ' + (Math.floor(cyc / PRE.length) + 1) + ' 代' : ''),
    x: hpX(st), rx: Math.pow(hpX(st), BAL.rx), bars: hpN(st, boss), hp: BAL.hp0 * hpX(st) * soft(Math.pow(1 + BAL.hpC[0] * st, BAL.hpC[1]), [150,0.6]) * (1 + st / (st + 25)) * (boss ? BAL.bossHp : 1), n: Math.round(Math.min(BAL.nMax, BAL.n0 + st * BAL.nPer) * (boss ? BAL.bossN : 1)), val: Math.pow(1 + BAL.valC[0] * st, BAL.valC[1]), size: Math.min(1.36, 1.0 + st * .015) * (boss ? 1.14 : 1) };
};
/* 舊存檔（指數型曲線）換算用：等級全部照舊，素材換成買得到差不多東西的量，難度維持在原地 */
const OLD = {
  t: (a, b) => l => Math.pow(a, l) * Math.pow(b, Math.floor(l / 10)), hp: st => Math.pow(1.17, Math.min(st, 8)) * Math.pow(1.48, clampN(st - 8, 0, 8)) * Math.pow(1.66, clampN(st - 16, 0, 24)) * Math.pow(1.56, Math.max(0, st - 40)),
  shop: l => (1 + .2 * l) * Math.pow(1.35, Math.floor(l / 5)),
};
/* 經濟改版前的加成（互相相乘的那一版），只有換算舊存檔會用到，不要改 */
const OLDF = { val: grow(.05), axe: grow(.08), price: grow(.072), pval: grow(.4, 1.2), pcoin: grow(.35, 1.2), pwood: grow(.4, 1.2), pot: grow(.15, 1.2), potc: grow(.08, 1.2), menu: grow(.5, 1.25), shop: l => 1 + .18 * Math.pow(l, 1.2) + .5 * Math.floor(l / 5) };
/* 給其他檔案用的換算。ecoPrice：一筆舊價格 → 新價格。ecoTotal：一筆「累積賺到的總量」→ 玩一樣久會賺到的新總量（對照表是機器人玩同樣時間量出來的）。
   ECO.hooks：自己有存金額的零件把 (sim, 舊存檔) => {} 放進來，換算時會叫一次 */
const ecoPrice = (v, cur = 'coin') => ecoCost(v, cur);
ECO.total = { coin: [[1e6, 1e6], [2.7e8, 2.7e7], [9.7e9, 4.8e7], [1.9e12, 1.8e8], [7.7e13, 5.6e8], [2.6e14, 1.3e9], [3.5e15, 3.3e9], [2.4e16, 5e9], [6.3e17, 1.2e10], [1e20, 3e10]], meat: [[1e5, 1e5], [1.2e7, 1.2e7], [3.8e8, 2.4e7], [1.1e11, 4.3e8], [5e12, 1.3e9], [5.4e13, 3.3e9], [1.4e15, 9.5e9], [1.2e16, 1.5e10], [1.6e17, 3.9e10], [1e20, 1e11]] };
const ecoTotal = (v, cur = 'coin') => { const T = ECO.total[cur]; if (!T || !(v > T[0][0])) return v > 0 ? v : 0; let i = 1; while (i < T.length - 1 && v > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]], k = Math.log(v / a[0]) / Math.log(b[0] / a[0]); return a[1] * Math.pow(b[1] / a[1], k); };
ECO.hooks = [];
ECO.r3 = { c: [2000, .16, .8], m: [60, 1, .82], w: [30, .6, .85] }; // 舊的每秒收入 → 新的（7 份舊進度量的）
const ecoRate = (k, v) => { const q = ECO.r3[k]; return v > 0 ? Math.min(v, soft(v * q[1], [q[0], q[2]])) : 0; };
const zoneOf = (st) => Math.floor(st / 5);
let zoneName = (st) => { const z = zoneOf(st), r = Math.floor(z / ZONES.length); return ZONES[z % ZONES.length].name + (r ? '・' + '二三四五六七八九'[Math.min(7, r - 1)] + '境' : ''); };
