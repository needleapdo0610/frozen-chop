// 每一個會蓋住遊戲的視窗，手機直橫、iPad 直橫、電腦都打開一次，真的去按，證明回得去玩。node --test tools/exit.test.js
'use strict';
require('./dice.js');
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'); const D = process.env.GAME || path.join(__dirname, '..');
const { ev, camp } = require('./headless.js')(D), g = ev('__g'), H = g.hud, CHEST = ev('CHEST'), NAV = ev('NAV');
const any = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === 'width' ? 40 : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : any(), apply: () => any(), set: () => true }), C = any();
const SIZES = [[390, 844, '手機直'], [320, 568, '小手機直'], [844, 390, '手機橫'], [667, 375, '小手機橫'], [820, 1106, 'iPad 直'], [1180, 746, 'iPad 橫'], [1280, 720, '電腦']];
camp('dawn', 1); const S = g.sim; Object.assign(S.s.seen, { ch: 2, mn: 1, big: 1, pl17: 1, move: 1 }); S.s.time = 50; /* 別的通知先不要自己跳出來 */ S.b.st = 'dead'; S.b.t = 1e9; let size = SIZES[0];
const go = sec => { for (let i = 0; i < sec * 10; i++) { S.b.st = 'dead'; S.b.t = 1e9; S.s.time = 50; S.s.fit.q = S.s.fit.gq = null; g.step(.1, { x: 0, z: 0 }); H.draw(C, size[0], size[1], 1); } };
const clear = () => { H.modal = null; H.panel = null; H.k = 0; H.nwq = []; H.title = null; H.dn = H.hold = H.press = null; if (H.rd) H.rd.run = H.rd.sum = null; }, free = () => !H.modal && !H.panel;
const top = (x, y) => [...H.hits].reverse().find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
/* 手指按得到的點：按鈕中間；整片的背景就找一個沒被蓋住的地方 */
const spot = q => { const [w, h] = size, P = [[.5, .5], [.5, .02], [.02, .5], [.98, .5], [.5, .98], [.02, .02], [.98, .02]]; for (const [a, b] of P) { const x = q.x + q.w * a, y = q.y + q.h * b; if (x > 2 && y > 2 && x < w - 2 && y < h - 2 && top(x, y) === q) return [x, y]; } return null; };
const press = (x, y) => { H.down(x, y); go(.1); H.up(x, y); go(.5); };
const btn = id => { const q = H.hits.find(a => a.id === id); return q && spot(q); };
/* 一顆一顆按，每次都重新打開；回得去就給那顆的名字。刪進度那幾顆不碰 */
const SKIP = /^(wipe|save|bak|back|new|vol|snd)/, FIRST = /^(go|mx|rx|rbye|rok|wcl|helok|conv|fitx|close|x$|fx$)/;
const way = open => { clear(); open(); go(.9); assert.ok(!free(), '沒有打開'); const L = H.hits.map((q, i) => ({ id: q.id, i, full: q.w > size[0] * .95 && q.h > size[1] * .95, p: q.fn && spot(q) })).filter(q => q.p && !SKIP.test(q.id || '')).sort((a, b) => a.full - b.full || FIRST.test(b.id || '') - FIRST.test(a.id || '')); const J = JSON.stringify(S.save());
  for (const q of L) { clear(); open(); go(.9); press(...q.p); if (free()) return q.id || (q.full ? '旁邊' : '第 ' + q.i + ' 顆'); } return null; };

const OUT = ev('OUTFIT'), AUR = ev('AUR'), B = ev('BOONS');
const MODAL = {
  chest: () => CHEST.show(H, 'chest'), use: () => { H.modal = { k: 'use', cur: 'coin' }; }, set: () => { H.modal = { k: 'set' }; }, quest: () => { H.modal = { k: 'quest' }; }, pace: () => { H.modal = { k: 'pace' }; },
  map: () => ev('MM').open(H), fish: () => ev('FISHY').show(H), fit: () => OUT.open(H), fitNew: () => { H.modal = { k: 'fitNew', q: [OUT.LIST[0].id], g: [], id: OUT.LIST[0].id, t: H.t }; },
  boon: () => { S.s.pick = 1; S.s.offer = B.slice(0, 3).map(q => q.id); H.openBoon(); }, neww: () => { H.modal = { k: 'neww', w: ev('WEAPONS')[1] }; }, off: () => { H.modal = { k: 'off', o: { t: 7200, m: 10, c: 10, w: 10 } }; },
  conv: () => { S.s.conv = 1; H.modal = { k: 'conv' }; }, hello: () => { H.modal = { k: 'hello', L: [['up', '多了東西', '去看看']] }; }, mnmoved: () => { H.modal = { k: 'mnmoved' }; }, wild: () => { H.modal = { k: 'wild', t: 0 }; }, wildR: () => { H.modal = { k: 'wildR', d: { L: 3, best: 3, kills: 9, why: 'home' } }; },
  aurnew: () => { H.modal = { k: 'aurnew', d: { n: 2 } }; }
};
test('原始碼裡的每一種視窗都在這裡測到', () => { const K = new Set(); for (const f of fs.readdirSync(D + '/js')) for (const m of fs.readFileSync(D + '/js/' + f, 'utf8').matchAll(/modal = \{ k: '(\w+)'/g)) K.add(m[1]); assert.deepEqual([...K].filter(k => !MODAL[k]), [], '新的視窗要加進 exit.test.js'); });
for (const z of SIZES) test(z[2] + ' ' + z[0] + 'x' + z[1] + '：每個視窗都回得去', () => { size = z; const bad = [], how = []; for (const k in MODAL) { let r = null; try { r = way(MODAL[k]); } catch (e) { r = null; how.push(k + '!' + e.message); } how.push(k + ':' + r); if (!r) bad.push(k); } if (process.env.SHOW) console.log(z[2], how.join('　')); assert.deepEqual(bad, []); });
test('選單的每一頁都關得掉', () => { for (const z of [SIZES[0], SIZES[2], SIZES[5]]) { size = z; const bad = [], how = []; for (const G of NAV.GROUPS) for (const p of G.pages.filter(p => NAV.shown(p, S))) { const r = way(() => NAV.go(H, p.key)); how.push(p.key + ':' + r); if (!r) bad.push(p.key); } if (process.env.SHOW) console.log(z[2], how.join('　')); assert.ok(how.length >= 5, how.join()); assert.deepEqual(bad, []); } });
const RD = ev('RD'), raw = () => CHEST.of(S).raw, at = (x, z) => { S.p.x = S.p.px = x; S.p.z = S.p.pz = z; S.p.vx = S.p.vz = 0; }, tap = id => { const p = btn(id); assert.ok(p, size[2] + ' 按不到 ' + id + '，有 ' + H.hits.map(q => q.id).join(' ')); press(...p); }, run = () => { let n = 0; while (H.rd.run && n++ < 90) go(1); assert.ok(H.rd.sum, '沒有結果頁'); go(1.2); };
for (const z of SIZES) test('寶箱 ' + z[2] + '：餵之前、餵完、沒有魚、單把武器那頁都走得掉', () => {
  size = z; const q = CHEST.spot(S); clear(); raw().f = 30; CHEST.show(H, 'chest'); go(.6); assert.ok(H.modal); tap('rbye'); assert.ok(free(), '餵之前'); assert.equal(S.chPg, 0);
  CHEST.show(H, 'chest'); go(.6); const c = H.hits.find(a => a.id === 'rbye'), a = H.hits.find(a => a.id === 'rall'); assert.ok(c.w >= 44 && c.h >= 44); assert.ok(c.y + c.h < a.y - 40, '離「全部餵完」太近'); assert.ok(z[1] - c.y < 480, '太高，拇指搆不到 ' + (z[1] - c.y));
  for (let i = 0; i < 3; i++) { const p = [a.x + a.w / 2, a.y + a.h / 2]; H.down(...p); go(.1); H.up(...p); go(.1); } assert.ok(H.rd.run, '連點以後還在吃'); assert.ok(!H.hits.some(q => q.id === 'rbye' || q.id === 'rout')); assert.equal(RD.bye(H), false, '吃到一半不能走'); run(); tap('rbye'); assert.ok(free(), '結果頁'); assert.equal(H.rd.sum, null);
  raw().f = 0; CHEST.show(H, 'chest'); go(.6); tap('rgoplay'); assert.ok(free(), '沒有魚'); const o = RD.list(S)[0]; CHEST.show(H, 'chest', o); go(.6); tap('rx'); assert.ok(H.modal && H.rd.pg === 'main'); go(.5); tap('rbye'); assert.ok(free(), '單把武器那頁');
  CHEST.show(H, 'chest'); go(.6); const e = H.hits.find(q => q.id === 'rout'); assert.equal(!!e, z[0] > 780 || z[1] < 520 && z[0] > 620, '旁邊'); if (e) { press(...(H.hits.length && [z[0] * .12, z[1] * .5])); assert.ok(free(), '點旁邊'); }
  at(q[0], q[1] + 6); go(.5); at(q[0] + .5, q[1] + 1.5); go(.3); assert.ok(H.modal && H.modal.k === 'chest', '走過去會打開'); go(.5); tap('rbye'); go(6); assert.ok(free(), '還站在旁邊，不能自己又打開 ' + (H.modal && H.modal.k) + H.panel + ' ' + [S.p.x - q[0], S.p.z - q[1]]); at(q[0], q[1] + 6); go(.5); at(q[0] + .5, q[1] + 1.5); go(.3); assert.ok(H.modal, '走開再回來要打得開'); go(.5); tap('rbye');
});
test('叉叉整顆在卡片裡：離上邊和右邊一樣遠，不碰到第一排武器，橫放時讓開鏡頭缺口', () => {
  const s0 = H.safe, near = (a, b) => Math.abs(a - b) < .6; try { for (const z of SIZES) for (const r of z[0] > z[1] && z[1] < 520 ? [0, 59] : [0]) for (const pg of ['main', 'sum', 'w']) {
    size = z; clear(); H.safe = { t: 0, b: r ? 21 : 0, l: r, r }; raw().f = 30; CHEST.show(H, 'chest', pg === 'w' ? RD.list(S)[0] : undefined); if (pg === 'sum') { RD.go(H, 12); H.rd.run && RD.finish(H); } go(.6); const at = z[2] + ' ' + r + ' ' + pg, q = H.hits.find(a => a.id === (pg === 'w' ? 'rx' : 'rbye')); assert.ok(q, at); const k = z[1] < 520 && z[0] > z[1] * 1.2 ? 17 : 18, cx = q.x + 26, cy = q.y + 26;
    const P = H.hits.filter(a => a.fn === null && a.w > 250 && a.h > 180 && a.x <= cx && a.x + a.w >= cx && a.y <= cy).pop(); assert.ok(P, at + ' 找不到卡片'); const up = cy - k - P.y, rt = P.x + P.w - cx - k; assert.ok(near(up, rt) && up >= 9, at + ' 上 ' + up + ' 右 ' + rt); assert.equal(q.w, 52); assert.ok(cx + k <= z[0] - r, at + ' 被缺口擋到');
    if (pg === 'main') { const c = H.hits.filter(a => /^rw\d/.test(a.id || '')).sort((a, b) => a.y - b.y)[0]; assert.ok(c.y + 4 - 7 >= cy + k + 1, at + ' 碰到武器的牌子'); }
  } } finally { H.safe = s0; clear(); }
});
test('寶箱開著的通知：營地的消息等關掉再講；要馬上講的不蓋到上面那條、標題和叉叉', () => {
  const s0 = H.safe, hitR = (a, b) => a[0] < b[0] + b[2] - .5 && b[0] < a[0] + a[2] - .5 && a[1] < b[1] + b[3] - .5 && b[1] < a[1] + a[3] - .5; try { for (const z of SIZES) for (const r of z[0] > z[1] && z[1] < 520 ? [0, 59] : [0]) for (const pg of ['main', 'sum', 'w']) {
    size = z; clear(); H.cal = null; H.safe = { t: 0, b: r ? 21 : 0, l: r, r }; raw().f = 30; CHEST.show(H, 'chest', pg === 'w' ? RD.list(S)[0] : undefined); if (pg === 'sum') { RD.go(H, 12); H.rd.run && RD.finish(H); } go(1); const at = z[2] + ' ' + r + ' ' + pg, tick = n => { for (let i = 0; i < n; i++) { H.update(.1); H.draw(C, size[0], size[1], 1); } }; H.toasts = []; H.cal = null; /* 從這裡起營地停住，只走畫面：別的消息不會插隊 */
    H.toast('三個隊員合成一個，力氣一樣大', 'pot'); assert.equal(H.toasts.length, 0, at + ' 營地的消息跳出來了'); H.toast('背包滿了，肉先放在地上等你', 'meat'); assert.equal(H.toasts.length, 1, at + ' 要緊的沒有馬上講'); tick(3); const n = H.ntR; assert.ok(n, at); assert.ok(n[0] >= r && n[0] + n[2] <= z[0] - 4 && n[1] >= 0, at + ' 跑出畫面 ' + n);
    const x = H.hits.find(a => a.id === (pg === 'w' ? 'rx' : 'rbye')); assert.ok(!hitR(n, [x.x + 8, x.y + 8, 36, 36]), at + ' 蓋到叉叉 ' + n); if (pg === 'main') { const b = H.hits.find(a => a.fn === null && a.h === 50); assert.ok(b && !hitR(n, [b.x, b.y, b.w, b.h]), at + ' 蓋到上面那條 ' + n); const c = H.hits.filter(a => /^rw\d/.test(a.id || '')); assert.ok(c.every(q => !hitR(n, [q.x, q.y, q.w, q.h])), at + ' 蓋到武器 ' + n); }
    assert.ok(H.cal.q.some(q => /三個隊員/.test(q.a[0])), at + ' 沒有排隊，會漏掉'); CHEST.hide(H); const say = []; for (let i = 0; i < 60; i++) { tick(1); const t = (H.toasts[0] || {}).s; if (t && say[say.length - 1] !== t) say.push(t); if (/三個隊員/.test(t)) break; } assert.match(say[say.length - 1] || '', /三個隊員/, at + ' 關掉以後沒有講，講了 ' + say + '；還在排 ' + H.cal.q.map(q => q.a[0]) + '；視窗 ' + (H.modal && H.modal.k));
  } } finally { H.safe = s0; H.cal = null; clear(); }
});
