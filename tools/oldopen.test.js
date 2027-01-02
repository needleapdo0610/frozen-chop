// 舊玩家第一次打開：管家等視窗看完才買，花了多少說真的數字；獸骨換成永久加成也說清楚。node --test tools/oldopen.test.js
'use strict';
require('./dice.js');
const { test } = require('node:test'), assert = require('node:assert'), path = require('path');
const { ev } = require('./headless.js')(path.join(__dirname, '..')); const g = ev('__g'), PADS = ev('PADS'), sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
const old = (o = {}) => { const s = JSON.parse(JSON.stringify(ev('freshState()'))); for (const p of PADS) if (!p.fac && p.id !== 'gate2') s.pads[p.id] = 1; for (const k of ['dmg', 'spd', 'price', 'bag', 'val']) s.up[k] = 20; Object.assign(s, { kills: 200, stage: 81, best: 81, time: 9000, coin: 5e6, meat: 5e6, wood: 3e5, bone: 900, camp: 1, ...o }); s.set = { ...s.set, auto: true }; delete s.seen.tm; delete s.seen.tmb; delete s.conv; return s; };
const open = s => { ev('globalThis').__s = s; g.hud.modal = null; ev('__g.reset(__s)'); return g.sim; }, tick = () => g.step(1 / 30, { x: 0, z: 0 }), until = (f, n = 900) => { let i = 0; for (; i < n && !f(); i++) tick(); return i < n; }, hello = () => g.hud.modal && g.hud.modal.k === 'hello';
const row = t => g.hud.modal.L.find(q => q[1].includes(t));

test('視窗按掉以前，管家一毛都不花', () => {
  const S = open(old()), c = S.s.coin, w = S.s.wood; assert.ok(until(hello), '視窗有出來'); assert.ok(row('管家等你看完'), '有說管家在等'); assert.ok(!row('一樣都沒少')); assert.match(row('收入變慢了')[2], /升級和建築都在/);
  for (let i = 0; i < 300; i++) tick(); assert.ok(S.s.coin >= c, '銀魚幣 ' + c + ' → ' + S.s.coin); assert.ok(S.s.wood >= w * .99, '木材 ' + w + ' → ' + S.s.wood); assert.equal(S.butlerOn, false);
});
test('按掉以後馬上開始買，說的錢跟真的花掉的一樣', () => {
  const S = open(old()); until(hello); const o = S.spend; let real = 0; S.spend = function (c, n, ...a) { if (c === 'coin' && this.tmA && this.tmA.on) real += n; return o.call(this, c, n, ...a); };
  g.hud.modal = null; let A = null; assert.ok(until(() => { if (S.tmA && S.tmA.z) A = { ...S.tmA }; return A && !S.tmA; }), '有收尾'); delete S.spend; assert.ok(real > 0 && Math.abs(A.c - real) < 1, A.c + ' / ' + real); assert.equal(S.butlerOn, true);
  const t = g.hud.toasts.find(q => /^管家花 /.test(q.s)); assert.ok(t, '有講'); assert.ok(t.s.includes(ev('fmt')(A.c)), t.s);
});
test('搬過營地：獸骨換了幾級，視窗說的跟存檔一樣', () => {
  const s = old({ bone: 2400 }); s.perk = { pdmg: 5, pval: 3 }; const S = open(s); assert.ok(until(hello)); const n = sum(S.s.perk); assert.ok(n > 8); assert.ok(S.s.bone < 2400); assert.match(row('獸骨換成永久加成')[2], new RegExp('^8 → ' + n + ' 級'));
});
test('沒搬過的人獸骨留著，也不提', () => { const S = open(old({ camp: 0, bone: 300 })); assert.ok(until(hello)); assert.equal(S.s.bone, 300); assert.ok(!row('獸骨')); });
test('視窗還沒看就關掉，下次講的數字一樣', () => { const S = open(old({ bone: 2400 })), s = JSON.parse(JSON.stringify(S.save())); assert.equal(s.seen.tm, 0); const T = open(s); assert.ok(until(hello)); assert.match(row('獸骨換成永久加成')[2], /^0 → /); void T; });
test('看過一次就不再等，也不再講', () => { const S = open(old()); until(hello); g.hud.modal = null; for (let i = 0; i < 600; i++) tick(); const s = JSON.parse(JSON.stringify(S.save())); assert.equal(s.seen.tm, 1); assert.equal(s.seen.tmb, undefined); const T = open(s); tick(); assert.equal(T.butlerOn, true); assert.equal(T.tmA, null); });
test('管家關著或還沒有管家：不提管家', () => { const s = old(); s.set.auto = false; open(s); assert.ok(until(hello)); assert.ok(!row('管家')); });
test('一直沒機會跳視窗：等一陣子管家就照常上工', () => { const S = open(old()); S.s.seen.tm = 0; const n = ev('CALM.news'); ev('globalThis').__n = n; ev('CALM.news = () => []'); try { const c = S.s.coin; assert.ok(until(() => { g.hud.modal = null; return S.s.coin < c * .9; }, 4500)); } finally { ev('CALM.news = __n'); } });
test('大門外不寫「帶了幾位客人」', () => { const src = require('fs').readFileSync(path.join(__dirname, '../js/pace.js'), 'utf8'); assert.match(src, /cg\.length > 1 && !\(typeof OW !== 'undefined' && OW\.has\(\) && OW\.dep\(S\.p\) >= 0\)/); });
test('視窗開著就把遊戲關掉：下次視窗再出現，一毛都沒花', () => {
  const S = open(old({ bone: 2400 })); assert.ok(until(hello)); for (let i = 0; i < 150; i++) tick(); const s = JSON.parse(JSON.stringify(S.save())); assert.equal(s.seen.tm, 0); const b = row('獸骨換成永久加成')[2];
  const T = open(JSON.parse(JSON.stringify(s))); assert.ok(until(hello), '視窗再出來'); assert.ok(row('管家等你看完')); assert.equal(row('獸骨換成永久加成')[2], b); assert.ok(T.s.coin >= s.coin, s.coin + ' → ' + T.s.coin); for (let i = 0; i < 90; i++) tick(); assert.ok(T.s.coin >= s.coin);
  g.hud.modal = null; tick(); tick(); assert.equal(T.s.seen.tm, 1); assert.ok(until(() => /^管家花 /.test((g.hud.toasts[0] || {}).s)), '按掉以後有講');
});
test('管家和獸骨排在視窗最上面', () => { open(old({ bone: 2400 })); assert.ok(until(hello)); assert.match(g.hud.modal.L[0][1], /管家/); assert.match(g.hud.modal.L[1][1], /獸骨/); });
test('第一次搬營地：獸骨那一句等名牌收掉才開始，留大約五秒', () => {
  const s = old({ camp: 0, bone: 3000 }); s.seen = Object.assign({}, s.seen, { tm: 1 }); s.stage = 60; s.kills = 60; const S = open(s); for (let i = 0; i < 30; i++) tick(); g.hud.modal = null; S.boneGain = () => 2000; assert.ok(S.migrate()); delete S.boneGain; let on = 0, bad = 0, seen = false, seenB = 0;
  for (let i = 0; i < 900; i++) { tick(); if (g.hud.modal) g.hud.modal = null; const q = g.hud.toasts[0], me = q && /^獸骨換成永久加成/.test(q.s); if (me) seen = true; if (me && (g.hud.title || g.hud.pcB) && q.t > -2.9) bad++; if (me && !g.hud.title && !g.hud.pcB) on++; if (i === 5) (g.hud.pcQ = g.hud.pcQ || []).push({ big: 1, i: 'up', a: '新玩法', b: '測試' }); if (g.hud.pcB) seenB = 1; } assert.ok(seen, '有這一句'); assert.ok(seenB, '中間有插一塊牌子'); assert.equal(bad, 0); assert.ok(on / 30 > 4 && on / 30 < 6.5, '看得到 ' + (on / 30).toFixed(1) + ' 秒');
});
test('說明視窗還沒看過就先搬營地：獸骨那一句一樣等收掉才開始', () => {
  const s = old({ camp: 0, bone: 3000 }); s.stage = 60; s.kills = 60; s.seen = Object.assign({}, s.seen, { tm: 0 }); const S = open(s); S.boneGain = () => 2000; assert.ok(S.migrate()); delete S.boneGain; let on = 0;
  for (let i = 0; i < 1200; i++) { tick(); if (g.hud.modal && i % 90 === 89) g.hud.modal = null; const q = g.hud.toasts[0]; if (q && /^獸骨換成永久加成/.test(q.s) && !g.hud.title && !g.hud.modal && !g.hud.pcB) on++; } assert.ok(on / 30 > 4 && on / 30 < 6.5, '看得到 ' + (on / 30).toFixed(1) + ' 秒');
});
