/* 砍到天荒地凍 — 走路也攻擊、照自己的射程出手（autohit.js）。放在所有武器零件後面、main.js 前面。
   使用者 12-31：只要身邊有怪物就會攻擊，不管有沒有在走路；稻草人判定範圍太小；遠距離攻擊在範圍內就自動攻擊。
   傷害、出手快慢都沒有動。這裡只管「身體朝哪裡、從多遠開始、稻草人什麼時候開打」。 */
'use strict';
const AH = {
  /* 自己會轉身的，或是不用面對怪的：照原本 */ SELF: { kite: 1, whis: 1, ball: 1, sled: 1 },
  /* 小怪：從真的打得到的距離開始揮。沒列的照 wild.js */ R: { spear: 4.4, twin: 2.2, axe: 3.2 },
  own(W) { return !!(this.SELF[W.id] || W.name === '冰刀鞋'); },
  far(W) { return !!W.far || W.kind === 'thrust' || W.reach >= 4.2; },
  /* 要面對怪才射得出去的（冰弓、霜杖）。其他的對小怪本來就走著也打得到，不要讓身體跟著轉來轉去 */ needs(W) { return !!W.far && !W.arm && W.kind !== 'gun'; },
  turn: a => Math.atan2(Math.sin(a), Math.cos(a)),
  /* 離巨獸（或稻草人）身體邊緣多遠 */
  gap(p, B, s) { const x = p.x - B[0], z = p.z - B[1], d = Math.hypot(x, z) || .01; return d - 1 / Math.hypot(x / d / (2.5 * s), z / d / (3 * s)); },
  /* 寶箱的「攻擊距離」，對小怪也算 */
  wildR(W, q) { const R = Math.max(q.R, AH.R[W.id] || 0); return W.W0 ? R * W.reach / W.W0.reach : R; },
  _t: { x: 0, z: 0, small: 0 },
  /* 現在打得到、最該打的那一隻；沒有就回 null */
  at(S, W) {
    const p = S.p, T = AH._t, w = S.wld; if (w && w.on) { let b = null, bd = W.arm ? W.reach : AH.wildR(W, WILD.area(W)); if (w.st === 'fight') { const v = Math.hypot(p.vx, p.vz); let sc = 1e9; for (const c of w.C) { if (c.t < 0 || c.st === 'dead') continue; const x = c.x - p.x, z = c.z - p.z, l = Math.hypot(x, z) || .01, d = l - c.r; if (d >= bd) continue; /* 走路時先打前面的，免得一直回頭；盯住的那隻不輕易換 */ const k = d - (c === w.tg ? 3 : 0) + (v > 1 && AH.far(W) ? 3 * (1 - (x * p.vx + z * p.vz) / l / v) : 0); if (k < sc && AH.see(S, c.x, c.z)) { sc = k; b = c; } } } w.tg = b; if (!b) return null; T.x = b.x; T.z = b.z; T.small = 1; return T; }
    const b = S.b, B = MAP.beast, g = b.st === 'on' ? AH.gap(p, B, b.size) : 99, l = Math.hypot(B[0] - p.x, B[1] - p.z) || 1; if (g < W.reach + .2 && (g < 3 || AH.see(S, p.x + (B[0] - p.x) / l * g, p.z + (B[1] - p.z) / l * g))) { T.x = B[0]; T.z = B[1]; /* 開局的牛也是走這裡，牠們很小隻 */ T.small = b.size < .4 ? 1 : 0; return T; }
    for (const h of [S.hd, S.ow]) { /* 牛群（simple、openwild）：它們自己挑好的那隻 */ const t = h && h.tg; if (t && t.x !== undefined && !(t.hp <= 0) && Math.hypot(t.x - p.x, t.z - p.z) < W.reach + 1.2 && AH.see(S, t.x, t.z)) { T.x = t.x; T.z = t.z; T.small = 1; return T; } } return null;
  },
  /* 走路時身體朝哪：w 是走的方向。打獸王一直側著身對牠；打小怪只有冰弓、霜杖要轉。
     怪在正後方時慢慢轉回走的方向，不會倒著跑 */
  body(S, w) {
    const W = S.wep(); if (AH.own(W) || S.p.stun > 0) return w; const t = AH.at(S, W); if (!t || t.small && !AH.needs(W)) return w; const d = AH.turn(Math.atan2(t.x - S.p.x, t.z - S.p.z) - w), a = Math.abs(d), M = AH.far(W) ? 3.2 : 1.75;
    return w + (a <= M ? d : Math.sign(d) * M * (Math.PI - a) / (Math.PI - M));
  },
  /* 畫面看得到的才打。沒有畫面（測試）就當作看得到 */
  see(S, x, z) { const g = S._eye; if (!g || !g.VP) return true; const q = g.project(x, .8, z); return Math.abs(q[0]) < 1 && Math.abs(q[1]) < 1; },
  /* 稻草人：1＝開打，-1＝收攤，0＝不變。跟打巨獸一樣，武器打得到就開打，走著也算 */
  dummy(S, D, W, q, d, mv, dt) {
    const p = S.p, b = S.b, king = b.st === 'on' && AH.gap(p, MAP.beast, b.size) < W.reach, same = S.region(p.x, p.z) === S.region(q[0], q[1]);
    if (D.on) { D.still = mv ? 0 : D.still + dt; if (D.still > .3 || d < DMY.NEAR && !mv) D.card = 1; return d > Math.max(DMY.NEAR + .5, W.reach + 1.5) || p.stun > 0 || !same || king && mv ? -1 : 0; }
    if (king || p.stun > 0 || S.F && S.F.ride) { D.still = 0; return 0; } D.still = d < DMY.NEAR && !mv ? D.still + dt : 0; if (D.still > .25) { D.card = 1; return 1; }
    if (AH.gap(p, q, DMY.SIZE) < W.reach - .05 && same && !p.hand && !(p.rage > 0) && AH.see(S, q[0], q[1])) { D.card = 0; return 1; } return 0;
  },
  /* 練習場的大卡片：停下來才跳。直放手機卡片在上面，站遠的時候會蓋住稻草人，先看牠頭上的計分板就好，走近一點才跳 */
  card(H, D) { return !!(D.vis = AH._card(H, D) ? 1 : 0); },
  _card(H, D) { if (!D.card) return false; const p = H.sim.p, q = DMY.at; if (!(H.h > H.w) || !q || !H.P || Math.hypot(p.x - q[0], p.z - q[1]) < DMY.NEAR + .5) return true; const y = H.P(q[0], 3.6, q[1])[1]; return !(y < H.h * (D.vis ? .31 : .35)); /* 差一點點就別一直開開關關 */ },
  /* 滾雪球：推著走、還沒碰到的時候，從大雪球上捏一小顆丟過去（捏掉的會變小，總共打的一樣多） */
  flick(S, p, A, c, W, dt) {
    A.fk = (A.fk || 0) - dt; if (A.fk > 0 || c.rage || A.boom > 0 || A.q < .9) return; const f = ARM.near(S, p.x, p.z, W.reach + .8)[0]; if (!f || f.gap(A.x, A.z) - A.r < .5) return;
    const q = Math.min(.5, A.q * .3), h = f.at(p.x, p.z); A.fk = .7; A.q -= q; A.toss = { a: [A.x, A.r + .3, A.z], b: h, t: 0, r: .3 }; ARM.pay(S, f, q, { k: .8, soft: 1, free: 1 }); ARM.say(S, W, 'mob', { x: h[0], z: h[2] + .3, r: .4 });
  },
};
globalThis.AH = AH;
if (typeof View !== 'undefined') { const o = View.prototype.render; View.prototype.render = function (...a) { this.sim._eye = this.g; return o.apply(this, a); }; }
