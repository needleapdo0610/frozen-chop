/* 砍到天荒地凍 — 隊員和工人：滿員之後也有事做（磨刀、送刀、打特製品、送湯、補貨、丟雪球），小兵三個合一個
   在 game.js 之後、facilities.js 之前載入。這個檔案自己把功能包到 Sim / View / Hud / Game / Sound 上，拿掉它遊戲照常跑。
   所有強弱都在 CR.T；位置每次現讀 MAP，換地圖會重排。 */
'use strict';
const CR = (() => {
  const T = {
    jog: 3.6,                       // 走路最快就是小跑步：隊員、後備、做新工作的工人都一樣
    heavy: { 1: 1, 3: .92, 9: .84 }, // 合成的走得更穩更重
    slide: { v: 8.6, far: 9 },      // 路很遠（換入口、補人）就趴下用肚子滑過去，離目的地還有 far 步以上才滑
    slots: 8,                       // 場上最多幾個（多的就三個合一個）
    hp: { 1: .85, 3: .9, 9: 1 }, // 一個人、隊長、將軍的血量倍數
    cd: { 1: 1, 3: 1.35, 9: 2.4 },  // 出手間隔倍數，傷害同時乘上去，所以每秒傷害照人數算
    army: 1,                        // 隊伍本身的傷害：扣掉磨刀、雪球多出來的份，總傷害跟以前一樣
    edge: { k: .12, sec: 9, max: 12 },   // 磨利的刀：傷害 +12%，9 秒後鈍掉
    bow: .97,                            // 瞭望台本身的傷害，同樣扣掉送箭多出來的份
    ball: { share: .05, gap: 2.6 },      // 後備一輪雪球 = 全隊傷害的 5%
    cheer: { k: .1, sec: 8 },            // 獸王換招、發狂時後備搖旗，隊員出手快一成
    ammo: { k: .15, max: 24, per: 3 },   // 送上瞭望台的箭：齊射 +15%
    forge: [420, 900],              // 特製品：第一個鐵匠單獨打要幾秒，其他人各加多少
    soup: { heal: .15, gap: 6 },    // 熱湯：補一成五的血
    wall: { melt: 13, max: 3, k: .5 }, // 冰牆：一塊幫旁邊的人少挨一半，每 13 秒化掉一塊
    ice: 12, brick: { k: .2, max: 4 },   // 前線冰磚堆最多幾塊；投石機用冰磚 +20%
    wave: 3.4,                      // 獸王掃隊伍的紅圈數倍率（人變少變大隻，圈要多一點才打得到）
    enough: { tbl: 14, blade: 18, ain: 8, ore: 45 }, // 滿員時留這麼多就算夠用
  };
  const KINDS = [
    { id: 'big', name: '巨刀', done: '巨刀打好了，下一隻獸王用', icon: 'cleaver' },
    { id: 'arm', name: '鐵甲', done: '鐵甲打好了，每位隊員能多擋一下', icon: 'shield' },
    { id: 'bolt', name: '寒鐵箭', done: '寒鐵箭打好了，瞭望台 60 秒更痛', icon: 'arrow' },
  ];
  const L = () => typeof Lay !== 'undefined' && Lay.way ? Lay : null;
  const inF = o => L() ? Lay.inF(o) : o.z < MAP.gateZ - .3;
  const D = (a, b, c, d) => Math.hypot(a - c, b - d);
  const wrap = (P, k, f) => { const o = P[k]; if (!o) { console.warn('crew: 找不到 ' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; };

  /* ---- 位置 ---- 都從 MAP 現算，避開建築、踏板 */
  const pads = S => { const o = [POT.at, TOTEM.at, MENUP.at]; for (const p of PADS) if (!S.s.pads[p.id]) o.push(p.at); return o; };
  const NR = {}, near = R => { if (NR[R]) return NR[R]; const o = []; for (let i = -R; i <= R; i += .4) for (let j = -R; j <= R; j += .4) o.push([i, j, i * i + j * j]); return NR[R] = o.sort((a, b) => a[2] - b[2]); }; /* 由近到遠找，第一個空位就是最近的，不用整片找完 */
  const free = (S, x, z, r, reg, used, R = 6) => { // 離 (x,z) 最近的空位
    const C = S.cols(), P = pads(S), P0 = S.s.pads, A = MAP.auto ? Object.values(MAP.auto) : []; let best = null, bs = 1e9;
    for (const [i, j, q] of near(R)) { if (q >= bs) break; const a = x + i, b = z + j; if (S.region(a, b) !== reg) continue; if (L() && Lay.dist(a, b, P0) > -r - .25) continue;
      if (C.some(c => D(a, b, c[0], c[1]) < c[2] + r) || P.some(p => Math.abs(a - p[0]) < 1.2 + r && Math.abs(b - p[1]) < 1.2 + r) || A.some(c => D(a, b, c[0], c[1]) < 1.2 + r) || used.some(c => D(a, b, c[0], c[1]) < c[2] + r)) continue; bs = q; best = [a, b]; }
    return best;
  };
  const place = S => {
    const M = MAP, a0 = M.anvil, f0 = M.fire, b0 = M.beast; let n0 = 0, o0 = 0; for (const k in S.s.pads) n0++; for (const q of S.s.shop) o0 += +q.o; { const k = S._crK; if (k && k[0] === a0[0] && k[1] === a0[1] && k[2] === f0[0] && k[3] === f0[1] && k[4] === b0[0] && k[5] === b0[1] && k[6] === n0 && k[7] === o0) return S._crP; } S._crK = [a0[0], a0[1], f0[0], f0[1], b0[0], b0[1], n0, o0]; /* 每一格問好幾次：直接比數字，不拼字串 */
    const U = [], at = (x, z, r, reg, R) => { let q = free(S, x, z, r, reg, U, R) || free(S, x, z, r, reg, U, 9); if (!q) { const p = { x, z }; if (L()) Lay.confine(p, S.s.pads, r + .2); q = [p.x, p.z]; } U.push([q[0], q[1], r]); return q; }, o = {}, b = M.beast, m = M.muster || [0, M.gateZ - 1.9];
    if (CR.zone) U.push(...CR.zone.block(S)); const tz = Math.min(b[1] + 12.5, L() ? 1e9 : M.gateZ - 1.4);
    U.push([m[0], m[1], 1.9]); o.grind = at(M.anvil[0] + .3, M.anvil[1] - 1.6, .4, 1, 3); o.hone = [[o.grind[0] - .78, o.grind[1] + .05], [o.grind[0] + .78, o.grind[1] - .1]]; U.push([...o.hone[0], .4], [...o.hone[1], .4]);
    o.anv = [[-1.1, -.2], [-.82, .85], [.12, 1.2]].map(q => [M.anvil[0] + q[0], M.anvil[1] + q[1]]);
    o.res = [.44, -.44, .66, -.64, .9, -.86].map((a, i) => { const r = 11 + [0, .3, .5, -.2, -.4, .4][i], z = b[1] + Math.cos(a) * r; return at(b[0] + Math.sin(a) * r, L() ? z : Math.min(z, tz), .55, 0); }); // 後備散成一道弧，離巨獸夠遠
    o.pile = at(m[0] + 3, m[1] - .6, .6, 0); o.brz = at(m[0] - 5.2, m[1] - .2, .55, 0); o.front = []; for (let i = 0; i < 6; i++) { const a = i * 1.047; o.front.push(at(o.brz[0] + Math.sin(a) * 1.2, o.brz[1] + Math.cos(a) * 1.05, .36, 0, 3)); }
    o.fire = []; for (let i = 0; i < 8; i++) { const a = [2.5, 3.5, 4.4, 5.3, 1.6, .8, -.2, 3][i], r = i > 6 ? 3 : 1.95; o.fire.push(at(M.fire[0] + Math.sin(a) * r, M.fire[1] + Math.cos(a) * r, .42, 1, 3)); }
    o.pot = at(M.fire[0] - 1.2, M.fire[1] + 1.3, .3, 1, 3); o.tow = at(M.tower[0] - 1.1, M.tower[1] + 1.5, .3, S.region(...M.tower), 4); return S._crP = o;
  };

  const st0 = () => ({ sh: 0, am: 0, p: 0, k: 0, big: 0 });
  const of = S => S.cw || (S.cw = { busy: {}, pj: [], ing: 0, soupT: 0, vt: 1, cheer: 0, bolt: 0, fall: null, bowT: 0, bowA: 9, ice: 0, brk: 0, melt: 0, walls: [.58, -.58, .98, -.98, 1.34, -1.34].map(a => ({ a, h: 0 })) });
  const full = S => S.crew >= S.st.acnt;
  const jobs = (S, k) => { let n = 0; for (const w of S.workers) if (w.job && w.job.k === k) n++; return n; };
  const E = T.enough;

  /* ---- 派工 ---- 回傳 null = 照原本的工作；不然就是一件新工作 */
  const low = S => { let b = -1, bs = 14; if (!S.s.pads.porter) return b; for (let i = 0; i < 6; i++) { const q = S.s.shop[i]; if (!q.o) continue; let e = q.st; for (const w of S.workers) if (w.job && w.job.k === 'goods' && w.job.i === i) e += 9; if (e < bs) { bs = e; b = i; } } return b; };
  const meat = S => { let n = 0; for (const it of S.items) if (it.rest && !it.fly && !it.dead && !it.claim) n++; return n; };
  const hurtN = S => { let n = 0; for (const f of S.fighters) if (f.hp < f.max * .7) n++; return n; };
  const dull = S => { let n = 0; for (const f of S.fighters) if (f.st === 'run' && !(f.edge > 3.5)) n++; for (const w of S.workers) if (w.job && w.job.k === 'edge') n -= w.job.q; return n; };
  const wallAt = (S, q) => { const r = 3 * S.b.size + 2.5; return [MAP.beast[0] + Math.sin(q.a) * r, MAP.beast[1] + Math.cos(q.a) * r]; };
  const gap = S => { const c = of(S); let b = -1, bh = T.wall.max; c.walls.forEach((q, i) => { let h = q.h; for (const w of S.workers) if (w.job && w.job.k === 'wall' && w.job.i === i) h += 3; if (h < bh) { bh = h; b = i; } }); return b; };
  const base = { // 原本的工作現在有沒有得做
    smith: S => { const q = S.s.stock; return q.ain > 0 && q.blade < (full(S) ? E.blade : 40) || q.fin > 0 && q.ain < E.ain; },
    courier: S => { const q = S.s.stock; return q.blade > 0 && q.tbl < (full(S) ? E.tbl : 40); },
    miner: S => S.s.stock.ore < E.ore, stoker: S => S.s.stock.fuel <= 24, hauler: S => meat(S) > 0,
  };
  const pick = (S, w) => {
    if (CR.zone) return CR.zone.pick(S, w); const q = S.s.stock, c = S.s.crew, r = w.role; if (base[r](S)) return null; const P = S.s.pads;
    if (r === 'smith') { if (q.blade > 2 && c.sh < T.edge.max - 1 && jobs(S, 'hone') < (S.st.nsmith > 2 && c.sh < 5 ? 2 : 1)) return { k: 'hone', s: S.workers.some(v => v.job && v.job.k === 'hone' && v.job.s === 0) ? 1 : 0 }; if (q.ain > 0) return { k: 'forge', s: [0, 1, 2].find(i => !S.workers.some(v => v.job && v.job.k === 'forge' && v.job.s === i)) || 0 }; return rest(S, w); }
    if (r === 'courier') { if (c.sh > 0 && dull(S) > 0 && S.fighters.length) return { k: 'edge', q: Math.min(4, c.sh), ph: 0 }; if (P.tower && c.am < T.ammo.max * .6 && q.blade > 6 && !jobs(S, 'ammo')) return { k: 'ammo', ph: 0 }; }
    const cc = of(S), hot = P.hauler && S.b.st === 'on';
    if (r === 'stoker' && hot && hurtN(S) > 0 && cc.soupT <= 0) { cc.soupT = T.soup.gap; return { k: 'soup', ph: 0 }; }
    if (r === 'miner' && P.hauler) { let n = cc.ice; for (const v of S.workers) if (v.job && v.job.k === 'ice') n += 4; if (n < T.ice) return { k: 'ice', ph: 0 }; }
    if (r === 'hauler' && cc.ice > 0) { if (P.cata && cc.brk < 2 && !jobs(S, 'brick')) return { k: 'brick', ph: 0 }; const i = gap(S); if (i >= 0) return { k: 'wall', ph: 0, i }; }
    const g = r === 'hauler' ? -1 : low(S); if (g >= 0) return { k: 'goods', i: g, ph: 0 };
    if (P.hauler && S.b.st === 'on' && hurtN(S) > 0 && of(S).soupT <= 0 && jobs(S, 'soup') < 2) { of(S).soupT = T.soup.gap; return { k: 'soup', ph: 0 }; }
    return rest(S, w);
  };
  const rest = (S, w) => {
    const o = place(S), a = w.role === 'hauler' ? 'front' : 'fire', L2 = o[a]; let s = L2.findIndex((q, i) => !S.workers.some(v => v !== w && v.job && v.job.k === 'rest' && v.job.a === a && v.job.s === i)); if (s < 0) { const b = a === 'fire' ? 'front' : 'fire', L3 = o[b]; s = L3.findIndex((q, i) => !S.workers.some(v => v !== w && v.job && v.job.k === 'rest' && v.job.a === b && v.job.s === i)); if (s < 0) return null; return { k: 'rest', a: b, s, m: s % 4, t: 0, c: 0 }; }
    return { k: 'rest', a, s, m: s % 4, t: 0, c: 0 };
  };

  /* ---- 做事 ---- 回傳 false = 做完了 */
  const run = (S, w, dt) => {
    if (CR.zone) { const r = CR.zone.run(S, w, dt); if (r !== undefined) return r; }
    const j = w.job, o = place(S), q = S.s.stock, c = S.s.crew, g = of(S), M = MAP, go = (p, sp = 1) => { const x = w.x, z = w.z, k = w.walk, r = S.go(w, p[0], p[1], dt, sp), d = Math.hypot(w.x - x, w.z - z), m = (BAL.jog || T.jog) * (S.frenzy > 0 ? 1.2 : 1) * dt; if (d > m) { const f = m / d; w.x = x + (w.x - x) * f; w.z = z + (w.z - z) * f; w.walk = k + (w.walk - k) * f; return false; } return r; }; w.t += dt;
    switch (j.k) {
      case 'hone': { // 砂輪：一把刀磨一秒半
        const p = o.hone[j.s]; if (!go(p)) { w.t = 0; return true; } S.face(w, ...o.grind, dt); j.on = 1; j.sp = (j.sp || 0) - dt; if (j.sp <= 0) { j.sp = .16; S.ev('crewSpark', { x: o.grind[0], z: o.grind[1], s: j.s }); }
        if (w.t > 1.5) { w.t = 0; if (q.blade > 0) { q.blade--; c.sh++; g.honeA = S.time; } return q.blade > 0 && c.sh < T.edge.max && !(q.ain > 0 && q.blade < 6); } return true; }
      case 'forge': { // 特製品：幾個人圍著鐵砧敲
        const p = o.anv[j.s]; if (!go(p)) { w.t = 0; return true; } S.face(w, ...M.anvil, dt); j.on = 1; j.d = (j.d || 0) + dt; j.h = (j.h === undefined ? j.s * .27 : j.h) - dt; if (j.h <= 0) { j.h = .8; w.act = .3; S.ev('crewHit', { x: M.anvil[0], z: M.anvil[1] }); }
        j.e = (j.e || 0) + dt; if (j.e > 1.4) { j.e = 0; if (q.ain > 0) q.ain--; else return false; } return !(j.d > 9 && (base.smith(S) || c.sh < 4)); }
      case 'edge': { // 磨好的刀送到前線，一人一把
        if (j.ph === 0) { if (!go([o.grind[0] - .1, o.grind[1] - .8], 1.1)) { w.t = 0; return true; } S.face(w, ...o.grind, dt); if (w.t > .12) { w.t = 0; if (c.sh > 0 && w.n < j.q) { c.sh--; w.n++; } else if (w.n) j.ph = 1; else return false; } return true; }
        const a = (w.i - 1) * .5 + .12, r = 3 * S.b.size + 5.6; if (!j.hot && !go([M.beast[0] + Math.sin(a) * r, M.beast[1] + Math.cos(a) * r], 1.15) && !(inF(w) && D(w.x, w.z, ...M.beast) < r + 1.5)) { w.t = 0; return true; } j.hot = 1; S.face(w, ...M.beast, dt);
        if (w.t > .22) { w.t = 0; const L2 = S.fighters.filter(f => f.st === 'run' && !(f.edge > 3.5)).sort((x, y) => y.n - x.n), f = L2[0]; if (f && w.n > 0) { w.n--; f.edge = T.edge.sec; w.act = .3; S.fly('blade', [w.x, 1.1, w.z], [f.x, 1, f.z], { d: .35, h: 1.6 }); S.ev('crewEdge', f); } else { c.sh = Math.min(T.edge.max, c.sh + w.n); return false; } } return true; }
      case 'ammo': { // 箭送上瞭望台
        if (j.ph === 0) { if (!go([M.rack[0] - 1.1, M.rack[1] + (w.i - 1) * .7])) { w.t = 0; return true; } S.face(w, ...M.rack, dt); if (w.t > .16) { w.t = 0; if (q.blade > 0 && w.n < 3) { q.blade--; w.n++; } else if (w.n) j.ph = 1; else return false; } return true; }
        if (!go(o.tow, 1.1)) { w.t = 0; return true; } S.face(w, ...M.tower, dt); if (w.t > .25) { w.t = 0; if (w.n > 0) { w.n--; w.act = .3; c.am = Math.min(T.ammo.max, c.am + T.ammo.per); S.fly('blade', [w.x, 1.1, w.z], [M.tower[0], 2.8, M.tower[1]], { d: .4, h: 1.4 }); } else return false; } return true; }
      case 'goods': { // 幫忙補貨
        if (j.ph === 0) { if (!go([M.storeIn[0] + .9, M.storeIn[1] + .9], 1.3)) { w.t = 0; return true; } S.face(w, ...M.store, dt); if (w.t > .08) { w.t = 0; if (++w.n >= 8) j.ph = 1; } return true; }
        const d = SHOPS[j.i], z = d.z === undefined ? M.shopZ : d.z, x = d.x - 1.1; if (!go([x, z - 1.3], 1.4)) { w.t = 0; return true; } S.face(w, x, z, dt); if (w.t > .08) { w.t = 0; if (w.n > 0) { w.n--; const h = S.s.shop[j.i]; h.st = Math.min(60, h.st + 1); S.fly('crate', [w.x, 1, w.z], [d.x - .5, 1.1, z], { d: .22 }); } else return false; } return true; }
      case 'ice': { // 礦工敲冰磚，搬到前線
        if (j.ph === 0) { const a = -.15 + w.i * .36, p = [M.vein[0] + Math.cos(a) * 2.35, M.vein[1] - Math.sin(a) * 2.35]; if (!go(p)) { w.t = 0; return true; } S.face(w, ...M.vein, dt); j.on = 1; if (w.t > .7) { w.t = 0; w.act = .3; S.ev('mine', w); if (++w.n >= 4) j.ph = 1; } return true; }
        if (!go([o.pile[0] + Math.sin(w.i * 1.25 - 1.2) * 1.15, o.pile[1] + Math.cos(w.i * 1.25 - 1.2) * 1.05], 1.05)) { w.t = 0; return true; } S.face(w, ...o.pile, dt); if (w.t > .16) { w.t = 0; if (w.n > 0) { w.n--; g.ice++; } else return false; } return true; }
      case 'wall': { // 搬肉工拿冰磚堆冰牆，幫隊員擋
        if (j.ph === 0) { if (!go([o.pile[0] + Math.sin(w.i * 1.1 + 2) * .95, o.pile[1] + Math.cos(w.i * 1.1 + 2) * .85])) { w.t = 0; return true; } S.face(w, ...o.pile, dt); if (w.t > .2) { w.t = 0; if (g.ice > 0 && w.n < 3) { g.ice--; w.n++; } else if (w.n) j.ph = 1; else return false; } return true; }
        const p = wallAt(S, g.walls[j.i]), a = Math.atan2(p[0] - M.beast[0], p[1] - M.beast[1]); if (!go([p[0] + Math.sin(a) * .85, p[1] + Math.cos(a) * .85], 1.1)) { w.t = 0; return true; } S.face(w, p[0], p[1], dt); if (w.t > .8) { w.t = 0; const q2 = g.walls[j.i]; if (w.n > 0 && q2.h < T.wall.max) { w.n--; q2.h++; q2.up = S.time; w.act = .3; S.ev('crewWall', { x: p[0], z: p[1] }); } else { g.ice = Math.min(T.ice + 4, g.ice + w.n); return false; } } return true; }
      case 'brick': { // 冰磚給投石機
        if (j.ph === 0) { if (!go([o.pile[0] + Math.sin(w.i * 1.1 + 2) * .95, o.pile[1] + Math.cos(w.i * 1.1 + 2) * .85])) { w.t = 0; return true; } S.face(w, ...o.pile, dt); if (w.t > .2) { w.t = 0; if (g.ice > 0 && w.n < 3) { g.ice--; w.n++; } else if (w.n) j.ph = 1; else return false; } return true; }
        if (!go([M.cata[0] + (M.cata[0] < M.beast[0] ? 1.5 : -1.5), M.cata[1] + .5])) { w.t = 0; return true; } S.face(w, ...M.cata, dt); if (w.t > .3) { w.t = 0; if (w.n > 0 && g.brk < T.brick.max) { w.n--; g.brk++; w.act = .3; } else return false; } return true; }
      case 'soup': { // 端熱湯給受傷的隊員
        if (j.ph === 0) { if (!go(o.pot, 1.1)) { w.t = 0; return true; } S.face(w, ...M.fire, dt); if (w.t > .35) { w.t = 0; if (++w.n >= 3) j.ph = 1; } return true; }
        const a = (w.i % 2 ? -.5 : .5), r = 3 * S.b.size + 5.4; if (!j.hot && !go([M.beast[0] + Math.sin(a) * r, M.beast[1] + Math.cos(a) * r], 1.15) && !(inF(w) && D(w.x, w.z, ...M.beast) < r + 1.5)) { w.t = 0; return true; } j.hot = 1; S.face(w, ...M.beast, dt);
        if (w.t > .3) { w.t = 0; const f = S.fighters.filter(v => v.st === 'run' && v.hp < v.max * .85).sort((x, y) => x.hp / x.max - y.hp / y.max)[0]; if (f && w.n > 0) { w.n--; w.act = .3; f.hp = Math.min(f.max, f.hp + f.max * T.soup.heal); g.pj.push({ k: 'bowl', a: [w.x, 1.1, w.z], b: [f.x, 1.2, f.z], t: 0, d: .4, h: 1.4, dmg: 0 }); S.ev('crewSoup', f); } else return false; } return true; }
      case 'rest': { // 真的沒事才休息：烤火、打盹、打牌、吃點心
        const p = o[j.a][j.s]; if (!j.on) { if (!go(p, .8)) return true; j.on = 1; } w.spd = 0; const h = j.a === 'fire' ? M.fire : o.brz; S.face(w, ...h, dt); j.t += dt; j.c += dt; if (j.t > 16 + w.i * 3) { j.t = 0; j.m = (j.m + 1) % 4; }
        if (j.c < 1) return true; j.c = 0; if (base[w.role](S) && (w.role !== 'miner' || q.ore < 30) && (w.role !== 'stoker' || q.fuel < 14) && (w.role !== 'hauler' || meat(S) > 2)) return false; const n = pick(S, w); if (n && n.k !== 'rest') { w.job = n; w.n = 0; w.t = 0; } return true; }
    } return false;
  };
  /* 瞭望台上第 i 位弩手站哪（塔會跟著入口換位置、轉方向） */
  const archer = i => { const M = MAP.tower, r = MAP.towerRy || 0, u = (i % 4) * .48 - .72, v = (i >> 2) * .6 - .3; return [M[0] + u * Math.cos(r) + v * Math.sin(r), M[1] - u * Math.sin(r) + v * Math.cos(r)]; };
  /* 趴著滑：回傳這一格的速度。o.sl 是趴下去的程度 0~1 */
  const slide = (S, o, x, z, v, dt) => { const d = D(o.x, o.z, x, z), on = o.sl > .5 ? d > 3.2 : d > T.slide.far && (!L() || !Lay.inF(o)); o.sl = Math.max(0, Math.min(1, (o.sl || 0) + (on ? 1 : -1) * dt * 4)); return v + (T.slide.v - v) * o.sl; };
  /* 滿級以外，現在加了也幫不上忙的升級：說清楚，管家也先不買 */
  const NEED = { nsmith: 'smith', ncour: 'courier', nmine: 'miner', nhaul: 'hauler' };
  const idleUp = (S, id) => { const c = S.cw; if (!c || !S.s.crew || S.time < 45) return ''; const r = NEED[id]; if (r) { const b = c.busy[r]; return b !== undefined && b < .6 ? '人手夠了，先不用加' : ''; } if (id === 'smelt') { const q = S.s.stock; return q.blade >= E.blade && q.ain >= E.ain && q.fin > 30 ? '鐵錠和刀都夠用，先不用升' : ''; } return ''; };
  return { T, KINDS, wallAt, L, inF, D, wrap, place, of, st0, full, jobs, pick, run, base, idleUp, slide, archer, free, jobs, gap, hurtN, dull, meatN: meat, zone: null };
})();

/* ================= 規則 ================= */
{
  const { T, KINDS, L, inF, wrap, place, of, full } = CR, P = Sim.prototype, mx = (S, k) => S.mix ? S.mix(k) : 1; // 主線的「誰出多少力」
  { const u = UPS.find(q => q.id === 'acnt'); if (u) { u.eff = '增加隊伍人數'; u.desc = '三個合成一個更強的，場上最多八個左右'; } }
  Object.defineProperty(P, 'crew', { configurable: true, get() { let n = 0; for (const f of this.fighters) n += f.n || 1; return n; } });
  wrap(P, 'load', function (o, s) { this.cw = null; this._crK = null; o.call(this, s); this.s.crew = { ...CR.st0(), ...(this.s.crew || {}) }; while (this.squeeze(true)); this.reslot(); for (const f of this.fighters) { const q = this.slotPos(f); f.x = q[0]; f.z = q[1] + 1; } });

  /* ---- 工人 ---- */
  wrap(P, 'stepWorker', function (o, w, dt) {
    if (!CR.base[w.role] || !this.s.crew) return o.call(this, w, dt);
    const c = of(this), B = c.busy, r = w.role; { const v = w.job && w.job.k === 'rest' ? 0 : 1, k = dt / 40 / Math.max(1, this.roleCount(r)); B[r] = (B[r] === undefined ? 1 : B[r]) + (v - (B[r] === undefined ? 1 : B[r])) * k; }
    if (w.job) { w.act = Math.max(0, w.act - dt); if (CR.run(this, w, dt)) return; w.job = null; w.n = 0; w.st = 0; w.t = 0; w.think = 0; return; }
    if (w.st === 0 && !w.n && !w.val.length && !w.tg) { w.think = (w.think || 0) - dt; if (w.think <= 0) { w.think = .3; const j = CR.pick(this, w); if (j) { w.job = j; w.t = 0; w.n = 0; w.ham = 0; w.hh = 0; return; } if (r === 'smith') { const q = this.s.stock; if (!(q.ain > 0 && q.blade < (full(this) ? T.enough.blade : 40)) && q.fin > 0) w.st = 1; } } }
    return o.call(this, w, dt);
  });
  /* 瞭望台改成齊射：同樣的傷害，一次看得到一整排箭 */
  wrap(P, 'stepStations', function (o, dt) {
    const p = this.s.pads, tw = p.tower; p.tower = 0; o.call(this, dt); p.tower = tw; const c = of(this), b = this.b; if (c.brk > 0) for (const q of this.shots) if (q.k === 'brick' && !q.cw) { q.cw = 1; if (c.brk > 0) { c.brk--; q.dmg *= 1 + T.brick.k; } } c.bowA += dt; c.bolt = Math.max(0, c.bolt - dt); if (!tw || b.st !== 'on') return;
    c.bowT += dt * (this.frenzy > 0 ? 1.6 : 1); if (c.bowT < 1.5) return; c.bowT = 0; c.bowA = 0; const n = this.st.bows, W = this.s.crew, hot = W && W.am > 0; if (hot) W.am--; const B = MAP.beast, M = MAP.tower, e = M[0] < B[0] ? -1 : 1;
    for (let i = 0; i < n; i++) { const a = (R() - .5) * 1.4; c.pj.push({ k: 'arrow', hot: hot || c.bolt > 0, a: [CR.archer(i)[0], 3.4, CR.archer(i)[1]], b: [B[0] + e * 1.3 + Math.sin(a) * 1.2, 1.6 + R() * 2.6, B[1] + 1.8], t: -i * .035, d: .5, h: 1.6, dmg: i === n - 1 ? n * T.bow * this.ad() * mx(this, 2) * 1.3 * this.st.bowd * (hot ? 1 + T.ammo.k : 1) * (c.bolt > 0 ? 1.3 : 1) : 0 }); }
    this.ev('shoot');
  });

  /* ---- 隊伍：場上最多八個左右，人多就三個合一個（1、3、9 人）。傷害、陣亡都照人數算 ---- */
  P.rank = f => f.n >= 9 ? 2 : f.n >= 3 ? 1 : 0;
  P.gunNeed = function () { return Math.min(this.st.agun, Math.floor(this.crew / 3)); };
  P.isGun = function (f) { return !!f.g; };
  P.maxHp = function (f) { return this.st.ahp * T.hp[f.n]; };
  P.addFighter = function (now) {
    const r = MAP.recruit || [5, -8.6], f = { slot: 0, n: 1, g: false, x: r[0], z: r[1], rot: Math.PI, hp: this.st.ahp, max: this.st.ahp, st: now ? 'run' : 'gear', t: 0, walk: R() * 9, sw: 0, cd: R() * .8, c: R(), hit: 0, spd: 0, edge: 0 }; this.fighters.push(f); let g = 0; for (const q of this.fighters) if (q.g) g += q.n; f.g = g < this.gunNeed(); this.reslot(); return f;
  };
  P.reslot = function () { for (const g of [false, true]) this.fighters.filter(f => !!f.g === g).sort((a, b) => b.n - a.n).forEach((f, i, A) => { f.slot = i; f.of = A.length; }); };
  /* 站位：左右對稱的弧，正中間留給主角；槍手在後面一排 */
  P.slotPos = function (f) {
    const s = this.b.size, k = f.slot, sd = k % 2 ? 1 : -1, j = k >> 1, B = MAP.beast; if (f.g) { const a = sd * (.36 + j * .3), r = 3 * s + 4.4; return [B[0] + Math.sin(a) * r, B[1] + Math.cos(a) * r]; }
    const m = Math.ceil((f.of || 1) / 2), a = sd * (.44 + j * Math.min(.42, m > 1 ? .98 / (m - 1) : 0)), e = .75 + this.rank(f) * .28; return [B[0] + Math.sin(a) * (2.75 * s + e), B[1] + Math.cos(a) * (3.1 * s + e)];
  };
  /* 太多人就挑三個同階的合起來；槍手人數對不上就換人過去 */
  P.squeeze = function (now) {
    const F = this.fighters.filter(f => f.st === 'run' && !f.dead), need = this.gunNeed(); let g = 0; for (const f of F) if (f.g) g += f.n; const sw = F.find(f => f.g ? g - f.n >= need : g + f.n <= need); if (sw) { sw.g = !sw.g; this.reslot(); if (!now) this.ev('crewSwap', sw); return true; }
    if (this.fighters.length <= T.slots) return false; for (const n of [1, 3]) { const Q = F.filter(f => f.n === n && (now || !L() || Lay.inF(f))); if (Q.length < 3) continue; const G = Q.filter(f => f.g), H = Q.filter(f => !f.g), A = (G.length >= 3 && G.length >= H.length ? G : H.length >= 3 ? H : [...H, ...G]).slice(0, 3), a = A[0];
      if (now) { a.n = n * 3; a.max = a.hp = this.maxHp(a); this.fighters = this.fighters.filter(f => f !== A[1] && f !== A[2]); this.reslot(); return true; } for (const f of A.slice(1)) { f.st = 'into'; f.sl = 0; f.into = a; f.t = 0; } a.wait = 2; return true; } return false;
  };
  P.stepArmy = function (dt) {
    { const c = of(this), g = MAP.gi || 0; if (c.gi !== g) { if (c.gi !== undefined) { c.ice = 0; c.fall = null; c.pj.length = 0; for (const q of c.walls) q.h = 0; } c.gi = g; } } // 換到別的入口打，前線重新擺
    const S = this.s.stock, c = of(this), b = this.b, B = MAP.beast, on = b.st === 'on', fz = this.frenzy > 0 ? 1.8 : 1, fu = full(this), W = L(), o = place(this), q0 = MAP.recruit || [5, -8.5]; c.cheer = Math.max(0, c.cheer - dt); c.soupT -= dt;
    /* 新兵：缺人就在桌邊等刀，滿員就去前線當後備，丟雪球、搖旗 */
    this.recT -= dt; if (this.recT <= 0 && this.recruits.length < 6) { this.recT = 1.1; this.addRecruit(); }
    let qi = 0; this.recruits.forEach((r, i) => { const res = r.res || fu && this.s.pads.table; if (res) r.res = 1; const p = res ? o.res[i] : [q0[0] + qi++ * .95, q0[1]]; let t = p; if (W && !Lay.inF(r) && res) t = Lay.way(r, p[0], p[1], this.s.pads); const dx = t[0] - r.x, dz = t[1] - r.z, d = Math.hypot(dx, dz); r.act = Math.max(0, (r.act || 0) - dt * 2.4); r.spd = 0; r.on = 0;
      if (d > .08) { const v = CR.slide(this, r, p[0], p[1], T.jog, dt), m = Math.min(d, v * dt); r.x += dx / d * m; r.z += dz / d * m; r.walk += m; r.spd = 3; r.rot = angLerp(r.rot, Math.atan2(dx, dz), Math.min(1, dt * 8)); } else { r.sl = 0; r.on = res ? 1 : 0; r.rot = angLerp(r.rot, res ? Math.atan2(B[0] - r.x, B[1] - r.z) : qi > 1 ? -Math.PI / 2 : 0, Math.min(1, dt * 8)); } });
    if (this.s.pads.table && S.tbl > 0 && !fu && this.recruits.length && (this.recG = (this.recG || 0) - dt) <= 0) {
      let i = this.recruits.findIndex(r => r.on); if (i < 0) i = this.recruits.findIndex(r => !r.res && Math.abs(r.x - q0[0]) < .3); if (i >= 0) { S.tbl--; this.recG = this.crew < 3 ? 0 : (b.info.boss && on ? CREW.gapB : CREW.gap) / (this.frenzy > 0 ? 1.6 : 1); /* 補人要時間：打獸王時更慢，敲鑼會快一點 */ const f0 = this.recruits.splice(i, 1)[0], f = this.addFighter(); f.x = f0.x; f.z = f0.z; f.c = f0.c; f.rot = f0.rot; if (CR.D(f.x, f.z, ...MAP.table) < 7) this.fly('blade', [MAP.table[0], 1.1, MAP.table[1]], [f.x, .9, f.z], { d: .25 }); this.ev('recruit', f); } }
    if (on) { c.vt -= dt; if (c.vt <= 0) { c.vt = T.ball.gap; const V = this.recruits.filter(r => r.on); if (V.length && c.cheer <= 0) { const u = this.ad() * mx(this, 1) * this.st.arate * this.st.acnt / BAL.armyT * T.ball.share * T.ball.gap / 6 * V.length; V.forEach((r, i) => { r.act = 1.25 + i * .05; c.pj.push({ k: 'snow', a: [r.x, 1.25, r.z], b: [B[0] + 1 + (R() - .5) * 2.4, 1.6 + R() * 2.4, B[1] + 1.7], t: -.34 - i * .035, d: .85, h: 3.4, dmg: i === V.length - 1 ? u : 0 }); }); this.ev('crewBall', V.length); } } }
    /* 隊員 */
    c.rg = (c.rg || 0) - dt; if (c.rg <= 0) { c.rg = .5; if (!this.fighters.some(f => f.st === 'into')) this.squeeze(); }
    let gone = false; const sp = fz * (c.cheer > 0 ? 1 + T.cheer.k : 1);
    for (const f of this.fighters) {
      f.t += dt; f.sw = Math.max(0, f.sw - dt * (f.n > 3 ? 2.2 : f.n > 1 ? 2.7 : 3.2)); f.hit = Math.max(0, f.hit - dt * 3); f.edge = Math.max(0, (f.edge || 0) - dt); f.up = Math.max(0, (f.up || 0) - dt); f.spd = 0; { const m = this.maxHp(f); if (f.max !== m) { f.hp += m - f.max; f.max = m; } }
      if (f.st === 'gear') { f.rot += dt * 9; if (f.t > .75) { f.st = 'run'; f.rot = Math.PI; } continue; }
      if (f.st === 'down') { if (f.kx) { f.x += f.kx * dt; f.z += f.kz * dt; f.kx *= 1 - 5 * dt; f.kz *= 1 - 5 * dt; } if (f.t > 1.5) { f.st = 'run'; f.t = 0; f.kx = 0; } continue; }
      if (f.st === 'into') { const a = f.into; if (a.dead || a.st !== 'run' || !this.fighters.includes(a)) { f.st = 'run'; continue; } const dx = a.x - f.x, dz = a.z - f.z, d = Math.hypot(dx, dz), m = Math.min(d, 4.5 * dt); if (d > .4 && f.t < 2.5) { f.x += dx / d * m; f.z += dz / d * m; f.walk += m; f.spd = 8; f.rot = Math.atan2(dx, dz); } else { f.dead = gone = true; a.got = (a.got || 0) + 1; if (a.got >= 2) { a.got = 0; a.n *= 3; a.max = a.hp = this.maxHp(a); a.up = .7; a.edge = Math.max(a.edge, f.edge); this.ev('crewUp', a); } } continue; }
      if (f.kx) { f.x += f.kx * dt; f.z += f.kz * dt; f.kx *= 1 - 6 * dt; f.kz *= 1 - 6 * dt; if (Math.abs(f.kx) + Math.abs(f.kz) < .4) f.kx = 0; }
      if (f.jump > 0) { f.jump -= dt; if (f.jump <= 0) { f.jump = 0; if (on) { const a = Math.atan2(f.x - B[0], f.z - B[1]); this.ev('crewSlam', { x: B[0] + Math.sin(a) * 2.6 * b.size, z: B[1] + Math.cos(a) * 3 * b.size }); this.hurt(f.dm, f.x, f.z, 1); if (b.st !== 'on') break; } } continue; }
      const q1 = on ? this.slotPos(f) : [B[0] + (f.slot % 2 ? 1 : -1) * (1.7 + (f.slot >> 1) * 1.6), B[1] + 7.8 + (f.g ? 1.5 : 0) - (f.slot >> 1) * .5], q = W && !Lay.inF(f) ? Lay.way(f, q1[0], q1[1], this.s.pads) : q1, dx = q[0] - f.x, dz = q[1] - f.z, d = Math.hypot(dx, dz);
      if (d > .18) { const v = CR.slide(this, f, q1[0], q1[1], T.jog * T.heavy[f.n] * (fz > 1 ? 1.2 : 1), dt), m = Math.min(d, v * dt); f.x += dx / d * m; f.z += dz / d * m; f.walk += m; f.spd = v; f.rot = angLerp(f.rot, Math.atan2(dx, dz), Math.min(1, dt * 10)); }
      else if (on) { f.sl = 0; f.rot = angLerp(f.rot, Math.atan2(B[0] - f.x, B[1] - f.z), Math.min(1, dt * 10)); f.cd -= dt * this.st.arate * sp; if (f.cd <= 0) { const g = f.g, k = T.cd[f.n]; f.cd += BAL.armyT * (g ? 1.3 : 1) * k * (.9 + R() * .2); f.sw = 1; const dm = this.ad() * mx(this, 1) * T.army * f.n * k * (g ? 1.45 : 1) * (f.edge > 0 ? 1 + T.edge.k : 1);
        if (g) { const a = Math.atan2(f.x - B[0], f.z - B[1]); this.ev('bang', { x: f.x, z: f.z, tx: B[0] + Math.sin(a) * 2.3 * b.size, ty: 1.6 + R() * 1.6, tz: B[1] + Math.cos(a) * 2.8 * b.size, n: f.n, crew: f }); } if (!g && f.n > 3) { f.jump = .42; f.dm = dm; continue; } this.hurt(dm, f.x, f.z, 1); if (b.st !== 'on') break; } }
      else { f.cheer = this.time; f.sl = 0; }
    }
    if (gone) { this.fighters = this.fighters.filter(f => !f.dead); this.reslot(); } this.s.fighters = this.crew;
    /* 飛在半路的箭、雪球、巨刀 */
    for (const q of c.pj) { q.t += dt / (q.t < 0 ? 1 : q.d); if (q.t >= 1) { q.dead = 1; if (q.dmg && this.b.st === 'on') this.hurt(q.dmg, q.b[0], q.b[2], 2); this.ev('crewLand', q); } } c.pj = c.pj.filter(q => !q.dead);
    const C = this.s.crew, k = KINDS[C.k % KINDS.length], fn = this.workers.reduce((n, w) => n + (w.job && w.job.k === 'forge' && w.job.on ? 1 : 0), 0); c.fn = fn;
    if (fn) { C.p += dt * (1 / T.forge[0] + (fn - 1) / T.forge[1]); if (C.p >= 1) { C.p = 0; if (k.id === 'big') C.big = 1; else if (k.id === 'arm') { for (const f of this.fighters) f.arm = 1; } else c.bolt = 60; C.k = (C.k + 1) % KINDS.length; if (C.k === 0 && C.big) C.k = 1; this.ev('crewMade', k); } }
    if (on && (c.melt += dt) > T.wall.melt / 6) { c.melt = 0; const q = c.walls[c.mi = ((c.mi || 0) + 1) % 6]; if (q.h > 0) q.h--; }
    if (C.big && on && b.info.boss && b.t > 2.5 && !c.fall && !(b.sh > 0)) { C.big = 0; c.fall = { t: 0, x: B[0] + 2.0 * b.size, z: B[1] + 2.3 * b.size, hit: 0 }; this.ev('crewBig', c.fall); }
    if (c.fall) { const q = c.fall; q.t += dt; if (!q.hit && q.t > .8) { q.hit = 1; this.ev('crewCrash', q); if (this.b.st === 'on') { const cr = this.st.crit; this.st.crit = 0; this.noD = true; this.hurt(b.max / b.info.bars * 1.02 / (1 + this.st.powl) / (this.might > 0 ? 1.5 : 1), q.x, q.z, 3); this.noD = false; this.st.crit = cr; } } if (q.t > 3.4) c.fall = null; }
  };
  /* 挨打：有鐵甲先擋一下。隊長、將軍不會一下就沒了，倒地爬起來降一階；最小的才真的被打飛 */
  P.hitFighter = function (f, h) {
    if (f.inv > this.time || f.st === 'into') return; const a = Math.atan2(f.x - MAP.beast[0], f.z - MAP.beast[1]), kn = 5 / (1 + this.rank(f) * .5); let k = 1; f.inv = this.time + .5; f.kx = Math.sin(a) * kn; f.kz = Math.cos(a) * kn; f.hit = 1; { const W = of(this).walls; let w = null, wd = 2.9; for (const q of W) if (q.h > 0) { const p = CR.wallAt(this, q), d = CR.D(f.x, f.z, p[0], p[1]); if (d < wd) { wd = d; w = q; w.p = p; } } if (w) { w.h--; k = T.wall.k; this.ev('crewBreak', { x: w.p[0], z: w.p[1] }); } } if (f.arm) { f.arm = 0; this.ev('crewArm', f); return; } f.hp -= this.fpow * k; if (f.hp > 0) return;
    const n0 = f.n, fly = m => { for (let i = 0; i < m; i++) this.gone.push({ x: f.x, y: .3, z: f.z, vx: Math.sin(a) * 5 + (R() - .5) * 4, vy: 11 + R() * 4, vz: 5 + R() * 4, t: 0, c: (f.c + i * .31) % 1 }); };
    if (n0 > 1) { f.n = n0 / 3; f.max = f.hp = this.maxHp(f); f.st = 'down'; f.t = 0; f.jump = 0; f.edge = 0; fly(2); this.reslot(); this.lost += n0 - f.n; this.ev('ko', { ...f, n: n0 - f.n }); return; }
    f.dead = true; fly(1); this.fell.push({ x: f.x, z: f.z, t: 0, r: R() * 6 }); if (this.fell.length > 14) this.fell.shift(); this.lost++; this.ev('ko', { ...f, n: 1 }); this.reslot();
  };
  /* 倒地的不再挨打 */
  P.crewWave = function (t) {
    const b = this.b, p = this.p, F = this.fighters.filter(f => f.st === 'run'), k = F.length < 3 ? 0 : Math.min(F.length - 1, Math.round(F.length * T.wave * CREW.wave[b.mad ? 2 : b.half ? 1 : 0] * (.3 + .7 * Math.min(2.4, this.s.stage / 100)) + .3)), away = L() ? !Lay.inF(p) : p.z >= MAP.gateZ - 1;
    for (let i = 0; i < k && F.length; i++) { const q = this.slotPos(F.splice(Math.floor(R() * F.length), 1)[0]); if (away || dist(q[0], q[1], p.x, p.z) > 2.6) this.hazards.push({ x: q[0], z: q[1], r: 1.35, t: 0, T: t + .1 + i * .05, ice: b.atkK !== 'stomp', crew: 1 }); }
  };
  wrap(P, 'goal', function (o) { const F = this.fighters, n = this.crew; if (n === F.length) return o.call(this); this.fighters = F.concat(Array(Math.max(0, n - F.length)).fill(F[0])); const r = o.call(this); this.fighters = F; return r; });
  wrap(P, 'tally', function (o, e, d) { o.call(this, e, d); if ((e === 'newMove' || e === 'mad') && this.recruits.some(r => r.on)) { of(this).cheer = T.cheer.sec; if (this.ev) this.ev('crewCheer'); } });
  /* 用不到的升級：不推薦，管家也先不買 */
  wrap(P, 'canUp', function (o, u) { return o.call(this, u) && !(this._bt && CR.idleUp(this, u.id)); });
  for (const k of ['best', 'stepButler']) wrap(P, k, function (o, ...a) { const b = this._bt; this._bt = 1; const r = o.apply(this, a); this._bt = b; return r; });
}

/* ================= 造型與畫面 ================= */
if (typeof View !== 'undefined') {
  const { T, KINDS, L, wrap, place, of } = CR, V = View.prototype;
  const build = (M, G) => {
    if (M.cwCapt) return; const C = hex, W = [1, 1, 1], mk = (k, f, o) => { const g = new Geo(); f(g); M[k] = G.mesh(g.face(), o); };
    const wood = C(0xb0764a), woodD = C(0x8a5636), woodL = C(0xd29a63), iron = C(0x5d6480), ironL = C(0x9aa4c6), steel = C(0xc9d3ea), gold = C(0xffc94d), goldD = C(0xe59a2a), red = C(0xe2574c), cream = C(0xfff3dc), dark = C(0x2a2740), ice = C(0xb9efff), iceD = C(0x7fd0f2), blue = C(0x3f78d8), navy = C(0x39426e);
    const helm = (g, a, rim, s = 1) => g.at(0, 1.02, 0, q => q.lathe([[0, .31 * s], [.17 * s, .285 * s], [.3 * s, .16 * s], [.35 * s, 0], [.4 * s, -.03], [.4 * s, -.085], [.33 * s, -.085]], [a, a, a, rim, rim, rim], 16));
    /* 隊長：鋼盔藍羽、金邊護肩 */
    mk('cwCapt', g => { helm(g, steel, gold); for (let i = 0; i < 7; i++) g.at(0, 1.38 - Math.abs(i - 2.2) * .035, .2 - i * .085, q => q.ball(.06, .15, .065, i % 2 ? blue : C(0x5d9af0), 7)); g.at(0, 1.05, .37, q => q.ball(.075, .075, .04, gold, 8));
      for (const s of [-1, 1]) { g.at(s * .39, .76, 0, q => q.ball(.17, .12, .19, steel, 10)); g.at(s * .4, .7, 0, q => q.torus(.15, .03, gold, 10, 5)); } g.at(0, .45, .335, q => q.box(.36, .36, .1, steel, .05)); g.at(0, .47, .39, q => q.box(.09, .26, .04, gold, .015)); g.at(0, .5, .39, q => q.box(.24, .08, .04, gold, .015)); });
    /* 將軍：金角大盔、紅纓、毛領重甲 */
    mk('cwGen', g => { helm(g, C(0x4b5480), gold, 1.06); for (const s of [-1, 1]) g.tube([[s * .3, 1.13, 0, .1], [s * .5, 1.2, .02, .085], [s * .64, 1.38, .06, .06], [s * .62, 1.6, .1, .01]], [gold, goldD, cream][1] && gold, 8); for (let i = 0; i < 8; i++) g.at(0, 1.47 - Math.abs(i - 2) * .05, .16 - i * .09, q => q.ball(.075, .2, .08, i % 2 ? red : C(0xff7d5c), 7)); g.at(0, 1.08, .4, q => q.ball(.1, .1, .05, red, 8)); g.at(0, 1.08, .42, q => q.ball(.055, .055, .05, gold, 8));
      for (const s of [-1, 1]) { g.at(s * .43, .78, 0, q => q.ball(.24, .17, .26, C(0x4b5480), 12)); g.at(s * .44, .7, 0, q => q.torus(.21, .04, gold, 12, 5)); g.at(s * .46, .93, 0, q => q.cone(.07, .18, gold, 6)); } g.at(0, .8, 0, q => q.torus(.31, .11, cream, 14, 7)); g.at(0, .44, .32, q => q.box(.46, .46, .16, C(0x4b5480), .07)); g.at(0, .48, .41, q => q.ball(.13, .13, .05, gold, 10)); g.at(0, .48, .445, q => q.ball(.065, .065, .04, red, 8)); });
    mk('cwCape', g => { g.grid(8, 7, (u, v) => { const a = (u - .5) * 2.3, r = .36 + v * .3 + Math.sin(u * 19) * .02 * v; return [Math.sin(a) * r, .84 - v * .78, -Math.cos(a) * r - .02, Math.sin(a), .12, -Math.cos(a)]; }, (u, v) => v > .86 ? [1.05, .86, .5] : W); g.grid(8, 7, (u, v) => { const a = (.5 - u) * 2.3, r = .345 + v * .3 + Math.sin((1 - u) * 19) * .02 * v; return [Math.sin(a) * r, .84 - v * .78, -Math.cos(a) * r - .02, -Math.sin(a), -.1, Math.cos(a)]; }, [.6, .6, .65]); });
    /* 槍手三階：毛帽獵人（原本的）→ 白毛護目鏡 → 砲手 */
    mk('cwScout', g => { g.at(0, 1.16, -.01, q => q.ball(.35, .24, .35, C(0xf4f1ff), 14)); g.at(0, 1.08, 0, q => q.torus(.3, .1, C(0xd8dcf4), 16, 7)); for (const s of [-1, 1]) { g.at(s * .33, .95, 0, q => q.ball(.1, .2, .13, C(0xf4f1ff), 8)); g.at(s * .12, 1.2, .28, q => q.ball(.1, .1, .06, gold, 10)); g.at(s * .12, 1.2, .32, q => q.ball(.07, .07, .03, C(0x5cc7e8), 10)); } g.tf(x => x.move(0, .5, .02).rz(.6), q => q.torus(.4, .055, C(0x7a4b35), 16, 5)); for (let i = 0; i < 5; i++) g.at(-.2 + i * .1, .66 - i * .075, .38 - Math.abs(i - 2) * .02, q => q.cyl(.03, .03, .12, gold, 6)); });
    mk('cwBomb', g => { helm(g, C(0x3f7d6c), gold, 1.05); g.at(0, 1.1, .38, q => q.ball(.09, .09, .05, gold, 8)); for (const s of [-1, 1]) { g.at(s * .36, 1.02, 0, q => q.cyl(.12, .12, .16, dark, 10)); g.at(s * .42, .78, 0, q => q.ball(.22, .15, .24, C(0x3f7d6c), 12)); g.at(s * .43, .7, 0, q => q.torus(.19, .035, gold, 12, 5)); } g.at(0, .8, 0, q => q.torus(.3, .1, cream, 14, 7)); g.at(0, .44, .32, q => q.box(.44, .44, .15, C(0x3f7d6c), .07)); for (const s of [-1, 0, 1]) g.at(s * .14, .42, .42, q => q.ball(.065, .065, .05, dark, 8)); });
    mk('cwGun2', g0 => g0.tf(x => x.rx(1.5708), g => { for (const s of [-1, 1]) g.at(s * .055, .5, 0, q => q.cyl(.045, .05, .85, ironL, 8)); g.at(0, .32, 0, q => q.box(.2, .4, .14, woodD, .04)); g.at(0, .05, -.06, q => q.box(.13, .42, .17, wood, .05)); g.at(0, .62, 0, q => q.box(.19, .06, .12, gold, .02)); g.at(0, 1.33, 0, q => q.box(.2, .07, .12, gold, .02)); }));
    mk('cwCan', g0 => g0.tf(x => x.rx(1.5708), g => { g.at(0, -.1, .1, q => q.lathe([[.16, 1.45], [.21, 1.42], [.21, 1.28], [.15, 1.2], [.17, .35], [.2, .2], [.17, 0], [0, -.05]], [gold, gold, iron, iron, ironL, gold, iron], 14)); g.at(0, .5, -.06, q => q.box(.1, .3, .18, wood, .03)); }));
    mk('cwAxe', g => { g.at(0, .1, 0, q => q.box(.08, 1.05, .08, woodD, .03)); g.at(0, .56, 0, q => q.box(.17, .2, .13, gold, .04)); for (const s of [-1, 1]) g.tf(x => x.move(s * .08, .56, 0).scale(s, 1, 1), q => q.slab(s > 0 ? [[0, -.1], [.22, -.27], [.33, 0], [.22, .27], [0, .1]] : [[0, .1], [.22, .27], [.33, 0], [.22, -.27], [0, -.1]], .05, W, [1.2, 1.2, 1.25])); g.at(0, .66, 0, q => q.cone(.05, .16, gold, 6)); });
    mk('cwMaul', g => { g.at(0, .15, 0, q => q.box(.1, 1.25, .1, woodD, .03)); g.at(0, .74, 0, q => q.box(.74, .4, .42, W, .1)); for (const s of [-1, 1]) { g.at(s * .37, .74, 0, q => q.box(.1, .47, .49, gold, .04)); } g.at(0, .74, 0, q => q.box(.13, .46, .48, goldD, .04)); });
    mk('cwXbow', g0 => g0.tf(x => x.rx(1.5708), g => { g.at(0, .18, 0, q => q.box(.07, .55, .08, wood, .02)); g.tube([[-.3, .28, 0, .02], [-.16, .42, 0, .035], [0, .46, 0, .04], [.16, .42, 0, .035], [.3, .28, 0, .02]], ironL, 6); }));
    mk('cwFlag', g => { g.at(0, .55, 0, q => q.cyl(.03, .035, 1.35, woodL, 7)); g.at(0, 1.92, 0, q => q.ball(.06, .06, .06, gold, 8)); }); mk('cwCloth', g => { for (const d of [1, -1]) g.grid(8, 3, (u0, v) => { const u = d > 0 ? u0 : 1 - u0; return [u * .95, 1.8 - v * .55, Math.sin(u * 6) * .06 * u, 0, 0, d]; }, W); });
    /* 工具：砂輪、磨好的刀座、冰磚、火盆、木凳、牌 */
    mk('cwStand', g => { for (const s of [-1, 1]) { g.tf(x => x.move(s * .17, .26, .14).rx(-.35), q => q.box(.07, .62, .08, wood, .02)); g.tf(x => x.move(s * .17, .26, -.14).rx(.35), q => q.box(.07, .62, .08, wood, .02)); g.at(s * .17, .1, 0, q => q.box(.06, .06, .5, woodD, .02)); } g.at(0, .13, 0, q => q.box(.3, .1, .42, C(0x7a4b35), .03)); });
    mk('cwWheel', g => { g.tf(x => x.rz(1.5708), q => { q.at(0, -.09, 0, z => z.cyl(.36, .36, .18, C(0xb9b4cc), 20)); q.at(0, -.1, 0, z => z.cyl(.1, .1, .2, goldD, 10)); }); for (let i = 0; i < 4; i++) { const a = i * 1.57; g.at(.092, Math.sin(a) * .24, Math.cos(a) * .24, q => q.box(.015, .07, .07, C(0x938eaa), .005)); } g.at(.2, 0, 0, q => q.box(.18, .06, .06, iron, .02)); g.at(.28, .1, 0, q => q.box(.05, .24, .05, iron, .02)); });
    mk('cwStump', g => { g.lathe([[0, .32], [.3, .32], [.33, .26], [.36, .03], [0, 0]], [woodL, woodD, C(0x7a4b35), C(0x7a4b35)], 14); });
    mk('cwIce', g => { g.box(.4, .28, .32, ice, .07, 1); g.at(.07, .06, .12, q => q.box(.12, .08, .1, W, .03, 1)); });
    mk('cwBraz', g => { for (let i = 0; i < 7; i++) { const a = i * .898; g.at(Math.sin(a) * .42, .08, Math.cos(a) * .42, q => q.ball(.15, .12, .14, i % 2 ? C(0x8c93bd) : C(0x7a81ac), 7)); } for (let i = 0; i < 3; i++) g.tf(x => x.ry(i * 1.05).move(0, .1, 0).rx(1.5708), q => q.at(0, -.36, 0, z => z.cyl(.07, .07, .72, woodD, 7))); });
    mk('cwStool', g => { g.lathe([[0, .24], [.22, .24], [.24, .2], [.24, .02], [0, 0]], [woodL, wood, woodD, woodD], 12); });
    mk('cwCards', g => { for (let i = 0; i < 4; i++) g.tf(x => x.rz((1.5 - i) * .32).move(0, .2, i * .012), q => { q.box(.15, .24, .012, W, .004, 1); q.at(0, .02, -.01, z => z.box(.09, .09, .01, i % 2 ? red : navy, .003, 1)); }); }, { cast: false });
    mk('cwBundle', g => { for (let i = 0; i < 5; i++) g.at((i - 2) * .07, .02 + (i % 2) * .06, 0, q => { q.box(.035, .035, .62, wood, .01, 1); q.at(0, 0, .34, z => z.tf(x => x.rx(1.5708), v => v.cone(.055, .14, iceD, 5))); }); g.at(0, .05, 0, q => q.box(.42, .13, .08, red, .03)); }, { cast: false });
  };
  const HATS = { smith: 'hatSmith', courier: 'hatCour', miner: 'hatMine', stoker: 'hatStok', hauler: 'hatHaul' };
  const SH = [.62, .96, 1.32];

  /* 隊員：一人小兵、三人隊長、九人將軍；槍手也分三階 */
  V.crewMan = function (f, t) {
    const S = this.sim, G = this.g, M = this.M, X = this.x, r = S.rank(f), dead = S.b.st === 'dead' && !f.spd, up = f.up > 0 ? f.up / .7 : 0, s = [1, 1.2, 1.46][r] * (1 + up * .22), hot = f.edge > 0, sw = f.sw, tint = PG[Math.floor(f.c * 6)], jk = f.jump > 0 ? f.jump / .42 : 0, y = (dead ? Math.abs(Math.sin(t * 8 + f.slot)) * .35 : 0) + (jk ? Math.sin(jk * Math.PI) * 1.5 : 0) + up * .5;
    const down = f.st === 'down', shd = S.lv('ahp') > 0, W = hot ? [.78, 1.12, 1.32] : [.86, .9, .98], base = { s, tint, walk: f.walk / [1, 1.2, 1.5][r], mv: f.spd ? 1 : 0, ph: f.slot, flash: f.hit > .6 ? 1.6 : up > .5 ? .8 : 0, hg: hot ? .32 : 0, ht: W }; let o;
    if (f.g) { const pose = { ar: [-1.45 - sw * .3, -.2], al: [-1.3, -.5], lean: sw * -.16 }; o = r === 0 ? { hat: 'hatHunt', held: 'gun', hs: 1, scarf: [.2, .78, .72], ...pose } : r === 1 ? { hat: 'cwScout', held: 'cwGun2', hs: 1.05, scarf: [.35, .62, 1], ...pose } : { hat: 'cwBomb', held: 'cwCan', hs: 1.05, ...pose }; o.ht = hot ? [.85, 1.1, 1.25] : [1, 1, 1]; }
    else if (r === 0) o = { hat: 'hatHelm', scarf: [.2, .78, .72], held: 'cl', hs: 1.25, bc: hot ? W : this.bc, ar: this.swingArm(sw), al: shd ? [-1.0, .1] : null, shield: shd, lean: sw * .25 };
    else if (r === 1) o = { hat: 'cwCapt', scarf: [.3, .55, 1], held: 'cwAxe', hs: 1.3, ar: [sw > 0 ? lerp(-3, -.3, sw * sw) : -2.2, .1], al: shd ? [-1.0, .1] : [-1.2, -.2], shield: shd, lean: sw * .3 };
    else o = { hat: 'cwGen', held: 'cwMaul', hs: 1.15, ar: jk ? [-3 + (1 - jk) * 2.4, -.1] : [sw > 0 ? lerp(-2.6, -.5, sw) : -2.3, .05], al: jk ? [-2.6 + (1 - jk) * 2, -.3] : [-.5, .35], lean: jk ? (.5 - jk) * .5 : sw * .3 };
    if (f.sl > .02 && !down) { base.mv = 0; o = { hat: o.hat, scarf: o.scarf, held: o.held, hs: o.hs, ht: o.ht, bc: o.bc, tum: 1.32 * f.sl, ar: [-.4, .55], al: [-.4, -.55] }; this.belly(f, s, t); } if (down) { o = { hat: o.hat, scarf: o.scarf, tum: -1.35 }; base.mv = 0; } this.peng(f.x, down ? -.18 : y - (f.sl || 0) * .2 * s, f.z, f.rot, { ...base, ...o });
    if (r && f.spd && !down && !(f.sl > .3)) { const k = Math.floor(f.walk / [1, 1.2, 1.5][r] * 5.2 / 3.1416); if (k !== f.stp) { f.stp = k; if (this.frK > .5 || R() < .5) for (let i = 0; i < r + 1; i++) this.part({ x: f.x + (R() - .5) * .5 * s, y: .1, z: f.z + .1, vx: (R() - .5) * 1.4, vy: .5 + R() * .5, k: 10, s: .28 * s, c: [.96, .98, 1], a: .7, life: .4, grow: 1.2 }); } } // 每一步踩出一小團雪
    if (r === 2 && !down && !(f.sl > .5)) { const c = f.g ? [.42, 1, .82] : [1.35, .38, .34], w = Math.sin(t * 3 + f.slot) * .05 + (f.spd ? .22 : .04); X.reset().move(f.x, y, f.z).ry(f.rot).scale(s).move(0, .8, -.2).rx(w).move(0, -.8, .2); G.draw(M.cwCape, X, ...c); }
    if (f.st === 'gear') G.dec(f.x, .04, f.z, 2.2, 2.2, 4, .16, 1, .85, .4, 1 - f.t, 0, .4); if (r && !down) G.dec(f.x, .035, f.z, 1.5 * s, 1.5 * s, 4, .1, ...(r > 1 ? [1, .8, .3] : [.55, .8, 1]), .55, 0, .3); if (f.arm) G.dec(f.x, .75 * s, f.z + .1, 1.75 * s, 1.75 * s, 4, .07, 1, .86, .45, .5 + .2 * Math.sin(t * 4 + f.slot), 0, .4);
    if (S.frenzy > 0) G.dec(f.x, .05, f.z, 1.9 * s, 1.9 * s, 0, 0, 1, .55, .2, .55, 0, .7); if (hot && R() < .05 * this.frK) this.part({ x: f.x + (R() - .5) * .8, y: (1 + R() * .7) * s, z: f.z + .3, vy: .7, k: 14, s: .16, c: [.75, .95, 1], life: .4, add: .5, rot: R() * 6 }); if (down && R() < .12 * this.frK) this.part({ x: f.x + Math.sin(t * 6) * .4, y: .9, z: f.z + Math.cos(t * 6) * .3, k: 14, s: .2, c: [1, .88, .4], life: .5, add: .3, rot: R() * 6 });
    if (f.hp < f.max && !down) { const wv = [.76, .76, .99, .99], k = f.hp / f.max, hy = 1.95 * s, bw = .84 + r * .22; G.dec(f.x, hy, f.z, bw, .16, 11, 0, .15, .13, .28, .85, 0, ...wv); G.dec(f.x - (bw - .06) / 2 * (1 - k), hy, f.z + .01, (bw - .06) * k, .1, 11, 0, k < .35 ? 1 : .35, k < .35 ? .4 : .9, .45, 1, 0, ...wv); }
  };
  /* 肚子滑雪：後面拉出兩道雪花 */
  V.belly = function (q, s, t) { if (q.sl > .6 && R() < .55 * this.frK) for (const e of [-1, 1]) this.part({ x: q.x - Math.sin(q.rot) * .5 * s + Math.cos(q.rot) * .3 * e * s, y: .12, z: q.z - Math.cos(q.rot) * .5 * s - Math.sin(q.rot) * .3 * e * s, vx: -Math.sin(q.rot) * 1.5 + Math.cos(q.rot) * e, vy: .9 + R(), vz: -Math.cos(q.rot) * 1.5 - Math.sin(q.rot) * e, k: 10, s: .34 * s, c: [.96, .98, 1], a: .8, life: .45, grow: 1.6, g: 4 }); };
  /* 後備：捏雪球、一起丟；獸王發狂時搖旗 */
  V.crewRes = function (q, i, t) {
    const S = this.sim, G = this.g, M = this.M, X = this.x, c = of(S), on = q.on && S.b.st === 'on', ch = c.cheer > 0 && q.on, a = q.act || 0, thr = a > 0 && a < 1, gather = on && !ch && !(a > 0) && c.vt < 1.5, k = thr ? 1 - a : 0, o = { tint: PG[Math.floor(q.c * 6)], hat: 'hatBean', hc: BEAN[Math.floor(q.c * 37) % 6], walk: q.walk, mv: q.spd ? 1 : 0, ph: i * 1.7 };
    if (ch) { const w = Math.sin(t * 7 + i * .5); Object.assign(o, { held: null, ar: [-2.6, .2 + w * .35], al: [-2.4, .3 + Math.abs(w) * .3] }); } else if (thr) Object.assign(o, { ar: [lerp(-3.1, -.5, Math.min(1, k * 1.8)), .1], al: [-1.2, .1], lean: .25 * Math.sin(k * 3.14) }); else if (gather) { const z = Math.sin(t * 9 + i); Object.assign(o, { ar: [-.9 + z * .15, -.25], al: [-.9 - z * .15, -.25], lean: .32, sq: -.1 }); } else if (on) Object.assign(o, { ar: [-2.7, .1], al: [-.5, .2] }); else if (q.on && S.b.st === 'dead') Object.assign(o, { ar: [-2.7, .3], al: [-2.7, .3] });
    const y = ch || q.on && S.b.st === 'dead' ? Math.abs(Math.sin(t * 7 + i)) * .22 : 0; if (q.sl > .02) { o.tum = 1.32 * q.sl; o.mv = 0; o.ar = [-.4, .55]; o.al = [-.4, -.55]; this.belly(q, 1, t); } this.peng(q.x, y - (q.sl || 0) * .2, q.z, q.rot, o);
    if (ch) { const w = Math.sin(t * 7 + i * .5) * .4; X.reset().move(q.x + Math.cos(q.rot) * .42, y + .55, q.z - Math.sin(q.rot) * .42).rz(w).scale(.95); G.draw(M.cwFlag, X); G.draw(M.cwCloth, X, ...BEAN[i % 6], .15); } else if (on && !thr) { const r = gather ? .2 + .8 * clamp(1.5 - c.vt, 0, 1) : 1, up = gather ? [.42, .5] : [.1, 1.45]; X.reset().move(q.x + Math.sin(q.rot) * up[0] + (gather ? 0 : Math.cos(q.rot) * .36), up[1], q.z + Math.cos(q.rot) * up[0]).scale(r * .95); G.draw(M.snowb, X); }
    if (q.on) for (let j = 0; j < 3; j++) { X.reset().move(q.x - .48 + (j % 2) * .2, .1 + (j > 1 ? .2 : 0), q.z + .3 - (j > 1 ? 0 : j * .05)).scale(.62); G.draw(M.snowb, X); }
  };
  /* 正在做新工作的工人 */
  V.crewJob = function (w, t) {
    const S = this.sim, G = this.g, M = this.M, X = this.x, j = w.job, sn = Math.sin(w.rot), cs = Math.cos(w.rot), sw = w.act > 0 ? w.act / .3 : 0, o = { s: .92, tint: PG[(w.i + w.role.length) % 6], hat: HATS[w.role], walk: w.walk, mv: w.spd ? 1 : 0, ph: w.i * 2 + w.role.length }, still = !w.spd; let y = 0;
    if (j.k === 'hone' && j.on && still) { const z = Math.sin(t * 13) * .05; Object.assign(o, { ar: [-1.15 + z, -.3], al: [-1.15 - z, -.3], lean: .18 }); } else if ((j.k === 'forge' && still) || (j.k === 'ice' && j.ph === 0 && still && j.on)) Object.assign(o, { held: j.k === 'ice' ? 'pick' : 'hammer', hs: 1.25, ar: this.swingArm(sw), al: [-.8, .1] });
    else if (j.k === 'rest' && j.on) { y = .13; const L2 = j.m; if (L2 === 0) { const z = Math.sin(t * 5 + w.i) * .1; Object.assign(o, { ar: [-1.35 + z, -.25], al: [-1.35 - z, -.25] }); } else if (L2 === 1) Object.assign(o, { lean: .3 + Math.sin(t * 1.4 + w.i) * .07, ar: [-.2, .1], al: [-.2, .1] }); else if (L2 === 2) Object.assign(o, { ar: [-1.25, -.35], al: [-1.25 + (Math.sin(t * 2 + w.i * 2) > .9 ? -.5 : 0), -.35] }); else { const z = Math.max(0, Math.sin(t * 2.2 + w.i)); Object.assign(o, { ar: [-1.0 - z * .9, -.35], al: [-1.0, -.3] }); }
      X.reset().move(w.x, 0, w.z); G.draw(M.cwStool, X); const f = .42; if (L2 === 2) { X.reset().move(w.x + sn * f, .62, w.z + cs * f).ry(w.rot + Math.PI).rx(-.35); G.draw(M.cwCards, X); } else if (L2 === 3) { X.reset().move(w.x + sn * f, .6, w.z + cs * f); G.draw(M.bowl, X); if (R() < .03 * this.frK) this.part({ x: w.x + sn * f, y: .85, z: w.z + cs * f, vy: .6, k: 10, s: .2, c: [1, .98, .95], a: .5, life: .8, grow: .4 }); } }
    else if (w.act > 0 && still) Object.assign(o, { ar: [lerp(-2.6, -.6, 1 - sw), .1], al: [-1.0, -.1] }); else if (w.n > 0) Object.assign(o, { ar: [-1.25, -.15], al: [-1.25, -.15] });
    this.peng(w.x, y, w.z, w.rot, o); const n = w.n; if (!n || j.k === 'rest' || j.k === 'forge' || j.k === 'hone' || j.k === 'ice' && j.ph === 0) return; const x = w.x + sn * .5, z = w.z + cs * .5;
    if (j.k === 'edge') { const bc = this.bc; this.bc = [.8, 1.15, 1.35]; this.held('blade', n, x, .62, z, w.rot, .16); this.bc = bc; } else if (j.k === 'goods') this.held('crate', Math.min(5, n), x, .62, z, w.rot, .25); else for (let i = 0; i < n; i++) { X.reset().move(x, (j.k === 'soup' ? .6 : .74) + i * (j.k === 'soup' ? .19 : j.k === 'ammo' ? .17 : .28), z).ry(w.rot + (i % 2) * .15); G.draw(j.k === 'soup' ? M.bowl : j.k === 'ammo' ? M.cwBundle : M.cwIce, X); }
  };
  /* 東西：砂輪、鐵砧上的特製品、冰磚堆、冰牆、火盆、瞭望台弩手、飛箭雪球、巨刀 */
  V.crewSet = function (t) {
    const S = this.sim, s = S.s, G = this.g, M = this.M, X = this.x, P = s.pads, c = of(S), C = s.crew, o = place(S), vis = (x, z, m = 2) => Math.abs(x - this.cam.x) < this.hw * 1.35 + m && z > this.cam.z - 26 - m && z < this.cam.z + 11 + m;
    if (P.smith && vis(...o.grind)) { const [x, z] = o.grind, on = S.workers.some(w => w.job && w.job.k === 'hone' && w.job.on && !w.spd); X.reset().move(x, 0, z).scale(1.1); G.draw(M.cwStand, X); this.whl = (this.whl || 0) + (on ? .32 : .0) * this.frK; X.reset().move(x, .58, z).ry(1.5708).rx(this.whl).scale(1.05); G.draw(M.cwWheel, X);
      X.reset().move(x + .1, 0, z - .82).scale(.95); G.draw(M.cwStump, X); const bc = this.bc; this.bc = [.8, 1.15, 1.35]; for (let i = 0; i < Math.min(C.sh, 7); i++) { const a = i * 2.4, r = i ? .17 : 0; X.reset().move(x + .1 + Math.sin(a) * r, .62, z - .82 + Math.cos(a) * r * .8).ry(a).rz(Math.sin(a) * .22).rx(3.14).scale(.85); G.draw(M.clB, X, ...this.bc, .28); G.draw(M.clH, X); } this.bc = bc; if (on) for (const w of S.workers) if (w.job && w.job.k === 'hone' && w.job.on && !w.spd) { X.reset().move((w.x * .42 + x * .58), .82, z + .02).ry(1.57).rx(1.2).move(0, -.3, 0); G.draw(M.clB, X, .85, 1.1, 1.3, .25); G.draw(M.clH, X); } }
    if (P.anvil && P.smith && (C.p > .01) && vis(...MAP.anvil)) { const k = KINDS[C.k % 3].id, g = .5 + C.p * .75, h = c.fn ? .75 + .2 * Math.sin(t * 6) : .35, col = [1.25, .62 + C.p * .25, .3 + C.p * .4]; X.reset().move(MAP.anvil[0], 1.18, MAP.anvil[1]).ry(-.35); if (k === 'big') { X.rx(1.5708).rz(1.57).scale(1.1 + g * 1.5).move(0, -.32, 0); G.draw(M.clB, X, ...col, h); G.draw(M.clH, X); } else if (k === 'arm') { X.move(0, .06, 0).rx(-1.5708).scale(1 + g); G.draw(M.shield, X, 1.2, .9, .6, h); } else { X.ry(1.57).scale(.8 + g * .7); G.draw(M.cwBundle, X, 1.2, .9, .7, h); } }
    if (C.big && vis(...o.pile)) { X.reset().move(o.pile[0] - 1.7, 2.0, o.pile[1] - .1).rz(.18).rx(3.14).scale(2.7); G.draw(M.clB, X, .9, 1.1, 1.25, .2 + .12 * Math.sin(t * 3)); G.draw(M.clH, X); }
    for (let i = 0; i < Math.min(c.ice, 14); i++) { const l = i < 6 ? 0 : i < 11 ? 1 : 2, k = i - [0, 6, 11][l]; X.reset().move(o.pile[0] - .48 + (k % 3) * .44 + l * .1, .16 + l * .29, o.pile[1] - .18 + Math.floor(k / 3) * .36).ry((i * 1.7) % .3); G.draw(M.cwIce, X); }
    c.walls.forEach((q, n) => { if (!q.h) return; const p = CR.wallAt(S, q), a = Math.atan2(p[0] - MAP.beast[0], p[1] - MAP.beast[1]); if (!vis(p[0], p[1])) return; for (let l = 0; l < q.h; l++) for (let i = 0; i < 4 - (l % 2); i++) { const pop = l === q.h - 1 && q.up ? 1 + Math.max(0, .25 - (S.time - q.up)) * 1.2 : 1; X.reset().move(p[0], .12 + l * .22, p[1]).ry(a).move((i - 1.5 + (l % 2) * .5) * .42, 0, 0).ry(((n * 7 + l * 3 + i) % 5 - 2) * .05).scale(pop, .8 * pop, pop); G.draw(M.cwIce, X); } });
    for (let i = 0; i < c.brk && P.cata; i++) { X.reset().move(MAP.cata[0] + (MAP.cata[0] < MAP.beast[0] ? 1.15 : -1.15), .16 + (i >> 1) * .29, MAP.cata[1] + .75 + (i % 2) * .4); G.draw(M.cwIce, X); }
    if (P.hauler && S.workers.some(w => w.job && w.job.k === 'rest' && w.job.a === 'front') && vis(...o.brz)) { X.reset().move(o.brz[0], 0, o.brz[1]); G.draw(M.cwBraz, X); for (let i = 0; i < 3; i++) { const a = i * 2.1 + t; X.reset().move(o.brz[0] + Math.sin(a) * .1, .12, o.brz[1] + Math.cos(a) * .1).ry(t * 2 + i).scale(.62 + .1 * Math.sin(t * 11 + i), .6 + .2 * Math.sin(t * 13 + i * 2), .62); G.draw(M.flame, X, 1, 1, 1, 1); } G.dec(o.brz[0], .04, o.brz[1], 3.4, 3.4, 0, 0, 1, .6, .25, .35, 0, .7); }
    if (P.tower) { const n = this.crewBows; for (let i = 0; i < n; i++) { const k = Math.max(0, 1 - Math.abs(c.bowA - i * .035 - .08) * 5), rl = clamp((c.bowA - .3) * 1.4, 0, 1); this.peng(CR.archer(i)[0], 2.45, CR.archer(i)[1], Math.atan2(MAP.beast[0] - MAP.tower[0], MAP.beast[1] - MAP.tower[1]), { s: .82, tint: PG[3], hat: 'hatBean', hc: c.bolt > 0 ? [.5, .95, 1] : BEAN[4], ph: i, held: 'cwXbow', hs: 1.5, hg: s.crew.am > 0 || c.bolt > 0 ? .3 : 0, ht: s.crew.am > 0 || c.bolt > 0 ? [.8, 1.1, 1.3] : null, ar: [-1.5 - k * .5, -.1], al: [rl < 1 && c.bowA > .3 ? -1.1 - Math.sin(rl * 9) * .3 : -1.45, -.35], lean: -k * .25 }); } }
    for (const q of c.pj) { if (q.t < 0) continue; const k = q.t, x = lerp(q.a[0], q.b[0], k), z = lerp(q.a[2], q.b[2], k), y = lerp(q.a[1], q.b[1], k) + Math.sin(k * Math.PI) * q.h; if (q.k === 'bowl') { X.reset().move(x, y, z); G.draw(M.bowl, X); continue; } if (q.k === 'snow') { X.reset().move(x, y, z).rx(k * 12).scale(1.05); G.draw(M.snowb, X); G.dec(x, y, z, .8, .8, 0, 0, .8, .93, 1, .35, 0, .5); continue; } const k2 = k + .02, dy = lerp(q.a[1], q.b[1], k2) + Math.sin(k2 * Math.PI) * q.h - y, dx = (q.b[0] - q.a[0]) * .02, dz = (q.b[2] - q.a[2]) * .02, col = q.hot ? [.5, .92, 1] : [1, .86, .55]; X.reset().move(x, y, z).ry(Math.atan2(dx, dz)).rx(-Math.atan2(dy, Math.hypot(dx, dz))).scale(1.3); G.draw(M.arrow, X, 1, 1, 1, q.hot ? .5 : 0); for (let i = 1; i < 4; i++) G.dec(x - dx * i * 2.2, y - dy * i * 2.2, z - dz * i * 2.2, .5 - i * .08, .5 - i * .08, 0, 0, ...col, .55 - i * .12, 0, .7); }
    if (c.fall) { const q = c.fall, k = clamp(q.t / .8, 0, 1), out = q.t > 2.8 ? (q.t - 2.8) / .6 : 0, y = lerp(20, 3.0, k * k) - out * 5; X.reset().move(q.x, y, q.z).rz(-.3).rx(3.14 - .22).ry((1 - k) * 5).scale(5.4); G.draw(M.clB, X, .9, 1.1, 1.3, .3 + (k < 1 ? .3 : 0)); G.draw(M.clH, X); if (k < 1) G.dec(q.x, .06, q.z, 5 * k, 5 * k, 1, k, .4, .8, 1, .8); }
  };
  /* 接上畫面：原本的隊員、新兵、弩手、有新工作的工人先藏起來，由這裡畫 */
  wrap(V, 'render', function (o, w, h) {
    const S = this.sim; build(this.M, this.g); this.frK = clamp((this.t - (this.crT || 0)) * 60, 0, 4); this.crT = this.t; const F = S.fighters, Q = S.recruits, W = S.workers, n = S.st.bows; this.crewIn = [F, Q, W.filter(q => q.job)]; this.crewBows = n; S.fighters = []; S.recruits = []; S.workers = W.filter(q => !q.job); S.st.bows = 0; const back = () => { S.fighters = F; S.recruits = Q; S.workers = W; S.st.bows = n; }; this.crewBack = back; try { o.call(this, w, h); } finally { back(); }
  });
  wrap(V, 'drawPets', function (o, s, t, ...a) {
    const q = this.crewIn; if (q) { this.crewIn = null; const S = this.sim, sv = [S.fighters, S.recruits, S.workers, S.st.bows]; this.crewBack(); const vis = (x, z) => Math.abs(x - this.cam.x) < this.hw * 1.35 + 3 && z > this.cam.z - 29 && z < this.cam.z + 14; PERF.half('crew', this, () => { for (const f of q[0]) if (vis(f.x, f.z)) this.crewMan(f, t); q[1].forEach((r, i) => { if (vis(r.x, r.z)) this.crewRes(r, i, t); }); for (const w of q[2]) if (vis(w.x, w.z)) this.crewJob(w, t); this.crewSet(t); }); [S.fighters, S.recruits, S.workers, S.st.bows] = sv; }
    return o.call(this, s, t, ...a);
  });
  wrap(V, 'on', function (o, e, d) {
    const star = (x, y, z, n, c, v = 3) => this.burst(x, y, z, n, i => { const b = i / n * 6.28 + R(); return { vx: Math.cos(b) * v, vy: 1.5 + R() * 3, vz: Math.sin(b) * v, k: 14, s: .2, c, add: .35, life: .55, g: 6, rot: R() * 6, sp: 7 }; });
    switch (e) {
      case 'crewSpark': if (R() < .8) this.burst(d.x - (d.s ? -.3 : .3), .9, d.z, 3, () => ({ vx: (d.s ? 1 : -1) * (.5 + R() * 2), vy: 1.5 + R() * 2.5, vz: .5 + R() * 2, k: 14, s: .1 + R() * .08, c: [1, .8, .35], life: .35, g: 9, add: .6, rot: R() * 6 })); return;
      case 'crewHit': this.burst(d.x, 1.3, d.z, 5, () => ({ vx: (R() - .5) * 4, vy: 2 + R() * 3, vz: R() * 3, k: 14, s: .12 + R() * .1, c: [1, .72, .3], life: .4, g: 10, add: .6, rot: R() * 6 })); return;
      case 'crewUp': { const r = this.sim.rank(d); star(d.x, 1, d.z, 20, r > 1 ? [1, .82, .35] : [.6, .85, 1], 4); this.ringT = { x: d.x, z: d.z - .6, t: this.t, c: r > 1 ? [1, .8, .3] : [.55, .8, 1] }; this.text(d.x, 2.9, d.z, r > 1 ? '將軍！' : '隊長！', r > 1 ? '#ffd84d' : '#a5dcff', 24, 1.1); return; }
      case 'crewSwap': star(d.x, .9, d.z, 7, [1, .9, .6]); return;
      case 'crewSlam': this.cam.shake = Math.max(this.cam.shake, .1); this.burst(d.x, .2, d.z, 9, i => { const b = i / 9 * 6.28; return { vx: Math.cos(b) * 4, vy: 1.4 + R() * 1.5, vz: Math.sin(b) * 4, k: 10, s: .8, c: [.96, .97, 1], a: .8, life: .45, grow: 1.6 }; }); this.part({ x: d.x, y: 1.3, z: d.z + .4, k: 14, s: .9, grow: 7, life: .15, c: [1, .9, .55], add: .4, rot: R() * 6 }); return;
      case 'crewEdge': star(d.x, 1.1, d.z, 5, [.75, .95, 1], 1.6); return; case 'crewSoup': star(d.x, 1.4, d.z, 6, [1, .55, .55], 1.6); return; case 'crewArm': star(d.x, 1, d.z, 12, [1, .85, .4], 3); this.text(d.x, 2.4, d.z, '擋住', '#ffe08a', 18); return;
      case 'crewWall': this.burst(d.x, .4, d.z, 4, () => ({ vx: (R() - .5) * 2, vy: 1 + R(), vz: (R() - .5) * 2, k: 10, s: .35, c: [.95, .98, 1], a: .7, life: .4, grow: 1 })); return; case 'crewBreak': this.burst(d.x, .5, d.z, 9, () => ({ vx: (R() - .5) * 6, vy: 2 + R() * 3, vz: (R() - .3) * 5, k: 12, s: .14 + R() * .12, c: [.72, .94, 1], life: .5, g: 12 })); return;
      case 'crewLand': if (d.k === 'snow') this.burst(d.b[0], d.b[1], d.b[2], 5, () => ({ vx: (R() - .5) * 5, vy: 1 + R() * 3, vz: R() * 4, k: 12, s: .13 + R() * .12, c: [1, 1, 1], life: .4, g: 10 })); else if (d.hot) this.part({ x: d.b[0], y: d.b[1], z: d.b[2] + .3, k: 14, s: .4, grow: 5, life: .14, c: [.6, .95, 1], add: .4, rot: R() * 6 }); return;
      case 'crewCrash': this.cam.shake = .6; this.bolt(d.x, d.z, [.6, .92, 1], 1); this.burst(d.x, .4, d.z, 26, () => { const b = R() * 6.28, v = 4 + R() * 6; return { vx: Math.cos(b) * v, vy: 2 + R() * 7, vz: Math.sin(b) * v, k: 12, s: .18 + R() * .25, c: [.8, .96, 1], life: .8, g: 13 }; }); this.text(d.x, 5.4, d.z, '巨刀！', '#a5ecff', 34, 1.3); return;
      case 'bang': if (d.crew && d.n > 1) { o.call(this, e, { ...d, n: 1 }); const a = Math.atan2(d.tx - d.x, d.tz - d.z), b = d.n > 3; this.part({ x: d.x + Math.sin(a) * 1.5, y: 1.05 + (b ? .3 : 0), z: d.z + Math.cos(a) * 1.5, k: 14, s: b ? 1.3 : .75, grow: 7, life: .13, c: [1, .62, .16], add: .2, rot: R() * 6 }); this.trac.push({ a: [d.x + Math.sin(a) * 1.6, 1.05 + (b ? .3 : 0), d.z + Math.cos(a) * 1.6], b: [d.tx, d.ty, d.tz], t: 0, w: b ? 3 : 1.7, c: b ? [1, .7, .3] : null, T: b ? .15 : .11 }); if (b) this.burst(d.tx, d.ty, d.tz + .4, 9, () => ({ vx: (R() - .5) * 6, vy: 1 + R() * 4, vz: 1 + R() * 3, k: 10, s: .6, c: [1, .75, .4], a: .7, life: .4, grow: 1.5 })); return; }
    }
    if (typeof e === 'string' && e.slice(0, 4) === 'crew' && e !== 'crewLost') return; return o.call(this, e, d);
  });
}

/* ================= 介面、訊息、聲音 ================= */
if (typeof Hud !== 'undefined') {
  const { KINDS, wrap, place, of, full } = CR, H = Hud.prototype;
  const pad = (S, f) => { const F = S.fighters, n = S.crew; if (n === F.length) return f(); S.fighters = F.concat(Array(Math.max(0, n - F.length)).fill(F[0])); try { return f(); } finally { S.fighters = F; } }; // 介面上的人數照「幾個人」算，不是照幾個身影
  wrap(H, 'top', function (o, ...a) { return pad(this.sim, () => o.apply(this, a)); });
  wrap(H, 'world', function (o, c, w, h) {
    const S = this.sim, s = S.s, Q = S.recruits, k = clamp(this.w / 390, .85, 1.25); S.recruits = []; try { o.call(this, c, w, h); } finally { S.recruits = Q; } if (!s.crew) return; const C = s.crew, x = of(S), o2 = place(S), ok = q => q[0] > -40 && q[0] < w + 40 && q[1] > -20 && q[1] < h + 20;
    const r0 = Q.find(r => !r.res); if (s.pads.table && r0 && !full(S) && !(s.stock.tbl > 0)) { const q = this.P(r0.x, 1.75, r0.z); if (ok(q)) this.bubble(c, q[0], q[1], 'cleaver', '', k * (1 + Math.sin(this.t * 4) * .03)); }
    if (s.pads.smith && C.p > .004) { const q = this.P(MAP.anvil[0], 2.35, MAP.anvil[1]); if (ok(q)) { const K = KINDS[C.k % 3], W = 86 * k, x0 = q[0] - W / 2, y0 = q[1]; c.fillStyle = 'rgba(53,47,99,.85)'; rr(c, x0 - 4, y0 - 10 * k, W + 8, 32 * k, 11 * k); c.fill(); this.T(c, '特製' + K.name + ' ' + Math.floor(C.p * 100) + '%', q[0], y0 + 1 * k, 12.5 * k, '#fff', 'center', 900); c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, x0 + 3, y0 + 11 * k, W - 6, 6 * k, 3 * k); c.fill(); c.fillStyle = SUN; rr(c, x0 + 3, y0 + 11 * k, Math.max(6, (W - 6) * C.p), 6 * k, 3 * k); c.fill(); } }
    if (C.big) { const q = this.P(o2.pile[0] - 1.7, 3.5, o2.pile[1]); if (ok(q)) this.T(c, '留給獸王', q[0], q[1], 13 * k, '#d6f4ff', 'center', 900, [INK, 5]); }
    if (x.cheer > 0) { const q = this.P(o2.res[1][0], 2.7, o2.res[1][1]); if (ok(q)) this.T(c, '加油！出手 +10%', q[0], q[1] - Math.abs(Math.sin(this.t * 7)) * 5, 15 * k, SUN, 'center', 900, [INK, 5]); }
    for (const g of S.workers) if (g.job && g.job.k === 'rest' && g.job.on && g.job.m === 1) for (let i = 0; i < 2; i++) { const f = (this.t * .5 + i * .5 + g.i * .3) % 1, q = this.P(g.x + .25 + f * .35, 1.35 + f * .8, g.z); if (ok(q)) { c.globalAlpha = Math.sin(f * 3.14); this.T(c, 'z', q[0], q[1], (11 + f * 8) * k, '#fff', 'center', 900, [INK, 4]); c.globalAlpha = 1; } }
  });
  /* 現在幫不上忙的升級，說明直接換成一句話 */
  wrap(H, 'upRow', function (o, c, u, row) { const t = CR.idleUp(this.sim, u.id); if (!t || (u.max && this.sim.lv(u.id) >= u.max)) return o.call(this, c, u, row); const d = u.desc, n = u.name; u.desc = t; if (!n.startsWith('加雇')) u.name = n; try { return o.call(this, c, u, row); } finally { u.desc = d; } });
}
if (typeof Game !== 'undefined') {
  const { KINDS, wrap, full } = CR;
  wrap(Game.prototype, 'on', function (o, e, d) {
    const S = this.sim, H = this.hud; if (e === 'ko' && S && S.b) { const F = S.fighters; S.fighters = F.concat(Array(Math.max(0, S.crew - F.length)).fill(F[0])); try { o.call(this, e, d); } finally { S.fighters = F; } return; } o.call(this, e, d); if (!this.view || !S || !S.s.crew) return; const n = S.s.seen;
    if (e === 'crewUp' && !n.cwUp) { n.cwUp = 1; H.toast('三個隊員合成一個，力氣一樣大', 'recruit'); } if (e === 'crewBall' && !n.cwBall) { n.cwBall = 1; H.toast('隊伍滿了，後備改到前線丟雪球', 'recruit'); }
    if (e === 'crewSpark' && !n.cwHone) { n.cwHone = 1; H.toast('刀夠用了，鐵匠開始磨刀：隊員 +12% 傷害', 'cleaver'); } if (e === 'crewMade') { H.toast(d.done, d.icon); if (this.dirty) this.dirty(); } if (e === 'crewWall' && !n.cwWall) { n.cwWall = 1; H.toast('搬肉工有空就堆冰牆，幫隊員擋', 'shield'); }
  });
}
if (typeof Sound !== 'undefined') CR.wrap(Sound.prototype, 'play', function (o, e, d) {
  if (typeof e !== 'string' || e.slice(0, 4) !== 'crew' || e === 'crewLost') return o.call(this, e, d);
  switch (e) {
    case 'crewUp': if (this.ok(e, .2)) [523, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .12, .13, 'square', i * .06)); break;
    case 'crewSlam': if (this.ok(e, .12)) { this.tone(120, 40, .2, .3); this.noise(500, 100, .14, .2, .7, 'lowpass'); } break; case 'crewBall': if (this.ok(e, .5)) this.noise(900, 2400, .12, .1, 1.6); break; case 'crewCheer': if (this.ok(e, 1)) [392, 523, 659, 784].forEach((f, i) => this.tone(f, f * 1.02, .14, .1, 'square', i * .09)); break;
    case 'crewMade': if (this.ok(e, .5)) [659, 784, 988, 1319].forEach((f, i) => this.tone(f, f, .2, .14, 'triangle', i * .08)); break; case 'crewBig': if (this.ok(e, .5)) this.tone(1400, 220, .75, .14, 'sawtooth'); break; case 'crewCrash': if (this.ok(e, .3)) { this.tone(90, 26, .6, .8); this.noise(2400, 200, .4, .5, .7); this.tone(1900, 1500, .5, .1, 'triangle', .02); } break;
    case 'crewBreak': if (this.ok(e, .15)) this.noise(3800, 1200, .1, .14, 1.4); break; case 'crewArm': if (this.ok(e, .15)) this.tone(1500, 1450, .14, .12, 'triangle'); break;
  }
});
/* ================= 選單：營地 > 隊伍 ================= 照 parts/menu/INTERFACE.md 登記；沒有 menu.js 時什麼都不會發生 */
{
  const { T, KINDS, wrap, of } = CR;
  const pct = v => Math.round(v * 100) + '%', ROLE = [['smith', '鐵匠', '打刀'], ['courier', '送刀工', '送刀給新兵'], ['miner', '礦工', '挖礦'], ['stoker', '添柴工', '顧爐火'], ['hauler', '搬肉工', '搬肉回來']];
  /* 每種工作叫什麼。別的檔案（zones.js）用 Object.assign(CR.JOB, {…}) 補；沒寫到的一律叫「幫忙」，不會壞 */
  const DO = CR.JOB = { hone: () => '磨刀', forge: S => '打' + KINDS[S.s.crew.k % 3].name, edge: () => '送利刀', ammo: () => '送箭', goods: () => '幫忙補貨', ice: () => '搬冰磚', wall: () => '堆冰牆', brick: () => '送冰磚', soup: () => '端熱湯', rest: () => '休息' };
  CR.jobName = (S, j) => { const q = j && DO[j.k]; return (typeof q === 'function' ? q(S) : q) || '幫忙'; };
  const doing = (S, r, base) => { const m = {}; let n = 0; for (const w of S.workers) if (w.role === r) { n++; const k = w.job ? CR.jobName(S, w.job) : base; m[k] = (m[k] || 0) + 1; } return [n, Object.keys(m).map(k => k + (n > 1 ? ' ' + m[k] : '')).join('、')]; };
  const num = (S, n) => S.fighters.filter(f => f.n === n).length;
  /* 最近一分鐘平均有幾成的人拿著利刀 */
  wrap(Sim.prototype, 'stepArmy', function (o, dt) { o.call(this, dt); const c = of(this); let a = 0, n = 0; for (const f of this.fighters) { n += f.n; if (f.edge > 0) a += f.n; } if (n) c.ea = (c.ea || 0) + (a / n - (c.ea || 0)) * Math.min(1, dt / 60); });
  (globalThis.NAVQ = globalThis.NAVQ || []).push(M => {
    M.add({ group: 'camp', id: 'crew', name: '隊伍', icon: 'recruit', ord: 3, req: S => S.s.pads.table, say: '隊員和工人現在在忙什麼',
      draw(H, c, x, y, w, S) {
        const C = S.s.crew, k = of(S), P = S.s.pads, R = q => { y = M.row(H, c, x, y, w, q); }, me = (n) => num(S, n), K = KINDS[C.k % 3];
        y = M.head(H, c, x, y, w, '隊員', S.crew + '/' + S.st.acnt + ' 人');
        R({ icon: 'crown', t: '將軍', d: '九個人合成，跳起來重重砸下去', v: me(9) + ' 位', key: 'gen' });
        R({ icon: 'recruit', t: '隊長', d: '三個人合成，拿雙面斧', v: me(3) + ' 位', key: 'capt' });
        R({ icon: 'cleaver', t: '小兵', d: '滿 ' + T.slots + ' 個身影就三個合一個，力氣一樣', v: me(1) + ' 位', key: 'one', go: ['up/many', 'acnt'] });
        y = M.head(H, c, x, y, w, '滿員之後的加成', '');
        R({ icon: 'smith', t: '磨利的刀', d: '刀夠用時鐵匠會磨刀，隊員傷害 +' + pct(T.edge.k), v: S.fighters.filter(f => f.edge > 0).length + '/' + S.fighters.length + ' 把', key: 'edge' });
        R({ icon: K.icon, t: '特製' + K.name, d: { big: '下一隻獸王直接少一條血', arm: '每位隊員能多擋一下', bolt: '瞭望台 60 秒多 30% 傷害' }[K.id], v: P.smith ? Math.floor(C.p * 100) + '%' : '要鐵匠', key: 'forge' });
        R({ icon: 'recruit', t: '後備雪球', d: '滿員後新兵到前線丟雪球，獸王換招時搖旗', v: S.recruits.filter(r => r.on).length + ' 人', key: 'ball' });
        if (P.tower) R({ icon: 'arrow', t: '補箭', d: '送刀工把箭送上瞭望台，齊射 +' + pct(T.ammo.k), v: C.am + ' 輪', key: 'ammo' });
        if (P.hauler) R({ icon: 'shield', t: '冰牆', d: '搬肉工有空就堆，旁邊的隊員少挨一半', v: k.walls.reduce((a, q) => a + q.h, 0) + ' 塊', key: 'wall' });
        y = M.head(H, c, x, y, w, '工人在忙什麼', '');
        for (const [r, n, b] of ROLE) { const [m, d] = doing(S, r, b); if (m) R({ icon: r, t: n, d, v: m + ' 位', key: r }); }
        return y;
      } });
    /* 「我的數值」：隊伍每秒傷害，跟三樣會變的來源 */
    M.stat({ id: 'crewdps', name: '隊伍每秒', icon: 'recruit', part: '打巨獸', say: '全隊一起打，三個合一個不會變多或變少', val: S => { const c = of(S), a = S.ad() * (S.mix ? S.mix(1) : 1) * S.crew * S.st.arate / BAL.armyT; return a * (T.army * (1 + T.edge.k * (c.ea || 0)) + (S.crew >= S.st.acnt ? T.ball.share : 0)); }, show: v => fmt(v) });
    const off = (o, k) => () => { const v = o[k]; o[k] = 0; return () => { o[k] = v; }; };
    M.source({ id: 'cwEdge', name: '磨利的刀', icon: 'smith', go: ['camp/crew', 'edge'], lv: S => (of(S).ea || 0) > .02 ? 1 : 0, off: off(T.edge, 'k') });
    M.source({ id: 'cwBall', name: '後備雪球', icon: 'recruit', go: ['camp/crew', 'ball'], lv: S => S.crew >= S.st.acnt ? 1 : 0, off: off(T.ball, 'share') });
  });
}
