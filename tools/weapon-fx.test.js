'use strict';
require('./dice.js');
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const B = require('./bot.js');

const D = path.join(__dirname, '..');

/* Exact combat stats snapshot from main (983837d7) — PR C must NOT alter any damage, reach, or attack cadence */
const EXPECTED_STATS = {
  blade:  { dmg: 1.08, reach: 3.3,  every: 6,  sup: 1.8,  mine: 1.1,  ice: 1.35 },
  axe:    { dmg: 1.85, reach: 3.3,  every: 4,  sup: 1.7,  mine: 1,    ice: 1.2  },
  gun:    { dmg: 0.33, reach: 7.8,  every: 4,  sup: 1.7,  mine: 0.95, ice: 1    },
  spear:  { dmg: 1.2,  reach: 4.4,  every: 4,  sup: 1.7,    mine: 1,    ice: 1.05 },
  twin:   { dmg: 0.68, reach: 1.75, every: 8,  sup: 2,    mine: 1,    ice: 0.9  },
  hammer: { dmg: 1.6,  reach: 3.4,  every: 3,  sup: 1.6,  mine: 1,    ice: 2.4  },
  bow:    { dmg: 1.05, reach: 9.6,  every: 4,  sup: 1.7,  mine: 1,    ice: 0.8  },
  staff:  { dmg: 0.58, reach: 5.6,  every: 4,  sup: 1.6,  mine: 1,    ice: 1.1  },
  ball:   { dmg: 1.62, reach: 3.2,  every: 3,  sup: 1.45, mine: 1.24, ice: 1.25 },
  lid:    { dmg: 1.12, reach: 7.2,  every: 6,  sup: 1.8,  mine: 0.92, ice: 0.95 },
  rod:    { dmg: 1.72, reach: 5.2,  every: 3,  sup: 1.45, mine: 1.18, ice: 1    },
  fish:   { dmg: 1.55, reach: 2.2,  every: 7,  sup: 2,    mine: 1.1,  ice: 1.2  },
  pan:    { dmg: 1.5,  reach: 2,    every: 5,  sup: 1.8,  mine: 1.05, ice: 1.1  },
  stick:  { dmg: 1.52, reach: 2.3,  every: 4,  sup: 1.65, mine: 1.1,  ice: 1.15 },
  mochi:  { dmg: 2.2,  reach: 7,    every: 4,  sup: 1.5,  mine: 1.45, ice: 1.2  },
  skate:  { dmg: 1.7,  reach: 7.4,  every: 4,  sup: 1.6,  mine: 1.1,  ice: 1    },
  kettle: { dmg: 1.5,  reach: 6.2,  every: 3,  sup: 1.4,  mine: 1.05, ice: 0.95 },
  kite:   { dmg: 1.52, reach: 8.4,  every: 5,  sup: 1.7,  mine: 0.9,  ice: 0.9  },
  whis:   { dmg: 1.74, reach: 8.2,  every: 4,  sup: 1.6,    mine: 1.05, ice: 1    },
  sled:   { dmg: 1.32, reach: 2.4,  every: 7,  sup: 1.7,  mine: 1.05, ice: 1.1  },
};

function loadWfx(env = {}) {
  const box = {
    Math, Date, Float32Array,
    matchMedia: env.reduceMotion ? () => ({ matches: true }) : () => ({ matches: false }),
    LAUNCH: env.launch,
  };
  box.window = box;
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(D, 'js', 'art.js'), 'utf8'), box);
  vm.runInContext(fs.readFileSync(path.join(D, 'js', 'wfx.js'), 'utf8') + '; globalThis.__WFX = WFX; globalThis.__ART = ART;', box);
  return { WFX: box.__WFX, ART: box.__ART };
}

test('every weapon (all 20) has a complete WFX profile with valid hitstop/shake/trail/flash', () => {
  const { WFX } = loadWfx();
  assert.equal(B.WEAPONS.length, 20);
  for (const w of B.WEAPONS) {
    const p = WFX.profile(w.id);
    assert.ok(p, 'missing WFX profile for ' + w.id);
    assert.ok(p.stop >= 0.04 && p.stop <= 0.08, w.id + ' hitstop in 40-80ms: ' + p.stop);
    assert.ok(p.shake > 0 && p.shake <= 0.6, w.id + ' shake valid');
    assert.ok(p.flash >= 0.5 && p.flash <= 1.2, w.id + ' white hit flash valid');
    assert.ok(Array.isArray(p.col) && p.col.length === 3, w.id + ' color valid');
    assert.ok(typeof p.shape === 'string' && p.shape.length > 0, w.id + ' trail shape valid');
    for (const sw of [0, 0.1, 0.35, 0.7, 0.95, 1.0]) {
      const [rx, rz] = WFX.swing(w.id, sw);
      assert.ok(Number.isFinite(rx) && Number.isFinite(rz), w.id + ' swing finite at ' + sw);
    }
  }
});

test('WFX combat invariance: damage, reach, every, sup, mine, ice are 100% unchanged for all 20 weapons', () => {
  for (const w of B.WEAPONS) {
    const exp = EXPECTED_STATS[w.id];
    assert.ok(exp, 'unexpected weapon ' + w.id);
    for (const k of Object.keys(exp)) {
      assert.equal(w[k], exp[k], w.id + '.' + k + ' must remain unchanged');
    }
  }
});

test('WFX respects reduced-motion / calm and FX settings toggles (fxTrail, fxParts)', () => {
  const { WFX } = loadWfx({ launch: { calm: true } });
  const fakeView = {
    t: 2.0, lastStop: -9, stop: 0, cam: { shake: 0 }, bSqT: 9, bSqA: 0, shDir: [0, -1],
    fxArcs: [], fxMeats: [], parts: [], texts: [],
    sim: { s: { set: { fxTrail: false, fxParts: false, fxBloom: false } }, p: { x: 0, z: 0, combo: 10, rage: 0 }, b: { flash: 0 } },
    part(o) { this.parts.push(o); },
  };
  WFX.onHit(fakeView, 'hammer', { x: 0, z: -2, sup: true });
  assert.equal(fakeView.stop, 0, 'hitstop gated off in calm mode');
  assert.equal(fakeView.vStop || 0, 0, 'visual hitstop gated off in calm mode');
  assert.equal(fakeView.cam.shake, 0, 'shake gated off in calm mode');
  assert.equal(fakeView.fxArcs.length, 0, 'trail gated off when fxTrail=false');
  assert.equal(fakeView.parts.length, 0, 'particles gated off when fxParts=false');
});

test('WFX does not alter js/sim.js or js/weapons.js combat formulas (runtime Sim attack speed, dmg & reach unchanged)', () => {
  const s = B.freshState();
  s.own = {};
  for (const w of B.WEAPONS) s.own[w.id] = 1;
  const sim = new B.Sim(s, () => {});
  sim.s.wep = 'blade'; sim.recalc();
  const baseAspd = sim.st.aspd;
  const baseDmg = sim.st.dmg;
  assert.ok(baseAspd > 0 && baseDmg > 0);
  for (const w of B.WEAPONS) {
    sim.s.wep = w.id; sim.recalc();
    assert.equal(sim.wep().id, w.id);
    assert.equal(w.dmg, EXPECTED_STATS[w.id].dmg); assert.ok(sim.wep().dmg >= w.dmg);
    assert.ok(Math.abs(sim.wep().reach - ({ axe: 4.95, hammer: 5.1, spear: 6.82, staff: 7.392 }[w.id] || EXPECTED_STATS[w.id].reach)) < 1e-6, w.id + ' runtime reach'); /* 巨斧、破甲鎚實際打的範圍是表上的 1.5 倍 */
    assert.equal(sim.wep().every, EXPECTED_STATS[w.id].every);
    assert.equal(sim.st.aspd, baseAspd, w.id + ' must not alter player attack speed');
    assert.equal(sim.st.dmg, baseDmg, w.id + ' must not alter player base damage');
  }
});

test('damage pop scale is capped and same-target numbers merge, stagger, and fade past the live cap', () => {
  const { WFX } = loadWfx();
  assert.equal(WFX.POP.scaleCap, 1.12);
  assert.equal(WFX.POP.maxAlive, 8);
  assert.equal(WFX.popScale(1.38), 1.12);
  assert.equal(WFX.popScale(1.10), 1.10);
  assert.ok(WFX.popScale(1.32) <= 1.12);

  const mk = (x, z, raw, extra = {}) => ({ x, y: 2.5, z, s: String(raw), col: '#ff9642', size: 30, t: 0, life: 0.8, vx: 0, ...extra });

  const merged = { texts: [mk(0, 0, 10, { dmg: 1, raw: 10, t: 0.05, base: 22, cap: 22 * 1.28 }), mk(0.2, 0.1, 7, { size: 40 })] };
  const kept = WFX.limitPops(merged, 7, 22);
  assert.equal(merged.texts.length, 1, 'same-target hits inside the merge window combine');
  assert.equal(kept.raw, 17);
  assert.equal(kept.col, '#ff9642');
  assert.ok(kept.size <= 22 * 1.28);

  const stacked = { texts: [mk(0, 0, 10, { dmg: 1, raw: 10, t: 0.5, y: 2.5 }), mk(0.1, 0, 4, { y: 2.5 })] };
  WFX.limitPops(stacked, 4, 22);
  assert.equal(stacked.texts.length, 2, 'older same-target numbers outside the window stay separate');
  assert.ok(stacked.texts[1].y > 2.5, 'overlapping numbers are staggered vertically');

  const many = { texts: [] };
  for (let i = 0; i < 10; i++) many.texts.push(mk(i * 8, 0, i + 1, { dmg: 1, raw: i + 1, t: 0.4 - i * 0.01, life: 0.8 }));
  many.texts.push(mk(90, 0, 3, { t: 0 }));
  WFX.limitPops(many, 3, 22);
  const live = many.texts.filter(q => q.dmg);
  assert.ok(live.length > WFX.POP.maxAlive);
  const fading = live.filter(q => q.life <= q.t + 0.11);
  assert.ok(fading.length >= live.length - WFX.POP.maxAlive, 'oldest numbers fade early when over the cap');
  assert.ok(live.some(q => q.life > q.t + 0.2), 'newer numbers keep their lifetime');

  const grown = [{ dmg: 1, size: 60, cap: 28 }];
  WFX.clampPops(grown);
  assert.equal(grown[0].size, 28);
});
