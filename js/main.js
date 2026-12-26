/* 砍到天荒地凍 — 瀏覽器啟動、輸入、存檔、畫質自動調整 */
'use strict';
(() => {
  const HOME = location.hostname.endsWith('github.io');
  const KEY = 'chop-till-frozen-1', $ = (id) => document.getElementById(id), cv = $('gl'), hv = $('hud'), hc = hv.getContext('2d'); let game, dpr = 1, W = 0, Hh = 0, q = 1;
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } };
  /* 同時開兩個分頁時，只有最後操作的那個能存檔；切回舊分頁會先讀最新的，才不會把搬來的進度蓋掉 */
  const OWN = KEY + '-tab', ME = String(Date.now()) + Math.random(); const mine = () => { try { return localStorage.getItem(OWN) === ME; } catch (e) { return true; } }; const claim = () => { if (mine()) return; const s = load(); if (game && s) game.reset(s); if (cloud) cloud.s = ckv.get() || {}; try { localStorage.setItem(OWN, ME); } catch (e) { /* 無妨 */ } };
  const save = () => { if (!game || !mine()) return; try { const s = game.sim.save(); localStorage.setItem(KEY, JSON.stringify(s)); handOver(s); } catch (e) { /* 私密瀏覽時存不了，照玩 */ } };
  /* iPhone 的主畫面圖示有自己的一份儲存空間，但加入主畫面那一刻會把 Safari 的 cookie 一起帶過去，所以進度也放一份在 cookie */
  const ICON = navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches), CK = 'chop='; let ckT = 0;
  const handOver = (s) => { if (navigator.standalone !== false || !HOME || Date.now() - ckT < 6e4) return; ckT = Date.now(); const c = SaveCode.encode(s); if (c.length < 3800) document.cookie = CK + c + '; path=' + location.pathname.replace(/[^/]*$/, '') + '; max-age=34560000; samesite=lax; secure'; };
  /* 雲端存檔：只在 github.io、而且接好專案才開。自己的小紀錄跟著 cookie 一起到主畫面圖示 */
  let cloud = null; const CKEY = KEY + '-cloud', ckv = { get: () => { try { const s = JSON.parse(localStorage.getItem(CKEY)); if (s) return s; } catch (e) { /* 當作沒有 */ } try { const m = navigator.standalone && /chopc=([^;]+)/.exec(document.cookie); return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (e) { return null; } }, set: (s) => { try { localStorage.setItem(CKEY, JSON.stringify(s)); } catch (e) { /* 存不下就下次再說 */ } if (navigator.standalone === false) document.cookie = 'chopc=' + encodeURIComponent(JSON.stringify(s)) + '; path=' + location.pathname.replace(/[^/]*$/, '') + '; max-age=34560000; samesite=lax; secure'; } };
  const look = () => { if (cloud && cloud.on) cloud.look().then(r => { if (r === 'other' && box && !box.open) box.conflict(); }); };
  const fromSafari = () => { if (!navigator.standalone || !HOME) return null; const s = SaveCode.decode(document.cookie); return s && (s.kills || s.stage) ? s : null; };
  /* 進度備份與搬家 */
  const PREV = KEY + '-prev'; let box = null;
  const prev = () => { try { const s = JSON.parse(localStorage.getItem(PREV)); return s && s.v === 1 ? s : null; } catch (e) { return null; } };
  const mkBox = () => { if (HOME && CLOUD.project) { cloud = new Cloud({ get: () => game.sim.save(), mine, store: ckv, changed: () => { game.hud.cloud = cloud; } }); game.hud.cloud = cloud; }
    box = new SaveBox($('sv'), { home: HOME, cloud, icon: ICON, ios: navigator.standalone === false, get: () => game.sim.save(), prev, use: (st, fresh, src) => { try { if (!fresh) localStorage.setItem(PREV, JSON.stringify(game.sim.save())); } catch (e) { /* 存不下就只換進度 */ } game.reset({ ...JSON.parse(JSON.stringify(st)), t: Date.now() }); ckT = 0; save(); if (cloud) { if (src) cloud.link(src.code, src.got); else cloud.drop(); } }, closed: () => { for (const k in kd) kd[k] = 0; } }); game.saveBox = () => box.main(); game.hud.home = HOME;
    game.backup = () => { const url = SaveCode.link(game.sim.save()), ok = () => { game.sim.s.bk = game.sim.s.stage; game.sim.s.bkt = game.sim.s.time; game.hud.toast('備份複製好了，貼到 LINE 存起來', 'up'); save(); }, no = () => box.main(); try { navigator.clipboard.writeText(url).then(ok, no); } catch (e) { no(); } }; };
  /* 請瀏覽器不要自動清掉這裡的資料（不支援就算了） */
  let asked = false; const persist = () => { if (asked || !HOME) return; asked = true; try { navigator.storage.persist().catch(() => { }); } catch (e) { /* 舊瀏覽器沒有 */ } };
  const fromLink = () => { const rc = cloud && location.hash.indexOf('#R-') === 0 ? Rescue.read(location.hash) : null; if (rc) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 無妨 */ } if (rc !== cloud.code) box.fetch(rc); return; } if (location.hash.indexOf('CHOP1') < 0) return; const st = SaveCode.decode(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 無妨 */ } if (st) box.ask(st, '帶過來的進度'); else box.bad(); };
  const fail = (m) => { $('load').hidden = false; $('msg').textContent = m; };
  let gl; try { gl = cv.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; } if (!gl) { fail('這個瀏覽器沒有開啟 3D 繪圖（WebGL），換 Safari 或 Chrome 再試'); return; }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const snd = new Sound();
  /* 解析度：先看螢幕，再壓在大約 260 萬像素內；大螢幕多畫的像素看不太出來，卻會讓畫面變慢 */
  const size = () => { W = innerWidth; Hh = innerHeight; const sd = devicePixelRatio || 1; dpr = Math.min(sd, 2.5, Math.max(1, Math.sqrt(2.6e6 / (W * Hh)))) * q; const hd = Math.min(sd, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); hv.width = Math.round(W * hd); hv.height = Math.round(Hh * hd); hv._d = hd; if (game) { const cs = getComputedStyle($('safe')); game.hud.safe = { t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0 }; } };
  const away = (sec) => { const o = game.sim.offline(sec); if (o) game.hud.modal = { k: 'off', o }; };
  const start = () => {
    let s = load(), carried = false; if (!s && (s = fromSafari())) carried = true; try { game = new Game(gl, s, mk, snd); } catch (e) { console.error(e); fail('畫面啟動失敗，重新整理再試一次'); return; } try { localStorage.setItem(OWN, ME); } catch (e) { /* 無妨 */ } window.__game = game; game.dirty = save; game.wipe = () => { save(); if (cloud) cloud.drop(); }; mkBox(); size(); if (carried) { save(); game.hud.toast('進度接過來了', 'up'); } else if (s && s.t) away((Date.now() - s.t) / 1000); fromLink(); look(); if (HOME) checkNew(); else if (!box.open) box.hello(); addEventListener('hashchange', fromLink); $('load').hidden = true; requestAnimationFrame(loop);
    const f = document.fonts; if (f && f.load) Promise.all([f.load('900 20px GoRound', '砍肉'), f.load('700 20px GoRound', '砍肉')]).then(() => { game.view.cells = {}; game.view.paintAtlas(true); game.gfx.texture(game.view.cv, game.view.tex); game.hud.sp.clear(); }).catch(() => { });
  };
  /* 新版：回到畫面時看一下有沒有新版，等玩家停在營地、沒開任何視窗時，存檔後自己換上 */
  let ver = null, fresh = null, quiet = 0; const checkNew = () => { try { fetch('version.json?' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (!j || !j.v) return; if (!ver) ver = j.v; else if (j.v !== ver) fresh = j.v; }).catch(() => { }); } catch (e) { /* 沒有網路就算了 */ } };
  const swap = (dt) => { if (!fresh || !HOME) return; /* 只在自己的網址換；claude.ai 上不主動重新載入 */ const g = game, idle = !g.input.x && !g.input.z && J.id === null && !g.hud.panel && !g.hud.modal && !(box && box.open) && g.sim.p.z > MAP.gateZ + .5; quiet = idle ? quiet + dt : 0; if (quiet < 1.2) return; quiet = 0; const v = fresh; fresh = null; ver = v; try { if (sessionStorage.getItem(KEY + '-new') === v) return; sessionStorage.setItem(KEY + '-new', v); } catch (e) { return; } save(); location.reload(); };
  setInterval(() => { if (game && !document.hidden) checkNew(); }, 6e5);
  let last = 0, acc = 1 / 60, slowN = 0, sv = 0, lock = false, chk = null;
  const loop = (t) => {
    requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (!raw || raw > 1 || document.hidden) return; acc += (raw - acc) * .05;
    keys(); game.step(Math.abs(raw - acc) < .006 ? acc : raw); game.view.render(cv.width, cv.height); game.hud.draw(hc, W, Hh, hv._d); // 間隔的小抖動抹平，移動才滑順
    /* 跟不上 60 格就把解析度往下調一級；調了也沒變快（例如省電模式固定 30 格）就調回來，不白白變糊 */
    if (chk) { if (++chk.n > 90) { if (acc > chk.a * .94) { q = chk.q; lock = true; game.gfx.setShadow(chk.s); size(); } chk = null; } }
    else if (acc > .0192 && !lock) { if (++slowN > 45 && q > .55) { chk = { a: acc, q, s: game.gfx.ss, n: 0 }; q = Math.max(.55, q - .15); slowN = 0; if (q < .8) game.gfx.setShadow(1024); size(); } } else slowN = Math.max(0, slowN - 1);
    swap(raw); sv += raw; if (sv > 8) { sv = 0; save(); if (cloud) cloud.push(); }
  };
  /* 輸入：手指拖曳搖桿，或方向鍵 / WASD */
  try { if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', () => { if (game) game.hud.keys = true; }, { once: true }); } catch (e) { }
  const J = { id: null }, kd = {}; const setJ = (x, y) => { let dx = x - J.x, dy = y - J.y, l = Math.hypot(dx, dy); if (l > 54) { J.x += dx / l * (l - 54); J.y += dy / l * (l - 54); dx = dx / l * 54; dy = dy / l * 54; l = 54; } const m = l < 6 ? 0 : Math.min(1, l / 40), nx = l ? dx / l * m : 0, ny = l ? dy / l * m : 0; game.input.x = nx; game.input.z = ny; game.hud.joy = { x: J.x, y: J.y, dx: l ? dx / 54 : 0, dy: l ? dy / 54 : 0 }; };
  hv.addEventListener('pointerdown', (e) => { if (!game) return; claim(); persist(); snd.unlock(); e.preventDefault(); if (J.id !== null) return; J.id = e.pointerId; try { hv.setPointerCapture(e.pointerId); } catch (x) { /* 無妨 */ } if (game.hud.down(e.clientX, e.clientY)) { J.ui = true; return; } J.ui = false; J.x = e.clientX; J.y = e.clientY; setJ(e.clientX, e.clientY); });
  hv.addEventListener('pointermove', (e) => { if (e.pointerId !== J.id) return; if (J.ui) game.hud.move(e.clientX, e.clientY); else setJ(e.clientX, e.clientY); });
  const end = (e) => { if (e.pointerId !== J.id) return; J.id = null; snd.unlock(); if (J.ui) { if (e.type === 'pointerup') game.hud.up(); else { game.hud.dn = null; game.hud.hold = null; game.hud.press = null; } } else { game.input.x = game.input.z = 0; game.hud.joy = null; } };
  hv.addEventListener('pointerup', end); hv.addEventListener('pointercancel', end); hv.addEventListener('wheel', (e) => { if (game && game.hud.panel) game.hud.scroll = Math.max(0, Math.min(game.hud.maxSc || 0, game.hud.scroll + e.deltaY)); e.preventDefault(); }, { passive: false });
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, (e) => { if (!(e.target.closest && e.target.closest('#sv'))) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => { if (!game || e.metaKey || e.ctrlKey) return; if (box && box.open) { if (e.code === 'Escape') box.close(); return; } snd.unlock(); kd[e.code] = 1; if (e.code === 'KeyU' && game.sim.s.pads.stall) game.hud.panel ? game.hud.close() : game.hud.open(); const wl = game.sim.weps(), dg = /^(Digit|Numpad)([1-9])$/.exec(e.code), wi = dg ? +dg[2] - 1 : e.code === 'KeyQ' ? Math.max(wl.findIndex(q => q.id === (game.sim.s.wq || [])[1]), wl.length > 1 && !game.sim.s.wq ? 1 : 0) : -1; if (wl[wi] && game.sim.setWep(wl[wi].id)) game.hud.toast(wl[wi].name + '：' + wl[wi].note, wl[wi].icon); game.hud.keys = true; { const k = { KeyE: 'E', KeyR: 'R', KeyF: 'F', KeyC: 'C' }[e.code]; if (k !== undefined && !e.repeat && !game.hud.panel && !game.hud.modal) game.hud.useSup(k); } if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !game.hud.panel && !game.hud.modal) game.sim.act(); if (e.code === 'Escape') { game.hud.close(); if (game.hud.modal && game.hud.modal.k === 'set') game.hud.modal = null; } if (/^Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => { kd[e.code] = 0; }); addEventListener('blur', () => { for (const k in kd) kd[k] = 0; });
  $('setb').addEventListener('click', () => { if (!game || (box && box.open)) return; game.hud.close(); game.hud.modal = { k: 'set' }; game.hud.act('open'); });
  let kOn = false; const keys = () => { const x = (kd.ArrowRight || kd.KeyD ? 1 : 0) - (kd.ArrowLeft || kd.KeyA ? 1 : 0), z = (kd.ArrowDown || kd.KeyS ? 1 : 0) - (kd.ArrowUp || kd.KeyW ? 1 : 0); if (x || z) { const l = Math.hypot(x, z); game.input.x = x / l; game.input.z = z / l; kOn = true; } else if (kOn) { kOn = false; if (J.id === null) game.input.x = game.input.z = 0; } };
  addEventListener('resize', () => { if (game) size(); }); let hid = 0; document.addEventListener('visibilitychange', () => { if (!game) return; if (document.hidden) { hid = Date.now(); save(); if (cloud) cloud.push(1, true); } else if (hid) { claim(); const gone = Date.now() - hid; away(gone / 1000); hid = 0; if (gone > 3e5) look(); last = performance.now(); checkNew(); } }); addEventListener('pagehide', save);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); save(); }); cv.addEventListener('webglcontextrestored', () => location.reload());
  setTimeout(start, 30);
  try { if (location.hostname.endsWith('github.io')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { /* 沒有離線快取也能玩 */ }
})();
