/* 砍到天荒地凍 — 把規則、畫面、介面、聲音接在一起（瀏覽器與測試共用） */
'use strict';
class Game {
  constructor(gl, state, mkCanvas, snd) {
    this.snd = snd || { play() { }, unlock() { } }; this.gfx = new Gfx(gl); this.sim = new Sim(state, (e, d) => this.on(e, d)); this.view = new View(this.gfx, this.sim, mkCanvas); this.hud = new Hud(this.sim, this.view); this.hud.act = (e) => this.ui(e); this.input = { x: 0, z: 0 }; this.snd.on = this.sim.s.set.snd; this.lastZone = zoneOf(this.sim.s.stage); this.hud.shown = this.sim.wealth; this.hud.shownC = this.sim.s.coin; this.view.cam.x = 0; this.view.cam.z = -1; this.wipe = null;
  }
  /* 音量 0 到 1，記在這台裝置；set.snd 關掉就是靜音 */
  vol() { const v = this.hud.vol; this.snd.on = this.sim.s.set.snd && v > 0; if (this.snd.setVol) this.snd.setVol(v); }
  ui(e) { if (e === 'backup') { if (this.backup) this.backup(); e = 'tap'; } if (e === 'save') { this.hud.modal = null; if (this.saveBox) this.saveBox(); e = 'open'; } if (e === 'snd') { this.vol(); e = 'tap'; } if (e === 'vol' || e === 'volEnd') { this.vol(); if (this.keepVol) this.keepVol(this.hud.vol); if (e === 'vol') return; e = 'claim'; } if (e === 'wipe') { this.reset(freshState()); if (this.wipe) this.wipe(); return; } this.snd.play(e); if (this.dirty) this.dirty(); }
  reset(s) { this.sim.load(s); this.view.env = null; this.view.parts = []; this.view.texts = []; this.lastZone = 0; this.view.pops = {}; this.view.boneT = -9; this.hud.panel = null; this.hud.k = 0; this.vol(); }
  on(e, d) {
    if (!this.view) return; const S = this.sim, H = this.hud; if (e === 'butler') { H.feed(d); return; } if (e === 'tier') { this.view.on(e, d); this.snd.play('rage'); H.toast(d.w.name + ' ' + d.n + ' 階：' + TIERS[d.w.id][d.n], d.w.icon); if (PICKS.some(q => q.t === d.n)) H.toast('可以選一條路了：按「武器」', d.w.icon); return; } if (e === 'newWep') { S.s.seen.nw = 1; (H.nwq = H.nwq || []).push(d); if (this.dirty) this.dirty(); } if (e === 'saved') { H.toast('存夠了，買好「' + d.name + '」', d.icon); this.snd.play('up'); if (this.dirty) this.dirty(); return; } if (!(e === 'up' && S.silent) && !((e === 'sale' || e === 'bank') && S.region(S.p.x, S.p.z) !== 4) && !(S.butl && d && d.step === 'l')) this.snd.play(e, d); this.view.on(e, d);
    if (e === 'pick') H.meatPop = 1; if (e === 'give' && S.s.pads.store) H.meatPop = .6;
    if ((e === 'build' || e === 'hire') && d.shop !== undefined) { const n = SHOPS[d.shop].name; if (d.step === 'o') H.toast(n + '開張了！', d.icon); else if (d.step === 'h') H.toast(n + '店員報到，自己會賣', 'clerk'); else if (S.s.shop[d.shop].l % 5 === 0 && !S.butl) H.feed({ name: n + ' ' + S.s.shop[d.shop].l + ' 級', icon: d.icon, me: 1 }); if (this.dirty) this.dirty(); return; }
    if ((e === 'build' || e === 'hire') && S.butl && (d.id === 'pot' || d.id === 'totem')) { if (this.dirty) this.dirty(); return; }
    if (e === 'build' || e === 'hire') { if (d.id === 'pot') H.toasts = H.toasts.filter(q => q.icon !== 'pot'); const T = { store: '肉庫蓋好了，肉有地方放', furnace: '熔爐點火了', anvil: '可以打刀了', table: '企鵝們來報名了', gun: '獵槍到手！右邊可以換武器', miner: '礦工上工了', stall: '升級攤開張了', smith: '鐵匠上工，自己會打刀', courier: '送刀工上工，隊伍會自己補人', hauler: '搬肉工上工，肉會自己回家', forest: '西邊林場開了，去砍樹', jack: '伐木工上工，木頭自己來', stoker: '添柴工上工，爐火不會熄', gong: '敲鑼開飯，全員發狂', market: '烤肉市集開張，賺銀魚幣', runner: '送肉工上工了', waiter: '跑堂上工，市集全自動', street: '商店街開張！去站櫃台', cashier: '收帳員報到，錢會自己入庫', porter: '補貨工報到，貨源不斷', tower: '弩手就位', cata: '投石機就位', pond: '冰釣池開了，站在池邊就會下竿', wheel: '轉盤擺好了，站到前面就能轉', fisher: '釣魚工上工，自己會釣', butler: '管家上工，升級和踏板都會自動買' }; if (d.id === 'totem') H.toasts = H.toasts.filter(q => q.icon !== 'totem'); { const mm = { menu: '新菜 ' + menuName(S.s.menu), totem: '圖騰柱 ' + S.s.totem + ' 層', pot: '大火鍋 ' + S.s.pot + ' 級' }[d.id]; if (mm) H.feed({ name: mm, icon: d.icon, me: 1 }); else H.toast(T[d.id], d.icon); } if (d.id === 'stall') H.toast('按右下角「升級」變強', 'up'); if (this.dirty) this.dirty(); }
    if (e === 'build' && d.id === 'gun' && !S.s.own.gun) { S.setWep('gun'); S.s.own.gun = 1; } if (e === 'build' && d.id === 'forest' && !S.s.own.axe) S.s.own.axe = 1, (H.nwq = H.nwq || []).push(WEAPONS.find(q => q.id === 'axe'));
    if (e === 'kill') { const z = zoneOf(S.s.stage); if (d.boss) H.toast('打倒' + d.name + '！', 'cleaver'); if (z !== this.lastZone) { this.lastZone = z; H.title = { t: -.8, a: zoneName(S.s.stage), b: '巨獸更大隻，肉也更值錢' }; } if (this.dirty) this.dirty(); }
    if (e === 'gate' && !S.s.seen.gate) { S.s.seen.gate = 1; this.view.look = { x: d.beast[0], z: d.beast[1] + 3, t: 2.4 }; }
    if (e === 'beastIn' && d.boss) H.title = { t: 0, a: S.b.t < 0 ? '獸王從「' + MAP.gates[MAP.gi].name + '」來了' : d.name, b: S.b.t < 0 ? d.name + '，' + d.bars + ' 條血，跟著紅箭頭走' : '獸王來了，' + d.bars + ' 條血，邊打邊掉獎勵', col: '#ff8a76' };
    if (e === 'timber' && d.big) H.toast('千年神木倒下來了！', 'tree'); if (e === 'pickLog') H.woodPop = 1;
    if (e === 'give' && S.s.stock.fuel === 1 && !S.s.seen.fuel) { S.s.seen.fuel = 1; H.toast('爐子有柴了：打鐵更快，隊伍傷害更高', 'fire'); }
    if (e === 'hare') H.toast('金毛雪兔跑來了，快追！', 'coin'); if (e === 'hareGot') H.toast('抓到了！黃金肉片大放送', 'meat');
    if (e === 'quest') H.toast('任務完成！' + (d.c ? '銀魚幣 +' + fmt(Math.ceil(d.c)) : '肉 +' + fmt(Math.ceil(d.m))), 'star'); if (e === 'rank') H.toast('升到 ' + d + ' 階，選一個獎勵', 'star'); if (e === 'boon') { H.toast(d.eff + ' ' + d.per, d.icon); if (this.dirty) this.dirty(); }
    if (e === 'rush') H.title = { t: 0, a: '尖峰時段！', b: '客人湧進商店街，22 秒' }; if (e === 'vipIn') H.toast('貴客來了，出手大方', 'crown'); if (e === 'boneDrop' && !H.toasts.some(q => q.icon === 'bone')) H.toast('獸王掉了獸骨，快去撿', 'bone'); if (e === 'boneGot' && this.dirty) this.dirty();
    if (e === 'up' && d.tab === 7 && S.lv(d.id) === 1) H.toast(d.name + '來幫忙了！', d.icon); if (e === 'hire' && d.shop === 0) { H.toast('右下多了補給，花銀魚幣立刻有效果', 'coin'); H.supT = H.t + 8; }
    if (e === 'fish' && !d.who && d.isNew) H.toast('第一次釣到' + d.f.name + '！銀魚幣收入 +3%', 'fish' + d.i);
    if (e === 'work') { H.feed({ name: d.name + ' ' + S.wl(d.id) + ' 級', icon: d.icon, me: 1 }); if (this.dirty) this.dirty(); }
    if (e === 'crewLost') { H.koN = (H.t - (H.koA || -9) < 1.4 ? H.koN : 0) + d; H.koA = H.t; }
    if (e === 'ko') { H.koT = H.t; if (S.b.info.boss && !S.s.seen.ko && S.fighters.length < S.st.acnt * .55) { S.s.seen.ko = 1; H.toast('隊員倒了快一半！桌上有刀就會慢慢補人，升「鍋蓋盾」更耐打', 'shield'); } }
    if (e === 'migReady') H.toast('這座營地練成了，可以搬去下一座', 'camp');
    if (e === 'coins') H.toast('獸王賞金 +' + fmt(d), 'coin');
    if (e === 'down') H.toast('被抬回營地了，掉了 ' + d.n + ' 片肉', 'heart'); if (e === 'armor' && !S.s.seen.arm) { S.s.seen.arm = 1; H.toast('獸王結冰甲了，你親手砍才會破', 'cleaver'); } if (e === 'ouch' && !S.s.seen.hp) { S.s.seen.hp = 1; H.toast('看到紅圈就跑開，血打光會被抬回營地', 'heart'); }
    if (e === 'stall') H.open(); if (e === 'ouch' && d) H.toast('掉了 ' + d + ' 片肉，快撿', 'meat');
    if (e === 'migrate') { S.s.seen.pl17 = 1; this.view.env = null; this.view.pops = {}; this.lastZone = 0; H.shown = 0; H.shownC = 0; H.title = { t: 0, a: Object.keys(LAYOUTS).length > 1 ? CampRun.place(Lay.now.id).name : '第 ' + (S.s.camp + 1) + ' 座營地', b: S.camp.name + '：' + S.camp.note }; this.bonesAt = 2.6; if (this.dirty) this.dirty(); }
  }
  step(dt) {
    dt = Math.min(dt, .1); const V = this.view, H = this.hud, S = this.sim; if (S.s.conv && !H.modal && !H.panel) H.modal = { k: 'conv' }; if (!S.s.seen.big && !H.modal && !H.panel) { S.s.seen.big = 1; if (S.s.time > 90) { H.modal = { k: 'map', big: Lay.now.id === 'dawn' ? 1 : 2 }; } S.s.seen.pl17 = 1; } if (!S.s.seen.pl17 && !H.modal && !H.panel) { S.s.seen.pl17 = 1; if (Lay.now.id !== 'dawn') H.modal = { k: 'map', big: 2 }; } if (H.modal && H.modal.k === 'off') { V.update(dt * .3); H.update(dt); return; }
    const k = V.stop > 0 ? .06 : V.slow > 0 ? .4 : 1; V.stop = Math.max(0, V.stop - dt); V.slow = Math.max(0, V.slow - dt); let left = dt * k; const inp = H.panel || H.modal ? { x: 0, z: 0 } : this.input; if (inp.x || inp.z) S.s.seen.move = 1; while (left > 1e-5) { const h = Math.min(left, 1 / 40); S.step(h, inp); left -= h; }
    if (this.bonesAt > 0) { this.bonesAt -= dt; if (this.bonesAt <= 0) H.open(4); }
    this.goalT = (this.goalT || 0) - dt; if (this.goalT <= 0) { this.goalT = .15; V.goal = H.quiet ? null : S.goal(); if (V.goal) { const w = this.wy = this.wy || {}, g = V.goal; w.x = S.p.x; w.z = S.p.z; const q = Lay.cell(w.x, w.z) === Lay.cell(g.x, g.z) ? null : Lay.way(w, g.x, g.z, S.s.pads); const L = q && w.way && w.way.p, n = L && L.length > 1 && Math.hypot(L[0][0] - w.x, L[0][1] - w.z) < 3.2 ? L[1] : L ? L[0] : null; V.goalV = n ? [n[0], n[1]] : [g.x, g.z]; } } V.update(dt * k); H.update(dt);
  }
}
