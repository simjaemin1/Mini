'use strict';
// @harness-only  T1962 원석 고르기 줄(읽기만 · 값 무변 · NODE_OPTIONS 맨 앞): villages.js 몸 광부 한 타 묶음마다
//   [econ 날 · 마을 · pid · 셀 cx · cy · 그때 vil._t724Hit · 타수 n · 고른 광물 · now] 를, 그리고 첫 타 시계를 새로 세운 순간(`_t724T` 0 → now)을
//   T1962_OUT jsonl 에 적는다(메모리 안 글자 덧붙임 · 줄 수 그대로).
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1962_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const ap = (a) => { try { fs.appendFileSync(OUT, JSON.stringify(a) + '\n'); } catch (e) {} };   // 한 줄씩 바로(가상 시계 존은 SIGKILL 로 끝난다 — 버퍼를 안 둔다)
globalThis.__t1962 = {
  pick(vil, npc, s, day, n, t, now, x) { ap(['P', day, vil.name, npc.pid, s.cx, s.cy, vil._t724Hit | 0, n, t, now, x]); },
  dv(vil, npc, kg, why, now) { ap(['D', vil.econ && vil.econ.day, vil.name, npc.pid, why, kg, Object.entries(npc.oreLedger || {}), now]); },
  on(now, cx, cy, st) { ap(['S', now, cx, cy, st]); },
  t0(vil, npc, day, now) { ap(['T0', day, vil.name, npc.pid, now]); },
};
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/server\/villages\.js$/.test(fn)) {
    const a = 'const _oreType = E.T1188_ORE_SPLIT ? dep.oreMineralAt?.(s.x,s.y,_t340Rng(_seedOf(_shOfNpc(npc),s.cx,s.cy,day,vil._t724Hit||0))) : null;';
    const b = 'if (!npc._t724T) { npc._t724T = now; return true; }';
    const c = '  if(E.T1188_ORE_SPLIT){let left=kg;';
    if (src.split(a).length !== 2 || src.split(b).length !== 2 || src.split(c).length !== 2) throw new Error('T1962 훅 자리');
    src = src.replace(c, '  globalThis.__t1962.dv(vil, npc, kg, why, now);' + c.slice(1));
    src = src.replace(a, a + ' globalThis.__t1962.pick(vil, npc, s, day, n, _oreType, now, [st, need, ck, hand]);');
    src = src.replace(b, 'if (!npc._t724T) { globalThis.__t1962.t0(vil, npc, day, now); npc._t724T = now; return true; }');
    process.stderr.write('[t1962] 원석 훅 걸림\n');
  }
  if (/server\/zone\.js$/.test(fn)) {
    const z = 'oreStockAt: (cx, cy) => { const now = _npcOreNow(); const r = _oreRec(cx + \'_\' + cy, now); return r.s; },';
    if (src.split(z).length !== 2) throw new Error('T1962 존 훅 자리');
    src = src.replace(z, 'oreStockAt: (cx, cy) => { const now = _npcOreNow(); const r = _oreRec(cx + \'_\' + cy, now); globalThis.__t1962.on(now, cx, cy, r.s); return r.s; },');
    process.stderr.write('[t1962] 광맥 훅 걸림\n');
  }
  return orig.call(this, src, fn);
};
