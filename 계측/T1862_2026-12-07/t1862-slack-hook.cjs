'use strict';
// T1862 훅(메모리 안 글자 · 제품 파일 0 줄): sim/economy-sim.js 를 적재할 때
//   ⓐ 늘: houseDayBuild 의 slack · 그날 본 줄 built 를 바깥 WeakMap 에 적는다(값 무변) · totalFoodEquivalent 를 exports 에 하나 더 단다(읽기만).
//   ⓑ T1862_SLACK_LIN=1 일 때만: 종전 slack 계단(fe/N 25 · 40 에서 0.15 · 0.5 · 1.0)을 25 → 0.15 · 40 → 1.0 곧은 선(밖은 붙임)으로 — 계측 값 · 제품 식 제안 아님.
//   NODE_OPTIONS 맨 앞에 둔다. 적용 줄은 T1862_HOOKLOG 에 한 줄.
const fs = require('fs'), Module = require('module');
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const LIN = process.env.T1862_SLACK_LIN === '1';
const REC = globalThis.__t1862 = { s: new WeakMap(), b: new WeakMap(), nLin: 0, odd: 0 };
globalThis.__t1862Rec = (k, v, x) => { if (v && v.npcs) REC[k].set(v, x); };
globalThis.__t1862Lin = (fe, N) => { REC.nLin++; const r = fe / N; const s = r >= 40 ? 1.0 : (r <= 25 ? 0.15 : 0.15 + 0.85 * (r - 25) / 15); if (s !== 0.15 && s !== 0.5 && s !== 1.0) REC.odd++; return s; };
const c0 = Module.prototype._compile;
Module.prototype._compile = function (src, filename) {
  if (/[\\/]sim[\\/]economy-sim\.js$/.test(filename)) {
    let ok = 0; const miss = [];
    const rep = (a, b) => { const k = src.indexOf(a); if (k < 0 || src.indexOf(a, k + 1) >= 0) { miss.push(a.slice(0, 60)); return; } src = src.slice(0, k) + b + src.slice(k + a.length); ok++; };
    rep('    : fe > N * 40 ? 1.0 : (fe > N * 25 ? 0.5 : 0.15);\n  return Math.min(houseTarget - v.housing, N * HOUSE_BUILD_MAX * slack);',
      '    : ' + (LIN ? 'globalThis.__t1862Lin(fe, N)' : '(fe > N * 40 ? 1.0 : (fe > N * 25 ? 0.5 : 0.15))') + ';\n  globalThis.__t1862Rec("s", v, slack);\n  return Math.min(houseTarget - v.housing, N * HOUSE_BUILD_MAX * slack);');
    rep('      v.housing += built;\n    }\n  }\n  if (T452_KILN_ACT) kilnDay(v);', '      v.housing += built;\n      globalThis.__t1862Rec("b", v, built);\n    }\n  }\n  if (T452_KILN_ACT) kilnDay(v);');
    src += '\n;module.exports.__t1862TFE = totalFoodEquivalent;\n';
    try { fs.appendFileSync(process.env.T1862_HOOKLOG || '/tmp/t1862-hook.log', JSON.stringify({ file: filename, lin: LIN, ok, miss }) + '\n'); } catch (e) {}
  }
  return c0.call(this, src, filename);
};
