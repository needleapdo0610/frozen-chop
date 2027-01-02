'use strict';
require('./dice.js');
/* PR7: global voice cap in js/sound.js. Minimal fake AudioContext: records sources, gain automation and disconnects. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');

function fakeAudio() {
  const A = { now: 1, sources: [], nodes: [], seq: 0 }; /* start past t=0: ok() treats a stored time of 0 as never played */
  const param = v => ({ value: v, ev: [], setValueAtTime(x, t) { this.ev.push(['set', x, t]); return this; }, linearRampToValueAtTime(x, t) { this.ev.push(['lin', x, t]); return this; }, exponentialRampToValueAtTime(x, t) { this.ev.push(['exp', x, t]); return this; }, setTargetAtTime(x, t) { this.ev.push(['tgt', x, t]); return this; }, cancelScheduledValues(t) { this.ev.push(['cancel', t]); return this; } });
  const node = kind => { const n = { kind, id: ++A.seq, out: [], disconnected: 0, connect(d) { this.out.push(d); return d; }, disconnect() { this.disconnected++; this.out.length = 0; } }; A.nodes.push(n); return n; };
  class Ctx {
    constructor() { this.sampleRate = 8000; this.state = 'running'; this.destination = node('destination'); A.ctx = this; }
    get currentTime() { return A.now; }
    resume() { this.state = 'running'; }
    createGain() { const n = node('gain'); n.gain = param(1); return n; }
    createBiquadFilter() { const n = node('biquad'); n.frequency = param(350); n.Q = param(1); return n; }
    createDynamicsCompressor() { return node('compressor'); }
    createBuffer(c, len, rate) { return { getChannelData: () => new Float32Array(len) }; }
    createOscillator() { return A.source(node('osc')); }
    createBufferSource() { return A.source(node('buffer')); }
  }
  A.source = n => {
    n.frequency = param(440); n.started = null; n.stopped = null; n.ended = false; n.onended = null;
    n.start = t => { n.started = t || 0; };
    n.stop = t => { t = t || 0; if (n.stopped === null || t < n.stopped) n.stopped = t; };
    A.sources.push(n); return n;
  };
  /* advance the clock; sources whose stop time passed fire onended like the browser does */
  A.advance = dt => { A.now += dt; for (const s of A.sources) if (!s.ended && s.stopped !== null && s.stopped <= A.now) { s.ended = true; if (s.onended) s.onended({ target: s }); } };
  A.live = () => A.sources.filter(s => !s.ended);
  A.gainOf = s => s.out[0] && (s.out[0].kind === 'gain' ? s.out[0] : s.out[0].out[0]);
  return { A, Ctx };
}

function load(src) {
  const { A, Ctx } = fakeAudio();
  const ctx = { window: { AudioContext: Ctx }, Math, console };
  vm.runInNewContext(src + '\n;globalThis.__Sound = Sound;', ctx);
  const s = new ctx.__Sound(); s.unlock();
  return { s, A };
}
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'sound.js'), 'utf8');

test('voice cap: a burst of 200 plays never leaves more than the cap sounding', () => {
  const { s, A } = load(SRC);
  for (let i = 0; i < 200; i++) s.tone(440, 440, 1, .2);
  const cap = s.voiceCap;
  assert.ok(cap >= 16 && cap <= 20, 'cap in 16..20, got ' + cap);
  const sounding = s.voices.filter(x => !x.st);
  assert.ok(sounding.length <= cap, 'sounding ' + sounding.length);
  assert.equal(sounding.length, cap);
  assert.equal(A.live().length, 200, 'stolen voices are still fading right after the burst');
  A.advance(.02);
  assert.equal(A.live().length, cap, 'after the fade only the cap is left');
});

test('voice cap: evicts the oldest voice and fades it out instead of cutting it', () => {
  const { s, A } = load(SRC);
  const cap = s.voiceCap;
  for (let i = 0; i < cap; i++) { s.tone(300 + i, 300 + i, 2, .2); A.advance(.01); }
  const first = A.sources[0], second = A.sources[1];
  s.noise(1000, 500, 2, .2);
  assert.ok(s.voices.find(x => x.src === first).st, 'oldest voice is stolen');
  assert.ok(!s.voices.find(x => x.src === second).st && !second.ended, 'next oldest keeps playing');
  const t = A.now;
  assert.ok(first.stopped > t && first.stopped <= t + .03, 'stolen voice stops a few ms later, stop at ' + first.stopped + ' now ' + t);
  const g = A.gainOf(first).gain.ev;
  const fade = g.filter(e => e[0] === 'lin' && e[1] <= .0001 && e[2] > t && e[2] <= t + .03);
  assert.ok(fade.length, 'stolen voice gain ramps to silence: ' + JSON.stringify(g));
  assert.equal(s.voices.filter(x => !x.st).length, cap);
});

test('every voice disconnects its own nodes when it ends', () => {
  const { s, A } = load(SRC);
  s.tone(440, 220, .1, .2); s.noise(1000, 500, .1, .2);
  const before = A.nodes.filter(n => n.disconnected).length;
  assert.equal(before, 0);
  A.advance(1);
  const voiceNodes = A.nodes.filter(n => n.kind === 'osc' || n.kind === 'buffer' || n.kind === 'gain' || n.kind === 'biquad');
  const own = voiceNodes.filter(n => n !== s.out);
  assert.ok(own.length >= 5);
  for (const n of own) assert.ok(n.disconnected >= 1, n.kind + ' #' + n.id + ' not disconnected');
  assert.equal(s.out.disconnected, 0, 'shared output stays connected');
  assert.equal(A.live().length, 0);
  assert.equal((s.voices || []).length, 0, 'voice list is empty after all ended');
});

test('stolen voices also disconnect after their fade ends', () => {
  const { s, A } = load(SRC);
  for (let i = 0; i < 60; i++) s.tone(440, 440, 1, .2);
  A.advance(2);
  for (const n of A.nodes) if (n !== s.out && n.kind !== 'destination' && n.kind !== 'compressor') assert.ok(n.disconnected >= 1, n.kind + ' #' + n.id);
  assert.equal((s.voices || []).length, 0);
});

test('ok(k, gap) throttling is unchanged', () => {
  const { s, A } = load(SRC);
  assert.equal(s.ok('hit', .05), true);
  A.advance(.02); assert.equal(s.ok('hit', .05), false);
  A.advance(.031); assert.equal(s.ok('hit', .05), true);
  assert.equal(s.ok('other', .05), true);
  s.on = false; assert.equal(s.ok('x', 0), false); s.on = true;
  A.ctx.state = 'suspended'; assert.equal(s.ok('y', 0), false);
});

test('compressor stays in the output chain', () => {
  const { s, A } = load(SRC);
  const cp = s.out.out[0];
  assert.equal(cp.kind, 'compressor');
  assert.equal(cp.out[0].kind, 'destination');
});
