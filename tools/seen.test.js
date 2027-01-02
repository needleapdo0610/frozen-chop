// 站到哪裡都看得到主角；菜刀只在打王時放千層切，而且真的比較會打王；通知不會跑出 undefined。node --test tools/seen.test.js
'use strict';
require('./dice.js');
const { test } = require('node:test'), assert = require('node:assert'), path = require('path');
const { ev, V, camp } = require('./headless.js')(path.join(__dirname, '..')); const g = ev('__g'), CW = ev('CampWorld');
const IDS = Object.keys(ev('LAYOUTS')).filter(i => ev('LAYOUTS')[i].gates), land = () => { for (const k in V) { const v = V[k]; if (v && Array.isArray(v.items) && v.duck) return v; } };

test('走得到的地上沒有長著大石頭；會擋到人的地標都會蹲', () => {
  let cut = 0, duck = 0; assert.ok(IDS.length >= 10);
  for (const id of IDS) {
    camp(id); const l = land(); assert.ok(l, id);
    for (const q of l.items) {
      const o = l.top(q); if (o.cut) cut++; if (q.duck) duck++; if (q.duck) continue;
      let t = 0; for (let d = 1; d < o.n; d++) for (const e of [-.8, 0, .8]) if (CW.dGround(l.L, q.x + e * o.w, q.z - d) < 0) t = d; assert.ok(!t || o.h < 2.4, id + ' ' + q.k + ' 高 ' + o.h.toFixed(1) + ' 擋住北邊 ' + t + ' 公尺');
    }
  }
  assert.ok(cut > 0 && duck > 0, '拿掉 ' + cut + ' 個、會蹲 ' + duck + ' 個');
});
test('走到後面地標蹲下，走開站起來', () => {
  camp('dawn'); const l = land(), q = l.items.find(a => a.duck); assert.ok(q); const S = g.sim, go = z => { let t = 100; l.dkT = t; for (let i = 0; i < 90; i++) l.duck({ look: { x: q.x, z }, sim: S, t: t += 1 / 30 }); return q.dk; };
  assert.ok(go(q.z - 4) * q.tp.h < 1.2, '蹲到 ' + (q.dk * q.tp.h).toFixed(1)); assert.ok(go(q.z + 8) > .98, '站回 ' + q.dk);
});
test('菜刀：附近沒有王就放亂斬，王在旁邊才放千層切，放到一半不換', () => {
  const A = ev('ABL'), R = ev('ARM'), S = { p: { x: 0, z: 0, rage: 0 }, s: {} }, f0 = R.foes; const cow = i => ({ x: 9 + i * .5, z: 1, hp: 9 }), king = { beast: 1, gap: () => 2 };
  try { R.foes = () => [king]; assert.equal(A.crowd(S), false); R.foes = () => [0, 1].map(cow); S.p.rage = 5; assert.equal(A.crowd(S), true, '牛還沒圍上來也是亂斬'); R.foes = () => [king]; assert.equal(A.crowd(S), true, '同一次大招不換'); S.p.rage = 0; assert.equal(A.crowd(S), false); R.foes = () => [king, ...[0, 1, 2, 3].map(cow)]; assert.equal(A.crowd(S), false, '王在旁邊就打王'); } finally { R.foes = f0; }
});
test('菜刀選「打王」打王比較快，一樣守住二十秒', () => {
  const run = pk => { const mr = Math.random; let q = 40503; Math.random = () => { q |= 0; q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    try { const s = JSON.parse(JSON.stringify(ev('freshState()'))); for (const p of ev('PADS')) s.pads[p.id] = 1; Object.assign(s, { stage: 100, kills: 100, time: 9999 }); Object.assign(s.up, { dmg: 60, spd: 14, crit: 20, adm: 60 }); s.ult = { blade: 1 }; s.abp = { blade: pk }; ev('globalThis').__s = s; const S = ev('new Sim(__s, () => 0)'); S.s.set.auto = false; ev('ABL').force = 2; S.setWep('blade'); S.recalc(); const M = ev('MAP'), K = []; let on = 0, t0 = 0;
      for (let t = 0; t < 700 && K.length < 6; t += 1 / 30) { const p = S.p, B = S.b, w = ev('Lay').way(p, M.beast[0] + .5, M.beast[1] + 3 * (B.size || 1) + .8, S.s.pads), dx = w[0] - p.x, dz = w[1] - p.z, l = Math.hypot(dx, dz); p.hp = S.st.php; const o = B.info.boss && B.st === 'on'; if (o && !on) t0 = t; if (on && !o) K.push(t - t0); on = o; if (!B.info.boss && B.st === 'on') B.hp = Math.min(B.hp, B.max * .02); S.step(1 / 30, l > .5 ? { x: dx / l, z: dz / l } : { x: 0, z: 0 }); } return K; } finally { Math.random = mr; ev('ABL').force = undefined; } };
  const a = run('a'), b = run('b'), m = L => L.reduce((x, y) => x + y, 0) / L.length; assert.ok(a.length >= 4 && b.length >= 4, a.length + ' ' + b.length); assert.ok(m(b) <= m(a) * 1.03, '打王 ' + m(b).toFixed(1) + ' 秒，打一群 ' + m(a).toFixed(1) + ' 秒'); assert.ok(Math.min(...b) >= 19.9, '最快 ' + Math.min(...b).toFixed(1));
});
test('蓋好設施，最近的通知不會寫 undefined', () => {
  camp('dawn'); g.hud.toasts = []; for (const p of ev('PADS')) for (const e of ['build', 'hire']) { try { g.on(e, { id: p.id, icon: p.icon || 'up' }); } catch (x) { if (!/undefined|null/.test(x.message)) throw x; } } const N = JSON.stringify([g.hud.toasts, g.hud.note, g.hud.log]); assert.ok(!/"s":"undefined"|^undefined/.test(N)); assert.ok(g.hud.toasts.every(q => q.s !== undefined && q.s !== 'undefined'));
});
