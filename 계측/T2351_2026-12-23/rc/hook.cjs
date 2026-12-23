// T2351 재기(값 무변) — 캐러밴 몸 틱 · 마을 틱 · 이벤트 루프 멎음 ms 와 미룸 셈
const path = require('path');
try { require(path.join(process.cwd(), 'scripts', 'lib-epoch-pin.js')); } catch (e) {}
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a)) && require('worker_threads').isMainThread) {
  const fs = require('fs'), Module = require('module'), CUR = process.env.RC_CUR, t00 = performance.now();
  fs.mkdirSync(CUR, { recursive: true }); fs.writeFileSync(CUR + '/clock.json', JSON.stringify({ pid: process.pid }));
  const put = (f, o) => fs.appendFileSync(CUR + '/' + f, JSON.stringify(o) + '\n');
  let first = 0, V = null, lastDay = null, lastSt = ''; const top = { car: 0, vil: 0, gap: 0 };
  const T = global.__t51 = { t: () => +((performance.now() - (first || t00)) / 1000).toFixed(2),
    car(ms) { if (ms > top.car) top.car = ms; if (ms >= 20) put('car.jsonl', { t: T.t(), ms: +ms.toFixed(1) }); } };
  const c0 = Module.prototype._compile;
  Module.prototype._compile = function (src, f) {
    if (/[\\/]server[\\/]villages\.js$/.test(f)) { const a = 'function tickCaravanBodies(now) {', n = src.split(a).length - 1;
      put('car.jsonl', { hooked: n }); src = src.replace(a, 'function tickCaravanBodies(now) { const __p = performance.now(); try { return tickCaravanBodies__o(now); } finally { global.__t51.car(performance.now() - __p); } }\nfunction tickCaravanBodies__o(now) {'); }
    const r = c0.call(this, src, f);
    if (/[\\/]server[\\/]villages\.js$/.test(f)) { V = this.exports; const o = V.onGameTick; let end = 0;
      V.onGameTick = function (now) { const p = performance.now(); if (!first) first = p; else { const g = p - end; if (g > top.gap) top.gap = g; }
        try { return o.apply(this, arguments); } finally { end = performance.now(); const ms = end - p; if (ms > top.vil) top.vil = ms; if (ms >= 50) put('vil.jsonl', { t: T.t(), ms: +ms.toFixed(1) });
          const d = V.econDay(), s = JSON.stringify(V.t2132RetSt()); if (d !== lastDay) { put('days.jsonl', { t: T.t(), abs: Date.now(), from: lastDay, econDay: d, st: V.t2132RetSt() }); lastDay = d; } if (s !== lastSt) { put('st.jsonl', { t: T.t(), st: V.t2132RetSt() }); lastSt = s; } } }; }
    return r; };
  setInterval(() => { try { fs.writeFileSync(CUR + '/top.json', JSON.stringify({ t: T.t(), top, st: V && V.t2132RetSt() })); } catch (e) {} }, 5000).unref();
}
