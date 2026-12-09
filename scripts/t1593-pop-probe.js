// (@regress 없음 — 러너 밖 · T1593 계측기 · 제품 무변 · 읽기만 · 프리로드로만 실린다)
// === scripts/t1593-pop-probe.js — T1575 판 + 마을별 인구(vp · names 차례) · 빈 마을 수(empty) · 교역량(tradesOk · tradeAmt) ==========
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require $PWD/scripts/t1593-pop-probe.js" T1593_POP_OUT=<파일.json> node scripts/t577-server-run.js <날> <시드>
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1593_POP_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1593_POP_OUT;
const E = process.env;
const rec = { days: [], sum: null, road: null, t1492: null, knobs: { T1440_ROAD_RULE: E.T1440_ROAD_RULE || '', T1466_ROAD_FAST: E.T1466_ROAD_FAST || '', T1492_ROAD_SLICE: E.T1492_ROAD_SLICE || '', T1423_NO_BUILD: E.T1423_NO_BUILD || '' }, err: null };
let VX = null;
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const trim = (o) => { if (!o || typeof o !== 'object') return o; const r = Array.isArray(o) ? o.length : {}; if (Array.isArray(o)) return r; for (const k of Object.keys(o)) { const v = o[k]; r[k] = Array.isArray(v) ? v.length : (v && typeof v === 'object' ? trim(v) : v); } return r; };
function summarize() {
  const D = rec.days, n = D.length, last = D[n - 1] || {};
  const act = D.filter((x) => x.ticks > 0);
  const avg = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
  rec.sum = { days: n, popEnd: last.pop || 0, deadEnd: last.dead || 0, isoTotal: D.reduce((s, x) => s + x.iso, 0), isoDays: D.filter((x) => x.iso > 0).length,
    tickCpuPerDayS: +(avg(act, (x) => x.tickCpuMs) / 1000).toFixed(3), procCpuPerDayS: +(avg(D, (x) => x.procCpuMs) / 1000).toFixed(3), ticksPerDay: +avg(act, (x) => x.ticks).toFixed(1),
    tickMax: act.length ? Math.max(...act.slice(1).map((x) => x.tickMax || 0), 0) : 0, over: [0, 1, 2, 3].map((i) => act.slice(1).reduce((s, x) => s + ((x.over || [])[i] | 0), 0)), top: TOP.slice(0, 10) };   // tickMax · over 는 0날(부팅) 줄을 뺀다
  try { if (VX && VX.t1440Stat) rec.road = trim(VX.t1440Stat()); } catch (e) { rec.err = rec.err || ('road ' + String(e && e.message)); }
  try { if (VX && VX.t1492Stat) rec.t1492 = trim(VX.t1492Stat()); } catch (e) { rec.err = rec.err || ('t1492 ' + String(e && e.message)); }
}
const save = () => { try { summarize(); } catch (e) { rec.err = rec.err || String(e && e.message); } try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
process.on('exit', save);
// 틱 CPU — 존 게임 틱(setInterval 33ms 몸통)만
let dTick = 0, dTicks = 0, dMax = 0, dOver = [0, 0, 0, 0];   // 그날 가장 긴 틱 · 33 / 100 / 250 / 1000 ms 넘은 틱 수(★T1593 — 실시계 판에서 한 틱이 멎는가)
const OVER = [33, 100, 250, 1000], TOP = [];   // TOP = 판 전체에서 가장 긴 틱 20개 [ms, 날]
{ const _si = global.setInterval; global.setInterval = function (fn, ms, ...rest) {
  if (typeof fn === 'function' && ms > 30 && ms < 40 && String(fn).length > 20000) {
    const f0 = fn; fn = function () { const c0 = cpuMs(); try { return f0.apply(this, arguments); } finally { const dt = cpuMs() - c0; dTick += dt; dTicks++; if (dt > dMax) dMax = dt; for (let i = 0; i < 4; i++) if (dt > OVER[i]) dOver[i]++; if (dt > 33 && (TOP.length < 20 || dt > TOP[TOP.length - 1][0])) { TOP.push([+dt.toFixed(1), lastDay]); TOP.sort((a, b) => b[0] - a[0]); if (TOP.length > 20) TOP.pop(); } } };
  }
  return _si.call(this, fn, ms, ...rest);
}; try { require('timers').setInterval = global.setInterval; } catch (e) {} }
const seen = new WeakSet();
const NM = []; let lastDay = -1, procPrev = cpuMs();
function look(st) {
  const d = (st.world && st.world.day) | 0;
  if (lastDay < 0) { lastDay = d; procPrev = cpuMs(); return; }
  if (d === lastDay) return;
  let pop = 0, dead = 0, empty = 0; const vp = [];
  for (const v of (st.villages || [])) { const e = v && v.econ; if (!e) continue; const np = e.npcs ? e.npcs.length : 0; pop += np; vp.push(np); if (np === 0) empty++; if (!rec.names) NM.push(v.name || ''); dead += (e._deadTot | 0); }
  if (!rec.names) rec.names = NM;
  let iso = 0, ab = 0, tr = 0, tOk = 0, tAmt = 0, tAmtAb = 0;
  const TL = (st.world && st.world.tradeLog) || [];
  for (let i = TL.length - 1; i >= 0; i--) {
    const t = TL[i]; if (!t || typeof t !== 'object') continue;
    if (seen.has(t)) break; seen.add(t); tr++;
    if (!t.abandoned) { tOk++; tAmt += (t.sent && +t.sent.amt) || 0; }
    if (t.abandoned) { if (/고립|닫힌 통로/.test(t.note || '')) iso++; else ab++; }
  }
  const pc = cpuMs();
  rec.days.push({ d: lastDay, pop, dead, tickCpuMs: +dTick.toFixed(1), ticks: dTicks, tickMax: +dMax.toFixed(1), over: dOver.slice(), procCpuMs: +(pc - procPrev).toFixed(1), iso, abandonedOther: ab, trades: tr, tradesOk: tOk, tradeAmt: +tAmt.toFixed(1), empty, vp });
  procPrev = pc; dTick = 0; dTicks = 0; dMax = 0; dOver = [0, 0, 0, 0]; lastDay = d;
  if (rec.days.length % 10 === 0) save();
}
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1593pv') < 0) src += '\n;module.exports.__t1593pv = function () { return state; };\n'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    VX = m.exports; const g = m.exports.onGameTick;
    if (typeof g === 'function') m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try { look(m.exports.__t1593pv()); } catch (e) { rec.err = String(e && e.stack).slice(0, 800); }
      return out;
    };
  }
  return r;
};
