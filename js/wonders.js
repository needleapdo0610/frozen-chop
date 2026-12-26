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
    const p = S.p; for (const v of w.loot) { v.t += dt; if (v.move) v.move(v, dt, S); if (v.t > .5 && p.stun <= 0 && Math.hypot(v.x - p.x, v.z - p.z) < v.r) { v.got = 1; WON.gift(S, v.sec, v.x, v.z); } } if (w.loot.some(v => v.got || v.t > v.life)) w.loot = w.loot.filter(v => !v.got && v.t <= v.life);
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

/* ================= 規則接上去 ================= */
{
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, a); }; };
  wrap('load', function (o, a) { this.W = WON.st(); return o.apply(this, a); });
  wrap('step', function (o, a) { const r = o.apply(this, a); WON.step(this, a[0]); return r; });
  wrap('hurt', function (o, a) { const d = this.W && this.W.buff > 0 && WON.of(this); if (d && d.hurt) a[0] *= 1 + (d.hurt - 1) * WON.power; return o.apply(this, a); });
}

/* ================= 畫面 ================= */
if (typeof View !== 'undefined' && typeof CampKit !== 'undefined') {
  const { dk, rot, C } = CampKit, wd = C(0xb9824f), wd2 = C(0x7d5236), gd = C(0xffc94a), red = C(0xe2574c), wt = [1, 1, 1];
  const MESH = {
    crate: g => { g.at(0, .42, 0, q => { q.box(1.05, .8, .85, wd, .06, 1); for (const e of [-1, 1]) { q.at(e * .4, 0, 0, v => v.box(.13, .86, .92, wd2, .03, 1)); } q.at(0, .43, 0, v => v.box(1.12, .1, .92, dk(wd, 1.15), .03, 1)); q.at(0, .08, .46, v => v.box(.26, .28, .08, gd, .03, 1)); }); },
    fish: g => { const b = C(0x5fb8ea), l = C(0xcdeeff); g.at(0, 0, 0, q => { q.ball(.2, .27, .52, b, 9); q.at(0, -.07, .06, v => v.ball(.17, .2, .44, l, 8)); q.at(0, .02, -.6, v => { for (const e of [-1, 1]) v.at(0, e * .16, 0, u => rot(u, e * .7, 0, 0, t => t.box(.06, .34, .2, dk(b, .8), .03, 1))); }); for (const e of [-1, 1]) q.at(e * .17, .09, .32, v => { v.ball(.06, .07, .06, wt, 6); v.at(e * .04, 0, .01, u => u.ball(.035, .045, .04, [.1, .08, .2], 5)); }); }); },
    steak: g => { g.at(0, .06, 0, q => { q.ball(.42, .13, .34, C(0x9a4a22), 10); q.at(0, .07, 0, v => v.ball(.35, .09, .28, C(0xd9772f), 10)); for (const e of [-1, 0, 1]) q.at(e * .15, .15, 0, v => v.box(.05, .03, .42, C(0x5d2a16), .01, 1)); q.at(.36, .05, .08, v => v.ball(.11, .11, .11, C(0xfff1dc), 7)); }); },
    ring: g => { const n = 26, o = g.p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU; for (const r of [.86, 1]) g.v(Math.sin(a) * r, .03, Math.cos(a) * r, 0, 1, 0, gd); } for (let i = 0; i < n; i++) { const k = o + i * 2; g.i.push(k, k + 1, k + 3, k, k + 3, k + 2); } },
    hole: g => { const n = 11, dp = C(0x2f7fb0), o = g.p.length / 3; g.v(0, .035, 0, 0, 1, 0, dp); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1.15 + Math.sin(i * 2.7) * .22; g.v(Math.sin(a) * r, .035, Math.cos(a) * r, 0, 1, 0, dk(dp, 1.3)); } for (let i = 0; i < n; i++) g.i.push(o, o + 1 + i, o + 1 + (i + 1) % n); for (let i = 0; i < 9; i++) { const a = i * .7, r = 1.35 + (i % 3) * .14; g.at(Math.sin(a) * r, .06, Math.cos(a) * r, q => rot(q, .25 * Math.cos(a), a, -.25 * Math.sin(a), v => v.box(.42, .16, .3, C(0xdff4ff), .05, 1))); } },
  };
  WON.mesh = (V, k) => V.M['won_' + k] || (V.M['won_' + k] = (() => { const g = new Geo(); MESH[k](g); return V.g.mesh(g, { cast: k !== 'ring' && k !== 'hole' }); })()); WON.MESH = MESH;
  const vis = (V, x, z) => Math.abs(x - V.cam.x) < V.hw * 1.5 + 3 && z > V.cam.z - 30 && z < V.cam.z + 14;
  /* 共用：地上的東西（箱子、魚） */
  WON.drawLoot = (V, w, t) => { const X = V.x, G = V.g; for (const v of w.loot) { if (!vis(V, v.x, v.z)) continue; const f = v.life - v.t < 4 && Math.sin(t * 14) < -.2; if (f) continue; const pop = Math.min(1, v.t * 3); if (v.k === 'fish') { const h = Math.abs(Math.sin(v.t * 5.2 + v.i)) * (v.t < .8 ? 1.6 : .55) + .25; X.reset().move(v.x, h, v.z).ry(v.a).rx(Math.cos(v.t * 5.2 + v.i) * .7).rz(Math.sin(v.t * 17 + v.i) * .35).scale(1.35 * pop); G.draw(WON.mesh(V, 'fish'), X, 1, 1, 1, .12); } else { X.reset().move(v.x, (1 - pop) * 1.6 + Math.max(0, Math.sin(t * 3 + v.i)) * .1, v.z).ry(v.i * 1.1 - .5).scale(1.05); G.draw(WON.mesh(V, v.k), X, 1, 1, 1, .08 + .08 * Math.sin(t * 5)); } X.reset().move(v.x, 0, v.z).scale(1.15 + .1 * Math.sin(t * 4 + v.i)); G.draw(WON.mesh(V, 'ring'), X, 1, 1, 1, .7); } };
  WON.list.volc.draw = (V, S, w, t) => {
    const X = V.x, G = V.g, c = Lay.now.cells.field, ox = c.x, oz = c.z - c.h / 2 - 13; if (w.on > 0) { const y = 15; for (let i = 0; i < 2; i++) V.part({ x: ox + (R() - .5) * 3, y, z: oz, vx: (R() - .5) * 9, vy: 7 + R() * 9, vz: 3 + R() * 9, g: 13, k: 12, s: .35 + R() * .5, c: [1, .45 + R() * .35, .12], life: 1.9, add: .5 }); if (R() < .5) V.part({ x: ox + (R() - .5) * 4, y: y + 2, z: oz, vx: (R() - .5) * 2, vy: 3, vz: 0, k: 10, s: 1.6, grow: 2.4, c: [.35, .27, .3], a: .6, life: 2.2 }); if (R() < .4) { const x = V.cam.x + (R() - .5) * V.hw * 2.4, z = V.cam.z + (R() - .7) * 16; V.part({ x, y: 7, z, vx: .6, vy: -3.4, vz: .8, k: 12, s: .3, c: [1, .55, .16], life: 1.9, add: .6 }); } if (w.k < .4) V.cam.shake = Math.max(V.cam.shake, .16); }
    for (const it of S.items) if (it.roast && !it.dead && vis(V, it.x, it.z)) { X.reset().move(it.x, it.y + .02, it.z).ry(it.rot); if (!it.rest) X.rx(it.t * 9 + it.tilt); X.scale(1.22); G.draw(WON.mesh(V, 'steak'), X, 1, 1, 1, .16); if (it.rest && R() < .012) V.part({ x: it.x, y: .3, z: it.z, vy: .9, k: 10, s: .3, grow: .6, c: [1, .95, .85], a: .5, life: .9 }); } };
  /* 海水抬高：camps.js 的海面會跟著 V.tide */
  WON.list.ship.draw = (V, S, w, t) => { V.tide = w.on > 0 ? Math.sin(Math.min(1, w.k / 9) * Math.PI) : 0; if (w.on > 0 && R() < .5) { const k = Lay.cell(S.p.x, S.p.z), q = Lay.now.cells[k], a = R() * TAU; let x = S.p.x, z = S.p.z; for (let i = 0; i < 40 && Lay.sd(q, x, z) < .7; i++) { x += Math.sin(a) * .6; z += Math.cos(a) * .6; } if (vis(V, x, z)) for (let i = 0; i < 5; i++) V.part({ x: x + (R() - .5) * 1.4, y: .2, z: z + (R() - .5) * 1.4, vx: -Math.sin(a) * 2.2, vy: 2.6 + R() * 2, vz: -Math.cos(a) * 2.2, g: 8, k: 10, s: .3 + R() * .3, c: [.88, .97, 1], a: .8, life: .8 }); } WON.drawLoot(V, w, t); };
  WON.list.spa.draw = (V, S, w, t) => { if (w.cd <= 0) for (const z of Lay.now.zones || []) if (z.k === 'warm' && vis(V, z.x, z.z)) { const X = V.x; X.reset().move(z.x, 0, z.z).scale(Math.min(z.w, z.h) * .42 * (1 + .06 * Math.sin(t * 3))); V.g.draw(WON.mesh(V, 'ring'), X, 1, 1, 1, .8); if (R() < .3) V.part({ x: z.x + (R() - .5) * z.w * .7, y: .2, z: z.z + (R() - .5) * z.h * .7, vy: 1.5, k: 10, s: .9, grow: 1.1, c: [1, 1, 1], a: .45, life: 2 }); } if (w.buff > 0 && R() < .25) { const p = S.p; V.part({ x: p.x + (R() - .5) * .8, y: .8 + R(), z: p.z + (R() - .5) * .8, vy: 1.3, k: 10, s: .35, grow: .6, c: [1, .8, .62], a: .6, life: .8 }); } };
  WON.list.lake.draw = (V, S, w, t) => { const h = w.h; if (h && w.loot.length) { const X = V.x; X.reset().move(h.x, 0, h.z).scale(Math.min(1, (w.on ? w.k : 9) * 3)); V.g.draw(WON.mesh(V, 'hole'), X); if (w.on > 0 && R() < .6) for (let i = 0; i < 3; i++) V.part({ x: h.x, y: .3, z: h.z, vx: (R() - .5) * 5, vy: 4 + R() * 3, vz: (R() - .5) * 5, g: 12, k: 10, s: .25, c: [.75, .93, 1], a: .9, life: .8 }); } WON.drawLoot(V, w, t); };
  { const P = View.prototype, o = P.drawPets; P.drawPets = function (s, t) { o.call(this, s, t); const S = this.sim, d = WON.of(S); if (d && d.draw && S.W && S.W.id === Lay.now.id) d.draw(this, S, S.W, t); }; }
  if (typeof Game !== 'undefined') { const P = Game.prototype, k = ['on', 'event', 'ev'].find(q => P[q]); if (k) { const o = P[k]; P[k] = function (e, d) { const r = o.apply(this, arguments); if (!this.hud) return r; const H = this.hud; if (e === 'won' && d.cue) { H.toast(d.cue, d.icon); this.snd.play('rush'); } else if (e === 'wonGot') { this.snd.play('coins'); (H.wonF = H.wonF || []).push({ ...d, t: 0 }); if (this.view) this.view.burst(d.x, .6, d.z, 12, () => ({ vx: (R() - .5) * 5, vy: 3 + R() * 3, vz: (R() - .5) * 5, g: 12, k: 12, s: .2, c: [1, .82, .3], life: .7, add: .2 })); } return r; }; } }
  if (typeof Hud !== 'undefined') { const P = Hud.prototype, o = P.world; P.world = function (c, w, h) { o.call(this, c, w, h); const S = this.sim, W = S.W, L = this.wonF || []; if (L.length) { for (const q of L) { q.t += 1 / 60; const v = this.P(q.x, 1.2 + q.t * 1.6, q.z); c.globalAlpha = Math.min(1, (1.3 - q.t) * 2.5); this.I(c, q.c ? 'coin' : 'meat', v[0] - 26, v[1], 22); this.T(c, '+' + fmt(Math.ceil(q.c || q.m)), v[0] - 10, v[1], 18, '#fff', 'left', 900, [INK, 5]); c.globalAlpha = 1; } this.wonF = L.filter(q => q.t < 1.3); }
    /* 箱子在畫面外：邊上放一個小圖示指方向 */
    if (W) for (const v of W.loot) { if (v.k === 'fish') continue; const q = this.P(v.x, .6, v.z), T0 = 190, B0 = h - 260; if (q[0] > 8 && q[0] < w - 8 && q[1] > 60 && q[1] < h - 40) continue; const x = clamp(q[0], 24, w - 24), y = clamp(q[1], T0, B0); c.globalAlpha = .92; c.fillStyle = '#ffc94a'; c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); this.I(c, 'coin', x, y, 22); c.globalAlpha = 1; }
    const d = W && WON.of(S); if (d && W.buff > 0) { const p = this.P(S.p.x, 0, S.p.z); this.T(c, d.name + ' ' + Math.ceil(W.buff) + ' 秒', p[0], p[1] + 46, 13, '#ffd9b0', 'center', 900, [INK, 4]); } }; }
  /* 介紹：遷營畫面的最後一句 */
  if (typeof CampRun !== 'undefined' && CampRun.about) { const o = CampRun.about; CampRun.about = function (id) { const a = o.call(this, id), d = WON.list[id]; if (a && d) { a.special = { name: d.name, line: d.line, icon: d.icon }; a.lines = [...a.lines, '特色：' + d.line]; } return a; }; }
}
