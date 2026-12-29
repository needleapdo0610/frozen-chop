/* 砍到天荒地凍 — 省力：同樣的畫面，手機少做很多白工。
   放在 gfx.js 後面、其他檔案前面。沒有這個檔案遊戲照跑，只是比較耗電。
   一、畫圖引擎換一套送法（看起來一樣）：畫面外的不送、影子一秒畫 30 次、著色器少算看不到的東西、每次畫圖只叫顯示卡兩聲。
   二、節拍：最少一秒 60 張，開選單、放著不動、省電都一樣。跟不上時先降解析度、影子和飄雪，不降張數。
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
const PERF_FS = (cut, nl, fx = 1) => fx ? `precision mediump float;
varying vec3 vN,vC; varying highp vec3 vW,vS; varying float vG;
uniform highp sampler2D uSh; uniform vec3 uL,uSun,uAmb,uSky,uFog; uniform highp vec3 uEye; uniform highp vec4 uFogP; uniform vec4 uMat; uniform highp vec2 uRes; uniform highp float uTx;
${nl ? `uniform highp vec4 uPL[${nl}]; uniform vec3 uPC[${nl}];` : ''}
highp float dec(highp vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float sh(vec2 o,highp float z){return step(z,dec(texture2D(uSh,vS.xy*.5+.5+o*uTx)));}
float h2(highp vec2 p){highp vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){${cut ? ' if(vG<0.){ highp vec2 q=mod(floor(gl_FragCoord.xy),2.); float b=(q.x<.5?(q.y<.5?.2:.8):(q.y<.5?1.:.45)); if(b<-vG) discard; }' : ''}
 highp float f0=max((uFogP.x-vW.z)*uFogP.y,(abs(vW.x)-uFogP.z)*uFogP.w); if(f0>=1.){ gl_FragColor=vec4(uFog,1.); return; }
 vec3 n=normalize(vN); vec3 V=normalize(vec3(uEye-vW));
 vec3 baseC=vC;
 if(uMat.z>.5&&n.y>.55){
  float isSnow=smoothstep(.68,.84,baseC.b);
  float spk=h2(floor(vW.xz*16.0));
  baseC+=vec3(.95,.98,1.)*(max(0.,spk-.985)*6.0*isSnow);
 }
 float ndl=dot(n,uL); float lit=smoothstep(-.12,.62,ndl); float s=1.;
 if(lit>0.){ highp vec2 sp=abs(vS.xy); if(max(sp.x,sp.y)<.98){ highp float z=vS.z*.5+.5-.0016-.0022*(1.-clamp(ndl,0.,1.));
  s=.2*(sh(vec2(-1.05,-.44),z)+sh(vec2(.44,-1.05),z)+sh(vec2(1.05,.44),z)+sh(vec2(-.44,1.05),z)+sh(vec2(0.),z)); } }
 vec3 shCol=mix(vec3(.64,.66,.84),vec3(1.),s);
 float litS=min(lit,mix(.06,1.,s));
 vec3 c=baseC*(mix(uAmb,uSky,n.y*.5+.5)*shCol+uSun*litS);
 if(uMat.x>.01){
  vec3 H=normalize(uL+V);
  float nh=max(0.,dot(n,H)); float s2=nh*nh; s2*=s2; s2*=s2; s2*=s2; s2*=s2;
  c+=vec3(1.,.96,.92)*(s2*nh*nh*uMat.x*(.35+.65*litS));
 }
${nl ? ` for(int i=0;i<${nl};i++){ highp vec3 d=uPL[i].xyz-vW; highp float r=uPL[i].w; float a=1.-dot(d,d)/(r*r); if(a>0.) c+=baseC*uPC[i]*(a*a*(.45+.55*max(0.,dot(n,vec3(normalize(d)))))); }` : ''}
 float rm=1.-max(0.,dot(n,V));
 c+=mix(uSky,vec3(.86,.95,1.),.45)*(rm*rm*rm*.38*uMat.w*(.45+.55*litS));
 c=mix(c,baseC*1.12,clamp(vG,0.,1.)); if(vG>1.) c=mix(c,vec3(1.),min(1.,vG-1.));
 float f=max(0.,f0); c=mix(c,uFog,f*f*(3.-2.*f)*.58);
 float l=dot(c,vec3(.299,.587,.114));
 c=mix(vec3(l),c,1.34)*.855+mix(vec3(-.034,-.028,-.008),vec3(.006,.004,-.006),clamp(l*1.5-.15,0.,1.));
 gl_FragColor=vec4(clamp(c,0.,1.),1.); }` : `precision mediump float;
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
  /* 每種畫質：dpr 每點幾個像素（最多）、px 總像素上限、ss 影子圖大小、sh 影子多久重畫一次（毫秒）。張數不在這裡調：一律 60 以上 */
  Q: { auto: { dpr: 2.5, px: 2.6e6, ss: 2048, sh: 28 }, save: { dpr: 1.5, px: 1.1e6, ss: 1024, sh: 45 }, hi: { dpr: 2.5, px: 2.6e6, ss: 2048, sh: 0 } },
  PHONE: { dpr: 2, px: 1.7e6, ss: 1536 }, // 自動模式遇到手機大小的螢幕
  KEY: 'chop-gfx', mode: 'auto', small: false, dirty: true, t: null, stats: { calls: 0, inst: 0, tris: 0, shTris: 0, sh: 0 },
  /* ---- 節拍 ---- */
  iv: 16.67, dl: [], lw: -1e9, tg: 16.67, down: 0, k: 1, lite: 0, acc: 1 / 60, cpu: 6, slow: 0, good: 0, gw: 120, lock: 0, up: -1e9, chk: null,
  cfg() { const q = this.Q[this.mode] || this.Q.auto, c = this.mode === 'auto' && this.small ? { ...q, ...this.PHONE } : { ...q }; if (this.lite) c.sh = Math.max(c.sh, 45); return c; },
  shadow() { const s = this.cfg().ss; return this.k < .8 ? Math.min(1024, s) : s; },
  /* 這個寬高每點要畫幾個像素 */
  dpr(w, h, sd) { this.small = Math.min(w, h) < 600; const c = this.cfg(); this.dirty = true; return Math.min(sd, c.dpr, Math.max(1, Math.sqrt(c.px / (w * h)))) * this.k; },
  set(m) { if (!this.Q[m]) return; this.mode = m; this.k = 1; this.thin(0); this.chk = null; this.lock = this.slow = this.good = 0; this.gw = 120; try { localStorage.setItem(this.KEY, m); } catch (e) { /* 存不了就這次有效 */ } if (this.change) this.change(); },
  /* 每次螢幕更新都會問一次：這次要不要畫？0 = 不用（螢幕比 60 快一倍以上才會），7 = 規則、3D、介面都走。
     螢幕 60 → 60、90 → 90、120 → 60、144 → 72。照螢幕更新的次數數，不照毫秒，時間抖一點也不會忽快忽慢 */
  tick(t) {
    const d = t - (this.rt || t); this.rt = t; if (d > 3 && d < 60) { const L = this.dl; L.push(d); if (L.length >= 24) { L.sort((a, b) => a - b); this.iv = Math.min(16.67, L[12]); L.length = 0; } }
    const n = Math.max(1, Math.floor(17.4 / this.iv)); this.tg = n * this.iv; if (n > 1 && !this.dirty && t - this.lw < (n - .5) * this.iv) return 0; this.lw = t; this.t = t; this.dirty = false; this.w0 = performance.now(); return 7;
  },
  /* 一格做完了：記下這一格手機自己算了多久 */
  end() { const w = performance.now() - this.w0; this.cpu += (w - this.cpu) * .05; if (this.show) this.count(w); },
  /* 少飄一點雪、少噴一點火花：手機算得慢時才用。0 全開、1 少一半、2 最少 */
  thin(n) { this.lite = n; if (typeof SKY !== 'undefined') SKY.q = n > 1 ? .25 : n ? .5 : 1; },
  /* 跟不上 60 時先降畫質，張數不動。先看卡在哪裡：手機算得慢 → 少飄東西；畫得慢 → 解析度降一級、影子變粗。降了沒用就還原。順了一陣子再慢慢調回來。回傳「這一格要走多少時間」 */
  pace(raw, t) {
    if (raw < .1) this.acc += (raw - this.acc) * .05; const a = this.acc, T = this.tg / 1e3; let ch = false;
    if (this.chk) { if (++this.chk.n > 90) { if (a > this.chk.a * .94) { if (this.chk.k !== this.k) { this.k = this.chk.k; ch = true; } this.lw2 = Math.min(36e5, (this.lw2 || 9e4) * 4); this.lock = t + this.lw2; } this.chk = null; } }
    else if (a > T * 1.12) { this.good = 0; if (++this.slow > 40) { this.slow = 0; if (this.cpu > 11 && this.lite < 2) this.thin(this.lite + 1); else if (t > this.lock && this.k > .55) { if (t - this.up < 4e4) this.gw = Math.min(1800, this.gw * 2); this.chk = { a, k: this.k, n: 0 }; this.k = Math.max(.55, this.k - .15); ch = true; } } }
    else { this.slow = Math.max(0, this.slow - 1); if ((this.k < 1 || this.lite) && a < T * 1.05 && (this.good += raw) > this.gw) { this.good = 0; this.up = t; if (this.k < 1) { this.k = Math.min(1, this.k + .15); ch = true; } else if (this.cpu < 9) this.thin(this.lite - 1); } }
    if (ch && this.change) this.change(); return Math.abs(raw - a) < .006 ? a : raw;
  },
  /* ---- 先把整座營地看過一遍：每一區排一次、不送去畫。商店、設施、地標都是第一次看到才捏模型，先捏好，走過去才不會頓 ---- */
  dry: false,
  spots() { const o = [], L = typeof Lay !== 'undefined' && Lay.now; if (!L || !L.cells) return o; const C = Object.values(L.cells); let a = 1e9, b = -1e9, p = 1e9, q = -1e9; for (const c of C) { a = Math.min(a, c.x - c.w / 2); b = Math.max(b, c.x + c.w / 2); p = Math.min(p, c.z - c.h / 2); q = Math.max(q, c.z + c.h / 2); } for (let z = p + 8; z < q + 12; z += 24) for (let x = a + 6; x < b + 6; x += 18) if (C.some(c => Math.abs(c.x - x) < c.w / 2 + 12 && Math.abs(c.z - z) < c.h / 2 + 16)) o.push([x, z]); return o; },
  look(g, at) { const V = g.view, c = V.cam, k = { ...c }, R = V.bTop, n = V.parts.length; this.dry = true; try { c.x = at[0]; c.z = at[1]; c.shake = 0; V.render(innerWidth, innerHeight); } finally { this.dry = false; Object.assign(c, k); V.bTop = R; V.parts.length = Math.min(n, V.parts.length); } },
  /* 開遊戲時：在載入畫面後面做 */
  warm(g) { for (const q of this.spots()) this.look(g, q); },
  /* ---- 搬營地的幕：新營地的地形要算一下（慢的手機一兩秒）。先用雪把畫面蓋住，蓋好了才算，算好才拉開。
     雪是 CSS 動畫，遊戲在算的時候它照樣在飄。回傳 true = 這一格別的都先不要做 ---- */
  cov: null, layL: null,
  cover(g, t) {
    if (typeof Lay === 'undefined' || typeof document === 'undefined' || !document.body || !document.body.appendChild) return false; const C = this.cov;
    if (!C) { const L = Lay.now, was = this.layL; this.layL = L; if (!was || was === L) return false; this.cov = { t, n: 0, q: null, el: this.sheet() }; return true; }
    if (t - C.t < 320) return true; if (!C.q) { C.q = this.spots(); try { g.view.update(1 / 60); } catch (e) { /* 下面照畫 */ } this.look(g, [g.sim.p.x, g.sim.p.z]); this.look(g, [g.sim.p.x, g.sim.p.z]); return true; }
    const t0 = performance.now(); while (C.n < C.q.length && performance.now() - t0 < 10) this.look(g, C.q[C.n++]); if (C.n < C.q.length) return true;
    const el = C.el; this.cov = null; this.layL = Lay.now; this.dirty = true; el.style.animation = 'mvout .45s ease-in .12s both'; setTimeout(() => el.remove(), 700); return false;
  },
  sheet() {
    if (!document.getElementById('mvcss')) { const s = document.createElement('style'); s.id = 'mvcss'; s.textContent = '@keyframes mvin{from{opacity:0}}@keyframes mvout{to{opacity:0}}@keyframes mvfall{to{transform:translate3d(-360px,360px,0)}}#mv{position:fixed;inset:0;z-index:4;overflow:hidden;pointer-events:none;background:linear-gradient(#dfe6fb,#f7f8ff);animation:mvin .28s ease-out both;display:flex;align-items:center;justify-content:center;font:900 24px GoRound,"PingFang TC","Noto Sans TC",sans-serif;color:#352f63}#mv i{position:absolute;inset:-370px -370px -10px -10px;background:radial-gradient(circle,#fff 0 6px,transparent 7px) 12px 31px/120px 120px,radial-gradient(circle,#fff 0 4px,transparent 5px) 41px 7px/90px 180px,radial-gradient(circle,#c3cff3 0 3px,transparent 4px) 22px 54px/72px 60px,radial-gradient(circle,#b4c3ef 0 2px,transparent 3px) 65px 80px/180px 90px,radial-gradient(circle,#fff 0 9px,transparent 10px) 140px 90px/360px 180px;animation:mvfall 2.6s linear infinite;will-change:transform}#mv b{position:relative;padding:8px 22px;border-radius:22px;background:#fff}@media (prefers-reduced-motion:reduce){#mv i{animation:none}}'; document.head.appendChild(s); }
    const old = document.getElementById('mv'); if (old) old.remove(); const d = document.createElement('div'); d.id = 'mv'; d.appendChild(document.createElement('i')); const b = document.createElement('b'); b.textContent = '搬家中…'; d.appendChild(b); document.body.appendChild(d); return d;
  },
  /* ---- 看張數：設定裡打開才有，平常連元素都不建 ---- */
  SHOW: 'chop-fps', show: false, fN: 0, fT: 0, fW: 0, fC: 0,
  meter(on) { this.show = on; this.fN = this.fW = this.fC = 0; this.fT = performance.now(); try { on ? localStorage.setItem(this.SHOW, '1') : localStorage.removeItem(this.SHOW); } catch (e) { /* 無妨 */ } let q = document.getElementById('fps'); if (!on) { if (q) q.remove(); return; } if (!q) { q = document.createElement('div'); q.id = 'fps'; q.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top) + 2px);z-index:3;padding:1px 8px;border-radius:9px;background:rgba(35,30,71,.72);color:#fff;font:800 12px/1.5 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre'; q.textContent = '量張數中'; document.body.appendChild(q); } },
  count(w) { const t = this.w0, d = t - (this.fL || t); this.fL = t; this.fN++; if (d < 400 && d > this.fW) this.fW = d; this.fC += w; if (t - this.fT < 1000) return; const n = Math.round(this.fN * 1000 / (t - this.fT)), q = document.getElementById('fps'); if (q) q.textContent = n + ' 張　最慢一張 ' + Math.round(this.fW) + ' 毫秒　手機算 ' + (this.fC / this.fN).toFixed(1) + (this.k < 1 ? '　畫質 ' + Math.round(this.k * 100) + '%' : ''); this.fT = t; this.fN = this.fW = this.fC = 0; },
  /* ---- 手機上的小零件少切幾刀 ----
     圓的東西切幾邊，看它在畫面上多大：誤差不到半個點就看不出來。只有手機大小的螢幕才做，「漂亮」不做。main.js 一載入就叫（那時遊戲還沒開） */
  E: .012, e: 0,
  hook() {
    if (this.hooked) return; this.hooked = 1; this.text(); this.small = Math.min(innerWidth, innerHeight) < 600; if (this.mode === 'hi' || !this.small) return; const on = f => function (...a) { const o = PERF.e; PERF.e = PERF.E; try { return f.apply(this, a); } finally { PERF.e = o; } };
    try { if (typeof buildModels === 'function') buildModels = on(buildModels); } catch (e) { /* 換不了就用原本的 */ }
    if (typeof CampRun !== 'undefined' && CampRun.sync) CampRun.sync = on(CampRun.sync); // 換營地時蓋地形、圍牆、樹
    if (typeof CampLive !== 'undefined') CampLive.prototype.mesh = on(CampLive.prototype.mesh);
  },
  /* 傷害數字每一個都不一樣，原本一個數字就新開一張小畫布，打王時一秒幾十張。改成把 0 到 9 這些字各存一張，用拼的；大小只留幾種，貼的時候再縮 */
  SZ: [12, 14, 16, 18, 21, 24, 28, 32, 37, 43, 50, 58, 68, 80, 95], NUM: '0123456789.,+-×%:/ 億萬兆京垓', tw: new Map(),
  text() {
    if (typeof Hud === 'undefined') return; const P = Hud.prototype, T0 = P.T, w0 = P.world, N = this.NUM, n = N.length; if (!T0 || !w0 || !/this\.spr\('t' \+ s \+ z/.test(String(T0))) return;
    P.world = function (...a) { this._wt = 1; try { return w0.apply(this, a); } finally { this._wt = 0; } };
    const num = s => { let d = 0; for (let i = 0; i < s.length; i++) { const k = N.indexOf(s[i]); if (k < 0) return false; if (k < 10) d = 1; } return d && s.length < 14; };
    const SEEN = new Map();
    P.T = function (c, s, x, y, size, col, al = 'left', w = 800, st) {
      if (!st) return T0.call(this, c, s, x, y, size, col, al, w, st); s = String(s); const p = st[1]; let z = Math.round(size); if (this._wt && z > 12) z = PERF.SZ.find(v => v >= size) || z;
      if (num(s)) {
        /* 同一個數字第二格還在，就拼成一張留著，之後一格只貼一次（不用每個字貼兩次） */ const nk = 'N' + s + '_' + z + w + col + st[0] + p, e = this.sp.get(nk); if (e) { e.f = this.t; const r = size / z, W = e.tw * r; c.drawImage(e.cv, x - (p + 2) * r - (al === 'center' ? W / 2 : al === 'right' ? W : 0), y - (z * .75 + p) * r, e.w * r, e.h * r); return; }
        const ch = Math.ceil(z * 1.5 + p * 2), cw = Math.ceil(z * 10.5 + 16 * (p * 2 + 2)), q = this.spr('n#' + z + w + col + st[0] + p, cw, ch * 2, () => { }), r = size / z, d = this.dpr || 2; if (!q.g) { q.g = new Float32Array(n).fill(-1); q.x = new Float32Array(n); q.nx = 0; } let W = 0, ok = true;
        for (let i = 0; i < s.length; i++) { const k = N.indexOf(s[i]); let v = q.g[k]; if (v < 0) { this.font(c, z, w); v = c.measureText(s[i]).width; const u = Math.ceil(v + p * 2 + 2); if (q.nx + u > cw) { ok = false; break; } q.g[k] = v; q.x[k] = q.nx; const g = q.cv.getContext('2d'), gx = q.nx + p + 1, gy = z * .75 + p; q.nx += u; g.save(); this.font(g, z, w); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2; g.lineWidth = p; g.strokeStyle = st[0]; g.strokeText(s[i], gx, gy); g.fillStyle = col; g.fillText(s[i], gx, gy + ch); g.restore(); } W += v; }
        if (ok) { if (c.fontReset && SEEN.get(nk) !== undefined && this.t - SEEN.get(nk) < .2 && this.t > SEEN.get(nk)) { const e2 = this.spr(nk, W + p * 2 + 4, ch, g => { const m = q.cv, y0 = 0; for (let f = 0; f < 2; f++) { let X = 1; for (let i = 0; i < s.length; i++) { const k = N.indexOf(s[i]), u = q.g[k] + p * 2 + 1; if (s[i] !== ' ') g.drawImage(m, q.x[k] * d, f * ch * d, u * d, ch * d, X, y0, u, ch); X += q.g[k]; } } }); e2.tw = W; SEEN.delete(nk); } else { if (SEEN.size > 300) SEEN.clear(); SEEN.set(nk, this.t); } const X0 = x - (al === 'center' ? W * r / 2 : al === 'right' ? W * r : 0), Y0 = y - (z * .75 + p) * r; for (let f = 0; f < 2; f++) { let X = X0; for (let i = 0; i < s.length; i++) { const k = N.indexOf(s[i]), u = q.g[k] + p * 2 + 1; if (s[i] !== ' ') c.drawImage(q.cv, q.x[k] * d, f * ch * d, u * d, ch * d, X - (p + 1) * r, Y0, u * r, ch * r); X += q.g[k] * r; } } return; }
      }
      const k = 't' + s + z + w + col + st[0] + p; let q = this.sp.get(k); if (q) q.f = this.t;
      if (!q || q.tw === undefined) { this.font(c, z, w); const tw = c.measureText(s).width; q = this.spr(k, tw + p * 2 + 4, z * 1.5 + p * 2, g => { this.font(g, z, w); g.textAlign = 'left'; g.textBaseline = 'middle'; strokeText(g, s, p + 2, z * .75 + p, col, st[0], p); }); q.tw = tw; }
      const r = size / z, W = q.tw * r; c.drawImage(q.cv, x - (p + 2) * r - (al === 'center' ? W / 2 : al === 'right' ? W : 0), y - (z * .75 + p) * r, q.w * r, q.h * r);
    };
  },
  /* 量字寬很貴，每格要量幾百次，答案都一樣：同一種字同一級只量一次。字型也是真的要寫字時才換 */
  ctx(c) {
    if (typeof CanvasRenderingContext2D === 'undefined' || !(c instanceof CanvasRenderingContext2D)) return; const C = CanvasRenderingContext2D.prototype, F = Object.getOwnPropertyDescriptor(C, 'font'), M = this.tw, st = []; if (!F || !F.set) return; let cur = '10px sans-serif', real = null; const put = () => { if (real !== cur) { F.set.call(c, cur); real = cur; } };
    Object.defineProperty(c, 'font', { configurable: true, get: () => cur, set: v => { cur = v; } }); c.fontReset = () => { real = null; }; /* 字型是晚一點才到的：到了就把之前用代替字型量的全部丟掉 */ if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { M.clear(); real = null; });
    c.save = function () { st.push(cur, real); C.save.call(c); }; c.restore = function () { if (st.length) { real = st.pop(); cur = st.pop(); } C.restore.call(c); };
    c.fillText = function (...a) { put(); C.fillText.apply(c, a); }; c.strokeText = function (...a) { put(); C.strokeText.apply(c, a); };
    c.measureText = function (s) { let L = M.get(cur); if (!L) { if (M.size > 400) M.clear(); M.set(cur, L = new Map()); } let v = L.get(s); if (v === undefined) { if (L.size > 600) L.clear(); put(); L.set(s, v = C.measureText.call(c, s).width); } return { width: v }; };
  },
  /* 踏板貼圖換了字：只把那一格傳給顯示卡，不用整張 1024 重傳 */
  cells(V) {
    const L = V.cellN, G = V.g, gl = G.gl; if (!L || !L.length || L.length > 6 || !gl.texSubImage2D || !V.tex || typeof document === 'undefined') return false; const cv = this.cc || (this.cc = document.createElement('canvas')); if (!cv.getContext) return false; if (cv.width !== 256) cv.width = cv.height = 256; const c = cv.getContext('2d');
    gl.bindTexture(gl.TEXTURE_2D, V.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const i of L) { const X = i % 4 * 256, Y = (i >> 2) * 256; c.clearRect(0, 0, 256, 256); c.drawImage(V.cv, X, Y, 256, 256, 0, 0, 256, 256); gl.texSubImage2D(gl.TEXTURE_2D, 0, X, Y, gl.RGBA, gl.UNSIGNED_BYTE, cv); } gl.generateMipmap(gl.TEXTURE_2D); return true;
  },
  seg(R, s) { if (!this.e || s < 8) return s; return Math.min(s, Math.max(6, Math.ceil(3.1416 / Math.sqrt(2 * this.e / Math.max(R, 1e-3))))); },
  /* ---- 設定裡的一列。回傳下一個 y；low = 橫放的手機，沒有說明那行 ---- */
  rowH: (low) => low ? 46 : 74,
  row(H, c, x, yy, W, low) {
    const L = [['auto', '自動'], ['save', '省電'], ['hi', '漂亮']], x0 = x + 82, w = W - 82 - 22, bw = w / 3; H.T(c, '畫面', x + 26, yy + (low ? 13 : 20), low ? 16 : 17, '#352f63', 'left', 900); c.fillStyle = '#dcd4ee'; rr(c, x0, yy, w, 40, 20); c.fill();
    L.forEach(([k, n], i) => { const on = this.mode === k; if (on) { c.fillStyle = '#23b3a2'; rr(c, x0 + i * bw + 3, yy + 3, bw - 6, 34, 17); c.fill(); } H.T(c, n, x0 + (i + .5) * bw, yy + 21, 16, on ? '#fff' : '#5b5488', 'center', 900); H.hit(x0 + i * bw, yy - 4, bw, 48, () => { this.set(k); H.act('tap'); }, { id: 'gfx' + k }); });
    const m = low ? [x + 14, yy + 27, 62] : [x + W - 22 - 88, yy + 44, 88], on = this.show; if (!low) { H.fit(c, { auto: '跟不上時畫面先變粗，不會變慢', save: '手機最涼，畫面比較粗', hi: '最清楚，但比較耗電、會熱' }[this.mode], x + 26, yy + 56, 13.5, '#5b5488', 'left', 700, W - 152); }
    c.fillStyle = on ? '#23b3a2' : '#efe8fa'; rr(c, m[0], m[1], m[2], low ? 17 : 24, low ? 8 : 12); c.fill(); H.T(c, low ? '看張數' : on ? '張數：開' : '看張數', m[0] + m[2] / 2, m[1] + (low ? 9 : 12.5), low ? 11.5 : 13, on ? '#fff' : '#5b5488', 'center', 800); H.hit(m[0] - 4, low ? yy - 4 : m[1] - 4, m[2] + 8, low ? 50 : 36, () => { this.meter(!on); H.act('tap'); }, { id: 'gfxfps' }); return yy + this.rowH(low);
  },
};
try { const m = localStorage.getItem(PERF.KEY); if (PERF.Q[m]) PERF.mode = m; } catch (e) { /* 沒有就用自動 */ }
try { if (localStorage.getItem(PERF.SHOW) && typeof document !== 'undefined' && document.body && document.body.appendChild) PERF.meter(true); } catch (e) { /* 沒有就不顯示 */ }
(() => {
  if (typeof Gfx === 'undefined') return; const G = Gfx.prototype, mesh0 = G.mesh, set0 = G.setShadow;
  /* 頂點 36 位元組縮成 20：法線和顏色用一個位元組就夠準。顏色超過 1 的那幾個維持原樣 */
  G.mesh = function (g, opt = {}) {
    const n = g.p.length / 3; let ok = true; for (let i = 0; i < g.c.length; i++) if (g.c[i] > 1 || g.c[i] < 0) { ok = false; break; }
    const gl = this.gl; if (!ok || !gl.UNSIGNED_BYTE || !gl.isContextLost) return mesh0.call(this, g, opt); // 測試用的假 WebGL 走原本的路
    const buf = new ArrayBuffer(n * 20), F = new Float32Array(buf), B = new Int8Array(buf), U = new Uint8Array(buf), P = g.p, N = g.n, C = g.c; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0, k = 0, o = 0, b = 0; i < n; i++, k += 3, o += 5, b += 20) { const x = P[k], y = P[k + 1], z = P[k + 2]; F[o] = x; F[o + 1] = y; F[o + 2] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; B[b + 12] = Math.round(N[k] * 127); B[b + 13] = Math.round(N[k + 1] * 127); B[b + 14] = Math.round(N[k + 2] * 127); U[b + 16] = Math.round(C[k] * 255); U[b + 17] = Math.round(C[k + 1] * 255); U[b + 18] = Math.round(C[k + 2] * 255); }
    const big = n > 65535, vb = gl.createBuffer(), eb = gl.createBuffer(); if (this.vx) this.vx.bindVertexArrayOES(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(g.i) : new Uint16Array(g.i), gl.STATIC_DRAW);
    const m = { vb, eb, ct: g.i.length, it: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, a: new Float32Array(16 * 8), n: 0, off: 0, cast: opt.cast !== false, ground: !!opt.ground, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, sm: 1 }; if (m.r < .5) m.cast = false; if (m.r > 3) m.bx = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]; this.meshes.push(m); return m;
  };
  const up2 = (n) => { let c = 1; while (c < n) c *= 2; return c; };
  /* 實例放在固定的位置，數量變多才重排；這樣每個 mesh 的接線（VAO）接一次就好 */
  class Slots {
    constructor(G, k) { this.G = G; this.k = k; this.b = G.gl.createBuffer(); this.a = new Float32Array(0); this.tot = 0; this.ver = 0; this.max = 1024; }
    /* 某個 mesh 的數量變多：把它搬到最後面，別的不動，只重接它一個。空洞太多才整批重排一次 */
    fit(L, cnt) {
      const k = this.k, fr = this.G.fr; let grow = 0; for (const m of L) { const n = m[cnt]; m[k + 'u'] = fr; if (n > (m[k + 'c'] || 0)) { m[k + 'c'] = up2(Math.max(2, Math.ceil(n * 1.25))); m[k + 'o'] = this.tot; m[k + 'w'] = -1; this.tot += m[k + 'c']; grow = 1; } } if (!grow) return;
      if (this.tot > this.max) { let o = 0; for (const m of this.G.meshes) { if (!m[k + 'c']) continue; if (fr - m[k + 'u'] > 900) { m[k + 'c'] = 0; continue; } m[k + 'o'] = o; o += m[k + 'c']; } this.tot = o; this.max = Math.max(1024, o * 2); this.ver++; } if (this.a.length < this.tot * this.w) this.a = new Float32Array(Math.ceil(this.tot * 1.5) * this.w);
    }
  }
  const init = (g) => {
    const gl = g.gl; g.fr = 0; g.vx = gl.getExtension('OES_vertex_array_object'); g.sM = new Slots(g, 'M'); g.sM.w = 16; g.sS = new Slots(g, 'S'); g.sS.w = 12; g.pg = {}; g.sLP = new Float32Array(16); g.shT = -1e9; g.vs = new Set();
    /* 先把會用到的著色器都編好，玩到一半才不會頓一下 */ for (const n of [0, 2, 5]) prog(g, 0, n); prog(g, 1, 5); if (typeof PEN !== 'undefined' && PEN.ready) PEN.ready(g);
  };
  const prog = (g, cut, nl, fx = 1) => { const k = cut + '_' + nl + '_' + (fx ? 1 : 0); return g.pg[k] || (g.pg[k] = g.prog(PERF_VS, PERF_FS(cut, nl, fx), ['aP', 'aN', 'aC', 'i0', 'i1', 'i2', 'iT'])); };
  G.setShadow = function (s) { if (this.ss === s && this.sf) return; set0.call(this, s); this.shT = -1e9; };
  /* 接線：哪個欄位在緩衝區的哪裡 */
  const wire = (g, m, sh) => {
    const gm = sh && m.shMesh || m; /* 影子可以用低面數替身 m.shMesh */ const gl = g.gl, e = g.inst, S = sh ? g.sS : g.sM, st = gm.sm ? 20 : 36, k = S.k; gl.bindBuffer(gl.ARRAY_BUFFER, gm.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0); e.vertexAttribDivisorANGLE(0, 0);
    if (!sh) { gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); if (m.sm) { gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 12); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 20, 16); } else { gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24); } e.vertexAttribDivisorANGLE(1, 0); e.vertexAttribDivisorANGLE(2, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, S.b); const b = sh ? 1 : 3, n = sh ? 3 : 4, w = S.w * 4; for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(b + i); gl.vertexAttribPointer(b + i, 4, gl.FLOAT, false, w, m[k + 'o'] * w + i * 16); e.vertexAttribDivisorANGLE(b + i, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gm.eb);
  };
  const DEF_MAT = new Float32Array([0.08, 18, 0, 1]), SNOW_MAT = new Float32Array([0, 8, 1, 0]);
  const drawAll = (g, L, cnt, sh, uMat) => {
    const S = sh ? g.sS : g.sM, k = S.k, V = g.vx, e = g.inst, gl = g.gl; if (!V) g.attrs(sh ? 4 : 7);
    let lastM = null;
    for (const m of L) { const n = m[cnt]; if (V) { let v = m[k + 'v']; if (!v) { v = m[k + 'v'] = V.createVertexArrayOES(); g.vs.add(m); m[k + 'w'] = -1; } V.bindVertexArrayOES(v); if (m[k + 'w'] !== S.ver) { wire(g, m, sh); m[k + 'w'] = S.ver; } } else wire(g, m, sh); if (!sh && uMat) { const mv = m.mat || (m.ground ? SNOW_MAT : DEF_MAT); if (mv !== lastM) { gl.uniform4fv(uMat, mv); lastM = mv; } } const gm = sh && m.shMesh || m; e.drawElementsInstancedANGLE(gl.TRIANGLES, gm.ct, gm.it, 0, n); PERF.stats.calls++; PERF.stats[sh ? 'shTris' : 'tris'] += gm.ct / 3 * n; }
  };
  G.flush = function (w, h, tex) {
    const gl = this.gl, e = this.env, V = this.VP, LP0 = this.LP, st = PERF.stats; if (!this.pg) init(this); if (PERF.dry) { for (const m of this.meshes) m.n = 0; this.decN = 0; return; } this.fr++; st.calls = st.tris = st.shTris = st.sh = 0;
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
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomBegin ? this.bloomBegin(w, h) : null); gl.viewport(0, 0, w, h); gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st);
    const fxOn = this.fxOn !== false ? 1 : 0;
    const use = (cut, n) => { const p = prog(this, cut, n, fxOn), u = p.u; gl.useProgram(p.p); if (p.fr === this.fr) return u.uMat; p.fr = this.fr; gl.uniformMatrix4fv(u.uVP, false, V); gl.uniformMatrix4fv(u.uLP, false, P); gl.uniform3fv(u.uL, Ln); gl.uniform3fv(u.uSun, e.sun); gl.uniform3fv(u.uAmb, e.amb); gl.uniform3fv(u.uSky, e.sky); gl.uniform3fv(u.uFog, e.fog); gl.uniform4fv(u.uFogP, e.fogP); gl.uniform3fv(u.uEye, this.eye); if (n) { gl.uniform4fv(u.uPL, U.pl.subarray(0, n * 4)); gl.uniform3fv(u.uPC, U.pc.subarray(0, n * 3)); } gl.uniform1f(u.uTx, (fxOn ? 1.65 : 1.3) / this.ss); if (u.uRes) gl.uniform2f(u.uRes, w, h); gl.uniform1i(u.uSh, 0); return u.uMat; };
    const NL = nl === 0 ? 0 : nl < 3 ? 2 : 5; /* 人和東西先畫，地面最後：被擋住的地面就不用算了 */ if (A.length) { const um = use(1, 5); drawAll(this, A, 'k1', 0, um); } if (B.length) { const um = use(0, NL); drawAll(this, B, 'k1', 0, um); } if (C.length) { const um = use(0, 0); drawAll(this, C, 'k1', 0, um); }
    if (D.length) { const a = this._dA || (this._dA = []), b = this._dB || (this._dB = []); a.length = 0; b.length = 0; for (let i = 0; i < D.length; i++) (D[i].li ? b : a).push(D[i]); if (a.length) { const um = use(0, 0); drawAll(this, a, 'k1', 0, um); } if (b.length) { const um = use(0, NL); drawAll(this, b, 'k1', 0, um); } }
    if (this.vx) this.vx.bindVertexArrayOES(null);
    if (this.vx && this.fr < 4 && gl.getError && gl.getError() && !gl.isContextLost()) { console.warn('VAO 不能用，改回一個一個接線'); this.vx = null; this.shT = -1e9; } /* 有的顯示卡說有 VAO 卻不能用，畫面會整片空白 */
    if (this.decN) {
      const d = this.pD, ext = this.inst; gl.useProgram(d.p); this.attrs(5); gl.uniformMatrix4fv(d.u.uVP, false, V); gl.uniform3fv(d.u.uR, this.R); gl.uniform3fv(d.u.uU, this.U); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(d.u.uTex, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); ext.vertexAttribDivisorANGLE(0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.bufferData(gl.ARRAY_BUFFER, this.decA.subarray(0, this.decN * 16), gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16); ext.vertexAttribDivisorANGLE(1 + i, 1); }
      ext.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, this.decN); st.calls++;
    }
    if (this.bloomEnd) this.bloomEnd(w, h); this.stats.calls = st.calls; for (const m of this.meshes) m.n = 0; this.decN = 0;
    /* 搬營地後舊的東西不在名單上了，接線也一起丟掉，記憶體才不會越積越多 */
    if (this.vx && this.fr % 240 === 0) { const on = new Set(this.meshes); for (const m of this.vs) if (!on.has(m)) { for (const k of ['Mv', 'Sv']) if (m[k]) { this.vx.deleteVertexArrayOES(m[k]); m[k] = null; } this.vs.delete(m); } }
  };
})();

/* 圓球、圓柱、管子、圓角冰塊：照大小決定切幾邊（PERF.e = 0 時跟原本一模一樣） */
(() => {
  if (typeof Geo === 'undefined') return; const P = Geo.prototype, z = g => { const m = g.x.m; return Math.sqrt(Math.max(m[0] * m[0] + m[4] * m[4] + m[8] * m[8], m[1] * m[1] + m[5] * m[5] + m[9] * m[9], m[2] * m[2] + m[6] * m[6] + m[10] * m[10])); }, mx = L => { let r = 0; for (const q of L) if (q[0] > r) r = q[0]; return r; };
  const t0 = P.tube, o0 = P.torus; PERF.geo0 = { ball: P.ball, lathe: P.lathe, box: P.box, v: P.v };
  /* 捏模型最花時間的是一個點一個點算：同一個零件的轉換只算一次，圓的 sin、cos 用查的。算出來的點跟原本一樣 */
  const SC = {}, sc = n => { let q = SC[n]; if (!q) { q = SC[n] = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const a = i / n * 6.28318; q[i * 2] = Math.sin(a); q[i * 2 + 1] = Math.cos(a); } } return q; };
  const pen = g => { const m = g.x.m, p = g.p, n = g.n, c = g.c, m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8], m9 = m[9], ma = m[10], mb = m[11], l0 = m0 * m0 + m4 * m4 + m8 * m8, l1 = m1 * m1 + m5 * m5 + m9 * m9, l2 = m2 * m2 + m6 * m6 + ma * ma;
    return (x, y, z, nx, ny, nz, r, gg, b) => { p.push(m0 * x + m1 * y + m2 * z + m3, m4 * x + m5 * y + m6 * z + m7, m8 * x + m9 * y + ma * z + mb); const u = nx / l0, v = ny / l1, w = nz / l2, a = m0 * u + m1 * v + m2 * w, d = m4 * u + m5 * v + m6 * w, e = m8 * u + m9 * v + ma * w, l = Math.sqrt(a * a + d * d + e * e) || 1; n.push(a / l, d / l, e / l); c.push(r, gg, b); }; };
  const quads = (g, b, nu, nv) => { const I = g.i, w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * w + i, d = a + w; I.push(a, d, a + 1, a + 1, d, d + 1); } };
  P.v = function (x, y, z, nx, ny, nz, c) { const m = this.x.m, l0 = m[0] * m[0] + m[4] * m[4] + m[8] * m[8], l1 = m[1] * m[1] + m[5] * m[5] + m[9] * m[9], l2 = m[2] * m[2] + m[6] * m[6] + m[10] * m[10], u = nx / l0, v = ny / l1, w = nz / l2, a = m[0] * u + m[1] * v + m[2] * w, b = m[4] * u + m[5] * v + m[6] * w, d = m[8] * u + m[9] * v + m[10] * w, l = Math.sqrt(a * a + b * b + d * d) || 1; this.p.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]); this.n.push(a / l, b / l, d / l); this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; };
  P.grid = function (nu, nv, f, c) { const b = this.p.length / 3, v = pen(this), fn = typeof c === 'function'; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv), k = fn ? c(i / nu, j / nv, q) : c; v(q[0], q[1], q[2], q[3], q[4], q[5], k[0], k[1], k[2]); } quads(this, b, nu, nv); return this; };
  const ball = (g, rx, ry, rz, c, nu, nv) => { const S = sc(nu), v = pen(g), b = g.p.length / 3, f = typeof c === 'function'; for (let j = 0; j <= nv; j++) { const t = j / nv * 3.14159, sb = Math.sin(t), y = Math.cos(t); for (let i = 0; i <= nu; i++) { const x = S[i * 2] * sb, z = S[i * 2 + 1] * sb, k = f ? c(i / nu, j / nv, [x * rx, y * ry, z * rz, x / rx, y / ry, z / rz]) : c; v(x * rx, y * ry, z * rz, x / rx, y / ry, z / rz, k[0], k[1], k[2]); } } quads(g, b, nu, nv); return g; };
  P.ball = function (rx, ry, rz, c, s = 14) {
    if (!PERF.e || s < 6) return ball(this, rx, ry, rz, c, s, Math.max(5, s >> 1)); const R = Math.max(rx, ry, rz) * z(this), n = Math.min(s, Math.max(4, Math.ceil(3.1416 / Math.sqrt(2 * PERF.e / Math.max(R, 1e-3))))), nv = Math.min(Math.max(5, s >> 1), Math.max(3, Math.ceil(n / 2) + (n < 6 ? 0 : 1))); return ball(this, rx, ry, rz, c, n, nv);
  };
  const lathe = (g, prof, c, s) => { const S = sc(s), v = pen(g); for (let k = 0; k < prof.length - 1; k++) { const r0 = prof[k][0], y0 = prof[k][1], r1 = prof[k + 1][0], y1 = prof[k + 1][1], dr = r1 - r0, dy = y0 - y1, l = Math.hypot(dr, dy) || 1, col = Array.isArray(c[0]) ? c[k % c.length] : c, f = typeof col === 'function', b = g.p.length / 3; for (let j = 0; j < 2; j++) { const r = j ? r1 : r0, y = j ? y1 : y0; for (let i = 0; i <= s; i++) { const sn = S[i * 2], cs = S[i * 2 + 1], q = f ? col(i / s, j, [sn * r, y, cs * r, sn * dy / l, dr / l, cs * dy / l]) : col; v(sn * r, y, cs * r, sn * dy / l, dr / l, cs * dy / l, q[0], q[1], q[2]); } } quads(g, b, s, 1); } return g; };
  /* 圓角方塊：每個面的方向跟大小無關，先算好一份 */
  const FC = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]], BX = {}, bx = n => { if (BX[n]) return BX[n]; const N = n * 2 + 2, D = new Float64Array(6 * N * N * 6), T = []; for (let k = 0; k <= n; k++) T.push([-1, -Math.tan((1 - k / n) * Math.PI / 4)]); for (let k = 0; k <= n; k++) T.push([1, Math.tan((k / n) * Math.PI / 4)]); let o = 0; for (const [a, b, e, sg] of FC) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = [0, 0, 0], u = [0, 0, 0]; u[a] = T[i][1]; u[b] = T[j][1]; u[e] = sg; q[a] = T[i][0]; q[b] = T[j][0]; q[e] = sg; const l = Math.hypot(...u); for (let k = 0; k < 3; k++) { D[o + k] = q[k]; D[o + 3 + k] = u[k] / l; } o += 6; } return BX[n] = D; };
  const box = (g, w, h, d, c, r, n) => { r = Math.min(r, w / 2, h / 2, d / 2); const D = bx(n), N = n * 2 + 2, X = w / 2 - r, Y = h / 2 - r, Z = d / 2 - r, v = pen(g), f = typeof c === 'function', I = g.i; let o = 0; for (let F = 0; F < 6; F++) { const base = g.p.length / 3, sg = FC[F][3]; for (let k = N * N; k--; o += 6) { const x = D[o] * X, y = D[o + 1] * Y, zz = D[o + 2] * Z, a = D[o + 3], b = D[o + 4], e = D[o + 5], q = f ? c([x, y, zz], [a, b, e]) : c; v(x + a * r, y + b * r, zz + e * r, a, b, e, q[0], q[1], q[2]); } for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const t = base + j * N + i; if (sg > 0) I.push(t, t + 1, t + N, t + 1, t + N + 1, t + N); else I.push(t, t + N, t + 1, t + 1, t + N, t + N + 1); } } return g; };
  P.lathe = function (prof, c, s = 14, flat = false) { return lathe(this, prof, c, PERF.e ? PERF.seg(mx(prof) * z(this), s) : s); };
  P.tube = function (pts, c, s = 8) { let r = 0; for (const q of pts) if (q[3] > r) r = q[3]; return t0.call(this, pts, c, PERF.seg(r * z(this), s)); };
  P.torus = function (R, r, c, s = 16, t = 8) { const k = z(this); return o0.call(this, R, r, c, PERF.seg(R * k, s), PERF.seg(r * k, t)); };
  P.box = function (w, h, d, c, r = .06, n = Math.max(w, h, d) < .8 ? 1 : 2) { return box(this, w, h, d, c, r, PERF.e && n > 1 && r * z(this) < .16 ? 1 : n); };
})();
