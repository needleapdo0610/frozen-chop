/* 砍到天荒地凍 — 音效全部即時合成，不用音檔 */
'use strict';
class Sound {
  constructor() { this.on = true; this.last = {}; this.g = .5; this.voices = []; this.voiceCap = 20; this.vseq = 0; }
  /* Global polyphony cap. Every tone()/noise() is one voice; other files call them too, so the cap lives here.
     Over the cap, the oldest voice fades out over a few ms (no click) and stops; every voice disconnects its nodes when it ends. */
  voice(src, gain, nodes, t) {
    const V = this.voices; let n = 0; for (let i = 0; i < V.length; i++) if (!V[i].st) n++;
    while (n >= this.voiceCap) { let o = null; for (let i = 0; i < V.length; i++) { const q = V[i]; if (!q.st && (!o || q.t < o.t || (q.t === o.t && q.n < o.n))) o = q; } if (!o) break; this.steal(o); n--; }
    const v = { src, gain, nodes, t, n: ++this.vseq, st: false }; V.push(v);
    src.onended = () => { const i = V.indexOf(v); if (i >= 0) V.splice(i, 1); for (let j = 0; j < nodes.length; j++) { try { nodes[j].disconnect(); } catch (e) { } } src.onended = null; };
  }
  steal(v) { v.st = true; const now = this.ac.currentTime, p = v.gain.gain, end = now + .012; try { const cur = p.value; p.cancelScheduledValues(now); p.setValueAtTime(cur > .0001 ? cur : .0001, now); p.linearRampToValueAtTime(.0001, now + .008); } catch (e) { } try { v.src.stop(v.t > end ? v.t : end); } catch (e) { } }
  /* 所有聲音都從 out 出去，調這裡就全部一起調（iPhone 也有效）。70 就是以前的大小 */
  setVol(v) { this.g = .5 * Math.pow(v / .7, 1.6); if (this.out) this.out.gain.setTargetAtTime(this.g, this.ac.currentTime, .02); }
  unlock() { if (this.ac) { if (this.ac.state !== 'running') this.ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { this.ac = new A(); this.out = this.ac.createGain(); this.out.gain.value = this.g; const cp = this.ac.createDynamicsCompressor(); this.out.connect(cp); cp.connect(this.ac.destination); const n = this.ac.sampleRate, b = this.nb = this.ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.ac.resume(); } catch (e) { this.ac = null; } }
  ok(k, gap) { if (!this.on || !this.ac || this.ac.state !== 'running') return false; const t = this.ac.currentTime; if (t - (this.last[k] || -1) < gap) return false; this.last[k] = t; return true; }
  tone(f, f2, d, v, type = 'sine', at = 0) { const a = this.ac, t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + d + .02); this.voice(o, g, [o, g], t); }
  noise(f, f2, d, v, q = 1, type = 'bandpass', at = 0) { const a = this.ac, t = a.currentTime + at, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random() * .5); s.stop(t + d + .02); this.voice(s, g, [s, b, g], t); }
  play(e, d) {
    switch (e) {
      case 'hit': if (d.kind === 0) { if (this.ok('hit', .05)) { this.noise(2600, 700, .07, .5, .8); this.tone(210, 70, .11, .55, 'triangle'); if (d.cr) this.tone(1400, 2100, .12, .12, 'square'); } if (typeof WFX !== 'undefined') WFX.sound(this, d.k || WFX.cur, !!(d.sup || (d.far && d.far.sup)), !!d.cr); } else if (this.ok('hit2', .09)) this.noise(1900, 600, .05, .13, .8); break;
      case 'bang': if (!d.me) { if (this.ok('bang2', .11)) { this.noise(3200, 260, .14, .15, .6); this.tone(170, 45, .12, .14, 'triangle'); } break; }
        if (this.ok('bang', .05)) { // 脆響、低音、殘響，再接一聲上膛
          const v = d.sup ? 1.25 : 1; this.noise(5200, 1400, .035, .75 * v, .5, 'highpass'); this.noise(2400, 180, .15, .8 * v, .5); this.tone(d.sup ? 150 : 185, d.sup ? 30 : 42, d.sup ? .42 : .2, .95 * v, 'sine'); this.tone(95, 38, .1, .45, 'square'); this.noise(620, 70, d.sup ? .75 : .38, .42 * v, .6, 'lowpass', .02);
          if (d.sup) { this.tone(70, 26, .5, .7, 'triangle', .03); this.noise(1500, 200, .3, .4, .8, 'bandpass', .05); }
          if (d.gap > .3) { const at = d.gap * .5; this.noise(2600, 1500, .035, .3, 3, 'bandpass', at); this.tone(320, 210, .035, .16, 'square', at); this.noise(3400, 2100, .035, .34, 3, 'bandpass', at + .085); this.tone(430, 300, .035, .16, 'square', at + .085); this.tone(3100, 2900, .07, .035, 'sine', at + .16); }
        } break;
      case 'rage': if (this.ok('rage', .5)) { [220, 330, 440, 660, 880].forEach((f, i) => this.tone(f, f * 1.3, .14, .2, 'sawtooth', i * .05)); this.noise(300, 3200, .35, .3, .8); this.tone(80, 40, .4, .7); } break;
      case 'rageEnd': if (this.ok('rageE', .5)) this.noise(4200, 700, .5, .16, .8); break;
      case 'slash': if (d.k !== 'blade' && d.k !== 'axe') { if (!this.ok('slash', .05)) break; const v = d.rage ? .65 : 1, K = d.k, S2 = d.sup;
        if (K === 'spear') { this.noise(2200, 7800, .06, .36 * v, 2.4); this.tone(900, 300, .07, .16 * v, 'triangle', .02); this.noise(1500, 300, .08, .3 * v, .9, 'bandpass', .05); if (S2) [0, .05, .1].forEach(t => { this.noise(3000, 8200, .05, .32, 2.4, 'bandpass', t); this.tone(1400, 500, .06, .12, 'triangle', t); }); }
        else if (K === 'twin') { this.noise(3200, 8800, .04, .24 * v, 2.2); this.tone(3100, 4300, .035, .05 * v, 'triangle', .02); if (S2) { [0, .06].forEach(t => this.noise(2600, 9000, .07, .4, 1.8, 'bandpass', t)); this.tone(260, 90, .18, .5, 'sine', .06); } }
        else if (K === 'hammer') { this.noise(260, 900, .12, .3 * v, 1); this.tone(110, 34, .3, .9 * v, 'sine', .06); this.noise(700, 90, .24, .55 * v, .6, 'lowpass', .06); if (S2) { this.tone(62, 24, .55, 1, 'triangle', .07); this.noise(1800, 120, .4, .5, .6, 'bandpass', .08); [1100, 830].forEach((f, i) => this.tone(f, f * .8, .18, .08, 'square', .07 + i * .03)); } }
        else if (K === 'bow') { this.tone(420, 150, .09, .34 * v, 'triangle'); this.noise(5200, 2200, .12, .2 * v, 3, 'bandpass', .02); this.tone(1900, 700, .1, .05 * v, 'sine', .04); this.noise(1200, 300, .07, .3 * v, .9, 'bandpass', .12); if (S2) { [0, .03, .06].forEach(t => this.tone(520, 180, .08, .22, 'triangle', t)); this.tone(170, 50, .24, .5, 'sine', .12); } }
        else { [1568, 2093, 2637].forEach((f, i) => this.tone(f, f * 1.08, .12, .07 * v, 'sine', i * .025)); this.noise(6200, 2600, .16, .16 * v, 1.6, 'highpass'); this.tone(330, 140, .12, .2 * v, 'triangle', .1); if (S2) { [2093, 1568, 1175, 3136].forEach((f, i) => this.tone(f, f * .7, .22, .1, 'triangle', .08 + i * .03)); this.noise(4200, 500, .34, .36, .7, 'bandpass', .1); } }
        break; }
        if (this.ok('slash', .05)) { const ax = d.k === 'axe', v = d.rage ? .7 : 1; if (ax) { this.noise(420, 1900, .14, .42 * v, 1.2); this.tone(130, 42, .2, .6 * v, 'triangle', .04); this.noise(900, 140, .16, .35 * v, .7, 'lowpass', .04); } else { this.noise(1500, 6200, .07, .34 * v, 1.6); this.tone(2300, 3400, .05, .05 * v, 'triangle', .03); } if (d.sup) { this.tone(ax ? 95 : 150, ax ? 28 : 48, ax ? .45 : .24, .85, 'sine', .03); this.noise(2600, 200, .22, .5, .6, 'bandpass', .03); } } break;
      case 'healed': if (this.ok('heal', .3)) [784, 1047].forEach((f, i) => this.tone(f, f, .1, .12, 'triangle', i * .06)); break;
      case 'newWep': if (this.ok('newW', .5)) [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .16, .2, 'triangle', i * .07)); break;
      case 'pickW': case 'wep': if (this.ok('wep', .05)) { this.noise(4200, 2600, .05, .16, 2); this.tone(620, 930, .07, .12, 'triangle', .04); } break;
      case 'pick': if (this.ok('pick', .035)) { const n = Math.min(d, 60), sc = [0, 2, 4, 7, 9], f = 380 * Math.pow(2, (sc[n % 5] + 12 * Math.floor(n / 5 % 3)) / 12 + Math.floor(n / 15) * .04); this.tone(f, f * 1.5, .07, .16); } break;
      case 'pickLog': if (this.ok('plog', .04)) { const f = 210 + Math.min(d, 40) * 7; this.tone(f, f * .7, .08, .24, 'triangle'); this.noise(900, 500, .04, .1); } break;
      case 'chopTree': if (this.ok('tree', .06)) { this.noise(1300, 420, .08, .34, 1.4); this.tone(190, 95, .1, .34, 'triangle'); } break;
      case 'timber': if (this.ok('timb', .2)) { this.noise(700, 2200, .5, .16, 2); this.tone(300, 120, .5, .08, 'sawtooth'); } break;
      case 'thud': if (this.ok('thud', .1)) { this.tone(110, 40, .25, d.big ? .7 : .28); this.noise(400, 90, .2, d.big ? .4 : .16, .7, 'lowpass'); } break;
      case 'give': case 'take': if (this.ok('give', .04)) { const f = 300 + ((d || 0) % 12) * 26; this.tone(f, f * .8, .06, .16, 'triangle'); } break;
      case 'pay': if (this.ok('pay', .05)) { const f = 420 + d * 620; this.tone(f, f * 1.12, .06, .15, 'triangle'); } break;
      case 'cash': if (this.ok('cash', .045)) { this.cn = (this.ac.currentTime - (this.ct || 0) < .3 ? (this.cn || 0) + 1 : 0); this.ct = this.ac.currentTime; const sc = [0, 2, 4, 7, 9], n = Math.min(this.cn, 24), f = 660 * Math.pow(2, (sc[n % 5] + 12 * Math.floor(n / 5)) / 24); this.tone(f, f * 1.01, .07, .12, 'triangle'); this.noise(5200, 3800, .025, .07, 2); } break;
      case 'sale': if (this.ok('sale', .16)) { this.tone(1320, 1320, .04, .035); this.tone(1980, 1980, .08, .035, 'sine', .04); } break;
      case 'boneDrop': case 'vipIn': if (this.ok('bd', .3)) [880, 1175, 1480].forEach((f, i) => this.tone(f, f, .14, .1, 'sine', i * .07)); break;
      case 'boneGot': case 'quest': case 'work': case 'vip': case 'boon': if (this.ok('qst', .2)) [784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, f, .16, .12, 'triangle', i * .055)); break;
      case 'rank': case 'rush': if (this.ok('rank', .4)) [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, f, .26, .13, 'triangle', i * .07)); break;
      case 'bite': if (this.ok('bite', .2)) { this.tone(880, 1320, .07, .2, 'square'); this.tone(1320, 1760, .09, .2, 'square', .08); } break; case 'cast': if (this.ok('cast', .2)) this.noise(900, 2400, .12, .1); break; case 'fish': if (this.ok('fish', .1)) { this.noise(1400, 500, .16, d.who ? .06 : .2); if (!d.who) (d.i > 3 ? [784, 988, 1319, 1568] : [784, 1047]).forEach((f, i) => this.tone(f, f, .11, .13, 'triangle', .05 + i * .07)); } break; case 'tick': if (this.ok('tick', .03)) this.tone(1500, 900, .03, .1, 'square'); break; case 'spin': if (this.ok('spin', .3)) this.tone(300, 900, .3, .15, 'triangle'); break; case 'prize': if (this.ok('prize', .3)) (d.id === 'jack' ? [523, 659, 784, 1047, 1319, 1568] : [659, 784, 1047]).forEach((f, i) => this.tone(f, f, .16, .16, 'triangle', i * .08)); break;
      case 'blast': if (this.ok('blast', .3)) { this.tone(110, 28, .6, .8); this.noise(1200, 90, .5, .5, .6, 'lowpass'); } break; case 'bearHit': if (this.ok('bear', .3)) { this.tone(120, 50, .22, .5); this.noise(700, 200, .15, .3); } break; case 'supply': if (this.ok('sup', .1)) [660, 880, 1320].forEach((f, i) => this.tone(f, f * 1.05, .09, .12, 'square', i * .05)); break; case 'foxGift': if (this.ok('fox', .3)) [988, 1319, 1760].forEach((f, i) => this.tone(f, f, .12, .1, 'sine', i * .06)); break;
      case 'bank': if (this.ok('bank', .07)) this.tone(980, 980, .04, .03, 'triangle'); break;
      case 'hire': if (this.ok('hire', .2)) { [659, 784, 988, 1319].forEach((f, i) => this.tone(f, f, .16, .14, 'triangle', i * .06)); this.tone(1800, 2600, .12, .06, 'square', .3); } break;
      case 'coin': case 'sell': if (this.ok('coin', .08)) { this.tone(1180, 1180, .05, .09); this.tone(1760, 1760, .12, .09, 'sine', .05); } break;
      case 'up': if (this.ok('up', .05)) { [523, 784, 1047].forEach((f, i) => this.tone(f, f, .13, .13, 'triangle', i * .045)); } break;
      case 'build': if (this.ok('build', .2)) { this.tone(120, 60, .25, .5); [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, .28, .15, 'triangle', .08 + i * .07)); } break;
      case 'clink': if (this.ok('clink', .1)) { this.tone(1900, 1850, .16, .07, 'triangle'); this.tone(2870, 2800, .1, .04); this.noise(4000, 3000, .03, .12); } break;
      case 'mine': if (this.ok('mine', .12)) { this.noise(3200, 1500, .05, .14, 2); this.tone(700, 420, .05, .06, 'square'); } break;
      case 'forge': if (this.ok('forge', .1)) this.tone(1320, 1980, .12, .07); break;
      case 'layer': if (this.ok('layer', .12)) { this.noise(3600, 500, .22, .4, .7); this.tone(130, 45, .28, .6); [784, 1047, 1319].forEach((f, i) => this.tone(f, f * 1.02, .1, .13, 'triangle', .03 + i * .045)); [3400, 2500, 4300, 1900].forEach((f, i) => this.tone(f, f * .6, .07, .06, 'square', .01 + i * .028)); } break; case 'newMove': case 'mad': if (this.ok('mad', .4)) { this.tone(110, 210, .5, .3, 'sawtooth'); this.tone(220, 70, .6, .3, 'sawtooth', .35); this.noise(400, 1800, .5, .25, 1); } break;
      case 'warn': if (this.ok('warn', .3)) { this.tone(170, 240, .22, .16, 'sawtooth'); } break;
      case 'stomp': if (this.ok('stomp', .1)) { this.tone(95, 32, .32, .7 * Math.min(1, d + .3)); this.noise(300, 60, .25, .3, .7, 'lowpass'); } break;
      case 'roar': if (this.ok('roar', .5)) { this.tone(150, 62, .7, .22, 'sawtooth'); this.noise(500, 160, .7, .22, 1.2); } break;
      case 'kill': this.last.hit = this.ac ? this.ac.currentTime : 0; if (this.ok('kill', .3)) { this.tone(130, 28, .7, .8); this.noise(900, 80, .6, .45, .6, 'lowpass'); [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .3, .14, 'triangle', .18 + i * .075)); } break;
      case 'recruit': if (this.ok('rec', .15)) { this.tone(520, 780, .1, .1, 'square'); this.tone(780, 1040, .12, .08, 'square', .09); } break;
      case 'ko': if (this.ok('ko', .12)) { this.tone(560, 180, .3, .12); this.tone(300, 90, .24, .08, 'square', .05); } break;
      case 'armor': if (this.ok('arm', .3)) { [1568, 1319, 1976].forEach((f, i) => this.tone(f, f * .97, .2, .14, 'triangle', i * .07)); this.noise(3000, 1200, .3, .15); } break; case 'armorBreak': if (this.ok('armb', .3)) { this.noise(5000, 700, .45, .5); [2093, 1568, 2637].forEach((f, i) => this.tone(f, f * .6, .25, .14, 'triangle', i * .04)); this.tone(120, 40, .4, .6); } break; case 'down': if (this.ok('down', .3)) [440, 330, 220, 147].forEach((f, i) => this.tone(f, f * .9, .2, .2, 'square', i * .12)); break;
      case 'ouch': if (this.ok('ouch', .2)) { this.tone(500, 130, .3, .25, 'square'); this.noise(900, 200, .2, .3); } break;
      case 'gong': if (this.ok('gong', .5)) { for (const [f, v] of [[110, .4], [164, .25], [221, .2], [331, .12], [467, .07]]) this.tone(f, f * .985, 2.2, v); this.noise(1800, 500, .3, .12); } break;
      case 'full': case 'no': if (this.ok('no', .25)) { this.tone(220, 180, .1, .15, 'square'); this.tone(180, 150, .12, .13, 'square', .1); } break;
      case 'tap': case 'open': case 'close': if (this.ok('tap', .04)) this.tone(e === 'close' ? 620 : 520, e === 'close' ? 460 : 720, .06, .13, 'triangle'); break;
      case 'hare': if (this.ok('hare', 1)) [1047, 1319, 1568].forEach((f, i) => this.tone(f, f, .1, .08, 'sine', i * .09)); break;
      case 'hareGot': case 'coins': case 'claim': case 'migrate': if (this.ok('win', .3)) [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, f, .2, .13, 'triangle', i * .06)); break;
      case 'lob': if (this.ok('lob', .3)) this.noise(400, 1500, .25, .16, 1); break; case 'brick': if (this.ok('brick', .2)) { this.noise(3500, 900, .2, .3, 1); this.tone(140, 50, .2, .35); } break;
      case 'shoot': if (this.ok('shoot', .12)) this.noise(2500, 5000, .06, .06, 3); break;
    }
  }
}
