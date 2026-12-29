'use strict';
/* Writes tools/fixtures/save-60m.json: the save of the guide bot (tools/bot.js) after 60 minutes of game time.
   Deterministic: Math.random is a seeded mulberry32 (same generator as tools/progress.test.js) and the clock is fixed
   (tools/perf-clock.js: Date.now() and new Date() return one instant, the same calendar date in UTC, Taipei and Kiritimati),
   both installed before the game files load. Usage: node tools/make-save-fixture.js [seed] [out] */
const SEED = +(process.argv[2] || 1), OUT = process.argv[3] || require('path').join(__dirname, 'fixtures', 'save-60m.json');
let q = SEED * 7919 + 13;
Math.random = () => { q |= 0; q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
require('./perf-clock.js').pinClock(); /* fixed wall clock: save() stamps s.t = Date.now(), outfits.js reads new Date() */
const fs = require('fs');
const { Sim, Bot } = require('./bot.js');
const sim = new Sim(null, () => { }), bot = new Bot(sim);
for (let t = 0; t < 60 * 60; t += 1 / 30) sim.step(1 / 30, bot.input(1 / 30));
const json = JSON.stringify(sim.save());
fs.mkdirSync(require('path').dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, json + '\n');
console.log('seed ' + SEED + ' -> ' + OUT + ': ' + Buffer.byteLength(json) + ' bytes, stage ' + sim.s.stage + ', workers ' + sim.workers.length + ', fighters ' + sim.fighters.length);
