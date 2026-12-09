'use strict';
// @harness-only  T1979 관찰기(읽기만 · 값 무변 · 존 NODE_OPTIONS 맨 앞): ① 원자 저장 한 번마다 — 벽시계 ms · 마을 행 바이트(마을마다) · 메타 바이트 · 부른 자리(호출 줄 둘) · 시각
//   ② 존 이벤트 고리 멈춤 — 5 ms 시계가 100 ms 넘게 늦은 틈(시각 · 길이) · 존 본 틱 길이(200 ms 넘는 것) · 쓰기: T1979_OUT jsonl
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1979_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const ap = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
globalThis.__t1979 = { sv(o) { ap(Object.assign({ k: 'sv' }, o)); } };
let last = Date.now();
setInterval(() => { const n = Date.now(), g = n - last; last = n; if (g > 100) ap({ k: 'lag', t: n, ms: g }); }, 5).unref();
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/server\/villages\.js$/.test(fn)) {
    const a = 'function _warSnapAtomicSave() {\n';
    const b = '    const meta = _t728Meta(checkpoint);\n';
    const okA = src.split(a).length === 2, okB = src.split(b).length === 2;
    src = src.replace(b, b + '    globalThis.__t1979M = meta.length;\n');
    src = src.replace(a, 'function _warSnapAtomicSave() { const _t0 = Date.now(), _h0 = process.hrtime.bigint(); let _r = null, _e = null; globalThis.__t1979M = null;\n' +
      '  try { _r = _t1979AtomicInner(); return _r; } catch (e) { _e = e; throw e; } finally { const st = (new Error().stack || \'\').split(\'\\n\').slice(2, 5).map((s) => s.trim().replace(/^at /, \'\').replace(/\\(.*[\\\\/]/, \'(\'));\n' +
      '    const rb = _r && _r.rowBytes ? [..._r.rowBytes] : null; globalThis.__t1979.sv({ t: _t0, ms: Number(process.hrtime.bigint() - _h0) / 1e6, meta: globalThis.__t1979M, rows: rb ? rb.reduce((s, x) => s + x[1], 0) : null, rb, n: rb ? rb.length : 0, st, err: _e ? String(_e.message).slice(0, 80) : null }); } }\n' +
      'function _t1979AtomicInner() {\n');
    ap({ k: 'hook', okA, okB });
  }
  return orig.call(this, src, fn);
};
