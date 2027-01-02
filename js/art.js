/* 砍到天荒地凍 — 3D 美術與手感共用輔助（材質參數、受擊擠壓彈性、頓幀 40-80ms、方向性震動、減少動態相容） */
'use strict';

const ART = {
  /* uMat = [specStrength, shininess, snowFlag, rimScale] */
  MAT: {
    def: new Float32Array([0.08, 18, 0, 1.0]),
    snow: new Float32Array([0.0, 8, 1, 0.0]),
    meat: new Float32Array([0.95, 48, 0, 1.38]),
    actor: new Float32Array([0.14, 22, 0, 1.32]),
  },
  isCalm() {
    if (typeof LAUNCH !== 'undefined' && LAUNCH && LAUNCH.calm) return true;
    try {
      /* 系統設定問一次就好，拿到的這個自己會跟著變；以前每打一下就重新問一次 */ if (this._mq === undefined) this._mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null; if (this._mq && this._mq.matches) return true;
    } catch (e) { /* headless */ }
    return false;
  },
  /* 受擊頓幀：40–80 ms，依連擊與重擊微調，含冷卻避免連段卡死；減少動態模式一律為 0 */
  hitStop(cur, base, o) {
    const q = o || {};
    if (q.calm !== undefined ? q.calm : this.isCalm()) return 0;
    const now = q.now || 0, last = q.last === undefined ? -9 : q.last;
    if (now - last < 0.11) return cur || 0;
    const combo = Math.max(0, q.combo || 0);
    const ms = Math.min(0.08, Math.max(0.04, (base || 0.045) + Math.min(0.018, combo * 0.0007) + (q.sup ? 0.016 : 0)));
    return Math.max(cur || 0, ms);
  },
  /* 鏡頭震動：依連擊微幅增幅並封頂；減少動態模式一律為 0 */
  shake(cur, add, o) {
    const q = o || {};
    if (q.calm !== undefined ? q.calm : this.isCalm()) return 0;
    const combo = Math.max(0, q.combo || 0);
    const mult = 1 + Math.min(0.45, combo * 0.015);
    return Math.min(1.15, Math.max(cur || 0, (add || 0) * mult));
  },
  /* 平方衰減 trauma 方向震動向量 */
  shakeVec(shake, t, dx, dz) {
    if (!shake || shake <= 0.001 || this.isCalm()) return [0, 0];
    const tr = Math.min(1, shake), m = tr * tr * 0.34;
    const jx = (Math.sin(t * 73) * 0.65 + Math.cos(t * 119) * 0.35) * m;
    const jz = (Math.cos(t * 87) * 0.65 + Math.sin(t * 131) * 0.35) * m;
    const px = (dx || 0) * tr * 0.11, pz = (dz || 0) * tr * 0.11;
    return [jx + px, jz + pz];
  },
  /* 體積守恆的受擊 squash & stretch 彈性曲線：先壓扁再微伸回彈 */
  squash(t, amp, calm) {
    if (t === undefined || t < 0 || t >= 0.34) return { sx: 1, sy: 1, sz: 1 };
    const c = calm !== undefined ? calm : this.isCalm();
    const a = Math.min(1.3, Math.max(0, amp || 1)) * (c ? 0.28 : 1);
    const env = Math.exp(-t * 10.5) * Math.sin(t * 26.0);
    const sy = Math.max(0.72, Math.min(1.22, 1 - 0.24 * a * env));
    const side = 1 / Math.sqrt(sy);
    return { sx: side, sy, sz: side };
  },
  /* Visual-only effects use their own random stream so they cannot change simulation rolls. */
  fxSeed: 0x6d2b79f5,
  fxRandom() {
    this.fxSeed = (this.fxSeed + 0x6D2B79F5) | 0;
    let t = this.fxSeed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },

  isMobile() {
    if (typeof PERF !== 'undefined' && PERF && PERF.small) return true;
    try {
      if (typeof innerWidth === 'number' && innerWidth <= 820 && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) return true;
    } catch (e) { /* headless */ }
    return false;
  },
  /* 吃效能項目預設值：手機預設全關；桌機依實測預設刀光/粒子開、Bloom 關（玩家可隨時開啟） */
  fxDefaults(mob) {
    const m = mob !== undefined ? !!mob : this.isMobile();
    return m
      ? { fxTrail: false, fxParts: false, fxBloom: false }
      : { fxTrail: true, fxParts: true, fxBloom: true };
  },
  /* 舊存檔 chop-till-frozen-1 向後相容：缺欄位才補預設，保留原本所有設定 */
  resolveFx(set, mob) {
    const d = this.fxDefaults(mob), s = set ? { ...set } : {};
    if (s.fxTrail === undefined) s.fxTrail = d.fxTrail;
    if (s.fxParts === undefined) s.fxParts = d.fxParts;
    if (s.fxBloom === undefined) s.fxBloom = d.fxBloom;
    return s;
  },
  /* Apply platform defaults at runtime; only explicit user choices are written into saves. */
  loadFx(set) {
    const d = this.fxDefaults(), s = set ? { ...set } : {};
    for (const k of ['fxTrail', 'fxParts', 'fxBloom']) {
      if (s[k] === undefined) {
        const value = set && set[k] !== undefined ? set[k] : d[k];
        Object.defineProperty(s, k, { value, writable: true, enumerable: false, configurable: true });
      }
    }
    return s;
  },
  /* 粒子與滿畫面肉塊硬上限 */
  caps(mob) {
    const m = mob !== undefined ? !!mob : this.isMobile();
    return m ? { parts: 64, meat: 80 } : { parts: 120, meat: 160 };
  },
  capPush(arr, item, max) {
    if (max <= 0) return;
    while (arr.length >= max) arr.shift();
    arr.push(item);
  },
  /* 獸王 / 巨獸受擊與攻擊表情狀態（等效 blend shape / 骨骼參數） */
  expr(pu, ak, mad, dead) {
    if (dead) return { eyeScale: 0.85, browTilt: -0.35, browY: -0.04, mouth: 0.35 };
    if (pu > 0.12) {
      const k = Math.min(1, pu);
      return { eyeScale: 1 + 0.36 * k, browTilt: 0.45 * k, browY: 0.16 * k, mouth: 0.85 * k };
    }
    if (ak > 0 || mad) {
      return { eyeScale: 1.08, browTilt: 0.55, browY: -0.06, mouth: ak > 0.4 ? 0.65 : 0.25 };
    }
    return { eyeScale: 1, browTilt: 0, browY: 0, mouth: 0 };
  },
};
