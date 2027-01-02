// node --test tools/join.test.js（或 GAME=遊戲資料夾 node --test 這支）：接成一大片、湊成一組以後，畫的東西要跟原本一樣，次數要在上限內
const test = require('node:test'), A = require('node:assert'), path = require('path'), D = path.resolve(process.env.GAME || path.join(__dirname, '..'));
const { ev } = require(D + '/tools/headless.js')(D), g = ev('__g'), PF = ev('PERF'), Mt = ev('Math');
/* 記得每個緩衝區放了什麼的假顯示卡 */
const G0 = g.gfx, o = G0.gl, live = new Map(); let id = 0; const cur = {};
const by = d => typeof d === 'number' ? new Uint8Array(d) : new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
const F = { createBuffer: () => { const b = { id: ++id }; live.set(b, null); return b; }, deleteBuffer: b => { live.delete(b); }, ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, UNSIGNED_BYTE: 5121, UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125, FLOAT: 5126, BYTE: 5120, bindBuffer: (t, b) => { cur[t] = b; }, bufferData: (t, d) => { if (live.has(cur[t])) live.set(cur[t], by(d)); }, bufferSubData: (t, at, d) => { const b = live.get(cur[t]); if (b) { const x = by(d); A.ok(at + x.length <= b.length, '寫到緩衝區外面'); b.set(x, at); } }, getParameter: () => 256, getExtension: n => n === 'OES_element_index_uint' ? {} : o.getExtension(n) };
G0.gl = new Proxy(o, { get: (t, k) => F[k] || t[k] }); const S = g.sim, hud = g.hud; hud.w = 844; hud.h = 390; PF.small = true;
let drawn = 0;
const seed = () => { let s = 7; Mt.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; };
const go = pl => { seed(); const s = ev('freshState()'); for (const p of ev('PADS')) s.pads[p.id] = 1; s.stage = 60; s.kills = 60; s.shop.forEach(q => { q.o = q.h = 1; q.l = 25; }); s.camp = 1; s.seen = { pl: ['dawn', pl] }; ev('globalThis').__s = s; ev('__g.reset(__s)'); hud.modal = null; drawn = 0; };
const step = v => { S.p.safe = 9; S.p.hp = 9; hud.modal = null; g.input = v; g.step(1 / 30, v); }, draw = () => { if (!drawn) { drawn = 1; step({ x: 0, z: 0 }); } g.gfx.shT = 1e15; PF.dirty = true; g.view.render(1688, 780); return PF.stats; };
const idx = (b, T) => new T(b.buffer, b.byteOffset, b.length / T.BYTES_PER_ELEMENT);
/* 一段索引 → 一個三角形一個三角形的頂點（位置、法線、顏色都算進去） */
const tri = (vb, st, I, a, n, len = st) => { const out = []; for (let i = a; i < a + n; i++) out.push(Buffer.from(vb.buffer, vb.byteOffset + I[i] * st, len).toString('latin1')); return out; };
const camp = () => { const c = g.view.live; A.ok(c && c.own.length, '沒有營地'); return c; };

test('營地接成一大片：每一塊的三角形跟沒接的時候一模一樣', () => {
  for (const pl of ['ship', 'volc', 'wood']) {
    PF.join = true; go('spa'); draw(); go(pl); draw(); const a = camp().own.map(m => { if (!m.bq) return null; const vb = live.get(m.bq.vb), I = idx(live.get(m.bq.eb), Uint32Array); return [tri(vb, m.bq.st, I, m.q0, m.ct).join('|'), m.q3 ? tri(vb, m.bq.st, I, m.q2, m.sn || m.ct).join('|') : '', m.ct]; });
    PF.join = false; go('spa'); draw(); go(pl); draw(); const b = camp().own; A.equal(a.length, b.length); let n = 0; b.forEach((m, i) => { if (!a[i]) return; const st = m.sm ? 20 : 36, vb = live.get(m.vb), I = idx(live.get(m.eb), Uint16Array); A.equal(a[i][2], m.ct); A.equal(a[i][0], tri(vb, st, I, 0, m.ct).join('|'), pl + ' 第 ' + i + ' 塊'); if (a[i][1]) A.equal(a[i][1], tri(vb, st, I, 0, m.ct).join('|')); n++; }); console.log('# ' + pl + '：' + b.length + ' 塊，接了 ' + n); A.ok(n > b.length * .8, '只有 ' + n + ' 塊'); PF.join = true;
  }
});

test('湊到一半，有一件突然變成一大群：這組不做、照舊畫，之後其他的會重新湊好', () => {
  const SL = PF.sl, F = () => { S.p.safe = 9; S.p.hp = 9; hud.modal = null; g.step(1 / 60, { x: 0, z: 0 }); draw(); }; go('volc'); hud.w = 844; hud.h = 390; const M = ev('MAP'); S.p.x = S.p.px = M.beast[0]; S.p.z = S.p.pz = M.beast[1] + 7; let hit = null;
  for (let i = 0; i < 600 && !hit; i++) { F(); if (SL.rj) SL.rj = null; SL.nap = 0; const n = g.gfx.rigs.length, was = new Set(g.gfx.meshes.filter(m => m.qv && !m.rg && !m.bq && m.rs > 12)); for (let k = 0; k < 40 && !SL.rj; k++) SL.step(SL.G, 0); if (!SL.rj) continue;
    SL.rj.next(); SL.rj.next(); const L = [...was].filter(m => m.qv), keep = L.map(m => m.qv), made = PF.rig.made; for (const m of L) m.qv = null; for (let k = 0; k < 60 && SL.rj; k++) SL.step(SL.G, 0); A.ok(!SL.rj, '沒有停下來'); A.equal(PF.rig.made, made, '做出了壞的一組'); A.equal(g.gfx.rigs.length, n); A.ok(L.every(m => !m.rg && m.vb && m.eb), '還要能照舊畫'); A.ok(!PF.rig.stop && !SL.bad, '整個被關掉了 ' + SL.bad); L.forEach((m, j) => { if (j) m.qv = keep[j]; }); hit = L; hit.made = made; }
  A.ok(hit, '沒有遇到湊組的時候'); for (let i = 0; i < 120; i++) { F(); SL.nap = 0; SL.step(SL.G, 8); } A.ok(PF.rig.made > hit.made, '之後沒有再湊'); A.ok(!hit[0].rg, '丟掉的那件還是照舊畫'); A.ok(hit.filter(m => m.rg).length > 10, '其他的有湊起來');
  for (const R of g.gfx.rigs) for (const m of R.L) if (m.qv) { const vb = live.get(R.vb), I = idx(live.get(R.eb), Uint16Array), c = R.sm ? 15 : 36; A.equal(tri(vb, R.st, I, m.rq[0], m.ct, c).join('|'), tri(new Uint8Array(m.qv), R.sm ? 20 : 36, m.qx[0], 0, m.qx[0].length, c).join('|')); }
});
test('剛走到王旁邊：半秒內就湊好，不會一直超過 160 次', () => { go('ship'); hud.w = 844; hud.h = 390; const M = ev('MAP'), SL = PF.sl, F = v => { S.p.safe = 9; S.p.hp = 9; hud.modal = null; g.step(1 / 60, v); draw(); const c = PF.stats.calls; SL.step(SL.G, 2); return c; }; S.p.x = S.p.px = M.home ? M.home[0] : 0; S.p.z = S.p.pz = M.home ? M.home[1] : 0; for (let i = 0; i < 200; i++) F({ x: 0, z: 0 }); S.p.x = S.p.px = M.beast[0]; S.p.z = S.p.pz = M.beast[1] + 7; let late = 0, mx = 0; for (let i = 0; i < 180; i++) { const c = F({ x: 0, z: 0 }); mx = Math.max(mx, c); if (i >= 40 && c > 160) late++; } console.log('# 剛到最多 ' + mx + ' 次，40 格以後超過的 ' + late + ' 格'); A.equal(late, 0); });
const fight = (w, h) => { hud.w = w; hud.h = h; const M = ev('MAP'), SL = PF.sl; S.p.x = S.p.px = M.beast[0]; S.p.z = S.p.pz = M.beast[1] + 7; let C = 0, T = 0, n = 0; for (let i = 0; i < 1500; i++) { const b = S.b; if (i >= 200 && b.st === 'enter') b.st = 'on'; if (b.st === 'on') b.hp = b.max; const dx = (b.x ?? M.beast[0]) - S.p.x, dz = (b.z ?? M.beast[1]) + 2.6 * b.size - S.p.z, d = Math.hypot(dx, dz); step(d > .7 ? { x: dx / d, z: dz / d } : { x: Math.sin(i / 20) * .4, z: 0 }); if (i % 5) continue; const s = draw(); if (i > 1000) { C = Math.max(C, s.calls); T = Math.max(T, s.tris); n++; } SL.nap = 0; SL.step(SL.G, 60); } A.ok(n > 50); return [C, T]; };
test('打王：橫拿直拿都在 160 次、25 萬個三角形以內', () => { go('ship'); for (const [w, h] of [[844, 390], [390, 844]]) { const [c, t] = fight(w, h); console.log('# ' + w + '×' + h + ' 最多 ' + c + ' 次、' + (t | 0) + ' 個'); A.ok(c <= 160 && t <= 250000, c + ' ' + t); } });
test('湊成一組的：每件的三角形、影子那份、號碼都對', () => {
  A.ok(g.gfx.rigs.length > 0, '沒有湊出任何一組'); let k = 0; for (const R of g.gfx.rigs) { const vb = live.get(R.vb), I = idx(live.get(R.eb), Uint16Array), src = R.sm ? 20 : 36, cmp = R.sm ? 15 : 36; for (const m of R.L) { const q = new Uint8Array(m.qv); A.equal(tri(vb, R.st, I, m.rq[0], m.ct, cmp).join('|'), tri(q, src, m.qx[0], 0, m.qx[0].length, cmp).join('|')); if (m.rq[3]) { const X = m.qx[1] || m.qx[0]; A.equal(tri(vb, R.st, I, m.rq[2], X.length, cmp).join('|'), tri(q, src, X, 0, X.length, cmp).join('|')); } for (let i = m.rq[0]; i < m.rq[0] + m.rq[1]; i++) A.equal(R.sm ? vb[I[i] * 20 + 15] : new Float32Array(vb.buffer, vb.byteOffset + I[i] * 40 + 36, 1)[0], m.ri); k++; } } A.ok(k > 20, '只有 ' + k + ' 件');
});
test('一直搬營地：顯示卡裡的緩衝區不會越積越多', () => { const sum = () => { let t = 0; for (const b of live.values()) t += b ? b.length : 0; return t; }, R = []; for (let r = 0; r < 3; r++) { for (const pl of ['ship', 'volc', 'wood', 'ruin']) { go(pl); draw(); draw(); } R.push(sum()); A.ok(g.gfx.bqs.length > 0 && g.gfx.bqs.every(B => B.own === camp()), '舊營地沒有丟掉'); } A.ok(R[2] < R[0] * 1.03, R.join(' → ')); });
test('關掉（PERF.join = false）就是原本的畫法', () => { PF.join = false; go('ruin'); draw(); go('spa'); draw(); A.equal(g.gfx.bqs.length, 0); PF.join = true; });
test('溢光那張圖：深度先要 24 位的，裝置不給才換回 16 位', () => {
  const T = { DEPTH_STENCIL: 34041, DEPTH_STENCIL_ATTACHMENT: 33306, DEPTH_COMPONENT16: 33189, DEPTH_ATTACHMENT: 36096, FRAMEBUFFER_COMPLETE: 36053 };
  for (const ok of [true, false]) { const st = [], at = new Map(); const gl = new Proxy({}, { get: (t, k) => k in T ? T[k] : k === 'renderbufferStorage' ? (a, f) => st.push(f) : k === 'framebufferRenderbuffer' ? (a, p, b, r) => { r ? at.set(p, r) : at.delete(p); } : k === 'checkFramebufferStatus' ? () => !ok && at.has(33306) ? 36061 : 36053 : /^[A-Z_0-9]+$/.test(k) ? 1 : () => ({}) });
    const G = { gl, pBExt: 1, bloomOn: true }; ev('Gfx').prototype.bloomInit.call(G, 64, 64); A.deepEqual(st, ok ? [34041] : [34041, 33189]); A.deepEqual([...at.keys()], ok ? [33306] : [36096]); A.ok(G._sfbo.r); }
});
