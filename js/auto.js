/* 砍到天荒地凍 — 自動武器：六種機器，各自進化四階（連發弩→機槍、火罐→火箭筒、冰鏡→雷射……）
   放在 game.js 之後、main.js 之前載入。這個檔案自己把規則、畫面、聲音接到現有的類別上，其他檔案不用改。
   要調整體強弱只動 AUTO.power；要調價格只動 AUTO.price。 */
'use strict';

const AUTO = {
  power: .5,      // 全部機器的傷害總開關
  price: 1,      // 全部機器的價格總開關
  away: .3,      // 你不在前線打的時候，機器剩幾成傷害
  back: 4,       // 你停手幾秒後算不在前線
  hush: 2.5,     // 你被打中，機器停火幾秒
  scale: .98,    // 機器畫多大
};
/* need=第幾隻巨獸後解鎖、進化；spot=[左右, 離營門邊多遠, 離營門線多遠]，都從地圖的營門算，地圖放大會跟著走。
   想自己指定位置，在 MAP 加 auto: { gat: [x, z], ... } 就會改用那裡 */
AUTO.list = [
  { id: 'gat', names: ['連發弩', '齒輪連弩', '機槍', '六管機槍'], need: [12, 30, 55, 85], spot: [1, 1.5, -3.55], col: 0xffc233, base: 2500, eb: [150e3, 7], a: .16,
    eff: '提高連發弩傷害', desc: '越打越快，換一隻就重新熱機', good: '越打越快', bad: '換一隻就要重新熱機', ev: '每秒射更多發', hat: 'hatSmith', rate: [1, 1.35, 1.8, 2.4] },
  { id: 'rok', names: ['火罐投石機', '火罐砲', '火箭筒', '六連火箭'], need: [20, 40, 68, 100], spot: [-1, 1.5, -3.55], col: 0xff7a45, base: 15e3, eb: [400e3, 5.3], a: .16,
    eff: '提高火罐投石機傷害', desc: '滿血時最痛，但 8 秒才一發', good: '巨獸血多時最痛', bad: '8 秒才一發', ev: '爆炸更痛', hat: 'hatMine', boom: [1, 1.4, 2, 2.8] },
  { id: 'hok', names: ['鉤肉弩', '雙鉤弩', '電動魚叉', '磁力鉤爪'], need: [28, 50, 80, 115], spot: [-1, 3.15, -4.8], col: 0x2fb3a4, base: 50e3, eb: [1e6, 4.2], a: .06, p: 1.2,
    eff: '提高鉤到的肉價值', desc: '一直鉤肉下來，但幾乎不痛', good: '一直鉤肉下來', bad: '幾乎不痛', ev: '一次多鉤兩片', hat: 'hatHaul', n: [3, 5, 7, 9] },
  { id: 'bal', names: ['重弩', '鋼臂重弩', '電磁弩', '雷神軌道弩'], need: [36, 62, 95, 130], spot: [1, 3.15, -4.85], col: 0x9a7bff, base: 150e3, eb: [2.5e6, 3.5], a: .16,
    eff: '提高重弩傷害', desc: '專打獸王，普通巨獸只有一半', good: '專打獸王', bad: '打普通巨獸只有一半', ev: '打獸王更痛', hat: 'hatHelm', boss: [2.2, 2.8, 3.5, 4.4] },
  { id: 'fro', names: ['冰霜投石機', '急凍砲', '冷凍噴射器', '暴風雪塔'], need: [44, 70, 104, 145], spot: [-1, 1.35, -5.75], col: 0x6fdcff, base: 350e3, eb: [3.5e6, 3.5], a: 0,
    eff: '凍住時你打得更痛', desc: '你要親手打，它自己不痛', good: '凍住巨獸，你打得更痛', bad: '自己幾乎不痛', ev: '凍得更久', hat: 'hatBean', sec: [3, 4, 5, 6.5] },
  { id: 'las', names: ['聚光冰鏡', '水晶光炮', '雷射', '三稜雷射'], need: [52, 68, 88, 160], spot: [1, 1.35, -5.8], col: 0xff5fc8, base: 800e3, eb: [3e6, 4.5], a: .16,
    eff: '提高光束傷害', desc: '你一直打才會充能，停手就熄', good: '你一直打，它就發光束', bad: '你一停手就熄掉', ev: '光束照更久', hat: 'hatCour', sec: [1.6, 2.2, 3, 4] },
];
/* 弩系排在右邊，蓋了瞭望台才有；投石系排在左邊，蓋了投石機才有（也不會壓到投石機的踏板） */
AUTO.open = (s, m) => !!s.pads[m.spot[0] > 0 ? 'tower' : 'cata'] && s.stage >= m.need[0];
AUTO.by = Object.fromEntries(AUTO.list.map(m => [m.id, m]));

/* ---------- 升級項目：格式跟 data.js 的 UPS 一樣，sec: 'auto' 是「武器」分頁的第二區 ---------- */
AUTO.tab = Math.max(3, TABS.indexOf('武器')); // 還沒有「武器」分頁時先放在「生意」
{
  const lift = (a, p = 1.25) => l => l ? 1 + a * Math.pow(l - 1, p) : 0; // 強度：等級的 1.2 ~ 1.25 次方，跟全遊戲一樣慢慢往上彎
  for (const m of AUTO.list) {
    const gate = s => AUTO.open(s, m), f = m.id === 'fro' ? l => l ? .3 + .04 * Math.pow(l - 1, 1.2) : 0 : lift(m.a, m.p);
    const show = m.id === 'fro' ? v => v ? '你的傷害 +' + Math.round(v * 100) + '%' : '還沒架' : m.id === 'hok' ? v => v ? '每片肉 ×' + v.toFixed(2) : '還沒架' : v => v ? '傷害 ' + mul(v) : '還沒架';
    UPS.push({ id: 'm' + m.id, au: m.id, sec: 'auto', tab: AUTO.tab, cur: 'coin', name: m.names[0], eff: m.eff, desc: m.desc, icon: 'm' + m.id, get base() { return m.base * AUTO.price; }, c: [.5, 3.5], f, show, req: gate });
    UPS.push({ id: 'e' + m.id, au: m.id, evo: true, one: 1, sec: 'auto', tab: AUTO.tab, cur: 'coin', name: m.names[0] + '進化', eff: '進化：' + m.ev, desc: '換新造型', icon: 'e' + m.id, get base() { return m.eb[0] * AUTO.price; }, g: m.eb[1], max: 3, f: l => l, show: v => m.names[v], req: s => gate(s) && !!s.up['m' + m.id] && ((s.up['e' + m.id] || 0) >= 3 || s.stage >= m.need[(s.up['e' + m.id] || 0) + 1]) });
    const w = TABS[AUTO.tab] === '武器' ? 3.3 : 1; /* 推薦會把「武器」分頁裡沒拿在手上的打三折，這裡補回來 */ GAIN['m' + m.id] = [m.id === 'hok' ? 'm' : 'a', .14 * w]; GAIN['e' + m.id] = [m.id === 'hok' ? 'm' : 'a', .2 * w];
    for (const k of ['m', 'e']) upById[k + m.id] = UPS.find(u => u.id === k + m.id);
  }
}

/* ---------- 規則 ---------- */
Object.assign(AUTO, {
  /* 這局的機器狀態，不進存檔；存檔只有升級等級 */
  of(S) { return S.au || (S.au = { m: Object.fromEntries(AUTO.list.map(m => [m.id, { t: m.id === 'gat' ? 0 : 2, h: 0, c: 0, f: 0, rec: 9, sum: 0, st: 0, sp: 0 }])), q: [], last: -99, hush: 0, frz: 0, beast: null }); },
  has(S, id) { return S.lv('m' + id) > 0; },
  tier(S, id) { return Math.min(3, S.lv('e' + id)); },
  /* 位置：MAP.auto 有指定就用；沒有就排在巨獸南邊兩側（跟著 MAP.beast 走），碰到踏板、建築或出了戰場就往旁邊讓 */
  spot(m) {
    if (AUTO.ring()) return MAP.auto[m.id]; const o = MAP.auto && MAP.auto[m.id]; if (o) return o; const B = MAP.beast, k = AUTO._k; if (!k || k[0] !== B[0] || k[1] !== B[1] || k[2] !== MAP.gateZ || k[3] !== MAP.cata[0] || k[4] !== MAP.tower[0]) AUTO.place(); return AUTO._at[m.id];
  },
  /* 有幾台就平均分成幾份，圍在圓形戰場邊上。讓開路口、巨獸進場的路、瞭望塔、投石機和建築 */
  ring() {
    const S = AUTO.S; if (!S || typeof Lay === 'undefined' || !Lay.now || !MAP.gates || MAP.gi === undefined) return false; const P = S.s.pads, own = AUTO.list.filter(m => S.lv('m' + m.id) > 0), key = [Lay.ver, MAP.gi, !!P.tower, !!P.cata, own.map(m => m.id)].join(); if (MAP.auto && MAP.auto._k === key) return true;
    const g = MAP.gates[MAP.gi], q = Lay.now.cells[g.cell], B = MAP.beast, d = (a, x, z) => Math.hypot(a[0] - x, a[1] - z), F = Object.values(Lay.now.fac || {}).flatMap(v => typeof v[0] === 'number' ? [v] : v), W = [...Lay.now.links.filter(l => l.a === g.cell || l.b === g.cell), ...Lay.roadsOf(Lay.now)], at = a => [q.x + Math.sin(a) * (q.w / 2 - 2.7), q.z + Math.cos(a) * (q.h / 2 - 2.7)];
    const ok = a => { const [x, z] = at(a); return !(z < B[1] && Math.abs(x - B[0]) < 3.6) && d(MAP.tower, x, z) > 2.7 && d(MAP.cata, x, z) > 3 && d(MAP.muster, x, z) > 2.4 && F.every(v => d(v, x, z) > 2.9) && PADS.every(p => d(p.at, x, z) > 2) && W.every(l => Lay.sl(l, x, z) > 1.3); };
    const N = 180, st = TAU / N, free = Array.from({ length: N }, (_, i) => ok(i * st)), n = Math.max(1, own.length); let best = null, bs = 1e9;
    for (let o = 0; o < Math.ceil(N / n); o++) { let s = 0; const L = []; for (let i = 0; i < n; i++) { const c = o + i * N / n; let f = null; for (let k = 0; k < N / n * .48 && f === null; k++) for (const e of [1, -1]) if (free[((Math.round(c + e * k) % N) + N) % N]) { f = Math.round(c + e * k); s += k * k; break; } if (f === null) { f = Math.round(c); s += 4000; } L.push(f * st); } /* 兩側對稱好看一點；只有一兩台時放在前面，看得到 */ s += n < 3 ? L.reduce((a, v) => a + (1 - Math.cos(v)) * 40, 0) : Math.abs(L.reduce((a, v) => a + Math.sin(v), 0)) * 6; if (s < bs) { bs = s; best = L; } }
    best.sort((a, b) => Math.cos(b) - Math.cos(a)); const A = { _k: key }; AUTO.list.forEach(m => { const i = own.indexOf(m); A[m.id] = at(best[i < 0 ? 0 : i]).map(v => Math.round(v * 20) / 20); }); Object.defineProperty(A, '_k', { enumerable: false }); MAP.auto = A; S._ac = null; return true;
  },
  side(m) { return AUTO.spot(m)[0] >= MAP.beast[0] ? 1 : -1; },
  place() {
    const B = MAP.beast, put = [], own = typeof Lay !== 'undefined' && Lay.region, bad = [...PADS.map(p => [...p.at, 1.1]), [...MAP.cata, 1.9], [...MAP.tower, 1.7]]; AUTO._k = [B[0], B[1], MAP.gateZ, MAP.cata[0], MAP.tower[0]]; AUTO._at = {};
    const ok = (x, z) => bad.every(q => Math.hypot(q[0] - x, q[1] - z) >= q[2]) && put.every(q => Math.hypot(q[0] - x, q[1] - z) >= 1.95) && Math.hypot(x - B[0], z - B[1]) > 6.6 && (!own || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(e => Lay.region(x + e[0], z + e[1]) === 0));
    for (const m of AUTO.list) { const x0 = B[0] + m.spot[0] * (3 + m.spot[1]), z0 = B[1] + 12 + m.spot[2]; let b = [x0, z0]; for (let i = 0; i < 240; i++) { const a = i * 2.4, d = .21 * Math.sqrt(i) * (i ? 1 : 0), x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (ok(x, z)) { b = [x, z]; break; } } AUTO._at[m.id] = b; put.push(b); }
  },
  front(p) { return typeof Lay !== 'undefined' && Lay.inF ? Lay.inF(p) : p.z < MAP.gateZ; },
  /* 你在前線打：機器全力。離開或停手：剩三成 */
  lead(S) { return S.time - AUTO.of(S).last < AUTO.back && AUTO.front(S.p); },
  /* 一份傷害：你的攻擊力和隊員攻擊力各算一半（相乘開根號），升哪邊都有用 */
  unit(S) { return AUTO.power * Math.sqrt(S.st.pd * S.ad()) * (AUTO.lead(S) ? 1 : AUTO.away); },
  /* 打在巨獸朝機器那一側 */
  aim(S, m, j = .3) { const s = S.b.size, p = AUTO.spot(m), a = Math.atan2(p[0] - MAP.beast[0], p[1] - MAP.beast[1]) + (R() - .5) * j; return [MAP.beast[0] + Math.sin(a) * 2.8 * s, (2.2 + (R() - .5) * j * 2) * s, MAP.beast[1] + Math.cos(a) * 3.1 * s]; },
  muz(m, y = 1.35, d = 1.1) { const [x, z] = AUTO.spot(m), a = Math.atan2(MAP.beast[0] - x, MAP.beast[1] - z); return [x + Math.sin(a) * d, y, z + Math.cos(a) * d]; },
  /* 小傷害不讓巨獸一直閃白、一直縮，出手動作和紅圈才看得清楚 */
  hit(S, id, d, at, soft) {
    const b = S.b; if (b.st !== 'on') return; const q = AUTO.of(S).m[id], f = b.flash, p = b.punch, h = b.hp; S.hurt(d, at[0], at[2], 10); if (S.b === b) { b.flash = Math.max(f, soft ? .12 : .5); b.punch = Math.max(p, soft ? 0 : .3); }
    q.sum += h - Math.max(0, b.hp); q.at = at; if (!soft) AUTO.say(S, id);
  },
  say(S, id) { const q = AUTO.of(S).m[id]; if (q.sum > 0) S.ev('au', { k: 'num', id, d: q.sum, at: q.at }); q.sum = 0; },
  step(S, dt) {
    const A = AUTO.of(S), b = S.b, on = b.st === 'on', st = S.st, fz = S.frenzy > 0 ? 1.4 : 1; if (A.beast !== b) { A.beast = b; A.frz = 0; A.m.gat.h = 0; A.m.las.f = 0; }
    A.hush = Math.max(0, A.hush - dt); A.frz = Math.max(0, A.frz - dt); const go = on && A.hush <= 0, U = AUTO.unit(S);
    for (const m of AUTO.list) {
      const lv = S.lv('m' + m.id), q = A.m[m.id]; if (!lv) { if (AUTO.open(S.s, m)) AUTO.tell(S, m, 0); continue; } const T = AUTO.tier(S, m.id), F = st['m' + m.id]; q.rec += dt; if (T < 3 && S.s.stage >= m.need[T + 1]) AUTO.tell(S, m, T + 1);
      if (m.id === 'gat') { // 連發：越打越快
        if (!go) { q.sp = Math.max(0, q.sp - dt * 1.5); continue; } q.h = Math.min(1, q.h + dt / 12); const r = (.3 + .7 * q.h) * m.rate[T] * fz; q.sp = Math.min(1, q.h * 1.2); q.dt = (q.dt || 0) + dt; q.t += dt * r * 3.2;
        if (q.t >= 1) { q.t -= 1; if (q.t > 1) q.t = 0; q.rec = 0; q.sd = -(q.sd || 1); const to = AUTO.aim(S, m, .5); S.ev('au', { k: 'gat', T, a: AUTO.muz(m, 1.42, 1.25), b: to, sd: q.sd, h: q.h }); AUTO.hit(S, 'gat', U * 2 * F, to, true); if ((q.st += 1) >= 6) { q.st = 0; AUTO.say(S, 'gat'); } }
      } else if (m.id === 'las') { // 光束：你打才充能
        const me = S.time - A.last < .9; if (q.f > 0) { q.f -= dt; if (S.time - A.last > 1.6 || !go) q.f = 0; q.t += dt; q.rec = 0; if (q.t > .2) { q.t = 0; q.to = AUTO.aim(S, m, 0); AUTO.hit(S, 'las', U * 10 * F, q.to, true); } if (q.f <= 0) { q.f = 0; q.c = 0; AUTO.say(S, 'las'); } }
        else if (go && me) { q.c = Math.min(1, q.c + dt * fz / 5); if (q.c >= 1) { q.f = m.sec[T]; q.t = 0; q.to = AUTO.aim(S, m, 0); S.ev('au', { k: 'las', T, sec: q.f }); } }
      } else {
        q.t -= dt * fz * (go ? 1 : 0); if (q.t > 0 || !go) continue; const to = AUTO.aim(S, m), from = AUTO.muz(m, 1.5, 1.0); q.rec = 0;
        if (m.id === 'rok') { q.t = 8; const n = T === 3 ? 6 : 1; for (let i = 0; i < n; i++) A.q.push({ id: 'rok', T, i, a: n > 1 ? [from[0] + (i % 3 - 1) * .24, from[1] + (i > 2 ? .2 : -.05), from[2]] : from, b: n > 1 ? AUTO.aim(S, m, .9) : to, t: -i * .11, d: [.95, .75, .55, .6][T], h: [4.2, 3.4, .5, 1.6][T], dmg: 34 * m.boom[T] * F / n, last: i === n - 1 }); }
        if (m.id === 'bal') { q.t = 5; A.q.push({ id: 'bal', T, a: from, b: to, t: 0, d: T > 1 ? .07 : .24, h: 0, dmg: 60 * (b.info.boss ? m.boss[T] : .5) * F }); }
        if (m.id === 'hok') { q.t = 5; const n = T === 1 ? 2 : 1; for (let i = 0; i < n; i++) A.q.push({ id: 'hok', T, i, a: from, b: n > 1 ? AUTO.aim(S, m, .9) : to, t: -i * .12, d: .34, h: .3, dmg: .6, n: i ? 0 : m.n[T] }); }
        if (m.id === 'fro') { q.t = 12; A.q.push({ id: 'fro', T, a: T === 3 ? [from[0], 2.4, from[2]] : from, b: to, t: 0, d: [.95, .5, .4, .5][T], h: [4, 1.2, 0, 1.5][T], dmg: .6 }); }
        S.ev('au', { k: 'fire', id: m.id, T, a: from, b: to });
      }
    }
    for (const q of A.q) {
      if (q.t === 0 && q.id === 'rok') S.ev('au', { k: 'puff', T: q.T, a: q.a }); const was = q.t; q.t += dt / q.d; if (was < 0 && q.t >= 0 && q.id === 'rok' && q.i) S.ev('au', { k: 'puff', T: q.T, a: q.a }); if (q.t < 1 || q.back) { if (q.back && (q.r += dt / .5) >= 1) { q.dead = true; for (let i = 0; i < q.n; i++) S.item(q.a[0] + (R() - .5) * .8, 1.3, q.a[2] - .4, (R() - .5) * 2, 3 + R() * 2, -1.5 - R() * 2, S.sliceVal() * st.mhok); if (q.n) S.ev('au', { k: 'meat', a: q.a, n: q.n }); } continue; }
      if (q.id === 'hok') { q.back = true; q.r = 0; } else q.dead = true; if (b.st !== 'on') continue;
      const u = AUTO.unit(S); if (q.id === 'fro') { A.frz = AUTO.by.fro.sec[q.T]; A.frz0 = A.frz; } S.ev('au', { k: 'land', id: q.id, T: q.T, at: q.b, i: q.i || 0 }); AUTO.hit(S, q.id, u * q.dmg * (q.id === 'rok' && b.hp > b.max * .6 ? 1.6 : 1), q.b, q.id === 'hok' || q.id === 'fro' || (q.T === 3 && q.id === 'rok' && !q.last));
    }
    if (A.q.some(q => q.dead)) A.q = A.q.filter(q => !q.dead);
  },
  /* 可以架、可以進化的時候提醒一次 */
  tell(S, m, T) { const k = 'au' + m.id + T, s = S.s; if (s.seen[k]) return; s.seen[k] = 1; if (!S.butlerOn && !S.bWait) S.ev('au', { k: 'ready', id: m.id, T }); },
});

/* ---------- 接到規則上 ---------- */
AUTO.wrap = (C, k, f) => { const o = C.prototype[k]; if (typeof o !== 'function') { console.warn('auto.js 找不到 ' + C.name + '.' + k); return; } C.prototype[k] = function (...a) { return f.call(this, o, a); }; };
AUTO.wrap(Sim, 'load', function (o, a) { this.au = null; const r = o.apply(this, a); this.au = null; return r; });
AUTO.wrap(Sim, 'stepPets', function (o, a) { o.apply(this, a); AUTO.step(this, a[0]); });
AUTO.wrap(Sim, 'hurt', function (o, a) { if (a[3] === 0 && this.b.st === 'on') { const A = AUTO.of(this); A.last = this.time; if (A.frz > 0 && this.st.mfro) a[0] *= 1 + this.st.mfro; } return o.apply(this, a); }); // a = [傷害, x, z, 誰打的]；0 = 主角親手
AUTO.wrap(Sim, 'load', function (o, a) { AUTO.S = this; return o.apply(this, a); }); AUTO.wrap(Sim, 'step', function (o, a) { AUTO.S = this; return o.apply(this, a); });
AUTO.wrap(Sim, 'hitPlayer', function (o, a) { AUTO.of(this).hush = AUTO.hush; return o.apply(this, a); });
AUTO.wrap(Sim, 'buy', function (o, a) { const u = a[0], ok = o.apply(this, a); if (ok && u.au) { const l = this.lv(u.id); if (u.evo || l === 1) this.ev('au', { k: u.evo ? 'evo' : 'new', id: u.au, T: AUTO.tier(this, u.au) }); } return ok; });
AUTO.wrap(Sim, 'cols', function (o, a) { const c = o.apply(this, a); let n = 0; for (const m of AUTO.list) if (this.lv('m' + m.id)) n++; if (!n) return c; if (this._ac && this._ac.c === c && this._ac.n === n) return this._ac.r; const r = c.concat(AUTO.list.filter(m => this.lv('m' + m.id)).map(m => [...AUTO.spot(m), .95])); this._ac = { c, n, r }; return r; });

/* ---------- 造型：全部用程式捏，第一次用到才做。+z 朝巨獸 ---------- */
const autoModel = typeof Geo === 'undefined' ? null : (() => { // 只跑規則的測試沒有繪圖引擎，跳過
  const C = hex, W = [1, 1, 1], wood = C(0xb0764a), woodD = C(0x8a5636), woodL = C(0xd29a63), snow = C(0xfafcff), iron = C(0x5d6480), ironL = C(0x8b94b4), steel = C(0xd6deef), gold = C(0xffc94d), cream = C(0xfff3dc), dark = C(0x2a2740), navy = C(0x39426e), red = C(0xe2574c), ice = C(0x9fe6ff), iceD = C(0x5cbfe8), rope = C(0xe9cf9a);
  const Z = (g, x, y, z, r0, r1, l, c, s = 12) => g.at(x, y, z, q => q.tf(k => k.rx(1.5708), v => v.cyl(r0, r1, l, c, s))); // 朝 +z 的圓筒，r0 是前端
  const ZL = (g, x, y, z, prof, c, s = 14) => g.at(x, y, z, q => q.tf(k => k.rx(1.5708), v => v.lathe(prof, c, s))); // 朝 +z 的旋轉體，由前到後
  const ZT = (g, x, y, z, R0, r, c, s = 16) => g.at(x, y, z, q => q.tf(k => k.rx(1.5708), v => v.torus(R0, r, c, s, 6)));
  const XC = (g, x, y, z, r, l, c, s = 12) => g.at(x, y, z, q => q.tf(k => k.rz(1.5708), v => v.at(0, -l / 2, 0, w => w.cyl(r, r, l, c, s)))); // 橫躺的圓筒
  const bow = (g, y, z, sp, bk, r, c, s = 8) => { const P = []; for (let i = 0; i <= 8; i++) { const k = i / 4 - 1; P.push([k * sp, y, z - bk * k * k * (1.35 - .35 * k * k), r * (1.15 - .6 * Math.abs(k))]); } g.tube(P, c, s); };
  const string = (g, y, z, sp, bk, to) => { for (const e of [-1, 1]) g.tube([[e * sp * .97, y, z - bk * .98, .018], [0, y, to, .018]], cream, 5); };
  const gem = (g, x, y, z, r, h, c, c2) => g.at(x, y, z, q => q.lathe([[0, h], [r, h * .35], [r * .8, 0], [0, -h * .25]], [c, c2 || c, c], 6));
  const deck = (g, T, col) => {
    if (T === 0) { g.cyl(.9, .98, .22, woodD, 14); for (let i = -2; i < 3; i++) { const l = 2 * Math.sqrt(.8 - (i * .31) ** 2) * .98; g.at(i * .31, .235, 0, q => q.box(.27, .06, l, i % 2 ? wood : woodL, .02, 1)); } for (const [a, r] of [[.6, .3], [2.4, .36], [4.1, .26], [5.4, .32]]) g.at(Math.sin(a) * .92, .06, Math.cos(a) * .92, q => q.ball(r, .16, r * .8, snow, 9)); }
    else if (T === 1) { g.cyl(.9, .98, .24, wood, 16); g.at(0, .17, 0, q => q.torus(.95, .055, iron, 20, 6)); g.at(0, .25, 0, q => q.cyl(.78, .8, .05, woodL, 16)); for (let i = 0; i < 8; i++) { const a = i * .7854; g.at(Math.sin(a) * 1.0, .17, Math.cos(a) * 1.0, q => q.ball(.055, .055, .055, gold, 6)); } }
    else { const c = T === 2 ? steel : navy, d = T === 2 ? ironL : dark; g.lathe([[0, .3], [.78, .3], [.86, .26], [1.0, .14], [1.02, 0], [0, 0]], [c, c, d, d, d], 8); g.at(0, .3, 0, q => q.cyl(.56, .6, .07, T === 2 ? ironL : iron, 16)); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; g.at(Math.sin(a) * .74, .31, Math.cos(a) * .74, q => q.cyl(.07, .08, .06, T === 2 ? col : gold, 8)); } }
  };
  const post = (g, T, h, w = .16) => { if (T === 0) for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.05; g.tube([[Math.sin(a) * .52, .24, Math.cos(a) * .52, .07], [0, h, 0, .06]], wood, 7); } else if (T === 1) { for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; g.tube([[Math.sin(a) * .5, .28, Math.cos(a) * .5, .06], [0, h, 0, .07]], iron, 7); } g.at(0, h - .1, 0, q => q.ball(.14, .12, .14, gold, 10)); } else { g.at(0, .34, 0, q => q.cyl(w, w * 1.7, h - .34, T === 2 ? ironL : iron, 12)); g.at(0, h - .1, 0, q => q.cyl(w * 1.5, w * 1.5, .14, T === 2 ? steel : gold, 12)); } };
  const yoke = (g, h, w, c) => { for (const e of [-1, 1]) g.at(e * w, h, 0, q => q.box(.1, .52, .3, c, .04, 1)); g.at(0, h - .24, 0, q => q.box(w * 2 + .1, .1, .3, c, .04, 1)); };
  const hook = (g, x, y, z, s, c) => { g.at(x, y, z, q => { Z(q, 0, 0, -.5 * s, .03 * s, .03 * s, .8 * s, ironL, 6); q.tube([[0, 0, .28 * s, .05 * s], [0, .02 * s, .52 * s, .055 * s], [0, .2 * s, .62 * s, .05 * s], [0, .36 * s, .48 * s, .04 * s], [0, .34 * s, .3 * s, .008]], c, 7); }); };
  const rocket = (g, x, y, z, s, c) => ZL(g, x, y, z, [[0, .62 * s], [.07 * s, .5 * s], [.115 * s, .3 * s], [.115 * s, -.3 * s], [0, -.3 * s]], [c, c, cream, dark], 12);
  const tank = (g, x, y, z, r, h, c, b) => { g.at(x, y, z, q => q.lathe([[0, h], [r * .6, h * .97], [r, h * .84], [r, h * .1], [r * .7, 0], [0, 0]], [steel, c, c, c, iron], 14)); g.at(x, y + h * .5, z, q => q.torus(r, .035, b, 16, 6)); g.at(x, y + h, z, q => q.cyl(.05, .06, .1, gold, 8)); };
  const thrower = (g, T, frosty) => { for (const x of [-.46, .46]) { g.at(x, .34, 0, q => q.box(.16, .18, 1.3, frosty ? woodL : wood, .04, 1)); g.tube([[x, .36, -.5, .07], [x, 1.12, 0, .075], [x, .36, .5, .07]], woodD, 7); if (frosty) g.at(x, 1.16, 0, q => q.ball(.2, .11, .2, snow, 9)); } XC(g, 0, 1.08, 0, .06, 1.05, iron, 8); };
  /* 每台：base 不動的底座、head 會轉的上半身、glow 自己發光的部分、spin 會自轉的零件 [函式, x, y, z, 轉軸]、py 轉軸高度 */
  const D = {
    gat: [
      { py: 1.12, base: g => post(g, 0, 1.08), head: g => { g.at(0, 0, .12, q => q.box(.17, .15, 1.25, wood, .04)); bow(g, .06, .62, .72, .3, .062, woodL); string(g, .06, .62, .72, .3, .02); g.at(0, .32, .08, q => q.box(.2, .42, .46, C(0xf0a41e), .04)); g.at(0, .55, .08, q => q.box(.25, .06, .52, woodD, .02)); for (let i = 0; i < 3; i++) Z(g, 0, .22 + i * .12, .28, .028, .028, .12, ironL, 6); Z(g, 0, .11, .1, .03, .03, .62, woodD, 6); ZL(g, 0, .11, .8, [[0, .16], [.07, 0], [0, 0]], ironL, 6); XC(g, .16, .02, -.36, .035, .3, iron, 6); g.at(.31, .1, -.36, q => q.box(.05, .24, .06, wood, .02)); } },
      { py: 1.14, base: g => post(g, 1, 1.1), head: g => { g.at(0, 0, .1, q => q.box(.2, .17, 1.35, woodD, .04)); g.at(0, .1, .16, q => q.box(.1, .05, 1.3, gold, .02)); bow(g, .1, .72, .82, .34, .06, ironL); bow(g, -.06, .66, .7, .3, .05, iron); string(g, .1, .72, .82, .34, .05); XC(g, 0, .38, .1, .26, .24, C(0xf0a41e), 16); XC(g, 0, .38, .1, .15, .28, woodD, 12); for (const x of [-.05, .05]) { Z(g, x, .15, .2, .028, .028, .62, woodD, 6); ZL(g, x, .15, .86, [[0, .16], [.06, 0], [0, 0]], C(0xffe27a), 6); } }, spin: [g => { for (const e of [-1, 1]) g.at(e * .2, 0, 0, q => q.tf(k => k.rz(1.5708), v => { v.torus(.16, .035, gold, 14, 5); v.at(0, -.02, 0, w => w.cyl(.05, .05, .04, iron, 8)); for (let i = 0; i < 8; i++) { const a = i * .785; v.at(Math.sin(a) * .2, 0, Math.cos(a) * .2, w => w.box(.06, .05, .06, gold, .01, 1)); } })); }, 0, .02, -.32, 'x'] },
      { py: 1.2, base: g => { post(g, 2, 1.12); }, head: g => { g.at(0, .02, -.12, q => q.box(.3, .3, .78, ironL, .06)); g.at(0, .19, -.12, q => q.box(.18, .08, .7, steel, .03)); Z(g, 0, .08, .24, .13, .13, 1.0, iron, 14); for (let i = 0; i < 5; i++) ZT(g, 0, .08, .4 + i * .18, .135, .026, steel, 14); ZL(g, 0, .08, 1.22, [[0, .2], [.05, .2], [.12, .22], [.14, .18], [.06, 0], [0, 0]], [dark, dark, gold, gold, iron], 12); g.at(0, .1, .3, q => q.slab([[-.42, -.34], [-.13, -.4], [.13, -.4], [.42, -.34], [.36, .02], [.15, .1], [-.15, .1], [-.36, .02]], .06, C(0xffc233), C(0xe09a1e))); for (const e of [-1, 1]) g.at(e * .28, .0, .34, q => q.box(.08, .26, .03, navy, .01, 1)); g.at(-.36, -.06, -.12, q => q.box(.3, .34, .46, C(0x4f8f6a), .04)); for (let i = 0; i < 5; i++) Z(g, -.3 + i * .045, .14 + Math.sin(i * .9) * .07, -.2, .028, .028, .2, gold, 6); g.at(0, -.1, -.62, q => q.box(.12, .26, .16, dark, .04)); } },
      { py: 1.26, base: g => { post(g, 3, 1.14, .2); }, head: g => { g.at(0, 0, -.22, q => q.box(.46, .46, .74, navy, .1)); g.at(0, .25, -.2, q => q.box(.26, .1, .5, gold, .03)); for (const e of [-1, 1]) { XC(g, e * .43, -.02, -.2, .27, .3, C(0xffc233), 18); XC(g, e * .59, -.02, -.2, .13, .06, dark, 12); g.at(e * .28, .02, .12, q => q.box(.08, .3, .5, iron, .03)); } g.at(0, .0, -.64, q => q.box(.3, .3, .14, iron, .05)); g.at(0, .42, -.2, q => q.box(.1, .12, .22, dark, .03)); }, glow: g => { g.at(0, .42, -.08, q => q.ball(.06, .06, .04, C(0xffe27a), 8)); for (const e of [-1, 1]) g.at(e * .625, -.02, -.2, q => q.ball(.02, .08, .08, C(0xfff0a0), 8)); g.at(0, .3 - 1.26, 0, q => q.torus(.9, .04, C(0xffd84d), 24, 5)); }, spin: [g => { for (let i = 0; i < 6; i++) { const a = i * 1.0472; Z(g, Math.sin(a) * .155, Math.cos(a) * .155, 0, .058, .058, 1.12, steel, 8); } for (const z of [.16, .62, 1.0]) ZL(g, 0, 0, z, [[0, .05], [.24, .05], [.24, -.05], [0, -.05]], z === .62 ? iron : gold, 14); }, 0, .0, .16, 'z'] },
    ],
    rok: [
      { py: 1.08, arm: true, base: g => { thrower(g, 0); g.at(.62, .36, -.5, q => { q.ball(.17, .16, .17, C(0xb85c3a), 10); q.at(0, .15, 0, v => v.cyl(.07, .08, .08, C(0x8a3f2a), 8)); }); }, head: g => { g.at(0, .35, 0, q => q.box(.14, 1.75, .13, woodL, .03, 1)); g.at(0, -.55, 0, q => q.box(.42, .36, .38, iron, .07, 1)); g.at(0, 1.2, .04, q => q.lathe([[.28, .16], [.31, .14], [.22, -.06], [0, -.1], [0, -.06], [.2, .0], [.28, .16]], woodD, 14)); g.at(0, .1, 0, q => q.box(.2, .1, .19, red, .02, 1)); } },
      { py: .96, pitch: .62, base: g => { for (const e of [-1, 1]) { XC(g, e * .56, .56, -.05, .32, .14, woodD, 16); XC(g, e * .64, .56, -.05, .1, .06, gold, 10); g.at(e * .56, .56, -.05, q => q.tf(k => k.rz(1.5708), v => v.torus(.32, .04, iron, 18, 5))); g.at(e * .38, .72, 0, q => q.box(.12, .5, .7, wood, .04, 1)); } for (const [x, z] of [[-.2, -.72], [.2, -.72], [0, -.66]]) g.at(x, x ? .38 : .6, z, q => { q.ball(.15, .15, .15, C(0xb85c3a), 9); q.at(0, .13, 0, v => v.cyl(.05, .06, .07, red, 7)); }); }, head: g => { ZL(g, 0, 0, -.42, [[0, 1.12], [.2, 1.12], [.24, 1.3], [.33, 1.3], [.36, 1.18], [.27, 1.0], [.3, .3], [.34, .05], [.24, -.08], [0, -.12]], [dark, dark, dark, gold, gold, iron, iron, iron, iron], 16); for (const z of [-.18, .22]) ZT(g, 0, 0, z, .31, .045, C(0xff7a45), 18); XC(g, 0, 0, -.1, .08, .84, gold, 10); } },
      { py: 1.3, base: g => { post(g, 2, 1.08); yoke(g, 1.24, .3, ironL); }, head: g => { ZL(g, 0, .04, 0, [[.14, .78], [.2, .82], [.235, .78], [.2, .64], [.2, -.55], [.32, -.86], [.28, -.86], [.15, -.55], [.14, .78]], [gold, gold, C(0xff7a45), C(0xff7a45), iron, iron, dark, dark], 18); for (const [z, c] of [[.42, cream], [.28, cream], [-.32, navy]]) ZT(g, 0, .04, z, .2, .035, c, 18); g.at(.0, .32, .1, q => q.box(.1, .12, .34, dark, .03)); Z(g, 0, .33, .26, .07, .05, .1, gold, 10); g.at(0, -.24, .1, q => q.box(.1, .26, .12, dark, .03)); g.at(0, -.2, -.22, q => q.box(.12, .2, .26, woodD, .04)); }, load: g => { rocket(g, 0, .04, .68, 1.12, red); for (const a of [.785, 2.356, 3.927, 5.498]) g.at(Math.sin(a) * .15, .04 + Math.cos(a) * .15, .5, q => q.box(.05, .05, .14, red, .01, 1)); } },
      { py: 1.36, base: g => { post(g, 3, 1.1, .2); yoke(g, 1.3, .56, iron); g.at(-.66, .32, -.42, q => { q.cyl(.04, .05, .62, iron, 8); q.at(0, .66, .0, v => v.tf(k => k.rx(.9), w => w.lathe([[.2, .1], [.22, .08], [.1, -.02], [0, -.04], [0, 0], [.1, .02], [.2, .1]], cream, 12))); }); }, head: g => { g.at(0, 0, -.05, q => q.box(.98, .66, .96, navy, .08)); g.at(0, .35, -.05, q => q.box(.7, .07, .8, C(0xff7a45), .03)); g.at(0, 0, .45, q => q.box(1.04, .72, .1, C(0xff7a45), .04)); for (let i = 0; i < 6; i++) ZL(g, (i % 3 - 1) * .31, i > 2 ? .16 : -.16, -.56, [[0, .05], [.09, .05], [.13, -.08], [.1, -.08], [.07, .02], [0, .02]], [iron, iron, gold, dark, dark], 12); for (let i = 0; i < 6; i++) ZL(g, (i % 3 - 1) * .31, i > 2 ? .16 : -.16, .5, [[0, .0], [.1, .0], [.115, .05], [.14, .04], [.14, -.04], [0, -.04]], [dark, dark, gold, gold, iron], 12); }, load: g => { for (let i = 0; i < 6; i++) rocket(g, (i % 3 - 1) * .31, i > 2 ? .16 : -.16, .42, .76, red); }, glow: g => { for (const e of [-1, 1]) g.at(e * .5, 0, -.1, q => q.box(.03, .1, .62, C(0xffb03a), .01, 1)); g.at(0, .3 - 1.36, 0, q => q.torus(.9, .04, C(0xff8a4a), 24, 5)); } },
    ],
    hok: [
      { py: 1.08, base: g => { post(g, 0, 1.04); }, head: g => { g.at(0, 0, .1, q => q.box(.2, .16, 1.1, woodD, .04)); bow(g, .06, .5, .62, .26, .07, C(0x3f9f8c)); string(g, .06, .5, .62, .26, -.05); XC(g, 0, .2, -.32, .2, .3, rope, 14); for (const e of [-1, 1]) XC(g, e * .18, .2, -.32, .25, .05, woodL, 14); }, load: g => hook(g, 0, .12, .5, 1.05, ironL) },
      { py: 1.12, base: g => { post(g, 1, 1.08); }, head: g => { g.at(0, 0, .06, q => q.box(.5, .14, .95, woodD, .04)); for (const e of [-1, 1]) g.at(e * .2, .09, .2, q => q.box(.1, .06, .9, C(0x2fb3a4), .02)); bow(g, .06, .56, .86, .3, .065, iron); string(g, .06, .56, .86, .3, -.02); XC(g, 0, .24, -.34, .23, .52, rope, 16); for (const e of [-1, 0, 1]) XC(g, e * .27, .24, -.34, .28, .05, gold, 16); }, load: g => { for (const e of [-1, 1]) hook(g, e * .2, .16, .54, 1, gold); } },
      { py: 1.2, base: g => { post(g, 2, 1.12); }, head: g => { ZL(g, 0, .05, 0, [[.1, .72], [.15, .76], [.18, .72], [.14, .6], [.14, .1], [.22, 0], [.22, -.36], [.12, -.44], [0, -.44]], [dark, gold, C(0x2fb3a4), C(0x2fb3a4), steel, steel, ironL, ironL], 16); g.at(0, -.13, .2, q => q.box(.2, .12, .66, ironL, .04)); XC(g, 0, .36, -.2, .2, .36, C(0xff9a4a), 16); for (const e of [-1, 1]) XC(g, e * .22, .36, -.2, .26, .06, steel, 16); g.at(.36, .12, -.24, q => q.box(.2, .3, .34, C(0xffc233), .05)); g.at(0, -.1, -.52, q => q.box(.34, .07, .08, dark, .03)); }, load: g => { Z(g, 0, .05, .5, .035, .035, .62, ironL, 7); ZL(g, 0, .05, 1.12, [[0, .28], [.08, .06], [.03, 0], [0, 0]], steel, 8); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.tube([[0, .05, 1.2, .03], [Math.sin(a) * .16, .05 + Math.cos(a) * .16, 1.06, .028], [Math.sin(a) * .2, .05 + Math.cos(a) * .2, .92, .006]], steel, 5); } } },
      { py: 1.26, base: g => { post(g, 3, 1.14, .2); }, head: g => { g.at(0, 0, -.2, q => q.box(.4, .36, .7, navy, .1)); Z(g, 0, .02, .1, .11, .15, .62, iron, 12); for (let i = 0; i < 4; i++) ZT(g, 0, .02, .2 + i * .13, .16, .04, C(0xffa24a), 14); for (const e of [-1, 1]) { g.at(e * .3, .06, -.24, q => q.tf(k => k.rz(1.5708), v => v.at(0, -.06, 0, w => w.cyl(.2, .2, .12, C(0x2fb3a4), 16)))); } g.at(0, .24, -.24, q => q.box(.2, .12, .4, gold, .04)); }, load: g => { const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 3.1416; P.push([Math.cos(a) * .34, .02, 1.06 - Math.sin(a) * .34, .115]); } g.tube(P, red, 10); for (const e of [-1, 1]) Z(g, e * .34, .02, 1.04, .115, .115, .3, steel, 12); }, glow: g => { for (const e of [-1, 1]) g.at(e * .37, .06, -.24, q => q.ball(.02, .1, .1, C(0x8ffff0), 10)); g.at(0, .3 - 1.26, 0, q => q.torus(.9, .04, C(0x4fe0cc), 24, 5)); } },
    ],
    bal: [
      { py: 1.02, base: g => { for (const e of [-1, 1]) { g.at(e * .42, .36, 0, q => q.box(.16, .2, 1.5, wood, .04, 1)); g.at(e * .42, .68, .1, q => q.box(.13, .6, .2, woodD, .03, 1)); } g.at(0, .36, .5, q => q.box(.9, .16, .16, woodD, .03, 1)); g.at(0, .36, -.5, q => q.box(.9, .16, .16, woodD, .03, 1)); }, head: g => { g.at(0, 0, .05, q => q.box(.28, .2, 1.8, woodL, .05)); g.at(0, .11, .1, q => q.box(.1, .05, 1.7, woodD, .02)); for (const e of [-1, 1]) { g.at(e * .27, .06, .62, q => q.cyl(.12, .12, .46, rope, 10)); g.at(e * .27, .04, .62, q => q.cyl(.15, .15, .08, iron, 10)); g.at(e * .27, .46, .62, q => q.cyl(.15, .15, .08, iron, 10)); } bow(g, .26, .66, 1.02, .42, .09, wood); string(g, .26, .66, 1.02, .42, -.35); XC(g, 0, .1, -.7, .1, .5, iron, 10); }, load: g => { Z(g, 0, .22, -.35, .05, .05, 1.5, woodD, 8); ZL(g, 0, .22, 1.12, [[0, .36], [.13, .06], [.05, 0], [0, 0]], ironL, 4); for (const a of [0, 2.094, 4.189]) g.at(Math.sin(a) * .1, .22 + Math.cos(a) * .1, -.28, q => q.tf(k => k.rz(-a), v => v.box(.02, .16, .26, C(0x9a7bff), .008, 1))); } },
      { py: 1.12, base: g => { post(g, 1, 1.06); yoke(g, 1.1, .26, iron); }, head: g => { g.at(0, 0, .05, q => q.box(.26, .22, 1.8, iron, .06)); g.at(0, .13, .1, q => q.box(.12, .06, 1.7, gold, .02)); for (const [y, s, c] of [[.2, 1.06, ironL], [.02, .92, C(0x9a7bff)]]) bow(g, y, .78, s, .5, .075, c); for (const e of [-1, 1]) g.at(e * 1.04, .2, .3, q => q.ball(.09, .09, .09, gold, 9)); string(g, .2, .78, 1.06, .5, -.35); g.at(0, .12, .86, q => q.box(.42, .4, .16, iron, .05)); XC(g, 0, .1, -.72, .13, .44, gold, 12); }, load: g => { Z(g, 0, .24, -.35, .05, .05, 1.42, ironL, 8); g.at(0, .24, 1.06, q => q.tf(k => k.rx(1.5708), v => v.lathe([[0, .46], [.13, .16], [.05, 0], [0, 0]], [C(0xd9ccff), C(0x9a7bff), iron], 6))); } },
      { py: 1.2, base: g => { post(g, 2, 1.1); yoke(g, 1.18, .27, ironL); for (const e of [-1, 1]) tank(g, e * .56, .3, -.42, .15, .5, C(0x9a7bff), steel); }, head: g => { g.at(0, 0, -.45, q => q.box(.44, .4, .74, steel, .1)); for (const e of [-1, 1]) { g.at(e * .13, .02, .55, q => q.box(.09, .22, 1.5, ironL, .03)); g.at(e * .13, .02, 1.24, q => q.box(.13, .28, .16, C(0x9a7bff), .03)); } for (let i = 0; i < 3; i++) ZT(g, 0, .02, .16 + i * .4, .26, .055, gold, 18); bow(g, .02, .1, .8, .46, .05, C(0x9a7bff)); g.at(0, .24, -.5, q => q.box(.18, .1, .4, C(0x9a7bff), .03)); }, load: g => { ZL(g, 0, .02, .55, [[0, .72], [.045, .4], [.045, -.5], [0, -.55]], C(0xe9deff), 8); }, lg: 1 },
      { py: 1.28, base: g => { post(g, 3, 1.14, .2); yoke(g, 1.26, .3, gold); }, head: g => { g.at(0, 0, -.5, q => q.box(.5, .46, .74, navy, .12)); for (const e of [-1, 1]) { g.at(e * .15, .02, .62, q => q.box(.1, .26, 1.75, navy, .04)); g.at(e * .15, .17, .62, q => q.box(.06, .05, 1.7, gold, .02)); g.at(e * .15, .02, 1.5, q => q.tf(k => k.ry(e * -.18), v => v.box(.14, .34, .3, gold, .05))); g.tube([[e * .24, .1, -.3, .09], [e * .62, .3, -.1, .07], [e * .96, .42, -.46, .02]], gold, 8); g.tube([[e * .24, -.08, -.3, .08], [e * .56, -.16, -.16, .06], [e * .82, -.2, -.5, .02]], C(0x9a7bff), 8); } g.at(0, .28, -.55, q => q.box(.2, .12, .42, gold, .04)); }, load: g => { ZL(g, 0, .02, .6, [[0, .9], [.06, .5], [.06, -.55], [0, -.65]], C(0xf3ecff), 8); }, lg: 1, glow: g => { for (const e of [-1, 1]) g.at(e * .255, .02, -.5, q => q.ball(.02, .1, .22, C(0xcdb8ff), 10)); g.at(0, .3 - 1.28, 0, q => q.torus(.9, .04, C(0xb79bff), 24, 5)); }, spin: [g => { for (let i = 0; i < 3; i++) ZT(g, 0, 0, i * .46, .34 - i * .04, .035, C(0xc7afff), 20); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = j * 2.094 + i, r = .34 - i * .04; g.at(Math.sin(a) * r, Math.cos(a) * r, i * .46, q => q.ball(.06, .06, .06, W, 7)); } }, 0, .02, .28, 'z', 1] },
    ],
    fro: [
      { py: 1.1, arm: true, base: g => { thrower(g, 0, true); g.at(.6, .4, -.45, q => q.ball(.19, .18, .19, C(0xe6f7ff), 10)); g.at(.66, .36, -.12, q => q.ball(.14, .13, .14, ice, 9)); }, head: g => { g.at(0, .35, 0, q => q.box(.14, 1.75, .13, C(0x7fb6d8), .03, 1)); g.at(0, -.55, 0, q => q.box(.44, .4, .4, ice, .1, 1)); g.at(.1, -.45, .1, q => q.box(.16, .12, .26, W, .03, 1)); g.at(0, 1.2, .04, q => q.lathe([[.28, .16], [.31, .14], [.22, -.06], [0, -.1], [0, -.06], [.2, .0], [.28, .16]], iceD, 14)); } },
      { py: 1.0, pitch: .3, base: g => { post(g, 1, .94); tank(g, -.62, .26, -.3, .2, .62, C(0x5cbfe8), gold); g.tube([[-.62, .8, -.3, .045], [-.4, 1.1, -.42, .045], [-.12, 1.0, -.4, .045]], navy, 7); }, head: g => { ZL(g, 0, 0, -.4, [[0, .92], [.17, .92], [.2, 1.06], [.3, 1.06], [.3, .9], [.24, .8], [.28, .1], [.18, -.08], [0, -.1]], [navy, navy, ironL, ironL, ironL, C(0x7fc7ea), C(0x7fc7ea), iron], 16); ZT(g, 0, 0, -.1, .285, .04, gold, 18); for (let i = 0; i < 7; i++) { const a = i * .9, r = .27; g.at(Math.sin(a) * r, Math.cos(a) * r, .52, q => q.tf(k => k.rz(-a).rx(.55), v => v.lathe([[0, .34 + (i % 3) * .08], [.075, .12], [.06, 0]], [W, ice], 5))); } } },
      { py: 1.2, base: g => { post(g, 2, 1.08); for (const e of [-1, 1]) { tank(g, e * .6, .3, -.36, .21, .86, e > 0 ? C(0x6fdcff) : C(0xe6f7ff), steel); g.tube([[e * .6, 1.14, -.36, .05], [e * .42, 1.36, -.44, .05], [e * .14, 1.26, -.36, .05]], navy, 7); } }, head: g => { g.at(0, 0, -.2, q => q.box(.36, .36, .6, steel, .1)); ZL(g, 0, 0, .06, [[.33, .8], [.4, .82], [.42, .76], [.2, .3], [.16, 0], [0, 0], [.1, .1], [.16, .3], [.33, .8]], [W, C(0x6fdcff), C(0x6fdcff), ironL, ironL, navy, navy, navy], 18); g.at(0, .23, -.2, q => q.box(.2, .1, .34, C(0x6fdcff), .03)); ZL(g, .2, .06, -.3, [[0, .03], [.1, .03], [.1, -.03], [0, -.03]], cream, 12); }, spin: [g => { for (let i = 0; i < 5; i++) g.tf(k => k.rz(i * 1.2566), q => q.at(0, .14, 0, v => v.tf(k => k.ry(.6), w => w.box(.1, .24, .03, W, .01, 1)))); g.ball(.06, .06, .08, gold, 8); }, 0, 0, .46, 'z'] },
      { py: 1.0, still: true, base: g => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; g.tube([[Math.sin(a) * .72, .3, Math.cos(a) * .72, .11], [Math.sin(a) * .82, .95, Math.cos(a) * .82, .09], [Math.sin(a) * .56, 1.55, Math.cos(a) * .56, .05], [Math.sin(a) * .34, 1.8, Math.cos(a) * .34, .012]], navy, 9); g.at(Math.sin(a) * .82, .95, Math.cos(a) * .82, q => q.ball(.13, .1, .13, gold, 9)); } g.at(0, .34, 0, q => q.cyl(.3, .42, .24, iron, 14)); }, head: () => { }, glow: g => { g.at(0, .3 - 1.0, 0, q => q.torus(.9, .04, C(0x8fe9ff), 24, 5)); g.at(0, -.4, 0, q => q.cyl(.2, .26, .08, C(0xd9f7ff), 12)); }, spin: [g => { g.at(0, 0, 0, q => q.lathe([[0, 1.05], [.24, .5], [.27, .3], [0, -.4]], [W, C(0xbfefff), C(0x8fdcf8)], 6)); for (let i = 0; i < 4; i++) { const a = i * 1.5708; g.at(Math.sin(a) * .42, .32 + (i % 2) * .22, Math.cos(a) * .42, q => q.lathe([[0, .24], [.07, .06], [0, -.14]], [W, ice], 5)); } }, 0, .1, 0, 'y', .35] },
    ],
    las: [
      { py: 1.18, base: g => { post(g, 0, .86); g.at(0, .86, 0, q => q.box(.7, .1, .24, woodD, .03, 1)); for (const e of [-1, 1]) g.at(e * .52, 1.12, 0, q => q.box(.1, .6, .14, wood, .03, 1)); }, head: g => { ZT(g, 0, .06, .1, .44, .075, woodL, 22); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; g.at(Math.sin(a) * .44, .06 + Math.cos(a) * .44, .1, q => q.ball(.09, .09, .1, gold, 8)); } g.at(0, -.02, -.52, q => { q.at(0, -.2, 0, v => v.cyl(.17, .19, .06, iron, 12)); q.at(0, .2, 0, v => v.cone(.2, .16, iron, 12)); for (let i = 0; i < 4; i++) { const a = i * 1.5708; q.at(Math.sin(a) * .15, .02, Math.cos(a) * .15, v => v.box(.03, .38, .03, iron, .01, 1)); } }); g.at(0, -.26, -.22, q => q.box(.08, .06, .66, woodD, .02)); }, glow: g => { g.at(0, .06, .1, q => q.ball(.37, .37, .09, C(0xffd0ee), 18)); g.at(0, .02, -.52, q => q.ball(.1, .16, .1, C(0xffe9a8), 10)); } },
      { py: 1.14, base: g => { post(g, 1, 1.02); yoke(g, 1.12, .28, gold); }, head: g => { ZL(g, 0, 0, -.5, [[.18, .92], [.24, .96], [.28, .9], [.22, .74], [.22, .2], [.28, .1], [.2, -.06], [0, -.08]], [gold, gold, gold, C(0xc98650), C(0xc98650), gold, gold], 16); for (const z of [-.1, .1, .3]) ZT(g, 0, 0, z, .235, .045, gold, 18); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; g.tube([[Math.sin(a) * .22, Math.cos(a) * .22, .36, .035], [Math.sin(a) * .27, Math.cos(a) * .27, .62, .03], [Math.sin(a) * .17, Math.cos(a) * .17, .84, .02]], gold, 6); } g.at(0, .3, -.3, q => q.cyl(.05, .07, .12, iron, 8)); }, glow: g => { g.at(0, 0, .4, q => q.tf(k => k.rx(1.5708), v => v.lathe([[0, .72], [.19, .38], [.17, .02], [0, -.05]], [C(0xffd6f0), C(0xff8fd8), C(0xff5fc8)], 6))); } },
      { py: 1.22, base: g => { post(g, 2, 1.1); yoke(g, 1.2, .3, ironL); tank(g, -.62, .3, -.36, .17, .56, C(0xff5fc8), steel); g.tube([[-.62, .9, -.36, .045], [-.4, 1.2, -.62, .045], [-.05, 1.2, -.66, .045]], navy, 7); }, head: g => { ZL(g, 0, .02, 0, [[.05, 1.12], [.08, 1.12], [.11, 1.0], [.12, .56], [.24, .34], [.27, -.3], [.2, -.66], [0, -.7]], [gold, gold, steel, steel, W, W, ironL], 18); for (const [z, r] of [[.62, .2], [.76, .18], [.9, .16]]) ZL(g, 0, .02, z, [[0, .025], [r, .025], [r, -.025], [0, -.025]], C(0xff5fc8), 18); for (const e of [-1, 1]) { g.at(e * .36, .02, -.34, q => q.tf(k => k.ry(e * -.45), v => v.box(.4, .06, .34, C(0xff5fc8), .025, 1))); g.at(e * .52, .06, -.5, q => q.box(.06, .22, .3, W, .025, 1)); } g.at(0, .3, -.1, q => q.box(.1, .08, .4, navy, .03)); }, glow: g => { ZT(g, 0, .02, .34, .245, .03, C(0xffa8e4), 18); g.at(0, .02, 1.14, q => q.ball(.06, .06, .06, C(0xfff0fa), 8)); } },
      { py: 1.3, base: g => { post(g, 3, 1.14, .22); }, head: g => { ZL(g, 0, 0, -.44, [[.44, .3], [.5, .3], [.5, .22], [.26, .02], [.2, -.22], [0, -.26], [0, .06], [.24, .1], [.44, .3]], [gold, gold, navy, navy, navy, dark, dark, dark], 20); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.tube([[Math.sin(a) * .42, Math.cos(a) * .42, -.2, .075], [Math.sin(a) * .54, Math.cos(a) * .54, .3, .07], [Math.sin(a) * .36, Math.cos(a) * .36, .74, .045]], i ? navy : navy, 9); g.at(Math.sin(a) * .54, Math.cos(a) * .54, .3, q => q.ball(.1, .1, .14, gold, 9)); } }, glow: g => { for (let i = 0; i < 3; i++) { const a = i * 2.094; g.at(Math.sin(a) * .35, Math.cos(a) * .35, .78, q => q.ball(.075, .075, .075, [C(0xff7fd4), C(0x8fe9ff), C(0xffe27a)][i], 9)); } ZT(g, 0, 0, -.5, .33, .035, C(0xff8fd8), 20); g.at(0, 0, -.71, q => q.ball(.12, .12, .04, C(0xffc4ec), 12)); g.at(0, .3 - 1.3, 0, q => q.torus(.9, .04, C(0xff8fd8), 24, 5)); }, spin: [g => { g.tf(k => k.rx(1.5708), q => q.lathe([[0, .4], [.22, .1], [.22, -.1], [0, -.34]], [W, C(0xffc4ec), C(0xff8fd8)], 3)); }, 0, 0, .3, 'z', .55] },
    ],
  };
  const part = (id, T, k) => { const m = AUTO.by[id], d = D[id][T], col = C(m.col); return g => { if (k === 'base') { deck(g, T, col); d.base(g); } else if (k === 'spin') d.spin[0](g); else d[k](g); }; };
  return { D, part };
})();

/* ---------- 畫面 ---------- */
if (typeof View !== 'undefined') {
  Object.assign(AUTO, {
    mesh(V, key, f, cast = true) { const M = V.M; if (!(key in M)) { const g = new Geo(); f(g); M[key] = g.p.length ? V.g.mesh(g, { cast }) : null; } return M[key]; },
    pm(V, id, T, k) { return autoModel.D[id][T][k] ? AUTO.mesh(V, 'au_' + id + T + k, autoModel.part(id, T, k), k !== 'glow') : null; },
    /* 飛出去的東西，一律朝 +z */
    shotMesh(V, id, T) {
      const C = hex; return AUTO.mesh(V, 'au_p' + id + T, g => {
        if (id === 'rok' && T < 2) { g.ball(.24, .23, .24, T ? C(0x4a4f66) : C(0xb85c3a), 12); g.at(0, .22, 0, q => q.cyl(.09, .1, .1, T ? C(0xffc94d) : C(0x8a3f2a), 8)); }
        else if (id === 'rok') { g.tf(k => k.rx(1.5708), q => q.lathe([[0, .55], [.08, .42], [.13, .2], [.13, -.35], [.09, -.42], [0, -.42]], [C(0xe2574c), C(0xe2574c), C(0xfff3dc), C(0x5d6480), C(0x2a2740)], 12)); for (let i = 0; i < 4; i++) g.tf(k => k.rz(i * 1.5708), q => q.at(0, .17, -.3, v => v.box(.025, .16, .2, C(0xe2574c), .008, 1))); }
        else if (id === 'bal') { g.tf(k => k.rx(1.5708), q => q.lathe([[0, .85], [.13, .5], [.05, .44], [.05, -.75], [0, -.75]], T ? [C(0xd9ccff), C(0x9a7bff), C(0x8b94b4), C(0x8b94b4)] : [C(0x8b94b4), C(0x8b94b4), C(0x8a5636), C(0x8a5636)], T ? 8 : 6)); }
        else if (id === 'hok' && T < 3) { g.tf(k => k.rx(1.5708), q => q.cyl(.035, .035, .7, C(0x8b94b4), 6)); for (const e of T === 2 ? [0, 2.094, 4.189] : [0]) g.tf(k => k.rz(e), q => q.tube([[0, 0, .6, .05], [0, .03, .86, .055], [0, .22, .94, .05], [0, .36, .78, .035], [0, .32, .62, .006]], T === 1 ? C(0xffc94d) : C(0xc6cfe6), 7)); }
        else if (id === 'hok') { const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 3.1416; P.push([Math.cos(a) * .34, 0, .3 - Math.sin(a) * .34, .115]); } g.tube(P, C(0xe2574c), 10); for (const e of [-1, 1]) g.at(e * .34, 0, .28, q => q.tf(k => k.rx(1.5708), v => v.cyl(.115, .115, .3, C(0xd6deef), 12))); }
        else if (id === 'fro') g.at(0, 0, 0, q => { q.lathe([[0, .38], [.24, .14], [.2, -.2], [0, -.34]], [hex(0xffffff), C(0xbfefff), C(0x7fd6f5)], 6); });
      });
    },
    beam(V, a, b, r, c, glow = 1) { const X = V.x, m = AUTO.mesh(V, 'au_beam', g => g.tf(k => k.rx(1.5708), q => q.cyl(1, 1, 1, [1, 1, 1], 8, .0001)), false), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; X.reset().move(a[0], a[1], a[2]).ry(Math.atan2(dx, dz)).rx(-Math.atan2(dy, Math.hypot(dx, dz))).scale(r, r, Math.hypot(dx, dy, dz)); V.g.draw(m, X, c[0], c[1], c[2], glow); },
    draw(V, s, t) {
      const S = V.sim, X = V.x, G = V.g, M = V.M, A = AUTO.of(S), K = AUTO.scale, p = S.p, dt = clamp(t - (V.auT || t), 0, .1), on = S.b.st === 'on', lead = AUTO.lead(S) && A.hush <= 0; V.auT = t; const B = MAP.beast;
      for (const m of AUTO.list) {
        if (!S.lv('m' + m.id)) continue; const q = A.m[m.id], T = AUTO.tier(S, m.id), d = autoModel.D[m.id][T], [x, z] = AUTO.spot(m); if (Math.abs(x - V.cam.x) > V.hw * 1.5 + 3 || Math.abs(z - V.cam.z) > 30) continue;
        const yaw = d.still ? 0 : Math.atan2(B[0] - x, B[1] - z), k = V.pop('au' + m.id), wd = 2 - k > .2 ? 1 + (1 - k) * .5 : 1, col = hex(m.col), hd = p.z < z - .2 && p.z > z - 2.4 && Math.abs(p.x - x) < 1.15 ? -.7 : 0, pm = n => AUTO.pm(V, m.id, T, n), r = Math.max(0, 1 - q.rec / .16), py = d.py * K * k;
        if (hd) M.auHide = 1; X.reset().move(x, 0, z).ry(yaw).scale(K * wd, K * k, K * wd); G.draw(pm('base'), X, 1, 1, 1, hd); if (lead && on) G.dec(x, .04, z, 2.75, 2.75, 4, .07, col[0], col[1], col[2], .55 + .15 * Math.sin(t * 4), 0, .2);
        const put = () => X.reset().move(x, py, z).ry(yaw); const br = m.id === 'las' ? .5 + .5 * Math.max(q.c, q.f > 0 ? 1 : 0) : .82 + .18 * Math.sin(t * 3 + x);
        if (d.arm) { const a = q.rec < .2 ? lerp(-1.05, .7, q.rec / .2) : lerp(.7, -1.05, clamp((q.rec - .5) / 2, 0, 1)); put().rx(a).scale(K); G.draw(pm('head'), X, 1, 1, 1, hd); if (q.rec > 3) { X.move(0, 1.34, .06); if (m.id === 'rok') { G.draw(AUTO.shotMesh(V, 'rok', 0), X, 1, 1, 1, hd); X.move(0, .3, 0).ry(-yaw).scale(.55, .55 + .15 * Math.sin(t * 13), .55); G.draw(M.flame, X, 1, 1, 1, 1); } else { X.scale(1.15); G.draw(M.snowb, X, .9, .97, 1, hd); } } }
        else {
          const gun = m.id === 'gat', rc = gun ? r * .07 : r * .2, pose = () => put().rx(-(d.pitch || .12)).move(0, 0, -rc).scale(K); pose(); const h = pm('head'); if (h) G.draw(h, X, 1, 1, 1, hd);
          if (d.load && (q.t < 2.6 || !on) && !A.q.some(w => w.id === m.id)) G.draw(pm('load'), X, 1, 1, 1, d.lg ? .75 + .25 * Math.sin(t * 9) : hd);
          if (d.glow) G.draw(pm('glow'), X, br, br, br, 1);
          if (d.spin) { const o = d.spin; q.ang = (q.ang || 0) + dt * (gun ? q.sp * (T === 3 ? 26 : 9) : (o[5] || 6) * 3 * (q.rec < 1.2 || q.f > 0 ? 2.5 : 1)); pose().move(o[1], o[2], o[3]); if (o[4] === 'z') X.rz(q.ang); else if (o[4] === 'y') X.ry(q.ang); else X.rx(q.ang); const w = gun && T === 3 ? q.h * q.h : 0, gl = m.id === 'fro' && T === 3 ? .45 : m.id === 'bal' || m.id === 'las' ? 1 : w * .55; G.draw(pm('spin'), X, 1, 1 - w * .42, 1 - w * .6, hd || gl); }
        }
        { const sd = AUTO.side(m), ox = sd * 1.12, oz = -.42, c = Math.cos(yaw), n = Math.sin(yaw), a = d.still ? Math.atan2(B[0] - x, B[1] - z) : yaw, wk = q.rec < .35 || q.f > 0, dk = A.hush > 0; V.peng(x + ox * c + oz * n, 0, z + oz * c - ox * n, a, { s: .8, tint: PG[(AUTO.list.indexOf(m) + 2) % 6], hat: m.hat, hc: m.id === 'fro' ? hex(0x9fe6ff) : null, scarf: col, ph: x * 3 + z, ar: [wk ? -1.5 : -1.05, -.15], al: [wk ? -1.5 : -1.05, -.15], sq: dk ? -.3 : 0, lean: wk ? .12 : 0, flash: hd }); }
        /* 光束 */
        if (m.id === 'las' && q.f > 0 && q.to) {
          const w = Math.min(1, q.f * 5) * (1 + .12 * Math.sin(t * 50)), L = [[.035, .07, 0], [.05, .1, 0], [.06, .13, 0], [.075, .16, 1]][T], a = AUTO.muz(m, py + [.1, .1, .16, .12][T], [.3, .72, 1.12, .8][T]), b = q.to; if (L[2]) for (let i = 0; i < 3; i++) { const e = i * 2.094 + q.ang * .2, u = [Math.cos(yaw) * Math.sin(e) * .55, Math.cos(e) * .5, -Math.sin(yaw) * Math.sin(e) * .55], v = Math.sin(t * 11 + e) * .3; AUTO.beam(V, [a[0] + u[0], a[1] + u[1], a[2] + u[2]], [b[0] + v, b[1] + Math.cos(t * 9 + e) * .35, b[2] + .1], .035 * w, [[1, .45, .8], [.45, .9, 1], [1, .85, .4]][i]); }
          AUTO.beam(V, a, b, L[1] * w, [1, .42, .8]); AUTO.beam(V, [a[0], a[1] + .02, a[2]], [b[0], b[1] + .05, b[2] + .12], L[0] * w * 1.35, [1, .93, 1]); G.dec(a[0], a[1], a[2], .9 * w + T * .12, .9 * w + T * .12, 10, 0, 1, .5, .85, .7, 0, .6); G.dec(b[0], b[1], b[2] + .3, 1.5 * w + T * .2, 1.5 * w + T * .2, 10, 0, 1, .5, .85, .75, 0, .6);
          if (R() < .5) { const e = R() * 6.28; V.part({ x: b[0], y: b[1], z: b[2] + .3, vx: Math.cos(e) * 3, vy: 1.5 + R() * 3, vz: 1 + R() * 2, k: 14, s: .16 + R() * .12, c: R() < .5 ? [1, .55, .85] : [1, .9, .97], add: .3, life: .35, g: 9, rot: R() * 6 }); }
        }
        if (m.id === 'fro' && T === 2 && q.rec < .8) for (let i = 0; i < 3; i++) { const a = AUTO.muz(m, py + .1, .8), b = AUTO.aim(S, m, 1), l = .36 + R() * .1; V.part({ x: a[0], y: a[1], z: a[2], vx: (b[0] - a[0]) / l, vy: (b[1] - a[1]) / l + (R() - .5), vz: (b[2] - a[2]) / l, k: i ? 10 : 12, s: i ? .5 : .13, grow: i ? 2.6 : 0, c: i ? [.42, .8, 1] : [.93, 1, 1], a: .85, life: l * .9 }); }
        if (m.id === 'fro' && T === 3 && q.rec < 1.6 && on) { const z2 = S.b.size, g = Math.min(1, q.rec * 5, (1.6 - q.rec) * 4); for (let i = 0; i < 7; i++) { const a = i * .898 + t * 6, h = (1.2 + (i * .37 % 1) * 3.4) * z2; X.reset().move(B[0] + Math.sin(a) * 3.3 * z2, h, B[1] + Math.cos(a) * 3.5 * z2).ry(a + 1.57).rx(1.4).scale(1.25 * g); G.draw(AUTO.shotMesh(V, 'fro', 3), X, 1, 1, 1, .35); if (R() < .6) V.part({ x: B[0] + Math.sin(a) * 3.3 * z2, y: h, z: B[1] + Math.cos(a) * 3.5 * z2, k: 10, s: .55, c: [.5, .84, 1], a: .5, life: .22 }); } }
      }
      /* 飛行中 */
      for (const q of A.q) {
        if (q.t < 0) continue; const bk = q.back ? 1 - Math.min(1, q.r) : Math.min(1, q.t), at = k => [lerp(q.a[0], q.b[0], k), lerp(q.a[1], q.b[1], k) + Math.sin(k * Math.PI) * q.h, lerp(q.a[2], q.b[2], k)], P = at(bk), N = at(Math.min(1.02, bk + .02)), dx = N[0] - P[0], dy = N[1] - P[1], dz = N[2] - P[2], sp = q.id === 'rok' && q.T < 2 || q.id === 'fro';
        if (q.id === 'hok') { AUTO.beam(V, q.a, P, .022, q.T > 1 ? [1, .62, .3] : [.93, .82, .6], .15); if (q.back && q.n) for (let i = 0; i < Math.min(3, q.n); i++) { X.reset().move(P[0], P[1] + .12 + i * .12, P[2]).ry(i + t * 4).scale(1.05); G.draw(M.slice, X); } }
        if ((q.id === 'bal' && q.T > 1) || (q.id === 'fro' && q.T === 2)) continue;
        X.reset().move(...P).ry(Math.atan2(dx, dz)); if (sp) X.rx(q.t * 9); else X.rx(-Math.atan2(dy, Math.hypot(dx, dz))); X.scale(q.id === 'fro' ? [1.5, 1.1, 1, 1.4][q.T] : q.id === 'rok' && q.T === 2 ? 1.5 : q.id === 'rok' && q.T === 3 ? 1.0 : 1.2);
        if (q.id === 'fro' && !q.T) { X.scale(1.1); G.draw(M.snowb, X, .9, .97, 1); } else G.draw(AUTO.shotMesh(V, q.id, q.T), X, 1, 1, 1, q.id === 'bal' && q.T ? .4 : 0);
        if (q.id === 'rok') { if (q.T < 2) { X.reset().move(P[0], P[1] + .2, P[2]).scale(.6); G.draw(M.flame, X, 1, 1, 1, 1); } const u = q.T < 2 ? 0 : .6, l = Math.hypot(dx, dy, dz) || 1; if (q.T > 1) V.part({ x: P[0] - dx / l * .6, y: P[1] - dy / l * .6, z: P[2] - dz / l * .6, k: 14, s: q.T === 2 ? .55 : .32, c: [1, .7, .25], add: .3, life: .07, rot: R() * 6 }); if (R() < (q.T === 3 ? .5 : .8)) V.part({ x: P[0] - dx / l * u, y: P[1] - dy / l * u, z: P[2] - dz / l * u, vy: .4, k: 10, s: q.T === 2 ? .42 : .28, grow: 1.1, c: q.T < 2 ? [1, .62, .3] : [.95, .94, .98], a: .55, life: .45 }); }
        if (q.id === 'fro' && R() < .6) V.part({ x: P[0], y: P[1], z: P[2], vy: -.4, k: 10, s: .22, c: [.85, .97, 1], a: .7, life: .4 });
      }
      /* 弩箭、軌道光 */
      const L = V.auL || (V.auL = []); for (const q of L) { const k = (t - q.t) / q.d; if (k > 1) { q.dead = 1; continue; } if (q.rail) { const w = (1 - k) * q.w; AUTO.beam(V, q.a, q.b, w, [.72, .55, 1]); AUTO.beam(V, [q.a[0], q.a[1] + .02, q.a[2]], [q.b[0], q.b[1] + .04, q.b[2] + .1], w * .5, [1, .97, 1]); continue; } const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], dz = q.b[2] - q.a[2]; X.reset().move(q.a[0] + dx * k, q.a[1] + dy * k, q.a[2] + dz * k).ry(Math.atan2(dx, dz)).rx(-Math.atan2(dy, Math.hypot(dx, dz))).scale(q.gold ? 1.05 : .95); if (q.gold) G.draw(M.arrow, X, 1.2, 1, .5, .35); else G.draw(M.arrow, X); } if (L.some(q => q.dead)) V.auL = L.filter(q => !q.dead);
      /* 凍住：冰晶長在巨獸身體兩側，不擋臉、不擋地上的紅圈 */
      if (A.frz > 0 && on) { const g = Math.min(1, (A.frz0 - A.frz) * 5, A.frz * 4), z = S.b.size; for (let i = 0; i < 6; i++) { const e = i % 2 ? 1 : -1, a = e * (1.15 + (i >> 1) * .5), y = (2 + (i * .53 % 1) * 1.7) * z; X.reset().move(B[0] + Math.sin(a) * 2.25 * z, y, S.b.z + Math.cos(a) * 2.6 * z).ry(a).rx(1.0).scale(.72 * g * z); G.draw(M.spike, X, 1, 1, 1, .3); } if (R() < .3) { const a = (R() < .5 ? 1 : -1) * (.9 + R() * 1.4); V.part({ x: B[0] + Math.sin(a) * 2.7 * z, y: 1 + R() * 3.5, z: B[1] + Math.cos(a) * 3 * z, vy: -.6, k: 10, s: .2 + R() * .15, c: [.86, .97, 1], a: .8, life: .8 }); } }
    },
    fx(V, d) {
      const m = AUTO.by[d.id || d.k], S = V.sim, col = m && hex(m.col), T = d.T, lite = c => c.map(v => .35 + v * .65);
      const star = (P, s, c, o = {}) => V.part({ x: P[0], y: P[1], z: P[2], k: 14, s, grow: 5, life: .12, c, add: .25, rot: R() * 6, ...o }), chips = (P, n, v, f) => V.burst(P[0], P[1], P[2], n, i => { const a = R() * 6.28, w = v * (.5 + R() * .7); return { vx: Math.cos(a) * w, vy: Math.sin(a) * w * .7 + 2, vz: .5 + R() * w * .6, g: 12, k: 12, s: .12 + R() * .14, life: .5, ...f(i) }; }), smoke = (P, n, s, c) => V.burst(P[0], P[1], P[2], n, () => ({ vx: (R() - .5) * 2.4, vy: .4 + R() * 1.4, vz: (R() - .5) * 2, k: 10, s: s * (.7 + R() * .6), grow: 1.2, c, a: .6, life: .5 + R() * .25 }));
      switch (d.k) {
        case 'gat': { const L = V.auL || (V.auL = []); if (T < 2) { const y = .1 * d.sd; L.push({ a: [d.a[0], d.a[1] + y, d.a[2]], b: d.b, t: V.t, d: .2, gold: T === 1 }); if (R() < .5) star([d.b[0], d.b[1], d.b[2] + .3], .22, [1, .92, .7], { life: .1 }); break; }
          V.trac.push({ a: d.a, b: d.b, t: 0, w: T > 2 ? 1.7 : 1.4, c: T > 2 ? [1, .72, .2] : [1, .86, .35], T: .1 }); star(d.a, T > 2 ? .62 : .5, [1, .8, .3], { life: .06 }); star([d.b[0], d.b[1], d.b[2] + .3], .28, [1, .9, .55], { life: .09 }); if (R() < .5) V.part({ x: d.a[0] - (d.b[0] - d.a[0]) * .12, y: d.a[1] + .1, z: d.a[2] - (d.b[2] - d.a[2]) * .12, vx: (m.spot[0]) * (1.5 + R()), vy: 3 + R(), vz: .5, g: 14, k: 12, s: .1, c: [1, .8, .3], life: .5 }); break; }
        case 'puff': star(d.a, T > 1 ? .9 : .5, [1, .65, .25]); smoke([d.a[0], d.a[1] - .1, d.a[2] + .3], T === 3 ? 2 : 5, .5, [.95, .94, .98]); break;
        case 'fire': if (d.id === 'bal') { star(d.a, T > 1 ? 1.1 : .5, T > 1 ? [.75, .6, 1] : [1, .9, .7]); if (T > 1) (V.auL || (V.auL = [])).push({ rail: 1, a: d.a, b: d.b, t: V.t, d: T > 2 ? .3 : .22, w: T > 2 ? .16 : .1 }); } if (d.id === 'hok') star(d.a, .4, [1, .95, .8]); if (d.id === 'fro' && T) smoke(d.a, 4, .45, [.85, .97, 1]); break;
        case 'land': { const P = [d.at[0], d.at[1], d.at[2] + .8]; if (d.id === 'rok') { const b = [1.9, 2.3, 2.9, 1.4][T]; star(P, b, [1, .6, .2], { grow: 7, life: .18 }); star(P, b * .5, [1, .93, .6], { grow: 6, life: .12 }); chips(P, T === 3 ? 6 : 10 + T * 3, 6 + T, () => ({ c: R() < .5 ? [1, .5, .3] : R() < .5 ? [1, .82, .35] : [.35, .33, .45], s: .14 + R() * .2 })); smoke(P, T === 3 ? 2 : 5, .8, [.88, .85, .92]); V.cam.shake = Math.max(V.cam.shake, T === 3 ? .07 : .12 + T * .03); V.knock = Math.max(V.knock, T === 3 ? .15 : .35); }
          if (d.id === 'bal') { star(P, 1 + T * .2, T > 1 ? [.75, .55, 1] : [1, .92, .75], { life: .16 }); chips(P, 8 + T * 2, 6, () => ({ c: R() < .5 ? (T ? [.72, .58, 1] : [1, .5, .45]) : [1, .93, .9], k: T > 1 ? 14 : 12 })); V.cam.shake = Math.max(V.cam.shake, .1 + T * .02); V.knock = Math.max(V.knock, .3); if (T > 2) for (let i = 0; i < 4; i++) { const a = R() * 6.28, e = [P[0] + Math.cos(a) * 1.1, P[1] + Math.sin(a) * .9, P[2] + .1]; V.trac.push({ a: P, b: e, t: 0, w: 2, c: i & 1 ? [.8, .65, 1] : [1, 1, 1], T: .16, full: 1 }); } }
          if (d.id === 'hok') chips(P, 5, 4, () => ({ c: R() < .6 ? [1, .42, .42] : [1, .88, .8] })); if (d.id === 'fro') { star(P, 1.1, [.6, .9, 1], { life: .16 }); chips(P, 12, 5, () => ({ c: R() < .5 ? [.7, .93, 1] : [1, 1, 1], s: .16 + R() * .16 })); smoke(P, 5, .8, [.88, .98, 1]); V.text(MAP.beast[0], 5.1, MAP.beast[1] + 1.5, '凍住了，快打！', '#a5ecff', 24, 1); } break; }
        case 'meat': V.burst(d.a[0], 1.2, d.a[2], 5, () => ({ vx: (R() - .5) * 3, vy: 2 + R() * 2, vz: (R() - .5) * 3, k: 14, s: .18, c: [1, .75, .6], life: .4, g: 8, rot: R() * 6 })); break;
        case 'las': star(AUTO.muz(m, 1.4, .9), 1, [1, .55, .85]); break;
        case 'num': V.text(MAP.beast[0] + (d.at[0] - MAP.beast[0]) * 1.25, 3.4, d.at[2], fmt(d.d), { gat: '#ffe08a', rok: '#ffb08a', bal: '#d3c2ff', las: '#ffb3e2' }[d.id] || '#fff', d.id === 'gat' || d.id === 'las' ? 17 : 23, .7); break;
        case 'new': case 'evo': { const [x, z] = AUTO.spot(m); V.pops['au' + m.id] = V.t; V.text(x, 3.4, z, m.names[T] + '！', '#ffd45e', 30, 1.5); smoke([x, .5, z], 8, .9, [1, 1, 1]); V.burst(x, 1, z, 22, i => { const a = i / 22 * 6.28, w = 3 + R() * 2; return { vx: Math.cos(a) * w, vy: 3 + R() * 4, vz: Math.sin(a) * w, k: 14, s: .24, c: i % 3 ? lite(col) : [1, .9, .5], add: .2, life: .8, g: 9, rot: R() * 6, sp: 8 }; }); if (!S.silent && !AUTO.front(S.p)) V.look = { x: clamp(x, MAP.beast[0] - 3, MAP.beast[0] + 3), z: z - 2, t: 1.7 }; break; }
      }
    },
  });
  AUTO.wrap(View, 'drawPets', function (o, a) { o.apply(this, a); PERF.half('auto', this, () => AUTO.draw(this, a[0], a[1])); });
  AUTO.wrap(View, 'on', function (o, a) { const [e, d] = a; if (e === 'au') return AUTO.fx(this, d); if (e === 'hit' && d.kind === 10) return; return o.apply(this, a); });
}

/* ---------- 聲音：每種機器一個聲音，進化後音色跟著變；音量都壓在主角的武器之下 ---------- */
if (typeof Sound !== 'undefined') AUTO.wrap(Sound, 'play', function (o, a) {
  const [e, d] = a; if (e === 'hit' && d && d.kind === 10) return; if (e !== 'au') return o.apply(this, a); const T = d.T || 0;
  switch (d.k) {
    case 'gat': if (this.ok('auG', T > 1 ? .07 : .1)) { if (T < 2) { this.noise(2600, 5200, .05, .07, 3); this.tone(T ? 520 : 380, 240, .05, .05, 'triangle'); } else { this.noise(3000, 500, .05, T > 2 ? .12 : .1, .7); this.tone(T > 2 ? 230 : 190, 80, .05, .09, 'square'); } } break;
    case 'puff': if (this.ok('auP', .06)) { if (T < 2) { this.tone(140, 55, .2, .26, 'triangle'); this.noise(500, 1500, .2, .1, 1); } else { this.noise(700, 3400, .38, T > 2 ? .1 : .18, .8); this.tone(120, 60, .16, .16, 'sawtooth'); } } break;
    case 'fire': if (d.id === 'bal' && this.ok('auB', .2)) { if (T < 2) { this.tone(T ? 210 : 160, 60, .16, .3, 'triangle'); this.noise(1400, 4200, .1, .14, 2); } else { this.tone(2400, 180, .22, .12, 'sawtooth'); this.tone(90, 40, .25, .3); this.noise(6000, 900, .18, .14, 1); } }
      if (d.id === 'hok' && this.ok('auH', .2)) { this.noise(1800, 4400, .08, .1, 3); for (let i = 0; i < 5; i++) this.tone(T > 1 ? 620 : 420, T > 1 ? 560 : 360, .03, .04, 'square', .3 + i * .07); if (T > 2) this.tone(110, 150, .4, .12, 'sawtooth', .05); }
      if (d.id === 'fro' && this.ok('auF', .3)) { if (T < 2) this.noise(500, 1700, .22, .12, 1); else this.noise(5200, 2600, T > 2 ? 1.2 : .8, .12, .7, 'highpass'); } break;
    case 'land': if (d.id === 'rok') { if (this.ok('auL', .09)) { this.tone(T > 1 ? 105 : 130, 34, T === 3 ? .2 : .32, T === 3 ? .26 : .42); this.noise(1500, 110, T === 3 ? .18 : .32, T === 3 ? .18 : .28, .6, 'lowpass'); if (!T) this.noise(4200, 2600, .1, .1, 2); } } else if (d.id === 'bal') { if (this.ok('auM', .1)) { this.tone(130, 45, .18, .28); this.noise(2200, 400, .12, .16); } } else if (d.id === 'fro') { if (this.ok('auN', .2)) [1568, 2093, 2637, 3136].forEach((f, i) => this.tone(f, f * .98, .22, .055, 'triangle', i * .05)); } else if (this.ok('auO', .1)) this.noise(900, 300, .08, .12); break;
    case 'las': if (this.ok('auZ', .4)) { const l = d.sec; this.tone(320, 980, .2, .09, 'sawtooth'); for (const [f, v] of [[220, .06], [331, .04], [T > 1 ? 661 : 441, .03]]) this.tone(f, f * 1.03, l, v, 'sawtooth', .1); this.noise(5200, 4200, l, .03, 1.5, 'bandpass', .1); } break;
    case 'new': case 'evo': if (this.ok('auE', .2)) { this.tone(110, 55, .3, .4); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, f, .22, .13, 'triangle', .06 + i * .06)); } break;
    case 'ready': if (this.ok('auR', .4)) [784, 1047, 1319].forEach((f, i) => this.tone(f, f, .16, .1, 'triangle', i * .07)); break;
  }
});

/* ---------- 「武器」分頁的第二區：接在手上武器下面，一台一張卡 ---------- */
if (typeof Hud !== 'undefined' && Hud.prototype.drawWeps) AUTO.wrap(Hud, 'drawWeps', function (o, a) {
  let y = o.apply(this, a) + 4; const [c, x0, pw] = a, S = this.sim, s = S.s, ix = x0 + 12, iw = pw - 24, L = AUTO.list, open = L.filter(m => AUTO.open(s, m) || S.lv('m' + m.id)), next = L.find(m => !open.includes(m)); if (!open.length && s.stage < 5) return y;
  this.T(c, '自動武器', ix + 10, y + 16, 19, INK, 'left', 900); this.T(c, '架在戰場兩邊，自己會打', ix + 96, y + 17, 12.5, '#6d659a', 'left', 700); const tx = fmt(Math.floor(S.has('coin'))); this.font(c, 16, 900); const tw = c.measureText(tx).width; this.I(c, 'coin', ix + iw - tw - 22, y + 15, 24); this.T(c, tx, ix + iw - 6, y + 16, 16, INK, 'right', 900); y += 36;
  const tag = (x, yy, lb, t, col, w) => { c.fillStyle = col; rr(c, x, yy - 8, 18, 16, 5); c.fill(); this.T(c, lb, x + 9, yy + .5, 11, '#fff', 'center', 900); this.fit(c, t, x + 23, yy + 1, 12.5, '#4b447a', 'left', 800, w - 23); };
  for (const m of open) {
    const u = upById['m' + m.id], e = upById['e' + m.id], l = S.lv(u.id), T = AUTO.tier(S, m.id), H = l ? 158 : 104, tx2 = ix + 72, w = iw - 82; c.fillStyle = '#fff'; rr(c, ix, y, iw, H, 16); c.fill(); c.fillStyle = '#efe7fb'; rr(c, ix + 8, y + 8, 54, 54, 14); c.fill(); this.I(c, u.icon, ix + 35, y + 35, 45);
    this.font(c, 17, 900); this.T(c, m.names[T], tx2, y + 18, 17, INK, 'left', 900); if (l) { const n = c.measureText(m.names[T]).width; this.T(c, 'Lv ' + l, tx2 + n + 7, y + 19, 12.5, '#8a82b3', 'left', 800); for (let i = 0; i < 4; i++) { c.fillStyle = i <= T ? '#' + m.col.toString(16).padStart(6, '0') : '#e4dcf4'; c.strokeStyle = i <= T ? INK : '#cfc3ea'; c.lineWidth = 1.5; c.beginPath(); c.arc(ix + iw - 14 - (3 - i) * 14, y + 18, 5, 0, 7); c.fill(); c.stroke(); } }
    tag(tx2, y + 38, '強', m.good, TEAL, w); tag(tx2, y + 56, '弱', m.bad, CORAL, w);
    const line = (yy, q, t1, t2, on) => { this.fit(c, t1, ix + 14, yy + 9, 14, INK, 'left', 900, iw - 28 - 104); this.fit(c, t2, ix + 14, yy + 28, 13.5, on ? '#15877a' : '#8a82b3', 'left', 900, iw - 28 - (on ? 104 : 0)); if (on) this.upBtn(c, q, ix + iw - 106, yy); };
    if (!l) { this.fit(c, '還沒架，花銀魚幣就能架起來', ix + 14, y + 83, 13.5, '#15877a', 'left', 900, iw - 28 - 104); this.upBtn(c, u, ix + iw - 106, y + 60); y += H + 6; continue; }
    line(y + 67, u, u.eff.replace(m.names[0], m.names[T]), this.stepTx(u, l, this.bulk(u).n), true); if (T >= 3) line(y + 114, e, '進化到頂了', m.names[3], false); else { const rd = s.stage >= m.need[T + 1]; line(y + 114, e, '進化：' + m.ev, rd ? '變成' + m.names[T + 1] : '第 ' + m.need[T + 1] + ' 隻巨獸後可以變成' + m.names[T + 1], rd); } y += H + 6;
  }
  if (next) { const pad = PADS.find(p => p.id === (next.spot[0] > 0 ? 'tower' : 'cata')), t = !s.pads[pad.id] ? '先蓋「' + pad.name + '」' : '再打 ' + (next.need[0] - s.stage) + ' 隻巨獸就能架'; c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, ix, y, iw, 50, 16); c.fill(); c.globalAlpha = .4; this.I(c, 'm' + next.id, ix + 33, y + 25, 36); c.globalAlpha = 1; this.T(c, '下一台：' + next.names[0], ix + 64, y + 17, 15, INK, 'left', 900); this.fit(c, t, ix + 64, y + 36, 13, '#6d659a', 'left', 800, iw - 100); this.lock(c, ix + iw - 20, y + 27); y += 56; }
  return y + 4;
});

/* ---------- 提示字與圖示 ---------- */
/* 一次架好或進化好幾台（舊進度剛讀進來、管家一口氣買）時，收成一行 */
if (typeof Hud !== 'undefined') AUTO.wrap(Hud, 'update', function (o, a) {
  o.apply(this, a); const Q = this.auQ; if (!Q || !Q.length || this.t - this.auT < 1.2) return; this.auQ = null; if (Q.length < 3) { for (const q of Q) this.toast(q[0], q[1]); return; }
  const n = Q.filter(q => q[2] === 'new').length, e = Q.length - n; this.toast('自動機器：' + (n ? '架好 ' + n + ' 台' : '') + (n && e ? '、' : '') + (e ? '進化 ' + e + ' 次' : ''), Q[Q.length - 1][1]);
});
if (typeof Game !== 'undefined') AUTO.wrap(Game, 'on', function (o, a) {
  const [e, d] = a; o.apply(this, a); if (e !== 'au' || !this.view || !this.hud) return; const m = AUTO.by[d.id], H = this.hud; if (!m) return;
  if (d.k === 'ready') H.toast(d.T ? m.names[d.T - 1] + '可以進化成' + m.names[d.T] + '了' : '新機器：可以架' + m.names[0] + '了', 'm' + d.id);
  if (d.k === 'evo' || d.k === 'new') { (H.auQ = H.auQ || []).push([d.k === 'evo' ? '進化成' + m.names[d.T] + '：' + m.ev : m.names[0] + '架好了：' + m.desc, 'm' + d.id, d.k]); H.auT = this.hud.t; if (this.dirty) this.dirty(); }
});
if (typeof ICO !== 'undefined') {
  const I = ICO, Y = '#ffc233'; Object.assign(ICO, {
    mgat(c) { I._r(c, '#5d6480', 40, 60, 12, 30, 4); I._r(c, '#5d6480', 24, 82, 44, 9, 4); I._r(c, '#8b94b4', 48, 28, 46, 9, 4); I._r(c, '#c6cfe6', 48, 38, 48, 9, 4); I._r(c, '#8b94b4', 48, 48, 46, 9, 4); I._r(c, Y, 14, 24, 40, 38, 9); I._c(c, '#e8a020', 33, 43, 9); },
    mrok(c) { c.save(); c.translate(50, 50); c.rotate(-.7); I._p(c, '#ffc233', [-46, 0, -28, -12, -28, 12]); I._p(c, '#e2574c', [-30, -24, -8, -12, -8, 12, -30, 24]); I._r(c, '#fff3dc', -28, -13, 50, 26, 5); I._p(c, '#e2574c', [20, -13, 46, 0, 20, 13]); I._n(c, 0, () => I._c(c, '#5cbfe8', 2, 0, 6)); c.restore(); },
    mhok(c) { c.save(); c.lineCap = 'round'; for (const [w, k] of [[21, INK], [11, '#2fb3a4']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.moveTo(56, 12); c.lineTo(56, 58); c.arc(40, 58, 16, 0, 3.0); c.stroke(); } c.restore(); I._c(c, '#c6cfe6', 56, 14, 9); c.save(); c.translate(50, 48); c.scale(.46, .46); I.meat(c); c.restore(); },
    mbal(c) { c.save(); c.translate(50, 50); c.rotate(-.785); c.lineCap = 'round'; for (const [w, k] of [[17, INK], [9, '#9a7bff']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.moveTo(-8, -40); c.quadraticCurveTo(40, 0, -8, 40); c.stroke(); } I._r(c, '#8b94b4', -40, -5, 72, 10, 4); I._p(c, '#d9ccff', [26, -13, 50, 0, 26, 13]); c.restore(); },
    mfro(c) { c.save(); c.translate(50, 50); c.lineCap = 'round'; for (const [w, k] of [[17, INK], [8, '#8fe2ff']]) { c.lineWidth = w; c.strokeStyle = k; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * 1.0472); c.beginPath(); c.moveTo(0, -38); c.lineTo(0, 38); for (const e of [-1, 1]) { c.moveTo(-11, e * 31); c.lineTo(0, e * 21); c.lineTo(11, e * 31); } c.stroke(); c.restore(); } } c.restore(); },
    mlas(c) { I._p(c, '#8fe9ff', [50, 40, 96, 14, 96, 26, 54, 48]); I._p(c, '#ff8fd8', [54, 46, 98, 42, 98, 56, 54, 54]); I._p(c, Y, [54, 52, 96, 74, 96, 86, 50, 60]); I._r(c, '#fff', 0, 44, 30, 12, 3); I._p(c, '#ff5fc8', [40, 14, 68, 78, 12, 78]); I._n(c, 0, () => I._p(c, '#ffd0ee', [40, 28, 50, 52, 28, 60])); },
    ...Object.fromEntries(AUTO.list.map(m => ['e' + m.id, c => { I['m' + m.id](c); c.save(); c.translate(56, 52); c.scale(.48, .48); c.lineWidth = 12; I._p(c, '#2fd39a', [50, 4, 96, 52, 70, 52, 70, 96, 30, 96, 30, 52, 4, 52]); c.restore(); }])),
  });
}
