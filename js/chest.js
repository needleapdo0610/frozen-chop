/* 砍到天荒地凍 — 武器寶箱：餵寶箱吃鯛魚燒，牠嚼一嚼吐出武器；拆掉變碎晶，碎晶拿去升級武器和洗屬性。
   放在 game.js、arms.js 之後、main.js 之前載入。規則、畫面、介面、聲音自己接到現有的類別上。
   節奏：打一陣子攢一堆 → 一口氣餵完、洗完 → 再去打。鯛魚燒和碎晶都不花銀魚幣，管家也不會碰。
   要調產量看 CHEST.FOOD、CHEST.DUST，要調洗一次多少看 CUBES 的 d，要調整體強度看 RANKS 的 atk 和 CHEST.power。 */
'use strict';

const CHEST = (() => {
const CHEST = {
  bag: 40,      // 背包格數
  wish: .4,     // 許願的武器占幾成
  merge: 5,     // 幾把合成一把高一階的（只有罕見、深淵能合）
  power: 1,     // 屬性和潛能的總開關，調小就全部變弱
  first: 30,    // 寶箱剛開放時送幾條，馬上就能爽一輪
  hello: 100,   // 舊存檔第一次打開送幾條
  oldF: 10,     // 以前一個免費寶箱換幾條
  idleT: 180,   // 幾秒沒動算放著玩
  idle: 25,     // 放著玩（還有離線）最多攢幾條，動一動就重算
  idleH: 4,     // 離線一小時幾條
  /* 哪裡會有鯛魚燒、碎晶：[條, 顆] */
  FOOD: { beast: [1, 1], boss: [2, 5], quest: [1, 1], rank: [2, 5], fish: [[0, 0], [1, 0], [3, 2], [6, 5], [12, 10]], wild: [1, 1], wild5: [3, 3], bounty: [4, 5], dig: [2, 3], star: [3, 3], kid: [3, 3], dlv: [1, 2], king: [4, 5], hare: [1, 2] },
};
/* 階級。機率在 LVS；atk=基本攻擊加成, na=幾條屬性, np=幾條潛能, dust=拆解拿幾顆碎晶 */
const RANKS = [
  { name: '普通', atk: .03, na: 1, np: 1, dust: 1, col: 0xaab6d0, hi: 0xe6ecf8 },
  { name: '稀有', atk: .055, na: 1, np: 2, dust: 3, col: 0x2f9df2, hi: 0xa9dcff },
  { name: '罕見', atk: .08, na: 2, np: 2, dust: 9, col: 0xa259ff, hi: 0xe0c4ff },
  { name: '深淵', atk: .11, na: 3, np: 3, dust: 30, col: 0xe8265e, hi: 0xff9db4 },
  { name: '傳說', atk: .13, na: 3, np: 3, dust: 90, col: 0xffa91f, hi: 0xffeaa0 },
];
/* 寶箱等級：餵得越多等級越高，高階級一個一個解鎖。at=總共餵過幾條, p=五種階級的機率（%）, must=幾條內一定開到目前最高階, gift=升到這級送幾條 */
const LVS = [
  { at: 0, p: [86, 14, 0, 0, 0], must: 12 }, { at: 60, p: [80, 20, 0, 0, 0], must: 8, gift: 10 },
  { at: 220, p: [77, 21.5, 1.5, 0, 0], must: 80, gift: 15 }, { at: 450, p: [74, 24, 2, 0, 0], must: 70, gift: 15 }, { at: 800, p: [71.5, 26, 2.5, 0, 0], must: 60, gift: 20 },
  { at: 1250, p: [69.35, 27.5, 3, .15, 0], must: 400, gift: 25 }, { at: 1800, p: [67.25, 29, 3.5, .25, 0], must: 320, gift: 25 }, { at: 2500, p: [65.15, 30.5, 4, .35, 0], must: 260, gift: 30 },
  { at: 3400, p: [63, 32, 4.5, .45, .05], must: 1600, gift: 40 }, { at: 4600, p: [61, 33.3, 5, .6, .1], must: 1200, gift: 40 }, { at: 6500, p: [59.5, 34.1, 5.6, .68, .12], must: 1000, gift: 50 },
  { at: 9000, p: [58, 34.9, 6.2, .76, .14], must: 900, gift: 60 }, { at: 12500, p: [56.5, 35.6, 6.9, .84, .16], must: 800, gift: 70 }, { at: 17000, p: [55, 36.2, 7.7, .92, .18], must: 700, gift: 80 }, { at: 23000, p: [53.5, 36.8, 8.5, 1, .2], must: 600, gift: 100 },
];
/* 以前用箱數算的等級，只拿來換算舊存檔 */
const OLV = [[0, 8], [10, 6], [25, 20], [45, 16], [75, 12], [110, 50], [160, 40], [220, 30], [300, 150], [420, 100]];
/* 性能。v=五種階級的 [最低, 最高]（%，rsec 是秒）, e=這條的一點大約等於多少總傷害（只用來算威力） */
const pc = v => '+' + (Math.round(v * 10) / 10) + '%';
const ATTRS = [
  { k: 'atk', n: '攻擊力', v: [[1.5, 2], [2, 3], [3, 4], [4, 6], [5, 7]], e: .9 },
  { k: 'spd', n: '攻擊速度', v: [[1, 2], [2, 2.5], [2.5, 3.5], [3, 4], [3.5, 5]], e: 1 },
  { k: 'crit', n: '爆擊機率', v: [[1, 1.5], [1.5, 2], [2, 2.5], [2.2, 3], [2.6, 3.5]], e: 1.2 },
  { k: 'cdmg', n: '爆擊傷害', v: [[4, 6], [6, 9], [9, 13], [13, 17], [16, 22]], e: .28 },
  { k: 'reach', n: '攻擊距離', v: [[3, 5], [5, 8], [8, 11], [11, 15], [15, 20]], e: .1 },
  { k: 'boss', n: '對獸王傷害', v: [[3, 4], [4, 6], [6, 9], [9, 13], [13, 18]], e: .45 },
  { k: 'sup', n: '收尾招傷害', v: [[4, 6], [6, 9], [9, 13], [12, 16], [16, 22]], e: .35 },
  { k: 'need', n: '大招充能', v: [[3, 4], [4, 6], [6, 8], [8, 11], [11, 15]], e: .3 },
  { k: 'rsec', n: '大招時間', v: [[.1, .2], [.2, .3], [.3, .5], [.5, .8], [.8, 1.2]], e: 5, u: v => '+' + v.toFixed(1) + ' 秒' },
  { k: 'ice', n: '破冰甲', v: [[5, 8], [8, 12], [12, 17], [17, 24], [24, 34]], e: .08 },
  { k: 'meat', n: '多掉肉片', v: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 7]], e: .2 },
  { k: 'wood', n: '砍樹木材', v: [[5, 8], [8, 12], [12, 18], [18, 26], [26, 38]], e: .04 },
  { k: 'mv', n: '移動速度', v: [[1, 1.5], [1.5, 2], [2, 3], [3, 4], [4, 6]], e: .3 },
];
/* 潛能等級：跟武器階級分開算。up=用一顆雪冰塊升級的機率（%）, must=進度滿多少必升 */
const PGR = [null,
  { name: '微光', col: 0x6fb7e8, up: 3.5, must: 40 },
  { name: '明亮', col: 0x9b7bff, up: 1.3, must: 100 },
  { name: '璀璨', col: 0xffa21a, up: .5, must: 240 },
  { name: '極光', col: 0x12b886, up: 0, must: 0 },
];
const SUB = [1, .22, .12]; // 第一條一定是目前等級；第二、三條有這個機率也是，不然低一級
/* 潛能詞條。f=哪一類, g=最低潛能等級, r=最低武器階級, w=限定武器, v=四個等級的數值, t=說明, e=一點大約值多少總傷害, x=抽中的比重
   只能往後加，不能改順序：存檔記的是第幾條。k 是數字型，直接加到同名屬性上 */
const FAM = { atk: { n: '攻擊', c: 0xe8505a }, spd: { n: '速度', c: 0x2fa8d8 }, crit: { n: '爆擊', c: 0xf08a1c }, boss: { n: '獸王', c: 0xa0522d }, rage: { n: '大招', c: 0xd8437f }, elem: { n: '屬性', c: 0x6a6ff0 }, guard: { n: '防守', c: 0x2f9e78 }, loot: { n: '收穫', c: 0x8a9a1c } };
const sc = v => '等於你 ' + v + ' 秒的傷害'; // 用自己最近的每秒傷害算，所以每種武器都一樣值錢
const POTS = [
  { id: 'atk', f: 'atk', n: '攻擊力', k: 'atk', v: [2, 3, 5, 8], e: .9, x: 12 },
  { id: 'spd', f: 'spd', n: '攻擊速度', k: 'spd', v: [1.5, 3, 4, 5.5], e: 1, x: 12 },
  { id: 'crit', f: 'crit', n: '爆擊機率', k: 'crit', v: [1, 2, 2.8, 3.5], e: 1.2, x: 12 },
  { id: 'cdmg', f: 'crit', n: '爆擊傷害', k: 'cdmg', v: [6, 11, 17, 25], e: .28, x: 12 },
  { id: 'boss', f: 'boss', n: '對獸王傷害', k: 'boss', v: [4, 8, 12, 17], e: .45, x: 12 },
  { id: 'sup', f: 'atk', n: '收尾招傷害', k: 'sup', v: [4, 8, 12, 16], e: .4, x: 12 },
  { id: 'need', f: 'rage', n: '大招充能', k: 'need', v: [5, 9, 14, 20], e: .25, x: 12 },
  { id: 'rdmg', f: 'rage', n: '大招傷害', k: 'rdmg', v: [3, 6, 9, 13], e: .6, x: 12 },
  { id: 'ice', f: 'boss', n: '破冰甲', k: 'ice', v: [8, 14, 22, 32], e: .08, x: 10 },
  { id: 'meat', f: 'loot', n: '多掉肉片', k: 'meat', v: [1, 2, 4, 6], e: .2, x: 10 },
  { id: 'opener', f: 'atk', n: '先聲奪人', g: 1, v: [10, 16, 24, 33], e: .16, x: 6, t: v => `巨獸出場 8 秒內，傷害 +${v}%` },
  { id: 'stand', f: 'atk', n: '紮穩馬步', g: 1, v: [2, 4, 6, 8], e: .9, x: 6, t: v => `站著不動 1 秒後，傷害 +${v}%` },
  { id: 'move', f: 'spd', n: '邊走邊打', g: 1, v: [8, 14, 20, 28], e: .2, x: 6, t: v => `走動時，傷害 +${v}%` },
  { id: 'low', f: 'guard', n: '背水一戰', g: 1, v: [15, 25, 36, 50], e: .08, x: 6, t: v => `只剩一顆愛心時，傷害 +${v}%` },
  { id: 'full', f: 'guard', n: '毫髮無傷', g: 1, v: [2, 4, 6, 8], e: .9, x: 6, t: v => `愛心全滿時，傷害 +${v}%` },
  { id: 'exec', f: 'boss', n: '收割時刻', g: 1, v: [7, 12, 18, 25], e: .28, x: 6, t: v => `巨獸血剩三成以下，傷害 +${v}%` },
  { id: 'dodge', f: 'guard', n: '閃身反擊', g: 2, v: [0, 13, 19, 27], e: .3, x: 6, t: v => `躲開紅圈後 4 秒，傷害 +${v}%` },
  { id: 'stack', f: 'spd', n: '越戰越勇', g: 2, v: [0, 4, 6, 9], e: .9, x: 6, t: v => `不停手，每 5 下傷害 +1%，最多 +${v}%` },
  { id: 'ember', f: 'elem', el: 'fire', n: '餘燼', g: 1, v: [.08, .15, .22, .32], e: 25, x: 6, t: v => `每 4 秒點一次火，燒掉的${sc(v)}` },
  { id: 'bolt', f: 'elem', el: 'bolt', n: '落雷', g: 2, v: [0, .22, .35, .5], e: 16, x: 6, t: v => `每 6 秒落一道雷，${sc(v)}` },
  { id: 'slow', f: 'elem', el: 'ice', n: '刺骨寒氣', g: 1, v: [5, 9, 13, 18], e: .15, x: 6, t: v => `打中後，巨獸出手慢 ${v}%` },
  { id: 'freeze', f: 'elem', el: 'ice', n: '冰封', g: 3, v: [0, 0, 1.2, 1.8], e: 3, x: 5, t: v => `打掉一條血，凍住巨獸 ${v} 秒（12 秒一次）` },
  { id: 'split', f: 'crit', n: '爆擊分裂', g: 3, v: [0, 0, .09, .12], e: 52, x: 5, t: v => `爆擊再分裂成三發，${sc(v)}（2 秒一次）` },
  { id: 'leech', f: 'guard', n: '吸血', g: 2, v: [0, 26, 20, 14], e: .1, x: 5, t: v => `爆擊補一顆愛心（${v} 秒一次）` },
  { id: 'ghost', f: 'spd', n: '冰影分身', g: 3, v: [0, 0, 5, 7], e: 1, x: 4, t: v => `冰影跟著你一起打，每下多 ${v}% 傷害` },
  { id: 'echo', f: 'rage', n: '大招連放', g: 4, v: [0, 0, 0, 1.6], e: 6, x: 4, t: v => `大招結束，馬上再放一次 ${v} 秒` },
  { id: 'bomb', f: 'loot', n: '肉彈', g: 2, v: [0, .2, .32, .45], e: 14, x: 5, t: v => `撿滿 40 片肉丟一顆肉彈，${sc(v)}（5 秒一次）` },
  { id: 'shatter', f: 'boss', n: '碎甲爆', g: 2, v: [0, 1.6, 2.6, 3.8], e: 1.5, x: 5, t: v => `打破冰甲時炸開，${sc(v)}` },
  { id: 'twice', f: 'atk', n: '收尾再來', g: 3, v: [0, 0, 14, 21], e: .4, x: 5, t: v => `收尾招有 ${v}% 機率再打一次` },
  { id: 'charge', f: 'atk', n: '蓄勢一擊', g: 2, v: [0, .35, .6, .8], e: 10, x: 5, t: v => `每 10 秒，下一擊特別重，多${sc(v).slice(2)}` },
  { id: 'timber', f: 'loot', n: '順勢倒木', g: 1, v: [8, 14, 22, 32], e: .03, x: 5, t: v => `砍樹有 ${v}% 機率整棵直接倒` },
  { id: 'gold', f: 'loot', n: '金肉片', g: 3, v: [0, 0, 4, 7], e: .3, x: 4, t: v => `爆擊有 ${v}% 機率掉金肉，一片抵三片` },
  { id: 'magnet', f: 'loot', n: '大胃口', g: 1, v: [10, 16, 24, 34], e: .04, x: 5, t: v => `吸肉範圍 +${v}%` },
  { id: 'rally', f: 'rage', n: '全軍號令', g: 2, v: [0, 7, 11, 16], e: .35, x: 5, t: v => `放大招後 6 秒，隊員傷害 +${v}%` },
  { id: 'shield', f: 'guard', n: '怒氣護體', g: 3, v: [0, 0, 26, 16], e: .1, x: 4, t: v => `放大招時多一層冰盾，擋一次攻擊（${v} 秒一次）` },
  { id: 'mark', f: 'crit', n: '深淵印記', g: 3, r: 3, v: [0, 0, .27, .36], e: 18, x: 5, t: v => `爆擊疊印記，滿 10 層炸開，${sc(v)}（5 秒一次）` },
  { id: 'pact', f: 'guard', n: '深淵契約', g: 3, r: 3, v: [0, 0, 24, 36], e: .15, x: 5, t: v => `挨打後 8 秒，傷害 +${v}%` },
  { id: 'maw', f: 'rage', n: '深淵巨口', g: 3, r: 3, v: [0, 0, .5, .8], e: 9, x: 5, t: v => `大招中每打掉一條血，大招延長 ${v} 秒` },
  { id: 'rift', f: 'elem', el: 'dark', n: '深淵裂縫', g: 4, r: 3, v: [0, 0, 0, .7], e: 13, x: 4, t: v => `每 8 秒在巨獸腳下裂開，${sc(v)}` },
  { id: 'quake', f: 'atk', n: '餘震', g: 2, w: ['axe', 'hammer'], v: [0, 8, 12, 17], e: .45, x: 6, t: v => `收尾招後地面再震一次，多 ${v}% 傷害` },
  { id: 'gale', f: 'spd', n: '連斬', g: 2, w: ['blade', 'twin', 'spear'], v: [0, 3, 5, 8], e: 1, x: 6, t: v => `每一下有 ${v}% 機率立刻多砍一下` },
  { id: 'chase', f: 'spd', n: '追影', g: 2, w: ['gun', 'bow', 'staff'], v: [0, 3, 5, 8], e: 1, x: 6, t: v => `每一發有 ${v}% 機率多射一發` },
  { id: 'weak', f: 'elem', n: '屬性剋制', g: 1, v: [3, 5, 7, 10], e: .3, x: 7, t: v => `屬性剋到巨獸時，傷害再 +${v}%` },
  { id: 'aura', f: 'elem', n: '屬性增幅', g: 1, v: [10, 18, 28, 40], e: .1, x: 7, t: v => `七種屬性的特效 +${v}%` },
];
POTS.forEach((q, i) => q.i = i);
/* 傳說武器各有一條專屬潛能，不會被洗掉。every=幾下一次, k=等於幾下 */
const UNIQ = {
  blade: { n: '千層快刀', every: 6, k: .4, t: '每 6 刀，飛出一圈極光刀輪' },
  axe: { n: '劈開山頭', every: 9, k: .8, t: '每 9 下，劈出橫掃戰場的巨斧；砍樹時附近的樹一起倒' },
  gun: { n: '三連爆', every: 6, k: .46, t: '爆肉彈一次射出三顆' },
  spear: { n: '貫日', every: 5, k: .45, t: '收尾招把光矛釘在巨獸身上，兩秒後炸開' },
  twin: { n: '影舞雙生', every: 8, k: .7, t: '收尾招後，影子從背後再砍兩刀' },
  hammer: { n: '天墜', every: 4, k: .36, t: '每 4 下，天上砸下一把巨鎚，打斷巨獸出手' },
  bow: { n: '流星弓', every: 1, k: .09, t: '站定連射，第 5 箭起每箭帶一顆流星' },
  staff: { n: '永凍花', every: 10, k: .9, t: '每 10 下，在巨獸腳下開一朵大冰花' },
};
if (typeof ARM !== 'undefined') for (const q of ARM.list) { if (q.uq) UNIQ[q.w.id] = q.uq; const P = POTS.find(v => v.id === q.pot); if (P && P.w && !P.w.includes(q.w.id)) P.w.push(q.w.id); }
/* 組合：兩條同類有小加成，三條同類或特定三類湊齊，多一個有名字的效果 */
const PAIR = { atk: ['atk', 3, '攻擊力'], spd: ['spd', 2, '攻擊速度'], crit: ['crit', 1.5, '爆擊機率'], boss: ['boss', 4, '對獸王傷害'], rage: ['need', 4, '大招充能'], elem: ['elem', 15, '屬性效果'], guard: ['mv', 3, '移動速度'], loot: ['meat', 2, '多掉肉片'] };
const SETS = [
  { id: 'smash', n: '千斤重擊', f: ['atk', 'atk', 'atk'], e: 8, t: '每 8 秒，自動放出一記重擊' },
  { id: 'after', n: '殘影連舞', f: ['spd', 'spd', 'spd'], e: 8, t: '每 12 下，殘影再補三刀' },
  { id: 'eye', n: '暴風眼', f: ['crit', 'crit', 'crit'], e: 8, t: '每 8 次爆擊，捲起一圈風刃' },
  { id: 'hunt', n: '獵王誓約', f: ['boss', 'boss', 'boss'], e: 8, t: '獸王每掉一條血，傷害 +20%，維持 5 秒' },
  { id: 'burn', n: '不熄怒火', f: ['rage', 'rage', 'rage'], e: 7, t: '大招多 1.2 秒，放完留三成怒氣' },
  { id: 'tri', n: '冰火雷', f: ['fire', 'ice', 'bolt'], el: 1, e: 9, t: '餘燼、落雷、寒氣這些效果再強一半' },
  { id: 'storm', n: '屬性共鳴', f: ['elem', 'elem', 'elem'], e: 7, t: '每 6 秒多放一次屬性爆發' },
  { id: 'wall', n: '打不倒', f: ['guard', 'guard', 'guard'], e: 4, t: '血打光時留住最後一顆愛心，90 秒一次' },
  { id: 'feast', n: '大豐收', f: ['loot', 'loot', 'loot'], e: 3, t: '打倒巨獸，多噴 12 片肉' },
  { id: 'king', n: '王者之勢', f: ['boss', 'crit', 'rage'], e: 6, t: '大招中打獸王，傷害 +18%' },
  { id: 'poise', n: '攻守合一', f: ['atk', 'guard', 'spd'], e: 5, t: '愛心全滿時，傷害 +8%' },
];
/* 洗法。d=一次幾顆碎晶, up=會不會升潛能等級, both=新舊並排讓你選, one=只洗一條, at=洗的是性能不是潛能 */
const CUBES = [
  { id: 'all', n: '重洗', t: '潛能全部換新，舊的不留', d: 6, up: 1, pt: 1, col: 0xdff1ff, c2: 0x3f9be0 },
  { id: 'pick', n: '並排挑', t: '新舊放一起，挑一組留下', d: 10, up: 1, pt: 1, both: 1, col: 0xc9b8ff, c2: 0x7a5be0 },
  { id: 'line', n: '單洗一條', t: '只重洗你選的那一條', d: 14, up: 0, pt: 0, one: 1, col: 0xffc4a3, c2: 0xe8683a },
  { id: 'attr', n: '洗性能', t: '攻擊力下面那幾條重骰，新舊挑一組', d: 10, up: 0, pt: 0, both: 1, at: 1, col: 0xa6ffe0, c2: 0x12a37d },
];
const OLDQ = [6, 10, 14, 30]; // 以前的四種冰塊，一顆換幾顆碎晶
/* 武器等級一級幾顆碎晶：每一把都一樣，帶哪一把上場都練得起來 */
const WCOST = { 5: [4, 8, 14, 24, 36], 10: [2, 3, 4, 6, 8, 10, 13, 16, 20, 25], 12: [2, 2, 3, 4, 5, 7, 9, 11, 14, 17, 20, 24] };
for (const u of UPS) if (u.tab === 9 && !u.au) { u.cur = 'dust'; u.dc = WCOST[u.max] || Array.from({ length: u.max || 60 }, (_, l) => Math.ceil(2 * Math.pow(1.3, l))); }
CURN.dust = '碎晶'; CURI.dust = 'dust'; CURN.food = '鯛魚燒'; CURI.food = 'food';

/* ---------- 存檔：一把武器一小段字 ---------- */
const C62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
Object.assign(CHEST, {
  /* 種類 階級 記號(1 鎖 2 裝備 4 新) 屬性(0-6) 性能…(哪條,品質 0-9) 潛能等級 潛能…(哪條,等級) 升級進度(兩個字) */
  enc(o) { return C62[o.w] + o.r + ((o.lock ? 1 : 0) + (o.on ? 2 : 0) + (o.nu ? 4 : 0)) + (o.el || 0) + o.a.map(q => C62[q[0]] + q[1]).join('') + o.g + o.p.map(q => C62[q[0]] + q[1]).join('') + C62[o.gp >> 5] + C62[o.gp & 31]; },
  dec(s) {
    const R0 = RANKS[+s[1]], w = C62.indexOf(s[0]); if (!R0 || !WEAPONS[w]) return null; const f = +s[2], o = { w, r: +s[1], lock: f & 1, on: f & 2 ? 1 : 0, nu: f & 4 ? 1 : 0, el: +s[3] <= CHEST.nEl() ? +s[3] : 0, a: [], p: [] }; let i = 4;
    for (let k = 0; k < R0.na; k++, i += 2) { const a = C62.indexOf(s[i]), q = +s[i + 1]; if (!ATTRS[a] || !(q >= 0)) return null; o.a.push([a, q]); } o.g = +s[i++]; if (!PGR[o.g]) return null;
    for (let k = 0; k < R0.np; k++, i += 2) { const a = C62.indexOf(s[i]), q = +s[i + 1]; if (!POTS[a] || !(q >= 1 && q <= 4)) return null; o.p.push([a, q]); } o.gp = Math.max(0, C62.indexOf(s[i])) * 32 + Math.max(0, C62.indexOf(s[i + 1])); return o;
  },
  /* n 餵過幾條 m 保底數到哪 d 碎晶 f 鯛魚燒 w 想要哪一種 s 幾階以上要停下來 k 幾階以上留在背包 sw 沒帶在身上的自動換 a 自動餵 z 放著玩攢了幾條 y x 現在還能掉幾條鯛魚燒、幾顆碎晶 b 武器 */
  fresh() { return { v: 2, n: 0, m: 0, d: 0, f: CHEST.first, w: -1, s: 3, k: 2, sw: 1, a: 0, z: 0, y: CHEST.FLOW.y, x: CHEST.FLOW.x, b: [] }; },
  /* 舊存檔換一次：等級、進度、武器、潛能都不動；免費寶箱變鯛魚燒，冰塊和碎晶照買得到的次數換 */
  up2(o) {
    const q = o.q || [], n = Math.max(0, +o.n || 0); let l = 0; while (OLV[l + 1] && n >= OLV[l + 1][0]) l++; const a = OLV[l][0], b = OLV[l + 1] ? OLV[l + 1][0] : a * 2, A = LVS[l].at, B = LVS[l + 1].at, t = clamp((n - a) / (b - a), 0, .98), m = clamp((+o.m || 0) / OLV[l][1], 0, .98);
    const r = { ...CHEST.fresh(), n: n ? Math.floor(A + (B - A) * t) || 1 : 0, m: Math.floor(m * LVS[l].must), d: Math.ceil((+o.d || 0) * 1.5) + OLDQ.reduce((s, v, i) => s + v * Math.max(0, Math.floor(+q[i] || 0)), 0), f: n ? Math.max(0, Math.floor(+o.f || 0)) * CHEST.oldF + CHEST.hello : CHEST.first, w: o.w >= 0 ? o.w : -1, k: Math.max(2, Math.min(3, +o.au || 0)), b: o.b, hi: n ? 1 : 0 };
    r.b = r.b.map(v => { try { const e = CHEST.dec(String(v)); e.gp *= 2; return CHEST.enc(e); } catch (e) { return v; } }); return r;
  },
  /* 這局的寶箱資料。s.ch 是存檔裡的樣子，C.L 是解開的武器清單 */
  of(S) {
    const s = S.s; if (S.chR && S.chR.raw === s.ch && s.ch) return S.chR; let raw = s.ch; const f = CHEST.fresh(); if (raw && typeof raw === 'object' && !Array.isArray(raw)) { if (!Array.isArray(raw.b)) raw.b = []; raw = raw.v === 2 ? { ...f, ...raw } : CHEST.up2(raw); } else raw = f; s.ch = raw; for (const k of ['y', 'x']) raw[k] = Math.min(CHEST.FLOW[k], +raw[k] >= 0 ? +raw[k] : 0); for (const k of ['n', 'm', 'd', 'f', 'z', 'y', 'x']) raw[k] = Math.min(1e7, Math.max(0, Math.floor(+raw[k]) || 0)); raw.w = raw.w >= 0 && raw.w < WEAPONS.length ? Math.floor(raw.w) : -1; raw.s = clamp(Math.floor(+raw.s) || 0, 1, 5); raw.k = clamp(Math.floor(+raw.k) || 0, 1, 4); raw.a = raw.a ? 1 : 0; raw.sw = raw.sw ? 1 : 0;
    const L = raw.b.map(q => { try { return CHEST.dec(String(q)); } catch (e) { return null; } }).filter(Boolean).slice(0, CHEST.bag + 10), seen = {}; for (const o of L) if (o.on) { if (seen[o.w]) o.on = 0; seen[o.w] = 1; } return S.chR = { raw, L, mod: {} };
  },
  put(S) { const C = CHEST.of(S); C.raw.b = C.L.map(CHEST.enc); C.mod = {}; C.wp = null; },
  open(S) { return !!(S.s.pads.street && S.s.shop[0].h && S.s.kills >= 5) || CHEST.of(S).raw.n > 0; }, // 什麼時候開始有寶箱；開過一次就永遠都在，搬到新營地也看得到背包
  /* 分階段開放（unlock.js）沒開潛能以前，冰塊那一頁先不出現；沒有那個檔案就一直都開 */
  cubeOpen(S) { return typeof PACE === 'undefined' || !PACE.open || !!PACE.open(S, 'cube'); },
  /* 搬營地時全部帶走的東西 */
  keep(S) { const C = CHEST.of(S), c = C.raw; return { n: C.L.length, on: C.L.filter(o => o.on).length, food: c.f, dust: c.d, lv: CHEST.lv(S) + 1 }; },
  /* ---------- 掉落 ---------- */
  /* 拿到鯛魚燒和碎晶。放著玩的時候鯛魚燒攢到上限就不再掉，碎晶減半 */
  gain(S, k, i, at) {
    const c = CHEST.of(S).raw, F = CHEST.FOOD[k], q = i === undefined ? F : F[i]; if (!q) return; const lazy = (S.chQ || 0) > CHEST.idleT, f0 = CHEST.open(S) ? q[0] : 0; let f = Math.min(f0, c.y), d = Math.min(q[1], c.x);
    /* 份量用完的時候，打倒大的還是一定有一條 */ if (!f && f0 && CHEST.BIG.includes(k)) f = 1;
    if (lazy) { f = Math.max(0, Math.min(f, CHEST.idle - c.z)); c.z += f; if (R() < .5) d = Math.floor(d / 2); } c.y = Math.max(0, c.y - f); c.x = Math.max(0, c.x - d); CHEST.got(S, d, f, null, at || k);
  },
  /* 大家共用的份量：不管刷野外、打王、釣魚還是做任務，加起來都是照這個速度補。平常玩碰不到，專挑最快的刷才會慢下來。只有在玩的時候補 */
  FLOW: { f: 4, d: 5, y: 20, x: 30 }, BIG: ['boss', 'king', 'bounty'],
  flow(S, dt) { if ((S.chQ || 0) > CHEST.idleT || !CHEST.open(S)) return; const c = CHEST.of(S).raw, L = CHEST.FLOW; for (const [k, v, t] of [['y', L.f, 'chY'], ['x', L.d, 'chX']]) { S[t] = (S[t] || 0) + dt * v / 60; if (S[t] >= 1) { S[t]--; c[k] = Math.min(L[k], c[k] + 1); } } },
  /* 直接給（野外、別的零件也用這個）：d 碎晶、f 鯛魚燒、q 以前的四種冰塊 */
  got(S, d = 0, f = 0, q = null, src = '') { const c = CHEST.of(S).raw; if (q) q.forEach((v, i) => { d += v * OLDQ[i]; }); d = Math.max(0, Math.floor(d)); f = Math.max(0, Math.floor(f)); if (!d && !f) return; c.d += d; c.f += f; S.chG = (S.chG || 0) + f; S.ev('chest', { k: 'food', n: f, d, src }); },
  /* 最近一小時大概拿幾條：拿來說「再打幾分鐘就夠一輪」。用這次開著遊戲的實際數字，剛開就先用一般的 */
  perMin(S) { const t = (S.chGT || 0) / 60; return clamp(((S.chG || 0) + 3 * 6) / (t + 6), .8, 12); },
  ROUND: 40, // 幾條算一輪
  wait(S, n = CHEST.ROUND) { const c = CHEST.of(S).raw, l = n - c.f, v = CHEST.perMin(S), a = Math.min(l, c.y); return l <= 0 ? 0 : Math.max(1, Math.round(a / v + (l - a) / Math.min(v, CHEST.FLOW.f))); },
  /* ---------- 抽 ---------- */
  pickW(L, f) { let t = 0; for (const q of L) t += f(q); let k = R() * t; for (const q of L) if ((k -= f(q)) < 0) return q; return L[L.length - 1]; },
  lvAt(n) { let l = 0; while (LVS[l + 1] && n >= LVS[l + 1].at) l++; return l; }, lv(S) { return CHEST.lvAt(CHEST.of(S).raw.n); }, // 0 起算，畫面上 +1
  topR(l) { let r = 4; while (!LVS[l].p[r]) r--; return r; }, // 這個等級開得到的最高階
  /* 先照目前等級抽，再把總數加一；升級就送幾條 */
  rollRank(S) { const c = CHEST.of(S).raw, l = CHEST.lv(S), L = LVS[l], top = CHEST.topR(l); c.m++; const r = c.m >= L.must ? top : L.p.indexOf(CHEST.pickW(L.p, q => q)); if (r === top) c.m = 0; c.n++; const l2 = CHEST.lv(S); if (l2 > l) { c.f += LVS[l2].gift || 0; if (CHEST.topR(l2) > top || c.m >= LVS[l2].must) c.m = 0; S.chUp = l2; } return r; },
  rollKind(S) { const c = CHEST.of(S).raw, L = S.weps().map(q => WEAPONS.findIndex(w => w.id === q.id)); return L.includes(c.w) && R() < CHEST.wish ? c.w : L[Math.floor(R() * L.length)]; },
  pool(o, g) { return POTS.filter(q => (q.g || 1) <= g && (q.r || 0) <= o.r && (!q.w || q.w.includes(WEAPONS[o.w].id))); },
  /* 抽一條。have=已經有的：特別效果不重複，數字型可以重複 */
  rollLine(o, i, have) { const g = o.g > 1 && R() >= SUB[i] ? o.g - 1 : o.g, used = have.filter(q => !POTS[q[0]].k).map(q => q[0]), L = CHEST.pool(o, g).filter(q => !used.includes(q.i)); return [CHEST.pickW(L, q => q.x).i, g]; },
  rollAll(o, keep = []) { const out = []; for (let i = 0; i < o.p.length; i++) if (keep.includes(i)) out[i] = o.p[i]; for (let i = 0; i < o.p.length; i++) if (!keep.includes(i)) out[i] = CHEST.rollLine(o, i, out.filter(Boolean)); return out; },
  make(w, r) { const o = { w, r, lock: 0, on: 0, nu: 1, el: CHEST.rollEl(r), a: [], p: new Array(RANKS[r].np).fill(0), g: 1, gp: 0 }, k = R(); o.g = r === 4 ? (k < .3 ? 3 : 2) : r === 3 ? (k < .1 ? 3 : k < .5 ? 2 : 1) : r === 2 ? (k < .2 ? 2 : 1) : 1; o.a = CHEST.rollAt(o); o.p = CHEST.rollAll(o); return o; },
  /* 屬性（火冰毒雷暗光）的規則在 elements.js，這裡只負責讓開到的武器帶一種。0=沒有, 1-6=ELEM.list 的順序 */
  rollEl(r) { return R() < [.35, .6, .85, 1, 1][r] ? 1 + Math.floor(R() * CHEST.nEl()) : 0; },
  nEl: () => typeof ELEM !== 'undefined' && ELEM.list ? Math.min(9, ELEM.list.length) : 6, // 多一種屬性就自己跟上；存檔記的是第幾種，新的要加在 ELEM.list 最後面
  room(S) { return CHEST.bag - CHEST.of(S).L.length; },
  /* 餵一條，吐一把。act：stop 停下來給你看、swap 沒帶在身上的自動換上、keep 收進背包、scrap 拆成碎晶 */
  feed(S, bg) {
    const C = CHEST.of(S), c = C.raw; if (!CHEST.open(S) || c.f < 1) return null; if (CHEST.room(S) < 1) { CHEST.scrap(S, CHEST.junk(S), 1); if (CHEST.room(S) < 1) return { full: 1 }; }
    c.f--; const o = CHEST.make(CHEST.rollKind(S), CHEST.rollRank(S)), e = CHEST.onOf(S, o.w), up = CHEST.score(S, o) - (e ? CHEST.score(S, e) : 100), better = !e || up > 0, mine = S.slots().includes(WEAPONS[o.w].id), q = { o, e, up, d: 0, bg: bg ? 1 : 0 };
    if (o.r >= c.s || better && (mine || !c.sw)) { q.act = 'stop'; C.L.push(o); CHEST.put(S); }
    else if (better) { q.act = 'swap'; C.L.push(o); q.d = CHEST.wear(S, o, 1); }
    else if (o.r >= c.k && CHEST.room(S) > 3) { q.act = 'keep'; C.L.push(o); CHEST.put(S); }
    else { q.act = 'scrap'; q.d = RANKS[o.r].dust; c.d += q.d; }
    S.ev('chest', { k: 'fed', q }); return q;
  },
  /* 換上這一把；換下來的如果階級不高就順手拆掉。回傳拆到幾顆 */
  wear(S, o, quiet) { const C = CHEST.of(S), e = CHEST.onOf(S, o.w); if (e === o) return 0; if (e) e.on = 0; o.on = 1; o.nu = 0; let d = 0; if (e && !e.lock && e.r < C.raw.k) { d = RANKS[e.r].dust; C.L.splice(C.L.indexOf(e), 1); C.raw.d += d; } CHEST.put(S); if (!quiet) S.ev('chest', { k: 'equip', o }); return d; },
  /* ---------- 整理 ---------- */
  equip(S, o) { const C = CHEST.of(S); if (o.on) { o.on = 0; } else { for (const q of C.L) if (q.w === o.w) q.on = 0; o.on = 1; } o.nu = 0; CHEST.put(S); S.ev('chest', { k: 'equip', o }); return true; },
  onOf(S, w) { return CHEST.of(S).L.find(q => q.w === w && q.on) || null; },
  scrap(S, L, quiet) { const C = CHEST.of(S); let d = 0; L = L.filter(o => C.L.includes(o) && !o.on && !o.lock); if (!L.length) return 0; for (const o of L) { d += RANKS[o.r].dust; C.L.splice(C.L.indexOf(o), 1); } C.raw.d += d; CHEST.put(S); if (!quiet) S.ev('chest', { k: 'scrap', d, n: L.length }); return d; },
  loose(S, r) { return CHEST.of(S).L.filter(o => !o.on && !o.lock && (r === undefined || o.r === r)); },
  /* 一鍵整理會拆掉的：比身上那把弱、又是普通到罕見的 */
  junk(S) { return CHEST.loose(S).filter(o => { const e = CHEST.onOf(S, o.w); return o.r <= 2 && e && CHEST.score(S, o) <= CHEST.score(S, e); }); },
  mergeL(S, r) { return r < 2 || r + 1 > CHEST.topR(CHEST.lv(S)) ? [] : CHEST.loose(S, r).sort((a, b) => CHEST.score(S, a) - CHEST.score(S, b)).slice(0, CHEST.merge); },
  merge5(S, r) { const L = CHEST.mergeL(S, r), C = CHEST.of(S); if (L.length < CHEST.merge) return null; for (const o of L) C.L.splice(C.L.indexOf(o), 1); const o = CHEST.make(CHEST.rollKind(S), r + 1); C.L.push(o); CHEST.put(S); S.ev('chest', { k: 'open', L: [o], merge: 1 }); return o; },
  /* ---------- 洗屬性：全部用碎晶 ---------- */
  need(i, keep) { return CUBES[i].d * (CUBES[i].one || CUBES[i].at ? 1 : 1 << keep.length); }, // 鎖一條兩倍，鎖兩條四倍
  upP(o, i) { return Math.min(100, PGR[o.g].up * CUBES[i].up); },
  rollAt(o) { const L = ATTRS.map((_, i) => i), a = []; for (let i = 0; i < RANKS[o.r].na; i++) a.push([L.splice(Math.floor(R() * L.length), 1)[0], Math.floor(R() * 10)]); return a; },
  /* 用一次。keep=鎖住的那幾條, line=單洗哪一條。並排的先回傳新的一組，choose() 再決定 */
  roll(S, o, i, keep = [], line = 0) {
    const c = CHEST.of(S).raw, Q = CUBES[i]; if (Q.one) keep = o.p.map((_, k) => k).filter(k => k !== line); if (Q.at) keep = []; const n = CHEST.need(i, keep); if (c.d < n || keep.length >= o.p.length && !Q.at) return null; c.d -= n; if (Q.at) { const res = { o, old: { g: o.g, p: o.p, a: o.a }, p: o.p, a: CHEST.rollAt(o), g: o.g, up: false, i, at: 1 }; S.ev('chest', { k: 'roll', up: false, o, i }); return res; } const old = { g: o.g, p: o.p }; let up = false;
    if (Q.up && PGR[o.g].must) { o.gp += Q.pt; if (o.gp >= PGR[o.g].must || R() * 100 < CHEST.upP(o, i)) { up = true; o.g++; o.gp = 0; } }
    const p = CHEST.rollAll(o, keep), res = { o, old, p, g: o.g, up, i }; if (!Q.both) o.p = p; CHEST.put(S); S.ev('chest', { k: 'roll', up, o, i }); return res;
  },
  choose(S, res, fresh) { if (fresh) { if (res.at) res.o.a = res.a; else res.o.p = res.p; } CHEST.put(S); },
  /* ---------- 加總 ---------- */
  aval(o, q) { const A = ATTRS[q[0]], v = A.v[o.r]; return v[0] + (v[1] - v[0]) * q[1] / 9; },
  atext(o, q) { const A = ATTRS[q[0]], v = CHEST.aval(o, q); return A.n + ' ' + (A.u ? A.u(v) : pc(v)); },
  ptext(S, o, q) { const P = POTS[q[0]], v = P.v[q[1] - 1]; return P.k ? P.n + ' ' + pc(v) : P.n + '：' + P.t(v, S, WEAPONS[o.w]); },
  setOf(o, p = o.p) { const F = p.map(q => POTS[q[0]].f), E = p.map(q => POTS[q[0]].el || ''); const has = (s, L) => { const l = L.slice(); return s.f.every(f => { const i = l.indexOf(f); if (i < 0) return false; l.splice(i, 1); return true; }); }; return p.length < 3 ? null : SETS.find(s => has(s, s.el ? E : F)) || null; },
  pairOf(p) { const n = {}; for (const q of p) { const f = POTS[q[0]].f; n[f] = (n[f] || 0) + 1; } return Object.keys(n).find(f => n[f] >= 2) || null; },
  mods(S, o) {
    const m = { atk: RANKS[o.r].atk * 100, spd: 0, crit: 0, cdmg: 0, reach: 0, boss: 0, sup: 0, need: 0, rsec: 0, rdmg: 0, ice: 0, meat: 0, wood: 0, mv: 0, elem: 0, fx: {}, set: null, uq: o.r === 4 ? UNIQ[WEAPONS[o.w].id] : null, r: o.r }, K = CHEST.power;
    for (const q of o.a) m[ATTRS[q[0]].k] += CHEST.aval(o, q) * K; for (const q of o.p) { const P = POTS[q[0]], v = P.v[q[1] - 1]; if (P.k) m[P.k] += v * K; else m.fx[P.id] = v; } const pr = CHEST.pairOf(o.p); if (pr) m[PAIR[pr][0]] += PAIR[pr][1] * K; const st = CHEST.setOf(o); if (st) { m.set = st.id; if (st.id === 'tri') m.elem += 50; if (st.id === 'burn') m.rsec += 1.2; } if (m.fx.weak || m.fx.aura) m.eb = { weak: Math.min(.1, (m.fx.weak || 0) / 100), fx: Math.min(.4, (m.fx.aura || 0) / 100 * (1 + m.elem / 100)) }; return m;
  },
  /* 威力：沒有裝任何找到的武器是 100。照每一條大概能多打多少傷害加起來，只用來比較 */
  score(S, o, p = o.p, at = o.a) { let v = RANKS[o.r].atk * 100 * .8 + (o.r === 4 ? 10 : 0); for (const q of at) v += CHEST.aval(o, q) * ATTRS[q[0]].e; for (const q of p) { const P = POTS[q[0]]; v += P.v[q[1] - 1] * P.e; } const st = CHEST.setOf(o, p), pr = CHEST.pairOf(p); if (pr) v += 3; if (st) v += st.e; return Math.round(100 + v); },
  /* 現在手上這把裝的是哪一把 */
  cur(S) { const id = S.s.wep, C = CHEST.of(S), W = CHEST._wep.call(S); if (!(W.id in C.mod)) { const o = CHEST.onOf(S, WEAPONS.findIndex(q => q.id === W.id)); C.mod[W.id] = o ? { ...CHEST.mods(S, o), o } : null; } void id; return C.mod[W.id]; },
});
CHEST._wep = Sim.prototype.wep;
/* 把函式包起來：f(原本的, 參數)。找不到就跳過，不讓整個遊戲壞掉 */
CHEST.wrap = (cls, k, f) => { const o = cls.prototype[k]; if (!o) { console.warn('chest.js：找不到 ' + cls.name + '.' + k); return; } cls.prototype[k] = function (...a) { return f.call(this, o, a); }; };

/* ---------- 接到規則上 ---------- */
const PX = { ember: 0xff7a2a, bolt: 0xb9a2ff, split: 0xffc233, bomb: 0xff8a8a, shatter: 0x9fe6ff, charge: 0xffe27a, mark: 0xff2f6e, rift: 0xc23bff, smash: 0xffb35c, after: 0x8fe2ff, eye: 0xffd84d, storm: 0x9fc4ff, ghost: 0x9fe6ff, uq: 0xffc94d, more: 0xffffff };
/* 額外的一下。不會再觸發別的潛能，也不會爆擊 */
CHEST.proc = (S, d, id, o = {}) => {
  const b = S.b; if (b.st !== 'on' || !(d > 0)) return; const p = S.p, a = Math.atan2(p.x - MAP.beast[0], p.z - MAP.beast[1]), s = b.size; S.chP = id; S.hurt(d, p.x, p.z, 0, { hx: MAP.beast[0] + Math.sin(a) * 2.2 * s, hz: MAP.beast[1] + Math.cos(a) * 2.7 * s, px: id, ...o }); S.chP = null;
};
CHEST.secs = (S, sec, id, o) => { const T = CHEST.tm(S); if (T.dps > 0) CHEST.proc(S, sec * T.dps, id, o); }; // 幾秒份的傷害：照最近的每秒傷害算
CHEST.hits = (S, k, id, o) => { const T = CHEST.tm(S); if (T.avg > 0) CHEST.proc(S, k * T.avg, id, o); }; // 幾下份的傷害：照最近的平均一下算
/* 晚一點才打出去的，記住要打誰：在稻草人那邊觸發的就打稻草人 */
CHEST.later = (S, q) => { q.b = S.b; CHEST.tm(S).q.push(q); };
CHEST.flush = S => { const T = CHEST.tm(S), b = S.b; if (!T.q.length) return; const L = T.q; T.q = []; for (const q of L) { if (q.t > 0 || q.b !== b && q.t > -1.5) { T.q.push(q); continue; } if (q.b !== b || b.st !== 'on') continue; const e = { w: q.w, ring: q.ring }; if (q.sec) CHEST.secs(S, q.sec, q.id, e); else CHEST.hits(S, q.k, q.id, e); if (q.w === 'hammer') b.cd = Math.max(b.cd, .3) + .5; } };
/* 這局的計時器，不進存檔 */
CHEST.tm = S => S.chT || (S.chT = { still: 0, dodge: 0, stack: 0, ember: 0, bolt: 0, storm: 0, smash: 0, charge: 0, rift: 0, split: 0, leech: 0, freeze: 0, bomb: 0, meat: 0, mark: 0, mk: 0, dps: 0, avg: 0, crit: 0, shield: 0, wall: 0, pact: 0, hunt: 0, rally: 0, maw: 0, hits: 0, uq: 0, guard: 0, q: [], born: 0 });
CHEST.cond = (S, m) => { // 看情況才有的傷害加成（%），全部加在一起
  const p = S.p, b = S.b, t = CHEST.tm(S), F = m.fx, st = S.st; let v = 0; if (b.info.boss) v += m.boss; if (p.rage > 0) v += m.rdmg;
  if (F.opener && S.time - t.born < 8) v += F.opener; if (F.stand && t.still > 1) v += F.stand; if (F.move && t.still <= 0) v += F.move; if (F.low && p.hp <= 1) v += F.low; if (F.full && p.hp >= st.php) v += F.full; if (F.exec && b.hp < b.max * .3) v += F.exec; if (F.dodge && t.dodge > 0) v += F.dodge; if (F.stack) v += Math.min(F.stack, Math.floor(t.stack / 5)); if (F.pact && t.pact > 0) v += F.pact; if (F.ghost) v += F.ghost;
  if (m.set === 'hunt' && t.hunt > 0) v += 20; if (m.set === 'king' && b.info.boss && p.rage > 0) v += 18; if (m.set === 'poise' && p.hp >= st.php) v += 8; return v;
};
const wrap = CHEST.wrap, SP = Sim.prototype;
/* 手上的武器：把找到的那把的數字疊上去。同一把只算一次 */
wrap(Sim, 'wep', function (o, a) { const W = o.apply(this, a), C = CHEST.of(this); if (C.wp && C.wp.W0 === W) return C.wp; const m = CHEST.cur(this); if (!m) { C.wp = null; return W; } return C.wp = { ...W, W0: W, cd: W.cd / (1 + m.spd / 100), dmg: W.dmg * (1 + m.atk / 100), reach: W.reach * (1 + m.reach / 100), ice: W.ice * (1 + m.ice / 100), sup: W.sup * (1 + m.sup / 100), need: W.need / (1 + m.need / 100) }; });
wrap(Sim, 'setWep', function (o, a) { if (this.wep().id === a[0]) return false; const r = o.apply(this, a); if (r) this.chT = null; return r; });
wrap(Sim, 'wneed2', function (o, a) { const c = this.wep(); return o.call(this, a[0].id === c.id ? c : a[0]); });
wrap(Sim, 'load', function (o, a) { this.chR = this.chT = this.chN = null; this.chIn = true; /* 一進來就站在旁邊的話，要先走開才會自動打開 */ const r = o.apply(this, a); CHEST.of(this); return r; });
/* 碎晶是第四種素材：武器等級用它買。管家列清單（_bt）和「最划算的三個」（_nb）都看不到這些，所以永遠不會替你花掉 */
wrap(Sim, 'has', function (o, a) { return a[0] === 'dust' ? CHEST.of(this).raw.d : a[0] === 'food' ? CHEST.of(this).raw.f : o.apply(this, a); });
wrap(Sim, 'spend', function (o, a) { if (a[0] === 'dust') { const c = CHEST.of(this).raw; c.d = Math.max(0, c.d - a[1]); return; } return o.apply(this, a); });
wrap(Sim, 'canUp', function (o, a) { return (this._bt || this._nb) && a[0].cur === 'dust' ? false : o.apply(this, a); });
wrap(Sim, 'best', function (o, a) { this._nb = 1; try { return o.apply(this, a); } finally { this._nb = 0; } });
wrap(Sim, 'offline', function (o, a) { const h = a[0] / 3600; if (h > .1 && CHEST.open(this)) this.chOff = h; return o.apply(this, a); });
CHEST.offFood = S => { const h = S.chOff; S.chOff = 0; const c = CHEST.of(S).raw, n = Math.min(CHEST.idle - c.z, Math.floor(h * CHEST.idleH)); if (!(n > 0)) return 0; c.z += n; c.f += n; return n; };
wrap(Sim, 'migrate', function (o, a) { const ch = this.s.ch, r = o.apply(this, a); if (r) { this.s.ch = ch; this.chR = null; CHEST.of(this); } return r; }); // 武器搬營地也帶著走
wrap(Sim, 'spawnBeast', function (o, a) { const r = o.apply(this, a); const t = CHEST.tm(this); t.born = this.time + (a[0] ? 0 : 1.7); t.mark = 0; return r; });
wrap(Sim, 'charge', function (o, a) {
  const r0 = this.p.rage; o.apply(this, a); if (r0 > 0 || !(this.p.rage > 0)) return; const m = CHEST.cur(this); if (!m) return; const t = CHEST.tm(this); this.p.rage += m.rsec; t.maw = 0; t.echo = 0;
  if (m.fx.rally) t.rally = 6; if (m.fx.shield && t.shield <= 0) { t.shield = m.fx.shield; t.guard = 1; this.ev('chest', { k: 'guard' }); }
});
wrap(Sim, 'hurt', function (o, a) {
  const [d, x, z, kind, far] = a, b = this.b; if (b.st !== 'on') return; const t = this.chT, m = CHEST.cur(this); if (kind !== 0) { if (!m || !t || !(t.rally > 0) || !m.fx.rally) return o.apply(this, a); return o.call(this, d * (1 + m.fx.rally / 100), x, z, kind, far); }
  const st = this.st, c0 = st.crit, w0 = st.twin; if (this.chP) { st.crit = 0; try { return o.apply(this, a); } finally { st.crit = c0; } } if (!m) return o.apply(this, a);
  const T = CHEST.tm(this), cr = R() < c0 + m.crit / 100, k = (1 + (m.atk + CHEST.cond(this, m)) / 100) / (1 + m.atk / 100) * (cr ? 1 + m.cdmg / 100 / 3 : 1), sh = b.sh > 0; st.crit = cr ? 2 : -1; st.twin = w0 + m.meat / 100; // 爆擊改在這裡擲骰，才接得到「爆擊時…」的潛能
  { const D = d * k * (cr ? 3 : 1), g = clamp(this.time - (T.la || 0), .02, 1.5); T.la = this.time; T.avg = T.avg ? lerp(T.avg, D, .05) : D; T.gap = T.gap ? lerp(T.gap, g, .05) : .3; T.dps = T.avg / T.gap; }
  try { o.call(this, d * k, x, z, kind, far); } finally { st.crit = c0; st.twin = w0; }
  if (b !== this.b || b.st !== 'on') return; const F = m.fx, el = 1 + m.elem / 100; void sh; if (cr) CHEST.onCrit(this, m, T);
  if (F.ember && T.ember <= 0) { T.ember = 4; const n = F.ember * el / 4; for (let i = 1; i <= 4; i++) CHEST.later(this, { t: i * .7, sec: n, id: 'ember' }); this.ev('chest', { k: 'fire' }); } if (F.bolt && T.bolt <= 0) { T.bolt = 6; CHEST.secs(this, F.bolt * el, 'bolt'); } if (F.rift && T.rift <= 0) { T.rift = 8; CHEST.secs(this, F.rift * el, 'rift'); } if (F.charge && T.charge <= 0) { T.charge = 10; CHEST.secs(this, F.charge, 'charge'); }
  if (m.set === 'storm' && T.storm <= 0) { T.storm = 6; CHEST.secs(this, .4 * el, 'storm'); } if (m.set === 'smash' && T.smash <= 0) { T.smash = 8; CHEST.secs(this, .65, 'smash'); }
});
CHEST.onCrit = (S, m, T) => {
  const F = m.fx, p = S.p; if (F.split && T.split <= 0) { T.split = 2; CHEST.secs(S, F.split, 'split'); } if (F.leech && T.leech <= 0 && p.hp < S.st.php) { T.leech = F.leech; p.hp++; S.ev('healed'); } if (F.gold && R() * 100 < F.gold) { const v = S.sliceVal() * 3; S.item(p.x + (R() - .5), 2.4, p.z - 1, (R() - .5) * 2, 5, 2, v, true); }
  if (F.mark && ++T.mark >= 10 && T.mk <= 0) { T.mark = 0; T.mk = 5; CHEST.secs(S, F.mark, 'mark'); } if (m.set === 'eye' && ++T.crit >= 8) { T.crit = 0; CHEST.secs(S, .18, 'eye'); }
};
/* 出手之後：專屬潛能、連斬、餘震這些「每幾下」的效果 */
wrap(Sim, 'strike', function (o, a) {
  const [W, b] = a, m = CHEST.cur(this), h0 = this.p.shell; o.apply(this, a); if (!m) return; CHEST.flush(this); const p = this.p, T = CHEST.tm(this), F = m.fx; T.stack++; T.hits++; T.last = this.time; if (b !== this.b || b.st !== 'on') return; const sup = W.kind === 'gun' ? p.shell === 0 && h0 !== 0 : p.hits % W.every === 0;
  const Y = p.pay, U = Y ? Y.q * (Y.k || 1) : 1, g = F.gale || F.chase; if (g && R() * 100 < g) CHEST.hits(this, U, 'more'); if (sup && F.quake) CHEST.later(this, { t: .4, k: U * W.sup * F.quake / 100, id: 'more', ring: 1 }); if (sup && F.twice && R() * 100 < F.twice) CHEST.later(this, { t: .18, k: U * W.sup, id: 'more' }); if (m.set === 'after' && T.hits % 12 === 0) for (let i = 0; i < 3; i++) CHEST.later(this, { t: .1 + i * .09, k: .3 * U, id: 'after' });
  const u = m.uq; if (!u) return; const id = W.id; if (id === 'bow') { if ((p.aimN || 0) >= 5) CHEST.later(this, { t: .3, k: u.k, id: 'uq', w: id }); return; } if (++T.uq < u.every) return; T.uq = 0;
  if (id === 'gun' || id === 'twin') for (let i = 0; i < 2; i++) CHEST.later(this, { t: .1 + i * .11, k: u.k / 2, id: 'uq', w: id }); else CHEST.later(this, { t: { spear: 2, hammer: .45, axe: .12, staff: .25 }[id] || .05, k: u.k * U, id: 'uq', w: id }); this.ev('chest', { k: 'uq', w: id });
});
wrap(Sim, 'breakBars', function (o, a) {
  const b = this.b; o.apply(this, a); const m = CHEST.cur(this); if (!m || b.hp <= 0) return; const T = CHEST.tm(this), F = m.fx; if (m.set === 'hunt' && b.info.boss) T.hunt = 5; if (F.maw && this.p.rage > 0 && T.maw < 4) { T.maw += F.maw; this.p.rage += F.maw; }
  if (F.freeze && T.freeze <= 0) { T.freeze = 12; b.cd = Math.max(b.cd, 0) + F.freeze; T.frz = F.freeze; this.ev('chest', { k: 'freeze' }); }
});
wrap(Sim, 'chip', function (o, a) { const b = this.b, s0 = b.sh > 0; o.apply(this, a); if (s0 && !(b.sh > 0)) { const m = CHEST.cur(this); if (m && m.fx.shatter) CHEST.tm(this).q.push({ t: .05, sec: m.fx.shatter, id: 'shatter' }); } });
wrap(Sim, 'hitPlayer', function (o, a) {
  const m = CHEST.cur(this), T = CHEST.tm(this), p = this.p; if (m && T.guard > 0 && m.fx.shield) { T.guard = 0; p.safe = 1; this.ev('chest', { k: 'block' }); return; } o.apply(this, a); if (m && m.fx.pact) T.pact = 8;
});
wrap(Sim, 'down', function (o, a) { const m = CHEST.cur(this), T = CHEST.tm(this); if (m && m.set === 'wall' && T.wall <= 0) { T.wall = 90; this.p.hp = 1; this.p.safe = 3; this.ev('chest', { k: 'wall' }); return; } o.apply(this, a); });
wrap(Sim, 'chopTree', function (o, a) {
  const [t, w] = a, m = w === this.p ? CHEST.cur(this) : null; let x = 0; if (m && !t.king && t.hp > 1 && m.fx.timber && R() * 100 < m.fx.timber) { x = (t.hp - 1) * (t.big ? 2 : 1); t.hp = 1; } const n = o.apply(this, a) + x;
  if (m && m.uq && w === this.p && WEAPONS[m.o.w].id === 'axe' && !this.chA && ++CHEST.tm(this).tree % 9 === 0) { this.chA = 1; for (const q of this.trees) if (q !== t && !q.king && q.st === 'up' && q.hp > 0 && dist(q.x, q.z, w.x, w.z) < 6) { const h = q.hp; q.hp = 1; const k = this.chopTree(q, w) + h - 1; for (let i = 0; i < k; i++) this.dropLog(q, w, this.logVal()); } this.chA = 0; } return n;
});
wrap(Sim, 'logVal', function (o, a) { const v = o.apply(this, a), m = this.chW && CHEST.cur(this); return m ? v * (1 + m.wood / 100) : v; });
wrap(Sim, 'killBeast', function (o, a) {
  const i = this.b.info, m = CHEST.cur(this); if (m && m.set === 'feast') { const v = this.sliceVal(); for (let k = 0; k < 12; k++) this.item(MAP.beast[0] + (R() - .5) * 3, 2 + R() * 2, MAP.beast[1] + 2, (R() - .5) * 5, 6 + R() * 4, 3 + R() * 4, v); } o.apply(this, a);
  void i;
});
/* 哪些事會掉鯛魚燒和碎晶。都從事件接，別的零件不用知道有這回事 */
wrap(Sim, 'tally', function (o, a) {
  o.apply(this, a); const [e, d] = a, G = (k, i, at) => CHEST.gain(this, k, i, at); if (!this.s || !this.s.up) return;
  switch (e) {
    case 'kill': if (!(typeof DMY !== 'undefined' && DMY.busy)) G(d.boss ? 'boss' : 'beast'); break;
    case 'quest': G('quest'); break;
    case 'rank': G('rank'); break; case 'fish': if (!d.who) { if (d.good) this.chQ = 0; /* 站著釣魚也算在玩 */ if (d.f && d.f.r) G('fish', Math.min(4, d.f.r)); else if (d.isNew) G('fish', 1); } break;
    case 'wildClear': G(d.L % 5 ? 'wild' : 'wild5'); break; case 'facPrize': if (d.ok) G('bounty'); break; case 'tkBurst': G('king'); break; case 'hareGot': G('hare'); break;
    case 'pcDig': if (d.k === 'got') G('dig'); break; case 'pcStar': if (d.k === 'got') G('star'); break; case 'pcKid': if (d.k === 'home') G('kid'); break; case 'pcDl': if (d.k === 'in') G('dlv'); break;
  }
});
wrap(Sim, 'stepPlayer', function (o, a) {
  const m = CHEST.cur(this), st = this.st, v = st.spd, p = this.p, T = CHEST.tm(this), r0 = p.rage; if (m) st.spd = v * (1 + m.mv / 100); this.chW = 1; try { o.apply(this, a); } finally { st.spd = v; this.chW = 0; }
  const [dt, inp] = a; T.still = Math.hypot(inp.x, inp.z) > .12 && p.stun <= 0 ? 0 : T.still + dt; if (this.time - (T.last || 0) > 2) T.stack = 0;
  if (m && r0 > 0 && p.rage <= 0) { if (m.fx.echo && !T.echo) { T.echo = 1; p.rage = m.fx.echo; this.ev('rage', { name: '再來一次', w: this.wep() }); } else if (m.set === 'burn') p.heat = Math.floor(this.wneed2(this.wep()) * .3); }
});
wrap(Sim, 'stepItems', function (o, a) { const m = CHEST.cur(this), st = this.st, v = st.mag; if (m && m.fx.magnet) st.mag = v * (1 + m.fx.magnet / 100); try { o.apply(this, a); } finally { st.mag = v; } });
wrap(Sim, 'stepBeast', function (o, a) {
  const m = CHEST.cur(this), p = this.p, b = this.b, T = CHEST.tm(this); if (!m) return o.apply(this, a); const H = m.fx.dodge ? this.hazards.filter(h => !h.done && dist(h.x, h.z, p.x, p.z) < h.r + 1.5) : null, h0 = p.hp, s0 = p.stun, c0 = b.cd; o.apply(this, a);
  if (m.fx.slow && b === this.b && b.st === 'on' && this.time - (T.last || -9) < 2 && b.cd < c0) b.cd += (c0 - b.cd) * Math.min(.5, m.fx.slow / 100 * (1 + m.elem / 100)); if (H && p.hp === h0 && p.stun <= s0 && H.some(h => h.done)) { if (T.dodge <= 0) this.ev('chest', { k: 'dodge' }); T.dodge = 4; }
});
wrap(Sim, 'step', function (o, a) {
  const dt = a[0], T = CHEST.tm(this); o.apply(this, a); for (const k of ['dodge', 'ember', 'bolt', 'storm', 'smash', 'charge', 'rift', 'split', 'leech', 'freeze', 'bomb', 'shield', 'mk', 'wall', 'pact', 'hunt', 'rally', 'frz']) if (T[k] > 0) T[k] -= dt;
  for (const q of T.q) q.t -= dt; CHEST.flush(this);
  { const p = a[1] || {}, mv = Math.hypot(p.x || 0, p.z || 0) > .12, c = CHEST.of(this).raw; this.chGT = (this.chGT || 0) + dt; if (mv) { this.chMv = (this.chMv || 0) + dt; this.chQ = 0; if (this.chMv > 20) { this.chMv = 0; c.z = 0; } } else this.chQ = (this.chQ || 0) + dt; CHEST.flow(this, dt);
    /* 自動餵開著、又沒在看寶箱：旁邊自己慢慢吃，找到要給你看的先收著，最多六把 */ if (c.a && !this.chPg && c.f > 0 && CHEST.open(this) && (this.chB = (this.chB || 0) + dt) > 2) { this.chB = 0; const N = this.chN || (this.chN = []); if (N.length < 6) { const q = CHEST.feed(this, 1); if (q && q.act === 'stop') { N.push(q.o); this.ev('chest', { k: 'find', o: q.o, n: N.length }); } } } }
  CHEST.near(this);
});
{ wrap(Sim, 'tally', function (o, a) { o.apply(this, a); if (a[0] === 'pick' && this.s.ch) { const m = CHEST.cur(this); if (m && m.fx.bomb) { const T = CHEST.tm(this); if (++T.meat >= 40 && T.bomb <= 0 && this.b.st === 'on') { T.meat = 0; T.bomb = 5; CHEST.later(this, { t: .3, sec: m.fx.bomb, id: 'bomb' }); } } } }); }
/* ---------- 寶箱放在村子哪裡：MAP.chest 有指定就用，沒有就在營火南邊找一塊空地 ---------- */
CHEST.spot = S => {
  if (MAP.chest) return MAP.chest; const own = typeof Lay !== 'undefined' && Lay.region, k = [own ? Lay.ver : 0, MAP.stall, MAP.fire, MAP.campX, MAP.gateZ].join(); if (CHEST._k === k) return CHEST._at; CHEST._k = k; const reg = (x, z) => own ? Lay.region(x, z) : S.region(x, z), M = MAP, done = ['store', 'furnace', 'anvil', 'table', 'miner', 'stall', 'forest', 'smith', 'courier', 'hauler', 'street'], bad = [...PADS.filter(p => !done.includes(p.id)).map(p => [...p.at, 1.55]), [...POT.at, 2.1], [...TOTEM.at, 1.6], [...M.stall, 2.3], [...M.fire, 2.9], [...M.furnace, 2.6], [...M.anvil, 2], [...M.rack, 1.8], [...M.table, 2.3], [...M.vein, 3], [...M.store, 2.8], [...M.gong, 1.5], [...M.butler, 2.3], [...M.gun, 2.1], [...M.totem, 1.5], [...M.tblIn, 1.3], [...M.storeIn, 1.4], [...M.stallIn, 1.7], [...M.furIn, 1.3], [...M.furOut, 1.4], [...M.anvIn, 1.3], ...(own ? [[...(M.home || [0, 99]), 4], [...M.stall, 4], [M.stall[0], M.stall[1] - 1.5, 3.6], [...POT.at, 3.2], [...TOTEM.at, 2.8], [...M.storeIn, 3], [...M.stallIn, 3], ...Object.values(M.fac || {}).map(q => [q[0], q[1], 3.2]), ...(Array.isArray(M.auto) ? M.auto : []).map(q => [...(Array.isArray(q) ? q : [q.x, q.z]).slice(0, 2), 2]), ...(M.yard && M.yard.path || []).map(q => [q[0], q[1], 2]), ...(Lay.now && Lay.now.links || []).flatMap(v => v.p.map(q => [q[0], q[1], 2.4]))] : [[0, M.gateZ, 2.4], [M.gateSX, M.southZ, 2], [M.eastX, 2.6, 2], [M.westX, .1, 2]])].filter(q => q.every(Number.isFinite)); let best = null, bs = 1e9;
  for (let i = 0; i < 900; i++) { const a = i * 2.4, d = .32 * Math.sqrt(i), x = M.fire[0] - 2.4 + Math.cos(a) * d, z = M.fire[1] + 2.6 + Math.sin(a) * d; if (own && Lay.inYard && Lay.inYard(x, z, 2)) continue; if ([[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(e => reg(x + e[0], z + e[1]) !== 1) || !own && (Math.abs(x) > M.campX - 1.2 || z < M.gateZ + 1.6 || z > M.campZ - 1.2)) continue; const s = bad.reduce((q, b) => Math.max(q, b[2] - Math.hypot(b[0] - x, b[1] - z)), 0) * 10 + d * .1; if (s < bs) { bs = s; best = [x, z]; } } return CHEST._at = best || [M.fire[0] - 2.4, M.fire[1]];
};
CHEST.near = S => { if (!CHEST.open(S)) return; const p = S.p, q = CHEST.spot(S), d = dist(p.x, p.z, q[0], q[1]), on = d < 1.9; if (on && !S.chIn && Math.hypot(p.vx, p.vz) < .8) { S.chIn = true; S.ev('chest', { k: 'walk' }); } if (d > 2.3) S.chIn = false; };
wrap(Sim, 'cols', function (o, a) { const L = o.apply(this, a); if (!CHEST.open(this)) return L; if (this.chC && this.chC.L === L) return this.chC.o; const q = CHEST.spot(this); this.chC = { L, o: [...L, [q[0], q[1], .75]] }; return this.chC.o; });

/* ---------- 屬性：elements.js 有載入才接，先後順序都可以 ---------- */
CHEST.elOf = o => typeof ELEM !== 'undefined' && o && o.el ? ELEM.list[o.el - 1] || null : null;
CHEST.hookEl = () => {
  if (typeof ELEM === 'undefined' || ELEM.chest) return; ELEM.chest = 1; const K = [1, 1.05, 1.15, 1.3, 1.4], none = { weak: 0, fx: 0 };
  const get = (S, id) => { const C = CHEST.of(S), k = 'e' + id; if (!(k in C.mod)) { const o = CHEST.onOf(S, WEAPONS.findIndex(q => q.id === id)), e = CHEST.elOf(o); C.mod[k] = e ? { el: e.id, k: K[o.r] } : null; } return C.mod[k]; };
  ELEM.native = (S, id) => get(S, id || S.wep().id); ELEM.bonus = S => { const m = CHEST.cur(S); return m && m.eb || none; };
};
try { CHEST.hookEl(); } catch (e) {} // elements.js 排在後面的話，第一張畫面會再接一次

/* ---------- 造型：寶箱四種樣子，越高級越華麗；武器依階級加上寶石、碎片、光環 ---------- */
const lvT = l => l < 2 ? 0 : l < 5 ? 1 : l < 8 ? 2 : 3, rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], css = h => '#' + h.toString(16).padStart(6, '0'), RC = RANKS.map(q => rgb(q.col)), RH = RANKS.map(q => rgb(q.hi));
const LOOK = [ // 木板, 木板深色, 包邊, 包邊亮, 寶石
  { a: 0xb9773f, b: 0x935a2e, m: 0x8b94b4, k: 0xc6cfe6, g: 0x9fd8ff }, { a: 0x3f7fd0, b: 0x2f62ab, m: 0xc6cfe6, k: 0xf1f5ff, g: 0xb06bff },
  { a: 0x4a2f6e, b: 0x35204f, m: 0xc9a24a, k: 0xffe08a, g: 0xff2f6e }, { a: 0xffc233, b: 0xe89a1c, m: 0xfff3dc, k: 0xffffff, g: 0x35e0b0 } ];
CHEST.lvT = lvT; CHEST.css = css; CHEST.RC = RC;
if (typeof View !== 'undefined') {
  const mesh = (V, k, f, cast = true) => { const M = V.M; k = 'ch_' + k; if (!M[k]) { const g = new Geo(); f(g); M[k] = V.g.mesh(g, { cast }); } return M[k]; };
  const gemAt = (g, x, y, z, r, c) => g.at(x, y, z, q => q.lathe([[0, r * 1.15], [r * .8, r * .35], [r, 0], [0, -r * 1.1]], [hex(0xffffff), c, c, c], 6, true));
  /* 箱身底部中心在原點，寬 1.7 深 1.15；蓋子的轉軸在後上緣 */
  const base = (V, T, st) => mesh(V, 'b' + T + st, g => {
    const L = LOOK[T], h = n => hex(n), W = 1.7, D = 1.16, H = .86; for (let i = 0; i < 4; i++) g.at(0, .13 + i * .21, 0, q => q.box(W - .06 - (i & 1) * .02, .2, D - .04, h(i & 1 ? L.b : L.a), .05, 2)); for (const e of [-1, 1]) for (const f of [-1, 1]) g.at(e * (W / 2 - .05), H / 2, f * (D / 2 - .05), q => q.box(.17, H + .06, .17, h(L.m), .05, 1)); g.at(0, .06, 0, q => q.box(W + .08, .15, D + .08, h(L.m), .05, 2)); g.at(0, H - .03, 0, q => q.box(W + .06, .12, D + .06, h(L.m), .04, 2)); g.at(0, H - .1, 0, q => q.box(W - .3, .14, D - .28, h(0x2a2240), .03, 1));
    for (const e of [-1, 1]) { g.at(e * .42, H / 2, D / 2 - .01, q => q.box(.13, H, .06, h(L.m), .02, 1)); for (const y of [.2, .62]) g.at(e * .42, y, D / 2 + .03, q => q.ball(.045, .045, .035, h(L.k), 8)); g.at(e * (W / 2 + .05), .5, 0, q => q.tf(k => k.ry(1.5708), v => v.torus(.15, .045, h(L.k), 12, 6))); }
    if (T > 0) for (let i = 0; i < 2 + Math.min(3, st); i++) gemAt(g, (i - (1 + Math.min(3, st)) / 2) * .27, .17, D / 2 + .05, .075, h(L.g)); if (T > 1) for (const e of [-1, 1]) g.at(e * (W / 2 + .02), H * .92, D / 2 - .04, q => q.tf(k => k.rz(-e * .8), v => v.cone(.1, .36, h(L.k), 8))); if (T > 2) for (const e of [-1, 1]) for (const f of [-1, 1]) g.at(e * (W / 2 - .05), .03, f * (D / 2 - .05), q => q.ball(.16, .11, .16, h(L.k), 10));
  });
  const lid = (V, T) => mesh(V, 'l' + T, g => {
    const L = LOOK[T], h = n => hex(n), W = 1.7, D = 1.16, arc = (r, w, c, x0) => { for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * 3.1416; g.at(x0, Math.sin(a) * r * .72, D / 2 - Math.cos(a) * r, q => q.tf(k => k.rx(a - 1.5708), v => v.box(w, .13, r * .5, h(c), .035, 1))); } };
    arc(D / 2 - .06, W - .08, L.a, 0); for (const e of [-1, 0, 1]) arc(D / 2, e ? .16 : .13, L.m, e * (W / 2 - .06) || .001); for (const e of [-1, 1]) g.at(e * (W / 2 - .06), .1, D / 2, q => q.box(.1, .3, D * .8, h(L.b), .05, 1)); g.at(0, .04, D / 2, q => q.box(W + .06, .1, D + .06, h(L.m), .04, 2));
    g.at(0, -.02, D / 2, q => q.box(W - .22, .06, D - .2, h(0x3a2b52), .02, 1)); if (T > 1) for (const e of [-.5, .5]) g.at(e, .44, D / 2, q => q.cone(.09, .3, h(L.k), 6)); if (T > 2) { g.at(0, .52, D / 2, q => { q.torus(.24, .055, h(L.k), 14, 6); for (let i = 0; i < 5; i++) { const a = i * 1.2566; q.at(Math.sin(a) * .24, .04, Math.cos(a) * .24, v => v.cone(.06, .24, h(L.k), 6)); } }); }
  });
  const lock = (V, T) => mesh(V, 'k' + T, g => { const L = LOOK[T]; g.box(.36, .4, .13, hex(L.k), .06, 2); g.at(0, .2, 0, q => q.torus(.1, .035, hex(L.m), 12, 6)); gemAt(g, 0, 0, .09, .11, hex(L.g)); });
  const rug = (V, T) => mesh(V, 'r' + T, g => { const c = [0xc8674a, 0x5a7fd8, 0x7a3b8f, 0x1f9e86][T]; g.at(0, .02, .15, q => { q.tf(k => k.scale(1, .1, .78), v => { v.ball(1.75, .4, 1.75, hex(c), 24); }); q.tf(k => k.move(0, .012, 0).scale(1, .1, .78), v => v.ball(1.5, .4, 1.5, hex(0xffe9c4), 24)); q.tf(k => k.move(0, .024, 0).scale(1, .1, .78), v => v.ball(1.36, .4, 1.36, hex(c), 24)); }); for (const e of [-1, 1]) g.at(e * 1.5, 0, -.35, q => { q.cyl(.05, .07, .85, hex(0x7a4b35), 8); q.at(0, .85, 0, v => v.cyl(.2, .14, .1, hex(LOOK[T].m), 8)); q.at(0, 1.28, 0, v => v.cone(.22, .18, hex(LOOK[T].m), 8)); }); });
  const lamp = V => mesh(V, 'lamp', g => { for (const e of [-1, 1]) g.at(e * 1.5, 1.1, -.35, q => q.ball(.15, .18, .15, [1, 1, 1], 10)); }, false);
  const gem = V => mesh(V, 'gem', g => gemAt(g, 0, 0, 0, 1, [1, 1, 1]), false), shard = V => mesh(V, 'shard', g => g.lathe([[0, 1], [.26, .25], [.2, -.45], [0, -.8]], [1, 1, 1], 5, true), false), ringM = V => mesh(V, 'ring', g => g.torus(1, .055, [1, 1, 1], 26, 6), false), dustM = V => mesh(V, 'dust', g => { gemAt(g, 0, .1, 0, .2, hex(0x9fe6ff)); gemAt(g, .18, 0, .05, .13, hex(0xd7c4ff)); gemAt(g, -.16, 0, .06, .12, hex(0xbdf6ff)); });
  /* 鯛魚燒：胖胖的魚，尾巴翹著，肚子有鱗片的壓痕 */
  const TY = { a: 0xf0ad52, b: 0xb0601f, k: 0xffd58a, d: 0x4a2716 };
  /* 一圈深色的邊（模子壓出來的）加上比較亮的魚身，疊在一起也看得出是一條一條的魚 */
  const taiAt = (g, lite) => { /* lite=堆在盤子上的簡單版，只畫看得到的那一面（1 或 -1） */
    const A = hex(TY.a), B = hex(TY.b), K = hex(TY.k), D = hex(TY.d), W = hex(0xffffff), ov = (rx, ry, n, x = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318; return [x + Math.cos(a) * rx, Math.sin(a) * ry * (1 - .12 * Math.cos(a))]; });
    const tail = (k, c, d) => { for (const e of [-1, 1]) { const P = [[-.24, -.05 * k], [-.24, .05 * k], [-.44, .24 * k], [-.6 - .02 * k, .27 * k], [-.5, .02]]; g.slab(e > 0 ? P.slice().reverse() : P.map(q => [q[0], -q[1]]), d, c); } }; const fin = (k, c, d) => { g.slab([[.12 + .02 * k, .2], [-.02, .2 + .16 * k], [-.17 - .02 * k, .17 + .13 * k], [-.18, .15]], d, c); g.slab([[-.1, -.17], [-.15 - .02 * k, -.2 - .1 * k], [0, -.2 - .11 * k], [.06, -.2]], d, c); };
    g.slab(ov(.4, .265, lite ? 11 : 18), .1, B); tail(1.18, B, .1); fin(1.15, B, .08); tail(.86, A, .15); if (!lite) fin(.7, A, .12); g.at(.0, 0, 0, q => q.ball(.355, .225, .125, A, lite ? 10 : 18)); g.at(-.02, -.05, 0, q => q.ball(.26, .15, .136, K, lite ? 8 : 14));
    for (const f of lite ? [lite] : [-1, 1]) { g.at(.235, .07, f * .092, q => { q.ball(.062, .066, .03, W, lite ? 7 : 10); q.at(.008, 0, f * .018, v => v.ball(.04, .045, .024, D, lite ? 6 : 9)); if (!lite) q.at(.02, .018, f * .04, v => v.ball(.013, .015, .008, W, 6)); }); g.at(.345, -.06, f * .05, q => q.tf(k => k.rz(.45), v => lite ? v.slab([[-.05, -.012], [.05, -.012], [.05, .012], [-.05, .012]], .03, D) : v.box(.1, .024, .03, D, .01, 1)));
      const arc = (x, y, r, a0, a1, n, th) => g.tube(Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, z = .132 * Math.sqrt(Math.max(.05, 1 - (X / .37) ** 2 - (Y / .24) ** 2)); return [X, Y, f * (z + .004), th]; }), B, lite ? 3 : 5);
      arc(.02, 0, .15, -1.0, 1.0, lite ? 4 : 6, .014); if (!lite) for (const [x, y] of [[.0, .07], [.0, -.07], [-.1, 0], [-.1, .11], [-.1, -.11], [-.2, .055], [-.2, -.055]]) arc(x, y, .058, 1.75, 4.55, 4, .011); else for (const [x, y] of [[-.02, .06], [-.02, -.06], [-.14, 0]]) arc(x, y, .066, 1.75, 4.55, 3, .012); }
  };
  const tai = V => mesh(V, 'tai', taiAt);
  /* 盤子和上面堆的鯛魚燒：六種高度，看得出攢了多少 */
  const PILE = [0, 1, 8, 20, 40, 80, 150], pileN = f => { let i = 0; while (PILE[i + 1] && f >= PILE[i + 1]) i++; return i; }; CHEST.pileN = pileN;
  const pile = (V, i) => mesh(V, 'pile' + i, g => { g.lathe([[0, .1], [.58, .1], [.76, .19], [.8, .17], [.62, .07], [0, .05]], [1, 2, 3, 4, 5, 6].map((_, k) => hex(k === 2 ? 0x4c7fd0 : 0xfdfaf2)), 24); const N = [[], [1], [2, 1], [3, 2], [3, 3, 2], [4, 3, 3, 1], [4, 4, 3, 2, 1]][i], B = hex(TY.b); if (i > 2) g.at(0, .14, -.18, q => q.ball(.5, .06 + N.length * .15, .36, B, 12)); N.forEach((m, y) => { for (let k = 0; k < m; k++) { const u = m > 1 ? k / (m - 1) * 2 - 1 : 0, w = (.56 - y * .075) * Math.min(1, m / 2.4), r = Math.sin(k * 7.3 + y * 3.1 + i); g.at(u * w, .24 + y * .185 + k * .006, .44 - y * .145 - Math.abs(u) * .16 + k * .012, q => q.tf(v => v.rx(-.72 + r * .1).rz(r * .5 + (m === 1 && !y ? .15 : 0)).ry((k + y) % 2 ? 3.14 : 0).scale(1.02), v => taiAt(v, i > 1 ? ((k + y) % 2 ? -1 : 1) : 0))); } }); });
  const eyes = V => mesh(V, 'eye', g => { for (const e of [-1, 1]) g.at(e * .3, 0, 0, q => { q.ball(.17, .19, .13, hex(0xffffff), 14); }); }, false), pup = V => mesh(V, 'pup', g => { for (const e of [-1, 1]) g.at(e * .3, 0, 0, q => { q.ball(.08, .1, .05, hex(0x2a2240), 10); q.at(.03, .035, .045, v => v.ball(.026, .03, .014, hex(0xffffff), 6)); }); }, false);
  /* 掉下來的鯛魚燒飛到你身上 */
  CHEST.flies = (V, t) => { const L = V.chFl; if (!L || !L.length) return; const p = V.sim.p, X = V.x, G = V.g; for (const q of L) { q.t += V.chDt || .016; if (q.t < 0) continue; const k = clamp(q.t / q.T, 0, 1), e = k * k * (3 - 2 * k), y = .8 + (1 - e) * .4 + Math.sin(k * 3.14) * q.h; X.reset().move(lerp(q.x, p.x, e), y, lerp(q.z, p.z, e)).ry(q.d ? q.r + t * 5 : 0).rz(q.d ? .3 : .9 - k * 2.2 + Math.sin(t * 16 + q.r) * .25).scale(1.35 - .5 * e); if (q.d) G.draw(dustM(V), X); else G.draw(tai(V), X); if (k >= 1) q.end = 1; } V.chFl = L.filter(q => !q.end); };
  /* 武器在自己座標裡多大：給寶石、碎片找位置 */
  const box = (V, id) => { const B = V.chB || (V.chB = {}); if (B[id]) return B[id]; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const g of V.M.wgeo(id, 0, '--')) for (let i = 0; i < g.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.p[i]); hi[i % 3] = Math.max(hi[i % 3], g.p[i]); } const c = lo.map((v, i) => (v + hi[i]) / 2), h = lo.map((v, i) => (hi[i] - v) / 2), ax = h[2] > h[1] ? 2 : 1; return B[id] = { c, h, ax, l: h[ax] }; };
  /* 階級裝飾：畫在跟武器同一個座標上，所以會跟著揮 */
  CHEST.orn = (V, id, r, X, t) => {
    if (r < 1) return; const B = box(V, id), G = V.g, c = RC[r], h = RH[r], l = B.l, far = ['gun', 'spear', 'bow'].includes(id) ? .35 : .45, tip = B.ax === 2 ? 1 : 1; const at = (u, a, d) => { const p = B.c.slice(); p[B.ax] += u * l * tip; const i = 0, j = B.ax === 2 ? 1 : 2; p[i] += Math.cos(a) * d; p[j] += Math.sin(a) * d; return p; };
    { const p = at(-.12, 0, 0), s = l * (.13 + r * .02); X.push().move(p[0], p[1], p[2]).ry(t * 1.4).scale(s); G.draw(gem(V), X, h[0], h[1], h[2], .75); X.pop(); }
    if (r > 1) { const n = r + (r > 2 ? 1 : 0), d = Math.max(l * .42, B.h[0] + l * .16); for (let i = 0; i < n; i++) { const a = t * (r === 3 ? -2.1 : 1.7) + i * 6.283 / n, p = at(far + Math.sin(t * 2 + i * 2) * .12, a, d), z = l * (r > 2 ? 1.25 : 1); X.push().move(p[0], p[1], p[2]); if (B.ax === 2) X.rx(1.5708); X.rz(r === 3 ? .35 : .15).scale(z * .1, z * .2, z * .1); const dk = r === 3 && i & 1, k = dk ? [.2, .07, .26] : r > 3 ? h : c; G.draw(shard(V), X, k[0], k[1], k[2], dk ? .1 : .8); X.pop(); } }
    if (r > 3) for (const e of [0, 1]) { const p = at(far - .1 + e * .4, 0, 0); X.push().move(p[0], p[1], p[2]); if (B.ax === 2) X.rx(1.5708); X.rz(Math.sin(t * 1.3 + e) * .22).ry(t * 1.2).scale(Math.max(l * .36, B.h[0] + l * .1) - e * l * .08); G.draw(ringM(V), X, h[0], h[1], h[2], .95); X.pop(); }
  };
  /* 主角腳下和身邊的光：深淵、傳說遠遠就看得到 */
  CHEST.aura = (V, r, x, z, t, k = 1) => {
    if (r < 2) return; const G = V.g, c = RC[r], h = RH[r]; G.dec(x, .038, z, (2.1 + r * .12) * k, (2.1 + r * .12) * k, 4, .09, c[0], c[1], c[2], .75, t, .3); if (r > 2) { for (let i = 0; i < (r > 3 ? 6 : 4); i++) { const a = t * (r > 3 ? .8 : -1.1) + i * 6.283 / (r > 3 ? 6 : 4); G.dec(x + Math.cos(a) * .95 * k, .042, z + Math.sin(a) * .95 * k, r > 3 ? .62 : .5, r > 3 ? .62 : .5, r > 3 ? 4 : 0, .2, h[0], h[1], h[2], .8, 0, .4); }
      if (R() < (r > 3 ? .3 : .34)) { const a = R() * 6.28, d = .35 + R() * .6; V.part({ x: x + Math.cos(a) * d * k, y: .15 + R() * .9, z: z + Math.sin(a) * d * k, vy: .8 + R() * .9, k: r > 3 ? 14 : 10, s: r > 3 ? .14 + R() * .12 : .26 + R() * .2, grow: r > 3 ? 0 : .5, c: r > 3 ? h : R() < .5 ? [.2, .05, .22] : c, a: r > 3 ? 1 : .6, add: r > 3 ? .4 : 0, life: .8, rot: R() * 6, sp: 3 }); } }
  };
  /* ---------- 村子裡的寶箱，和開箱的整段演出。A = 開箱動畫（介面那邊推進時間） ---------- */
  CHEST.TOPEN = r => .62 + .27 * r + (r > 2 ? .4 : 0); // 階級越高，憋得越久
  CHEST.light = A => { let i = 0; while (i < A.best && A.t > .34 + .27 * (i + 1)) i++; return i; }; // 縫隙的光一階一階往上跳
  CHEST.draw = (V, t) => {
    const S = V.sim; if (!CHEST.open(S)) return; const [x, z] = CHEST.spot(S), c = V.cam; if (Math.abs(x - c.x) > V.hw * 1.5 + 4 || Math.abs(z - c.z) > 26) return; const X = V.x, G = V.g, l = CHEST.lv(S), T = lvT(l), A = V.chA, k = V.pop('chest') * (.92 + l * .02), raw = CHEST.of(S).raw, st = l - [0, 2, 5, 8][T];
    X.reset().move(x, 0, z).scale(k); G.draw(rug(V, T), X); G.draw(lamp(V), X, 1, .85, .5, .85 + .15 * Math.sin(t * 7)); const F = V.chF, fp = F ? clamp(F.t / F.T, 0, 1) : -1, px = x - 1.5, pz = z + .95; X.reset().move(px, .02, pz); G.draw(pile(V, pileN(raw.f)), X);
    let sx = 1, sy = 1, dx = 0, rz = 0, open = 0, hop = 0, li = -1; const ot = A ? CHEST.TOPEN(A.best) : 0, u = A ? A.t - ot : -1;
    if (A) { li = CHEST.light(A); if (u < 0) { const q = clamp(A.t / ot, 0, 1), hold = A.best > 2 && u > -.4; const w = hold ? .15 : Math.pow(q, 1.6); dx = Math.sin(A.t * 58) * .055 * w; rz = Math.sin(A.t * 41) * .05 * w; const bt = (A.t - .34) % .27 / .27; if (A.t > .34 && !hold) hop = Math.max(0, Math.sin(bt * 3.14)) * .14 * (.4 + q); sy = hold ? .84 : 1 - .05 * Math.sin(A.t * 30) * w; sx = hold ? 1.08 : 1; } else { const e = clamp(u / .3, 0, 1); open = -(1.95 * (1 - Math.pow(1 - e, 3)) + Math.sin(e * 3.14) * .45); sy = 1 + Math.exp(-u * 7) * Math.sin(u * 26) * .22; sx = 1 - (sy - 1) * .5; } }
    else if (F) { /* 張嘴接、嚼兩下、噗一聲吐出來 */ const g = F.hot || 0; if (fp < .34) { open = -1.15 * Math.sin(clamp(fp / .26, 0, 1) * 1.57); sy = 1 + .06 * Math.sin(fp * 9); } else if (fp < .72) { const q = (fp - .34) / .38, b = Math.abs(Math.sin(q * 6.283)); open = -.42 * b; sy = .9 + .13 * b; sx = 1.06 - .06 * b; dx = Math.sin(q * 12.6) * .04; } else { const q = (fp - .72) / .28; open = -1.25 * Math.sin(Math.min(1, q * 2.2) * 1.57) * (1 - q * .35); sy = 1.12 - .12 * q; hop = Math.sin(q * 3.14) * (.1 + g * .1); } }
    else { const f = raw.f > 0; if (f && t % 2.6 < .5) { const q = t % 2.6 / .5; hop = Math.sin(q * 3.14) * .13; rz = Math.sin(q * 12.6) * .05; } }
    const body = () => X.reset().move(x + dx, .06 + hop, z).rz(rz).scale(k * sx, k * sy, k * sx); body(); G.draw(base(V, T, st), X); body().move(0, .86, -.58).rx(open); G.draw(lid(V, T), X); { const lx = clamp((S.p.x - x) * .02, -.05, .05), bl = t % 4.3 < .13 || F && fp > .34 && fp < .72; X.push().move(0, .52, .86); if (bl) X.scale(1, .22, 1); G.draw(eyes(V), X); X.move(F && fp < .34 ? -.05 : lx, F ? .02 : 0, .115); G.draw(pup(V), X); X.pop(); } X.move(0, .02, 1.2); G.draw(lock(V, T), X);
    if (F && fp < .36) { const q = clamp(fp / .34, 0, 1), e = q * q; for (let i = 0; i < Math.min(3, F.n || 1); i++) { const u = clamp(q * 1.25 - i * .12, 0, 1), v = u * u; if (u <= 0 || u >= 1) continue; X.reset().move(lerp(px, x, v), .7 + Math.sin(u * 3.0) * 1.35 + v * .3, lerp(pz, z + .35, v)).rx(-.35).rz(1.05 - u * 2.3 + Math.sin(u * 22) * .16).scale(1.55 - v * .35); G.draw(tai(V), X); } void e; }
    if (F && F.hot > .15) { const h = F.hot; G.dec(x, .05, z + .1, 4 + h * 2.4, 3.2 + h * 2, 0, 0, 1, .74, .3, .25 + h * .4, 0, .5); if (R() < h * .5) V.part({ x: x + (R() - .5) * 2, y: .4 + R(), z: z + .5, vy: 1.6 + R() * 2, k: 14, s: .12 + R() * .1, c: R() < .5 ? [1, .85, .4] : [1, .6, .3], add: .35, life: .7, rot: R() * 6, sp: 4 }); }
    if (li >= 0) { const q = RC[li], h = RH[li], b = u < 0 ? .5 + .5 * Math.sin(A.t * 20) : 1; if (u < 0) { G.dec(x, 1.05 + hop, z + 1, 3 + li * .4, 1 + b * .5 + li * .12, 10, 0, h[0], h[1], h[2], .9, 0, .6); G.dec(x, 1.1 + hop, z + .9, 4.2 + li * .5, 2.8 + li * .5, 10, 0, q[0], q[1], q[2], .55 + .25 * b, 0, .3); G.dec(x, .16, z + .3, 5 + li * .6, 4.2 + li * .5, 0, 0, q[0], q[1], q[2], .4 + .3 * b, 0, .5); for (let i = 0; i < 3 + li; i++) { const a = (i - (2 + li) / 2) * .42 + Math.sin(t * 5 + i) * .1; G.dec(x + a * .9, 1.7 + hop, z + .8, .16 + li * .04, 1.5 + li * .45 + b * .4, 13, 0, h[0], h[1], h[2], .5, a, .7); } if (A.t > .3) for (let i = 0; i < 2 + li; i++) if (R() < .5) V.part({ x: x + (R() - .5) * 1.6, y: 1 + hop, z: z + .6, vx: (R() - .5) * 2, vy: 1.5 + R() * 2, vz: .4 + R(), k: 14, s: .13, c: h, add: .4, life: .4, g: 3, rot: R() * 6 }); }
      else { const r = A.best, f = Math.min(1, u * 5), o = clamp(1 - (u - 2.4) / 1.2, .35, 1); G.dec(x, .05, z + .1, 6.4 * f, 5.2 * f, 0, 0, q[0], q[1], q[2], .5 * o, 0, .4); G.dec(x, 2.7, z - .3, 1.7 + r * .2, 7 * f, 10, 0, q[0], q[1], q[2], .42 * o, 0, .8); G.dec(x, .98, z + .12, 1.7, .9, 10, 0, h[0], h[1], h[2], .5 * o, 0, .5); for (let i = 0; i < 5 + r * 2; i++) { const a = i * 6.283 / (5 + r * 2) + t * .55; G.dec(x, 2.35, z - .1, .34 + r * .06, (4 + r * .75 + Math.sin(t * 3 + i * 2) * .5) * f, 13, 0, q[0], q[1], q[2], .42 * o, a, .7); }
        if (R() < .25 + r * .12) V.part({ x: x + (R() - .5) * 2.2, y: 1 + R(), z: z + (R() - .5), vy: 1.4 + R() * 1.6, k: 14, s: .12 + R() * .14, c: R() < .5 ? h : q, add: .35, life: 1, rot: R() * 6, sp: 4 });
        if (A.one) { const w = WEAPONS[A.one.w].id, B = box(V, w), e = 1 - Math.pow(1 - clamp(u / .75, 0, 1), 3), y = .8 + e * 1.65 + Math.sin(t * 2) * .05, sc = (.35 + .65 * e) * 1.02 / B.l, wm = V.M.weapon(w, S.wtier(w), S.pk({ id: w }, 0) + S.pk({ id: w }, 1)); X.reset().move(x, y, z + .15).ry((1 - e) * 9 + Math.sin(t * 1.2) * .55 + (B.ax === 2 ? 1.25 : 0)); if (B.ax === 2) X.rx(-.55); else X.rz(.5); X.scale(sc).move(-B.c[0], -B.c[1], -B.c[2]); const fl = u < .18 ? 1 : 0; G.draw(wm[0], X, 1, 1, 1, fl); G.draw(wm[1], X, 1, 1, 1, .85); CHEST.orn(V, w, A.one.r, X, t); } } }
    else if (raw.f > 0 || t % 5 < .02) G.dec(x, .05, z + .1, 3.8, 3, 0, 0, 1, .82, .4, .3 + .12 * Math.sin(t * 4), 0, .5);
  };
  /* 平常那一把：小小噴一下，階級越高、吃得越兇噴越多 */
  CHEST.spit = (V, r, hot) => { const [x, z] = CHEST.spot(V.sim), q = RC[r], h = RH[r]; V.part({ x, y: 1.5, z: z + .6, k: 14, s: .5 + r * .25 + hot * .3, grow: 4 + r, life: .14, c: h, add: .5, rot: R() * 6 }); V.burst(x, 1.15, z + .5, 4 + r * 7 + Math.round(hot * 6), i => { const a = R() * 6.28, w = 1.5 + R() * (2 + r + hot * 2); return { vx: Math.cos(a) * w, vy: 3 + R() * (3 + r), vz: Math.sin(a) * w * .8 + 1, g: 9, k: i % 3 ? 14 : 12, s: .1 + R() * .12, c: i % 3 ? q : h, add: .3, life: .5 + R() * .4, rot: R() * 6, sp: 8 }; }); if (r > 1 || hot > .6) V.cam.shake = Math.max(V.cam.shake, .05 + r * .04 + hot * .05); };
  /* 開箱那一瞬間的爆發 */
  CHEST.burst = (V, r) => { const [x, z] = CHEST.spot(V.sim), q = RC[r], h = RH[r]; V.cam.shake = Math.max(V.cam.shake, .15 + r * .13); V.ringT = { x, z: z - .6, t: V.t, c: q }; V.part({ x, y: 1.5, z: z + .5, k: 14, s: .8 + r * .22, grow: 5 + r * 1.3, life: .2, c: q, add: .5, rot: R() * 6 }); V.burst(x, 1.1, z + .1, 18 + r * 14, i => { const a = R() * 6.28, w = 2 + R() * (3 + r); return { vx: Math.cos(a) * w, vy: 4 + R() * (4 + r), vz: Math.sin(a) * w * .8, g: 9, k: i % 3 ? 14 : 12, s: .14 + R() * .16, c: i % 4 ? (i & 1 ? h : q) : [1, 1, 1], add: .3, life: .9 + R() * .6, rot: R() * 6, sp: 8 }; }); };
  /* 額外一擊的樣子和數字 */
  CHEST.fx = (V, d) => {
    const id = d.far.px, x = d.far.hx, z = d.far.hz, c = rgb(PX[id] || 0xffffff), p = V.sim.p, star = (y, s, k, o = {}) => V.part({ x, y, z: z + .6, k: 14, s, grow: 6, life: .16, c: k || c, add: .3, rot: R() * 6, ...o }), chips = (n, v, k = 14) => V.burst(x, 1.9, z + .5, n, () => { const a = R() * 6.28, w = v * (.5 + R() * .7); return { vx: Math.cos(a) * w, vy: Math.sin(a) * w * .7 + 2, vz: .5 + R() * w * .6, g: 11, k, s: .14 + R() * .16, c: R() < .3 ? [1, 1, 1] : c, add: .2, life: .55, rot: R() * 6, sp: 7 }; }), cut = (n, r) => { for (let i = 0; i < n; i++) V.cut.push({ x: x + (R() - .5) * 1.2, y: 1.8 + R() * .8, z: z + 1.4, a: R() * 6.28, r, c: i & 1 ? [1, 1, 1] : c, t: -i * .03 }); };
    V.text(x + (R() - .5) * 1.6, id === 'ember' ? 1.9 : 3.1, z, fmt(d.d), css(PX[id] || 0xffffff), id === 'ember' || id === 'more' ? 19 : 26, .8);
    switch (id === 'uq' ? d.far.w : id) {
      case 'ember': V.burst(x, 1.4, z + .5, 5, () => ({ vx: (R() - .5) * 2, vy: 1.6 + R() * 2, vz: R(), k: 10, s: .4 + R() * .3, c: R() < .5 ? [1, .55, .15] : [1, .3, .1], add: .4, life: .45, grow: -.4 })); break;
      case 'bolt': V.bolt(x, z + .8, [.78, .68, 1], 2); chips(6, 5); break; case 'split': for (const e of [-.5, 0, .5]) V.trac.push({ a: [x, 1.8, z + 1.2], b: [x + Math.sin(e) * 3, 2 + Math.abs(e) * 1.4, z - .6], t: 0, w: 2, c, T: .16, full: 1 }); star(1.9, .8); break;
      case 'mark': star(2, 1.6, [1, .15, .4]); V.ringT = { x, z: z - .4, t: V.t, c }; chips(12, 6); cut(3, 1.5); break; case 'rift': case 'storm': V.crack(x, z + 1.2, Math.PI, c, id === 'rift' ? 5 : 3); star(1.6, 1.4); chips(10, 5); if (id === 'storm') V.bolt(x, z + .8, [.75, .85, 1], 1); break;
      case 'charge': case 'smash': star(2, 1.7); star(2, .9, [1, 1, .9]); chips(10, 7); V.cam.shake = Math.max(V.cam.shake, .16); V.knock = Math.max(V.knock, .7); break; case 'bomb': star(2, 1.5, [1, .6, .35]); V.burst(x, 2, z + .5, 12, () => { const a = R() * 6.28, w = 3 + R() * 5; return { vx: Math.cos(a) * w, vy: Math.sin(a) * w + 2, vz: 1 + R() * 3, g: 12, k: 12, s: .2 + R() * .2, c: R() < .6 ? [1, .42, .42] : [1, .9, .82], life: .6 }; }); break;
      case 'shatter': chips(22, 8, 12); star(2, 2, [.75, .95, 1]); V.cam.shake = Math.max(V.cam.shake, .25); break; case 'after': case 'more': case 'twin': cut(2, 1.2); break; case 'eye': for (let i = 0; i < 6; i++) V.wv.push({ x: p.x, z: p.z, rot: i * 1.047 + V.t, c, t: -i * .015, r: 1.6 }); break;
      case 'blade': for (let i = 0; i < 8; i++) V.wv.push({ x: p.x, z: p.z, rot: i * .785, c: i & 1 ? [1, .85, .4] : [.45, 1, .85], t: -i * .012, r: 1.9 }); cut(3, 1.6); break; case 'axe': for (const e of [-.5, 0, .5]) V.wv.push({ x: p.x, z: p.z, rot: p.rot + e, c: [1, .8, .3], t: 0, r: 3.4 }); V.crack(p.x, p.z, p.rot, [1, .75, .25], 5); V.cam.shake = Math.max(V.cam.shake, .25); break;
      case 'gun': V.trac.push({ a: [p.x, 1.1, p.z], b: [x + (R() - .5), 2, z], t: 0, w: 4, c: [1, .75, .25], T: .14 }); star(2, 1.6, [1, .6, .2]); chips(8, 6); break; case 'spear': star(2.1, 2, [1, .92, .6]); V.crack(x, z + 1, Math.PI, [1, .85, .4], 4); chips(14, 7); V.cam.shake = Math.max(V.cam.shake, .2); break;
      case 'hammer': V.trac.push({ a: [x, 9, z], b: [x, 1.5, z + .6], t: 0, w: 9, c: [1, .85, .45], T: .2, full: 1 }); star(1.7, 2, [1, .8, .35]); V.crack(x, z + 1.2, Math.PI, [1, .8, .3], 5); V.cam.shake = Math.max(V.cam.shake, .32); V.knock = 1.2; break; case 'bow': V.trac.push({ a: [x + 3, 8, z - 2], b: [x, 2, z + .5], t: 0, w: 2.4, c: [1, .9, .5], T: .16, full: 1 }); star(2, .7, [1, .92, .6]); break;
      case 'staff': for (let i = 0; i < 6; i++) V.crack(x, z + 1, i * 1.047, [.6, .95, 1], 1); star(1.4, 1.8, [.7, .97, 1]); chips(14, 5, 12); break;
      default: if (id === 'uq' && typeof ARM !== 'undefined' && ARM.fall) ARM.fall(V, d.far.w, x, z, c);
    }
  };
  /* 武器外觀的裝飾：本體畫下去之後，再把裝飾畫在同一個位置 */
  CHEST.ornHook = (h, g, w, X, r, gg, b, gl) => { Gfx.next(h, g, w, X, r, gg, b, gl); if (w === h.d) CHEST.orn(h.a, h.b, h.c, X, h.a.t); };
  const vw = (k, f) => CHEST.wrap(View, k, f);
  vw('drawPets', function (o, a) { o.apply(this, a); CHEST.draw(this, a[1]); CHEST.flies(this, a[1]); });
  vw('peng', function (o, a) {
    const q = a[4]; if (!q || !q.coat || !q.mesh || !CHEST.open(this.sim)) return o.apply(this, a); const m = CHEST.cur(this.sim); if (!m) return o.apply(this, a); const G = this.g, id = this.sim.wep().id, dr = G.hook, me = this; CHEST.aura(this, m.r, a[0], a[2], this.t);
    Gfx.hook(G, CHEST.ornHook, me, id, m.r, q.mesh[1] || q.mesh[0]); try { o.apply(this, a); } finally { G.hook = dr; }
    if (m.fx.ghost && this.sim.p.near) { const [x, y, z, rot] = a, s = Math.sin(rot + 1.9), c = Math.cos(rot + 1.9); o.call(this, x + s * 1.05, y, z + c * 1.05, rot, { ...q, coat: false, scarf: null, tint: [.45, .8, 1], flash: .55 + .15 * Math.sin(this.t * 9), s: q.s * .9, ph: 3, walk: 0, mv: 0 }); }
  });
  vw('on', function (o, a) {
    const [e, d] = a; if (e === 'hit' && d.far && d.far.px) return CHEST.fx(this, d); if (e !== 'chest') return o.apply(this, a); const p = this.sim.p, S = this.sim, B = MAP.beast;
    const say = (s, c, z = 26) => this.text(p.x, 3.2, p.z, s, c, z, 1.1); switch (d.k) {
      case 'freeze': this.text(B[0], 5, B[1] + 2, '冰封！', '#a5ecff', 32, 1.2); this.burst(B[0], 2.4, B[1] + 2.4, 20, () => { const b = R() * 6.28, v = 2 + R() * 5; return { vx: Math.cos(b) * v, vy: Math.sin(b) * v + 1, vz: 1 + R() * 2, k: 12, s: .2 + R() * .25, c: [.75, .95, 1], life: .8, g: 8 }; }); break;
      case 'block': say('冰盾擋下來了！', '#a5ecff', 28); this.burst(p.x, 1.2, p.z, 18, i => ({ vx: Math.cos(i * .35) * 5, vy: 2 + R() * 2, vz: Math.sin(i * .35) * 5, k: 12, s: .2, c: [.7, .94, 1], life: .6, g: 8 })); break; case 'guard': say('冰盾', '#a5ecff', 22); break; case 'wall': say('打不倒！', '#ffd45e', 36); this.cam.shake = .4; break; case 'dodge': say('閃過！', '#8df0c4', 22); break;
      case 'food': { const big = d.src === 'boss' || d.src === 'king', at = d.src === 'boss' || d.src === 'beast' ? [B[0], B[1] + 1] : [p.x + (R() - .5) * 2, p.z - 1.4], L = this.chFl || (this.chFl = []); if (this.sim.wld && this.sim.wld.on || L.length > 12) break; for (let i = 0; i < Math.min(4, d.n); i++) L.push({ x: at[0] + (R() - .5) * 1.5, z: at[1] + (R() - .5), t: -.25 - i * .09, T: .75, h: 2 + R(), r: R() * 6 }); if (d.d && (big || !d.n)) L.push({ x: at[0], z: at[1], t: -.3, T: .8, h: 2.4, r: 0, d: 1 }); if (big && d.n) this.text(p.x, 3.2, p.z, '鯛魚燒 +' + d.n, '#ffd9a0', 22, 1.3); break; }
      case 'equip': this.wepT = this.t; if (d.o.on) this.burst(p.x, 1, p.z, 18, i => ({ vx: Math.cos(i * .35) * 3.4, vy: 2 + R() * 3, vz: Math.sin(i * .35) * 3.4, k: 14, s: .22, c: i & 1 ? RC[d.o.r] : RH[d.o.r], add: .3, life: .7, g: 6, rot: R() * 6, sp: 6 })); break;
    }
  });
}

/* ---------- 介面：寶箱、背包、潛能三頁。都是 hud.modal = { k: 'chest', pg }，拿在 H.cu 裡的是選到哪把、洗到哪裡 ---------- */
if (typeof Hud !== 'undefined') {
  const RCSS = RANKS.map(q => css(q.col)), RLT = ['#eef1f8', '#e3f2ff', '#f1e6ff', '#ffe3ea', '#fff0cf'], RDK = ['#5d6886', '#1469ad', '#7030c4', '#b01243', '#a86400'], p2 = v => v < 1 ? (Math.round(v * 100) / 100) + '' : p1(v), UPC = '#15877a', DNC = '#d9483b', GR = '#5b5488', LG = '#8a82b3', p1 = v => (Math.round(v * 10) / 10) + '';
  CHEST.RDK = RDK;
  const cu = H => H.cu || (H.cu = { sel: null, cat: -1, keep: [], cube: 0, line: 0, log: [], stop: 2, want: -1, res: null, sc: 0, A: null, okd: null });
  CHEST.show = (H, pg, o) => { const u = cu(H); if (pg === 'cube' && !CHEST.cubeOpen(H.sim)) pg = 'bag'; if (pg === 'cube' && !u.sel && !o) u.sel = CHEST.onOf(H.sim, WEAPONS.findIndex(q => q.id === H.sim.wep().id)); if (!H.modal || H.modal.k !== 'chest') { u.run = null; u.wr = null; u.log = []; u.sum = null; } H.sim.chPg = 1; H.panel = null; H.k = 0; H.toasts.length = 0; H.sim.guide = null; H.modal = { k: 'chest', pg }; u.sc = 0; u.res = u.res || null; if (o) u.sel = o; H.act('open'); if (H.sim.s.seen.ch !== 2) H.sim.s.seen.ch = 2; };
  CHEST.hide = H => { const u = cu(H); if (u.A && u.A.t < CHEST.TOPEN(u.A.best)) return; H.modal = null; u.A = null; u.F = null; H.view.chF = null; H.sim.chPg = 0; H.view.chA = null; H.view.look = null; H.act('close'); };
  const nameOf = o => WEAPONS[o.w].name, icon = o => 'w:' + WEAPONS[o.w].id, el = o => CHEST.elOf(o), good = (o, p = o.p) => !!CHEST.setOf(o, p) || p.filter(q => q[1] === 4).length >= 2 || o.g >= 3 && p.length > 1 && p.every(q => q[1] === o.g);
  /* 小零件 */
  const spark = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .7854, q = i & 1 ? r * .32 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
  const badge = (H, c, o, x, y, r) => { const e = el(o); if (e && ELEM.badge) ELEM.badge(H, c, e.id, x, y, r); };
  /* 一格武器：底色、外框、角落的寶石照階級變。深淵、傳說會發光 */
  const cell = (H, c, o, x, y, z, f = {}) => {
    const r = o.r, t = H.t; if (r > 2) { const k = .5 + .5 * Math.sin(t * 3.2 + x * .05); c.save(); c.globalAlpha *= .3 + .3 * k; c.fillStyle = RCSS[r]; rr(c, x - 3 - k * 2, y - 3 - k * 2, z + 6 + k * 4, z + 6 + k * 4, z * .28); c.fill(); c.restore(); }
    c.fillStyle = RLT[r]; rr(c, x, y, z, z, z * .22); c.fill(); if (r > 1) { c.save(); rr(c, x, y, z, z, z * .22); c.clip(); c.globalAlpha *= .3; c.fillStyle = RCSS[r]; for (let i = 0; i < 6; i++) { const a = i * 1.047 + (r > 3 ? t * .4 : .3); c.beginPath(); c.moveTo(x + z / 2, y + z / 2); c.arc(x + z / 2, y + z / 2, z, a, a + .5); c.fill(); } c.restore(); }
    H.I(c, icon(o), x + z / 2, y + z * .5, z * .82); c.strokeStyle = f.sel ? INK : RCSS[r]; c.lineWidth = f.sel ? 3.5 : Math.max(2, z * .055); rr(c, x + 1, y + 1, z - 2, z - 2, z * .2); c.stroke(); if (r > 2) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) spark(c, x + a * z, y + b * z, z * .13, r > 3 ? '#fff3c4' : '#ff6d92');
    if (o.on) { c.fillStyle = TEAL; rr(c, x + 2, y + z - z * .32, z * .56, z * .3, z * .1); c.fill(); H.T(c, '裝備', x + 2 + z * .28, y + z - z * .165, Math.max(9.5, z * .2), '#fff', 'center', 900); } if (o.lock) H.lock(c, x + z - z * .2, y + z * .22); if (o.nu) { c.fillStyle = CORAL; c.beginPath(); c.arc(x + z - 5, y + 5, 5.5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.stroke(); } badge(H, c, o, x + z * .17, y + z * .18, Math.max(6.5, z * .14));
  };
  CHEST.cell = cell;
  const gdot = (H, c, g, x, y, r) => { c.fillStyle = css(PGR[g].col); c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * .8, y); c.lineTo(x, y + r); c.lineTo(x - r * .8, y); c.closePath(); c.fill(); c.stroke(); if (g > 2) spark(c, x + r * .5, y - r * .6, r * .5, '#fff'); };
  const wrapT = (H, c, s, max, size, w = 800) => { H.font(c, size, w); if (c.measureText(s).width <= max) return [s]; let k = s.length - 1; while (k > 1 && c.measureText(s.slice(0, k)).width > max) k--; for (let d = 0; d < 7; d++) if ('，：（'.includes(s[k - d]) || '，：'.includes(s[k - d - 1])) { k = '（'.includes(s[k - d]) ? k - d : '，：'.includes(s[k - d]) ? k - d + 1 : k - d; break; } if (c.measureText(s.slice(0, k)).width > max) k--; return [s.slice(0, k), s.slice(k)]; };
  /* 一條潛能：左邊是哪一類，右邊是等級 */
  const pline = (H, c, o, q, x, y, w, h, f = {}) => { const P = POTS[q[0]], F = FAM[P.f], v = P.v[q[1] - 1], s = P.k ? P.n + ' ' + pc(v) : P.n, d = P.k ? '' : P.t(v, H.sim, WEAPONS[o.w]); c.fillStyle = f.hot ? '#fff1c2' : '#f4effd'; rr(c, x, y, w, h, 10); c.fill(); if (f.hot) { c.strokeStyle = SUN; c.lineWidth = 2.5; c.stroke(); } c.fillStyle = css(F.c); rr(c, x, y, 34, h, 10); c.fill(); H.T(c, F.n, x + 17, y + h / 2 + .5, 12.5, '#fff', 'center', 900); gdot(H, c, q[1], x + w - 13, y + h / 2, 8); const tw = w - 34 - 10 - 28; if (!d) H.fit(c, s, x + 43, y + h / 2 + .5, 15, INK, 'left', 900, tw); else if (h >= 40) { H.T(c, s, x + 43, y + 12, 13.5, INK, 'left', 900); const L = wrapT(H, c, d, tw, 12); if (L.length > 1 && h >= 48) L.forEach((r, i) => H.fit(c, r, x + 43, y + 26 + i * 14, 12, GR, 'left', 800, tw)); else H.fit(c, d, x + 43, y + h - 12, 12, GR, 'left', 800, tw); } else H.fit(c, s + '：' + d, x + 43, y + h / 2 + .5, 13, INK, 'left', 800, tw); };
  const setLine = (H, c, o, p, x, y, w) => { const st = CHEST.setOf(o, p), pr = CHEST.pairOf(p); if (!st && !pr) { H.fit(c, '兩條同類有加成，三條湊對有特別效果', x + 4, y + 13, 12.5, LG, 'left', 800, w - 8); return 26; } const k = st ? '#fff1c2' : '#eef8f5'; c.fillStyle = k; rr(c, x, y, w, 26, 9); c.fill(); if (st) { c.strokeStyle = SUN; c.lineWidth = 2; c.stroke(); } H.fit(c, st ? '組合「' + st.n + '」：' + st.t : '兩條' + FAM[pr].n + '：' + PAIR[pr][2] + ' +' + PAIR[pr][1] + '%', x + 10, y + 13.5, 13, st ? '#8a5a00' : UPC, 'left', 900, w - 20); return 26; };
  /* 一把武器的完整說明。回傳高度 */
  const HD = 78, detailH = o => HD + 8 + (RANKS[o.r].na + 1 > 2 ? 48 : 24) + (o.r === 4 ? 38 : 0) + 22 + o.p.length * 43 + (o.p.length > 1 ? 30 : 0);
  const detail = (H, c, o, x, y, w, e) => {
    const S = H.sim, y0 = y; cell(H, c, o, x, y + 2, 70); H.font(c, 20, 900); const nm = RANKS[o.r].name, nw = c.measureText(nm).width; H.T(c, nm, x + 82, y + 16, 20, RDK[o.r], 'left', 900); H.T(c, nameOf(o), x + 88 + nw, y + 16, 20, INK, 'left', 900); { const q = el(o); if (q) { const X = x + 92 + nw + c.measureText(nameOf(o)).width + 14; if (ELEM.badge) ELEM.badge(H, c, q.id, X, y + 16, 11); H.T(c, q.n + '屬性', X + 15, y + 17, 13, GR, 'left', 800); } }
    const v = CHEST.score(S, o), k = e && e !== o ? v - CHEST.score(S, e) : 0; H.T(c, '威力', x + 82, y + 43, 14, GR, 'left', 800); H.T(c, v, x + 114, y + 42, 23, INK, 'left', 900); H.font(c, 23, 900); const X2 = x + 122 + c.measureText('' + v).width; if (e && e !== o) H.T(c, k > 0 ? '▲ 比身上高 ' + k : k < 0 ? '▼ 比身上低 ' + -k : '跟身上一樣', X2, y + 43, 14, k > 0 ? UPC : k < 0 ? DNC : GR, 'left', 900); else H.T(c, o.on ? '裝備中' : '這種還沒有裝備', X2, y + 43, 13.5, o.on ? UPC : LG, 'left', 900);
    if (e && e !== o) { const a = CHEST.mods(S, o), b = CHEST.mods(S, e), L = []; for (const A of ATTRS) { const d = a[A.k] - b[A.k]; if (Math.abs(d) > .04) L.push([A.n.replace('傷害', '').replace('對獸王', '對王'), d, A.k === 'rsec']); } L.sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])); let X = x + 82; H.font(c, 12.5, 900); for (const [n, d, sec] of L) { const s = n + (d > 0 ? ' ▲' : ' ▼') + p1(Math.abs(d)) + (sec ? '秒' : ''), W = c.measureText(s).width; if (X + W > x + w) break; H.T(c, s, X, y + 65, 12.5, d > 0 ? UPC : DNC, 'left', 900); X += W + 9; } } else H.fit(c, '沒有裝備寶箱武器時，威力是 100', x + 82, y + 65, 12.5, LG, 'left', 800, w - 82);
    y += HD; const AT = [['攻擊力 +' + p1(RANKS[o.r].atk * 100) + '%', -1], ...o.a.map(q => [CHEST.atext(o, q), q[1]])], cw = (w - 8) / 2; c.fillStyle = '#fbf8ff'; rr(c, x - 4, y, w + 8, AT.length > 2 ? 50 : 26, 10); c.fill(); AT.forEach((q, i) => { const X = x + 6 + (i % 2) * (cw + 8), Y = y + 13 + (i >> 1) * 24; H.fit(c, q[0], X, Y, 14, INK, 'left', 900, cw - 52); if (q[1] < 0) H.T(c, '基本', X + cw - 10, Y, 11.5, LG, 'right', 800); else for (let n = 0; n < 5; n++) { c.fillStyle = n < Math.ceil((q[1] + 1) / 2) ? (q[1] === 9 ? '#ffa91f' : TEAL) : '#e0d6f3'; rr(c, X + cw - 44 + n * 7, Y - 5, 5, 10, 2); c.fill(); } }); y += AT.length > 2 ? 56 : 32;
    if (o.r === 4) { const U = UNIQ[WEAPONS[o.w].id]; c.fillStyle = '#ffe9b0'; rr(c, x, y, w, 34, 10); c.fill(); c.strokeStyle = '#ffa91f'; c.lineWidth = 2; c.stroke(); spark(c, x + 16, y + 17, 11, '#ffa91f'); H.T(c, U.n, x + 32, y + 11, 13.5, '#8a5a00', 'left', 900); H.T(c, '專屬，不會被洗掉', x + w - 8, y + 11, 11.5, '#a87a2a', 'right', 800); H.fit(c, U.t, x + 32, y + 25, 12, '#6b4a10', 'left', 800, w - 40); y += 38; }
    H.T(c, '潛能', x + 2, y + 10, 14, INK, 'left', 900); gdot(H, c, o.g, x + 44, y + 10, 7.5); H.T(c, PGR[o.g].name, x + 55, y + 10.5, 13.5, css(PGR[o.g].col), 'left', 900); y += 22; for (const q of o.p) { pline(H, c, o, q, x, y, w, 40); y += 43; } if (o.p.length > 1) { setLine(H, c, o, o.p, x, y, w); y += 30; } return y - y0;
  };
  /* ---------- 外框 ---------- */
  const X_ = (H, c, x, y, fn) => { c.save(); c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x + 8, y + 8); c.moveTo(x + 8, y - 8); c.lineTo(x - 8, y + 8); c.stroke(); c.restore(); H.hit(x - 24, y - 24, 48, 48, fn, { id: 'chx' }); };
  /* 武器只有三步：抽、升級、洗屬性。每一格寫著它吃什麼、你有多少 */
  const swapPg = (H, k) => { const u = cu(H), S = H.sim; u.sc = 0; u.res = null; if (k === 'up') { CHEST.hide(H); H.openWep(); return; } if (k === 'cube' && !(u.sel && CHEST.of(S).L.includes(u.sel))) u.sel = CHEST.onOf(S, WEAPONS.findIndex(q => q.id === S.wep().id)) || CHEST.of(S).L[0] || null; if (H.modal) H.modal.pg = k; H.act('tap'); };
  const tabs = (H, c, x0, y0, pw, pg) => { const S = H.sim, raw = CHEST.of(S).raw, L = [['chest', '抽', 'food', raw.f], ['up', '升級', 'dust', raw.d], ['cube', '洗屬性', 'dust', raw.d]], co = CHEST.cubeOpen(S), tw = Math.min(126, (pw - 66) / 3); L.forEach(([k, n, ic, v], i) => { const on = k === pg, x = x0 + 12 + i * tw, W = tw - 6, lk = k === 'cube' && !co; if (lk) c.save(), c.globalAlpha *= .75; c.fillStyle = on ? INK : '#efe8fa'; rr(c, x, y0 + 10, W, 46, 14); c.fill(); c.fillStyle = on ? SUN : '#cfc3ea'; c.beginPath(); c.arc(x + 15, y0 + 24, 9, 0, 7); c.fill(); H.T(c, i + 1, x + 15, y0 + 24.5, 12.5, INK, 'center', 900); H.fit(c, n, x + 28, y0 + 24.5, 15.5, on ? '#fff' : INK, 'left', 900, W - 32); H.I(c, lk ? 'food' : ic, x + 17, y0 + 44, 19); H.fit(c, lk ? '餵滿 60 條' : fmt(v), x + 29, y0 + 44.5, 13.5, on ? '#ffe3a3' : GR, 'left', 900, W - 34); if (lk) c.restore(); H.hit(x, y0 + 6, W, 52, () => { if (lk) { H.toast('餵滿 60 條，就能洗屬性，還差 ' + Math.max(1, 60 - raw.n) + ' 條', 'food'); H.act('no'); } else if (!on) swapPg(H, k); }, { id: 'cht' + k }); }); X_(H, c, x0 + pw - 28, y0 + 33, () => CHEST.hide(H)); };
  /* 小頁的標題：回去、名稱、關閉 */
  const back = (H, c, x0, y0, pw, t, to = 'chest') => { H.btn(c, x0 + 14, y0 + 13, 74, 36, '‹ 回去', true, () => { if (H.modal) H.modal.pg = to; cu(H).sc = 0; H.act('tap'); }, { size: 15, id: 'lb', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); H.T(c, t, x0 + 102, y0 + 32, 19, INK, 'left', 900); X_(H, c, x0 + pw - 28, y0 + 33, () => CHEST.hide(H)); };
  const sheet = (H, c, w, h, W, Hh, side) => { const wide = w >= 760, pw = wide ? W : Math.min(w, 460), ph = Math.min(Hh + (wide ? 0 : H.safe.b), h - H.safe.t - (wide ? 24 : 8)), x0 = wide && side ? w - pw - Math.max(20, w * .05) : (w - pw) / 2, y0 = wide ? (h - ph) / 2 : h - ph; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x0 - (wide ? 0 : 1), y0, pw + (wide ? 0 : 2), ph + (wide ? 0 : 40), 26); c.fill(); c.stroke(); H.hit(x0, y0, pw, ph, null); return [x0, y0, pw, ph]; };
  /* 可以捲的區塊 */
  const scroll = (H, c, x, y, w, h, body) => { const u = cu(H), keep = H.hits.length; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const end = body(y - u.sc); c.restore(); H.cuEnd = end + u.sc - y; H.cuMax = Math.max(0, end + u.sc - y - h + 6); u.sc = Math.min(u.sc, H.cuMax); for (let i = keep; i < H.hits.length; i++) { const q = H.hits[i], a = Math.max(q.y, y), b = Math.min(q.y + q.h, y + h); q.y = a; q.h = b - a; } if (H.cuMax > 4) { const bh = h * h / (h + H.cuMax); c.fillStyle = '#cfc6e8'; rr(c, x + w - 5, y + (h - bh) * u.sc / H.cuMax, 4, bh, 2); c.fill(); } };
  /* ---------- 第一步：抽。點一下餵一條，按住一直餵，也可以開自動 ---------- */
  const pwAll = S => WEAPONS.map((W, i) => { const e = CHEST.onOf(S, i); return e ? CHEST.score(S, e) : 100; });
  const pw0 = S => { const e = CHEST.onOf(S, WEAPONS.findIndex(q => q.id === S.wep().id)); return e ? CHEST.score(S, e) : 100; };
  const newRun = S => ({ c: 0, n: 0, d: 0, sw: 0, best: null, p0: pw0(S), P: pwAll(S), l0: CHEST.lv(S), t: 0 });
  const feedGo = H => {
    const S = H.sim, u = cu(H), f = CHEST.of(S).raw.f; if (u.F || u.A || u.up || u.sum || u.wait > 0) return; if (f < 1) { if (H.t - (u.no || -9) > .8) { u.no = H.t; H.act('no'); H.hold = null; if (H.modal) H.modal.pg = 'src'; u.sc = 0; } return; }
    const R0 = u.run || (u.run = newRun(S)), hot = Math.min(1, R0.c / 34), n = f >= 300 ? 3 : f >= 150 ? 2 : 1; u.F = { t: 0, T: Math.max(.5, 1.35 * Math.pow(.962, R0.c)), hot, n }; R0.c++; H.view.chF = u.F; H.act({ e: 'chestFeed', c: R0.c });
  };
  const reveal = (H, o, q, quick) => { const u = cu(H), ot = CHEST.TOPEN(o.r); u.A = { t: quick ? ot - .05 : o.r > 2 ? Math.max(0, ot - 1) : ot - .2, L: [o], best: o.r, one: o, n: 1, q, boom: false }; H.view.chA = u.A; u.sel = o; u.sc = 0; };
  /* 每一張畫面推進：咬一口、吐出來、加速、停下來、最後的總結 */
  const feedStep = (H, dt) => {
    const S = H.sim, u = cu(H), raw = CHEST.of(S).raw, F = u.F, R0 = u.run || (F ? u.run = newRun(S) : null), V = H.view; if (u.wait > 0) u.wait -= dt; for (const q of u.log) q.t += dt;
    if (!F) { if (u.A || u.up || u.sum || H.modal.pg !== 'chest') return; if (S.chN && S.chN.length) { const L = CHEST.of(S).L; let o; while (S.chN.length && !o) { o = S.chN.shift(); if (!L.includes(o) || o.on) o = null; } if (o) { u.run = R0 || newRun(S); reveal(H, o, null, 1); return; } } if (raw.a && raw.f > 0) feedGo(H); return; }
    const p0 = F.t / F.T; F.t += dt; const p = F.t / F.T; if (p0 < .34 && p >= .34) H.act({ e: 'chestBite', c: R0.c }); if (p0 < .72 && p >= .72) {
      let top = null; for (let i = 0; i < F.n; i++) { const q = CHEST.feed(S); if (!q) break; if (q.full) { raw.a = 0; H.hold = null; H.toast('背包滿了，先整理一下', 'bag'); break; } R0.n++; R0.d += q.d; if (q.act === 'swap') R0.sw++; if (!R0.best || q.o.r > R0.best.r || q.o.r === R0.best.r && CHEST.score(S, q.o) > CHEST.score(S, R0.best)) R0.best = q.o; q.t = 0; u.log.unshift(q); if (u.log.length > 8) u.log.length = 8; if (!top || q.o.r > top.o.r) top = q; if (q.act === 'stop') { F.stop = q; break; } }
      if (top) { H.act({ e: 'chestSpit', r: top.o.r, c: R0.c }); CHEST.spit(V, top.o.r, F.hot); } }
    if (p < 1) return; u.F = null; V.chF = null; if (F.stop) { H.hold = null; reveal(H, F.stop.o, F.stop); return; } if (S.chUp) { u.up = { t: 0, l: S.chUp }; S.chUp = 0; H.hold = null; H.act({ e: 'chestOpen', r: 2 }); return; } if (raw.f < 1) endRun(H);
  };
  /* 吃完了：停在開心的地方 */
  const endRun = H => { const u = cu(H), S = H.sim, R0 = u.run; H.hold = null; if (!R0 || R0.n < 5) { u.run = null; return; } u.sum = { ...R0, p1: pw0(S), t: 0, l1: CHEST.lv(S), G: pwAll(S).map((v, i) => [i, v - (R0.P[i] || 100)]).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]) }; u.run = null; H.act({ e: 'chestDone' }); };
  const sayAct = q => q.act === 'swap' ? '換上' : q.act === 'keep' ? '收好' : q.act === 'stop' ? '好東西' : '+' + q.d;
  const chip = (H, c, x, y, w, t, col, fn, id, ic) => { c.fillStyle = col || '#efe8fa'; rr(c, x, y, w, 32, 12); c.fill(); if (ic) H.I(c, ic, x + 17, y + 16, 22); H.fit(c, t, x + (ic ? 31 : w / 2), y + 17, 13.5, INK, ic ? 'left' : 'center', 900, w - (ic ? 38 : 12)); H.hit(x - 1, y - 5, w + 2, 42, fn, { id }); };
  const pgChest = (H, c, w, h) => {
    const S = H.sim, u = cu(H), raw = CHEST.of(S).raw, l = CHEST.lv(S), LV = LVS[l], NX = LVS[l + 1], top = CHEST.topR(l), lw = h < 520, [x0, y0, pw] = sheet(H, c, w, h, 430, lw ? 300 : 366, true), x = x0 + 14, iw = pw - 28, busy = !!(u.F || u.A); tabs(H, c, x0, y0, pw, 'chest'); let y = y0 + 66;
    H.T(c, '寶箱 ' + (l + 1) + ' 級', x, y + 9, 17, INK, 'left', 900); H.fit(c, NX ? '再餵 ' + (NX.at - raw.n) + ' 條升級' : '最高級了', x + iw, y + 10, 13.5, UPC, 'right', 900, iw - 100); c.fillStyle = '#e0d6f3'; rr(c, x, y + 21, iw, 9, 4.5); c.fill(); { const f = NX ? (raw.n - LV.at) / (NX.at - LV.at) : 1; if (f > .01) { c.fillStyle = SUN; rr(c, x, y + 21, Math.max(9, iw * f), 9, 4.5); c.fill(); } } y += 37;
    const cw = (iw - 16) / 5; RANKS.forEach((q, r) => { const X = x + r * (cw + 4), a = LV.p[r], on = a > 0; c.fillStyle = on ? RLT[r] : '#ece7f5'; rr(c, X, y, cw, 42, 11); c.fill(); if (on) { c.strokeStyle = RCSS[r]; c.lineWidth = 2; c.stroke(); } H.T(c, on ? q.name : '？', X + cw / 2, y + 13, 13.5, on ? RDK[r] : LG, 'center', 900); H.fit(c, on ? p2(a) + '%' : LVS.findIndex(v => v.p[r]) + 1 + ' 級開', X + cw / 2, y + 30, 13.5, on ? INK : LG, 'center', 900, cw - 4); }); y += 50;
    { const n = Math.max(1, LV.must - raw.m), wn = raw.w >= 0 && WEAPONS[raw.w] ? WEAPONS[raw.w].name : '不挑'; H.font(c, 13.5, 900); let s = '最多再 ' + n + ' 條一定有', W1 = c.measureText(s).width; if (W1 + 32 > iw - 142) { s = '再 ' + n + ' 條必有'; W1 = c.measureText(s).width; } H.T(c, s, x, y + 14, 13.5, INK, 'left', 900); H.T(c, RANKS[top].name, x + W1 + 3, y + 14, 13.5, RDK[top], 'left', 900); chip(H, c, x + iw - 136, y - 2, 136, '想要：' + wn + '　設定', '#efe8fa', () => { if (H.modal) H.modal.pg = 'set'; u.sc = 0; H.act('tap'); }, 'cset'); y += 38; }
    /* 剛剛吐出來的 */
    if (!lw) { const z = 42, n = Math.floor((iw + 6) / (z + 6)); if (!u.log.length) H.fit(c, raw.f ? '餵牠吃，牠會吐出武器' : '盤子空了，去打巨獸就會掉', x + iw / 2, y + 24, 14.5, GR, 'center', 800, iw); u.log.slice(0, n).forEach((q, i) => { const k = clamp(q.t / .16, 0, 1), sh = i ? 0 : (1 - k) * -16, z2 = z * (i ? 1 : .6 + .4 * k + Math.sin(k * 3.14) * .3), X = x + i * (z + 6) + sh; c.save(); if (q.act === 'scrap') c.globalAlpha *= .75; cell(H, c, { ...q.o, on: 0, nu: 0 }, X + z / 2 - z2 / 2, y + z / 2 - z2 / 2, z2); c.restore(); const t = sayAct(q); H.fit(c, t, X + z / 2, y + z + 8, 11.5, q.act === 'swap' || q.act === 'stop' ? UPC : GR, 'center', 900, z + 4); if (q.act === 'scrap') H.I(c, 'dust', X + z - 7, y + z - 6, 17); }); y += 60; }
    /* 餵和自動 */
    const aw = 104, fw = iw - aw - 10, can = raw.f > 0 && !raw.a, pr = H.press === 'cfeed' && can ? 3 : 0, C1 = u.run ? Math.min(1, u.run.c / 34) : 0; c.fillStyle = can ? '#d9702a' : '#b9b3cc'; rr(c, x, y + 5, fw, 60, 19); c.fill(); c.fillStyle = can ? `rgb(255,${Math.round(154 - C1 * 40)},${Math.round(61 - C1 * 10)})` : raw.a && raw.f ? '#ffd9b0' : '#d3cee0'; rr(c, x, y + pr, fw, 60, 19); c.fill(); const tc = can ? '#fff' : '#7c759c'; H.I(c, 'food', x + 36, y + 30 + pr, 46); H.fit(c, raw.a && raw.f ? '自動餵食中' : raw.f ? '餵一條' : '沒有鯛魚燒了', x + 66, y + 21 + pr, 20, tc, 'left', 900, fw - 76, can ? ['#a04a12', 4] : undefined); H.fit(c, raw.a && raw.f ? '還有 ' + fmt(raw.f) + ' 條' : raw.f ? '還有 ' + fmt(raw.f) + ' 條，按住一直餵' : '大約再打 ' + Math.max(1, CHEST.wait(S)) + ' 分鐘夠一輪', x + 66, y + 43 + pr, 13, tc, 'left', 900, fw - 76, can ? ['#a04a12', 3] : undefined); H.hit(x, y - 3, fw, 70, () => { if (raw.a) { if (raw.f < 1) feedGo(H); return; } feedGo(H); }, { id: 'cfeed', hold: true });
    { const X = x + fw + 10, on = !!raw.a; c.fillStyle = on ? '#15877a' : '#cfc3ea'; rr(c, X, y + 5, aw, 60, 19); c.fill(); c.fillStyle = on ? TEAL : '#ece4fa'; rr(c, X, y, aw, 60, 19); c.fill(); H.T(c, on ? '停下來' : '自動', X + aw / 2, y + 21, 18, on ? '#fff' : INK, 'center', 900); H.fit(c, on ? '好東西會停' : '餵到吃完', X + aw / 2, y + 43, 12.5, on ? '#fff' : GR, 'center', 800, aw - 10); H.hit(X, y - 3, aw, 70, () => { raw.a = raw.a ? 0 : 1; H.hold = null; H.act('tap'); }, { id: 'cauto' }); } y += 74;
    const b2 = (iw - 8) / 2; chip(H, c, x, y, b2, '背包 ' + CHEST.of(S).L.length + '/' + CHEST.bag, CHEST.of(S).L.some(o => o.nu) ? '#fff1c2' : '#efe8fa', () => { if (H.modal) H.modal.pg = 'bag'; u.sc = 0; H.act('tap'); }, 'chtbag', 'bag'); chip(H, c, x + b2 + 8, y, b2, '哪裡有鯛魚燒', '#efe8fa', () => { if (H.modal) H.modal.pg = 'src'; u.sc = 0; H.act('tap'); }, 'csrc', 'food'); void busy;
    if (u.run && u.run.c > 5 && !u.A) { const k = Math.min(1, u.run.c / 34); H.T(c, '連吃 ' + u.run.n, w >= 760 ? w * .32 : w / 2, H.safe.t + 46, 24 + k * 14 + (u.F && u.F.t < .1 ? 4 : 0), k > .8 ? '#ff9a5c' : k > .4 ? SUN : '#fff', 'center', 900, [INK, 7]); }
  };
  /* 吃完的總結：最好的一把、變強多少、下一輪要多久、去哪裡拿 */
  const go = (H, at, txt) => { const S = H.sim; CHEST.hide(H); if (typeof QST !== 'undefined') QST.lead(S, H, at, txt); else S.guide = { at, txt, t: S.time + 60 }; };
  const beastAt = () => [MAP.beast[0], MAP.beast[1] + 5.5], wildAt = S => typeof WILD !== 'undefined' && WILD.open(S) ? WILD.place() : null, pondAt = S => S.s.pads.pond ? [MAP.pond[0], MAP.pond[1] + 1.9] : null;
  const pgSum = (H, c, w, h) => {
    const u = cu(H), q = u.sum, S = H.sim, raw = CHEST.of(S).raw, W = Math.min(w - 28, 372), Hh = q.w ? 300 : 396, x = (w - W) / 2, y = Math.max(H.safe.t + 8, (h - Hh) / 2), k = clamp(q.t * 4, 0, 1), bye = () => { u.sum = null; H.act('close'); }; q.t += .016; c.fillStyle = 'rgba(35,30,71,.6)'; c.fillRect(0, 0, w, h); H.hits = []; H.hit(0, 0, w, h, bye); c.save(); c.translate(w / 2, h / 2); c.scale(1 + Math.sin(k * 3.14) * .07, 1 + Math.sin(k * 3.14) * .07); c.translate(-w / 2, -h / 2); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, W, Hh, 26); c.fill(); c.stroke(); H.hit(x, y, W, Hh, null);
    H.T(c, q.w ? '洗得真過癮！' : '寶箱吃飽了，好滿足！', w / 2, y + 32, 22, INK, 'center', 900); let yy = y + 58; const o = q.best;
    if (o) { for (let i = 0; i < 10; i++) { const a = i * .628 + H.t * .5; c.fillStyle = 'rgba(255,194,51,.25)'; c.beginPath(); c.moveTo(x + 56, yy + 38); c.arc(x + 56, yy + 38, 48, a, a + .3); c.fill(); } cell(H, c, { ...o, nu: 0, on: 0 }, x + 22, yy + 4, 68); H.fit(c, q.w ? '這一輪洗的' : '這一輪最好的', x + 106, yy + 14, 13, GR, 'left', 800, W - 120); H.fit(c, RANKS[o.r].name + ' ' + nameOf(o), x + 106, yy + 36, 21, RDK[o.r], 'left', 900, W - 120); H.fit(c, '威力 ' + CHEST.score(S, o) + (q.w && q.g > q.g0 ? '，潛能升到' + PGR[q.g].name : ''), x + 106, yy + 60, 14.5, INK, 'left', 900, W - 120); } yy += 86;
    if (q.w) { const T = [['洗了', q.n + ' 次'], ['威力', q.p1 > q.p0 ? q.p0 + ' → ' + q.p1 : '留著原本的 ' + q.p1]], tw = (W - 30) / 2; T.forEach(([a, b], i) => { const X = x + 12 + i * (tw + 6); c.fillStyle = '#f4effd'; rr(c, X, yy, tw, 50, 12); c.fill(); H.fit(c, a, X + tw / 2, yy + 15, 12.5, GR, 'center', 800, tw - 6); H.fit(c, b, X + tw / 2, yy + 35, 17, /→/.test(b) ? UPC : INK, 'center', 900, tw - 6); }); yy += 62; }
    else { const G = q.G || [], n = Math.min(4, G.length); c.fillStyle = G.length ? '#e2f7ee' : '#fff1c2'; rr(c, x + 12, yy, W - 24, 78, 14); c.fill(); if (G.length) { H.fit(c, '這一輪變強了 ' + G.length + ' 把', w / 2, yy + 15, 14.5, UPC, 'center', 900, W - 40); const cw = Math.min(82, (W - 36) / n), X0 = w / 2 - cw * n / 2; G.slice(0, n).forEach(([i, d], k2) => { const X = X0 + k2 * cw, pp = clamp(q.t * 5 - 1 - k2 * .5, 0, 1), z = 34 * (pp + Math.sin(pp * 3.14) * .3); if (z > 1) H.I(c, 'w:' + WEAPONS[i].id, X + cw / 2 - 16, yy + 48, z); H.fit(c, '+' + d, X + cw / 2 + 18, yy + 48, 18, UPC, 'center', 900, cw / 2 - 2); }); } else { const l = CHEST.lv(S), N = LVS[l + 1], L = LVS[l]; H.fit(c, N ? '寶箱再餵 ' + (N.at - raw.n) + ' 條就升級' : '寶箱已經是最高級', w / 2, yy + 24, 16, INK, 'center', 900, W - 40); H.fit(c, '最多再 ' + Math.max(1, L.must - raw.m) + ' 條，一定有' + RANKS[CHEST.topR(l)].name, w / 2, yy + 53, 14.5, RDK[CHEST.topR(l)], 'center', 900, W - 40); } yy += 86; H.fit(c, '吃了 ' + q.n + ' 條' + (q.d ? '，拆出 ' + fmt(q.d) + ' 碎晶' : '') + (q.l1 > q.l0 ? '，寶箱升到 ' + (q.l1 + 1) + ' 級' : ''), w / 2, yy + 5, 13.5, GR, 'center', 900, W - 24); yy += 20; }
    const m = CHEST.wait(S); H.fit(c, q.w ? '碎晶用完了。餵寶箱、打獸王都會再有' : m ? '再打大約 ' + m + ' 分鐘，又夠吃一輪' : '還有 ' + raw.f + ' 條，隨時可以再餵', w / 2, yy + 8, 14.5, INK, 'center', 900, W - 24); yy += 24;
    const B = []; if (q.w && raw.f > 0) B.push(['去抽武器', () => { u.sum = null; if (H.modal) H.modal.pg = 'chest'; H.act('tap'); }]); else if (!q.w && CHEST.cubeOpen(S) && raw.d >= CUBES[0].d * 3) B.push(['洗屬性，可以洗 ' + Math.floor(raw.d / CUBES[0].d) + ' 次', () => { u.sum = null; swapPg(H, 'cube'); }]); B.push(['去打獸王', () => { u.sum = null; go(H, beastAt(), '去打巨獸'); }]); const wa = wildAt(S), pa = pondAt(S); if (wa) B.push(['去野外', () => { u.sum = null; go(H, wa, '去野外'); }]); else if (pa) B.push(['去釣魚', () => { u.sum = null; go(H, pa, '去釣魚'); }]);
    if (B[0][0].length > 6) { H.btn(c, x + 14, yy, W - 28, 44, B[0][0], true, B[0][1], { size: 17, id: 'sum0', col: SUN, sh: '#d99a00', tc: INK }); B.shift(); yy += 54; } const bw = (W - 28 - (B.length - 1) * 8) / B.length; B.forEach((b, i) => H.btn(c, x + 14 + i * (bw + 8), yy, bw, 44, b[0], true, b[1], { size: 16.5, id: 'sumb' + i })); c.restore();
  };
  /* 設定：想要哪一種、什麼要停下來給你看 */
  const pgSet = (H, c, w, h) => {
    const S = H.sim, u = cu(H), raw = CHEST.of(S).raw, wide = w >= 760, own = S.weps(), nc = 7, [x0, y0, pw, ph] = sheet(H, c, w, h, 430, 520, true), x = x0 + 14, iw = pw - 28; back(H, c, x0, y0, pw, '抽的設定'); const y1 = y0 + 60, bot = y0 + ph - (wide ? 8 : H.safe.b + 4);
    scroll(H, c, x0 + 2, y1, pw - 4, bot - y1, y => { const seg = (t, d, L, v, set, id) => { H.T(c, t, x + 2, y + 10, 15.5, INK, 'left', 900); y += 24; const W = (iw - (L.length - 1) * 6) / L.length; L.forEach(([n, k], i) => { const on = v === k; H.btn(c, x + i * (W + 6), y, W, 36, n, true, () => { set(k); H.act('tap'); }, { size: 13.5, id: id + i, col: on ? INK : '#ece4fa', sh: on ? '#1d1842' : '#cfc3ea', tc: on ? '#fff' : INK }); }); y += 44; H.fit(c, d, x + 2, y + 5, 12.5, GR, 'left', 800, iw - 4); y += 22; };
      seg('遇到這些就停下來', '帶在身上的三把，抽到更強的也一定會停', [['稀有以上', 1], ['罕見以上', 2], ['深淵以上', 3], ['只有傳說', 4]], raw.s, k => { raw.s = k; }, 'ss'); seg('留在背包，不要拆', '其他比身上弱的，直接拆成碎晶', [['稀有以上', 1], ['罕見以上', 2], ['深淵以上', 3], ['只有傳說', 4]], raw.k, k => { raw.k = k; }, 'sk'); seg('沒帶在身上的武器，抽到更強的', '等級跟著武器走，換上去不用重練', [['自動換上', 1], ['停下來問我', 0]], raw.sw, k => { raw.sw = k; }, 'sw');
      H.T(c, '想要哪一種', x + 2, y + 10, 15.5, INK, 'left', 900); H.fit(c, raw.w >= 0 ? '選的占四成，其他平分' : '每一種機率一樣', x + iw, y + 11, 12.5, GR, 'right', 800, iw - 100); y += 24; const z = (iw - (nc - 1) * 6) / nc; [-1, ...WEAPONS.map((q, i) => i).filter(i => own.some(q => q.id === WEAPONS[i].id))].forEach((i, j) => { const X = x + j % nc * (z + 6), Y = y + Math.floor(j / nc) * (z + 6), on = raw.w === i; c.fillStyle = on ? '#fff1c2' : '#fff'; rr(c, X, Y, z, z, 11); c.fill(); if (on) { c.strokeStyle = SUN; c.lineWidth = 3; c.stroke(); } if (i < 0) H.T(c, '不挑', X + z / 2, Y + z / 2 + .5, 14, INK, 'center', 900); else H.I(c, 'w:' + WEAPONS[i].id, X + z / 2, Y + z / 2, z * .84); H.hit(X - 2, Y - 2, z + 5, z + 5, () => { raw.w = i; H.act('tap'); }, { id: 'cw' + i }); }); return y + Math.ceil((own.length + 1) / nc) * (z + 6) + 6; });
  };
  /* 哪裡有鯛魚燒和碎晶 */
  const pgSrc = (H, c, w, h) => {
    const S = H.sim, u = cu(H), raw = CHEST.of(S).raw, wide = w >= 760, F = CHEST.FOOD, [x0, y0, pw, ph] = sheet(H, c, w, h, 430, 600, true), x = x0 + 12, iw = pw - 24; back(H, c, x0, y0, pw, '哪裡有'); const y1 = y0 + 60, bot = y0 + ph - (wide ? 8 : H.safe.b + 4), at = beastAt(), wa = wildAt(S), pa = pondAt(S);
    const L = [['crown', '打倒獸王', F.boss, '每第五隻就是獸王', () => go(H, at, '去打巨獸')], ['steak', '打倒巨獸', F.beast, '每一隻都有', () => go(H, at, '去打巨獸')], ...(wa ? [['wild', '野外', null, '清一群 1 條，第五群 3 條；毛球換碎晶', () => go(H, wa, '去野外')]] : []), ...(pa ? [['fish4', '釣魚', null, '稀有以上的魚，1 到 12 條', () => go(H, pa, '去釣魚')]] : []), ...(S.s.pads.stall ? [['star', '任務和升階', null, '做完一個 1 條，升階 2 條', () => { H.modal = null; CHEST.hide(H); H.modal = { k: 'quest' }; }]] : []), ['tree', '樹王、懸賞、寶藏、流星', null, '每次 2 到 4 條', null], ['chest' + lvT(CHEST.lv(S)), '拆掉不要的武器', null, '普通 1、稀有 3、罕見 9、深淵 30、傳說 90 碎晶', null], ['tent', '放著玩', null, '最多攢 ' + CHEST.idle + ' 條，回來動一動再重新算', null]];
    scroll(H, c, x0 + 2, y1, pw - 4, bot - y1, y => { const m = CHEST.wait(S); c.fillStyle = '#fff1c2'; rr(c, x, y, iw, 54, 15); c.fill(); H.I(c, 'food', x + 28, y + 27, 40); H.T(c, fmt(raw.f) + ' 條', x + 54, y + 18, 17, INK, 'left', 900); H.fit(c, m && raw.y < 4 ? '剛剛掉了一大堆，現在會慢慢掉，邊玩邊等就有' : m ? '再打大約 ' + m + ' 分鐘，夠餵一輪（' + CHEST.ROUND + ' 條）' : '夠餵一輪了，也可以多攢一點', x + 54, y + 39, 13, GR, 'left', 800, iw - 64); y += 62; for (const [ic, t, q, d, fn] of L) { c.fillStyle = '#fff'; rr(c, x, y, iw, 54, 15); c.fill(); H.I(c, ic, x + 26, y + 27, 34); H.fit(c, t, x + 50, y + 18, 15.5, INK, 'left', 900, iw - 60 - (fn ? 86 : 0) - (q ? 84 : 0)); if (q) { H.font(c, 15.5, 900); const X = x + 58 + c.measureText(t).width; H.I(c, 'food', X + 10, y + 18, 20); H.T(c, q[0], X + 22, y + 18.5, 14, '#a5561b', 'left', 900); H.I(c, 'dust', X + 46, y + 18, 19); H.T(c, q[1], X + 57, y + 18.5, 14, UPC, 'left', 900); } H.fit(c, d, x + 50, y + 38, 12.5, GR, 'left', 800, iw - 58 - (fn ? 86 : 0)); if (fn) H.btn(c, x + iw - 82, y + 9, 74, 34, '帶我去', true, fn, { size: 14.5, id: 'go' + t }); y += 60; } return y + 2; });
    void u;
  };
  /* 開箱中、開完的畫面 */
  const pgOpen = (H, c, w, h) => {
    const S = H.sim, u = cu(H), A = u.A; if (!u.sel) u.sel = A.one || A.L[0]; const ot = CHEST.TOPEN(A.best), v = A.t - ot, r = A.best, wide = w >= 760; { const g = c.createRadialGradient(w * (wide ? .32 : .5), h * .34, Math.min(w, h) * .2, w * (wide ? .32 : .5), h * .34, Math.max(w, h) * .75), k = v < 0 ? clamp(A.t * 3, 0, 1) * (r > 2 && v > -.4 ? .85 : .55) : .5; g.addColorStop(0, 'rgba(20,14,48,0)'); g.addColorStop(1, 'rgba(20,14,48,' + k + ')'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    H.hit(0, 0, w, h, () => { if (v < 0) A.t = ot; else if (v < 1.6) A.t = ot + 1.6; }, { id: 'skip' }); if (v < 0) { H.T(c, '點一下跳過', w / 2, h - H.safe.b - 34, 15, '#fff', 'center', 900, [INK, 4]); return; }
    if (v < .22) { c.globalAlpha = (1 - v / .22) * (.35 + r * .13); c.fillStyle = css(RANKS[r].hi); c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    const cx = wide ? w * .32 : w / 2, e = clamp((v - .1) / .3, 0, 1), pop = e < 1 ? 1 + Math.sin(e * 3.14) * .5 : 1, H1 = v < .65 ? 0 : clamp((v - .65) / .25, 0, 1), eH = 96 + detailH(u.sel), sy0 = wide ? h * .8 : lerp(h * .76, Math.max(H.safe.t + 90, h - Math.min(eH + H.safe.b, h - H.safe.t - 8)), H1), ty = sy0 - (A.n === 1 ? 74 : 38); if (e > 0) { c.save(); c.globalAlpha = e; H.T(c, RANKS[r].name, cx, ty, (36 + r * 4) * pop, r === 0 ? '#fff' : css(RANKS[r].hi), 'center', 900, [r > 2 ? RDK[r] : INK, 9]); if (A.n === 1) H.T(c, nameOf(A.one), cx, ty + 38, 23, '#fff', 'center', 900, [INK, 6]); c.restore(); }
    if (v < .65) return; const k = clamp((v - .65) / .25, 0, 1), eq = CHEST.onOf(S, u.sel.w), sel = u.sel, inBag = CHEST.of(S).L.includes(sel), dh = detailH(sel), H0 = 16 + dh + 8 + 58 + 14; c.save(); c.translate(0, (1 - k) * 60); c.globalAlpha = k; const [x0, y0, pw, ph] = sheet(H, c, w, h, 430, H0, true), x = x0 + 16, iw = pw - 32; let y = y0 + 16;
    const bot = y0 + ph - (wide ? 0 : H.safe.b) - 72; scroll(H, c, x - 6, y, iw + 12, bot - y, yy => yy + detail(H, c, sel, x, yy, iw, eq)); y = bot + 6; const b3 = (iw - 16) / 3, on = inBag && !sel.on, end = () => { H.view.chA = null; u.A = null; u.wait = .25; if (S.chUp) { u.up = { t: 0, l: S.chUp }; S.chUp = 0; } else if (CHEST.of(S).raw.f < 1 && !(S.chN && S.chN.length)) endRun(H); }, up = eq && eq !== sel ? CHEST.score(S, sel) > CHEST.score(S, eq) : !eq, sure = u.armS === sel && H.arm > 0;
    H.btn(c, x, y, b3 * 1.25, 50, sel.on ? '繼續' : '換上', true, () => { if (on) { const d = CHEST.wear(S, sel); if (u.run) { u.run.d += d; u.run.sw++; } H.act('chestOn'); } else H.act('tap'); end(); }, { size: 18, id: 'ceq', ...(up || sel.on ? {} : { col: '#cfeee6', sh: '#a9dccb', tc: INK }) }); H.btn(c, x + b3 * 1.25 + 8, y, b3 * .85, 50, '收進背包', true, () => { sel.nu = 1; H.act('tap'); end(); }, { size: 15, id: 'cok', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); { const can2 = on && !sel.lock; H.btn(c, x + b3 * 2.1 + 16, y, b3 * .9, 50, sure ? '確定？' : '拆掉 +' + RANKS[sel.r].dust, can2, () => { if (!can2) { H.act('no'); return; } if ((sel.r > 2 || up) && !sure) { u.armS = sel; H.arm = 3; H.act('tap'); return; } H.arm = 0; const d = CHEST.scrap(S, [sel]); if (u.run) u.run.d += d; H.act('chestCrush'); end(); }, { size: 15, id: 'csc', col: sure ? CORAL : can2 ? '#ffe1d9' : undefined, sh: sure ? '#c9402f' : can2 ? '#efb9aa' : undefined, tc: sure ? '#fff' : can2 ? '#a5281b' : undefined }); } c.restore();
  };
  /* 寶箱升級的小慶祝 */
  const pgUp = (H, c, w, h) => { const u = cu(H), q = u.up, S = H.sim, l = q.l, LV = LVS[l], o = LVS[l - 1], nr = CHEST.topR(l) > CHEST.topR(l - 1), W = Math.min(w - 36, 350), Hh = 300, x = (w - W) / 2, y = (h - Hh) / 2, k = clamp(q.t * 4, 0, 1), z = 1 + Math.sin(k * 3.14) * .08; c.fillStyle = 'rgba(35,30,71,.62)'; c.fillRect(0, 0, w, h); const bye = () => { u.up = null; H.act('close'); }; H.hit(0, 0, w, h, bye); c.save(); c.translate(w / 2, h / 2); c.scale(z, z); c.translate(-w / 2, -h / 2); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, W, Hh, 26); c.fill(); c.stroke(); for (let i = 0; i < 12; i++) { const a = i * .5236 + H.t * .5; c.fillStyle = 'rgba(255,194,51,.28)'; c.beginPath(); c.moveTo(w / 2, y + 92); c.arc(w / 2, y + 92, 74, a, a + .26); c.fill(); } H.I(c, 'chest' + lvT(l), w / 2, y + 92, 104); H.T(c, '寶箱升到 ' + (l + 1) + ' 級！', w / 2, y + 30, 25, INK, 'center', 900); if (nr) { const r = CHEST.topR(l); H.T(c, '解鎖「' + RANKS[r].name + '」武器', w / 2, y + 168, 21, RDK[r], 'center', 900); } else H.T(c, '高階武器更容易開到', w / 2, y + 168, 18, INK, 'center', 900); { let X = x + 22; const L = RANKS.map((v, r) => [r, o.p[r], LV.p[r]]).filter(v => v[2] > v[1]); H.font(c, 14, 900); const T = L.map(v => RANKS[v[0]].name + ' ' + p2(v[1]) + ' → ' + p2(v[2]) + '%'), tw = T.map(s => c.measureText(s).width), sum = tw.reduce((a, b) => a + b, 0) + (T.length - 1) * 16; X = w / 2 - sum / 2; if (sum < W - 24) T.forEach((s, i) => { H.T(c, s, X, y + 194, 14, RDK[L[i][0]], 'left', 900); X += tw[i] + 16; }); else T.forEach((s, i) => H.T(c, s, w / 2, y + 190 + i * 17, 13.5, RDK[L[i][0]], 'center', 900)); } H.btn(c, x + 40, y + Hh - 66, W - 80, 48, LV.gift ? '送你 ' + LV.gift + ' 條，繼續餵' : '繼續餵', true, () => { u.up = null; u.wait = .2; if (H.modal) H.modal.pg = 'chest'; H.act('tap'); if (CHEST.of(S).raw.f < 1) endRun(H); }, { size: 18, id: 'cupk' }); c.restore(); void S; };
  /* ---------- 第二頁：背包 ---------- */
  const pgBag = (H, c, w, h) => {
    const S = H.sim, u = cu(H), C = CHEST.of(S), raw = C.raw, wide = w >= 760, [x0, y0, pw, ph] = sheet(H, c, w, h, Math.min(w - 40, 900), wide ? 700 : 900), x = x0 + 14, iw = pw - 28; back(H, c, x0, y0, pw, '背包'); const L = C.L.filter(o => u.cat < 0 || o.w === u.cat).sort((a, b) => b.on - a.on || b.r - a.r || CHEST.score(S, b) - CHEST.score(S, a)); if (!C.L.includes(u.sel)) u.sel = null; const sel = u.sel && (u.cat < 0 || u.sel.w === u.cat) ? u.sel : L[0], y1 = y0 + 60, bot = y0 + ph - (wide ? 8 : H.safe.b + 4);
    const left = (X, W, y) => { if (!sel) { H.T(c, '這裡還沒有武器', X + W / 2, y + 40, 17, INK, 'center', 900); H.T(c, '餵寶箱吃鯛魚燒，吐出來的好武器會放進來', X + W / 2, y + 66, 14, GR, 'center', 800); return y + 92; } sel.nu = 0; const e = CHEST.onOf(S, sel.w); y += detail(H, c, sel, X, y, W, e) + 4; const bw = (W - 24) / 4; H.btn(c, X, y, bw, 42, sel.on ? '卸下' : '裝備', true, () => { CHEST.equip(S, sel); H.act(sel.on ? 'chestOn' : 'tap'); }, { size: 16, id: 'beq' }); H.btn(c, X + bw + 8, y, bw, 42, '洗屬性', CHEST.cubeOpen(S), () => { if (!CHEST.cubeOpen(S)) { H.toast('洗屬性還沒開放', 'cube0'); H.act('no'); return; } u.sel = sel; u.res = null; u.keep = []; if (H.modal) H.modal.pg = 'cube'; u.sc = 0; H.act('tap'); }, { size: 16, id: 'bcu', ...(CHEST.cubeOpen(S) ? { col: SUN, sh: '#d99a00', tc: INK } : {}) }); H.btn(c, X + (bw + 8) * 2, y, bw, 42, sel.lock ? '解鎖' : '上鎖', true, () => { sel.lock = sel.lock ? 0 : 1; CHEST.put(S); H.act('tap'); }, { size: 16, id: 'blk', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); const can = !sel.on && !sel.lock, sure = u.armS === sel && H.arm > 0; H.btn(c, X + (bw + 8) * 3, y, bw, 42, sure ? '確定？' : '拆 +' + RANKS[sel.r].dust, can, () => { if (!can) { H.toast(sel.on ? '裝備中的不能拆，先卸下' : '上鎖的不能拆', 'bag'); H.act('no'); return; } if (sel.r >= 2 && !sure) { u.armS = sel; H.arm = 3; H.act('tap'); return; } H.arm = 0; CHEST.scrap(S, [sel]); u.sel = null; H.act('chestCrush'); }, { size: 16, id: 'bsc', col: sure ? CORAL : can ? '#ffe1d9' : undefined, sh: sure ? '#c9402f' : can ? '#efb9aa' : undefined, tc: sure ? '#fff' : can ? '#a5281b' : undefined }); return y + 54; };
    const right = (X, W, y) => {
      const z = (W - 8 * 5) / 9, WL = [-1, ...WEAPONS.map((q, i) => i).filter(i => WEAPONS.length <= 8 || u.cat === i || C.L.some(o => o.w === i))], y9 = y; WL.forEach((i, j) => { y = y9 + Math.floor(j / 9) * 43; const Q = X + (j % 9) * (z + 5), on = u.cat === i, n = i < 0 ? C.L.length : C.L.filter(o => o.w === i).length; c.fillStyle = on ? '#fff1c2' : '#fff'; rr(c, Q, y, z, 38, 10); c.fill(); if (on) { c.strokeStyle = SUN; c.lineWidth = 3; c.stroke(); } if (i < 0) H.T(c, '全部', Q + z / 2, y + 19.5, 13, INK, 'center', 900); else { c.save(); if (!n) c.globalAlpha = .3; H.I(c, 'w:' + WEAPONS[i].id, Q + z / 2, y + 19, Math.min(z, 38) * .82); c.restore(); } H.hit(Q - 2, y - 2, z + 4, 44, () => { u.cat = i; u.sel = null; H.act('tap'); }, { id: 'bf' + i }); }); y += 46;
      const nc = wide ? 7 : 7, g = 6, cz = (W - (nc - 1) * g) / nc, rows = Math.max(wide ? 5 : 3, Math.ceil((u.cat < 0 ? CHEST.bag : L.length) / nc)); for (let i = 0; i < rows * nc; i++) { const o = L[i], Q = X + (i % nc) * (cz + g), Y = y + Math.floor(i / nc) * (cz + g); if (!o) { if (u.cat < 0 && i >= CHEST.bag) continue; c.fillStyle = '#efe9f8'; rr(c, Q, Y, cz, cz, cz * .22); c.fill(); continue; } cell(H, c, o, Q, Y, cz, { sel: o === sel }); H.hit(Q - 2, Y - 2, cz + 5, cz + 5, () => { u.sel = o; u.sc = 0; H.act('tap'); }, { id: 'bi' + i }); } y += rows * (cz + g) + 4;
      const J = CHEST.junk(S), jd = J.reduce((a, o) => a + RANKS[o.r].dust, 0); H.T(c, C.L.length + '/' + CHEST.bag + ' 格', X + 2, y + 10, 14, C.L.length > CHEST.bag - 5 ? DNC : INK, 'left', 900); H.I(c, 'dust', X + 88, y + 9, 22); H.T(c, '碎晶 ' + fmt(raw.d), X + 102, y + 10, 14, INK, 'left', 900); H.T(c, '升級武器、洗屬性都用它', X + W, y + 10, 12.5, GR, 'right', 800); y += 24;
      const sj = u.armJ && H.arm > 0; H.btn(c, X, y, (W - 8) / 2, 42, sj ? '真的要拆 ' + J.length + ' 把？' : J.length ? '一鍵整理 ' + J.length + ' 把，+' + jd : '沒有要整理的', J.length > 0, () => { if (!J.length) { H.act('no'); return; } if (!sj) { u.armJ = 1; H.arm = 3; H.act('tap'); return; } u.armJ = 0; H.arm = 0; CHEST.scrap(S, J); H.act('chestCrush'); }, { size: 15, id: 'bj', col: sj ? CORAL : undefined, sh: sj ? '#c9402f' : undefined }); H.btn(c, X + (W + 8) / 2, y, (W - 8) / 2, 42, '自動拆的設定', true, () => { if (H.modal) H.modal.pg = 'set'; u.sc = 0; H.act('tap'); }, { size: 15, id: 'bau', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); y += 48; H.fit(c, '整理只拆比身上弱的、罕見以下的；上鎖和裝備中的不會動', X + 2, y + 5, 12, LG, 'left', 800, W - 4); y += 18;
      const mw = (W - 8) / 2; for (let r = 2; r < 4; r++) { const M = CHEST.loose(S, r).length, okR = r + 1 <= CHEST.topR(CHEST.lv(S)), on = okR && M >= CHEST.merge, Q = X + (r - 2) * (mw + 8), arm = u.armM === r && H.arm > 0; c.fillStyle = on ? RLT[r + 1] : '#efebf6'; rr(c, Q, y, mw, 54, 13); c.fill(); if (on) { c.strokeStyle = arm ? CORAL : RCSS[r + 1]; c.lineWidth = arm ? 3.5 : 2; c.stroke(); } H.fit(c, arm ? '確定合成？' : okR ? CHEST.merge + ' 把' + RANKS[r].name : '還沒解鎖', Q + mw / 2, y + 16, 13, on ? INK : LG, 'center', 900, mw - 8); H.fit(c, okR ? '→ ' + RANKS[r + 1].name : RANKS[r + 1].name, Q + mw / 2, y + 32, 13.5, on ? RDK[r + 1] : LG, 'center', 900, mw - 8); H.T(c, okR ? Math.min(M, 99) + '/' + CHEST.merge : '', Q + mw / 2, y + 46, 11.5, on ? UPC : LG, 'center', 800); H.hit(Q, y, mw, 56, () => { if (!on) { H.toast(okR ? '要 ' + CHEST.merge + ' 把沒上鎖、沒裝備的' + RANKS[r].name : '寶箱先開到' + RANKS[r + 1].name + '才能合成', 'bag'); H.act('no'); return; } if (r >= 1 && !arm) { u.armM = r; H.arm = 3; H.act('tap'); return; } H.arm = 0; const o = CHEST.merge5(S, r); if (o) { u.sel = o; u.cat = -1; if (H.modal) H.modal.pg = 'chest'; u.A = { t: 0, L: [o], best: o.r, one: o, n: 1, merge: 1 }; H.view.chA = u.A; H.act('chestGo'); } }, { id: 'bm' + r }); } y += 62; H.fit(c, '合成會先用掉威力最低的五把，拆掉的碎晶一定比合成前少', X + 2, y + 3, 12, LG, 'left', 800, W - 4); return y + 14;
    };
    if (wide) { const lw = Math.round(iw * .46); scroll(H, c, x0 + 4, y1, pw - 8, bot - y1, y => Math.max(left(x + 4, lw - 12, y + 4), right(x + lw + 10, iw - lw - 14, y + 4))); } else scroll(H, c, x0 + 2, y1, pw - 4, bot - y1, y => right(x, iw, left(x, iw, y + 2) + 2));
  };
  /* ---------- 第三步：洗屬性 ---------- */
  const STOP = [['升級就停', o => false], ['兩條同類', (o, p) => !!CHEST.pairOf(p)], ['湊成組合', (o, p) => !!CHEST.setOf(o, p)], ['有想要的', (o, p, u) => p.some(q => q[0] === u.want)]];
  const washEnd = H => { const u = cu(H), S = H.sim, W = u.wr; H.hold = null; if (!W || W.n < 5) { u.wr = null; return false; } u.sum = { w: 1, n: W.n, best: W.o, g0: W.g0, g: W.o.g, p0: W.p0, p1: CHEST.score(S, W.o), t: 0 }; u.wr = null; H.act({ e: 'chestDone' }); return true; };
  const spin = (H) => {
    const S = H.sim, u = cu(H), o = u.sel, i = u.cube, Q = CUBES[i], keep = Q.one ? [] : u.keep.filter(k => k < o.p.length), held = H.hold && H.hold.n > 0; if (u.sum || u.halt && held) return; if (!held && H.t - (u.last || -9) > 2.5) u.wc = 0; if (H.t - (u.last || -9) < Math.max(.13, .42 * Math.pow(.94, u.wc || 0))) return; if (u.res) u.res = null; // 沒按「換新的」就是留原本那組
    if (!Q.both && good(o) && u.okd !== o.p.join('|')) { if (!(Q.one && !CHEST.setOf(o))) { u.ask = 1; H.hold = null; H.act('no'); return; } } const n = CHEST.need(i, Q.one ? [] : keep); if (CHEST.of(S).raw.d < n) { if (!washEnd(H)) { H.hold = null; u.short = H.t; H.act('no'); } return; } u.last = H.t; u.wc = (u.wc || 0) + 1;
    if (!u.wr || u.wr.o !== o) u.wr = { o, n: 0, p0: CHEST.score(S, o), g0: o.g }; const was = { o, p: o.p.map(q => q.slice()), s: CHEST.score(S, o) }, r = CHEST.roll(S, o, i, keep, u.line); if (!r) { H.act('no'); return; } u.was = !r.at && !Q.both ? was : null; u.wr.n++; u.fl = H.t; u.okd = null; if (Q.both) u.res = r; const p = r.p, gd = !r.at && good(o, p), hit = r.at ? CHEST.score(S, o, o.p, r.a) > CHEST.score(S, o) : r.up || gd || STOP[u.stop][1](o, p, u) || CHEST.score(S, o, p) > Math.max(u.wr.b || 0, u.wr.p0); if (!r.at) u.wr.b = Math.max(u.wr.b || 0, CHEST.score(S, o, p)); u.hit = hit ? H.t : 0; u.upg = r.up ? H.t : 0; if (hit) { u.halt = 1; H.hold = null; u.wc = Math.floor(u.wc * .6); } H.act({ e: r.up ? 'cubeUp' : gd ? 'cubeHit' : hit ? 'cubeOk' : 'cube', g: r.g, c: u.wc });
  };
  const pgCube = (H, c, w, h) => {
    const S = H.sim, u = cu(H), C = CHEST.of(S), raw = C.raw, wide = w >= 760, [x0, y0, pw, ph] = sheet(H, c, w, h, Math.min(w - 40, 860), u.ch || (wide ? 460 : 900)); tabs(H, c, x0, y0, pw, 'cube'); const y1 = y0 + 60, bot = y0 + ph - (wide ? 8 : H.safe.b + 4); if (!C.L.includes(u.sel)) u.sel = C.L.find(q => q.on) || C.L[0] || null; const o = u.sel; if (!H.hold && !H.dn) u.halt = 0; if (!o) { H.T(c, '先餵寶箱，拿到武器才能洗', x0 + pw / 2, y1 + 60, 17, INK, 'center', 900); return; }
    const Q = CUBES[u.cube], G = PGR[o.g], res = u.res && u.res.o === o ? u.res : null, fl = clamp(1 - (H.t - (u.fl || -9)) / .22, 0, 1), hot = H.t - (u.hit || -9) < 1.4; u.keep = u.keep.filter(k => k < o.p.length); u.line = Math.min(u.line, o.p.length - 1);
    const left = (X, W, y) => {
      cell(H, c, o, X, y + 2, 66); H.font(c, 19, 900); const nm = RANKS[o.r].name, nw = c.measureText(nm).width; H.T(c, nm, X + 78, y + 15, 19, RDK[o.r], 'left', 900); H.T(c, nameOf(o), X + 84 + nw, y + 15, 19, INK, 'left', 900); H.btn(c, X + W - 70, y, 70, 32, '換一把', true, () => { if (H.modal) H.modal.pg = 'bag'; u.sc = 0; H.act('tap'); }, { size: 14, id: 'cch', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); gdot(H, c, o.g, X + 86, y + 40, 8.5); H.T(c, '潛能等級 ' + G.name, X + 99, y + 40.5, 15, css(G.col), 'left', 900); if (G.must) { const f = clamp(o.gp / G.must, 0, 1), bw = W - 78 - 0; c.fillStyle = '#e0d6f3'; rr(c, X + 78, y + 54, bw, 9, 4.5); c.fill(); if (f > .01) { c.fillStyle = css(PGR[o.g + 1].col); rr(c, X + 78, y + 54, Math.max(9, bw * f), 9, 4.5); c.fill(); } H.fit(c, '升到' + PGR[o.g + 1].name + (CUBES[u.cube].up ? '：一次 ' + p1(CHEST.upP(o, u.cube)) + '%，再洗 ' + (G.must - o.gp) + ' 次必升' : '：這種洗法不會升'), X + 78, y + 75, 12.5, GR, 'left', 800, W - 78); } else H.T(c, '已經是最高等級', X + 78, y + 60, 13, GR, 'left', 800); y += 88;
      const LH = 48, aline = (X, Y, W, q, hi) => { c.fillStyle = hi ? '#fff8e2' : '#fff'; rr(c, X, Y, W, 44, 10); c.fill(); H.fit(c, CHEST.atext(o, q), X + 10, Y + 15, 14.5, INK, 'left', 900, W - 18); for (let n = 0; n < 10; n++) { c.fillStyle = n <= q[1] ? q[1] === 9 ? '#ffa91f' : TEAL : '#e0d6f3'; rr(c, X + 10 + n * ((W - 20) / 10), Y + 29, (W - 20) / 10 - 2, 7, 2); c.fill(); } };
      if (Q.at && !res) { H.T(c, '性能（格子越滿越好）', X + 2, y + 6, 13.5, GR, 'left', 800); y += 18; o.a.forEach((q, i) => aline(X, y + i * 50, W, q)); y += o.a.length * 50 + 4; }
      else if (Q.at) { const cw = (W - 10) / 2; [[o.a, '原本', X], [res.a, '新的', X + cw + 10]].forEach(([L, n, Z], j) => { H.T(c, n, Z + cw / 2, y + 7, 14, INK, 'center', 900); L.forEach((q, i) => aline(Z, y + 20 + i * 50, cw, q, j)); const v = CHEST.score(S, o, o.p, L), d = v - CHEST.score(S, o); H.T(c, '威力 ' + v + (j && d ? d > 0 ? ' ▲' + d : ' ▼' + -d : ''), Z + cw / 2, y + 28 + L.length * 50, 14, j && d ? d > 0 ? UPC : DNC : INK, 'center', 900); if (j && fl > 0) { c.save(); c.globalAlpha = fl * .8; c.fillStyle = '#fff'; rr(c, Z, y + 20, cw, L.length * 50 - 6, 10); c.fill(); c.restore(); } }); y += 42 + o.a.length * 50; H.btn(c, X, y, cw, 42, '留原本', true, () => { CHEST.choose(S, res, false); u.res = null; H.act('tap'); }, { size: 16, id: 'cko', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); H.btn(c, X + cw + 10, y, cw, 42, '換新的', true, () => { CHEST.choose(S, res, true); u.res = null; u.hit = H.t; H.act('cubeOk'); }, { size: 16, id: 'ckn', col: SUN, sh: '#d99a00', tc: INK }); y += 54; }
      else if (!res) { o.p.forEach((q, i) => { const lk = !Q.one && u.keep.includes(i), pick = Q.one && u.line === i, Y = y + i * (LH + 5), can = o.p.length > 1; pline(H, c, o, q, X, Y, W - (can ? 52 : 0), LH, { hot: hot && !lk || pick }); if (fl > 0 && !lk && (!Q.one || pick)) { c.save(); c.globalAlpha = fl * .8; c.fillStyle = '#fff'; rr(c, X, Y, W - (can ? 52 : 0), LH, 10); c.fill(); c.restore(); } if (!can) return; const bx = X + W - 46; c.fillStyle = lk ? INK : pick ? SUN : '#ece4fa'; rr(c, bx, Y, 46, LH, 12); c.fill(); if (Q.one) H.T(c, pick ? '洗這條' : '選', bx + 23, Y + LH / 2, 13, INK, 'center', 900); else { c.strokeStyle = lk ? SUN : LG; c.lineWidth = 3; c.beginPath(); c.arc(bx + 23, Y + 17, 6, lk ? 3.14 : 3.5, 6.28); c.stroke(); c.fillStyle = lk ? SUN : LG; rr(c, bx + 14, Y + 17, 18, 13, 3); c.fill(); H.T(c, lk ? '鎖住' : '鎖', bx + 23, Y + 39, 11.5, lk ? '#fff' : GR, 'center', 900); } H.hit(bx - 4, Y - 2, 54, LH + 4, () => { if (Q.one) u.line = i; else if (lk) u.keep = u.keep.filter(k => k !== i); else if (u.keep.length < o.p.length - 1) u.keep.push(i); else { H.toast('至少要留一條來洗', 'cube0'); H.act('no'); return; } H.act('tap'); }, { id: 'ck' + i }); }); y += o.p.length * (LH + 5); setLine(H, c, o, o.p, X, y, W); y += 34; const w0 = u.was && u.was.o === o ? u.was : null, s1 = CHEST.score(S, o), d = w0 ? s1 - w0.s : 0, bp = 1 + (fl > 0 ? Math.sin(fl * 3.14) * .16 : 0); c.fillStyle = d > 0 ? '#e2f7ee' : '#f4effd'; rr(c, X, y, W, 62, 14); c.fill(); if (d > 0 && hot) { c.strokeStyle = SUN; c.lineWidth = 3; c.stroke(); } H.T(c, '威力', X + 14, y + 23, 14, GR, 'left', 900); if (w0) { H.T(c, w0.s, X + W * .34, y + 23, 21, LG, 'center', 900); H.T(c, '→', X + W * .47, y + 23, 18, LG, 'center', 900); } H.T(c, s1, X + W * (w0 ? .61 : .5), y + 23, 27 * bp, d > 0 ? UPC : INK, 'center', 900); if (d) H.T(c, d > 0 ? '▲' + d : '▼' + -d, X + W - 14, y + 23, 18, d > 0 ? UPC : DNC, 'right', 900); H.fit(c, w0 ? '原本：' + w0.p.map(q => { const P = POTS[q[0]]; return P.n + (P.k ? ' ' + pc(P.v[q[1] - 1]) : ''); }).join('、') : '洗出來的新威力會放在這裡', X + 14, y + 48, 12.5, GR, 'left', 800, W - 28); y += 70; }
      else { const cw = (W - 10) / 2, col = (X, p, n, hi) => { const ch = 26 + p.length * 51 + 44; c.fillStyle = hi ? '#fff8e2' : '#f8f5fd'; rr(c, X, y, cw, ch, 13); c.fill(); if (hi) { c.strokeStyle = SUN; c.lineWidth = 3; c.stroke(); } H.T(c, n, X + cw / 2, y + 14, 14, INK, 'center', 900); p.forEach((q, i) => { const P = POTS[q[0]], F = FAM[P.f], Y = y + 26 + i * 51, v = P.v[q[1] - 1]; c.fillStyle = '#fff'; rr(c, X + 5, Y, cw - 10, 47, 9); c.fill(); c.fillStyle = css(F.c); rr(c, X + 5, Y, 7, 47, 3); c.fill(); gdot(H, c, q[1], X + cw - 15, Y + 11, 7); H.fit(c, P.k ? P.n + ' ' + pc(v) : P.n, X + 18, Y + (P.k ? 24 : 11), 13.5, INK, 'left', 900, cw - 48); if (!P.k) { const L = wrapT(H, c, P.t(v, S, WEAPONS[o.w]), cw - 26, 11); L.slice(0, 2).forEach((s, k) => H.fit(c, s, X + 18, Y + 25 + k * 13, 11, GR, 'left', 800, cw - 26)); } if (hi && fl > 0) { c.save(); c.globalAlpha = fl * .8; c.fillStyle = '#fff'; rr(c, X + 5, Y, cw - 10, 47, 9); c.fill(); c.restore(); } }); const st = CHEST.setOf(o, p), pr = CHEST.pairOf(p); H.fit(c, st ? '組合「' + st.n + '」' : pr ? '兩條' + FAM[pr].n : '沒有組合', X + cw / 2, y + ch - 33, 13, st ? '#8a5a00' : pr ? UPC : LG, 'center', 900, cw - 12); const s = CHEST.score(S, o, p), d = s - CHEST.score(S, o); H.T(c, '威力 ' + s + (hi && d ? d > 0 ? ' ▲' + d : ' ▼' + -d : ''), X + cw / 2, y + ch - 14, 14, hi && d ? d > 0 ? UPC : DNC : INK, 'center', 900); return ch; }; const ch = col(X, o.p, '原本', false); col(X + cw + 10, res.p, res.up ? '新的，升級了！' : '新的', true); y += ch + 8; H.btn(c, X, y, cw, 42, '留原本', true, () => { CHEST.choose(S, res, false); u.res = null; H.act('tap'); }, { size: 16, id: 'cko', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); H.btn(c, X + cw + 10, y, cw, 42, '換新的', true, () => { CHEST.choose(S, res, true); u.res = null; u.hit = H.t; H.act('cubeOk'); }, { size: 16, id: 'ckn', col: SUN, sh: '#d99a00', tc: INK }); y += 54; } return y;
    };
    const right = (X, W, y) => {
      const cw = (W - 18) / 4; CUBES.forEach((q, i) => { const on = i === u.cube, Z = X + i * (cw + 6); c.fillStyle = on ? '#fff1c2' : '#fff'; rr(c, Z, y, cw, 76, 14); c.fill(); if (on) { c.strokeStyle = SUN; c.lineWidth = 3; c.stroke(); } H.I(c, 'cube' + i, Z + cw / 2, y + 29, 44); H.fit(c, q.n, Z + cw / 2, y + 63, 13, INK, 'center', 900, cw - 6); { H.font(c, 13, 900); const n = q.d, tw = c.measureText('' + n).width + 25; c.fillStyle = INK; rr(c, Z + cw - tw - 2, y + 3, tw, 19, 9); c.fill(); H.I(c, 'dust', Z + cw - tw + 8, y + 12, 16); H.T(c, n, Z + cw - 6, y + 13, 13, '#fff', 'right', 900); } H.hit(Z, y, cw, 78, () => { u.cube = i; u.res = null; H.act('tap'); }, { id: 'cq' + i }); }); y += 84; const need = CHEST.need(u.cube, u.keep); H.fit(c, Q.n + '：' + Q.t + (u.keep.length && !Q.one && !Q.at ? '。鎖 ' + u.keep.length + ' 條，一次 ' + need + ' 碎晶' : ''), X + 2, y + 6, 13, GR, 'left', 800, W - 4); y += 20;
      if (Q.at) { H.fit(c, '按住一直洗，比原本強就會停', X + 2, y + 7, 13.5, INK, 'left', 900, W); return y + 22; }
      H.T(c, '比原本強會停，還有這個也停：', X + 2, y + 7, 13.5, INK, 'left', 900); H.T(c, '詞條一覽', X + W - 4, y + 7, 13.5, UPC, 'right', 900); H.hit(X + W - 80, y - 10, 84, 34, () => { if (H.modal) H.modal.pg = 'lines'; u.sc = 0; H.act('tap'); }, { id: 'cli' }); y += 20; const sw = (W - 18) / 4; STOP.forEach((q, i) => { const on = u.stop === i, Z = X + i * (sw + 6); c.fillStyle = on ? INK : '#ece4fa'; rr(c, Z, y, sw, 36, 12); c.fill(); H.fit(c, i === 3 && u.want >= 0 ? POTS[u.want].n : q[0], Z + sw / 2, y + 18.5, 13.5, on ? '#fff' : INK, 'center', 900, sw - 8); H.hit(Z, y - 3, sw, 42, () => { u.stop = i; if (i === 3) { if (H.modal) H.modal.pg = 'lines'; u.sc = 0; } H.act('tap'); }, { id: 'cs' + i }); }); y += 46; return y;
    };
    const roll = (X, W, y) => {
      const need = CHEST.need(u.cube, u.keep), ok = raw.d >= need;
      const pr = H.press === 'cgo' ? 3 : 0, col = ok ? css(Q.c2) : '#d3cee0'; c.fillStyle = ok ? 'rgba(53,47,99,.55)' : '#b9b3cc'; rr(c, X, y + 5, W, 60, 20); c.fill(); c.fillStyle = col; rr(c, X, y + pr, W, 60, 20); c.fill(); if (ok) { c.save(); c.globalAlpha = .25; c.fillStyle = '#fff'; rr(c, X + 6, y + 5 + pr, W - 12, 20, 12); c.fill(); c.restore(); } H.I(c, 'cube' + u.cube, X + W / 2 - 74, y + 30 + pr, 42); H.T(c, res ? '再洗一次' : Q.n, X + W / 2 - 44, y + 21 + pr, 21, ok ? '#fff' : '#7c759c', 'left', 900, ok ? [INK, 4] : undefined); H.T(c, ok ? need + ' 碎晶，按住一直洗' : '碎晶不夠，還差 ' + (need - raw.d), X + W / 2 - 44, y + 44 + pr, 13, ok ? '#fff' : '#7c759c', 'left', 900, ok ? [INK, 3] : undefined); H.hit(X, y - 4, W, 72, () => spin(H), { id: 'cgo', hold: true }); y += 76; if (res) { H.fit(c, '再洗一次會留下原本那組', X + W / 2, y + 2, 12.5, LG, 'center', 800, W); y += 12; } return y;
    };
    if (wide) { const lw = Math.round((pw - 28) * .5); scroll(H, c, x0 + 4, y1, pw - 8, bot - y1, y => Math.max(left(x0 + 18, lw - 14, y + 6), roll(x0 + 14 + lw + 10, pw - 28 - lw - 14, right(x0 + 14 + lw + 10, pw - 28 - lw - 14, y + 6)))); } else { scroll(H, c, x0 + 2, y1, pw - 4, bot - 92 - y1, y => right(x0 + 14, pw - 28, left(x0 + 14, pw - 28, y + 4) + 2)); roll(x0 + 14, pw - 28, bot - 86); }
    u.ch = 60 + (H.cuEnd || 700) + (wide ? 22 : 98); if (u.upg && H.t - u.upg < 1.3) { const k = (H.t - u.upg) / 1.3; H.T(c, '升到' + G.name + '！', x0 + (wide ? pw * .25 : pw / 2), y1 + 130 - k * 26, 34 * (1 + Math.sin(Math.min(1, k * 4) * 3.14) * .4), '#fff', 'center', 900, [css(G.col), 8]); }
    if (u.ask) { c.fillStyle = 'rgba(35,30,71,.6)'; c.fillRect(0, 0, w, h); const W = Math.min(w - 40, 340), X = (w - W) / 2, Y = h / 2 - 95, no = () => { u.ask = 0; H.act('close'); }; H.hits = []; H.hit(0, 0, w, h, no); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, X, Y, W, 190, 24); c.fill(); c.stroke(); H.hit(X, Y, W, 190, null); const st = CHEST.setOf(o); H.T(c, '這組很難得', w / 2, Y + 34, 22, INK, 'center', 900); H.fit(c, st ? '有組合「' + st.n + '」，洗掉就沒了' : '潛能都是高等級，洗掉就沒了', w / 2, Y + 64, 14.5, GR, 'center', 800, W - 30); H.fit(c, '用「並排挑」可以先看新的再決定', w / 2, Y + 86, 13.5, GR, 'center', 800, W - 30); const bw = (W - 50) / 2; H.btn(c, X + 20, Y + 118, bw, 46, '留著', true, no, { size: 17, id: 'cn' }); H.btn(c, X + 30 + bw, Y + 118, bw, 46, '洗掉它', true, () => { u.ask = 0; u.okd = o.p.join('|'); u.last = -9; spin(H); }, { size: 17, id: 'cy', col: CORAL, sh: '#c9402f' }); }
  };
  /* 詞條一覽：每一條的機率、數值，點一條就是「想要的」 */
  const pgLines = (H, c, w, h) => {
    const S = H.sim, u = cu(H), o = u.sel || CHEST.make(0, 0), wide = w >= 760, [x0, y0, pw, ph] = sheet(H, c, w, h, 560, wide ? 640 : 900), x = x0 + 14, iw = pw - 28; H.btn(c, x, y0 + 13, 74, 36, '‹ 回去', true, () => { if (H.modal) H.modal.pg = 'cube'; u.sc = 0; H.act('tap'); }, { size: 15, id: 'lb', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); H.T(c, '潛能詞條', x + 88, y0 + 32, 20, INK, 'left', 900); X_(H, c, x0 + pw - 30, y0 + 31, () => CHEST.hide(H)); const g = u.lg || o.g, gw = (iw - 18) / 4; for (let i = 1; i <= 4; i++) { const X = x + (i - 1) * (gw + 6), on = i === g; c.fillStyle = on ? css(PGR[i].col) : '#ece4fa'; rr(c, X, y0 + 60, gw, 34, 12); c.fill(); H.T(c, PGR[i].name, X + gw / 2, y0 + 77.5, 15, on ? '#fff' : INK, 'center', 900); H.hit(X, y0 + 58, gw, 40, () => { u.lg = i; u.sc = 0; H.act('tap'); }, { id: 'lg' + i }); }
    H.fit(c, '給' + RANKS[o.r].name + nameOf(o) + '看的。第一條一定是目前等級，其他條大多低一級', x + 2, y0 + 108, 12.5, GR, 'left', 800, iw); const L = CHEST.pool(o, g), t = L.reduce((a, q) => a + q.x, 0), y1 = y0 + 122, bot = y0 + ph - (wide ? 8 : H.safe.b + 4); scroll(H, c, x0 + 2, y1, pw - 4, bot - y1, y => { for (const f in FAM) for (const q of L) if (q.f === f) { const on = u.want === q.i; pline(H, c, o, [q.i, g], x, y, iw - 58, 44, { hot: on }); H.T(c, p1(q.x / t * 100) + '%', x + iw - 4, y + 15, 13.5, INK, 'right', 900); H.T(c, on ? '想要' : '選它', x + iw - 4, y + 32, 12, on ? '#a86400' : UPC, 'right', 900); H.hit(x, y, iw, 46, () => { u.want = on ? -1 : q.i; u.stop = on ? 2 : 3; H.act('tap'); }, { id: 'l' + q.i }); y += 48; }
      y += 8; H.T(c, '組合（三條潛能才有）', x + 2, y + 10, 16, INK, 'left', 900); y += 24; for (const s of SETS) { c.fillStyle = '#fff8e2'; rr(c, x, y, iw, 44, 11); c.fill(); H.T(c, s.n, x + 10, y + 14, 14.5, '#8a5a00', 'left', 900); H.fit(c, s.el ? '餘燼＋寒氣或冰封＋落雷' : s.f[0] === s.f[1] ? '三條' + FAM[s.f[0]].n : s.f.map(f => FAM[f].n).join('＋'), x + iw - 10, y + 14, 12.5, GR, 'right', 900, iw - 110); H.fit(c, s.t, x + 10, y + 32, 12.5, GR, 'left', 800, iw - 20); y += 48; } return y + 4; }); void S;
  };
  /* 開箱時鏡頭拉近：只在畫的那一下乘上去，不跟別人搶 view.zoom */
  if (typeof View !== 'undefined') CHEST.wrap(View, 'render', function (o, a) { const z = this.zoom; this.zoom = z * (this.chz || 1); const r = o.apply(this, a); this.zoom = z; return r; });
  /* 之後才載入的零件：第一張畫面再接一次。管家頁拿掉「武器」那一類，寫清楚哪些它不碰 */
  CHEST.late = () => { if (CHEST._late) return; CHEST._late = 1; if (typeof BUTL !== 'undefined') { const i = BUTL.GROUPS.findIndex(g => g.id === 'wep'); if (i >= 0) BUTL.GROUPS.splice(i, 1); if (BUTL.draw) { const o = BUTL.draw; BUTL.draw = (H, c, x, y, w, S = H.sim) => { const r = o(H, c, x, y, w, S); if (!S.s.pads.butler) return r; c.fillStyle = '#efe8fa'; rr(c, x, r, w, 56, 16); c.fill(); H.I(c, 'food', x + 24, r + 28, 32); if (typeof RD === 'undefined') H.I(c, 'dust', x + 52, r + 28, 28); H.fit(c, typeof RD === 'undefined' ? '管家不碰鯛魚燒、碎晶、屬性石' : '管家不碰鯛魚燒', x + 74, r + 19, 15, INK, 'left', 900, w - 84); H.fit(c, typeof RD === 'undefined' ? '抽武器、升級武器、洗屬性都留給你' : '餵寶箱、洗潛能都留給你', x + 74, r + 39, 13, GR, 'left', 700, w - 84); return r + 64; }; } } };
  /* ---------- 接到 Hud ---------- */
  const hw = (k, f) => CHEST.wrap(Hud, k, f), isC = H => H.modal && H.modal.k === 'chest';
  CHEST.ui = (H, c, w, h) => { const u = cu(H), pg = H.modal.pg; H.hits = []; H.hit(0, 0, w, h, u.A || u.F || pg === 'chest' && w < 760 ? null : () => CHEST.hide(H)); if (pg !== 'chest') { c.fillStyle = 'rgba(35,30,71,.5)'; c.fillRect(0, 0, w, h); } if (u.A) pgOpen(H, c, w, h); else if (pg === 'chest') pgChest(H, c, w, h); else if (pg === 'bag') pgBag(H, c, w, h); else if (pg === 'cube') pgCube(H, c, w, h); else if (pg === 'set') pgSet(H, c, w, h); else if (pg === 'src') pgSrc(H, c, w, h); else pgLines(H, c, w, h); if (u.up && !u.A) pgUp(H, c, w, h); if (u.sum && !u.A && !u.up) pgSum(H, c, w, h); };
  hw('draw', function (o, a) { if (!isC(this)) return o.apply(this, a); const [c, w, h, d] = a; if (this.dpr !== d) { this.dpr = d; this.spClear(); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); this.w = w; this.h = h; CHEST.ui(this, c, w, h); const q = this.toasts[0]; if (q) { this.font(c, 15, 900); const W = Math.min(w - 40, c.measureText(q.s).width + 58), x = (w - W) / 2, y = this.cu && this.cu.A || ['chest', 'set', 'src'].includes(this.modal.pg) ? this.safe.t + 14 : h - this.safe.b - 62; c.save(); c.globalAlpha = q.t < .15 ? q.t / .15 : q.t > 1.8 ? Math.max(0, (2.1 - q.t) / .3) : 1; c.fillStyle = INK; rr(c, x, y, W, 42, 21); c.fill(); if (q.icon) this.I(c, q.icon, x + 25, y + 21, 28); this.fit(c, q.s, x + 46, y + 22, 15, '#fff', 'left', 900, W - 60); c.restore(); } });
  hw('move', function (o, a) { o.apply(this, a); const d = this.dn; if (!isC(this) || !d) return; const u = cu(this); if (d.csc === undefined) d.csc = u.sc; if (d.moved > 8 && !(this.hold && this.hold.n > 0)) { this.hold = null; this.press = null; u.sc = clamp(d.csc - (a[1] - d.y), 0, this.cuMax || 0); } });
  hw('update', function (o, a) {
    o.apply(this, a); const dt = a[0], u = this.cu, S = this.sim, V = this.view; V.chDt = dt; CHEST.hookEl(); CHEST.late(); if (S.chOff) { const n = CHEST.offFood(S); if (n) this.toast('你不在的時候，寶箱旁多了 ' + n + ' 條鯛魚燒', 'food'); } { const c = CHEST.of(S).raw; if (c.hi && CHEST.open(S) && !this.panel && !this.modal) { c.hi = 0; this.toast('抽武器改用鯛魚燒了，送你 ' + c.f + ' 條', 'food'); } }
    if (!isC(this)) { if (V.chz) { V.chz += (1 - V.chz) * Math.min(1, dt * 7); if (Math.abs(V.chz - 1) < .004) V.chz = 0; } S.chPg = 0; if (u && (u.A || u.F)) { u.A = u.F = null; V.chA = V.chF = null; } if (CHEST.open(S) && !S.s.seen.ch && !this.panel && !this.modal && S.b.st !== 'enter') { S.s.seen.ch = 1; if (typeof PACE !== 'undefined') return; this.toast('村子裡來了愛吃的寶箱，去餵牠鯛魚燒！', 'chest0'); S.guide = { at: CHEST.spot(S).map((v, i) => v + (i ? 1.5 : 0)), txt: '去餵武器寶箱', t: S.time + 90 }; } return; }
    S.chPg = 1; if (this.modal.pg === 'chest' || u.F) feedStep(this, dt); const scene = ['chest', 'set', 'src'].includes(this.modal.pg) || u.A, z = scene ? this.w >= 760 ? .55 : .37 : 1; V.chz = (V.chz || 1) + (z - (V.chz || 1)) * Math.min(1, dt * 6); S.p.safe = Math.max(S.p.safe || 0, u.A ? .4 : 0); if (u.up) u.up.t += dt; if (!this.modal) return;
    if (scene) { const [x, zz] = CHEST.spot(S), wide = this.w >= 760; V.goal = null; { const p = S.p, d = dist(p.x, p.z, x, zz); if (d < 4.5) { const k = Math.min(1, dt * 6), X = x + 2.05, Z = zz + 1; p.x = p.px = lerp(p.x, X, k); p.z = p.pz = lerp(p.z, Z, k); p.vx = p.vz = 0; if (Math.abs(p.x - X) < .3) p.rot = Math.atan2(x - p.x, zz + .9 - p.z); } } V.look = { x: x + (wide ? clamp((430 + Math.max(20, this.w * .05)) / this.w * (V.hw || 6), 0, 14) : 0), z: zz + (wide ? .2 : u.A && u.A.t < CHEST.TOPEN(u.A.best) + .65 ? .35 : (u.A && u.A.n > 1 ? 1.55 : 1.75) + Math.max(0, 760 - (this.h || 760)) / 200), t: .4 }; } if (u.A) { const A = u.A, ot = CHEST.TOPEN(A.best), i = CHEST.light(A); A.t += dt; if (A.t < ot) { const k = CHEST.light(A); if (k !== i) this.act({ e: 'chestStep', r: k }); if (A.best > 2 && A.t > ot - .4 && !A.hush) { A.hush = 1; this.act('chestHush'); } } else if (!A.boom) { A.boom = true; CHEST.burst(V, A.best); this.act({ e: 'chestOpen', r: A.best }); } }
  });
  /* 頭上的牌子：攢了幾條、找到幾把 */
  hw('world', function (o, a) { o.apply(this, a); const S = this.sim, [c] = a; if (!CHEST.open(S) || S.region(S.p.x, S.p.z) !== 1 || this.panel) return; const [x, z] = CHEST.spot(S), q = this.P(x, 2.2, z), raw = CHEST.of(S).raw, N = S.chN ? S.chN.length : 0, full = raw.f >= CHEST.ROUND || N, tx = N ? '找到 ' + N + ' 把' : fmt(raw.f), D = dist(S.p.x, S.p.z, x, z); if (q[0] < -40 || q[0] > this.w + 40 || D > (full ? 12 : 6)) return; this.font(c, 14, 900); const W = c.measureText(tx).width + 42, y = q[1] + Math.sin(this.t * 3) * 2; c.fillStyle = full ? SUN : 'rgba(255,247,233,.92)'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, q[0] - W / 2, y - 13, W, 26, 13); c.fill(); c.stroke(); this.I(c, 'food', q[0] - W / 2 + 17, y, 23); this.T(c, tx, q[0] + 11, y + 1, 14, INK, 'center', 900); });
  /* 碎晶買的升級：不夠的時候說去哪裡拿，不叫管家存 */
  hw('upBtn', function (o, a) { const [c, u, bx, by] = a, S = this.sim; if (u.cur !== 'dust' || u.max && S.lv(u.id) >= u.max) return o.apply(this, a); const q = this.bulk(u); if (S.has('dust') >= q.c) return o.apply(this, a); this.btn(c, bx, by - 3, 96, 44, '', true, () => { this.act('tap'); CHEST.open(S) ? CHEST.show(this, 'src') : this.toast('打倒巨獸和獸王會掉碎晶', 'dust'); }, { col: '#efe8fa', sh: '#cfc3ea', id: u.id }); this.font(c, 14, 900); const tx = fmt(q.c), tw = c.measureText(tx).width; this.I(c, 'dust', bx + 46 - tw / 2, by + 10, 19); this.T(c, tx, bx + 57 - tw / 2, by + 11, 14, INK, 'left', 900); this.T(c, '還差 ' + fmt(q.c - S.has('dust')), bx + 48, by + 29, 12.5, '#a5281b', 'center', 900); });
  /* 武器升級那一頁最上面：你有多少碎晶 */
  CHEST.purse = (H, c, x, y, w) => { const S = H.sim; c.fillStyle = '#efe8fa'; rr(c, x, y, w, 40, 13); c.fill(); H.I(c, 'dust', x + 21, y + 20, 27); H.font(c, 17, 900); const t = fmt(S.has('dust')), tw = c.measureText(t).width; H.T(c, t, x + 38, y + 21, 17, INK, 'left', 900); H.fit(c, '碎晶，每一把都用它升級', x + 46 + tw, y + 21, 13, GR, 'left', 800, w - tw - 140); H.btn(c, x + w - 84, y + 4, 78, 30, '哪裡有', true, () => { H.act('tap'); CHEST.open(S) ? CHEST.show(H, 'src') : H.toast('打倒巨獸和獸王會掉碎晶', 'dust'); }, { size: 14, id: 'dsrc', col: '#fff', sh: '#cfc3ea', tc: INK }); return y + 48; };
  /* 武器畫面：格子加階級框、標題列加按鈕、卡片下面多一張「寶箱武器」 */
  hw('wepGrid', function (o, a) { const r = o.apply(this, a), [c, x0, gw, y, n, ch] = a, S = this.sim, cw = (gw - (n - 1) * 6) / n; if (CHEST.open(S)) WEAPONS.forEach((q, i) => { const e = CHEST.onOf(S, i); if (!e) return; let x = x0 + (i % n) * (cw + 6), yy = y + Math.floor(i / n) * (ch + 6), W9 = cw, H9 = ch; if (typeof ARM !== 'undefined' && WEAPONS.length > 8) { const b = ARM.cells[q.id]; if (!b) return; [x, yy, W9, H9] = b; } c.strokeStyle = RCSS[e.r]; c.lineWidth = 3; rr(c, x + 3, yy + 3, W9 - 6, H9 - 6, 12); c.stroke(); if (e.r > 2) for (const [p, k] of [[0, 0], [1, 0], [0, 1], [1, 1]]) spark(c, x + 4 + p * (W9 - 8), yy + 4 + k * (H9 - 8), 6, RCSS[e.r]); }); return r; });
  hw('wepCard', function (o, a) {
    const y0 = o.apply(this, a), [c, ix, iw] = a, S = this.sim, w = WEAPONS.findIndex(q => q.id === this.wsel); if (!CHEST.open(S) || w < 0 || !S.weps().some(q => q.id === this.wsel)) return y0; const e = CHEST.onOf(S, w), n = CHEST.of(S).L.filter(q => q.w === w).length, qo = CHEST.cubeOpen(S), hh = 130, x = ix + 14, tx = x + 66, tw = iw - 94; c.fillStyle = '#fff'; rr(c, ix, y0, iw, hh, 18); c.fill();
    if (e) { c.strokeStyle = RCSS[e.r]; c.lineWidth = 3; c.stroke(); cell(this, c, e, x, y0 + 12, 54); const nm = RANKS[e.r].name; this.font(c, 17, 900); const nw = c.measureText(nm).width; this.T(c, nm, tx, y0 + 21, 17, RDK[e.r], 'left', 900); this.T(c, '威力 ' + CHEST.score(S, e), tx + nw + 10, y0 + 22, 15, INK, 'left', 900); this.fit(c, ['攻擊力 +' + p1(RANKS[e.r].atk * 100) + '%', ...e.a.slice(0, iw > 380 ? 3 : 1).map(q => CHEST.atext(e, q))].join('　') + (e.a.length > (iw > 380 ? 3 : 1) ? ' …' : ''), tx, y0 + 41, 13, GR, 'left', 800, tw); const st = CHEST.setOf(e), pr = CHEST.pairOf(e.p); gdot(this, c, e.g, tx + 7, y0 + 59, 6.5); this.fit(c, (st ? '「' + st.n + '」' : pr ? '兩條' + FAM[pr].n + '　' : '') + e.p.map(q => POTS[q[0]].n).join('、'), tx + 18, y0 + 59.5, 13, st ? '#8a5a00' : GR, 'left', 800, tw - 18); }
    else { this.T(c, '寶箱武器', ix + 16, y0 + 25, 16, INK, 'left', 900); this.fit(c, n ? '背包裡有 ' + n + ' 把' + WEAPONS[w].name + '，挑一把裝上去' : '餵寶箱拿到' + WEAPONS[w].name + '，裝上去就變強，等級不用重練', ix + 16, y0 + 50, 13, GR, 'left', 800, iw - 32); }
    const k = qo ? 3 : 2, y = y0 + 78, b = (iw - 28 - (k - 1) * 8) / k; this.btn(c, x, y, b, 40, '去抽', true, () => CHEST.show(this, 'chest'), { size: 15.5, id: 'wch', col: SUN, sh: '#d99a00', tc: INK }); this.btn(c, x + b + 8, y, b, 40, e ? '詳細' : '背包 ' + n + ' 把', true, () => { cu(this).cat = w; CHEST.show(this, 'bag', e); }, { size: 15.5, id: 'wbg' }); if (qo) this.btn(c, x + (b + 8) * 2, y, b, 40, '洗屬性', !!e, () => e ? CHEST.show(this, 'cube', e) : this.act('no'), { size: 15.5, id: 'wcu' }); return y0 + hh + 8;
  });
  hw('drawWepScreen', function (o, a) { o.apply(this, a); const [c, w, h, e] = a, S = this.sim; if (!CHEST.open(S)) return; const wide = w >= 760, pw = wide ? Math.min(w - 40, 880) : Math.min(w, 460), x0 = (w - pw) / 2, y0 = h - this.pH * e - (wide ? Math.max(0, (h - this.pH) / 2) * e : 0), f = CHEST.of(S).raw.f; if (!wide) { c.fillStyle = PAPER; c.fillRect(x0 + pw - 142, y0 + 10, 86, 46); this.btn(c, x0 + pw - 104, y0 + 14, 44, 36, '', true, () => CHEST.show(this, 'chest'), { id: 'chest', col: SUN, sh: '#d99a00' }); this.I(c, 'chest' + lvT(CHEST.lv(S)), x0 + pw - 82, y0 + 31, 28); if (f) { c.fillStyle = CORAL; c.beginPath(); c.arc(x0 + pw - 62, y0 + 16, 5, 0, 7); c.fill(); } return; } this.btn(c, x0 + pw - 150, y0 + 14, 92, 36, f ? '抽 ' + fmt(f) : '抽', true, () => CHEST.show(this, 'chest'), { icon: 'chest' + lvT(CHEST.lv(S)), id: 'chest', size: 15, col: SUN, sh: '#d99a00', tc: INK }); });
  /* 遷營畫面上的一列：哪些帶走、哪些重來。用掉的高度加在 y 上回傳；還沒開過寶箱就什麼都不畫 */
  CHEST.keepRow = (H, c, x, y, w) => {
    const S = H.sim; if (!CHEST.of(S).raw.n) return y; const k = CHEST.keep(S), L = [k.n + ' 把武器' + (k.on ? '（' + k.on + ' 把裝備中）' : ''), fmt(k.food) + ' 條鯛魚燒', ...(typeof RD === 'undefined' ? [fmt(k.dust) + ' 碎晶'] : [])]; c.fillStyle = '#dff5ee'; rr(c, x, y, w, 80, 18); c.fill(); c.strokeStyle = TEAL; c.lineWidth = 2; c.stroke(); H.I(c, 'chest' + lvT(k.lv - 1), x + 36, y + 32, 46); H.T(c, typeof RD === 'undefined' ? '寶箱武器和碎晶全部帶走' : '武器和鯛魚燒全部帶走', x + 68, y + 19, 16.5, INK, 'left', 900); H.fit(c, L.join('、'), x + 68, y + 40, 13.5, UPC, 'left', 900, w - 82); H.fit(c, '潛能、上鎖和寶箱 ' + k.lv + ' 級都不變。重來的是建築、升級和錢', x + 68, y + 60, 12.5, GR, 'left', 800, w - 82); return y + 88;
  };
  /* 圖示：四種寶箱、四種洗法、鯛魚燒、碎晶 */
  const I = ICO; LOOK.forEach((L, T) => { I['chest' + T] = c => { I._r(c, css(L.a), 10, 44, 80, 42, 6); I._r(c, css(L.b), 10, 70, 80, 16, 5); c.beginPath(); c.moveTo(10, 46); c.quadraticCurveTo(10, 14, 34, 14); c.lineTo(66, 14); c.quadraticCurveTo(90, 14, 90, 46); c.closePath(); c.fillStyle = css(L.a); c.fill(); c.stroke(); for (const x of [18, 70]) { I._r(c, css(L.m), x, 14, 12, 72, 3); } I._r(c, css(L.m), 8, 40, 84, 11, 4); I._r(c, css(L.k), 39, 36, 22, 24, 5); I._c(c, css(L.g), 50, 48, 6); if (T > 2) I._p(c, '#fff', [34, 14, 30, 0, 42, 7, 50, -3, 58, 7, 70, 0, 66, 14]); }; });
  CUBES.forEach((q, i) => { I['cube' + i] = c => { const A = css(q.col), B = css(q.c2), D = '#fff'; I._p(c, A, [50, 6, 90, 27, 50, 48, 10, 27]); I._p(c, B, [10, 27, 50, 48, 50, 94, 10, 72]); I._p(c, A, [90, 27, 50, 48, 50, 94, 90, 72]); I._n(c, 0, () => { c.globalAlpha = .55; c.fillStyle = D; c.beginPath(); c.moveTo(50, 11); c.lineTo(80, 27); c.lineTo(68, 33); c.lineTo(38, 17); c.closePath(); c.fill(); c.globalAlpha = 1; c.strokeStyle = D; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); if (i === 0) for (let k = 0; k < 3; k++) { const a = k * 1.047 + .5; c.moveTo(30 - Math.cos(a) * 12, 60 - Math.sin(a) * 14); c.lineTo(30 + Math.cos(a) * 12, 60 + Math.sin(a) * 14); } else if (i === 1) { c.moveTo(20, 48); c.lineTo(20, 66); c.moveTo(30, 53); c.lineTo(30, 72); c.moveTo(40, 58); c.lineTo(40, 78); } else if (i === 2) { c.moveTo(22, 74); c.lineTo(40, 50); c.moveTo(40, 50); c.lineTo(31, 52); c.moveTo(40, 50); c.lineTo(41, 60); } else { c.moveTo(17, 60); c.quadraticCurveTo(24, 46, 30, 62); c.quadraticCurveTo(36, 76, 43, 62); } c.stroke(); }); }; });
  I.food = c => { I._p(c, '#c97a2c', [30, 50, 6, 24, 12, 50, 6, 78]); c.beginPath(); c.ellipse(58, 52, 37, 26, 0, 0, 7); c.fillStyle = '#e9a650'; c.fill(); c.stroke(); I._n(c, 0, () => { c.fillStyle = '#f8d795'; c.beginPath(); c.ellipse(60, 47, 26, 15, 0, 0, 7); c.fill(); c.strokeStyle = '#b5661f'; c.lineWidth = 4.5; c.lineCap = 'round'; for (const [x, y] of [[36, 48], [47, 56], [36, 63], [58, 65]]) { c.beginPath(); c.arc(x, y, 6, 5, 7.5); c.stroke(); } c.beginPath(); c.arc(64, 53, 17, -1.1, 1.1); c.stroke(); c.fillStyle = '#3a2413'; c.beginPath(); c.arc(83, 45, 4.6, 0, 7); c.fill(); }); };
  I.dust = c => { I._p(c, '#9fe6ff', [42, 14, 62, 44, 42, 78, 22, 44]); I._p(c, '#c9b0ff', [70, 34, 86, 58, 70, 86, 54, 58]); I._p(c, '#bdf6ff', [22, 58, 34, 74, 22, 90, 10, 74]); };
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('wheel', e => { const g = typeof window !== 'undefined' && window.__game; if (g && isC(g.hud) && g.hud.cu) g.hud.cu.sc = clamp(g.hud.cu.sc + e.deltaY, 0, g.hud.cuMax || 0); }, { passive: true });
}

/* ---------- 遊戲提示和聲音 ---------- */
if (typeof Game !== 'undefined') {
  CHEST.wrap(Game, 'ui', function (o, a) { if (a[0] && a[0].e) { this.snd.play(a[0].e, a[0]); if (this.dirty && !/^chest(Pop|Step|Feed|Bite|Spit)$/.test(a[0].e)) this.dirty(); return; } return o.apply(this, a); });
  CHEST.wrap(Game, 'on', function (o, a) {
    const [e, d] = a; if (e === 'migrate') { const r = o.apply(this, a), k = CHEST.keep(this.sim); if (this.hud && k.n) this.hud.toast('寶箱武器 ' + k.n + ' 把、碎晶 ' + fmt(k.dust) + ' 顆都帶來了', 'chest' + CHEST.lvT(k.lv - 1)); return r; } if (e !== 'chest') return o.apply(this, a); const H = this.hud, S = this.sim; if (!this.view || !H) return; this.view.on(e, d); if (d.k === 'food') { if (d.src === 'boss' || d.src === 'king' || d.n > 2) this.snd.play('chest_food', d); return; } if (d.k === 'fed') { if (d.q.act !== 'scrap' && this.dirty) this.dirty(); return; } this.snd.play('chest_' + d.k, d);
    if (d.k === 'walk' && !H.panel && !H.modal && H.k === 0) CHEST.show(H, 'chest'); if (d.k === 'find' && d.n === 1) H.toast('寶箱吐出好東西了：' + RANKS[d.o.r].name + WEAPONS[d.o.w].name, 'w:' + WEAPONS[d.o.w].id); if (d.k === 'equip' && d.o.on && S.wep().id !== WEAPONS[d.o.w].id) H.toast(WEAPONS[d.o.w].name + '換上' + RANKS[d.o.r].name + '的了', 'w:' + WEAPONS[d.o.w].id); if (this.dirty && ['open', 'equip', 'scrap', 'find'].includes(d.k)) this.dirty();
  });
}
if (typeof Sound !== 'undefined') CHEST.wrap(Sound, 'play', function (o, a) {
  const [e, d] = a; if (e === 'hit' && d && d.far && d.far.px) { if (this.ok('chp', .12)) { const k = d.far.px; if (k === 'bolt' || k === 'storm') { this.noise(6000, 900, .2, .2, .8); this.tone(900, 90, .18, .16, 'sawtooth'); } else if (k === 'ember') this.noise(1200, 500, .12, .07, .8); else if (k === 'shatter') { this.noise(5200, 900, .3, .3); this.tone(1700, 900, .2, .1, 'triangle'); } else { this.tone(260, 70, .16, .28, 'triangle'); this.noise(2400, 500, .1, .18, .8); } } return; }
  if (typeof e !== 'string' || !/^(chest|cube)/.test(e)) return o.apply(this, a); const sc = [262, 330, 392, 494, 587], bell = (f, at, v = .14, l = .5) => { this.tone(f, f, l, v, 'triangle', at); this.tone(f * 2.01, f * 2, l * .6, v * .4, 'sine', at); };
  switch (e) {
    case 'chestGo': if (this.ok('cgo', .1)) { this.tone(130, 90, .12, .4, 'triangle'); this.noise(700, 300, .1, .2, 1); for (let i = 0; i < 5; i++) this.noise(900 + i * 120, 500, .04, .13, 2, 'bandpass', .12 + i * .075); } break;
    case 'chestStep': if (this.ok('cst', .05)) { const f = sc[d.r]; this.tone(f, f * 1.5, .16, .22, 'triangle'); this.tone(f * 2, f * 3, .14, .1, 'square', .02); for (let i = 0; i < 3; i++) this.noise(1300 + d.r * 250, 600, .04, .15, 2, 'bandpass', .05 + i * .07); } break;
    case 'chestHush': if (this.ok('chu', .2)) { this.tone(60, 46, .42, .5); this.noise(200, 4200, .4, .12, .7); } break;
    case 'chestOpen': if (this.ok('cop', .1)) { const r = d.r; this.noise(3200, 300, .22, .45, .7); this.tone(150, 50, .22, .55); [[523, 659, 784], [523, 659, 784, 1047], [587, 740, 880, 1175, 1480], [466, 587, 698, 932, 1175, 1397], [523, 659, 784, 1047, 1319, 1568, 2093]][r].forEach((f, i) => bell(f, .06 + i * (r > 2 ? .085 : .06), .15 + r * .01, .4 + r * .16)); if (r === 3) { this.tone(82, 55, 1.3, .4, 'sawtooth', .02); this.tone(116, 78, 1.2, .2, 'sawtooth', .05); } if (r === 4) { for (const f of [262, 330, 392, 523]) this.tone(f, f * 1.003, 1.8, .13, 'sawtooth', .5); for (let i = 0; i < 10; i++) this.tone(2093 + (i * 733) % 1900, 2093 + (i * 733) % 1900, .12, .06, 'sine', .65 + i * .09); } } break;
    case 'chestPop': if (this.ok('cpp', .03)) { const f = sc[d.r] * 1.5; this.tone(f, f * 1.2, .09, .16, 'triangle'); if (d.r > 1) bell(f * 2, .03, .1, .3); } break; case 'chestOn': if (this.ok('con', .1)) { this.noise(4200, 2600, .06, .2, 2); this.tone(392, 588, .1, .2, 'triangle'); bell(784, .08, .14, .35); } break;
    case 'chestCrush': if (this.ok('ccr', .1)) { this.noise(5200, 1200, .25, .3); [2093, 1760, 2637, 1568].forEach((f, i) => this.tone(f, f * .7, .12, .08, 'triangle', i * .04)); } break; case 'cube': if (this.ok('cub', .05)) { const k = 1 + Math.min(24, d && d.c || 0) * .035; this.noise(2600 * k, 5200 * k, .05, .16, 3); this.tone(520 * k, 780 * k, .06, .13, 'triangle'); } break;
    /* 餵食：越吃越快，音也一路往上爬 */
    case 'chestFeed': if (this.ok('cfd', .05)) { const k = 1 + Math.min(30, d.c || 0) * .03; this.tone(340 * k, 620 * k, .12, .11, 'sine'); } break; case 'chestBite': if (this.ok('cbt', .05)) { const k = 1 + Math.min(30, d.c || 0) * .015; for (let i = 0; i < 2; i++) { this.noise(1500 * k, 420, .06, .3, 1.2, 'bandpass', i * .09 / k); this.tone(150 * k, 80, .07, .3, 'triangle', i * .09 / k); } } break;
    case 'chestSpit': if (this.ok('csp', .05)) { const k = Math.min(30, d.c || 0), N = [0, 2, 4, 7, 9], f = 392 * Math.pow(2, (N[k % 5] + 12 * Math.floor(k / 10) * .5) / 12) * (1 + d.r * .12); this.noise(500, 2400, .08, .2, .9); this.tone(f, f * 1.5, .1, .17 + Math.min(.08, k * .003), 'triangle', .02); if (d.r) bell(f * 2, .05, .1 + d.r * .02, .25 + d.r * .1); } break;
    case 'chestDone': if (this.ok('cdn', .4)) { this.tone(180, 70, .35, .4, 'triangle'); this.noise(300, 120, .3, .25, .8); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, .35 + i * .08, .16, .55)); } break;
    case 'chest_food': if (this.ok('cfo', .3)) [784, 988, 1319].forEach((f, i) => bell(f, i * .06, .09, .25)); break; case 'chest_find': if (this.ok('cfi', .5)) [659, 988, 1319].forEach((f, i) => bell(f, i * .09, .1, .4)); break; case 'cubeOk': if (this.ok('cuo', .1)) [659, 988].forEach((f, i) => bell(f, i * .07, .14, .3)); break;
    case 'cubeHit': if (this.ok('cuh', .1)) { [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * .07, .16, .5)); this.noise(6000, 3000, .3, .08, 1, 'highpass', .1); } break; case 'cubeUp': if (this.ok('cuu', .1)) { this.tone(110, 60, .3, .4); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, .04 + i * .06, .15, .5)); } break; case 'cubeBuy': if (this.ok('cbu', .03)) { this.tone(1180, 1180, .05, .08); this.tone(1760, 1760, .08, .08, 'sine', .04); } break;
    case 'chest_drop': if (this.ok('cdr', .3)) [659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .08, .14, .35)); break; case 'chest_block': if (this.ok('cbl', .2)) { this.noise(4200, 900, .22, .35); this.tone(1400, 700, .2, .12, 'triangle'); } break; case 'chest_freeze': if (this.ok('cfr', .2)) [1568, 2093, 2637].forEach((f, i) => this.tone(f, f * .97, .25, .07, 'triangle', i * .05)); break;
  }
});
Object.assign(CHEST, { RANKS, LVS, ATTRS, PGR, POTS, FAM, UNIQ, PAIR, SETS, CUBES });
return CHEST;
})();
