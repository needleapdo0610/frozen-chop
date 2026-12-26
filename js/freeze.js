/* ===== 冰封巨獸：補給「冰封巨獸」的畫面和聲音。規則在 sim.js（b.ice 還剩幾秒） ===== */
(() => {
  if (typeof View !== 'undefined') {
    const P = View.prototype, db = P.drawBeast, on = P.on;
    P.drawBeast = function (vis) {
      const S = this.sim, b = S.b; if (!(b.ice > 0)) { this.icT = undefined; return db.call(this, vis); }
      /* 時間停在被凍住的那一刻，身上罩一層冰色 */
      const t = this.t, k = { sh: b.sh, shM: b.shM, atk: b.atk, punch: b.punch, lean: b.lean }; if (this.icT === undefined) this.icT = t; const end = b.ice < 1.1, jit = end ? Math.sin(t * 70) * .05 * (1.1 - b.ice) : 0;
      Object.assign(b, { sh: b.sh > 0 ? b.sh : 1, shM: b.sh > 0 ? b.shM : 1, atk: 0, punch: 0, lean: jit }); this.t = this.icT; try { db.call(this, vis); } finally { this.t = t; Object.assign(b, k); }
      const G = this.g, M = this.M, X = this.x, s = b.size, a0 = t - this.icT, up = a0 < .3 ? 1.25 * Math.sin(a0 / .3 * 1.9) / Math.sin(1.9) : 1, B = MAP.beast;
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + .17, f = Math.cos(a), low = f > .45 ? .55 : f > -.2 ? 1 : 1.25, h = (.9 + (i * .618 % 1) * .7) * low; X.reset().move(B[0] + Math.sin(a) * 2.5 * s + jit, -.1, B[1] + f * 2.8 * s).ry(a).rx(.22 + (i % 3) * .1).scale(1.15 * s * up * (.8 + h * .4), 2.1 * s * h * up, 1.15 * s * up * (.8 + h * .4)); G.draw(M.spike, X, .82, 1, 1.1, end ? .35 + .3 * Math.sin(t * 24) : .22); }
      G.dec(B[0], .04, B[1], 4.6 * s, 4.6 * s, 0, 0, .7, .93, 1, .55); if (Math.random() < .4) { const a = Math.random() * TAU; this.part({ x: B[0] + Math.sin(a) * 2.8 * s, y: 1 + Math.random() * 3.5 * s, z: B[1] + Math.cos(a) * 3 * s, vy: -.5, k: 10, s: .2 + Math.random() * .18, c: [.86, .97, 1], a: .8, life: .9 }); }
    };
    P.on = function (e, d) {
      if (e === 'supply' && d.id === 'icy') { const B = MAP.beast; this.text(B[0], 5.6, B[1] + 2.4, '冰封！傷害 ×1.5', '#a5ecff', 34, 1.5); this.cam.shake = Math.max(this.cam.shake, .5); this.ringT = { x: B[0], z: B[1] + 1, t: this.t }; this.burst(B[0], 2.4, B[1] + 1.8, 36, () => { const a = Math.random() * TAU, v = 3 + Math.random() * 5; return { vx: Math.cos(a) * v, vy: 1 + Math.random() * 4, vz: Math.sin(a) * v * .7, k: 10, s: .4 + Math.random() * .6, c: [.88, .97, 1], a: .85, life: .8, grow: 1.2 }; }); return; }
      if (e === 'iceOut') { const B = MAP.beast; this.text(B[0], 5.2, B[1] + 2.6, '冰碎了！', '#d6f6ff', 34, 1.1); this.cam.shake = Math.max(this.cam.shake, .9); this.knock = Math.max(this.knock, 1.2); this.ringT = { x: B[0], z: B[1] + 2, t: this.t }; this.burst(B[0], 2.6, B[1] + 1.6, 64, () => { const a = Math.random() * TAU, v = 4 + Math.random() * 9; return { vx: Math.cos(a) * v, vy: 3 + Math.random() * 8, vz: Math.sin(a) * v * .7 + 1.5, k: 12, s: .22 + Math.random() * .45, c: Math.random() < .5 ? [.55, .86, 1] : [.92, .98, 1], life: 1.1, g: 14, rot: Math.random() * 6 }; }); return; }
      return on.call(this, e, d);
    };
  }
  if (typeof Sound !== 'undefined') { const P = Sound.prototype, o = P.play; P.play = function (e, d) {
    if (e === 'supply' && d && d.id === 'icy') { if (this.ok('icy', .3)) { this.noise(900, 5200, .45, .28, 1.4); [784, 1047, 1568, 2093, 3136].forEach((f, i) => this.tone(f, f * 1.01, .3, .11, 'triangle', .05 + i * .06)); this.tone(160, 60, .4, .4); } return; }
    if (e === 'iceOut') { if (this.ok('icO', .3)) { this.noise(6000, 600, .55, .5); [2637, 2093, 3136, 1568].forEach((f, i) => this.tone(f, f * .55, .28, .13, 'triangle', i * .035)); this.tone(130, 38, .45, .6); } return; }
    return o.apply(this, arguments);
  }; }
})();
