/* 砍到天荒地凍 — 小型 WebGL 繪圖引擎
   立即模式：每一格呼叫 draw(mesh, M, r,g,b,glow)，引擎把同一個 mesh 的實例一次畫完。 */
'use strict';
/* 量距離，一格問四千多次。瀏覽器內建的 Math.hypot 為了放得下天文數字，每次都先排一張表、找最大的、再除回去，比自己開根號慢十倍，還會丟垃圾。遊戲裡的距離都在一千以內，不需要 */
{ const h0 = Math.hypot, f = function (a, b, c, d) { switch (arguments.length) { case 2: return Math.sqrt(a * a + b * b); case 3: return Math.sqrt(a * a + b * b + c * c); } return h0.apply(Math, arguments); }; try { Math.hypot = f; } catch (e) { /* Math 被鎖住就用原本的，只是慢一點 */ } }

/* ---------- 4x3 仿射矩陣堆疊（列向量存成 3 列 x 4） ---------- */
class Xf {
  constructor() { this.st = []; for (let i = 0; i < 24; i++) this.st.push(new Float32Array(12)); this.k = 0; this.m = this.st[0]; this.id(); }
  id() { const m = this.m; m.fill(0); m[0] = m[5] = m[10] = 1; return this; }
  reset() { this.k = 0; this.m = this.st[0]; return this.id(); }
  push() { const a = this.m; this.m = this.st[++this.k]; this.m.set(a); return this; }
  pop() { this.m = this.st[--this.k]; return this; }
  move(x, y, z) { const m = this.m; for (let r = 0; r < 12; r += 4) m[r + 3] += m[r] * x + m[r + 1] * y + m[r + 2] * z; return this; }
  scale(x, y, z) { if (y === undefined) y = z = x; const m = this.m; for (let r = 0; r < 12; r += 4) { m[r] *= x; m[r + 1] *= y; m[r + 2] *= z; } return this; }
  rx(a) { const c = Math.cos(a), s = Math.sin(a), m = this.m; for (let r = 0; r < 12; r += 4) { const y = m[r + 1], z = m[r + 2]; m[r + 1] = y * c + z * s; m[r + 2] = z * c - y * s; } return this; }
  ry(a) { const c = Math.cos(a), s = Math.sin(a), m = this.m; for (let r = 0; r < 12; r += 4) { const x = m[r], z = m[r + 2]; m[r] = x * c - z * s; m[r + 2] = z * c + x * s; } return this; }
  rz(a) { const c = Math.cos(a), s = Math.sin(a), m = this.m; for (let r = 0; r < 12; r += 4) { const x = m[r], y = m[r + 1]; m[r] = x * c + y * s; m[r + 1] = y * c - x * s; } return this; }
  pt(x, y, z) { const m = this.m; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; }
}

const hex = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

/* ---------- 幾何積木：每個零件都帶頂點色，可合併成一個 mesh ---------- */
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.x = new Xf(); }
  v(x, y, z, nx, ny, nz, c) {
    const m = this.x.m, P = this.x.pt(x, y, z);
    const l0 = m[0] * m[0] + m[4] * m[4] + m[8] * m[8], l1 = m[1] * m[1] + m[5] * m[5] + m[9] * m[9], l2 = m[2] * m[2] + m[6] * m[6] + m[10] * m[10];
    let a = m[0] * nx / l0 + m[1] * ny / l1 + m[2] * nz / l2, b = m[4] * nx / l0 + m[5] * ny / l1 + m[6] * nz / l2, d = m[8] * nx / l0 + m[9] * ny / l1 + m[10] * nz / l2;
    const l = Math.hypot(a, b, d) || 1;
    this.p.push(P[0], P[1], P[2]); this.n.push(a / l, b / l, d / l); this.c.push(c[0], c[1], c[2]);
    return this.p.length / 3 - 1;
  }
  /* 每一片三角形都照法線朝外：順序繞反的翻回來（從第 i0 個開始） */
  face(i0 = 0) { const p = this.p, n = this.n, I = this.i; for (let t = i0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, N = n[a] + n[b] + n[c], M = n[a + 1] + n[b + 1] + n[c + 1], O = n[a + 2] + n[b + 2] + n[c + 2]; if (x * N + y * M + z * O < -.05 * Math.sqrt((x * x + y * y + z * z) * (N * N + M * M + O * O))) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } } return this; }
  at(x, y, z, f) { this.x.push().move(x, y, z); f(this); this.x.pop(); return this; }
  tf(t, f) { this.x.push(); t(this.x); f(this); this.x.pop(); return this; }
  grid(nu, nv, f, c) { // f(u,v)->[x,y,z,nx,ny,nz]
    const b = this.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); this.v(q[0], q[1], q[2], q[3], q[4], q[5], typeof c === 'function' ? c(i / nu, j / nv, q) : c); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, d = a + nu + 1; this.i.push(a, d, a + 1, a + 1, d, d + 1); }
    return this;
  }
  ball(rx, ry, rz, c, s = 14) {
    return this.grid(s, Math.max(5, s >> 1), (u, v) => { const a = u * 6.28318, b = v * 3.14159, sb = Math.sin(b), x = Math.sin(a) * sb, y = Math.cos(b), z = Math.cos(a) * sb; return [x * rx, y * ry, z * rz, x / rx, y / ry, z / rz]; }, c);
  }
  // 旋轉體：prof = [[r,y],...] 由上到下
  lathe(prof, c, s = 14, flat = false) {
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; const dr = r1 - r0, dy = y0 - y1, l = Math.hypot(dr, dy) || 1;
      const col = Array.isArray(c[0]) ? c[k % c.length] : c;
      this.grid(s, 1, (u, v) => { const a = u * 6.28318, r = v ? r1 : r0, y = v ? y1 : y0; return [Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(a) * dy / l, dr / l, Math.cos(a) * dy / l]; }, col);
    }
    return this;
  }
  cyl(r0, r1, h, c, s = 12, b = 0.04) { // r0 上, r1 下, 底在 y=0，有倒角
    b = Math.min(b, r0 * .6 + .001, r1 * .6 + .001, h * .4);
    return this.lathe([[0, h], [r0 - b, h], [r0, h - b], [r1, b], [r1 - b, 0], [0, 0]], c, s);
  }
  cone(r, h, c, s = 10) { return this.lathe(h < 0 ? [[0, 0], [r, 0], [0, h]] : [[0, h], [r, 0], [0, 0]], c, s); }
  box(w, h, d, c, r = 0.06, n = Math.max(w, h, d) < .8 ? 1 : 2) { // 圓角方塊，中心在原點
    r = Math.min(r, w / 2, h / 2, d / 2); const H = [w / 2 - r, h / 2 - r, d / 2 - r];
    const F = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
    for (const [a, b, e, sg] of F) {
      const line = (ax) => { const o = []; for (let k = 0; k <= n; k++) o.push([-H[ax], -Math.tan((1 - k / n) * Math.PI / 4)]); for (let k = 0; k <= n; k++) o.push([H[ax], Math.tan((k / n) * Math.PI / 4)]); return o; };
      const A = line(a), B = line(b), N = A.length, base = this.p.length / 3;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const nn = [0, 0, 0]; nn[a] = A[i][1]; nn[b] = B[j][1]; nn[e] = sg; const l = Math.hypot(...nn); nn[0] /= l; nn[1] /= l; nn[2] /= l;
        const q = [0, 0, 0]; q[a] = A[i][0]; q[b] = B[j][0]; q[e] = sg * H[e];
        this.v(q[0] + nn[0] * r, q[1] + nn[1] * r, q[2] + nn[2] * r, nn[0], nn[1], nn[2], typeof c === 'function' ? c(q, nn) : c);
      }
      for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const t = base + j * N + i; if (sg > 0) this.i.push(t, t + 1, t + N, t + 1, t + N + 1, t + N); else this.i.push(t, t + N, t + 1, t + 1, t + N, t + N + 1); }
    }
    return this;
  }
  /* 多邊形擠出，厚度沿 z。順時針給的點會自己轉正、凹的形狀照角切，不然正面會不見，背面貼著別的面一直閃（風箏破圖就是這樣） */
  slab(pts, d, c, edge) {
    const cr = (a, b, q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); let A = 0; for (let k = 1; k < pts.length - 1; k++) A += cr(pts[0], pts[k], pts[k + 1]); if (A < 0) pts = pts.slice().reverse(); const m = this.x.m, up = (m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8])) > 0; // 照鏡子翻過來的（斧頭另一半）也要朝外
    let T = []; for (let k = 1; k < pts.length - 1; k++) { if (cr(pts[0], pts[k], pts[k + 1]) < -1e-6) { T = null; break; } T.push([0, k, k + 1]); }
    if (!T) { T = []; const I = pts.map((_, i) => i); for (let go = 1; go && I.length > 3;) { go = 0; for (let k = 0; k < I.length; k++) { const n = I.length, a = I[(k + n - 1) % n], b = I[k], e = I[(k + 1) % n]; if (cr(pts[a], pts[b], pts[e]) < 1e-9 || I.some(j => j !== a && j !== b && j !== e && cr(pts[a], pts[b], pts[j]) > 0 && cr(pts[b], pts[e], pts[j]) > 0 && cr(pts[e], pts[a], pts[j]) > 0)) continue; T.push([a, b, e]); I.splice(k, 1); go = 1; break; } } if (I.length === 3) T.push(I); }
    const f = (z, nz, col) => { const b = this.p.length / 3; for (const q of pts) this.v(q[0], q[1], z, 0, 0, nz, col); for (const t of T) nz > 0 === up ? this.i.push(b + t[0], b + t[1], b + t[2]) : this.i.push(b + t[0], b + t[2], b + t[1]); };
    f(d / 2, 1, c); f(-d / 2, -1, c);
    for (let k = 0; k < pts.length; k++) { const a = pts[k], q = pts[(k + 1) % pts.length], nx = q[1] - a[1], ny = a[0] - q[0], l = Math.hypot(nx, ny) || 1, b = this.p.length / 3, e = edge || c; this.v(a[0], a[1], d / 2, nx / l, ny / l, 0, e); this.v(q[0], q[1], d / 2, nx / l, ny / l, 0, e); this.v(q[0], q[1], -d / 2, nx / l, ny / l, 0, e); this.v(a[0], a[1], -d / 2, nx / l, ny / l, 0, e); up ? this.i.push(b, b + 2, b + 1, b, b + 3, b + 2) : this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    return this;
  }
  // 沿路徑的管子，pts=[[x,y,z,r],...]
  tube(pts, c, s = 8) {
    const P = [], N = pts.length; let up = [0, 0, 1];
    for (let k = 0; k < N; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(N - 1, k + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let l = Math.hypot(...t); t = t.map(v => v / l);
      if (Math.abs(t[2]) > .9 && k === 0) up = [0, 1, 0];
      let u = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; l = Math.hypot(...u) || 1; u = u.map(v => v / l);
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; up = w; P.push([u, w]);
    }
    return this.grid(s, N - 1, (uu, vv) => { const k = Math.round(vv * (N - 1)), q = pts[k], a = -uu * 6.28318, ca = Math.cos(a), sa = Math.sin(a), [u, w] = P[k]; const n = [u[0] * ca + w[0] * sa, u[1] * ca + w[1] * sa, u[2] * ca + w[2] * sa]; return [q[0] + n[0] * q[3], q[1] + n[1] * q[3], q[2] + n[2] * q[3], ...n]; }, typeof c === 'function' ? c : c);
  }
  torus(R, r, c, s = 16, t = 8) { return this.grid(s, t, (u, v) => { const a = u * 6.28318, b = -v * 6.28318, cb = Math.cos(b), sb = Math.sin(b); return [Math.sin(a) * (R + r * cb), r * sb, Math.cos(a) * (R + r * cb), Math.sin(a) * cb, sb, Math.cos(a) * cb]; }, c); }
}

/* ---------- 著色器 ---------- */
const VS_MESH = `
attribute vec3 aP,aN,aC; attribute vec4 i0,i1,i2,iT;
uniform mat4 uVP,uLP; varying vec3 vN,vC,vW; varying vec4 vS; varying float vG;
void main(){ vec4 p=vec4(aP,1.); vec3 w=vec3(dot(i0,p),dot(i1,p),dot(i2,p));
 vec3 c0=vec3(i0.x,i1.x,i2.x),c1=vec3(i0.y,i1.y,i2.y),c2=vec3(i0.z,i1.z,i2.z);
 vN=c0*aN.x/max(dot(c0,c0),1e-8)+c1*aN.y/max(dot(c1,c1),1e-8)+c2*aN.z/max(dot(c2,c2),1e-8);
 vC=aC*iT.rgb; vG=iT.a; vW=w; vS=uLP*vec4(w,1.); gl_Position=uVP*vec4(w,1.); }`;
const FS_MESH = `precision highp float;
varying vec3 vN,vC,vW; varying vec4 vS; varying float vG;
uniform sampler2D uSh; uniform vec3 uL,uSun,uAmb,uSky,uFog,uEye; uniform vec4 uFogP,uMat; uniform vec2 uRes; uniform vec4 uPL[5]; uniform vec3 uPC[5]; uniform float uTx,uFx;
float dec(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float sh(vec2 o,float z){return step(z,dec(texture2D(uSh,vS.xy*.5+.5+o*uTx)));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 grade(vec3 c){
 float l=dot(c,vec3(.299,.587,.114));
 c=mix(vec3(l),c,1.34);
 c*=.855;
 c+=mix(vec3(-.034,-.028,-.008),vec3(.006,.004,-.006),clamp(l*1.5-.15,0.,1.));
 c=clamp(c,0.,1.2);
 c=mix(c,c*c*(3.-2.*c),.15);
 vec2 uv=gl_FragCoord.xy/max(uRes,vec2(1.))-vec2(.5);
 return clamp(c*(1.-dot(uv,uv)*.26),0.,1.);
}
void main(){ if(vG<0.){ vec2 q=mod(floor(gl_FragCoord.xy),2.); float b=(q.x<.5?(q.y<.5?.2:.8):(q.y<.5?1.:.45)); if(b<-vG) discard; } // 擋住主角的樹畫成網點半透明
 vec3 n=normalize(vN); vec3 V=normalize(uEye-vW);
 vec3 baseC=vC;
 if(uFx>.5&&uMat.z>.5&&n.y>.55){
  float isSnow=smoothstep(.68,.84,baseC.b);
  vec2 wp=vW.xz;
  float n1=h2(floor(wp*1.5));
  baseC+=isSnow*mix(vec3(-.018,-.009,.028),vec3(.022,.019,.014),n1)*.75;
  float spk=h2(floor(wp*16.0));
  baseC+=vec3(.95,.98,1.)*(max(0.,spk-.985)*6.0*isSnow);
 }
 float ndl=dot(n,uL); float z=vS.z*.5+.5-.0016-.0022*(1.-clamp(ndl,0.,1.)); float s=1.;
 vec2 sp=abs(vS.xy); if(max(sp.x,sp.y)<.98){
  s=(sh(vec2(-1.15,-.48),z)+sh(vec2(.48,-1.15),z)+sh(vec2(1.15,.48),z)+sh(vec2(-.48,1.15),z)+sh(vec2(0.),z))*.2;
 }
 float lit=smoothstep(-.12,.62,ndl);
 vec3 shCol=mix(vec3(.64,.66,.84),vec3(1.),s);
 float litS=min(lit,mix(.06,1.,s));
 vec3 amb=mix(uAmb,uSky,n.y*.5+.5)*shCol;
 vec3 c=baseC*(amb+uSun*litS);
 if(uMat.x>.01){
  vec3 H=normalize(uL+V);
  float nh=max(0.,dot(n,H)); float s2=nh*nh; s2*=s2; s2*=s2; s2*=s2; s2*=s2;
  c+=vec3(1.,.96,.92)*(s2*nh*nh*uMat.x*(.35+.65*litS));
 }
 for(int i=0;i<5;i++){ vec3 d=uPL[i].xyz-vW; float r=uPL[i].w; float a=max(0.,1.-dot(d,d)/(r*r)); c+=baseC*uPC[i]*a*a*(.45+.55*max(0.,dot(n,normalize(d)))); }
 float rm=1.-max(0.,dot(n,V));
 vec3 rimC=mix(uSky,vec3(.86,.95,1.),.45);
 c+=rimC*(rm*rm*rm*.38*uMat.w*(.45+.55*litS));
 c=mix(c,baseC*1.12,clamp(vG,0.,1.)); if(vG>1.) c=mix(c,vec3(1.),min(1.,vG-1.));
 float f=clamp((uFogP.x-vW.z)*uFogP.y,0.,1.); f=max(f,clamp((abs(vW.x)-uFogP.z)*uFogP.w,0.,1.)); c=mix(c,uFog,f*f*(3.-2.*f)*(uFx>.5?.58:1.));
 gl_FragColor=vec4(uFx>.5?grade(c):c,1.); }`;
const FS_SHADOW = `precision highp float; void main(){ float z=gl_FragCoord.z; vec4 e=fract(z*vec4(1.,255.,65025.,16581375.)); e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.); gl_FragColor=e; }`;
const VS_SHADOW = `attribute vec3 aP; attribute vec4 i0,i1,i2; uniform mat4 uLP; void main(){ vec4 p=vec4(aP,1.); gl_Position=uLP*vec4(dot(i0,p),dot(i1,p),dot(i2,p),1.); }`;

/* 貼花與粒子：iA=xyz,rot  iB=w,h,kind,param  iC=rgba  iD=uv 或 (additive,..) */
const VS_DEC = `attribute vec2 aQ; attribute vec4 iA,iB,iC,iD; uniform mat4 uVP; uniform vec3 uR,uU;
varying vec2 vQ,vUV; varying vec4 vCol,vD; varying float vK,vP;
void main(){ float c=cos(iA.w),s=sin(iA.w); vec2 q=aQ*iB.xy*.5; q=vec2(q.x*c-q.y*s,q.x*s+q.y*c); vec3 w;
 if(iB.z<9.5) w=iA.xyz+vec3(q.x,0.,-q.y); else w=iA.xyz+uR*q.x+uU*q.y;
 vQ=aQ; vUV=mix(iD.xy,iD.zw,vec2(aQ.x*.5+.5,.5-aQ.y*.5)); vCol=iC; vD=iD; vK=iB.z; vP=iB.w; gl_Position=uVP*vec4(w,1.); if(iB.z<9.5) gl_Position.z-=.1/gl_Position.w; /* 地上的光圈往鏡頭拉近一點點，不跟木板、地斑搶同一層 */ }`;
const FS_DEC = `precision highp float; varying vec2 vQ,vUV; varying vec4 vCol,vD; varying float vK,vP; uniform sampler2D uTex;
float rb(vec2 p,float r){ vec2 q=abs(p)-(1.-r); return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){ float r=length(vQ),a=0.,add=vD.x; vec3 c=vCol.rgb;
 if(vK<.5||(vK>9.5&&vK<10.5)){ a=pow(max(0.,1.-r),1.6); }                    // 柔光圓
 else if(vK<1.5){ float e=1.-smoothstep(.94,1.,r); float inner=smoothstep(.35,.95,r); float fill=1.-smoothstep(vP-.03,vP,r); a=e*(.18+.62*inner+.42*fill); } // 危險圈
 else if(vK<2.5){ float d=rb(vQ,.34); float bd=smoothstep(-.11,-.08,d)*(1.-smoothstep(-.03,0.,d)); float in_=1.-smoothstep(-.03,0.,d); float up=step(vQ.y*.5+.5,vP); c=mix(vCol.rgb,vec3(1.,.72,.24),up*in_*.9); a=in_*mix(.78,.95,up); c=mix(c,vec3(1.),bd); a=max(a,bd); }
 else if(vK<3.5||(vK>10.5&&vK<11.5)){ vec4 t=texture2D(uTex,vUV); gl_FragColor=t*vCol.a*vec4(vCol.rgb,1.); return; }
 else if(vK<4.5){ float w=vP; a=smoothstep(1.-w*1.6,1.-w,r)*(1.-smoothstep(.96,1.,r)); }  // 細環
 else if(vK<5.5){ a=1.-smoothstep(.78,1.,r); }                                  // 影子圓
 else if(vK>11.5&&vK<12.5){ a=1.-smoothstep(.86,1.,r); }                        // 硬圓點
 else if(vK>12.5&&vK<13.5){ a=max(0.,1.-abs(vQ.x))*max(0.,1.-abs(vQ.y)*abs(vQ.y)); a*=a; } // 火花
 else if(vK>13.5){ float an=atan(vQ.y,vQ.x); float st=.55+.45*cos(an*5.); a=1.-smoothstep(st*.75,st*.95,r); }
 a*=vCol.a; if(a<.004) discard; gl_FragColor=vec4(c*a,a*(1.-add)); }`;

/* 一個模型。欄位一次排齊，七百個模型長得一樣，一格讀幾萬次才快；有的欄位是 perf.js 在用 */
class Mesh {
  constructor() { this.vb = this.eb = this.a = null; this.fa = this.bx = this.mat = undefined; this.ct = this.it = this.n = this.off = this.r = this.cx = this.cy = this.cz = 0; this.cast = this.ground = false; this.abs = this.hk = this.sm = this.gw = this.nf = this.bob = 0;
    this.g0 = this.qv = this.qx = this.shMesh = this.run = this.on = this.fr = this.wlk = this.bq = this.rg = this.rq = this.rb = this.Mv = this.Sv = this.arL = this.arN = this.qb = this.qi = undefined; this.q0 = this.q1 = this.q2 = this.q3 = this.q4 = this.q5 = this.kv = this.k1 = this.k2 = this.rs = this.rf = this.ri = this.ron = this.li = this.so = this.sn = this.fo = this.fn = this.wj = undefined; this.sc = undefined; this.Mu = this.Mc = this.Mo = this.Mw = this.Mh = this.Mg = this.Su = this.Sc = this.So = this.Sw = this.Sh = this.Sg = undefined; }
}
class Gfx {
  constructor(gl) {
    this.LP = this.Ln = this.R = this.U = this.VP = this._bfboA = this._bfboB = this._bh = this._bw = this._crown = this._sfbo = this._ty = this.bag = this.bloomOn = this.bqs = this.brk = this.cap = this.cur = this.cv = this.cx = this.cy = this.db = this.decA = this.decN = this.decs = this.env = this.eta = this.eye = this.far = this.fishk = this.fr = this.fridge = this.fxOn = this.gl = this.goalT = this.honeA = this.hook = this.hp = this.ib = this.ice = this.inst = this.kb = this.kx = this.l = this.meshes = this.mir = this.pBBlur = this.pBComp = this.pBExt = this.pD = this.pI = this.pM = this.pR = this.pS = this.pages = this.pc = this.pg = this.pl = this.pudding = this.qb = this.rigs = this.sLP = this.sM = this.sS = this.sea = this.sf = this.shT = this.sim = this.soft = this.sp = this.sr = this.ss = this.stats = this.t0 = this.vs = this.vw = this.vx = this.vy = this.wb = undefined; /* 欄位先排好，理由寫在 sim.js */
    this.gl = gl; this.inst = gl.getExtension('ANGLE_instanced_arrays'); if (!this.inst) throw new Error('no instancing');
    gl.getExtension('OES_element_index_uint');
    this.meshes = []; this.decs = []; this.decN = 0; this.decA = new Float32Array(16 * 2048);
    this.pM = this.prog(VS_MESH, FS_MESH, ['aP', 'aN', 'aC', 'i0', 'i1', 'i2', 'iT']);
    this.pS = this.prog(VS_SHADOW, FS_SHADOW, ['aP', 'i0', 'i1', 'i2']);
    this.pD = this.prog(VS_DEC, FS_DEC, ['aQ', 'iA', 'iB', 'iC', 'iD']);
    this.ib = gl.createBuffer(); this.db = gl.createBuffer(); this.qb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.all = new Float32Array(16 * 4096); this.setShadow(2048);
    this.VP = new Float32Array(16); this.LP = new Float32Array(16); this.eye = [0, 0, 0]; this.R = [1, 0, 0]; this.U = [0, 1, 0];
    this.env = { L: [-.45, .82, .36], sun: [.6, .55, .45], amb: [.4, .42, .6], sky: [.6, .62, .75], fog: [.8, .85, 1], fogP: [-24, .07, 15, .12] };
    this.pl = new Float32Array(20); this.pc = new Float32Array(15); this.stats = { calls: 0, inst: 0 };
    this.hook = null; this.fxOn = true; this.bloomOn = false;
    /* 要暫時改畫法（巨獸皇冠、打擊震動、武器縮放……）就串在 hook 上，不再每幀換掉、刪掉 draw：draw 一直留在原型上，營地起伏、會動的造型這些包在原型上的也照樣接得到 */
    Object.defineProperty(this, 'draw', { value: Gfx.pass, writable: true, configurable: true });
  }
  static pass(m, x, r, g, b, glow) { const h = this.hook; return h && (m.hk || !h.sel) ? h.fn(h, this, m, x, r, g, b, glow) : Gfx.prototype.draw.call(this, m, x, r, g, b, glow); }
  /* 接一個 hook，回傳原本的那個；畫完把 G.hook 設回原本的那個，巢狀幾層都不會互相蓋掉 */
  static hook(g, fn, a, b, c, d, e) { const h = { fn, prev: g.hook, a, b, c, d, e, sel: false }; g.hook = h; return h.prev; }
  /* 只改某幾個模型的 hook：把那幾個模型記起來，其他的（一格一千多個）直接畫，不用一層一層問「是不是你」 */
  static only(g, L) { const h = g.hook; h.sel = !h.prev || h.prev.sel; for (const m of L) if (m) m.hk = 1; }
  static next(h, g, m, x, r, gg, b, gl) { const p = h.prev; return p && (m.hk || !p.sel) ? p.fn(p, g, m, x, r, gg, b, gl) : Gfx.prototype.draw.call(g, m, x, r, gg, b, gl); }
  prog(v, f, at) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    at.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm.replace('[0]', '')] = gl.getUniformLocation(p, nm); }
    return { p, u, n: at.length };
  }
  setShadow(s) {
    const gl = this.gl; if (this.sf) { gl.deleteTexture(this.st); gl.deleteRenderbuffer(this.sr); gl.deleteFramebuffer(this.sf); }
    this.ss = s; this.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, s, s, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sr = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.sr); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, s, s);
    this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.st, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.sr); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  mesh(g, opt = {}) {
    const gl = this.gl, n = g.p.length / 3, a = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { a[i * 9 + k] = g.p[i * 3 + k]; a[i * 9 + 3 + k] = g.n[i * 3 + k]; a[i * 9 + 6 + k] = g.c[i * 3 + k]; }
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    const big = n > 65535, eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(g.i) : new Uint16Array(g.i), gl.STATIC_DRAW);
    const m = Object.assign(new Mesh(), { vb, eb, ct: g.i.length, it: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, a: new Float32Array(16 * 8), n: 0, off: 0, cast: opt.cast !== false, ground: !!opt.ground, r: 0, cx: 0, cy: 0, cz: 0 });
    { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = g.p[i * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } m.cx = (lo[0] + hi[0]) / 2; m.cy = (lo[1] + hi[1]) / 2; m.cz = (lo[2] + hi[2]) / 2; m.r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2; }
    if (m.r < .5) m.cast = false; /* 帽子、肉片這麼小的影子看不出來，手機少畫一輪 */ this.meshes.push(m); return m;
  }
  /* 不在畫面裡（連影子也照不進來）的東西就不送去畫 */
  draw(m, x, r = 1, g = 1, b = 1, glow = 0) {
    /* 平靜模式（launch.js）：刀光和火花變淡變小 */ const so = this.soft; if (so) { if (so.has(m)) { r = r * .3 + .518; g = g * .3 + .532; b = b * .3 + .63; glow *= .15; } else if (glow > .3) glow = .3; }
    const q = x.m, V = this.VP, LH = Gfx.land; let yy = q[7];
    if (LH !== null && !m.abs) { const h = LH.g; if (h && !h.flat) { /* 墊到地面的高度；加 1000 表示已經是真正的高度 */ const cv = this.cv; if (cv && m === cv.m) { const c = cv.c[Math.abs(Math.round(q[3] * 3.1) * 7 + Math.round(q[11] * 2.3) * 13) % cv.c.length], k = r / cv.b[0]; r = c[0] * k; g = c[1] * k; b = c[2] * k; } yy = Math.fround(yy > 500 ? yy - 1000 : yy + LH.y(q[3], q[11])); } }
    const X = q[0] * m.cx + q[1] * m.cy + q[2] * m.cz + q[3], Y = q[4] * m.cx + q[5] * m.cy + q[6] * m.cz + yy, Z = q[8] * m.cx + q[9] * m.cy + q[10] * m.cz + q[11];
    const sc = Math.sqrt(Math.max(q[0] * q[0] + q[4] * q[4] + q[8] * q[8], q[1] * q[1] + q[5] * q[5] + q[9] * q[9], q[2] * q[2] + q[6] * q[6] + q[10] * q[10])), R = m.r * sc * 2.1 + 1.6, w = V[3] * X + V[7] * Y + V[11] * Z + V[15] + R;
    if (w < 0 || Math.abs(V[0] * X + V[4] * Y + V[8] * Z + V[12]) > w + R * this.cx || Math.abs(V[1] * X + V[5] * Y + V[9] * Z + V[13]) > w + R * this.cy) return;
    if (m.n * 16 >= m.a.length) { const o = m.a; m.a = new Float32Array(o.length * 2); m.a.set(o); }
    const k = m.n++, o = k * 16, a = m.a, s = x.m; if (this.cap) this.cap.push(m, k); for (let i = 0; i < 12; i++) a[o + i] = s[i]; a[o + 7] = yy; a[o + 12] = r; a[o + 13] = g; a[o + 14] = b; a[o + 15] = glow;
  }
  dec(x, y, z, w, h, kind, par, r, g, b, a, rot = 0, d0 = 0, d1 = 0, d2 = 0, d3 = 0) {
    if (kind === 14 && this.soft) { const s = Math.min(1, 1.6 / Math.max(.01, w)); w *= s; h *= s; r = r * .3 + .518; g = g * .3 + .532; b = b * .3 + .63; a *= .35; d0 = 0; } const LH = Gfx.land; this.dec0(x, LH !== null ? y + LH.y(x, z) : y, z, w, h, kind, par, r, g, b, a, rot, d0, d1, d2, d3);
  }
  dec0(x, y, z, w, h, kind, par, r, g, b, a, rot = 0, d0 = 0, d1 = 0, d2 = 0, d3 = 0) {
    if (this.decN * 16 >= this.decA.length) { const o = this.decA; this.decA = new Float32Array(o.length * 2); this.decA.set(o); }
    const o = this.decN++ * 16, A = this.decA; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = rot; A[o + 4] = w; A[o + 5] = h; A[o + 6] = kind; A[o + 7] = par; A[o + 8] = r; A[o + 9] = g; A[o + 10] = b; A[o + 11] = a; A[o + 12] = d0; A[o + 13] = d1; A[o + 14] = d2; A[o + 15] = d3;
  }
  /* 一把粒子直接寫進貼圖清單，不用一顆一顆把十三個數字傳進去 */
  sprites(L) {
    const n = L.length, LH = Gfx.land, so = this.soft; if (this.dec !== Gfx.prototype.dec) { /* 有人（打王的場地）暫時接手了貼圖：一顆一顆交給它 */ for (const q of L) { const k = q.t / q.life; this.dec(q.x, q.y, q.z, q.s, q.s, q.k, 0, q.c[0], q.c[1], q.c[2], q.a * (k > .5 ? (1 - k) * 2 : 1), q.rot, q.add); } return; } while ((this.decN + n) * 16 > this.decA.length) { const o = this.decA; this.decA = new Float32Array(o.length * 2); this.decA.set(o); } const A = this.decA;
    for (let i = 0; i < n; i++) { const q = L[i], k = q.t / q.life, c = q.c; if (so && q.k === 14) { this.dec(q.x, q.y, q.z, q.s, q.s, q.k, 0, c[0], c[1], c[2], q.a * (k > .5 ? (1 - k) * 2 : 1), q.rot, q.add); continue; } const o = this.decN++ * 16, x = q.x, z = q.z; A[o] = x; A[o + 1] = LH !== null ? q.y + LH.y(x, z) : q.y; A[o + 2] = z; A[o + 3] = q.rot === undefined ? 0 : q.rot; A[o + 4] = A[o + 5] = q.s; A[o + 6] = q.k; A[o + 7] = 0; A[o + 8] = c[0]; A[o + 9] = c[1]; A[o + 10] = c[2]; A[o + 11] = q.a * (k > .5 ? (1 - k) * 2 : 1); A[o + 12] = q.add === undefined ? 0 : q.add; A[o + 13] = A[o + 14] = A[o + 15] = 0; }
  }
  camera(tx, ty, tz, dist, pitch, fov, asp, roll = 0) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch), e = this.eye; e[0] = tx; e[1] = ty + sp * dist; e[2] = tz + cp * dist;
    this.U = [0, cp, -sp]; this.R = [1, 0, 0]; const F = [0, sp, cp]; /* 畫到多遠：看得到的地面最遠那條線再多一點，拉遠時上半部才不會變成一片色。近的那邊跟著往外推，遠近的精細度不變，面才不會閃 */ const up = Math.max(.2, pitch - fov / 2), fa = Math.max(120, Math.min(420, sp * dist / Math.sin(up) * Math.cos(fov / 2) * 1.12)), n = fa / 120; const f = 1 / Math.tan(fov / 2), V = this.VP;
    const c = Math.cos(roll), s = Math.sin(roll), R = this.R.map((v, i) => v * c + this.U[i] * s), U = this.U.map((v, i) => v * c - this.R[i] * s);
    const row = [[...R.map(v => v * f / asp), 0], [...U.map(v => v * f), 0], null, null]; const dt = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]); row[0][3] = dt(row[0]); row[1][3] = dt(row[1]);
    const A = (fa + n) / (n - fa), B = 2 * fa * n / (n - fa); row[2] = [F[0] * A, F[1] * A, F[2] * A, dt(F) * A + B]; row[3] = [-F[0], -F[1], -F[2], -dt(F)];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) V[k * 4 + r] = row[r][k]; this.cx = Math.hypot(V[0], V[4], V[8]); this.cy = Math.hypot(V[1], V[5], V[9]);
  }
  project(x, y, z) { const V = this.VP, w = V[3] * x + V[7] * y + V[11] * z + V[15]; return [(V[0] * x + V[4] * y + V[8] * z + V[12]) / w, (V[1] * x + V[5] * y + V[9] * z + V[13]) / w, w]; }
  light(tx, tz, hw, hh) {
    let L = this.env.L; const l = Math.hypot(...L); L = this.Ln = L.map(v => v / l); let r = [L[2], 0, -L[0]]; const rl = Math.hypot(...r); r = r.map(v => v / rl); const u = [L[1] * r[2] - L[2] * r[1], L[2] * r[0] - L[0] * r[2], L[0] * r[1] - L[1] * r[0]];
    const snap = (a, h) => { const c = a[0] * tx + a[2] * tz, t = 2 * h / this.ss; return Math.round(c / t) * t; }; const cx = snap(r, hw), cy = snap(u, hh), cz = L[0] * tx + L[2] * tz, D = 34, P = this.LP;
    const rows = [[r[0] / hw, r[1] / hw, r[2] / hw, -cx / hw], [u[0] / hh, u[1] / hh, u[2] / hh, -cy / hh], [-L[0] / D, -L[1] / D, -L[2] / D, cz / D], [0, 0, 0, 1]];
    for (let a = 0; a < 4; a++) for (let k = 0; k < 4; k++) P[k * 4 + a] = rows[a][k];
  }
  texture(src, tex) {
    const gl = this.gl; if (!tex) { tex = gl.createTexture(); tex.fresh = true; } gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (src.getContextData) { const d = src.getContextData(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, src.width, src.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); }
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return tex;
  }
  attrs(k) { const gl = this.gl; for (let i = 0; i < 8; i++) if (i < k) gl.enableVertexAttribArray(i); else { gl.disableVertexAttribArray(i); } }
  flush(w, h, tex) {
    const gl = this.gl, ext = this.inst; let tot = 0; for (const m of this.meshes) { m.off = tot; tot += m.n; }
    if (tot * 16 > this.all.length) this.all = new Float32Array(tot * 32);
    for (const m of this.meshes) if (m.n) this.all.set(m.a.subarray(0, m.n * 16), m.off * 16);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, this.all.subarray(0, tot * 16), gl.DYNAMIC_DRAW);
    this.stats.calls = 0; this.stats.inst = tot;
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    const pass = (sh) => {
      this.attrs(sh ? 4 : 7);
      for (const m of this.meshes) {
        if (!m.n || (sh && !m.cast)) continue; this.stats.calls++;
        const gm = sh && m.shMesh || m; /* shadow proxy */
        gl.bindBuffer(gl.ARRAY_BUFFER, gm.vb); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); ext.vertexAttribDivisorANGLE(0, 0);
        if (!sh) { gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); ext.vertexAttribDivisorANGLE(1, 0); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24); ext.vertexAttribDivisorANGLE(2, 0); }
        gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); const b = sh ? 1 : 3, k = sh ? 3 : 4; for (let i = 0; i < k; i++) { gl.vertexAttribPointer(b + i, 4, gl.FLOAT, false, 64, m.off * 64 + i * 16); ext.vertexAttribDivisorANGLE(b + i, 1); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gm.eb); ext.drawElementsInstancedANGLE(gl.TRIANGLES, gm.ct, gm.it, 0, m.n);
      }
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.ss, this.ss); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pS.p); gl.uniformMatrix4fv(this.pS.u.uLP, false, this.LP); pass(true);
    const e = this.env; gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomBegin(w, h)); gl.viewport(0, 0, w, h); gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = this.pM.u; gl.useProgram(this.pM.p); gl.uniformMatrix4fv(u.uVP, false, this.VP); gl.uniformMatrix4fv(u.uLP, false, this.LP); gl.uniform3fv(u.uL, this.Ln); gl.uniform3fv(u.uSun, e.sun); gl.uniform3fv(u.uAmb, e.amb); gl.uniform3fv(u.uSky, e.sky); gl.uniform3fv(u.uFog, e.fog); gl.uniform4fv(u.uFogP, e.fogP); gl.uniform3fv(u.uEye, this.eye); gl.uniform4fv(u.uPL, this.pl); gl.uniform3fv(u.uPC, this.pc); gl.uniform1f(u.uTx, 2.0 / this.ss); if (u.uRes) gl.uniform2f(u.uRes, w, h); if (u.uFx) gl.uniform1f(u.uFx, this.fxOn ? 1.0 : 0.0);

    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.uniform1i(u.uSh, 0); pass(false);
    if (this.decN) {
      const d = this.pD; gl.useProgram(d.p); this.attrs(5); gl.uniformMatrix4fv(d.u.uVP, false, this.VP); gl.uniform3fv(d.u.uR, this.R); gl.uniform3fv(d.u.uU, this.U); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(d.u.uTex, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); ext.vertexAttribDivisorANGLE(0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.bufferData(gl.ARRAY_BUFFER, this.decA.subarray(0, this.decN * 16), gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16); ext.vertexAttribDivisorANGLE(1 + i, 1); }
      ext.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, this.decN); this.stats.calls++;
    }
    this.bloomEnd(w, h);
    for (const m of this.meshes) m.n = 0; this.decN = 0;
  }
  /* PR B: Quarter-resolution separable Gaussian Bloom FBO (bypassed completely when bloomOn is false) */
  bloomInit(w, h) {
    const gl = this.gl;
    if (!this.pBExt) {
      const vs = 'attribute vec2 aQ; varying vec2 vUV; void main(){ vUV=aQ*.5+.5; gl_Position=vec4(aQ,0.,1.); }';
      const fsExt = 'precision mediump float; varying vec2 vUV; uniform sampler2D uS; void main(){ vec3 c=texture2D(uS,vUV).rgb; float l=dot(c,vec3(.299,.587,.114)); float b=max(0.,l-.88)*1.6; gl_FragColor=vec4(c*b,1.); }';
      const fsBlur = 'precision mediump float; varying vec2 vUV; uniform sampler2D uS; uniform vec2 uD; void main(){ vec3 c=texture2D(uS,vUV).rgb*.26; c+=(texture2D(uS,vUV+uD).rgb+texture2D(uS,vUV-uD).rgb)*.22; c+=(texture2D(uS,vUV+uD*2.).rgb+texture2D(uS,vUV-uD*2.).rgb)*.15; gl_FragColor=vec4(c,1.); }';
      const fsComp = 'precision mediump float; varying vec2 vUV; uniform sampler2D uS,uB; uniform vec2 uInv; float lum(vec3 c){return dot(c,vec3(.299,.587,.114));} void main(){ vec3 cM=texture2D(uS,vUV).rgb; vec3 cNW=texture2D(uS,vUV+vec2(-uInv.x,-uInv.y)).rgb, cNE=texture2D(uS,vUV+vec2(uInv.x,-uInv.y)).rgb, cSW=texture2D(uS,vUV+vec2(-uInv.x,uInv.y)).rgb, cSE=texture2D(uS,vUV+vec2(uInv.x,uInv.y)).rgb; float lM=lum(cM),lNW=lum(cNW),lNE=lum(cNE),lSW=lum(cSW),lSE=lum(cSE); float lMin=min(lM,min(min(lNW,lNE),min(lSW,lSE))), lMax=max(lM,max(max(lNW,lNE),max(lSW,lSE))); vec2 dir=vec2(-((lNW+lNE)-(lSW+lSE)),((lNW+lSW)-(lNE+lSE))); float dR=max((lNW+lNE+lSW+lSE)*.03125,.0078125); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+dR),vec2(-4.),vec2(4.))*uInv; vec3 rA=.5*(texture2D(uS,vUV+dir*(1./3.-.5)).rgb+texture2D(uS,vUV+dir*(2./3.-.5)).rgb); float lA=lum(rA); vec3 s=(lA<lMin||lA>lMax)?cM:rA; vec3 b=texture2D(uB,vUV).rgb; gl_FragColor=vec4(min(vec3(1.),s+b*.22),1.); }';
      this.pBExt = this.prog(vs, fsExt, ['aQ']);
      this.pBBlur = this.prog(vs, fsBlur, ['aQ']);
      this.pBComp = this.prog(vs, fsComp, ['aQ']);
    }
    const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2);
    if (this._bw === w && this._bh === h && this._sfbo) return;
    const mk = (W, H, depth) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      let r = null;
      if (depth) {
        /* 深度用 24 位（要跟模板一起要），貼在一起的兩層才不會搶；裝置不給就換回 16 位 */
        const z = (fmt, at) => { gl.renderbufferStorage(gl.RENDERBUFFER, fmt, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); };
        r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); z(gl.DEPTH_STENCIL, gl.DEPTH_STENCIL_ATTACHMENT);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, null); z(gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT); }
      }
      return { f, t, r, w: W, h: H };
    };
    for (const q of [this._sfbo, this._bfboA, this._bfboB]) if (q) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); if (q.r) gl.deleteRenderbuffer(q.r); }
    this._sfbo = mk(w, h, true); this._bfboA = mk(bw, bh, false); this._bfboB = mk(bw, bh, false);
    this._bw = w; this._bh = h;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bloomBegin(w, h) {
    if (!this.bloomOn) return null;
    this.bloomInit(w, h);
    return this._sfbo ? this._sfbo.f : null;
  }
  bloomEnd(w, h) {
    if (!this.bloomOn || !this._sfbo) return;
    const gl = this.gl, ext = this.inst, A = this._bfboA, B = this._bfboB;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    this.attrs(1); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); ext.vertexAttribDivisorANGLE(0, 0);
    // 1. Bright extract -> A (quarter-res)
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, A.w, A.h);
    gl.useProgram(this.pBExt.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._sfbo.t); gl.uniform1i(this.pBExt.u.uS, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 2. Horizontal blur A -> B
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, B.w, B.h);
    gl.useProgram(this.pBBlur.p); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(this.pBBlur.u.uS, 0); gl.uniform2f(this.pBBlur.u.uD, 1.4 / A.w, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 3. Vertical blur B -> A
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, A.w, A.h);
    gl.bindTexture(gl.TEXTURE_2D, B.t); gl.uniform2f(this.pBBlur.u.uD, 0, 1.4 / B.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 4. Composite scene + bloom -> screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.useProgram(this.pBComp.p); if (this.pBComp.u.uInv) gl.uniform2f(this.pBComp.u.uInv, 1 / w, 1 / h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._sfbo.t); gl.uniform1i(this.pBComp.u.uS, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(this.pBComp.u.uB, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
  }

}
Gfx.land = null; /* 地形（Lay）：camps.js 接上以後，畫什麼都會墊到地面的高度 */
