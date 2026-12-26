/* 砍到天荒地凍 — 進度碼：把存檔壓成一段文字，可以放在網址 # 後面帶走，也能當備份 */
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
  encode(st) { const j = JSON.stringify(st, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Number(v.toPrecision(7)) : v).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), b = this.pack(j); return 'CHOP1.' + b + '.' + this.sum(b); },
  link(st) { return SAVE_HOME + '#' + this.encode(st); },
  /* 讀進度碼：整條網址、前後夾雜文字、被斷行都可以；壞掉或少一截回傳 null */
  decode(txt) {
    const m = /CHOP1\.([A-Za-z0-9_-]+)\.([a-z0-9]{7})/.exec(String(txt || '').replace(/\s+/g, '')); if (!m || this.sum(m[1]) !== m[2]) return null;
    try { return this.check(JSON.parse(this.unpack(m[1]))); } catch (e) { return null; }
  },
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
  close() { this.open = false; this.r.hidden = true; this.r.textContent = ''; if (this.c.closed) this.c.closed(); }
  el(t, cls, txt) { const e = document.createElement(t); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  btn(txt, fn, cls = '') { const b = this.el('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
  card(st, head, on) { const i = SaveCode.info(st), d = this.el('div', 'sv-card' + (on ? ' on' : '')); d.append(this.el('span', 'sv-h', head), this.el('b', '', i.beast), this.el('span', '', i.camp + '，' + i.kills), this.el('span', '', i.time)); return d; }
  page(title, ...kids) { const b = this.el('div', 'sv-box'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', title); b.append(this.el('h2', '', title), ...kids); this.r.textContent = ''; this.r.append(b); this.r.hidden = false; this.open = true; }
  copy(text, note, ok) {
    const ta = this.el('textarea', 'sv-code'); ta.readOnly = true; ta.value = text; ta.rows = 3; ta.setAttribute('aria-label', '帶著進度的網址'); ta.addEventListener('focus', () => ta.select()); const old = this.r.querySelector('.sv-code[readonly]'); if (old) old.remove();
    const done = () => { note.textContent = '複製好了'; if (ok) ok(); }, manual = () => { note.after(ta); ta.focus(); ta.select(); let did = false; try { did = document.execCommand('copy'); } catch (e) { did = false; } if (did && ok) ok(); note.textContent = did ? '複製好了' : '這裡不能自動複製。按住下面的文字，選「全選」再「拷貝」'; };
    try { navigator.clipboard.writeText(text).then(done, manual); } catch (e) { manual(); }
  }
  main() {
    const st = this.c.get(), url = SaveCode.link(st), note = this.el('p', 'sv-note', ''); note.setAttribute('aria-live', 'polite');
    if (!this.c.home && this.c.icon) { // 從主畫面圖示打開：連結會開到瀏覽器，那邊的進度跟圖示是分開的，所以教他貼進新圖示
      const ol = this.el('ol', 'sv-ol'); for (const s of ['按下面的「複製帶著進度的網址」。', '貼到 Safari 打開，按「用這份進度」，再按分享 →「加入主畫面」。', '從新的圖示打開。進度沒跟過來的話，按右上角齒輪 →「進度備份」，貼上同一個網址，按「讀取」。']) ol.append(this.el('li', '', s));
      this.page('現在就把進度搬走', this.el('p', 'sv-warn', 'iPhone 上，關掉這個頁面或 App，這裡的進度可能會被清掉。請現在就搬，搬好之前先不要關。'), this.card(st, '你現在的進度', 1), ol, this.btn('複製帶著進度的網址', () => this.copy(url, note), 'sv-go'), note, this.btn('先不搬', () => this.close(), 'sv-x')); return;
    }
    if (!this.c.home) {
      const a = this.el('a', 'sv-go', '帶著進度打開新網址'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
      this.page('現在就把進度搬走', this.el('p', 'sv-warn', 'iPhone 上，關掉這個頁面或 App，這裡的進度可能會被清掉。請現在就搬，搬好之前先不要關。'), this.card(st, '你現在的進度', 1), a, this.el('p', '', '打開後按「用這份進度」就搬好了。'), this.el('p', 'sv-sub', '按了沒反應，就複製網址，貼到 Safari 或 Chrome 打開：'), this.btn('複製帶著進度的網址', () => this.copy(url, note)), note, this.btn('先不搬', () => this.close(), 'sv-x')); return;
    }
    const ta = this.el('textarea', 'sv-code'); ta.rows = 3; ta.placeholder = this.c.cloud ? '救援碼，或備份的網址' : '把備份的網址貼在這裡'; ta.setAttribute('aria-label', this.c.cloud ? '貼上救援碼或備份' : '貼上備份'); const bad = this.el('p', 'sv-note bad', ''); bad.setAttribute('aria-live', 'polite');
    const cl = this.c.cloud; if (cl && cl.other) { this.conflict(); return; }
    const kids = [this.card(st, '你現在的進度', 1), ...(cl ? this.cloudPart(cl, st) : []), ...(cl ? [this.btn('複製完整備份（不靠雲端）', () => this.copy(url, note)), note] : [this.btn('複製備份', () => this.copy(url, note), 'sv-go'), note]), ...(cl ? [] : [this.el('p', '', this.c.icon ? '貼到 LINE 或備忘錄存起來。要拿回來的時候，在圖示裡的這個畫面貼上，按「讀取」。刪掉圖示會連進度一起刪掉，先備份再刪。' : '貼到 LINE 或備忘錄存起來。之後打開那個網址，就能拿回這份進度，換手機也可以。')]), ...(this.c.icon || (cl && cl.on) ? [] : [this.el('p', '', 'Safari 可能會清掉一週沒打開的網站資料。加入主畫面玩，或常常備份，比較保險。')]), this.el('p', 'sv-sub', cl ? '有救援碼或備份，貼在這裡讀回來：' : '有備份要讀回來：'), ta, this.btn('讀取', () => { const s = SaveCode.decode(ta.value), rc = cl && !s && ta.value.indexOf('CHOP1') < 0 ? Rescue.read(ta.value) : null; if (s) this.ask(s, '備份的進度'); else if (rc) this.fetch(rc, bad); else bad.textContent = ta.value.trim() ? '這段不完整或打錯了，請重新複製一次。你的進度沒有變。' : cl ? '先把救援碼貼上來' : '先把備份貼上來'; }), bad]; if (cl && cl.s.old) kids.push(this.el('p', '', '之前的救援碼：' + Rescue.show(cl.s.old)));
    const pv = this.c.prev(); if (pv) kids.push(this.btn('換回之前收起來的進度（' + SaveCode.info(pv).beast + '）', () => this.ask(pv, '收起來的進度'))); kids.push(this.btn('關閉', () => this.close(), 'sv-x')); this.page(cl ? '雲端存檔' : '進度備份', ...kids);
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
      if (!(st.kills >= 1)) return []; const b = this.btn('開雲端存檔，拿救援碼', async () => { b.disabled = true; n.textContent = '正在傳到雲端…'; const ok = await cl.start(); if (!this.open) return; if (ok) this.main(); else { b.disabled = false; n.textContent = '連不上雲端，等一下再試。你的進度還在這裡，沒有變。'; } }, 'sv-go');
      return [this.el('p', '', '進度會自動傳到雲端。瀏覽器的資料被清掉，或換手機、換電腦，輸入救援碼就能拿回來。'), b, n];
    }
    const m = Math.floor((Date.now() - (cl.s.at || 0)) / 6e4), k = this.el('p', 'sv-key', Rescue.show(cl.code)); k.setAttribute('aria-label', '救援碼');
    return [k, this.btn('複製救援碼', () => this.copy(Rescue.text(cl.code), n, () => { cl.s.cp = 1; cl.keep(); n.textContent = '複製好了，貼到 LINE 或備忘錄存起來'; }), 'sv-go'), n, this.el('p', '', '拿到這個碼的人都能讀取和覆蓋這份進度，不要公開貼出來。'), this.el('p', '', cl.st === 'fail' ? '這次沒傳到雲端，等一下會自己再試。進度還在這裡。' : '每十分鐘自動傳一次。上次：' + (m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : Math.floor(m / 1440) + ' 天前'))];
  }
  /* 用救援碼到雲端拿，拿到一樣先比較再換 */
  async fetch(code, note) {
    if (note) note.textContent = '正在找…'; else this.page('正在找你的進度', this.el('p', '', '從雲端讀取中…'), this.btn('先不要', () => this.close(), 'sv-x')); const mark = this.r.firstChild, g = await this.c.cloud.read(code); if (!this.open || this.r.firstChild !== mark) return;
    if (!g.err) { this.ask(g.st, '雲端的進度', { code, got: g }); return; } const t = { none: '找不到這個救援碼。看看有沒有少一個字。你這裡的進度沒有變。', net: '連不上雲端，等一下再試。你這裡的進度沒有變。', bad: '雲端這份進度讀不出來。你這裡的進度沒有變。' }[g.err]; if (note) note.textContent = t; else this.page('沒有讀到進度', this.el('p', '', t), this.btn('再試一次', () => this.fetch(code), 'sv-go'), this.btn('關閉', () => this.close(), 'sv-x'));
  }
  /* 同一個碼，別的裝置也玩過：兩份並排，玩家自己選，不會偷偷蓋掉 */
  conflict() {
    const cl = this.c.cloud, o = cl.other, st = this.c.get(), more = Math.floor(st.kills) >= o.k, n = this.el('p', 'sv-note bad', ''); n.setAttribute('aria-live', 'polite');
    this.page('雲端有另一份進度', this.el('p', '', '同一個救援碼在別的裝置也玩過，要用哪一份？'), this.card(o.st, '雲端的進度', !more), this.card(st, '這裡現在的進度', more), this.btn('用雲端的', () => { this.c.use(o.st, false, { code: cl.code, got: o }); this.done(o.st); }, more ? '' : 'sv-go'),
      this.btn('留這裡的', async () => { n.textContent = '正在傳到雲端…'; const r = await cl.mineWins(); if (!this.open) return; if (r) this.main(); else n.textContent = '連不上雲端，等一下再試。兩份進度都沒有變。'; }, more ? 'sv-go' : ''), n, this.el('p', '', more ? '選「用雲端的」，這裡的會先收起來，之後還能換回來。選「留這裡的」，雲端那份會換成這一份。' : '選「用雲端的」，這裡的會先收起來，之後還能換回來。選「留這裡的」，會拿到新的救援碼，雲端那份不動。'), this.btn('先不選', () => this.close(), 'sv-x'));
  }
  ask(st, head, src) {
    const now = this.c.get(), fresh = !now || (!now.kills && !now.stage && !(now.time > 20)), kids = [this.card(st, head, 1)]; if (!fresh) kids.push(this.card(now, '這裡現在的進度')); kids.push(this.btn('用這份進度', () => { this.c.use(st, fresh, src); this.done(st, fresh); }, 'sv-go'));
    if (!fresh) kids.push(this.el('p', '', '現在的進度會先收起來，到設定的「' + (this.c.cloud ? '雲端存檔' : '進度備份') + '」就能換回來。')); kids.push(this.btn(fresh ? '不要，從頭玩' : '不要，留現在的', () => this.close(), 'sv-x')); this.page('要用這份進度嗎？', ...kids);
  }
  done(st) { this.page(this.c.cloud ? '拿回來了' : '搬好了', this.card(st, '接著從這裡玩', 1), ...(this.c.ios ? [this.el('p', '', '想放到主畫面：現在按分享 →「加入主畫面」。圖示裡沒看到進度的話，到設定的「進度備份」貼上同一個網址。')] : []), this.btn('開始玩', () => this.close(), 'sv-go')); }
  bad() { this.page('這份進度讀不到', this.el('p', '', '網址可能少了一截。請回到原本的遊戲，重新按一次「帶著進度打開新網址」，或用「複製」的方式。你這裡的進度沒有變。'), this.btn('知道了', () => this.close(), 'sv-go')); }
}
