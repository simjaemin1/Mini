// T2170 — 나무 장부 · 나무꾼 직업 장부 관찰기(읽기만 · 값 무변). NODE_OPTIONS 맨 앞 --require. env T2170_OUT=<파일 머리>
//   글자 덧(economy-sim.js · 메모리 안): ① switchNPCJob 머리 = 나무꾼에서 나가거나 들어오는 전환마다 [날 · 마을 · 앞 일 · 뒤 일 · 부른 함수 셋 · 나무 값 · 곳간 나무]
//   ② `_t1226FlexBody` 몰림 전환 앞 = 그날 값 표(T.val · 평활) 나무꾼 · 간 일 · 모자란 일(need) · 순익
//   ③ `autoSwitchJob` 전환 두 자리 앞 = need · bestCost(옮긴 사람의 지금 일 값) · need 값(표 OUT1 × w)
//   ④ `_cons` 나무 = 부른 줄 번호별 하루 쓴 나무
//   ⑤ 존 아이 econ 날마다 마을마다 [사람 · 직업 수(나무꾼 · 농부 · 어부 · 사냥 · 채집 · 그 밖) · 나무 곳간 · 든 나무(dailyProductionBuf) · land.wood · 나무 값 · 땔감 덮음]
'use strict';
const OUT = process.env.T2170_OUT; if (!OUT) return;
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs'), path = require('path');
const G = globalThis; const inj = {};
const r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
const SW = [], CONS = {}; let FX = null, AU = null;
const lnOf = (st) => { const m = st.split('\n')[3] || ''; const k = m.match(/economy-sim\.js:(\d+)/); const f = (m.match(/at ([^ ]+)/) || [])[1] || '?'; return f + ':' + (k ? k[1] : '?'); };
G.__t70 = {
  sw(npc, job, day, v) { const a = npc.currentJob; if (a !== 'lumberjack' && job !== 'lumberjack') return;
    const st = (new Error().stack || '').split('\n').slice(2, 5).map((s) => (s.match(/at ([^ ]+)/) || [])[1] || '?').join('<');
    const pc = v._priceCache || {}; const row = [day, v.name, a, job, st, r3(pc.wood), r3(v.storage && v.storage.wood), r3(npc.skill && npc.skill[a])];
    if (FX && FX.v === v) row.push({ fx: FX.o }); if (AU && AU.v === v) row.push({ au: AU.o });
    FX = null; AU = null; SW.push(row); },
  flex(v, c, to, net, T, need) { const val = (T && T.val) || {}; FX = { v, o: [c, to, need, r3(net), r3(val.lumberjack), r3(val[to]), r3(val[c])] }; },
  auto(v, need, bestCost, w) { let nv = null; try { const OUT1 = { farmer: 1.5 * (v.land.fertility || 0), fisher: 1.2 * (v.land.water || 0), hunter: 0.7 * (v.land.game || 0), lumberjack: 0.9 * (v.land.wood || 0), forager: 0.8 }; const RES = { farmer: 'food', fisher: 'fish', hunter: 'meat', lumberjack: 'wood', forager: 'food' }; nv = (OUT1[need] != null) ? OUT1[need] * w(RES[need]) : null; } catch (e) {}
    AU = { v, o: [need, r3(bestCost), nv == null ? null : r3(nv), r3(w('wood'))] }; },
  cons(v, amt) { const k = lnOf(new Error().stack || ''); const d = G.__t70d | 0; const o = CONS[v.name] || (CONS[v.name] = {}); const x = o[d] || (o[d] = {}); x[k] = r3((x[k] || 0) + amt); },
};
const P = [
  ['sw', 'function switchNPCJob(npc, newJob, day, v) {', 'function switchNPCJob(npc, newJob, day, v) { if (globalThis.__t70) globalThis.__t70.sw(npc, newJob, day, v);'],
  ['flex', '  switchNPCJob(pick, pickJob, day, v);\n  _t1226Stat.switches++;', '  if (globalThis.__t70) globalThis.__t70.flex(v, c, pickJob, pickNet, T, need);\n  switchNPCJob(pick, pickJob, day, v);\n  _t1226Stat.switches++;'],
  ['auto', 'switchNPCJob(v.npcs[bestIdx], need, day, v);', 'if (globalThis.__t70) globalThis.__t70.auto(v, need, bestCost, w); switchNPCJob(v.npcs[bestIdx], need, day, v);', 2],
  ['cons', 'function _cons(v, r, amt) { if (!(amt > 0)) return;', 'function _cons(v, r, amt) { if (!(amt > 0)) return; if (r === \'wood\' && globalThis.__t70) globalThis.__t70.cons(v, amt);'],
];
Module.prototype._compile = function (content, filename) {
  if (/sim[\/\\]economy-sim\.js$/.test(filename)) for (const [k, a, b, n] of P) { const c = content.split(a).length - 1; inj[k] = c; if (c === (n || 1)) content = content.split(a).join(b); }
  return _c.call(this, content, filename);
};
if (!require('worker_threads').isMainThread) return;
const ROOT = path.join(__dirname, '..', '..');
let V = null, last = -1; const D = {};
const JOBS = ['lumberjack', 'farmer', 'fisher', 'hunter', 'forager'];
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; const c = v.counts || {}, N = v.npcs ? v.npcs.length : 0; let oth = N; const jc = JOBS.map((j) => { oth -= c[j] || 0; return c[j] || 0; });
      row[vil.name] = [N, ...jc, oth, r3(v.storage && v.storage.wood), r3(v.dailyProductionBuf && v.dailyProductionBuf.wood), r3(v.land && v.land.wood), r3(v._priceCache && v._priceCache.wood), r3(v._fuelCov == null ? 1 : v._fuelCov), r3(v._consDay && v._consDay.wood)]; }
    D[ed] = row; G.__t70d = ed;
    if (ed % 25 === 0) dump();
  } catch (e) { D.err = String(e && e.stack); }
}
const COLS = ['N', 'lumberjack', 'farmer', 'fisher', 'hunter', 'forager', 'other', 'wood', 'woodIn', 'landWood', 'pWood', 'fuelCov', 'consWood'];
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: COLS, inj, days: D, sw: SW, cons: CONS })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
