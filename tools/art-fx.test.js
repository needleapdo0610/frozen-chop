'use strict';
require('./dice.js');
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const X = require('./bot.js');

const D = path.join(__dirname, '..');

function loadArt(env = {}) {
  const box = {
    Math, Date, Float32Array,
    innerWidth: env.mobile ? 390 : 1280,
    navigator: { maxTouchPoints: env.mobile ? 5 : 0 },
    PERF: { small: !!env.mobile },
    matchMedia: () => ({ matches: false }),
  };
  box.window = box;
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(D, 'js', 'art.js'), 'utf8') + '; globalThis.__ART = ART;', box);
  return box.__ART;
}

test('old chop-till-frozen-1 saves without FX fields load with platform defaults (mobile OFF)', () => {
  const artMob = loadArt({ mobile: true });
  const oldSet = { snd: true, auto: false };
  const mobSet = artMob.resolveFx(oldSet, true);
  assert.equal(mobSet.snd, true);
  assert.equal(mobSet.auto, false);
  assert.equal(mobSet.fxTrail, false, 'mobile fxTrail defaults OFF');
  assert.equal(mobSet.fxParts, false, 'mobile fxParts defaults OFF');
  assert.equal(mobSet.fxBloom, false, 'mobile fxBloom defaults OFF');

  const artDesk = loadArt({ mobile: false });
  const deskSet = artDesk.resolveFx(oldSet, false);
  assert.equal(deskSet.fxTrail, true, 'desktop fxTrail defaults ON');
  assert.equal(deskSet.fxParts, true, 'desktop fxParts defaults ON');
  assert.equal(typeof deskSet.fxBloom, 'boolean');
});

test('explicit user FX settings persist across Sim save/load and SaveCode round-trip', () => {
  const oldSave = { v: 1, stage: 5, meat: 120, set: { snd: true, auto: true } };
  const sim1 = new X.Sim(oldSave, () => {});
  assert.equal(typeof sim1.s.set.fxTrail, 'boolean');
  assert.equal(typeof sim1.s.set.fxParts, 'boolean');
  assert.equal(typeof sim1.s.set.fxBloom, 'boolean');

  for (const [k, value] of Object.entries({ fxTrail: false, fxParts: true, fxBloom: true })) Object.defineProperty(sim1.s.set, k, { value, writable: true, enumerable: true, configurable: true });
  const serialized = JSON.stringify(sim1.s);
  const sim2 = new X.Sim(JSON.parse(serialized), () => {});
  assert.equal(sim2.s.set.fxTrail, false);
  assert.equal(sim2.s.set.fxParts, true);
  assert.equal(sim2.s.set.fxBloom, true);
});

test('particle and meat chunk hard caps enforce bounds', () => {
  const ART = loadArt({ mobile: false });
  const capsDesk = ART.caps(false);
  const capsMob = ART.caps(true);
  assert.ok(capsDesk.parts > 0 && capsDesk.parts <= 160);
  assert.ok(capsMob.parts < capsDesk.parts, 'mobile particle cap tighter than desktop');
  assert.ok(capsDesk.meat > 0 && capsDesk.meat <= 200);
  assert.ok(capsMob.meat < capsDesk.meat, 'mobile meat cap tighter than desktop');

  const arr = [];
  for (let i = 0; i < capsMob.parts + 50; i++) ART.capPush(arr, { i }, capsMob.parts);
  assert.equal(arr.length, capsMob.parts, 'capPush never exceeds cap');
  assert.equal(arr[arr.length - 1].i, capsMob.parts + 49, 'keeps newest particles');
});

test('facial expression state reacts to hit, attack/mad, and idle', () => {
  const ART = loadArt();
  const hit = ART.expr(0.8, 0, false, false);
  assert.ok(hit.eyeScale > 1.15, 'eyes widen on hit');
  assert.ok(hit.mouth > 0.5, 'mouth opens on hit');

  const atk = ART.expr(0, 0.5, true, false);
  assert.ok(atk.browTilt > 0.25, 'brows furrow on attack/mad');

  const idle = ART.expr(0, 0, false, false);
  assert.equal(idle.eyeScale, 1);
  assert.equal(idle.mouth, 0);
});

test('all-off FX settings disable both shader FX gate (fxOn) and bloom FBO (bloomOn)', () => {
  const ART = loadArt({ isMobile: false });
  const off = ART.resolveFx({ fxTrail: false, fxParts: false, fxBloom: false });
  assert.equal(!!(off.fxTrail || off.fxParts || off.fxBloom), false);
  assert.equal(!!off.fxBloom, false);
  const oneOn = ART.resolveFx({ fxTrail: true, fxParts: false, fxBloom: false });
  assert.equal(!!(oneOn.fxTrail || oneOn.fxParts || oneOn.fxBloom), true);
});

test('default FX settings stay runtime-only until explicitly saved', () => {
  const sim = new X.Sim({ v: 1, stage: 5, set: { snd: true, auto: true } }, () => {});
  const saved = sim.save();
  for (const k of ['fxTrail', 'fxParts', 'fxBloom']) {
    assert.equal(typeof sim.s.set[k], 'boolean', k + ' has a runtime default');
    assert.equal(Object.prototype.hasOwnProperty.call(saved.set, k), false, k + ' default is not written to the save');
  }
});
