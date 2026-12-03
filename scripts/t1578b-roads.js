'use strict';
// (@regress 없음 — 러너 밖 · T1578 계측 · 제품 파일 무변) 존 프로세스가 roads.js 를 읽을 때 글자 끝에 감싸개를 붙인다(디스크 파일 무변):
//   하루 몸통 `_dayRoll` 안 문 — `_t688Rebuild` · `flushDaily` · `_t1529DecayOut` · `_dayRoll` — 의 ms 와 세는 것(I.st.last · 얼린 행 수)을 <T1526_EAR>.roads.jsonl 에 적는다.
const EAR = process.env.T1526_EAR || '';
if (!EAR || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const Module = require('module');
const SUFFIX = `
;(function(){ const fs = require('fs'); const put = (o) => { try { fs.appendFileSync(${JSON.stringify(EAR)} + '.roads.jsonl', JSON.stringify(o) + '\\n'); } catch (e) {} };
  const hr = () => Number(process.hrtime.bigint()) / 1e6;
  function W(name, f, info) { return function () { const a = hr(), w = Date.now(); let r; try { r = f.apply(this, arguments); } finally { const ms = hr() - a; if (ms >= 0.5) { let x = null; try { x = info ? info(r, arguments) : null; } catch (e) {} put({ w, ms: Math.round(ms * 100) / 100, n: name, x }); } } return r; }; }
  _t688Rebuild = W('_t688Rebuild(roads.js:341)→_rebuildCoarseInc', _t688Rebuild, () => ({ last: I.st.last, lvl: I.lvl.size, sched: I.sched.size, dueDays: I.due.size, paved: S.paved.size, coarse: S.coarse.size }));
  flushDaily = W('flushDaily(roads.js:456)', flushDaily, (r) => r);
  _t1529DecayOut = W('_t1529DecayOut(roads.js:601)', _t1529DecayOut, null);
  _dayRoll = W('_dayRoll(roads.js:716)', _dayRoll, (r, a) => ({ day: a[0], cells: S.cells.size }));
})();
`;
const orig = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (/[\\/]server[\\/]roads\.js$/.test(filename)) content = content + SUFFIX;
  return orig.call(this, content, filename);
};
