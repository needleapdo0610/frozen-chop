// 把 index.html 裡的每一支 js 照順序接成 chop.js（備用的整包：有一支抓不到時改讀這支）。node tools/bundle.js
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..');
const L = [...fs.readFileSync(path.join(D, 'index.html'), 'utf8').matchAll(/<script src="(js\/[\w-]+\.js)"/g)].map(m => m[1]);
fs.writeFileSync(path.join(D, 'chop.js'), "'use strict';\n" + L.map(f => fs.readFileSync(path.join(D, f), 'utf8')).join('\n;\n')); console.log('chop.js', L.length, '支');
