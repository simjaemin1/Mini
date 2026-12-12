// T2107 관찰기(읽기만 · 값 무변 목표 · 정본 판과 겸함): 마을 곳간(econ storage)을 Proxy 로 감싸, 살림 몫 표(`SUBSISTENCE_PER_NPC`)의 먹을 것 밖 칸마다
//   늘고 준 양을 **부른 자리(함수 · 파일:줄)** 별로 400날 누계한다. 감싸는 때 = v1 `tickVillage` 머리(마을마다 처음 한 번 · 그때 곳간을 처음 재고로 적음).
//   T2107_SKIP=<칸,칸…> 이면 그 칸들의 `tickSubsistence` 당김만 건너뜀(덧 훅 팔 · 새 수 0). 출력 = T2107_OBS 폴더 obs107-<pid>.json(날 바뀔 때 50날마다 · 끝에 한 번).
'use strict';
const OUT = process.env.T2107_OBS;
const SKIP = new Set((process.env.T2107_SKIP || '').split(',').filter(Boolean));
if (!OUT && !SKIP.size) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const A = { res: {}, start: {}, end: {}, villages: 0, days: 0, lastDay: null, hooks: {}, diet: {}, subsTab: null, npcDays: 0, skip: [...SKIP] };
let E1 = null, E2 = null, TGT = null;
const seen = new WeakSet();
const site = () => {
  const o = {}; const L = Error.stackTraceLimit; Error.stackTraceLimit = 4; Error.captureStackTrace(o); Error.stackTraceLimit = L;
  const ln = (o.stack || '').split('\n')[3] || '';
  const m = ln.match(/at (?:(\S+) )?\(?(?:.*[\\/])?([^\\/:]+):(\d+):\d+\)?/);
  return m ? `${m[1] || '?'}@${m[2]}:${m[3]}` : ln.trim();
};
const target = () => {
  if (TGT) return TGT; if (!E2 || !E1) return null;
  const S = E2.SUBSISTENCE_PER_NPC; A.subsTab = {}; TGT = new Set();
  for (const r in S) { if (!(S[r] > 0) || r === 'food') continue; A.subsTab[r] = S[r]; TGT.add(r); }
  return TGT;
};
function wrap(v, day) {
  if (!OUT || !v || !v.storage || seen.has(v.storage)) return;
  const T = target(); if (!T) return;
  for (const r of T) { let d = null; try { d = !!E1.t2093DietEats(v, r); } catch (e) {} if (d) A.diet[r] = (A.diet[r] || 0) + 1; }
  const st = v.storage;
  for (const r of T) A.start[r] = (A.start[r] || 0) + (+st[r] || 0);
  const P = new Proxy(st, { set(t, k, val) {
    if (typeof k === 'string' && T.has(k)) { const old = +t[k] || 0, nv = +val || 0, d = nv - old;
      if (d !== 0 && isFinite(d)) { const s = site(); const R = A.res[k] || (A.res[k] = {}); const o = R[s] || (R[s] = [0, 0, 0]); if (d > 0) o[0] += d; else o[1] -= d; o[2]++; } }
    t[k] = val; return true; },
    deleteProperty(t, k) { if (typeof k === 'string' && T.has(k)) { const old = +t[k] || 0; if (old) { const s = 'delete@' + site(); const R = A.res[k] || (A.res[k] = {}); const o = R[s] || (R[s] = [0, 0, 0]); if (old > 0) o[1] += old; else o[0] -= old; o[2]++; } } delete t[k]; return true; } });
  seen.add(P); seen.add(st); v.storage = P; A.villages++;
}
const dump = () => { if (!OUT) return; try { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `obs107-${process.pid}.json`), JSON.stringify(A)); } catch (e) {} };
globalThis.__t2107Day = (v, day) => {
  if (day !== A.lastDay) { A.lastDay = day; A.days++; if (A.days % 50 === 0) { snapEnd(); dump(); } }
  A.npcDays += (v.npcs || []).length; wrap(v, day); if (OUT && day > 0 && day % (+process.env.T2107_TERM_EVERY || 100) === 0) { try { terms(v, day); } catch (e) {} }
};
const VS = new Set(); globalThis.__t2107Vil = (v) => VS.add(v);
function snapEnd() { if (!TGT) return; const e = {}; for (const v of VS) { const st = v.storage || {}; for (const r of TGT) e[r] = (e[r] || 0) + (+st[r] || 0); } A.end = e; A.endDay = A.lastDay; }

// 날 100 · 200 · 300 · 400 머리에 목표 항 단면(돌 · 나무 · 도구 · 날가죽 · 가죽 · 삼): subs × 30(T1419 끔) · derivT · buildT · 값 캐시 · 재고 — 읽기만.
const TERM_R = ['stone', 'wood', 'tool', 'hide', 'leather', 'hemp'];
function terms(v, day) {
  if (!E2 || !E1) return; const N = (v.npcs || []).length; const S = E2.SUBSISTENCE_PER_NPC; const T = A.terms || (A.terms = {}); const D = T[day] || (T[day] = {});
  for (const r of TERM_R) { let dT = 0, bT = 0, tg = null; try { dT = E1.derivedInputTarget ? +E1.derivedInputTarget(v, r) || 0 : 0; } catch (e) {} try { bT = E1.buildInputTarget ? +E1.buildInputTarget(v, r) || 0 : 0; } catch (e) {}
    try { tg = +E2._targetV2(v, r, E2._targetCtxV2(v)).target; } catch (e) {}
    const o = D[r] || (D[r] = { subs30: 0, derivT: 0, buildT: 0, target: 0, stock: 0, price: [], subsWin: 0, n: 0 });
    const s30 = (S[r] || 0) * N * 30; o.subs30 += s30; o.derivT += dT; o.buildT += bT; o.target += tg || 0; o.stock += +(v.storage[r] || 0); o.n++;
    if (s30 >= dT && s30 > 0) o.subsWin++; if (v._priceCache && v._priceCache[r] != null) o.price.push(+v._priceCache[r]); }
}
globalThis.__t2107Skip = (r) => SKIP.has(r);
const N1 = 'function tickVillage(v, day) {';
const N2 = "    if (r === 'food') continue; // v1 tickVillage가 처리";
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/sim[\\/]economy-sim\.js$/.test(fn)) { A.hooks.v1 = src.split(N1).length - 1; src = src.replace(N1, N1 + ' if (globalThis.__t2107Day) { globalThis.__t2107Vil(v); globalThis.__t2107Day(v, day); }'); }
  else if (/sim[\\/]economy-sim-v2\.js$/.test(fn)) { A.hooks.v2 = src.split(N2).length - 1; src = src.replace(N2, N2 + '\n    if (globalThis.__t2107Skip && globalThis.__t2107Skip(r)) continue;   // [T2107 훅 팔]'); }
  const r = orig.call(this, src, fn);
  if (/sim[\\/]economy-sim\.js$/.test(fn)) E1 = this.exports;
  if (/sim[\\/]economy-sim-v2\.js$/.test(fn)) E2 = this.exports;
  return r;
};
process.on('exit', () => { snapEnd(); dump(); });
