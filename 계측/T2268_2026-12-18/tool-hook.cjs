// T2268 덧 — 마을 연장 장부 관찰기(읽기만 · 값 무변 · 제품 글자 0). NODE_OPTIONS 맨 앞 --require · env T2268_OUT 일 때만.
//   economy-sim.js 도구 마모 줄(`v.storage.tool = Math.max(0, v.storage.tool - toolWear);`) 뒤에 전역 함수 부름 한 줄을 메모리 안 글자로 덧붙임
//   → 그날 닳은 양(toolWear) · 그날 든 석기(`dailyProductionBuf.tool` — 마모 줄 앞 일하기 몫) · 마모 뒤 곳간 · 도구 쓰는 이 수를 WeakMap 에(마을 칸 0 · 저장 밖).
//   존 아이에서 econ 날이 바뀔 때마다 마을마다 한 줄 → `T2268_OUT`.<pid>.json
'use strict';
const OUT = process.env.T2268_OUT; if (!OUT) return;
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs'), path = require('path');
const WM = new WeakMap(); let patched = 0, hit = 0;
global.__t2268T = (v, wear) => { hit++; const a = WM.get(v) || [0, 0, 0, 0]; a[0] += wear; a[1] += (v.dailyProductionBuf && v.dailyProductionBuf.tool) || 0; a[2] = v.storage.tool || 0; a[3] = v._toolDeps || 0; WM.set(v, a); };
const ANC = 'v.storage.tool = Math.max(0, v.storage.tool - toolWear);';
Module.prototype._compile = function (content, filename) {
  if (/sim[\/\\]economy-sim\.js$/.test(filename) && content.split(ANC).length === 2) { content = content.replace(ANC, ANC + ' if (global.__t2268T) global.__t2268T(v, toolWear);'); patched++; }
  return _c.call(this, content, filename);
};
if (!require('worker_threads').isMainThread) return;
const ROOT = path.join(__dirname, '..', '..');
let V = null, last = -1; const D = {};
const r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; const a = WM.get(v); if (!a) continue;
      row[vil.name] = [r3(a[0]), r3(a[1]), r3(a[2]), a[3], (v.counts && v.counts.mason) || 0]; WM.delete(v); }
    D[ed] = row;
    if (ed % 25 === 0) dump();
  } catch (e) { D._err = String(e && e.stack || e).slice(0, 400); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: ['wear', 'made', 'tool', 'deps', 'mason'], patched, hit, days: D })); } catch (e) {} }
setInterval(step, 250).unref();
process.on('exit', dump);
