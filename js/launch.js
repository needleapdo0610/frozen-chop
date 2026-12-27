/* 砍到天荒地凍 — 公開給大家玩之前要有的東西：關於、個資說明、畫面平靜一點。
   接在所有零件後面、main.js 前面。只包函式，不改規則，也不動存檔內容 */
'use strict';
const LAUNCH = (() => {
  const LA = { calm: false, KEY: 'chop-calm', box: null, REPO: 'https://github.com/needleapdo0610/frozen-chop', BACK: 'https://github.com/needleapdo0610/frozen-chop/issues' };
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 存不下就這次有效 */ } } };
  /* ---- 畫面平靜一點 ---- 沒選過就照系統的「減少動態效果」 */
  LA.setCalm = (on, keep) => { LA.calm = !!on; if (typeof IMP !== 'undefined') IMP.calm = LA.calm; if (keep) ls.set(LA.KEY, LA.calm ? '1' : '0'); };
  { const v = ls.get(LA.KEY); let sys = false; try { sys = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { sys = false; } LA.setCalm(v === null ? sys : v === '1'); }
  LA.toggle = () => LA.setCalm(!LA.calm, true);

  /* 平靜時：不震動、巨獸挨打不閃白、刀光和火花變淡變小。紅圈、血條、數字照舊，不影響躲招 */
  if (typeof View !== 'undefined' && typeof Gfx !== 'undefined') {
    const P = View.prototype, r0 = P.render, SOFT = [.74, .76, .9]; let on = null;
    P.render = function (...a) {
      if (!LA.calm) return r0.apply(this, a); const c = this.cam, b = this.sim.b, sh = c.shake, k = this.kick, D = this.sim.D && this.sim.D.b, L = [b, D].filter(Boolean).map(q => [q, q.flash, q.punch]);
      c.shake = 0; this.kick = { x: 0, z: 0 }; for (const q of L) { q[0].flash = 0; q[0].punch = (q[0].punch || 0) * .35; } const M = this.M, was = on; on = new Set([M.slash, M.tracer, M.tracerW].filter(Boolean));
      try { return r0.apply(this, a); } finally { on = was; c.shake = sh; this.kick = k; for (const [q, f, p] of L) { q.flash = f; q.punch = p; } }
    };
    const G = Gfx.prototype, d0 = G.draw, e0 = G.dec, mix = (v, i) => v * .3 + SOFT[i] * .7;
    G.draw = function (m, x, r = 1, g = 1, b = 1, glow = 0) { return on && on.has(m) ? d0.call(this, m, x, mix(r, 0), mix(g, 1), mix(b, 2), glow * .15) : d0.call(this, m, x, r, g, b, on && glow > .3 ? .3 : glow); };
    G.dec = function (x, y, z, w, h, kind, par, r, g, b, a, rot = 0, ad = 0, ...q) { if (on && kind === 14) { const s = Math.min(1, 1.6 / Math.max(.01, w)); return e0.call(this, x, y, z, w * s, h * s, kind, par, mix(r, 0), mix(g, 1), mix(b, 2), a * .35, rot, 0, ...q); } return e0.call(this, x, y, z, w, h, kind, par, r, g, b, a, rot, ad, ...q); };
  }

  /* ---- 視窗 ---- 用進度視窗那一套的樣子和開關 */
  const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const btn = (txt, fn, cls = '') => { const b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', () => fn(b)); return b; };
  const ln = (txt, href) => { const a = el('a', 'la-ln', txt); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  const para = (...k) => { const p = el('p'); for (const q of k) p.append(q); return p; };
  const ul = L => { const u = el('ul', 'la-ul'); for (const q of L) { const li = el('li'); for (const z of [].concat(q)) li.append(z); u.append(li); } return u; };
  const head = t => el('h3', 'la-h', t);
  const show = (box, title, ...k) => { box.page(title, ...k); box.r.scrollTop = 0; };
  LA.about = (box = LA.box) => {
    if (!box) return; const lab = () => '畫面平靜一點：' + (LA.calm ? '開著' : '關著');
    show(box, '關於這個遊戲',
      para('《砍到天荒地凍》是個人做好玩的免費網頁遊戲，打開就能玩，不用下載也不用註冊。'),
      ul([
        '不用花錢，沒有廣告，也沒有東西要用真的錢買。寶箱只吃遊戲裡拿到的鯛魚燒，轉盤只花賺來的銀魚幣。',
        '自己做的興趣作品，跟任何公司、品牌或別的遊戲都沒有合作或授權關係。',
        '程式和美術是我跟 AI 一起做的，一邊玩一邊改，還在長大。',
        '巨獸都是領便當的臨時演員，倒下以後會自己爬起來，去下一關繼續上班。',
      ]),
      head('會閃、會震動'), para('大招的時候刀光和火花很多。怕閃或容易暈，把這個打開：不震動、不閃白，刀光也會變淡。'),
      btn(lab(), b => { LA.toggle(); b.textContent = lab(); }),
      head('意見和問題'), para('哪裡壞掉，或覺得哪裡不妥，請到', ln('GitHub 的回報區', LA.BACK), '說一聲，會處理。'),
      head('用到的東西'), para('字型是', ln('昭源環方 Chiron GoRound TC', 'https://github.com/chiron-fonts/chiron-go-round-tc'), '，照 SIL Open Font License 1.1 使用（', ln('授權全文', LA.OFL), '）。造型和聲音都是用程式做出來的。'),
      btn('你的資料存在哪裡', () => LA.data(box)), btn('回去砍', () => box.close(), 'sv-go'));
  };
  LA.OFL = 'fonts/OFL.txt';
  LA.data = (box = LA.box) => {
    if (!box) return; const cl = LA.cloud(box), had = LA.codes(cl).length, safe = typeof Keep !== 'undefined', note = el('p', 'sv-note', ''); note.setAttribute('aria-live', 'polite');
    show(box, '你的資料',
      para('遊戲不會問你的名字、信箱、電話或位置，也沒有註冊、廣告追蹤和流量統計。'),
      head('存了什麼'), ul([
        '遊戲進度、音量、畫面設定' + (safe ? '，還有幾份比較舊的進度備份' : '') + '：存在你這台裝置的瀏覽器裡。',
        '在 iPhone 上，進度也會放一份在這個網站的 cookie，讓主畫面的圖示接得上。',
        (safe ? '雲端存檔玩幾分鐘後會自己打開，換手機才接得回來。不想要的話，到設定的「雲端存檔」裡關掉。' : '雲端存檔要自己打開才有。') + '開著的時候，進度會傳到 Google 的 Firebase。那裡只有進度、打倒幾隻、存檔時間' + (safe ? '，加上兩份比較舊的備份' : '') + '，用一串亂數救援碼來找，看不出是誰的。',
      ]),
      head('誰看得到'), ul([
        '知道救援碼的人可以讀取和蓋掉那份進度，所以不要公開貼出來。',
        '做這個遊戲的人在資料庫裡看得到那些進度，但不知道是誰的。',
        [(box.c && box.c.home === false ? '你現在開的是 claude.ai 上的版本；另一個網址的' : '') + '遊戲檔案放在 GitHub，雲端存檔放在 Google。跟所有網站一樣，他們的伺服器會看到你的 IP 位址，各自照', ln('GitHub', 'https://docs.github.com/site-policy/privacy-policies/github-privacy-statement'), '和', ln('Firebase', 'https://firebase.google.com/support/privacy'), '的規定處理。'],
      ]),
      head('想刪掉'), ...(had ? [para('先清雲端，再清這台裝置。清掉就拿不回來了。'), twice('清空雲端的進度', '真的要清空雲端？再按一次', async b => { b.disabled = true; note.textContent = '正在清…'; const r = await LA.blank(cl); b.disabled = false; note.textContent = r === 'ok' ? '雲端的進度清空了，救援碼也不能用了，雲端存檔也關掉了。' : r === 'wait' ? '剛剛才存過，等一分鐘再按一次。沒清完的會接著清。' : '連不上雲端，等一下再試。'; if (r === 'ok') b.remove(); })] : [para('清掉就拿不回來了。')]),
      twice('清掉這台裝置上的全部', '真的全部清掉？再按一次', () => LA.clear()), note,
      btn('回上一頁', () => LA.about(box)), btn('關閉', () => box.close(), 'sv-x'));
  };
  /* 按兩次才算，三秒沒按就收回 */
  const twice = (a, b, fn) => { let t = 0; return btn(a, q => { if (Date.now() - t < 4000) { t = 0; q.textContent = a; q.classList.remove('la-red'); fn(q); } else { t = Date.now(); q.textContent = b; q.classList.add('la-red'); setTimeout(() => { if (t && Date.now() - t >= 3900) { t = 0; q.textContent = a; q.classList.remove('la-red'); } }, 4000); } }); };
  LA.cloud = box => (box.c && box.c.cloud) || null;
  /* 雲端的規則不准刪整筆，所以用一段空的內容蓋掉：進度沒了，那串碼也讀不出東西 */
  LA.EMPTY = 'CHOP1.' + 'A'.repeat(53) + '.0000000';
  /* 這份進度在雲端用過的碼：現在的、上一個，還有每個碼旁邊兩份舊備份。主要那份放最後清 */
  LA.codes = cl => { if (!cl || !cl.s) return []; const side = typeof Rescue !== 'undefined' && Rescue.side, o = []; for (const c of [cl.s.old, cl.s.c]) if (c) o.push(...(side ? [0, 1].map(i => Rescue.side(c, i)) : []), c); return [...new Set(o)]; };
  LA.blank = async cl => {
    if (cl.busy) return 'wait'; cl.busy = true; /* 清的時候不要上傳 */
    try {
      for (const code of LA.codes(cl)) {
        const g = await cl.call(cl.docs() + '/saves/' + code); if (g.s === 404) continue; if (!g.ok || !g.j || !g.j.fields) return 'net'; const f = g.j.fields; if (f.d && f.d.stringValue === LA.EMPTY) continue; // 上次清過了
        const k = Math.max(1, Number(f.k && f.k.integerValue) || 1), name = 'projects/' + CLOUD.project + '/databases/(default)/documents/saves/' + code;
        const r = await cl.call(cl.docs() + ':commit', { writes: [{ update: { name, fields: { d: { stringValue: LA.EMPTY }, k: { integerValue: String(k) } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: true } }] });
        if (!r.ok) return r.s === 403 ? 'wait' : 'net';
      }
      cl.drop(); cl.s = { no: 1 }; cl.keep(); return 'ok'; /* no：玩家不要雲端，別自己再打開 */
    } finally { cl.busy = false; }
  };
  /* 這個網站放在這台裝置上的東西全部拿掉。同一個網域還有別的遊戲，只碰 chop 開頭的 */
  LA.clear = () => {
    const wipe = () => { for (const get of [() => localStorage, () => sessionStorage]) try { const st = get(); for (const k of Object.keys(st)) if (/^chop-/.test(k)) st.removeItem(k); } catch (e) { /* 沒有就算了 */ } for (const n of ['chop', 'chopc']) document.cookie = n + '=; path=' + location.pathname.replace(/[^/]*$/, '') + '; max-age=0; samesite=lax; secure'; };
    /* 存檔守門員在關頁面時會再寫一份到 IndexedDB，先請它停手、放開資料庫，才刪得掉 */ let shut = null; if (typeof Keep !== 'undefined') { Keep.last = null; Keep.save = () => 'ok'; Keep.mirror = () => { }; if (Keep._db) shut = Promise.resolve(Keep._db).then(d => { if (d) d.close(); }, () => { }); }
    wipe(); const go = () => { wipe(); location.reload(); }; /* 分頁記號也清掉了，所以關頁面時的自動存檔不會寫回來 */ let n = 0; const one = () => { if (!n++) go(); }; setTimeout(one, 2500);
    try { const L = [caches.delete('frozen-chop-site')]; if (globalThis.indexedDB) L.push(Promise.resolve(shut).then(() => indexedDB.databases ? indexedDB.databases() : [{ name: 'chop-keep' }]).then(d => Promise.all(d.filter(q => /^chop/.test(q.name || '')).map(q => new Promise(ok => { const x = indexedDB.deleteDatabase(q.name); x.onsuccess = x.onerror = x.onblocked = ok; }))))); Promise.all(L).then(one, one); } catch (e) { one(); }
  };

  /* 進度視窗做好時記住它，設定裡的按鈕才開得了 */
  if (typeof SaveBox !== 'undefined') { const B = SaveBox; SaveBox = class extends B { constructor(...a) { super(...a); LA.box = this; } }; } // eslint-disable-line no-class-assign
  /* 設定裡的「關於」：Hud 用 act('about') 叫 */
  if (typeof Game !== 'undefined') { const u0 = Game.prototype.ui; Game.prototype.ui = function (e, ...a) { if (e === 'about') { this.hud.modal = null; LA.about(); e = 'open'; } if (e === 'calm') { LA.toggle(); e = 'tap'; } return u0.call(this, e, ...a); }; }
  (globalThis.NAVQ = globalThis.NAVQ || []).push(M => { M.add({ group: 'me', id: 'about', name: '關於', icon: 'shout', ord: 10, say: '免費、個資、畫面平靜一點', open: H => H.act('about') }); });
  return LA;
})();
