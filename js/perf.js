/* 砍到天荒地凍 — 省力：同樣的畫面，手機少做很多白工。
   放在 gfx.js 後面、其他檔案前面。沒有這個檔案遊戲照跑，只是比較耗電。
   一、畫圖引擎換一套送法（看起來一樣）：畫面外的不送、影子一秒畫 30 次、著色器少算看不到的東西、每次畫圖只叫顯示卡兩聲。
   二、節拍：螢幕再快也只畫 60 張，放著看 30 張，選單蓋住時 3D 慢慢畫。
   三、設定：自動 / 省電 / 漂亮。
   存檔、規則、數字都不碰。 */
'use strict';

/* ================= 著色器：算出來的顏色跟原本一樣，只是看不到的部分提早收工 ================= */
const PERF_VS = `
attribute vec3 aP,aN,aC; attribute vec4 i0,i1,i2,iT;
uniform mat4 uVP,uLP; varying vec3 vN,vC; varying highp vec3 vW,vS; varying float vG;
void main(){ vec4 p=vec4(aP,1.); vec3 w=vec3(dot(i0,p),dot(i1,p),dot(i2,p));
 vec3 c0=vec3(i0.x,i1.x,i2.x),c1=vec3(i0.y,i1.y,i2.y),c2=vec3(i0.z,i1.z,i2.z);
 vN=normalize(c0*aN.x/max(dot(c0,c0),1e-8)+c1*aN.y/max(dot(c1,c1),1e-8)+c2*aN.z/max(dot(c2,c2),1e-8));
 vC=aC*iT.rgb; vG=iT.a; vW=w; vS=(uLP*vec4(w,1.)).xyz; gl_Position=uVP*vec4(w,1.); }`;
/* CUT：會挖洞的樹才用（有 discard 的著色器，手機就沒辦法先跳過被擋住的點）。NL：這一批照得到幾盞燈 */
const PERF_FS = (cut, nl) => `precision mediump float;
varying vec3 vN,vC; varying highp vec3 vW,vS; varying float vG;
uniform highp sampler2D uSh; uniform vec3 uL,uSun,uAmb,uSky,uFog; uniform highp vec3 uEye; uniform highp vec4 uFogP; uniform highp float uTx;
${nl ? `uniform highp vec4 uPL[${nl}]; uniform vec3 uPC[${nl}];` : ''}
highp float dec(highp vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float sh(vec2 o,highp float z){return step(z,dec(texture2D(uSh,vS.xy*.5+.5+o*uTx)));}
void main(){${cut ? ' if(vG<0.){ highp vec2 q=mod(floor(gl_FragCoord.xy),2.); float b=(q.x<.5?(q.y<.5?.2:.8):(q.y<.5?1.:.45)); if(b<-vG) discard; }' : ''}
 highp float f0=max((uFogP.x-vW.z)*uFogP.y,(abs(vW.x)-uFogP.z)*uFogP.w); if(f0>=1.){ gl_FragColor=vec4(uFog,1.); return; }
 vec3 n=normalize(vN); vec3 V=normalize(uEye-vW);
 float ndl=dot(n,uL); float lit=smoothstep(-.12,.62,ndl);
 if(lit>0.){ highp vec2 sp=abs(vS.xy); if(max(sp.x,sp.y)<.98){ highp float z=vS.z*.5+.5-.0016-.0022*(1.-clamp(ndl,0.,1.));
  lit=min(lit,.2*(sh(vec2(-.9,-.4),z)+sh(vec2(.4,-.9),z)+sh(vec2(.9,.4),z)+sh(vec2(-.4,.9),z)+sh(vec2(0.),z))); } }
 vec3 c=vC*(mix(uAmb,uSky,n.y*.5+.5)+uSun*lit);
${nl ? ` for(int i=0;i<${nl};i++){ highp vec3 d=uPL[i].xyz-vW; highp float r=uPL[i].w; float a=1.-dot(d,d)/(r*r); if(a>0.) c+=vC*uPC[i]*(a*a*(.45+.55*max(0.,dot(n,vec3(normalize(d)))))); }` : ''}
 float rm=1.-max(0.,dot(n,V)); c+=uSky*(rm*rm*rm*.28*(.4+.6*lit));
 c=mix(c,vC*1.12,clamp(vG,0.,1.)); if(vG>1.) c=mix(c,vec3(1.),min(1.,vG-1.));
 float f=max(0.,f0); c=mix(c,uFog,f*f*(3.-2.*f));
 gl_FragColor=vec4(c,1.); }`;

/* ================= 畫圖引擎 ================= */
const PERF = {
  /* 每種畫質：dpr 每點幾個像素（最多）、px 總像素上限、ss 影子圖大小、fps 最多幾張、sh 影子多久重畫一次（毫秒） */
  Q: { auto: { dpr: 2.5, px: 2.6e6, ss: 2048, fps: 60, sh: 28 }, save: { dpr: 1.5, px: 1.1e6, ss: 1024, fps: 30, sh: 28 }, hi: { dpr: 2.5, px: 2.6e6, ss: 2048, fps: 60, sh: 0 } },
  PHONE: { dpr: 2, px: 1.7e6, ss: 1536 }, // 自動模式遇到手機大小的螢幕
  IDLE: 30, // 幾秒沒碰，就改成一秒 30 張
  KEY: 'chop-gfx', mode: 'auto', small: false, dirty: true, t: null, stats: { calls: 0, inst: 0, tris: 0, shTris: 0, sh: 0 },
  /* ---- 節拍 ---- */
  iv: 16.67, dl: [], lw: -1e9, gt: -1e9, ht: -1e9, pk: 0, tg: 16.67, down: 0, k: 1, acc: 1 / 60, slow: 0, bad: 0, good: 0, gw: 120, lock: 0, rest: 0, up: -1e9, chk: null, cam: { x: 0, z: 0 },
  cfg() { const q = this.Q[this.mode] || this.Q.auto; return this.mode === 'auto' && this.small ? { ...q, ...this.PHONE } : q; },
  shadow() { const s = this.cfg().ss; return this.k < .8 ? Math.min(1024, s) : s; },
  /* 這個寬高每點要畫幾個像素 */
  dpr(w, h, sd) { this.small = Math.min(w, h) < 600; const c = this.cfg(); this.dirty = true; return Math.min(sd, c.dpr, Math.max(1, Math.sqrt(c.px / (w * h)))) * this.k; },
  set(m) { if (!this.Q[m]) return; this.mode = m; this.k = 1; this.chk = null; this.rest = this.lock = this.slow = this.bad = this.good = 0; this.gw = 120; try { localStorage.setItem(this.KEY, m); } catch (e) { /* 存不了就這次有效 */ } if (this.change) this.change(); },
  /* 每次螢幕更新都會問一次：這次要不要動？回傳 0 = 休息；1 = 動一格，2 = 3D 也畫，4 = 介面也畫 */
  tick(t, g, box) {
    const d = t - (this.rt || t); this.rt = t; if (d > 3 && d < 60) { const L = this.dl; L.push(d); if (L.length >= 40) { /* 螢幕幾毫秒更新一次：只往快的認，手機變慢不能誤會成螢幕變慢。穩穩地慢了十秒才算真的換了更新率，最慢當 60 */ L.sort((a, b) => a - b); const v = Math.min(16.67, Math.max(3.9, L[8])); if (v < this.iv * 1.1) { this.iv = v < this.iv ? v : this.iv * .8 + v * .2; this.ivN = 0; } else if (L[32] - L[8] < 1.2 ? (this.ivN = (this.ivN || 0) + 1) > 14 : (this.ivN = 0)) { this.iv = v; this.ivN = 0; } L.length = 0; } }
    const H = g.hud, V = g.view, c = this.cfg(), hi = this.mode === 'hi', stage = !!V.fitStage, menu = !stage && !!(box || H.panel || H.modal); if (g.input.x || g.input.z || this.down || !this.pk) this.pk = t;
    let fps = c.fps; if (!hi && (t - this.pk > this.IDLE * 1e3 || this.rest > t)) fps = Math.min(fps, 30); if (menu && !hi && t - this.pk > 500) fps = Math.min(fps, 30);
    /* 螢幕更新率的整數分之一，間隔才會平均：120 → 60、144 → 72、90 → 45。「漂亮」在 90 的螢幕上畫滿 */
    const r = 1000 / this.iv / fps, n = Math.max(1, hi ? Math.floor(r + .1) : Math.ceil(r - .45)), tg = n * this.iv; if (Math.abs(tg - this.tg) > 2) { this.acc = tg / 1e3; this.slow = this.bad = 0; if (this.chk) this.chk = null; } this.tg = tg; if (t - this.lw < tg - this.iv * .5) return 0;
    const dt = Math.min(.1, (t - this.lw) / 1e3) || .016; this.lw = t; this.t = t; let f = 1; if (this.dirty || !menu || t - this.gt > 62 - this.iv) { f |= 2; this.gt = t; }
    /* 站著不動時介面一秒畫 30 次；走動、按著、開選單時照樣跟著畫面走 */
    const m = V.cam, sp = Math.hypot(m.x - this.cam.x, m.z - this.cam.z) / dt; this.cam.x = m.x; this.cam.z = m.z; if (this.dirty || hi || menu || stage || tg > 20 || sp > .8 || g.input.x || g.input.z || t - this.ht > 28) { f |= 4; this.ht = t; } this.dirty = false; return f;
  },
  /* 跟不上就先把解析度降一級，降了沒用就還原；還是跟不上（多半是手機已經熱了）就改 30 張讓它涼兩分鐘。順了一陣子再慢慢調回來。回傳「這一格要走多少時間」 */
  pace(raw, t) {
    this.acc += (raw - this.acc) * .05; const a = this.acc, T = this.tg / 1e3; let ch = false;
    if (this.chk) { if (++this.chk.n > 90) { if (a > this.chk.a * .94) { this.k = this.chk.k; this.lw2 = Math.min(36e5, (this.lw2 || 9e4) * 2); this.lock = t + this.lw2; ch = true; } this.chk = null; } }
    else if (a > T * 1.15) { this.good = 0; if (t > this.lock && this.k > .55 && ++this.slow > 45) { if (t - this.up < 4e4) this.gw = Math.min(1800, this.gw * 2); this.chk = { a, k: this.k, n: 0 }; this.k = Math.max(.55, this.k - .15); this.slow = 0; ch = true; } } else { this.slow = Math.max(0, this.slow - 1); if (this.k < 1 && a < T * 1.06 && (this.good += raw) > this.gw) { this.good = 0; this.k = Math.min(1, this.k + .15); this.up = t; ch = true; } }
    if (this.mode !== 'hi' && T < .025 && a > T * 1.3 && !this.chk && (this.k <= .55 || t < this.lock)) { if (++this.bad > 180) { this.bad = 0; this.rest = t + 12e4; } } else this.bad = Math.max(0, this.bad - 2);
    if (ch && this.change) this.change(); return Math.abs(raw - a) < .006 ? a : raw;
  },
  /* ---- 手機上的小零件少切幾刀 ----
     圓的東西切幾邊，看它在畫面上多大：誤差不到半個點就看不出來。只有手機大小的螢幕才做，「漂亮」不做。main.js 一載入就叫（那時遊戲還沒開） */
  E: .012, e: 0,
  hook() {
    if (this.hooked) return; this.hooked = 1; this.text(); this.small = Math.min(innerWidth, innerHeight) < 600; if (this.mode === 'hi' || !this.small) return; const on = f => function (...a) { const o = PERF.e; PERF.e = PERF.E; try { return f.apply(this, a); } finally { PERF.e = o; } };
    try { if (typeof buildModels === 'function') buildModels = on(buildModels); } catch (e) { /* 換不了就用原本的 */ }
    if (typeof CampRun !== 'undefined' && CampRun.sync) CampRun.sync = on(CampRun.sync); // 換營地時蓋地形、圍牆、樹
    if (typeof CampLive !== 'undefined') CampLive.prototype.mesh = on(CampLive.prototype.mesh);
  },
  /* 傷害數字會放大縮小：原本每換一個大小就重畫一張小圖，打王時最吃力。改成幾種固定大小，貼的時候再縮；寬度也記起來不重量 */
  SZ: [12, 14, 16, 18, 21, 24, 28, 32, 37, 43, 50, 58, 68, 80, 95],
  text() {
    if (typeof Hud === 'undefined') return; const P = Hud.prototype, T0 = P.T, w0 = P.world; if (!T0 || !w0 || !/this\.spr\('t' \+ s \+ z/.test(String(T0))) return;
    P.world = function (...a) { this._wt = 1; try { return w0.apply(this, a); } finally { this._wt = 0; } };
    P.T = function (c, s, x, y, size, col, al = 'left', w = 800, st) {
      if (!st) return T0.call(this, c, s, x, y, size, col, al, w, st); s = String(s); const p = st[1]; let z = Math.round(size); if (this._wt && z > 12) z = PERF.SZ.find(v => v >= size) || z; const k = 't' + s + z + w + col + st[0] + p; let q = this.sp.get(k); if (q) q.f = this.t;
      if (!q || q.tw === undefined) { this.font(c, z, w); const tw = c.measureText(s).width; q = this.spr(k, tw + p * 2 + 4, z * 1.5 + p * 2, g => { this.font(g, z, w); g.textAlign = 'left'; g.textBaseline = 'middle'; strokeText(g, s, p + 2, z * .75 + p, col, st[0], p); }); q.tw = tw; }
      const r = size / z, W = q.tw * r; c.drawImage(q.cv, x - (p + 2) * r - (al === 'center' ? W / 2 : al === 'right' ? W : 0), y - (z * .75 + p) * r, q.w * r, q.h * r);
    };
  },
  seg(R, s) { if (!this.e || s < 8) return s; return Math.min(s, Math.max(6, Math.ceil(3.1416 / Math.sqrt(2 * this.e / Math.max(R, 1e-3))))); },
  /* ---- 設定裡的一列。回傳下一個 y；low = 橫放的手機，沒有說明那行 ---- */
  rowH: (low) => low ? 46 : 74,
  row(H, c, x, yy, W, low) {
    const L = [['auto', '自動'], ['save', '省電'], ['hi', '漂亮']], x0 = x + 82, w = W - 82 - 22, bw = w / 3; H.T(c, '畫面', x + 26, yy + 20, 17, '#352f63', 'left', 900); c.fillStyle = '#dcd4ee'; rr(c, x0, yy, w, 40, 20); c.fill();
    L.forEach(([k, n], i) => { const on = this.mode === k; if (on) { c.fillStyle = '#23b3a2'; rr(c, x0 + i * bw + 3, yy + 3, bw - 6, 34, 17); c.fill(); } H.T(c, n, x0 + (i + .5) * bw, yy + 21, 16, on ? '#fff' : '#5b5488', 'center', 900); H.hit(x0 + i * bw, yy - 4, bw, 48, () => { this.set(k); H.act('tap'); }, { id: 'gfx' + k }); });
    if (!low) H.fit(c, { auto: '順又不燙，放著不動時自己省電', save: '手機最涼，動作沒那麼滑順', hi: '最清楚，但比較耗電、會熱' }[this.mode], x + W / 2, yy + 55, 13.5, '#5b5488', 'center', 700, W - 44); return yy + this.rowH(low);
  },
};
try { const m = localStorage.getItem(PERF.KEY); if (PERF.Q[m]) PERF.mode = m; } catch (e) { /* 沒有就用自動 */ }
if (typeof window !== 'undefined' && window.addEventListener) { const o = { capture: true, passive: true }, poke = () => { PERF.pk = performance.now(); }; for (const e of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(e, poke, o); window.addEventListener('pointerdown', () => { PERF.down = 1; }, o); for (const e of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(e, () => { PERF.down = 0; poke(); }, o); }
(() => {
  if (typeof Gfx === 'undefined') return; const G = Gfx.prototype, mesh0 = G.mesh, set0 = G.setShadow;
  /* 頂點 36 位元組縮成 20：法線和顏色用一個位元組就夠準。顏色超過 1 的那幾個維持原樣 */
  G.mesh = function (g, opt = {}) {
    const n = g.p.length / 3; let ok = true; for (let i = 0; i < g.c.length; i++) if (g.c[i] > 1 || g.c[i] < 0) { ok = false; break; }
    const gl = this.gl; if (!ok || !gl.UNSIGNED_BYTE || !gl.isContextLost) return mesh0.call(this, g, opt); // 測試用的假 WebGL 走原本的路
    const buf = new ArrayBuffer(n * 20), F = new Float32Array(buf), B = new Int8Array(buf), U = new Uint8Array(buf); for (let i = 0; i < n; i++) { const o = i * 5, b = i * 20, k = i * 3; F[o] = g.p[k]; F[o + 1] = g.p[k + 1]; F[o + 2] = g.p[k + 2]; for (let j = 0; j < 3; j++) { B[b + 12 + j] = Math.round(g.n[k + j] * 127); U[b + 16 + j] = Math.round(g.c[k + j] * 255); } }
    const bd = gl.bufferData, own = Object.prototype.hasOwnProperty.call(gl, 'bufferData'), me = this; let hit = 0; /* 借用原本的 mesh 算外框，只把頂點換成縮過的 */ gl.bufferData = function (t, d, u) { if (!hit && t === gl.ARRAY_BUFFER) { hit = 1; return bd.call(gl, t, buf, u); } return bd.call(gl, t, d, u); }; let m; try { m = mesh0.call(me, g, opt); } finally { if (own) gl.bufferData = bd; else delete gl.bufferData; } m.sm = 1; if (m.r > 3) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < g.p.length; i++) { const k = i % 3, v = g.p[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } m.bx = [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2]; } return m;
  };
  const up2 = (n) => { let c = 1; while (c < n) c *= 2; return c; };
  /* 實例放在固定的位置，數量變多才重排；這樣每個 mesh 的接線（VAO）接一次就好 */
  class Slots {
    constructor(G, k) { this.G = G; this.k = k; this.b = G.gl.createBuffer(); this.a = new Float32Array(0); this.tot = 0; this.ver = 0; }
    fit(L, cnt) { const k = this.k, fr = this.G.fr; let bad = false; for (const m of L) { const n = m[cnt]; if (n > (m[k + 'c'] || 0)) { m[k + 'c'] = up2(n); bad = true; } m[k + 'u'] = fr; } if (!bad) return; let o = 0; for (const m of this.G.meshes) { if (!m[k + 'c']) continue; if (fr - m[k + 'u'] > 900) { m[k + 'c'] = 0; continue; } m[k + 'o'] = o; o += m[k + 'c']; } this.tot = o; this.ver++; if (this.a.length < o * this.w || this.a.length > o * this.w * 3) this.a = new Float32Array(o * this.w); }
  }
  const init = (g) => {
    const gl = g.gl; g.fr = 0; g.vx = gl.getExtension('OES_vertex_array_object'); g.sM = new Slots(g, 'M'); g.sM.w = 16; g.sS = new Slots(g, 'S'); g.sS.w = 12; g.pg = {}; g.sLP = new Float32Array(16); g.shT = -1e9; g.vs = new Set();
    /* 先把會用到的著色器都編好，玩到一半才不會頓一下 */ for (const n of [0, 2, 5]) prog(g, 0, n); prog(g, 1, 5);
  };
  const prog = (g, cut, nl) => { const k = cut + '_' + nl; return g.pg[k] || (g.pg[k] = g.prog(PERF_VS, PERF_FS(cut, nl), ['aP', 'aN', 'aC', 'i0', 'i1', 'i2', 'iT'])); };
  G.setShadow = function (s) { if (this.ss === s && this.sf) return; set0.call(this, s); this.shT = -1e9; };
  /* 接線：哪個欄位在緩衝區的哪裡 */
  const wire = (g, m, sh) => {
    const gm = sh && m.shMesh || m; /* 影子可以用低面數替身 m.shMesh */ const gl = g.gl, e = g.inst, S = sh ? g.sS : g.sM, st = gm.sm ? 20 : 36, k = S.k; gl.bindBuffer(gl.ARRAY_BUFFER, gm.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0); e.vertexAttribDivisorANGLE(0, 0);
    if (!sh) { gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); if (m.sm) { gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 12); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 20, 16); } else { gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24); } e.vertexAttribDivisorANGLE(1, 0); e.vertexAttribDivisorANGLE(2, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, S.b); const b = sh ? 1 : 3, n = sh ? 3 : 4, w = S.w * 4; for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(b + i); gl.vertexAttribPointer(b + i, 4, gl.FLOAT, false, w, m[k + 'o'] * w + i * 16); e.vertexAttribDivisorANGLE(b + i, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gm.eb);
  };
  const drawAll = (g, L, cnt, sh) => {
    const S = sh ? g.sS : g.sM, k = S.k, V = g.vx, e = g.inst, gl = g.gl; if (!V) g.attrs(sh ? 4 : 7);
    for (const m of L) { const n = m[cnt]; if (V) { let v = m[k + 'v']; if (!v) { v = m[k + 'v'] = V.createVertexArrayOES(); g.vs.add(m); m[k + 'w'] = -1; } V.bindVertexArrayOES(v); if (m[k + 'w'] !== S.ver) { wire(g, m, sh); m[k + 'w'] = S.ver; } } else wire(g, m, sh); const gm = sh && m.shMesh || m; e.drawElementsInstancedANGLE(gl.TRIANGLES, gm.ct, gm.it, 0, n); PERF.stats.calls++; PERF.stats[sh ? 'shTris' : 'tris'] += gm.ct / 3 * n; }
  };
  G.flush = function (w, h, tex) {
    const gl = this.gl, e = this.env, V = this.VP, LP0 = this.LP, st = PERF.stats; if (!this.pg) init(this); this.fr++; st.calls = st.tris = st.shTris = st.sh = 0;
    /* 影子一秒畫 30 次就夠：人走一格才 5 公分，看不出來。鏡頭跳很遠或光變了就馬上重畫 */
    const now = PERF.t === null ? performance.now() : PERF.t, sl = this.sLP; let mv = 0; for (let i = 0; i < 12; i++) if (Math.abs(sl[i] - LP0[i]) > 1e-6) mv = 1; if (Math.abs(sl[12] - LP0[12]) + Math.abs(sl[13] - LP0[13]) > .06) mv = 1;
    const re = mv || now - this.shT > PERF.cfg().sh || now < this.shT; if (re) { sl.set(LP0); this.shT = now; } const P = sl;
    /* 有亮的燈，而且照得到畫面裡 */
    const pl = this.pl, pc = this.pc, U = this._u || (this._u = { pl: new Float32Array(20), pc: new Float32Array(15) }); let nl = 0; const qx = Math.hypot(V[3] - V[0], V[7] - V[4], V[11] - V[8]), qX = Math.hypot(V[3] + V[0], V[7] + V[4], V[11] + V[8]), qy = Math.hypot(V[3] - V[1], V[7] - V[5], V[11] - V[9]), qY = Math.hypot(V[3] + V[1], V[7] + V[5], V[11] + V[9]);
    const F = [V[3] + V[0], V[7] + V[4], V[11] + V[8], V[15] + V[12], qX, V[3] - V[0], V[7] - V[4], V[11] - V[8], V[15] - V[12], qx, V[3] + V[1], V[7] + V[5], V[11] + V[9], V[15] + V[13], qY, V[3] - V[1], V[7] - V[5], V[11] - V[9], V[15] - V[13], qy];
    for (let i = 0; i < 5; i++) { const x = pl[i * 4], y = pl[i * 4 + 1], z = pl[i * 4 + 2], r = pl[i * 4 + 3]; if (r <= .11 || pc[i * 3] + pc[i * 3 + 1] + pc[i * 3 + 2] < .002) continue; let out = false; for (let q = 0; q < 20; q += 5) if (F[q] * x + F[q + 1] * y + F[q + 2] * z + F[q + 3] < -r * F[q + 4]) out = true; if (out) continue; for (let k = 0; k < 4; k++) U.pl[nl * 4 + k] = pl[i * 4 + k]; for (let k = 0; k < 3; k++) U.pc[nl * 3 + k] = pc[i * 3 + k]; nl++; }
    for (let i = nl; i < 5; i++) { U.pl[i * 4] = U.pl[i * 4 + 1] = U.pl[i * 4 + 2] = 1e4; U.pl[i * 4 + 3] = .1; U.pc[i * 3] = U.pc[i * 3 + 1] = U.pc[i * 3 + 2] = 0; }
    /* 一個一個看：畫面裡看得到嗎？影子會落進畫面嗎？整個在霧裡的也不用畫 */
    const fz = e.fogP[0] - 1 / e.fogP[1], fx = e.fogP[2] + 1 / e.fogP[3], Ln = this.Ln, ly = Math.max(.2, Ln[1]), gy = (this._ty || 0) - 5, A = this.LA || (this.LA = []), B = this.LB || (this.LB = []), C = this.LC || (this.LC = []), D = this.LD || (this.LD = []), Sh = this.LS || (this.LS = []); A.length = B.length = C.length = D.length = Sh.length = 0; let tot = 0;
    for (const m of this.meshes) {
      const n = m.n; if (!n) continue; if (m.fa === undefined || m.fa.length < n) m.fa = new Uint8Array(up2(n)); const a = m.a, fa = m.fa, b = m.bx; /* 大塊的用盒子量，比用球準 */ let k1 = 0, k2 = 0, cut = 0, lit = 0;
      for (let i = 0; i < n; i++) {
        const o = i * 16, x = a[o] * m.cx + a[o + 1] * m.cy + a[o + 2] * m.cz + a[o + 3], y = a[o + 4] * m.cx + a[o + 5] * m.cy + a[o + 6] * m.cz + a[o + 7], z = a[o + 8] * m.cx + a[o + 9] * m.cy + a[o + 10] * m.cz + a[o + 11];
        const R = m.r * Math.sqrt(Math.max(a[o] * a[o] + a[o + 4] * a[o + 4] + a[o + 8] * a[o + 8], a[o + 1] * a[o + 1] + a[o + 5] * a[o + 5] + a[o + 9] * a[o + 9], a[o + 2] * a[o + 2] + a[o + 6] * a[o + 6] + a[o + 10] * a[o + 10])) + .02;
        let v = 1, s = m.cast ? 1 : 0; const t = Math.max(0, (y - gy) / ly), X = x - Ln[0] * t, Y = y - Ln[1] * t, Z = z - Ln[2] * t;
        for (let q = 0; q < 20; q += 5) { const d = F[q] * x + F[q + 1] * y + F[q + 2] * z + F[q + 3], lim = b ? -.02 - Math.abs(F[q] * a[o] + F[q + 1] * a[o + 4] + F[q + 2] * a[o + 8]) * b[0] - Math.abs(F[q] * a[o + 1] + F[q + 1] * a[o + 5] + F[q + 2] * a[o + 9]) * b[1] - Math.abs(F[q] * a[o + 2] + F[q + 1] * a[o + 6] + F[q + 2] * a[o + 10]) * b[2] : -R * F[q + 4]; if (d < lim) { v = 0; if (s && F[q] * X + F[q + 1] * Y + F[q + 2] * Z + F[q + 3] < lim) s = 0; } }
        if (z + R < fz || Math.abs(x) - R > fx) { v = 0; if (Z + R < fz) s = 0; }
        if (v) { k1++; if (a[o + 15] < 0) cut = 1; if (!lit && nl) for (let q = 0; q < nl; q++) { const dx = U.pl[q * 4] - x, dy = U.pl[q * 4 + 1] - y, dz = U.pl[q * 4 + 2] - z, r = U.pl[q * 4 + 3] + R; if (dx * dx + dy * dy + dz * dz < r * r) { lit = 1; break; } } }
        if (s && re) { if (Math.abs(P[0] * x + P[4] * y + P[8] * z + P[12]) > 1 + R * Math.hypot(P[0], P[4], P[8]) || Math.abs(P[1] * x + P[5] * y + P[9] * z + P[13]) > 1 + R * Math.hypot(P[1], P[5], P[9])) s = 0; else k2++; }
        fa[i] = v | s << 1;
      }
      m.k1 = k1; m.k2 = re ? k2 : 0; if (k1) { tot += k1; (cut ? A : m.ground ? D : lit ? B : C).push(m); m.li = lit; } if (m.k2) Sh.push(m);
    }
    st.inst = this.stats.inst = tot;
    const put = (S, bit, L) => { const k = S.k + 'o', W = S.w, T = S.a; for (const l of L) for (const m of l) { let o = m[k] * W; const a = m.a, fa = m.fa, n = m.n; for (let i = 0; i < n; i++) if (fa[i] & bit) { const q = i * 16; for (let j = 0; j < W; j++) T[o + j] = a[q + j]; o += W; } } if (!S.tot) return; gl.bindBuffer(gl.ARRAY_BUFFER, S.b); gl.bufferData(gl.ARRAY_BUFFER, T.subarray(0, S.tot * W), gl.DYNAMIC_DRAW); };
    const all = [A, B, C, D], L = this._l || (this._l = []); L.length = 0; for (let j = 0; j < 4; j++) { const l = all[j]; for (let i = 0; i < l.length; i++) L.push(l[i]); } this.sM.fit(L, 'k1'); put(this.sM, 1, all);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    if (re) { st.sh = 1; this.sS.fit(Sh, 'k2'); put(this.sS, 2, [Sh]); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.ss, this.ss); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pS.p); gl.uniformMatrix4fv(this.pS.u.uLP, false, P); drawAll(this, Sh, 'k2', 1); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st);
    const use = (cut, n) => { const p = prog(this, cut, n), u = p.u; gl.useProgram(p.p); if (p.fr === this.fr) return; p.fr = this.fr; gl.uniformMatrix4fv(u.uVP, false, V); gl.uniformMatrix4fv(u.uLP, false, P); gl.uniform3fv(u.uL, Ln); gl.uniform3fv(u.uSun, e.sun); gl.uniform3fv(u.uAmb, e.amb); gl.uniform3fv(u.uSky, e.sky); gl.uniform3fv(u.uFog, e.fog); gl.uniform4fv(u.uFogP, e.fogP); gl.uniform3fv(u.uEye, this.eye); if (n) { gl.uniform4fv(u.uPL, U.pl.subarray(0, n * 4)); gl.uniform3fv(u.uPC, U.pc.subarray(0, n * 3)); } gl.uniform1f(u.uTx, 1.3 / this.ss); gl.uniform1i(u.uSh, 0); };
    const NL = nl === 0 ? 0 : nl < 3 ? 2 : 5; /* 人和東西先畫，地面最後：被擋住的地面就不用算了 */ if (A.length) { use(1, 5); drawAll(this, A, 'k1', 0); } if (B.length) { use(0, NL); drawAll(this, B, 'k1', 0); } if (C.length) { use(0, 0); drawAll(this, C, 'k1', 0); }
    if (D.length) { const a = this._dA || (this._dA = []), b = this._dB || (this._dB = []); a.length = 0; b.length = 0; for (let i = 0; i < D.length; i++) (D[i].li ? b : a).push(D[i]); if (a.length) { use(0, 0); drawAll(this, a, 'k1', 0); } if (b.length) { use(0, NL); drawAll(this, b, 'k1', 0); } }
    if (this.vx) this.vx.bindVertexArrayOES(null);
    if (this.vx && this.fr < 4 && gl.getError && gl.getError() && !gl.isContextLost()) { console.warn('VAO 不能用，改回一個一個接線'); this.vx = null; this.shT = -1e9; } /* 有的顯示卡說有 VAO 卻不能用，畫面會整片空白 */
    if (this.decN) {
      const d = this.pD, ext = this.inst; gl.useProgram(d.p); this.attrs(5); gl.uniformMatrix4fv(d.u.uVP, false, V); gl.uniform3fv(d.u.uR, this.R); gl.uniform3fv(d.u.uU, this.U); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(d.u.uTex, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); ext.vertexAttribDivisorANGLE(0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.bufferData(gl.ARRAY_BUFFER, this.decA.subarray(0, this.decN * 16), gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16); ext.vertexAttribDivisorANGLE(1 + i, 1); }
      ext.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, this.decN); st.calls++;
    }
    this.stats.calls = st.calls; for (const m of this.meshes) m.n = 0; this.decN = 0;
    /* 搬營地後舊的東西不在名單上了，接線也一起丟掉，記憶體才不會越積越多 */
    if (this.vx && this.fr % 240 === 0) { const on = new Set(this.meshes); for (const m of this.vs) if (!on.has(m)) { for (const k of ['Mv', 'Sv']) if (m[k]) { this.vx.deleteVertexArrayOES(m[k]); m[k] = null; } this.vs.delete(m); } }
  };
})();

/* 圓球、圓柱、管子、圓角冰塊：照大小決定切幾邊（PERF.e = 0 時跟原本一模一樣） */
(() => {
  if (typeof Geo === 'undefined') return; const P = Geo.prototype, z = g => { const m = g.x.m; return Math.sqrt(Math.max(m[0] * m[0] + m[4] * m[4] + m[8] * m[8], m[1] * m[1] + m[5] * m[5] + m[9] * m[9], m[2] * m[2] + m[6] * m[6] + m[10] * m[10])); }, mx = L => { let r = 0; for (const q of L) if (q[0] > r) r = q[0]; return r; };
  const b0 = P.ball, l0 = P.lathe, t0 = P.tube, o0 = P.torus, x0 = P.box;
  P.ball = function (rx, ry, rz, c, s = 14) {
    if (!PERF.e || s < 6) return b0.call(this, rx, ry, rz, c, s); const R = Math.max(rx, ry, rz) * z(this), n = Math.min(s, Math.max(4, Math.ceil(3.1416 / Math.sqrt(2 * PERF.e / Math.max(R, 1e-3))))), nv = Math.min(Math.max(5, s >> 1), Math.max(3, Math.ceil(n / 2) + (n < 6 ? 0 : 1)));
    return this.grid(n, nv, (u, v) => { const a = u * 6.28318, b = v * 3.14159, sb = Math.sin(b), x = Math.sin(a) * sb, y = Math.cos(b), zz = Math.cos(a) * sb; return [x * rx, y * ry, zz * rz, x / rx, y / ry, zz / rz]; }, c);
  };
  P.lathe = function (prof, c, s = 14, flat = false) { return l0.call(this, prof, c, PERF.seg(mx(prof) * z(this), s), flat); };
  P.tube = function (pts, c, s = 8) { let r = 0; for (const q of pts) if (q[3] > r) r = q[3]; return t0.call(this, pts, c, PERF.seg(r * z(this), s)); };
  P.torus = function (R, r, c, s = 16, t = 8) { const k = z(this); return o0.call(this, R, r, c, PERF.seg(R * k, s), PERF.seg(r * k, t)); };
  P.box = function (w, h, d, c, r = .06, n = Math.max(w, h, d) < .8 ? 1 : 2) { return x0.call(this, w, h, d, c, r, PERF.e && n > 1 && r * z(this) < .16 ? 1 : n); };
})();
