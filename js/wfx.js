/* PR C: Per-weapon attack animation, slash trails, white hit flash, particles, hitstop, shake, damage pop & sound timing.
 * Pure visual/audio feedback layer — never modifies weapon damage, reach/hitbox, or attack speed. */
'use strict';

const WFX = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* Complete 20-weapon hit-feel profiles:
   * shape: arc | xslash | thrust | ring | spin | cone | bolt | plume
   * wind/snap/rec: anticipation pull, peak strike angle, recovery settle
   * stop: hit-stop seconds (40-80ms), shake: trauma impulse, flash: white hit-flash intensity
   * col: primary RGB [0..1], col2: secondary/combo RGB, r: base trail radius, T: trail duration
   * pop: damage-number scale multiplier, popCol: accent hex, pCol: particle RGB, pCnt: extra particles, pKind: decal kind
   * snd: layered impact sound style */
  const PROFILES = {
    blade:  { shape: 'arc',    wind: -3.05, snap: -0.25, rec: -1.35, tilt: 0.42, stop: 0.052, shake: 0.14, flash: 0.85, col: [1.0, 0.94, 0.70], col2: [0.38, 0.95, 1.0], r: 2.5,  T: 0.20, pop: 1.15, popCol: '#fff3b0', pCol: [1.0, 0.92, 0.72], pCnt: 4, pKind: 10, snd: 'cleave' },
    axe:    { shape: 'arc',    wind: -3.45, snap: -0.10, rec: -1.55, tilt: 0.55, stop: 0.076, shake: 0.30, flash: 1.10, col: [1.0, 0.48, 0.18], col2: [1.0, 0.82, 0.30], r: 3.1,  T: 0.26, pop: 1.32, popCol: '#ff9642', pCol: [1.0, 0.62, 0.28], pCnt: 6, pKind: 12, snd: 'heavy' },
    gun:    { shape: 'cone',   wind: -1.40, snap: -2.05, rec: -1.45, tilt: 0.08, stop: 0.042, shake: 0.20, flash: 0.95, col: [1.0, 0.86, 0.38], col2: [1.0, 0.52, 0.16], r: 2.8,  T: 0.16, pop: 1.12, popCol: '#ffe066', pCol: [1.0, 0.78, 0.30], pCnt: 5, pKind: 14, snd: 'crack' },
    spear:  { shape: 'thrust', wind: -1.10, snap: -1.70, rec: -1.35, tilt: 0.24, stop: 0.056, shake: 0.16, flash: 0.90, col: [0.60, 0.95, 1.0], col2: [1.0, 1.0, 1.0],   r: 3.3,  T: 0.19, pop: 1.20, popCol: '#99f2ff', pCol: [0.75, 0.97, 1.0], pCnt: 5, pKind: 13, snd: 'pierce' },
    twin:   { shape: 'xslash', wind: -2.85, snap: -0.20, rec: -1.45, tilt: 0.68, stop: 0.040, shake: 0.11, flash: 0.78, col: [0.40, 1.0, 0.82], col2: [0.35, 0.90, 1.0], r: 2.25, T: 0.16, pop: 1.10, popCol: '#72ffd8', pCol: [0.55, 1.0, 0.88], pCnt: 4, pKind: 14, snd: 'zip' },
    hammer: { shape: 'ring',   wind: -3.55, snap: -0.05, rec: -1.65, tilt: 0.38, stop: 0.080, shake: 0.36, flash: 1.18, col: [0.78, 0.90, 1.0], col2: [1.0, 0.84, 0.40], r: 3.5,  T: 0.28, pop: 1.38, popCol: '#a6dcff', pCol: [0.85, 0.94, 1.0], pCnt: 7, pKind: 10, snd: 'crush' },
    bow:    { shape: 'thrust', wind: -1.65, snap: -1.15, rec: -1.45, tilt: 0.12, stop: 0.046, shake: 0.12, flash: 0.85, col: [0.52, 0.88, 1.0], col2: [0.88, 0.98, 1.0], r: 3.2,  T: 0.18, pop: 1.16, popCol: '#8ce0ff', pCol: [0.72, 0.95, 1.0], pCnt: 5, pKind: 14, snd: 'frost' },
    staff:  { shape: 'spin',   wind: -2.40, snap: -0.65, rec: -1.35, tilt: 0.45, stop: 0.050, shake: 0.15, flash: 0.92, col: [0.55, 0.78, 1.0], col2: [0.82, 0.65, 1.0], r: 3.0,  T: 0.24, pop: 1.18, popCol: '#a8c8ff', pCol: [0.70, 0.88, 1.0], pCnt: 6, pKind: 14, snd: 'chime' },
    ball:   { shape: 'plume',  wind: -3.10, snap: -0.35, rec: -1.40, tilt: 0.30, stop: 0.064, shake: 0.24, flash: 0.90, col: [0.92, 0.97, 1.0], col2: [0.65, 0.88, 1.0], r: 2.9,  T: 0.25, pop: 1.24, popCol: '#e6f7ff', pCol: [0.95, 0.98, 1.0], pCnt: 7, pKind: 10, snd: 'thump' },
    lid:    { shape: 'spin',   wind: -2.65, snap: -0.30, rec: -1.30, tilt: 0.72, stop: 0.050, shake: 0.17, flash: 0.88, col: [0.90, 0.95, 1.0], col2: [1.0, 0.86, 0.42], r: 2.8,  T: 0.22, pop: 1.18, popCol: '#e8f1ff', pCol: [1.0, 0.92, 0.65], pCnt: 5, pKind: 14, snd: 'clang' },
    rod:    { shape: 'arc',    wind: -3.25, snap: -0.35, rec: -1.35, tilt: 0.35, stop: 0.056, shake: 0.18, flash: 0.86, col: [0.46, 0.90, 1.0], col2: [0.95, 0.98, 1.0], r: 3.1,  T: 0.22, pop: 1.20, popCol: '#7ce8ff', pCol: [0.68, 0.94, 1.0], pCnt: 5, pKind: 10, snd: 'whip' },
    fish:   { shape: 'arc',    wind: -3.30, snap: -0.18, rec: -1.45, tilt: 0.58, stop: 0.062, shake: 0.22, flash: 0.94, col: [0.48, 0.86, 1.0], col2: [0.85, 0.98, 1.0], r: 2.7,  T: 0.22, pop: 1.24, popCol: '#7de0ff', pCol: [0.65, 0.93, 1.0], pCnt: 6, pKind: 10, snd: 'slap' },
    pan:    { shape: 'ring',   wind: -3.35, snap: -0.15, rec: -1.50, tilt: 0.48, stop: 0.070, shake: 0.28, flash: 1.05, col: [1.0, 0.78, 0.28], col2: [1.0, 0.96, 0.75], r: 3.0,  T: 0.24, pop: 1.30, popCol: '#ffd24d', pCol: [1.0, 0.86, 0.42], pCnt: 6, pKind: 14, snd: 'gong' },
    stick:  { shape: 'arc',    wind: -3.30, snap: -0.15, rec: -1.55, tilt: 0.44, stop: 0.068, shake: 0.26, flash: 0.98, col: [1.0, 0.46, 0.36], col2: [1.0, 0.82, 0.48], r: 2.85, T: 0.23, pop: 1.26, popCol: '#ff7e66', pCol: [1.0, 0.56, 0.45], pCnt: 6, pKind: 12, snd: 'heavy' },
    mochi:  { shape: 'ring',   wind: -3.00, snap: -0.30, rec: -1.40, tilt: 0.36, stop: 0.074, shake: 0.30, flash: 1.06, col: [1.0, 0.88, 0.94], col2: [1.0, 0.65, 0.80], r: 3.3,  T: 0.26, pop: 1.32, popCol: '#ffb8d9', pCol: [1.0, 0.92, 0.96], pCnt: 7, pKind: 10, snd: 'boing' },
    skate:  { shape: 'bolt',   wind: -2.95, snap: -0.20, rec: -1.35, tilt: 0.65, stop: 0.058, shake: 0.20, flash: 0.94, col: [1.0, 0.90, 0.35], col2: [0.42, 0.92, 1.0], r: 2.85, T: 0.21, pop: 1.24, popCol: '#fff066', pCol: [1.0, 0.96, 0.45], pCnt: 6, pKind: 14, snd: 'zap' }, // 閃電手套（代號沿用 skate）：重量照原本，顏色和聲音改成電
    kettle: { shape: 'ring',   wind: -2.85, snap: -0.40, rec: -1.40, tilt: 0.35, stop: 0.060, shake: 0.22, flash: 0.92, col: [1.0, 0.86, 0.58], col2: [0.95, 0.98, 1.0], r: 3.2,  T: 0.26, pop: 1.22, popCol: '#ffe299', pCol: [1.0, 0.95, 0.84], pCnt: 6, pKind: 10, snd: 'boil' },
    kite:   { shape: 'bolt',   wind: -2.55, snap: -0.50, rec: -1.35, tilt: 0.40, stop: 0.054, shake: 0.20, flash: 1.04, col: [1.0, 0.94, 0.32], col2: [0.42, 0.92, 1.0], r: 3.2,  T: 0.20, pop: 1.24, popCol: '#fff066', pCol: [1.0, 0.96, 0.45], pCnt: 6, pKind: 14, snd: 'zap' },
    whis:   { shape: 'ring',   wind: -2.10, snap: -0.85, rec: -1.35, tilt: 0.25, stop: 0.048, shake: 0.16, flash: 0.88, col: [1.0, 0.86, 0.36], col2: [0.48, 0.95, 1.0], r: 3.4,  T: 0.24, pop: 1.22, popCol: '#ffe066', pCol: [1.0, 0.90, 0.48], pCnt: 5, pKind: 14, snd: 'chirp' },
    sled:   { shape: 'thrust', wind: -2.90, snap: -0.25, rec: -1.45, tilt: 0.45, stop: 0.075, shake: 0.32, flash: 1.08, col: [1.0, 0.56, 0.18], col2: [0.40, 0.92, 1.0], r: 3.4,  T: 0.24, pop: 1.32, popCol: '#ff9442', pCol: [1.0, 0.68, 0.25], pCnt: 7, pKind: 10, snd: 'rocket' },
  };

  let cur = 'blade';

  function profile(id) {
    return PROFILES[id] || PROFILES.blade;
  }

  /* 3-phase attack curve:
   * sw runs from 1 -> 0 in Sim (1 = attack start, 0 = idle).
   * u = 1 - sw goes 0 -> 1 over the swing:
   *   0.00..0.24: anticipation / wind-up (pull back to p.wind)
   *   0.24..0.58: snappy strike through p.snap (easeOutCubic)
   *   0.58..1.00: follow-through & elastic recovery back toward p.rec */
  function swing(id, sw) {
    const p = profile(id);
    if (!sw || sw <= 0) return [p.rec, p.tilt * 0.4];
    const u = clamp(1 - sw, 0, 1);
    let rx, rz;
    if (u < 0.24) {
      const k = u / 0.24;
      const e = k * k;
      rx = lerp(p.rec, p.wind, e);
      rz = lerp(p.tilt * 0.4, p.tilt * 1.25, e);
    } else if (u < 0.58) {
      const k = (u - 0.24) / 0.34;
      const e = 1 - Math.pow(1 - k, 3);
      rx = lerp(p.wind, p.snap, e);
      rz = lerp(p.tilt * 1.25, -p.tilt * 0.35, e);
    } else {
      const k = (u - 0.58) / 0.42;
      const e = 1 - Math.pow(1 - k, 2);
      const ov = Math.sin(k * 3.1416) * 0.12;
      rx = lerp(p.snap, p.rec, e) + ov;
      rz = lerp(-p.tilt * 0.35, p.tilt * 0.4, e);
    }
    return [rx, rz];
  }

  /* Trigger all per-weapon hit-feel feedback on a player hit (kind === 0).
   * Respects fxTrail, fxParts, hard particle caps, and calm/reduced-motion. */
  function onHit(view, wid, d) {
    const p = profile(wid);
    cur = wid || 'blade';
    const S = view.sim;
    const fxSet = (S && S.s && S.s.set) || {};
    const pl = (S && S.p) || { x: 0, z: 0, combo: 0, rage: 0 };
    const combo = pl.combo || 0;
    const isSup = !!(d && (d.sup || (d.far && d.far.sup)));
    const isCombo = combo >= 4 || (pl.rage || 0) > 0 || isSup;
    const hx = (d && d.far && d.far.hx != null) ? d.far.hx : ((d && d.x != null ? d.x : pl.x) + (typeof MAP !== 'undefined' ? MAP.beast[0] : 0)) * 0.5;
    const hz = (d && d.far && d.far.hz != null) ? d.far.hz : ((d && d.z != null ? d.z : pl.z) + (typeof MAP !== 'undefined' ? MAP.beast[1] : -2)) * 0.5;
    const ang = Math.atan2((typeof MAP !== 'undefined' ? MAP.beast[0] : hx) - pl.x, (typeof MAP !== 'undefined' ? MAP.beast[1] : hz) - pl.z);

    /* 1. White hit flash on target beast/boss */
    if (S && S.b && !(typeof ART !== 'undefined' && ART.isCalm())) {
      S.b.flash = Math.max(S.b.flash || 0, p.flash * (isSup ? 1.15 : 1.0));
    }

    /* 2. Squash & stretch + directional shake + hit-stop (all gated by ART.isCalm()) */
    view.bSqT = 0;
    view.bSqA = Math.min(1.4, (0.72 + p.shake * 1.4) * (isSup ? 1.2 : 1.0));
    const dxa = (typeof MAP !== 'undefined' ? MAP.beast[0] : hx) - pl.x;
    const dza = (typeof MAP !== 'undefined' ? MAP.beast[1] : hz) - pl.z;
    const dla = Math.hypot(dxa, dza) || 1;
    view.shDir = [dxa / dla, dza / dla];
    if (typeof ART !== 'undefined') {
      view.cam.shake = ART.shake(view.cam.shake, p.shake * (isSup ? 1.35 : 1.0), { combo });
      const hs = ART.hitStop(view.vStop || 0, p.stop, { combo, sup: isSup, now: view.t, last: view.lastStop });
      if (hs > (view.vStop || 0)) { view.vStop = hs; view.lastStop = view.t; view.vStopPose = null; }
    }

    /* 3. Per-weapon additive trail / slash shape (gated by fxTrail) */
    if (fxSet.fxTrail && typeof ART !== 'undefined') {
      const col = isCombo ? p.col2 : p.col;
      ART.capPush(view.fxArcs, {
        x: pl.x, y: 1.08, z: pl.z, hx, hz, a: ang,
        shape: p.shape, r: p.r * (isSup ? 1.22 : isCombo ? 1.1 : 1.0),
        t: 0, T: p.T * (isSup ? 1.15 : 1.0), c: col, c2: p.col2, cyan: isCombo,
      }, 12);
    }

    /* 4. Per-weapon themed particles (gated by fxParts + ART.caps hard limit) */
    if (fxSet.fxParts && typeof ART !== 'undefined' && typeof view.part === 'function') {
      const caps = ART.caps();
      const cnt = Math.min(p.pCnt + (isCombo ? 2 : 0), Math.max(0, caps.parts - (view.parts ? view.parts.length : 0)));
      for (let i = 0; i < cnt; i++) {
        const ba = (i / Math.max(1, cnt)) * 6.283 + (ART.fxRandom() - 0.5) * 0.5;
        const sp0 = 2.6 + ART.fxRandom() * 4.4;
        view.part({
          x: hx + (ART.fxRandom() - 0.5) * 0.55,
          y: 1.15 + ART.fxRandom() * 0.65,
          z: hz + (ART.fxRandom() - 0.5) * 0.5,
          vx: Math.cos(ba) * sp0,
          vy: 2.5 + ART.fxRandom() * 3.6,
          vz: Math.sin(ba) * sp0,
          g: p.shape === 'ring' || p.shape === 'plume' ? 9 : 11,
          k: p.pKind, s: 0.28 + ART.fxRandom() * 0.28, grow: 1.2,
          c: i % 2 === 0 ? p.pCol : [1, 1, 1], a: 0.92,
          life: 0.34 + ART.fxRandom() * 0.22, rot: ART.fxRandom() * 6.28, sp: 6, add: p.pKind === 14 ? 0.7 : 0.25,
        });
      }
      if (view.fxMeats) {
        const mCap = Math.min(28, caps.meat >> 2);
        const mCnt = isSup ? 4 : 2;
        for (let i = 0; i < mCnt; i++) {
          const ba = ART.fxRandom() * 6.283, sp0 = 2.8 + ART.fxRandom() * 4.2;
          ART.capPush(view.fxMeats, {
            x: hx, y: 1.45 + ART.fxRandom() * 0.4, z: hz,
            vx: Math.cos(ba) * sp0, vy: 4.5 + ART.fxRandom() * 3.5, vz: Math.sin(ba) * sp0,
            rx: ART.fxRandom() * 6, ry: ART.fxRandom() * 6, s: 0.65 + ART.fxRandom() * 0.4,
            t: 0, life: 0.85, land: -1,
          }, mCap);
        }
      }
    }

    return { pop: p.pop, popCol: p.popCol };
  }

  /* Render all 8 distinct weapon slash/trail shapes */
  function drawArcs(G, arcs) {
    for (const q of arcs) {
      const k = clamp(q.t / q.T, 0, 1);
      const al = (1 - k * k) * 0.94;
      const sh = q.shape || 'arc';
      const c = q.c, c2 = q.c2 || [1, 1, 1];
      if (sh === 'ring') {
        const rad = q.r * (0.45 + k * 0.95);
        G.dec(q.hx, 0.16 + k * 0.35, q.hz, rad * 2, rad * 2, 4, 0.14 * (1 - k * 0.5), c[0], c[1], c[2], al, k * 4.5, 1.0);
        G.dec(q.hx, 1.15, q.hz, rad * 1.15, rad * 1.15, 14, 0, 1, 1, 1, al * 0.85, k * 6, 1.0);
      } else if (sh === 'xslash') {
        for (const sgn of [-1, 1]) {
          for (let i = 0; i < 6; i++) {
            const u = i / 5, ang = q.a + sgn * ((u - 0.5) * 1.85 + (k - 0.3) * 0.6);
            const r = q.r * (0.85 + 0.2 * k), sz = (0.32 + 0.48 * Math.sin(u * 3.1416)) * (1 - k * 0.45);
            G.dec(q.x + Math.sin(ang) * r, q.y + sgn * (u - 0.5) * 0.85, q.z + Math.cos(ang) * r, sz, sz * 1.5, 13, 0, c[0], c[1], c[2], al, ang, 1.0);
          }
        }
      } else if (sh === 'thrust') {
        const sn = Math.sin(q.a), cs = Math.cos(q.a);
        for (let i = 0; i < 7; i++) {
          const u = i / 6, dist = (0.7 + u * q.r * (0.9 + 0.25 * k));
          const sz = (0.28 + 0.5 * (1 - Math.abs(u - 0.7))) * (1 - k * 0.45);
          G.dec(q.x + sn * dist, q.y + 0.15, q.z + cs * dist, sz * 0.85, sz * 1.9, 13, 0, i > 4 ? 1 : c[0], i > 4 ? 1 : c[1], i > 4 ? 1 : c[2], al, q.a, 1.0);
        }
        G.dec(q.hx, 1.25, q.hz, q.r * 0.7 * (0.5 + k), q.r * 0.7 * (0.5 + k), 4, 0.16, c2[0], c2[1], c2[2], al * 0.9, 0, 1.0);
      } else if (sh === 'spin') {
        for (let ring = 0; ring < 2; ring++) {
          const rad = q.r * (0.75 + ring * 0.28 + k * 0.25);
          G.dec(q.hx, 0.35 + ring * 0.75, q.hz, rad * 1.8, rad * 1.8, 4, 0.12, ring ? c2[0] : c[0], ring ? c2[1] : c[1], ring ? c2[2] : c[2], al * (ring ? 0.8 : 0.95), (ring ? -1 : 1) * k * 8.0, 1.0);
        }
      } else if (sh === 'cone') {
        const sn = Math.sin(q.a), cs = Math.cos(q.a);
        for (let i = 0; i < 6; i++) {
          const u = i / 5, dist = 0.8 + u * q.r * (0.85 + k * 0.35), spread = (u * 0.7) * ((i & 1) ? 1 : -1);
          const sz = (0.35 + u * 0.55) * (1 - k * 0.5);
          G.dec(q.x + sn * dist + cs * spread, q.y + 0.18, q.z + cs * dist - sn * spread, sz, sz * 1.3, 14, 0, i < 2 ? 1 : c[0], i < 2 ? 0.98 : c[1], i < 2 ? 0.85 : c[2], al, q.a + spread, 1.0);
        }
      } else if (sh === 'bolt') {
        for (let i = 0; i < 7; i++) {
          const u = i / 6, zig = ((i & 1) ? 0.48 : -0.48) * Math.sin(u * 3.1416);
          const px = lerp(q.x, q.hx, u) + zig, py = lerp(2.8, 1.1, u), pz = lerp(q.z, q.hz, u) + zig * 0.5;
          const sz = (0.42 + 0.35 * Math.sin(u * 3.1416)) * (1 - k * 0.4);
          G.dec(px, py, pz, sz, sz * 1.6, 14, 0, i % 2 ? c[0] : c2[0], i % 2 ? c[1] : c2[1], i % 2 ? c[2] : c2[2], al, i * 0.9, 1.0);
        }
      } else if (sh === 'plume') {
        for (let i = 0; i < 7; i++) {
          const u = i / 6, ang = q.a + (u - 0.5) * 1.6;
          const r = q.r * (0.65 + k * 0.55), sz = (0.48 + 0.45 * Math.sin(u * 3.1416)) * (1 - k * 0.35);
          G.dec(q.x + Math.sin(ang) * r, 0.55 + Math.sin(u * 3.1416) * 0.7, q.z + Math.cos(ang) * r, sz, sz, 10, 0, c[0], c[1], c[2], al * 0.9, k * 4 + i, 0.55);
        }
      } else {
        /* Default curved blade arc */
        const N = 9;
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1), ang = q.a + (u - 0.5) * 2.25 + (k - 0.35) * 0.75;
          const r = q.r * (0.88 + 0.18 * k), sz = (0.36 + 0.58 * Math.sin(u * 3.1416)) * (1 - k * 0.45) * (q.cyan ? 1.25 : 1.0);
          G.dec(q.x + Math.sin(ang) * r, q.y + (u - 0.5) * 0.48, q.z + Math.cos(ang) * r, sz, sz * 1.48, 13, 0, c[0], c[1], c[2], al, ang, 1.0);
          if (i % 2 === 0) G.dec(q.x + Math.sin(ang) * r, q.y + (u - 0.5) * 0.48, q.z + Math.cos(ang) * r, sz * 0.56, sz * 0.56, 10, 0, 1, 1, 1, al * 0.85, 0, 1.0);
        }
      }
    }
  }

  /* Synchronized per-weapon layered impact sound transient */
  function sound(snd, wid, sup, cr) {
    if (!snd || !snd.ok || !snd.ok('wfx_' + (wid || 'blade'), 0.055)) return;
    const p = profile(wid), v = sup ? 1.2 : cr ? 1.08 : 0.92;
    switch (p.snd) {
      case 'heavy': case 'crush':
        snd.tone(140, 38, 0.18, 0.55 * v, 'triangle'); snd.noise(900, 180, 0.14, 0.45 * v, 0.7); break;
      case 'gong': case 'clang':
        snd.tone(620, 480, 0.24, 0.34 * v, 'triangle'); snd.tone(1290, 1180, 0.18, 0.22 * v, 'sine', 0.01); break;
      case 'frost': case 'chime':
        snd.tone(1760, 2640, 0.14, 0.22 * v, 'sine'); snd.noise(4800, 2200, 0.09, 0.26 * v, 2.2); break;
      case 'slap':
        snd.noise(2400, 620, 0.08, 0.52 * v, 1.1); snd.tone(310, 110, 0.09, 0.38 * v, 'sine'); break;
      case 'zap':
        snd.noise(5600, 1400, 0.10, 0.40 * v, 2.5); snd.tone(920, 280, 0.09, 0.28 * v, 'sawtooth'); break;
      case 'boing':
        snd.tone(190, 420, 0.16, 0.38 * v, 'sine'); snd.tone(420, 210, 0.12, 0.25 * v, 'triangle', 0.05); break;
      case 'boil':
        snd.noise(1600, 450, 0.14, 0.32 * v, 1.4); snd.tone(260, 520, 0.10, 0.22 * v, 'sine', 0.02); break;
      case 'chirp':
        snd.tone(1180, 1960, 0.11, 0.26 * v, 'sine'); snd.tone(1960, 1520, 0.09, 0.20 * v, 'sine', 0.05); break;
      case 'rocket':
        snd.noise(1400, 180, 0.22, 0.52 * v, 0.6); snd.tone(160, 42, 0.20, 0.50 * v, 'sawtooth'); break;
      case 'zip':
        snd.noise(4400, 1600, 0.055, 0.34 * v, 1.8); snd.tone(860, 1340, 0.06, 0.18 * v, 'triangle'); break;
      case 'pierce': case 'whip':
        snd.noise(3800, 1100, 0.08, 0.38 * v, 1.5); snd.tone(540, 210, 0.09, 0.30 * v, 'triangle'); break;
      case 'crack':
        snd.noise(5200, 1200, 0.05, 0.45 * v, 0.8); snd.tone(240, 60, 0.10, 0.40 * v, 'square'); break;
      case 'thump':
        snd.tone(165, 52, 0.15, 0.48 * v, 'sine'); snd.noise(1100, 280, 0.11, 0.32 * v, 0.9); break;
      default: /* cleave */
        snd.noise(3100, 880, 0.075, 0.42 * v, 1.0); snd.tone(240, 82, 0.10, 0.42 * v, 'triangle'); break;
    }
  }


  /* Damage-number pop limits. Scale growth is capped, same-target hits inside a short window merge,
     leftovers that still overlap are staggered upward, and the oldest fade early past the live cap. */
  const POP = { scaleCap: 1.12, sizeCap: 1.28, maxAlive: 8, mergeWindow: 0.22, mergeDist: 2.6, stack: 0.46 };

  function popScale(pop) {
    const p = Number(pop);
    if (!Number.isFinite(p) || p <= 0) return 1;
    return Math.min(p, POP.scaleCap);
  }

  function isDmg(q) { return !!(q && q.dmg); }

  function limitPops(view, raw, baseSz) {
    const texts = view && view.texts;
    if (!texts || !texts.length) return null;
    const cur = texts[texts.length - 1];
    if (!cur || cur.dmg) return cur || null;
    const base = baseSz || cur.size || 22;
    cur.dmg = 1;
    cur.raw = Number(raw) || 0;
    cur.base = base;
    cur.cap = base * POP.sizeCap;
    if (cur.size > cur.cap) cur.size = cur.cap;

    let host = null;
    for (let i = texts.length - 2; i >= 0; i--) {
      const q = texts[i];
      if (!isDmg(q)) continue;
      if (q.t <= POP.mergeWindow && Math.abs(q.x - cur.x) < POP.mergeDist && Math.abs(q.z - cur.z) < POP.mergeDist) { host = q; break; }
    }
    if (host) {
      host.raw = (host.raw || 0) + cur.raw;
      host.s = typeof fmt === 'function' ? fmt(host.raw) : String(Math.round(host.raw));
      host.t = Math.min(host.t, 0.04);
      host.col = cur.col || host.col;
      host.size = Math.min(Math.max(host.size, cur.size), host.cap || cur.cap);
      texts.pop();
    } else {
      let n = 0;
      for (const q of texts) {
        if (q === cur || !isDmg(q)) continue;
        if (Math.abs(q.x - cur.x) < POP.mergeDist && Math.abs(q.z - cur.z) < POP.mergeDist + 1.2) n++;
      }
      if (n > 0) cur.y += Math.min(3, n) * POP.stack;
    }

    const live = texts.filter(isDmg);
    if (live.length > POP.maxAlive) {
      live.sort((a, b) => b.t - a.t);
      for (let i = POP.maxAlive; i < live.length; i++) {
        const q = live[i];
        q.life = Math.min(q.life, q.t + 0.10);
      }
    }
    return host || cur;
  }

  function clampPops(texts) {
    if (!texts) return;
    for (const q of texts) if (q && q.dmg && q.cap && q.size > q.cap) q.size = q.cap;
  }

  return { PROFILES, profile, swing, onHit, drawArcs, sound, popScale, limitPops, clampPops, POP, get cur() { return cur; }, set cur(v) { cur = v; } };
})();
