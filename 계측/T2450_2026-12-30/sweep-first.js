'use strict';
// T2450 흉내 프리로드 — 벽시계가 뛴 바로 다음 차례(setImmediate)에 땅 물건 쓸기를 부른다 = "쓸기 타이머가 게임 틱보다 먼저 걸린" 판을 일부러 만든다.
//   쓰는 법: NODE_OPTIONS="--require <이 파일>" node scripts/test-t2192-freeze-clocks.js   (옛 하네스 ④ 빨강 · 고친 하네스 초록)
const J = require('../../scripts/lib-phase').jump(), add = J.add, si = global.setInterval;
let sweep = null;
global.setInterval = function (fn, ...a) { if (typeof fn === 'function' && fn.toString().includes('for (const [gid, gi] of groundItems)')) sweep = fn; return si.call(this, fn, ...a); };
J.add = (ms) => { const r = add(ms); if (sweep && ms > 0) setImmediate(() => { console.log('T2450 sweep first'); sweep(); }); return r; };
