'use strict';
// T1667 호출 센 탐침 — 읽기만 · 제품 무변. T1667_OUT=<파일> 일 때만 선다. 날마다 한 줄(jsonl).
// 센 것: _t1243Pick 부름 수 · 안에서 쓴 시간 · 그중 _t1560Vals 칸 훑기 안에서 부른 몫 · Crops.readyDay 부름 · 하루 벽시계.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1667_OUT && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const Module = require('module');
const SNIP = `
;(function(){ var H = global.__T1667 = { out: process.env.T1667_OUT, d: null, c0: 0, s: null }; var cu = function(){ var u = process.cpuUsage(); return u.user + u.system; };
  function fresh(){ return { pick: 0, pickNs: 0, pick1560: 0, v1560: 0, v1560Ns: 0, v1560Miss: 0, cell: 0, cellNoCrop: 0, ready: 0, readyNs: 0 }; }
  H.s = fresh(); var ctx = 0;
  function flush(day){ try { var farm = 0, nb = 0, fm = 0; for (var i = 0; i < state.villages.length; i++) { var v = state.villages[i]; farm += v._farmSet ? v._farmSet.size : 0; nb += (v.npcPids || []).length; fm += ((v.econ && v.econ.counts && v.econ.counts.farmer) || 0); }
    var cpuNow = cu(); var o = Object.assign({ day: day, cpuS: +((cpuNow - (H.c0 || 0)) / 1e6).toFixed(2), farmCells: farm, bodies: nb, econFarmers: fm }, H.s); o.pickMs = +(o.pickNs / 1e6).toFixed(1); o.v1560Ms = +(o.v1560Ns / 1e6).toFixed(1); o.readyMs = +(o.readyNs / 1e6).toFixed(1); delete o.pickNs; delete o.v1560Ns; delete o.readyNs;
    require("fs").appendFileSync(H.out, JSON.stringify(o) + '\\n'); } catch (e) { try { process.stderr.write("[T1667] flush err " + e.message + "\\n"); } catch (e2) {} } H.s = fresh(); H.c0 = cpuNow; }
  function chk(){ var day = state.world && state.world.day; if (day !== H.d) { if (H.d != null) flush(H.d); H.d = day; } }
  var np = 0, nr = 0;   // 가상 시계가 hrtime 을 V 로 바꾼다 — 진짜 CPU 시간(cpuUsage µs)으로 · 부름이 많은 둘은 1/16 표본
  var p0 = _t1243Pick; _t1243Pick = function(){ chk(); var smp = (++np & 15) === 0, t = smp ? cu() : 0; var r = p0.apply(this, arguments); if (smp) H.s.pickNs += (cu() - t) * 16000; H.s.pick++; if (ctx) H.s.pick1560++; return r; };
  var v0 = _t1560Vals; _t1560Vals = function(vil, now, day){ chk(); var m = _t1560M.get(vil); var miss = !m || m.now !== now; var t = cu(); ctx++; var r; try { r = v0.apply(this, arguments); } finally { ctx--; } H.s.v1560++; if (miss) { H.s.v1560Miss++; H.s.v1560Ns += (cu() - t) * 1000; } return r; };
  var c0 = _cellTask; _cellTask = function(vil, k){ H.s.cell++; return c0.apply(this, arguments); };
  try { var C = require('./crops'); var r0 = C.readyDay; C.readyDay = function(){ var smp = (++nr & 15) === 0, t = smp ? cu() : 0; var r = r0.apply(this, arguments); H.s.ready++; if (smp) H.s.readyNs += (cu() - t) * 16000; return r; }; } catch (e) {}
})();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  try { if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP; } catch (e) {}
  return _compile.apply(this, arguments);
};
