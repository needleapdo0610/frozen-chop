/* 砍到天荒地凍 — 進度守門員：這支手機裡的存檔怎麼寫、怎麼備份、壞了怎麼救回來。
   規矩只有三條：讀不懂的存檔絕不蓋掉；不正常的進度絕不寫進去；換掉任何一份以前先收起來 */
'use strict';
const Keep = {
  K: 'chop-till-frozen-1', last: null, full: false, bad: 0, stuck: '', seq: 0,
  /* 備份的種類：留幾份、玩家看到的名字 */
  KIND: { r: '自動備份', v: '換新版之前', c: '搬營地之前', u: '換掉或重來之前', d: '進度變少之前' },
  N: { r: 4, v: 2, c: 2, u: 3, d: 1, x: 2 },
  EVERY: [6e5, 36e5, 864e5], // 自動備份：十分鐘、一小時、一天各一份；一天的多留一代
  DROP: ['x1', 'u2', 'd0', 'v1', 'c1', 'r3', 'u1', 'r1', 'c0', 'v0', 'x0', 'u0', 'r0', 'r2'], // 空間滿了，從最不重要的開始丟
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  put(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* 無妨 */ } },
  key(n) { return this.K + '~' + n; },
  /* 這裡到底能不能存東西 */
  works() { const k = this.K + '-try', v = String(Date.now()); if (!this.put(k, v) || this.get(k) !== v) return false; this.del(k); return true; },
  /* 看得懂（可以拿來玩）和正常（可以寫進去）是兩件事 */
  CORE: ['stage', 'kills', 'camp', 'time', 'meat', 'coin', 'wood', 'bone'],
  reads(s) { return !!s && typeof s === 'object' && s.v === 1 && Number.isFinite(s.stage) && s.stage >= 0 && !!s.pads && typeof s.pads === 'object' && !!s.up && typeof s.up === 'object'; },
  sane(s) { return this.reads(s) && this.CORE.every(k => s[k] === undefined || Number.isFinite(s[k])) && Object.values(s.up).every(Number.isFinite); },
  /* 看得懂但有幾格壞掉：只修壞的那幾格，其他照舊 */
  mend(s) { if (this.sane(s)) return s; s = JSON.parse(JSON.stringify(s)); for (const k of this.CORE) if (s[k] !== undefined && !Number.isFinite(s[k])) s[k] = k === 'kills' ? s.stage : 0; for (const k in s.up) if (!Number.isFinite(s.up[k])) delete s.up[k]; return s; },
  parse(t) { try { const s = JSON.parse(t); return this.reads(s) ? this.mend(s) : null; } catch (e) { return null; } },
  peek() { return this.parse(this.get(this.K)); },
  next() { this.seq = Math.max(this.seq, parseInt(this.get(this.K + '-seq'), 10) || 0) + 1; this.put(this.K + '-seq', String(this.seq)); return this.seq; },
  /* 收一份備份。用進度碼存，自己帶檢查碼，壞掉認得出來 */
  slot(n, s) { let c; try { c = SaveCode.encode(s); } catch (e) { return false; } return this.put(this.key(n), JSON.stringify({ n: this.next(), t: Date.now(), c })); },
  read(n) { try { const q = JSON.parse(this.get(this.key(n))); if (!q || !q.c) return null; const st = SaveCode.open(q.c); return st && this.reads(st) ? { id: n, n: q.n || 0, t: q.t || 0, c: q.c, st: this.mend(st) } : null; } catch (e) { return null; } },
  shift(k, from = 0) { for (let i = this.N[k] - 1; i > from; i--) { const v = this.get(this.key(k + (i - 1))); if (v) this.put(this.key(k + i), v); } },
  push(k, s) { if (!this.reads(s)) return false; const a = this.read(k + 0); if (a && a.st.kills === s.kills && a.st.time === s.time) return true; this.shift(k); return this.slot(k + 0, s); },
  /* 讀不懂的原文，一個字都不改收起來 */
  jail(raw) { const a = this.get(this.key('x0')); try { if (a && JSON.parse(a).raw === raw) return true; } catch (e) { /* 照收 */ } this.shift('x'); return this.put(this.key('x0'), JSON.stringify({ n: this.next(), t: Date.now(), raw })); },
  /* 全部讀得回來的備份，新的在前面 */
  list() { const o = []; for (const k in this.KIND) for (let i = 0; i < this.N[k]; i++) { const q = this.read(k + i); if (q) { q.why = this.KIND[k]; o.push(q); } } return o.sort((a, b) => b.n - a.n); },
  /* 遊戲打開時：主要那份 → 最新的備份 → 沒有。raw 是原文，換新版時拿去備份 */
  load() {
    const raw = this.get(this.K); if (raw) { const st = this.parse(raw); if (st) { this.first = st; return { st, from: 'main' }; } this.jail(raw); }
    const b = this.list()[0]; return b ? { st: b.st, from: 'bak', t: b.t, broke: !!raw } : { st: null, from: raw ? 'lost' : 'none' };
  },
  /* 開遊戲。這份開不起來就換下一份；全部都開不起來就停在這裡，不開新的，免得把好好的進度蓋掉 */
  boot(s, make) {
    const run = q => { const g = make(q); if (q && g.sim && !(this.sane(g.sim.s) && this.sane(g.sim.save()))) throw Error('進度算出來不正常'); return g; }; if (!s) return run(null);
    let err; try { return run(s); } catch (e) { err = e; console.error(e); } for (const b of this.list()) { if (b.st.time === s.time && b.st.kills === s.kills) continue; try { const g = run(b.st), raw = this.get(this.K); if (raw) this.jail(raw); this.swapped = b; return g; } catch (e) { /* 換下一份 */ } }
    this.stuck = '這一版讀不了你的進度。進度還在這裡，沒有被蓋掉，請不要清除瀏覽器資料。過幾分鐘再重新整理。'; this.help(s); throw err;
  },
  /* 打不開的畫面上給一顆按鈕，讓玩家先把進度抄走 */
  help(s) { try { const L = document.getElementById('load'), b = document.createElement('button'), url = SaveCode.link(s); b.type = 'button'; b.textContent = '複製進度備份'; b.style.cssText = 'min-height:52px;padding:10px 26px;border:2.5px solid #2c2658;border-radius:26px;background:#ffc21a;color:#352f63;font:inherit;touch-action:manipulation'; b.onclick = () => { const ok = () => { b.textContent = '複製好了，貼到 LINE 存起來'; }, no = () => { prompt('全選後複製：', url); }; try { navigator.clipboard.writeText(url).then(ok, no); } catch (e) { no(); } }; L.append(b); } catch (e) { /* 沒有畫面就算了 */ } },
  /* 平常的存檔。live 是遊戲裡正在跑的那份：壞掉的數字在存的時候會悄悄變成 0，所以兩份都要看。回傳 ok、bad（不正常，沒寫）、full（寫不進去） */
  save(s, live = s) {
    if (!this.sane(s) || !this.sane(live)) { this.bad++; return 'bad'; } const L = this.last; if (L) { if ((s.camp || 0) !== (L.camp || 0)) this.push('c', L); else if (s.kills < L.kills || s.time < L.time - 5) this.push('d', L); }
    const j = JSON.stringify(s); let ok = this.put(this.K, j); for (const n of this.DROP) { if (ok) break; if (this.get(this.key(n)) === null) continue; this.del(this.key(n)); ok = this.put(this.K, j); } this.full = !ok; if (!ok) return 'full'; this.last = s; this.bad = 0; this.roll(s); this.mirror(j); return 'ok';
  },
  roll(s) { if (!(s.kills || s.time > 60)) return; const now = Date.now(); this.EVERY.forEach((ms, i) => { const n = 'r' + i; let t = 0; try { t = JSON.parse(this.get(this.key(n))).t || 0; } catch (e) { t = 0; } if (t && now >= t && now - t < ms) return; if (i === 2) { const v = this.get(this.key('r2')); if (v) this.put(this.key('r3'), v); } this.slot(n, s); }); },
  /* 換掉現在這份以前（讀備份、從頭開始）先收起來 */
  before(s) { this.last = null; if (s && (s.kills || s.stage || s.time > 60)) this.push('u', s); },
  /* 知道現在是哪一版了：跟上次不同，就把剛打開時那份收起來 */
  version(v) { const k = this.K + '-ver', o = this.get(k); if (o === v) return; if (this.first && (this.first.kills || this.first.stage)) this.push('v', this.first); this.put(k, v); },
  /* 第二個地方也放一份（IndexedDB）。平常不讀，localStorage 整個不見時才用 */
  db() { if (this._db) return this._db; return this._db = new Promise(r => { try { const q = indexedDB.open('chop-keep', 1); q.onupgradeneeded = () => { q.result.createObjectStore('kv'); }; q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch (e) { r(null); } }); },
  mirror(j, now) { const t = Date.now(); if (!now && this.mt && t >= this.mt && t - this.mt < 3e4) return; this.mt = t; const c = this.get(this.K + '-cloud'); this.db().then(d => { if (!d) return; try { d.transaction('kv', 'readwrite').objectStore('kv').put({ j, c, t }, 'save'); } catch (e) { /* 下次再說 */ } }); },
  async fetch(ms = 1500) { const g = this.db().then(d => d && new Promise(r => { try { const q = d.transaction('kv').objectStore('kv').get('save'); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); } catch (e) { r(null); } })); return Promise.race([g, new Promise(r => setTimeout(() => r(null), ms))]); },
  /* 打開遊戲用這個：這裡什麼都沒有時，再去第二個地方找 */
  async open() {
    this.ok = this.works(); const a = this.load(); if (a.st) return a; const m = await this.fetch(); if (!m) return a; if (m.c && !this.get(this.K + '-cloud')) this.put(this.K + '-cloud', m.c); const st = this.parse(m.j); return st && (st.kills || st.stage) ? { st, from: 'mirror', t: m.t } : a;
  },
  /* ---- 在哪個 App 裡面打開的 ---- */
  APPS: [['LINE', /\bLine\//i], ['Threads', /Barcelona/], ['Instagram', /Instagram/], ['Messenger', /Messenger|Orca-Android|FB_IAB\/Orca/i], ['Facebook', /FBAN|FBAV|FB_IAB/], ['X', /Twitter/], ['TikTok', /BytedanceWebview|musical_ly|TikTok/i], ['Discord', /Discord/i], ['微信', /MicroMessenger/], ['Dcard', /Dcard/i], ['Google', /\bGSA\//]],
  app(u = navigator.userAgent, alone = navigator.standalone === true) {
    const ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), and = /Android/.test(u); if ((!ios && !and) || alone) return null; const hit = this.APPS.find(q => q[1].test(u));
    if (!hit && !(ios && !/Safari\//.test(u)) && !(and && /; wv\)/.test(u))) return null; return { name: hit ? hit[0] : '', ios, to: ios ? 'Safari' : 'Chrome' };
  },
  /* 跳到外面瀏覽器的網址。LINE 有自己的參數，Android 用 intent。iPhone 上的 IG、FB 會擋，沒有網址可以跳 */
  out(app, url) { const [a, h = ''] = url.split('#'); if (app.name === 'LINE') return a + '?openExternalBrowser=1' + (h && '#' + h); if (app.ios) return url; return 'intent://' + url.replace(/^https:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'; },
  ago(t) { const m = Math.max(0, Math.floor((Date.now() - t) / 6e4)); return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : Math.floor(m / 1440) + ' 天前'; },
};
/* 什麼時候該做什麼：自己開雲端、挑安靜的時候給救援碼、提醒換瀏覽器。e：game box cloud save home icon calm */
class SafeFlow {
  constructor(e) { Object.assign(this, e); this.app = this.home ? Keep.app() : null; this.next = 0; this.cw = 60 + Math.random() * 90; this.t = 0; }
  st() { return this.game.sim.s; }
  /* 遊戲剛打開 */
  begin(got) {
    const B = this.box, s = this.st(), fresh = !s.kills && !s.stage && !(s.time > 20); this.askedApp = s.time; if (Keep.swapped) got = { from: 'bak', broke: true, t: Keep.swapped.t };
    if ((got.from === 'bak' || got.from === 'mirror') && !fresh) { this.save(); if (!B.open) B.recovered(got); return; } if (B.open) return;
    if (fresh && this.cloud && this.cloud.on) { B.fetch(this.cloud.code, null, true); return; } if (!Keep.ok) { B.noStore(); return; } if (this.app) { B.outside(this.app); return; } if (fresh && this.icon && this.home) B.icon();
  }
  /* 每 8 秒一次 */
  tick(dt) {
    const s = this.st(), C = this.cloud, B = this.box, now = Date.now(); this.t += dt;
    if (C && !C.on && !C.busy && !C.s.no && s.kills >= 1 && s.time >= 120 && this.t > this.cw && !C.held()) { this.t = 0; this.cw = Math.min(1800, this.cw * 3); C.start().then(ok => { if (ok) { this.save(); this.game.hud.toast('進度也會自動存到雲端了', 'up'); } }); }
    if (C && C.on) C.spare();
    if (B.open || !this.calm()) return;
    if ((Keep.full || !Keep.ok) && !this.told && s.kills >= 1) { this.told = 1; B.noStore(); return; } if (Keep.bad > 2 && !this.toldBad) { this.toldBad = 1; B.oddSave(); return; }
    if (this.app && s.time - this.askedApp > (this.asks ? 1800 : 300)) { this.askedApp = s.time; this.asks = 1; B.outside(this.app); return; }
    /* 救援碼：玩滿十分鐘給一次；沒複製的話，再玩兩小時才提一次，之後就不再打擾 */
    if (C && C.on && !C.s.cp && (C.s.sn || 0) < 2 && s.time > (C.s.sn ? C.s.sh + 7200 : Keep.ok ? 600 : 0)) { C.s.sh = s.time; C.s.sn = (C.s.sn || 0) + 1; C.keep(); B.code(); }
  }
  /* 別的裝置玩得比較遠，這裡又沒動過：直接接上 */
  adopt() { const o = this.cloud.other; if (!o) return; this.box.c.use(o.st, false, { code: this.cloud.code, got: o }); this.game.hud.toast('接上別的裝置的進度：第 ' + (o.st.stage + 1) + ' 隻', 'up'); }
}
