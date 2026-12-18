// T2232 econ 저울 값 관찰기(읽기만 · 값 무변) — NODE_OPTIONS 맨 앞 `--require`.
// sim/economy-sim.js 를 메모리 안 글자로 둘 덧댄다: ① autoSwitchJob 을 감싸 부름마다 앞뒤 직업 수 · need · did ② pickDeficitJob_rational 끝 값 후보 표(_cands).
// 마을-날마다 한 줄: [vid, N, 침상 상한, 곳간 나무, 먹을 것 날치, 나무꾼, 농부, 부름 수, need 갈래 {직업: 번}, did 갈래 {글: 번}, 바꾼 것 {from>to: 번},
//   값 후보 마지막 {농부, 나무꾼, 그 밖 최고 · 이름, 그 밖 최저}, 값 줄까지 간 부름 수, 나무꾼 자리 있음, 오늘 나무 생산, 집 안전망 조건]
// 출력: T2232_OUT.<pid>.jsonl (날 바뀔 때 앞날 줄을 붙여 씀)
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2232_OUT; if (!OUT) return;
const FILE = OUT + '.' + process.pid + '.jsonl';
const A = '_cands.sort((a, b) => b[1] - a[1]);\n  if (_cands.length > 0) return _cands[0][0];\n  return null;\n}';
const B = '_cands.sort((a, b) => b[1] - a[1]);\n  if (globalThis.__t2232) globalThis.__t2232.cands(v, _cands, period, hasSlot(v, \'lumberjack\', cap, counts));\n  if (_cands.length > 0) return _cands[0][0];\n  return null;\n}';
const C = 'function autoSwitchJob(v, day, world) {';
const D = 'function autoSwitchJob(v, day, world) { const __g = globalThis.__t2232; if (!__g) return _t2232ASJ(v, day, world); const __c = Object.assign({}, jobCounts(v)); __g.pre(v); const __r = _t2232ASJ(v, day, world); __g.post(v, day, __c, jobCounts(v), totalFoodEquivalent(v), t1373Hcap(v)); return __r; }\nfunction _t2232ASJ(v, day, world) {';
const E1 = 'function t1226Flex(v, day, world, interval, multi) {';
const F1 = 'function t1226Flex(v, day, world, interval, multi) { const __g = globalThis.__t2232; if (!__g) return _t2232Flex(v, day, world, interval, multi); const __s0 = Object.assign({}, _t1226Stat); const __r = _t2232Flex(v, day, world, interval, multi); __g.flex(v, day, __s0, _t1226Stat, world, jobCounts(v), totalFoodEquivalent(v), t1373Hcap(v)); return __r; }\nfunction _t2232Flex(v, day, world, interval, multi) {';
const E2 = 'function switchNPCJob(npc, newJob, day, v) {';
const F2 = 'function switchNPCJob(npc, newJob, day, v) { if (globalThis.__t2232 && v) globalThis.__t2232.sw(v, npc.currentJob, newJob); return _t2232Sw(npc, newJob, day, v); }\nfunction _t2232Sw(npc, newJob, day, v) {';
const E3 = 'const npc = createNPC({ job: newJob, inheritSkill: apprenticeInherit(v, newJob) });';
const F3 = 'if (globalThis.__t2232) globalThis.__t2232.birth(v, newJob); ' + E3;
let hit = 0;
const oc = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/sim[\/\\]economy-sim\.js$/.test(fn)) {
    const n = [A, C, E1, E2, E3].map((x) => src.split(x).length - 1), nA = n[0], nC = n[1];
    if (n.every((x) => x === 1)) { src = src.replace(A, B).replace(C, D).replace(E1, F1).replace(E2, F2).replace(E3, F3); hit++; try { fs.appendFileSync(FILE, JSON.stringify({ hook: 'ok', fn }) + '\n'); } catch (e) {} }
    else try { fs.appendFileSync(FILE, JSON.stringify({ hook: 'MISS', n }) + '\n'); } catch (e) {}
  }
  return oc.call(this, src, fn);
};
const R = new Map(); let curDay = null, inCall = null;
const key = (v) => (v.id != null ? v.id : v.name);
function row(v) { const k = key(v); let r = R.get(k); if (!r) { r = { v: k, name: v.name, calls: 0, need: {}, did: {}, sw: {}, cv: null, rat: 0, ljSlot: null, born: {}, flex: 0, fx: {}, vs: null, mvAgo: null }; R.set(k, r); } return r; }
function flush(day) {
  if (!R.size) return; const lines = [];
  for (const r of R.values()) lines.push(JSON.stringify(Object.assign({ day }, r)));
  try { fs.appendFileSync(FILE, lines.join('\n') + '\n'); } catch (e) {}
  R.clear();
}
globalThis.__t2232 = {
  pre(v) { inCall = row(v); inCall._rat = false; },
  cands(v, c, period, ljSlot) {
    const r = row(v); r.rat++; r.ljSlot = !!ljSlot; const val = {}; for (const x of c) val[x[0]] = x[1] / (period || 1);
    let hiN = null, hi = -Infinity, lo = Infinity; for (const j in val) { if (j === 'farmer' || j === 'lumberjack') continue; if (val[j] > hi) { hi = val[j]; hiN = j; } if (val[j] < lo) lo = val[j]; }
    r.cv = [val.farmer == null ? null : +val.farmer.toPrecision(4), val.lumberjack == null ? null : +val.lumberjack.toPrecision(4), isFinite(hi) ? +hi.toPrecision(4) : null, hiN, isFinite(lo) ? +lo.toPrecision(4) : null];
  },
  sw(v, a, b) { const r = row(v); const s = a + '>' + b; r.sw[s] = (r.sw[s] || 0) + 1; },
  birth(v, j) { const r = row(v); r.born[j] = (r.born[j] || 0) + 1; },
  flex(v, day, s0, s1, world, c1, fe, hcap) {
    if (curDay !== day) { if (curDay != null) flush(curDay); curDay = day; }
    const r = row(v); r.flex++; const d = (k) => (s1[k] || 0) - (s0[k] || 0);
    for (const k of ['looks', 'switches', 'heldGain', 'chief', 'waitFirst', 'draft']) if (d(k)) r.fx[k] = (r.fx[k] || 0) + d(k);
    const S = v._t1226 || {}; r.need1226 = S.need || null; r.mvAgo = S.mv != null ? day - S.mv : null; r.P = (world && world.autoSwitchInterval) || 7;
    if (S.vs) { const o = {}; for (const j in S.vs) o[j] = +(+S.vs[j]).toPrecision(4); r.vs = o; }
    this.state(v, r, c1, fe, hcap);
  },
  state(v, r, c1, fe, hcap) {
    const N = (v.npcs && v.npcs.length) || 0, st = v.storage || {};
    r.N = N; r.hcap = isFinite(hcap) ? Math.round(hcap) : null; r.housing = v.housing != null ? Math.round(v.housing) : null; r.beds = v._mapBeds != null ? v._mapBeds : null;
    r.wood = +(st.wood || 0).toFixed(1); r.feD = N ? +(fe / N).toFixed(1) : null; r.lj = c1.lumberjack || 0; r.fa = c1.farmer || 0;
    r.woodProd = +((v.dailyProductionBuf && v.dailyProductionBuf.wood) || 0).toFixed(2);
    r.fuelNeed = +((v._t1283Fuel || 0) + (v._t1283House || 0)).toFixed(2); r.woodEMA = +(((v._consEMA && v._consEMA.wood) || 0)).toFixed(2);
    r.houseNet = (v.housing !== undefined && N >= hcap * 0.95 && (st.wood || 0) < N * 2) ? 1 : 0;
  },
  post(v, day, c0, c1, fe, hcap) {
    if (curDay !== day) { if (curDay != null) flush(curDay); curDay = day; }
    const r = row(v); r.calls++; this.state(v, r, c1, fe, hcap);
    const d = v._dbgSwitch || {}; const nd = d.need || 'null'; r.need[nd] = (r.need[nd] || 0) + 1;
    let dd = d.did == null ? 'none' : String(d.did); dd = dd.replace(/\(.*$/, ''); r.did[dd] = (r.did[dd] || 0) + 1;
  },
};
process.on('exit', () => { if (curDay != null) flush(curDay); });
