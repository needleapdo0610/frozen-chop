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
const PERF = { slim: true, join: true,
  /* 每種畫質：dpr 每點幾個像素（最多）、px 總像素上限、ss 影子圖大小、sh 影子多久重畫一次（毫秒）。張數不在這裡調：一律 60 以上 */
  Q: { auto: { dpr: 2.5, px: 2.6e6, ss: 2048, sh: 28 }, save: { dpr: 1.5, px: 1.1e6, ss: 1024, sh: 45 }, hi: { dpr: 2.5, px: 2.6e6, ss: 2048, sh: 0 } },
  PHONE: { dpr: 2, px: 1.7e6, ss: 1536 }, // 自動模式遇到手機大小的螢幕
  KEY: 'chop-gfx', mode: 'auto', small: false, dirty: true, t: null, stats: { calls: 0, inst: 0, tris: 0, shTris: 0, sh: 0 },
  /* ---- 節拍 ---- */
  iv: 16.67, dl: [], lw: -1e9, tg: 16.67, down: 0, k: 1, lite: 0, acc: 1 / 60, cpu: 6, slow: 0, good: 0, gw: 120, lock: 0, up: -1e9, chk: null,
  cfg() { const q = this.Q[this.mode] || this.Q.auto, c = this.mode === 'auto' && this.small ? { ...q, ...this.PHONE } : { ...q }; if (this.lite) c.sh = Math.max(c.sh, 45); return c; },
  shadow() { const s = this.cfg().ss; return this.k < .8 ? Math.min(1024, s) : s; },
  /* 這個寬高每點要畫幾個像素 */
  dpr(w, h, sd) { this.vh = h; this.small = Math.min(w, h) < 600; const c = this.cfg(); this.dirty = true; return Math.min(sd, c.dpr, Math.max(1, Math.sqrt(c.px / (w * h)))) * this.k; },
  set(m) { if (!this.Q[m]) return; this.mode = m; this.k = 1; this.thin(0); this.c3 = null; this.no3 = 0; this.chk = null; this.lock = this.slow = this.good = 0; this.gw = 120; try { localStorage.setItem(this.KEY, m); } catch (e) { /* 存不了就這次有效 */ } if (this.change) this.change(); },
  /* 每次螢幕更新都會問一次：這次要不要畫？0 = 不用（螢幕比 60 快一倍以上才會），7 = 規則、3D、介面都走。
     螢幕 60 → 60、90 → 90、120 → 60、144 → 72。照螢幕更新的次數數，不照毫秒，時間抖一點也不會忽快忽慢 */
  tick(t) {
    const d = t - (this.rt || t); this.rt = t; if (d > 3 && d < 60) { const L = this.dl; L.push(d); if (L.length >= 24) { L.sort((a, b) => a - b); this.iv = Math.min(16.67, L[12]); L.length = 0; } }
    const n = Math.max(1, Math.floor(17.4 / this.iv)); this.tg = n * this.iv; if (n > 1 && !this.dirty && t - this.lw < (n - .5) * this.iv) return 0; this.lw = t; this.t = t; this.w0 = performance.now(); const H = this.hud, rest = this.lite > 2 && !this.dirty && H && !H.modal && H.panel === null && !H.press; this.dirty = false;
    this.turn = rest ? this.turn === 1 ? 2 : 1 : 0; return this.turn === 1 ? 3 : 7;
  },
  /* 一格做完了：記下這一格手機自己算了多久 */
  end() { const w = performance.now() - this.w0; this.cpu += (w - this.cpu) * .05; if (this.show) this.count(w); if (this.slim) this.sl.step(this.sl.G, Math.max(1, Math.min(4, 12 - w))); },
  /* 少飄一點雪、少噴一點火花：手機算得慢時才用。0 全開、1 少一半、2 最少 */
  thin(n) { this.lite = n; if (typeof SKY !== 'undefined') SKY.q = n > 1 ? .25 : n ? .5 : 1; },
  /* 跟不上 60 時先降畫質，張數不動。先看卡在哪裡：手機算得慢 → 少飄東西；畫得慢 → 解析度降一級、影子變粗。降了沒用就還原。順了一陣子再慢慢調回來。回傳「這一格要走多少時間」 */
  pace(raw, t) {
    if (raw < .1) this.acc += (raw - this.acc) * .05; const a = this.acc, T = this.tg / 1e3; let ch = false;
    /* 輪流算了 90 格還是沒有比較順（例如低耗電模式鎖 30）：馬上換回每格都畫，一小時內不再試 */
    if (this.c3 && ++this.c3.n > 90) { if (a > this.c3.a * .94 && this.lite > 2) { this.thin(2); this.no3 = t + 36e5; } this.c3 = null; }
    if (this.chk) { if (++this.chk.n > 90) { if (a > this.chk.a * .94) { if (this.chk.k !== this.k) { this.k = this.chk.k; ch = true; } this.lw2 = Math.min(36e5, (this.lw2 || 9e4) * 4); this.lock = t + this.lw2; } this.chk = null; } }
    else if (a > T * 1.12) { this.good = 0; if (++this.slow > 40) { this.slow = 0; if (this.cpu > 11 && this.lite < 2) this.thin(this.lite + 1); else if (this.cpu > 14 && this.lite === 2 && t > (this.no3 || 0)) { this.c3 = { a, n: 0 }; this.thin(3); } else if (t > this.lock && this.k > .55) { if (t - this.up < 4e4) this.gw = Math.min(1800, this.gw * 2); this.chk = { a, k: this.k, n: 0 }; this.k = Math.max(.55, this.k - .15); ch = true; } } }
    else { this.slow = Math.max(0, this.slow - 1); if ((this.k < 1 || this.lite) && a < T * 1.05 && (this.good += raw) > this.gw) { this.good = 0; this.up = t; if (this.k < 1) { this.k = Math.min(1, this.k + .15); ch = true; } else if (this.cpu < 9) this.thin(this.lite - 1); } }
    if (ch && this.change) this.change(); return Math.abs(raw - a) < .006 ? a : raw;
  },
  /* ---- 最後一招（lite 3）：真的很慢的手機，介面和背景的人輪流算 ----
     這一格算背景（夥伴、設施、機器、店街、佈景），畫面沒在滑動就不畫介面，下一格畫介面、背景照上一格的位置再畫一次。鏡頭、主角、王、怪、武器每一格都是新的。
     打開選單、按著按鈕的時候照平常每格都畫 */
  turn: 0, hc: new Map(),
  /* 介面休息的那一格先看：畫面有沒有滑動、主角有沒有走動。滑超過一個點，招牌和愛心上的字會跟地面錯開，那格就照畫 */
  slid(g, go) {
    const G = g.gfx, V = g.view.cam, p = g.sim.p, o = this.at0 || (this.at0 = [0, 0, 0, 0, 0, 0]), w = innerWidth / 2, h = innerHeight / 2, a = G.project(o[0], 0, o[1]), b = G.project(p.x, 0, p.z);
    if (!(go & 4) && Math.abs(a[0] - o[2]) * w < 1 && Math.abs(a[1] - o[3]) * h < 1 && Math.abs(b[0] - o[4]) * w < 1.5 && Math.abs(b[1] - o[5]) * h < 1.5) return false;
    const c = G.project(V.x, 0, V.z); o[0] = V.x; o[1] = V.z; o[2] = c[0]; o[3] = c[1]; o[4] = b[0]; o[5] = b[1]; return true;
  },
  half(key, V, fn) {
    if (!this.turn) { fn(); return; } const G = V.g; let c = this.hc.get(key); if (!c) this.hc.set(key, c = { L: [], a: new Float32Array(0), d: new Float32Array(0), dn: 0, fr: -9, live: null });
    if (this.turn === 2 && c.fr === G.fr - 1 && c.live === V.live && !G.cap) {
      const L = c.L, a = c.a; for (let i = 0, o = 0; i < L.length; i++, o += 16) { const m = L[i]; if (m.n * 16 >= m.a.length) { const b = m.a; m.a = new Float32Array(b.length * 2); m.a.set(b); } const p = m.n++ * 16, A = m.a; for (let j = 0; j < 16; j++) A[p + j] = a[o + j]; }
      const n = c.dn * 16; while (G.decN * 16 + n > G.decA.length) { const b = G.decA; G.decA = new Float32Array(b.length * 2); G.decA.set(b); } G.decA.set(c.d.subarray(0, n), G.decN * 16); G.decN += c.dn; return;
    }
    if (G.cap) { fn(); return; } const Q = G.cap = this.cq || (this.cq = []), d0 = G.decN; Q.length = 0; try { fn(); } finally { G.cap = null; }
    const n = Q.length / 2, L = c.L; L.length = n; if (c.a.length < n * 16) c.a = new Float32Array(n * 24); const a = c.a; for (let i = 0, o = 0; i < n; i++, o += 16) { const m = L[i] = Q[i * 2], p = Q[i * 2 + 1] * 16, A = m.a; for (let j = 0; j < 16; j++) a[o + j] = A[p + j]; }
    c.dn = G.decN - d0; if (c.d.length < c.dn * 16) c.d = new Float32Array(c.dn * 24); c.d.set(G.decA.subarray(d0 * 16, G.decN * 16)); c.fr = G.fr; c.live = V.live; Q.length = 0;
  },
  /* ---- 先把整座營地看過一遍：每一區排一次、不送去畫。商店、設施、地標都是第一次看到才捏模型，先捏好，走過去才不會頓 ---- */
  dry: false,
  spots() { const o = [], L = typeof Lay !== 'undefined' && Lay.now; if (!L || !L.cells) return o; const C = Object.values(L.cells); let a = 1e9, b = -1e9, p = 1e9, q = -1e9; for (const c of C) { a = Math.min(a, c.x - c.w / 2); b = Math.max(b, c.x + c.w / 2); p = Math.min(p, c.z - c.h / 2); q = Math.max(q, c.z + c.h / 2); } for (let z = p + 8; z < q + 12; z += 24) for (let x = a + 6; x < b + 6; x += 18) if (C.some(c => Math.abs(c.x - x) < c.w / 2 + 12 && Math.abs(c.z - z) < c.h / 2 + 16)) o.push([x, z]); return o; },
  look(g, at) { const V = g.view, c = V.cam, k = { ...c }, R = V.bTop, n = V.parts.length; this.dry = true; this.turn = 0; try { c.x = at[0]; c.z = at[1]; c.shake = 0; V.render(innerWidth, innerHeight); } finally { this.dry = false; Object.assign(c, k); V.bTop = R; V.parts.length = Math.min(n, V.parts.length); } },
  /* 開遊戲時：在載入畫面後面做 */
  /* 畫面外的企鵝整隻不排：一隻十幾塊，一塊一塊問很花時間。主角照排 */
  skip(V) { if (V._sk || !V.see) return; V._sk = 1; const o = V.peng; V.peng = function (x, y, z, rot, q) { return !q || q.coat || this.see(x, z, 3 * (q.s || 1)) ? o.call(this, x, y, z, rot, q) : undefined; }; },
  warm(g) { this.hud = g.hud; this.skip(g.view); for (const q of this.spots()) this.look(g, q); },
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
    const gl = this.gl; if (!gl.UNSIGNED_BYTE || !gl.isContextLost) return mesh0.call(this, g, opt); // 測試用的假 WebGL 走原本的路
    if (!ok) { const m = mesh0.call(this, g, opt); keep(this, m, g, 36); if (PERF.slim && m.ct >= 144) m.g0 = { p: Float32Array.from(g.p), n: Float32Array.from(g.n), c: Float32Array.from(g.c), i: Uint32Array.from(g.i) }; return m; } // 顏色超過 1 的（會發亮的）
    const buf = new ArrayBuffer(n * 20), F = new Float32Array(buf), B = new Int8Array(buf), U = new Uint8Array(buf), P = g.p, N = g.n, C = g.c; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0, k = 0, o = 0, b = 0; i < n; i++, k += 3, o += 5, b += 20) { const x = P[k], y = P[k + 1], z = P[k + 2]; F[o] = x; F[o + 1] = y; F[o + 2] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; B[b + 12] = Math.round(N[k] * 127); B[b + 13] = Math.round(N[k + 1] * 127); B[b + 14] = Math.round(N[k + 2] * 127); U[b + 16] = Math.round(C[k] * 255); U[b + 17] = Math.round(C[k + 1] * 255); U[b + 18] = Math.round(C[k + 2] * 255); }
    const big = n > 65535, bag = this.bag && !big ? this.bag : null, vb = bag ? null : gl.createBuffer(), eb = bag ? null : gl.createBuffer(); if (!bag) { if (this.vx) this.vx.bindVertexArrayOES(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(g.i) : new Uint16Array(g.i), gl.STATIC_DRAW); }
    const m = Object.assign(new Mesh(), { vb, eb, ct: g.i.length, it: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, a: new Float32Array(16 * 8), n: 0, off: 0, cast: opt.cast !== false, ground: !!opt.ground, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, sm: 1 }); if (m.r < .5) m.cast = false; if (m.r > 3) m.bx = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]; this.meshes.push(m); if (PERF.slim && m.ct >= 144) m.g0 = { b: buf, i: big ? new Uint32Array(g.i) : new Uint16Array(g.i) }; if (bag) { m.qv = buf; m.qx = [m.g0 ? m.g0.i : new Uint16Array(g.i), null]; bag.push(m); } else keep(this, m, g, 20, buf); return m;
  };
  /* 留一份頂點在手上，之後才能跟別的接在一起。st 是一個頂點幾個位元組 */
  const keep = (G, m, g, st, buf) => {
    const n = g.p.length / 3; if (n > 65535 || !PERF.join || !G.gl.isContextLost) return; const bag = G.bag; if (!bag && (n > 9000 || m.ground)) return;
    if (!buf) { const F = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { F[i * 9 + k] = g.p[i * 3 + k]; F[i * 9 + 3 + k] = g.n[i * 3 + k]; F[i * 9 + 6 + k] = g.c[i * 3 + k]; } buf = F.buffer; }
    m.qv = buf; m.qx = [new Uint16Array(g.i), null]; if (bag) { G.gl.deleteBuffer(m.vb); G.gl.deleteBuffer(m.eb); m.vb = m.eb = null; bag.push(m); }
  };
  /* 把模型裡「少了也看不出來」的三角形拿掉。只換索引，頂點不動、不新增。
     做法：一次把一個頂點併到旁邊的頂點，先併差最少的，差超過 err（世界單位）就停。
     有稜有角的邊、換顏色的邊只能沿著邊併，角落不動，所以輪廓和配色留著。
     寫成 generator：做一段就 yield，可以放進背景執行緒，也可以每格做一點點。 */
  function* slimMesh(P, N, C, I, err, flat, lock) {
    /* 大片的地面：拉遠那份顏色要更準，不然換的時候會跳 */ const tol = lock === 2 ? .03 : SLIM_TOL;
    const nv = P.length / 3; let T = I.length / 3 | 0;
    /* 1. 一模一樣的頂點當成同一個；同位置的串在一起 */
    let cap = 1; while (cap < nv * 2) cap *= 2; const hs = new Int32Array(cap).fill(-1), same = new Int32Array(nv), rep = new Int32Array(nv), nxt = new Int32Array(nv), Q = 1e4;
    const key = v => (Math.imul(Math.round(P[v * 3] * Q), 73856093) ^ Math.imul(Math.round(P[v * 3 + 1] * Q), 19349663) ^ Math.imul(Math.round(P[v * 3 + 2] * Q), 83492791)) >>> 0;
    const eqP = (a, b) => Math.abs(P[a * 3] - P[b * 3]) < 5e-5 && Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) < 5e-5 && Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 5e-5;
    const eqA = (a, b) => flat || Math.abs(N[a * 3] - N[b * 3]) + Math.abs(N[a * 3 + 1] - N[b * 3 + 1]) + Math.abs(N[a * 3 + 2] - N[b * 3 + 2]) < .06 && Math.abs(C[a * 3] - C[b * 3]) + Math.abs(C[a * 3 + 1] - C[b * 3 + 1]) + Math.abs(C[a * 3 + 2] - C[b * 3 + 2]) < .012;
    for (let v = 0; v < nv; v++) { if ((v & 511) === 511) yield; let h = key(v) & cap - 1; while (hs[h] >= 0 && !eqP(hs[h], v)) h = h + 1 & cap - 1; if (hs[h] < 0) { hs[h] = v; rep[v] = same[v] = v; nxt[v] = v; continue; } const r = hs[h]; rep[v] = r; let w = r, f = -1; do { if (same[w] === w && eqA(w, v)) { f = w; break; } w = nxt[w]; } while (w !== r); if (f >= 0) { same[v] = f; nxt[v] = v; } else { same[v] = v; nxt[v] = nxt[r]; nxt[r] = v; } }
    let ix = new Int32Array(T * 3), n = 0; for (let t = 0; t < I.length; t += 3) { const a = same[I[t]], b = same[I[t + 1]], c = same[I[t + 2]]; if (rep[a] === rep[b] || rep[b] === rep[c] || rep[a] === rep[c]) continue; ix[n++] = a; ix[n++] = b; ix[n++] = c; } T = n / 3; yield;
    /* 2. 每個位置一份「離原本的面多遠」的帳（二次式） */
    const K = new Float64Array(nv * 11), plane = (v, a, b, c, d, w) => { const k = v * 11; K[k] += a * a * w; K[k + 1] += b * b * w; K[k + 2] += c * c * w; K[k + 3] += a * b * w; K[k + 4] += a * c * w; K[k + 5] += b * c * w; K[k + 6] += a * d * w; K[k + 7] += b * d * w; K[k + 8] += c * d * w; K[k + 9] += d * d * w; K[k + 10] += w; };
    const px = v => P[v * 3], py = v => P[v * 3 + 1], pz = v => P[v * 3 + 2];
    for (let t = 0; t < n; t += 3) { if (t % 1536 === 1533) yield; const A = rep[ix[t]], B = rep[ix[t + 1]], D = rep[ix[t + 2]], ux = px(B) - px(A), uy = py(B) - py(A), uz = pz(B) - pz(A), vx = px(D) - px(A), vy = py(D) - py(A), vz = pz(D) - pz(A); let a = uy * vz - uz * vy, b = uz * vx - ux * vz, c = ux * vy - uy * vx; const l = Math.hypot(a, b, c); if (l < 1e-12) continue; a /= l; b /= l; c /= l; const d = -(a * px(A) + b * py(A) + c * pz(A)), w = Math.sqrt(l); for (const v of [A, B, D]) plane(v, a, b, c, d, w); }
    yield; const cost = (v, j) => { const k = v * 11, x = px(j), y = py(j), z = pz(j), w = K[k + 10]; if (w <= 0) return 0; return Math.abs(K[k] * x * x + K[k + 1] * y * y + K[k + 2] * z * z + 2 * (K[k + 3] * x * y + K[k + 4] * x * z + K[k + 5] * y * z + K[k + 6] * x + K[k + 7] * y + K[k + 8] * z) + K[k + 9]) / w; };
    const out = new Int32Array(nv), inc = new Int32Array(nv), kind = new Uint8Array(nv), off = new Int32Array(nv + 1), lk = new Uint8Array(nv), to = new Int32Array(nv), e2 = err * err, acc = new Float32Array(nv), F1 = new Int32Array(24), F2 = new Int32Array(24); let edged = false;
    for (let pass = 0; pass < 24; pass++) {
      /* 3. 每個頂點周圍有哪些三角形（用位置算） */
      off.fill(0); for (let i = 0; i < n; i++) off[rep[ix[i]] + 1]++; for (let v = 0; v < nv; v++) off[v + 1] += off[v]; const tri = new Int32Array(n), at = off.slice(); for (let i = 0; i < n; i++) tri[at[rep[ix[i]]]++] = i / 3 | 0;
      /* 4. 沒有對面那半條的邊：稜線、換色的邊、開口 */
      out.fill(-1); inc.fill(-1); const has = (a, b) => { const r = rep[a]; for (let q = off[r]; q < off[r + 1]; q++) { const t = tri[q] * 3; if (ix[t] === a && ix[t + 1] === b || ix[t + 1] === a && ix[t + 2] === b || ix[t + 2] === a && ix[t] === b) return true; } return false; };
      for (let t = 0; t < n; t += 3) { if (t % 768 === 765) yield; for (let e = 0; e < 3; e++) { const a = ix[t + e], b = ix[t + (e + 1) % 3]; if (!has(b, a)) { out[a] = out[a] === -1 ? b : -2; inc[b] = inc[b] === -1 ? a : -2; } } }
      yield;
      /* 0 鎖住、1 平滑的面裡、2 開口邊、3 稜線或換色邊 */
      for (let v = 0; v < nv; v++) { kind[v] = 0; if (same[v] !== v || off[rep[v]] === off[rep[v] + 1]) continue; const w = nxt[v], o = out[v], i = inc[v]; if (w === v) { if (o === -1 && i === -1) kind[v] = 1; else if (o >= 0 && i >= 0 && !lock) kind[v] = 2; } else if (nxt[w] === v && o >= 0 && i >= 0 && out[w] >= 0 && inc[w] >= 0 && rep[o] === rep[inc[w]] && rep[i] === rep[out[w]]) kind[v] = 3; }
      /* 影子那份不管顏色，薄片的正反兩面會黏成一張。對折的邊（兩邊的面差超過 70 度）也要當成邊緣守住，不然整片會縮掉 */
      const fold = (t, a, b) => { const nm = t => { const A = ix[t], B = ix[t + 1], D = ix[t + 2], ux = px(B) - px(A), uy = py(B) - py(A), uz = pz(B) - pz(A), vx = px(D) - px(A), vy = py(D) - py(A), vz = pz(D) - pz(A), x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, m = nm(t), r = rep[b]; for (let q = off[r]; q < off[r + 1]; q++) { const o = tri[q] * 3; if (ix[o] === b && ix[o + 1] === a || ix[o + 1] === b && ix[o + 2] === a || ix[o + 2] === b && ix[o] === a) { const k = nm(o); if (k[0] * m[0] + k[1] * m[1] + k[2] * m[2] > .34) return false; } } return true; };
      if (!edged) { edged = true; yield; for (let t = 0; t < n; t += 3) for (let e = 0; e < 3; e++) { if (e === 0 && t % (flat ? 384 : 1536) === (flat ? 381 : 1533)) yield; const a = ix[t + e], b = ix[t + (e + 1) % 3]; if (flat ? !fold(t, a, b) : out[a] !== b && !(out[a] === -2) || out[a] === -2 && has(b, a)) continue; const c = ix[t + (e + 2) % 3], ex = px(b) - px(a), ey = py(b) - py(a), ez = pz(b) - pz(a), L = Math.hypot(ex, ey, ez) || 1; let qx = px(c) - px(a), qy = py(c) - py(a), qz = pz(c) - pz(a); const s = (qx * ex + qy * ey + qz * ez) / (L * L); qx -= ex * s; qy -= ey * s; qz -= ez * s; const m = Math.hypot(qx, qy, qz) || 1; qx /= m; qy /= m; qz /= m; const d = -(qx * px(a) + qy * py(a) + qz * pz(a)), w = L * (kind[a] === 2 ? 4 : 1); plane(rep[a], qx, qy, qz, d, w); plane(rep[b], qx, qy, qz, d, w); } }
      /* 5. 能併的邊，照差多少排好 */
      const Ea = [], Eb = [], Ec = [];
      for (let t = 0; t < n; t += 3) { if (t % 768 === 765) yield; for (let e = 0; e < 3; e++) for (let r = 0; r < 2; r++) {
        const a = ix[t + (r ? (e + 1) % 3 : e)], b = ix[t + (r ? e : (e + 1) % 3)], k = kind[a]; if (!k || k > 1 && b !== out[a] && b !== inc[a]) continue;
        let c = cost(rep[a], rep[b]); if (c > e2) continue; if (!flat) { const L = Math.hypot(px(a) - px(b), py(a) - py(b), pz(a) - pz(b)), dn = Math.hypot(N[a * 3] - N[b * 3], N[a * 3 + 1] - N[b * 3 + 1], N[a * 3 + 2] - N[b * 3 + 2]), dc = Math.abs(C[a * 3] - C[b * 3]) + Math.abs(C[a * 3 + 1] - C[b * 3 + 1]) + Math.abs(C[a * 3 + 2] - C[b * 3 + 2]), q = L * (dn * .035 + dc * .12); c += q * q * .1; }
        Ea.push(a); Eb.push(b); Ec.push(c);
      } }
      if (!Ea.length) break; const bk = new Uint16Array(Ea.length), bn = new Int32Array(514), ord = new Uint32Array(Ea.length); for (let q = 0; q < bk.length; q++) bn[(bk[q] = Math.min(511, Math.sqrt(Math.max(0, Ec[q]) / e2) * 511 | 0)) + 1]++; for (let q = 0; q < 513; q++) bn[q + 1] += bn[q]; for (let q = 0; q < bk.length; q++) ord[bn[bk[q]]++] = q; /* 分成 512 格排，不用真的排序 */ yield;
      /* 6. 從差最少的開始併，併過的旁邊這一輪先不動 */
      lk.fill(0); for (let v = 0; v < nv; v++) to[v] = v; let done = 0; const lim = Ec[ord[Math.min(ord.length - 1, ord.length * .55 | 0)]] * 1.5 + e2 * .002;
      for (let q = 0; q < ord.length; q++) {
        if ((q & 63) === 63) yield; const E = ord[q], a = Ea[E], b = Eb[E], A = rep[a], B = rep[b]; if (Ec[E] > lim) break; if (lk[A] || lk[B]) continue;
        let w = -1, wb = -1; if (kind[a] === 3) { w = nxt[a]; wb = b === out[a] ? inc[w] : out[w]; if (wb < 0 || rep[wb] !== B) continue; }
        let bad = false; const bx = px(B), by = py(B), bz = pz(B);
        for (let s = off[A]; s < off[A + 1] && !bad; s++) { const t = tri[s] * 3; let i0 = ix[t], i1 = ix[t + 1], i2 = ix[t + 2]; if (rep[i1] === A) { const z = i0; i0 = i1; i1 = i2; i2 = z; } else if (rep[i2] === A) { const z = i0; i0 = i2; i2 = i1; i1 = z; } const R1 = rep[to[i1]], R2 = rep[to[i2]]; if (R1 === B || R2 === B || R1 === R2) continue;
          const ex = px(R2) - px(R1), ey = py(R2) - py(R1), ez = pz(R2) - pz(R1), ax = px(A) - px(R1), ay = py(A) - py(R1), az = pz(A) - pz(R1), cx = bx - px(R1), cy = by - py(R1), cz = bz - pz(R1), n0 = ey * az - ez * ay, n1 = ez * ax - ex * az, n2 = ex * ay - ey * ax, m0 = ey * cz - ez * cy, m1 = ez * cx - ex * cz, m2 = ex * cy - ey * cx; if (n0 * m0 + n1 * m1 + n2 * m2 <= .3 * Math.hypot(n0, n1, n2) * Math.hypot(m0, m1, m2)) bad = true; }
        /* 顏色和亮面：拿掉的那一點，用新的三角形內插回來要跟原本差不多。差多少會一直累積，不會越併越歪 */
        let ac = acc[A]; if (!flat && !bad) for (let side = 0; side < (w >= 0 ? 2 : 1) && !bad; side++) {
          const o = side ? w : a, d = side ? wb : b; let nf = 0, dead = 0;
          for (let s = off[A]; s < off[A + 1]; s++) { const t = tri[s] * 3; let i0 = ix[t], i1 = ix[t + 1], i2 = ix[t + 2]; if (rep[i1] === A) { const z = i0; i0 = i1; i1 = i2; i2 = z; } else if (rep[i2] === A) { const z = i0; i0 = i2; i2 = i1; i1 = z; } if (i0 !== o) continue; if (nf < 24) { F1[nf] = to[i1]; F2[nf++] = to[i2]; } else dead = 1; }
          if (dead) { bad = true; break; }
          for (let f = 0; f < nf; f++) {
            /* 舊三角形裡靠近那一點的地方取一個樣 */
            const r1 = rep[F1[f]], r2 = rep[F2[f]]; if (r1 === r2) continue; const X = px(A) * .5 + (px(r1) + px(r2)) * .25, Y = py(A) * .5 + (py(r1) + py(r2)) * .25, Z = pz(A) * .5 + (pz(r1) + pz(r2)) * .25; let best = -9, u1 = 0, u2 = 0, j1 = d, j2 = d;
            { const ux = px(r1) - px(A), uy = py(r1) - py(A), uz = pz(r1) - pz(A), vx = px(r2) - px(A), vy = py(r2) - py(A), vz = pz(r2) - pz(A), le = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2)), h = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / (le || 1); var wt = Math.min(1, h / .08); }
            for (let g = 0; g < nf; g++) { const R1 = rep[F1[g]], R2 = rep[F2[g]]; if (R1 === B || R2 === B || R1 === R2) continue;
              const ex = px(R1) - bx, ey = py(R1) - by, ez = pz(R1) - bz, fx = px(R2) - bx, fy = py(R2) - by, fz = pz(R2) - bz, qx = X - bx, qy = Y - by, qz = Z - bz, ee = ex * ex + ey * ey + ez * ez, ff = fx * fx + fy * fy + fz * fz, ef = ex * fx + ey * fy + ez * fz, qe = qx * ex + qy * ey + qz * ez, qf = qx * fx + qy * fy + qz * fz, D = ee * ff - ef * ef; if (D < 1e-14) continue; const y1 = (qe * ff - qf * ef) / D, y2 = (qf * ee - qe * ef) / D, mn = Math.min(y1, y2, 1 - y1 - y2); if (mn > best) { best = mn; u1 = y1; u2 = y2; j1 = F1[g]; j2 = F2[g]; } }
            u1 = Math.max(0, Math.min(1, u1)); u2 = Math.max(0, Math.min(1 - u1, u2)); const u0 = 1 - u1 - u2; let dc = 0, dn = 0; for (let k = 0; k < 3; k++) { dc += Math.abs(C[d * 3 + k] * u0 + C[j1 * 3 + k] * u1 + C[j2 * 3 + k] * u2 - C[o * 3 + k] * .5 - (C[F1[f] * 3 + k] + C[F2[f] * 3 + k]) * .25); dn += Math.abs(N[d * 3 + k] * u0 + N[j1 * 3 + k] * u1 + N[j2 * 3 + k] * u2 - N[o * 3 + k] * .5 - (N[F1[f] * 3 + k] + N[F2[f] * 3 + k]) * .25); }
            ac = Math.max(ac, acc[A] + (dc + dn * .3) * wt); if (ac > tol) { bad = true; break; } } }
        if (bad) continue; acc[B] = Math.max(acc[B], ac); to[a] = b; if (w >= 0) to[w] = wb; for (let k = 0; k < 11; k++) K[B * 11 + k] += K[A * 11 + k]; lk[A] = lk[B] = 1; for (let s = off[A]; s < off[A + 1]; s++) { const t = tri[s] * 3; for (let k = 0; k < 3; k++) { const z = rep[ix[t + k]]; if (acc[z] < ac) acc[z] = ac; } lk[rep[ix[t]]] = lk[rep[ix[t + 1]]] = lk[rep[ix[t + 2]]] = 1; } done++;
      }
      if (!done) break; yield; let m = 0; for (let t = 0; t < n; t += 3) { const a = to[ix[t]], b = to[ix[t + 1]], c = to[ix[t + 2]]; if (rep[a] === rep[b] || rep[b] === rep[c] || rep[a] === rep[c]) continue; ix[m++] = a; ix[m++] = b; ix[m++] = c; } const gone = n - m; n = m; yield; if (gone < n * .004) break;
    }
    return ix.slice(0, n);
  }
  /* 影子那份有沒有破：從太陽的方向看過去，轉四個方向各拍一張 32×32 的遠近圖，回傳「原本擋得到、換了擋不到」最多佔幾成（邊緣差一格不算） */
  function* slimHole(P, I, O, L, eps) {
    const n = 32, nv = P.length / 3, U = new Float32Array(nv), V = new Float32Array(nv), W = new Float32Array(nv), D = [new Float32Array(n * n), new Float32Array(n * n)], h = Math.hypot(L[0], L[2]) || 1, y1 = L[1], a0 = Math.atan2(L[2], L[0]); let worst = 0;
    for (let r = 0; r < 4; r++) {
      const a = a0 + .3 + r * 1.5708, cs = Math.cos(a), sn = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let k = 0; k < nv; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], q = x * cs + z * sn, u = U[k] = z * cs - x * sn, v = V[k] = y * h - q * y1; W[k] = q * h + y * y1; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; } yield;
      const c = Math.max(u1 - u0, v1 - v0, 1e-4) / n * 1.0001; for (let k = 0; k < nv; k++) { U[k] = (U[k] - u0) / c - .5; V[k] = (V[k] - v0) / c - .5; }
      for (let w = 0; w < 2; w++) { const T = w ? O : I, Z = D[w].fill(-1e9); for (let t = 0; t < T.length; t += 3) {
        if (t % 768 === 765) yield; const i = T[t], j = T[t + 1], k = T[t + 2], xa = U[i], ya = V[i], bx = U[j] - xa, by = V[j] - ya, dx = U[k] - xa, dy = V[k] - ya, A = bx * dy - dx * by; if (Math.abs(A) < 1e-9) continue;
        const Y0 = Math.max(0, Math.ceil(ya + Math.min(0, by, dy))), Y1 = Math.min(n - 1, ya + Math.max(0, by, dy)), X0 = Math.max(0, Math.ceil(xa + Math.min(0, bx, dx))), X1 = Math.min(n - 1, xa + Math.max(0, bx, dx));
        for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const g = ((x - xa) * dy - dx * (y - ya)) / A, e = (bx * (y - ya) - (x - xa) * by) / A; if (g < 0 || e < 0 || g + e > 1) continue; const z = W[i] + (W[j] - W[i]) * g + (W[k] - W[i]) * e; if (z > Z[y * n + x]) Z[y * n + x] = z; } } }
      const [F, S] = D; let all = 0, gone = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = y * n + x; if (F[q] < -1e8) continue; all++; if (S[q] >= F[q] - eps) continue; if (x && y && x < n - 1 && y < n - 1 && F[q - 1] > -1e8 && F[q + 1] > -1e8 && F[q - n] > -1e8 && F[q + n] > -1e8) gone++; }
      if (all && gone / all > worst) worst = gone / all; yield;
    }
    return worst;
  }

  /* 每個模型第一次真的出現在畫面裡之後，在背景慢慢換成省的那份：先做最佔畫面的。
     顏色和亮面都跟著頂點走，誤差不到手機上的一個點。影子另外用一份更省的，接在同一條索引後面 */
  const SLIM_TOL = .1, SL = PERF.sl = { back: 0, job: null, nap: 0, ms: 0, n: 0, from: 0, to: 0, E: .011, E1: .046, FAR: 15, WT: 900, S: .03, H: .03 };
  /* 只算，不碰畫面：畫面用的一份、影子用的一份、鏡頭拉遠時用的一份。背景執行緒也跑這一段 */
  function* slimCalc(q) {
    const { P, N, C, src, E, S, E1 } = q, a = yield* slimMesh(P, N, C, src, E, false, q.ground), use = a.length < src.length * .94 ? a : src; let b = null, c = null, back = 0;
    if (q.cast) { /* 小東西誤差跟著變小；併完檢查一次，破了就少併一點，再破就用畫面上那份 */
      for (const k of [1, .35]) { yield; b = yield* slimMesh(P, N, C, src, S * k, true, false); if (b.length > use.length * .9) { b = null; break; } if (b.length && (yield* slimHole(P, src, b, q.Ln, q.eps)) <= q.H) break; b = null; back++; } }
    if (E1) { yield; c = yield* slimMesh(P, N, C, use, E1, false, q.ground && 2); if (!c.length || c.length > use.length * .9) c = null; }
    return { use: use === src ? null : Uint16Array.from(use), b: b ? Uint16Array.from(b) : null, c: c ? Uint16Array.from(c) : null, back };
  }
  const slimAsk = (g, m) => {
    const d = m.g0, s = Math.max(1, m.sc || 1); let P = d.p, N = d.n, C = d.c; if (d.b) { const F = new Float32Array(d.b), B = new Int8Array(d.b), U = new Uint8Array(d.b), nv = F.length / 5; P = new Float32Array(nv * 3); N = new Float32Array(nv * 3); C = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = F[i * 5 + k]; N[i * 3 + k] = B[i * 20 + 12 + k] / 127; C[i * 3 + k] = U[i * 20 + 16 + k] / 255; } }
    return { P, N, C, src: d.i, E: SL.E / s, S: Math.min(SL.S / s, m.r * .05), E1: PERF.small && P.length < 196605 && m.r > .15 && !m.nf && !m.gw ? Math.min((m.ground ? SL.E1 * .5 : SL.E1) / Math.sqrt(s), Math.max(m.r * .06, .026)) : 0 /* 疊成一柱的肉片（nf）不換，花紋會變；水面、岩漿（gw）不換，大片的顏色會跳；地上的裂縫很細，少省一點 */, cast: m.cast && !m.shMesh, ground: !!m.ground, Ln: Array.from(g.Ln || [-.45, .82, .36]), eps: .09 / s, H: SL.H };
  };
  const slimDone = (g, m, o) => {
    const n0 = m.g0.i.length / 3, src = m.g0.i, use = o.use || src, b = o.b, c = o.c; SL.back += o.back; m.g0 = null; m.wj = 0; SL.n++; SL.from += n0; SL.to += use.length / 3; if (g.meshes.indexOf(m) < 0 || !o.use && !b && !c) return;
    if (m.bq) { m.ct = use.length; m.sn = b ? b.length : 0; m.qx = [Uint16Array.from(use), b, c]; region(g, m, m.qb, Uint32Array, m.bq.eb, [m.q0, m.q1, m.q2, m.q3]); m.bq.gap = 1; return; }
    if (m.qx) m.qx = [Uint16Array.from(use), b, c]; if (m.rg) { m.rg.gap = 1; m.rq = m.rq.slice(0, 4); region(g, m, m.rb, Uint16Array, m.rg.eb, m.rq); }
    const gl = g.gl, nb = b ? b.length : 0, nc = c ? c.length : 0, T = m.it === gl.UNSIGNED_INT ? Uint32Array : Uint16Array, all = new T(use.length + nb + nc); all.set(use); if (nb) all.set(b, use.length); if (nc) all.set(c, use.length + nb);
    if (g.vx) g.vx.bindVertexArrayOES(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.STATIC_DRAW); m.ct = use.length; if (nb) { m.so = use.length * T.BYTES_PER_ELEMENT; m.sn = nb; } if (nc) { m.fo = (use.length + nb) * T.BYTES_PER_ELEMENT; m.fn = nc; }
  };
  const slimJob = function* (g, m) { yield; const q = slimAsk(g, m); yield; const o = yield* slimCalc(q); slimDone(g, m, o); };
  /* 有背景執行緒就交給它算，遊戲這邊只收結果；開不起來（有的網頁不准）就照舊一格算一點點 */
  const wkOn = () => {
    if (SL.wk !== undefined) return SL.wk; SL.wk = null; if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL || PERF.noWk) return null;
    try {
      const u = URL.createObjectURL(new Blob(['const SLIM_TOL=' + SLIM_TOL + ';' + slimMesh + '\n' + slimHole + '\n' + slimCalc + '\nonmessage=e=>{const q=e.data;let o=null;try{const g=slimCalc(q);let r;do r=g.next();while(!r.done);o=r.value}catch(x){}postMessage({id:q.id,o})}'], { type: 'text/javascript' })), w = new Worker(u); SL.wm = new Map(); SL.in = [];
      const dead = () => { if (SL.wk !== w) return; SL.wk = null; for (const m of SL.wm.values()) m.wj = 0; SL.wm.clear(); SL.in.length = 0; try { w.terminate(); } catch (e) { } };
      w.onmessage = e => { const m = SL.wm.get(e.data.id); if (!m) return; SL.wt = 0; SL.wm.delete(e.data.id); SL.in.push([m, e.data.o]); SL.nap = 0; }; w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); dead(); }; SL.dead = dead; SL.wid = 0; SL.wt = 0; SL.wk = w;
    } catch (e) { SL.wk = null; } return SL.wk;
  };
  /* ---- 不會動的東西接成一大片（營地的地面、牆、擺設：一座約兩百塊，每塊原本都要叫顯示卡畫一次） ----
     頂點放同一個緩衝區、照南北一排一排排好；看得到的如果連在一起，就一次畫一整段。看起來、裁切、影子都跟一塊一塊畫一樣 */
  PERF.bag = G => { G.bag = PERF.join && G.gl.isContextLost && G.gl.getExtension('OES_element_index_uint') ? [] : null; };
  const region = (g, m, base, A, eb, [q0, q1, q2, q3, q4, q5]) => { const gl = g.gl, put = (X, at, len) => { const T = new A(len).fill(base + X[0]); for (let i = 0; i < X.length; i++) T[i] = X[i] + base; gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, at * A.BYTES_PER_ELEMENT, T); }; if (g.vx) g.vx.bindVertexArrayOES(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); put(m.qx[0], q0, q1); if (q3) put(m.qx[1] || m.qx[0], q2, q3); if (q5) put(m.qx[2] || m.qx[0], q4, q5); };
  const lay = L => { let o = 0; const P = []; for (const m of L) { const c = m.qx[0].length; P.push([o, c, 0, 0]); o += c; } L.forEach((m, i) => { if (!m.cast) return; const c = (m.qx[1] || m.qx[0]).length; P[i][2] = o; P[i][3] = c; o += c; }); /* 鏡頭拉遠時用的那份接在最後面；有的沒有更省的，就放原本那份，才連得起來 */ let w = 0, t = 0; for (const m of L) if (m.qx[2] || !m.g0) { const c = m.qx[0].length; t += c; w += c - (m.qx[2] ? m.qx[2].length : c); } if (w > t * .05) L.forEach((m, i) => { const c = (m.qx[2] || m.qx[0]).length; P[i][4] = o; P[i][5] = c; o += c; }); return [P, o]; };
  PERF.pack = (G, own) => {
    const A = G.bag; G.bag = null; if (!A) return; for (const st of [20, 36]) { const L = A.filter(m => (m.sm ? 20 : 36) === st); if (L.length) sew(G, L, own, st); }
  };
  const sew = (G, L, own, st) => {
    const gl = G.gl, kd = m => m.ground ? 0 : m.gw !== undefined ? 3 : m.cast ? 1 : 2, row = m => Math.floor(m.cz / 16);
    L.sort((a, b) => kd(a) - kd(b) || row(a) - row(b) || a.cx - b.cx); let nv = 0; for (const m of L) { m.qb = nv; nv += m.qv.byteLength / st; } const [P, n] = lay(L), B = { own, L, st, P: [], vb: gl.createBuffer(), eb: gl.createBuffer(), sub: new Uint8Array(L.length), gap: 0 };
    if (G.vx) G.vx.bindVertexArrayOES(null); gl.bindBuffer(gl.ARRAY_BUFFER, B.vb); gl.bufferData(gl.ARRAY_BUFFER, nv * st, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, n * 4, gl.STATIC_DRAW);
    L.forEach((m, i) => { gl.bufferSubData(gl.ARRAY_BUFFER, m.qb * st, new Uint8Array(m.qv)); m.qv = null; [m.q0, m.q1, m.q2, m.q3] = P[i]; m.qi = i; m.bq = B; region(G, m, m.qb, Uint32Array, B.eb, P[i]); }); (G.bqs || (G.bqs = [])).push(B);
  };
  PERF.unpack = (G, own) => { for (const B of (G.bqs || []).filter(B => B.own === own)) { G.gl.deleteBuffer(B.vb); G.gl.deleteBuffer(B.eb); B.off = 1; G.bqs.splice(G.bqs.indexOf(B), 1); } };
  /* 模型都換成省的以後，索引中間留下的空格重排一次收掉。先在旁邊排好，再整份換過去 */
  const tight = function* (g, B) { B.gap = 0; const gl = g.gl, [P, n] = lay(B.L), eb = gl.createBuffer(); if (g.vx) g.vx.bindVertexArrayOES(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, n * 4, gl.STATIC_DRAW); for (let i = 0; i < B.L.length; i++) { yield; if (B.off) { gl.deleteBuffer(eb); return; } region(g, B.L[i], B.L[i].qb, Uint32Array, eb, P[i]); } gl.deleteBuffer(B.eb); B.eb = eb; B.L.forEach((m, i) => { [m.q0, m.q1, m.q2, m.q3, m.q4, m.q5] = P[i]; }); for (const p of B.P) { p.eb = eb; p.Mw = p.Sw = -1; } };
  /* 這一格看得到的一塊：交給位置、顏色、材質、燈都一樣的那一組 */
  const joinTo = (g, B, m, o, bits, li) => {
    const a = m.a, mv = m.mat || (m.ground ? SNOW_MAT : DEF_MAT); let p = null, idle = null; for (const q of B.P) { if (q.fr !== g.fr) { idle = q; continue; } if (q.li !== li || q.mat !== mv || q.ground !== m.ground) continue; let j = 0; while (j < 16 && q.a[j] === a[o + j]) j++; if (j === 16) { p = q; break; } }
    if (!p) { p = idle; if (!p) B.P.push(p = Object.assign(new Mesh(), { vb: B.vb, eb: B.eb, it: g.gl.UNSIGNED_INT, sm: B.st === 20 ? 1 : 0, a: new Float32Array(16), fa: new Uint8Array([3]), n: 1, on: new Uint8Array(B.L.length), run: [[], []], ct: 0 })); p.fr = g.fr; for (let j = 0; j < 16; j++) p.a[j] = a[o + j]; p.li = li; p.mat = mv; p.ground = m.ground; p.k1 = p.k2 = 0; p.on.fill(0); }
    p.on[m.qi] |= bits; if (bits & 1) p.k1 = 1; if (bits & 2) p.k2 = 1;
  };
  /* 連在一起的接成一段。中間隔著一小塊畫面外的（這一格也有送來、顏色位置都一樣），一起畫過去比較省 */
  const runs = (B, p, far) => { const L = B.L; far = far && L[0].q5; for (let w = 0; w < 2; w++) { const R = p.run[w], bit = w + 1; R.length = 0; if (!(w ? p.k2 : p.k1)) continue; let st = -1, en = 0, tr = 0, hold = 0; for (let i = 0; i < L.length; i++) { const m = L[i], len = w ? m.q3 : far ? m.q5 : m.q1, at = w ? m.q2 : far ? m.q4 : m.q0, t = (w ? m.sn || m.ct : far ? len : m.ct) / 3; if (!len) continue; if (p.on[i] & bit) { if (st < 0) { st = at; tr = 0; hold = 0; } tr += hold + t; hold = 0; en = at + len; continue; } if (st < 0) continue; let ok = m.n === 1 && hold + t < 500 && m.ground === p.ground; for (let j = 0; ok && j < 16; j++) if (m.a[j] !== p.a[j]) ok = false; if (ok) { hold += t; continue; } R.push(st, en - st, tr); st = -1; } if (st >= 0) R.push(st, en - st, tr); } };
  /* ---- 畫面上只有一個的東西湊成一組（砲台的底座、頭、轉盤、帽子、夥伴、招牌） ----
     每件記得自己是第幾號，位置和顏色一次送二十幾件，顯示卡一聲畫完。同一格出現兩個以上的照舊，用原本的畫法 */
  const RIG = PERF.rig = { max: 0, made: 0, bad: 0 };
  const RIG_VS = (n, sh) => sh ? `
attribute vec3 aP; attribute float aS; uniform vec4 uI[${n * 3}]; uniform mat4 uLP; varying vec4 vP;
void main(){ int s=int(aS+.5)*3; vec4 p=vec4(aP,1.); vP=uLP*vec4(dot(uI[s],p),dot(uI[s+1],p),dot(uI[s+2],p),1.); gl_Position=vP; }` : PERF_VS.replace('attribute vec4 i0,i1,i2,iT;', `attribute float aS; uniform vec4 uI[${n * 4}];`).replace('void main(){', 'void main(){ int s=int(aS+.5)*4; vec4 i0=uI[s],i1=uI[s+1],i2=uI[s+2],iT=uI[s+3];');
  const rigReady = g => { RIG.max = 0; if (!PERF.join || !g.gl.MAX_VERTEX_UNIFORM_VECTORS) return; const n = Math.min(28, Math.floor((g.gl.getParameter(g.gl.MAX_VERTEX_UNIFORM_VECTORS) - 12) / 4)); if (n < 12) return; try { g.pR = g.prog(RIG_VS(n, 1), FS_SHADOW, ['aP', 'aS']); RIG.max = n; const fx = g.fxOn !== false ? 1 : 0; for (const q of [0, 2, 5]) prog(g, 0, q, fx, 1); } catch (e) { RIG.max = 0; RIG.bad = String(e); } g.rigs = []; };
  /* 連續一段時間都只有一個的，同一種材質的湊一組 */
  const rigUp = (g, min) => {
    if (!RIG.max || RIG.stop || g.fr < (RIG['n' + min] || 0)) return false; RIG['n' + min] = g.fr + (min > 9 ? 12 : 45); const by = new Map(); for (const m of g.meshes) if (m.qx && m.qv && !m.bq && !m.rg && m.rs > (min > 9 ? 12 : 60) && g.fr - m.rf < 30) { const k = (m.sm ? 20 : 36) + (m.mat || DEF_MAT).join(); let L = by.get(k); if (!L) by.set(k, L = []); L.push(m); }
    /* 走開再回來還用得到，所以留著；組太多時，才拆掉大半很久沒出現的（換營地、換武器） */
    if (g.rigs.length > 9) for (const R of g.rigs) { let on = 0; for (const m of R.L) if (g.fr - m.rf < 900) on++; if (on * 3 < R.L.length) { rigOff(g, R); return true; } }
    for (const L of by.values()) { if (L.length < min) continue; L.sort((a, b) => b.cast - a.cast); let nv = 0; const G = []; for (const m of L) { const n = m.qv.byteLength / (m.sm ? 20 : 36); if (G.length >= RIG.max || nv + n > 65000) break; G.push(m); nv += n; } if (G.length < min) continue; SL.rj = rigMake(g, G, nv); return true; } return false;
  };
  const rigMake = function* (g, L, nv) {
    const gl = g.gl, s20 = L[0].sm, st = s20 ? 20 : 36, S2 = s20 ? 20 : 40, U = new Uint8Array(nv * S2), F = new Float32Array(U.buffer), [P, n] = lay(L), I = new Uint16Array(n), B = []; let v = 0;
    const R = { L, st: S2, sm: s20, mat: L[0].mat || DEF_MAT, u: [new Float32Array(RIG.max * 16), new Float32Array(RIG.max * 12)], act: [[], []], v: [null, null], li: 0 };
    for (let i = 0; i < L.length; i++) { yield; const m = L[i]; if (!m.qv) return; /* 湊到一半它突然變成一大群，手上那份丟掉了：這組不做，照舊畫，之後再湊別的 */ B.push(v); const src = new Uint8Array(m.qv), c = src.length / st; if (s20) { U.set(src, v * 20); for (let k = v; k < v + c; k++) U[k * 20 + 15] = i; } else { const Q = new Float32Array(m.qv); for (let k = 0; k < c; k++) { for (let j = 0; j < 9; j++) F[(v + k) * 10 + j] = Q[k * 9 + j]; F[(v + k) * 10 + 9] = i; } } const put = (X, at) => { for (let k = 0; k < X.length; k++) I[at + k] = X[k] + v; }; put(m.qx[0], P[i][0]); if (P[i][3]) put(m.qx[1] || m.qx[0], P[i][2]); if (P[i][5]) put(m.qx[2] || m.qx[0], P[i][4]); v += c; }
    yield; if (g.vx) g.vx.bindVertexArrayOES(null); R.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.vb); gl.bufferData(gl.ARRAY_BUFFER, U, gl.STATIC_DRAW); R.eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, R.eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); L.forEach((m, i) => { m.rg = R; m.ri = i; m.rq = P[i]; m.rb = B[i]; }); g.rigs.push(R); RIG.made++;
  };
  /* 組裡的都換成省的以後，索引重排一次，把空格收掉 */
  const rigTight = (g, R) => { const gl = g.gl, [P, n] = lay(R.L); R.gap = 0; if (g.vx) g.vx.bindVertexArrayOES(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, R.eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, n * 2, gl.STATIC_DRAW); R.L.forEach((m, i) => { m.rq = P[i]; region(g, m, m.rb, Uint16Array, R.eb, P[i]); }); };
  const rigOff = (g, R) => { const gl = g.gl; for (const m of R.L) { m.rg = null; m.rs = 0; } gl.deleteBuffer(R.vb); gl.deleteBuffer(R.eb); for (const v of R.v) if (v) g.vx.deleteVertexArrayOES(v); const i = g.rigs.indexOf(R); if (i >= 0) g.rigs.splice(i, 1); };
  const rigWire = (g, R, sh) => { const gl = g.gl, e = g.inst, at = (i, n, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, R.st, o); e.vertexAttribDivisorANGLE(i, 0); }; gl.bindBuffer(gl.ARRAY_BUFFER, R.vb); at(0, 3, gl.FLOAT, false, 0); if (sh) R.sm ? at(1, 1, gl.UNSIGNED_BYTE, false, 15) : at(1, 1, gl.FLOAT, false, 36); else { if (R.sm) { at(1, 3, gl.BYTE, true, 12); at(2, 3, gl.UNSIGNED_BYTE, true, 16); at(3, 1, gl.UNSIGNED_BYTE, false, 15); } else { at(1, 3, gl.FLOAT, false, 12); at(2, 3, gl.FLOAT, false, 24); at(3, 1, gl.FLOAT, false, 36); } } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, R.eb); };
  const rigDraw = (g, R, sh, u) => {
    const gl = g.gl, V = g.vx, w = sh ? 1 : 0, W = sh ? 12 : 16, A = R.act[w], X = R.u[w], st = PERF.stats; for (const m of A) { const fa = m.fa, bit = w + 1; let i = 0; while (!(fa[i] & bit)) i++; const o = i * 16, q = m.ri * W, a = m.a; for (let j = 0; j < W; j++) X[q + j] = a[o + j]; m.ron = g.fr * 2 + w; }
    if (V) { if (!R.v[w]) { V.bindVertexArrayOES(R.v[w] = V.createVertexArrayOES()); rigWire(g, R, sh); } else V.bindVertexArrayOES(R.v[w]); } else { g.attrs(sh ? 2 : 4); rigWire(g, R, sh); }
    gl.uniform4fv(u.uI, X); if (!sh && u.uMat) gl.uniform4fv(u.uMat, R.mat); const on = g.fr * 2 + w, far = !sh && g.far && R.L.every(m => m.rq[5]), k = far ? 4 : w * 2, end = (a, b) => { if (b > a) { gl.drawElements(gl.TRIANGLES, b - a, gl.UNSIGNED_SHORT, a * 2); st.calls++; } };
    /* 沒出現的跳過不畫：隔著的斷成兩段 */ let s0 = -1, e0 = 0; for (const m of R.L) { const q = m.rq, c = q[k + 1]; if (!c) continue; if (m.ron === on) { if (s0 < 0) s0 = q[k]; e0 = q[k] + c; st[sh ? 'shTris' : 'tris'] += (far ? c : sh && m.sn || m.ct) / 3; } else if (s0 >= 0 && c > 0) { let z = m.ri * W, hide = c < 4500; if (hide) for (let j = 0; j < W; j++) X[z + j] = 0; if (!hide) { end(s0, e0); s0 = -1; } } } if (s0 >= 0) end(s0, e0);
  };
  /* 一格做 ms 毫秒 */
  SL.step = (g, ms) => {
    if (!g || !g.gl || !g.pg || g.fr < SL.nap) return; const t0 = performance.now();
    do {
      /* 背景執行緒算好的，一次收一個 */ if (!SL.rj && SL.in && SL.in.length) { const [m, o] = SL.in.shift(); if (m.g0) { if (o) slimDone(g, m, o); else { m.g0 = null; m.wj = 0; } } continue; }
      /* 湊組排在最前面：剛走到王那裡，東西一下子變多，越快湊好越好 */ if (SL.rj) { try { if (SL.rj.next().done) SL.rj = null; } catch (e) { RIG.stop = 1; SL.rj = null; SL.bad = String(e); } continue; } if (rigUp(g, 14)) continue; if (!SL.job) { let best = null, v = 0; let wj = 0; for (const m of g.meshes) if (m.g0 && m.kv) { if (m.wj) { wj++; continue; } const w = m.kv * m.ct; if (w > v) { v = w; best = m; } } if (wkOn()) { if (SL.wm.size && ++SL.wt > SL.WT) { SL.dead(); continue; } if (best && SL.wm.size < 12) { const q = slimAsk(g, best); q.id = ++SL.wid; best.wj = 1; SL.wm.set(q.id, best); try { SL.wk.postMessage(q); } catch (e) { SL.dead(); } continue; } if (wj || best) return; }
        if (!best) { const B = (g.bqs || []).find(B => B.gap); if (B) { SL.job = tight(g, B); SL.jm = null; continue; } if (rigUp(g, 5)) continue; const R = (g.rigs || []).find(R => R.gap); if (R) rigTight(g, R); SL.nap = g.fr + 20; return; } SL.job = slimJob(g, best); SL.jm = best; }
      try { if (SL.job.next().done) SL.job = null; } catch (e) { if (SL.jm) SL.jm.g0 = null; SL.job = null; SL.bad = String(e); }
    } while (performance.now() - t0 < ms); SL.ms += performance.now() - t0;
  };
  const room = n => n < 2 ? 2 : Math.ceil(n * 1.25) + 2;
  const up2 = (n) => { let c = 1; while (c < n) c *= 2; return c; };
  /* 實例放在固定的位置，數量變多才重排；這樣每個 mesh 的接線（VAO）接一次就好 */
  class Slots {
    constructor(G, k) { this.G = G; this.k = k; this.b = G.gl.createBuffer(); this.a = new Float32Array(0); this.tot = 0; this.ver = 0; this.max = 1024; }
    /* 某個 mesh 的數量變多：把它搬到最後面，別的不動，只重接它一個。空洞太多才整批重排一次 */
    fit(L, cnt) {
      const k = this.k, fr = this.G.fr; let grow = 0;
      /* 每一格送的是從頭到「最後一個位置」，很久沒畫的、以前很多現在很少的還佔著位置，就一直跟著送（野外九百個送了四千個的份）。一秒看一次最近兩秒最多用到幾個，空的太多就收緊 */
      if ((fr >> 6) !== this.pk) {
        this.pk = fr >> 6; const A = this.G.bqs ? this.G.meshes.concat(...this.G.bqs.map(B => B.P)) : this.G.meshes, need = m => room(Math.max(m[k + 'h'] || 0, m[k + 'g'] || 0)); let u = 0; for (const m of A) if (m[k + 'c'] && (m[k + 'h'] || m[k + 'g'])) u += Math.min(m[k + 'c'], need(m));
        if (this.tot > 256 && this.tot > u * 1.4) { let o = 0; for (const m of A) { if (!m[k + 'c']) continue; if (!(m[k + 'h'] || m[k + 'g'])) { m[k + 'c'] = 0; continue; } m[k + 'c'] = Math.min(m[k + 'c'], need(m)); m[k + 'o'] = o; o += m[k + 'c']; } this.tot = o; this.max = Math.max(1024, o * 2); this.ver++; }
        for (const m of A) if (m[k + 'c']) { m[k + 'g'] = m[k + 'h']; m[k + 'h'] = 0; }
      }
      for (const m of L) { const n = m[cnt]; m[k + 'u'] = fr; if (n > (m[k + 'h'] || 0)) m[k + 'h'] = n; if (n > (m[k + 'c'] || 0)) { m[k + 'c'] = room(n); m[k + 'o'] = this.tot; m[k + 'w'] = -1; this.tot += m[k + 'c']; grow = 1; } } if (!grow) return;
      if (this.tot > this.max) { let o = 0; for (const m of this.G.bqs ? this.G.meshes.concat(...this.G.bqs.map(B => B.P)) : this.G.meshes) { if (!m[k + 'c']) continue; if (fr - m[k + 'u'] > 900) { m[k + 'c'] = 0; continue; } m[k + 'o'] = o; o += m[k + 'c']; } this.tot = o; this.max = Math.max(1024, o * 2); this.ver++; } if (this.a.length < this.tot * this.w) this.a = new Float32Array(Math.ceil(this.tot * 1.5) * this.w);
    }
  }
  const init = (g) => {
    const gl = g.gl; g.fr = 0; g.vx = gl.getExtension('OES_vertex_array_object'); g.sM = new Slots(g, 'M'); g.sM.w = 16; g.sS = new Slots(g, 'S'); g.sS.w = 12; g.pg = {}; g.sLP = new Float32Array(16); g.shT = -1e9; g.vs = new Set();
    /* 先把會用到的著色器都編好，玩到一半才不會頓一下 */ { const fx = g.fxOn !== false ? 1 : 0; for (const n of [0, 2, 5]) prog(g, 0, n, fx); prog(g, 1, 5, fx); } rigReady(g); if (typeof PEN !== 'undefined' && PEN.ready) PEN.ready(g);
  };
  const prog = (g, cut, nl, fx = 1, rg = 0) => { const k = cut + '_' + nl + '_' + (fx ? 1 : 0) + (rg ? 'r' : ''); return g.pg[k] || (g.pg[k] = rg ? g.prog(RIG_VS(RIG.max), PERF_FS(cut, nl, fx), ['aP', 'aN', 'aC', 'aS', 'iT']) : g.prog(PERF_VS, PERF_FS(cut, nl, fx), ['aP', 'aN', 'aC', 'i0', 'i1', 'i2', 'iT'])); };
  G.setShadow = function (s) { if (this.ss === s && this.sf) return; set0.call(this, s); this.shT = -1e9; };
  /* 接線：哪個欄位在緩衝區的哪裡 */
  const wire = (g, m, sh) => {
    const gm = sh && m.shMesh || m; /* 影子可以用低面數替身 m.shMesh */ const gl = g.gl, e = g.inst, S = sh ? g.sS : g.sM, st = gm.sm ? 20 : 36, k = S.k; gl.bindBuffer(gl.ARRAY_BUFFER, gm.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0); e.vertexAttribDivisorANGLE(0, 0);
    if (!sh) { gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); if (m.sm) { gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 12); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 20, 16); } else { gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24); } e.vertexAttribDivisorANGLE(1, 0); e.vertexAttribDivisorANGLE(2, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, S.b); const b = sh ? 1 : 3, n = sh ? 3 : 4, w = S.w * 4; for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(b + i); gl.vertexAttribPointer(b + i, 4, gl.FLOAT, false, w, m[k + 'o'] * w + i * 16); e.vertexAttribDivisorANGLE(b + i, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gm.eb);
  };
  const cam0 = G.camera; G.camera = function (x, y, z, d, ...a) { this.camD = d; return cam0.call(this, x, y, z, d, ...a); };
  const DEF_MAT = new Float32Array([0.08, 18, 0, 1]), SNOW_MAT = new Float32Array([0, 8, 1, 0]);
  const drawAll = (g, L, cnt, sh, uMat) => {
    const S = sh ? g.sS : g.sM, k = S.k, V = g.vx, e = g.inst, gl = g.gl; if (!V) g.attrs(sh ? 4 : 7);
    let lastM = null;
    for (const m of L) { const n = m[cnt]; if (V) { let v = m[k + 'v']; if (!v) { v = m[k + 'v'] = V.createVertexArrayOES(); g.vs.add(m); m[k + 'w'] = -1; } V.bindVertexArrayOES(v); if (m[k + 'w'] !== S.ver) { wire(g, m, sh); m[k + 'w'] = S.ver; } } else wire(g, m, sh); if (!sh && uMat) { const mv = m.mat || (m.ground ? SNOW_MAT : DEF_MAT); if (mv !== lastM) { gl.uniform4fv(uMat, mv); lastM = mv; } } if (m.run) { const R = m.run[sh ? 1 : 0]; for (let i = 0; i < R.length; i += 3) { e.drawElementsInstancedANGLE(gl.TRIANGLES, R[i + 1], m.it, R[i] * 4, 1); PERF.stats.calls++; PERF.stats[sh ? 'shTris' : 'tris'] += R[i + 2]; } continue; } const gm = sh && m.shMesh || m, fn = !sh && g.far && m.fn, lo = sh && gm.sn || fn, ct = lo || gm.ct; e.drawElementsInstancedANGLE(gl.TRIANGLES, ct, gm.it, lo ? fn ? gm.fo : gm.so : 0, n); PERF.stats.calls++; PERF.stats[sh ? 'shTris' : 'tris'] += ct / 3 * n; }
  };
  G.flush = function (w, h, tex) {
    const gl = this.gl, e = this.env, V = this.VP, LP0 = this.LP, st = PERF.stats; if (!this.pg) init(this); if (PERF.dry) { for (const m of this.meshes) m.n = 0; this.decN = 0; return; } if (this.bag) PERF.pack(this, null); this.fr++; SL.G = this; /* 畫面上一公尺有幾個點：鏡頭拉遠、大家都很小的時候，用更省的那份 */ { const u = (PERF.vh || h / 2) / (.5734 * (this.camD || 31)); this.far = u < (this.far ? SL.FAR + 1.5 : SL.FAR); SL.u = u; } st.calls = st.tris = st.shTris = st.sh = 0;
    /* 影子一秒畫 30 次就夠：人走一格才 5 公分，看不出來。鏡頭跳很遠或光變了就馬上重畫 */
    const now = PERF.t === null ? performance.now() : PERF.t, sl = this.sLP; let mv = 0; for (let i = 0; i < 12; i++) if (Math.abs(sl[i] - LP0[i]) > 1e-6) mv = 1; if (Math.abs(sl[12] - LP0[12]) + Math.abs(sl[13] - LP0[13]) > .06) mv = 1;
    const re = mv || now - this.shT > PERF.cfg().sh || now < this.shT; if (re) { sl.set(LP0); this.shT = now; } const P = sl;
    /* 有亮的燈，而且照得到畫面裡 */
    const pl = this.pl, pc = this.pc, U = this._u || (this._u = { pl: new Float32Array(20), pc: new Float32Array(15) }); let nl = 0; const qx = Math.hypot(V[3] - V[0], V[7] - V[4], V[11] - V[8]), qX = Math.hypot(V[3] + V[0], V[7] + V[4], V[11] + V[8]), qy = Math.hypot(V[3] - V[1], V[7] - V[5], V[11] - V[9]), qY = Math.hypot(V[3] + V[1], V[7] + V[5], V[11] + V[9]);
    const F = [V[3] + V[0], V[7] + V[4], V[11] + V[8], V[15] + V[12], qX, V[3] - V[0], V[7] - V[4], V[11] - V[8], V[15] - V[12], qx, V[3] + V[1], V[7] + V[5], V[11] + V[9], V[15] + V[13], qY, V[3] - V[1], V[7] - V[5], V[11] - V[9], V[15] - V[13], qy];
    for (let i = 0; i < 5; i++) { const x = pl[i * 4], y = pl[i * 4 + 1], z = pl[i * 4 + 2], r = pl[i * 4 + 3]; if (r <= .11 || pc[i * 3] + pc[i * 3 + 1] + pc[i * 3 + 2] < .002) continue; let out = false; for (let q = 0; q < 20; q += 5) if (F[q] * x + F[q + 1] * y + F[q + 2] * z + F[q + 3] < -r * F[q + 4]) out = true; if (out) continue; for (let k = 0; k < 4; k++) U.pl[nl * 4 + k] = pl[i * 4 + k]; for (let k = 0; k < 3; k++) U.pc[nl * 3 + k] = pc[i * 3 + k]; nl++; }
    for (let i = nl; i < 5; i++) { U.pl[i * 4] = U.pl[i * 4 + 1] = U.pl[i * 4 + 2] = 1e4; U.pl[i * 4 + 3] = .1; U.pc[i * 3] = U.pc[i * 3 + 1] = U.pc[i * 3 + 2] = 0; }
    /* 一個一個看：畫面裡看得到嗎？影子會落進畫面嗎？整個在霧裡的也不用畫 */
    const fz = e.fogP[0] - 1 / e.fogP[1], fx = e.fogP[2] + 1 / e.fogP[3], Ln = this.Ln, ly = Math.max(.2, Ln[1]), gy = (this._ty || 0) - 5, A = this.LA || (this.LA = []), B = this.LB || (this.LB = []), C = this.LC || (this.LC = []), D = this.LD || (this.LD = []), Sh = this.LS || (this.LS = []); A.length = B.length = C.length = D.length = Sh.length = 0; let tot = 0; const hx = Math.sqrt(P[0] * P[0] + P[4] * P[4] + P[8] * P[8]), hy = Math.sqrt(P[1] * P[1] + P[5] * P[5] + P[9] * P[9]);
    for (const m of this.meshes) {
      const n = m.n; if (!n) continue; if (m.fa === undefined || m.fa.length < n) m.fa = new Uint8Array(up2(n)); const a = m.a, fa = m.fa, b = m.bx; /* 大塊的用盒子量，比用球準 */ let Rm = 0, k1 = 0, k2 = 0, cut = 0, lit = 0;
      const mx = m.cx, my = m.cy, mz = m.cz, mr = m.r, cs = re && m.cast ? 1 : 0, b0 = b ? b[0] : 0, b1 = b ? b[1] : 0, b2 = b ? b[2] : 0;
      for (let i = 0; i < n; i++) {
        const o = i * 16, a0 = a[o], a1 = a[o + 1], a2 = a[o + 2], a4 = a[o + 4], a5 = a[o + 5], a6 = a[o + 6], a8 = a[o + 8], a9 = a[o + 9], aa = a[o + 10], x = a0 * mx + a1 * my + a2 * mz + a[o + 3], y = a4 * mx + a5 * my + a6 * mz + a[o + 7], z = a8 * mx + a9 * my + aa * mz + a[o + 11];
        const l0 = a0 * a0 + a4 * a4 + a8 * a8, l1 = a1 * a1 + a5 * a5 + a9 * a9, l2 = a2 * a2 + a6 * a6 + aa * aa, R = mr * Math.sqrt(l0 > l1 ? l0 > l2 ? l0 : l2 : l1 > l2 ? l1 : l2) + .02;
        let v = 1, s = cs, X = 0, Y = 0, Z = 0; if (s) { const t = y > gy ? (y - gy) / ly : 0; X = x - Ln[0] * t; Y = y - Ln[1] * t; Z = z - Ln[2] * t; }
        for (let q = 0; q < 20; q += 5) { const f0 = F[q], f1 = F[q + 1], f2 = F[q + 2], f3 = F[q + 3], lim = b ? -.02 - Math.abs(f0 * a0 + f1 * a4 + f2 * a8) * b0 - Math.abs(f0 * a1 + f1 * a5 + f2 * a9) * b1 - Math.abs(f0 * a2 + f1 * a6 + f2 * aa) * b2 : -R * F[q + 4]; if (f0 * x + f1 * y + f2 * z + f3 < lim) { v = 0; if (!s) break; if (f0 * X + f1 * Y + f2 * Z + f3 < lim) { s = 0; break; } } }
        if (z + R < fz || Math.abs(x) - R > fx) { v = 0; if (Z + R < fz) s = 0; }
        if (v) { k1++; if (R > Rm) Rm = R; if (a[o + 15] < 0) cut = 1; if (!lit && nl) for (let q = 0; q < nl; q++) { const dx = U.pl[q * 4] - x, dy = U.pl[q * 4 + 1] - y, dz = U.pl[q * 4 + 2] - z, r = U.pl[q * 4 + 3] + R; if (dx * dx + dy * dy + dz * dz < r * r) { lit = 1; break; } } }
        /* 影子這一格不重畫的話，上面關於影子的都不用算 */ if (s) { if (Math.abs(P[0] * x + P[4] * y + P[8] * z + P[12]) > 1 + R * hx || Math.abs(P[1] * x + P[5] * y + P[9] * z + P[13]) > 1 + R * hy) s = 0; else k2++; }
        fa[i] = v | s << 1; if (m.bq && fa[i]) joinTo(this, m.bq, m, o, fa[i], v ? lit : 0);
      }
      if (m.bq) { tot += k1; if (m.g0 && k1) { m.kv = k1; m.sc = 1; } continue; }
      if (m.g0 && k1) { m.kv = k1; m.sc = Math.max(m.sc || 0, (Rm - .02) / m.r); } m.k1 = k1; m.k2 = re ? k2 : 0; const rg = m.rg; if (k1 || k2) { if (k1 < 2 && k2 < 2 && !cut) { m.rs = (m.rs || 0) + 1; m.rf = this.fr; } else { m.rs = 0; if (k1 > 8 && !rg) m.qv = null; } } if (k1) { tot += k1; m.li = lit; if (rg && k1 === 1 && !cut) rg.act[0].push(m); else (cut ? A : m.ground ? D : lit ? B : C).push(m); } if (m.k2) { if (rg && m.k2 === 1) rg.act[1].push(m); else Sh.push(m); }
    }
    for (const q of this.bqs || []) for (const p of q.P) if (p.fr === this.fr) { runs(q, p, this.far); if (p.k1) (p.ground ? D : p.li ? B : C).push(p); if (p.k2) Sh.push(p); }
    for (const R of this.rigs || []) { R.li = 0; const a = R.act[0], b = R.act[1]; if (a.length === 1) { const m = a.pop(); (m.li ? B : C).push(m); } for (const m of a) if (m.li) R.li = 1; if (b.length === 1) Sh.push(b.pop()); }
    st.inst = this.stats.inst = tot;
    const put = (S, bit, L) => { const k = S.k + 'o', W = S.w, T = S.a; for (const l of L) for (const m of l) { let o = m[k] * W; const a = m.a, fa = m.fa, n = m.n; for (let i = 0; i < n; i++) if (fa[i] & bit) { const q = i * 16; for (let j = 0; j < W; j++) T[o + j] = a[q + j]; o += W; } } if (!S.tot) return; gl.bindBuffer(gl.ARRAY_BUFFER, S.b); gl.bufferData(gl.ARRAY_BUFFER, T.subarray(0, S.tot * W), gl.DYNAMIC_DRAW); };
    const all = [A, B, C, D], L = this._l || (this._l = []); L.length = 0; for (let j = 0; j < 4; j++) { const l = all[j]; for (let i = 0; i < l.length; i++) L.push(l[i]); } this.sM.fit(L, 'k1'); put(this.sM, 1, all);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    if (re) { st.sh = 1; this.sS.fit(Sh, 'k2'); put(this.sS, 2, [Sh]); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.ss, this.ss); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pS.p); gl.uniformMatrix4fv(this.pS.u.uLP, false, P); drawAll(this, Sh, 'k2', 1); if (RIG.max && this.rigs.some(R => R.act[1].length)) { gl.useProgram(this.pR.p); gl.uniformMatrix4fv(this.pR.u.uLP, false, P); for (const R of this.rigs) if (R.act[1].length) rigDraw(this, R, 1, this.pR.u); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomBegin ? this.bloomBegin(w, h) : null); gl.viewport(0, 0, w, h); gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st);
    const fxOn = this.fxOn !== false ? 1 : 0;
    const use = (cut, n, rg) => { const p = prog(this, cut, n, fxOn, rg), u = p.u; gl.useProgram(p.p); if (p.fr === this.fr) return rg ? u : u.uMat; p.fr = this.fr; gl.uniformMatrix4fv(u.uVP, false, V); gl.uniformMatrix4fv(u.uLP, false, P); gl.uniform3fv(u.uL, Ln); gl.uniform3fv(u.uSun, e.sun); gl.uniform3fv(u.uAmb, e.amb); gl.uniform3fv(u.uSky, e.sky); gl.uniform3fv(u.uFog, e.fog); gl.uniform4fv(u.uFogP, e.fogP); gl.uniform3fv(u.uEye, this.eye); if (n) { gl.uniform4fv(u.uPL, U.pl.subarray(0, n * 4)); gl.uniform3fv(u.uPC, U.pc.subarray(0, n * 3)); } gl.uniform1f(u.uTx, (fxOn ? 1.65 : 1.3) / this.ss); if (u.uRes) gl.uniform2f(u.uRes, w, h); gl.uniform1i(u.uSh, 0); return rg ? u : u.uMat; };
    const NL = nl === 0 ? 0 : nl < 3 ? 2 : 5; /* 人和東西先畫，地面最後：被擋住的地面就不用算了 */ if (A.length) { const um = use(1, 5); drawAll(this, A, 'k1', 0, um); } if (B.length) { const um = use(0, NL); drawAll(this, B, 'k1', 0, um); } if (C.length) { const um = use(0, 0); drawAll(this, C, 'k1', 0, um); }
    for (const R of this.rigs || []) if (R.act[0].length) rigDraw(this, R, 0, use(0, R.li ? NL : 0, 1));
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
    if (this.bloomEnd) this.bloomEnd(w, h); this.stats.calls = st.calls; for (const m of this.meshes) m.n = 0; this.decN = 0; for (const R of this.rigs || []) R.act[0].length = R.act[1].length = 0;
    /* 搬營地後舊的東西不在名單上了，接線也一起丟掉，記憶體才不會越積越多 */
    if (this.vx && this.fr % 240 === 0) { const on = new Set(this.meshes); for (const q of this.bqs || []) for (const p of q.P) on.add(p); for (const m of this.vs) if (!on.has(m)) { for (const k of ['Mv', 'Sv']) if (m[k]) { this.vx.deleteVertexArrayOES(m[k]); m[k] = null; } this.vs.delete(m); } }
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
