'use strict';
require('./dice.js');
/* 每一格都會跑的東西：答案要跟一個一個慢慢問一樣；玩到一半不能長出新欄位（一長出來，全部算快的程式就作廢，會卡一下） */
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { ev } = require('./headless.js')(path.join(__dirname, '..'));

test('找最近的地塊：十七張地圖隨便站，跟每一塊都量一遍一樣', () => {
  const [bad, n] = ev(`(()=>{let bad=0,n=0;const was=Lay.now,br=(x,z)=>{let b='camp',d=1e9;const C=Lay.now.cells;for(const k in C){const q=Lay.sd(C[k],x,z);if(q<d){d=q;b=k}}return b};for(const id in LAYOUTS){try{Lay.use(LAYOUTS[id])}catch(e){continue}Lay.cellI(0,0);const I=Lay.ix;for(let i=0;i<6000;i++){const x=I.a+(Math.random()*1.1-.05)*I.nx*2,z=I.c+(Math.random()*1.1-.05)*I.nz*2;n++;if(br(x,z)!==Lay.cell(x,z))bad++}}if(was)Lay.use(was);return [bad,n]})()`);
  assert.ok(n > 60000); assert.equal(bad, 0);
});
test('量距離：跟瀏覽器內建的差不到一兆分之一', () => {
  for (let i = 0; i < 5000; i++) { const a = (Math.random() - .5) * 800, b = (Math.random() - .5) * 800, c = (Math.random() - .5) * 90; assert.ok(Math.abs(ev('Math.hypot')(a, b) - Math.sqrt(a * a + b * b)) < 1e-9); assert.ok(Math.abs(ev('Math.hypot')(a, b, c) - Math.sqrt(a * a + b * b + c * c)) < 1e-9); }
  assert.equal(ev('Math.hypot')(3, 4, 12, 84), 85);
});
test('規則、畫面、介面、畫圖引擎：欄位一開始就排好，沒有一個變成慢的字典', () => {
  const F = ev(`({sim:Object.keys(new Sim(freshState())),undo:(()=>{const S=new Sim(freshState());S.armor=()=>7;const a=S.armor();undo(S,'armor');return [a,S.armor===Sim.prototype.armor]})()})`);
  for (const k of ['ow', 'hd', 'Z', 'qB', 'fsNews', 'gHot', 'qHz']) assert.ok(F.sim.includes(k), 'Sim 少了 ' + k); assert.equal(F.undo[0], 7); assert.equal(F.undo[1], true);
  const src = ev('[String(View),String(Hud),String(Gfx)]'); for (const [i, L] of [[0, ['elA', 'icT']], [1, ['hpF', 'hpC', 'tkHt']], [2, ['_crown']]]) for (const k of L) assert.ok(src[i].includes('this.' + k + ' ='), '少了 ' + k);
});
