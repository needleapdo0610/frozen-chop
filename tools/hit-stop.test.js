'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { execFileSync } = require('child_process');

const D = path.join(__dirname, '..');

function run(mode) {
  let seed = 0x12345678;
  Math.random = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Date.now = () => 1798500000000;
  const h = require('./headless')(D);
  const g = h.ev('__g'), ART = h.ev('ART'), MAP = h.ev('MAP');
  const save = h.ev('freshState()');
  save.stage = 0;
  save.seen = { ...(save.seen || {}), move: 1, wbtn: 1, home: 1 };
  save.set = { ...(save.set || {}), snd: false, auto: false, fxTrail: mode.includes('fx'), fxParts: mode.includes('fx'), fxBloom: mode.includes('fx') };
  g.reset(save);
  const S = g.sim, V = g.view;
  S.p.x = MAP.beast[0]; S.p.z = MAP.beast[1] + 3.8;

  let artCalls = 0, visualFrames = 0, damage = 0, kills = 0, simTime = 0;
  const original = ART.hitStop;
  ART.hitStop = function (...args) {
    const r = original.apply(this, args);
    artCalls++;
    return mode.startsWith('off') ? 0 : r;
  };
  const oe = S.ev.bind(S);
  S.ev = (e, d) => { if (e === 'hit' && d) damage += d.d; return oe(e, d); };
  const ok = S.killBeast.bind(S);
  S.killBeast = function (...args) { kills++; return ok.apply(this, args); };
  const os = S.step.bind(S);
  S.step = (dt, inp) => { simTime += dt; return os(dt, inp); };

  const seconds = 12;
  let frames = 0;
  while (simTime < seconds - 1e-8 && frames < seconds * 180) {
    frames++;
    g.hud.modal = null; g.hud.panel = null;
    if (S.b.st === 'on' && S.b.hp === S.b.max && S.b.max > 12) S.b.hp = 12;
    const dx = MAP.beast[0] - S.p.x, dz = MAP.beast[1] + 3.8 - S.p.z, len = Math.hypot(dx, dz);
    g.input.x = len > .6 ? dx / len : 0;
    g.input.z = len > .6 ? dz / len : 0;
    g.step(1 / 60);
    if (V.vStop > 0) {
      visualFrames++;
      if (visualFrames <= 3) {
        const live = [S.p.swing, S.b.punch, V.bSqT];
        V.render(390, 844);
        assert.deepStrictEqual([S.p.swing, S.b.punch, V.bSqT], live);
        assert.ok(V.vStopPose, 'render captures a frozen pose');
      }
    }
  }
  const s = S.s;
  return {
    seconds: simTime, damage, kills, savedKills: s.kills, bossHp: S.b.hp,
    state: { x: S.p.x, z: S.p.z, hp: S.p.hp, combo: S.p.combo, stage: s.stage, meat: s.meat, coin: s.coin, boss: S.b.st, nextRandom: Math.random() },
    frames, artCalls, visualFrames,
  };
}

if (process.argv[2] === '--run') {
  process.stdout.write(JSON.stringify(run(process.argv[3])));
  process.exit(0);
}

const cache = {};
function replay(mode) {
  if (!cache[mode]) cache[mode] = JSON.parse(execFileSync(process.execPath, [__filename, '--run', mode], { encoding: 'utf8', timeout: 60000 }));
  return cache[mode];
}
function simulation(r) {
  const { seconds, damage, kills, savedKills, bossHp, state, frames } = r;
  return { seconds, damage, kills, savedKills, bossHp, state, frames };
}

test('visual hit stop does not change damage, kills, or simulation state', () => {
  const on = replay('on'), off = replay('off');
  assert.ok(on.artCalls > 0, 'hit stop was triggered');
  assert.ok(off.damage > 0 && off.kills > 0, 'replay dealt damage and killed beasts');
  assert.deepStrictEqual(simulation(on), simulation(off));
  assert.ok(on.visualFrames > off.visualFrames, 'hit stop still freezes the rendered animation');
});

test('particle and trail effects do not change the simulation', { skip: !require('fs').readFileSync(path.join(D, 'js/view.js'), 'utf8').includes('this.fxArcs') }, () => {
  const fx = replay('on-fx'), off = replay('off');
  assert.deepStrictEqual(simulation(fx), simulation(off));
});
