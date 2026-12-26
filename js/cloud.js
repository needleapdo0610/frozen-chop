/* 砍到天荒地凍 — （savesafe）雲端存檔：一個救援碼對一份進度，放在 Firestore。
   project 空白就整個關掉。瀏覽器裡的存檔永遠是主角，雲端連不上也照樣能玩 */
'use strict';
const CLOUD = { project: 'mosuplayground', base: 'https://firestore.googleapis.com/v1/' };
const Rescue = {
  A: '0123456789ABCDEFGHJKMNPQRSTVWXYZ', // 不用 I L O U，抄寫時不會看錯
  make() { const b = new Uint8Array(20); crypto.getRandomValues(b); let s = ''; for (const v of b) s += this.A[v & 31]; return s; },
  show(c) { return c.replace(/(.{4})(?=.)/g, '$1-'); },
  link(c) { return SAVE_HOME + '#R-' + this.show(c); },
  text(c) { return '《砍到天荒地凍》救援碼（自己留著，不要給別人）\n' + this.show(c) + '\n打開就能拿回進度：' + this.link(c); },
  /* 從救援碼算出另外兩個碼，放比較舊的備份。知道救援碼就找得到，不用多記 */
  side(c, i) { let o = ''; for (let k = 0; k < 20; k++) { let h = 2166136261 ^ i * 7919 ^ k * 104729; const t = c + i + '/' + k; for (let r = 0; r < 2; r++) for (let j = 0; j < t.length; j++) { h = Math.imul(h ^ t.charCodeAt(j), 16777619); h ^= h >>> 13; } o += this.A[h >>> 27]; } return o; },
  /* 整段文字、網址、小寫、少了橫線、O 打成 0 都認得；認不出來回傳 null */
  read(t) {
    t = String(t || ''); const f = s => { const c = s.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); return c.length === 20 && !/U/.test(c) ? c : null; };
    const m = /#R-((?:[0-9A-Za-z]{4}-?){5})(?![0-9A-Za-z])/.exec(t) || /(?:^|[^0-9A-Za-z-])((?:[0-9A-Za-z]{4}[-\s]?){4}[0-9A-Za-z]{4})(?![0-9A-Za-z])/.exec(t); return m ? f(m[1]) : null;
  },
};
/* cfg：get 目前進度、mine 這個分頁能不能存、store 讀寫小紀錄、changed 狀態變了 */
class Cloud {
  constructor(cfg) { this.c = cfg; const s = cfg.store.get() || {}; this.s = s; this.busy = false; this.st = s.c ? 'idle' : 'off'; this.last = s.at || 0; this.wait = Cloud.pace(); this.other = null; }
  get on() { return !!this.s.c; } get code() { return this.s.c || null; }
  keep() { this.c.store.set(this.s); if (this.c.changed) this.c.changed(); }
  set(st) { this.st = st; if (this.c.changed) this.c.changed(); }
  /* 免費額度一天有上限。用完就停到美國太平洋時間的午夜（台灣下午四點）之後，再錯開一段，不會大家同時擠 */
  held() { const h = this.s.hold || 0, now = Date.now(); return h > now && h - now < 10e7; }
  rest() { const d = 864e5, now = Date.now(), at = Math.floor((now - 288e5) / d) * d + d + 288e5; this.s.hold = at + Math.random() * 54e5; this.keep(); }
  /* 今天傳了幾次：傳得越多，間隔拉得越長 */
  many() { const d = Math.floor(Date.now() / 864e5); if (this.s.dd !== d) { this.s.dd = d; this.s.dn = 0; } return this.s.dn; }
  /* 沒傳成功：兩分鐘後再試，一次比一次久，最多一個多小時 */
  late() { this.miss = (this.miss || 0) + 1; return Math.min(6e4 * Math.pow(2, this.miss), 4 * Cloud.EVERY); }
  /* 雲端就是現在這份嗎 */
  fresh() { const st = this.c.get(); return this.on && !this.other && this.st !== 'fail' && Math.floor(st.kills) === this.s.k && Date.now() - (this.s.at || 0) < 12e4; }
  docs() { return CLOUD.base + 'projects/' + CLOUD.project + '/databases/(default)/documents'; }
  async call(url, body, alive) { // 回傳 { ok, s, j }；s = 0 代表連不上
    const ac = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => { if (ac) ac.abort(); }, 12000);
    try { const r = await fetch(url, { method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: !!alive, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), ...(ac ? { signal: ac.signal } : {}) }); let j = null; try { j = await r.json(); } catch (e) { j = null; } return { ok: r.ok, s: r.status, j }; } catch (e) { return { ok: false, s: 0, j: null }; } finally { clearTimeout(t); }
  }
  /* 讀一份：{ st, k, ut, sum } 或 { err: 'none' | 'net' | 'bad' } */
  async read(code) {
    const r = await this.call(this.docs() + '/saves/' + code); if (r.s === 404) return { err: 'none' }; if (r.s === 429) { this.rest(); return { err: 'full' }; } if (!r.ok || !r.j || !r.j.fields) return { err: 'net' };
    const f = r.j.fields, d = f.d && f.d.stringValue, st = SaveCode.decode(d); if (!st) return { err: 'bad' }; return { st, k: Number(f.k && f.k.integerValue) || 0, ut: r.j.updateTime, sum: d.slice(-7) };
  }
  /* 送出去以前再檢查一次：數字正常、壓完讀得回來、沒有超過資料庫的長度 */
  static fit(st) { if (Keep.bad || !Keep.sane(st) || !(st.kills >= 1)) return null; let d = SaveCode.encode(st); if (d.length > 7990) { st = { ...st, mn: undefined, offer: null }; d = SaveCode.encode(st); } if (d.length > 7990) return null; const b = SaveCode.open(d); return b && Math.abs(b.kills - st.kills) < 1 && Math.abs(b.stage - st.stage) < 1 && Keep.sane(b) ? d : null; }
  async write(code, st, pre, alive, d = Cloud.fit(st)) {
    const k = Math.floor(st.kills); if (!d) return { sum: '', k, r: { ok: false, s: 0, j: null, odd: 1 } }; this.many(); this.s.dn++; const w = { sum: d.slice(-7), k, r: await this.call(this.docs() + ':commit', { writes: [{ update: { name: 'projects/' + CLOUD.project + '/databases/(default)/documents/saves/' + code, fields: { d: { stringValue: d }, k: { integerValue: String(k) } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], ...(pre ? { currentDocument: pre } : {}) }] }, alive) }; if (w.r.s === 429) this.rest(); return w;
  }
  /* 開一個新的碼。舊的碼留著，那一份不動 */
  async start() {
    if (this.busy || this.held()) return false; const st = this.c.get(); if (!(st.kills >= 1)) return false; this.busy = true; this.set('up'); const code = Rescue.make(); let ok = false;
    try { const w = await this.write(code, st, { exists: false }); ok = w.r.ok; if (ok) { this.drop(); Object.assign(this.s, { c: code, ut: w.r.j.writeResults[0].updateTime, k: w.k, m: Cloud.mark(st), tm: st.time, at: Date.now(), b: Date.now(), cp: 0, sh: 0, sn: 0, no: 0, pl: [] }); this.other = null; this.last = Date.now(); this.wait = Cloud.pace(); this.keep(); } } finally { this.busy = false; } this.set(ok ? 'idle' : this.other ? 'other' : 'fail'); return ok;
  }
  /* 換了別份進度或重新開始：這個碼收起來，不再上傳，雲端那份留著 */
  drop() { if (this.s.c) { this.s = { old: this.s.c, no: this.s.no, hold: this.s.hold, dd: this.s.dd, dn: this.s.dn }; this.other = null; this.st = 'off'; this.keep(); } }
  /* 玩家自己關掉：不再上傳，也不會自己再打開 */
  stop() { this.drop(); this.s.no = 1; this.keep(); }
  link(code, got) { const old = this.s.c && this.s.c !== code ? this.s.c : this.s.old; this.s = { c: code, ut: got.ut, k: got.k, m: Cloud.mark(got.st), tm: got.st.time, at: Date.now(), b: this.s.c === code ? this.s.b : 0, cp: 1, pl: [], dd: this.s.dd, dn: this.s.dn }; if (old && old !== code) this.s.old = old; this.other = null; this.last = Date.now(); this.st = 'idle'; this.keep(); }
  /* 雲端那份是不是別的裝置寫的。是的話停止上傳，等玩家選 */
  async look() {
    if (!this.on || this.busy) return; this.busy = true; const code = this.s.c; let g; try { g = await this.read(code); } finally { this.busy = false; } if (this.s.c !== code) return;
    if (g.err) { if (g.err !== 'net' && g.err !== 'full') this.set('fail'); return g.err; } if (g.ut === this.s.ut) { if (this.st === 'fail') this.set('idle'); if ((this.s.pl || []).length) { this.s.pl = []; this.keep(); } return 'same'; }
    const mine = (this.s.pl || []).find(q => q.d === g.sum) || (this.s.pend && this.s.pend === g.sum ? { m: this.s.pm } : null); if (mine) { this.s.ut = g.ut; this.s.k = g.k; this.s.m = mine.m; this.s.tm = g.st.time; this.s.at = Date.now(); this.s.pl = []; this.set('idle'); this.keep(); return 'same'; } // 沒等到回音就關掉的那幾次，是自己送的
    this.other = g; this.set('other'); const st = this.c.get(); return st.time - (this.s.tm || 0) < 360 && this.s.tm && g.st.time > st.time + 60 && g.k >= st.kills ? 'ahead' : 'other'; // ahead：這裡從上次傳完幾乎沒玩過（離開時滿五分鐘才傳，所以留六分鐘），雲端比較新，直接接上，這裡的收進備份
  }
  /* 沒多打巨獸也算新進度的東西（升級、換武器、抽寶箱、洗潛能、造型…）壓成一個記號。一直在跳的數字不算，不然每次都要傳 */
  static mark(st) { const no = /^(mn|t|time|meat|coin|wood|hpFrac|fighters|stock|rate|earned|made|sold|shop|paid|qs|seen|miss|offer|pk|bm|set|tgt|res|work|fac|best|kills|stage)$/; let h = 5381; const s = JSON.stringify(st, (k, v) => no.test(k) ? undefined : v); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  /* 過一段時間、有新進度才上傳；force = 離開頁面或玩家按了 */
  async push(force, alive) {
    if (!this.on || this.busy || this.other || this.held() || !this.c.mine()) return false; const now = Date.now(), n = this.many(), f = n < 10 ? 1 : n < 20 ? 2 : 4; if (now < this.last) this.last = 0; /* 手機時間被調回去 */ if (now - this.last < (force === 2 ? 0 : force ? Cloud.GAP * f : this.wait * f)) return false; const st = this.c.get(); if (st.time < (this.s.tm || 0) - 120) { this.drop(); return false; } /* 這不是同一份進度：放開那個碼，不去動它 */ const mk = Cloud.mark(st); if (Math.floor(st.kills) <= this.s.k && mk === this.s.m && !(force === 2)) return false; if (Math.floor(st.kills) < this.s.k) return false;
    if (!this.s.ut || (!alive && (this.s.pl || []).length)) { const r = await this.look(); if (r !== 'same') { this.last = now; this.wait = this.late(); return false; } } /* 不知道雲端是哪一版（上次沒等到回音）就先看，絕不盲寫 */ this.last = now; this.busy = true; const code = this.s.c; if (!alive) this.set('up'); let w;
    try { const d0 = Cloud.fit(st), sum = d0 && d0.slice(-7); if (sum) this.s.pl = [...(this.s.pl || []), { d: sum, m: mk }].slice(-6); this.c.store.set(this.s); w = await this.write(code, st, { updateTime: this.s.ut }, alive, d0); } finally { this.busy = false; } if (this.s.c !== code) return false;
    if (w.r.ok) { this.s.ut = w.r.j.writeResults[0].updateTime; this.s.k = w.k; this.s.m = mk; this.s.tm = st.time; this.s.at = Date.now(); this.s.pl = []; this.wait = Cloud.pace(); this.miss = 0; this.set('idle'); this.keep(); return true; }
    this.wait = this.late(); this.set('fail'); if (w.r.s && w.r.s !== 429 && w.r.s < 500) await this.look(); return false;
  }
  /* 兩份不一樣，玩家選了留這裡的：這裡比較多就蓋過去，比較少就另開新碼，雲端那份不動 */
  async mineWins() { const o = this.other; if (!o) return false; const st = this.c.get(); if (Math.floor(st.kills) >= o.k) { this.s.ut = o.ut; this.s.k = o.k; this.other = null; this.last = 0; this.keep(); if (await this.push(2)) return 'same'; return 'later'; } return await this.start() ? 'new' : false; }
  /* 一天一次，把當時的進度放到另外兩個碼輪流存。主要那份萬一被壞掉的進度蓋過，還有昨天的 */
  async spare() {
    const now = Date.now(); if (!this.on || this.busy || this.other || this.held() || this.st !== 'idle' || !this.c.mine() || (this.s.b && now >= this.s.b && now - this.s.b < 72e6)) return false; const st = this.c.get(); if (st.time < (this.s.tm || 0) - 120) return false;
    this.s.b = now; this.s.bi = this.s.bi ? 0 : 1; this.keep(); const w = await this.write(Rescue.side(this.s.c, this.s.bi), st, null); return w.r.ok;
  }
  /* 找那兩份比較舊的 */
  async past(code = this.s.c) { const o = []; if (!code) return o; for (const i of [0, 1]) { const g = await this.read(Rescue.side(code, i)); if (!g.err) o.push({ st: g.st, why: '雲端備份', t: Date.parse(g.ut) || 0 }); } return o.sort((a, b) => b.t - a.t); }
  static pace() { return Cloud.EVERY * (.85 + Math.random() * .3); }
}
Cloud.EVERY = 15e5; Cloud.GAP = 3e5; // 平常大約 25 分鐘一次，每支手機錯開一點；離開頁面時，距離上次滿五分鐘就傳
