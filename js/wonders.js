/* 砍到天荒地凍 — 每座營地一個特色
   隔一陣子發生一次，看得到、只有好處，不會打斷玩家。這個檔案自己接到 Sim / View / Game 上；拿掉就沒有特色，其他照舊。
   放在 camps.js 後面、main.js 前面。沒有畫面（機器人）也能載入。
   調強弱只動 WON.power；多久一次只動 WON.every。 */
'use strict';

const WON = {
  power: 1, every: 75, first: 25,
  /* 加新的特色：WON.list[營地] = { name, icon, line（一句說明）, cue（發生時的提示）, last（秒）, start, step, end, hurt, draw } */
  list: {}, of(S) { return typeof Lay !== 'undefined' && Lay.now ? WON.list[Lay.now.id] : null; },
  st() { return { t: WON.every - WON.first, on: 0, loot: [], buff: 0, cd: 0, dip: 0, n: 0 }; },
  /* 禮物：差不多等於 sec 秒的收入。不算進每秒收入，不會自己滾大 */
  gift(S, sec, x, z) {
    const s = S.s, m = Math.max(S.sliceVal() * 1.5, s.rate.m * sec) * WON.power, c = s.pads.market || s.pads.street ? Math.ceil(Math.max(2 + s.stage * .3, s.rate.c * sec) * WON.power) : 0; s.meat += m; if (c) S.gift(c); S.ev('wonGot', { x, z, m, c });
  },
  /* 主角附近的空地：同一塊地裡、不壓到建築、踏板、練習場 */
  spot(S, r0, r1, edge) {
    const p = S.p, k = Lay.cell(p.x, p.z), q = Lay.now.cells[k], C = S.cols(), P = Object.values(Lay.now.pads); if (/^yard/.test(k)) return null;
    for (let i = 0; i < 70; i++) { const x = p.x + (R() - .5) * 9, z = p.z + 3.8 - R() * 11.5, d = Math.hypot(x - p.x, z - p.z), e = Lay.sd(q, x, z); /* 直拿手機看得到的範圍 */ if (d < r0 || d > r1 || e > -1.2 || (edge && i < 50 && e < -3.4) || Lay.inYard(x, z, 1)) continue; if (C.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + .9) || P.some(v => Math.abs(v[0] - x) < 1.7 && Math.abs(v[1] - z) < 1.7) || S.W.loot.some(v => Math.hypot(v.x - x, v.z - z) < 1.5)) continue; if (/^field/.test(k) && Math.hypot(x - MAP.beast[0], z - MAP.beast[1]) < 5.5) continue; return [x, z]; }
    return null;
  },
  put(S, k, x, z, o) { const v = { k, x, z, t: 0, life: 45, sec: 3, r: 1.35, i: S.W.n++, ...o }; S.W.loot.push(v); return v; },
  step(S, dt) {
    const w = S.W, d = WON.of(S); if (!d) return; if (w.id !== Lay.now.id) { S.W = WON.st(); S.W.id = Lay.now.id; return; } if (!(S.s.kills >= 2)) return;
    if (w.buff > 0 && (w.buff -= dt) <= 0) S.ev('wonOff', d); if (d.tick) d.tick(S, w, dt); if (d.last) { w.t += dt; if (!w.on && w.t >= WON.every) { w.t = 0; w.on = d.last; w.k = 0; if (d.start) d.start(S, w); S.ev('won', d); } if (w.on > 0) { w.on -= dt; w.k += dt; if (d.step) d.step(S, w, dt); if (w.on <= 0) { w.on = 0; if (d.end) d.end(S, w); } } }
    const p = S.p; for (const v of w.loot) { v.t += dt; if (v.move) v.move(v, dt, S); if (!(v.t > (v.wait || .5) && p.stun <= 0 && Math.hypot(v.x - p.x, v.z - p.z) < v.r)) { if (v.hold && v.h > 0) v.h = Math.max(0, v.h - dt * .5); continue; } if (v.hold && (v.h = (v.h || 0) + dt) < v.hold) continue; v.got = 1; if (v.take) v.take(S, w, v); if (v.sec) WON.gift(S, v.sec, v.x, v.z); } if (w.loot.some(v => v.got || v.t > v.life)) w.loot = w.loot.filter(v => !v.got && v.t <= v.life);
  },
};

/* ---------- 火山灰谷：噴發的時候，地上的肉都烤熟，比較值錢 ---------- */
WON.list.volc = { name: '火山噴發', icon: 'fire', line: '火山會噴發，那時地上的肉會烤熟，多值六成', cue: '火山噴發！地上的肉烤熟了，快撿', last: 14,
  roast(it) { if (!it.roast && !it.dead) { it.roast = 1; it.val *= 1 + .6 * WON.power; } }, start(S) { for (const it of S.items) this.roast(it); }, step(S) { for (const it of S.items) if (it.t < .3) this.roast(it); } };
/* ---------- 沉船灣：漲潮，岸邊沖來木箱 ---------- */
WON.list.ship = { name: '漲潮', icon: 'coin', line: '會漲潮，岸邊沖來木箱，走過去就打開', cue: '漲潮了！岸邊沖來木箱', last: 9,
  step(S, w) { const n = Math.floor((w.k - 2.6) / .7); if (n >= 0 && n < 3 && (w.c || 0) <= n) { w.c = n + 1; const q = WON.spot(S, 3.5, 10, 1); if (q) WON.put(S, 'crate', q[0], q[1], { sec: 3 }); } }, end(S, w) { w.c = 0; } };
/* ---------- 楓紅溫泉鄉：泡湯，全隊變強一陣子 ---------- */
WON.list.spa = { name: '泡湯', icon: 'fire', line: '泡一下溫泉，全隊攻擊 +20%，維持 40 秒', cue: '',
  tick(S, w, dt) { const p = S.p; if (w.cd > 0) { w.cd -= dt; w.dip = 0; return; } w.dip = Lay.surf0(p.x, p.z).heal > 0 ? w.dip + dt : 0; if (w.dip > 1.1) { w.dip = 0; w.cd = WON.every; w.buff = 40; S.ev('won', { ...this, cue: '泡暖了！全隊攻擊 +20%，40 秒' }); } }, hurt: 1.2 };
/* ---------- 藍冰湖：冰上跳出一群魚 ---------- */
WON.list.lake = { name: '跳魚', icon: 'fish0', line: '冰面會裂開，跳出一群魚，碰到就抓住', cue: '冰裂開了！快抓跳出來的魚', last: 3,
  start(S, w) { const q = WON.spot(S, 3, 6); w.h = q ? { x: q[0], z: q[1], t: 0 } : null; w.c = 0; },
  step(S, w) { if (!w.h) return; const n = Math.floor(w.k / .4); if (n < 6 && w.c <= n) { w.c = n + 1; const a = w.c * 1.05 + R(), c = Lay.now.cells[Lay.cell(w.h.x, w.h.z)], h = w.h; WON.put(S, 'fish', h.x, h.z, { sec: 1.5, life: 18, r: 1.25, a, move(v, dt) { const f = v.t < .8 ? 4.6 : .9; if (v.t > .8 && R() < dt * 1.5) v.a += (R() - .5) * 3; const x = v.x + Math.sin(v.a) * f * dt, z = v.z + Math.cos(v.a) * f * dt; if (Lay.sd(c, x, z) < -1) { v.x = x; v.z = z; } else v.a += 2.4; } }); } } };

/* ---------- 晨光雪原：極光，客人付錢比較大方 ---------- */
WON.list.dawn = { name: '極光', icon: 'star', line: '晚一點會出現極光，那時客人付的錢多六成', cue: '極光出現了！客人付錢特別大方', last: 14, coin: 1.6 };
/* ---------- 巨木森林：大松果從樹上掉下來 ---------- */
WON.list.wood = { name: '掉松果', icon: 'tree', line: '樹上會掉下大松果，撿起來有肉有錢還有木頭', cue: '樹上掉松果了，快撿', last: 5,
  step(S, w) { const n = Math.floor((w.k - .3) / .7); if (n >= 0 && n < 5 && (w.c || 0) <= n) { w.c = n + 1; const q = WON.spot(S, 2.6, 8); if (q) WON.put(S, 'cone', q[0], q[1], { sec: 1.8, wait: .8, take(S) { if (S.s.pads.forest) S.s.wood += Math.max(3, S.s.rate.w * 3); } }); } }, end(S, w) { w.c = 0; } };
/* ---------- 巨人遺跡：地上的符文亮起來，站進去等它填滿 ---------- */
WON.list.ruin = { name: '符文陣', icon: 'star', line: '地上的符文會亮，站進去兩秒半，寶物就跳出來', cue: '符文亮了！站進圈子裡', last: 1,
  start(S) { const q = WON.spot(S, 3, 8); if (q) WON.put(S, 'rune', q[0], q[1], { sec: 8.5, r: 1.7, hold: 2.5 }); } };
/* ---------- 極光高原：一道光慢慢移動，跟著它打比較痛 ---------- */
WON.list.auro = { name: '追光', icon: 'star', line: '一道極光會慢慢移動，站在光裡，全隊攻擊 +60%', cue: '極光落下來了！站在光裡攻擊更高', last: 16, hurt: 1.6,
  start(S, w) { const p = S.p; w.b = { x: p.x, z: p.z, a: R() * TAU }; }, step(S, w, dt) { const b = w.b, c = Lay.now.cells[Lay.cell(b.x, b.z)]; b.a += Math.sin(w.k * .9) * dt * .8; const x = b.x + Math.sin(b.a) * .75 * dt, z = b.z + Math.cos(b.a) * .75 * dt; if (Lay.sd(c, x, z) < -2.5 && Math.hypot(x - MAP.beast[0], z - MAP.beast[1]) > 5.4) { b.x = x; b.z = z; } else b.a += 2; w.buff = Math.hypot(S.p.x - b.x, S.p.z - b.z) < 2.6 ? .4 : 0; } };
/* ---------- 巨獸骨場：小土堆，站上去就會挖 ---------- */
WON.list.bone = { name: '挖化石', icon: 'bone', line: '地上會冒出土堆，站上去挖一下，挖到化石換錢', cue: '地上冒出土堆，站上去挖挖看', last: 2,
  start(S) { for (let i = 0; i < 3; i++) { const q = WON.spot(S, 2.8, 9); if (q) WON.put(S, 'mound', q[0], q[1], { sec: 3, r: 1.2, hold: .9 }); } } };
/* ---------- 水晶礦坑：水晶一起發光，攻擊變高 ---------- */
WON.list.cave = { name: '水晶共鳴', icon: 'star', line: '水晶會一起發光，那時全隊攻擊 +60%', cue: '水晶發光了！全隊攻擊 +60%', last: 14, hurt: 1.6, step(S, w) { w.buff = w.on > .1 ? w.on : 0; } };
/* ---------- 巨菇谷：彈跳菇，連著踩越來越多 ---------- */
WON.list.shroom = { name: '彈跳菇', icon: 'coin', line: '會長出四朵彈跳菇，連著踩，一朵比一朵多', cue: '長出彈跳菇了！連著踩，越踩越多', last: 1,
  start(S, w) { w.hop = 0; for (let i = 0; i < 4; i++) { const q = WON.spot(S, 2.4, 7.5); if (q) WON.put(S, 'cap', q[0], q[1], { sec: 0, r: 1, life: 24, take(S, w, v) { w.hop++; v.sec = .7 + w.hop * .6; w.jump = .6; } }); } }, tick(S, w, dt) { if (w.jump > 0) w.jump -= dt; } };
/* ---------- 雷鳴峽谷：雷一直劈巨獸 ---------- */
WON.list.storm = { name: '打雷', icon: 'star', line: '會打雷，一連六道都劈在巨獸身上', cue: '打雷了！雷正在劈巨獸', last: 12,
  step(S, w) { const n = Math.floor(w.k / 2); if (n < 6 && (w.c || 0) <= n) { w.c = n + 1; if (S.b.st === 'on') { const v = Math.min((w.dps || 0) * 1.35 * WON.power, S.b.max * .06); if (v > 0) { w.me = 1; S.hurt(v, MAP.beast[0] + (R() - .5) * 4, MAP.beast[1] + 5, 1); w.me = 0; } S.ev('wonBolt', { x: MAP.beast[0] + (R() - .5) * 3, z: MAP.beast[1] + (R() - .5) * 2 }); } } }, end(S, w) { w.c = 0; }, tick(S, w, dt) { w.dps = (w.dps || 0) * Math.exp(-dt / 12) + (w.dm || 0) / 12; w.dm = 0; } };
/* ---------- 燈籠雪市：天燈飄過去，走到下面就掉禮物 ---------- */
WON.list.fest = { name: '天燈', icon: 'coin', line: '會有天燈飄過來，走到它下面，禮物就掉下來', cue: '天燈飄來了！走到下面接禮物', last: 1,
  start(S) { for (let i = 0; i < 2; i++) { const q = WON.spot(S, 3.5, 8); if (q) WON.put(S, 'lamp', q[0], q[1], { sec: 4.4, r: 1.3, life: 30, a: R() * TAU, move(v, dt, S) { const c = Lay.now.cells[Lay.cell(v.x, v.z)], x = v.x + Math.sin(v.a) * .9 * dt, z = v.z + Math.cos(v.a) * .9 * dt; if (Lay.sd(c, x, z) < -1.4) { v.x = x; v.z = z; } else v.a += 1.9; } }); } } };
/* ---------- 沉劍原：地上的大劍，拔起來全隊變強 ---------- */
WON.list.blade = { name: '拔劍', icon: 'cleaver', line: '地上會冒出古劍，站過去拔起來，全隊攻擊 +60%，14 秒', cue: '古劍冒出來了！站過去拔劍', last: 1, hurt: 1.6,
  start(S) { const q = WON.spot(S, 2.8, 7); if (q) WON.put(S, 'sword', q[0], q[1], { sec: 0, r: 1.4, hold: 1, life: 50, take(S, w) { w.buff = 14; S.ev('won', { ...WON.list.blade, cue: '拔起來了！全隊攻擊 +60%' }); } }); } };
/* ---------- 雲上山頂：順風，跑得快，還有金羽毛飄過來 ---------- */
WON.list.cloud = { name: '順風', icon: 'boot', line: '會吹順風，你和工人跑得比較快，還有金羽毛飄過來', cue: '順風來了！追飄過來的金羽毛', last: 16, work: 1.4, run: 1.25,
  step(S, w) { const n = Math.floor(w.k / 2.2); if (n < 6 && (w.c || 0) <= n) { w.c = n + 1; const q = WON.spot(S, 2, 8); if (q) { const c = Lay.now.cells[Lay.cell(q[0], q[1])]; WON.put(S, 'plume', q[0], q[1], { sec: 1.5, life: 11, wait: .3, r: 1.45, move(v, dt) { const x = v.x + 1.1 * dt, z = v.z + Math.sin(v.t * 1.7 + v.i) * 1.1 * dt; if (Lay.sd(c, x, z) < -1) { v.x = x; v.z = z; } } }); } } }, end(S, w) { w.c = 0; } };
/* ---------- 隕星坑：流星掉下來，碎片撿起來 ---------- */
WON.list.star = { name: '流星', icon: 'star', line: '會有流星掉在附近，碎成五片，撿起來換錢', cue: '流星掉下來了！撿碎片', last: 2.4,
  start(S, w) { const q = WON.spot(S, 3.2, 7); w.h = q ? { x: q[0], z: q[1] } : null; w.c = 0; }, step(S, w) { if (w.h && !w.c && w.k > 1.1) { w.c = 1; const h = w.h, c = Lay.now.cells[Lay.cell(h.x, h.z)]; S.ev('wonHit', h); for (let i = 0; i < 5; i++) { const a = i * 1.257 + R() * .5; WON.put(S, 'shard', h.x, h.z, { sec: 1.8, a, move(v, dt) { if (v.t > .55) return; const x = v.x + Math.sin(v.a) * 5 * dt, z = v.z + Math.cos(v.a) * 5 * dt; if (Lay.sd(c, x, z) < -1) { v.x = x; v.z = z; } } }); } } } };
/* ---------- 齒輪工坊：發條上緊，爐子、烤架和工人一起加速 ---------- */
WON.list.gear = { name: '上發條', icon: 'gear', line: '發條會自己上緊，那時機器和工人加速，賣的錢多五成', cue: '發條上緊了！機器加速，賣的錢多五成', last: 14, work: 1.4, mill: 1.6, coin: 1.5 };

/* ================= 規則接上去 ================= */
{
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, a); }; };
  wrap('load', function (o, a) { this.W = WON.st(); return o.apply(this, a); });
  wrap('step', function (o, a) { const r = o.apply(this, a); WON.step(this, a[0]); return r; });
  wrap('hurt', function (o, a) { const d = this.W && this.W.buff > 0 && WON.of(this); if (d && d.hurt) a[0] *= 1 + (d.hurt - 1) * WON.power; if (this.W && !this.W.me) this.W.dm = (this.W.dm || 0) + a[0]; return o.apply(this, a); });
  const on = S => S.W && S.W.on > 0 ? WON.of(S) : null, up = (k) => 1 + (k - 1) * WON.power;
  wrap('gainC', function (o, a) { const d = on(this); if (d && d.coin && a[0] > 0) { const x = a[0] * (up(d.coin) - 1); this.gift(x); } return o.apply(this, a); });
  wrap('stepWorker', function (o, a) { const d = on(this); if (d && d.work) a[1] *= up(d.work); return o.apply(this, a); });
  wrap('stepStations', function (o, a) { const d = on(this); if (d && d.mill) a[0] *= up(d.mill); return o.apply(this, a); });
  wrap('stepPlayer', function (o, a) { const d = on(this); if (!d || !d.run) return o.apply(this, a); const p = MAP.pace; MAP.pace = p * up(d.run); try { return o.apply(this, a); } finally { MAP.pace = p; } });
}

/* ================= 畫面 ================= */
if (typeof View !== 'undefined' && typeof CampKit !== 'undefined') {
  const { dk, rot, C } = CampKit, wd = C(0xb9824f), wd2 = C(0x7d5236), gd = C(0xffc94a), red = C(0xe2574c), wt = [1, 1, 1];
  const MESH = {
    crate: g => { g.at(0, .42, 0, q => { q.box(1.05, .8, .85, wd, .06, 1); for (const e of [-1, 1]) { q.at(e * .4, 0, 0, v => v.box(.13, .86, .92, wd2, .03, 1)); } q.at(0, .43, 0, v => v.box(1.12, .1, .92, dk(wd, 1.15), .03, 1)); q.at(0, .08, .46, v => v.box(.26, .28, .08, gd, .03, 1)); }); },
    fish: g => { const b = C(0x5fb8ea), l = C(0xcdeeff); g.at(0, 0, 0, q => { q.ball(.2, .27, .52, b, 9); q.at(0, -.07, .06, v => v.ball(.17, .2, .44, l, 8)); q.at(0, .02, -.6, v => { for (const e of [-1, 1]) v.at(0, e * .16, 0, u => rot(u, e * .7, 0, 0, t => t.box(.06, .34, .2, dk(b, .8), .03, 1))); }); for (const e of [-1, 1]) q.at(e * .17, .09, .32, v => { v.ball(.06, .07, .06, wt, 6); v.at(e * .04, 0, .01, u => u.ball(.035, .045, .04, [.1, .08, .2], 5)); }); }); },
    steak: g => { g.at(0, .06, 0, q => { q.ball(.42, .13, .34, C(0x9a4a22), 10); q.at(0, .07, 0, v => v.ball(.35, .09, .28, C(0xd9772f), 10)); for (const e of [-1, 0, 1]) q.at(e * .15, .15, 0, v => v.box(.05, .03, .42, C(0x5d2a16), .01, 1)); q.at(.36, .05, .08, v => v.ball(.11, .11, .11, C(0xfff1dc), 7)); }); },
    cone: g => { const a = C(0x8a5a34), b = C(0xb98250); for (let i = 0; i < 5; i++) g.at(0, .08 + i * .15, 0, q => q.lathe([[0, .2], [.34 - Math.abs(i - 1.4) * .08, .06], [.2, 0]], i % 2 ? a : b, 8)); g.at(0, .86, 0, q => q.cyl(.05, .07, .16, dk(a, .7), 6)); g.at(0, .8, 0, q => q.ball(.17, .07, .17, wt, 7)); },
    rune: g => { const c = C(0x63e0d0), n = 28; for (const [r0, r1] of [[1.5, 1.68], [.92, 1.02]]) { const o = g.p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU; for (const q of [r0, r1]) g.v(Math.sin(a) * q, .035, Math.cos(a) * q, 0, 1, 0, c); } for (let i = 0; i < n; i++) { const k = o + i * 2; g.i.push(k, k + 1, k + 3, k, k + 3, k + 2); } } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.at(Math.sin(a) * 1.25, .04, Math.cos(a) * 1.25, q => rot(q, 0, a + i, 0, v => { v.box(.09, .03, .34, c, .01, 1); v.at(.1, 0, .1, u => u.box(.16, .03, .08, c, .01, 1)); })); } },
    mound: g => { const c = C(0xd8a873); g.lathe([[0, .46], [.42, .38], [.74, .12], [.86, 0]], [dk(c, 1.12), c, dk(c, .86)], 10); g.at(.12, .4, .05, q => rot(q, .5, .4, .7, v => { v.cyl(.07, .07, .6, wt, 7); for (const e of [-1, 1]) v.at(e * .07, .62, 0, u => u.ball(.1, .1, .09, wt, 7)); })); for (let i = 0; i < 5; i++) { const a = i * 1.3; g.at(Math.sin(a) * .85, .05, Math.cos(a) * .85, q => q.ball(.12, .09, .12, dk(c, .8), 6)); } },
    cap: g => { g.lathe([[.2, .5], [.26, .2], [.32, 0]], C(0xf6ead8), 9); g.at(0, .42, 0, q => q.lathe([[0, .5], [.42, .42], [.74, .16], [.78, 0], [.3, .04]], [C(0xff6fa5), C(0xff6fa5), C(0xe34f8b), C(0xf6ead8)], 13)); for (let i = 0; i < 6; i++) { const a = i * 2.4, d = .2 + (i % 3) * .17; g.at(Math.sin(a) * d, .9 - d * d * .62, Math.cos(a) * d, q => q.ball(.1, .05, .1, wt, 7)); } },
    plume: g => { const c = C(0xffd76a); g.tube([[0, 0, -.62, .035], [0, .1, 0, .04], [0, .02, .62, .02]], wt, 5); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) g.at(e * (.13 - i * .008), .08 - i * .005, -.3 + i * .15, q => rot(q, 0, e * .7, e * .2, v => v.ball(.17 - i * .014, .03, .09, i % 2 ? c : dk(c, 1.15), 6))); },
    lamp: g => { const o = C(0xff9a3c); g.lathe([[0, .95], [.4, .92], [.56, .55], [.42, .08], [.3, 0]], [o, dk(o, 1.12), dk(o, 1.25), dk(o, .95), red], 10); g.at(0, -.06, 0, q => q.cyl(.3, .3, .08, wd2, 10)); g.at(0, -.45, 0, q => { q.box(.46, .4, .46, red, .05, 1); q.box(.48, .42, .1, gd, .02, 1); q.box(.1, .42, .48, gd, .02, 1); }); },
    sword: g => { const m = C(0xc7d3e6); g.at(0, 1.05, 0, q => q.box(.3, 1.9, .1, m, .04, 1)); g.at(0, 1.05, 0, q => q.box(.08, 1.8, .13, dk(m, 1.15), .02, 1)); g.at(0, 2.06, 0, q => q.box(.98, .17, .22, gd, .05, 1)); g.at(0, 2.42, 0, q => { q.box(.17, .6, .17, red, .04, 1); q.at(0, .36, 0, v => v.ball(.15, .15, .15, gd, 8)); }); for (let i = 0; i < 7; i++) { const a = i * .9; g.at(Math.sin(a) * .42, .08, Math.cos(a) * .36, q => q.ball(.2, .17, .2, C(0x8d8392), 6)); } },
    shard: g => { const c = C(0x7ff0c4); for (const [x, z, h, a] of [[0, 0, .8, .1], [.2, .06, .5, -.35], [-.18, .08, .46, .4]]) g.at(x, .02, z, q => rot(q, 0, 0, a, v => v.lathe([[0, h], [.13, h * .55], [.1, 0]], [dk(c, 1.3), c, dk(c, .8)], 5))); },
    rock: g => { g.ball(.95, .85, .95, C(0x4a4f6b), 7); for (let i = 0; i < 6; i++) { const a = i * 1.9; g.at(Math.sin(a) * .7, Math.cos(i * 1.1) * .55, Math.cos(a) * .7, q => q.ball(.24, .22, .24, C(0x7ff0c4), 5)); } },
    beam: g => { const c = C(0x7dffd2), n = 18; for (const [r0, y0, r1, y1, k] of [[2.6, .04, 2.3, .04, 1], [2.6, .04, 2.75, 1.1, .7]]) { const o = g.p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU; g.v(Math.sin(a) * r0, y0, Math.cos(a) * r0, 0, 1, 0, dk(c, k)); g.v(Math.sin(a) * r1, y1, Math.cos(a) * r1, 0, 1, 0, dk(c, k)); } if (y1 < .1) for (let i = 0; i < n; i++) { const q = o + i * 2; g.i.push(q, q + 1, q + 3, q, q + 3, q + 2, q, q + 3, q + 1, q, q + 2, q + 3); } } },
    ring: g => { const n = 26, o = g.p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU; for (const r of [.86, 1]) g.v(Math.sin(a) * r, .03, Math.cos(a) * r, 0, 1, 0, gd); } for (let i = 0; i < n; i++) { const k = o + i * 2; g.i.push(k, k + 1, k + 3, k, k + 3, k + 2); } },
    hole: g => { const n = 11, dp = C(0x2f7fb0), o = g.p.length / 3; g.v(0, .035, 0, 0, 1, 0, dp); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1.15 + Math.sin(i * 2.7) * .22; g.v(Math.sin(a) * r, .035, Math.cos(a) * r, 0, 1, 0, dk(dp, 1.3)); } for (let i = 0; i < n; i++) g.i.push(o, o + 1 + i, o + 1 + (i + 1) % n); for (let i = 0; i < 9; i++) { const a = i * .7, r = 1.35 + (i % 3) * .14; g.at(Math.sin(a) * r, .06, Math.cos(a) * r, q => rot(q, .25 * Math.cos(a), a, -.25 * Math.sin(a), v => v.box(.42, .16, .3, C(0xdff4ff), .05, 1))); } },
  };
  WON.mesh = (V, k) => V.M['won_' + k] || (V.M['won_' + k] = (() => { const g = new Geo(); MESH[k](g); return V.g.mesh(g, { cast: !['ring', 'hole', 'rune', 'beam'].includes(k) }); })()); WON.MESH = MESH;
  const vis = (V, x, z) => Math.abs(x - V.cam.x) < V.hw * 1.5 + 3 && z > V.cam.z - 30 && z < V.cam.z + 14;
  /* 共用：地上的東西（箱子、魚） */
  WON.drawLoot = (V, w, t) => { const X = V.x, G = V.g; for (const v of w.loot) { if (!vis(V, v.x, v.z)) continue; const f = v.life - v.t < 4 && Math.sin(t * 14) < -.2; if (f) continue; const pop = Math.min(1, v.t * 3); if (v.k === 'rune') { X.reset().move(v.x, 0, v.z).ry(t * .5).scale(pop * (1 + .03 * Math.sin(t * 5))); G.draw(WON.mesh(V, 'rune'), X, 1, 1, 1, .8); if (v.h > 0) { const k = v.h / v.hold; for (let i = 0; i < 2; i++) { const a = R() * TAU; V.part({ x: v.x + Math.sin(a) * 1.55, y: .1, z: v.z + Math.cos(a) * 1.55, vy: 1.5 + k * 4, k: 12, s: .2 + k * .2, c: [.45, 1, .9], life: .6, add: .4 }); } X.reset().move(v.x, .02, v.z).scale(1.5 * k); G.draw(WON.mesh(V, 'ring'), X, .5, 1.1, 2.6, .9); } continue; }
      if (v.k === 'mound' || v.k === 'sword') { const k = v.h > 0 ? v.h / v.hold : 0, j = k ? Math.sin(t * 40) * .05 : 0; X.reset().move(v.x + j, (v.k === 'sword' ? k * .7 : -k * .2) - (1 - pop) * 1.2, v.z).ry(v.k === 'sword' ? .25 : v.i).scale(1.1); G.draw(WON.mesh(V, v.k), X, 1, 1, 1, .1 + .1 * Math.sin(t * 4)); if (k && R() < .6) V.part({ x: v.x + (R() - .5), y: .3, z: v.z + (R() - .5), vx: (R() - .5) * 3, vy: 3, vz: (R() - .5) * 3, g: 10, k: 10, s: .25, c: v.k === 'sword' ? [1, .9, .6] : [.85, .66, .45], life: .6 }); }
      else if (v.k === 'cone') { const f = Math.min(1, v.t / .8), y = 9 * (1 - f * f); X.reset().move(v.x, y + (f >= 1 ? Math.abs(Math.sin(Math.min(3.14, (v.t - .8) * 7))) * .5 : 0), v.z).ry(v.i).rz(f < 1 ? v.t * 6 : .18).scale(1.55); G.draw(WON.mesh(V, 'cone'), X, 1, 1, 1, .08); }
      else if (v.k === 'plume') { X.reset().move(v.x, .8 + Math.sin(v.t * 2.4 + v.i) * .3, v.z).ry(v.t * 1.1 + v.i).rz(Math.sin(v.t * 3) * .5).scale(1.3 * pop); G.draw(WON.mesh(V, 'plume'), X, 1, 1, 1, .3); }
      else if (v.k === 'lamp') { X.reset().move(v.x, 2.5 + Math.sin(t * 1.6 + v.i) * .25, v.z).ry(t * .4).scale(1.25 * pop); G.draw(WON.mesh(V, 'lamp'), X, 1, 1, 1, .45); }
      else if (v.k === 'fish') { const h = Math.abs(Math.sin(v.t * 5.2 + v.i)) * (v.t < .8 ? 1.6 : .55) + .25; X.reset().move(v.x, h, v.z).ry(v.a).rx(Math.cos(v.t * 5.2 + v.i) * .7).rz(Math.sin(v.t * 17 + v.i) * .35).scale(1.35 * pop); G.draw(WON.mesh(V, 'fish'), X, 1, 1, 1, .12); } else { X.reset().move(v.x, (1 - pop) * 1.6 + Math.max(0, Math.sin(t * 3 + v.i)) * .1, v.z).ry(v.i * 1.1 - .5).scale(1.05); G.draw(WON.mesh(V, v.k), X, 1, 1, 1, .08 + .08 * Math.sin(t * 5)); } X.reset().move(v.x, 0, v.z).scale((v.k === 'shard' || v.k === 'cone' ? .75 : 1.15) + .1 * Math.sin(t * 4 + v.i)); G.draw(WON.mesh(V, 'ring'), X, 1, 1, 1, .7); } };
  WON.list.volc.draw = (V, S, w, t) => {
    const X = V.x, G = V.g, c = Lay.now.cells.field, ox = c.x, oz = c.z - c.h / 2 - 13; if (w.on > 0) { const y = 15; for (let i = 0; i < 2; i++) V.part({ x: ox + (R() - .5) * 3, y, z: oz, vx: (R() - .5) * 9, vy: 7 + R() * 9, vz: 3 + R() * 9, g: 13, k: 12, s: .35 + R() * .5, c: [1, .45 + R() * .35, .12], life: 1.9, add: .5 }); if (R() < .5) V.part({ x: ox + (R() - .5) * 4, y: y + 2, z: oz, vx: (R() - .5) * 2, vy: 3, vz: 0, k: 10, s: 1.6, grow: 2.4, c: [.35, .27, .3], a: .6, life: 2.2 }); if (R() < .4) { const x = V.cam.x + (R() - .5) * V.hw * 2.4, z = V.cam.z + (R() - .7) * 16; V.part({ x, y: 7, z, vx: .6, vy: -3.4, vz: .8, k: 12, s: .3, c: [1, .55, .16], life: 1.9, add: .6 }); } if (w.k < .4) V.cam.shake = Math.max(V.cam.shake, .16); }
    for (const it of S.items) if (it.roast && !it.dead && vis(V, it.x, it.z)) { X.reset().move(it.x, it.y + .02, it.z).ry(it.rot); if (!it.rest) X.rx(it.t * 9 + it.tilt); X.scale(1.22); G.draw(WON.mesh(V, 'steak'), X, 1, 1, 1, .16); if (it.rest && R() < .012) V.part({ x: it.x, y: .3, z: it.z, vy: .9, k: 10, s: .3, grow: .6, c: [1, .95, .85], a: .5, life: .9 }); } };
  /* 海水抬高：camps.js 的海面會跟著 V.tide */
  WON.list.ship.draw = (V, S, w, t) => { V.tide = w.on > 0 ? Math.sin(Math.min(1, w.k / 9) * Math.PI) : 0; if (w.on > 0 && R() < .5) { const k = Lay.cell(S.p.x, S.p.z), q = Lay.now.cells[k], a = R() * TAU; let x = S.p.x, z = S.p.z; for (let i = 0; i < 40 && Lay.sd(q, x, z) < .7; i++) { x += Math.sin(a) * .6; z += Math.cos(a) * .6; } if (vis(V, x, z)) for (let i = 0; i < 5; i++) V.part({ x: x + (R() - .5) * 1.4, y: .2, z: z + (R() - .5) * 1.4, vx: -Math.sin(a) * 2.2, vy: 2.6 + R() * 2, vz: -Math.cos(a) * 2.2, g: 8, k: 10, s: .3 + R() * .3, c: [.88, .97, 1], a: .8, life: .8 }); } WON.drawLoot(V, w, t); };
  WON.list.spa.draw = (V, S, w, t) => { if (w.cd <= 0) for (const z of Lay.now.zones || []) if (z.k === 'warm' && vis(V, z.x, z.z)) { const X = V.x; X.reset().move(z.x, 0, z.z).scale(Math.min(z.w, z.h) * .42 * (1 + .06 * Math.sin(t * 3))); V.g.draw(WON.mesh(V, 'ring'), X, 1, 1, 1, .8); if (R() < .3) V.part({ x: z.x + (R() - .5) * z.w * .7, y: .2, z: z.z + (R() - .5) * z.h * .7, vy: 1.5, k: 10, s: .9, grow: 1.1, c: [1, 1, 1], a: .45, life: 2 }); } if (w.buff > 0 && R() < .25) { const p = S.p; V.part({ x: p.x + (R() - .5) * .8, y: .8 + R(), z: p.z + (R() - .5) * .8, vy: 1.3, k: 10, s: .35, grow: .6, c: [1, .8, .62], a: .6, life: .8 }); } };
  WON.list.lake.draw = (V, S, w, t) => { const h = w.h; if (h && w.loot.length) { const X = V.x; X.reset().move(h.x, 0, h.z).scale(Math.min(1, (w.on ? w.k : 9) * 3)); V.g.draw(WON.mesh(V, 'hole'), X); if (w.on > 0 && R() < .6) for (let i = 0; i < 3; i++) V.part({ x: h.x, y: .3, z: h.z, vx: (R() - .5) * 5, vy: 4 + R() * 3, vz: (R() - .5) * 5, g: 12, k: 10, s: .25, c: [.75, .93, 1], a: .9, life: .8 }); } WON.drawLoot(V, w, t); };
  const L = WON.list, rain = (V, n, c, o = {}) => { for (let i = 0; i < n; i++) V.part({ x: V.cam.x + (R() - .5) * V.hw * 2.6, y: o.y || 5, z: V.cam.z + (R() - .65) * 17, vx: (R() - .5) * .8, vy: o.vy || -1.6, vz: 0, k: 12, s: .2 + R() * .16, c, life: 1.8, add: .5, a: .9, ...o.p }); }, near = (S, f) => { for (const w of S.workers || []) f(w); };
  for (const k of ['wood', 'ruin', 'bone', 'fest', 'blade']) L[k].draw = (V, S, w, t) => WON.drawLoot(V, w, t);
  /* 極光：天上垂下來的光帶，用會動的光點排成 */
  const aur = (V, t) => { for (let i = 0; i < 4; i++) { const x = V.cam.x + (R() - .5) * V.hw * 2.6, q = Math.sin(x * .45 + t * .8); V.part({ x, y: 4.5 + q * .8, z: V.cam.z - 11 + q * 1.8, vy: .7, k: 10, s: 1.1 + R() * .7, grow: .7, c: q > 0 ? [.45, 1, .78] : [.62, .6, 1], a: .32, life: 1.3, add: .5 }); } };
  L.dawn.draw = (V, S, w, t) => { if (w.on > 0) { aur(V, t); if (R() < .3) rain(V, 1, [.6, 1, .85]); } };
  L.auro.draw = (V, S, w, t) => { if (!(w.on > 0) || !w.b) return; const X = V.x, b = w.b; X.reset().move(b.x, 0, b.z).ry(t * .3).scale(1 + .03 * Math.sin(t * 4)); V.g.draw(WON.mesh(V, 'beam'), X, 1, 1, 1, .9); for (let i = 0; i < 3; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 2.4; V.part({ x: b.x + Math.sin(a) * d, y: 5.5, z: b.z + Math.cos(a) * d, vy: -4.6, k: 10, s: .5, c: R() < .5 ? [.5, 1, .82] : [.7, .7, 1], a: .5, life: 1.15, add: .5 }); } };
  L.cave.draw = (V, S, w, t) => { if (w.on > 0) { rain(V, R() < .6 ? 1 : 0, R() < .5 ? [1, .55, 1] : [.5, .95, 1], { y: .3, vy: 2.4 }); const p = S.p; if (R() < .4) V.part({ x: p.x + (R() - .5), y: .3, z: p.z + (R() - .5), vy: 2.4, k: 12, s: .25, c: [1, .6, 1], life: .7, add: .5 }); } };
  L.shroom.draw = (V, S, w, t) => { WON.drawLoot(V, w, t); };
  L.storm.draw = (V, S, w, t) => { if (w.on > 0 && R() < .5) rain(V, 2, [.75, .85, 1], { y: 7, vy: -13, p: { life: .6, s: .13 } }); };
  L.cloud.draw = (V, S, w, t) => { WON.drawLoot(V, w, t); if (w.on > 0) for (let i = 0; i < 2; i++) V.part({ x: V.cam.x - V.hw * 1.4 + R() * 3, y: .6 + R() * 2.6, z: V.cam.z + (R() - .65) * 17, vx: 11 + R() * 5, vy: 0, k: 10, s: .22 + R() * .25, c: R() < .25 ? [1, .72, .85] : [1, 1, 1], a: .8, life: 1.1 }); };
  L.star.draw = (V, S, w, t) => { const h = w.h, X = V.x; if (w.on > 0 && h && !w.c) { const k = Math.min(1, w.k / 1.1), y = 13 * (1 - k) + .6; X.reset().move(h.x + 5 * (1 - k), y, h.z - 5 * (1 - k)).rx(w.k * 6).rz(w.k * 4); V.g.draw(WON.mesh(V, 'rock'), X, 1, 1, 1, .4); V.part({ x: h.x + 5 * (1 - k), y, z: h.z - 5 * (1 - k), k: 10, s: .9, c: [.5, 1, .8], a: .7, life: .6, add: .5 }); X.reset().move(h.x, 0, h.z).scale(1.3 + .4 * (1 - k)); V.g.draw(WON.mesh(V, 'ring'), X, .5, 1.3, 2.6, .9); } WON.drawLoot(V, w, t); };
  L.gear.draw = (V, S, w, t) => { if (w.on > 0) { for (const q of [MAP.furnace, MAP.grill]) if (vis(V, q[0], q[1])) V.part({ x: q[0] + (R() - .5), y: 1.8, z: q[1], vx: (R() - .5) * 5, vy: 4, vz: (R() - .5) * 5, g: 11, k: 12, s: .2, c: [1, .75, .3], life: .7, add: .5 }); near(S, u => { if (R() < .06 && vis(V, u.x, u.z)) V.part({ x: u.x, y: .25, z: u.z, vy: .8, k: 10, s: .4, grow: .8, c: [1, .95, .9], a: .55, life: .6 }); }); } };
  { const P = View.prototype, o = P.drawPets; P.drawPets = function (s, t) { o.call(this, s, t); const S = this.sim, d = WON.of(S); if (d && d.draw && S.W && S.W.id === Lay.now.id) d.draw(this, S, S.W, t); }; }
  if (typeof Game !== 'undefined') { const P = Game.prototype, k = ['on', 'event', 'ev'].find(q => P[q]); if (k) { const o = P[k]; P[k] = function (e, d) { const r = o.apply(this, arguments); if (!this.hud) return r; const H = this.hud; if (e === 'wonBolt' && this.view) { this.view.bolt(d.x, d.z, [.8, .9, 1], 2); this.view.cam.shake = Math.max(this.view.cam.shake, .12); this.snd.play('thud', { big: 1 }); } else if (e === 'wonHit' && this.view) { this.view.cam.shake = Math.max(this.view.cam.shake, .25); this.snd.play('blast'); this.view.burst(d.x, .4, d.z, 22, () => ({ vx: (R() - .5) * 9, vy: 3 + R() * 5, vz: (R() - .5) * 9, g: 13, k: 10, s: .4, c: [.55, 1, .85], life: .8 })); } if (e === 'won' && d.cue) { const S = this.sim, k = S.s.camp + ':' + d.name, own = d === WON.list[Lay.now.id]; /* 固定會來的活動：每座營地只講一次 */ if (!own || (this.wonCue !== k && (!d.coin || S.s.sold > 0))) { if (own) this.wonCue = k; H.toast(d.cue, d.icon); this.snd.play('rush'); } } else if (e === 'wonGot') { this.snd.play('coins'); (H.wonF = H.wonF || []).push({ ...d, t: 0 }); if (this.view) this.view.burst(d.x, .6, d.z, 12, () => ({ vx: (R() - .5) * 5, vy: 3 + R() * 3, vz: (R() - .5) * 5, g: 12, k: 12, s: .2, c: [1, .82, .3], life: .7, add: .2 })); } return r; }; } }
  /* 進行中：畫面邊緣染上這個特色的顏色；極光再加上會飄的光帶 */
  const TINT = { dawn: '90,255,190', auro: '110,240,220', cave: '255,110,240', storm: '120,160,255', cloud: '255,255,255', gear: '255,170,60', blade: '255,120,90' };
  const SP = {}, strip = col => { if (SP[col]) return SP[col]; const v = SP[col] = document.createElement('canvas'); v.width = 4; v.height = 64; const x = v.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.8, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 4, 64); return v; };
  WON.sky = (H, c, w, h) => { const S = H.sim, W = S && S.W, id = Lay.now && Lay.now.id, q = TINT[id]; if (!W || !q) return; const on = W.on > 0 ? W.on : 0, bl = id === 'blade' ? W.buff || 0 : on, k = Math.min(1, bl * 1.2, id === 'blade' ? 1 : W.k * 1.5); if (!(k > 0)) return; const tm = S.time || performance.now() / 1000;
    let a = .5 * k * (.85 + .15 * Math.sin(tm * 3)); if (id === 'storm') a = k * (.25 + .5 * Math.pow(Math.max(0, 1 - (W.k % 2) * 2.2), 2)); const e = Math.min(110, w * .24);
    for (const [x0, x1] of [[0, e], [w, w - e]]) { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(Math.min(x0, x1), 0, e, h); }
    if (id === 'dawn') for (let j = 0; j < 3; j++) { const col = ['90,255,190', '120,190,255', '200,130,255'][j], n = 26; for (let i = 0; i < n; i++) { const x = i / n * w, y = 95 + j * 34 + Math.sin(i * .33 + tm * .7 + j * 1.7) * 26 + Math.sin(i * .13 - tm * .4) * 18, l = 120 + 50 * Math.sin(i * .7 + tm * 1.3 + j); c.globalAlpha = .34 * k; c.drawImage(strip(col), x, y - l, w / n + .6, l + 26); } c.globalAlpha = 1; } };
  if (typeof Hud !== 'undefined') { const P = Hud.prototype, o = P.world; P.world = function (c, w, h) { WON.sky(this, c, w, h); o.call(this, c, w, h); const S = this.sim, W = S.W, L = this.wonF || []; if (L.length) { for (const q of L) { q.t += 1 / 60; const v = this.P(q.x, 1.2 + q.t * 1.6, q.z); c.globalAlpha = Math.min(1, (1.3 - q.t) * 2.5); this.I(c, q.c ? 'coin' : 'meat', v[0] - 26, v[1], 22); this.T(c, '+' + fmt(Math.ceil(q.c || q.m)), v[0] - 10, v[1], 18, '#fff', 'left', 900, [INK, 5]); c.globalAlpha = 1; } this.wonF = L.filter(q => q.t < 1.3); }
    /* 箱子在畫面外：邊上放一個小圖示指方向 */
    if (W) for (const v of W.loot) { if (v.k === 'fish') continue; const q = this.P(v.x, .6, v.z), T0 = 190, B0 = h - 260; if (q[0] > 8 && q[0] < w - 8 && q[1] > 60 && q[1] < h - 40) continue; const x = clamp(q[0], 24, w - 24), y = clamp(q[1], T0, B0); c.globalAlpha = .92; c.fillStyle = '#ffc94a'; c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); this.I(c, 'coin', x, y, 22); c.globalAlpha = 1; }
    const d = W && WON.of(S);     if (W) for (const v of W.loot) if (v.hold && v.h > 0) { const q = this.P(v.x, 2.4, v.z), k = v.h / v.hold; c.fillStyle = INK; rr(c, q[0] - 34, q[1] - 7, 68, 14, 7); c.fill(); c.fillStyle = '#ffc94a'; rr(c, q[0] - 31, q[1] - 4, 62 * k, 8, 4); c.fill(); }
    if (d && W.buff > 0 && Lay.now.id !== 'auro') { const p = this.P(S.p.x, 0, S.p.z); this.T(c, d.name + ' ' + Math.ceil(W.buff) + ' 秒', p[0], p[1] + 46, 13, '#ffd9b0', 'center', 900, [INK, 4]); } }; }
  /* 介紹：遷營畫面的最後一句 */
  if (typeof CampRun !== 'undefined' && CampRun.about) { const o = CampRun.about; CampRun.about = function (id) { const a = o.call(this, id), d = WON.list[id]; if (a && d) { a.special = { name: d.name, line: d.line, icon: d.icon }; a.lines = [...a.lines, '特色：' + d.line]; } return a; }; }
}
