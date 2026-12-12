'use strict';
// (@regress 없음 — T2070 덧 · 계측 프리로드 · 제품 글자 0) 존 아이에서 마을 하나의 화덕 세기(`econ._fuelCov`)를 1초마다 0 으로 둔다 = 땔감 0 마을.
//   켜기: NODE_OPTIONS 에 --require 이 파일 · T2070_DARK_VIL=<마을 이름>
const path = require('path');
const A1 = process.argv[1] || '';
if (!(process.env.T2070_DARK_VIL && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
let V = null, hit = 0;
setInterval(() => {
  try { if (!V) V = require(path.join(ROOT, 'server', 'villages')); const st = V.__t1461 && V.__t1461.st(); if (!st || !st.villages) return;
    for (const vil of st.villages) if (vil && vil.econ && (vil.name === process.env.T2070_DARK_VIL || vil.econ.name === process.env.T2070_DARK_VIL)) { vil.econ._fuelCov = 0; hit++; }
  } catch (e) {}
}, 1000).unref();
process.on('exit', () => { try { process.stderr.write(`T2070_DARK hits=${hit}\n`); } catch (e) {} });
