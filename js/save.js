/* 砍到天荒地凍 — （savesafe）進度碼：把存檔壓成一段文字，可以放在網址 # 後面帶走，也能當備份 */
'use strict';
const SAVE_HOME = 'https://needleapdo0610.github.io/frozen-chop/';
const SaveCode = {
  B: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  /* 預先教它認得存檔裡常見的字，進度碼會短很多。這串改了，舊的進度碼就讀不回來，所以不能改 */
  SEED: '{"v":1,"meat":1,"coin":1,"wood":1,"bone":1,"totem":1,"menu":1,"fish":[[1,1],[1,1],[1,1]],"wep":"blade","adj":1,"stage":1,"hpFrac":1,"pads":{"store":1,"furnace":1,"anvil":1,"table":1,"miner":1,"stall":1,"forest":1,"jack":1,"smith":1,"courier":1,"gun":1,"hauler":1,"street":1,"stoker":1,"cashier":1,"porter":1,"gong":1,"market":1,"tower":1,"runner":1,"waiter":1,"pond":1,"wheel":1,"fisher":1,"cata":1,"butler":1},"paid":{},"up":{"dmg":1,"adm":1,"axe":1,"bag":1,"grow":1,"mag":1,"spd":1,"val":1,"aspd":1,"price":1,"crit":1,"lure":1,"acnt":1,"cleave":1,"heat":1,"combo":1,"ahp":1,"smelt":1,"nport":1,"gongt":1,"ncol":1,"wspd":1,"spike":1,"wcap":1,"gspd":1,"njack":1,"php":1,"arate":1,"pdog":1,"bowd":1,"bows":1,"nmine":1,"multi":1,"agun":1,"nhaul":1,"pseal":1,"nserve":1,"rod":1,"catd":1,"ncour":1,"nsmith":1,"pfox":1,"pbear":1,"powl":1},"perk":{},"pot":1,"stock":{"ore":1,"fin":1,"ain":1,"blade":1,"tbl":1,"raw":1,"dish":1,"cnt":1,"cash":1,"fuel":1},"fighters":1,"made":1,"sold":1,"kills":1,"camp":1,"best":1,"time":1,"earned":1,"bonesEver":1,"rate":{"m":1,"c":1,"w":1},"shop":[{"o":1,"h":1,"l":1,"st":1,"cash":1},{"o":1,"h":1,"l":1,"st":1,"cash":1},{"o":1,"h":1,"l":1,"st":1,"cash":1}],"star":1,"rank":1,"pick":1,"boon":{"twin":1,"bone":1,"crit":1,"gong":1,"wood":1,"work":1,"dmg":1,"spd":1},"qs":[{"k":"cash","n":1,"a":1},{"k":"fish","n":1,"a":1},{"k":"tree","n":1,"a":1}],"miss":1,"trait":1,"work":{"hall":{"l":1,"p":{}},"cold":{"l":1,"p":{}},"dock":{"l":1,"p":{}},"saw":{"l":1,"p":{}},"lodge":{"l":1,"p":{}},"altar":{"l":1,"p":{"meat":1,"coin":1,"wood":1}}},"hv":1,"set":{"snd":true,"auto":true},"seen":{},"t":1,"offer":null,"mig":1}',
  sum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).padStart(7, '0'); },
  /* LZW：不靠瀏覽器的壓縮功能，舊手機也讀得回來。每個代碼 12 位元 = 兩個字母 */
  dict() { if (this._d) return this._d; const M = new Map(), L = []; for (let i = 0; i < 128; i++) { const c = String.fromCharCode(i); M.set(c, i); L.push(c); } for (let r = 0, w = ''; r < 2; r++) for (const ch of this.SEED) { const c = w + ch; if (M.has(c)) { w = c; continue; } M.set(c, L.length); L.push(c); w = ch; } return this._d = { M, L }; },
  pack(t) {
    const B = this.B, D = new Map(this.dict().M); let n = D.size, w = '', out = ''; const put = c => { out += B[c >> 6] + B[c & 63]; };
    for (const ch of t) { const c = w + ch; if (D.has(c)) { w = c; continue; } put(D.get(w)); if (n < 4096) D.set(c, n++); w = ch; } if (w) put(D.get(w)); return out;
  },
  unpack(s) {
    const B = this.B, L = this.dict().L.slice(); let p = '', out = '';
    for (let i = 0; i + 1 < s.length; i += 2) { const c = B.indexOf(s[i]) * 64 + B.indexOf(s[i + 1]); let e = L[c]; if (e === undefined) { if (c !== L.length || !p) throw Error('bad'); e = p + p[0]; } out += e; if (p && L.length < 4096) L.push(p + e[0]); p = e; } return out;
  },
  /* 長的存檔改用這個：先猜下一個字再記差多少，比上面短三成。只用整數，每支手機算出來都一樣。開頭放一個「_」，舊的寫法不會出現 */
  Tight: {
    tab() {
      if (this.St) return; const t = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4024, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094]; const Q = new Int32Array(4096), S = new Int32Array(4096);
      for (let i = 0; i < 4096; i++) { const d = i - 2048, w = d & 127, k = (d >> 7) + 16; Q[i] = Math.max(1, (t[k] * (128 - w) + t[k + 1 > 32 ? 32 : k + 1] * w + 64) >> 7); } let p = 0; for (let x = 0; x < 4096; x++) { for (let i = p; i <= Q[x]; i++) S[i] = x - 2048; p = Math.max(p, Q[x] + 1); } for (let i = p; i < 4096; i++) S[i] = 2047; this.Sq = Q; this.St = S;
    },
    model() {
      this.tab(); const N = 5, St = this.St, Sq = this.Sq, T = [], C = [], W = new Int32Array(N * 128).fill(22938), x = new Int32Array(N), ix = new Int32Array(N), h = new Int32Array(N); for (let i = 0; i < N; i++) { T.push(new Uint16Array(65536).fill(2048)); C.push(new Uint8Array(65536)); } let a = 0, b = 0, d = 0, e = 0, ctx = 1, n = 0;
      return {
        p() { let s = 0; const w = ctx * N; for (let i = 0; i < N; i++) { const j = Math.imul(h[i] + Math.imul(ctx, 0x9E3779B1), 0x2545F491) >>> 16; ix[i] = j; x[i] = St[T[i][j]]; s += x[i] * W[w + i]; } return Sq[Math.max(-2047, Math.min(2047, Math.trunc(s / 65536))) + 2048]; },
        up(y, p) { const er = ((y << 12) - p) * 2, w = ctx * N; for (let i = 0; i < N; i++) { const j = ix[i], c = C[i][j], t = T[i][j]; W[w + i] += Math.trunc(x[i] * er / 1024); T[i][j] = t + Math.trunc(((y ? 4095 : 0) - t) / (c < 2 ? 2 : c < 5 ? 4 : c < 12 ? 8 : 16)); if (c < 255) C[i][j] = c + 1; }
          ctx = ctx << 1 | y; if (++n < 7) return; const f = e; e = d; d = b; b = a; a = ctx & 127; ctx = 1; n = 0; h[1] = Math.imul(a, 0x9E3779B1); h[2] = Math.imul(a | b << 7, 0x9E3779B1); h[3] = Math.imul(a | b << 7 | d << 14, 0x85EBCA6B); h[4] = Math.imul((a | b << 7 | d << 14 | e << 21) ^ Math.imul(f, 77777), 0xC2B2AE35); },
      };
    },
    prime(m, s) { for (let i = 0; i < s.length; i++) for (let k = 6, v = s.charCodeAt(i); k >= 0; k--) m.up(v >> k & 1, m.p()); },
    pack(t, B, seed) {
      const m = this.model(); this.prime(m, seed); let lo = 0, hi = 4294967295; const by = []; t += '\0';
      for (let i = 0; i < t.length; i++) for (let k = 6, v = t.charCodeAt(i); k >= 0; k--) { const y = v >> k & 1, p = m.p(), mid = lo + Math.floor((hi - lo) * p / 4096); if (y) hi = mid; else lo = mid + 1; m.up(y, p); while (Math.floor(lo / 16777216) === Math.floor(hi / 16777216)) { by.push(Math.floor(hi / 16777216)); lo = lo % 16777216 * 256; hi = hi % 16777216 * 256 + 255; } }
      for (let k = 1, u = 16777216; k < 5; k++, u /= 256) { const v = Math.floor(hi / u) * u; if (v >= lo) { for (let z = 16777216; z >= u; z /= 256) by.push(Math.floor(v / z) % 256); break; } } /* 收尾：剩下的範圍裡最短的那個數 */ let o = '_', q = 0, n = 0; for (const v of by) { q = q << 8 | v; n += 8; while (n >= 6) { n -= 6; o += B[q >> n & 63]; } q &= 63; } if (n) o += B[q << 6 - n & 63]; return o;
    },
    unpack(s, B, seed) {
      const m = this.model(); this.prime(m, seed); const by = []; let q = 0, n = 0; for (let i = 1; i < s.length; i++) { q = q << 6 | B.indexOf(s[i]); n += 6; if (n >= 8) { n -= 8; by.push(q >> n & 255); q &= 255; } } let lo = 0, hi = 4294967295, x = 0, j = 0, out = ''; const nx = () => j < by.length ? by[j++] : (j++, 0); for (let i = 0; i < 4; i++) x = x * 256 + nx();
      for (; ;) { let c = 0; for (let k = 0; k < 7; k++) { const p = m.p(), mid = lo + Math.floor((hi - lo) * p / 4096), y = x <= mid ? 1 : 0; if (y) hi = mid; else lo = mid + 1; m.up(y, p); c = c << 1 | y; while (Math.floor(lo / 16777216) === Math.floor(hi / 16777216)) { lo = lo % 16777216 * 256; hi = hi % 16777216 * 256 + 255; x = x % 16777216 * 256 + nx(); } } if (!c) return out; if (j > by.length + 8 || out.length > 2e5) throw Error('bad'); out += String.fromCharCode(c); }
    },
  },
  encode(st) { const j = JSON.stringify(st, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Number(v.toPrecision(7)) : v).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), t = this.pack(j); let b = t; if (t.length > 3400) { try { const q = this.Tight.pack(j, this.B, this.SEED); if (q.length < t.length && this.Tight.unpack(q, this.B, this.SEED) === j) b = q; } catch (e) { b = t; } } /* 壓完馬上解一次，一模一樣才用 */ return 'CHOP1.' + b + '.' + this.sum(b); },
  link(st) { return SAVE_HOME + '#' + this.encode(st); },
  /* 讀進度碼：整條網址、前後夾雜文字、被斷行都可以；壞掉或少一截回傳 null */
  open(txt) {
    const m = /CHOP1\.([A-Za-z0-9_-]+)\.([a-z0-9]{7})/.exec(String(txt || '').replace(/\s+/g, '')); if (!m || this.sum(m[1]) !== m[2]) return null;
    try { return JSON.parse(m[1][0] === '_' ? this.Tight.unpack(m[1], this.B, this.SEED) : this.unpack(m[1])); } catch (e) { return null; }
  },
  decode(txt) { try { return this.check(this.open(txt)); } catch (e) { return null; } },
  /* 先在旁邊試跑一下，確定開得起來才算數 */
  check(st) {
    if (!st || st.v !== 1 || !Number.isFinite(st.stage) || !st.pads || !st.up) return null; const s = new Sim(JSON.parse(JSON.stringify(st))); for (let i = 0; i < 20; i++) s.step(1 / 30, { x: 0, z: 0 });
    for (const v of [s.s.meat, s.s.coin, s.s.wood, s.s.bone, s.b.hp, s.b.max]) if (!Number.isFinite(v)) return null; return st;
  },
  info(st) { const m = Math.floor((st.time || 0) / 60); return { beast: '第 ' + (st.stage + 1) + ' 隻', kills: '總共打倒 ' + fmt(st.kills || 0) + ' 隻', camp: '第 ' + ((st.camp || 0) + 1) + ' 座營地', time: m >= 60 ? '玩了 ' + Math.floor(m / 60) + ' 小時 ' + m % 60 + ' 分' : '玩了 ' + m + ' 分鐘' }; },
};
/* 進度備份與搬家的視窗。cfg：get 目前進度、use 換成這份、prev 上一份、home 是不是在新網址 */
class SaveBox {
  constructor(root, cfg) { this.r = root; this.c = cfg; this.open = false; root.addEventListener('click', (e) => { if (e.target === root) this.close(); }); }
  close() { const f = this.after; this.after = null; if (f) f(); this.open = false; this.r.hidden = true; this.r.textContent = ''; if (this.c.closed) this.c.closed(); }
  el(t, cls, txt) { const e = document.createElement(t); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  btn(txt, fn, cls = '') { const b = this.el('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
  card(st, head, on) { const i = SaveCode.info(st), d = this.el('div', 'sv-card' + (on ? ' on' : '')); d.append(this.el('span', 'sv-h', head), this.el('b', '', i.beast), this.el('span', '', i.camp + '，' + i.kills), this.el('span', '', i.time)); return d; }
  page(title, ...kids) { const b = this.el('div', 'sv-box'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', title); b.append(this.el('h2', '', title), ...kids); this.r.textContent = ''; this.r.append(b); this.r.hidden = false; this.open = true; }
  copy(text, note, ok) {
    const ta = this.el('textarea', 'sv-code'); ta.readOnly = true; ta.value = text; ta.rows = 3; ta.setAttribute('aria-label', '帶著進度的網址'); ta.addEventListener('focus', () => ta.select()); const old = this.r.querySelector('.sv-code[readonly]'); if (old) old.remove();
    const done = () => { note.textContent = '複製好了'; if (ok) ok(); }, manual = () => { note.after(ta); ta.focus(); ta.select(); let did = false; try { did = document.execCommand('copy'); } catch (e) { did = false; } if (did && ok) ok(); note.textContent = did ? '複製好了' : '這裡不能自動複製。按住下面的文字，選「全選」再「拷貝」'; };
    try { navigator.clipboard.writeText(text).then(done, manual); } catch (e) { manual(); }
  }
  /* 經濟改版前的備份 */
  olds() { return (this.c.befores ? this.c.befores() : []).map(b => this.btn('拿回換算前的備份（' + SaveCode.info(b).beast + '，' + SaveCode.info(b).time + '）', () => this.ask(b, '換算前的備份'))); }
  main() {
    const st = this.c.get(), url = SaveCode.link(st), note = this.el('p', 'sv-note', ''); note.setAttribute('aria-live', 'polite');
    if (!this.c.home && this.c.icon) { // 從主畫面圖示打開：連結會開到瀏覽器，那邊的進度跟圖示是分開的，所以教他貼進新圖示
      const ol = this.el('ol', 'sv-ol'); for (const s of ['按下面的「複製帶著進度的網址」。', '貼到 Safari 打開，按「用這份進度」，再按分享 →「加入主畫面」。', '從新的圖示打開。進度沒跟過來的話，按右上角齒輪 →「進度備份」，貼上同一個網址，按「讀取」。']) ol.append(this.el('li', '', s));
      this.page('現在就把進度搬走', this.el('p', 'sv-warn', 'iPhone 上，關掉這個頁面或 App，這裡的進度可能會被清掉。請現在就搬，搬好之前先不要關。'), this.card(st, '你現在的進度', 1), ol, this.btn('複製帶著進度的網址', () => this.copy(url, note), 'sv-go'), note, this.btn('先不搬', () => this.close(), 'sv-x')); return;
    }
    if (!this.c.home) {
      const a = this.el('a', 'sv-go', '帶著進度打開新網址'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
      this.page('現在就把進度搬走', this.el('p', 'sv-warn', 'iPhone 上，關掉這個頁面或 App，這裡的進度可能會被清掉。請現在就搬，搬好之前先不要關。'), this.card(st, '你現在的進度', 1), a, this.el('p', '', '打開後按「用這份進度」就搬好了。'), this.el('p', 'sv-sub', '按了沒反應，就複製網址，貼到 Safari 或 Chrome 打開：'), this.btn('複製帶著進度的網址', () => this.copy(url, note)), note, ...this.olds(), this.btn('先不搬', () => this.close(), 'sv-x')); return;
    }
    const ta = this.el('textarea', 'sv-code'); ta.rows = 3; ta.placeholder = this.c.cloud ? '救援碼，或備份的網址' : '把備份的網址貼在這裡'; ta.setAttribute('aria-label', this.c.cloud ? '貼上救援碼或備份' : '貼上備份'); const bad = this.el('p', 'sv-note bad', ''); bad.setAttribute('aria-live', 'polite');
    const cl = this.c.cloud; if (cl && cl.other) { this.conflict(); return; } if (cl && !cl.on && !st.kills && !st.stage) { this.page('拿回之前的進度', this.el('p', '', '貼上救援碼，或備份的網址：'), ta, this.btn('讀取', () => this.take(ta.value, bad), 'sv-go'), bad, ...(this.older().length ? [this.btn('更早的備份', () => this.past())] : []), this.el('p', '', '第一次玩不用理它，進度會自動存。'), this.btn('關閉', () => this.close(), 'sv-x')); return; }
    const kids = [this.card(st, '你現在的進度', 1), ...(cl ? this.cloudPart(cl, st) : []), ...(cl ? [this.btn('複製完整備份（不靠雲端）', () => this.copy(url, note)), note] : [this.btn('複製備份', () => this.copy(url, note), 'sv-go'), note]), ...(cl ? [] : [this.el('p', '', this.c.icon ? '貼到 LINE 或備忘錄存起來。要拿回來的時候，在圖示裡的這個畫面貼上，按「讀取」。刪掉圖示會連進度一起刪掉，先備份再刪。' : '貼到 LINE 或備忘錄存起來。之後打開那個網址，就能拿回這份進度，換手機也可以。')]), ...(this.c.icon || (cl && cl.on) ? [] : [this.el('p', '', 'Safari 可能會清掉一週沒打開的網站資料。加入主畫面玩，或常常備份，比較保險。')]), this.el('p', 'sv-sub', cl ? '有救援碼或備份，貼在這裡讀回來：' : '有備份要讀回來：'), ta, this.btn('讀取', () => { this.take(ta.value, bad); }), bad]; if (cl && cl.s.old) kids.push(this.el('p', '', '之前的救援碼：' + Rescue.show(cl.s.old)));
    if (this.older().length || (cl && cl.on)) kids.push(this.btn('更早的備份', () => this.past())); if (cl && cl.on) kids.push(this.btn('關掉雲端存檔', () => { cl.stop(); this.main(); }, 'sv-x')); kids.push(...this.olds()); kids.push(this.btn('關閉', () => this.close(), 'sv-x')); this.page(cl ? '雲端存檔' : '進度備份', ...kids);
  }
  /* 貼上來的東西：完整備份或救援碼都認得 */
  take(v, bad) { const cl = this.c.cloud, s = SaveCode.decode(v), rc = cl && !s && v.indexOf('CHOP1') < 0 ? Rescue.read(v) : null; if (s) this.ask(s, '備份的進度'); else if (rc) this.fetch(rc, bad); else bad.textContent = v.trim() ? '這段不完整或打錯了，請重新複製一次。你的進度沒有變。' : cl ? '先把救援碼貼上來' : '先把備份貼上來'; }
  /* 遊戲自己留在這支手機的備份，一樣的只列一次 */
  older() { const now = this.c.get(), o = [], had = new Set([now.kills + '/' + Math.floor(now.time / 60)]); const pv = this.c.prev(), L = Keep.list(); if (pv) L.push({ st: pv, why: '換掉之前', t: pv.t }); for (const q of L) { const k = q.st.kills + '/' + Math.floor(q.st.time / 60); if (had.has(k)) continue; had.add(k); o.push(q); } return o; }
  row(q) { const i = SaveCode.info(q.st), b = this.btn('', () => this.ask(q.st, '備份的進度'), 'sv-row'); b.append(this.el('b', '', i.beast), this.el('span', '', i.camp + '，' + i.time), this.el('span', '', q.why + (q.t ? '，' + Keep.ago(q.t) : ''))); return b; }
  past() {
    const L = this.older(), cl = this.c.cloud, n = this.el('p', 'sv-note', ''); n.setAttribute('aria-live', 'polite');
    const kids = [this.el('p', '', L.length ? '遊戲自己留的。選一份接著玩，現在這份會先收起來，還能換回來。' : '這裡還沒有更早的備份。'), ...L.slice(0, 8).map(q => this.row(q))];
    if (cl && cl.on) { const b = this.btn('找雲端的舊備份', async () => { b.disabled = true; n.textContent = '正在找…'; const r = await cl.past(); if (!this.open || !b.isConnected) return; n.textContent = r.length ? '雲端找到 ' + r.length + ' 份：' : '雲端還沒有更早的備份。'; for (const q of r) b.before(this.row(q)); b.remove(); }); kids.push(n, b); } kids.push(this.btn('回上一頁', () => this.main(), 'sv-x')); this.page('更早的備份', ...kids);
  }
  /* 主要的存檔壞了，已經自動換成最近的備份 */
  recovered(g) { this.page('進度救回來了', this.card(this.c.get(), '接著從這裡玩', 1), this.el('p', '', g.from === 'mirror' ? '瀏覽器清掉了原本的存檔，這是另外留的那一份。' : '原本的存檔打不開，換成' + (g.t ? Keep.ago(g.t) : '最近') + '的備份。原本那份也還留著，沒有刪。'), this.btn('繼續玩', () => this.close(), 'sv-go'), this.btn('看其他備份', () => this.past())); }
  /* 這個瀏覽器不給存 */
  noStore() {
    const n = this.el('p', 'sv-note', ''); n.setAttribute('aria-live', 'polite'); const st = this.c.get(), has = st.kills || st.stage, cl = this.c.cloud, on = cl && cl.on;
    this.page('這裡存不了進度', this.el('p', 'sv-warn', '這個瀏覽器不讓遊戲存檔，關掉頁面進度就沒了。'), this.el('p', '', '常見的原因是無痕模式，或手機空間滿了。用一般分頁打開就能存。'), ...(on ? [this.el('p', '', '現在的進度有傳到雲端，先把救援碼存好：'), this.el('p', 'sv-key', Rescue.show(cl.code)), this.btn('複製救援碼', () => this.copy(Rescue.text(cl.code), n), 'sv-go')] : has ? [this.btn('複製完整備份', () => this.copy(SaveCode.link(this.c.get()), n), 'sv-go')] : []), n, this.btn(has ? '繼續玩' : '先這樣玩', () => this.close(), has ? 'sv-x' : 'sv-go'));
  }
  /* 進度算出來不正常，所以沒有寫進去 */
  oddSave() { this.page('剛剛的進度存不進去', this.el('p', '', '遊戲算出不正常的數字，所以沒有蓋掉上一次的存檔。重新整理就會從上一次接著玩。'), this.btn('重新整理', () => location.reload(), 'sv-go'), this.btn('先不要', () => this.close(), 'sv-x')); }
  /* 在 LINE、IG 這些 App 裡面打開。LINE 和 Android 按一下就能跳出去；iPhone 上其他 App 會擋，所以直接教手動的做法。
     視窗開著時，網址後面先掛上進度，用選單的「用瀏覽器開啟」也帶得走；關掉視窗就拿掉，免得分享出去 */
  outside(app) {
    const cl = this.c.cloud, st = this.c.get(), has = !!(st.kills || st.stage), n = this.el('p', 'sv-note', ''), jump = app.name === 'LINE' || !app.ios; let sent = false; n.setAttribute('aria-live', 'polite');
    const url = () => !has ? SAVE_HOME : cl && cl.on && sent ? Rescue.link(cl.code) : SaveCode.link(this.c.get()), a = this.el('a', 'sv-go', '用 ' + app.to + ' 打開'), tag = h => { try { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) { /* 無妨 */ } };
    const set = () => { const u = url(); a.href = Keep.out(app, u); if (has) tag(u.split('#')[1]); }; a.rel = 'noopener'; const cp = this.btn(has ? '複製帶著進度的網址' : '複製網址', () => this.copy(url(), n), jump ? '' : 'sv-go');
    const where = app.name ? '你在 ' + app.name + ' 裡面打開了遊戲。' : '你在別的 App 裡面打開了遊戲。', how = '按畫面角落的「⋯」或分享鈕，選「用瀏覽器開啟」' + (has ? '，進度會跟過去。' : '。');
    this.page('換到 ' + app.to + ' 玩', this.el('p', 'sv-warn', where + '這裡的進度跟 ' + app.to + ' 分開，也比較容易被清掉。'), ...(has ? [this.card(st, '這份會一起帶過去', 1)] : []), ...(jump ? [a, this.el('p', '', '按了沒反應：' + how)] : [this.el('p', '', how), this.el('p', '', '找不到的話，複製網址，貼到 ' + app.to + ' 打開。')]), cp, n, this.btn(has ? '繼續在這裡玩' : '先在這裡玩', () => this.close(), 'sv-x'));
    this.after = () => { if (has) tag(''); }; set(); if (has && cl && cl.on) cl.push(2).then(ok => { sent = !!ok || cl.fresh(); if (this.after) set(); });
  }
  /* 第一次從主畫面圖示打開，這裡是空的 */
  icon() {
    const ta = this.el('textarea', 'sv-code'), bad = this.el('p', 'sv-note bad', ''); ta.rows = 2; ta.placeholder = '救援碼，或備份的網址'; ta.setAttribute('aria-label', '貼上救援碼或備份'); bad.setAttribute('aria-live', 'polite');
    this.page('之前玩過嗎？', this.el('p', '', '主畫面圖示的進度跟瀏覽器分開。玩過的話，回瀏覽器按設定的「雲端存檔」，複製救援碼貼在這裡。'), ta, this.btn('讀取', () => this.take(ta.value, bad), 'sv-go'), bad, this.btn('第一次玩，直接開始', () => this.close()));
  }
  /* 玩了一陣子，挑安靜的時候給一次 */
  code() {
    const cl = this.c.cloud, n = this.el('p', 'sv-note', ''), k = this.el('p', 'sv-key', Rescue.show(cl.code)); n.setAttribute('aria-live', 'polite'); k.setAttribute('aria-label', '救援碼');
    this.page('你的進度有備份了', this.card(this.c.get(), '已經自動存到雲端', 1), this.el('p', '', '換手機，或瀏覽器資料被清掉，輸入這個救援碼就能接著玩：'), k, this.btn('複製救援碼', () => this.copy(Rescue.text(cl.code), n, () => { cl.s.cp = 1; cl.keep(); n.textContent = '複製好了，貼到 LINE 或備忘錄存起來'; }), 'sv-go'), n, this.el('p', '', '自己留著就好。拿到碼的人能讀也能蓋掉這份進度。'), this.el('p', '', '雲端只存遊戲進度，沒有你的名字、帳號或位置。'), this.btn('繼續玩', () => this.close(), 'sv-x'));
  }
  /* 在舊網址一打開就先說清楚：這裡的進度可能會被清掉 */
  hello() {
    const st = this.c.get(); if (st.kills || st.stage) { this.main(); return; }
    const a = this.el('a', 'sv-go', '到新網址玩'); a.href = SAVE_HOME; a.target = '_blank'; a.rel = 'noopener';
    this.page('請到新網址玩', this.el('p', 'sv-warn', '這個頁面在 iPhone 上關掉後，進度可能會被清掉。新網址是同一個遊戲，進度會留著。'), a, this.el('p', '', '按了沒反應，就用 Safari 或 Chrome 打開 needleapdo0610.github.io/frozen-chop'), this.btn('先在這裡試玩', () => this.close(), 'sv-x'));
  }
  /* 雲端存檔的那一塊：還沒開就一顆按鈕，開了就是救援碼 */
  cloudPart(cl, st) {
    const n = this.el('p', 'sv-note', ''); n.setAttribute('aria-live', 'polite');
    if (!cl.on) {
      if (!(st.kills >= 1)) return []; const held = cl.held(); const b = this.btn('開雲端存檔，拿救援碼', async () => { b.disabled = true; n.textContent = '正在傳到雲端…'; const ok = await cl.start(); if (!this.open) return; if (ok) this.main(); else { b.disabled = false; n.textContent = cl.held() ? '雲端今天滿了，明天會自己再試。你的進度還在這裡，沒有變。' : '連不上雲端，等一下再試。你的進度還在這裡，沒有變。'; } }, 'sv-go');
      return [this.el('p', '', held ? '雲端今天滿了，明天會自己再試。進度照常存在這裡。' : '進度會自動傳到雲端。瀏覽器的資料被清掉，或換手機、換電腦，輸入救援碼就能拿回來。只存遊戲進度，沒有你的名字、帳號或位置。'), b, n];
    }
    const m = Math.floor((Date.now() - (cl.s.at || 0)) / 6e4), k = this.el('p', 'sv-key', Rescue.show(cl.code)); k.setAttribute('aria-label', '救援碼');
    return [k, this.btn('複製救援碼', () => this.copy(Rescue.text(cl.code), n, () => { cl.s.cp = 1; cl.keep(); n.textContent = '複製好了，貼到 LINE 或備忘錄存起來'; }), 'sv-go'), n, this.el('p', '', '拿到這個碼的人都能讀取和覆蓋這份進度，不要公開貼出來。'), this.el('p', '', cl.held() ? '雲端今天滿了，明天會自己接著傳。進度照常存在這裡。' : cl.st === 'fail' ? '這次沒傳到雲端，等一下會自己再試。進度還在這裡。' : '離開遊戲和每隔一陣子會自動傳。上次：' + (m < 1 ? '剛剛' : Keep.ago(cl.s.at)))];
  }
  /* 用救援碼到雲端拿，拿到一樣先比較再換 */
  async fetch(code, note, auto) {
    if (note) note.textContent = '正在找…'; else this.page('正在找你的進度', this.el('p', '', '從雲端讀取中…'), this.btn('先不要', () => { if (auto) this.c.cloud.drop(); this.close(); }, 'sv-x')); const mark = this.r.firstChild, g = await this.c.cloud.read(code); if (!this.open || this.r.firstChild !== mark) return;
    if (!g.err && auto) { this.c.use(g.st, true, { code, got: g }); this.done(g.st); return; } if (!g.err) { this.ask(g.st, '雲端的進度', { code, got: g }); return; } if (g.err === 'bad') { const old = await this.c.cloud.past(code); if (!this.open || this.r.firstChild !== mark) return; if (old.length) { this.ask(old[0].st, '雲端更早的備份'); return; } } const t = { none: '找不到這個救援碼。看看有沒有少一個字。你這裡的進度沒有變。', net: '連不上雲端，等一下再試。你這裡的進度沒有變。', bad: '雲端這份進度讀不出來。你這裡的進度沒有變。', full: '雲端今天滿了，明天再試。你這裡的進度沒有變。' }[g.err]; if (note) note.textContent = t; else this.page('沒有讀到進度', this.el('p', '', t), this.btn('再試一次', () => this.fetch(code, null, auto), 'sv-go'), this.btn(auto ? '先從頭玩' : '關閉', () => { if (auto) this.c.cloud.drop(); this.close(); }, 'sv-x'));
  }
  /* 同一個碼，別的裝置也玩過：兩份並排，玩家自己選，不會偷偷蓋掉 */
  conflict() {
    const cl = this.c.cloud, o = cl.other, st = this.c.get(), more = Math.floor(st.kills) >= o.k, n = this.el('p', 'sv-note bad', ''); n.setAttribute('aria-live', 'polite');
    this.page('雲端有另一份進度', this.el('p', '', '同一個救援碼在別的裝置也玩過，要用哪一份？'), this.card(o.st, '雲端的進度', !more), this.card(st, '這裡現在的進度', more), this.btn('用雲端的', () => { this.c.use(o.st, false, { code: cl.code, got: o }); this.done(o.st); }, more ? '' : 'sv-go'),
      this.btn('留這裡的', async () => { n.textContent = '正在傳到雲端…'; const r = await cl.mineWins(); if (!this.open) return; if (r) this.main(); else n.textContent = '連不上雲端，等一下再試。兩份進度都沒有變。'; }, more ? 'sv-go' : ''), n, this.el('p', '', more ? '選「用雲端的」，這裡的會先收起來，之後還能換回來。選「留這裡的」，雲端那份會換成這一份。' : '選「用雲端的」，這裡的會先收起來，之後還能換回來。選「留這裡的」，會拿到新的救援碼，雲端那份不動。'), this.btn('先不選', () => this.close(), 'sv-x'));
  }
  ask(st, head, src) {
    const now = this.c.get(), fresh = !now || (!now.kills && !now.stage && !(now.time > 20)), kids = [this.card(st, head, 1)]; if (!fresh) kids.push(this.card(now, '這裡現在的進度')); kids.push(this.btn('用這份進度', () => { this.c.use(st, fresh, src); this.done(st, fresh); }, 'sv-go'));
    if (!fresh) kids.push(this.el('p', '', '現在的進度會先收起來，到設定的「' + (this.c.cloud ? '雲端存檔' : '進度備份') + '」按「更早的備份」就能換回來。')); kids.push(this.btn(fresh ? '不要，從頭玩' : '不要，留現在的', () => this.close(), 'sv-x')); this.page('要用這份進度嗎？', ...kids);
  }
  done(st) { this.page(this.c.cloud ? '拿回來了' : '搬好了', this.card(st, '接著從這裡玩', 1), ...(this.c.ios ? [this.el('p', '', '想放到主畫面：現在按分享 →「加入主畫面」。圖示裡沒看到進度的話，到設定的「進度備份」貼上同一個網址。')] : []), this.btn('開始玩', () => this.close(), 'sv-go')); }
  bad() { this.page('這份進度讀不到', this.el('p', '', '網址可能少了一截。請回到原本的遊戲，重新按一次「帶著進度打開新網址」，或用「複製」的方式。你這裡的進度沒有變。'), this.btn('知道了', () => this.close(), 'sv-go')); }
}
