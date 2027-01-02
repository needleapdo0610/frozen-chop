/* 砍到天荒地凍 — 七種屬性：火、冰、毒、雷、水、暗、光（auto.js 之後、dummy.js 之前載入）
   這個檔案自己把規則、畫面、介面、聲音接到現有的類別上，其他檔案不用改。介面說明在 parts/elements/INTERFACE.md。
   要調強弱只動 ELEM.K。每把武器的屬性是固定的，寫在 ELEM.own；玩家不用選。
   升到罕見以後，獸王在場的時候自己轉成剋牠的那一種，王倒了就轉回來。以前換屬性的頁面、提示、按鍵都拿掉了。說明看 parts/element-auto/README.md。 */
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
    turn: 2,                 // 升到第幾階開始自己轉（0 普通 1 稀有 2 罕見 3 深淵 4 傳說）
    up: [0, 0, 0, .05, .1],  // 每一階剋到獸王再多幾成：深淵三成五、傳說四成
    fxk: [1, 1.05, 1.15, 1.3, 1.4], // 每一階的特效強度
  },
  /* 每把武器自己的屬性，固定不變：看名字和打法排的。想換只改這裡 */
  own: {
    gun: 'fire', pan: 'fire', sled: 'fire', stick: 'fire',   // 火藥、熱鍋、火箭、烤肉
    bow: 'ice', staff: 'ice', fish: 'ice', ball: 'ice',      // 冰箭、霜、凍魚、雪球
    blade: 'poison', mochi: 'poison',                        // 切過毒菇，一刀一刀疊；黏上去越久越毒
    skate: 'bolt', kite: 'bolt',                             // 閃電手套、雷雲
    rod: 'water', whis: 'water', kettle: 'water',            // 海釣、企鵝、漩渦
    hammer: 'light', spear: 'light', lid: 'light',           // 光破冰甲最快；光矛；擦亮的鍋蓋
    axe: 'dark', twin: 'dark',                               // 血越少砍越痛；從影子裡出刀，會補愛心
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
  bonus: null, adds: [], _m: null, _x: 0, _mx: [],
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
  /* 屬性開放了沒（打倒四隻獸王） */
  on: S => !!(S.s.el && S.s.el.h),
  rank: (S, w) => typeof ABL !== 'undefined' ? ABL.rank(S, w) : 0,
  /* 這把會不會自己轉：升到罕見，或是以前就拿在手上的（舊玩家原本每把都能隨便換，所以直接就會） */
  self(S, w) { const a = S.s.el && S.s.el.a; return !!(a && a.includes(w)) || ELEM.rank(S, w) >= ELEM.K.turn; },
  /* 在場的獸王是什麼屬性，沒有就 null。打野怪的時候 sim.b 會暫時換成野怪，那時候用剛剛記的 */
  king(S) { const b = S.b; if (b && !b.info.wild) S._kel = b.info.boss && b.st !== 'dead' && !(b.st === 'enter' && !(b.t > 1)) && ELEM.of(b.info) || null; return S._kel || null; },
  /* 剋到獸王多幾成 */
  plus: (S, w) => ELEM.K.weak + ELEM.K.up[ELEM.rank(S, w)],
  pow(S, w, el) { const b = ELEM.more(S, el); return clamp(ELEM.K.fxk[ELEM.rank(S, w)] + (b && b.fx || 0), 1, ELEM.K.kMax); },
  /* 寶箱詞條（bonus）和其他零件（adds 裡的函式）加在一起，上限在 K */
  more(S, el) { const b = ELEM.bonus && ELEM.bonus(S, el); if (!ELEM.adds.length) return b; const o = { weak: b && b.weak || 0, fx: b && b.fx || 0 }; for (const f of ELEM.adds) { const q = f(S, el); if (q) { o.weak += q.weak || 0; o.fx += q.fx || 0; } } return o; },
  fresh: () => ({ h: 0, g: 8 }),
  bit: id => 1 << ELEM.list.findIndex(e => e.id === id),
  /* 舊存檔：打倒過的獸王算數 */
  old(s) { const c = s.camp || 0; let h = 0; for (let k = 0; k <= Math.min(c, 3); k++) { const N = k < c ? 12 : Math.floor((s.stage || 0) / 5), a = ELEM.nth(0, k); for (let i = 0; i < Math.min(N, 60); i++) h |= ELEM.bit(ELEM.boss(a + i)); } return { h, w: {}, g: 7 }; },
  /* 舊存檔換成新的規則，只做一次，原本的樣子整份留在 s.el0。已經玩到有屬性的人，手上每一把都直接會自己轉 */
  up8(S) {
    const s = S.s, e = s.el; if (!e || e.g === 8) return false; const had = e.h && (typeof PACE === 'undefined' || PACE.has(s, 'elem'));
    if (had) { const w = s.wl || {}, c = s.ch && Array.isArray(s.ch.b) ? s.ch.b.slice() : []; s.el0 = { h: e.h, w: { ...e.w }, g: e.g || 0, st: (w.st || []).slice(), lv: (w.lv || []).slice(), c }; e.a = S.weps().map(q => q.id); e.nt = 1; } delete e.w; delete e.nw; e.g = 8; return true;
  },
  wrap(C, k, f) { const o = C.prototype[k]; if (typeof o !== 'function') { console.warn('elements.js 找不到 ' + C.name + '.' + k); return; } C.prototype[k] = function (...a) { return f.call(this, o, a); }; },
});

/* ================= 規則 ================= */
Object.assign(Sim.prototype, {
  elHas(id) { const e = this.s.el; return !!(e && e.h & ELEM.bit(id)); },
  /* 直接送一種屬性（獸王、屬性石…），已經有了就回 false */
  elGrant(id) { const e = this.s.el || (this.s.el = ELEM.fresh()); if (!ELEM.by[id] || this.elHas(id)) return false; e.h |= ELEM.bit(id); this.ev('elNew', ELEM.by[id]); return true; },
  /* 這把現在真正生效的屬性：平常是自己的；會自己轉的，獸王在場就是剋牠的那種。省略 w = 手上這把 */
  elOf(w) { if (!ELEM.on(this)) return null; const W = w || this.wep().id, k = ELEM.king(this); return k && ELEM.self(this, W) ? ELEM.weakTo(k) : ELEM.own[W] || null; },
  /* 屬性額外造成的傷害。kind 20：不算主角親手，不會再觸發一次 */
  elHurt(d, el, at, big) {
    const b = this.b; if (b.st !== 'on' || !(d > 0)) return; if (typeof DMY !== 'undefined' && DMY.busy && this.D && this.D.tg === 2) d /= DMY.sweep(this, this.wep()); const f = b.flash, p = b.punch; ELEM._x++; ELEM._e = { el, big };
    try { this.hurt(d, at ? at[0] : MAP.beast[0] + (R() - .5) * 2, at ? at[1] : MAP.beast[1] + 2.4 * b.size, 20); } finally { ELEM._x--; ELEM._e = null; } if (this.b === b) { b.flash = Math.max(f, big ? .5 : .1); b.punch = Math.max(p, big ? .25 : 0); }
  },
  /* 主角親手打中一下：d 是這一下的傷害，回傳加成後的傷害 */
  elStrike(d) {
    const b = this.b, W = this.wep(), el = this.elOf(W.id), foe = ELEM.of(b.info), K = ELEM.K, boss = !!b.info.boss; this.elT = this.time; if (!el) return d; const k = ELEM.pow(this, W.id, el), bo = ELEM.more(this, el), q = b.e || (b.e = { burn: 0, bt: 0, tk: 0, n: 0, nt: 0, pp: 0, ch: 0, ca: 0, fr: 0, fc: 0, fz: 0, hl: 0, wt: 0, wv: 0 }), sw = BAL.chop * this.wcd(W); /* sw = 這一下算揮了幾秒，八把武器才會一樣公平 */
    d *= ELEM.mult(el, foe, boss, 0, clamp(bo && bo.weak || 0, 0, K.weakMax) + K.up[ELEM.rank(this, W.id)]); const r = ELEM.rel(el, foe); if (r) this.elR = r;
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
/* 轉屬性那一刻：獸王來了、主角在旁邊，手上這把轉成剋牠的，發一次 elTurn。中途換一把也會轉。本來就剋牠的不用轉 */
ELEM.turned = S => {
  const k = ELEM.king(S); if (!k) { S._et = null; return; } const b = S.b; if (b.info.wild || b.st !== 'on' && !(b.st === 'enter' && b.t > 1) || !ELEM.on(S) || typeof DMY !== 'undefined' && S.D && S.D.on) return; const w = S.wep().id, key = S.s.stage + '/' + w; if (S._et === key || !ELEM.self(S, w) || !ELEM.near(S.p, 1)) return;
  const was = ELEM.own[w], el = ELEM.weakTo(k), again = !!S._et; S._et = key; S.ev('elTurn', { w, el, was, same: was === el ? 1 : 0, again, foe: k });
};
/* 主角是不是在獸王場附近 */
ELEM.near = (p, far) => typeof Lay !== 'undefined' && Lay.inF ? Lay.inF(p) || dist(p.x, p.z, MAP.beast[0], MAP.beast[1]) < 13 + (far || 0) : p.z < MAP.gateZ + 2 + (far || 0);
ELEM.wrap(Sim, 'load', function (o, a) { ELEM.hookAuto(); const r = o.apply(this, a); const s = this.s; this._sp = this._kel = this._et = null;
  if (!s.el) s.el = s.kills || s.stage || s.camp ? ELEM.old(s) : ELEM.fresh();
  /* 多了水屬性以前的存檔：石頭不動。已經有屬性的，直接學會水，再送 8 顆水石 */
  else if (!(s.el.g >= 7)) { const w = ELEM.bit('water'); if (!s.el.w || typeof s.el.w !== 'object') s.el.w = {}; if (s.el.h) { s.el.h |= w; s.el.ws = 8; } else if (s.pc && s.pc.eh) s.pc.eh |= ELEM.old(s).h & w; s.el.g = 7; } return r; });
ELEM.wrap(Sim, 'step', function (o, a) { const r = o.apply(this, a), e = this.s.el; if (e && e.g !== 8) ELEM.up8(this); ELEM.turned(this); if (this._sp && this._sp.length) this.elSplash(); if (e && e.ws && typeof WILD !== 'undefined' && WILD.of) { const w = WILD.of(this), i = ELEM.list.findIndex(q => q.id === 'water'); if (w && w.st && w.st.length > i) { w.st[i] += e.ws; delete e.ws; } } return r; });
ELEM.wrap(Sim, 'migrate', function (o, a) { const e = this.s.el, q = this.s.el0, r = o.apply(this, a); if (r) { this.s.el = e; if (q) this.s.el0 = q; } return r; });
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
    /* 手上這把的小圓標：剛轉的那一下跳大再縮回來，外面一圈光 */
    mine(H, c, id, x, y, r) { const m = H.elM || (H.elM = { id, t: -9 }); if (m.id !== id) { m.id = id; m.t = H.t; } const k = clamp((H.t - m.t) / .7, 0, 1), e = ELEM.by[id]; if (k < 1) { c.save(); c.globalAlpha = 1 - k; c.strokeStyle = e.col; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.arc(x, y, r * (1 + 2.4 * k), 0, 7); c.stroke(); c.restore(); } const q = 1 - k; ELEM.badge(H, c, id, x, y, r * (1 + 1.1 * q * q * Math.cos(k * 5))); },
    /* 武器頁的一條：自己是什麼屬性、自己轉打開了沒。回傳畫完的 y */
    strip(H, c, x, y, w, S, id) {
      const e = ELEM.by[ELEM.own[id]]; if (!e || !ELEM.on(S)) return y; const on = ELEM.self(S, id), h = 46, v = on ? '多打 ' + Math.round(ELEM.plus(S, id) * 100) + '%' : ABL.RN[ELEM.K.turn] + '打開'; c.fillStyle = '#fff'; rr(c, x, y, w, h, 18); c.fill(); ELEM.badge(H, c, e.id, x + 27, y + h / 2, 15); H.T(c, '剋' + ELEM.by[ELEM.beats[e.id]].n, x + 48, y + h / 2 + 1, 15.5, INK, 'left', 900);
      H.font(c, 15.5, 900); const sw = c.measureText(v).width; H.T(c, v, x + w - 12, y + h / 2 + 1, 15.5, on ? '#0f8a72' : '#7a45d0', 'right', 900); H.fit(c, '獸王來，自己轉成剋牠的', x + 92, y + h / 2 + 1, 15, on ? INK : '#6a6590', 'left', 800, w - 92 - 22 - sw); return y + h + 8;
    },
    /* 口訣圖：箭頭指向被剋的 */
    ring(H, c, cx, y, W) {
      const L = [...ELEM.cycle, ELEM.cycle[0]], m = L.length - 1, g = Math.min(37, (W - 12) / (m + 4.1)), r = Math.min(12, g * .36), x0 = cx - g * (m + 2.8) / 2; const arr = (a, b, two) => { c.strokeStyle = c.fillStyle = '#8a82b3'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a + (two ? 5 : 0), y); c.lineTo(b - 5, y); c.stroke(); for (const [p, s] of two ? [[a, -1], [b, 1]] : [[b, 1]]) { c.beginPath(); c.moveTo(p, y); c.lineTo(p - s * 6, y - 4.5); c.lineTo(p - s * 6, y + 4.5); c.closePath(); c.fill(); } };
      L.forEach((e, i) => { ELEM.badge(H, c, e, x0 + i * g, y, r); if (i < m) arr(x0 + i * g + r + 2, x0 + (i + 1) * g - r - 2); }); const x1 = x0 + (m + 1.6) * g; ELEM.badge(H, c, 'light', x1, y, r); arr(x1 + r + 2, x1 + g * 1.25 - r - 2, 1); ELEM.badge(H, c, 'dark', x1 + g * 1.25, y, r);
    },
  });
  /* 血條：名字前面是牠的屬性，後面是牠怕什麼 */
  ELEM.wrap(Hud, 'top', function (o, a) {
    const S = this.sim, b = S.b, el = ELEM.of(b.info); if (!el || b.st === 'dead' || typeof TRIM !== 'undefined' && !b.info.boss || typeof PACE !== 'undefined' && !PACE.open(S, 'elem')) return o.apply(this, a); const H = this, fit = this.fit; let one = 0;
    this.fit = function (c, s, x, y, size, col, al, w, max, st) { if (one || s !== b.info.name) return fit.call(H, c, s, x, y, size, col, al, w, max, st); one = 1; const r = 9.5, nx = x + r * 2 + 2, m = max - r * 2 - 2 - 50, r2 = 8.5; H.font(c, size, w); const tw = Math.min(m, c.measureText(s).width); ELEM.badge(H, c, el, x + r - 1, y, r); fit.call(H, c, s, nx, y, size, col, al, w, m, st); ELEM.weakTag(H, c, el, nx + tw + 5, y, r2, ELEM.rel(S.elOf(), el) > 0); };
    try { o.apply(this, a); } finally { undo(this, 'fit'); }
  });
  /* 右邊的武器鈕（電腦）：掛上屬性小圓標。只是看的，不用按 */
  ELEM.wrap(Hud, 'bottom', function (o, a) { o.apply(this, a); const S = this.sim, c = a[0]; if (!ELEM.on(S)) return; const cur = S.wep().id; for (const W of WEAPONS) { const q = this.hits.find(k => k.id === 'w' + W.id); if (!q) continue; const el = S.elOf(W.id), on = W.id === cur, x = q.x + q.w / 2 - (on ? 25 : 18), y = q.y + q.h / 2 + (on ? 9 : 12); if (el) on ? ELEM.mine(this, c, el, x, y, 12.5) : ELEM.badge(this, c, el, x, y, 9.5); } });
  /* 武器畫面：選到的那把，卡片下面多一條屬性 */
  if (Hud.prototype.wepCard) ELEM.wrap(Hud, 'wepCard', function (o, a) { const y = o.apply(this, a), [c, ix, iw] = a, id = this.wsel; return this.sim.weps().some(q => q.id === id) ? ELEM.strip(this, c, ix, y, iw, this.sim, id) : y; });
}

/* ================= 畫面：每種屬性的動作都不一樣，武器本來的階級顏色留著 ================= */
if (typeof View !== 'undefined') {
  const css = c => '#' + c.map(v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0')).join(''), lt = (c, k) => c.map(v => v + (1 - v) * k), T6 = Math.PI * 2;
  Object.assign(ELEM, {
    /* 轉屬性：兩道光從腳邊繞著人往上轉，收到武器上亮一下，頭上跳「轉成○」。大約一秒，不停格、不擋路。本來就剋牠的只亮一下 */
    swirl(V, d, p) {
      const e = ELEM.by[d.el], far = d.again ? .75 : 1, say = d.same ? '正好剋牠！' : '轉成' + e.n + '，剋牠！', col = d.el === 'light' ? '#ffe98a' : ELEM.ink(d.el); if (!d.again || V.t - (V.elTT || -9) > 2.5) { V.elTT = V.t; V.text(p.x, 3.7, p.z, say, col, d.same ? 24 : 30, 1.35); }
      if (typeof FLO === 'undefined' || typeof PEN === 'undefined' || !PEN.on) { for (let i = 0; i < 12; i++) { const a = i / 12 * T6; V.part({ x: p.x, y: 1, z: p.z, vx: Math.cos(a) * 3, vy: 1.4 + R() * 2, vz: Math.sin(a) * 3, ...ELEM.mote(d.el), life: .6 }); } return; }
      const P = PEN.pal('el' + d.el, [0xffffff, lt(e.rgb, .12), e.rgb.map(q => q * .66)]); PEN.B = 9; FLO.ring(p.x, p.z, 2.9 * far, P, { T: .45 }); FLO.pool(p.x, p.z, 2.6 * far, P, .7, .6);
      if (!d.same) for (const s of [0, 1]) PEN.add(.72, (k, q) => { const h = Math.min(1, k / .62), h0 = clamp((k - .3) / .7, 0, 1), Q = []; for (let i = 0; i <= 14; i++) { const u = lerp(h0, h, i / 14), a = s * 3.1416 + u * 7.4, r = lerp(1.75, .35, u * u) * far; Q.push([p.x + Math.sin(a) * r, .15 + u * 2.5, p.z + Math.cos(a) * r]); } const al = k < .7 ? 1 : 1 - (k - .7) / .3, sh = u => Math.pow(Math.sin(clamp(u, .02, .98) * 3.1416), .8); PEN.ribbon(3, Q, u => .62 * sh(u), q.s, 0, P, { kind: 11, a: al * .5, x0: .2, bias: 1.4 }); PEN.ribbon(3, Q, u => .27 * sh(u), q.s + 3, 0, P, { kind: 11, a: al, x0: 1, bias: 1.8 }); });
      FLO.glow(p.x, 1.9, p.z + .4, (d.same ? 1.3 : 2.3) * far, P, { T: .3, d: d.same ? 0 : .34, l: 4 }); FLO.sparks(p.x, 1.9, p.z + .4, d.same ? 5 : 11, P, { v: 7, up: 7, w: .1, T: .55, d: d.same ? 0 : .34 }); PEN.B = 0;
    },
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
      const r = ELEM._r, el = S.elOf(), far = d.far, ang = Math.atan2(MAP.beast[0] - d.x, MAP.beast[1] - d.z), hx = far ? far.hx : d.x + Math.sin(ang) * 1.3, hz = far ? far.hz : d.z + Math.cos(ang) * 1.3, sup = far && far.sup; if (!r) o.apply(this, a); else { const tx = this.text; this.text = function (x, y, z, s, col, size, life) { if (r > 0) { if (t - (V.elW || -9) > .95) { V.elW = t; tx.call(V, hx - 2.1, 3.3, hz, '弱點！', '#fff', 23, .9); } return tx.call(V, x, y, z, s, d.cr ? '#ffe14d' : el === 'light' ? '#ffe9a0' : css(lt(ELEM.by[el].rgb, el === 'water' ? .5 : .28)), size * 1.2, life); } if (t - (V.elW || -9) > 1.3) { V.elW = t; tx.call(V, hx - 2.1, 3.1, hz, '抗性', '#cfcbe2', 18, .9); } return tx.call(V, x, y, z, s, '#b7b3cf', size * .8, life); }; try { o.apply(this, a); } finally { undo(this, 'text'); } }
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
    if (e === 'elTurn') { ELEM.swirl(V, d, p); V.wepT = t; return; }
    if (e === 'elNew') return;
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
    case 'elTurn': if (this.ok('elt', .05)) { N(2400, 5200, .1, .34, 1.4); T({ fire: 392, ice: 988, poison: 330, bolt: 784, dark: 196, light: 1175, water: 440 }[d.el] || 523, { fire: 587, ice: 1319, poison: 262, bolt: 1568, dark: 147, light: 1760, water: 740 }[d.el] || 784, .17, .26, 'triangle', .1); T(1568, 2093, .09, .22, 'sine', .3); } return;
    case 'elNew': return;
    case 'elStack': if (d === ELEM.K.stack && this.ok('elk', .5)) [220, 277, 330].forEach((f, i) => T(f, f * .7, .16, .12, 'triangle', i * .06)); return;
  }
  return o.apply(this, a);
});

/* ================= 訊息 ================= */
if (typeof Game !== 'undefined') ELEM.wrap(Game, 'on', function (o, a) {
  const [e, d] = a; o.apply(this, a); if (!this.view) return; const H = this.hud, S = this.sim;
  if (e === 'beastIn' && d.boss && d.el && H.title && (typeof PACE === 'undefined' || PACE.open(S, 'elem'))) { const far = S.b.t < 0; if (!far) H.title.a = d.name; H.title.b = (far ? d.name + '　' : '') + ELEM.by[d.el].n + '屬性，怕' + ELEM.by[ELEM.weakTo(d.el)].n + '　' + d.bars + ' 條血' + (far ? '，跟著紅箭頭走' : ''); }
  if (e === 'elNew') { if (typeof NAV !== 'undefined' && NAV.news) NAV.news(S, 'book/elem', d.id); if (this.dirty) this.dirty(); } void H;
});

/* ================= 選單：圖鑑的「屬性」頁、我的數值、收集進度（沒有 menu.js 就什麼都不做） ================= */
(globalThis.NAVQ = globalThis.NAVQ || []).push(M => {
  const boss = (S, i) => i.el !== undefined ? i.el : i.bk && i.bk.key ? ELEM.boss(+i.bk.key.slice(1)) : null;
  M.add({
    group: 'book', id: 'elem', name: '屬性', icon: 'elfire', req: S => ELEM.on(S), say: '哪把武器剋哪種獸王',
    draw(H, c, x, y, w, S) {
      const b = S.b.info, nx = !b.boss ? ELEM.next(S) : null, foe = b.boss ? { t: '現在這隻', n: b.name, el: ELEM.of(b) } : nx ? { t: '下隻獸王', n: nx.name, el: nx.el } : null;
      c.fillStyle = '#fff'; rr(c, x, y, w, 58, 16); c.fill(); ELEM.ring(H, c, x + w / 2, y + 21, Math.min(w, 380)); H.fit(c, '箭頭指的是被剋的那個。剋到獸王多打 ' + Math.round(ELEM.K.weak * 100) + '%，同屬性少打 ' + Math.round(ELEM.K.resist * 100) + '%', x + w / 2, y + 45, 12.5, '#5b5488', 'center', 700, w - 20); y += 66;
      const own = S.weps(), by = id => WEAPONS.filter(q => ELEM.own[q.id] === id), mine = S.wep();
      if (foe && foe.el) { const q = ELEM.weakTo(foe.el), W = own.filter(k => ELEM.self(S, k.id) || ELEM.own[k.id] === q), me = W.includes(mine); c.fillStyle = 'rgba(53,47,99,.94)'; rr(c, x, y, w, 50, 16); c.fill(); ELEM.badge(H, c, foe.el, x + 25, y + 25, 14); H.fit(c, foe.t + '：' + foe.n, x + 47, y + 17, 15, '#fff', 'left', 900, w - 62); H.fit(c, '怕' + ELEM.by[q].n + '，' + (me ? '手上的' + mine.name + '剋得到牠' : W.length ? '帶' + W[0].name + '最痛' : '還沒有剋牠的武器'), x + 47, y + 36, 13, me ? '#ffe28a' : '#cfc8f5', 'left', 800, w - 62); y += 58; }
      { const t = ELEM.self(S, mine.id); c.fillStyle = '#fff1c2'; rr(c, x, y, w, 50, 16); c.fill(); H.I(c, mine.icon, x + 27, y + 25, 36); H.fit(c, t ? mine.name + '會自己轉' : mine.name + '升到' + ABL.RN[ELEM.K.turn] + '就會自己轉', x + 52, y + 17, 15, INK, 'left', 900, w - 64); H.fit(c, '獸王一來，武器自己變成剋牠的屬性', x + 52, y + 36, 13, '#5b5488', 'left', 800, w - 64); y += 58; }
      /* 一種屬性一格：剋誰、特效、哪幾把武器天生就是它 */
      const cell = (e, X, Y, W) => { c.fillStyle = '#fff'; rr(c, X, Y, W, 60, 16); c.fill(); ELEM.badge(H, c, e.id, X + 30, Y + 30, 19); const L = by(e.id).filter(q => own.includes(q)), n = L.length; H.fit(c, e.n + '　剋' + ELEM.by[ELEM.beats[e.id]].n, X + 58, Y + 20, 16, INK, 'left', 900, W - 74 - n * 30); H.fit(c, e.tell(1), X + 58, Y + 42, 12.5, '#5b5488', 'left', 700, W - 68); L.forEach((q, i) => H.I(c, q.icon, X + W - 22 - (n - 1 - i) * 29, Y + 19, 26)); };
      return M.grid(H, c, x, y, w, ELEM.show, 67, cell);
    },
  });
  M.source({ id: 'elem', name: '武器屬性', icon: 'elfire', go: ['book/elem'], lv: S => S.elOf() ? 1 : 0, off: S => { const e = S.s.el; S.s.el = ELEM.fresh(); return () => { S.s.el = e; }; } });
  M.stat({ id: 'elem', name: '剋到獸王', icon: 'elfire', part: '打巨獸', say: '手上這把打到怕它的獸王，傷害乘多少', val: S => { const el = S.elOf(), b = el && ELEM.more(S, el); return el ? 1 + ELEM.plus(S, S.wep().id) + Math.min(ELEM.K.weakMax, b && b.weak || 0) : 1; }, show: v => '×' + v.toFixed(2) });
  M.bossLine((S, i) => { const el = boss(S, i); return el ? { icon: ELEM.by[el].icon, t: ELEM.by[el].n + '屬性，怕' + ELEM.by[ELEM.weakTo(el)].n } : null; });
});

/* ================= 舊玩家第一次打開：「變了這些」那個視窗多一行 ================= */
if (typeof Game !== 'undefined') ELEM.late = () => { if (ELEM._nt || typeof CALM === 'undefined' || !CALM.news) return; ELEM._nt = 1; const n = CALM.news; CALM.news = (S, H) => { const L = n(S, H), e = S.s.el; /* 視窗按掉了才算看過。calm.js 在同一格裡就會再問一次，所以在這裡看 */ if (e && e.nt && H && H._elS && H.modal !== H._elS) { delete e.nt; H._elS = null; } if (e && e.nt) { const q = L.find(q => /^武器只吃鯛魚燒/.test(q[1])); /* 列已經很多了，併在武器那一列，小手機才按得到下面的鈕 */ if (q) { q[1] = '屬性不用換，獸王來自己轉'; q[2] = '武器只吃鯛魚燒，碎晶和屬性石都換好了'; } else L.push(['elfire', '屬性不用再換了', '獸王一來，武器自己轉成剋牠的']); } return L; }; };
if (typeof Game !== 'undefined') ELEM.wrap(Game, 'step', function (o, a) { ELEM.late(); const r = o.apply(this, a), H = this.hud, m = H && H.modal; if (m && m.k === 'hello' && m.L && m.L.some(q => /^屬性不用/.test(q[1]))) H._elS = m; return r; });
