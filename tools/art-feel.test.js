'use strict';
require('./dice.js');
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const D = path.join(__dirname, '..');

function loadArt(env = {}) {
  const box = {
    Math, Date, performance: { now: () => 0 },
    matchMedia: env.reduceMotion ? () => ({ matches: true }) : () => ({ matches: false }),
    LAUNCH: env.launch,
  };
  box.window = box;
  vm.createContext(box);
  const src = fs.readFileSync(path.join(D, 'js', 'art.js'), 'utf8');
  vm.runInContext(src + '; globalThis.__ART = ART;', box);
  return box.__ART;
}

test('hitStop returns 40-80ms scaled by combo/super and respects cooldown', () => {
  const ART = loadArt();
  const a = ART.hitStop(0, 0.045, { combo: 0, sup: false, calm: false, now: 1.0, last: 0 });
  assert.ok(a >= 0.04 && a <= 0.08, 'normal hitStop in 40-80ms: ' + a);
  const b = ART.hitStop(0, 0.045, { combo: 25, sup: true, calm: false, now: 1.0, last: 0 });
  assert.ok(b > a && b <= 0.08, 'combo+super hitStop stronger and <= 80ms: ' + b);
  const cd = ART.hitStop(0, 0.05, { combo: 5, sup: false, calm: false, now: 1.05, last: 1.0 });
  assert.equal(cd, 0, 'cooldown prevents back-to-back hitStop stacking');
});

test('hitStop and screenShake respect prefers-reduced-motion and LAUNCH.calm', () => {
  const artCalm = loadArt({ launch: { calm: true } });
  assert.equal(artCalm.isCalm(), true);
  assert.equal(artCalm.hitStop(0, 0.06, { combo: 20, sup: true, now: 2.0, last: 0 }), 0);
  assert.equal(artCalm.shake(0, 0.4, { combo: 20 }), 0);

  const artSys = loadArt({ reduceMotion: true });
  assert.equal(artSys.isCalm(), true);
  assert.equal(artSys.hitStop(0, 0.06, { combo: 10, sup: false, now: 2.0, last: 0 }), 0);
  assert.equal(artSys.shake(0, 0.4, { combo: 10 }), 0);
});

test('squashAndStretch compresses Y then rebounds elastically while preserving volume', () => {
  const ART = loadArt();
  const impact = ART.squash(0.035, 1.0, false);
  assert.ok(impact.sy < 0.9, 'compresses Y on impact: ' + impact.sy);
  assert.ok(impact.sx > 1.04 && impact.sz > 1.04, 'expands X/Z on impact');
  assert.ok(Math.abs(impact.sx * impact.sy * impact.sz - 1) < 0.03, 'approx volume preserving');

  const rebound = ART.squash(0.145, 1.0, false);
  assert.ok(rebound.sy > 1.01, 'rebounds to slight stretch: ' + rebound.sy);

  const settled = ART.squash(0.5, 1.0, false);
  assert.equal(settled.sx, 1);
  assert.equal(settled.sy, 1);
  assert.equal(settled.sz, 1);

  const calm = ART.squash(0.035, 1.0, true);
  assert.ok(Math.abs(1 - calm.sy) < Math.abs(1 - impact.sy) * 0.5, 'reduced amplitude in calm mode');
});

test('screenShake scales with combo and clamps cleanly', () => {
  const ART = loadArt();
  const s0 = ART.shake(0, 0.12, { combo: 0, calm: false });
  const s1 = ART.shake(0, 0.12, { combo: 30, calm: false });
  const sMax = ART.shake(0.8, 0.9, { combo: 50, calm: false });
  assert.ok(s1 > s0, 'combo amplifies shake slightly');
  assert.ok(sMax <= 1.15, 'shake clamped');
});
