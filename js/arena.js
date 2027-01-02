/* 砍到天荒地凍 — 打王的時候只看得到三樣：王、你、要躲的攻擊。其他的往旁邊退一步。
   只在「真的在打獸王」的時候作用（A.fight），跟著那一場仗走，不跟著地點走；王倒下，肉塔、夥伴、顏色都回來。
   只改畫面和隊員站的位置：傷害、掉的肉、收入、存檔都不變。拿掉這個檔，遊戲照常跑。放在最後一個零件、main.js 前面。 */
'use strict';
const ARENA = (() => {
  const A = {
    on: true, IN: .7, OUT: .9,             // 收起來、放回來各花幾秒
    stack: 0, logs: 0,                     // 打王時背上最多畫幾片、幾根；0 = 連背架一起收起來，看得到你自己（真的數量不變，寫在愛心旁邊）
    pet: { bear: .6, seal: .6, owl: .62, dog: .72, fox: .7 }, petR: .84, // 夥伴縮多小、站多外面（1 = 場地的邊）
    man: .84, mach: .86, fac: .66,         // 小兵和工人、機器、場上的設施縮多小
    fade: .4,                              // 配角往地面的顏色靠多少：站在那裡，但不搶眼
    hoop: .6, boom: .58,                   // 打中的白圈、爆開的星星縮多小（星星不要蓋住王的臉）
    spike: .42, beam: .5,                  // 你身邊的冰刺剩多高、打在王臉上的光條剩多粗（為了看得到你和王）
    sun: .86,                              // 打王時整個場子的光留幾成，王和你另外打一盞燈
    meat: .55, meatN: 5,                   // 飛出來的肉多大、一次最多看到幾片（真的掉多少不變）
  };
  const P = Sim.prototype, cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = v => v * v * (3 - 2 * v), lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
  const wild = S => typeof WILD !== 'undefined' && WILD.inside(S);
  /* 正在打獸王：王走進場或站好了，人也在場上 */
  A.fight = S => { const b = S.b; return !!(A.on && b && b.info && b.info.boss && (b.st === 'on' || b.st === 'enter' && b.t > .1) && Lay.inF(S.p) && !wild(S)); };
  const cell = () => Lay.now.cells[Lay.arena];
  /* 在這塊場地的哪裡：0 是正中間，1 是邊 */
  const rho = (q, x, z) => Math.hypot((x - q.x) / (q.w / 2), (z - q.z) / (q.h / 2));

  /* 隊員畫在王的兩邊，正面讓給你。規則裡他們站的地方、打的時間、挨的打都沒動，只是畫的時候挪過去、轉個方向 */
  const side = (S, f) => { const b = S.b, s = b.size, B = MAP.beast, o = S.slotPos(f), sd = f.slot % 2 ? 1 : -1, j = f.slot >> 1, n = Math.max(1, Math.ceil((f.of || 1) / 2)), big = S.rank ? S.rank(f) * .28 : 0, a0 = Math.atan2(o[0] - B[0], o[1] - B[1]);
    const a = f.g ? sd * (1.02 + j * .26) : sd * (.98 + j * Math.min(.36, n > 1 ? .8 / (n - 1) : 0)), r = f.g ? 3 * s + 3.6 : 0, x = f.g ? B[0] + Math.sin(a) * r : B[0] + Math.sin(a) * (2.95 * s + 1 + big), z = f.g ? B[1] + Math.cos(a) * r : B[1] + Math.cos(a) * (3.1 * s + 1 + big), u = 1 - cl((Math.hypot(f.x - o[0], f.z - o[1]) - 1) / 5, 0, 1); return { dx: (x - o[0]) * u, dz: (z - o[1]) * u, ro: (a - a0) * u }; };
  if (typeof View === 'undefined' || typeof Gfx === 'undefined') return A;

  /* 每個模型大概多亮：做模型的時候順手記一下，用來分辨這隻王是深是淺 */
  { const m0 = Gfx.prototype.mesh; Gfx.prototype.mesh = function (g, ...a) { let l = .5, n = 0; const c = g && g.c; if (c && c.length) { const st = 3 * Math.max(1, Math.floor(c.length / 3 / 60)); let s = 0; for (let i = 0; i + 2 < c.length; i += st) { s += c[i] * .3 + c[i + 1] * .59 + c[i + 2] * .11; n++; } l = s / n; } const m = m0.call(this, g, ...a); if (m && typeof m === 'object') { m.arL = l; m.arN = c ? c.length / 3 : 0; } return m; }; }

  /* 褪色：畫的時候把亮度給 4 + 幾成，著色器就把那個東西往地面的顏色混（形狀、影子照舊）。接不上就不褪色，別的照常 */
  { const FD = A.fd = { ok: 0, c: [.5, .5, .5], L: [], v: 0 }, o = Gfx.prototype.prog, set = (G, p) => { G.gl.useProgram(p.p); G.gl.uniform3fv(p.u.uFade, FD.c); p.fv = FD.v; };
    Gfx.prototype.prog = function (v, f, at) { const i = f.indexOf('void main(){'), mine = at.includes('iT'), on = mine && i > 0 && /varying vec3 [^;]*\bvC\b/.test(f) && /varying float [^;]*\bvG\b/.test(f); if (mine && !on) FD.no = 1; if (on) f = f.slice(0, i) + 'uniform vec3 uFade; void main(){ float gG=vG; vec3 cC=vC; if(vG>3.5){ cC=mix(vC,uFade,vG-4.); gG=0.; } ' + f.slice(i + 12).replace(/\bvG\b/g, 'gG').replace(/\bvC\b/g, 'cC'); const p = o.call(this, v, f, at); if (on) { FD.ok = FD.no ? 0 : 1; if (p.u && p.u.uFade) { FD.L.push([this, p]); set(this, p); } } return p; };
    FD.put = (G, c) => { if (Math.abs(c[0] - FD.c[0]) + Math.abs(c[1] - FD.c[1]) + Math.abs(c[2] - FD.c[2]) > .004) { FD.c = c.slice(); FD.v++; } for (const [g, p] of FD.L) if (g === G && p.fv !== FD.v) set(G, p); }; }
  /* 每個打王場地的地面真正是什麼顏色：蓋地面的時候在王腳下量一圈 */
  if (typeof CampWorld !== 'undefined' && CampWorld.ground) { const o = CampWorld.ground; CampWorld.ground = function (L, ...a) { const r = o.call(this, L, ...a); try { L.arG = (MAP.own === L ? MAP.gates : Lay.gatesOf(L)).map(g => { const s = [0, 0, 0]; let n = 0; for (const G of r) { const P = G.p, C = G.c; for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i] - g.beast[0], P[i + 2] - g.beast[1] - 1); if (d < 8) { s[0] += C[i]; s[1] += C[i + 1]; s[2] += C[i + 2]; n++; } } } return n ? s.map(v => v / n) : null; }); } catch (e) { L.arG = null; } return r; }; }

  const VP = View.prototype, q0 = () => ({ t: 0, e: 0, mode: 'free', an: null, L: [], fk: [], fl: [], bag: null, own: new Set(), on: -1, bl: .45, bs: 0, bn: 0, gl: .5, gk: '', sv: new Float32Array(12) }), of = V => V.arQ || (V.arQ = q0());
  A.of = of;
  { const o = VP.update; VP.update = function (dt) { o.call(this, dt); const q = of(this), f = A.fight(this.sim); q.t = cl(q.t + (f ? dt / A.IN : -dt / A.OUT), 0, 1); q.e = ease(q.t); const w = Lay.now && Lay.now.arG && Lay.now.arG[MAP.gi || 0], C = w || (q.gk === Lay.now ? q.gc : (() => { try { return hex(CampRun.theme(Lay.now).gnd[0]); } catch (e) { return [.8, .8, .85]; } })()); q.gk = Lay.now; q.gc = C; q.gl = lum(C); }; }
  A.dark = q => q.gl < .58;

  /* ---- 站到場邊 ---- 中間的往外推到邊上那一圈，本來就在邊上的不動 */
  const rim = (x, z, R) => { const q = cell(), r = rho(q, x, z); if (r > 1) return [0, 0]; const u = (x - q.x) / (q.w / 2), v = (z - q.z) / (q.h / 2), a = r > .02 ? Math.atan2(u, v) : 0, r2 = R + (1 - R) * r; return [q.x + Math.sin(a) * r2 * q.w / 2 - x, q.z + Math.cos(a) * r2 * q.h / 2 - z]; };
  const inside = (x, z, m = .97) => { const q = cell(); return rho(q, x, z) < m; };

  /* ---- 換一個畫法 ---- m=模型 X=位置。配角：縮小、挪開、褪色；王：打亮 */
  const move = (q, X, a, e) => { const m = X.m, k = mix(1, a.k, e), y0 = a.y || 0; if (a.ro) { const c = Math.cos(a.ro * e), s = Math.sin(a.ro * e), ox = m[3] - a.x, oz = m[11] - a.z; for (let i = 0; i < 3; i++) { const u = m[i], w = m[8 + i]; m[i] = u * c + w * s; m[8 + i] = w * c - u * s; } m[3] = a.x + ox * c + oz * s; m[11] = a.z + oz * c - ox * s; } for (let i = 0; i < 12; i++) if ((i & 3) < 3) m[i] *= k; m[3] = a.x + a.dx * e + (m[3] - a.x) * k; m[7] = m[7] > 500 ? m[7] : y0 + (m[7] - y0) * k; m[11] = a.z + a.dz * e + (m[11] - a.z) * k; };
  const near = (L, x, z, y = 0) => { let b = null, d = 1; for (const a of L) { if (a.y && Math.abs(y - a.y) > 2.6) continue; const e = Math.hypot(x - a.x, z - a.z) / a.r; if (e < d) { d = e; b = a; } } return b; };
  /* 蓋住你或王臉的兩種東西：身邊的冰刺變矮、落在王身上的光條變細（長度、亮度照舊）。大小順序和打擊時機不動 */
  const slim = (q, me, m, e) => { if (me === q.fS) { const dx = m[3] - q.px, dz = m[11] - q.pz; const w = cl((3.2 - Math.hypot(dx, dz)) / 1.2, 0, 1) * mix(.45, 1, cl(dz + 1, 0, 1)), k = mix(1, A.spike, w * e); /* 照距離慢慢變，邊走邊打也不會一跳一跳 */ if (k < 1) for (const i of [1, 5, 9]) m[i] *= k; return; }
    const k = mix(1, A.beam, e); for (const i of [0, 4, 8, 1, 5, 9]) m[i] *= k; };
  const hook = (h, G, me, X, r, g, b, gl) => {
    const q = h.a, e = q.e, M = X.m; if (r === undefined) r = 1; if (g === undefined) g = 1; if (b === undefined) b = 1; gl = gl || 0;
    if (q.mode === 'free') { if (q.hid && me === q.pk) return; if (me !== q.fS && me !== q.fT) return Gfx.next(h, G, me, X, r, g, b, gl); const s = q.sv; s.set(M); slim(q, me, M, e); try { return Gfx.next(h, G, me, X, r, g, b, gl); } finally { M.set(s); } }
    if (q.mode === 'boss') { const w = me.arN || 0; q.bs += (me.arL === undefined ? .5 : me.arL) * (r * .3 + g * .59 + b * .11) * w; q.bn += w; const k = 1 + q.gain * e; return Gfx.next(h, G, me, X, r * k, g * k, b * k, gl > .5 ? gl : gl + q.lift * e); }
    const x = M[3], z = M[11]; if (M[7] > 500 || !x && !z || !inside(x, z, 1.0)) return Gfx.next(h, G, me, X, r, g, b, gl);
    const a = q.an && Math.hypot(x - q.an.x, z - q.an.z) < q.an.r ? q.an : near(q.L, x, z, M[7]); if (gl > .45 && !(a && (a === q.an || q.own.has(me)))) return Gfx.next(h, G, me, X, r, g, b, gl); /* 打擊的光、招式：照原樣 */ if (gl >= 0) { if (gl > .45) { const k = mix(1, .7, e); r *= k; g *= k; b *= k; } else if (A.fd.ok && !A.fd.no) gl = 4 + A.fade * e; }
    if (!a) return Gfx.next(h, G, me, X, r, g, b, gl); const s = q.sv; s.set(M); move(q, X, a, e); try { return Gfx.next(h, G, me, X, r, g, b, gl); } finally { M.set(s); }
  };
  /* 夥伴和機器身上會發光的零件，跟著本體一起縮小、挪開；打在王身上的光就不動 */
  const glow = (V, q) => { let n = 0; for (const k in V._lk) n++; const m = Object.keys(V.M).length; if (q.on === n * 1e4 + m) return; q.on = n * 1e4 + m; q.own.clear(); for (const k in V._lk) if (/^(owl|seal|bear|fox|dog|sled|f_)/.test(k)) for (const j of ['g', 'e', 't']) if (V._lk[k][j]) q.own.add(V._lk[k][j]); for (const k in V.M) if (/^au_[a-z]+\d/.test(k) && !/^au_p/.test(k) && V.M[k]) q.own.add(V.M[k]); };
  const act = (V, x, z, k, R, r = 1.5, y = 0) => { const d = R ? rim(x, z, R) : [0, 0]; return { x, z, dx: d[0], dz: d[1], k, r, y }; };

  /* 背上的肉塔和木頭：只在畫那兩疊的時候換成短的，畫完馬上換回來，算錢、算肉的地方看到的永遠是真的 */
  const unbag = (q, p) => { if (q.bag) { p.stack = q.bag[0]; p.logs = q.bag[1]; q.bag = null; } };
  /* 企鵝：主角原樣；場上其他的都是配角 */
  { const o = VP.peng; VP.peng = function (x, y, z, rot, a) { const q = this.arQ; if (!q || !q.run) return o.call(this, x, y, z, rot, a); const p = this.sim.p; if (a && a.coat && Math.hypot(x - p.x, z - p.z) < 2.5) { /* 有些武器會把主角畫得偏一點（後座力），一樣是主角 */  q.mode = 'free'; q.an = null; const L = q.e > .6 && !A.stack && typeof OUTFIT !== 'undefined' && OUTFIT.LOOK && OUTFIT.look(this.sim), K = L && OUTFIT.LOOK[L.id], had = K && K.pack; q.hid = q.e > .6 && !A.stack; q.pk = this.M.pack; if (K) K.pack = false; let r; try { r = o.call(this, x, y, z, rot, a); } finally { q.hid = false; if (K) { if (had === undefined) delete K.pack; else K.pack = had; } } if (!q.bag) { q.bag = [p.stack, p.logs]; p.stack = q.fk; p.logs = q.fl; } return r; } else if (q.mode === 'bg') q.an = !q.keep && inside(x, z, 1) ? act(this, x, z, A.man, q.crew ? 0 : A.petR) : q.keep || null; return o.call(this, x, y, z, rot, a); }; }
  { const o = VP.crewMan; if (o) VP.crewMan = function (f, t) { const q = this.arQ; if (!q || !q.run) return o.call(this, f, t); q.keep = q.an = inside(f.x, f.z, 1) ? Object.assign(act(this, f.x, f.z, A.man, 0, 2), this.sim.b.st === 'on' ? side(this.sim, f) : {}) : null; try { return o.call(this, f, t); } finally { q.keep = q.an = null; } }; }
  { const o = VP.crewRes; if (o) VP.crewRes = function (f, i, t) { const q = this.arQ; if (!q || !q.run) return o.call(this, f, i, t); q.keep = q.an = inside(f.x, f.z, 1) ? act(this, f.x, f.z, A.man, .9, 2) : null; try { return o.call(this, f, i, t); } finally { q.keep = q.an = null; } }; }
  /* 夥伴：站到場地最外圈。撞王的白熊照樣衝過來，只是從比較遠的地方起跑；雪鴞飛到王後面去 */
  const pets = V => { const S = V.sim, B = MAP.beast, s = S.b.size, L = []; for (const k in S.pets) { const p = S.pets[k]; if (!inside(p.x, p.z, 1)) continue; const c = cell(), a = { x: p.x, z: p.z, dx: 0, dz: 0, k: A.pet[k] || .7, r: k === 'owl' ? 2.6 : 3.2, y: 0 };
      if (k === 'owl') { const w = Math.sin(p.t * .45), u = [c.x + w * c.w * .3, c.z - c.h * .36]; a.y = 6.4 ; a.dx = u[0] - p.x; a.dz = u[1] - p.z; }
      else if (k === 'bear') { const d = Math.hypot(p.x - B[0], p.z - B[1]), r0 = 3.1 * s, r1 = 5.8 * s, u = cl((d - r0) / (r1 - r0), 0, 1), e = [c.x - c.w / 2 * .72, B[1] + 2.5]; a.dx = (e[0] - p.x) * u; a.dz = (e[1] - p.z) * u; }
      else if (k === 'seal') { const e = [c.x + c.w / 2 * .72, B[1] + 2.5]; a.dx = e[0] - p.x; a.dz = e[1] - p.z; for (const h of S.shots) if (h.k === 'snow' && !h.arD && Math.hypot(h.a[0] - p.x, h.a[2] - p.z) < 1.5) { h.arD = 1; h.a = [h.a[0] + a.dx * of(V).e, h.a[1], h.a[2] + a.dz * of(V).e]; } }
      else { const d = rim(p.x, p.z, A.petR); a.dx = d[0]; a.dz = d[1]; }
      L.push(a); if (k === 'dog' && V.lkS) { const w = V.lkS; if (inside(w.x, w.z, 1)) L.push({ x: w.x, z: w.z, dx: a.dx, dz: a.dz, k: a.k, r: 2, y: 0 }); } } return L; };
  { const o = VP.drawPets; VP.drawPets = function (...a) { const q = this.arQ; if (!q || !q.run) return o.apply(this, a); q.an = null; q.L = q.LL; try { return o.apply(this, a); } finally { q.an = null; } }; }
  { const o = VP.drawTop; VP.drawTop = function (...a) { const q = this.arQ; if (!q || !q.run) return o.apply(this, a); const m = q.mode; q.mode = 'boss'; q.bs = q.bn = 0; try { return o.apply(this, a); } finally { q.mode = m; if (q.bn) q.bl = q.bs / q.bn; } }; }

  { const o = VP.on; VP.on = function (e, d, ...a) { const q = this.arQ; if (e === 'bang' && d && d.crew && q && q.e > .5 && this.sim.b.st === 'on') { const v = side(this.sim, d.crew); d = { ...d, x: d.x + v.dx, z: d.z + v.dz }; } return o.call(this, e, d, ...a); }; }
  /* 打中的白圈：收小一點，圍著打中的地方，不要把王和你都圈進去 */
  { const o = VP.hoopAt; if (o) VP.hoopAt = function (x, y, z, s, ...a) { return o.call(this, x, y, z, s * mix(1, A.hoop, of(this).e), ...a); }; }
  { const o = VP.boom; if (o) VP.boom = function (x, y, z, s, ...a) { return o.call(this, x, y, z, s * mix(1, A.boom, of(this).e), ...a); }; }
  /* 肉：貼著地、從兩旁繞過來，直接吸到身上，不在王的臉前面飛 */
  const drawMeat = (V, L, q) => { const X = V.x, G = V.g, M = V.M, S = V.sim, p = S.p, e = q.e; let n = 0; for (const it of L) { let y = it.y, k = it.gold ? 1.15 : 1.05; if (it.fly) { const u = cl(it.ft, 0, 1); y = mix(y, .35 + u * .75, e); k *= mix(1, u > .75 ? (1 - u) * 4 : 1, e); } else if (it.rest) { const o = 1 - cl((it.t - 1.6) / .5, 0, 1); k *= mix(1, o, e); } else y = mix(y, Math.min(y, .25 + y * .16), e); k *= mix(1, A.meat, e); if (k < .06 || e > .6 && ++n > A.meatN) continue;
      X.reset().move(it.x, y + Math.abs(it.rot * 7.3) % 1 * .05, it.z).ry(it.rot); if (!it.rest) X.rx((it.t * 9 + it.tilt) * mix(1, .15, e)); X.scale(k); G.draw(it.gold ? M.gslice : M.slice, X, 1, 1, 1, it.gold ? .3 : 0); } };

  /* 王腳下的一圈底色：深色的王墊亮、淺色的王墊暗，跟地面分得開 */
  const pool = (V, q) => { const G = V.g, b = V.sim.b, B = MAP.beast, s = b.size, e = q.e, up = q.bl < q.gl + .06; const c = cell(), r = Math.min(8.6 * s, c.w * .4), a = (up ? q.dk ? .42 : .3 : q.dk ? .3 : .4) * e; const col = up ? (q.dk ? [1, .9, .78] : [1, 1, 1]) : [.17, .15, .34]; G.dec(B[0], .02, B[1] - .6 * s, r * 2, r * 1.75, 5, 0, ...col, a * .5, 0, 0); G.dec(B[0], .022, B[1] - .2 * s, r * 2.1, r * 1.9, 0, 0, ...col, a, 0, 0); };
  const me = (V, q) => { const p = V.sim.p, G = V.g, e = q.e; G.dec(p.x, .032, p.z, 3.1, 3.1, 0, 0, ...(q.dk ? [1, .97, .86] : [1, .86, .4]), .45 * e, 0, .2); };

  /* 燈光：場子暗一點，王一盞、你一盞 */
  const light = (V, q, G) => { const E = G.env, e = q.e, k = mix(1, A.sun, e), S = V.sim, b = S.b, B = MAP.beast, y = Lay.y ? Lay.y(B[0], B[1]) : 0, sv = [E.sun, E.amb, G.pl.slice(), G.pc.slice()]; E.sun = E.sun.map(v => v * k); E.amb = E.amb.map(v => v * mix(1, k, .7)); const put = (i, x, yy, z, r, c, w) => { G.pl[i * 4] = x; G.pl[i * 4 + 1] = yy; G.pl[i * 4 + 2] = z; G.pl[i * 4 + 3] = r; for (let j = 0; j < 3; j++) G.pc[i * 3 + j] = c[j] * w * e; };
    const w = q.dk ? .42 : .26; put(0, B[0], y + 4.6 * b.size, b.z + 5.2 * b.size, 8.5 * b.size, [1, .95, .86], w); put(1, S.p.x, y + 3, S.p.z + 1.6, 4.2, [1, .95, .85], q.dk ? .34 : .2); return () => { E.sun = sv[0]; E.amb = sv[1]; G.pl.set(sv[2]); G.pc.set(sv[3]); }; };

  { const o = VP.render; VP.render = function (w, h) {
    const q = of(this); if (!(q.e > .001) || !Lay.now) return o.call(this, w, h);
    const V = this, S = this.sim, p = S.p, G = this.g, e = q.e, stack = p.stack, logs = p.logs, items = S.items, fly = S.flyers, od = G.hook, fd = (n, m) => n <= m || !n ? n : !m && e > .95 ? 0 : Math.round(Math.exp(mix(Math.log(n), Math.log(m || 1), e)));
    q.dk = A.dark(q); q.gain = q.dk ? cl((.62 - q.bl) * .9, .06, .42) : cl((.5 - q.bl) * .5, 0, .2); q.lift = q.dk ? .1 : .05; q.LL = pets(this); if (typeof AUTO !== 'undefined' && AUTO.list) for (const m of AUTO.list) if (S.lv('m' + m.id)) { const a = AUTO.spot(m); q.LL.push({ x: a[0], z: a[1], dx: 0, dz: 0, k: A.mach, r: 2.1, y: 0 }); }
    if (typeof FAC !== 'undefined' && FAC.by) for (const id in FAC.by) if (S.s.pads['f_' + id] && !FAC.by[id].stops) { const a = FAC.at(id); if (a && inside(a.x, a.z, 1)) q.LL.push({ x: a.x, z: a.z, dx: 0, dz: 0, k: A.fac, r: 2.8, y: 0 }); } glow(this, q);
    const fit = (a, n) => { while (a.length < n) a.push(0); a.length = n; }; fit(q.fk, fd(stack.length, A.stack)); fit(q.fl, fd(logs.length, A.logs)); q.mode = 'bg'; q.an = q.keep = null; q.L = []; q.run = true; q.fS = this.M.spikeW; q.fT = this.M.tracerW; q.px = p.x; q.pz = p.z; q.py = Lay.y ? Lay.y(p.x, p.z) : 0;
    const own = Object.prototype.hasOwnProperty, hf = own.call(G, 'flush'), f0 = G.flush, hd = own.call(G, 'dec'), d0 = G.dec, B = MAP.beast;
    pool(this, q);
    G.dec = function (x, y, z, dw, dh, kind, par, r, g, b, a, ...z2) { if (q.bag && kind === 4 && x === p.x && z === p.z) unbag(q, p); if (q.mode === 'bg' && (x || z) && inside(x, z, 1)) { const n = q.an && Math.hypot(x - q.an.x, z - q.an.z) < q.an.r ? q.an : near(q.L, x, z, y), k = n ? mix(1, n.k, e) : 1; if (n) { x = n.x + n.dx * e + (x - n.x) * k; z = n.z + n.dz * e + (z - n.z) * k; if (y > .3) y = (n.y || 0) + (y - (n.y || 0)) * k; dw *= k; dh *= k; } a *= mix(1, kind === 4 ? .25 : .5, e); } else if (kind === 1 && par < 1 && q.mode === 'free') { /* 你躲得到的紅圈加白邊；打隊員的、離你遠的畫淡 */ const hz = S.hazards.find(v => v.x === x && v.z === z); if (hz && hz.crew) a *= mix(1, 1 - .75 * cl((Math.hypot(p.x - x, p.z - z) - 2.6) / 1.4, 0, 1), e);  d0.call(this, x, y, z, dw * 1.04, dh * 1.04, 1, par, r, g, b, a, ...z2); return d0.call(this, x, y + .006, z, dw * 1.1, dh * 1.1, 4, .07, 1, 1, 1, a * .95 * e, 0, 0); } return d0.call(this, x, y, z, dw, dh, kind, par, r, g, b, a, ...z2); };
    G.flush = function (...a) { q.mode = 'free'; drawMeat(V, items, q); me(V, q); A.fd.put(G, q.gc); const back = light(V, q, G); try { return f0.apply(this, a); } finally { back(); } };
    S.items = []; if (e > .4) S.flyers = fly.filter(f => !(f.kind === 'meat' && Array.isArray(f.b) && inside(f.b[0], f.b[2], 1)));
    Gfx.hook(G, hook, q); void B;
    try { return o.call(this, w, h); } finally { G.hook = od; q.run = false; q.mode = 'free'; q.an = q.keep = null; unbag(q, p); S.items = items; S.flyers = fly; if (hf) G.flush = f0; else undo(G, 'flush'); if (hd) G.dec = d0; else undo(G, 'dec'); }
  }; }

  /* ================= 字 ================= 電腦也跟手機一樣：傷害合成一個大數字，喊話一次一句，閒聊的泡泡先不出現 */
  if (typeof Hud !== 'undefined') {
    const H0 = Hud.prototype, NUM = /^[+\-−]?[\d.,]+[萬億兆京垓秭穰溝澗正載極]*[！!]?$/, PAY = /銀魚幣|^\+.*肉|入帳/, phone = (w, h) => typeof SLIM !== 'undefined' && SLIM.on(w, h), st = H => H.arM || (H.arM = { L: [], sum: 0, hp: null, pop: 0, say: null });
    const calm = H => { const b = H.sim.b; return A.fight(H.sim) && b.st === 'on'; };
    const ou = H0.update; H0.update = function (dt) { ou.call(this, dt); if (this.bcM && this.bcM.xs !== undefined && !isFinite(this.bcM.xs)) this.bcM.xs = undefined; /* 手機的大數字位置算壞過一次就再也不出現：重新算 */ const S = this.sim, b = S.b, m = st(this); if (!calm(this)) { m.hp = null; m.L = []; m.sum = 0; m.say = null; return; } const v = b.hp + Math.max(0, b.sh || 0); if (m.b === b && m.hp !== null && v < m.hp) { m.L.push([this.t, m.hp - v]); m.pop = Math.max(m.pop, .35); } m.b = b; m.hp = v; while (m.L.length && this.t - m.L[0][0] > 1) m.L.shift(); let s = 0; for (const q of m.L) s += q[1]; m.sum = s > m.sum ? s : m.sum + (s - m.sum) * Math.min(1, dt * 6); m.pop = Math.max(0, m.pop - dt * 5); if (m.say && (m.say.t += dt) > m.say.life) m.say = null; };
    const sift = (H, L) => { const S = H.sim, m = st(H), p = S.p, keep = []; for (const t of L) { if (t._ar === undefined) { const s = String(t.s); t._ar = NUM.test(s) || PAY.test(s) ? 0 : /被打倒|愛心|閃|擋/.test(s) && Math.hypot(t.x - p.x, t.z - p.z) < 3 ? 1 : 2; if (t._ar === 2 && (!m.say || m.say.t > .35 || t.size >= m.say.size)) m.say = { s: s.replace(/^\+/, '＋'), col: t.col, size: t.size, t: 0, life: Math.max(.9, Math.min(1.6, t.life)) }; } if (t._ar === 1) keep.push(t); } return keep.slice(-1); };
    /* 左上角那幾顆數字排到多低：橫放手機的傷害數字（bosscam.js）放在它下面，不疊在一起 */
    const op = H0.pill; if (op) H0.pill = function (c, x, y, W, h, ...a) { if (y < 170 && x + W < this.w * .36) this.arPn = Math.max(this.arPn || 0, y + h); return op.call(this, c, x, y, W, h, ...a); };
    const ow = H0.world; H0.world = function (c, w, h) { this.arP = A.fight(this.sim) ? Math.max(this.arP || 0, this.arPn || 0) : this.arPn || 0; this.arPn = 0; /* 打王中只往下不往上，數字不會跳來跳去 */
      if (!calm(this) || this.modal || this.panel !== null) return ow.call(this, c, w, h); const S = this.sim, cw = S.cw, ch = cw && cw.cheer, b = S.b, V = this.view, p = S.p, k = cl(this.w / 390, .85, 1.25), sy = typeof SILLY !== 'undefined' ? SILLY : null, bu = sy && sy.bub, stack = p.stack, logs = p.logs, ph = phone(w, h), T = V.texts, got = p.gotT, Z = S.Z, R0 = S.recruits;
      if (sy) sy.bub = bu.filter(q => q.boss); p.stack = []; p.logs = []; if (cw) cw.cheer = 0; if (!ph) { V.texts = sift(this, T); p.gotT = 0; if (Z) S.Z = { ...Z, cg: [], hot: 0, dl: null, dig: [], kid: null }; }
      try { ow.call(this, c, w, h); } finally { if (cw) cw.cheer = ch; if (sy) sy.bub = bu; p.stack = stack; p.logs = logs; V.texts = T; p.gotT = got; if (Z) S.Z = Z; S.recruits = R0; }
      { const n = stack.length, q = this.P(p.x, 0, p.z + .8), g = 15 * k, x = q[0] + S.st.php / 2 * g + 13 * k; if (n) { this.I(c, 'meat', x, q[1] + 9 * k, 19 * k); this.T(c, fmt(n), x + 11 * k, q[1] + 10 * k, 14 * k, '#fff', 'left', 900, [INK, 4.5]); } }
      if (!ph) { const m = st(this), M = MAP.beast, sz = typeof BCAM !== 'undefined' && BCAM.SIZE[b.info.bk && b.info.bk.key] || [38, 66], t = this.P(M[0], Math.max(sz[1] / 10 * b.size, V.bTop ? V.bTop[0] : 0) + .4, M[1]), nz = 38, x = cl(t[0], 140, w - 140), y = cl(t[1] - nz * .9, 128 + (this.safe.t || 0), h * .5); if (!(Math.abs(m.xs - x) <= 90)) { m.xs = x; m.ys = y; } m.xs += (x - m.xs) * .2; m.ys += (y - m.ys) * .2; if (m.sum >= 1) this.T(c, fmt(Math.round(m.sum)), m.xs, m.ys, nz * (1 + m.pop * .22), S.b.sh > 0 ? '#a5ecff' : p.rage > 0 ? '#ffb35c' : '#ffe45c', 'center', 900, [INK, 7]);
        if (m.say) { const s = m.say, a = cl((s.life - s.t) / .25, 0, 1); c.globalAlpha = a; this.T(c, s.s, m.xs, m.ys - nz * .95, 21 * (s.t < .1 ? 1.35 - s.t * 3.5 : 1), s.col, 'center', 900, [INK, 5]); c.globalAlpha = 1; } }
    };
  }
  return A;
})();
