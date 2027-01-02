// 檢查用的骰子。遊戲載入時就把 Math.random 記走了（sim.js 的 R），所以檢查裡再換 Math.random，遊戲根本沒換到，每次跑都不一樣：這就是「偶爾不過」的原因。
// 這裡在載入遊戲之前先換成一顆可以改的骰子：平常每次都一樣；DICE=7 npm test 換一顆；檢查裡寫 Math.random = f 也真的會換到，寫回去就還原。
const real = Math.random; let s = (20270102 + (+process.env.DICE || 0) * 7919177) % 2147483647; const base = process.env.DICE === 'real' ? real : () => (s = s * 16807 % 2147483647) / 2147483647;
if (!globalThis.__dice) { let now = base, in_ = false; const roll = () => { if (in_ || now === base) return base(); in_ = true; try { return now(); } finally { in_ = false; } }; /* 換上的那顆自己又去問原本的：給原本的 */ globalThis.__dice = roll; Object.defineProperty(Math, 'random', { configurable: true, get: () => roll, set: f => { now = f === roll ? base : f; } }); }
