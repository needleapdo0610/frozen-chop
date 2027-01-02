'use strict';
require('./dice.js');
/* PR2: substep count, no slow-motion, hitstop, collider grid equals brute force, cols() rebuild count */
const test = require('node:test'), assert = require('node:assert');
const X = require('./bot.js');
const { Sim, Bot } = X;

function frame(dt, o = {}) {
  const calls = [];
  const g = Object.create(Game.prototype);
  g.view = { stop: o.stop || 0, slow: o.slow || 0, update() { } };
  g.hud = { modal: null, panel: null, calm: 0, update() { } };
  g.sim = { s: { seen: {}, conv: 0 }, step(h) { calls.push(h); }, goal() { return null; } };
  g.input = { x: 0, z: 0 };
  Game.prototype.step.call(g, dt);
  return calls;
}
const sum = a => a.reduce((x, y) => x + y, 0);

test('substeps: 60 FPS and 30 FPS run one Sim.step, long frames run two that cover the whole dt', () => {
  assert.equal(frame(1 / 60).length, 1);
  assert.equal(frame(1 / 30).length, 1);
  assert.equal(frame(0.0333).length, 1);
  for (const dt of [0.034, 0.05, 0.067, 0.08, 0.1, 0.25]) {
    const c = frame(dt), want = Math.min(dt, .1);
    assert.ok(c.length <= 2, 'dt ' + dt + ' steps ' + c.length);
    assert.ok(Math.abs(sum(c) - want) < 1e-9, 'dt ' + dt + ' simulated ' + sum(c));
    for (const h of c) assert.ok(h <= 1 / 20 + 1e-9, 'dt ' + dt + ' step ' + h);
  }
  const c = frame(0.067);
  assert.equal(c.length, 2);
  assert.ok(c.every(h => h <= 0.067 / 2 + 1e-9));
  const d = frame(0.1);
  assert.equal(d.length, 2);
  assert.ok(d.every(h => Math.abs(h - 0.05) < 1e-9));
});

test('hitstop and slow-motion scale sim time exactly as before', () => {
  for (const dt of [1 / 60, 1 / 30, 0.05, 0.1]) {
    const stop = frame(dt, { stop: .05 }), slow = frame(dt, { slow: 1 });
    assert.ok(Math.abs(sum(stop) - dt * .06) < 1e-12, 'hitstop dt ' + dt);
    assert.ok(Math.abs(sum(slow) - dt * .4) < 1e-12, 'slow dt ' + dt);
    const left = dt * .06, n = Math.ceil(left * 40 - 1e-6);
    assert.equal(stop.length, n, 'hitstop step count unchanged at dt ' + dt);
    for (const h of stop) assert.ok(Math.abs(h - left / n) < 1e-12);
  }
});

function lateSim() {
  const sim = new Sim(null, () => { });
  const bot = new Bot(sim);
  for (let t = 0; t < 60 * 60; t += 1 / 30) sim.step(1 / 30, bot.input(1 / 30));
  return { sim, bot };
}

function bruteOut(S, w, tx, tz, dx, dz, m) {
  const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  for (const c of S.cols()) { const q = dist(w.x, w.z, c[0], c[1]), r = c[2] + .15; if (q < r && q > .01 && dist(tx, tz, c[0], c[1]) > r) { const nx = (w.x - c[0]) / q, nz = (w.z - c[1]) / q, sd = (dx * nz - dz * nx) > 0 ? 1 : -1; w.x = c[0] + nx * r + nz * sd * m * .8; w.z = c[1] + nz * r - nx * sd * m * .8; } }
}
function brutePlayer(S, p, r) {
  const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  for (const c of S.cols()) { const d = dist(p.x, p.z, c[0], c[1]), q = c[2] + r; if (d < q && d > .001) { p.x = c[0] + (p.x - c[0]) / d * q; p.z = c[1] + (p.z - c[1]) / d * q; } }
}

test('spatial grid resolves worker and player collisions exactly like the full scan', () => {
  const { sim } = lateSim();
  const C = sim.cols();
  assert.ok(C.length > 20, 'late game colliders ' + C.length);
  let seed = 12345, hits = 0;
  const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 4000; i++) {
    const c = C[Math.floor(rnd() * C.length)];
    const x = rnd() < .7 ? c[0] + (rnd() - .5) * (c[2] * 3 + 1) : (rnd() - .5) * 140;
    const z = rnd() < .7 ? c[1] + (rnd() - .5) * (c[2] * 3 + 1) : (rnd() - .5) * 140;
    const a = rnd() * Math.PI * 2, m = .02 + rnd() * .3;
    const dx = Math.cos(a), dz = Math.sin(a);
    const tx = rnd() < .5 ? x + dx * 2 : c[0], tz = rnd() < .5 ? z + dz * 2 : c[1];
    const w1 = { x, z }, w2 = { x, z };
    bruteOut(sim, w1, tx, tz, dx, dz, m);
    sim.pushOut(w2, tx, tz, dx, dz, m);
    assert.ok(w1.x === w2.x && w1.z === w2.z, 'worker mismatch at ' + x + ',' + z + ': ' + JSON.stringify([w1, w2]));
    if (w1.x !== x || w1.z !== z) hits++;
    const p1 = { x, z }, p2 = { x, z };
    brutePlayer(sim, p1, .35);
    sim.pushPlayer(p2, .35);
    assert.ok(p1.x === p2.x && p1.z === p2.z, 'player mismatch at ' + x + ',' + z);
  }
  assert.ok(hits > 200, 'enough collisions exercised: ' + hits);
});

test('cols() rebuilds at most 5 times in 600 late-game ticks, and follows a newly built tower', () => {
  const { sim, bot } = lateSim();
  sim.cols();
  const b0 = sim.colBuilds || 0;
  for (let i = 0; i < 600; i++) sim.step(1 / 30, bot.input(1 / 30));
  const n = (sim.colBuilds || 0) - b0;
  assert.ok(n <= 5, 'rebuilds ' + n);
  const s = new Sim(null);
  s.s.pads.tower = 0; s.cols();
  const before = s.cols().length;
  s.s.pads.tower = 1; s.time += 1; /* tune.js memoizes cols() per sim tick */
  assert.ok(s.cols().length > before, 'tower colliders appear without a pad-count change');
});
