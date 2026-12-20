// T2253 — 싸움 몸 걸음 길 물음 관찰기(값 무변 · 읽기만): path-core 내보내기 localPathBegin · localPath · pathStep 을 감싸
//   한 이벤트 루프 차례(틱)마다 새 물음 수 · 민 꺼냄(pops) · 걸린 ms · 같은 (출발 · 목표) 물음 겹침을 적는다.
//   NODE_OPTIONS `--require` · 결과 `T2253_PATH_OUT`(jsonl · 물음이 있던 차례만).
'use strict';
if (!require('worker_threads').isMainThread) return;
const OUT = process.env.T2253_PATH_OUT; if (!OUT) return;
const fs = require('fs'), path = require('path');
const PC = require(path.join(__dirname, '../../sim/path-core.js'));
const us = () => Number(process.hrtime.bigint() / 1000n);
let T = null;
function turn() {
  if (T) return T;
  T = { t: Date.now(), endUs: 0, begin: 0, local: 0, steps: 0, pops: 0, ms: 0, keys: new Map(), first: 0 };
  setImmediate(() => { const x = T; T = null; if (!x) return;
    let dup = 0, dupPops = 0; for (const v of x.keys.values()) if (v.n > 1) { dup += v.n - 1; dupPops += v.pops - v.pops / v.n; }
    try { fs.appendFileSync(OUT, JSON.stringify({ t: x.t, us: us(), begin: x.begin, local: x.local, steps: x.steps, pops: x.pops, ms: +x.ms.toFixed(1), uniq: x.keys.size, dup, dupPops: Math.round(dupPops), firstPops: x.first }) + '\n'); } catch (e) {} });
  return T;
}
const S2K = new WeakMap();
const oBegin = PC.localPathBegin, oStep = PC.pathStep, oLocal = PC.localPath;
PC.localPathBegin = function (sx, sy, gx, gy, o) {
  const t = turn(); const a = us(); const S = oBegin.apply(this, arguments); t.ms += (us() - a) / 1000; t.begin++;
  const k = sx + ',' + sy + '>' + gx + ',' + gy; let v = t.keys.get(k); if (!v) t.keys.set(k, v = { n: 0, pops: 0 }); v.n++;
  if (S) S2K.set(S, { v, t });
  return S;
};
PC.localPath = function (sx, sy, gx, gy, o) {
  const t = turn(); const a = us(); const r = oLocal.apply(this, arguments); t.ms += (us() - a) / 1000; t.local++; return r;
};
PC.pathStep = function (S, b) {
  const t = turn(); const p0 = S && S.pops | 0; const a = us(); const r = oStep.apply(this, arguments); t.ms += (us() - a) / 1000; t.steps++;
  const d = ((S && S.pops) | 0) - p0; t.pops += d; const e = S2K.get(S); if (e && e.t === t) { e.v.pops += d; t.first += d; }
  return r;
};
