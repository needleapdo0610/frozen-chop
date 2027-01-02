/* 砍到天荒地凍 — 七種屬性：火、冰、毒、雷、水、暗、光（auto.js 之後、dummy.js 之前載入）
   這個檔案自己把規則、畫面、介面、聲音接到現有的類別上，其他檔案不用改。介面說明在 parts/elements/INTERFACE.md。
   要調強弱只動 ELEM.K。沒有裝屬性的武器跟以前完全一樣。 */
'use strict';

const ELEM = {
  K: {
    weak: .3, resist: .15,   // 對獸王：剋到多幾成、同屬性少幾成
    beast: .5,               // 普通巨獸只算一半
    crew: .5,                // 隊員、機器、弩手、夥伴只算一半
    fire: .1,               // 打中的傷害，再燒掉這麼多，分 3 秒
    poison: .0095, stack: 12, stackT: .8, // 每一層多幾成、最多幾層、打多久疊一層
    bolt: .105, boltT: 2.2,   // 每揮滿這麼多秒放一次電，把這段時間傷害的幾成再打一次
    ice: .18, iceT: 3, iceGap: 9, slow: .4, // 凍住時多打幾成、凍幾秒、多久才能再凍一次、下一招晚幾秒
    dark: .15, darkHeal: 60,  // 血快見底時多打幾成、最快幾秒補一顆愛心
    light: .13, chip: .3,    // 隊員多打幾成、冰甲破得快幾成
    water: .105, waterT: 3.6, waterR: 3.4, waterW: .25, // 打濕這麼多秒後，下一記重擊把這段時間傷害的幾成一次潑出去；野區潑多遠、小怪吃幾成
    kMax: 1.4,               // 特效強度上限（寶箱武器）
    weakMax: .1,             // 詞條最多再加多少剋制
  },
  list: [
    { id: 'fire', c: 'f', n: '火', col: '#ff6a2b', dk: '#c23a10', rgb: [1, .42, .12], icon: 'elfire' },
    { id: 'ice', c: 'i', n: '冰', col: '#4cc3ff', dk: '#1b7fc0', rgb: [.35, .78, 1], icon: 'elice' },
    { id: 'poison', c: 'p', n: '毒', col: '#6fce3f', dk: '#3a8a1e', rgb: [.45, .85, .25], icon: 'elpoison' },
    { id: 'bolt', c: 'b', n: '雷', col: '#ffd21f', dk: '#b98500', rgb: [1, .86, .2], icon: 'elbolt' },
    { id: 'dark', c: 'd', n: '暗', col: '#9a5cf0', dk: '#5a2aa8', rgb: [.58, .3, .95], icon: 'eldark' },
    { id: 'light', c: 'l', n: '光', col: '#fff3c4', dk: '#d99a1c', rgb: [1, .95, .7], icon: 'ellight' },
    { id: 'water', c: 'w', n: '水', col: '#2f6df0', dk: '#173fa6', rgb: [.16, .42, 1], icon: 'elwater' }, // 新的只能加在最後面：寶箱和野區的存檔記的是第幾個
  ],
  beats: { fire: 'ice', ice: 'poison', poison: 'bolt', bolt: 'water', water: 'fire', light: 'dark', dark: 'light' },
  say: { fire: '火融冰', ice: '冰封毒', poison: '毒蝕雷', bolt: '雷電水', water: '水滅火', light: '光剋暗', dark: '暗剋光' },
  /* 五十種獸王的屬性，照出場順序，一個字母一隻。相鄰兩隻不會一樣；第 7 隻開始，每一隻怕的屬性都是前面已經拿到的 */
  book: 'lifdpwpdbf' + 'ifpwdpipwf' + 'lpwpifbldb' + 'dlblwbfdlb' + 'idiflfdwbi',
  /* 混種獸王的名字：一種屬性兩個開頭 */
  pre: { fire: ['赤潮', '熔心'], ice: ['蒼月', '白夜'], poison: ['翠影', '碧瘴'], bolt: ['紫雷', '驚雷'], water: ['碧濤', '滄浪'], dark: ['暗星', '深淵'], light: ['極光', '流金'] },
  /* 普通巨獸：看名字的開頭（冰霜、紫晶、翡翠、黃金、熔岩、暗夜、星辰、遠古、混沌），第一輪沒有屬性 */
  cyc: 'fibplfdlwd', tint: { water: 0x2f6fd6, ice: 0x4f6fb5, bolt: 0x8d5fb0, poison: 0x3f9a8b, light: 0xd0a23e, fire: 0xc65a6a, dark: 0x4a4f66 },
  /* 六種自動武器 */
  auto: { rok: 'fire', fro: 'ice', gat: 'poison', bal: 'bolt', hok: 'dark', las: 'light' },
  native: null, bonus: null, adds: [], _m: null, _x: 0, _mx: [],
};
{ const K = ELEM.K, P = (v, k) => Math.round(v * 100 * (k || 1)) + '%', F = { // 一句話說明，數字跟著 K 走
  fire: k => '打中的傷害再多燒 ' + P(K.fire, k) + '，走開也在燒', ice: k => '打一陣凍住 ' + K.iceT + ' 秒：下一招變慢，你多打 ' + P(K.ice, k), poison: k => '越打越毒，最多 ' + K.stack + ' 層，傷害再多 ' + P(K.poison * K.stack, k),
  bolt: k => '約每 ' + Math.round(K.boltT) + ' 秒放電連跳三下，共多打 ' + P(K.bolt, k), dark: k => '巨獸血越少越痛，最多 +' + P(K.dark, k) + '，會補愛心', light: k => '破冰甲快 ' + P(K.chip, k) + '，隊員傷害 +' + P(K.light, k),
  water: k => '每 ' + Math.round(K.waterT) + ' 秒潑出大水花，共多打 ' + P(K.water, k) + '，旁邊的也沖到' };
  for (const e of ELEM.list) { e.tell = F[e.id] || (() => ''); Object.defineProperty(e, 'fx', { get: () => e.tell(1) }); } }
ELEM.by = Object.fromEntries(ELEM.list.map(e => [e.id, e])); ELEM._c = Object.fromEntries(ELEM.list.map(e => [e.c, e.id]));
/* 轉一圈的順序（從 beats 算出來，之後再加屬性不用改）、介面上的順序、中文數字 */
ELEM.cycle = (() => { const o = []; let k = 'fire'; do { o.push(k); k = ELEM.beats[k]; } while (k && !o.includes(k)); return o; })();
ELEM.show = [...ELEM.cycle, ...ELEM.list.map(e => e.id).filter(k => !ELEM.cycle.includes(k))].map(k => ELEM.by[k]);
ELEM.N = ELEM.list.length; ELEM.cn = '零一二三四五六七八九十'[ELEM.N] || ELEM.N; ELEM.chant = ELEM.cycle.map(k => ELEM.say[k]).join('、');
Object.assign(ELEM, {
  of1: c => ELEM._c[c] || null,
  /* 寫在深色底上的字色 */
  ink: id => id === 'water' ? '#8fc2ff' : (ELEM.by[id] || { col: '#fff' }).col,
  weakTo: id => { for (const k in ELEM.beats) if (ELEM.beats[k] === id) return k; return null; },
  roll: (rnd = Math.random) => ELEM.list[Math.min(ELEM.N - 1, Math.floor(rnd() * ELEM.N))].id,
  rel: (a, b) => !a || !b ? 0 : ELEM.beats[a] === b ? 1 : a === b ? -1 : 0,
  mult(a, b, boss, who, extra = 0) { const r = ELEM.rel(a, b), K = ELEM.K; return r ? 1 + (r > 0 ? K.weak + extra : -K.resist) * (boss ? 1 : K.beast) * (who ? K.crew : 1) : 1; },
  /* 第 n 種獸王（0 起算）是什麼屬性。50 之後每七隻一輪，順序洗過，前後不重複 */
  boss(n) {
    if (n < ELEM.book.length) return ELEM.of1(ELEM.book[n]); const M = ELEM._mx; let k = n - ELEM.book.length;
    while (M.length <= k) { let sd = M.length * 9301 + 4297; const rn = () => (sd = (sd * 16807 + 11) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rn(); const L = ELEM.list.map(e => e.id); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rn() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } const pv = M.length ? M[M.length - 1] : ELEM.of1(ELEM.book[ELEM.book.length - 1]); if (L[0] === pv) L.push(L.shift()); M.push(...L); }
    return M[k];
  },
  nth: (stage, camp) => Math.floor(stage / 5) + (typeof BB !== 'undefined' ? BB.campOff(camp || 0) : 12 * (camp || 0)),
  plain: cyc => cyc < 1 ? null : ELEM.of1(ELEM.cyc[cyc % 10]),
  of: i => i.el !== undefined ? i.el : i.boss ? null : ELEM.plain(i.cyc || 0),
  /* 剛生出來的巨獸：寫上屬性；混種獸王的開頭換成對得上的名字，普通巨獸的毛色跟著屬性 */
  mark(S, i) {
    if (i.el !== undefined) return; if (!i.boss) { i.el = ELEM.plain(i.cyc); if (i.el && i.cyc >= 7) i.tint = ELEM.tint[i.el]; return; }
    const n = ELEM.nth(S.s.stage, S.s.camp); i.el = ELEM.boss(n); const q = i.bk; if (q && q.pre) { const p = (ELEM.pre[i.el] || [q.pre, q.pre])[n >> 1 & 1]; if (p && i.name.startsWith(q.pre)) i.name = p + i.name.slice(q.pre.length); q.pre = p; }
  },
  /* bosses.js 捏混種獸王時問一下：顏色轉到屬性的顏色（接法在 README，沒接也能玩，只是顏色對不上） */
  mix(q, n) { if (!q.hue) return q; const e = ELEM.boss(n), b = ELEM.hues[q.i], t = { fire: 12, ice: 194, poison: 110, bolt: 52, dark: 272, light: 44, water: 224 }[e] || 200; q.hue = (((t - b) % 360 + 360) % 360) * Math.PI / 180 || .001; q.sat = { fire: 1.3, ice: .9, poison: 1.2, bolt: 1.5, dark: 1.2, light: .55, water: 1.55 }[e] || 1.1; return q; },
  hues: [285,44,7,253,159,7,104,253,26,244,321,32,204,33,320,10,205,97,328,14,181,136,218,126,228,11,40,34,303,253,246,248,8,32,186,28,10,278,270,125,231,243,184,16,338,17,17,224,235,224],
  /* 下一隻獸王：名字和屬性，給提示用 */
  next(S) { const st = S.s.stage, to = st + (4 - st % 5 + 5) % 5, k = to + '/' + S.s.camp; if (S._en && S._en.k === k) return S._en; const n = ELEM.nth(to, S.s.camp), i = { stageN: to, size: 1, boss: true, name: beastInfo(to).name }; if (typeof BB !== 'undefined') BB.bossInfo(i, S.s.camp); const el = ELEM.boss(n), q = i.bk; if (q && q.pre && i.name.startsWith(q.pre)) i.name = ELEM.pre[el][n >> 1 & 1] + i.name.slice(q.pre.length); return S._en = { k, name: i.name, el }; },
  nat(S, w) { if (!ELEM.native) return null; const q = ELEM.native(S, w); return q && ELEM.by[q.el] ? q : null; },
  pow(S, w, el) { const q = ELEM.nat(S, w), b = ELEM.more(S, el); return clamp((q && q.el === el && q.k || 1) + (b && b.fx || 0), 1, ELEM.K.kMax); },
  /* 寶箱詞條（bonus）和其他零件（adds 裡的函式）加在一起，上限在 K */
  more(S, el) { const b = ELEM.bonus && ELEM.bonus(S, el); if (!ELEM.adds.length) return b; const o = { weak: b && b.weak || 0, fx: b && b.fx || 0 }; for (const f of ELEM.adds) { const q = f(S, el); if (q) { o.weak += q.weak || 0; o.fx += q.fx || 0; } } return o; },
  fresh: () => ({ h: 0, w: {}, g: 7 }),
  bit: id => 1 << ELEM.list.findIndex(e => e.id === id),
  /* 舊存檔：打倒過的獸王算數 */
  old(s) { const c = s.camp || 0; let h = 0; for (let k = 0; k <= Math.min(c, 3); k++) { const N = k < c ? 12 : Math.floor((s.stage || 0) / 5), a = ELEM.nth(0, k); for (let i = 0; i < Math.min(N, 60); i++) h |= ELEM.bit(ELEM.boss(a + i)); } return { h, w: {}, g: 7 }; },
  /* 我手上哪一把剋得到它：先看隨身的，再看其他的；都沒有就回傳可以裝的屬性 */
  advise(S, foe) {
    const want = ELEM.weakTo(foe); if (!want || ELEM.rel(S.elOf(), foe) > 0) return null; const own = S.weps(), mine = (S.slots ? S.slots() : (S.s.wq || []).slice(0, 3)).map(q => q && q.id || q), W = [...own].sort((a, b) => (mine.includes(b.id) ? 1 : 0) - (mine.includes(a.id) ? 1 : 0)).find(q => S.elOf(q.id) === want);
    if (W) return { want, w: W }; return S.elHas(want) ? { want } : null;
  },
  wrap(C, k, f) { const o = C.prototype[k]; if (typeof o !== 'function') { console.warn('elements.js 找不到 ' + C.name + '.' + k); return; } C.prototype[k] = function (...a) { return f.call(this, o, a); }; },
});

/* ================= 規則 ================= */
Object.assign(Sim.prototype, {
  elHas(id) { const e = this.s.el; return !!(e && e.h & ELEM.bit(id)); },
  /* 直接送一種屬性（獸王、屬性石…），已經有了就回 false */
  elGrant(id) { const e = this.s.el || (this.s.el = ELEM.fresh()); if (!ELEM.by[id] || this.elHas(id)) return false; e.h |= ELEM.bit(id); this.ev('elNew', ELEM.by[id]); return true; },
  elOf(w) { const W = w || this.wep().id, e = this.s.el, c = e && e.w[W], n = ELEM.nat(this, W); if (c === '-') return null; if (c) { const id = ELEM.of1(c); if (id && (this.elHas(id) || n && n.el === id)) return id; } return n ? n.el : null; },
  setEl(w, id) {
    const e = this.s.el || (this.s.el = ELEM.fresh()), n = ELEM.nat(this, w); if (id && !this.elHas(id) && !(n && n.el === id)) return false;
    if (n && n.el === id || !id && !n) delete e.w[w]; else e.w[w] = id ? ELEM.by[id].c : '-'; this.ev('elSet', { w, el: id }); return true;
  },
  /* 屬性額外造成的傷害。kind 20：不算主角親手，不會再觸發一次 */
  elHurt(d, el, at, big) {
    const b = this.b; if (b.st !== 'on' || !(d > 0)) return; if (typeof DMY !== 'undefined' && DMY.busy && this.D && this.D.tg === 2) d /= DMY.sweep(this, this.wep()); const f = b.flash, p = b.punch; ELEM._x++; ELEM._e = { el, big };
    try { this.hurt(d, at ? at[0] : MAP.beast[0] + (R() - .5) * 2, at ? at[1] : MAP.beast[1] + 2.4 * b.size, 20); } finally { ELEM._x--; ELEM._e = null; } if (this.b === b) { b.flash = Math.max(f, big ? .5 : .1); b.punch = Math.max(p, big ? .25 : 0); }
  },
  /* 主角親手打中一下：d 是這一下的傷害，回傳加成後的傷害 */
  elStrike(d) {
    const b = this.b, W = this.wep(), el = this.elOf(W.id), foe = ELEM.of(b.info), K = ELEM.K, boss = !!b.info.boss; this.elT = this.time; if (!el) return d; const k = ELEM.pow(this, W.id, el), bo = ELEM.more(this, el), q = b.e || (b.e = { burn: 0, bt: 0, tk: 0, n: 0, nt: 0, pp: 0, ch: 0, ca: 0, fr: 0, fc: 0, fz: 0, hl: 0, wt: 0, wv: 0 }), sw = BAL.chop * this.wcd(W); /* sw = 這一下算揮了幾秒，八把武器才會一樣公平 */
    d *= ELEM.mult(el, foe, boss, 0, clamp(bo && bo.weak || 0, 0, K.weakMax)); const r = ELEM.rel(el, foe); if (r) this.elR = r;
    if (el === 'fire') { q.burn += d * K.fire * k; q.bt = 3; }
    else if (el === 'poison') { q.nt += sw; while (q.nt >= K.stackT) { q.nt -= K.stackT; if (q.n < K.stack) { q.n++; this.ev('elStack', q.n); } } q.pp += d * K.poison * k * q.n; q.pt = 3; }
    else if (el === 'bolt') { q.ca += d; q.ch += sw; if (q.ch >= K.boltT) { q.zap = { d: q.ca * K.bolt * k, i: 0, t: .02 }; q.ch = q.ca = 0; } }
    else if (el === 'ice') { if (q.fz > 0) d *= 1 + K.ice * k; else if (q.fc <= 0 && (q.fr += sw) >= 2.4) { q.fr = 0; q.fz = K.iceT; q.fc = K.iceGap; b.cd = Math.min(b.cd + K.slow * k, 6); this.ev('elFreeze', b); } }
    else if (el === 'dark') { d *= 1 + K.dark * k * (1 - clamp(b.hp / b.max, 0, 1)); q.hl += sw; if (q.hl >= K.darkHeal && this.p.hp < this.st.php && !(typeof DMY !== 'undefined' && DMY.busy)) { q.hl = 0; this.p.hp++; this.ev('elDrain'); } }
    else if (el === 'water') { /* 打濕一陣子，下一記重擊（最多再等 1.4 秒）把存著的一次潑出去。野區每一下都是新的目標，所以記在野區那邊 */
      const W0 = b.info.wild ? this.wld || q : null, Q = W0 ? W0.ew || (W0.ew = { wt: 0, wv: 0 }) : q; Q.wv += d; Q.wt += sw; if (Q.wt >= K.waterT) { if (!Q.wet) { Q.wet = 1; this.ev('elWet', b); } if (W.kind === 'gun' ? this.p.shell === 0 : this.p.hits % W.every === 0 || Q.wt >= K.waterT + 1.4) { const v = Q.wv * K.water * k; Q.wv = Q.wt = Q.wet = 0; (this._sp || (this._sp = [])).push({ v, x: MAP.beast[0], z: MAP.beast[1], w: !!b.info.wild, b: b.info.wild ? null : b }); } }
    }
    return d;
  },
  /* 大水花：獸王吃一大下；野區潑到旁邊的每一隻，順便沖開 */
  elSplash() {
    const L = this._sp; if (!L || !L.length) return; this._sp = []; for (const s of L) {
      if (s.w) { const W = this.wld; if (!W || !W.on || !W.C || typeof WILD === 'undefined' || !WILD.hit) continue; this.ev('elSplash', { x: s.x, z: s.z, w: 1 }); const A = W.C.filter(c => c.st !== 'dead' && !(c.t < 0) && dist(c.x, c.z, s.x, s.z) < ELEM.K.waterR + c.r).sort((a, b) => dist(a.x, a.z, s.x, s.z) - dist(b.x, b.z, s.x, s.z)); for (const c of A) { ELEM._x++; ELEM._e = { el: 'water', big: 1, q: c === A[0] ? 0 : 1 }; try { WILD.hit(this, c, () => this.hurt(s.v * (ELEM.K.waterW * (c === A[0] ? 1 : .6)), c.x, c.z, 20)); } finally { ELEM._x--; ELEM._e = null; } } continue; }
      if (s.b !== this.b || s.b.st !== 'on') continue; const z = s.z + 2.4 * s.b.size; this.ev('elSplash', { x: s.x, z }); this.elHurt(s.v, 'water', [s.x, z], 1);
    }
  },
  /* 燒、毒、連鎖閃電慢慢結算 */
  elStep(dt) {
    const b = this.b, q = b.e; if (!q || b.st !== 'on') return; q.fc -= dt; q.fz -= dt; q.tk += dt;
    if (q.zap) { q.zap.t -= dt; if (q.zap.t <= 0) { const z = q.zap, L = this.fighters.filter(f => f.st !== 'gear' && dist(f.x, f.z, MAP.beast[0], MAP.beast[1]) < 9), f = L.length ? L[Math.floor(R() * L.length)] : null, a = (R() - .5) * 2, x = MAP.beast[0] + Math.sin(a) * 2 * b.size, y = MAP.beast[1] + Math.cos(a) * 2.4 * b.size; this.ev('elZap', { i: z.i, via: f && !(typeof DMY !== 'undefined' && DMY.busy) ? [f.x, f.z] : null, from: z.at || [this.p.x, this.p.z], to: [x, y] }); z.at = [x, y]; z.t = .09; if (++z.i >= 3) q.zap = null; this.elHurt(z.d / 3, 'bolt', [x, y], 1); if (this.b !== b || b.st !== 'on') return; } }
    if (q.pt > 0) q.pt -= dt; else if (q.n && (q.pd = (q.pd || 0) + dt) > 1) { q.pd = 0; q.n--; }
    if (q.tk < .5) return; q.tk = 0; if (q.bt > 0) { const v = q.bt <= .5 ? q.burn : q.burn * .5 / q.bt; q.burn -= v; q.bt -= .5; this.elHurt(v, 'fire'); if (b.st !== 'on') return; } if (q.pp > 0) { const v = q.pp * .5; q.pp -= v; this.elHurt(v, 'poison'); }
  },
});
/* 主角是不是在獸王場附近 */
ELEM.near = (p, far) => typeof Lay !== 'undefined' && Lay.inF ? Lay.inF(p) || dist(p.x, p.z, MAP.beast[0], MAP.beast[1]) < 13 + (far || 0) : p.z < MAP.gateZ + 2 + (far || 0);
ELEM.wrap(Sim, 'load', function (o, a) { ELEM.hookAuto(); const r = o.apply(this, a); const s = this.s; this._sp = null;
  if (!s.el) s.el = ELEM.old(s);
  /* 多了水屬性以前的存檔：武器和石頭都不動。已經有屬性的，直接學會水，再送 8 顆水石，並說明一次改了什麼 */
  else if (s.el.g !== 7) { const w = ELEM.bit('water'); if (!s.el.w || typeof s.el.w !== 'object') s.el.w = {}; if (s.el.h) { s.el.h |= w; s.el.ws = 8; s.el.nw = 1; } else if (s.pc && s.pc.eh) s.pc.eh |= ELEM.old(s).h & w; s.el.g = 7; } return r; });
ELEM.wrap(Sim, 'step', function (o, a) { const r = o.apply(this, a), e = this.s.el; if (this._sp && this._sp.length) this.elSplash(); if (e && e.ws && typeof WILD !== 'undefined' && WILD.of) { const w = WILD.of(this), i = ELEM.list.findIndex(q => q.id === 'water'); if (w && w.st && w.st.length > i) { w.st[i] += e.ws; delete e.ws; } } return r; });
ELEM.wrap(Sim, 'migrate', function (o, a) { const e = this.s.el, r = o.apply(this, a); if (r) this.s.el = e; return r; });
ELEM.wrap(Sim, 'spawnBeast', function (o, a) { const ev = this.ev; this._en = null; this.ev = (e, d) => { if (e === 'beastIn' || e === 'beastNow') { ELEM.mark(this, d); this.b.name = d.name; } ev(e, d); }; try { return o.apply(this, a); } finally { this.ev = ev; } });
ELEM.wrap(Sim, 'stepPlayer', function (o, a) { o.apply(this, a); this.elStep(a[0]); });
ELEM.wrap(Sim, 'chip', function (o, a) { if (this.elOf() === 'light') a[0] *= 1 + ELEM.K.chip * ELEM.pow(this, this.wep().id, 'light'); return o.apply(this, a); });
ELEM.wrap(Sim, 'hurt', function (o, a) { // a = [傷害, x, z, 誰打的, …]：0 主角、1 隊員、2 3 弩手投石夥伴、10 自動武器
  if (ELEM._x || this.b.st !== 'on') return o.apply(this, a); const k = a[3], b = this.b; if (k === 0) { this.elR = 0; a[0] = this.elStrike(a[0]); const r = this.elR, b0 = b; if (r) ELEM._r = r; try { return o.apply(this, a); } finally { ELEM._r = 0; void b0; } }
  const el = this.elOf(), foe = ELEM.of(b.info); a[0] *= ELEM.mult(k === 10 && ELEM._m ? ELEM.auto[ELEM._m] : el, foe, !!b.info.boss, 1); if (k === 1 && el === 'light' && this.time - (this.elT || -9) < 4) a[0] *= 1 + ELEM.K.light * ELEM.pow(this, this.wep().id, 'light'); return o.apply(this, a);
});
/* 炸肉桶固定炸掉一條血，不受屬性影響 */
ELEM.wrap(Sim, 'stepStations', function (o, a) { for (const q of this.shots) if (q.k === 'barrel' && !q.elm && q.t + a[0] / q.d >= 1) { q.elm = 1; q.dmg /= ELEM.mult(this.elOf(), ELEM.of(this.b.info), !!this.b.info.boss, 1); } return o.apply(this, a); });
ELEM.wrap(Sim, 'killBeast', function (o, a) { const i = this.b.info, r = o.apply(this, a); if (i.boss && i.el && !(typeof DMY !== 'undefined' && DMY.busy)) this.elGrant(i.el); return r; });
/* 自動武器比這個檔案晚載入，所以等第一次讀存檔時才接上 */
ELEM.hookAuto = () => { if (ELEM._au || typeof AUTO === 'undefined' || !AUTO.hit) return; ELEM._au = 1; const h = AUTO.hit; AUTO.hit = function (S, id, ...r) { ELEM._m = id; try { return h.call(this, S, id, ...r); } finally { ELEM._m = null; } }; };

/* ================= 圖示：每一種形狀都不一樣，不靠顏色也認得 ================= */
if (typeof ICO !== 'undefined') {
  const poly = (c, d) => { c.beginPath(); for (let i = 0; i < d.length; i += 2) i ? c.lineTo(d[i], d[i + 1]) : c.moveTo(d[0], d[1]); c.closePath(); };
  const G = {
    fire(c) { c.beginPath(); c.moveTo(52, 14); c.bezierCurveTo(56, 34, 78, 42, 77, 64); c.bezierCurveTo(76, 80, 64, 87, 50, 87); c.bezierCurveTo(35, 87, 23, 78, 24, 62); c.bezierCurveTo(25, 50, 33, 46, 35, 34); c.bezierCurveTo(41, 38, 43, 42, 43, 47); c.bezierCurveTo(50, 40, 54, 28, 52, 14); c.closePath(); },
    ice(c) { c.beginPath(); for (let i = 0; i < 6; i++) { const t = i * 1.0472 - 1.5708, u = [Math.cos(t), Math.sin(t)], n = [-u[1], u[0]], P = (r, w) => [50 + u[0] * r + n[0] * w, 50 + u[1] * r + n[1] * w]; c.moveTo(50, 50); c.lineTo(...P(41, 0)); c.moveTo(...P(38, -14)); c.lineTo(...P(24, 0)); c.lineTo(...P(38, 14)); } },
    poison(c) { c.beginPath(); c.moveTo(46, 14); c.bezierCurveTo(54, 32, 73, 44, 72, 62); c.bezierCurveTo(71, 78, 60, 86, 46, 86); c.bezierCurveTo(31, 86, 20, 77, 20, 62); c.bezierCurveTo(20, 45, 38, 32, 46, 14); c.closePath(); c.moveTo(89, 30); c.arc(79, 30, 10, 0, 7); c.closePath(); },
    bolt(c) { poly(c, [58, 10, 24, 55, 45, 55, 36, 90, 77, 41, 54, 41, 70, 10]); },
    dark(c) { c.beginPath(); c.moveTo(60, 12); c.bezierCurveTo(28, 12, 12, 34, 14, 55); c.bezierCurveTo(16, 78, 36, 90, 54, 88); c.bezierCurveTo(70, 87, 82, 77, 87, 63); c.bezierCurveTo(74, 70, 58, 68, 50, 57); c.bezierCurveTo(41, 44, 45, 24, 60, 12); c.closePath(); },
    light(c) { const q = []; for (let i = 0; i < 16; i++) { const a = i * .3927 - 1.5708, r = i % 2 ? 23 : 41; q.push(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); } poly(c, q); },
    /* 捲起來的浪 */
    water(c) { c.beginPath(); c.moveTo(8, 82); c.bezierCurveTo(12, 40, 34, 14, 62, 15); c.bezierCurveTo(82, 16, 95, 32, 92, 48); c.bezierCurveTo(88, 40, 80, 36, 72, 39); c.bezierCurveTo(60, 43, 58, 58, 68, 66); c.bezierCurveTo(75, 72, 84, 73, 93, 71); c.lineTo(93, 82); c.closePath(); },
  };
  ELEM.glyph = G;
  for (const e of ELEM.list) ICO[e.icon] = c => { // 圓底加白色圖形；光是淺底金圖形
    const lt = e.id === 'light'; c.save(); c.lineWidth = 7; c.beginPath(); c.arc(50, 50, 45, 0, 7); c.fillStyle = e.col; c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = lt ? 'rgba(255,190,40,.55)' : e.dk; c.globalAlpha = lt ? 1 : .5; c.beginPath(); c.ellipse(50, 92, 52, 34, 0, 0, 7); c.fill(); c.restore();
    c.translate(50, 50); c.scale(.74, .74); c.translate(-50, -50); (G[e.id] || (k => { k.beginPath(); k.arc(50, 50, 30, 0, 7); }))(c); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; if (e.id === 'ice') { c.lineWidth = 23; c.stroke(); c.lineWidth = 11.5; c.strokeStyle = '#fff'; c.stroke(); } else { c.lineWidth = 11; c.stroke(); c.fillStyle = lt ? '#ffb400' : '#fff'; c.fill(); }
    if (e.id === 'fire') { c.fillStyle = '#ffd25c'; c.beginPath(); c.moveTo(51, 50); c.bezierCurveTo(54, 60, 63, 63, 62, 72); c.bezierCurveTo(61, 79, 56, 81, 50, 81); c.bezierCurveTo(43, 81, 38, 77, 39, 70); c.bezierCurveTo(40, 62, 49, 60, 51, 50); c.fill(); }
    if (e.id === 'poison') { c.fillStyle = e.dk; for (const [x, y, r] of [[37, 62, 6.5], [55, 62, 6.5]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillRect(43, 72, 6, 7); }
    if (e.id === 'water') { c.strokeStyle = e.col; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(24, 70); c.bezierCurveTo(28, 48, 38, 36, 52, 31); c.stroke(); c.beginPath(); c.moveTo(42, 72); c.bezierCurveTo(41, 61, 43, 54, 47, 48); c.stroke(); }
    if (lt) { c.fillStyle = '#fff'; c.beginPath(); c.arc(50, 50, 11, 0, 7); c.fill(); } c.restore();
  };
}

/* ================= 介面 ================= */
if (typeof Hud !== 'undefined') {
  Object.assign(ELEM, {
    badge(H, c, id, x, y, r) { const e = ELEM.by[id]; if (e) H.I(c, e.icon, x, y, r * 2.1); },
    /* 「怕○」小標：正在剋就亮黃色 */
    weakTag(H, c, foe, x, y, r, on) { const w = ELEM.weakTo(foe), W = r * 2 + 25; if (!w) return 0; c.fillStyle = on ? SUN : 'rgba(255,255,255,.16)'; rr(c, x, y - r - 1, W, r * 2 + 2, r + 1); c.fill(); H.T(c, '怕', x + 7, y + .5, 13, on ? INK : '#fff', 'left', 900); ELEM.badge(H, c, w, x + W - r - 2, y, r); return W; },
    open(H, w) { H.modal = { k: 'elem', w: w || H.sim.wep().id }; H.act('open'); },
    set(H, w, id) { const S = H.sim, W = WEAPONS.find(q => q.id === w); if (S.setEl(w, id)) H.toast(id ? W.name + '裝上「' + ELEM.by[id].n + '」：剋' + ELEM.by[ELEM.beats[id]].n : W.name + '拿掉屬性了', id ? ELEM.by[id].icon : W.icon); else H.act('no'); },
    /* 一列一種，點了就裝。回傳用掉的高度 */
    picker(H, c, w, x, y, W, o = {}) {
      const S = H.sim, cur = S.elOf(w), nat = ELEM.nat(S, w), b = S.b, foe = ELEM.of(b.info), cols = o.cols || (W > 520 ? 2 : 1), rh = o.rh || 47, cw = (W - (cols - 1) * 8) / cols;
      ELEM.show.forEach((e, i) => {
        const X = x + (i % cols) * (cw + 8), Y = y + Math.floor(i / cols) * rh, has = S.elHas(e.id) || nat && nat.el === e.id, on = cur === e.id, r = ELEM.rel(e.id, foe), bh = rh - 6; c.fillStyle = on ? '#fff1c2' : has ? '#fff' : '#f1eef8'; rr(c, X, Y, cw, bh, 13); c.fill(); if (on) { c.strokeStyle = SUN; c.lineWidth = 3; c.stroke(); }
        c.globalAlpha = has ? 1 : .4; ELEM.badge(H, c, e.id, X + 23, Y + bh / 2, 15.5); c.globalAlpha = 1; H.T(c, e.n, X + 45, Y + bh * .31, 16, has ? INK : '#8a82b3', 'left', 900); H.T(c, '剋' + ELEM.by[ELEM.beats[e.id]].n, X + 65, Y + bh * .31 + .5, 13, has ? '#15877a' : '#a59dc4', 'left', 900); if (nat && nat.el === e.id) H.T(c, '原生', X + 98, Y + bh * .31 + .5, 12, '#b07a10', 'left', 900);
        const tag = !has ? null : r > 0 ? ['剋這隻 +' + Math.round(ELEM.K.weak * (b.info.boss ? 1 : ELEM.K.beast) * 100) + '%', TEAL, '#fff'] : r < 0 ? ['同屬性 -' + Math.round(ELEM.K.resist * (b.info.boss ? 1 : ELEM.K.beast) * 100) + '%', '#e9dfe6', '#a5402f'] : null; if (tag) { H.font(c, 12, 900); const tw = c.measureText(tag[0]).width + 14; c.fillStyle = tag[1]; rr(c, X + cw - tw - (on ? 52 : 8), Y + 4, tw, 18, 9); c.fill(); H.T(c, tag[0], X + cw - tw / 2 - (on ? 52 : 8), Y + 13.5, 12, tag[2], 'center', 900); }
        if (on) H.T(c, '裝著', X + cw - 12, Y + bh * .31, 13, '#b07a10', 'right', 900); H.fit(c, has ? e.tell(ELEM.pow(S, w, e.id)) : '打倒「' + e.n + '」屬性的獸王就拿到', X + 45, Y + bh * .73, 12.5, has ? '#5b5488' : '#a59dc4', 'left', 700, cw - 54); H.hit(X, Y, cw, bh, () => { if (!has) H.act('no'); else if (on) ELEM.set(H, w, null); else ELEM.set(H, w, e.id); }, { id: 'el' + e.id });
      }); return Math.ceil(ELEM.N / cols) * rh;
    },
    /* 口訣圖：箭頭指向被剋的 */
    ring(H, c, cx, y, W) {
      const L = [...ELEM.cycle, ELEM.cycle[0]], m = L.length - 1, g = Math.min(37, (W - 12) / (m + 4.1)), r = Math.min(12, g * .36), x0 = cx - g * (m + 2.8) / 2; const arr = (a, b, two) => { c.strokeStyle = c.fillStyle = '#8a82b3'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a + (two ? 5 : 0), y); c.lineTo(b - 5, y); c.stroke(); for (const [p, s] of two ? [[a, -1], [b, 1]] : [[b, 1]]) { c.beginPath(); c.moveTo(p, y); c.lineTo(p - s * 6, y - 4.5); c.lineTo(p - s * 6, y + 4.5); c.closePath(); c.fill(); } };
      L.forEach((e, i) => { ELEM.badge(H, c, e, x0 + i * g, y, r); if (i < m) arr(x0 + i * g + r + 2, x0 + (i + 1) * g - r - 2); }); const x1 = x0 + (m + 1.6) * g; ELEM.badge(H, c, 'light', x1, y, r); arr(x1 + r + 2, x1 + g * 1.25 - r - 2, 1); ELEM.badge(H, c, 'dark', x1 + g * 1.25, y, r);
    },
    sheet(H, c, w, h) {
      const S = H.sim, m = H.modal, wide = w >= 760 || h < 640 && w >= 540, W = Math.min(w - 20, wide ? 640 : 380), own = S.weps(), nx = !S.b.info.boss && S.s.stage % 5 >= 2 ? ELEM.next(S) : null, cols = wide ? 2 : 1, sm = h < 440, rows = Math.ceil(ELEM.N / cols), rh = clamp((h - (sm ? nx ? 222 : 194 : nx ? 268 : 240)) / rows, 34, 49), HH = (sm ? 128 : 168) + (nx ? 28 : 0) + rh * rows + 58, x = (w - W) / 2, y = Math.max(4, (h - HH) / 2); if (!own.some(q => q.id === m.w)) m.w = S.wep().id;
      c.fillStyle = 'rgba(35,30,71,.55)'; c.fillRect(0, 0, w, h); H.hits = []; const bye = () => { H.modal = null; H.act('close'); }; H.hit(0, 0, w, h, bye); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, W, HH, 24); c.fill(); c.stroke(); H.hit(x, y, W, HH, null);
      H.T(c, '武器屬性', x + 18, y + 25, 21, INK, 'left', 900); H.T(c, '免費，隨時可以換', x + 112, y + 26, 13, '#5b5488', 'left', 700); c.fillStyle = '#efe7fb'; c.beginPath(); c.arc(x + W - 25, y + 25, 15, 0, 7); c.fill(); H.T(c, '×', x + W - 25, y + 25, 21, INK, 'center', 900); H.hit(x + W - 48, y, 48, 50, bye, { id: 'ex' }); let yy = y + 58;
      const foe = (lb, nm, el) => { const X = x + 14; c.fillStyle = 'rgba(53,47,99,.92)'; rr(c, X, yy - 12, W - 28, 25, 12.5); c.fill(); H.T(c, lb, X + 11, yy + .5, 12.5, '#cfc8f5', 'left', 800); H.font(c, 14, 900); const l0 = lb.length * 12.5 + 18; if (!el) { H.T(c, nm + '：沒有屬性', X + l0, yy + .5, 14, '#fff', 'left', 900); yy += 28; return; } ELEM.badge(H, c, el, X + l0 + 8, yy, 9.5); const mx = W - 28 - l0 - 78, tw = Math.min(mx, c.measureText(nm).width); H.fit(c, nm, X + l0 + 21, yy + .5, 14, '#fff', 'left', 900, mx); ELEM.weakTag(H, c, el, X + l0 + 28 + tw, yy, 9.5, ELEM.rel(S.elOf(m.w), el) > 0); yy += 28; };
      foe('現在這隻', S.b.info.name, ELEM.of(S.b.info)); if (nx) foe('下隻獸王', nx.name, nx.el); if (!sm) { yy += 8; ELEM.ring(H, c, x + W / 2, yy, W); yy += 32; } else yy += 4;
      const n = own.length, g = Math.min(58, (W - 28) / n), x0 = x + W / 2 - g * n / 2; own.forEach((q, i) => { const X = x0 + i * g + g / 2, on = q.id === m.w, r = Math.min(23, g / 2 - 2), el = S.elOf(q.id); c.fillStyle = on ? SUN : '#fff'; c.strokeStyle = on ? INK : '#cfc3ea'; c.lineWidth = on ? 2.5 : 1.5; c.beginPath(); c.arc(X, yy + 6, r, 0, 7); c.fill(); c.stroke(); H.I(c, q.icon, X, yy + 6, r * 1.5); if (el) ELEM.badge(H, c, el, X + r * .68, yy + 6 + r * .66, r * .42); H.hit(X - g / 2, yy - 20, g, 52, () => { m.w = q.id; H.act('tap'); }, { id: 'ew' + q.id }); }); yy += 40;
      yy += ELEM.picker(H, c, m.w, x + 14, yy, W - 28, { cols, rh }); const W2 = WEAPONS.find(q => q.id === m.w), hand = S.wep().id === m.w; H.btn(c, x + 18, yy + 4, W - 36, 40, hand ? '繼續砍' : '拿' + W2.name + '繼續砍', true, () => { if (!hand) S.setWep(m.w); bye(); }, { size: 17, id: 'go' });
    },
    /* 提示條：獸王快來了或已經來了，手上這把沒剋到，而你有辦法剋。只提醒，按了才換 */
    tip(H, c, w, h) {
      const S = H.sim, s = S.s, b = S.b; H.elTip = null; if (H.quiet || !s.el || !s.el.h || H.panel || H.modal || !S.p) return; const T = H.t, boss = b.info.boss, front = ELEM.near(S.p, 1);
      if (H.supI && H.supI.t > T || H.neww) { if (H.elNew) H.elNew.t = Math.max(H.elNew.t, T); return; } /* 別的說明卡開著，先讓它 */ if (H.elNew && T - H.elNew.t > 14) H.elNew = null; if (H.elNew && !S.elOf() && !boss && b.st === 'on') { const e = H.elNew.e; ELEM.chip(H, c, w, h, [['b', e.id], ['t', '新屬性！'], ['go', '裝到' + S.wep().name]], () => { ELEM.set(H, S.wep().id, e.id); H.elNew = null; }); return; }
      if (!front) return; const nx = boss ? b.st === 'dead' ? null : { name: b.info.name, el: ELEM.of(b.info), now: 1 } : s.stage % 5 === 3 && b.st !== 'enter' ? ELEM.next(S) : null; if (!nx || !nx.el) return; const key = s.stage - s.stage % 5 + '' + (nx.now || 0); if (H.elNo === key || nx.now && b.hp < b.max * .35) return; const a = ELEM.advise(S, nx.el); if (!a) return;
      const L = [['t', nx.now ? '牠怕' : '下隻獸王怕'], ['b', a.want]]; if (a.w) L.push(['go', '換' + a.w.name]); else L.push(['go', S.wep().name + '裝上']); ELEM.chip(H, c, w, h, L, () => { if (a.w) { S.setWep(a.w.id); H.toast(a.w.name + '：' + ELEM.by[a.want].n + '屬性，剋得到', a.w.icon); } else ELEM.set(H, S.wep().id, a.want); }, () => { H.elNo = key; });
    },
    chip(H, c, w, h, L, go, no) {
      H.font(c, 14.5, 900); let W = 14 + (no ? 24 : 6); for (const q of L) W += q[0] === 'b' ? 27 : c.measureText(q[1]).width + (q[0] === 'go' ? 30 : 6); const HT = 38; let R = H.elR; if (!R || R.W !== W || H.t > R.till) { const n = H.newsSpot(w, h, W); R = H.elR = { x: clamp(n.x, 6, w - W - 6), y: Math.min(n.y, h - 130), W, till: H.t + .5 }; } const { x, y } = R; c.fillStyle = 'rgba(44,32,82,.95)'; c.strokeStyle = SUN; c.lineWidth = 2.5; rr(c, x, y, W, HT, 19); c.fill(); c.stroke(); let X = x + 13;
      for (const q of L) if (q[0] === 'b') { ELEM.badge(H, c, q[1], X + 11, y + HT / 2, 11); X += 27; } else { const tw = (H.font(c, 14.5, 900), c.measureText(q[1]).width); if (q[0] === 'go') { const p = 1 + Math.sin(H.t * 6) * .025; c.fillStyle = SUN; rr(c, X, y + 6 - (p - 1) * 14, tw + 22, HT - 12 + (p - 1) * 28, 13); c.fill(); H.T(c, q[1], X + 11 + tw / 2, y + HT / 2 + .5, 14.5, INK, 'center', 900); if (H.keys) { c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2; rr(c, X + tw + 12, y - 5, 19, 19, 6); c.fill(); c.stroke(); H.T(c, 'V', X + tw + 21.5, y + 5, 13, INK, 'center', 900); } X += tw + 30; } else { H.T(c, q[1], X, y + HT / 2 + .5, 14.5, '#fff', 'left', 900); X += tw + 6; } }
      H.hit(x - 2, y - 4, W + 4, HT + 8, go, { id: 'elgo' }); if (no) { H.T(c, '×', x + W - 15, y + HT / 2, 17, '#cfc8f5', 'center', 900); H.hit(x + W - 30, y - 4, 34, HT + 8, no, { id: 'elno' }); } H.elTip = go;
    },
  });
  /* 血條：名字前面是牠的屬性，後面是牠怕什麼 */
  ELEM.wrap(Hud, 'top', function (o, a) {
    const S = this.sim, b = S.b, el = ELEM.of(b.info); if (!el || b.st === 'dead' || typeof TRIM !== 'undefined' && !b.info.boss || typeof PACE !== 'undefined' && !PACE.open(S, 'elem')) return o.apply(this, a); const H = this, fit = this.fit; let one = 0, tag = null;
    this.fit = function (c, s, x, y, size, col, al, w, max, st) { if (one || s !== b.info.name) return fit.call(H, c, s, x, y, size, col, al, w, max, st); one = 1; const r = 9.5, nx = x + r * 2 + 2, m = max - r * 2 - 2 - 50, r2 = 8.5; H.font(c, size, w); const tw = Math.min(m, c.measureText(s).width); ELEM.badge(H, c, el, x + r - 1, y, r); fit.call(H, c, s, nx, y, size, col, al, w, m, st); tag = [nx + tw + 5, y, ELEM.weakTag(H, c, el, nx + tw + 5, y, r2, ELEM.rel(S.elOf(), el) > 0), x]; };
    try { o.apply(this, a); } finally { delete this.fit; } if (tag && S.s.el && S.s.el.h && !this.panel) this.hit(tag[3] - 6, tag[1] - 16, tag[0] + tag[2] - tag[3] + 12, 28, () => ELEM.open(this), { id: 'elbar' });
  });
  /* 右邊的武器鈕：掛上屬性小圓標，手上那把的小圓標可以按 */
  ELEM.wrap(Hud, 'bottom', function (o, a) {
    o.apply(this, a); const S = this.sim, [c, w, h] = a; if (S.s.el && S.s.el.h) { const cur = S.wep().id; for (const W of WEAPONS) { const q = this.hits.find(k => k.id === 'w' + W.id); if (!q) continue; const el = S.elOf(W.id), on = W.id === cur, x = q.x + q.w / 2 - (on ? 25 : 18), y = q.y + q.h / 2 + (on ? 9 : 12); if (el) ELEM.badge(this, c, el, x, y, on ? 12.5 : 9.5); else if (on) { c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2; c.setLineDash && c.setLineDash([4, 3]); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.stroke(); c.setLineDash && c.setLineDash([]); this.T(c, '+', x, y, 17, INK, 'center', 900); } if (on) this.hit(x - 22, y - 17, 34, 36, () => ELEM.open(this), { id: 'elw' }); } } ELEM.tip(this, c, w, h);
  });
  /* 武器畫面：選到的那把，卡片下面多一列屬性 */
  if (Hud.prototype.wepCard) ELEM.wrap(Hud, 'wepCard', function (o, a) {
    let y = o.apply(this, a); const S = this.sim, [c, ix, iw] = a, id = this.wsel; if (!S.weps().some(q => q.id === id)) return y; const el = S.elOf(id), e = el && ELEM.by[el], any = S.s.el && S.s.el.h || el, H = 58; c.fillStyle = '#fff'; rr(c, ix, y, iw, H, 18); c.fill(); if (e) ELEM.badge(this, c, el, ix + 31, y + H / 2, 18); else { c.strokeStyle = '#cfc3ea'; c.lineWidth = 2.5; c.beginPath(); c.arc(ix + 31, y + H / 2, 17, 0, 7); c.stroke(); this.T(c, '+', ix + 31, y + H / 2, 22, '#8a82b3', 'center', 900); }
    this.fit(c, e ? e.n + '屬性，剋' + ELEM.by[ELEM.beats[el]].n : '還沒裝屬性', ix + 58, y + 20, 16, INK, 'left', 900, iw - 160); this.fit(c, e ? e.tell(ELEM.pow(S, id, el)) : any ? '裝上去，剋到的獸王多打 ' + Math.round(ELEM.K.weak * 100) + '%' : '打倒第一隻獸王就拿到', ix + 58, y + 41, 12.5, '#5b5488', 'left', 700, iw - 160); if (any) this.btn(c, ix + iw - 92, y + 10, 80, 37, e ? '換屬性' : '裝屬性', true, () => { this.panel = null; this.k = 0; this.act('close'); ELEM.open(this, id); }, { size: 15, id: 'elc' }); return y + H + 8;
  });
  ELEM.wrap(Hud, 'drawModal', function (o, a) { if (this.modal.k === 'elem') ELEM.sheet(this, ...a); else o.apply(this, a); });
  if (typeof addEventListener === 'function' && typeof window !== 'undefined') addEventListener('keydown', e => { const g = window.__game; if (!g || e.code !== 'KeyV' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; const H = g.hud, sv = document.getElementById('sv'); if (sv && !sv.hidden) return; if (H.modal) { if (H.modal.k === 'elem') { H.modal = null; H.act('close'); } return; } if (H.panel || !g.sim.s.el || !g.sim.s.el.h) return; if (H.elTip) H.elTip(); else ELEM.open(H); });
}

/* ================= 畫面：每種屬性的動作都不一樣，武器本來的階級顏色留著 ================= */
if (typeof View !== 'undefined') {
  const css = c => '#' + c.map(v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0')).join(''), lt = (c, k) => c.map(v => v + (1 - v) * k), T6 = Math.PI * 2;
  Object.assign(ELEM, {
    /* 打中的那一下 */
    impact(V, el, x, y, z, big, rot) {
      const e = ELEM.by[el], c = e.rgb, n = big ? 2 : 1, B = (k, f) => { for (let i = 0; i < k; i++) V.part({ x, y, z: z + .55, ...f(i / k * T6 + R()) }); };
      if (el === 'fire') { B(4 * n, a => ({ vx: Math.cos(a) * 1.6, vy: 3 + R() * 3, vz: .6, k: 10, s: .34 + R() * .3, c: R() < .5 ? [1, .35, .08] : [1, .75, .2], a: .9, life: .42, grow: .9, add: .35 })); B(2 * n, a => ({ vx: Math.cos(a) * 3, vy: 5 + R() * 3, k: 12, s: .07, c: [1, .85, .3], life: .5, g: 6, add: .5 })); }
      else if (el === 'ice') { B(3 * n, a => ({ vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 3 + 2, vz: 1.5, k: 13, s: .3 + R() * .16, c: lt(c, .35), life: .4, g: 9, rot: a, sp: 5, add: .2 })); V.part({ x, y, z: z + .6, k: 4, s: .3, grow: 5, life: .2, c, a: .7 }); }
      else if (el === 'poison') B(3 * n, a => ({ vx: Math.cos(a) * 1.7, vy: 1.6 + R() * 1.8, vz: .8, k: R() < .5 ? 12 : 4, s: .12 + R() * .14, c: R() < .6 ? c : [.25, .6, .15], a: .9, life: .7, grow: .25 }));
      else if (el === 'bolt') for (let i = 0; i < n + 1; i++) { let p = [x, y, z + .7], a = R() * T6; for (let j = 0; j < 2; j++) { a += (R() - .5) * 1.8; const q = [p[0] + Math.cos(a) * (.55 + R() * .35), p[1] + Math.sin(a) * (.5 + R() * .3), p[2]]; V.trac.push({ a: p, b: q, t: 0, w: 1.7, c: j ? c : [1, 1, .85], T: .11, full: 1 }); p = q; } }
      else if (el === 'dark') { B(4 * n, a => ({ x: x + Math.cos(a) * 1.5, y: y + Math.sin(a) * 1.2, vx: -Math.cos(a) * 3.6, vy: -Math.sin(a) * 3, k: 10, s: .34 + R() * .16, c: R() < .5 ? c : [.3, .1, .55], a: .85, life: .34, grow: -.5 })); }
      else if (el === 'water') { B(4 * n, a => ({ vx: Math.cos(a) * (2.4 + R() * 1.6), vy: 2.6 + R() * 2.6, vz: 1, k: 12, s: .13 + R() * .13, c: R() < .45 ? [.72, .9, 1] : c, a: .95, life: .5, g: 12 })); V.part({ x, y, z: z + .6, k: 4, s: .35, grow: 5, life: .2, c: [.7, .9, 1], a: .7 }); }
      else { V.part({ x, y, z: z + .6, k: 14, s: .5 * n, grow: 4.5, life: .16, c: [1, .95, .7], add: .5, rot: R() * 6 }); B(3 * n, a => ({ vx: Math.cos(a) * 5, vy: Math.sin(a) * 4 + 1, k: 13, s: .26, c: [1, .9, .5], life: .3, rot: a, add: .55 })); }
      void rot;
    },
    zap(V, a, b, c, w) { const n = 4, d = Math.hypot(b[0] - a[0], b[2] - a[2]) * .09 + .18; let p = a; for (let i = 1; i <= n; i++) { const k = i / n, q = i === n ? b : [lerp(a[0], b[0], k) + (R() - .5) * d * 2, lerp(a[1], b[1], k) + (R() - .3) * d * 2, lerp(a[2], b[2], k) + (R() - .5) * d]; V.trac.push({ a: p, b: q, t: 0, w: w * 1.9, c, T: .17, full: 1 }); V.trac.push({ a: p, b: q, t: 0, w: w * .8, c: [1, 1, .92], T: .13, full: 1 }); p = q; } V.part({ x: b[0], y: b[1], z: b[2] + .4, k: 14, s: .9, grow: 6, life: .13, c, add: .5, rot: R() * 6 }); },
    /* 身上一直看得到的：燒、毒泡、結冰、腳邊的光 */
    aura(V, dt) {
      const S = V.sim, b = S.b, p = S.p, G = V.g, B = MAP.beast, s = b.size, el = ELEM.of(b.info), q = b.e, on = b.st === 'on', k = Math.min(2, dt * 60), roll = r => R() < r * k, spot = (r = 1) => { const a = (R() - .5) * 2.7, y = .4 + R() * 2.6 * s; return { x: B[0] + Math.sin(a) * 3 * s * r, y, z: B[1] + Math.cos(a) * 3.2 * s * r }; };
      if (el && b.st !== 'dead') { const c = ELEM.by[el].rgb; G.dec(B[0], .028, b.z === undefined ? B[1] : b.z, 7.4 * s, 7.4 * s, 0, 0, c[0], c[1], c[2], b.info.boss ? .4 : .24, 0, .15); if (roll(b.info.boss ? .2 : .07)) { const a = R() * T6; V.part({ x: B[0] + Math.cos(a) * 3.2 * s, y: .2 + R(), z: (b.z || B[1]) + Math.sin(a) * 3 * s, vy: 1 + R(), ...ELEM.mote(el) }); } }
      if (q && on) {
        if (q.bt > 0 && roll(.95)) { const o = spot(); V.part({ ...o, vy: 2.6 + R() * 2, k: 10, s: .8 + R() * .7, c: [1, .36, .06], a: .85, life: .55, grow: -.6, add: .2 }); V.part({ ...o, z: o.z + .1, vy: 2.9 + R() * 2, k: 10, s: .4 + R() * .3, c: [1, .85, .3], a: .95, life: .42, grow: -.5, add: .45 }); };
        if (q.n > 0 && roll(.1 + q.n * .035)) V.part({ ...spot(), vy: .9 + R(), k: R() < .6 ? 4 : 12, s: .16 + R() * .2, c: R() < .7 ? [.5, .9, .25] : [.25, .6, .15], a: .9, life: .9, grow: .2 });
        if (q.wt > .6) { const u = Math.min(1, q.wt / ELEM.K.waterT); G.dec(B[0], .031, B[1] + .5 * s, 5.4 * s * (.5 + .5 * u), 4.6 * s * (.5 + .5 * u), 0, 0, .2, .5, 1, .55 * u, 0, .3); if (roll(.12 + .5 * u)) V.part({ ...spot(), vy: -.4, k: 12, s: .13 + R() * .13, c: R() < .5 ? [.7, .9, 1] : [.2, .5, 1], a: .95, life: .55, g: 9 }); if (q.wet && roll(.3)) { const a = R() * T6; V.part({ x: B[0] + Math.cos(a) * 2.9 * s, y: .1, z: B[1] + Math.sin(a) * 2.7 * s, k: 4, s: .22, grow: 4, life: .4, c: [.75, .92, 1], a: .7 }); } }
        if (q.fz > 0) { const u = Math.min(1, q.fz * 2, (ELEM.K.iceT - q.fz) * 6); for (let i = 0; i < 7; i++) { const a = -1.5 + i * .5; V.x.reset().move(B[0] + Math.sin(a) * 2.7 * s, .25 + (i % 2) * .3, B[1] + Math.cos(a) * 3 * s).ry(a).rz((i % 3 - 1) * .3).scale(1.7 * u, (2.3 + (i % 3) * .9) * u, 1.5 * u); G.draw(V.M.ibrick, V.x, .8, .95, 1.1, .3); } if (roll(.25)) V.part({ ...spot(1.1), vy: -.8, k: 13, s: .22, c: [.8, .95, 1], life: .7, rot: R() * 6, sp: 2, add: .3 }); }
      }
      const me = S.elOf(); if (me && ELEM.near(p)) { const c = ELEM.by[me].rgb; G.dec(p.x, .034, p.z, 2.05, 2.05, 4, .07, c[0], c[1], c[2], .95, 0, .1); if (!S.p.hand && roll(.3)) { const a = p.rot + .55, d = 1 + R() * .9; V.part({ x: p.x + Math.sin(a) * d, y: 1 + R() * .7, z: p.z + Math.cos(a) * d, vy: .8 + R() * .8, ...ELEM.mote(me) }); } if (me === 'light' && on && S.time - (S.elT || -9) < 4) for (const f of S.fighters) if (roll(.02)) V.part({ x: f.x, y: 1.3, z: f.z, vy: .9, k: 14, s: .24, c: [1, .92, .5], life: .5, add: .5, rot: R() * 6, sp: 3 }); }
    },
    /* 水花：一圈往外翻的水舌加上飛出去的水珠，用真的模型畫，才看得出是水 */
    crown(V) {
      const L = V.elSp; if (!L || !L.length) return; const M = V.M, X = V.x, G = V.g;
      if (!M.elCrown) { const mk = f => { const g = new Geo(); f(g); return G.mesh(g, { cast: false }); }, A = hex(0x3f86ff), B = hex(0x8cc4ff), W = hex(0xeaf7ff);
        M.elCrown = mk(g => { g.lathe([[1.12, .62], [1.0, .3], [.9, 0]], [B, A], 20); g.lathe([[.86, 0], [.95, .3], [1.06, .62]], [A, B], 20); for (let i = 0; i < 11; i++) { const a = i / 11 * T6, s = Math.sin(a), c = Math.cos(a), h = 1.25 + (i % 3) * .34, o = 1.5 + (i % 2) * .22; g.tube([[s * .95, .1, c * .95, .24], [s * 1.08, h * .55, c * 1.08, .2], [s * 1.26, h * .92, c * 1.26, .13], [s * o, h, c * o, .05]], i % 2 ? A : B, 6); g.at(s * (o + .1), h + .1, c * (o + .1), q => q.ball(.12, .12, .12, W, 7)); } });
        M.elDrop = mk(g => { g.ball(.2, .25, .2, B, 9); g.at(-.06, .08, .14, q => q.ball(.06, .07, .05, W, 6)); }); }
      V.elSp = L.filter(q => {
        const T = V.t - q.t, u = T / .75; if (u >= 1 || u < 0) return false; const k = Math.min(1, u * 5), y = u < .28 ? Math.sin(u / .28 * 1.571) : Math.cos((u - .28) / .72 * 1.571), r = q.s * (.78 + .4 * Math.sqrt(u)); X.reset().move(q.x, .04, q.z).ry(q.r).scale(r * k, Math.max(.02, y) * q.h, r * k); G.draw(M.elCrown, X, 1, 1, 1, .22);
        for (let i = 0; i < q.n; i++) { const a = i / q.n * T6 + q.r, v = 3.2 + (i * 7 % 5) * .75, h = .5 + (6.4 + (i * 5 % 4) * 1.1) * T - 9.5 * T * T; if (h < 0) continue; X.reset().move(q.x + Math.cos(a) * (q.s + v * T), h * q.h * .8, q.z + Math.sin(a) * (q.s + v * T)).scale((.7 + (i % 3) * .3) * Math.min(1.5, q.h)); G.draw(M.elDrop, X, 1, 1, 1, .2); } return true;
      });
    },
    mote(el) { const c = ELEM.by[el].rgb; return { fire: { k: 10, s: .26 + R() * .14, c: R() < .5 ? c : [1, .75, .2], life: .5, grow: -.35, add: .4 }, ice: { k: 13, s: .16 + R() * .1, c: [.7, .92, 1], life: .8, rot: R() * 6, sp: 2, add: .3 }, poison: { k: R() < .6 ? 4 : 12, s: .09 + R() * .09, c, life: .9, grow: .1 }, bolt: { k: 13, s: .22 + R() * .1, c: [1, .92, .4], life: .22, rot: R() * 6, sp: 12, add: .5 }, dark: { k: 10, s: .28 + R() * .14, c: R() < .5 ? c : [.28, .1, .5], a: .8, life: .7, grow: -.2 }, light: { k: 14, s: .14 + R() * .1, c: [1, .95, .65], life: .7, rot: R() * 6, sp: 2, add: .5 }, water: { k: 12, s: .1 + R() * .09, c: R() < .5 ? [.7, .9, 1] : c, a: .95, life: .7, g: 5 } }[el] || { k: 12, s: .12, c, life: .6 }; },
  });
  ELEM.wrap(View, 'on', function (o, a) {
    const [e, d] = a, V = this, S = this.sim, p = S.p, t = this.t;
    if (e === 'hit' && d.kind === 20) { const q = ELEM._e || { el: 'fire' }; if (q.q) return; const E = ELEM.by[q.el], B = MAP.beast; if (d.d > 0) V.text(q.big ? d.x + (q.el === 'water' && !(S.wld && S.wld.on) ? 3.2 : 0) : B[0] + 1.9 + (R() - .5) * .6, q.big ? q.el === 'water' ? 1.2 : 3.4 : q.el === 'poison' ? 3.5 : 2.6, q.big ? d.z + .3 : B[1] + 2.6 * S.b.size, fmt(d.d), q.el === 'light' ? '#fff3c4' : q.el === 'water' ? '#8fc2ff' : E.col, q.big ? 24 : 18, .7); return; }
    if (e === 'hit' && d.kind === 0) {
      const r = ELEM._r, el = S.elOf(), far = d.far, ang = Math.atan2(MAP.beast[0] - d.x, MAP.beast[1] - d.z), hx = far ? far.hx : d.x + Math.sin(ang) * 1.3, hz = far ? far.hz : d.z + Math.cos(ang) * 1.3, sup = far && far.sup; if (!r) o.apply(this, a); else { const tx = this.text; this.text = function (x, y, z, s, col, size, life) { if (r > 0) { if (t - (V.elW || -9) > .95) { V.elW = t; tx.call(V, hx - 2.1, 3.3, hz, '弱點！', '#fff', 23, .9); } return tx.call(V, x, y, z, s, d.cr ? '#ffe14d' : el === 'light' ? '#ffe9a0' : css(lt(ELEM.by[el].rgb, el === 'water' ? .5 : .28)), size * 1.2, life); } if (t - (V.elW || -9) > 1.3) { V.elW = t; tx.call(V, hx - 2.1, 3.1, hz, '抗性', '#cfcbe2', 18, .9); } return tx.call(V, x, y, z, s, '#b7b3cf', size * .8, life); }; try { o.apply(this, a); } finally { delete this.text; } }
      if (el && (t - (V.elF || -9) > .11 || sup)) { V.elF = t; ELEM.impact(V, el, hx, 1.6, hz, sup || r > 0); }
      if (r > 0) { V.part({ x: hx, y: 1.7, z: hz + .7, k: 4, s: .5, grow: 7, life: .2, c: [1, 1, 1], a: .9 }); V.part({ x: hx, y: 1.7, z: hz + .7, k: 14, s: .9, grow: 7, life: .16, c: ELEM.by[el].rgb, add: .4, rot: R() * 6 }); } else if (r < 0 && t - (V.elS || -9) > .2) { V.elS = t; for (let i = 0; i < 3; i++) V.part({ x: hx, y: 1.6, z: hz + .5, vx: (R() - .5) * 4, vy: 2 + R() * 2, k: 12, s: .12, c: [.62, .6, .72], life: .35, g: 9 }); }
      return;
    }
    if (e === 'slash') { o.apply(this, a); const el = S.elOf(d.k); if (el && !d.tree && (d.w.kind === 'cut' || d.w.kind === 'heavy' || d.w.kind === 'twin') && !(d.k === 'axe' && d.rage)) { const l = V.sl[V.sl.length - 1]; V.sl.push({ rot: d.rot, roll: l ? l.roll : .3, d: l ? l.d : 1, r: (d.k === 'twin' ? 2 : d.k === 'blade' ? 2.35 : 2.8) * (d.sup ? 1.2 : 1), c: ELEM.by[el].rgb, t: -.035, T: .15, y: l ? l.y - .12 : 1 }); } return; }
    if (e === 'elZap') { const s = S.b.size, y = 1.7 * s, F = [d.from[0], d.i ? y : 1.4, d.from[1]], T = [d.to[0], y + (d.i % 2) * .5, d.to[1]], c = ELEM.by.bolt.rgb; if (d.via) { const M = [d.via[0], 1.25, d.via[1]]; ELEM.zap(V, F, M, c, 2); ELEM.zap(V, M, T, c, 2.6); } else ELEM.zap(V, F, T, c, 2.6); if (!d.i) V.cam.shake = Math.max(V.cam.shake, .08); return; }
    if (e === 'elFreeze') { const B = MAP.beast; V.text(B[0] - 1, 5.2, B[1] + 2.8 * S.b.size, '凍住了！', '#9fe6ff', 28, 1); V.burst(B[0], 1.4, B[1] + 2.6 * S.b.size, 16, i => ({ vx: Math.cos(i * .4) * 5, vy: 2 + R() * 4, vz: 1 + R() * 2, k: 13, s: .3, c: [.75, .94, 1], life: .6, g: 8, rot: R() * 6, sp: 5, add: .25 })); return; }
    if (e === 'elWet') { if (!S.b.info.wild && t - (V.elV || -9) > 6) { V.elV = t; V.text(MAP.beast[0] + 1.7, 3.8, MAP.beast[1] + 2.6 * S.b.size, '濕透了', '#9cc8ff', 21, .9); } return; }
    if (e === 'elSplash') { /* 一圈水往上噴、往外推，地上留一圈水波 */ const z = d.z, B = d.w ? [d.x, d.z] : MAP.beast, s = d.w ? 1.05 : 3.1 * S.b.size; (V.elSp || (V.elSp = [])).push({ x: B[0], z: B[1] + (d.w ? 0 : .5), t, s, h: d.w ? .95 : 1.35 + .35 * S.b.size, n: d.w ? 8 : 16, r: R() * 6 }); if (V.elSp.length > 4) V.elSp.shift(); V.cam.shake = Math.max(V.cam.shake, .12); if (!d.w) return; }
    if (e === 'elStack') { if (d % 4 === 0) V.text(MAP.beast[0] + 1.6, 3.8, MAP.beast[1] + 2.6 * S.b.size, d >= ELEM.K.stack ? '毒滿 ' + d + ' 層！' : '毒 ' + d + ' 層', ELEM.by.poison.col, d >= ELEM.K.stack ? 27 : 21, 1); return; }
    if (e === 'elDrain') { V.text(p.x, 3, p.z, '吸血，愛心 +1', '#d5b3ff', 23, 1); for (let i = 0; i < 9; i++) { const a = i * .7; V.part({ x: p.x + Math.cos(a) * 1.7, y: 1.4 + Math.sin(a) * 1.2, z: p.z - .8, vx: -Math.cos(a) * 3, vy: -Math.sin(a) * 2, vz: 1.4, k: 10, s: .4, c: [.6, .3, .95], life: .5, grow: -.4 }); } return; }
    if (e === 'elSet') { if (d.el) for (let i = 0; i < 12; i++) { const a = i / 12 * T6; V.part({ x: p.x, y: 1, z: p.z, vx: Math.cos(a) * 3, vy: 1.4 + R() * 2, vz: Math.sin(a) * 3, ...ELEM.mote(d.el), life: .6 }); } V.wepT = t; return; }
    if (e === 'elNew') { V.ringT = { x: p.x, z: p.z, t, c: d.rgb }; for (let i = 0; i < 26; i++) { const a = i / 26 * T6; V.part({ x: p.x, y: 1.1, z: p.z, vx: Math.cos(a) * 4.5, vy: 3 + R() * 4, vz: Math.sin(a) * 4.5, ...ELEM.mote(d.id), life: 1 }); } return; }
    return o.apply(this, a);
  });
  ELEM.wrap(View, 'drawPets', function (o, a) { const r = o.apply(this, a); ELEM.crown(this); return r; });
  ELEM.wrap(View, 'drawBeast', function (o, a) { const t = this.t, dt = clamp(t - (this.elA || t), 0, .1); this.elA = t; ELEM.aura(this, dt); return o.apply(this, a); });
}

/* ================= 聲音 ================= */
if (typeof Sound !== 'undefined') ELEM.wrap(Sound, 'play', function (o, a) {
  const [e, d] = a, T = (...q) => this.tone(...q), N = (...q) => this.noise(...q);
  if (e === 'hit') {
    if (d.kind === 20) { const q = ELEM._e; if (q && !q.big) { if (q.el === 'fire' && this.ok('elb', .4)) N(1400, 500, .16, .07, .8); if (q.el === 'poison' && this.ok('elp', .4)) { T(260, 420, .07, .05); T(330, 500, .06, .04, 'sine', .07); } } return; }
    if (d.kind !== 0) return o.apply(this, a); const r = ELEM._r, g = typeof window !== 'undefined' && window.__game, el = g ? g.sim.elOf() : null; if (r >= 0) o.apply(this, a);
    if (r > 0 && this.ok('elw', .11)) { T(1319, 1976, .09, .2, 'triangle'); T(2637, 2637, .1, .07, 'sine', .03); } if (r < 0 && this.ok('elr', .09)) { T(150, 95, .09, .4, 'square'); N(500, 220, .07, .3, 1, 'lowpass'); }
    if (el && r >= 0 && this.ok('els', .2)) ({ fire: () => N(1100, 2600, .16, .16, .7), ice: () => { T(3136, 2637, .09, .05); T(2349, 2093, .07, .04, 'sine', .03); }, poison: () => T(300, 170, .09, .12), bolt: () => N(6500, 3000, .04, .14, 1, 'highpass'), dark: () => T(110, 62, .18, .3), light: () => { T(1568, 1568, .12, .05); T(2093, 2093, .14, .04, 'sine', .03); }, water: () => { N(900, 420, .1, .16, .8, 'lowpass'); T(520, 880, .06, .06, 'sine', .02); } }[el] || (() => T(660, 660, .08, .06)))(); return;
  }
  switch (e) {
    case 'elZap': if (this.ok('elz', .05)) { N(5200, 900, .09, .4, .9); T(900 + d.i * 260, 180, .09, .14, 'sawtooth'); } return;
    case 'elFreeze': if (this.ok('elf', .3)) { [2093, 2637, 3136].forEach((f, i) => T(f, f * .98, .22, .08, 'triangle', i * .04)); N(5200, 1400, .3, .22, .8); } return;
    case 'elSplash': if (this.ok('elq', .12)) { N(2600, 500, .34, .3, .7, 'lowpass'); N(5200, 2200, .22, .12, .9); T(300, 820, .1, .12, 'sine', .03); T(420, 1100, .08, .08, 'sine', .11); } return; case 'elWet': return;
    case 'elDrain': if (this.ok('eld', .3)) { T(196, 392, .24, .2, 'triangle'); T(587, 784, .16, .1, 'sine', .12); } return;
    case 'elSet': if (this.ok('elt', .05)) { N(3800, 5200, .07, .14, 2); if (d.el) T({ fire: 392, ice: 988, poison: 330, bolt: 784, dark: 196, light: 1175, water: 440 }[d.el] || 523, { fire: 587, ice: 1319, poison: 262, bolt: 1568, dark: 147, light: 1760, water: 740 }[d.el] || 784, .16, .18, 'triangle', .04); } return;
    case 'elNew': if (this.ok('eln', .5)) [392, 523, 659, 988, 1319].forEach((f, i) => T(f, f, .24, .17, 'triangle', i * .08)); return;
    case 'elStack': if (d === ELEM.K.stack && this.ok('elk', .5)) [220, 277, 330].forEach((f, i) => T(f, f * .7, .16, .12, 'triangle', i * .06)); return;
  }
  return o.apply(this, a);
});

/* ================= 訊息 ================= */
if (typeof Game !== 'undefined') ELEM.wrap(Game, 'on', function (o, a) {
  const [e, d] = a; o.apply(this, a); if (!this.view) return; const H = this.hud, S = this.sim;
  if (e === 'beastIn' && d.boss && d.el && H.title && (typeof PACE === 'undefined' || PACE.open(S, 'elem'))) { const far = S.b.t < 0; if (!far) H.title.a = d.name; H.title.b = (far ? d.name + '　' : '') + ELEM.by[d.el].n + '屬性，怕' + ELEM.by[ELEM.weakTo(d.el)].n + '　' + d.bars + ' 條血' + (far ? '，跟著紅箭頭走' : ''); }
  if (e === 'elNew') { H.toast('拿到「' + d.n + '」屬性！剋' + ELEM.by[ELEM.beats[d.id]].n + '，可以裝在武器上', d.icon); H.elNew = { e: d, t: H.t + 1.5 }; if (typeof NAV !== 'undefined' && NAV.news) NAV.news(S, 'book/elem', d.id); if (this.dirty) this.dirty(); }
  if (e === 'elSet' && this.dirty) this.dirty();
});

/* ================= 選單：圖鑑的「屬性」頁、我的數值、收集進度（沒有 menu.js 就什麼都不做） ================= */
(globalThis.NAVQ = globalThis.NAVQ || []).push(M => {
  const has = S => S.s.el ? ELEM.list.filter(e => S.elHas(e.id)).length : 0, boss = (S, i) => i.el !== undefined ? i.el : i.bk && i.bk.key ? ELEM.boss(+i.bk.key.slice(1)) : null;
  M.add({
    group: 'book', id: 'elem', name: '屬性', icon: 'elfire', req: S => has(S) > 0 || !!ELEM.nat(S, S.wep().id), say: '哪種屬性剋哪種獸王',
    draw(H, c, x, y, w, S) {
      const b = S.b.info, nx = !b.boss ? ELEM.next(S) : null, foe = b.boss ? { t: '現在這隻', n: b.name, el: ELEM.of(b) } : nx ? { t: '下隻獸王', n: nx.name, el: nx.el } : null;
      c.fillStyle = '#fff'; rr(c, x, y, w, 58, 16); c.fill(); ELEM.ring(H, c, x + w / 2, y + 21, Math.min(w, 380)); H.fit(c, '箭頭指的是被剋的那個。剋到獸王多打 ' + Math.round(ELEM.K.weak * 100) + '%，同屬性少打 ' + Math.round(ELEM.K.resist * 100) + '%', x + w / 2, y + 45, 12.5, '#5b5488', 'center', 700, w - 20); y += 66;
      if (foe && foe.el) { const q = ELEM.weakTo(foe.el), got = S.elHas(q); c.fillStyle = 'rgba(53,47,99,.94)'; rr(c, x, y, w, 50, 16); c.fill(); ELEM.badge(H, c, foe.el, x + 25, y + 25, 14); H.fit(c, foe.t + '：' + foe.n, x + 47, y + 17, 15, '#fff', 'left', 900, w - 160); H.fit(c, '怕' + ELEM.by[q].n + (got ? '，' + (S.elOf() === q ? '手上這把剋得到' : '你有，記得裝上') : '，還沒拿到'), x + 47, y + 36, 12.5, '#cfc8f5', 'left', 700, w - 160); if (has(S)) H.btn(c, x + w - 100, y + 7, 88, 35, '換屬性', true, () => { H.panel = null; H.k = 0; H.act('close'); ELEM.open(H); }, { size: 15, id: 'elbk' }); y += 58; }
      const cell = (e, X, Y, W) => { const ok = S.elHas(e.id); c.fillStyle = ok ? '#fff' : '#f1eef8'; rr(c, X, Y, W, 60, 16); c.fill(); c.globalAlpha = ok ? 1 : .4; ELEM.badge(H, c, e.id, X + 30, Y + 30, 19); c.globalAlpha = 1; H.fit(c, e.n + '　剋' + ELEM.by[ELEM.beats[e.id]].n + '，怕' + ELEM.by[ELEM.weakTo(e.id)].n, X + 58, Y + 20, 16, ok ? INK : '#8a82b3', 'left', 900, W - 126); H.fit(c, ok ? e.tell(1) : '打倒「' + e.n + '」屬性的獸王就拿到', X + 58, Y + 42, 12.5, ok ? '#5b5488' : '#a59dc4', 'left', 700, W - 68); H.fit(c, ok ? '有了' : '還沒', X + W - 14, Y + 20, 13, ok ? '#15877a' : '#a59dc4', 'right', 900, 50); };
      return M.grid(H, c, x, y, w, ELEM.show, 67, cell);
    },
  });
  M.source({ id: 'elem', name: '武器屬性', icon: 'elfire', go: ['book/elem'], lv: S => S.elOf() ? 1 : 0, off: S => { const e = S.s.el, n = ELEM.native; S.s.el = ELEM.fresh(); ELEM.native = null; return () => { S.s.el = e; ELEM.native = n; }; } });
  M.stat({ id: 'elem', name: '剋到獸王', icon: 'elfire', part: '打巨獸', say: '手上這把打到怕它的獸王，傷害乘多少', val: S => { const el = S.elOf(), b = el && ELEM.more(S, el); return el ? 1 + ELEM.K.weak + Math.min(ELEM.K.weakMax, b && b.weak || 0) : 1; }, show: v => '×' + v.toFixed(2) });
  M.bossLine((S, i) => { const el = boss(S, i); return el ? { icon: ELEM.by[el].icon, t: ELEM.by[el].n + '屬性，怕' + ELEM.by[ELEM.weakTo(el)].n } : null; });
  M.collect({ id: 'elem', name: '武器屬性', icon: 'elfire', n: has, of: () => ELEM.N, go: ['book/elem'] });
});

/* ================= 多了水屬性：舊玩家看一次說明 ================= */
if (typeof Game !== 'undefined' && typeof Hud !== 'undefined') {
  ELEM.wrap(Game, 'step', function (o, a) { const r = o.apply(this, a), S = this.sim, H = this.hud, e = S && S.s.el; if (e && e.nw && H && !H.modal && H.panel === null && !S.s.conv && (H.calm === undefined || H.calm) && !(S.b.info.boss && S.b.st !== 'dead') && !(S.wld && S.wld.on)) { delete e.nw; H.modal = { k: 'elwater' }; if (this.dirty) this.dirty(); } return r; });
  ELEM.wrap(Hud, 'drawModal', function (o, a) {
    if (this.modal.k !== 'elwater') return o.apply(this, a); const [c, w, h] = a, H = this, sm = h < 440, W = Math.min(w - 24, 370), HH = sm ? 262 : 300, x = (w - W) / 2, y = Math.max(4, (h - HH) / 2), bye = () => { H.modal = null; H.act('close'); };
    c.fillStyle = 'rgba(35,30,71,.55)'; c.fillRect(0, 0, w, h); H.hits = []; H.hit(0, 0, w, h, null); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3; rr(c, x, y, W, HH, 24); c.fill(); c.stroke(); ELEM.badge(H, c, 'water', x + W / 2 - 78, y + 36, 21); H.T(c, '多了水屬性', x + W / 2 + 20, y + 37, 24, INK, 'center', 900); let Y = y + 80; ELEM.ring(H, c, x + W / 2, Y, W - 8); Y += 32;
    for (const [i, t] of ['雷剋水，水剋火。', '雷現在剋水，不再剋火了，打火改用水。', '你已經學會水，再送你 8 顆水屬性石。', '你的武器和石頭都沒有變。'].entries()) H.fit(c, t, x + W / 2, Y + i * 23, i ? 14.5 : 16, i ? '#5b5488' : INK, 'center', i ? 800 : 900, W - 28);
    const bw = (W - 40) / 2, by = y + HH - 56; H.btn(c, x + 15, by, bw, 42, '知道了', true, bye, { size: 16, id: 'ewok', col: '#e7dff8', sh: '#c9bfe6', tc: INK }); H.btn(c, x + 25 + bw, by, bw, 42, '換屬性', true, () => { ELEM.open(H); }, { size: 16, id: 'ewgo' });
  });
}
