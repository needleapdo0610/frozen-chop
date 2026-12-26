/* 砍到天荒地凍 — 雲端存檔：一個救援碼對一份進度，放在 Firestore。
   project 空白就整個關掉。瀏覽器裡的存檔永遠是主角，雲端連不上也照樣能玩 */
'use strict';
const CLOUD = { project: 'mosuplayground', base: 'https://firestore.googleapis.com/v1/' };
const Rescue = {
  A: '0123456789ABCDEFGHJKMNPQRSTVWXYZ', // 不用 I L O U，抄寫時不會看錯
  make() { const b = new Uint8Array(20); crypto.getRandomValues(b); let s = ''; for (const v of b) s += this.A[v & 31]; return s; },
  show(c) { return c.replace(/(.{4})(?=.)/g, '$1-'); },
  link(c) { return SAVE_HOME + '#R-' + this.show(c); },
  text(c) { return '《砍到天荒地凍》救援碼\n' + this.show(c) + '\n打開就能拿回進度：' + this.link(c); },
  /* 整段文字、網址、小寫、少了橫線、O 打成 0 都認得；認不出來回傳 null */
  read(t) {
    t = String(t || ''); const f = s => { const c = s.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); return c.length === 20 && !/U/.test(c) ? c : null; };
    const m = /#R-((?:[0-9A-Za-z]{4}-?){5})(?![0-9A-Za-z])/.exec(t) || /(?:^|[^0-9A-Za-z-])((?:[0-9A-Za-z]{4}[-\s]?){4}[0-9A-Za-z]{4})(?![0-9A-Za-z])/.exec(t); return m ? f(m[1]) : null;
  },
};
/* cfg：get 目前進度、mine 這個分頁能不能存、store 讀寫小紀錄、changed 狀態變了 */
class Cloud {
  constructor(cfg) { this.c = cfg; const s = cfg.store.get() || {}; this.s = s; this.busy = false; this.st = s.c ? 'idle' : 'off'; this.last = 0; this.wait = Cloud.EVERY; this.other = null; }
  get on() { return !!this.s.c; } get code() { return this.s.c || null; }
  keep() { this.c.store.set(this.s); if (this.c.changed) this.c.changed(); }
  set(st) { this.st = st; if (this.c.changed) this.c.changed(); }
  docs() { return CLOUD.base + 'projects/' + CLOUD.project + '/databases/(default)/documents'; }
  async call(url, body, alive) { // 回傳 { ok, s, j }；s = 0 代表連不上
    const ac = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => { if (ac) ac.abort(); }, 12000);
    try { const r = await fetch(url, { method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: !!alive, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), ...(ac ? { signal: ac.signal } : {}) }); let j = null; try { j = await r.json(); } catch (e) { j = null; } return { ok: r.ok, s: r.status, j }; } catch (e) { return { ok: false, s: 0, j: null }; } finally { clearTimeout(t); }
  }
  /* 讀一份：{ st, k, ut, sum } 或 { err: 'none' | 'net' | 'bad' } */
  async read(code) {
    const r = await this.call(this.docs() + '/saves/' + code); if (r.s === 404) return { err: 'none' }; if (!r.ok || !r.j || !r.j.fields) return { err: 'net' };
    const f = r.j.fields, d = f.d && f.d.stringValue, st = SaveCode.decode(d); if (!st) return { err: 'bad' }; return { st, k: Number(f.k && f.k.integerValue) || 0, ut: r.j.updateTime, sum: d.slice(-7) };
  }
  async write(code, st, pre, alive) {
    const d = SaveCode.encode(st), k = Math.floor(st.kills); return { sum: d.slice(-7), k, r: await this.call(this.docs() + ':commit', { writes: [{ update: { name: 'projects/' + CLOUD.project + '/databases/(default)/documents/saves/' + code, fields: { d: { stringValue: d }, k: { integerValue: String(k) } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: pre }] }, alive) };
  }
  /* 開一個新的碼。舊的碼留著，那一份不動 */
  async start() {
    if (this.busy) return false; const st = this.c.get(); if (!(st.kills >= 1)) return false; this.busy = true; this.set('up'); const code = Rescue.make(); let ok = false;
    try { const w = await this.write(code, st, { exists: false }); ok = w.r.ok; if (ok) { this.drop(); Object.assign(this.s, { c: code, ut: w.r.j.writeResults[0].updateTime, k: w.k, m: Cloud.mark(st), at: Date.now(), cp: 0, pend: '' }); this.other = null; this.last = Date.now(); this.wait = Cloud.EVERY; this.keep(); } } finally { this.busy = false; } this.set(ok ? 'idle' : this.other ? 'other' : 'fail'); return ok;
  }
  /* 換了別份進度或重新開始：這個碼收起來，不再上傳，雲端那份留著 */
  drop() { if (this.s.c) { this.s = { old: this.s.c }; this.other = null; this.st = 'off'; this.keep(); } }
  link(code, got) { const old = this.s.c && this.s.c !== code ? this.s.c : this.s.old; this.s = { c: code, ut: got.ut, k: got.k, m: Cloud.mark(got.st), at: Date.now(), cp: 1, pend: '' }; if (old && old !== code) this.s.old = old; this.other = null; this.last = Date.now(); this.st = 'idle'; this.keep(); }
  /* 雲端那份是不是別的裝置寫的。是的話停止上傳，等玩家選 */
  async look() {
    if (!this.on || this.busy) return; this.busy = true; const code = this.s.c; let g; try { g = await this.read(code); } finally { this.busy = false; } if (this.s.c !== code) return;
    if (g.err) { if (g.err !== 'net') this.set('fail'); return g.err; } if (g.ut === this.s.ut) { if (this.st === 'fail') this.set('idle'); return 'same'; }
    if (g.sum === this.s.pend) { this.s.ut = g.ut; this.s.k = g.k; this.s.m = this.s.pm; this.s.at = Date.now(); this.s.pend = ''; this.set('idle'); this.keep(); return 'same'; } // 上次關掉頁面時送出去的，是自己的
    this.other = g; this.set('other'); return 'other';
  }
  /* 沒多打巨獸也算新進度的東西（升級、換武器、抽寶箱、洗潛能、造型…）壓成一個記號。一直在跳的數字不算，不然每次都要傳 */
  static mark(st) { const no = /^(t|time|meat|coin|wood|hpFrac|fighters|stock|rate|earned|made|sold|shop|paid|qs|seen|miss|offer|pk|bm|set|tgt|res|work|fac|best|kills|stage)$/; let h = 5381; const s = JSON.stringify(st, (k, v) => no.test(k) ? undefined : v); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  /* 過一段時間、有新進度才上傳；force = 離開頁面或玩家按了 */
  async push(force, alive) {
    if (!this.on || this.busy || this.other || !this.c.mine()) return false; const now = Date.now(); if (now - this.last < (force === 2 ? 0 : force ? Cloud.GAP : this.wait)) return false; const st = this.c.get(); const mk = Cloud.mark(st); if (Math.floor(st.kills) <= this.s.k && mk === this.s.m && !(force === 2)) return false; if (Math.floor(st.kills) < this.s.k) return false;
    if (!this.s.ut) { await this.look(); return false; } /* 不知道雲端是哪一版就先看，絕不盲寫 */ this.last = now; this.busy = true; const code = this.s.c; if (!alive) this.set('up'); let w;
    try { const sum = SaveCode.encode(st).slice(-7); this.s.pend = sum; this.s.pm = mk; this.c.store.set(this.s); w = await this.write(code, st, { updateTime: this.s.ut }, alive); } finally { this.busy = false; } if (this.s.c !== code) return false;
    if (w.r.ok) { this.s.ut = w.r.j.writeResults[0].updateTime; this.s.k = w.k; this.s.m = mk; this.s.at = Date.now(); this.s.pend = ''; this.wait = Cloud.EVERY; this.set('idle'); this.keep(); return true; }
    this.wait = Math.min(this.wait * 2, 6 * Cloud.EVERY); this.set('fail'); if (w.r.s && w.r.s !== 429 && w.r.s < 500) await this.look(); return false;
  }
  /* 兩份不一樣，玩家選了留這裡的：這裡比較多就蓋過去，比較少就另開新碼，雲端那份不動 */
  async mineWins() { const o = this.other; if (!o) return false; const st = this.c.get(); if (Math.floor(st.kills) >= o.k) { this.s.ut = o.ut; this.s.k = o.k; this.other = null; this.last = 0; this.keep(); if (await this.push(2)) return 'same'; return 'later'; } return await this.start() ? 'new' : false; }
}
Cloud.EVERY = 6e5; Cloud.GAP = 18e4; // 平常十分鐘一次；離開頁面時，距離上次滿三分鐘才傳
