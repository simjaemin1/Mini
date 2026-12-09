'use strict';
// @harness-only  T1933 틱 시계(읽기만 · 값 무변 · NODE_OPTIONS 맨 앞): zone.js 의 몸 틱 setInterval(본 틱 · `setInterval(() => {` 줄 · 그 줄 번호 T1933_LINE)을
//   같은 줄 안에서 `globalThis.__t1933.si(` 로 바꿔 감싼다 — 틱마다 process.uptime() 차(실제 초 · 가상 시계와 무관) → econ 날마다 틱 수 · 합 · 최대(그때 해 몫) · p99 를 T1933_OUT jsonl 에.
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1933_OUT, LINE = +(process.env.T1933_LINE || 21296);
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
let VS = null, ZC = null, day = null, n = 0, sum = 0, mx = 0, mxPh = null, H = new Float64Array(2000);
const find = () => { for (const k of Object.keys(require.cache)) { if (/server\/villages\.js$/.test(k)) VS = require.cache[k].exports; if (/server\/zone-config\.js$/.test(k)) ZC = require.cache[k].exports; } };
function flush() {
  if (!n) return; let acc = 0, p99 = 0; for (let i = 0; i < H.length; i++) { acc += H[i]; if (acc >= n * 0.99) { p99 = i * 0.5; break; } }
  try { fs.appendFileSync(OUT, JSON.stringify({ d: day, n, sumS: +sum.toFixed(2), maxMs: +mx.toFixed(1), maxPh: mxPh, p99Ms: p99 }) + '\n'); } catch (e) {}
  n = 0; sum = 0; mx = 0; mxPh = null; H.fill(0);
}
process.on('exit', flush);
globalThis.__t1933 = {
  si(f, ...rest) {
    return setInterval(function () {
      const t = process.uptime();
      try { return f.apply(this, arguments); } finally {
        const dt = (process.uptime() - t) * 1000; n++; sum += dt / 1000; H[Math.min(1999, Math.floor(dt / 0.5))]++;
        if (dt > mx) { mx = dt; try { if (!ZC) find(); mxPh = ZC ? +ZC.worldPhase(Date.now()).toFixed(3) : null; } catch (e) {} }
        if ((n & 1023) === 0) { try { if (!VS) find(); const d = VS && VS.__t1440.state().world.day; if (day === null) day = d; else if (d !== day) { flush(); day = d; } } catch (e) {} }
      }
    }, ...rest);
  },
};
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/server\/zone\.js$/.test(fn)) {
    const L = src.split('\n'); const ok = L[LINE - 1] === 'setInterval(() => {';
    if (ok) L[LINE - 1] = 'globalThis.__t1933.si(() => {';
    //   덧(T1933_SW=1): 다섯 걸음 쓸기만 건넘 — T1467 쓸기 건넘 조건 줄의 손잡이 항만 참으로(같은 줄 · 그 밖 조건 그대로)
    let sw = 0; if (process.env.T1933_SW === '1') { const k = L.findIndex((x) => x.includes('if (T1467_STILL && _stairNone && p.isNpc && p.simVillageId != null')); if (k >= 0) { L[k] = L[k].replace('if (T1467_STILL && _stairNone', 'if (true && _stairNone'); sw = k + 1; } }
    src = L.join('\n');
    try { fs.appendFileSync(OUT, JSON.stringify({ hook: 't1933', file: fn, line: LINE, ok, sw }) + '\n'); } catch (e) {}
  }
  return orig.call(this, src, fn);
};
