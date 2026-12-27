/* 砍到天荒地凍 — 搞笑的細節（在 slim.js 之後、main.js 之前載入）
   只加話和小演出：不改數值、不給獎勵、不扣東西。拿掉這個檔遊戲照常跑。
   存檔只多 s.seen.sy_*（怪事紀錄）和 s.set.hush（請大家安靜）。
   笑話的規矩：不笑人的身材、不拿族群宗教政治開玩笑、不用別人的角色和牌子、不催玩家。 */
'use strict';
const SILLY = (() => {
  /* ================= 台詞 ================= */
  /* 50 隻獸王：[出場, 倒下]，順序跟 bosses.js 的 b0 到 b49 一樣 */
  const BOSS = [
    ['我耳朵大，你小聲點', '我聽到了，我輸了'], ['等我一下，我在走了', '我…還…沒…出…招…'], ['我不是故意走歪的', '直走果然不適合我'], ['現在是我的早上', '我回去補眠了'], ['剛剛打結，久等了', '尾巴幫我解開，謝謝'],
    ['有人看到我的牙刷嗎', '牙齒有點酸，先走了'], ['呱。（這是宣戰）', '呱。（這是認輸）'], ['我光穿鞋就穿半天', '八隻腳都扭到了'], ['沒有人要抱我嗎', '我不戳你，你也別戳我'], ['我不重，是石頭多', '我碎了，各種意思'],
    ['別推，我疊很久', '又要從頭疊了'], ['上面空氣很好', '我低頭了，真的低頭'], ['我尾巴有自己的想法', '鉤到自己了'], ['我沒生氣，我長這樣', '消氣了，真的消了'], ['為什麼你們都倒著站', '原來倒下是這種感覺'],
    ['我上禮拜就出發了', '好不容易才到的…'], ['我有看到你，一半', '這招我沒看見'], ['聽說這裡要割草', '草還沒割完耶'], ['我一次跟八個人握手', '八隻手都舉起來了'], ['先等我熱車', '沒蒸汽了，推一下'],
    ['好看嗎？不准說普通', '至少我倒得很美'], ['我在這站了一千年', '終於可以躺下了'], ['我不是地毯，別踩', '好啦，踩吧'], ['我沒在笑，嘴長這樣', '眼淚是真的'], ['左邊想打，右邊想睡', '右邊：就跟你說吧'],
    ['左腳先還是右腳先', '絆到第 47 隻腳'], ['我只是來借糖', '蜂蜜留給你們吧'], ['噹。開會了', '噹…散會'], ['鼻子好癢，借過', '角卡到了，不打了'], ['我沒有腦，但有計畫', '計畫是什麼來著'],
    ['我在屋頂坐到腳麻', '我回去當擺飾了'], ['誰把燈打開的', '記得隨手關燈'], ['請問這裡是幾樓', '我走錯洞了'], ['是鷹是獅，看我心情', '兩邊都覺得痛'], ['我們三個要先表決', '三比零，投降'],
    ['小心，我煞車不好', '終於停下來了'], ['誰點的熱湯，送到了', '熄火了，收工'], ['裡面沒人，請敲門', '就說裡面沒人了'], ['我的角只是裝飾', '我去當流星了'], ['先幫我轉三圈', '發條…轉…完…'],
    ['光梳毛就梳一早上', '還有一條尾巴沒梳'], ['請出示通行證', '好，你可以過'], ['我很瘦，都是骨頭', '散了，幫我記順序'], ['迷路了，出口在哪', '原來這裡就是出口'], ['猜拳我都出六個', '線斷了，好輕鬆'],
    ['我又冷又熱，別問', '等等會復活，先躺'], ['我只有晚上營業', '打烊了'], ['我很輕，才三百噸', '借過，我要降落'], ['記得收衣服', '雨停了'], ['名字是我自己取的', '天沒荒，地有點凍'],
  ];
  const SAY = {
    bossIn: ['我先說，我有報名', '剛睡醒，輕一點', '聽說你們有鍋子', '我媽說打完要回家', '等一下，我鞋帶鬆了', '你好，我是今天的王', '這次換我贏，可以嗎', '我練過，在夢裡'],
    bossAgain: ['又是你喔', '換了地方還是遇到你', '我認得這把刀', '上次那個不算', '我們是不是見過'],
    bossOut: ['我只是路過', '幫我跟下一隻說加油', '我去旁邊躺一下', '輸了，但姿勢很好看', '記得把我煮軟一點', '好，今天就到這裡', '我要跟我媽說', '下一隻比較好打，真的', '這地板還滿舒服的', '打卡下班'],
    beastOut: ['我只是出來散步', '我才剛到耶', '好痛，再見', '我記住你的帽子了', '早知道走另一條', '跟我想的不一樣', '我先躺，你忙', '哞。'],
    miner: ['這顆我取名叫小冰', '石頭裡面還是石頭', '是石頭先動手的', '我跟牆講話，它有在聽', '今天也往下挖了一點'], smith: ['這把我打得很普通', '叮。咚。這是一首歌', '眉毛上禮拜還在', '要利的，還是很利的', '刀說它會怕'],
    courier: ['送刀，請簽收', '刀很利，我很小心', '這條路我閉眼也會走', '有人訂刀嗎，沒有也送'], hauler: ['這塊肉比我還大', '肉說它自己會走，騙人', '我背的是今天的晚餐', '有人幫我抓一下背嗎', '我跟這塊肉很熟了'],
    runner: ['剛離開火，不要聞我', '我沒有偷吃，它自己少的', '借過，肉趕時間'], waiter: ['今天推薦肉，明天也是', '這桌點肉，那桌也點肉', '請慢用，湯會等你', '菜單只有一頁，很好選'],
    jack: ['倒囉。（還沒）', '我跟樹道過歉了', '這棵比較害羞', '年輪數到一半忘了'], stoker: ['火說它餓了', '我負責讓火不無聊', '木頭先生，請進', '我離火很近，離下班很遠'],
    porter: ['箱子裡是另一個箱子', '箱子寫易碎，我也是', '這箱很輕，我忘了裝'], cashier: ['一、二、三…重來', '少一枚，原來我坐著', '錢數完了，手也凍了'],
    any: ['今天也很冷，報告完畢', '我的手錶停在下班', '有人看到我帽子嗎', '雪是免費的，真好', '我在裝忙，別看', '企鵝不會飛，會請假', '聽說隔壁營地有暖氣', '我今天的目標是坐下', '開會說要努力，我在了', '你有聞到肉嗎，一直都有', '我站這裡是有原因的', '原因我忘了', '老大走路好快', '等一下要去哪，我都可以', '我剛剛差點打噴嚏'],
    rest: ['我在休息，很專心', '躺著也是一種姿勢', '五分鐘就好，說了三次', '休息很累，要先練習'],
    army: ['剛剛那下是我打的', '我有出力，在心裡', '盾牌其實是鍋蓋', '我站後面是戰術', '老大先請', '牠看我，我看你', '衝啊。（你先）', '我在幫牠數血條', '頭盔有點大，看不到', '牠好像比昨天大', '有人帶午餐嗎', '我的位置是這裡嗎', '牠剛剛是不是笑了', '我喊很大聲，算打嗎', '左邊那隻是我朋友', '我瞄準了，風沒有', '等等，我繫圍巾', '牠踩到我的影子了', '贏了要拍照喔', '我站穩了，地沒有'],
    armyWin: ['贏了，晚餐吃牠', '最後一刀是我喊的', '我沒躲，我在找東西', '可以坐下了嗎', '牠剛剛有看我'],
    score: ['落地 9.8 分', '這一跤很有練過', '老大在看天空嗎', '著地很完整', '裁判說再來一次'],
    cust: ['有素的肉嗎', '可以加雪嗎', '不知道在排什麼，先排', '朋友說這裡有肉', '我不餓，只是站很久', '這家開多久了，剛剛嗎', '有位子嗎，站的也行', '聞起來像昨天，很好'],
    recruit: ['我會揮刀，也會揮手', '面試穿這樣可以嗎', '我的專長是站著', '薪水是魚嗎', '履歷被風吹走了'],
    idle: ['我在思考。（沒有）', '雪，是白的', '站久了會變雪人嗎', '剛剛要幹嘛來著', '這叫有計畫地站著', '影子也在休息', '風說：呼', '你在看我，我在看你', '敵不動，我也懶得動', '站著，完成', '肚子叫了，喔，是牛', '腳還在，剛剛確認過'],
    ouch: ['不痛。（很痛）', '我是故意的', '紅圈圈原來是真的', '剛剛有人推我', '沒事，我用臉接的'],
    early: ['手比腦快', '魚說：還沒', '太早了，魚還在穿鞋', '拉到一口空氣', '浮標：你急什麼'],
    poke: ['嗯？', '有事嗎', '不要戳', '真的不要戳', '再戳要收費了', '你手指好冷', '好，我投降', '我數到三。一、一、一…', '你贏了，這局', '…習慣了'],
    pokeP: ['啊，我在忙', '你好，再見', '會癢', '嚇我一跳，一點點', '戳我不會變快', '我帽子歪了嗎', '老大叫我嗎', '這是按鈕嗎，不是', '嘿嘿'], pokeB: ['你戳我？', '你用手指打王喔', '有感覺，像蚊子', '禮貌一點，我是王', '再戳，我就再站著'],
    sofa: ['借過，沙發', '往左，你的左', '還沒到嗎', '他說坐著比較好扶', '我們只是路過', '沙發很重，上面更重'], tub: ['借過，浴缸', '水快灑了', '洗到一半要搬家', '他說水溫剛好', '不要看，在洗澡'],
    man: ['這雪人剛剛在那邊嗎', '他是不是變近了', '一定是我記錯了', '他有在動嗎，沒有吧'], manEnd: ['我只是想喝湯'], manBye: ['謝謝，很燙，很好'],
    chick: ['學你的', '我們在幹嘛', '站好，不要笑', '前面有什麼嗎'],
    meat: ['老大，你頭上有一棟肉', '肉上面有雲了', '風大，肉在晃'], night: ['這麼晚，牛都打呵欠了'], h1: ['手錶說才過五分鐘'], h2: ['喝口水，牛我先看著'], h3: ['眼睛休息一下，牛不會跑'], neu: ['新家。先跟牛打招呼', '這裡的雪比較新', '門忘在舊營地了'],
  };
  const LOAD = ['磨刀中…', '叫企鵝起床中…', '數雪花，數到一半重來…', '幫雪加一點冰…', '找另一隻手套…', '跟巨獸約時間…', '鍋子預熱中…', '請風小聲一點…', '企鵝排隊中，有一隻插隊…', '把地圖攤平中…', '幫牛梳毛中…', '測試雪是不是冷的…是…'];
  const BYE = ['舊營地的雪人說他會顧家', '有隻企鵝以為是去旅行', '鍋子先搬，牠比較重', '舊營地留了紙條：記得回來', '大家對著空地揮手，很久', '搬家清單：刀、鍋子、你'];
  const VIP = ['住最大塊冰的那位', '自己帶紅毯的那位', '走路有音樂的那位', '說不用找的那位', '帽子比較貴的那位', '問都不問就買的那位'], CARRY = ['姿勢很帥', '一路打呼', '擔架是雪橇', '抬的人迷路兩次', '你說你沒事', '途中有揮手'];
  /* 通知最後多半句：前半句的說明照舊 */
  const TAIL = { '熔爐點火了': '，眉毛先收好', '可以打刀了': '，請勿打自己', '企鵝們來報名了': '，都說會游泳', '礦工上工了': '，石頭先動手的', '西邊林場開了，去砍樹': '，樹還不知道', '烤肉市集開張，賺銀魚幣': '，只賣肉', '冰釣池開了，站在池邊就會下竿': '，魚在看你', '釣魚工上工，自己會釣': '，釣到會裝沒事', '弩手就位': '，眼睛都有張開', '投石機就位': '，請勿坐上去', '收帳員報到，錢會自己入庫': '，數錢用到腳', '抓到了！黃金肉片大放送': '，兔子不服', '手上的東西，工人幫你收走了': '，還嘆了口氣', '送肉工上工了': '，保證沒偷吃' };
  const KILLN = { 10: '第 10 隻！巨獸界開始有傳聞', 25: '第 25 隻！有人在傳你的畫像，不像', 50: '第 50 隻！村口立了你的牌子，寫錯字', 100: '第 100 隻！巨獸們開會檢討，沒結論', 200: '第 200 隻！刀說它想請假', 300: '第 300 隻！牛開始繞路走', 500: '第 500 隻！你的帽子有人收藏了', 1000: '第 1000 隻！天還沒荒，地還沒凍' };
  /* 怪事紀錄：[代號, 圖示, 名字, 還沒做到時的提示, 做到後的一句話, 要幾次] */
  const ODD = [
    ['row', 'tent', '站成一排', '什麼都不做，站久一點', '五隻小企鵝陪你發呆', 1], ['poke', 'recruit', '不要戳', '點一點自己的企鵝', '牠已經習慣了', 10], ['shake', 'clerk', '握手會', '點一點營地裡的大家', '每一隻都被你點過頭', 20], ['pokeb', 'claws', '用手指打王', '獸王在的時候，點牠看看', '牠說像蚊子', 5],
    ['soup', 'pot', '怕冷的朋友', '有個雪人，好像會動', '他只是想喝湯', 1], ['sofa', 'hauler', '借過，沙發', '偶爾有人搬家經過', '他們到現在還沒到', 1], ['bed', 'heart', '擔架常客', '被抬回營地很多次', '抬的人都認識你了', 10], ['early', 'fish', '手比腦快', '釣魚時太早拉竿', '拉到十口空氣', 10],
    ['tall', 'meat', '肉大樓', '背 300 片肉走回來', '上面有雲', 1], ['777', 'coin', '剛好 777', '銀魚幣的尾數', '你看，剛好', 1], ['last', 'star', '聽牠說完', '聽獸王講最後一句話', '你是個好聽眾', 10], ['hare', 'coin', '兔子不服', '抓到金毛雪兔', '牠說牠讓你的', 10],
    ['vip', 'crown', '大人物', '見過很多位貴客', '沒有一位問價錢', 30], ['move', 'camp', '搬家熟客', '搬三次營地', '有隻企鵝還以為在旅行', 3],
  ];
  /* ================= 小工具 ================= */
  const R = Math.random, bags = {}, pick = (k, L = SAY[k]) => { let b = bags[k]; if (!b || !b.length) { b = L.map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (bags[k + '_'] === b[b.length - 1] && b.length > 1) b.unshift(b.pop()); bags[k] = b; } const i = b.pop(); bags[k + '_'] = i; return L[i]; };
  const hush = S => !!(S.s.set && S.s.set.hush), n0 = (S, id) => S.s.seen['sy_' + id] || 0, need = id => ODD.find(q => q[0] === id)[5], done = (S, id) => n0(S, id) >= need(id);
  const M = { ODD, BOSS, SAY, LOAD, TAIL, KILLN, pick, n0, done, need, bub: [], amb: 6, idle: 0, chicks: [], team: null, teamT: 300, man: null, manT: 200, play: 0, poll: 0, hr: 0, told: {} };
  M.odd = (H, S, id) => { if (done(S, id)) return; const n = S.s.seen['sy_' + id] = n0(S, id) + 1; if (n >= need(id)) { const q = ODD.find(v => v[0] === id); H.toast('怪事紀錄：' + q[2], q[1]); if (typeof NAV !== 'undefined' && NAV.news) try { NAV.news(S, 'book/odd', id); } catch (e) { /* 沒有選單就算了 */ } } };
  /* who 回傳 [x, y, z] 或 null；pr 大的會蓋掉小的。一次最多兩個泡泡，手機一個閒聊 */
  M.say = (who, s, o = {}) => { if (!s) return; const L = M.bub, pr = o.pr || 0; if (o.id) M.bub = L.filter(q => q.id !== o.id); if (M.bub.length > 1) { const i = M.bub.findIndex(q => q.pr <= pr); if (i < 0) return; M.bub.splice(i, 1); } M.bub.push({ who, s, t: -(o.wait || 0), life: o.life || 2.6, pr, id: o.id, c: o.c, boss: o.boss }); };
  const hero = S => () => [S.p.x, 1.95, S.p.z];
  M.hero = (S, k, o = {}) => M.say(hero(S), k in SAY ? pick(k) : k, { pr: 1, id: 'me', ...o });
  const on = (H, x, y, z) => { const q = H.P(x, y, z); const l = H.h < 520; return q[0] > (l ? 170 : 46) && q[0] < H.w - (l ? 110 : 46) && q[1] > H.safe.t + (l ? 140 : 196) && q[1] < H.h - 96 ? q : null; };
  const busy = H => !!(H.panel !== null || H.modal || H.title || H.quiet), fight = S => S.b.st === 'on' && Lay.inF(S.p);

  /* ================= 每一格 ================= */
  M.tick = (G, dt) => {
    const S = G.sim, H = G.hud, V = G.view, p = S.p, s = S.s; M.snd = G.snd; for (const q of M.bub) { q.t += dt; if (q.hold > 0 && q.t > -.1 && q.t < .1 && (H.title || S.b.st !== 'on')) { q.hold -= dt; q.t = q.hold > 0 ? -.05 : q.life; } } M.bub = M.bub.filter(q => q.t < q.life); if (H.panel !== null || H.modal) return;
    M.play += dt; const mv = Math.hypot(p.vx || 0, p.vz || 0) > .4 || G.input.x || G.input.z, f = fight(S);
    /* 戳一下：按下去沒有拖動、很快放開 */
    if (H.joy) { const j = M.joy || (M.joy = { x: H.joy.x, y: H.joy.y, t: 0, m: 0 }); j.t += dt; j.m = Math.max(j.m, Math.abs(H.joy.dx), Math.abs(H.joy.dy)); } else if (M.joy) { const j = M.joy; M.joy = null; if (j.t < .4 && j.m < .15) M.poke(G, j.x, j.y); }
    if (hush(S)) { M.chicks = []; M.team = M.man = null; return; }
    /* 站著不動：先自言自語，再來小企鵝排隊 */
    if (mv || f || p.act > .2 || (S.fs && S.fs.near) || Lay.inYard(p.x, p.z)) { M.idle = 0; if (M.chicks.length && mv) for (const q of M.chicks) if (!q.go) q.go = .01; } else M.idle += dt;
    const I = M.idle; if (I > 14 && Math.floor((I - 14) / 17) !== Math.floor((I - dt - 14) / 17) && !busy(H) && s.time > 60) { if (M.chicks.length > 1 && R() < .45) { const q = M.chicks[0]; M.say(() => [q.x, 1.05, q.z], pick('chick'), { pr: 1, id: 'me' }); } else M.hero(S, 'idle'); }
    if (I > 24 && !Lay.inF(p) && M.chicks.length < 5 && I > 24 + M.chicks.length * 11) { const i = M.chicks.length, sd = i % 2 ? -1 : 1, k = 1 + (i >> 1), c = Math.cos(p.rot), n = Math.sin(p.rot); M.chicks.push({ ox: sd * k * .95 * c, oz: -sd * k * .95 * n, x: p.x + sd * 6, z: p.z + 2.5, rot: 0, w: 0, i, t: 0, go: 0 }); if (i === 4) M.odd(H, S, 'row'); }
    for (const q of M.chicks) { q.t += dt; let tx = p.x + q.ox, tz = p.z + q.oz, sp = 3.2; if (q.go) { q.go += dt; tx = q.x + (q.i % 2 ? -4 : 4); tz = q.z + 3; sp = 4.2; } const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); q.mv = d > .06 ? 1 : 0; if (d > .06) { const m = Math.min(d, sp * dt); q.x += dx / d * m; q.z += dz / d * m; q.w += m * 1.6; q.rot = Math.atan2(dx, dz); } else q.rot = p.rot; } M.chicks = M.chicks.filter(q => q.go < 1.6);
    /* 閒聊 */
    M.amb -= dt * (H.title ? 0 : 1); if (M.amb <= 0) { M.amb = 3; if (s.time > 75 && !busy(H) && !M.bub.length && !(S.b.info.boss && S.b.st === 'enter') && M.chat(H, S, f)) M.amb = (f ? 24 : 9) + R() * (f ? 16 : 8); }
    M.walkers(H, S, V, dt, f); M.snowman(H, S, V, dt);
    /* 每秒看一次的小事 */
    M.poll += dt; if (M.poll > .5) { M.poll = 0; const c = Math.floor(s.coin); if (c > 700 && c % 1000 === 777 && s.pads.market) M.odd(H, S, '777'); if (p.stack.length >= 300) { M.odd(H, S, 'tall'); if (!M.told.meat && !f) { M.told.meat = 1; const w = S.workers.find(q => on(H, q.x, 1.7, q.z)); if (w) M.say(() => [w.x, 1.75, w.z], pick('meat'), { pr: 1 }); else M.told.meat = 0; } }
      const hr = new Date().getHours(); if (!M.told.night && M.play > 40 && s.time > 900 && hr < 5 && !f && !busy(H)) { M.told.night = 1; M.hero(S, 'night', { life: 3.4 }); }
      const h = Math.floor(M.play / 3600); if (h > M.hr && !f && !busy(H)) { M.hr = h; M.hero(S, 'h' + Math.min(3, h), { life: 4 }); } }
  };
  /* 誰來講話：先看畫面上有誰，離主角遠一點的 */
  M.chat = (H, S, f) => {
    const me = H.P(S.p.x, 1, S.p.z), L = [], add = (x, z, k, q, y = 1.8) => { const a = on(H, x, y, z); if (a && Math.hypot(a[0] - me[0], a[1] - me[1]) > 84) L.push([k, () => [q.x, y, q.z]]); };
    if (f) { for (const q of S.fighters) if (!q.dead) add(q.x, q.z, 'army', q); } else { for (const q of S.workers) add(q.x, q.z, q.job && q.job.k === 'rest' ? 'rest' : SAY[q.role] && R() < .55 ? q.role : 'any', q); S.cust.forEach(q => add(q.x, q.z, 'cust', q)); if (S.s.pads.table) S.recruits.slice(1, 4).forEach(q => add(q.x, q.z, 'recruit', q)); for (const q of S.fighters) if (R() < .4) add(q.x, q.z, 'army', q); if (S.s.shop) for (const c of S.shops || []) for (const u of c.cust || []) add(u.x, u.z, 'cust', u); }
    if (!L.length) return false; const q = L[Math.floor(R() * L.length)]; M.say(q[1], pick(q[0])); return true;
  };
  /* 點人：主角、工人、隊員、客人、獸王都會回話 */
  M.poke = (G, x, y) => {
    const S = G.sim, H = G.hud, near = (a, b, z, r) => { const q = H.P(a, b, z); return Math.hypot(q[0] - x, q[1] - y) < r; }, k = clamp(H.w / 390, .85, 1.25); let hit = null;
    if (near(S.p.x, .8, S.p.z, 34 * k)) { const n = Math.min(SAY.poke.length - 1, M.pn = (M.pn === undefined ? 0 : M.pn + 1)); M.hero(S, SAY.poke[n], { life: 1.8 }); M.odd(H, S, 'poke'); hit = S.p; M.sq = 1; M.chirp(520 + n * 45); return; }
    let b = null, bd = 32 * k; for (const L of [S.workers, S.fighters, S.cust, S.recruits, M.chicks]) for (const q of L) { const a = H.P(q.x, .8, q.z), d = Math.hypot(a[0] - x, a[1] - y); if (d < bd) { bd = d; b = q; } }
    if (b) { M.say(() => [b.x, 1.8, b.z], pick('pokeP'), { pr: 1, id: 'pk', life: 1.8 }); M.odd(H, S, 'shake'); M.chirp(700 + R() * 200); return; }
    if (S.b.info.boss && S.b.st === 'on' && near(MAP.beast[0], 2.4 * S.b.size, MAP.beast[1], 80 * k)) { M.say(M.beastAt(S), pick('pokeB'), { pr: 2, id: 'boss', boss: 1, life: 1.9 }); M.odd(H, S, 'pokeb'); M.chirp(150); } void hit;
  };
  M.chirp = f => { const a = M.snd; if (a && a.ok && a.tone && a.ok('silly', .08)) { a.tone(f, f * 1.35, .07, .12, 'triangle'); a.tone(f * 1.2, f * .9, .06, .08, 'triangle', .07); } };
  M.beastAt = S => { const x = MAP.beast[0], z = MAP.beast[1], y = 4.4 * (S.b.size || 1); return () => [x, y, z]; };
  /* ---- 路過的隊伍：四隻企鵝抬沙發，上面還坐一隻；或抬浴缸，裡面有人在洗澡 ---- */
  M.walkers = (H, S, V, dt, f) => {
    const p = S.p; if (!M.team) { M.teamT -= dt; if (M.teamT > 0 || f || busy(H) || S.s.stage < 5) return; M.teamT = 4; if (!V.hw || Lay.inYard(p.x, p.z) || Lay.inF(p)) return; const w = M.path(S, V); if (!w) return; M.team = { x: w[0][0], z: w[0][1], w: 0, L: w, i: 1, r: Math.atan2(w[1][0] - w[0][0], w[1][1] - w[0][1]), k: R() < .6 ? 'sofa' : 'tub', t: 0, said: 0, seen: 0 }; return; }
    const q = M.team, v = 1.55, to = q.L[q.i]; q.t += dt; const dx = to[0] - q.x, dz = to[1] - q.z, d = Math.hypot(dx, dz), m = Math.min(d, v * dt); if (d > .01) { q.x += dx / d * m; q.z += dz / d * m; let a = Math.atan2(dx, dz) - q.r; a = Math.atan2(Math.sin(a), Math.cos(a)); q.r += a * Math.min(1, dt * 3); } q.w += m * 1.5; if (d < .2) q.i++;
    const see = !!on(H, q.x, 1, q.z); if (see) { q.seen += dt; if (q.seen > .8) M.odd(H, S, 'sofa'); if (q.seen > .8 + q.said * 4.2 && q.said < 3 && !busy(H)) { q.said++; const up = q.said === 3; M.say(() => M.team === q ? [q.x + (up ? 0 : Math.sin(q.r) * 1.1), up ? 2.7 : 1.75, q.z + (up ? 0 : Math.cos(q.r) * 1.1)] : null, pick(q.k), { pr: 1, id: 'team' }); } }
    if (q.i >= q.L.length || q.t > 90) { M.team = null; M.teamT = q.seen > 1 ? 600 + R() * 500 : 60; }
  };
  /* 從畫面外走到畫面外、中間經過主角附近的路；會穿過房子的不要 */
  M.path = (S, V) => {
    const p = S.p, P = S.s.pads, N = Lay.now.cells, K = Object.keys(N).filter(k => k !== 'yard' && k !== Lay.arena && Lay.kind(k) !== 'field' && !(Lay.need(k) && !P[Lay.need(k)])), C = S.cols(), hx = V.hw * 1.2 + 2, out = (x, z) => Math.abs(x - p.x) > hx || z < p.z - 17 || z > p.z + 11, rp = () => { const c = N[K[Math.floor(R() * K.length)]]; return [c.x + (R() - .5) * (c.w - 3), c.z + (R() - .5) * (c.h - 3)]; };
    for (let n = 0; n < 40; n++) { const a = rp(), b = rp(); if (!out(...a) || !out(...b) || Math.hypot(a[0] - b[0], a[1] - b[1]) < 14) continue; const L = [a, ...Lay.route(a[0], a[1], b[0], b[1], P).map(q => [q[0], q[1]])]; let near = 99, bad = 0, len = 0; for (let i = 1; i < L.length && !bad; i++) { const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); len += l; for (let u = 0; u <= l; u += .8) { const x = lerp(L[i - 1][0], L[i][0], u / (l || 1)), z = lerp(L[i - 1][1], L[i][1], u / (l || 1)); near = Math.min(near, Math.hypot(x - p.x, z - p.z)); if (Lay.inF({ x, z }) || C.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + .75)) { bad = 1; break; } } } if (!bad && near < 6 && near > 1.2 && len < 110) return L; }
    return null;
  };
  /* ---- 會動的雪人：沒人看的時候往營火靠近一點，最後只是想喝湯 ---- */
  M.snowman = (H, S, V, dt) => {
    const F = MAP.fire, s = S.s; if (!s.pads.hauler || s.stage < 8) return; const key = Lay.now.id + s.camp;
    if (!M.man || M.man.key !== key) { M.man = null; M.manT -= dt; if (M.manT > 0) return; M.manT = 20; const cell = Lay.cell(F[0], F[1]), C = S.cols(), pd = S.padList().map(q => q.at).filter(Boolean), free = (x, z) => pd.every(q => Math.hypot(x - q[0], z - q[1]) > 1.9) && Lay.cell(x, z) === cell && Lay.sd(Lay.now.cells[cell], x, z) < -.8 && C.every(c => Math.hypot(x - c[0], z - c[1]) > c[2] + .5 || Math.hypot(c[0] - F[0], c[1] - F[1]) < .6 && Math.hypot(x - c[0], z - c[1]) > c[2] + .25), rs = [9, 7.2, 5.4, 3.8, 2.3]; let best = null; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + .1, L = rs.map(r => [F[0] + Math.sin(a) * r, F[1] + Math.cos(a) * r]), n = L.filter(q => free(...q)).length + (Math.cos(a) > .2 ? .3 : 0); if (!best || n > best.n) best = { n, L: L.filter(q => free(...q)) }; } if (!best || best.L.length < 3) { M.manT = 1e9; return; } if (V.sees && V.sees(...best.L[0])) return; M.man = { key, L: best.L, i: 0, t: 0, off: 0, end: 0 }; return; }
    const m = M.man, at = m.L[m.i], see = !!on(H, at[0], .8, at[1]), q0 = H.P(at[0], .8, at[1]), out = q0[0] < -60 || q0[0] > H.w + 60 || q0[1] < -60 || q0[1] > H.h + 80; m.t += dt; m.off = out ? m.off + dt : 0; const last = m.i === m.L.length - 1;
    if (last) { if (see && !m.end && Math.hypot(at[0] - S.p.x, at[1] - S.p.z) < 9 && !busy(H)) { m.end = .01; M.say(() => [at[0], 2.1, at[1]], pick('manEnd'), { pr: 2, life: 3.6 }); M.odd(H, S, 'soup'); } if (m.end) { m.end += dt; if (m.end > 7 && !m.bye) { m.bye = 1; M.say(() => [at[0], 2.1, at[1]], pick('manBye'), { pr: 1 }); } if (m.end > 45 && m.off > 4) { M.man = null; M.manT = 1500 + R() * 900; } } return; }
    if (see) m.seen = 1; if (m.off > 14 && m.t > 50 && m.seen) { m.i++; m.t = 0; m.seen = 0; m.said = 0; return; } if (m.i > 0 && see && !m.said && m.t > 1 && !busy(H) && !fight(S) && Math.hypot(at[0] - S.p.x, at[1] - S.p.z) < 9) { m.said = 1; M.hero(S, 'man', { life: 3 }); }
  };

  /* ================= 遊戲事件 ================= */
  M.on = (G, e, d) => {
    const S = G.sim, H = G.hud, s = S.s; if (!H) return;
    if (e === 'down') M.odd(H, S, 'bed'); if (e === 'early') M.odd(H, S, 'early'); if (e === 'hareGot') M.odd(H, S, 'hare'); if (e === 'vipIn') M.odd(H, S, 'vip');
    if (e === 'kill' && KILLN[s.kills]) H.toast(KILLN[s.kills], 'cleaver');
    if (e === 'migrate') { M.bub = []; M.chicks = []; M.team = M.man = null; M.manT = 90; M.odd(H, S, 'move'); if (s.camp > 0) H.toast(pick('bye', BYE), 'camp'); }
    if (hush(S)) return;
    if (e === 'beastIn' && d && d.boss) { const k = /^b(\d+)$/.exec((d.bk && d.bk.key) || ''), b = k && BOSS[+k[1]]; const line = b && !(s.camp > 0 && R() < .25) ? b[0] : s.camp > 0 && b ? pick('bossAgain') : pick('bossIn'); M.say(M.beastAt(S), line, { pr: 3, id: 'boss', boss: 1, wait: 3.2, life: 3, hold: 1 }); M.bub[M.bub.length - 1].hold = 14; }
    if (e === 'kill' && d) { const k = /^b(\d+)$/.exec((d.bk && d.bk.key) || ''), b = d.boss && k && BOSS[+k[1]]; if (d.boss) { M.say(M.beastAt(S), b ? b[1] : pick('bossOut'), { pr: 3, id: 'boss', boss: 1, life: 2.3 }); M.odd(H, S, 'last'); M.chirp(180); } else if (R() < .22 && s.stage > 2) M.say(M.beastAt(S), pick('beastOut'), { pr: 1, id: 'boss', life: 2.4 }); if (d.boss && R() < .7) { const f = S.fighters.find(q => !q.dead); if (f) M.say(() => [f.x, 1.8, f.z], pick('armyWin'), { wait: 3.4 }); } }
    if (e === 'ouch' && !(M.ouA > M.play)) { M.ouA = M.play + 50; if (s.seen.hp && s.time > 120) M.hero(S, 'ouch', { life: 1.8 }); }
    if (e === 'down') { const w = () => S.workers.map(q => [q, Math.hypot(q.x - S.p.x, q.z - S.p.z)]).sort((a, b) => a[1] - b[1])[0]; setLate(1.6, () => { const q = w(); if (q && q[1] < 12) M.say(() => [q[0].x, 1.8, q[0].z], pick('score'), { pr: 1 }); }); }
    if (e === 'early') M.hero(S, 'early', { life: 1.5 }); if (e === 'migrate') M.hero(S, 'neu', { wait: 6.5, life: 3 });
  };
  const later = []; const setLate = (t, f) => later.push([t, f]); M.late = dt => { for (const q of later) q[0] -= dt; for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= 0) later.splice(i, 1)[0][1](); };
  M.text = s => { if (s === '貴客來了，出手大方') return '貴客來了：' + pick('vip', VIP); const m = /^被抬回營地了，(掉了 .+ 片肉)$/.exec(s); if (m) return '被抬回營地了（' + pick('carry', CARRY) + '），' + m[1]; return TAIL[s] ? s + TAIL[s] : s; };

  /* ================= 畫 ================= */
  M.draw = (H, c) => {
    const S = H.sim, low = H.h < 520, top = H.safe.t + (low ? 100 : 186), lx = low ? 112 : 8, me = H.P(S.p.x, 1.2, S.p.z), used = [], cards = [H.hintR, H.ptR].filter(r => r && r.length > 3);
    for (const q of M.bub.slice().sort((a, b) => b.pr - a.pr)) {
      if (q.t < 0) continue; if (H.title && !q.boss) continue; const w = q.who(); if (!w) { q.t = q.life; continue; }
      const a = H.P(...w); if (a[0] < -30 || a[0] > H.w + 30 || a[1] < -200 || a[1] > H.h + 20) { if (!q.boss) continue; if (a[0] < -60 || a[0] > H.w + 60) continue; }
      const z = 15, pad = 13; H.font(c, z, 900); const tw = Math.min(H.w - 48, c.measureText(q.s).width), bw = tw + pad * 2, bh = 32, x = clamp(a[0], bw / 2 + lx, H.w - bw / 2 - 8); let y = clamp(a[1] - 14, top + bh, H.h - 70); if (low && !q.boss && y - bh < H.safe.t + 132) y = Math.min(H.h - 70, a[1] + 84); /* 橫的手機上面有箭頭和目標，改放腳下 */ for (const u of used) if (Math.abs(u[0] - x) < (u[2] + bw) / 2 && Math.abs(u[1] - y) < bh + 6) y = u[1] + bh + 12; if (q.id !== 'me' && !q.boss && Math.abs(me[0] - x) < bw / 2 + 16 && me[1] > y - bh - 16 && me[1] < y + 30) continue; if (cards.some(r => x + bw / 2 > r[0] - 4 && x - bw / 2 < r[0] + r[2] + 4 && y > r[1] - 4 && y - bh < r[1] + r[3] + 4)) { if (q.id !== 'me' && !q.boss) { q.t = Math.max(q.t, q.life - .2); continue; } } used.push([x, y, bw]);
      const k = q.t < .14 ? .6 + q.t * 3.3 : 1 + Math.max(0, .26 - q.t) * .4, al = clamp((q.life - q.t) * 5, 0, 1), tx = clamp(a[0], x - bw / 2 + 16, x + bw / 2 - 16) - x, dn = q.boss || a[1] > y - 4; c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(k, k);
      const fill = q.boss ? '#ffe9e2' : '#fff'; c.fillStyle = fill; c.strokeStyle = INK; c.lineWidth = 2.5; if (dn) { c.beginPath(); c.moveTo(tx - 7, -3); c.lineTo(tx, 7); c.lineTo(tx + 7, -3); c.closePath(); c.fill(); c.stroke(); } rr(c, -bw / 2, -bh - 1, bw, bh, 14); c.fill(); c.stroke(); if (dn) { c.fillRect(tx - 5.5, -5, 11, 4); } H.fit(c, q.s, 0, -bh / 2, z, INK, 'center', 900, tw + 1); c.restore();
    }
  };
  /* 沙發、浴缸、雪人的模型 */
  const mesh = (V, k) => V.M['sy_' + k] || (V.M['sy_' + k] = (() => { const g = new Geo(), W = [1, 1, 1], C = h => hex(h); if (k === 'sofa') { const a = C(0xff8f6b), b = C(0xe5704d), w = C(0x8a5a3a); g.at(0, .22, 0, q => q.box(1.7, .3, .72, a, .08)); g.at(0, .55, -.3, q => q.box(1.7, .62, .2, b, .08)); for (const s of [-1, 1]) { g.at(s * .84, .38, 0, q => q.box(.22, .46, .76, b, .08)); g.at(s * .38, .42, .06, q => q.box(.72, .16, .56, C(0xffa98a), .06)); for (const z of [-.25, .25]) g.at(s * .72, 0, z, q => q.cyl(.045, .035, .12, w, 6)); } }
    if (k === 'tub') { const w = C(0xf6fbff), b = C(0xc9dcef); g.at(0, .3, 0, q => q.tf(x => x.scale(1.7, 1, .82), v => v.lathe([[0, -.24], [.36, -.24], [.46, -.05], [.5, .26], [.55, .3], [.5, .33], [.45, .27], [.43, .2], [0, .2]], [b, w, w, w, w, w, C(0x9fd8f5), C(0x9fd8f5)], 20))); for (let i = 0; i < 9; i++) { const a = i * .7; g.at(Math.sin(a) * .6, .55 + (i % 3) * .05, Math.cos(a) * .24, q => q.ball(.12 + (i % 3) * .03, .1, .12, W, 8)); } }
    if (k === 'man') { const sn = C(0xffffff), dk = C(0x2b2f4a), wd = C(0x7a5238); g.at(0, .42, 0, q => q.ball(.5, .44, .48, sn, 14)); g.at(0, 1.04, 0, q => q.ball(.36, .34, .34, sn, 14)); for (const s of [-1, 1]) { g.at(s * .13, 1.12, .3, q => q.ball(.05, .055, .03, dk, 7)); g.tube([[s * .4, .62, .1, .035], [s * .56, .7, .34, .03], [s * .3, .74, .52, .025]], wd, 5); } g.at(0, 1.02, .3, q => q.tf(x => x.rx(1.5), v => v.cone(.055, .28, C(0xff9a3d), 7))); g.at(0, .8, 0, q => q.torus(.31, .08, C(0x74c4f0), 16, 7)); g.at(.2, .62, .3, q => q.box(.14, .34, .06, C(0x74c4f0), .02)); g.at(0, 1.34, -.02, q => { q.ball(.27, .16, .27, C(0xc79bf2), 12); q.at(0, .17, 0, v => v.ball(.09, .09, .09, W, 8)); }); }
    if (k === 'cup') { g.lathe([[0, 0], [.12, 0], [.15, .2], [.13, .2], [.12, .16], [0, .16]], [C(0xff8f6b), C(0xff8f6b), C(0xff8f6b), C(0xffd9a0), C(0xffd9a0)], 12); } return V.g.mesh(g); })());
  M.world = (V, t) => {
    const X = V.x, G = V.g; for (const q of M.chicks) { const b = Math.min(1, q.t * 3) * (q.go > 1 ? clamp((1.6 - q.go) / .6, .01, 1) : 1); V.peng(q.x, 0, q.z, q.rot, { s: .66 * b, tint: [[.72, .77, .92], [.84, .86, .96], [.64, .7, .88]][q.i % 3], scarf: BEAN[q.i % 6], walk: q.w * 1.8, mv: q.mv, ph: q.i }); }
    const q = M.team; if (q) { const r = q.r, sn = Math.sin(r), cs = Math.cos(r), by = Math.abs(Math.cos(q.w * 5.2)) * .06; for (let i = 0; i < 4; i++) { const u = i < 2 ? 1.02 : -1.02, v = i % 2 ? .52 : -.52; V.peng(q.x + sn * u + cs * v, 0, q.z + cs * u - sn * v, r, { s: .86, tint: PG[(i + 2) % 6], hat: i === 3 ? null : 'hatHaul', scarf: BEAN[i], walk: q.w + i * .13, mv: 1, ph: i, ar: [-2.7, .16], al: [-2.7, .16] }); }
      const f = cs < 0 ? r + 1.5708 : r - 1.5708, face = Math.cos(f) < 0 ? f + 3.1416 : f; X.reset().move(q.x, 1.02 + by, q.z).ry(face).scale(1.35, 1.25, 1.35).rz(Math.sin(q.w * 2.6) * .03); G.draw(mesh(V, q.k), X); if (q.k === 'sofa') { V.peng(q.x, 1.62 + by, q.z + .1, face + .15 * Math.sin(t), { s: .74, tint: PG[4], hat: 'hatCrown', scarf: BEAN[2], ph: 9, ar: [-1.5 + Math.sin(t * 1.4) * .5, .1] }); } else V.peng(q.x, 1.28 + by, q.z, face + .5 * Math.sin(t * .7), { s: .78, tint: PG[1], hat: 'hatBean', hc: BEAN[4], ph: 9, ar: [-2.6 + Math.sin(t * 5) * .3, .3] }); }
    const m = M.man; if (m) { const a = m.L[m.i], F = MAP.fire, last = m.i === m.L.length - 1, ry = Math.atan2(F[0] - a[0], F[1] - a[1]); X.reset().move(a[0], 0, a[1]).ry(last ? ry * .35 : 0).scale(1.05); if (m.end) X.rz(Math.sin(t * 2.4) * .06); G.draw(mesh(V, 'man'), X); if (last) { X.move(0, .74, .56); G.draw(mesh(V, 'cup'), X); if (R() < .12) V.part({ x: a[0], y: 1.2, z: a[1] + .5, vy: .5, k: 10, s: .16, c: [1, 1, 1], a: .5, life: 1, grow: .6 }); } }
  };
  M.reset = () => { M.bub = []; M.chicks = []; M.team = M.man = null; M.idle = 0; M.manT = 200; M.teamT = 300; };
  return M;
})();

/* ================= 接上去 ================= */
if (typeof Game !== 'undefined' && !SILLY.hooked) {
  SILLY.hooked = 1; const wrap = (C, k, f) => { const o = C.prototype[k]; if (o) C.prototype[k] = function (...a) { return f.call(this, o, a); }; };
  /* 笑話出錯也不能弄壞遊戲 */
  const safe = f => { if (SILLY.dead) return; try { f(); } catch (e) { SILLY.dead = e; SILLY.reset(); if (typeof console !== 'undefined') console.warn('silly', e); } };
  wrap(Game, 'step', function (o, a) { const r = o.apply(this, a); safe(() => { const dt = Math.min(a[0], .1); SILLY.late(dt); SILLY.tick(this, dt); }); return r; });
  wrap(Game, 'on', function (o, a) { const r = o.apply(this, a); if (this.view) safe(() => SILLY.on(this, a[0], a[1])); return r; });
  wrap(Game, 'reset', function (o, a) { SILLY.reset(); return o.apply(this, a); });
  wrap(Hud, 'toast', function (o, a) { if (typeof a[0] === 'string') a[0] = SILLY.text(a[0]); return o.apply(this, a); });
  wrap(Hud, 'world', function (o, a) { const r = o.apply(this, a); if (this.panel === null && !this.modal) safe(() => SILLY.draw(this, a[0])); return r; });
  wrap(View, 'drawPets', function (o, a) { const r = o.apply(this, a); safe(() => SILLY.world(this, this.t)); return r; });
}
/* 圖鑑多一頁「怪事」：沒有獎勵，純粹好玩 */
if (typeof ICO !== 'undefined') (globalThis.NAVQ = globalThis.NAVQ || []).push(N => {
  const ic = k => ICO[k] ? k : 'star', got = S => SILLY.ODD.filter(q => SILLY.done(S, q[0])).length;
  N.add({ group: 'book', id: 'odd', name: '怪事', icon: 'star', ord: 8, req: S => S.s.pads.stall, say: '沒有獎勵，但很光榮', draw(H, c, x, y, w, S) {
    y = N.head(H, c, x, y, w, '怪事紀錄', got(S) + ' / ' + SILLY.ODD.length + '，沒有獎勵，但很光榮');
    y = N.grid(H, c, x, y, w, SILLY.ODD, 84, (q, x, y, w) => { const n = SILLY.n0(S, q[0]), ok = SILLY.done(S, q[0]); N.row(H, c, x, y, w, { icon: ok ? ic(q[1]) : 'eye', t: ok ? q[2] : '？？？', d: ok ? q[4] : q[3], v: ok ? '有過' : q[5] > 1 ? n + ' / ' + q[5] : '還沒', key: 'odd_' + q[0] }); });
    return N.row(H, c, x, y + 8, w, { icon: ic('shout'), t: S.s.set.hush ? '大家安靜中' : '企鵝會講話', d: S.s.set.hush ? '點這裡，讓牠們再講話' : '覺得吵的話，點這裡請牠們安靜', key: 'oddh', go: () => { S.s.set.hush = S.s.set.hush ? 0 : 1; H.act('tap'); } });
  } });
  if (N.collect) N.collect({ id: 'odd', name: '怪事', icon: 'star', n: got, of: () => SILLY.ODD.length, go: ['book/odd'] });
});
/* 載入畫面每次不一樣；切到別的分頁時，分頁名字換一下 */
if (typeof document !== 'undefined' && document.getElementById) { const m = document.getElementById('msg'); if (m && /磨刀中/.test(m.textContent)) m.textContent = SILLY.LOAD[Math.floor(Math.random() * SILLY.LOAD.length)]; if (document.addEventListener) { const T = document.title; document.addEventListener('visibilitychange', () => { if (T) document.title = document.hidden ? '（企鵝先休息一下）' : T; }); } }
