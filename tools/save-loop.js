'use strict';
/* 給 source.test.js 用：照 index.html 載入全部檔案，把每個類別和每個大寫物件都交出來，才看得到誰一直被多包一層 */
const fs = require('fs'), vm = require('vm'), path = require('path'), D = path.join(__dirname, '..', 'js');
const src = [...fs.readFileSync(path.join(D, '..', 'index.html'), 'utf8').matchAll(/<script src="js\/(\w+)\.js"/g)].map(m => m[1]).filter(f => f !== 'main').map(f => fs.readFileSync(path.join(D, f + '.js'), 'utf8')).join('\n;');
const cls = [...new Set([...src.matchAll(/^class (\w+)/gm)].map(m => m[1]))], obj = [...new Set([...src.matchAll(/^const ([A-Z][A-Z0-9_]+) = [({]/gm)].map(m => m[1]))].filter(k => k !== 'MAP'), pick = L => '[' + L.map(k => `['${k}',typeof ${k}==='undefined'?null:${k}]`).join() + ']';
vm.runInThisContext(src + `\n;Object.assign(globalThis,{Lay,LAYOUTS,MAP,SHOPS});globalThis.XS={Sim,Hud,PACE,cls:${pick(cls)},objs:${pick(obj)}}`, { filename: 'game-all.js' });
const X = globalThis.XS; X.protos = X.cls.filter(q => q[1]).map(([n, C]) => [n, C.prototype]); X.objs = X.objs.filter(q => q[1] && typeof q[1] === 'object'); module.exports = { X };
