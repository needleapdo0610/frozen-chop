/* 砍到天荒地凍 — 野外：坐雪橇去的小地圖，一群一群的小怪，一直往下一層打（所有零件之後、main.js 之前載入）
   作法：野外是同一個世界裡很遠的一塊地（z 在 300 以外），主角、武器、特效、聲音全部照原本的跑。
   出手時把「巨獸」暫時換成面前那隻小怪，跑原本的 strike，再把那一下照武器的範圍分給旁邊的小怪。
   只給：毛球（換鯛魚燒）、屬性石、標本。不給肉和銀魚幣，所以不會讓收入變快。 */
'use strict';
const WILD = (() => {
  const CX = 0, CZ = 420, RX = 12.5, RZ = 12.5, FAR = 300;
  /* 六種小怪。hp = 幾倍的基本血量，u = 掉幾顆毛球 */
  const KIND = {
    bun: { n: '雪麻糬', r: .43, hp: 1, sp: 3.1, wind: .62, tip: '一大群一起衝過來，掃一片最快' },
    shell: { n: '冰殼蝸牛', r: .5, hp: 1.3, sp: 1.7, wind: .8, sh: 1, tip: '冰板先擋掉一下。一次掃到整排，冰板一起碎' },
    berry: { n: '果凍莓', r: .48, hp: 1.7, sp: 2.2, wind: .75, tip: '打破會彈出三顆小的，站近一點一起收掉' },
    nut: { n: '刺毛栗', r: .44, hp: 1.25, sp: 1.9, wind: .85, tip: '捲成球直直滾過來，看到地上的線就讓開' },
    mini: { n: '小果凍莓', r: .27, hp: .4, sp: 3.7, wind: .6 },
    boss: { n: '麻糬團長', r: .95, hp: 8, sp: 1.6, wind: 1.05, tip: '每五層來一隻，會吹哨子叫幫手' },
    gold: { n: '金麻糬', r: .46, hp: 2.2, sp: 4.3, wind: 9, tip: '看到人就跑，抓到掉一大堆毛球' },
  };
  const SPEC = ['bun', 'shell', 'berry', 'nut', 'gold'];
  /* 每把武器打小怪的範圍。arc = 身前一片（R 起手距離、r 掃多遠、a 半個角度）、line = 直線（w 半寬）、ring = 落點一圈（r 半徑）
     n = 一下最多幾隻，m = 第二隻以後吃幾成；pw = 在野外的整體倍率；s = 收尾招時多幾隻、多大 */
  const AREA = {
    blade: { k: 'arc', R: 2.0, r: 2.45, a: .8, n: 2, m: .6, s: [2, 1.25] }, twin: { k: 'arc', R: 1.8, r: 2.2, a: 1.0, n: 2, m: .4, s: [2, 1.3] },
    gun: { k: 'ring', R: 7.6, r: 1.2, n: 2, m: .3, s: [2, 1.5] }, bow: { k: 'line', R: 9, w: .6, n: 2, m: .45, s: [3, 1.6] },
    spear: { k: 'line', R: 3.4, r: 5.6, w: 1.0, n: 8, m: .95, s: [4, 1.4], brk: 1 }, axe: { k: 'arc', R: 2.5, r: 3.4, a: 1.6, n: 9, m: .8, s: [6, 1.25] },
    hammer: { k: 'ring', R: 2.4, r: 2.7, n: 12, m: .95, s: [8, 1.3], kb: 6, st: .7, brk: 1 }, staff: { k: 'ring', R: 6, r: 2.8, n: 12, m: 1, s: [6, 1.35], slow: 1.6, pw: 1.25 },
  };
  /* 一個字講完：這把是打王的還是清怪的 */
  const ROLE = { blade: 'king', twin: 'king', gun: 'king', bow: 'king', axe: 'mob', hammer: 'mob', spear: 'mob', staff: 'mob' }, RN = { king: '打王', mob: '清怪', both: '都行' };
  const KING = 1.12; // 打王武器對獸王多幾成；清怪武器不變，沒有人變弱
  const role = W => W.role === 'boss' ? 'king' : W.role || ROLE[W.id] || (area(W).n >= 5 ? 'mob' : 'king');
  const area = W => W.area || AREA[W.id] || (AREA[W.id] = W.far ? { k: 'ring', R: Math.min(8, W.reach), r: 1.3, n: W.tr[2] + 1, m: .55, s: [4, 1.5] } : { k: 'arc', R: W.reach, r: W.tr[1], a: 1, n: W.tr[2] + 1, m: .6, s: [3, 1.3] });
  /* 一隻的基本血量：每層多一成六，火力變兩倍大約能多撐五層。數字不顯示給玩家看 */
  const U0 = 13, UP = 1.16, unit = L => U0 * Math.pow(UP, L - 1);
  const FLUFF = 60; // 幾顆毛球換 1 個鯛魚燒
  const fresh = () => ({ o: 0, b: 0, k: 0, f: 0, n: 0, m: 0, st: [0, 0, 0, 0, 0, 0, 0], lv: [0, 0, 0, 0, 0, 0, 0], sp: {}, pt: [0, 0, 0, 0, 0], gd: 0, cr: 0, q: { d: 0, f: 0, c: [0, 0, 0, 0] } });
  const of = S => { let w = S.s.wl; if (!w || typeof w !== 'object') w = S.s.wl = fresh(); if (S.wlR === w) return w; const f = fresh(); for (const k in f) if (w[k] === undefined || w[k] === null || typeof w[k] !== typeof f[k]) w[k] = f[k]; for (const k of ['b', 'k', 'f', 'n', 'm', 'gd', 'cr']) w[k] = Math.max(0, +w[k] || 0); w.b = Math.min(9999, Math.floor(w.b)); for (const k of ['st', 'lv', 'pt']) w[k] = f[k].map((v, i) => Math.max(0, Math.floor(+(w[k] || [])[i]) || 0)); w.lv = w.lv.map(v => Math.min(10, v)); w.q = { ...f.q, ...w.q }; w.q.c = f.q.c.map((v, i) => Math.max(0, +(w.q.c || [])[i] || 0)); S.wlR = w; return w; };
  const open = S => !!S.s.wl && !!S.s.wl.o, ready = S => S.s.kills >= 10 && !!S.s.pads.stall && !!S.s.pads.forest;
  const far = z => z > FAR, inside = S => !!(S.wld && S.wld.on);
  const hasEl = () => typeof ELEM !== 'undefined' && !!ELEM.list, hasCh = () => typeof CHEST !== 'undefined' && !!CHEST.of;
  const cps = L => 5 * Math.floor((L - 1) / 5) + 1;
  /* 主角現在每秒大概打多少（手上最順的那把） */
  const might = S => { const t = S.st; let b = 0; for (const W of S.weps()) b = Math.max(b, W.dmg / W.cd * (1 + (W.sup - 1) / W.every)); return b * t.pd * (1 + 2 * t.crit) * (1 + t.powl) * S.mix(0) * t.aspd / BAL.chop * 1.25; };
  /* 從第幾層開始：最高紀錄往前退兩層，再退到最近的 1、6、11…；第一次照你現在的火力，挑一下就能打倒一隻的地方 */
  const startOf = S => { const w = of(S), key = w.b + ':' + S.s.kills + ':' + S.lv('dmg'); if (S.wlS && S.wlS[0] === key) return S.wlS[1]; let L = Math.max(1, w.b - 2); if (!w.b) { const m = might(S) * .3; while (L < 300 && unit(L + 1) < m) L++; } L = cps(L); S.wlS = [key, L]; return L; };
  const elOf = (S, L) => { const n = hasEl() ? ELEM.list.length : 1, id = Lay.now ? Lay.now.id || 'dawn' : 'dawn'; let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % n; return hasEl() ? (h + Math.floor((L - 1) / 5)) % n : -1; };
  const cost = l => 4 + 2 * l; // 屬性石：升到下一級要幾顆，10 級封頂
  /* 掉的東西進到誰家：寶箱零件在就直接給，還沒上線就先記著，上線那天一起給 */
  const give = (S, d, f = 0, c = null) => { const w = of(S), q = w.q; q.d += d; q.f += f; if (c) c.forEach((v, i) => q.c[i] += v); flush(S); };
  const flush = S => { const q = of(S).q; if (!hasCh() || !(q.d || q.f || q.c.some(v => v))) return; const r = CHEST.of(S).raw; const d = Math.floor(q.d), f = q.f, k = q.c.slice(); q.d -= d; q.f = 0; q.c = [0, 0, 0, 0]; void r; CHEST.got(S, d, f, k, 'wild'); };
  /* 第一次到某一層的獎勵 */
  const prize = L => L % 50 === 0 ? { t: '鯛魚燒 60 條', d: 60, i: 'food' } : L % 25 === 0 ? { t: '鯛魚燒 30 條', d: 30, i: 'food' } : L % 10 === 0 ? { t: '鯛魚燒 15 條', d: 15, i: 'food' } : L % 5 === 0 ? { t: '鯛魚燒 4 條', f: 4, i: 'food' } : null;
  /* 雪橇站放哪：MAP.wild 指定就用，不然在村子裡找離出生點不遠、不壓到任何東西的空地 */
  let sig = '', at = [0, 0]; const RAD = 1.25;
  const place = () => {
    const M = MAP; if (M.wild) return at = M.wild; const L = Lay.now, k = L.id + Lay.ver + (M.chest || '') + (M.dummy || ''); if (k === sig) return at; sig = k; const o = [];
    const add = (v, r) => { if (Array.isArray(v) && v.length >= 2 && typeof v[0] === 'number' && typeof v[1] === 'number') o.push([v[0], v[1], r]); };
    for (const q in M) if (!/^(hareW|home|recruit|custIn|custOut|beastIn|muster|hare)$/.test(q)) add(M[q], /(In|Out)$/.test(q) ? .7 : { store: 2, furnace: 1.7, fire: 1.4, stall: 1.5, vein: 2.1, chest: 2, light: 1.6 }[q] || 1.1);
    for (const q in M.fac || {}) add(M.fac[q], 2.3); for (const p of PADS) add(p.at, 1.4); for (const p of [POT, TOTEM, MENUP]) add(p.at, p === POT ? 1.9 : 1.4); for (let i = 0; i < 5; i++) o.push([M.recruit[0] + i * .95, M.recruit[1], .6]); o.push([...M.home, 1.6]);
    for (const l of L.links) for (const p of [l.p[0], l.p[l.p.length - 1]]) o.push([p[0], p[1], l.w / 2 + .6]);
    let best = null, bs = 1e9; const H = M.home; for (const q in L.cells) if (/^camp\d*$/.test(q)) { const C = L.cells[q]; for (let x = C.x - C.w / 2 + 2; x <= C.x + C.w / 2 - 2; x += .4) for (let z = C.z - C.h / 2 + 2; z <= C.z + C.h / 2 - 2; z += .4) { if (Lay.sd(C, x, z) > -2.1) continue; let s = Math.abs(Math.hypot(x - H[0], (z - H[1]) * 1.1) - 7) + (q === 'camp' ? 0 : 6); let near = 1e9; for (const v of o) near = Math.min(near, Math.hypot(v[0] - x, v[1] + 0 - z) - v[2] - RAD, Math.hypot(v[0] - x, v[1] - z - 1.6) - v[2] * .8 - .7); if (near < 0) s += 40 - near * 30; for (const r of L.roads || []) { const d = Lay.sl(r, x, z); if (d < .7) s += 5 * (.7 - d); } if (s < bs) { bs = s; best = [x, z]; } } }
    place.gap = bs; return at = best || [H[0] + 3, H[1] + 3];
  };
  const rim = (k, a) => k < 1.02 ? 0 : (k - 1.02) * 2.1 + Math.max(0, k - 1.25) * 1.6 + Math.sin(a * 7) * .25 * (k - 1.02);
  return { CX, CZ, RX, RZ, FAR, KIND, SPEC, AREA, ROLE, RN, KING, role, area, U0, UP, unit, FLUFF, BAG: 300, fresh, of, open, ready, far, inside, might, hasEl, hasCh, startOf, cps, elOf, cost, give, flush, prize, place, get at() { return at; }, RAD, rim, busy: 0 };
})();

/* ================= 規則 ================= */
{
  /* 很遠的那塊地：不是任何一區。畫面和自動換版問「在不在戰場」時說在，規則裡問時說不在 */
  const wl = (k, f) => { const o = Lay[k]; Lay[k] = function (...a) { return f.call(this, o, ...a); }; };
  wl('region', function (o, x, z) { return z > WILD.FAR ? 9 : o.call(this, x, z); }); wl('inF', function (o, q) { return q.z > WILD.FAR ? !WILD.busy : o.call(this, q); });
  wl('fd', function (o, x, z) { return z > WILD.FAR ? 99 : o.call(this, x, z); }); wl('y', function (o, x, z) { return z > WILD.FAR ? 0 : o.call(this, x, z); }); wl('inYard', function (o, x, z, m) { return z > WILD.FAR ? false : o.call(this, x, z, m); });
  const SF = { v: 1, grip: 1, heal: -2 }; wl('surf', function (o, x, z) { if (z > WILD.FAR) { SF.v = 1.34 / (MAP.pace || 1); return SF; } return o.call(this, x, z); });
  const clampW = (p, r = .35) => { const x = p.x - WILD.CX, z = p.z - WILD.CZ, k = Math.hypot(x / (WILD.RX - r), z / (WILD.RZ - r)); if (k > 1) { p.x = WILD.CX + x / k; p.z = WILD.CZ + z / k; return true; } return false; };
  wl('confine', function (o, p, P, r) { if (p.z > WILD.FAR) { clampW(p, r); return p; } return o.call(this, p, P, r); });
  WILD.clamp = clampW;

  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; if (typeof o !== 'function') { console.warn('野外：找不到 Sim.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; }, nil = () => { };
  const KS = ['bun', 'shell', 'berry', 'nut'];
  wrap('load', function (o, ...a) { this.wld = null; this.wlR = null; const r = o.apply(this, a); this.wld = { on: 0, C: [], D: [], hz: [], dead: [], st: 'off', L: 0, t: 0 }; this.wlC = null; WILD.place(); if (this.s.wl) WILD.of(this); return r; });
  wrap('cols', function (o) { const c = o.call(this); if (WILD.away || !WILD.open(this)) return c; const q = WILD.place(); if (this.wlC && this.wlC.c === c && this.wlC.q === q) return this.wlC.o; this.wlC = { c, q, o: [...c, [q[0], q[1], 1.0]] }; return this.wlC.o; });
  wrap('migrate', function (o, tr) { const w = this.s.wl, r = o.call(this, tr); if (r && w) { this.s.wl = w; this.wlR = null; this.wlC = null; WILD.of(this); } return r; });
  /* 打王武器對獸王多一成二。稻草人選「獸王」時也看得到 */
  wrap('hurt', function (o, d, x, z, kind, far) { if (kind === 0 && (this.b.info.boss || this.D && this.D.on && this.D.tg === 1) && WILD.role(this.wep()) === 'king') d *= WILD.KING; return o.call(this, d, x, z, kind, far); });
  if (typeof DMY !== 'undefined') DMY.sweep = (S, W) => { const q = WILD.area(W), n = Math.min(DMY.N, q.n + (S.p.rage > 0 ? 2 : 0)); return Math.max(1, Math.round(1 + (n - 1) * q.m)); };

  /* ---- 進出 ---- */
  P.wildGo = function (L) {
    const w = WILD.of(this), W = this.wld, p = this.p; if (W.on || p.stun > 0) return false; L = Math.max(1, Math.min(L || WILD.startOf(this), Math.max(WILD.startOf(this), w.b + 1)));
    Object.assign(W, { on: 1, C: [], D: [], hz: [], dead: [], L, L0: L, st: 'wait', t: .9, time: 0, kills: 0, combo: 0, comT: 0, got: 0, gotS: 0, best0: w.b, let: 0, fr: 0, hold: 0, tips: 0 }); p.x = p.px = WILD.CX; p.z = p.pz = WILD.CZ - 6.5; p.vx = p.vz = 0; p.rot = 0; p.safe = Math.max(p.safe || 0, 1.5); p.hp = Math.max(p.hp, this.st.php); p.aim = null; this.ev('wildIn', { L }); return true;
  };
  /* where：camp 回雪橇站、boss 直接到獸王前面 */
  P.wildOut = function (where, why) {
    const W = this.wld, p = this.p; if (!W.on) return; for (const q of W.D) this.wildTake(q); W.D = []; W.on = 0; const q = where === 'boss' ? [MAP.beast[0], MAP.beast[1] + 8.6] : [WILD.place()[0], WILD.place()[1] + 1.9]; p.x = p.px = q[0]; p.z = p.pz = q[1]; p.vx = p.vz = 0; p.safe = 2; p.stun = 0; p.near = false; p.aim = null; W.atS = 1; if (p.hp <= 0 || why === 'ko') p.hp = this.st.php; if (where === 'boss' && this.b.st === 'enter' && this.b.info.boss) this.b.t = Math.max(this.b.t, -2); if (W.hold && where !== 'boss') this.b.t = Math.max(this.b.t, -4);
    W.C = []; W.hz = []; W.dead = []; this.s.fighters = this.fighters.length; this.ev('wildOut', { where, why, L: W.L, best: WILD.of(this).b, rec: WILD.of(this).b > W.best0, kills: W.kills, got: W.got, gotS: W.gotS, time: W.time });
  };
  /* ---- 出怪 ---- */
  const add = (S, k, x, z, o = {}) => { const W = S.wld, K = WILD.KIND[k], hp = WILD.unit(W.L) * K.hp * (o.hp || 1), c = { k, x, z, r: K.r * (o.sc || 1), sc: o.sc || 1, hp, max: hp, sh: K.sh ? 1 + (W.L > 30 ? 1 : 0) : 0, st: 'pop', t: -(o.d || 0), rot: Math.PI, walk: R() * 6, vx: 0, vz: 0, kx: 0, kz: 0, flash: 0, sq: 0, cd: .5 + R() * 1.2, ph: R() * 6, spd: 0, slow: 0, seed: R() }; W.C.push(c); return c; };
  WILD.add = add;
  /* 每層的組合：一般四種輪流當主角，第五層是小頭目；越後面隻數越多，最多 18 */
  const plan0 = L => { const i = (L - 1) % 5, m = Math.min(1, (L - 1) / 28); return i === 4 ? [['boss', 1], ['bun', 8 + Math.round(4 * m)]] : i === 0 ? [['bun', 12 + Math.round(7 * m)]] : i === 1 ? [['shell', 7 + Math.round(4 * m)], ['bun', L > 6 ? 5 + Math.round(3 * m) : 3]] : i === 2 ? [['berry', 6 + Math.round(3 * m)], ...(L > 10 ? [['shell', 3]] : [])] : [['nut', 6 + Math.round(4 * m)], ['bun', 5 + Math.round(4 * m)]]; };
  /* 前七層隻數少一點，剛開放時只有一兩把武器、三顆愛心 */ const plan = L => plan0(L).map(([k, n]) => [k, k === 'boss' ? 1 : Math.max(2, Math.round(n * Math.min(1, .5 + .07 * L)))]);
  WILD.plan = plan;
  const wave = (S) => {
    const W = S.wld, p = S.p, L = W.L, w = WILD.of(S), PL = plan(L); W.st = 'fight'; W.t = 0; W.all = 0; W.calls = 0; W.el = WILD.elOf(S, L); W.tip = PL[0][0]; let a = Math.atan2(WILD.CX - p.x, WILD.CZ - p.z); if (Math.hypot(WILD.CX - p.x, WILD.CZ - p.z) < 3) a = R() * TAU; a += (R() - .5) * 1.2;
    PL.forEach(([k, n], j) => { const b = a + j * (1.5 + R()), D = 7.6, cx = p.x + Math.sin(b) * D, cz = p.z + Math.cos(b) * D; for (let i = 0; i < n; i++) { let x, z; if (k === 'shell') { const o = i - (n - 1) / 2, row = 0; x = cx + Math.cos(b) * o * 1.02 + row; z = cz - Math.sin(b) * o * 1.02; } else { const q = i * 2.4, r = .55 * Math.sqrt(i) * (k === 'nut' ? 1.5 : 1.12); x = cx + Math.sin(q) * r; z = cz + Math.cos(q) * r; } const c = { x, z }; clampW(c, .8); add(S, k, c.x, c.z, { d: k === 'boss' ? 0 : i * .035 + j * .5 }); } });
    w.gd++; if (L > 3 && (R() < .06 || w.gd > 22)) { w.gd = 0; const b = a + 3; const c = { x: p.x + Math.sin(b) * 6, z: p.z + Math.cos(b) * 6 }; clampW(c, 1); add(S, 'gold', c.x, c.z, { d: .8 }); S.ev('wildGold'); }
    W.all = W.C.length; S.ev('wildWave', { L, tip: W.tip, el: W.el });
  };
  /* ---- 掉東西 ---- */
  P.wildTake = function (q) { const w = WILD.of(this), W = this.wld; if (q.k === 's') { w.st[q.el] += q.n; W.gotS += q.n; this.ev('wildStone', q); return; } w.f += q.n; w.n += q.n; W.fl = (W.fl || 0) + q.n; if (w.f >= WILD.FLUFF) { const c = Math.floor(w.f / WILD.FLUFF); w.f -= c * WILD.FLUFF; W.got += c; WILD.give(this, c); this.ev('wildDust', { n: c }); } else this.ev('wildPick', w.f); };
  const drop = (S, x, z, n, k = 'f', el = 0) => { const W = S.wld; if (W.D.length > 70) { W.D[0].n += n; if (k === 'f') return; } const a = R() * TAU, v = 1.5 + R() * 2.5; W.D.push({ x, y: .7, z, vx: Math.sin(a) * v, vy: 4 + R() * 3, vz: Math.cos(a) * v, n, k, el, t: 0, rest: 0, rot: R() * 6 }); };
  const kill = (S, c, dx, dz) => {
    const W = S.wld, w = WILD.of(S), i = WILD.SPEC.indexOf(c.k), L = W.L; c.hp = 0; c.st = 'dead'; w.k++; W.kills++; W.sw++; W.combo = W.comT > 0 ? W.combo + 1 : 1; W.comT = 1.6; const l = Math.hypot(dx, dz) || 1, big = c.k === 'boss', v = big ? 3 : 4 + R() * 4; W.dead.push({ k: c.k, x: c.x, z: c.z, y: .1, vx: dx / l * v + (R() - .5) * 2, vz: dz / l * v + (R() - .5) * 2, vy: big ? 8 : 6 + R() * 3.5, t: 0, T: big ? .75 : .34 + R() * .16, rot: c.rot, sp: 9 + R() * 8, sc: c.sc, el: W.el });
    if (W.dead.length > 40) W.dead.shift(); const more = 1 + Math.min(.6, L * .012), n = { boss: 14, gold: 26, mini: .35 }[c.k] || 1, k = c.k === 'boss' ? 8 : c.k === 'gold' ? 12 : 1; for (let j = 0; j < k; j++) drop(S, c.x, c.z, n * more / k);
    if (WILD.hasEl() && (c.k === 'boss' || R() < .035)) drop(S, c.x, c.z, c.k === 'boss' ? 2 : 1, 's', W.el);
    if (c.k === 'berry') for (let j = 0; j < 3; j++) { const a = Math.atan2(dx, dz) + (j - 1) * 1.1, q = add(S, 'mini', c.x + Math.sin(a) * .5, c.z + Math.cos(a) * .5); q.st = 'hop'; q.t = 0; q.kx = Math.sin(a) * 5; q.kz = Math.cos(a) * 5; }
    if (i >= 0) { /* 標本：每座營地一套，第一次遇到不會等太久 */ const id = Lay.now.id || 'dawn', m = w.sp[id] || 0; if (!(m >> i & 1)) { w.pt[i]++; if (R() < (c.k === 'gold' ? 1 : .02) || w.pt[i] >= 60) { w.pt[i] = 0; w.sp[id] = m | 1 << i; const all = w.sp[id] === 31; if (all) WILD.give(S, 30); S.ev('wildSpec', { k: c.k, id, all }); } } }
    S.count('wild'); S.ev('wildPop', { x: c.x, z: c.z, k: c.k, n: W.sw });
  };
  /* ---- 出手 ---- */
  /* 照武器的範圍挑出打得到的，回傳 [小怪, 幾成] */
  const reach = (S, W0, t, sup, rg) => {
    const p = S.p, q = WILD.area(W0), g = sup ? q.s[1] : 1, n = q.n + (sup ? q.s[0] : 0) + (rg ? 2 : 0), dx = t.x - p.x, dz = t.z - p.z, d0 = Math.hypot(dx, dz) || 1, ux = dx / d0, uz = dz / d0, L = [];
    for (const c of S.wld.C) { if (c === t || c.st === 'dead' || c.t < 0) continue; const ex = c.x - p.x, ez = c.z - p.z, d = Math.hypot(ex, ez); let ok = false, o = 0; if (q.k === 'arc') { ok = d < q.r * g + c.r && Math.acos(clamp((ex * ux + ez * uz) / (d || 1), -1, 1)) < q.a * (sup ? 1.6 : 1); o = d; } else if (q.k === 'line') { const a = ex * ux + ez * uz, s = Math.abs(ex * uz - ez * ux); ok = a > -.2 && a < (q.r || q.R) * (sup ? 1.15 : 1) + c.r && s < q.w * g + c.r * .8; o = a; } else { o = Math.hypot(c.x - t.x, c.z - t.z); ok = o < q.r * g + c.r; } if (ok) L.push([c, q.m, o]); }
    L.sort((a, b) => a[2] - b[2]); return [[t, 1, 0], ...L.slice(0, n - 1)];
  };
  WILD.reach = reach;
  const strike = (S, W0, t, cdW, one) => {
    const p = S.p, W = S.wld, b0 = S.b, B = MAP.beast, fr = S.frostT, hurt0 = S.hurt, BIG = 1e6, max = Math.max(1e-9, t.max), info = { boss: false, n: 0, rx: 1, bars: 1, id: 'yak', atk: 'stomp', el: W.el >= 0 && typeof ELEM !== 'undefined' ? ELEM.list[W.el].id : undefined, wild: 1 }; let main = 1; W.sw = 0; const n0 = W.C.filter(c => c.st !== 'dead' && c.k !== 'gold').length;
    S.b = { info, size: .22, max, hp: max * BIG, acc: 0, st: 'on', t: 0, z: t.z, cd: 9, flash: 0, punch: 0, atk: 0, lean: 0, sh: 0, shM: 1, brk: 0, ly: 1 }; MAP.beast = [t.x, t.z]; WILD.swing = 1;
    S.armor = S.breakBars = S.killBeast = S.dropSlice = nil; S.layers = () => 1; S.chip = nil;
    S.hurt = function (v, x, z, kind, far) {
      const sup = W0.kind === 'gun' ? p.shell === 0 : p.hits % W0.every === 0, rg = p.rage > 0, L = one ? [[t, 1]] : main ? reach(S, W0, t, sup, rg) : [[t, 1]]; const b = S.b; b.hp = max * BIG; b.acc = 0; WILD.multi = main ? L.length : 1; hurt0.call(S, v, x, z, kind, far); const q = WILD.area(W0), d = (max * BIG - b.hp) * (q.pw || 1); b.hp = max * BIG; W.hitN = L.length;
      for (const [c, m] of L) { if (c.st === 'dead') continue; const ex = c.x - p.x, ez = c.z - p.z, l = Math.hypot(ex, ez) || 1, kb = (q.kb || 3.2) * (sup ? 1.5 : 1) / (c.k === 'boss' ? 5 : 1); c.flash = 1; c.sq = 1; if (c.sh > 0) { c.sh--; S.ev('wildCrack', { x: c.x, z: c.z }); c.kx = ex / l * 2; c.kz = ez / l * 2; if (!q.brk || c.sh > 0) continue; } c.hp -= d * m; c.kx = ex / l * kb; c.kz = ez / l * kb; if (q.st && c.k !== 'boss') { c.stun = q.st * (sup ? 1.5 : 1); if (c.st === 'wind') { c.st = 'go'; c.cd = .6; } } if (q.slow) c.slow = q.slow; if (c.hp <= 0) kill(S, c, ex, ez); }
      main = 0;
    };
    try { one ? one() : S.strike(W0, S.b, S.b.size, cdW); } finally { for (const k of ['armor', 'breakBars', 'killBeast', 'dropSlice', 'layers', 'chip', 'hurt']) delete S[k]; S.b = b0; MAP.beast = B; S.frostT = fr; WILD.swing = 0; }
    if (W.sw >= 3) { const all = n0 >= 6 && W.sw >= n0; S.ev('wildSweep', { n: W.sw, all, x: t.x, z: t.z }); }
  };
  /* 新武器（arms.js）自己決定什麼時候打誰：把 fn 裡那一下算到這一隻身上 */
  WILD.hit = (S, c, fn) => strike(S, S.wep(), c, BAL.chop, fn); WILD.now = S => S.wld;
  /* ---- 小怪 ---- */
  const bite = (S, c, x, z) => { const p = S.p; if (p.safe > 0 || p.stun > 0) return; if (Math.hypot(p.x - x, p.z - z) > c) return; p.hp--; p.rg = 9; p.hurt = 1; p.stun = .28; p.safe = S.wld.L < 11 ? 2.4 : 1.5; S.wld.combo = 0; S.ev('ouch', 0); S.ev('wildOuch'); };
  const stepC = (S, dt) => {
    const W = S.wld, p = S.p, L = W.L; if (W.C.some(c => c.st === 'dead' || c.gone)) W.C = W.C.filter(c => c.st !== 'dead' && !c.gone); const C = W.C; let busy = 0, rolls = 0; for (const c of C) { if (c.st === 'wind' || c.st === 'roll' || c.st === 'bite') busy++; if (c.k === 'nut' && (c.st === 'wind' || c.st === 'roll')) rolls++; } const mr = 1 + (L > 12 ? 1 : 0) + (L > 32 ? 1 : 0); const mx = L < 6 ? 1 : Math.min(6, 2 + Math.floor(L / 10)), fast = 1 + Math.min(.45, L * .009) + (W.t > 35 ? .25 : 0);
    for (const c of C) {
      const K = WILD.KIND[c.k]; c.t += dt; c.flash = Math.max(0, c.flash - dt * 7); c.sq = Math.max(0, c.sq - dt * 5); c.spd = 0; c.slow = Math.max(0, c.slow - dt); if (c.t < 0) continue; const sl = c.slow > 0 ? .5 : 1;
      if (c.kx || c.kz) { c.x += c.kx * dt; c.z += c.kz * dt; const f = Math.exp(-dt * 7); c.kx *= f; c.kz *= f; if (Math.abs(c.kx) + Math.abs(c.kz) < .2) c.kx = c.kz = 0; }
      if (c.stun > 0) { c.stun -= dt; clampW(c, .5); continue; }
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1, look = Math.atan2(dx, dz); c.cd -= dt * sl;
      if (c.st === 'pop') { if (c.t > .45) { c.st = 'go'; c.t = 0; } c.rot = look; continue; } if (c.st === 'hop') { if (c.t > .4) { c.st = 'go'; c.t = 0; } continue; }
      if (c.k === 'gold') { /* 會跑的那一隻：繞著圈子躲，12 秒後鑽回雪裡 */ if (W.t > 14 + 6) { c.gone = 1; S.ev('wildGone'); continue; } const e = Math.hypot(c.x - WILD.CX, c.z - WILD.CZ) / WILD.RX; let vx = -dx / d, vz = -dz / d; if (e > .7) { const tx = -(c.z - WILD.CZ), tz = c.x - WILD.CX, s = tx * vx + tz * vz > 0 ? 1 : -1, l = Math.hypot(tx, tz) || 1; vx = vx * .25 + tx / l * s - (c.x - WILD.CX) / WILD.RX * .5; vz = vz * .25 + tz / l * s - (c.z - WILD.CZ) / WILD.RZ * .5; } const v = d < 6 ? K.sp * sl : K.sp * .35, l = Math.hypot(vx, vz) || 1; c.x += vx / l * v * dt; c.z += vz / l * v * dt; c.rot = angLerp(c.rot, Math.atan2(vx, vz), dt * 9); c.walk += v * dt; c.spd = v; clampW(c, .5); continue; }
      const hit = c.k === 'boss' ? 2.5 : c.r + .85;
      if (c.st === 'wind') { const T = K.wind / fast; if (c.k !== 'nut') c.rot = angLerp(c.rot, look, dt * 5); if (c.t >= T) { if (c.k === 'nut') { c.st = 'roll'; c.t = 0; } else if (c.k === 'boss') { c.st = 'rest'; c.t = 0; c.sq = 1; bite(S, 2.35, c.x, c.z); S.ev('wildSlam', { x: c.x, z: c.z }); } else { c.st = 'bite'; c.t = 0; } } continue; }
      if (c.st === 'bite') { const v = 6.5; if (c.t < .16) { c.x += Math.sin(c.rot) * v * dt; c.z += Math.cos(c.rot) * v * dt; bite(S, c.r + .55, c.x, c.z); } else if (c.t > .3) { c.st = 'rest'; c.t = 0; } clampW(c, .5); continue; }
      if (c.st === 'roll') { const v = 9; c.x += Math.sin(c.rot) * v * dt; c.z += Math.cos(c.rot) * v * dt; c.walk += v * dt; bite(S, c.r + .4, c.x, c.z); if (clampW(c, .5) || c.t > .85) { c.st = 'rest'; c.t = -.5; } continue; }
      if (c.st === 'rest') { if (c.t > .7) { c.st = 'go'; c.t = 0; c.cd = 1.1 + R() * 1.4; } continue; }
      if (c.k === 'boss' && c.cd < -3 && W.calls < 2 && C.length < 12) { W.calls++; c.cd = 1; c.sq = 1; for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(), q = { x: c.x + Math.sin(a) * 1.8, z: c.z + Math.cos(a) * 1.8 }; clampW(q, .8); add(S, 'bun', q.x, q.z, { d: i * .08 }); } W.all += 4; S.ev('wildCall', { x: c.x, z: c.z }); }
      const rng = c.k === 'nut' ? 5.2 : hit; if (d < rng && c.cd <= 0 && busy < mx && (c.k !== 'nut' || rolls < mr)) { if (c.k === 'nut') rolls++; c.st = 'wind'; c.t = 0; c.rot = look; busy++; continue; }
      let vx = 0, vz = 0; const keep = c.k === 'nut' ? 3 : c.k === 'boss' ? 1.6 : c.r + .62; if (d > keep) { vx = dx / d; vz = dz / d; }
      for (const q of C) if (q !== c && q.t >= 0) { const ex = c.x - q.x, ez = c.z - q.z, e = ex * ex + ez * ez, r = (c.r + q.r) * 1.05; if (e < r * r && e > 1e-6) { const m = Math.sqrt(e), k = (r - m) / r * 2.6; vx += ex / m * k; vz += ez / m * k; } }
      const l = Math.hypot(vx, vz); if (l > .02) { const v = K.sp * fast * sl * Math.min(1, l) * (c.k === 'bun' || c.k === 'mini' ? .55 + .9 * Math.max(0, Math.sin(c.walk * 2.2 + c.ph)) : 1); c.x += vx / l * v * dt; c.z += vz / l * v * dt; c.walk += dt * 3.4; c.spd = v; } c.rot = angLerp(c.rot, look, Math.min(1, dt * (c.k === 'shell' ? 2.4 : 8))); clampW(c, .5);
    }
    if (C.some(c => c.st === 'dead' || c.gone)) W.C = C.filter(c => c.st !== 'dead' && !c.gone);
  };
  const stepD = (S, dt) => {
    const W = S.wld, p = S.p, mag = S.st.mag + 1.2; for (const q of W.D) { q.t += dt; if (q.fly) { q.ft += dt / q.fd; const k = Math.min(1, q.ft); q.x = lerp(q.fx, p.x, k * k); q.z = lerp(q.fz, p.z, k * k); q.y = lerp(q.fy, 1.1, k) + Math.sin(k * Math.PI) * .9; q.rot += dt * 9; if (k >= 1) { q.dead = 1; S.wildTake(q); } continue; } if (!q.rest) { q.vy -= 17 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += dt * 5; if (q.y < .17) { q.y = .17; if (q.vy < -4) { q.vy *= -.35; q.vx *= .5; q.vz *= .5; } else q.rest = 1; } clampW(q, .4); } if (q.t > .3 && (W.st !== 'fight' || Math.hypot(q.x - p.x, q.z - p.z) < mag)) { q.fly = 1; q.ft = 0; q.fx = q.x; q.fy = q.y; q.fz = q.z; q.fd = .2 + Math.min(.45, Math.hypot(q.x - p.x, q.z - p.z) * .04); } }
    if (W.D.some(q => q.dead)) W.D = W.D.filter(q => !q.dead);
  };
  P.wildStep = function (dt, inp) {
    const W = this.wld, p = this.p, w = WILD.of(this); W.t += dt; W.time += dt; W.comT -= dt; if (W.comT <= 0) W.combo = 0;
    for (const q of W.dead) { q.t += dt; q.vy -= 18 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(0, q.y + q.vy * dt); if (q.t >= q.T && !q.pop) { q.pop = 1; this.ev('wildPuff', q); } } if (W.dead.some(q => q.pop)) W.dead = W.dead.filter(q => !q.pop);
    stepC(this, dt); stepD(this, dt); if (p.hp <= 0) { this.wildOut('camp', 'ko'); return; }
    if (W.st === 'fight') {
      /* 面前最近的那隻 */ const W0 = this.wep(), q = WILD.area(W0), cdW = BAL.chop * this.wcd(W0); let t = null, bd = 1e9; for (const c of W.C) { if (c.t < 0 || c.st === 'dead') continue; const d = Math.hypot(c.x - p.x, c.z - p.z) - c.r - (c.k === 'gold' ? .3 : 0); if (d < bd) { bd = d; t = c; } }
      if (W0.far && AH.at(this, W0)) { t = W.tg; bd = 0; } if (t && bd < AH.wildR(W0, q) && p.stun <= 0) { p.near = true; p.aim = 'wild'; const a = Math.atan2(t.x - p.x, t.z - p.z), mv = Math.hypot(inp.x, inp.z) > .12; if (!mv || W0.far || W0.kind === 'thrust') p.rot = angLerp(p.rot, a, Math.min(1, dt * 20)); if (p.swT >= cdW && (!W0.far || Math.cos(p.rot - a) > .9)) { WILD.dir = a; strike(this, W0, t, cdW); } }
      if (!W.C.some(c => c.st !== 'dead' && c.k !== 'gold')) { W.st = 'clear'; W.t = 0; const L = W.L, nw = L > w.b; if (nw) w.b = L; /* 清光補愛心：前十層每層一顆，之後打倒團長補兩顆 */ const hl = L <= 10 ? 1 : L % 5 === 0 ? 2 : 0; if (hl && p.hp < this.st.php) { p.hp = Math.min(this.st.php, p.hp + hl); this.ev('healed'); } this.ev('wildClear', { L, nw, time: W.t }); /* 第一次到的獎勵，跳過的層也補給 */ while (w.m < L) { w.m++; const g = WILD.prize(w.m); if (g) { WILD.give(this, g.d || 0, g.f || 0, g.c || null); this.ev('wildPrize', { L: w.m, ...g }); } } }
    } else if (W.st === 'clear') { if (W.t > 1.15) { W.L++; wave(this); } } else if (W.st === 'wait') { if ((W.t -= 2 * dt) <= 0) wave(this); }
    /* 出口的雪橇只是佈景：打架常常會踩過去，所以回營地只看上面那顆按鈕 */
  };
  wrap('stepPlayer', function (o, dt, inp) { const W = this.wld; o.call(this, dt, inp); if (W && W.on) this.wildStep(dt, inp); });
  wrap('step', function (o, dt, inp) {
    WILD.busy = 1; const W = this.wld; try { o.call(this, dt, inp); } finally { WILD.busy = 0; } if (!W) return; const s = this.s;
    if (W.on) { /* 你在野外的時候，獸王會在門口等，不會自己開打 */ const b = this.b; if (b.info.boss && b.st === 'enter' && !W.let) { if (!W.hold) { W.hold = 1; this.ev('wildBoss', b.info); } b.t = Math.min(b.t, -3); b.step = Math.floor(b.t / 1.2); } else if (W.hold && !b.info.boss) { W.hold = 0; W.let = 0; } if (!b.info.boss) W.let = 0; return; } W.hold = 0;
    if (!WILD.open(this)) { if (WILD.ready(this)) { WILD.of(this).o = 1; this.wlC = null; this.ev('wildOpen'); } return; }
    /* 站在雪橇旁邊 */ const q = WILD.place(), p = this.p, d = Math.hypot(p.x - q[0], p.z - q[1]); if (d > 3.2) W.atS = 0; W.near = !WILD.away && d < 2.7 && !W.atS && p.stun <= 0;
    /* 派隊員去撿毛球：一分鐘 30 顆，最多攢 300 顆 */ const w = s.wl; if (w.cr > 0) { w.cr = Math.min(WILD.BAG + 1, w.cr + dt / 2); }
  });
  /* 讓一格停止等候：獸王交給隊員 */
  P.wildLet = function () { this.wld.let = 1; this.wld.hold = 0; if (this.b.st === 'enter') this.b.t = Math.max(this.b.t, -.5); this.ev('wildLet'); };
  P.wildSend = function () { const w = WILD.of(this); if (!w.cr) { w.cr = 1; return true; } const n = Math.floor(w.cr - 1); if (n < WILD.FLUFF) return false; w.cr = 1 + (w.cr - 1 - n); const c = Math.floor((w.f + n) / WILD.FLUFF); w.f = w.f + n - c * WILD.FLUFF; w.n += n; WILD.give(this, c); this.ev('wildDust', { n: c, crew: 1 }); return true; };
  P.wildUp = function (i) { const w = WILD.of(this), l = w.lv[i]; if (l >= 10 || w.st[i] < WILD.cost(l)) return false; w.st[i] -= WILD.cost(l); w.lv[i]++; /* 還沒打倒過那種獸王也能先學會 */ const nw = this.elGrant ? this.elGrant(ELEM.list[i].id) : false; this.ev('wildUp', { i, l: l + 1, nw }); return true; };
  wrap('act', function (o) { if (this.wld && this.wld.on) return false; if (this.wld && this.wld.near && WILD.open(this) && !this.fs.near) return this.wildGo(); return o.call(this); });
  wrap('goal', function (o) { const W = this.wld; if (!W || !W.on) return o.call(this); const p = this.p; if (W.st !== 'fight') return { x: p.x, z: p.z, txt: W.st === 'clear' ? '清光了，下一群要來了' : '小怪快出來了', k: 'w' }; let b = null, bd = 1e9, n = 0; for (const c of W.C) { if (c.k !== 'gold') n++; const d = Math.hypot(c.x - p.x, c.z - p.z) - (c.k === 'gold' ? 20 : 0); if (d < bd) { bd = d; b = c; } } const far = b && Math.hypot(b.x - p.x, b.z - p.z) > 5.5; return { x: far ? b.x : p.x, z: far ? b.z : p.z, txt: b && b.k === 'gold' ? '金麻糬！快追' : WILD.KIND[W.tip].tip, k: 'w' }; });
  /* 屬性石的效果接在 ELEM.adds（跟寶箱潛能加在一起，上限由屬性零件擋）：剋到時最多多 5%，特效最多強兩成 */
  WILD.hookEl = () => { if (!WILD.hasEl() || WILD.elOn || !ELEM.adds) return; WILD.elOn = 1; const O = {}; ELEM.list.forEach((q, i) => { O[q.id] = { i, weak: 0, fx: 0 }; }); ELEM.adds.push((S, el) => { const w = S.s.wl, q = O[el], l = q && w && w.lv ? Math.max(0, ...w.lv) : 0; if (!l) return null; q.weak = .005 * l; q.fx = .02 * l; return q; }); };
  WILD.hookEl();
  if (typeof QUESTS !== 'undefined') QUESTS.wild = { t: n => `野外清掉 ${n} 隻`, icon: 'wild', n: 40, g: .05, req: s => s.wl && s.wl.b > 0 };
}

/* ================= 造型：全部自己捏的。B=身體（跟著顏色染）、F=臉和配件（固定色） ================= */
const WILDM = {};
if (typeof Geo !== 'undefined') {
  const C = hex, W = [1, 1, 1], K = { ink: C(0x2a2740), wh: C(0xffffff), blush: C(0xff9fa8), snow: C(0xfafcff), wood: C(0xb0764a), wd: C(0x8a5636), wl: C(0xd29a63), ice: C(0x9fe6ff), iceD: C(0x5cbfe8), gold: C(0xffc94d), red: C(0xe2574c), teal: C(0x23b3a2), cream: C(0xfff3dc), leaf: C(0x5fc07a), leafD: C(0x3f9a6a), sh: C(0xdfe4ff) };
  const eyes = (g, x, y, z, s = .07, mood = 0) => { for (const e of [-1, 1]) { g.at(e * x, y, z, q => { q.ball(s, s * 1.25, s * .6, K.ink, 7); q.at(s * .35, s * .5, s * .5, v => v.ball(s * .34, s * .34, s * .2, K.wh, 5)); }); if (mood) g.at(e * x, y + s * 1.7, z + .01, q => q.tf(k => k.rz(-e * mood), v => v.box(s * 2.4, s * .55, s * .5, K.ink, s * .2, 1))); g.at(e * x * 1.75, y - s * 1.3, z - .045, q => q.ball(s * .8, s * .48, s * .3, K.blush, 6)); } };
  const mouth = (g, y, z, s = .05) => g.at(0, y, z, q => q.ball(s, s * .7, s * .5, K.ink, 6)), feet = (g, x, z, c, s = 1) => { for (const e of [-1, 1]) g.at(e * x, .05 * s, z, q => q.ball(.1 * s, .06 * s, .14 * s, c, 7)); };
  /* 滑順的旋轉體：P = [[半徑, 高]…] 由上到下，中間用曲線補順 */
  const soft = (g, P, c, n = 14, m = 10) => { const at = v => { const f = v * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), t = f - i, q = k => P[clamp(k, 0, P.length - 1)], cr = j => { const a = q(i - 1)[j], b = q(i)[j], d = q(i + 1)[j], e = q(i + 2)[j]; return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }; return [Math.max(0, cr(0)), cr(1)]; }; return g.grid(n, m, (u, v) => { const a = u * 6.28318, [r, y] = at(v), p0 = at(Math.max(0, v - .02)), p1 = at(Math.min(1, v + .02)), dr = p1[0] - p0[0], dy = p0[1] - p1[1], l = Math.hypot(dr, dy) || 1; let nr = dy / l, ny = dr / l; if (v < .01) { nr = 0; ny = 1; } if (v > .99) { nr = 0; ny = -1; } return [Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(a) * nr, ny, Math.cos(a) * nr]; }, c); };
  /* 雪麻糬：軟趴趴一團，頭上兩片小葉子 */
  WILDM.bunB = [g => { g.at(0, .36, 0, q => soft(q, [[0, .34], [.2, .31], [.36, .17], [.44, -.04], [.44, -.2], [.34, -.31], [0, -.33]], (u, v) => v > .72 ? mixC(W, [.86, .84, .95], (v - .72) * 2.4) : W, 16, 10)); }];
  WILDM.bunF = [g => { eyes(g, .15, .4, .365, .066); mouth(g, .3, .425, .036); feet(g, .17, .16, C(0xffa65c)); for (const e of [-1, 1]) g.at(0, .68, 0, q => q.tf(k => k.rz(-e * .85), v => v.at(0, .13, 0, u => u.ball(.06, .16, .035, e > 0 ? K.leaf : K.leafD, 7)))); }];
  /* 冰殼蝸牛：圓殼在背上，前面一塊冰板 */
  WILDM.shellB = [g => { g.at(0, .47, -.12, q => q.tf(k => k.rz(1.5708), v => { v.lathe([[0, .24], [.24, .21], [.4, .1], [.42, 0], [.4, -.1], [.24, -.21], [0, -.24]], W, 14); v.torus(.29, .05, C(0xd9cfee), 14, 5); })); }];
  WILDM.shellF = [g => { const s = C(0xffe2bd); g.at(0, .15, .1, q => q.ball(.27, .15, .5, s, 10)); g.at(0, .34, .38, q => q.ball(.22, .22, .19, s, 10)); eyes(g, .09, .39, .55, .05); for (const e of [-1, 1]) { g.tube([[e * .1, .5, .36, .03], [e * .17, .68, .38, .026]], s, 5); g.at(e * .17, .71, .38, q => q.ball(.05, .05, .05, C(0xff9a6a), 6)); } g.tf(k => k.move(.245, .47, -.12).rz(1.5708), v => v.torus(.12, .035, C(0xb8a8dc), 10, 4)); }];
  WILDM.shellI = [g => { g.at(0, .36, .74, q => q.tf(k => k.rx(-.14), v => { v.box(.86, .72, .13, K.ice, .05, 1); v.at(0, 0, .05, u => u.box(.66, .52, .08, C(0xcdf4ff), .04, 1)); v.at(-.17, .12, .1, u => u.tf(k => k.rz(.6), w => w.box(.3, .06, .02, K.wh, .01, 1))); })); for (const [x, h] of [[-.34, .2], [-.12, .28], [.12, .22], [.34, .26]]) g.at(x, .66, .72, q => q.cone(.09, h, K.ice, 5)); }];
  /* 果凍莓：晃來晃去的果凍，裡面看得到三顆小的 */
  WILDM.berryB = [g => { g.at(0, .44, 0, q => soft(q, [[0, .42], [.24, .4], [.43, .24], [.48, .0], [.4, -.24], [.24, -.4], [0, -.43]], (u, v) => mixC(W, [.8, .7, .82], Math.max(0, v - .55) * 1.4), 16, 10)); }];
  WILDM.berryF = [g => { eyes(g, .17, .5, .4, .07); g.at(0, .38, .45, q => q.ball(.09, .055, .04, K.ink, 7)); g.at(0, .36, .475, q => q.ball(.05, .03, .02, C(0xff7a86), 6)); for (let i = 0; i < 5; i++) g.at(0, .86, 0, q => q.tf(k => k.ry(i * 1.257).rx(1.15), v => v.at(0, .15, 0, u => u.ball(.075, .17, .03, i % 2 ? K.leaf : K.leafD, 6)))); g.at(0, .86, 0, q => q.cyl(.03, .04, .14, K.leafD, 6, .01)); for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1.2, y = .2 + (i % 3) * .2, r = Math.sqrt(Math.max(.02, .2 - (y - .44) * (y - .44))) + .012; if (Math.cos(a) > .55 && y > .3) continue; g.at(Math.sin(a) * r, y, Math.cos(a) * r, q => q.ball(.028, .04, .028, C(0xffe9a8), 5)); } feet(g, .18, .14, C(0xc8415a), 1); }];
  WILDM.miniB = [g => { g.at(0, .24, 0, q => q.ball(.25, .24, .25, W, 10)); }];
  WILDM.miniF = [g => { eyes(g, .085, .28, .215, .042); g.at(0, .47, 0, q => { for (const e of [-1, 1]) q.tf(k => k.rz(-e * .8), v => v.at(0, .07, 0, u => u.ball(.035, .09, .025, K.leaf, 5))); }); feet(g, .1, .08, C(0xc8415a), .62); }];
  /* 刺毛栗：全身短刺，衝過來時捲成一顆 */
  WILDM.nutB = [g => { g.at(0, .42, 0, q => { q.ball(.36, .34, .36, W, 12); for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 34 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; if (r * Math.cos(a) > .62 && y < .35 && y > -.55) continue; q.tf(k => k.ry(a).rx(Math.acos(y)), v => v.at(0, .28, 0, u => u.cone(.075, .26, i % 3 ? C(0xf1e6dc) : W, 5))); } }); }];
  WILDM.nutF = [g => { g.at(0, .4, .24, q => q.ball(.24, .22, .16, C(0xffe6c4), 10)); eyes(g, .1, .44, .385, .052, .35); g.at(0, .36, .41, q => q.ball(.04, .03, .03, C(0x8a4b3a), 6)); feet(g, .15, .16, C(0xffc89a), .9); }];
  /* 小頭目的行頭：毛領、哨子、毛線帽 */
  WILDM.capt = [g => {
    g.at(0, .62, -.01, q => { soft(q, [[0, .34], [.2, .31], [.335, .16], [.37, -.02], [.355, -.07]], (u, v) => (Math.sin(u * 6.283 * 8) > 0 ? K.teal : C(0x1f9d90)), 32, 7); q.at(0, -.05, 0, v => v.torus(.35, .055, K.snow, 18, 6)); q.at(0, .37, 0, v => v.ball(.1, .1, .1, K.gold, 9)); for (const e of [-1, 1]) q.at(e * .37, -.17, .06, v => { v.ball(.06, .13, .1, K.teal, 8); v.at(e * .015, -.17, 0, u => u.ball(.045, .05, .045, K.gold, 7)); }); });
    g.at(0, .145, .02, q => q.torus(.44, .055, C(0xff9a5c), 18, 6)); g.at(.15, .1, .45, q => { q.tf(k => k.rz(.35), v => v.box(.11, .2, .05, C(0xff9a5c), .02, 1)); }); g.at(-.1, .2, .47, q => { q.ball(.07, .06, .05, K.gold, 8); q.at(-.08, .02, .02, v => v.box(.1, .05, .05, K.gold, .015, 1)); });
  }];
  /* 毛球：掉下來的東西 */
  WILDM.fluff = [g => { g.ball(.15, .15, .15, W, 9); for (let i = 0; i < 12; i++) { const y = 1 - (i + .5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4; g.at(Math.sin(a) * r * .11, y * .11, Math.cos(a) * r * .11, q => q.ball(.065, .065, .065, i % 2 ? W : K.sh, 6)); } }, { cast: false }];
  WILDM.stone = [g => { g.lathe([[0, .24], [.13, .1], [.15, -.03], [0, -.22]], [W, C(0xe8e8f4), C(0xc9c9de)], 6); }, { cast: false }];
  /* 雪洞：怪從這裡鑽出來 */
  WILDM.hole = [g => { g.at(0, .02, 0, q => q.torus(.72, .2, K.snow, 14, 6)); g.at(0, .035, 0, q => q.lathe([[0, .03], [.62, .02], [.64, 0]], C(0x4d4676), 14)); for (let i = 0; i < 5; i++) { const a = i * 1.3 + .4; g.at(Math.cos(a) * .85, .05, Math.sin(a) * .85, q => q.ball(.17 + (i % 2) * .07, .12, .16, K.snow, 7)); } }];
  /* 雪橇站：雪橇、木牌、燈籠。營地裡和野外各停一台 */
  WILDM.sled = [g => {
    for (const e of [-1, 1]) { g.tube([[e * .5, .52, 1.32, .055], [e * .5, .2, 1.24, .06], [e * .5, .08, .9, .06], [e * .5, .08, -1.0, .06]], K.red, 7); for (const z of [-.75, 0, .72]) g.at(e * .5, .08, z, q => q.cyl(.045, .045, .32, K.wd, 6)); }
    for (let i = -2; i <= 2; i++) g.at(i * .24, .43, -.02, q => q.box(.2, .08, 2.05, i % 2 ? K.wl : K.wood, .03, 1)); g.at(0, .78, -.96, q => q.tf(k => k.rx(-.16), v => { v.box(1.16, .74, .1, K.wood, .06, 1); v.at(0, .02, .05, u => u.box(.9, .5, .06, K.teal, .04, 1)); }));
    g.at(0, .56, -.45, q => q.tf(k => k.rz(1.5708), v => v.lathe([[0, .5], [.2, .48], [.2, -.48], [0, -.5]], K.cream, 10))); g.at(0, .54, .28, q => q.box(.8, .16, .7, C(0xf4a24a), .07, 1)); for (const x of [-.22, .22]) g.at(x, .555, .28, q => q.box(.08, .16, .72, K.cream, .02, 1));
    g.tube([[-.5, .5, 1.3, .03], [0, .42, 1.62, .03], [.5, .5, 1.3, .03]], K.cream, 5);
  }];
  WILDM.sign = [g => {
    g.at(0, 0, 0, q => q.cyl(.09, .12, 2.55, K.wd, 8)); g.at(0, 2.56, 0, q => q.ball(.17, .11, .17, K.snow, 8)); g.at(0, .06, 0, q => q.ball(.36, .15, .34, K.snow, 9));
    g.at(.1, 1.86, .12, q => q.tf(k => k.rz(-.05), v => { v.slab([[-.92, -.36], [.62, -.36], [1.02, 0], [.62, .36], [-.92, .36]], .13, K.wl, K.wood); v.slab([[-.78, -.25], [.57, -.25], [.84, 0], [.57, .25], [-.78, .25]], .16, C(0x3a3468)); v.at(-.15, .42, 0, u => u.box(1.5, .11, .26, K.snow, .05, 1)); const ear = (x, y) => v.at(x, y, .1, u => u.ball(.075, .095, .03, K.cream, 7)); v.at(-.36, -.06, .1, u => u.ball(.145, .12, .03, K.cream, 9)); ear(-.53, .06); ear(-.42, .15); ear(-.3, .15); ear(-.19, .06); v.at(.28, 0, .1, u => u.tf(k => k.rz(-1.5708), w => { w.slab([[-.17, -.06], [.17, -.06], [0, .2]], .05, K.gold); w.at(0, -.13, 0, z => z.box(.12, .2, .05, K.gold, .02, 1)); })); }));
    g.tube([[-.1, 1.3, .02, .03], [-.52, 1.36, .02, .028]], K.wd, 5);
  }];
  WILDM.lamp = [g => { g.at(-.52, 1.0, .02, q => { q.cyl(.09, .11, .28, C(0xffd27a), 8, .02); q.at(0, .28, 0, v => v.cone(.15, .13, K.wd, 8)); }); }, { cast: false }];
  /* 小麻糬腳印路牌（野外起點） */
  /* 地面：中間平的雪地，四周慢慢鼓起來 */
  WILDM.ground = [g => { const n = 48, m = 15, o = [0, .12, .26, .4, .54, .66, .76, .84, .9, .97, 1.06, 1.2, 1.42, 1.75, 2.3, 3.2]; g.grid(n, m, (u, v) => { const k = o[Math.round(v * m)], a = u * 6.28318, w = k > 1 ? 1 + Math.sin(a * 5) * .05 + Math.sin(a * 3 + 1) * .06 : 1, x = Math.sin(a) * k * w * WILD.RX, z = Math.cos(a) * k * w * WILD.RZ, h = WILD.rim(k, a); return [x, h, z, 0, 1, 0]; }, (u, v, q) => { const k = o[Math.round(v * m)], s = .5 + .5 * Math.sin(u * 37.7 + v * 23) * Math.min(1, k * 1.6); return k > .95 ? mixC([1, 1, 1], [.93, .95, 1], s) : mixC([1, 1, 1], [.955, .96, .985], s); }); const b = 0; void b; }, { cast: false }];
}
const wildM = (V, k) => V.M['wl_' + k] || (V.M['wl_' + k] = (() => { const g = new Geo(); WILDM[k][0](g); return V.g.mesh(g, WILDM[k][1]); })());

/* ================= 畫面 ================= */
if (typeof View !== 'undefined') {
  const P = View.prototype, wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, ...a); }; }, one = [1, 1, 1];
  /* 顏色：沒有屬性時照種類，有屬性時染上那一種的顏色，看顏色就知道要換哪把 */
  const COL = { bun: hex(0xfffafd), shell: hex(0xb79be8), berry: hex(0xff5f74), mini: hex(0xff7c8c), nut: hex(0xb07a4e), boss: hex(0xffeef5), gold: hex(0xffd84a) }, ELC = [], SC = [hex(0xffb3c7), hex(0xffd98a), hex(0xbfe6ff), hex(0xd5c2ff)];
  const col = (k, el) => { if (el < 0 || k === 'gold' || !WILD.hasEl()) return COL[k]; const key = k + el; return ELC[key] || (ELC[key] = mixC(COL[k], ELEM.list[el].rgb, k === 'bun' || k === 'boss' ? .36 : .2)); };
  /* 每隻小怪畫兩個網格（身體、臉），同一種的一次畫完 */
  const draw = (V, k, x, y, z, rot, s, o) => { const X = V.x, G = V.g, b = k === 'boss' || k === 'gold' ? 'bun' : k, sq = o.sq || 0, c = o.c, f = o.f || 0; X.reset().move(x, y, z).ry(rot); if (o.rx) X.move(0, .4 * s, 0).rx(o.rx).move(0, -.4 * s, 0); if (o.rz) X.rz(o.rz); X.scale(s * (1 + sq * .28), s * (1 - sq * .32 + (o.up || 0)), s * (1 + sq * .28)); G.draw(wildM(V, b + 'B'), X, c[0], c[1], c[2], f || (k === 'gold' ? .4 : k === 'bun' || k === 'boss' ? .3 : .1)); G.draw(wildM(V, b + 'F'), X, 1, 1, 1, f); if (k === 'boss') G.draw(wildM(V, 'capt'), X, 1, 1, 1, f); if (o.ice) G.draw(wildM(V, 'shellI'), X, 1, 1, 1, .22); };
  WILD.drawOne = draw; WILD.col = col;
  const station = (V, x, z, t, home) => {
    const X = V.x, G = V.g, S = V.sim, W = S.wld, near = home ? W.near : false, k = home ? V.pop('wild') : 1; X.reset().move(x, 0, z).ry(.5).scale(1.05, 1.05 * k, 1.05); G.draw(wildM(V, 'sled'), X); X.reset().move(x - 1.15, 0, z - .75).ry(.12).scale(1, k, 1); G.draw(wildM(V, 'sign'), X); G.draw(wildM(V, 'lamp'), X, 1, 1, 1, .8 + .2 * Math.sin(t * 3)); if (home) G.dec(x, .035, z + .1, 3.6, 3.6, 4, .08, 1, .82, .35, near ? .95 : .45 + .2 * Math.sin(t * 3), 0, .2);
    /* 送貨的小麻糬坐在雪橇上招手 */ if (home) { const hop = Math.abs(Math.sin(t * 2.6)) * .07; draw(V, 'bun', x + .02, .62 + hop, z + .25, .1, .72, { c: COL.bun, sq: Math.max(0, .12 - hop) * 1.2 }); }
  };
  /* 野外的樹、石頭、雪洞：位置固定，跟著營地換樣子 */
  const SCN = () => { if (WILD.scn) return WILD.scn; const r = seeded(913), T = [], K = [], H = [], F = []; for (let i = 0; i < 400 && T.length < 58; i++) { const a = r() * TAU, k = 1.17 + r() * .75, x = Math.sin(a) * k * WILD.RX, z = Math.cos(a) * k * WILD.RZ; if (z > WILD.RZ * .95 && Math.abs(x) < 9 && k > 1.2) continue; if (T.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.1)) continue; T.push([x, z, 1.0 + r() * .75, r() * 6, r(), WILD.rim(k, a) - .1]); } for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + r() * .2, k = 1.08 + r() * .06; K.push([Math.sin(a) * k * WILD.RX, Math.cos(a) * k * WILD.RZ, .55 + r() * .5, r() * 6]); } for (const [a, k] of [[.5, .8], [1.7, .78], [2.75, .82], [3.9, .8], [5.3, .78]]) H.push([Math.sin(a) * k * WILD.RX, Math.cos(a) * k * WILD.RZ]); for (let i = 0; i < 26; i++) { const a = r() * TAU, k = Math.sqrt(r()) * .95; F.push([Math.sin(a) * k * WILD.RX, Math.cos(a) * k * WILD.RZ, 1.2 + r() * 2.6, r() * 6, r()]); } return WILD.scn = { T, K, H, F }; };
  const world = (V, t) => {
    const S = V.sim, W = S.wld, X = V.x, G = V.g, M = V.M, E = V.env, c = V.cam, T = V.live && V.live.T, gd = T && T.gnd ? hex(T.gnd[0]) : hex(0xf7f3ff), g2 = T && T.gnd ? hex(T.gnd[2] || T.gnd[1]) : hex(0xdfeaff), fl = T && T.floor ? hex(T.floor.base[0]) : hex(0xefd2ae), ox = WILD.CX, oz = WILD.CZ, Q = SCN(), see = (x, z, m = 3) => Math.abs(x + ox - c.x) < V.hw * 1.35 + m && z + oz > c.z - 24 - m && z + oz < c.z + 11 + m;
    X.reset().move(ox, 0, oz); const gm = wildM(V, 'ground'); gm.abs = 1; G.draw(gm, X, gd[0], gd[1], gd[2]);
    for (const q of Q.F) if (see(q[0], q[1])) { const k = q[4] < .4 ? fl : g2; G.dec(q[0] + ox, .012, q[1] + oz, q[2] * 1.5, q[2], 5, 0, k[0], k[1], k[2], .34, q[3]); }
    for (const q of Q.T) if (see(q[0], q[1], 5)) { X.reset().move(q[0] + ox, q[5], q[1] + oz).ry(q[3]).scale(q[2]).rz(Math.sin(t * .9 + q[3]) * .015); const v = .9 + q[4] * .25; G.draw(M.pineL, X, E.tree[0] * v, E.tree[1] * v, E.tree[2] * v); G.draw(M.pineS, X); }
    for (const q of Q.K) if (see(q[0], q[1])) { X.reset().move(q[0] + ox, -.05, q[1] + oz).ry(q[3]).scale(q[2]); G.draw(M.rock, X); }
    for (const q of Q.H) if (see(q[0], q[1])) { X.reset().move(q[0] + ox, 0, q[1] + oz).ry(q[0]); G.draw(wildM(V, 'hole'), X); }
    station(V, ox, oz - WILD.RZ + 2.2, t, 0);
    /* 小怪 */
    for (const q of W.C) {
      if (q.t < 0 || !see(q.x - ox, q.z - oz)) continue; const bs = q.k === 'boss', K = WILD.KIND[q.k]; let s = q.sc * (bs ? 2.25 : q.k === 'gold' ? 1.12 : 1.12), y = 0, sq = q.sq * .55 + Math.sin(t * 5 + q.ph) * .05, rx = 0, rz = 0, up = 0; const c0 = col(q.k, W.el);
      if (q.st === 'pop') { const k = clamp(q.t / .45, 0, 1), e = 1 + Math.pow(2, -8 * k) * Math.sin((k * 8 - .75) * 2.09); s *= Math.max(.05, e); y = Math.sin(k * 3.14) * .7; } else if (q.st === 'hop') y = Math.sin(clamp(q.t / .4, 0, 1) * 3.14) * .8;
      else if (q.st === 'wind') { const k = clamp(q.t / K.wind, 0, 1); sq = .35 * k; rz = Math.sin(t * 46) * .05 * k; if (q.k === 'nut') { y = .05; rx = k * 1.2; } } else if (q.st === 'bite') { up = .18; rx = .35; y = .25 * Math.sin(clamp(q.t / .3, 0, 1) * 3.14); } else if (q.st === 'roll') rx = q.walk * 2.6; else if (q.stun > 0) { sq = .3; rz = Math.sin(t * 20 + q.ph) * .12; } else if (q.spd > .2) { const h = Math.abs(Math.sin((q.walk * 2.2 + q.ph) * .5)); if (q.k === 'shell') rz = Math.sin(q.walk * 3) * .05; else { y = h * (bs ? .22 : q.k === 'nut' ? .1 : .26); sq += (1 - h) * .16; } }
      if (q.kx || q.kz) y += .12; if (q.rv) { y += q.rv.y; rx += q.rv.rx; rz += q.rv.rz; sq += q.rv.sq; } const ic = q.icy > 0 && S.time - q.icT < .3 ? q.icy : 0; if (ic >= 1) { sq *= .25; rx = rz = up = y = 0; } else sq *= 1 - ic * .5; draw(V, q.k, q.x, y, q.z, q.rot, s, { c: ic ? mixC(c0, [.42, .78, 1], ic * .8) : c0, sq, rx, rz, up, f: q.flash > 0 ? q.flash * .85 : 0, ice: q.sh > 0 && q.k === 'shell' });
      if (q.k === 'gold' && R() < .35) V.part({ x: q.x + (R() - .5) * .8, y: .4 + R() * .7, z: q.z + (R() - .5) * .6, vy: .8, k: 14, s: .18, c: [1, .85, .4], add: .4, life: .5, rot: R() * 6 });
      if (q.k === 'gold') G.dec(q.x, .04, q.z, 2.4, 2.4, 0, 0, 1, .8, .3, .6, 0, .7); if (q.slow > 0 && q.t > 0) G.dec(q.x, .035, q.z, q.r * 3, q.r * 3, 4, .16, .55, .85, 1, .6, 0, .2);
      /* 快要咬人：地上紅圈，直直滾的畫一條線 */
      if (q.st === 'wind') { const k = clamp(q.t / K.wind, 0, 1); if (q.k === 'nut') { for (let i = 1; i < 7; i++) G.dec(q.x + Math.sin(q.rot) * i * 1.15, .045, q.z + Math.cos(q.rot) * i * 1.15, .95, .95, 1, k, 1, .28, .22, .85); } else { const r = bs ? 2.35 : q.r + .72; G.dec(q.x, .045, q.z, r * 2, r * 2, 1, k, 1, .28, .22, Math.min(1, q.t * 8)); } }
      else G.dec(q.x, .02, q.z, q.r * 2.2, q.r * 1.9, 5, 0, .25, .22, .45, .22);
      if (bs || q.hp < q.max * .995 && q.k === 'gold') { const h = bs ? 2.75 : 1.5, w = bs ? 2 : 1, f = clamp(q.hp / q.max, 0, 1), wv = [.76, .76, .99, .99]; G.dec(q.x, h, q.z, w, .2, 11, 0, .15, .13, .28, .9, 0, ...wv); G.dec(q.x - w * .47 * (1 - f), h, q.z + .02, w * .94 * f, .12, 11, 0, 1, .42, .36, 1, 0, ...wv); }
    }
    for (const q of W.dead) { const k = q.t / q.T; if (q.dr) { q.dr(draw, V, q); continue; } draw(V, q.k, q.x, q.y, q.z, q.rot, q.sc * (q.k === 'boss' ? 2.25 : 1.12) * (1 - k * .15), { c: col(q.k, q.el), rx: -q.t * q.sp, sq: 0, f: .3 }); }
    /* 毛球和屬性石 */
    const fm = wildM(V, 'fluff'); for (const q of W.D) { if (q.k === 's') { const c1 = ELEM.list[q.el].rgb; X.reset().move(q.x, q.y + .12 + (q.rest ? Math.sin(t * 4 + q.rot) * .06 : 0), q.z).ry(t * 2.4 + q.rot).scale(1.5); G.draw(wildM(V, 'stone'), X, c1[0], c1[1], c1[2], .5); G.dec(q.x, .03, q.z, 1.3, 1.3, 0, 0, c1[0], c1[1], c1[2], .7, 0, .5); continue; } const c1 = SC[Math.floor(q.rot * 7) % 4 || 0], z = 1.05 + Math.min(.9, q.n * .12); X.reset().move(q.x, q.y, q.z).ry(q.rot).rx(q.rest ? 0 : q.t * 6).scale(z); G.draw(fm, X, c1[0], c1[1], c1[2], .12); }
  };
  wrap('drawPets', function (o, ...a) { o.apply(this, a); const S = this.sim, W = S.wld, t = this.t, c = this.cam; if (!W) return; if (W.on) { world(this, t); return; } if (WILD.away || !WILD.open(S)) return; const q = WILD.place(); if (Math.abs(q[0] - c.x) < this.hw * 1.35 + 4 && q[1] > c.z - 28 && q[1] < c.z + 14) station(this, q[0], q[1], t, 1); });
  /* 野外裡看不到村子：工人、隊員、客人先不畫，手機比較輕鬆 */
  const HIDE = ['workers', 'fighters', 'recruits', 'cust', 'trees', 'gone', 'fell', 'logs', 'items', 'flyers', 'shots', 'bonesD'];
  wrap('render', function (o, ...a) { const S = this.sim; if (!S.wld || !S.wld.on) return o.apply(this, a); const gl = this.goal; if (gl && Math.hypot(gl.x - S.p.x, gl.z - S.p.z) < 4) this.goal = null; const sv = HIDE.map(k => S[k]), hz = S.hazards, sc = S.sc; for (const k of HIDE) S[k] = []; S.hazards = []; S.sc = sc.map(q => ({ ...q, cust: [] })); const pl = S.padList; S.padList = () => []; try { return o.apply(this, a); } finally { HIDE.forEach((k, i) => { S[k] = sv[i]; }); S.hazards = hz; S.sc = sc; delete S.padList; this.goal = gl; void pl; } });
  wrap('on', function (o, e, d) {
    const S = this.sim, p = S.p, W = S.wld; if (WILD.swing) { /* 打小怪：畫面少晃一點，數字只跳第一隻 */ const k = this.knock, n = this.texts.length, ln = this.legacyTexts ? this.legacyTexts.length : 0, sh = this.cam.shake; o.call(this, e, d); if (e === 'hit' && this.legacyTexts && this.legacyTexts.length > ln) { const q = this.legacyTexts[this.legacyTexts.length - 1]; q.y = 1.6; q.size *= .8; } this.knock = k; this.cam.shake = Math.max(sh, Math.min(this.cam.shake, .16)); if (e === 'hit' && this.texts.length > n) { const q = this.texts[this.texts.length - 1]; q.y = 1.6; q.size *= .8; } } else o.call(this, e, d);
    const puff = (x, y, z, n, v, c, s = .5) => this.burst(x, y, z, n, () => { const a = R() * 6.28; return { vx: Math.cos(a) * v * (.5 + R()), vy: .6 + R() * 1.8, vz: Math.sin(a) * v * (.5 + R()), k: 10, s: s * (.7 + R() * .7), c, a: .85, life: .4 + R() * .25, grow: 1.3 }; }), star = (x, y, z, n, v, c) => this.burst(x, y, z, n, i => { const a = i / n * 6.28 + R(); return { vx: Math.cos(a) * v, vy: 2.5 + R() * 3.5, vz: Math.sin(a) * v, g: 10, k: 14, s: .16 + R() * .14, c: c[i % c.length], life: .55 + R() * .3, rot: R() * 6, sp: 9, add: .3 }; });
    switch (e) {
      case 'wildOpen': { this.pops.wild = this.t; const q = WILD.place(); this.look = { x: q[0], z: q[1] - 1, t: 2 }; star(q[0], 1, q[1], 26, 5, BEAN); break; }
      case 'wildIn': case 'wildOut': this.cam.x = p.x; this.cam.z = p.z - .6; this.cam.y = Lay.y(p.x, p.z); this.look = null; this.wipeT = this.t; puff(p.x, .3, p.z, 14, 3, [1, 1, 1], .8); break;
      case 'wildWave': for (const c of W.C) if (c.k !== 'gold') this.part({ x: c.x, y: .2, z: c.z, vy: .8, k: 10, s: .8, c: [1, 1, 1], a: .8, life: .5, grow: 1.5, t: 0 }); break;
      case 'wildPuff': { if (d.end) { d.end(this, d); break; } const c = col(d.k, d.el), bs = d.k === 'boss', n = bs ? 26 : W.dead.length > 7 ? 3 : 6; puff(d.x, d.y + .4, d.z, bs ? 14 : 3, bs ? 4 : 1.8, mixC(c, one, .5), bs ? 1.1 : .55); star(d.x, d.y + .4, d.z, n, bs ? 6 : 3.4, [c, [1, 1, 1], [1, .85, .4]]); if (bs) { this.cam.shake = .5; this.ringT = { x: d.x, z: d.z - .6, t: this.t, c: [1, .8, .4] }; } break; }
      case 'wildCrack': this.burst(d.x, .5, d.z, 9, () => ({ vx: (R() - .5) * 7, vy: 2 + R() * 4, vz: (R() - .5) * 7, k: 12, s: .1 + R() * .14, c: [.72, .95, 1], life: .5, g: 13 })); this.part({ x: d.x, y: .7, z: d.z + .3, k: 14, s: .9, grow: 5, life: .14, c: [.8, .97, 1], add: .3, rot: R() * 6 }); break;
      case 'wildSweep': { const n = d.n, big = d.all || n >= 8; this.text(d.x, 2.1, d.z, d.all ? '一網打盡！' : '一口氣 ' + n + ' 隻！', d.all ? '#ffe27a' : '#ffffff', Math.min(46, 24 + n * 2), big ? 1.3 : .9); if (big) { this.cam.shake = Math.max(this.cam.shake, .34); this.slow = Math.max(this.slow, d.all ? .3 : .16); this.ringT = { x: d.x, z: d.z - .6, t: this.t, c: [1, .85, .4] }; star(d.x, .8, d.z, 22, 7, BEAN); } break; }
      case 'wildSlam': this.cam.shake = Math.max(this.cam.shake, .35); this.ringT = { x: d.x, z: d.z - .6, t: this.t, c: [1, .6, .4] }; puff(d.x, .15, d.z, 16, 5, [.96, .97, 1], .7); break;
      case 'wildCall': this.text(d.x, 3.2, d.z, '嗶——！', '#ffd45e', 30, 1.1); break;
      case 'wildStone': { const c = ELEM.list[d.el]; this.text(p.x, 2.7, p.z, c.n + '石 +' + d.n, c.col, 22, .9); star(p.x, 1.2, p.z, 7, 2.6, [c.rgb]); break; }
      case 'wildDust': if (!d.crew) this.text(p.x + .8, 2.4, p.z, '鯛魚燒 +' + d.n, '#c8f3ff', 24, .9); star(p.x, 1.4, p.z, 8, 2.8, [[.75, .95, 1], one]); break;
      case 'wildSpec': star(p.x, 1.4, p.z, 18, 4, BEAN); break;
      case 'wildClear': if (d.nw) star(p.x, 1.2, p.z, 14, 4, BEAN); break;
      case 'wildUp': star(p.x, 1.4, p.z, 18, 4, [ELEM.list[d.i].rgb, one]); break;
    }
  });
}

/* ================= 介面 ================= */
if (typeof ICO !== 'undefined') {
  ICO.wild = c => { ICO._p(c, '#5fc07a', [50, 26, 30, 20, 26, 4, 44, 10]); ICO._p(c, '#3f9a6a', [50, 26, 70, 20, 74, 4, 56, 10]); ICO._c(c, '#ffffff', 50, 58, 37, 33); ICO._n(c, 0, () => { ICO._c(c, INK, 36, 55, 5, 7); ICO._c(c, INK, 64, 55, 5, 7); ICO._c(c, '#ff9fa8', 26, 66, 6, 4); ICO._c(c, '#ff9fa8', 74, 66, 6, 4); ICO._c(c, INK, 50, 67, 4, 3); }); };
  ICO.fluff = c => { for (let i = 0; i < 8; i++) { const a = i * .785; ICO._c(c, '#ffd3de', 50 + Math.cos(a) * 24, 52 + Math.sin(a) * 24, 15); } ICO._n(c, 0, () => { ICO._c(c, '#ffe6ec', 50, 52, 31); ICO._c(c, '#fff', 40, 42, 9); }); };
  ICO.dust = c => { ICO._p(c, '#9fe6ff', [50, 6, 74, 40, 62, 90, 38, 90, 26, 40]); ICO._n(c, 0, () => { ICO._p(c, '#d8f6ff', [50, 14, 50, 82, 40, 82, 32, 42]); }); };
  ICO.sledge = c => { c.save(); c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(10, 78); c.lineTo(76, 78); c.quadraticCurveTo(94, 78, 90, 56); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#e2574c'; c.stroke(); c.restore(); ICO._r(c, '#d29a63', 16, 50, 62, 13, 5); ICO._r(c, '#23b3a2', 14, 22, 14, 34, 6); ICO._r(c, '#fff3dc', 34, 32, 34, 20, 9); };
  for (const k of [...WILD.SPEC, 'boss']) ICO['wm_' + k] = c => ICO._wm(c, k); ICO._wm = (c, k) => { const B = { bun: '#ffffff', gold: '#ffd84a', boss: '#ffffff' }[k]; if (B) { ICO.wild(c); if (k === 'gold') { ICO._c(c, B, 50, 58, 37, 33); ICO._n(c, 0, () => { ICO._c(c, INK, 36, 55, 5, 7); ICO._c(c, INK, 64, 55, 5, 7); ICO._c(c, '#fff6c8', 34, 38, 8, 5); }); } if (k === 'boss') { ICO._p(c, '#23b3a2', [16, 42, 24, 18, 50, 6, 76, 18, 84, 42]); ICO._r(c, '#fff', 10, 36, 80, 14, 7); ICO._c(c, SUN, 50, 8, 8); } } else if (k === 'berry') { ICO._c(c, '#ff5f74', 50, 58, 36, 34); ICO._p(c, '#5fc07a', [50, 30, 24, 28, 36, 16, 50, 6, 64, 16, 76, 28]); ICO._n(c, 0, () => { ICO._c(c, INK, 37, 56, 5, 7); ICO._c(c, INK, 63, 56, 5, 7); ICO._c(c, INK, 50, 69, 7, 5); }); } else if (k === 'shell') { ICO._c(c, '#ffe2bd', 60, 78, 34, 13); ICO._c(c, '#ffe2bd', 80, 54, 12, 18); ICO._c(c, '#b79be8', 42, 48, 33, 33); ICO._n(c, 0, () => { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(42, 48, 17, 0, 5); c.stroke(); ICO._c(c, INK, 82, 50, 4, 5); }); } else { const L = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, r = i % 2 ? 30 : 45; L.push(50 + Math.cos(a) * r, 52 + Math.sin(a) * r); } ICO._p(c, '#b07a4e', L); ICO._c(c, '#ffe6c4', 50, 58, 22, 18); ICO._n(c, 0, () => { ICO._c(c, INK, 42, 56, 4, 6); ICO._c(c, INK, 58, 56, 4, 6); }); } };
}
if (typeof Hud !== 'undefined') {
  const P = Hud.prototype, wrap = (k, f) => { const o = P[k]; if (typeof o !== 'function') { console.warn('野外：找不到 Hud.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; }, ink = '#5b5488', green = '#15877a', inW = H => !!(H.sim.wld && H.sim.wld.on), el = i => i >= 0 && WILD.hasEl() ? ELEM.list[i] : null;
  P.wildSay = function (s, i, c) { this.wsay = { s, i, c, t: this.t }; };
  /* 在野外時，村子的通知先收著，回去再說 */
  wrap('toast', function (o, s, i, col) { const W = this.sim.wld; if (inW(this) && !this.wok && !WEAPONS.some(q => q.icon === i)) { (this.wq = this.wq || []).push([s, i, col]); if (this.wq.length > 2) this.wq.shift(); void W; return; } o.call(this, s, i, col); });
  /* 新造型的大畫面也等回村子再跳出來 */
  wrap('update', function (o, dt) { const f = this.sim.s.fit; if (!inW(this) || !f || !(f.q || f.gq)) return o.call(this, dt); const q = f.q, g = f.gq; f.q = f.gq = null; try { return o.call(this, dt); } finally { if (!f.q) f.q = q; if (!f.gq) f.gq = g; } });
  /* 一個字講完這把的用途 */
  const chip = (H, c, x, y, r, z = 12.5) => { H.font(c, z, 900); const w = c.measureText(WILD.RN[r]).width + 13; c.fillStyle = { king: '#e0523f', mob: '#15877a' }[r] || '#7a5cff'; rr(c, x, y - z * .82, w, z * 1.62, z * .8); c.fill(); H.T(c, WILD.RN[r], x + w / 2, y + .5, z, '#fff', 'center', 900); return w; };
  P.wildChip = function (c, x, y, id, z) { return chip(this, c, x, y, WILD.role(WEAPONS.find(q => q.id === id)), z); };
  wrap('wepGrid', function (o, c, x0, gw, y, n, ch) { const r = o.call(this, c, x0, gw, y, n, ch), own = this.sim.weps(), cw = (gw - (n - 1) * 6) / n; /* 有新武器時，武器畫面已經分成打王、清怪兩頁 */ if (typeof ARM !== 'undefined') return r; WEAPONS.forEach((q, i) => { if (!own.includes(q)) return; const x = x0 + (i % n) * (cw + 6), yy = y + Math.floor(i / n) * (ch + 6); this.wildChip(c, x + 5, yy + ch - 31, q.id, 11.5); }); return r; });
  wrap('wepCard', function (o, c, ix, iw, y) { const r = o.call(this, c, ix, iw, y), id = this.wsel; this.wildChip(c, ix + 15, y + 117, id, 13.5); return r; });
  /* 在野外時小地圖、地點牌子先不畫；站在雪橇旁邊有自己的卡片，牌子也讓開。這兩個零件可能在後面才載入，所以第一次畫的時候才接 */
  /* 手機新版面（slim.js）：下面沒有目標字，每種小怪第一次出現時用上面那行小字說怎麼打 */
  const slim = H => typeof SLIM !== 'undefined' && SLIM.on(H.w, H.h);
  WILD.slim = slim;
  let tied = 0; const tie = () => { tied = 1; if (typeof MM !== 'undefined' && MM.draw) { const o = MM.draw; MM.draw = function (H, ...a) { if (inW(H)) { MM.R = null; return; } return o.call(this, H, ...a); }; } if (P.hintPick) wrap('hintPick', function (o) { const r = o.call(this); return inW(this) || this.wcH ? { ...r, d: null, off: 1 } : r; }); /* 手機在野外照打王的版面：只留一顆武器鈕 */ if (typeof NAV !== 'undefined' && NAV.fight) { const o = NAV.fight; NAV.fight = H => o(H) || inW(H); } };
  /* ---- 上面那一條：層數、剩幾隻、最高紀錄 ---- */
  wrap('top', function (o, c, w, h) {
    if (!tied) tie(); /* 「新玩法」的牌子也等回村子再出來 */ if (inW(this)) { if (this.pcB) { (this.wpc = this.wpc || []).push({ ...this.pcB, t: 0 }); this.pcB = null; } } else if (this.wpc && this.wpc.length && !this.pcB) this.pcB = this.wpc.shift(); if (!inW(this)) return o.call(this, c, w, h); const S = this.sim, s = S.s, W = S.wld, wd = WILD.of(S), y0 = this.safe.t + 10, bw = Math.min(w - 20, 430), x0 = (w - bw) / 2, E = el(WILD.elOf(S, W.L)), n = W.C.filter(q => q.k !== 'gold').length;
    c.fillStyle = 'rgba(53,47,99,.9)'; rr(c, x0, y0, bw, 50, 22); c.fill(); const boss = W.C.find(q => q.k === 'boss'); this.T(c, '第 ' + W.L + ' 層', x0 + 18, y0 + 16, 18, '#fff', 'left', 900); this.font(c, 18, 900); let x = x0 + 26 + c.measureText('第 ' + W.L + ' 層').width; if (E) { this.fit(c, E.n + '屬性小怪', x, y0 + 17, 13.5, ELEM.ink ? ELEM.ink(E.id) : E.col, 'left', 900, 90); }
    const rec = W.L > W.best0; this.fit(c, rec && W.best0 ? '新紀錄！' : '最高 ' + Math.max(wd.b, W.best0) + ' 層', x0 + bw - 18, y0 + 16, 14, rec ? SUN : '#cfc8f5', 'right', 900, 110);
    const f = W.st === 'fight' ? clamp(boss ? boss.hp / boss.max : n / Math.max(1, W.all), 0, 1) : W.st === 'clear' ? 0 : 1, hx = x0 + 14, hw = bw - 28 - 74, by = y0 + 29; this.wS = this.wS === undefined || W.st !== 'fight' ? f : this.wS + (f - this.wS) * .15; c.fillStyle = '#231e47'; rr(c, hx, by, hw, 13, 6.5); c.fill(); if (this.wS > .01) { c.fillStyle = boss ? CORAL : '#7fd6b0'; rr(c, hx, by, Math.max(13, hw * this.wS), 13, 6.5); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, hx + 5, by + 2.5, Math.max(4, hw * this.wS - 10), 3.5, 2); c.fill(); } this.T(c, W.st === 'clear' ? '清光！' : W.st === 'wait' ? '準備' : boss ? '團長' : '剩 ' + n, x0 + bw - 16, by + 7, 16, W.st === 'clear' ? SUN : '#fff', 'right', 900);
    this.view.barB = (y0 + 56) / h; const y1 = y0 + 57; let xx = w >= 820 ? 16 : x0; const X1 = w >= 820 ? w - 16 : x0 + bw;
    /* 毛球換鯛魚燒、屬性石 */ { const dust = WILD.hasCh() ? Math.floor(CHEST.of(S).raw.f) : Math.floor(wd.q.d), W2 = 168, k = wd.f / WILD.FLUFF; this.pill(c, xx, y1, W2, 36); this.I(c, 'fluff', xx + 20, y1 + 18, 30); c.fillStyle = '#231e47'; rr(c, xx + 38, y1 + 13, 52, 10, 5); c.fill(); if (k > .03) { c.fillStyle = '#ffb3c7'; rr(c, xx + 38, y1 + 13, Math.max(10, 52 * k), 10, 5); c.fill(); } this.I(c, 'food', xx + 106, y1 + 18, 26); this.fit(c, fmt(dust), xx + 121, y1 + 19, 18, '#fff', 'left', 900, 42); if (E) { const x2 = xx; this.pill(c, x2, y1 + 41, 78, 30, 'rgba(53,47,99,.8)'); this.I(c, E.icon, x2 + 19, y1 + 56, 24); this.T(c, wd.st[WILD.elOf(S, W.L)], x2 + 36, y1 + 57, 16, '#fff', 'left', 900); } }
    const gx = X1 - 40; this.pill(c, gx, y1 - 2, 40, 40); this.I(c, 'gear', gx + 20, y1 + 18, 29); this.hit(gx - 6, y1 - 8, 52, 52, () => { this.modal = { k: 'set' }; this.act('open'); });
    /* 隨時可以回去 */ const bx = gx - 104; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, bx, y1 - 1, 96, 38, 19); c.fill(); c.stroke(); this.I(c, 'sledge', bx + 19, y1 + 17, 26); this.fit(c, '回營地', bx + 34, y1 + 19, 15, INK, 'left', 900, 58); this.hit(bx - 4, y1 - 6, 104, 48, () => { S.wildOut('camp', 'btn'); }, { id: 'wback' });
    this.late = null; void s;
    /* 大字通知：小頭目、金麻糬 */ if (this.wsay && this.t - this.wsay.t < 1.9) { const q = this.wsay, a = (this.t - q.t) / 1.9, z = 25 + Math.max(0, .1 - a) * 90, al = Math.min(1, (1 - a) * 5); c.globalAlpha = al; this.font(c, z, 900); const tw = c.measureText(q.s).width + 46, X = w / 2 - tw / 2, Y = y1 + (W.hold ? 210 : slim(this) && h > 560 ? 178 : 132); this.I(c, q.i, X + 18, Y, 42); this.T(c, q.s, X + 44, Y, z, q.c, 'left', 900, [INK, 7]); c.globalAlpha = 1; }
    /* 連續收拾 */ if (W.combo >= 5) { const a = clamp(W.comT / .4, 0, 1), z = 26 + Math.min(16, W.combo * .35) + Math.max(0, W.comT - 1.45) * 60; c.globalAlpha = a; const cx = X1 - 12, cy = y1 + 76; this.T(c, '連收 ' + W.combo, cx, cy, z, W.combo >= 30 ? '#ff8a5c' : W.combo >= 15 ? SUN : '#fff', 'right', 900, [INK, 7]); c.globalAlpha = 1; }
    /* 獸王在門口等 */ if (W.hold) { const cw = Math.min(w - 24, 360), cx = (w - cw) / 2, cy = y1 + 78, k = .5 + .5 * Math.sin(this.t * 6); c.fillStyle = `rgba(255,107,87,${.35 + .35 * k})`; rr(c, cx - 5, cy - 5, cw + 10, 104, 24); c.fill(); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, cx, cy, cw, 94, 20); c.fill(); c.stroke(); this.hit(cx, cy, cw, 94, null); this.I(c, 'crown', cx + 28, cy + 25, 32); this.fit(c, S.b.info.name + '來了，在門口等你', cx + 50, cy + 25, 17, INK, 'left', 900, cw - 64); const b2 = (cw - 30) / 2; this.btn(c, cx + 10, cy + 47, b2 + 14, 36, '馬上回去打', true, () => S.wildOut('boss', 'boss'), { size: 16, id: 'wboss', col: CORAL, sh: '#c9463c', tc: '#fff' }); this.btn(c, cx + 34 + b2, cy + 47, b2 - 14, 36, '交給隊員', true, () => { S.wildLet(); this.act('tap'); }, { size: 15, id: 'wlet', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); }
  });
  wrap('drawSup', function (o, c, ...a) { if (inW(this) || this.wcH && this.w < 820) { this.supR = null; return; } o.call(this, c, ...a); }); wrap('drawEdge', function (o, ...a) { if (inW(this)) return; o.apply(this, a); }); wrap('drawFeed', function (o, ...a) { if (inW(this) || this.wcH) return; o.apply(this, a); });
  /* ---- 雪橇旁邊的卡片 ---- */
  P.wildCard = function (c, w, h) {
    const S = this.sim, W = S.wld; this.wcH = 0; if (!W || W.on || !W.near || this.modal || this.panel !== null || S.fs.near) { this.wcK = 0; return; } if (!this.wcK) { this.wcK = 1; this.wcT = this.t; } const wd = WILD.of(S), A = clamp((this.t - this.wcT) / .16, 0, 1), CW = Math.min(w - 24 - (w < 700 ? 82 : 0), 330), H = 178, x = w >= 820 ? (w - CW) / 2 : 12, y = h - this.safe.b - 12 - H + (1 - A) * 26, L = WILD.startOf(S); this.wcH = H;
    c.save(); c.globalAlpha = A; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, CW, H, 20); c.fill(); c.stroke(); this.hit(x, y, CW, H, null); this.I(c, 'wild', x + 28, y + 28, 40); this.T(c, '野外', x + 54, y + 20, 19, INK, 'left', 900); this.fit(c, wd.b ? '最高打到第 ' + wd.b + ' 層' : '小怪一群一群來，清怪武器最快', x + 54, y + 41, 13.5, wd.b ? green : ink, 'left', 800, CW - 66);
    const r = WILD.role(S.wep()), best = r === 'mob' ? null : S.weps().filter(q => WILD.role(q) === 'mob').sort((a, b) => S.wtier(b.id) - S.wtier(a.id))[0]; c.fillStyle = '#efe7fb'; rr(c, x + 10, y + 56, CW - 20, 40, 12); c.fill(); this.I(c, S.wep().icon, x + 30, y + 76, 30); const cw = this.wildChip(c, x + 48, y + 76, S.wep().id, 13); if (best) { this.fit(c, '這裡換這把更快', x + 56 + cw, y + 77, 13, ink, 'left', 800, CW - 66 - cw - 82); this.btn(c, x + CW - 88, y + 61, 72, 28, best.name, true, () => { S.setWep(best.id); this.act('tap'); }, { size: 14, id: 'wsw', icon: null, col: '#bdf0de', sh: '#7cc9ae', tc: INK }); } else this.fit(c, '這把正適合，一刀掃一群', x + 56 + cw, y + 77, 13, green, 'left', 800, CW - 66 - cw - 14);
    const b2 = CW - 20 - 74; this.btn(c, x + 10, y + 106, b2 - 6, 46, '出發，從第 ' + L + ' 層', true, () => { S.wildGo(L); }, { size: 18, id: 'wgo', icon: 'sledge', col: SUN, sh: '#e0a21e', tc: INK }); this.btn(c, x + 10 + b2, y + 106, 74, 46, '收穫', true, () => { this.modal = { k: 'wild', t: 0 }; this.act('open'); }, { size: 16, id: 'wbk', col: '#fff', sh: '#d8cdee', tc: INK }); if (wd.cr - 1 >= WILD.FLUFF || WILD.hasEl() && wd.lv.some((l, i) => l < 10 && wd.st[i] >= WILD.cost(l))) { c.fillStyle = CORAL; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x + CW - 14, y + 108, 7, 0, 7); c.fill(); c.stroke(); }
    if (L > 1) this.fit(c, '想從頭打：', x + 14, y + 165, 12.5, ink, 'left', 700, 80); this.fit(c, L > 1 ? '第 1 層' : '拿毛球換鯛魚燒，餵給寶箱', L > 1 ? x + 80 : x + 14, y + 165, 12.5, L > 1 ? '#4a63c9' : ink, 'left', L > 1 ? 900 : 700, CW - 28); if (L > 1) this.hit(x + 10, y + 154, 140, 24, () => S.wildGo(1), { id: 'wgo1' }); c.restore();
  };
  wrap('drawJoy', function (o, c) { if (!this.modal && this.panel === null) this.wildCard(c, this.w, this.h); o.call(this, c); });
  /* 卡片出來時，底下的目標字先收起來 */
  wrap('bottom', function (o, c, w, h) { const V = this.view, g = V.goal, W = this.sim.wld; if (this.wcH && W && !W.on && w < 700) V.goal = null; o.call(this, c, w, h); V.goal = g; });
  /* ---- 收穫：屬性石、標本、派隊員 ---- */
  const page = (H, c, w, h, m) => {
    const S = H.sim, wd = WILD.of(S), E = WILD.hasEl(), CW = Math.min(w - 24, h < 480 ? 620 : 380), T = ['標本', '撿毛球'], Hh = Math.min(h - 60, 470), x = (w - CW) / 2, y = (h - Hh) / 2, tb = T[Math.min(m.t || 0, T.length - 1)]; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, CW, Hh, 26); c.fill(); c.stroke(); H.hit(x, y, CW, Hh, null); H.I(c, 'wild', x + 32, y + 34, 40); H.T(c, '野外收穫', x + 58, y + 26, 21, INK, 'left', 900); H.fit(c, '最高 ' + wd.b + ' 層　清掉 ' + fmt(wd.k) + ' 隻', x + 58, y + 49, 13.5, ink, 'left', 800, CW - 76);
    const tw = (CW - 28) / T.length; T.forEach((t, i) => { const on = t === tb, X = x + 14 + i * tw; if (on) { c.fillStyle = INK; rr(c, X, y + 66, tw - 4, 36, 13); c.fill(); } H.T(c, t, X + tw / 2 - 2, y + 85, 16, on ? '#fff' : '#7a72a3', 'center', 900); H.hit(X, y + 62, tw - 4, 44, () => { m.t = i; H.act('tap'); }, { id: 'wt' + i }); }); let yy = y + 112;
    if (tb === '屬性石') { H.fit(c, '餵給屬性，剋到時更痛、特效更強，永久保留', x + CW / 2, yy + 6, 13, ink, 'center', 700, CW - 30); yy += 20; const c2 = Hh < 420 && w >= 560 ? 2 : 1, rh = Math.min(48, (Hh - 132 - 66) / Math.ceil(ELEM.list.length / c2)), x0 = x, CW0 = CW; ELEM.show.forEach((q, j) => { const i = ELEM.list.indexOf(q), x = x0 + (j % c2) * (CW0 - 12) / c2, CW = c2 > 1 ? (CW0 - 12) / 2 + 12 : CW0; if (j && j % c2 === 0) yy += rh; const l = wd.lv[i], n = WILD.cost(l), ok = l < 10 && wd.st[i] >= n; c.fillStyle = '#fff'; rr(c, x + 12, yy, CW - 24, rh - 5, 12); c.fill(); const my = yy + (rh - 5) / 2; H.I(c, q.icon, x + 34, my, 30); H.T(c, q.n + '　' + l + ' 級', x + 56, my - 8, 15, INK, 'left', 900); H.fit(c, l ? '剋制 +' + (l * .5).toFixed(1).replace('.0', '') + '%，特效 +' + l * 2 + '%' : S.elHas && !S.elHas(q.id) ? '餵一次就學會這個屬性' : '還沒餵過', x + 56, my + 9, 12.5, l ? green : ink, 'left', 800, CW - 56 - 12 - 116); if (l >= 10) H.T(c, '滿級', x + CW - 56, my, 15, green, 'center', 900); else H.btn(c, x + CW - 116, my - 16, 98, 31, '餵 ' + wd.st[i] + '/' + n, ok, () => { if (!S.wildUp(i)) H.act('no'); }, { size: 15, id: 'wu' + i }); }); }
    else if (tb === '標本') { const ids = Object.keys(LAYOUTS), got = ids.filter(k => wd.sp[k]), cur = Lay.now.id, L = [cur, ...got.filter(k => k !== cur)], nm = k => typeof CampRun !== 'undefined' && CampRun.about ? CampRun.about(k).name : '這座營地', per = Math.max(1, Math.floor((Hh - 150 - 62) / 58)), pg = Math.max(1, Math.ceil(L.length / per)), p = Math.min(m.p || 0, pg - 1); const all = got.reduce((a, k) => a + [0, 1, 2, 3, 4].filter(i => wd.sp[k] >> i & 1).length, 0); H.fit(c, '每座營地五種，集滿一座送 30 鯛魚燒　' + all + '/' + ids.length * 5, x + CW / 2, yy + 6, 13, ink, 'center', 700, CW - 30); yy += 20; L.slice(p * per, p * per + per).forEach(k => { const b = wd.sp[k] || 0; c.fillStyle = b === 31 ? '#fff1c2' : '#fff'; rr(c, x + 12, yy, CW - 24, 52, 14); c.fill(); H.fit(c, nm(k), x + 24, yy + 18, 14.5, INK, 'left', 900, 92); H.T(c, b === 31 ? '集滿了' : [0, 1, 2, 3, 4].filter(i => b >> i & 1).length + ' / 5', x + 24, yy + 37, 12.5, b === 31 ? green : ink, 'left', 800); WILD.SPEC.forEach((q, i) => { const X = x + 142 + i * ((CW - 24 - 142) / 5), on = b >> i & 1; c.globalAlpha = on ? 1 : .16; H.I(c, 'wm_' + q, X, yy + 26, 36); c.globalAlpha = 1; if (!on) H.T(c, '?', X, yy + 27, 17, '#8a82b3', 'center', 900); }); yy += 58; }); if (pg > 1) H.btn(c, x + CW - 92, y + 20, 74, 30, (p + 1) + ' / ' + pg, true, () => { m.p = (p + 1) % pg; H.act('tap'); }, { size: 14, id: 'wpg', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); }
    else { const n = Math.floor(Math.max(0, wd.cr - 1)), on = wd.cr > 0; H.I(c, 'recruit', x + CW / 2 - 44, yy + 50, 62); H.I(c, 'fluff', x + CW / 2 + 34, yy + 56, 50); ['派兩名隊員去野外慢慢撿毛球', '你不用顧，籃子滿了就等你來收', '自己去清，快上好幾倍'].forEach((q, i) => H.fit(c, q, x + CW / 2, yy + 112 + i * 23, 14.5, ink, 'center', 700, CW - 30)); if (on) { const f = n / WILD.BAG; c.fillStyle = '#e4dcf4'; rr(c, x + 30, yy + 188, CW - 60, 14, 7); c.fill(); if (f > .03) { c.fillStyle = '#ff9fb8'; rr(c, x + 30, yy + 188, Math.max(14, (CW - 60) * f), 14, 7); c.fill(); } H.T(c, n + ' / ' + WILD.BAG + ' 顆', x + CW / 2, yy + 220, 15, INK, 'center', 900); } const lock = wd.b < 10; H.btn(c, x + 40, yy + 238, CW - 80, 42, lock ? '打到第 10 層才能派' : !on ? '派他們去' : n >= WILD.FLUFF ? '收下 ' + n + ' 顆' : '還在撿，滿 ' + WILD.FLUFF + ' 顆可以收', !lock && (!on || n >= WILD.FLUFF), () => { if (lock || !S.wildSend()) H.act('no'); else H.act('claim'); }, { size: 16.5, id: 'wsend' }); }
    H.btn(c, x + 24, y + Hh - 54, CW - 48, 42, '關閉', true, () => { H.modal = null; H.act('close'); }, { size: 17, id: 'wcl', col: '#ece4fa', sh: '#cfc3ea', tc: INK });
  };
  /* 一趟的成績單 */
  const result = (H, c, w, h, m) => { const S = H.sim, d = m.d, CW = Math.min(w - 40, 330), nx = WILD.of(S).m, Hh = 268, x = (w - CW) / 2, y = (h - Hh) / 2; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, CW, Hh, 26); c.fill(); c.stroke(); H.hit(x, y, CW, Hh, null); H.T(c, d.rec ? '新紀錄，第 ' + d.best + ' 層！' : '打到第 ' + d.L + ' 層', w / 2, y + 36, 24, d.rec ? '#d0762a' : INK, 'center', 900); H.fit(c, d.why === 'ko' ? '被抬回來了，撿到的都還在' : '撿到的都帶回來了', w / 2, y + 64, 14, ink, 'center', 700, CW - 30); const t = [['wild', fmt(d.kills) + ' 隻'], ['dust', '+' + d.got], ...(WILD.hasEl() ? [[ELEM.list[Math.max(0, WILD.elOf(S, d.L))].icon, '+' + d.gotS]] : [])], tw = (CW - 28) / t.length; t.forEach((q, i) => { const X = x + 14 + tw * (i + .5); c.fillStyle = '#fff'; rr(c, X - tw / 2 + 3, y + 84, tw - 6, 78, 16); c.fill(); H.I(c, q[0], X, y + 110, 40); H.fit(c, q[1], X, y + 146, 18, INK, 'center', 900, tw - 12); }); let n = nx + 1; while (!WILD.prize(n)) n++; H.fit(c, '第一次打到第 ' + n + ' 層：' + WILD.prize(n).t, w / 2, y + 184, 14, green, 'center', 800, CW - 24); const b2 = (CW - 38) / 2; H.btn(c, x + 14, y + 206, b2, 44, '再去一趟', true, () => { H.modal = null; S.wildGo(); }, { size: 17, id: 'wagain', col: SUN, sh: '#e0a21e', tc: INK }); H.btn(c, x + 24 + b2, y + 206, b2, 44, '留在營地', true, () => { H.modal = null; H.act('close'); }, { size: 16, id: 'wstay', col: '#ece4fa', sh: '#cfc3ea', tc: INK }); };
  wrap('drawModal', function (o, c, w, h) { const m = this.modal; o.call(this, c, w, h); if (m && m.k === 'wild') page(this, c, w, h, m); if (m && m.k === 'wildR') result(this, c, w, h, m); });
  /* 進出時一片雪花掃過去，順便在村子的雪橇站上掛牌子 */
  wrap('draw', function (o, c, w, h, d) { o.call(this, c, w, h, d); const V = this.view, k = V.wipeT === undefined ? 1 : (V.t - V.wipeT) / .42; if (k >= 0 && k < 1) { c.save(); c.globalAlpha = 1 - k * k; c.fillStyle = '#f4f7ff'; c.beginPath(); const R0 = Math.hypot(w, h) * .55; c.rect(0, 0, w, h); c.arc(w / 2, h * .52, R0 * k, 0, 6.2832, true); c.fill(); c.restore(); } });
  wrap('world', function (o, c, w, h) { o.call(this, c, w, h); const S = this.sim; if (WILD.away || inW(this) || !WILD.open(S) || S.region(S.p.x, S.p.z) !== 1 || this.panel || this.wcH) return; const q = WILD.place(), a = this.P(q[0], 1.6, q[1]); if (a[0] < -60 || a[0] > w + 60 || a[1] < this.safe.t + 130 || a[1] > h - 100) return; const n = WILD.of(S).b; this.T(c, '野外', a[0], a[1] - 9, 17, '#fff', 'center', 900, [INK, 6]); this.T(c, n ? '最高 ' + n + ' 層' : '新開的！', a[0], a[1] + 10, 13.5, SUN, 'center', 900, [INK, 5]); });
}
/* 事件要說的話：標題、通知、成績單 */
if (typeof Game !== 'undefined') {
  const on0 = Game.prototype.on; Game.prototype.on = function (e, d) {
    const S = this.sim, H = this.hud, W = S && S.wld; if (W && W.on && (e === 'beastIn' || e === 'gate')) return; const t0 = H && W && W.on ? H.title : 0; on0.call(this, e, d); if (!H || !W) return; if (W.on) H.title = t0; H.wok = e.slice(0, 4) === 'wild'; try { say(this, e, d, S, H, W); } finally { H.wok = 0; }
  };
  const say = (g, e, d, S, H, W) => { 
    if (e === 'wildOpen') { H.toast((WILD.away ? '野外來了新的小怪，走出大門就是' : '村子裡來了雪橇，可以去野外了'), 'wild'); const q = WILD.place(); S.guide = { at: [q[0], q[1] + 1.9], txt: (WILD.away ? '走出大門，去野外看看' : '搭雪橇去野外看看'), t: S.time + 60 }; if (g.dirty) g.dirty(); }
    if (e === 'wildUp' && d.nw) H.toast('學會' + ELEM.list[d.i].n + '屬性了，武器可以換上', ELEM.list[d.i].icon); if (e === 'wildIn') { V0(g); H.wq = H.toasts.slice(0, 2).map(q => [q.s, q.icon, q.col]); H.toasts = []; H.modal = null; } if (e === 'wildWave' && d.L % 5 === 0) H.wildSay('麻糬團長來了', 'wm_boss', '#ff8a76'); if (e === 'wildWave' && WILD.slim(H) && !(W.tips = W.tips || {})[d.tip]) { W.tips[d.tip] = 1; H.toast(WILD.KIND[d.tip].tip, 'wm_' + d.tip); } if (e === 'wildSpec') H.wildSay(d.all ? '標本集滿了！' : '新標本 ' + WILD.KIND[d.k].n, 'wm_' + d.k, '#ffc4e6'); if (e === 'wildGold') H.wildSay('金麻糬出現了', 'wm_gold', SUN);
    if (e === 'wildPrize' && !WILD.away) H.toast('第一次打到第 ' + d.L + ' 層：' + d.t, 'wild'); if (e === 'wildClear' && d.nw && g.dirty && d.L % 5 === 0) g.dirty(); if (e === 'wildSpec' && d.all) H.toast('這座營地的標本集滿了：鯛魚燒 30 條', 'wild');
    if (e === 'wildBoss') H.toast('獸王來了，在門口等你', 'crown'); if (e === 'wildLet') H.toast('隊員去擋獸王了', 'recruit');
    if (e === 'wildOut') { V0(g); for (const q of H.wq || []) H.toast(...q); H.wq = []; if (d.kills && d.where !== 'boss') H.modal = { k: 'wildR', d }; if (d.where === 'boss') H.toast('回到前線，獸王馬上進場', 'crown'); if (g.dirty) g.dirty(); }
  };
  const V0 = g => { g.view.goal = null; g.goalT = 0; g.hud.title = null; };
}

/* ================= 聲音 ================= */
if (typeof Sound !== 'undefined') { const pl = Sound.prototype.play; Sound.prototype.play = function (e, d) {
  if (typeof e !== 'string' || e.slice(0, 4) !== 'wild') return pl.call(this, e, d); if (!this.on || !this.ac) return; const sc = [0, 2, 4, 7, 9], N = (b, i) => b * Math.pow(2, (sc[i % 5] + 12 * Math.floor(i / 5)) / 12);
  switch (e) {
    case 'wildPop': if (this.ok('wpop', .028)) { const t = this.ac.currentTime; this.wn = t - (this.wt || 0) < .5 ? Math.min(14, (this.wn || 0) + 1) : 0; this.wt = t; const f = N(392, this.wn); this.tone(f, f * 1.9, .09, .2, 'sine'); this.noise(1800, 600, .05, .12, 1.4); } break;
    case 'wildSweep': if (this.ok('wsw', .2)) { const n = d.all ? 7 : 4; for (let i = 0; i < n; i++) this.tone(N(523, i), N(523, i), .16, .13, 'triangle', .04 + i * .045); this.tone(110, 40, .3, .5); } break;
    case 'wildPick': if (this.ok('wpk', .04)) { const f = 700 + (d % 15) * 40; this.tone(f, f * 1.3, .05, .09); } break; case 'wildDust': if (this.ok('wdu', .1)) [1568, 2093, 2637].forEach((f, i) => this.tone(f, f, .12, .08, 'sine', i * .045)); break;
    case 'wildStone': if (this.ok('wst', .12)) [988, 1319, 1976].forEach((f, i) => this.tone(f, f * 1.01, .18, .1, 'triangle', i * .06)); break; case 'wildCrack': if (this.ok('wcr', .05)) { this.noise(5200, 1800, .09, .26, 1.2, 'highpass'); this.tone(1900, 900, .06, .08, 'triangle'); } break;
    case 'wildClear': if (this.ok('wcl', .3)) (d.nw ? [659, 784, 988, 1319] : [784, 1047]).forEach((f, i) => this.tone(f, f, .15, .13, 'triangle', i * .07)); break; case 'wildWave': if (this.ok('wwv', .3)) { this.noise(300, 1500, .22, .16, 1); this.tone(330, 440, .12, .1, 'triangle', .05); } break;
    case 'wildCall': if (this.ok('wca', .3)) { this.tone(1800, 2300, .1, .12, 'square'); this.tone(2300, 2250, .22, .12, 'square', .1); } break; case 'wildSlam': if (this.ok('wsl', .1)) { this.tone(95, 32, .32, .7); this.noise(300, 60, .25, .3, .7, 'lowpass'); } break;
    case 'wildGold': if (this.ok('wgo', .4)) [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, f, .12, .1, 'sine', i * .08)); break; case 'wildSpec': case 'wildPrize': case 'wildUp': case 'wildOpen': if (this.ok('wsp', .3)) [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .18, .14, 'triangle', i * .065)); break;
    case 'wildIn': case 'wildOut': if (this.ok('win2', .3)) { this.noise(400, 3000, .35, .22, .8); [0, .09, .18].forEach((t, i) => this.tone(1760 + i * 220, 1760 + i * 220, .07, .07, 'sine', t)); } break;
    case 'wildBoss': if (this.ok('wbo', .5)) { this.tone(150, 62, .7, .24, 'sawtooth'); [440, 440].forEach((f, i) => this.tone(f, f, .16, .16, 'square', .2 + i * .22)); } break;
  }
}; }
/* 圖鑑和選單：menu.js 上線後自己接 */
(globalThis.MENUQ = globalThis.MENUQ || []).push(M => { if (M.collect) M.collect({ id: 'wild', name: '野外標本', icon: 'wild', n: S => { const s = S.s.wl && S.s.wl.sp || {}; let n = 0; for (const k in s) for (let i = 0; i < 5; i++) n += s[k] >> i & 1; return n; }, of: () => Object.keys(LAYOUTS).length * 5, go: ['camp', 'wild'] }); });
/* 小地圖：雪橇站是一個點，點了會帶路 */
(globalThis.MAPQ = globalThis.MAPQ || []).push(M => M.add({ id: 'wild', name: '野外', icon: 'sledge', say: '搭雪橇去清一大群小怪，撿鯛魚燒', at: () => WILD.place(), go: () => { const q = WILD.place(); return [q[0], q[1] + 1.9]; }, hide: S => WILD.away || !WILD.open(S), dot: S => { const w = S.s.wl; return !w ? [] : w.cr - 1 >= WILD.FLUFF ? ['隊員撿好毛球了'] : !w.b ? ['還沒去過'] : []; }, crew: S => S.s.wl && S.s.wl.cr > 0 ? [['撿毛球的隊員', 2]] : [] }));
