/* 砍到天荒地凍 — 大野外和大森林（openwild.js）
   走出營地大門、穿過戰場就是野外：三塊接在一起的大草坡，到處是野牛群，打了就掉肉，會自己吸進背包。林場往外長成一整片森林。
   作法：每座營地的地圖（LAYOUTS）加幾塊 wild、wild2、wild3、forest2，地形、圍邊、找路都用原本的程式。
   前四隻「巨獸」換成野牛群，第五隻還是王。this.b 仍然是那一隻（血量、階段、開放順序都照舊），牛倒下就從它身上扣血、把該掉的肉掉出來，所以每秒收入照原本的公式算。
   放在 simple.js 後面、main.js 前面。拿掉這個檔案：玩家回到原本的地圖，進度都在。說明見 README.md。 */
'use strict';
const OW = (() => {
  const D = {"dawn":{"cells":{"forest2":{"s":"oval","x":-91.5,"z":8.7,"w":52,"h":46,"y":3.2,"need":"forest"},"wild":{"s":"oval","x":-9,"z":-74.4,"w":84,"h":58,"y":3.4},"wild2":{"s":"oval","x":-80.3,"z":-60.9,"w":76,"h":54,"y":3.4},"wild3":{"s":"oval","x":-59.1,"z":-102.6,"w":62,"h":50,"y":3.4}},"links":[{"a":"forest","b":"forest2","p":[[-67.5,7.5],[-68.5,7.6]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-2.8,-46.7],[-3.3,-48.7]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-46.5,-67.3],[-46.5,-67.3]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-38.9,-91.2],[-36.3,-89.8]],"w":16,"k":"open"}]},"ship":{"cells":{"forest2":{"s":"oval","x":-79.5,"z":9.7,"w":52,"h":46,"y":2,"need":"forest"},"wild":{"s":"oval","x":12.3,"z":-73.5,"w":84,"h":58,"y":1.2},"wild2":{"s":"oval","x":84.1,"z":-61.1,"w":76,"h":54,"y":1.2},"wild3":{"s":"oval","x":61.7,"z":-102.4,"w":62,"h":50,"y":1.2}},"links":[{"a":"forest","b":"forest2","p":[[-55.5,8.6],[-56.5,8.6]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[6.6,-45.8],[7,-47.7]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[50.1,-67],[50.1,-67]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[41.8,-90.7],[39.2,-89.2]],"w":16,"k":"open"}]},"volc":{"cells":{"forest2":{"s":"oval","x":-81,"z":8.7,"w":52,"h":46,"y":1.8,"need":"forest"},"wild":{"s":"oval","x":-0.3,"z":-81,"w":84,"h":58,"y":3},"wild2":{"s":"oval","x":-71.6,"z":-67.5,"w":76,"h":54,"y":3},"wild3":{"s":"oval","x":-50.4,"z":-109.2,"w":62,"h":50,"y":3}},"links":[{"a":"forest","b":"forest2","p":[[-57,7.5],[-58,7.6]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-0.1,-53],[-0.1,-55]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-37.8,-73.9],[-37.8,-73.9]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-30.2,-97.8],[-27.6,-96.4]],"w":16,"k":"open"}]},"spa":{"cells":{"forest2":{"s":"oval","x":-76.5,"z":19.7,"w":52,"h":46,"y":1.2,"need":"forest"},"wild":{"s":"oval","x":-0.7,"z":-71.5,"w":84,"h":58,"y":6.8},"wild2":{"s":"oval","x":71.1,"z":-59.1,"w":76,"h":54,"y":6.8},"wild3":{"s":"oval","x":48.7,"z":-100.4,"w":62,"h":50,"y":6.8}},"links":[{"a":"forest","b":"forest2","p":[[-52.5,18.5],[-53.5,18.6]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-6.4,-43.8],[-6,-45.7]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[37.1,-65],[37.1,-65]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[28.8,-88.7],[26.2,-87.2]],"w":16,"k":"open"}]},"wood":{"cells":{"forest2":{"s":"oval","x":-80.9,"z":17.1,"w":52,"h":46,"y":1,"need":"forest"},"wild":{"s":"oval","x":-32.6,"z":-66.8,"w":84,"h":58,"y":2.8},"wild2":{"s":"oval","x":38.9,"z":-79.8,"w":76,"h":54,"y":2.8},"wild3":{"s":"oval","x":-10.5,"z":-109.1,"w":62,"h":50,"y":2.8}},"links":[{"a":"forest","b":"forest2","p":[[-57.1,14.3],[-58.1,14.4]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-22.4,-39.7],[-23.1,-41.6]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[5.1,-73.6],[5.1,-73.6]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-19.7,-91.4],[-21.1,-88.8]],"w":16,"k":"open"}]},"ruin":{"cells":{"forest2":{"s":"oval","x":-87.5,"z":8.9,"w":52,"h":46,"y":2.5,"need":"forest"},"wild":{"s":"oval","x":-0.3,"z":-88.5,"w":84,"h":58,"y":4.8},"wild2":{"s":"oval","x":-69.4,"z":-70.3,"w":76,"h":54,"y":4.8},"wild3":{"s":"oval","x":-53.5,"z":-113.7,"w":62,"h":50,"y":4.8}},"links":[{"a":"forest","b":"forest2","p":[[-63.5,7.8],[-64.5,7.8]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-0.1,-60.5],[-0.1,-62.5]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-36.6,-78.9],[-36.6,-78.9]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-32.2,-103.6],[-29.5,-102.3]],"w":16,"k":"open"}]},"auro":{"cells":{"forest2":{"s":"oval","x":0,"z":76.8,"w":52,"h":46,"y":-2,"need":"forest"},"wild":{"s":"oval","x":71.8,"z":-39.9,"w":84,"h":58,"y":-1.9},"wild2":{"s":"oval","x":26.5,"z":-79.8,"w":76,"h":54,"y":-1.9},"wild3":{"s":"oval","x":87.3,"z":-83.6,"w":62,"h":50,"y":-1.9}},"links":[{"a":"forest","b":"forest2","p":[[0,55.8],[0,56.8]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[48,-14.9],[50.7,-17.8]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[48.1,-60.7],[48.1,-60.7]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[80.8,-65.2],[79.8,-62.4]],"w":16,"k":"open"}]},"bone":{"cells":{"forest2":{"s":"oval","x":84.8,"z":3.9,"w":52,"h":46,"y":1.8,"need":"forest"},"wild":{"s":"oval","x":-86.6,"z":-38.4,"w":84,"h":58,"y":-2.2},"wild2":{"s":"oval","x":-38.3,"z":-76.6,"w":76,"h":54,"y":-2.2},"wild3":{"s":"oval","x":-99.7,"z":-82.5,"w":62,"h":50,"y":-2.2}},"links":[{"a":"forest","b":"forest2","p":[[60.8,3.2],[61.8,3.2]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-60.9,-12.3],[-65.1,-16.6]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-61.3,-58.4],[-61.3,-58.4]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-94.2,-63.9],[-93.3,-61.1]],"w":16,"k":"open"}]},"cave":{"cells":{"forest2":{"s":"oval","x":-87.7,"z":33.4,"w":52,"h":46,"y":-1.7,"need":"forest"},"wild":{"s":"oval","x":-15.9,"z":-63,"w":84,"h":58,"y":3.5},"wild2":{"s":"oval","x":58,"z":-65.9,"w":76,"h":54,"y":3.5},"wild3":{"s":"oval","x":19.9,"z":-100.5,"w":62,"h":50,"y":3.5}},"links":[{"a":"forest","b":"forest2","p":[[-64.2,29],[-65.2,29.2]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-23.6,-35.5],[-23.1,-37.4]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[23,-64.5],[23,-64.5]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[5.1,-85.1],[3.1,-82.9]],"w":16,"k":"open"}]},"lake":{"cells":{"forest2":{"s":"oval","x":-93.7,"z":-5.8,"w":52,"h":46,"y":2.5,"need":"forest"},"wild":{"s":"oval","x":-0.5,"z":-72.9,"w":58,"h":46,"y":-2},"wild2":{"s":"oval","x":-61,"z":-78.5,"w":76,"h":54,"y":-2},"wild3":{"s":"oval","x":-17.4,"z":-109.8,"w":62,"h":50,"y":-2}},"links":[{"a":"forest","b":"forest2","p":[[-69.8,-3.6],[-70.8,-3.7]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-0.1,-24.9],[-0.3,-52.9]],"w":9,"k":"open"},{"a":"wild","b":"wild2","p":[[-26.3,-75.3],[-26.3,-75.3]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-9.1,-91.8],[-7.9,-89.1]],"w":16,"k":"open"}]},"shroom":{"cells":{"forest2":{"s":"oval","x":-70,"z":19.1,"w":52,"h":46,"y":-1,"need":"forest"},"wild":{"s":"oval","x":-45,"z":-70.8,"w":84,"h":58,"y":4.5},"wild2":{"s":"oval","x":18.5,"z":-96.8,"w":76,"h":54,"y":4.5},"wild3":{"s":"oval","x":-39.1,"z":-115.6,"w":62,"h":50,"y":4.5}},"links":[{"a":"forest","b":"forest2","p":[[-46.5,14.7],[-47.5,14.9]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-24,-42.6],[-27.6,-47.4]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-11.7,-84.5],[-11.7,-84.5]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-41.6,-96.7],[-42,-93.7]],"w":16,"k":"open"}]},"storm":{"cells":{"forest2":{"s":"oval","x":-66.7,"z":-15.2,"w":52,"h":46,"y":2.8,"need":"forest"},"wild":{"s":"oval","x":-0.3,"z":-78,"w":84,"h":58,"y":3.3},"wild2":{"s":"oval","x":66.7,"z":-56.5,"w":76,"h":54,"y":3.3},"wild3":{"s":"oval","x":55.1,"z":-100.7,"w":62,"h":50,"y":3.3}},"links":[{"a":"forest","b":"forest2","p":[[-44.7,-6.7],[-45.7,-7]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-0.1,-50],[-0.1,-52]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[34.9,-66.7],[34.9,-66.7]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[33,-91.7],[30.3,-90.5]],"w":16,"k":"open"}]},"fest":{"cells":{"forest2":{"s":"oval","x":-96.2,"z":20.4,"w":52,"h":46,"y":2.3,"need":"forest"},"wild":{"s":"oval","x":12.9,"z":-89.8,"w":84,"h":58,"y":3.3},"wild2":{"s":"oval","x":-60.4,"z":-96.6,"w":76,"h":54,"y":3.3},"wild3":{"s":"oval","x":-16.8,"z":-129.8,"w":62,"h":50,"y":3.3}},"links":[{"a":"forest","b":"forest2","p":[[-72.7,16],[-73.7,16.2]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[6.8,-60.1],[7.6,-64]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-25.7,-93.4],[-25.7,-93.4]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-4.5,-113.2],[-2.7,-110.8]],"w":16,"k":"open"}]},"blade":{"cells":{"forest2":{"s":"oval","x":-42,"z":-54.8,"w":52,"h":46,"y":3.8,"need":"forest"},"wild":{"s":"oval","x":29.5,"z":-58.7,"w":84,"h":58,"y":2.3},"wild2":{"s":"oval","x":101.3,"z":-46.3,"w":76,"h":54,"y":2.3},"wild3":{"s":"oval","x":78.9,"z":-87.6,"w":62,"h":50,"y":2.3}},"links":[{"a":"forest","b":"forest2","p":[[-28.9,-37.1],[-29.5,-37.9]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[21.8,-31.2],[22.3,-33.1]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[67.3,-52.2],[67.3,-52.2]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[59,-75.9],[56.4,-74.4]],"w":16,"k":"open"}]},"cloud":{"cells":{"forest2":{"s":"oval","x":-97.9,"z":11.6,"w":52,"h":46,"y":3.3,"need":"forest"},"wild":{"s":"oval","x":1.7,"z":-71.3,"w":84,"h":58,"y":3},"wild2":{"s":"oval","x":-67.4,"z":-53.1,"w":76,"h":54,"y":3},"wild3":{"s":"oval","x":-51.5,"z":-96.5,"w":62,"h":50,"y":3}},"links":[{"a":"forest","b":"forest2","p":[[-73.9,12.1],[-74.9,12.1]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[3.9,-43.4],[3.7,-45.4]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-34.6,-61.7],[-34.6,-61.7]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-30.2,-86.4],[-27.5,-85.1]],"w":16,"k":"open"}]},"star":{"cells":{"forest2":{"s":"oval","x":-80,"z":1.6,"w":52,"h":46,"y":1.8,"need":"forest"},"wild":{"s":"oval","x":80,"z":28,"w":84,"h":58,"y":-3},"wild2":{"s":"oval","x":48.1,"z":73.3,"w":76,"h":54,"y":-3},"wild3":{"s":"oval","x":109.3,"z":68.2,"w":62,"h":50,"y":-3}},"links":[{"a":"forest","b":"forest2","p":[[-56.1,3.8],[-57.1,3.7]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[39.1,29.7],[41.1,29.6]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[63.4,51.6],[63.4,51.6]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[97.1,51.5],[95.4,49.1]],"w":16,"k":"open"}]},"gear":{"cells":{"forest2":{"s":"oval","x":22.4,"z":-71.5,"w":52,"h":46,"y":4,"need":"forest"},"wild":{"s":"oval","x":-84.5,"z":-39.5,"w":84,"h":58,"y":1.8},"wild2":{"s":"oval","x":-44.2,"z":-81.7,"w":76,"h":54,"y":1.8},"wild3":{"s":"oval","x":-107.4,"z":-81.6,"w":62,"h":50,"y":1.8}},"links":[{"a":"forest","b":"forest2","p":[[15.2,-51.5],[15.6,-52.4]],"w":13,"k":"open","need":"forest"},{"a":"field","b":"wild","p":[[-60.2,-14.8],[-63,-17.6]],"w":11,"k":"open"},{"a":"wild","b":"wild2","p":[[-63.5,-61.6],[-63.5,-61.6]],"w":16,"k":"open"},{"a":"wild","b":"wild3","p":[[-97.8,-64],[-96.4,-61.4]],"w":16,"k":"open"}]}};
  const NAME = { wild: '近郊草坡', wild2: '遠山荒原', wild3: '天邊雪原' }, WK = ['wild', 'wild2', 'wild3'], RK = ['field', ...WK];
  const C = {
    N: [60, 106, 106, 108], MORE: 8, MAX: 114,          // 主角身邊同時幾頭：門口、近郊、荒原、天邊
    off: false,                   // 舊測試用：關掉野外的牛群
    RATE: 60,                     // 一秒最多補幾頭
    MEAT: [1, 1.08, 1.16, 1.25],     // 越遠每頭肉越多
    K: 2.1,                       // 一群的血放大幾倍（一刀掃到好幾頭，算好幾份傷害）；隊員和機器的傷害也乘一樣多，所以放著不動的收入不變
    GAP0: 3.6,                    // 原本兩隻巨獸中間空幾秒
    MUL: [.8, .3],              // 整片野外的肉一起乘這個；第一百隻以後慢慢加，第四百隻加滿（要全部調慢，改第一個就好）
    PLAY: 4,                    // 主角在牛群裡揮一下，抵得上原本砍巨獸幾下
    LOG: .62,                     // 一次倒更多棵，每根木頭少一點：木頭大約是原本的一倍半，不會暴漲
    FULL: 42, HARD: .04, TOUGH: 10, // 一秒倒超過這麼多隻，新來的就結實一點；調得多快；最多幾倍
    CUT: 3, PULL: 24, LEAD: .8,   // 畫面旁邊多遠就收掉；多遠以內都會靠過來；往你跑的方向湊
    TOP: [3, .05, 20],           // 主角掃牛一秒最多賺「站著一直砍一隻巨獸」的幾倍：一開始幾倍、每一百隻多幾倍、最多幾倍（在大門口實際打巨獸，量出來一直是 1.5 到 1.9 倍）
    FAR: [1, 1, 1, 1],   // 走越遠，上面那個上限放寬一點
    LATE: .4,                     // 第 80 隻以後，走遠時隊伍打的肉再多幾成
    BANK: 3,                      // 沒用完的收入額度最多存幾秒
    OLD: [.33, 190, 265],           // 很後期上面那個上限少幾成、第幾隻開始、第幾隻算滿
    KING: .6,                     // 第 80 隻以後，野外的獸王多掉幾成
    LONG: .35,                    // 一群的血和肉一起放大這麼多：每秒的肉不變，打倒一群的時間跟原本一隻巨獸一樣，新玩家才不會一下衝太快；第 150 隻以後慢慢收掉
    LAST: 13,                     // 一群最少打這麼多秒
    PAY: .02,                     // 隊伍和機器很強的時候，主角打一頭最少也值機器這麼多秒的收入
    BULL: [0, .35, .5, .7],       // 一群野牛裡有大公牛帶頭的機會
    SMALL: [0, .3, .34, .38],     // 野外有幾成是雪麻糬那幾種小怪
    BOAR: [.1, .16, .1, .08], RAM: [.06, .08, .16, .2], // 雪山豬多半在近郊，捲角羊多半在遠處
    KIND: { calf: { r: .45, sc: .95, hp: .6, sp: 3.6 }, cow: { r: .62, sc: 1.32, hp: 1, sp: 2.8 }, bull: { r: .95, sc: 1.8, hp: 4.5, sp: 2.3 }, boar: { r: .46, sc: 1.2, hp: .6, sp: 4.4 }, ram: { r: .52, sc: 1.25, hp: .8, sp: 3.2 },
      bun: { r: .43, sc: 1.12, hp: .5, sp: 3.8, sm: 1 }, shell: { r: .5, sc: 1.12, hp: .8, sp: 2.2, sm: 1 }, berry: { r: .48, sc: 1.12, hp: .7, sp: 3, sm: 1 }, nut: { r: .44, sc: 1.12, hp: .6, sp: 3.4, sm: 1 }, mini: { r: .27, sc: 1.12, hp: .2, sp: 4.2, sm: 1 }, gold: { r: .46, sc: 1.2, hp: 2.2, sp: 6, sm: 1 }, boss: { r: .95, sc: 2.25, hp: 9, sp: 2.4, sm: 1 } },
    GAP: { forest: 1.86, forest2: 1.98, wild: 2.1 }, TREE: 1.9,  // 樹的間隔；長回來快幾倍
  };
  Lay.RG.wild = 0;
  /* 牛群的樣子在 simple.js；那個檔拿掉的時候這裡也不開，回到原本的地圖 */
  if (typeof HERD !== 'undefined') for (const id in D) { const L = LAYOUTS[id], q = D[id]; if (!L) continue; L.ow = 1; L.trees0 = L.trees; for (const k in q.cells) L.cells[k] = { ...q.cells[k] }; L.links.push(...q.links.map(l => ({ ...l, ow: 1 }))); L.rp = null; }
  /* 一片一片的小樹林：平滑的雜訊，超過門檻的地方長樹 */
  const h2 = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); }, sm = t => t * t * (3 - 2 * t);
  const noise = (x, z, s) => { const u = x / s, v = z / s, i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
  const wood = (x, z) => noise(x * .8 + z * .6 + 40, z * .8 - x * .6 - 17, 13) * .72 + noise(x * .5 - z * .87, z * .5 + x * .87 + 9, 5.3) * .28; // 0 到 1；大於 WD 就是小樹林
  const WD = .635;
  const edge = (L, x, z) => { let d = 1e9; for (const k of WK) if (L.cells[k]) d = Math.min(d, Lay.sd(L.cells[k], x, z)); return d; };
  /* 種樹：原本的 42 棵留在原位，空的地方照間隔補滿；屋子、踏板、路和樹王旁邊留空 */
  const plant = L => {
    if (L.owT) return L.owT; const o = L.trees0.slice(), C0 = L.cells, B = []; let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const pts = v => { if (!Array.isArray(v)) return; if (typeof v[0] === 'number' && v.length < 5) B.push([v[0], v[1], 2.2]); else v.forEach(pts); }; for (const k in L.pads) pts(L.pads[k]); for (const k in L.at) pts(L.at[k]); for (const k in L.fac) pts(L.fac[k]);
    { const h = L.at.shedIn; let b = null, bd = 1e9; for (const t of L.trees0) if (t[2]) { const d = Math.hypot(t[0] - h[0], t[1] - h[1]); if (d < bd) { bd = d; b = t; } } for (const t of L.trees0) if (t[2]) B.push([t[0], t[1], t === b ? 4 : 2]); }
    const G = new Map(), key = (x, z) => Math.floor(x / 3) + ',' + Math.floor(z / 3), put = t => { const k = key(t[0], t[1]); let a = G.get(k); if (!a) G.set(k, a = []); a.push(t); }, near = (x, z, d) => { const i = Math.floor(x / 3), j = Math.floor(z / 3); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of G.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(t[0] - x, t[1] - z) < d) return true; return false; }; o.forEach(put);
    /* 進林場的門口到木料棚，留一條走得過去的路；林子深處也有一條小徑 */
    const LK = L.links.filter(l => /^forest/.test(l.a) || /^forest/.test(l.b)), P0 = LK.filter(l => !l.ow).map(l => /^forest/.test(l.a) ? l.p[0] : l.p[l.p.length - 1]), way = P0.map(p => ({ p: [p, L.at.shedIn], w: 2.6 }));
    for (const k of ['forest', 'forest2', ...WK]) {
      const q = C0[k]; if (!q) continue; const w = WK.includes(k), D1 = C.GAP[w ? 'wild' : k]; let row = 0; for (let z = q.z - q.h / 2 + .8; z < q.z + q.h / 2; z += D1 * .88, row++) for (let x = q.x - q.w / 2 + .8 + (row % 2 ? D1 / 2 : 0); x < q.x + q.w / 2; x += D1) {
        const X = Math.round((x + (r() - .5) * .55) * 100) / 100, Z = Math.round((z + (r() - .5) * .55) * 100) / 100; if (Lay.sd(q, X, Z) > -(w ? 3.2 : 1.1)) continue; if (w && (wood(X, Z) < WD || L.links.some(l => l.ow && Lay.sl(l, X, Z) < 3) || Lay.sd(C0.field, X, Z) < 4)) continue; if (!w && r() < .05) continue;
        if (near(X, Z, D1 * .72) || B.some(b => Math.hypot(b[0] - X, b[1] - Z) < b[2]) || way.some(l => Lay.sl(l, X, Z) < 0) || LK.some(l => !l.ow && Lay.sl(l, X, Z) < 1.4) || (L.roads || []).some(l => Lay.sl(l, X, Z) < .9)) continue; if (L.block && L.block.some(b => Math.hypot(b[0] - X, b[1] - Z) < b[2] + .8)) continue; const t = [X, Z]; put(t); o.push(t);
      }
    } return L.owT = o;
  };
  /* 野外的地微微起伏，站在上面看得出遠近 */
  const bump = (L, x, z, y, d) => { if (d < 1) return y; const k = Math.min(1, (d - 1) / 9); return y + k * ((noise(x, z, 17) - .5) * 1.7 + (noise(x + 9, z + 5, 7) - .5) * .45); };
  { const o = Lay.y0, flatW = L => { if (L.owF === undefined) { const y = L.cells.field.y || 0; L.owF = WK.every(k => !L.cells[k] || (L.cells[k].y || 0) === y) ? 1 : 0; } return L.owF; }; Lay.y0 = function (L, x, z) { if (!L.ow) return o.call(this, L, x, z); const d = -edge(L, x, z), y = d > 3 && flatW(L) ? L.cells.field.y || 0 : o.call(this, L, x, z); return bump(L, x, z, y, d); }; }
  /* 高度表：野外很大，中間直接算，不用每一格都問過所有的地和路 */
  { const o = Lay.lift; Lay.lift = function (L) {
    if (!L.ow || !Object.values(L.cells).some(q => q.y)) return o.call(this, L); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const Q = Object.values(L.cells); for (const q of Q) { a = Math.min(a, q.x - q.w / 2); b = Math.max(b, q.x + q.w / 2); c = Math.min(c, q.z - q.h / 2); d = Math.max(d, q.z + q.h / 2); } a -= 24; c -= 28; b += 24; d += 26;
    const st = .5, nx = Math.ceil((b - a) / st) + 1, nz = Math.ceil((d - c) / st) + 1, H = new Float32Array(nx * nz), fw = L.cells.field.y || 0, flat = WK.every(k => !L.cells[k] || (L.cells[k].y || 0) === fw), N = new Uint8Array(nx * nz), box = (x0, x1, z0, z1, f) => { const i0 = Math.max(0, Math.floor((x0 - 1.2 - a) / st)), i1 = Math.min(nx - 1, Math.ceil((x1 + 1.2 - a) / st)), j0 = Math.max(0, Math.floor((z0 - 1.2 - c) / st)), j1 = Math.min(nz - 1, Math.ceil((z1 + 1.2 - c) / st)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (N[k] !== 2) { const v = f(a + i * st, c + j * st); if (v > N[k]) N[k] = v; } } };
    for (const k in L.cells) { const q = L.cells[k], w = flat && WK.includes(k); box(q.x - q.w / 2, q.x + q.w / 2, q.z - q.h / 2, q.z + q.h / 2, (x, z) => { const v = this.sd(q, x, z); return v < 1 ? w && v < -3 ? 2 : 1 : 0; }); } for (const l of L.links) { const X = l.p.map(p => p[0]), Z = l.p.map(p => p[1]), w = l.w / 2; box(Math.min(...X) - w, Math.max(...X) + w, Math.min(...Z) - w, Math.max(...Z) + w, (x, z) => this.sl(l, x, z) < 1 ? 1 : 0); }
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) if (N[k]) { const x = a + i * st, z = c + j * st; H[k] = N[k] === 2 ? bump(L, x, z, fw, -edge(L, x, z)) : this.y0(L, x, z); } this.g = { a, c, nx, nz, st, H, flat: false };
  }; }
  /* 野外中間的地面用大一點的格子畫（起伏很緩，看不出差別），開營地才不會慢；camps.js 的 ground 會問這個 */
  const step = (L, x, z, r) => { if (!L.ow) return 1; for (const k in L.cells) if (!WK.includes(k) && Lay.sd(L.cells[k], x, z) < r + 2) return 1; if (edge(L, x, z) > -r * .2) return 2; return 4; };
  { const o = Lay.use; Lay.use = function (L) { if (L.ow) L.trees = C.off ? L.trees0 : plant(L); return o.call(this, L); }; }
  const has = () => !C.off && !!(Lay.now && Lay.now.ow), kd = p => { const k = Lay.cell(p.x, p.z); return k; };
  /* 在哪一塊：-1 不在野外也不在門口的戰場，0 戰場，1 近郊，2 荒原，3 天邊 */
  const dep = p => has() ? RK.indexOf(kd(p)) : -1;
  const on = S => !!(S.ow && S.s && has());
  const inn = p => dep(p) >= 0, wildAt = p => dep(p) > 0;
  /* 把東西留在這幾塊裡面 */
  const keep = (o, m = 1.2) => { const L = Lay.now, S = []; for (const k of RK) if (L.cells[k]) S.push([Lay.sd, L.cells[k]]); for (const l of L.links) if (l.ow && l.a !== 'forest') S.push([Lay.sl, l]); for (let n = 0; n < 3; n++) { let b = null, d = 1e9; for (const s of S) { const q = s[0].call(Lay, s[1], o.x, o.z); if (q < d) { d = q; b = s; } } if (d <= -m) break; const e = .01, gx = b[0].call(Lay, b[1], o.x + e, o.z) - b[0].call(Lay, b[1], o.x - e, o.z), gz = b[0].call(Lay, b[1], o.x, o.z + e) - b[0].call(Lay, b[1], o.x, o.z - e), g = Math.hypot(gx, gz) || 1; o.x -= gx / g * (d + m); o.z -= gz / g * (d + m); } return o; };
  return { D, C, step, NAME, WK, RK, noise, wood, WD, plant, has, on, dep, inn, wildAt, keep, edge };
})();
globalThis.OW = OW;

/* ================= 規則：野牛群 ================= */
{
  const P = Sim.prototype, wrap = (k, f) => { const o = P[k]; if (typeof o !== 'function') { console.warn('openwild：找不到 Sim.' + k); return; } P[k] = function (...a) { return f.call(this, o, ...a); }; }, H = OW.C, nil = () => { }, NOB = { tg: null }, BIG = 1e6;
  const G0 = () => MAP.gates[0], home = () => G0().beast, near2 = (p, q) => dist(p.x, p.z, q[0], q[1]);
  /* 牛群跟著誰：主角在野外或戰場就跟主角，在村子裡就待在大門外 */
  const anchor = S => { const p = S.p, B = home(); return OW.inn(p) ? { x: p.x, z: p.z, me: 1, d: OW.dep(p) } : { x: B[0], z: B[1] + 2, me: 0, d: 0 }; };
  const mk = () => ({ C: [], dead: [], D: [], on: 0, st: 'fight', acc: 0, k: 0, com: 0, comT: 0, ram: 6, u: 1, V: 1, pm: 1, tg: null, sw: 0, f: 1, mach: 0, kp: 0, ps: 0, pt: 14, buf: 0, t: 0, r0: 9.5, got: 0, gotT: 0, pay: 0, cap: 0 });
  /* 主角一下大概多痛：牛的血照這個定，大多一兩下一頭 */
  const hitOf = (S, max) => { const W = S.wep(), t = S.st; let u = 1; try { u = S.power(W) / (W.dmg || 1); } catch (e) { u = 1; } return (t.pd * (W.arm ? 1.1 : W.dmg) * u + max * BAL.mine * (W.arm ? .8 : W.cd * W.mine)) * S.mix(0) * (1 + t.powl) * (1 + t.crit); };
  /* 主角站著一直砍同一隻巨獸，一秒大概打多少（用帶著的武器裡最強的那把算，跟手上拿哪把沒關係） */
  const refP = S => { const t = S.st, b = S.b; let w = 0; for (const W of S.weps()) w = Math.max(w, W.dmg / W.cd); return (t.pd * w + b.max * BAL.mine) * S.mix(0) * (1 + t.powl) * (1 + 2 * t.crit) * t.aspd / BAL.chop; };
  const size = S => { const h = S.ow, b = S.b; h.u = clamp(hitOf(S, h.pm / h.ks) * 1.35, h.pm / 1700, h.pm / 14); void b; };
  const say = S => { const h = S.ow, b = S.b; h.left = b.herd ? Math.max(0, Math.ceil(b.hp / h.u)) : 0; };

  /* ---- 出牛：一小群一小群，從看不到的地方走進來 ---- */
  const SM = ['bun', 'shell', 'berry', 'nut'], smalls = S => typeof WILD !== 'undefined' && WILD.open(S);
  const add = (S, x, z, o = {}) => {
    const h = S.ow, d = Math.max(0, OW.dep({ x, z })), k = o.k || 'cow', K = H.KIND[k], hp = h.u * K.hp * (.85 + R() * .3) * (h.hard || 1), c = { cow: 1, sm: K.sm, k, x, z, r: K.r, sc: K.sc * (.93 + R() * .14), hp, max: hp, rot: R() * TAU, w: 0, t: o.t === undefined ? 9 : o.t, walk: R() * 6, ph: R() * TAU, v: Math.floor(R() * 3), d, flash: 0, sq: 0, sh: 0, kx: 0, kz: 0, spd: 0, st: 'go', gx: x, gz: z, gt: R(), hx: x, hz: z, px: 0, pz: 0, pu: undefined, pw: 0, lo: false, lf: -999, who: null, stun: 0, wt: 0, flee: 0, far: 0, slow: 0, rf: 0, rq: null, rv: null }; if (h.C.length < H.MAX + 5) h.C.push(c); return c;
  };
  /* 一次來一群同一種的：野牛（夾幾頭小牛、大公牛）、雪山豬、捲角羊；野外還有雪麻糬那幾種小怪 */
  const kindOf = (S, d) => { if (d > 0 && smalls(S) && R() < H.SMALL[d]) return SM[Math.floor(R() * 4)]; const u = R(); return u < H.BOAR[d] ? 'boar' : u < H.BOAR[d] + H.RAM[d] ? 'ram' : 'cow'; };
  const pack = (S, A, o = {}) => {
    const h = S.ow, p = S.p, pop = !o.near && A.me && h.nr < 12 && h.kp > 3 && R() < .6 /* 身邊快空了：直接從雪裡蹦出來一群 */, r0 = o.near ? 4 : pop ? 4.6 : h.r0 * (h.kp > 12 ? .86 : 1), rush = h.ps === 1, n = (rush ? 11 : 7) + Math.floor(R() * 6), v = Math.hypot(p.vx, p.vz), head = A.me && v > 3 ? Math.atan2(p.vx, p.vz) : null; let q = null;
    for (let i = 0; i < 14; i++) { const a = o.near ? R() * TAU : head !== null && R() < .4 ? head + (R() - .5) * 2.2 : (h.dir = (h.dir || 0) + 2.4 + R() * .9), up = Math.max(0, -Math.cos(a)), d = o.near ? r0 + Math.sqrt(R()) * 11 : pop ? r0 + R() * 4 : r0 * (1 + up * .55) + R() * 4, e = { x: A.x + Math.sin(a) * d, z: A.z + Math.cos(a) * d }; const run = head !== null && R() < .55; if (run && !o.near) { /* 主角在跑：前面的路上先站好一群 */ const w = head + (R() - .5) * 1.3, l = 9 + R() * 5 + Math.max(0, -Math.cos(w)) * 4; e.x = A.x + Math.sin(w) * l; e.z = A.z + Math.cos(w) * l; } else if (!o.near && !pop && A.me) { /* 從畫面外面一點點進來：左右兩邊最多，再來是上面，下面最少 */ const u = R(), w = h.r0 - 1.2 + R() * 2.5; if (u < .55) { e.x = A.x + (u < .275 ? -w : w); e.z = A.z - 13 + R() * 18; } else if (u < .85) { e.x = A.x + (R() - .5) * 13; e.z = A.z - 16 - R() * 4; } else { e.x = A.x + (R() - .5) * 13; e.z = A.z + 8 + R() * 2; } } const x = e.x, z = e.z; OW.keep(e, 2); if (Math.hypot(e.x - x, e.z - z) > 5 && i < 12) continue; if (OW.wood(e.x, e.z) > OW.WD - .03 && OW.wildAt(e) && i < 12) continue; if (dist(e.x, e.z, p.x, p.z) < (o.near ? 3 : pop ? 4 : 6.5) && i < 13) continue; if (near2(e, G0().muster) < 4.5) continue; q = e; break; }
    if (!q) return 0; const dq = Math.max(0, OW.dep(q)), K = o.k || kindOf(S, dq); for (let i = 0; i < n && h.C.length < H.MAX + 3; i++) { const k = K !== 'cow' ? K : i === 0 && S.s.stage >= 3 && R() < H.BULL[dq] ? 'bull' : R() < .2 ? 'calf' : 'cow', a = i * 2.4, r = .8 * Math.sqrt(i) * H.KIND[k].r * 1.7, e = { x: q.x + Math.sin(a) * r, z: q.z + Math.cos(a) * r }; OW.keep(e, 1.1); const c = add(S, e.x, e.z, { k, t: o.near ? 9 : dist(e.x, e.z, p.x, p.z) < 13 ? -i * .03 : 9 }); c.hx = q.x; c.hz = q.z; } return n;
  };
  const want = (S, A) => { const b = S.b; if (b.info.boss && b.st !== 'dead' && (Lay.arena === 'field' ? A.d <= 0 : 1) && !(Lay.arena !== 'field' && near2(A, MAP.beast) > 26)) return 0; /* 打王的時候場上不留牛，看得清楚 */ const h = S.ow; return Math.min(H.MAX, (H.N[Math.max(0, A.d)] + Math.min(H.MORE, h.kp * 1.4)) * [1, 1.25, .85][h.ps] | 0); };

  /* ---- 離誰最近 ---- */
  const nearest = (S, x, z, own) => { let b = null, bd = 1e9; for (const c of S.ow.C) { if (c.hp <= 0) continue; const d = dist(x, z, c.x, c.z) - c.r - (c === own ? .5 : 0); if (d < bd) { bd = d; b = c; } } return b; };

  /* 走遠了，隊伍打的肉在後期補一點：獸王在野外塔和投石機打不到 */
  const late = S => S.ow.dep > 0 ? 1 + H.LATE * clamp((S.s.stage - 80) / 60, 0, 1) : 1;
  /* ---- 倒下：這頭牛的份，肉掉在旁邊 ---- */
  const fall = (S, L, x, z) => {
    const h = S.ow, p = S.p, sv = h.V * (S.owIn && h.sv || S.sliceVal()) * (1 + (S.st.twin || 0)); let n4 = 0;
    for (const c of L) {
      const dx = c.x - x, dz = c.z - z, l = Math.hypot(dx, dz) || 1, big = c.k === 'bull', v = big ? 3 : 3.5 + R() * 4; h.dead.push({ v: c.v, k: c.k, sc: c.sc, x: c.x, z: c.z, y: .1, vx: dx / l * v + (R() - .5) * 2, vz: dz / l * v + (R() - .5) * 2, vy: big ? 4.5 : 4 + R() * 2.4, t: 0, T: big ? 1 : .6 + R() * .16, rot: c.rot, side: R() < .5 ? -1 : 1, land: 0, sm: c.sm, el: h.el }); if (h.dead.length > 34) h.dead.shift();
      const val = sv * c.w / h.pm * H.MEAT[c.d], n = L.length > 6 || S.items.length > 110 ? 1 : big ? 7 : H.KIND[c.k].hp < .7 ? 1 : 2, mine = dist(c.x, c.z, p.x, p.z) < 7;
      if (S.items.length > 170) { if (h.on) h.buf += val; else S.item(c.x, .8, c.z, 0, 4, 0, val); /* 人不在的時候跟原本一樣：地上滿了就併進躺著的肉，等人搬 */ } else for (let i = 0; i < n; i++) { const y = .8, vy = 5 + R() * 3, T = (vy + Math.sqrt(vy * vy + 34 * y)) / 17, a = R() * TAU, r = .4 + R() * 1.2, tx = mine ? p.x + Math.sin(a) * r : c.x + Math.sin(a) * r, tz = mine ? p.z + Math.cos(a) * r : c.z + Math.cos(a) * r, k = S.items.length; S.item(c.x, y, c.z, (tx - c.x) / T, vy, (tz - c.z) / T, val / n + h.buf); if (S.items.length > k) h.buf = 0; if (S.items.length > k && OW.wildAt(c)) { const it = S.items[k]; it.claim = NOB; it.ow = 1; } }
      h.k++; h.kA = (h.kA || 0) + 1; if (OW.felled) OW.felled(S, c); h.com = h.comT > 0 ? h.com + 1 : 1; h.comT = 1.4; n4++; c.st = 'dead'; h.bar = (h.bar || 0) + c.w / h.pm * (S.b.bars0 || 1); while (h.bar >= 1) { h.bar--; S.count('kill'); } S.count('cow');
    }
    h.C = h.C.filter(c => c.hp > 0); if (h.tg && h.tg.hp <= 0) h.tg = null; S.ev('cowDown', { L, n: n4, x, z, com: h.com });
  };
  OW.fall = (S, L) => fall(S, L, S.p.x, S.p.z); /* 給測試用 */
  /* 牛身上扣掉的血，從這一群的總血量扣；扣完就是「打倒一隻」 */
  const credit = (S, v) => { const b = S.b; if (!b.herd || b.st === 'dead') return; b.hp -= v / S.ow.ks; S.ow.dA = (S.ow.dA || 0) + v; b.flash = Math.max(b.flash, .4); if (b.hp <= b.max * 1e-6) S.owDone = 1; };
  const done = S => { if (!S.owDone) return; S.owDone = 0; const b = S.b; if (!b.herd || b.st === 'dead') return; S.item = nil; try { S.killBeast(); } finally { delete S.item; } S.spawnBeast(false); };
  const cut = (S, W, d, x, z, kb, st) => { const D = [], h = S.ow, G = []; let sum = 0, raw = 0; for (const [c, m] of W) { if (c.hp <= 0) continue; const ex = c.x - x, ez = c.z - z, l = Math.hypot(ex, ez) || 1, q = kb / (H.KIND[c.k].sc / 1.3) ** 2, v = d * m; c.flash = 1; c.sq = 1; c.kx = ex / l * q; c.kz = ez / l * q; if (c.st === 'wind') c.st = 'go'; if (st) c.stun = st; { const g = Math.min(c.hp, v); raw += g; G.push([c, g]); } c.hp -= v; if (c.hp <= 0) D.push(c); }
    /* 主角掃牛的收入：照「同一刀砍在一隻巨獸身上」的 PLAY 倍算，身邊至少三頭才算滿。
       再從「這一秒最多賺多少」的額度裡拿（額度每秒補 h.cap，最多存 H.BANK 秒）：倒得多的時候每頭少一點，總數不會超過；倒得不多就照原本的給。二十把同一條規則 */
    if (raw > 0) { h.pD = Math.max(h.pD || 0, d); const w = Math.max(H.PLAY * H.K * d * Math.min(1, W.length / 3) / raw, h.mach * H.PAY / (h.u / h.pm)), want = raw * clamp(w, .02, 8); sum = Math.min(want, h.pay * .4); h.pay -= sum; h.pA = (h.pA || 0) + sum; h.f = sum / raw; for (const [c, g] of G) c.w += g * h.f; } if (D.length) fall(S, D, x, z); return sum; };

  /* ---- 主角出手 ---- */
  /* 這把武器一下掃到哪些：比原本野區的範圍再大一點，清怪武器掃一大片 */
  const reach = (S, W0, t, sup, rg) => {
    const p = S.p, q = WILD.area(W0), mob = q.n >= 5, g = (sup ? q.s[1] : 1) * (mob ? 1.18 : 1.12) * (rg ? 1.15 : 1), n = q.n * (mob ? 1.5 : 1) + (mob ? 7 : 3) + (sup ? q.s[0] + 2 : 0) + (rg ? 5 : 0), m = Math.max(.7, q.m), dx = t.x - p.x, dz = t.z - p.z, d0 = Math.hypot(dx, dz) || 1, ux = dx / d0, uz = dz / d0, L = [];
    for (const c of S.ow.C) { if (c === t || c.hp <= 0) continue; const ex = c.x - p.x, ez = c.z - p.z, d = Math.hypot(ex, ez); let ok = false, o = d; if (q.k === 'arc') ok = d < q.r * g + c.r && (d < 1.1 || Math.acos(clamp((ex * ux + ez * uz) / (d || 1), -1, 1)) < q.a * (sup ? 1.6 : 1.15)); else if (q.k === 'line') { const a = ex * ux + ez * uz, s = Math.abs(ex * uz - ez * ux); ok = a > -.3 && a < (q.r || q.R) * g + c.r && s < q.w * g + c.r; o = a; } else { o = Math.hypot(c.x - t.x, c.z - t.z); ok = o < Math.max(1.5, q.r) * g + c.r; } if (ok) L.push([c, m, o]); }
    L.sort((a, b) => a[2] - b[2]); return [[t, 1, 0], ...L.slice(0, n - 1)];
  };
  /* 把「巨獸」暫時換成面前這頭牛，跑原本的出手，算出一下多痛，再分給掃到的每一頭 */
  /* 新武器一次打一隻：打中的地方濺到旁邊幾隻，才會一片一片倒 */
  const near1 = (S, t, rg) => { const L = [[t, 1]], r = rg ? 2.3 : 1.6, n = rg ? 7 : 4; for (const c of S.ow.C) { if (c === t || c.hp <= 0) continue; const dx = c.x - t.x, dz = c.z - t.z; if (dx * dx + dz * dz < r * r) { L.push([c, .7]); if (L.length > n) break; } } return L; };
  const blow = (S, W0, t, cdW, one) => {
    const p = S.p, h = S.ow, b0 = S.b, B = MAP.beast, fr = S.frostT, hurt0 = S.hurt, max = Math.max(1e-9, b0.herd ? b0.max : h.pm / h.ks), q = WILD.area(W0); let main = 1, got = 0, first = 1; h.sv = S.sliceVal();
    S.b = { info: { boss: false, n: 0, rx: 1, bars: 1, id: 'yak', atk: 'stomp', el: t.sm && h.el >= 0 && typeof ELEM !== 'undefined' ? ELEM.list[h.el].id : b0.herd ? b0.info.el : undefined, wild: 1 }, size: .22, max, hp: max * BIG, acc: 0, st: 'on', t: 0, z: t.z, cd: 9, flash: 0, punch: 0, atk: 0, lean: 0, sh: 0, shM: 1, brk: 0, ly: 1, ow: 1 }; MAP.beast = [t.x, t.z]; WILD.swing = 1; S.owIn = 1;
    S.armor = S.breakBars = S.killBeast = S.dropSlice = S.chip = nil; S.layers = () => 1; const nd = S.noD; S.noD = true;
    S.hurt = function (v, x, z, kind, far) { const sup = W0.kind === 'gun' ? p.shell === 0 : p.hits % W0.every === 0, L = one ? near1(S, t, p.rage > 0) : main ? reach(S, W0, t, sup, p.rage > 0) : [[t, 1]], b = S.b; b.hp = max * BIG; b.acc = 0; WILD.multi = main ? L.length : 1; hurt0.call(S, v, x, z, kind, far); const d = (max * BIG - b.hp) * (q.pw || 1); b.hp = max * BIG; if (first) { first = 0; S.dA = (S.dA || 0) + d * (1 - (S.mS || 0)); } h.hd = d; got += cut(S, L, d, p.x, p.z, (q.kb || 3.4) * (sup ? 1.4 : 1), q.st && !one ? q.st : 0); main = 0; };
    try { one ? one() : S.strike(W0, S.b, S.b.size, cdW); } finally { for (const k of ['armor', 'breakBars', 'killBeast', 'dropSlice', 'layers', 'chip', 'hurt']) delete S[k]; S.b = b0; MAP.beast = B; S.frostT = fr; WILD.swing = 0; S.owIn = 0; S.noD = nd; } credit(S, got);
  };
  { const now = WILD.now, hit = WILD.hit; WILD.now = S => S.wld && S.wld.on ? now(S) : OW.on(S) && S.ow.on ? S.ow : now(S); WILD.hit = (S, c, fn) => c.cow ? blow(S, S.wep(), c, BAL.chop, fn) : hit(S, c, fn); }
  if (typeof ARM !== 'undefined') { const z0 = ARM.zone; void z0; }
  if (P.elSplash) wrap('elSplash', function (o, ...a) { if (!OW.on(this) || !this.ow.on || this.wld && this.wld.on) return o.apply(this, a); const w = this.wld; this.wld = this.ow; try { return o.apply(this, a); } finally { this.wld = w; } });

  /* 隊員、機器、塔打出來的：扣在離大門近的牛身上；附近沒牛（主角在遠方）就直接算進肉庫 */
  const pool = (S, d, x, z, c) => { const h = S.ow; h.mA = (h.mA || 0) + d; let v = d; const L = []; if (c) L.push(c); if (!c || c.hp < d) { const A = h.C.filter(q => q.hp > 0 && q !== c && dist(q.x, q.z, x, z) < 9).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z)); L.push(...A.slice(0, 6)); } let got = 0; const D = []; for (const q of L) { if (v <= 0) break; const k = Math.min(v, q.hp); q.hp -= v; q.flash = Math.max(q.flash, .7); q.sq = Math.max(q.sq, .7); got += k; q.w += k * late(S); v -= k; if (q.hp <= 1e-9 * q.max) { q.hp = 0; D.push(q); } } if (D.length) fall(S, D, x, z); if (v > 0) { got += v; const m = h.V * (h.sv || S.sliceVal()) * v / h.pm * H.MEAT[Math.max(0, h.dep || 0)] * late(S); if (h.on) { S.s.meat += m; S.gainM(m); } else S.item(x + (R() - .5) * 3, 1, z + 2 + R() * 2, (R() - .5) * 3, 4, 1 + R() * 2, m); } credit(S, got); };
  wrap('hurt', function (o, d, x, z, kind, far) {
    const b = this.b, h = this.ow; if (!OW.on(this) || this.owIn || !b || !b.herd || b.st === 'dead' || typeof DMY !== 'undefined' && this.D && this.D.on && DMY.busy) return o.call(this, d, x, z, kind, far);
    if (kind === 0) return; const c = this.owC || null; h.sv = this.sliceVal(); this.owIn = 1; const h0 = b.hp, st = b.st; b.st = 'on'; b.hp = b.max * BIG; const nd = this.noD; this.noD = nd; this.armor = this.breakBars = this.killBeast = this.dropSlice = this.chip = nil; this.layers = () => 1; let got = 0;
    try { o.call(this, d, x, z, kind, far); got = b.max * BIG - b.hp; } finally { for (const k of ['armor', 'breakBars', 'killBeast', 'dropSlice', 'chip', 'layers']) delete this[k]; b.hp = h0; b.st = st; this.owIn = 0; } b.acc = 0; void h; const B = home(); pool(this, got * H.K, c ? c.x : B[0], c ? c.z : B[1], c); done(this);
  });

  /* ---- 一群一群接下去；第五隻是王 ---- */
  wrap('gateOf', function (o, st) { return OW.on(this) && (st % 5 !== 4 || OW.wildAt(this.p)) ? 0 : o.call(this, st); });
  const herdUp = (S, now) => { const b = S.b, h = S.ow, i = b.info; b.bars0 = i.bars; const m1 = b.max * H.K, sl = clamp(H.LAST * (h.dps || 0) / m1, 1, 30) * (1 + H.LONG * clamp((350 - S.s.stage) / 200, 0, 1)); /* 很強的隊伍一眨眼就清完一群，王會一直來：這一群就多來幾倍的牛、給幾倍的肉，至少打上十幾秒 */ b.sl = sl; h.ks = H.K * sl; /* b.max 照舊，一群的總血量是它的 ks 倍 */ b.herd = 1; b.size = .16; b.st = 'on'; b.t = 0; b.z = MAP.beast[1]; const left = 4 - S.s.stage % 5; b.name = left > 1 ? '野牛群・再 ' + left + ' 群王來' : '野牛群・清完王就來'; b.info = { ...i, name: b.name, bars: 1 }; b.ly = 1; S.hazards = []; h.pm = b.max * h.ks; { const t = h.dps ? m1 / h.dps : 30; h.V = (H.MUL[0] + H.MUL[1] * clamp((S.s.stage - 100) / 300, 0, 1)) * i.n * (1.4 * i.rx + .4) * sl * Math.min(1, 1.12 * t / (t + H.GAP0)); } /* 原本每一隻中間有幾秒進場和倒下，現在牛一直來：把那幾秒算進去，收入才不會暴漲 */ size(S); const f = h.u / (h.u0 || h.u); for (const c of h.C) { c.hp *= f; c.max *= f; } h.u0 = h.u; say(S); void now; };
  wrap('spawnBeast', function (o, now) {
    if (!OW.on(this)) return o.call(this, now); const h = this.ow; o.call(this, now); const b = this.b; b.herd = 0; if (!b.info.boss) { herdUp(this, now); return; }
    /* 主角在野外：王就從旁邊的雪坡衝出來 */
    const p = this.p; if (!now && OW.wildAt(p) && this.s.stage >= 4) kingHere(this); h.C.forEach(c => { c.flee = 1; }); this.ev('cowFlee');
  });
  const kingHere = S => {
    const p = S.p, k = Lay.cell(p.x, p.z), q = Lay.now.cells[k]; let b = null, bs = 1e9; for (let i = 0; i < 60; i++) { const a = Math.PI + (R() - .5) * 2.4 * (1 + i / 30), d = 8 + R() * 8, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, m = -Lay.sd(q, x, z); if (m < 11) continue; let s = Math.abs(d - 10) + Math.max(0, OW.wood(x, z) - .6) * 40; if (s < bs) { bs = s; b = [x, z]; } } if (!b) { const e = { x: p.x, z: p.z - 9 }; for (let n = 0; n < 4; n++) { const o = Lay.sd(q, e.x, e.z) + 12; if (o <= 0) break; e.x += (q.x - e.x) * .25; e.z += (q.z - e.z) * .25; } b = [e.x, e.z]; }
    Lay.arena = k; const mu = [b[0], b[1] + 9]; Object.assign(MAP, { beast: b, beastIn: [b[0], b[1] - 22], muster: mu, hare: [b[1] + 5, b[1] + 9], hareW: 11 }); S.owK = 1; S.b.z = MAP.beastIn[1]; S.b.t = -3; S.b.step = -99; S.gHot = false; S.colN = -1; for (const t of S.trees) if (t.st === 'up' && t.wild && dist(t.x, t.z, b[0], b[1]) < 12) { t.st = 'gone'; t.t = -25; t.by0 = 0; } S.ev('owKing', { x: b[0], z: b[1], name: S.b.name, bars: S.b.info.bars, cell: k });
  };
  /* 野外的獸王：塔和投石機打不到，要自己多打一會兒，掉的肉在後期補回來 */
  wrap('item', function (o, x, y, z, vx, vy, vz, val, gold, old) { if (this.owK && !old && this.b && this.b.info.boss && OW.on(this)) val *= 1 + H.KING * clamp((this.s.stage - 80) / 60, 0, 1); return o.call(this, x, y, z, vx, vy, vz, val, gold, old); });
  wrap('killBeast', function (o, ...a) { const h = this.ow; if (!OW.on(this) || !this.b.info.boss) return o.apply(this, a); const r = o.apply(this, a); h.acc = 26; h.kp = Math.max(h.kp, 20); h.ps = 0; h.pt = 12; this.owK = 0; return r; });
  wrap('load', function (o, s) { this.ow = null; this.owIn = 0; this.owC = null; this.owDone = 0; this.owK = 0; const r = o.call(this, s); if (!OW.has()) return r; this.ow = mk(); for (const t of this.trees) if (/^wild/.test(Lay.cell(t.x, t.z))) { t.wild = 1; Object.defineProperty(t, 'by', { get: () => NOB, set() { }, configurable: true }); } /* 野外的樹留給主角，伐木工不會跑那麼遠 */ if (!this.b.info.boss) { herdUp(this, true); } else { this.ow.ks = H.K; this.ow.pm = this.b.info.hp0 / 3 * H.K; this.ow.V = this.b.info.n; size(this); } const A = anchor(this); for (let i = 0; i < 12 && this.ow.C.length < want(this, A); i++) pack(this, A, { near: 1 }); return r; });

  /* ---- 牛自己走 ---- */
  const walk = (S, dt) => {
    const h = S.ow, p = S.p, A = anchor(S), b = S.b, boss = b.info.boss && b.st !== 'dead', mu = G0().muster; h.t += dt; h.fr = (h.fr || 0) + 1; h.comT -= dt; if (h.comT <= 0) h.com = 0; if (b.herd && h.on && (h.pt -= dt) <= 0) { h.ps = (h.ps + 1) % 3; h.pt = [20 + R() * 8, 9, 3.5][h.ps]; if (h.ps === 1) S.ev('owRush', { x: p.x, z: p.z }); } /* 節奏：平常一直來 → 一大波 → 喘口氣 */ h.on = OW.inn(p) ? 1 : 0; h.dep = OW.dep(p);
    for (const q of h.dead) { q.t += dt; q.vy -= 18 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; if (q.y <= 0) { q.y = 0; if (!q.land) { q.land = q.t || .01; q.vy *= -.22; } else q.vy = 0; const f = Math.exp(-dt * 9); q.vx *= f; q.vz *= f; } if (q.t >= q.T) { q.pop = 1; S.ev('cowPuff', q); } } if (h.dead.some(q => q.pop)) h.dead = h.dead.filter(q => !q.pop);
    const N = want(S, A), far = h.kp > 10 && A.me && !boss ? 25 : 36, MB = MAP.beast; if (!N) for (const c of h.C) if (!c.flee) c.flee = .01 + R(); /* 王來了：牛往外跑，場子讓出來 */ const wx = far > 30 ? far : h.r0 + H.CUT; let gone = 0; /* 跑到畫面外面很遠的就收掉，名額讓給前面新來的 */ for (const c of h.C) if (Math.abs(c.x - A.x) > wx || c.z - A.z > (far > 30 ? far : 15) || A.z - c.z > (far > 30 ? far : 22) || c.flee > 3.2) { c.st = 'dead'; gone = 1; } if (gone) h.C = h.C.filter(c => c.st !== 'dead');
    const C = h.C, n = C.length, LX = A.me ? clamp(p.vx, -8, 8) * H.LEAD : 0, LZ = A.me ? clamp(p.vz, -8, 8) * H.LEAD : 0; /* 你往哪跑，牛就往前面湊 */ let nr = 0; for (const c of C) if (dist(c.x, c.z, A.x, A.z) < 9) nr++; h.nr = nr; h.acc = n < N ? Math.min(26, h.acc + dt * (H.RATE + h.kp * 1.6) * (n < N * .5 ? 1.7 : 1) * [1, 1.5, .6][h.ps] * (nr < 14 ? 1.8 : 1)) : 0; for (let i = 0; i < 4 && h.acc >= 5 && C.length < N; i++) h.acc -= Math.max(3, pack(S, A));
    h.ram -= dt; 
    for (let i = 0; i < C.length; i++) {
      const c = C[i], K = H.KIND[c.k]; if (c.hp <= 0) continue; c.t += dt; if (c.t < 0) continue; c.flash = Math.max(0, c.flash - dt * 7); c.sq = Math.max(0, c.sq - dt * 5); c.gt -= dt; if (c.kx || c.kz) { c.x += c.kx * dt; c.z += c.kz * dt; const f = Math.exp(-dt * 8); c.kx *= f; c.kz *= f; if (Math.abs(c.kx) + Math.abs(c.kz) < .2) c.kx = c.kz = 0; }
      const px = p.x - c.x, pz = p.z - c.z, pd = Math.hypot(px, pz) || 1; let sp = K.sp; if (c.stun > 0) { c.stun -= dt; c.spd = 0; continue; }
      /* 大公牛：低頭蓄力（地上有紅線），然後直直衝 */
      if (c.st === 'wind') { c.rot = angLerp(c.rot, Math.atan2(px, pz), dt * 3); if ((c.wt += dt) > 1) { c.st = 'ram'; c.wt = 0; } continue; }
      if (c.st === 'ram') { c.wt += dt; c.x += Math.sin(c.rot) * 10 * dt; c.z += Math.cos(c.rot) * 10 * dt; c.walk += 10 * dt; c.spd = 10; if (pd < c.r + .55 && p.stun <= 0 && p.safe <= 0) { p.x += Math.sin(c.rot) * 1.2; p.z += Math.cos(c.rot) * 1.2; if (p.hp > 1) { p.hp--; p.rg = 5; p.hurt = 1; p.stun = .35; p.safe = 3; S.ev('ouch', 0); } c.wt = 9; } if (c.wt > .85) c.st = 'go'; OW.keep(c); continue; }
      if (c.k === 'bull' && h.ram <= 0 && h.on && !boss && pd < 7 && pd > 2.4 && p.stun <= 0) { h.ram = 7; c.st = 'wind'; c.wt = 0; c.rot = Math.atan2(px, pz); S.ev('cowRam', c); continue; }
      let vx, vz; if (c.flee) { c.flee += dt; const a = MB || [A.x, A.z]; vx = c.x - a[0]; vz = c.z - a[1]; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; sp = 8.5; }
      else {
        /* 近的慢慢靠過來，遠的低頭吃草；身邊快空了就全部叫過來 */
        if (c.gt <= 0) { c.gt = .5 + R() * .9; const a = R() * TAU, d = Math.sqrt(R()), ad = dist(c.x, c.z, A.x, A.z); if (ad < H.PULL || nr < 30) { const r = 1.8 + d * (A.me ? 5.2 : 7); c.gx = A.x + LX + Math.sin(a) * r * .85; c.gz = A.z + LZ - (A.me ? 3 : 1.2) + Math.cos(a) * r * (A.me ? 1.45 : 1); c.far = ad > 7; } else { c.gx = c.hx + Math.sin(a) * d * 4; c.gz = c.hz + Math.cos(a) * d * 4; c.far = 0; } }
        vx = c.gx - c.x; vz = c.gz - c.z; const gd = Math.hypot(vx, vz); if (gd > .5) { vx /= gd; vz /= gd; } else vx = vz = 0; if (c.far) sp *= 3.2; if (pd < c.r + .75) { vx -= px / pd * 2.4; vz -= pz / pd * 2.4; }
      }
      /* 互相推開：三頭輪流算，中間慢慢轉過去，不會抖 */ if ((i + h.fr) % 3 === 0 || c.pu === undefined) { let ux = 0, uz = 0; for (let j = 0; j < C.length; j++) if (j !== i) { const q = C[j], ex = c.x - q.x, r = (c.r + q.r) * 1.24; if (ex > r || ex < -r) continue; const ez = c.z - q.z; if (ez > r || ez < -r) continue; const e = ex * ex + ez * ez; if (e < r * r && e > 1e-6) { const m = Math.sqrt(e), k = (r - m) / r * 4; ux += ex / m * k; uz += ez / m * k; } } c.pu = ux; c.pw = uz; } { const pk = Math.min(1, dt * 14); c.px += (c.pu - c.px) * pk; c.pz += (c.pw - c.pz) * pk; vx += c.px; vz += c.pz; }
      if (c.d) { const w = OW.wood(c.x, c.z); if (w > OW.WD - .05) { const e = .6, gx = OW.wood(c.x + e, c.z) - OW.wood(c.x - e, c.z), gz = OW.wood(c.x, c.z + e) - OW.wood(c.x, c.z - e), g = Math.hypot(gx, gz) || 1; vx -= gx / g * 1.6; vz -= gz / g * 1.6; } } else { const mx = c.x - mu[0], mz = c.z - mu[1], md = Math.hypot(mx, mz); if (md < 4.5) { vx += mx / (md || 1) * 3; vz += mz / (md || 1) * 3; } }
      const l = Math.hypot(vx, vz); if (l > .15) { const v = sp * Math.min(1, l); c.x += vx / l * v * dt; c.z += vz / l * v * dt; c.walk += v * dt; c.spd = v; c.rot = angLerp(c.rot, Math.atan2(vx, vz), Math.min(1, dt * 7)); } else { c.spd = 0; if (pd < 5) c.rot = angLerp(c.rot, Math.atan2(px, pz), Math.min(1, dt * 3)); }
      if (!c.flee && ((i + h.fr) % 4 === 0 || c.kx)) OW.keep(c); if (c.gt > .4) { const e = Math.max(0, OW.dep(c)); c.d = e; }
    }
    h.tg = nearest(S, A.x, A.z, h.tg);
  };
  wrap('stepBeast', function (o, dt) { if (!OW.on(this)) return o.call(this, dt); const b = this.b; if (b.herd) { b.cd = 9; b.ch = 0; b.sh = 0; } o.call(this, dt); walk(this, dt); this.owT = (this.owT || 0) - dt; if (this.owT <= 0 && b.herd) { this.owT = .25; const h = this.ow, k = (h.mA || 0) / .25 / h.pm; h.mA = 0; h.dps = (h.dps || 0) + ((h.dA || 0) / .25 - (h.dps || 0)) * .12; h.dA = 0; h.pr = (h.pr || 0) + ((h.pA || 0) / .25 - (h.pr || 0)) * .04; h.pA = 0; h.kp += ((h.kA || 0) / .25 - h.kp) * .06; h.kA = 0; h.hard = clamp((h.hard || 1) * (1 + (h.kp - H.FULL) / H.FULL * H.HARD * (h.t < 12 ? 3 : 1)), 1, H.TOUGH); /* 倒得比補得還快，就讓牠們結實一點：畫面一直是滿的 */ { /* 一秒最多賺多少：拿同樣的力氣站在大門口砍一隻巨獸，乘 TOP 倍；很後期少一點。武器一次掃再多也一樣，二十把不會差太多 */ const n = this.s.stage, cap = Math.min(H.TOP[2], H.TOP[0] + H.TOP[1] * n / 100) * (1 - H.OLD[0] * clamp((n - H.OLD[1]) / (H.OLD[2] - H.OLD[1]), 0, 1)) * H.FAR[Math.max(0, h.dep || 0)] * H.K * refP(this); if (!h.cap) h.pay = cap; h.cap = cap; h.pay = Math.min(cap * H.BANK, h.pay + cap * .25); } h.mach += (k - h.mach) * .03; say(this); } });

  /* ---- 主角：走路、出手、砍野外的樹 ---- */
  const TR = {};
  wrap('region', function (o, x, z) { const r = o.call(this, x, z); return this._owT && r === 0 && x === this.p.x && z === this.p.z ? 3 : r; });
  wrap('stepPlayer', function (o, dt, inp) {
    if (!OW.on(this) || this.wld && this.wld.on) return o.call(this, dt, inp); const h = this.ow, p = this.p, b = this.b, d = OW.dep(p), W0 = this.wep(); h.on = d >= 0 ? 1 : 0;
    /* 一整片樹：一次多砍幾棵 */ const tr = W0.tr, wood = Lay.region(p.x, p.z) === 3; let t = null, bd = 1e9; if (d >= 0) { t = nearest(this, p.x, p.z, h.tg); if (t) bd = dist(p.x, p.z, t.x, t.z) - t.r; }
    if (d > 0) { this._owT = 0; if (bd > 3.4 || !t) for (const q of this.trees) if (q.wild && q.st === 'up' && dist(p.x, p.z, q.x, q.z) < tr[1] + .8) { this._owT = 1; break; } } else this._owT = 0;
    if (wood || this._owT) W0.tr = TR[W0.id] || (TR[W0.id] = [tr[0] + .25, tr[1] + .75, tr[2] + 3, tr[3] + 1, tr[4] * H.LOG, ...tr.slice(5)]);
    const st = b.st; if (b.herd && b.st === 'on') b.st = 'graze'; try { o.call(this, dt, inp); } finally { W0.tr = tr; if (b.st === 'graze') b.st = st; this._owT = 0; } done(this);
    if (d < 0 || W0.arm || p.stun > 0 || p.aim === 'beast' || p.aim === 'tree') return; const W = this.wep(); if (W.arm || W !== W0) return; const q = WILD.area(W), cdW = BAL.chop * this.wcd(W); t = nearest(this, p.x, p.z, h.tg); if (!t) return; bd = dist(p.x, p.z, t.x, t.z) - t.r; if (bd > q.R) return;
    p.near = true; p.aim = 'wild'; const a = Math.atan2(t.x - p.x, t.z - p.z), mv = Math.hypot(inp.x, inp.z) > .12; if (!mv || W.far || W.kind === 'thrust') p.rot = angLerp(p.rot, a, Math.min(1, dt * 20)); if (p.swT >= cdW && (!W.far || Math.cos(p.rot - a) > .9)) { WILD.dir = a; blow(this, W, t, cdW); done(this); }
  });
  /* 牛在旁邊時放慢一點好砍，趕路時照樣衝得起來 */
  { const o = Lay.surf, SF = { v: 1, grip: 1, heal: 0 }; Lay.surf = function (x, z) { if (!OW.has()) return o.call(this, x, z); const k = this.cell(x, z), i = OW.RK.indexOf(k); if (i < 1 && !(i === 0 && OW.busy)) return o.call(this, x, z); SF.v = OW.busy > 2 ? (6.6 + OW.spd) / 4.7 / (MAP.pace || 1) / OW.spd : 1.62 / (MAP.pace || 1); return SF; }; }
  wrap('dash', function (o, p, inp, mg, dt) { if (!OW.on(this) || OW.dep(p) < 0 || !(this.b.herd || OW.dep(p) > 0 && !this.owK)) { OW.busy = 0; return o.call(this, p, inp, mg, dt); } const l = Math.hypot(inp.x, inp.z) || 1, ux = inp.x / l, uz = inp.z / l; let n = 0; for (const c of this.ow.C) { const ex = c.x - p.x, ez = c.z - p.z, d = Math.hypot(ex, ez); if (d < 5.5 && (ex * ux + ez * uz > 0 || d < 2)) n++; } OW.busy = n; OW.spd = this.st.spd || 1; const B = MAP.beast; MAP.beast = n > 2 ? [p.x + ux * 5, p.z + uz * 5] : [1e6, 1e6]; try { return o.call(this, p, inp, mg, dt); } finally { MAP.beast = B; } });

  /* ---- 肉：野外吸得更遠，沒撿到的雪橇隊收回肉庫 ---- */
  wrap('stepItems', function (o, dt) { if (!OW.on(this)) return o.call(this, dt); const st = this.st, m = st.mag, h = this.ow; if (h.on) st.mag = m * 1.35 + 1.6; try { o.call(this, dt); } finally { st.mag = m; } let v = 0; for (const it of this.items) if (it.ow && it.rest && !it.fly && !it.dead && it.t > 7) { it.dead = true; v += it.val; } if (v) { this.s.meat += v; this.gainM(v); } });

  /* ---- 隊員：各自找一頭；主角去野外，隊伍一起去 ---- */
  const crew = (S, dt) => {
    const h = S.ow, A = anchor(S), fz = S.frenzy > 0 ? 1.8 : 1, C = h.C; let i = 0; for (const f of S.fighters) {
      i++; if (f.st !== 'run') continue; f.owt = (f.owt || 0) - dt; if (!f.cow || f.cow.hp <= 0 || f.cow.st === 'dead' || f.owt <= 0) { f.owt = 1.2 + R(); let b = null, bd = 1e9; for (const c of C) { if (c.hp <= 0) continue; const e = dist(c.x, c.z, A.x, A.z); if (e > 15) continue; const d = dist(f.x, f.z, c.x, c.z) + e * .35 + (A.me && e < 2.6 ? 3 : 0) + (c.who && c.who !== f && c.who.cow === c ? 2.5 : 0); if (d < bd) { bd = d; b = c; } } f.cow = b; if (b) b.who = f; }
      const c = f.cow, g = S.isGun && S.isGun(f) || f.g, a0 = i * 2.4, T = c || { x: A.x + Math.sin(a0) * 2.6, z: A.z + Math.cos(a0) * 2.2 + 1, r: 0 }, rch = c ? (g ? 5.5 : 1) + c.r : .5, d0 = dist(f.x, f.z, T.x, T.z); f.spd = 0; f.sl = 0;
      if (d0 > rch) { f.owr = (f.owr || 0) - dt; if (f.owr <= 0) { f.owr = .25 + R() * .1; f.owq = Lay.cell(f.x, f.z) === Lay.cell(T.x, T.z) ? null : Lay.way(f, T.x, T.z, S.s.pads).slice(); } const q = f.owq || [T.x, T.z], dx = q[0] - f.x, dz = q[1] - f.z, d = Math.hypot(dx, dz) || 1, v = (d0 > 14 ? 12 : 5.4) * fz ** .4, m = Math.min(d, v * dt); f.x += dx / d * m; f.z += dz / d * m; f.walk += m; f.spd = v; f.rot = angLerp(f.rot, Math.atan2(dx, dz), Math.min(1, dt * 10)); }
      else if (c) { f.rot = angLerp(f.rot, Math.atan2(c.x - f.x, c.z - f.z), Math.min(1, dt * 12)); f.cd -= dt * S.st.arate * fz; if (f.cd <= 0) { const n = f.n || 1; f.cd += BAL.armyT * (g ? 1.3 : 1) * (.9 + R() * .2); if (f.cd < 0) f.cd = .3; f.sw = 1; S.owC = c; if (g) S.ev('bang', { x: f.x, z: f.z, tx: c.x, ty: .7, tz: c.z, n: 1, crew: f }); try { S.hurt(S.ad() * n * (g ? 1.45 : 1) * S.mix(1) * (f.edge > 0 ? 1 + CR.T.edge.k : 1), f.x, f.z, 1); } finally { S.owC = null; } if (!S.b.herd) return; } }
    }
  };
  wrap('stepArmy', function (o, dt) {
    if (!OW.on(this) || !this.b.herd) return o.call(this, dt); const b = this.b, st = b.st, F = this.fighters.slice(), P0 = F.map(f => [f.x, f.z, f.rot, f.walk]); const cd0 = F.map(f => { const v = f.cd; f.cd = 99; return v; }); /* 隊員自己走過去打（crew），不站在老位置 */ try { o.call(this, dt); } finally { void st; F.forEach((f, i) => { f.cd = cd0[i]; }); }
    F.forEach((f, i) => { if (f.st === 'run' && !f.kx) { [f.x, f.z, f.rot, f.walk] = P0[i]; f.cheer = -9; } }); crew(this, dt);
  });

  /* ---- 森林：長得快 ---- */
  /* 一千多棵站得好好的樹不用每一格都算：只把倒著、在長、在搖的交給原本的程式，再墊十二棵站著的（原本的程式會數還剩幾棵） */
  wrap('stepForest', function (o, dt) {
    if (!OW.on(this)) return o.call(this, dt); const p = this.p, T = this.trees, A = this.owTA || (this.owTA = []); A.length = 0; let up = 0;
    for (let i = 0; i < T.length; i++) { const t = T[i]; if (t.st === 'up' && t.shake <= 0 && t.t > 2) { if (t.hp > 0 && up < 12) { up++; A.push(t); } else if (t.king) A.push(t); continue; } A.push(t); if (t.st === 'gone' && !t.king) { t.t += dt * (H.TREE - 1); if (dist(p.x, p.z, t.x, t.z) < 1.5) t.t = Math.min(t.t, .2); } }
    this.trees = A; try { return o.call(this, dt); } finally { this.trees = T; }
  });
  /* 箭頭指著離主角最近的那頭 */
  wrap('goal', function (o) { const h = this.ow; if (!OW.on(this) || !this.b.herd || !h.tg) return o.call(this); const B = MAP.beast; MAP.beast = [h.tg.x, h.tg.z]; try { return o.call(this); } finally { MAP.beast = B; } });
  Object.assign(OW, { blow, add, pack, nearest, anchor, home, kingHere, herdUp, want });
}

/* ================= 畫面 ================= */
if (typeof View !== 'undefined' && typeof CampLive !== 'undefined') {
  const V0 = View.prototype, wrap = (O, k, f) => { const o = O[k]; if (typeof o !== 'function') { console.warn('openwild：找不到 ' + k); return; } O[k] = function (...a) { return f.call(this, o, ...a); }; }, C = hex, W = [1, 1, 1], on = S => OW.on(S);
  /* ---- 地形：野外的圍邊用石頭，地上多一點草和雪堆；門、燈泡、牆邊的箱子都不放 ---- */
  { const o = CampRun.theme; CampRun.theme = function (L) { const T = o.call(this, L); if (!L.ow) return T; const t0 = T.tint; return { ...T, per: { ...(T.per || {}), wild: 'rock' }, dens: (T.dens || 1) * 1.7, tint: k => { const q = t0 ? t0(k) : {}; const g = T.gnd.map(k), f = q.field || [CampWorld.mix(g[1], k(T.leaf), .1), .8], mx = CampWorld.mix; return { ...q, wild: [mx(g[1], k(T.leaf), .13), .9], wild2: [mx(f[0], k(0xf3d9c4), .45), .85], wild3: [mx(g[0], k(0xbfe0f6), .5), .9], forest2: q.forest || [mx(g[1], k(T.leaf), .24), .9] }; } }; }; }
  const plain = L => { if (L.owP) return L.owP; const cells = {}; for (const k in L.cells) if (!OW.WK.includes(k)) cells[k] = L.cells[k]; const q = Object.create(L); Object.defineProperties(q, { cells: { value: cells }, links: { value: L.links.filter(l => !l.ow) }, rp: { value: null, writable: true } }); return L.owP = q; };
  { const o = CampLive.prototype.dress; CampLive.prototype.dress = function (S) { if (!this.L.ow) return o.call(this, S); const L = this.L; this.L = plain(L); try { return o.call(this, S); } finally { this.L = L; } }; }
  { const o = CampWorld.scatter, kd = Lay.kind; CampWorld.scatter = function (L, ...a) { if (!L.ow) return o.call(this, L, ...a); Lay.kind = k => OW.WK.includes(k) ? 'field' : kd.call(Lay, k); try { return o.call(this, L, ...a); } finally { Lay.kind = kd; } }; }
  /* 地面原本切成很多小塊，一塊畫一次；野外一大，光地面就要畫五十幾次。遠近粗細都算好以後，隔壁的粗塊併成一塊再交出去（細的那幾塊不併，不然會多畫很多看不到的） */
  { const o = CampWorld.ground, B = OW.C.TILE = 2; CampWorld.ground = function (L, ...a) {
      const G = o.call(this, L, ...a); if (!L.ow || !(B > 1)) return G; const w = CampWorld.CH * B, m = new Map(), out = [];
      for (const g of G) { if (g.i.length > 2700) { out.push(g); continue; } let x = 1e9, z = 1e9; for (let i = 0; i < g.p.length; i += 3) { if (g.p[i] < x) x = g.p[i]; if (g.p[i + 2] < z) z = g.p[i + 2]; } const k = Math.floor((x + .01) / w) + ',' + Math.floor((z + .01) / w), q = m.get(k), n = g.p.length / 3; if (!q || q.p.length / 3 + n > 60000) { m.set(k, g); out.push(g); continue; }
        const b = q.p.length / 3; for (const c of ['p', 'n', 'c']) for (let i = 0, A = q[c], F = g[c]; i < F.length; i++) A.push(F[i]); for (let i = 0; i < g.i.length; i++) q.i.push(g.i[i] + b); }
      return out;
  }; }
  { const o = CampWorld.roads; CampWorld.roads = function (L, ...a) { return o.call(this, L.ow ? plain(L) : L, ...a); }; }

  /* ---- 野牛：樣子和畫法都用新開局那一份（simple.js 的 HERD.drawOne），那邊改了這邊跟著變 ---- */
  const draw = (V, q, x, y, z, rot, s, o) => HERD.drawOne(V, q, x, y, z, rot, s, o), M = V => HERD.M(V), dk = (a, k) => a.map(v => v * k), SN = C(0xfbfdff);
  /* 雪麻糬那幾種小怪：用原本的模，跳著跑過來 */
  const small = (V, c, t) => { let s = c.sc, y = 0, rz = 0; if (c.t < .45) { const k = clamp(c.t / .45, 0, 1); s *= .3 + .7 * k; y = Math.sin(k * 3.14) * .8; } else if (c.spd > .3) { const h = Math.abs(Math.sin(c.walk * 1.6 + c.ph)); if (c.k === 'shell') rz = Math.sin(c.walk * 3) * .06; else y = h * (c.k === 'boss' ? .3 : .24); } const v = c.rv; if (v) { y += v.y; rz += v.rz; } WILD.drawOne(V, c.k, c.x, y + (c.kx ? .1 : 0), c.z, c.rot, s, { c: WILD.col(c.k, V.sim.ow.el), sq: c.sq * .5 + Math.sin(t * 5 + c.ph) * .05 + (v ? v.sq : 0), rx: v ? v.rx : 0, rz, f: c.flash > 0 ? c.flash * .8 : 0 }); V.g.dec(c.x, .02, c.z, c.r * 2.2, c.r * 1.9, 5, 0, .25, .22, .45, .22); if (c.k === 'gold') V.g.dec(c.x, .04, c.z, 2.4, 2.4, 0, 0, 1, .8, .3, .6, 0, .7); };
  const herd = V => {
    const S = V.sim, h = S.ow, t = V.t, c0 = V.cam, G = V.g; { const hd = S.hd; S.hd = h; /* 遠近的樣子照這一群算 */ try { HERD.LOD.tick(V); } finally { S.hd = hd; } } const see = (x, z) => Math.abs(x - c0.x) < V.hw * 1.35 + 2 && z > c0.z - 28 && z < c0.z + 12;
    for (const c of h.C) {
      if (c.t < 0 || !see(c.x, c.z)) continue; if (c.sm) { small(V, c, t); continue; } const big = c.k === 'bull', hop = c.k === 'ram', w = c.walk * (big ? 2.4 : 5.2 / c.sc) + c.ph, go = Math.min(1, c.spd / 2), fast = clamp((c.spd - 4) / 3, 0, 1), fl = Math.max(0, c.flash); let y = 0, rx = 0, rz = 0, sq = c.sq * .7 + Math.sin(t * 3 + c.ph) * .025, sc = c.sc, run = Math.min(.8, c.spd * .22);
      if (c.t < .45) { const k = clamp(c.t / .45, 0, 1); y = Math.sin(k * 3.14) * .7 - (1 - k) * .5; sc *= .5 + .5 * k; } /* 從雪裡蹦出來 */
      if (go > .1) { y += Math.abs(Math.sin(w)) * (hop ? .2 : big ? .05 : .07) * go; rx = (Math.sin(w * 2) * .03 + Math.sin(w) * .15 * fast) * go; rz = Math.sin(w) * (big ? .05 : .035) * go; } else rx = Math.max(0, Math.sin(t * .7 + c.ph)) * .2;
      if (c.st === 'wind') { rz = Math.sin(t * 40) * .035; rx = .24; sq = .16; run = .35 * Math.abs(Math.sin(t * 7)); } if (c.st === 'ram') rx = .16 + Math.sin(w) * .1; if (c.rv) { y += c.rv.y; rx += c.rv.rx; rz += c.rv.rz; sq += c.rv.sq; } else { rx -= fl * .42; y += fl * (big ? .03 : .13); }
      draw(V, c, c.x, y, c.z, c.rot, sc, { rx, rz, sq, run, w: c.st === 'wind' ? t * 7 : w, f: fl * .75 }); G.dec(c.x, .02, c.z, c.r * 2.5, c.r * 2.1, 5, 0, .25, .22, .45, .2);
      if (c.st === 'wind') for (let i = 1; i < 7; i++) G.dec(c.x + Math.sin(c.rot) * i * 1.05, .045, c.z + Math.cos(c.rot) * i * 1.05, .95, .95, 1, clamp(c.wt, 0, 1), 1, .28, .22, .85);
    }
    for (const q of h.dead) { if (!see(q.x, q.z)) continue; if (q.sm) { const k = Math.min(1, q.t / q.T); WILD.drawOne(V, q.k, q.x, q.y + Math.sin(k * 3.14) * .5, q.z, q.rot, q.sc * (1 - k * .3), { c: WILD.col(q.k, q.el), rx: -q.t * 11, f: .3 }); continue; } const k = Math.min(1, q.t / .26), e = 1 - (1 - k) * (1 - k), out = clamp((q.T - q.t) / .13, 0, 1), hit = q.land ? Math.max(0, 1 - (q.t - q.land) / .16) : 0; draw(V, q, q.x, q.y + e * .1 * q.sc, q.z, q.rot, q.sc * (.25 + .75 * out), { rx: -.35 * Math.sin(e * 3.14), rz: q.side * e * 1.62, sq: hit * .9, run: .5, w: q.side * 1.3, f: Math.max(0, .55 - q.t * 2.6) }); G.dec(q.x, .02, q.z, q.sc * 1.5, q.sc * 1.2, 5, 0, .25, .22, .45, .16 * out); }
  };
  wrap(V0, 'drawTop', function (o, vis) { const S = this.sim; if (!on(S)) return o.call(this, vis); herd(this); if (!S.b.herd) return o.call(this, vis); /* 沒有巨獸的時候只是不畫王，武器特效還是要畫 */ this.bTop = null; this.drawBeast = () => { }; try { return o.call(this, vis); } finally { delete this.drawBeast; } });
  /* 「被打到的反應」（react.js）也管這一群：打死整排飛出去，沒打死會扁會跳 */
  OW.drawOne = (V, q, x, y, z, rot, s, o) => q.sm ? WILD.drawOne(V, q.k, x, y, z, rot, s, { c: WILD.col(q.k, q.el === undefined ? V.sim.ow.el : q.el), ...o }) : draw(V, q, x, y, z, rot, s, o);
  if (typeof RC !== 'undefined' && typeof HERD !== 'undefined') { { const d0 = HERD.drawOne; HERD.drawOne = (V, q, ...a) => q.sm ? OW.drawOne(V, q, ...a) : d0(V, q, ...a); } const h0 = RC.herds; RC.herds = function (S) { const L = h0.call(this, S); if (S.ow && OW.on(S)) L.push({ k: 'c', dead: S.ow.dead, live: S.ow.C, com: S.ow.com }); return L; }; }

  /* ---- 樹很多：小樹用簡單的樣子，跟著這座營地的葉子顏色；大樹和樹王照舊 ---- */
  const ball = (g, x, y, z, r, k, c, n) => g.at(x, y, z, q => q.ball(r, r * k, r, c, n)), snow = (g, y, r, P, x = 0, z = 0) => g.at(x, y, z, q => q.lathe([[0, r * .42], [r, 0]], P.sn, 6));
  /* 每座營地自己的樹，簡單版：遠看一樣，三角形只有原本的四分之一，才種得了快一千棵 */
  const LITE = {
    round: [g => { ball(g, 0, 2.3, 0, 1, .86, W, 6); ball(g, -.5, 1.8, .3, .7, .86, dk(W, .92), 5); ball(g, .5, 1.95, -.1, .7, .86, dk(W, .9), 5); ball(g, 0, 3, 0, .64, .86, dk(W, 1.08), 5); }, (g, P) => { g.lathe([[.13, 1.6], [.24, 0]], P.wd2, 5); snow(g, 3.36, .42, P); snow(g, 2.32, .34, P, -.6, .4); }],
    birch: [g => { ball(g, 0, 3, 0, .72, .8, dk(W, 1.06), 6); ball(g, -.42, 2.45, .1, .6, .8, W, 5); ball(g, .45, 2.5, 0, .6, .8, dk(W, .96), 5); }, (g, P) => { g.lathe([[.1, 2.5], [.16, 0]], C(0xf2f0ea), 5); for (const y of [.45, 1.1]) g.at(0, y, 0, q => q.lathe([[.15, .1], [.165, 0]], C(0x4a4450), 5)); snow(g, 3.46, .4, P); }],
    lamp: [g => { for (const [y, r, h] of [[.7, 1.1, 1.5], [1.55, .88, 1.35], [2.35, .62, 1.3]]) g.at(0, y, 0, q => q.lathe([[0, h], [r, .06], [0, .12]], [dk(W, 1.12), W, dk(W, .72)], 7)); }, (g, P) => { g.lathe([[.16, .8], [.2, 0]], P.wd2, 5); const cc = [dk(P.gl, 1.5), dk(P.ac, 1.5), dk(P.g2, 1.4)]; for (let i = 0; i < 6; i++) { const a = i * 2.4, t = i / 6, r = 1.06 - t * .7; ball(g, Math.sin(a) * r, .9 + t * 2, Math.cos(a) * r, .17, 1, cc[i % 3], 3); } ball(g, 0, 3.7, 0, .2, 1, dk(P.gl, 1.6), 5); }],
    coral: [g => { for (const [a, h] of [[0, 3.1], [1.5, 2.5], [3, 2.8], [4.5, 2.3]]) { const x = Math.sin(a) * .8, z = Math.cos(a) * .6; g.tube([[0, .1, 0, .24], [x * .6, h * .5, z * .6, .2], [x, h, z, .15]], W, 5); ball(g, x, h, z, .22, 1, dk(W, 1.25), 4); g.tube([[x * .6, h * .5, z * .6, .13], [x * 1.5, h * .78, z * 1.4, .08]], W, 4); } }, (g, P) => ball(g, 0, .1, 0, .55, .45, P.st, 5)],
    shroom: [g => g.at(0, 2, 0, q => q.lathe([[0, 1.15], [.7, .95], [1.26, .3], [1.18, 0]], [W, W, dk(W, .92), dk(W, .8)], 9)), (g, P) => { g.lathe([[.24, 2.1], [.4, 0]], P.cl, 6); g.at(0, 2, 0, q => q.lathe([[1.16, 0], [.24, .12]], dk(P.cl, .82), 9)); for (let i = 0; i < 4; i++) { const a = i * 2.4, r = .4 + (i % 3) * .3; ball(g, Math.sin(a) * r, 2.02 + 1.12 * Math.sqrt(Math.max(.05, 1 - r * r / 1.75)), Math.cos(a) * r, .18, .5, P.sn, 3); } }],
    bare: [g => { for (const [x, y, z] of [[-.9, 2.6, .1], [.95, 2.9, 0], [.1, 3.5, .1]]) ball(g, x, y, z, .38, .45, W, 4); }, (g, P) => { const c = P.wd2; g.tube([[0, 0, 0, .26], [.02, 1.6, 0, .16], [.1, 3.3, .05, .04]], c, 5); for (const [a, y, l] of [[1.3, 1.5, 1.2], [-1.5, 1.7, 1.15], [3.3, 2, .9]]) g.tube([[0, y, 0, .1], [Math.sin(a) * l * .9, y + 1.1, Math.cos(a) * l * .5, .02]], c, 4); }],
    thorn: [g => { for (const [x, y, z] of [[-.95, 1.95, .1], [.8, 2.5, .2], [.25, 2.6, .1]]) ball(g, x, y, z, .28, .7, W, 5); }, (g, P) => { const c = dk(P.wd2, .8); g.tube([[0, 0, 0, .34], [.2, .9, .05, .23], [-.05, 1.8, 0, .15], [.28, 2.7, .1, .05]], c, 5); g.tube([[.1, .95, 0, .15], [-1, 2.05, .1, .03]], c, 4); g.tube([[-.05, 1.5, 0, .13], [.8, 2.6, .2, .02]], c, 4); }],
    disc: [g => { for (const [y, r] of [[1.35, 1.15], [2.15, .9], [2.9, .62]]) g.at(0, y, 0, q => q.lathe([[0, .3], [r, 0], [0, .02]], [W, dk(W, .92), dk(W, .7)], 9)); }, (g, P) => { g.lathe([[.1, 3.4], [.16, 0]], P.mt, 5); ball(g, 0, 3.4, 0, .22, 1, P.g2, 5); }],
  };
  const tree = V => { const L = V.live, k = L.T.tree, T = LITE[k] || ['gem', 'cypress', 'palmy'].includes(k) && CampLand.TREE[k]; if (!T) return [M(V).hdPine, M(V).hdTip]; const a = L.mesh('owL', g => T[0](g, L.P)), b = L.mesh('owS', g => T[1](g, L.P), { cast: false }); a.abs = b.abs = 0; return [a, b]; };
  wrap(V0, 'forest', function (o, vis, P, s, t) {
    const S = this.sim; if (!on(S)) return o.call(this, vis, P, s, t); const T = S.trees, m = M(this), G = this.g, X = this.x, cv = this.live && this.live.cv, tr = this.env.tree, p = S.p, c0 = this.cam, hw = this.hw * 1.35 + 3, lv = cv ? cv.c : null, [tm, ts] = tree(this), lf = this.live.T.tree === 'pine' ? tr : hex(this.live.T.leaf); S.trees = T.filter(q => q.big || q.king); try { o.call(this, vis, P, s, t); } finally { S.trees = T; }
    for (const q of T) {
      if (q.big || q.king || Math.abs(q.x - c0.x) > hw || q.z < c0.z - 30 || q.z > c0.z + 14) continue; if (q.st === 'gone' || q.st === 'fall') { X.reset().move(q.x, 0, q.z).scale(.95); G.draw(m.stump, X); if (q.st === 'gone') continue; }
      const up = q.st === 'up', gr = up ? Math.min(1, q.t / .45) : 1, el = gr < 1 ? gr * (1.35 - .35 * gr) : 1, sc = .86 + (q.i * .37 % 1) * .3, dz = q.z - p.z, hide = up && dz > .3 && dz < 3 && Math.abs(q.x - p.x) < 1.3 ? -.7 : 0, sw = Math.sin(t * .9 + q.i) * .015 + Math.sin(t * 38) * q.shake * .07; X.reset().move(q.x, up ? 0 : .2, q.z); if (!up) { const k = Math.min(1, q.t / .55); X.ry(q.dir).rx(k * k * 1.5).ry(-q.dir); } X.rz(sw).ry(q.i * 1.7).scale(sc * el);
      const l = lv ? lv[q.i % lv.length] : lf, v = .9 + (q.i * .61 % 1) * .24, f = hide || (q.shake > .8 ? .22 : 0); G.draw(tm, X, l[0] * v, l[1] * v, l[2] * v, f); G.draw(ts, X, 1, 1, 1, f);
    }
  });

  /* ---- 事件：一群打完不演「巨獸倒下」，只有王才演 ---- */
  const HUSH = new Set(['beastIn', 'beastNow', 'layer', 'kill', 'roar', 'stomp', 'gate', 'warn']), mute = (S, e, d) => on(S) && (e === 'kill' ? d && !d.boss : e === 'beastIn' || e === 'beastNow' ? d && !d.boss : HUSH.has(e) && S.b.herd);
  const puff = (V, x, y, z, n, v, c, s) => V.burst(x, y, z, n, () => { const a = R() * 6.28; return { vx: Math.cos(a) * v * (.5 + R()), vy: .6 + R() * 1.8, vz: Math.sin(a) * v * (.5 + R()), k: 10, s: s * (.7 + R() * .7), c, a: .85, life: .35 + R() * .2, grow: 1.3 }; });
  /* 打王時把配角畫淡的那支（arena.js）不要連樹一起畫淡 */
  wrap(V0, 'forest', function (o, ...a) { const q = this.arQ, m = q && q.mode; if (q) q.mode = 'free'; try { return o.apply(this, a); } finally { if (q) q.mode = m; } });
  wrap(V0, 'on', function (o, e, d) {
    const S = this.sim, h = S.ow; if (mute(S, e, d)) return; if (e === 'hit' && on(S) && S.b.herd) { if (d.kind !== 0) return; const n = this.texts.length, sh = this.cam.shake, k = this.knock; o.call(this, e, d); this.knock = k; this.cam.shake = sh; this.texts.length = Math.min(this.texts.length, n); return; }
    if (e === 'cowDown') { const n = d.n, big = d.L.some(c => c.k === 'bull'); for (const c of d.L.slice(0, 8)) this.part({ x: c.x, y: .7, z: c.z + .2, k: 14, s: .5, grow: 5, life: .13, c: [1, .97, .8], add: .4, rot: R() * 6 }); if (n >= 4 || big) { this.cam.shake = Math.max(this.cam.shake, Math.min(.26, .045 * n)); this.knock = Math.max(this.knock || 0, .5); } if (n >= 5 && this.t - (this.owX || -9) > .7) { this.owX = this.t; this.text(d.L[0].x, 2.4, d.L[0].z, '×' + n, '#ffe27a', Math.min(44, 24 + n * 2), .7); } return; }
    if (e === 'cowPuff') { puff(this, d.x, d.y + .3, d.z, h && h.dead.length > 8 ? 1 : 3, 1.6, W, d.k === 'bull' ? .9 : .5); return; }
    if (e === 'owRush') { this.cam.shake = Math.max(this.cam.shake, .16); this.text(d.x, 3.4, d.z - 2, '一大群來了！', '#ffb27a', 30, 1.3); return; } if (e === 'owFloor') { this.text(d.x, 3, d.z, '第 ' + d.L + ' 層', '#ffe27a', 24, 1); return; }
    if (e === 'cowRam') { this.text(d.x, 2, d.z, '哞！', '#ffb27a', 26, .9); return; } if (e === 'cowFlee') return;
    if (e === 'owKing') { this.cam.shake = Math.max(this.cam.shake, .45); this.look = { x: (d.x * 2 + S.p.x) / 3, z: (d.z * 2 + S.p.z) / 3 + 1, t: 1.5 }; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; this.part({ x: d.x + Math.sin(a) * 2, y: .3, z: d.z + Math.cos(a) * 2, vx: Math.sin(a) * 5, vy: 2 + R() * 3, vz: Math.cos(a) * 5, k: 10, s: .8 + R() * .6, c: W, a: .9, life: .7, grow: 1.2, g: 3 }); } return; }
    return o.call(this, e, d);
  });
  if (typeof Sound !== 'undefined') wrap(Sound.prototype, 'play', function (o, e, d) { const S = globalThis.game && game.sim; if (S && mute(S, e, d)) return; if (e === 'cowDown') { if (this.ok('cow', .07)) { const n = Math.min(6, d.n); this.noise(1400 - n * 90, 260, .1, .28 + n * .04, .7); this.tone(190 + R() * 60, 90, .12, .2 + n * .03); if (d.com > 3 && this.ok('cowC', .16)) this.tone(520 + Math.min(14, d.com % 15) * 38, 560 + Math.min(14, d.com % 15) * 40, .07, .1, 'triangle'); } return; } if (e === 'cowRam' || e === 'cowFlee' || e === 'owKing' || e === 'owRush') { if (this.ok('moo', .5)) this.tone(e === 'owKing' ? 110 : 170, e === 'owKing' ? 70 : 120, .5, .35, 'sawtooth'); return; } return o.call(this, e, d); });
  if (typeof Hud !== 'undefined' && Hud.prototype.on) wrap(Hud.prototype, 'on', function (o, e, d) { if (mute(this.sim, e, d)) return; return o.call(this, e, d); });
  if (typeof Game !== 'undefined') wrap(Game.prototype, 'on', function (o, e, d) { const S = this.sim, H = this.hud; if (!S || !H || !mute(S, e, d)) return o.call(this, e, d); const t = H.title, n = H.toasts.length; o.call(this, e, d); H.title = t; H.toasts.length = Math.min(H.toasts.length, n); });

  /* ---- 鏡頭：在牛群裡站遠一點、往前看；王在野外就照打王的鏡頭 ---- */
  wrap(V0, 'update', function (o, dt) {
    const S = this.sim, b = S.b, d = on(S) ? OW.dep(S.p) : -1; const off = !b.herd && Lay.arena !== 'field' && dist(S.p.x, S.p.z, MAP.beast[0], MAP.beast[1]) > (this.owFar ? 13 : 16); this.owFar = off; /* 離王很遠就跟著主角，不要一直拉遠 */ if (d < 0 || !b.herd && !(d > 0)) return o.call(this, dt); const h = S.ow, hw = this.hw || 7; h.r0 = clamp(hw * 1.15 + 2.2, 9, 15); /* 寬螢幕看得比較遠，牛就從更遠的地方出來 */
    const st = b.st, fd = Object.prototype.hasOwnProperty.call(Lay, 'fd') ? Lay.fd : null; if (b.herd || off) { b.st = 'graze'; Lay.fd = () => -9; } try { return o.call(this, dt); } finally { b.st = st; if (fd) Lay.fd = fd; }
  });
}

/* 野外的層數寫在上面那條 */
OW.top = S => { const h = S.ow; return h && h.L && S.b.herd && OW.on(S) && OW.dep(S.p) > 0 ? (typeof WILD !== 'undefined' && h.best0 < WILD.of(S).b ? '新紀錄　' : '') + '野外第 ' + h.L + ' 層' : ''; };
/* ================= 層數：原本雪橇去的那張小地圖併進來 =================
   在野外打倒越多、一下打得越痛，層數一直往上。紀錄、屬性石、標本、碎晶都用原本的存檔（S.s.wl），一樣都沒少。 */
if (typeof WILD !== 'undefined') {
  const F = { Q: 300, UP: 12, GAP: 14, FL: .5, ST: .02, SP: .004, PITY: 200, MIN: 200 }; OW.F = F; /* 一層要倒幾隻、每高一層多幾隻、最快幾秒一層、一隻幾顆毛球、屬性石和標本的機會、一分鐘最多幾顆毛球（打得再快也不會變成刷不完） */
  Object.defineProperty(WILD, 'away', { get: () => OW.has(), configurable: true }); /* 有野外的營地就沒有雪橇站 */
  /* 一層要倒幾隻：只看層數，不看傷害的數字。數字以後再怎麼重新標價，紀錄很高的人也爬得上去 */
  const need = L => F.Q + F.UP * L; OW.need = need;
  /* 接著上次那一層打，倒到一半的也留著（存檔 wl.fp）；第一次來，照現在的火力挑一層 */
  const enter = S => { const h = S.ow, w = WILD.of(S); h.L = w.b ? w.b + 1 : Math.max(1, WILD.startOf(S)); w.fp = Math.max(0, Math.min(need(h.L), +w.fp || 0)); h.lt = 0; h.el = WILD.elOf(S, h.L); h.best0 = w.b; h.lv = 0; };
  OW.enter = enter;
  OW.felled = (S, c) => {
    const h = S.ow; if (!c.d || !WILD.open(S)) return; if (!h.L) enter(S); let n; const w = WILD.of(S), L = h.L; if (S.owIn) w.fp++; if (!c.sm) return;
    w.k++; S.count('wild'); const more = 1 + Math.min(.6, L * .012); n = ({ boss: 14 / F.FL * .5, gold: 26 / F.FL * .5, mini: .35 }[c.k] || 1) * more * F.FL; n = Math.min(n, Math.max(0, h.fq)); h.fq -= n; w.f += n; w.n += n; if (w.f >= WILD.FLUFF) { const k = Math.floor(w.f / WILD.FLUFF); w.f -= k * WILD.FLUFF; WILD.give(S, k); S.ev('wildDust', { n: k }); }
    if (WILD.hasEl() && h.el >= 0 && (c.k === 'boss' || R() < F.ST * Math.min(1, 8 / Math.max(1, h.kp)))) { w.st[h.el]++; S.ev('wildStone', { x: c.x, y: .8, z: c.z, el: h.el, n: 1, k: 's' }); }
    if (c.k === 'berry') for (let j = 0; j < 3; j++) { const a = R() * TAU, q = OW.add(S, c.x + Math.sin(a) * .5, c.z + Math.cos(a) * .5, { k: 'mini', t: .2 }); q.kx = Math.sin(a) * 5; q.kz = Math.cos(a) * 5; }
    const i = WILD.SPEC.indexOf(c.k); if (i >= 0) { const id = Lay.now.id || 'dawn', m = w.sp[id] || 0; if (!(m >> i & 1)) { w.pt[i]++; if (R() < (c.k === 'gold' ? 1 : F.SP) || w.pt[i] >= F.PITY) { w.pt[i] = 0; w.sp[id] = m | 1 << i; const all = w.sp[id] === 31; if (all) WILD.give(S, 30); S.ev('wildSpec', { k: c.k, id, all }); } } }
  };
  const step = (S, dt) => {
    const h = S.ow; if (!h) return; if (!(OW.dep(S.p) > 0)) { h.lv = (h.lv || 0) + dt; return; } if (h.lv > 25) h.best0 = WILD.of(S).b; h.lv = 0; if (!WILD.open(S)) return; if (!h.L) enter(S); h.lt += dt; h.fq = Math.min(60, (h.fq === undefined ? 20 : h.fq) + dt * F.MIN / 60); const w = WILD.of(S);
    if (w.fp >= need(h.L) && h.lt >= F.GAP) { w.fp = 0; h.lt = 0; const L = h.L++; if (L > w.b) { w.b = L; S.ev('owFloor', { L: h.L, x: S.p.x, z: S.p.z }); } while (w.m < L) { w.m++; const g = WILD.prize(w.m); if (g) { WILD.give(S, g.d || 0, g.f || 0, g.c || null); S.ev('wildPrize', { L: w.m, ...g }); } } h.el = WILD.elOf(S, h.L);
      if (S.b.herd && L % 5 === 4) { h.ps = 1; h.pt = 9; S.ev('owRush', { x: S.p.x, z: S.p.z }); const q = { x: S.p.x, z: S.p.z - 10 }; OW.keep(q, 2); OW.add(S, q.x, q.z, { k: 'boss', t: 0 }); S.ev('wildCall', { x: q.x, z: q.z }); } }
    h.gd = (h.gd || 0) + dt; if (h.gd > 70 && S.b.herd) { h.gd = R() * 30; const q = { x: S.p.x + 7, z: S.p.z - 6 }; OW.keep(q, 2); OW.add(S, q.x, q.z, { k: 'gold', t: 0 }); S.ev('wildGold'); }
  };
  { const o = Sim.prototype.stepBeast; Sim.prototype.stepBeast = function (dt) { o.call(this, dt); if (OW.on(this)) step(this, dt); }; }
  { const o = Sim.prototype.wildGo; Sim.prototype.wildGo = function (L) { if (!OW.has() || !this.ow) return o.call(this, L); enter(this); return this.owGo('wild'); }; }
}

/* ================= 小地圖、地名、回營地 ================= */
{
  const SAY = { wild: '一群一群的野牛，打了就掉肉，會自己吸過來', wild2: '牛更多，大公牛會衝，肉也多一點', wild3: '最遠最多牛，肉最多', forest2: '樹又多又密，一揮倒一排' };
  (globalThis.MAPQ = globalThis.MAPQ || []).push(M => { for (const k of OW.WK) M.add({ id: k, name: OW.NAME[k], icon: 'claws', say: SAY[k], color: { wild: '#ffc9a8', wild2: '#f9b795', wild3: '#f2a383' }[k], hide: () => !Lay.now.cells[k], dot: S => { const w = S.s.wl; return k === 'wild' && w && typeof WILD !== 'undefined' && WILD.open(S) && w.cr - 1 >= WILD.FLUFF ? ['隊員撿好毛球了'] : []; } }); M.add({ id: 'forest2', name: '大森林', icon: 'tree', say: SAY.forest2, hide: () => !Lay.now.cells.forest2 }); });
  if (typeof PACE !== 'undefined') { if (PACE.AREA) PACE.AREA.wild = ['野外', '一群一群的野牛']; const cn = PACE.cellName; PACE.cellName = function (k) { return OW.NAME[k] || (k === 'forest2' ? '大森林' : cn.call(this, k)); }; const oc = PACE.openCells; PACE.openCells = function (S) { return oc.call(this, S).filter(k => !OW.WK.includes(k)); }; } /* 送貨、撿箱子的小任務不會跑到野外去 */
  /* 選單、任務要帶人去野外時指的地方：近郊草坡，離門口不遠 */
  { const o = Lay.use; Lay.use = function (L) { const r = o.call(this, L); if (L.ow) { if (!L.owW) { const l = L.links.find(q => q.ow && q.b === 'wild' || q.ow && q.a === 'wild') || L.links.find(q => q.ow), e = l.b === 'wild' ? l.p[l.p.length - 1] : l.p[0], c = L.cells.wild; let b = null, bs = 1e9; for (let i = 0; i < 400; i++) { const a = i * 2.4, d = 14 + i * .03, x = e[0] + Math.sin(a) * d, z = e[1] + Math.cos(a) * d, m = -Lay.sd(c, x, z); if (m < 2.6 || Lay.sd(L.cells.field, x, z) < 2.5 || OW.wood(x, z) > OW.WD - .05 || L.links.some(q => q.ow && Lay.sl(q, x, z) < 1.5)) continue; const s = Math.max(0, 8 - m) * 2 + d * .4; if (s < bs) { bs = s; b = [x, z]; } } L.owW = b || [e[0], e[1]]; } MAP.wild = L.owW; } else MAP.wild = null; return r; }; }

  /* 回營地：不用跑回來。回去以後一陣子內可以再按一次，回到剛剛的地方 */
  Sim.prototype.owGo = function (to) {
    const h = this.ow, p = this.p; if (!h || this.wld && this.wld.on) return false; const from = { x: p.x, z: p.z }, q = to === 'back' ? h.back : to === 'wild' ? { x: MAP.wild[0], z: MAP.wild[1] } : { x: MAP.storeIn[0], z: MAP.storeIn[1] }; if (!q) return false; h.back = to === 'home' ? from : null; if (to !== 'home') to = 'back'; h.backT = 75;
    p.x = q.x; p.z = q.z; p.vx = p.vz = 0; p.dash = 0; p.safe = Math.max(p.safe || 0, 2); Lay.confine(p, this.s.pads, .4); const mu = to === 'back' ? [q.x, q.z + 2] : MAP.gates[0].muster; for (const [i, f] of this.fighters.entries()) if (this.b.herd) { f.x = mu[0] + Math.sin(i * 2.4) * 2; f.z = mu[1] + Math.cos(i * 2.4) * 1.6; f.cow = null; Lay.confine(f, this.s.pads, .4); } if (to === 'back') for (let i = 0; i < 3 && h.C.length < 20; i++) OW.pack(this, OW.anchor(this), { near: 1 }); this.ev('owGo', { from, to: { x: p.x, z: p.z }, back: to === 'back' }); return true;
  };
  { const o = Sim.prototype.stepBeast; Sim.prototype.stepBeast = function (dt) { const h = this.ow; if (h && h.back) { if (OW.wildAt(this.p)) h.back = null; else if ((h.backT -= dt) <= 0) h.back = null; } return o.call(this, dt); }; }
  if (typeof View !== 'undefined') { const o = View.prototype.on; View.prototype.on = function (e, d) { if (e !== 'owGo') return o.call(this, e, d); const c = this.cam; this.look = null; c.x = d.to.x; c.z = d.to.z; c.y = Lay.y(d.to.x, d.to.z); if (this.bcm) { this.bcm.w = 0; this.bcm.cur = null; this.bcm.out = null; } this.owF = 1; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; this.part({ x: d.to.x + Math.sin(a) * .6, y: .3, z: d.to.z + Math.cos(a) * .6, vx: Math.sin(a) * 4, vy: 1.5 + R() * 2, vz: Math.cos(a) * 4, k: 10, s: .5 + R() * .4, c: [1, 1, 1], a: .9, life: .55, grow: 1, g: 2 }); } }; const u = View.prototype.update; View.prototype.update = function (dt) { if (this.owF > 0) this.owF -= dt * 2.6; return u.call(this, dt); }; }
  if (typeof Sound !== 'undefined') { const o = Sound.prototype.play; Sound.prototype.play = function (e, d) { return o.call(this, e === 'owGo' ? 'up' : e, d); }; }
  if (typeof Hud !== 'undefined') {
    const o = Hud.prototype.draw; Hud.prototype.draw = function (c, w, h, ...a) {
      const r = o.call(this, c, w, h, ...a), S = this.sim, q = S.ow, V = this.view; if (V && V.owF > 0) { c.globalAlpha = clamp(V.owF, 0, 1); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
      if (!q || !OW.on(S) || this.panel !== null || this.modal || this.title === undefined && 0 || S.wld && S.wld.on) return r; const far = OW.dep(S.p) > 0, bk = !far && q.back; if (!far && !bk) return r;
      const m = this.hits.filter(v => v.x > w * .62 && v.y > h * .5), top = m.length ? Math.min(...m.map(v => v.y)) : h * .7, W = 92, H = 38, x = w - W - 10 - (this.safe.r || 0), y = Math.min(top - H - 12, h * .72); c.fillStyle = '#fff6e6'; c.strokeStyle = INK; c.lineWidth = 2.5; rr(c, x, y, W, H, 19); c.fill(); c.stroke(); this.I(c, 'sledge', x + 19, y + 18, 26); this.fit(c, far ? '回營地' : '回野外', x + 34, y + 20, 15, INK, 'left', 900, 54); this.hit(x - 4, y - 5, W + 8, H + 10, () => { S.owGo(far ? 'home' : 'back'); }, { id: 'owgo' }); return r;
    };
  }
}

/* ================= 舊玩家打開時說一聲：大門外變了 ================= */
if (typeof CALM !== 'undefined' && CALM.news) {
  { const o = Sim.prototype.load; Sim.prototype.load = function (s) { const old = !!s && s.time > 90, r = o.call(this, s), n = this.s && this.s.seen; if (n && n.ow === undefined && OW.has()) n.ow = old ? 0 : 1; return r; }; }
  { const o = CALM.news; CALM.news = (S, H) => { const L = o(S, H); if (S.s.seen.ow === 0 && OW.has()) L.splice(1 + L.filter(q => /^(管家|獸骨換)/.test(q[1])).length, 0, ['claws', '大門外變成大野外', '走出去就有成群的野牛，打了就掉肉']); return L; }; }
  if (typeof Hud !== 'undefined') { const o = Hud.prototype.update; Hud.prototype.update = function (...a) { const m = this.modal, r = o.apply(this, a); if (m && m.k === 'hello' && this.sim && this.sim.s.seen.ow === 0) this.sim.s.seen.ow = 1; return r; }; }
  /* 回來的玩家只看一個視窗：「錢重新標價了」併成裡面的一行，一打開就講完；錯過了就等回到營地再說，不會在野外打到一半跳出來 */
  if (typeof Game !== 'undefined') { const o = Game.prototype.step; Game.prototype.step = function (...a) {
    const S = this.sim, H = this.hud; if (!S || !H || !OW.has() || !(S.s.time > 90)) return o.apply(this, a); const s = S.s, n = s.seen; this.owW = this.owWS === s ? (this.owW || 0) + 1 : 0; this.owWS = s; /* 看存檔有沒有換：玩到一半貼存檔碼，也要從頭算 */
    if (!H.modal && H.panel === null && this.owW < 600 && CALM.news(S, H).length) {
      if (this.owW < 12) { /* 等存檔裡「多了什麼」都進來再一起講 */ const cv = s.conv; s.conv = undefined; const m = [n.big, n.pl17, n.mn]; n.big = n.pl17 = 1; if (n.mn === 0) n.mn = 1; H.calP = 1; try { return o.apply(this, a); } finally { H.calP = 0; if (S === this.sim) { [n.big, n.pl17, n.mn] = m; if (cv !== undefined) s.conv = cv; else delete s.conv; } } }
      if (!(S.b.info.boss && S.b.st === 'on')) { const L = CALM.news(S, H); if (s.conv) { { const i = L.findIndex(q => q[1] === '收入變慢了'); L.splice(i < 0 ? L.length : i, 0, ['coin', '錢重新標價了', '東西的價格一起變小，買得到的一樣多']); } delete s.conv; delete s.cv; } n.big = n.pl17 = 1; if (n.mn === 0) n.mn = 1; H.nwq = []; H.calW = null; const f = s.fit; if (f && f.q) { f.n = (f.n || '') + f.q.map(k => (OUTFIT.by[k] || {}).c || '').join(''); f.q = null; } H.modal = { k: 'hello', L }; H.tmO = S.s; }
    } else if (OW.dep(S.p) >= 0 && !H.modal && CALM.news(S, H).length) { const t = H.autoT; H.autoT = H.t; try { return o.apply(this, a); } finally { if (H.autoT === H.t || !(H.autoT > t)) H.autoT = t; } }
    return o.apply(this, a);
  }; }
}

/* ================= 牛群裡一眼找得到主角 =================
   怪一多，傷害數字、「×8」、「連砍」全疊在主角身上，人就不見了。在牛群裡改成：
   數字合成一個，放在主角旁邊（砍在一頭身上多少，跟新開局一樣，不是全部加起來），下面一行「連倒 N」；其他的字離開主角的身體；腳下一圈淡淡的亮邊，畫在最上面。 */
if (typeof Hud !== 'undefined' && typeof View !== 'undefined') {
  const crowd = S => OW.on(S) && S.ow.on && S.b.herd && OW.dep(S.p) >= 0 && !(S.wld && S.wld.on), NUM = /^[×x]?[\d.,]+[^\d\s]{0,2}$/, Q = { B: .4, KEEP: .75 }; /* 幾秒結一次帳、停手多久才收掉 */
  OW.crowd = crowd; OW.Q = Q;
  /* 身體在畫面上的方框：左右、上下 */
  const body = (H, p, k) => { const a = H.P(p.x, 0, p.z), b = H.P(p.x, 1.75, p.z), h = a[1] - b[1]; return { x: (a[0] + b[0]) / 2, x0: (a[0] + b[0]) / 2 - h * .55 - 4 * k, x1: (a[0] + b[0]) / 2 + h * .55 + 4 * k, y0: b[1] - 6 * k, y1: a[1] + 4 * k, h }; };
  /* 0.4 秒內最重的一下，砍在一頭身上多少：0.4 秒換一次，數字才看得清楚，不會每一格都在跳 */
  { const u = View.prototype.update; View.prototype.update = function (dt) {
      const r = u.call(this, dt), S = this.sim, h = S.ow; if (!h) return r; const q = this.owN || (this.owN = { s: 0, n: 0, t: 0, a: 9, pop: 9, big: 0, av: 0, w: 0 }), d = h.pD || 0; h.pD = 0; if (!crowd(S)) { q.n = q.s = q.w = 0; q.a = 9; return r; }
      q.a += dt; q.pop += dt; if (d > 0) { q.s = Math.max(q.s, d); q.w = 1; } if (q.w && (q.t += dt) >= Q.B) { q.t = 0; q.w = 0; if (q.s > 0) { q.big = q.av > 0 && q.s > q.av * 1.7 ? 1 : 0; q.av = q.av ? q.av * .85 + q.s * .15 : q.s; q.n = q.s; q.s = 0; q.a = 0; q.pop = 0; } }
      /* 肉塔可以左右歪，不要往鏡頭這邊倒下來蓋住臉 */ if (this.bend && this.bend.z > .3) { this.bend.z = .3; this.bend.vz = Math.min(0, this.bend.vz); } return r;
  }; }
  /* 正飛過主角身體前面的肉片先不畫（快到背上了），臉才看得到 */
  { const o = View.prototype.render; View.prototype.render = function (...a) {
      const S = this.sim, p = S.p, on = crowd(S), I = S.items; this.owBk = clamp((this.owBk || 0) + (on ? .12 : -.12), 0, 1); if (!on) return o.apply(this, a);
      const front = q => { const dz = q.z - p.z, u = q.y - dz * 1.15; return !q.rest && Math.abs(q.x - p.x) < .8 && dz > -.35 && dz < 3 && u > -.35 && u < 2; }, D = S.ow.dead, g = this.goal; /* 黃色箭頭指的牛就在身邊時不用指 */ if (g && Math.hypot(g.x - p.x, g.z - p.z) < 4.5) this.goal = null; S.items = I.filter(q => !front(q)); S.ow.dead = D.filter(q => !front(q)); try { return o.apply(this, a); } finally { S.items = I; S.ow.dead = D; this.goal = g; }
  }; }
  { const o = Hud.prototype.world; Hud.prototype.world = function (c, w, h) {
      const S = this.sim, V = this.view, p = S.p; if (!crowd(S) || this.panel || S.D && S.D.on) return o.call(this, c, w, h); const k = clamp(this.w / 390, .85, 1.25), L = V.texts, cb = p.combo, bx = body(this, p, k), E = [];
      /* 亮邊：兩層，外面深色、裡面奶油色，亮的雪地和暗的山洞都看得到 */
      { const a = this.P(p.x, 0, p.z), e = this.P(p.x + 1.15, 0, p.z), f = this.P(p.x, 0, p.z + 1.15), rx = Math.max(16 * k, Math.hypot(e[0] - a[0], e[1] - a[1])) * (1 + Math.sin(this.t * 3.4) * .025), ry = Math.max(rx * .5, Math.abs(f[1] - a[1])); c.save(); c.translate(a[0], a[1]); { c.save(); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, rx * .55, 0, 0, rx * 1.3); g.addColorStop(0, 'rgba(255,248,214,0)'); g.addColorStop(.6, 'rgba(255,248,214,.34)'); g.addColorStop(1, 'rgba(255,248,214,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx * 1.3, 0, TAU); c.fill(); c.restore(); } for (const [col, lw, al] of [[INK, 6.5, .5], ['#fffbe8', 3.4, 1]]) { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = lw * k; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.stroke(); } c.restore(); }
      const T = []; for (const t of L) { const q = this.P(t.x, t.y, t.z), num = NUM.test(String(t.s)); if (num && Math.hypot(q[0] - bx.x, q[1] - (bx.y0 + bx.y1) / 2) < 300 * k) continue; /* 主角附近的數字（剛走開的那一下也算）都算進旁邊那一個 */ const tw = String(t.s).length * t.size * k * .5, th = t.size * k * .7; if (q[0] + tw > bx.x0 && q[0] - tw < bx.x1 && q[1] + th > bx.y0 && q[1] - th < bx.y1) { E.push([t, t.z, t.y]); /* 蓋到身體的字往上搬到頭頂 */ let n = 0; const up = this.P(t.x, t.y + 1, t.z)[1] - q[1] || -20; n = (bx.y0 - th - q[1]) / up; t.y += Math.max(0, n); } T.push(t); }
      V.texts = T; p.combo = 0; try { o.call(this, c, w, h); } finally { V.texts = L; p.combo = cb; for (const [t, z, y] of E) { t.z = z; t.y = y; } }
      const q = V.owN; if (!q || !(q.n > 0) || q.a > Q.KEEP) return; const al = q.a > Q.KEEP - .25 ? (Q.KEEP - q.a) / .25 : 1, sc = this.h < 480 ? .72 : 1, z = (q.big ? 31 : 25) * k * sc * (1 + Math.max(0, .1 - q.pop) * 2.6), s = fmt(q.n), left = bx.x > this.w * .6; /* 右邊有按鈕，太靠右就放左邊 */
      const x = left ? bx.x0 - 9 * k : bx.x1 + 9 * k, y = (bx.y0 + bx.y1) / 2; c.globalAlpha = clamp(al, 0, 1); this.T(c, s, x, y, z, q.big ? '#ffb03d' : '#ffe27a', left ? 'right' : 'left', 900, [INK, 5.5]); const n = S.ow.com; if (n >= 5) this.T(c, '連倒 ' + n, x, y + 21 * k * sc, 14.5 * k * sc, n >= 60 ? '#ff8a5c' : '#fff', left ? 'right' : 'left', 900, [INK, 4.5]); c.globalAlpha = 1;
  }; }
}
