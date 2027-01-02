'use strict';
require('./dice.js');
/* Perf regression gate (npm run perf:fast). Hard gates are deterministic counts and sizes only; wall-clock
   timings and heap are printed as telemetry and never fail the run.
   Math.random and the clock (tools/perf-clock.js) are fixed before the game files load, so every run replays the same 600 ticks. */
const SEED = 1;
let q = SEED * 7919 + 13;
Math.random = () => { q |= 0; q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
require('./perf-clock.js').pinClock();
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const { Sim, Bot } = require('./bot.js');

const FIXTURE = path.join(__dirname, 'fixtures', 'save-60m.json');
const TICKS = 600, DT = 1 / 30;
const SAVE_MAX_BYTES = 16384;
/* Entity budgets, from the game's own caps (see PR description):
   flyers: fly() only pushes while flyers.length < 160.
   items: drop() merges into an existing item once items.length > 170, so at most 171.
   logs: dropLog() merges once logs.length > 90, so at most 91.
   workers: sum of the role maxima in roleCount(): miner 5, smith 3, courier 3, hauler 8, runner 4, waiter 4,
     jack 6, stoker 1, porter 6, cashier 3 = 43.
   fighters: acnt = 4 + level, level max 26, so 30.
   recruits and street customers: each spawner stops at length < 6. */
const CAPS = { flyers: 160, items: 171, logs: 91, workers: 43, fighters: 30, recruits: 6, cust: 6 };
/* Informational only: outcome of replaying the fixture for 600 ticks with the guide bot and SEED
   (sha256 of the canonical save JSON). A difference is logged, never failed. */
const OUTCOME = { stage: 66, workers: 40, fighters: 8, sha256: '47c30038a9c71a2a4c39205f266f4fcec5e25b56cb34ddf5f4ca65cf885c76ab' };

const loadFixture = () => JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
const canon = o => Array.isArray(o) ? o.map(canon) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, canon(o[k])])) : o;
const digest = s => crypto.createHash('sha256').update(JSON.stringify(canon(s))).digest('hex');
const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];

function replay(measure) {
  q = SEED * 7919 + 13; /* restart the seeded stream so every replay is independent of earlier tests */
  const sim = new Sim(loadFixture(), () => { }), bot = new Bot(sim);
  const peak = {};
  const track = () => { for (const k in CAPS) peak[k] = Math.max(peak[k] || 0, (sim[k] || []).length); };
  const ms = new Float64Array(TICKS);
  track();
  for (let i = 0; i < TICKS; i++) {
    const inp = bot.input(DT);
    const t0 = measure ? process.hrtime.bigint() : 0;
    sim.step(DT, inp);
    if (measure) ms[i] = Number(process.hrtime.bigint() - t0) / 1e6;
    track();
  }
  return { sim, peak, ms };
}

/* Hard guard: the replay must not depend on the machine time zone. Child processes replay the fixture under three
   zones and print their digest; all three must agree. A child (PERF_TZ_CHILD=1) only prints its digest. */
const TZS = ['UTC', 'Asia/Taipei', 'Pacific/Kiritimati'];
if (process.env.PERF_TZ_CHILD === '1') {
  const { sim } = replay(false);
  process.stdout.write('REPLAY_DIGEST ' + digest(sim.save()) + '\n');
} else {
  test('fixture: the 60-minute save stays within the save size budget', () => {
    const bytes = Buffer.byteLength(JSON.stringify(loadFixture()));
    assert.ok(bytes <= SAVE_MAX_BYTES, 'fixture save ' + bytes + ' bytes > ' + SAVE_MAX_BYTES);
  });

  test('replay: save size and entity caps hold through 600 ticks from the 60-minute fixture', () => {
    const heap0 = process.memoryUsage().heapUsed;
    const { sim, peak, ms } = replay(true);
    for (const k in CAPS) assert.ok(peak[k] <= CAPS[k], k + ' peaked at ' + peak[k] + ' > ' + CAPS[k]);
    const heap1 = process.memoryUsage().heapUsed;
    const saveMs = []; let bytes = 0, text = '';
    for (let i = 0; i < 20; i++) { const t0 = process.hrtime.bigint(); text = JSON.stringify(sim.save()); saveMs.push(Number(process.hrtime.bigint() - t0) / 1e6); }
    bytes = Buffer.byteLength(text);
    assert.ok(bytes <= SAVE_MAX_BYTES, 'save after replay ' + bytes + ' bytes > ' + SAVE_MAX_BYTES);
    const sorted = Array.from(ms).sort((a, b) => a - b), sv = saveMs.slice().sort((a, b) => a - b);
    const f = v => v.toFixed(3);
    console.log('# perf telemetry (log only, never fails):');
    console.log('#   sim.step ms over ' + TICKS + ' ticks: P50 ' + f(pct(sorted, .5)) + '  P95 ' + f(pct(sorted, .95)) + '  Max ' + f(sorted[sorted.length - 1]));
    console.log('#   save()+JSON.stringify ms: P50 ' + f(pct(sv, .5)) + '  Max ' + f(sv[sv.length - 1]) + '  size ' + bytes + ' bytes (budget ' + SAVE_MAX_BYTES + ')');
    console.log('#   heap delta over replay: ' + ((heap1 - heap0) / 1048576).toFixed(2) + ' MiB (heapUsed ' + (heap1 / 1048576).toFixed(1) + ' MiB)');
    console.log('#   peak entities: ' + Object.keys(CAPS).map(k => k + ' ' + peak[k] + '/' + CAPS[k]).join(', '));
  });

  test('bot consistency: two replays of the fixture with the fixed seed agree; the recorded outcome is logged only', () => {
    const runs = [replay(false), replay(false)].map(({ sim }) => { const s = sim.save(); return { stage: s.stage, workers: sim.workers.length, fighters: sim.fighters.length, sha256: digest(s) }; });
    assert.deepEqual(runs[1], runs[0], 'two replays in one process disagree');
    /* Soft: gameplay changes land often, so a different outcome is reported, never failed. */
    const diff = Object.keys(OUTCOME).filter(k => runs[0][k] !== OUTCOME[k]).map(k => k + ' expected ' + OUTCOME[k] + ' actual ' + runs[0][k]);
    console.log(diff.length ? '# outcome vs recorded OUTCOME (info only, never fails): differs: ' + diff.join('; ') : '# outcome vs recorded OUTCOME (info only, never fails): matches (stage ' + OUTCOME.stage + ', workers ' + OUTCOME.workers + ', fighters ' + OUTCOME.fighters + ', sha256 ' + OUTCOME.sha256.slice(0, 16) + ')');
  });

  test('time zone: the replay digest is the same under UTC, Asia/Taipei and Pacific/Kiritimati', async () => {
    const digests = await Promise.all(TZS.map(tz => new Promise((resolve, reject) => {
      cp.execFile(process.execPath, [__filename], { env: { ...process.env, TZ: tz, PERF_TZ_CHILD: '1' } }, (err, stdout, stderr) => {
        const m = /REPLAY_DIGEST ([0-9a-f]{64})/.exec(stdout);
        if (err || !m) reject(new Error('child TZ=' + tz + ' failed: ' + (err && err.message) + '\n' + stdout + stderr));
        else resolve(m[1]);
      });
    })));
    console.log('# replay digest by time zone: ' + TZS.map((tz, i) => tz + ' ' + digests[i]).join(', '));
    for (let i = 1; i < digests.length; i++) assert.equal(digests[i], digests[0], 'TZ=' + TZS[i] + ' digest ' + digests[i] + ' differs from TZ=' + TZS[0] + ' digest ' + digests[0]);
  });
}
