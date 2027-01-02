/* 砍到天荒地凍 — 一樣一樣開放（unlock.js）
   每一區、每一種玩法都有一把鎖，條件看玩家做過什麼（總共打倒幾隻、砍幾棵樹、買幾次升級…），不看時間。
   別的零件只要問 PACE.open(S, 'wild')；鎖著時要顯示的字用 PACE.lock(S, 'wild')。清單和說明見 UNLOCKS.md。
   放在所有零件後面、menu.js 和 main.js 前面。拿掉這個檔案，全部照舊規則開放。 */
'use strict';
/* need 的種類：k 打倒巨獸 b 打倒獸王 u 買升級 t 砍倒樹 c 帶過最多幾名隊員 s 賣出幾份 h 擴店 r 廚師階數 w 有幾把武器 f 釣到幾條 x 開過幾個寶箱 p 蓋好某座 m 搬過幾次營地 */
const PACE = {
  GAP: 60, // 兩樣新東西至少隔幾秒
  NEED: { k: ['cleaver', n => `打倒 ${n} 隻巨獸`, '隻'], b: ['crown', n => `打倒 ${n} 隻獸王`, '隻'], u: ['up', n => `買 ${n} 次升級`, '次'], t: ['tree', n => `砍倒 ${n} 棵樹`, '棵'], c: ['recruit', n => `隊伍滿 ${n} 名`, '名'], s: ['shop', n => `賣出 ${n} 份商品`, '份'], h: ['market', n => `店鋪擴店 ${n} 次`, '次'], r: ['star', n => `廚師升到 ${n} 階`, '階'], w: ['w:axe@2', n => `拿到 ${n} 把武器`, '把'], f: ['fish', n => `釣到 ${n} 條魚`, '條'], x: ['food', n => `餵寶箱 ${n} 條鯛魚燒`, '條'], m: ['camp', n => `搬 ${n} 次營地`, '次'] },
  /* 順序就是開放順序。z=營地的哪一區；c=存檔用的一個字，定了不能改；say=開的時候說一句話：來這裡做什麼 */
  LIST: [
    { id: 'forge', c: 'b', z: 'B', n: '打鐵台', i: 'anvil', say: '打菜刀、招隊員', need: { k: 1, u: 2 }, area: 1 },
    { id: 'quest', c: 'q', n: '任務和升階', i: 'star', say: '完成任務，升階選獎勵', need: { k: 2 } },
    { id: 'forest', c: 'c', z: 'C', n: '林場', i: 'tree', say: '砍樹拿木材', need: { k: 3, c: 2 }, area: 1 },
    { id: 'street', c: 'd', z: 'D', n: '商店街', i: 'shop', say: '開店賺銀魚幣', need: { b: 1, t: 10 }, area: 1 },
    { id: 'gun', c: 'g', n: '獵槍', i: 'gun', say: '遠遠打、邊躲邊打', need: { k: 8, u: 12 } },
    { id: 'supply', c: 's', n: '補給', i: 'barrel', say: '花銀魚幣，立刻有效', need: { k: 10, s: 40 } },
    { id: 'spear', c: 'p', n: '長矛', i: 'w:spear@1', say: '隔著紅圈也刺得到', need: { k: 12 }, wep: 'spear' },
    { id: 'gate2', c: '2', n: '第二個入口', i: 'claws', say: '獸王也會從這裡來', need: { b: 3, t: 30 }, area: 1 },
    { id: 'pot', c: 'o', n: '大火鍋', i: 'pot', say: '一直加料，肉越賣越貴', need: { k: 18, u: 30 } },
    { id: 'elem', c: 'G', n: '武器屬性', i: 'elfire', say: '每把不同，剋到獸王多打三成', need: { k: 21, b: 4 } },
    { id: 'gong', c: 'n', n: '開飯鑼', i: 'gong', say: '敲一下，全員加速', need: { k: 24, c: 6 } },
    { id: 'chest', c: 'x', n: '武器寶箱', i: 'food', say: '餵牠鯛魚燒，吐出更強的武器', need: { k: 27, s: 300 } },
    { id: 'market', c: 'e', z: 'E', n: '烤肉市集', i: 'market', say: '烤肉賣給客人', need: { b: 6, h: 5 }, area: 1 },
    { id: 'tower', c: 't', n: '弩手瞭望台', i: 'bow', say: '弩手自動射巨獸', need: { k: 33, t: 60 } },
    { id: 'yard', c: 'y', n: '練習場', i: 'cleaver', say: '比較哪把武器最痛', need: { k: 36, w: 4 }, area: 1 },
    { id: 'king', c: 'k', n: '樹王', i: 'tree', say: '砍一分鐘，噴一地木頭', need: { k: 40, t: 110 } },
    { id: 'wild', c: 'w', n: '野外', i: 'sledge', say: '一次來一大群，用打群體的武器', need: { k: 44, r: 4 } },
    { id: 'auto', c: 'a', n: '自動武器', i: 'mgat', say: '架在前線，自己會打', need: { k: 48, u: 90 } },
    { id: 'pond', c: 'f', n: '冰釣池', i: 'fish', say: '釣魚，每種新魚都加收入', need: { k: 52, s: 1500 } },
    { id: 'fit', c: 'j', n: '造型', i: 'cap', say: '換衣服，每套都有加成', need: { k: 56, r: 6 } },
    { id: 'work', c: 'v', n: '大工程', i: 'store', say: '投入素材，蓋永遠能升級的大樓', need: { b: 12, h: 25 } },
    { id: 'swap', c: 'V', n: '魚貨攤', i: 'fish', say: '用魚換限定的東西', need: { k: 62, f: 25 } },
    { id: 'twin', c: '3', n: '雙刀', i: 'w:twin@1', say: '出手最快，大招最常來', need: { k: 66 }, wep: 'twin' },
    { id: 'butler', c: '5', n: '管家', i: 'butler', say: '自動幫你買升級', need: { k: 68, u: 150 } },
    { id: 'cata', c: 'l', n: '投石機', i: 'cata', say: '定時砸冰磚', need: { k: 73, t: 200 } },
    { id: 'gate3', c: '4', n: '第三個入口', i: 'claws', say: '獸王輪流從三個入口來', need: { b: 15, f: 10 }, area: 1 },
    { id: 'train', c: '6', n: '訓練場', i: 'recruit', say: '選一種操練，全隊變強', need: { k: 87, c: 12 }, fac: 'train' },
    { id: 'hammer', c: '8', n: '破甲鎚', i: 'w:hammer@1', say: '破冰甲最快', need: { k: 101 }, wep: 'hammer' },
    { id: 'totem', c: '9', n: '圖騰柱', i: 'totem', say: '一層一層疊，全隊更痛', need: { k: 108, t: 350 } },
    { id: 'cart', c: 'A', n: '雪地纜車', i: 'boot', say: '一下就到別的區', need: { k: 118, r: 10 }, fac: 'cart' },
    { id: 'wheel', c: 'B', n: '獎品轉盤', i: 'wheel', say: '每一格都有獎', need: { k: 127, f: 60 } },
    { id: 'cube', c: '7', n: '洗屬性', i: 'dust', say: '用碎晶洗武器的特別能力', need: { k: 132, x: 60 } },
    { id: 'aurora', c: 'W', n: '極光石', i: 'star', say: '搬營地才有，永久變強', need: { m: 1 } },
    { id: 'pet', c: 'C', n: '動物夥伴', i: 'dog', say: '撿肉、丟雪球、送禮物', need: { b: 27, s: 6000 } },
    { id: 'bow', c: 'D', n: '冰弓', i: 'w:bow@1', say: '射最遠，站定越射越痛', need: { k: 148 }, wep: 'bow' },
    { id: 'rok', c: 'E', n: '火罐投石機', i: 'mrok', say: '巨獸血多時最痛', need: { k: 160, u: 320 }, auto: 'rok' },
    { id: 'med', c: 'F', n: '醫護帳', i: 'heart', say: '倒下的隊員自己歸隊', need: { k: 172, c: 16 }, fac: 'med' },
    { id: 'hok', c: 'H', n: '鉤肉弩', i: 'mhok', say: '自己把肉鉤下來', need: { k: 198, h: 120 }, auto: 'hok' },
    { id: 'cara', c: 'I', n: '商隊驛站', i: 'coin', say: '用多的素材換缺的', need: { k: 212, t: 700 }, fac: 'cara' },
    { id: 'kennel', c: 'J', n: '夥伴小屋', i: 'dog', say: '夥伴做事更快', need: { k: 226 }, fac: 'kennel' },
    { id: 'lab', c: 'K', n: '研究所', i: 'eye', say: '六種新本事', need: { k: 241, r: 14 }, fac: 'lab' },
    { id: 'staff', c: 'L', n: '霜杖', i: 'w:staff@1', say: '巨獸變慢，隊友更痛', need: { k: 256 }, wep: 'staff' },
    { id: 'bal', c: 'M', n: '重弩', i: 'mbal', say: '專打獸王', need: { b: 54, u: 520 }, auto: 'bal' },
    { id: 'tavern', c: 'N', n: '獵人酒館', i: 'shout', say: '請高手幫打', need: { k: 288, s: 20000 }, fac: 'tavern' },
    { id: 'fro', c: 'O', n: '冰霜投石機', i: 'mfro', say: '凍住巨獸，你打更痛', need: { k: 305 }, auto: 'fro' },
    { id: 'stage', c: 'P', n: '表演舞台', i: 'star', say: '開演就湧進客人', need: { k: 323, r: 17 }, fac: 'stage' },
    { id: 'las', c: 'Q', n: '聚光冰鏡', i: 'mlas', say: '你一直打，它就發光束', need: { k: 342 }, auto: 'las' },
    { id: 'green', c: 'R', n: '溫室', i: 'tree', say: '種菜，獸王來時自動用', need: { k: 362, t: 1300 }, fac: 'green' },
    { id: 'snowman', c: 'S', n: '雪人工房', i: 'ice', say: '雪人替隊員挨打', need: { k: 383 }, fac: 'snowman' },
    { id: 'board', c: 'T', n: '懸賞板', i: 'claws', say: '巨獸變強，獎也變多', need: { b: 81, r: 20 }, fac: 'board' },
    { id: 'port', c: 'U', n: '冰海船塢', i: 'fish', say: '派船出海，關掉遊戲也會跑', need: { k: 428, f: 500 }, fac: 'port' },
  ],
  FLAG: { forge: 'zb', gate2: 'zg2', gate3: 'zg3', yard: 'zy' }, // 不用付錢、條件到了就自己開的地方：寫在 s.pads，地圖和找路都認得
  all: 0, // 測試用：設成 1 就全部當作開了
  has(s, id) { const q = PACE.by[id]; return !q || !!PACE.all || !!s.pc && s.pc.o.includes(q.c); },
  open(S, id) { return PACE.has(S.s || S, id); },
  val(s, k) { const c = s.pc.c; return k === 'k' ? s.kills : k === 'r' ? s.rank : k === 'm' ? s.camp : k === 'w' ? WEAPONS.filter(q => !q.req || q.req(s)).length : k === 'x' ? Math.max(c.x || 0, s.ch ? s.ch.n : 0) : c[k] || 0; },
  /* 每一項條件：{ i 圖示, t 白話, a 現在, n 要多少, ok, left 還差多少的白話 } */
  needs(S, id) { const s = S.s || S, q = PACE.by[id]; return Object.keys(q.need).filter(k => !(k === 'x' && typeof CHEST === 'undefined')).map(k => { const n = q.need[k], a = Math.min(n, PACE.val(s, k)), N = PACE.NEED[k]; return { k, i: N[0], t: N[1](n >= 1e4 ? fmt(n) : n), a, n, ok: a >= n, left: a >= n ? '完成' : `還差 ${fmt(Math.ceil(n - a))} ${N[2]}` }; }); },
  /* 鎖上要顯示的字；已經開了就回傳 null。{ n 名稱, i 圖示, say 用途, near 是不是接下來三樣（不是就別顯示）, f 進度 0~1, t 最缺的那一項白話, L 每一項 } */
  lock(S, id) { const s = S.s || S, q = PACE.by[id]; if (!q || PACE.has(s, id)) return null; const L = PACE.needs(s, id), w = L.filter(d => !d.ok).sort((a, b) => a.a / a.n - b.a / b.n)[0] || L[0]; return { id, n: PACE.name(q), i: q.i, z: q.z, say: q.say, near: PACE.next(s).includes(q), f: L.reduce((a, d) => a + d.a / d.n, 0) / L.length, t: w.ok ? '馬上就開' : w.t + '就開，' + w.left, L }; },
  name(q) { const g = { gate2: 1, gate3: 2 }[q.id], G = g && typeof MAP !== 'undefined' && MAP.gates && MAP.gates[g]; return G ? G.name : q.n; },
  next(S, n = 3) { const s = S.s || S, o = []; for (const q of PACE.LIST) { if (!PACE.on(q)) continue; if (!PACE.has(s, q.id)) o.push(q); if (o.length >= n) break; } return o; },
  /* 這個零件在不在（還沒併進來的東西就跳過，不會卡住順序） */
  on(q) { return !(q.id === 'chest' || q.id === 'cube') ? q.id === 'king' ? typeof TK !== 'undefined' : q.id === 'wild' ? typeof WILD !== 'undefined' : q.id === 'swap' || q.id === 'aurora' ? !!PACE.here[q.id] : q.id === 'fit' ? typeof OUTFIT !== 'undefined' : q.id === 'elem' ? typeof ELEM !== 'undefined' : q.id === 'auto' || q.auto ? typeof AUTO !== 'undefined' : q.fac ? typeof FACS !== 'undefined' && FACS.some(d => d.id === q.fac) : q.id === 'yard' ? typeof DMY !== 'undefined' : true : typeof CHEST !== 'undefined'; },
  here: {}, // 還沒做好的零件：做好的人寫 PACE.here.swap = 1 就會排進來
  met(s, q) { return Object.keys(q.need).every(k => k === 'x' && typeof CHEST === 'undefined' || PACE.val(s, k) >= q.need[k]); },
  /* 在地圖上哪裡：通路的鎖放在路口，其他放在自己的踏板 */
  gateOf(cell) { const L = Lay.now, l = L && L.links.find(q => (q.a === cell || q.b === cell) && q.need); if (!l) return null; const f = l.a === cell, a = f ? l.p[l.p.length - 1] : l.p[0], b = f ? l.p[l.p.length - 2] : l.p[1], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: a[0], z: a[1], dx: (b[0] - a[0]) / m, dz: (b[1] - a[1]) / m, w: l.w, l }; },
  CELL: { forest: 'forest', street: 'street', market: 'market', gate2: 'field2', gate3: 'field3', yard: 'yard' },
  where(S, q) {
    if (q.id === 'forge') { const L = Lay.now, l = L.links.find(k => k.need === 'zb'); if (l) return PACE.gateOf(l.b === 'camp' ? l.a : l.b); return { x: PADS.find(p => p.id === 'furnace').at[0], z: PADS.find(p => p.id === 'furnace').at[1] }; }
    if (PACE.CELL[q.id]) return PACE.gateOf(PACE.CELL[q.id]); if (q.id === 'wild') { const p = typeof WILD !== 'undefined' && !WILD.away && WILD.place(); return p ? { x: p[0], z: p[1] } : null; } if (q.id === 'chest') { const p = MAP.chest || (CHEST.spot && CHEST.spot(S)); return p && { x: p[0], z: p[1] }; }
    if (q.id === 'king') { const K = S.K; return K && { x: K.x, z: K.z }; } const p = q.id === 'pot' ? POT : q.id === 'totem' ? TOTEM : q.fac ? PADS.find(d => d.fac && d.fac.id === q.fac) : PADS.find(d => d.id === q.id); if (p && p.at && p.at[1] > -900) return { x: p.at[0], z: p.at[1] }; return null;
  },
};
PACE.by = Object.fromEntries(PACE.LIST.map(q => [q.id, q]));

/* ================= 把鎖接到原本的規則上 ================= */
{
  const has = PACE.has, P = Sim.prototype, wrap = (k, f) => { const o = P[k]; if (!o) { console.warn('unlock.js 找不到 Sim.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; };
  /* 踏板：開放後才出現。知道怎麼做的人（搬過營地）建築順序放寬，很快就蓋回來 */
  const pad = (id, f) => { const p = PADS.find(q => q.id === id); if (!p) return; const o = p.req; p.req = s => f(s, o); }, vet = s => s.camp > 0;
  { const p = PADS.find(q => q.id === 'stall'); p.cost = 18; p.req = s => !!s.pads.store; }
  pad('furnace', (s, o) => has(s, 'forge') && o(s)); pad('smith', s => !!s.pads.miner); pad('miner', (s, o) => o(s)); pad('forest', s => has(s, 'forest') && !!(vet(s) ? s.pads.stall : s.pads.miner)); pad('street', (s, o) => has(s, 'street') && (vet(s) ? !!s.pads.table : o(s))); pad('market', (s, o) => has(s, 'market') && (vet(s) ? !!s.pads.courier : o(s)));
  for (const id of ['gun', 'gong', 'tower', 'cata', 'butler', 'pond', 'wheel']) pad(id, (s, o) => has(s, id) && o(s)); pad('cata', (s, o) => o(s)); pad('fisher', s => !!s.pads.pond);
  wrap('padList', function (o) { const L = o.call(this); return L.filter(d => !(d.id === 'pot' && !has(this.s, 'pot') || d.id === 'totem' && !has(this.s, 'totem'))); });
  /* 武器：照總共打倒幾隻。以前就拿到的不會收回（s.pc.o 有記） */
  for (const q of PACE.LIST) if (q.wep) { const W = WEAPONS.find(w => w.id === q.wep), u = upById[W.up]; const k0 = W.k0; W.k0 = q.need.k; W.how = '打倒 ' + q.need.k + ' 隻巨獸'; W.req = s => PACE.all ? s.kills >= k0 : s.pc ? has(s, q.id) : s.kills >= q.need.k; u.req = s => W.req(s); }
  /* 動物夥伴、大工程、補給、任務 */
  for (const u of UPS) if (u.tab === 7) { const o = u.req; u.req = s => has(s, 'pet') && (!o || o(s)); }
  wrap('supList', function (o) { return has(this.s, 'supply') ? o.call(this) : []; });
  wrap('stepQuest', function (o) { if (has(this.s, 'quest')) o.call(this); });
  wrap('stepButler', function (o, dt) { if (has(this.s, 'work')) return o.call(this, dt); const f = this.invest; this.invest = () => false; try { o.call(this, dt); } finally { undo(this, 'invest'); } void f; });
  /* 自動武器：第一座照開放順序；之後的營地，會的都提早架 */
  if (typeof AUTO !== 'undefined') { const o = AUTO.open; AUTO.open = (s, m) => { const id = m.id === 'gat' ? 'auto' : m.id; if (!has(s, id)) return false; const n = m.need[0]; m.need[0] = 0; const r = o(s, m); m.need[0] = n; return r; }; }
  if (typeof FACS !== 'undefined') for (const d of FACS) { const q = PACE.LIST.find(k => k.fac === d.id); if (!q) continue; const p = PADS.find(k => k.fac === d), o = p.req; d.n0 = d.n; Object.defineProperty(d, 'n', { get: () => { const s = FAC.cur && FAC.cur.s; return s && s.camp > 0 ? Math.ceil(d.n0 / 4) : 0; } }); if (d.alt) { d.camp = 0; } const oo = FAC.open; void oo; p.req = s => has(s, q.id) && o(s); }
  if (typeof FACS !== 'undefined') { const o = FAC.open; FAC.open = (s, d) => { const q = PACE.LIST.find(k => k.fac === d.id); return (!q || has(s, q.id)) && o(s, d); }; }
  if (typeof CHEST !== 'undefined') { const o = CHEST.open; CHEST.open = S => (has(S.s, 'chest') || S.s.ch && S.s.ch.n > 0) && !!(S.s.pads.street && S.s.shop[0].h || o(S)); }
  if (typeof OUTFIT !== 'undefined' && OUTFIT.btnAt) { const o = OUTFIT.btnAt; OUTFIT.btnAt = (H, w) => has(H.sim.s, 'fit') ? o(H, w) : [-999, -999]; }
  if (typeof WILD !== 'undefined') WILD.ready = S => has(S.s, 'wild');
  /* 樹王還沒開放：那棵樹先不長出來 */
  wrap('stepForest', function (o, dt) { const K = this.K; if (K && !has(this.s, 'king') && typeof TK !== 'undefined') { const D = TK.data(this); if (K.st === 'up') { K.st = 'cd'; K.t = 0; if (K.tree) K.tree.st = 'gone'; } D.cd = Math.max(D.cd || 0, 3); } o.call(this, dt); });

  /* 地圖：獸穴、冰湖、練習場各有自己的鎖；第一座營地的打鐵台也先用雪堆擋住 */
  for (const k in LAYOUTS) { const L = LAYOUTS[k], C = L.cells, set = (cell, f) => { if (!C[cell]) return; C[cell].need0 = C[cell].need; C[cell].need = f; for (const l of L.links) if (l.a === cell || l.b === cell) l.need = f; }; set('field2', 'zg2'); set('field3', 'zg3'); if (C.yard) set('yard', 'zy'); }
  { const L = LAYOUTS.dawn; if (L && L.cells.camp2) { L.cells.camp2.need = 'zb'; for (const l of L.links) if ((l.a === 'camp' && l.b === 'camp2') || (l.a === 'camp2' && l.b === 'camp')) l.need = 'zb'; } }
  /* 找路的快取要知道哪些路開了；第一座營地的大路走快一點 */
  { const w = Lay.way; Lay.way = function (o, x, z, P2) { const n = P2 ? (P2.zb ? 1 : 0) + (P2.zg2 ? 2 : 0) + (P2.zg3 ? 4 : 0) + (P2.zy ? 8 : 0) : 0; if (o.wz !== n) { o.wz = n; o.way = null; } return w.call(this, o, x, z, P2); }; const sf = Lay.surf; PACE.fast = 1.25; Lay.surf = function (x, z) { const g = sf.call(this, x, z); return PACE.slowCamp && Math.hypot(x - MAP.beast[0], z - MAP.beast[1]) > 13 ? { ...g, v: g.v * PACE.fast } : g; }; }

  /* ---- 存檔與記數 ---- */
  PACE.put = (P2, f) => Object.defineProperty(P2, f, { value: 1, enumerable: false, writable: true, configurable: true }); // 不寫進存檔，讀檔時照 s.pc 重算
  PACE.flags = S => { const s = S.s, C = Lay.now.cells; let ch = 0; for (const id in PACE.FLAG) { const f = PACE.FLAG[id], cell = PACE.CELL[id], n0 = cell && C[cell] && C[cell].need0, on = has(s, id) && (!n0 || s.pads[n0]); if (on && !s.pads[f]) { PACE.put(s.pads, f); ch = 1; } } if (ch) S.colN = -1; PACE.slowCamp = s.camp === 0; };
  PACE.adopt = s => { // 沒有這套鎖的舊存檔：以前就有的全部保持開著
    const k = s.kills || 0, P2 = s.pads || {}, st = s.stage || 0, up = Object.values(s.up || {}).reduce((a, b) => a + b, 0), sh = (s.shop || []).reduce((a, q) => a + (q.l || 0), 0), vet2 = s.camp > 0, c = { b: Math.floor(k / 5), u: up + (vet2 ? 300 * s.camp : 0), t: P2.forest || vet2 ? k * 5 : 0, c: Math.max(s.fighters || 0, vet2 ? 20 : 0), s: (s.sold || 0) + (vet2 ? 5000 * s.camp : 0), h: sh + (vet2 ? 100 * s.camp : 0), f: (s.fish || []).reduce((a, q) => a + (q && q[0] || 0), 0), x: s.ch ? s.ch.n || 0 : 0 };
    if (!k && !P2.store) return { o: '', c: {}, l: -99 };
    const seen = s.seen || {}, old = { forge: 1, quest: P2.stall, forest: P2.stall || P2.forest, street: P2.hauler || P2.street, gun: P2.courier || P2.gun, supply: s.shop && s.shop[0] && s.shop[0].h, spear: k >= 5, gate2: P2.forest, pot: P2.hauler, gong: P2.hauler, chest: c.x > 0 || (P2.street && k >= 5), market: P2.hauler, tower: P2.stoker && P2.hauler, yard: 1, king: P2.forest, auto: P2.tower && st >= 12, pond: P2.waiter, fit: s.fit && s.fit.o || P2.table, work: P2.street, twin: k >= 12, cata: P2.tower, gate3: P2.market, butler: P2.waiter, cube: c.x > 0, hammer: k >= 22, totem: P2.tower && P2.jack, wheel: P2.pond, pet: s.shop && s.shop[0] && s.shop[0].h, bow: k >= 35, staff: k >= 50, elem: s.el, rok: P2.cata && st >= 20, hok: P2.cata && st >= 28, bal: P2.tower && st >= 36, fro: P2.cata && st >= 44, las: P2.tower && st >= 52 };
    let o = ''; for (const q of PACE.LIST) if (vet2 && !['wild', 'elem', 'cube', 'chest', 'fit', 'king'].includes(q.id) || old[q.id] || q.fac && (P2['f_' + q.fac] || seen['f_' + q.fac] || st >= ((typeof FACS !== 'undefined' && FACS.find(d => d.id === q.fac) || {}).n0 || 999))) o += q.c; return { o, c, l: -99 };
  };
  /* 補救：12-27 以前的版本再載一次進度會把開放順序洗掉，打過的獸王數會比打倒的總數少很多。看到這種存檔，把以前開過的一次還回去 */
  PACE.mend = s => { const p = s.pc, k = Math.floor((s.kills || 0) / 5), b = p.c.b || 0; if (k - b < 1 || b > k * .5) return s; const q = PACE.adopt(s), c = { ...q.c }; for (const i in p.c) c[i] = Math.max(c[i] || 0, p.c[i] || 0); /* 條件到了的補回來；有東西早就蓋好、條件卻還沒到，才是更早版本的老玩家，整串還他；打到 120 隻以上的分不出來，寧可多給，不能少 */ const t = { ...s, pc: { ...p, c } }, P2 = s.pads || {}, met = PACE.LIST.filter(d => PACE.met(t, d)), old = PACE.LIST.some(d => d.wep && s.own && s.own[d.wep] && !met.includes(d) && !p.o.includes(d.c)) || (s.kills || 0) >= 120 || PACE.LIST.some(d => (P2[d.id] || d.fac && P2['f_' + d.fac]) && !met.includes(d) && !p.o.includes(d.c)); let o = p.o; for (const d of [...met.map(d => d.c), ...(old ? q.o : '')]) if (!o.includes(d)) o += d; const r = { ...s, pc: { ...p, o, c } }; if (p.eh && PACE.has(r, 'elem')) { r.el = { w: {}, ...s.el, h: (s.el && s.el.h || 0) | p.eh }; delete r.pc.eh; } return r; };
  wrap('load', function (o, s) { if (this._pcMv) { s = { ...s, pc: this._pcMv }; this._pcMv = null; } if (!s.pc) s = { ...s, pc: PACE.adopt(s) }; else s = { ...s, pc: { o: s.pc.o || '', c: { ...s.pc.c }, l: s.pc.l === undefined ? -99 : s.pc.l, ...(s.pc.eh ? { eh: s.pc.eh } : {}) } }; s = PACE.mend(s); const f = {}; for (const id in PACE.FLAG) if (PACE.has(s, id)) f[PACE.FLAG[id]] = 1; s.pads = { ...s.pads }; for (const k in PACE.FLAG) delete s.pads[PACE.FLAG[k]]; if (f.zb) PACE.put(s.pads, 'zb'); this.pcT = 0; o.call(this, s); PACE.flags(this); });
  wrap('migrate', function (o, tr) { if (!this.boneGain()) return o.call(this, tr); this._pcMv = this.s.pc; const r = o.call(this, tr); this._pcMv = null; return r; });
  wrap('applyStart', function (o) { o.call(this); PACE.flags(this); });
  wrap('tally', function (o, e, d) { o.call(this, e, d); const s = this.s, c = s && s.pc && s.pc.c; if (!c) return; const k = e === 'up' ? 'u' : e === 'timber' ? 't' : e === 'sale' || e === 'sell' ? 's' : e === 'fish' ? 'f' : e === 'build' && d && d.step === 'l' ? 'h' : e === 'kill' && d.boss ? 'b' : null; if (k) c[k] = (c[k] || 0) + 1; else if (e === 'recruit') c.c = Math.max(c.c || 0, this.crew !== undefined ? this.crew : this.fighters.length); else if (e === 'chest' && d.k === 'open' && !d.merge) c.x = (c.x || 0) + d.L.length; });
  /* 條件到了就開：一次一樣，隔一分鐘；打獸王的時候先等著 */
  wrap('step', function (o, dt, inp) {
    o.call(this, dt, inp); if ((this.pcT -= dt) > 0) return; this.pcT = .5; const s = this.s, c = s.pc; if (this.b.info.boss && this.b.st !== 'dead' || this.p.stun > 0) return; if (s.time - c.l < PACE.GAP && s.time >= c.l) return;
    for (const q of PACE.LIST) if (!PACE.has(s, q.id) && PACE.on(q) && PACE.met(s, q)) { this.paceOpen(q); break; }
  });
  /* 屬性：開放前打倒的獸王先記著，開放那一刻一次學會 */
  if (typeof ELEM !== 'undefined') { wrap('step', function (o, dt, inp) { o.call(this, dt, inp); const s = this.s; if (s.el && s.el.h && !has(s, 'elem')) { s.pc.eh = (s.pc.eh || 0) | s.el.h; s.el.h = 0; } }); if (typeof Game !== 'undefined') { const o = Game.prototype.on; Game.prototype.on = function (e, d) { if (e === 'elNew' && !has(this.sim.s, 'elem')) return; return o.call(this, e, d); }; } }
  P.paceOpen = function (q, quiet) { const s = this.s; if (PACE.has(s, q.id)) return; const n = this.weps().length; s.pc.o += q.c; s.pc.l = s.time; PACE.flags(this); this.colN = -1; if (q.id === 'elem' && s.pc.eh) { s.el = s.el || { h: 0, w: {} }; s.el.h |= s.pc.eh; delete s.pc.eh; } this.recalc(); if (!quiet) { this.ev('paceOpen', { ...q, n: PACE.name(q), at: PACE.where(this, q), log: { g: 3, n: '開放' + PACE.name(q), id: q.id } }); if (q.wep && this.weps().length > n) this.ev('newWep', WEAPONS.find(w => w.id === q.wep)); } };
  /* 打倒第幾隻就給武器的那一段，改由開放順序給 */
}

/* ================= 看得到的鎖 =================
   還沒開的路口堆著雪，接下來三樣旁邊立一塊鎖頭牌，走近就寫條件；條件到了雪堆炸開，鏡頭帶過去看一眼。 */
if (typeof View !== 'undefined' && typeof Hud !== 'undefined') {
  const has = PACE.has;
  if (!ICO.sledge) ICO.sledge = c => ICO.camp(c);
  if (!ICO.lock) ICO.lock = c => { c.lineCap = 'round'; for (const [w, k] of [[22, INK], [12, '#c6cfe6']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.arc(50, 42, 19, 3.14, 0); c.lineTo(69, 52); c.moveTo(31, 42); c.lineTo(31, 52); c.stroke(); } ICO._r(c, SUN, 20, 46, 60, 44, 11); ICO._n(c, 0, () => { c.fillStyle = INK; c.beginPath(); c.arc(50, 64, 7, 0, 7); c.fill(); c.fillRect(46.5, 64, 7, 14); }); };
  /* 哪些路口被雪堵著、哪裡要立牌子：一秒算一次就夠 */
  PACE.marks = S => {
    const t = S.time, m = PACE.mk; if (m && m.S === S && t - m.t < .5 && t >= m.t && m.L === Lay.now && m.o === S.s.pc.o) return m; const s = S.s, D = [], N = [], nx = PACE.next(s, 3), P2 = s.pads;
    for (const q of PACE.LIST) if (q.area && !has(s, q.id)) { const g = PACE.where(S, q); if (!g || g.dx === undefined || PACE.on(q) === false) continue; const L = Lay.now, from = g.l && (PACE.CELL[q.id] ? (g.l.a === PACE.CELL[q.id] ? g.l.b : g.l.a) : null), nd = from && L.cells[from] && Lay.need(from); if (nd && !P2[nd]) continue; /* 路口本身還在另一道鎖後面，先不畫 */ D.push({ q, ...g, a: Math.atan2(g.dx, g.dz) }); }
    for (const q of nx) { const d = D.find(k => k.q === q), g = d || PACE.where(S, q); if (!g) continue; if (!d) { const c = Lay.cell(g.x, g.z), nd = c && Lay.need(c); if (!c || nd && !P2[nd]) continue; } const n = Math.max(1.5, (g.w || 0) / 2 + .5); N.push({ q, x: d ? g.x - g.dx * .9 + g.dz * n * .62 : g.x, z: d ? g.z - g.dz * .9 - g.dx * n * .62 : g.z, d }); }
    return PACE.mk = { S, t, L: Lay.now, o: s.pc.o, D, N };
  };
  const mesh = V => { const M = V.M, G = V.g; if (M.pcDrift) return; const mk = (k, f) => { const g = new Geo(); f(g); M[k] = G.mesh(g); }, S1 = hex(0xffffff), S2 = hex(0xdde8ff), S3 = hex(0xc3d6fb), wd = hex(0xb0764a), wdD = hex(0x8a5636), gd = hex(0xffc94d), gdD = hex(0xe09a1e), ir = hex(0xaab6d6), ink = hex(0x353063);
    /* 一公尺寬的雪堆，畫的時候照路寬拉開 */
    mk('pcDrift', g => { for (const [x, y, z, a, b, c, k] of [[-.44, .2, .05, .2, .62, .62, S2], [-.2, .34, -.05, .24, 1.0, .78, S1], [.08, .42, .08, .26, 1.24, .86, S1], [.33, .28, -.04, .22, .86, .74, S1], [.5, .12, .06, .16, .5, .56, S2], [-.06, .1, .62, .3, .36, .42, S2], [.24, .08, .56, .18, .28, .36, S1], [-.32, .06, .52, .18, .3, .34, S1], [.02, .08, -.6, .4, .4, .4, S2]]) g.at(x, y, z, q => q.ball(a, b, c, (u, v) => v < .42 ? k : v < .7 ? S2 : S3, 12)); });
    mk('pcSign', g => { g.at(0, .62, 0, q => q.box(.13, 1.3, .13, wdD, .03)); g.at(0, 1.42, .06, q => q.box(1.12, .84, .12, wd, .05)); g.at(0, 1.42, .1, q => q.box(.98, .7, .08, hex(0xfff3dc), .04)); g.at(0, 1.87, .06, q => q.ball(.6, .1, .13, S1, 12)); g.at(0, .06, 0, q => q.ball(.42, .16, .36, S1, 10)); });
    mk('pcLock', g => { g.tube([[-.13, 0, 0, .042], [-.13, .13, 0, .042], [-.08, .22, 0, .042], [0, .25, 0, .042], [.08, .22, 0, .042], [.13, .13, 0, .042], [.13, 0, 0, .042]], ir, 8); g.at(0, -.13, 0, q => q.box(.42, .33, .16, (p, n) => n[1] > .5 ? hex(0xffe07a) : gd, .05, 1)); g.at(0, -.11, .09, q => q.ball(.045, .045, .02, ink, 8)); g.at(0, -.18, .085, q => q.box(.03, .1, .02, ink, .005)); void gdD; }); };
  { const o = View.prototype.drawPets; View.prototype.drawPets = function (s, t) {
    o.call(this, s, t); const S = this.sim, G = this.g, M = this.M, X = this.x; if (!S.s.pc) return; mesh(this); const K = PACE.marks(S), c = this.cam, vis = (x, z) => Math.abs(x - c.x) < this.hw * 1.35 + 3 && z > c.z - 28 && z < c.z + 13;
    for (const d of K.D) if (vis(d.x, d.z)) { const L = PACE.lock(S, d.q.id), f = L ? L.f : 1, w = (d.w || 3) + 1.7, h = 1.12 - .34 * f; X.reset().move(d.x + d.dx * .55, 0, d.z + d.dz * .55).ry(d.a).scale(w, h, 1.25); G.draw(M.pcDrift, X); if (R() < .05) this.part({ x: d.x + (R() - .5) * w, y: 1.1 * h, z: d.z + (R() - .5), vx: .5, vy: .25, k: 10, s: .28, c: [1, 1, 1], a: .5, life: 1.1, grow: .5 }); }
    for (const q of K.N) if (vis(q.x, q.z)) { const k = PACE.lkS && PACE.lkS[q.q.id] !== undefined ? Math.max(0, 1 - (t - PACE.lkS[q.q.id]) * 2) : 0; X.reset().move(q.x, 0, q.z).rx(-.12).scale(1.4); G.draw(M.pcSign, X); X.reset().move(q.x, 2.12, q.z + .1).rx(-.3).rz(Math.sin(t * 40) * .16 * k).scale(1.7); G.draw(M.pcLock, X); }
    const b = PACE.bst; if (b && t - b.t < 1.6) { const k = clamp((t - b.t - .5) / .5, 0, 1); if (k < 1 && b.d) { X.reset().move(b.d.x + b.d.dx * .55, 0, b.d.z + b.d.dz * .55).ry(b.d.a).scale(((b.d.w || 3) + 1.7) * (1 + k * .3), Math.max(.02, (1 - k) * .8), 1.25 * (1 + k)); G.draw(M.pcDrift, X); } if (k > 0 && !b.done) { b.done = 1; this.cam.shake = Math.max(this.cam.shake, .35); const n = b.d ? 30 : 16; this.burst(b.x, .7, b.z, n, i => { const a = R() * 6.28, v = 2 + R() * 5; return { vx: Math.cos(a) * v, vy: 2 + R() * 5, vz: Math.sin(a) * v, k: 10, s: .5 + R() * .8, c: R() < .3 ? [.85, .93, 1] : [1, 1, 1], a: .9, life: .7 + R() * .5, g: 9, grow: .6 }; }); this.burst(b.x, 1.4, b.z, 14, i => { const a = i / 14 * 6.28; return { vx: Math.cos(a) * 3.4, vy: 3.2 + R() * 2, vz: Math.sin(a) * 3.4, k: 14, s: .24, c: [1, .84, .36], add: .4, life: .9, g: 5, rot: R() * 6, sp: 5 }; }); } if (t - b.t > .5) G.dec(b.x, .06, b.z, 3 + (t - b.t) * 7, 3 + (t - b.t) * 7, 4, .1, 1, .86, .4, Math.max(0, 1.6 - (t - b.t)) * .7, 0, .4); }
  }; }
  /* 走近才把條件寫出來；遠一點只有名字和進度條 */
  PACE.card = (H, c, L, x, y, k = 1) => { const W = 226 * k, rh = 21 * k, Hh = 40 * k + L.L.length * rh + 8 * k; x = clamp(x - W / 2, 8, H.w - W - 8); y = Math.max(H.safe.t + 150, y - Hh); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, x, y, W, Hh, 14 * k); c.fill(); c.stroke(); H.I(c, 'lock', x + 20 * k, y + 20 * k, 24 * k); H.fit(c, L.n, x + 36 * k, y + 13 * k, 16 * k, INK, 'left', 900, W - 44 * k); H.fit(c, L.say, x + 36 * k, y + 30 * k, 12.5 * k, '#5b5488', 'left', 700, W - 44 * k); L.L.forEach((d, i) => { const yy = y + 40 * k + i * rh + rh / 2; H.I(c, d.i, x + 20 * k, yy, 19 * k); c.fillStyle = d.ok ? TEAL : INK; H.fit(c, d.t, x + 36 * k, yy, 13.5 * k, d.ok ? '#15877a' : INK, 'left', 800, W - 116 * k); H.fit(c, d.ok ? '完成' : d.left, x + W - 12 * k, yy, 13 * k, d.ok ? '#15877a' : '#e2574c', 'right', 900, 72 * k); }); return Hh; };
  { const o = Hud.prototype.world; Hud.prototype.world = function (c, w, h) {
    o.call(this, c, w, h); const S = this.sim; if (!S.s.pc || this.panel || this.modal || this.quiet) return; const K = PACE.marks(S), k = clamp(w / 390, .9, 1.15), p = S.p, bs = S.b.info.boss && S.b.st !== 'dead'; let near = null, nd = 5.2;
    for (const q of K.N) { const d = dist(p.x, p.z, q.x, q.z); if (d < nd && !bs) { nd = d; near = q; } }
    for (const q of K.N) { if (q === near) continue; const a = this.P(q.x, 3, q.z); if (a[0] < 30 || a[0] > w - 30 || a[1] < this.safe.t + 160 || a[1] > h - 150) continue; const L = PACE.lock(S, q.q.id); if (!L) continue; this.fit(c, L.n, a[0], a[1] - 12 * k, 14.5 * k, '#fff', 'center', 900, 120, [INK, 5]); const W = 62 * k; c.fillStyle = INK; rr(c, a[0] - W / 2 - 2, a[1] - 3 * k, W + 4, 11 * k, 5.5 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, a[0] - W / 2, a[1] - 1 * k, W, 7 * k, 3.5 * k); c.fill(); if (L.f > .04) { c.fillStyle = SUN; rr(c, a[0] - W / 2, a[1] - 1 * k, Math.max(7 * k, W * L.f), 7 * k, 3.5 * k); c.fill(); } }
    if (near) { const L = PACE.lock(S, near.q.id), a = this.P(near.x, 3, near.z), hd = this.P(p.x, 2.2, p.z), e = this.edR; if (L) { let y = Math.min(a[1], hd[1] - 6); const Hh = (48 + L.L.length * 21) * k; if (e && y - Hh < e[1] + e[3] && Math.abs(a[0] - e[0] - e[2] / 2) < 113 * k + 46) y = this.P(p.x, 0, p.z + .6)[1] + 20 + Hh; PACE.card(this, c, L, a[0], y, k); } }
  }; }
  /* 開了：先看清楚是什麼、在哪裡、來做什麼。一塊紙板從下面彈上來，兩秒半就走 */
  { const o = View.prototype.on; View.prototype.on = function (e, d) { if (e === 'paceOpen') { const S = this.sim, at = d.at, near = at && dist(at.x, at.z, S.p.x, S.p.z) < 34; PACE.bst = at ? { t: this.t, x: at.x, z: at.z, d: d.area && at.dx !== undefined ? { ...at, a: Math.atan2(at.dx, at.dz) } : null } : null; if (near && S.p.stun <= 0) this.look = { x: at.x + (at.dx || 0) * 4.5, z: at.z + (at.dz || 0) * 4.5, t: d.area ? 2.4 : 1.7 }; return; } return o.call(this, e, d); }; }
  if (typeof Game !== 'undefined') { const o = Game.prototype.on; Game.prototype.on = function (e, d) { const r = o.call(this, e, d); if (e === 'paceOpen' && this.view) { this.hud.pcB = { t: 0, a: (d.area ? '' : '新玩法：') + d.n + (d.area ? '開放了' : ''), b: d.say, i: d.i }; if (this.dirty) this.dirty(); } return r; }; }
  if (typeof Sound !== 'undefined') { const o = Sound.prototype.play; Sound.prototype.play = function (e, d) { if (e !== 'paceOpen') return o.call(this, e, d); if (!this.ok('pcOpen', .8)) return; this.tone(1900, 900, .05, .16, 'square'); this.noise(2600, 1500, .05, .2, 2); this.noise(700, 120, .5, d.area ? .4 : .18, .6, 'lowpass', .42); [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .3, .13, 'triangle', .46 + i * .075)); if (d.area) [262, 392].forEach(f => this.tone(f, f, .7, .12, 'triangle', .46)); }; }
  { const u = Hud.prototype.update; Hud.prototype.update = function (dt) { u.call(this, dt); const b = this.pcB; if (b && !this.panel && !this.modal && !(this.title && this.title.t < 2.4)) { b.t += dt; if (b.t > 3.1) this.pcB = null; } }; }
  { const o = Hud.prototype.drawToasts; Hud.prototype.drawToasts = function (c, w, h) { const b = this.pcB; if (!b || !b.t || this.panel || this.modal) return o.call(this, c, w, h); const T = this.toasts; this.toasts = []; o.call(this, c, w, h); this.toasts = T; PACE.board(this, c, w, h, b); }; }
  /* 紙板：圖示、名字、一句用途。成就也用同一塊 */
  PACE.board = (H, c, w, h, b) => { const k = clamp(b.t / .28, 0, 1), z = k < 1 ? 1 - Math.pow(1 - k, 3) * .5 + Math.sin(k * 3.14) * .12 : 1, a = b.t > 2.8 ? Math.max(0, (3.1 - b.t) / .3) : 1; H.font(c, 23, 900); const wa = c.measureText(b.a).width; H.font(c, 14.5, 700); const W = Math.min(w - 32, Math.max(wa, c.measureText(b.b).width) + 104), Hh = 72, y = h < 560 ? H.safe.t + 118 : Math.min(h * .665, h - H.safe.b - 190); H.pcR = { y, H: Hh }; c.save(); c.globalAlpha = a; c.translate(w / 2, y + (1 - a) * 14); c.scale(z, z); c.fillStyle = 'rgba(35,30,71,.35)'; rr(c, -W / 2, -Hh / 2 + 5, W, Hh, 24); c.fill(); c.fillStyle = b.col || PAPER; c.strokeStyle = b.edge || SUN; c.lineWidth = 5; rr(c, -W / 2, -Hh / 2, W, Hh, 24); c.fill(); c.stroke(); c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, -W / 2 - 3, -Hh / 2 - 3, W + 6, Hh + 6, 26); c.stroke(); const ix = -W / 2 + 42; c.save(); c.beginPath(); c.arc(ix, 0, 27, 0, 7); c.fillStyle = '#ffe9ac'; c.fill(); c.clip(); c.translate(ix, 0); c.rotate(H.t * .7); c.fillStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 6; i++) { c.rotate(1.0472); c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -32); c.lineTo(7, -32); c.fill(); } c.restore(); const un = b.i2 || !b.lock; void un; H.I(c, b.i, ix, 0, 42); H.fit(c, b.a, ix + 40, -11, 23, INK, 'left', 900, W - 98); H.fit(c, b.b, ix + 40, 15, 14.5, '#5b5488', 'left', 700, W - 98); c.restore(); };
  /* 「接下來會開什麼」的清單：選單一頁，沒有選單時地圖視窗也能叫 */
  PACE.drawNext = (H, c, x, y, w, S = H.sim) => { const L = PACE.next(S, 3).map(q => PACE.lock(S, q.id)); if (!L.length) { H.fit(c, '全部都開了！', x + w / 2, y + 24, 17, INK, 'center', 900, w - 20); return y + 48; } for (const q of L) { const Hh = 58 + q.L.length * 24; c.fillStyle = '#fff'; rr(c, x, y, w, Hh, 16); c.fill(); H.I(c, q.i, x + 30, y + 28, 38); H.I(c, 'lock', x + 44, y + 42, 20); H.fit(c, q.n, x + 60, y + 19, 17, INK, 'left', 900, w - 76); H.fit(c, q.say, x + 60, y + 40, 13, '#5b5488', 'left', 700, w - 76); q.L.forEach((d, i) => { const yy = y + 62 + i * 24, bw = w - 60 - 92; H.I(c, d.i, x + 30, yy + 2, 20); H.fit(c, d.t, x + 60, yy - 3, 13.5, INK, 'left', 800, bw); H.fit(c, d.ok ? '完成' : d.left, x + w - 14, yy, 13.5, d.ok ? '#15877a' : '#e2574c', 'right', 900, 86); c.fillStyle = '#e4dcf4'; rr(c, x + 60, yy + 6, bw, 6, 3); c.fill(); c.fillStyle = d.ok ? TEAL : SUN; if (d.a / d.n > .03) { rr(c, x + 60, yy + 6, Math.max(6, bw * d.a / d.n), 6, 3); c.fill(); } }); y += Hh + 8; } return y; };
  (globalThis.NAVQ = globalThis.NAVQ || []).push(M => M.add({ group: 'camp', id: 'next', name: '開放', icon: 'lock', ord: 1, say: '接下來會開什麼、怎麼開', req: S => PACE.next(S, 1).length > 0, draw: (H, c, x, y, w, S) => PACE.drawNext(H, c, x, y, w, S) }));
  /* 小地圖（minimap.js）：鎖的字用這裡的 */
  (globalThis.MAPQ = globalThis.MAPQ || []).push(M => { const lk = id => S => { const L = PACE.lock(S, id); if (!L) return null; const w = L.L.filter(d => !d.ok).sort((a, b) => a.a / a.n - b.a / b.n)[0] || L.L[0]; return { t: L.near ? L.t : '前面的先開，再來才是這裡', now: L.near ? w.a : 0, need: L.near ? w.n : 1 }; }; const need = { forest: 'forest', street: 'street', market: 'market', yard: 'yard', gate1: 'gate2', gate2: 'gate3' }; for (const id in need) { const f = lk(need[id]); M.add({ id, lock: f }); } M.add({ id: 'forge', lock: S => S.s.camp ? null : lk('forge')(S) }); });
}
