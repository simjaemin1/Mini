'use strict';
// (@regress 없음 — 러너 밖 · T1539 탐침(T1523 사본 + 마을별 가장자리 거리 · T1451 셈 · 거둠 몫) · 제품 무변)
// === scripts/lib-t1539-yield.js — **농부 · 채집꾼 한 사람 한 해 계측**(T1539) — 서버 판 곁 · 읽기만 ===================================
//
//   쓰는 법(서버 판 곁):
//     T1539_OBS=<폴더> T1539_ARM=<팔> [T1539_CAP=lift] NODE_OPTIONS="--require scripts/lib-t1539-yield.js" \
//       node scripts/server-baseline-check.js --make … --vclock          → <폴더>/yield-<팔>-<시드>.json
//   ⚠env `T1539_OBS` 가 없거나 아이 존(`T577_SEED` · argv[1] = server/zone.js)이 아니면 **아무것도 안 건다**(끔 = 무변).
//   ⚠켜도 세계는 안 바뀐다 — 껍질은 모두 "부른 뒤 읽기만"(인자 · 돌려주는 값 그대로). 예외는 **`T1539_CAP=lift` 단 하나** — 채집 수요 문을 관찰기 안에서만 푼다
//     (`forageDemandLeft` → Infinity · `_t374Done`(채집) → 거짓 · `forageToGranary` 부르는 동안만 `_forageOutLast` 를 크게 — T1511 `T1511_SKIP` 과 같은 꼴). 그 팔은 일부러 다른 세계다.
//
//   재는 것(몸-날 = 그날 살아 있는 그 직업 몸 하나 · 달(`crops.monthOf`)마다 합 — 철은 표가 묶는다):
//     농부 — 몸-날 · 걸음 px · 일 가짓수(수확 · 물대기 · 김매기 · 방제 · 파종 — `npc._lifeAct` 라벨) · 일마다의 시간(`_t1221Cost` 가 돌려준 게임 분) ·
//            수확 낱개(`_t368Hold` 의 `it.u` · 작물별) · 밭 배정 거리(`_lifeNextFarmCell` 가 칸을 준 순간 몸 ↔ 칸) · 곳간행(`_granGo` 참 — 몸 ↔ 곳간 사다리 px · 손에 든 수) ·
//            귀환 때 넣은 양(`_t368Deliver`)
//     채집꾼 — 몸-날 · 걸음 px · 딴 번(`_t1502ForageStep` 안 `_t1502F.n` 증가) · 곳간행 · 귀환 때 넣은 양(`_t347Deliver`) · 수요 문에 막힌 걸음 틱 수
//   하루마다(세계 합): 직업별 사람 수 · 인구 · 곳간 식량등가 ÷ 인구(일치) · 굶는 마을 수 · 마을 `_dbgSwitch`(need · did) 집계 · 채집 수요 D · 그날 들어온 채집량 · 끈 세계 하루 생산
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1539_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1539_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1539_ARM || 'x', SEED = process.env.T577_SEED;
const TIMEF = +process.env.T1539_TIME || 1, YLDF = +process.env.T1539_YIELD || 1;
const LIFT = process.env.T1539_CAP === 'lift';
const OUT = path.join(DIR, `yield-${ARM}-${SEED}.json`);
const Module = require('module');
const SNIP_V = `
;(function(){ var H = global.__T1539; if (!H) return; try {
  var a1 = _lifeDoTask; _lifeDoTask = function(vil, npc, k, day){ var r = a1.apply(this, arguments); try { if (npc && r) H.act(npc, vil, k); } catch (e) { H.err(e); } return r; };
  var a2 = _t1221Cost; _t1221Cost = function(t, vil, k){ var r = a2.apply(this, arguments); if (H.tf !== 1 && typeof r === 'number') r = r * H.tf; try { H.lc = { t: t, c: r }; } catch (e) { H.err(e); } return r; };
  var a3 = _t368Hold; _t368Hold = function(npc, it){ if (H.yf !== 1 && it && typeof it.u === 'number') it = Object.assign({}, it, { u: it.u * H.yf }); var r = a3.call(this, npc, it); try { if (npc && it) H.hold(npc, it); } catch (e) { H.err(e); } return r; };
  var a4 = _t368Deliver; _t368Deliver = function(vil, npc, why){ var u = 0; try { var Hh = npc && npc._t368H; if (Hh) for (var c in Hh) u += Math.min(Hh[c] || 0, (npc.inventory && npc.inventory[c]) || 0); } catch (e) {} var g = a4.apply(this, arguments); try { H.deliver(npc, 'farmer', why || 'day', u, +g || 0); } catch (e) { H.err(e); } return g; };
  var a5 = _t347Deliver; _t347Deliver = function(vil, npc){ var u = 0; try { u = H.handOf(npc, vil); } catch (e) {} var g = a5.apply(this, arguments); try { H.deliver(npc, 'forager', 'x', u, +g || 0); } catch (e) { H.err(e); } return g; };
  var a6 = _lifeNextFarmCell; _lifeNextFarmCell = function(vil, npc, day){ var r = a6.apply(this, arguments); try { if (r) H.assign(npc, r, vil); } catch (e) { H.err(e); } return r; };
  var a7 = _granGo; _granGo = function(vil, npc, forDraw){ var r = a7.apply(this, arguments); try { if (r && !forDraw) { var t = npc._granTask, g = t && (vil._granList || []).find(function(x){ return x.cx === t.cx && x.cy === t.cy; }); var L = g ? _granLadder(g) : null; H.granGo(npc, L ? Math.hypot(npc.x - L.x, npc.y - L.y) : -1, _handOf(npc)); } } catch (e) { H.err(e); } return r; };
  var a8 = _t1502ForageStep; _t1502ForageStep = function(vil, npc, now, day){ var n0 = npc && npc._t1502F ? npc._t1502F.n : 0, left = Infinity; try { left = _lifeEcon().forageDemandLeft(vil.econ); } catch (e) {} var r = a8.apply(this, arguments); try { H.fstep(npc, n0, left); } catch (e) { H.err(e); } return r; };
  if (H.lift) { var a9 = _t374Done; _t374Done = function(vil, job){ if (job === 'forager') { H.liftN++; return false; } return a9.apply(this, arguments); }; }
  H.vint = { t1451: function(){ return { st: JSON.parse(JSON.stringify(_t1451St)), f: { call: T1451_FARM_CALL }, p: JSON.parse(JSON.stringify(_t1243PStat)), c: JSON.parse(JSON.stringify(_t1221Stat)) }; }, state: state, keepOf: _t347KeepOf, handsOf: _t347HandsOf };
} catch (e) { H.err(e); } })();
`;
const SNIP_Z = `
;(function(){ var H = global.__T1539; if (!H) return; try {
  var z1 = npcStep; npcStep = function(npc, dt, now){ var J = npc && npc.simVillageId ? H.J(npc) : null; if (J) { try { H.pre(npc, J); } catch (e) { H.err(e); } }
    var r = z1.apply(this, arguments); if (J) { try { H.post(npc, J, now); } catch (e) { H.err(e); } } return r; };
  H.zint = { players: players };
} catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP_V;
    else if (filename === path.resolve(A1)) arguments[0] = content + '\n' + SNIP_Z;
  }
  return _compile.apply(this, arguments);
};
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const Crops = require(path.join(ROOT, 'server', 'crops'));
const JOBS = ['farmer', 'forager'];
const JSET = new Set(JOBS);
const rec = { vil: {}, vsnap: {}, flags: {}, seed: +SEED, arm: ARM, lift: LIFT, lastDay: 0, err: null, hooked: {}, mon: {}, days: [], cost: {}, dayMs: 0, liftN: 0, prod: { days: 0, sum: {} } };
const H = global.__T1539 = { tf: TIMEF, yf: YLDF, lift: LIFT, liftN: 0, lc: null, vint: null, zint: null, err: (e) => { rec.err = rec.err || ('hook ' + String(e && e.stack || e).slice(0, 400)); } };
H.J = (npc) => { const j = npc.simJob; return JSET.has(j) ? j : null; };
let last = -1, VIL = null;
const bodies = new Map();
function monRow(m, J) {
  const R = rec.mon[m] || (rec.mon[m] = {});
  return R[J] || (R[J] = { bd: 0, wd: 0, hd: 0, walkPx: 0, work: 0, acts: {}, actMin: 0, harvN: 0, harvU: 0, assignN: 0, assignPx: 0, ggN: 0, ggPx: 0, ggHand: 0, delN: 0, delU: 0, delG: 0, tripN: 0, pickN: 0, capStep: 0, step: 0, crop: {}, days: 0 });
}
const monthNow = () => { let m = 0; try { m = Crops.monthOf(last); } catch (e) {} return m || 0; };
function B(npc, J) {
  let b = bodies.get(npc.pid);
  if (!b || b.day !== last) {
    b = { J, day: last, lx: b ? b.lx : npc.x, ly: b ? b.ly : npc.y, walk: 0, acts: {}, actMin: 0, harvN: 0, harvU: 0, assignN: 0, assignPx: 0, ggN: 0, ggPx: 0, ggHand: 0, delN: 0, delU: 0, delG: 0, tripN: 0, pickN: 0, capStep: 0, step: 0, crop: {}, work: 0 };
    bodies.set(npc.pid, b);
  }
  b.J = J; return b;
}
function mv(npc, J) { const b = B(npc, J); const d = Math.hypot(npc.x - b.lx, npc.y - b.ly); if (d > 0 && d < 4000) b.walk += d; b.lx = npc.x; b.ly = npc.y; return b; }
H.pre = (npc, J) => { mv(npc, J); };
H.post = (npc, J, now) => {
  const b = mv(npc, J); b.step++;
  if (typeof now === 'number') { if (H.n0 == null || H.dayOf !== last) { if (H.dayOf !== last) { if (H.dayOf != null && H.n0 != null) rec.dayMs = now - H.n0; H.dayOf = last; H.n0 = now; } } }
  if (b.pend && npc._jobT > now) { const l = b.pend; b.pend = null; const ms = npc._jobT - now; b.actMin += ms; const q = rec.cost[l] || (rec.cost[l] = { n: 0, min: 0 }); q.n++; q.min += ms; }
  else if (b.pend && npc._jobT !== undefined) b.pend = null;
};
function jobOf(npc) { return H.J(npc); }
H.act = (npc, vil, k) => {
  rec.hooked.act = 1; const J = jobOf(npc); if (J !== 'farmer') return; const b = B(npc, J);
  const l = npc._lifeAct || '-'; b.acts[l] = (b.acts[l] || 0) + 1; b.work++;
  b.pend = l;
};
H.hold = (npc, it) => { rec.hooked.hold = 1; const J = jobOf(npc); if (J !== 'farmer') return; const b = B(npc, J); b.harvN++; b.harvU += +it.u || 0; const c = b.crop[it.c] || (b.crop[it.c] = [0, 0]); c[0]++; c[1] += +it.u || 0; };
H.deliver = (npc, J, why, u, g) => { rec.hooked.del = 1; if (!npc || jobOf(npc) !== J) return; const b = B(npc, J); if (u > 1e-9 || g > 1e-9) { b.delN++; b.delU += u; b.delG += g; if (why === 'gran') b.tripN++; } };
H.assign = (npc, k, vil) => {
  const J = jobOf(npc); if (J !== 'farmer') return; const b = B(npc, J); const ci = k.indexOf(',');
  const SZ = 32; const d = Math.hypot(npc.x - (+k.slice(0, ci) * SZ + SZ / 2), npc.y - (+k.slice(ci + 1) * SZ + SZ / 2)); b.assignN++; b.assignPx += d;
  try { const id = vil.dbId, V = rec.vil[id] || (rec.vil[id] = { name: vil.name, ccx: vil.ccx, ccy: vil.ccy, n: 0, px: 0, max: 0, hist: [0, 0, 0, 0, 0, 0, 0, 0], cn: 0, cpx: 0, cmax: 0 });
    V.n++; V.px += d; if (d > V.max) V.max = d; V.hist[Math.min(7, Math.floor(d / SZ / 5))]++;
    const cd = Math.hypot(+k.slice(0, ci) - vil.ccx, +k.slice(ci + 1) - vil.ccy); V.cn++; V.cpx += cd; if (cd > V.cmax) V.cmax = cd; } catch (e) { H.err(e); }
};
H.granGo = (npc, d, hand) => { const J = jobOf(npc); if (!J) return; const b = B(npc, J); b.ggN++; if (d >= 0) b.ggPx += d; b.ggHand += hand || 0; };
H.fstep = (npc, n0, left) => { rec.hooked.fstep = 1; const J = jobOf(npc); if (J !== 'forager') return; const b = B(npc, J); const n1 = npc._t1502F ? npc._t1502F.n : 0; if (n1 > n0) b.pickN += n1 - n0; if (!(left > 0)) b.capStep++; };
H.handOf = (npc, vil) => {
  const V = H.vint; if (!V || !npc || !npc.inventory) return 0;
  const keep = V.keepOf(vil) || []; let u = 0;
  for (const k of keep) for (const h of V.handsOf(k)) u += npc.inventory[h] || 0;
  return u;
};
function feOf(v) { try { return +V1.totalFoodEquivalent(v) || 0; } catch (e) { return 0; } }
function flush() {
  const pl = H.zint && H.zint.players; if (!pl || last < 1) { bodies.clear(); return; }
  const m = monthNow();
  const seen = { farmer: 0, forager: 0 };
  for (const p of pl.values()) {
    if (!p || !p.simVillageId || !(p.hp > 0)) continue;
    const J = H.J(p); if (!J) continue;
    const R = monRow(m, J); R.bd++; seen[J]++;
    const b = bodies.get(p.pid);
    if (!b || b.day !== last) continue;
    R.step += b.step; if (b.work > 0 || b.pickN > 0) R.wd++; if (b.harvN > 0 || b.delN > 0) R.hd++; R.walkPx += b.walk; R.work += b.work; R.actMin += b.actMin;
    for (const l in b.acts) R.acts[l] = (R.acts[l] || 0) + b.acts[l];
    R.harvN += b.harvN; R.harvU += b.harvU; R.assignN += b.assignN; R.assignPx += b.assignPx;
    R.ggN += b.ggN; R.ggPx += b.ggPx; R.ggHand += b.ggHand; R.delN += b.delN; R.delU += b.delU; R.delG += b.delG; R.tripN += b.tripN;
    R.pickN += b.pickN; R.capStep += b.capStep;
    for (const c in b.crop) { const q = R.crop[c] || (R.crop[c] = [0, 0]); q[0] += b.crop[c][0]; q[1] += b.crop[c][1]; }
  }
  for (const J of JOBS) monRow(m, J).days++;
}
function daySnap(day) {
  try {
    if (!VIL) VIL = require(path.join(ROOT, 'server', 'villages'));
    const P = VIL.__labProbe._t569Probe.setup();
    let pop = 0, vills = 0, fe = 0, hungry = 0, low = 0, empty = 0;
    const jobs = { farmer: 0, forager: 0, fisher: 0, hunter: 0, lumberjack: 0 };
    const need = {}, did = {};
    let D = 0, inflow = 0, fshare = 0, nF = 0, cells = 0, tk = 0;
    for (const vil of (P.villages || [])) {
      const e = vil.econ; if (!e) continue; vills++; cells += vil._farmSet ? vil._farmSet.size : 0; tk += vil._dTk || 0;
      const n = (e.npcs || []).length; pop += n; if (n === 0) { empty++; continue; }
      const f = feOf(e); fe += f; if (f / n < 1) low++; if (f / n < 5) hungry++;
      const c = e.counts; if (c) for (const k in jobs) jobs[k] += c[k] || 0;
      const s = e._dbgSwitch; if (s && s.day === day) { need[s.need || '-'] = (need[s.need || '-'] || 0) + 1; if (s.did) did[s.did.replace(/\(.*/, '')] = (did[s.did.replace(/\(.*/, '')] || 0) + 1; }
      if (c && c.forager > 0) { nF++; D += (+e._forageOutLast || 0) * (+e._t347MixShare || 0); inflow += +e._t347InflowToday || 0; }
    }
    if (day % 100 === 0 || day === 400) { try { const vs = []; for (const vil of (P.villages || [])) { if (!vil._farmSet || !vil.econ) continue; const ds = []; for (const k of vil._farmSet) { const ci = k.indexOf(','); ds.push(Math.hypot(+k.slice(0, ci) - vil.ccx, +k.slice(ci + 1) - vil.ccy)); } ds.sort((a, b) => a - b); const q = (p) => ds.length ? +ds[Math.min(ds.length - 1, Math.floor(p * ds.length))].toFixed(1) : 0; vs.push({ id: vil.dbId, name: vil.name, pop: (vil.econ.npcs || []).length, farmers: (vil.econ.counts && vil.econ.counts.farmer) || 0, cells: ds.length, d50: q(0.5), d90: q(0.9), dmax: ds.length ? +ds[ds.length - 1].toFixed(1) : 0 }); } rec.vsnap[day] = vs; } catch (e) { rec.err = rec.err || ('vsnap ' + String(e && e.stack || e).slice(0, 200)); } }
    rec.days.push({ d: day, cells, tk, pop, vills, empty, fe: +fe.toFixed(1), fd: pop ? +(fe / pop).toFixed(2) : null, low, hungry, jobs, need, did, nF, D: +D.toFixed(2), inflow: +inflow.toFixed(2) });
  } catch (e) { rec.err = rec.err || ('snap ' + String(e && e.stack || e).slice(0, 300)); }
}
function save() { rec.liftN = H.liftN; try { if (H.vint && H.vint.t1451) rec.flags = H.vint.t1451(); rec.flags.env = { T1421_FARM_PRICE: process.env.T1421_FARM_PRICE || '', T1421_FARM_DIV: process.env.T1421_FARM_DIV || '', T1451_FARM_CALL: process.env.T1451_FARM_CALL || '', T1243_FARM_ON: process.env.T1243_FARM_ON || '' }; rec.tf = H.tf; rec.yf = H.yf; } catch (e) {} try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
// 끈 세계 하루 생산 — econ 틱이 채운 `dailyProductionBuf`(직업별 식량 칸)
let prodDay = -1;
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== last) {
    if (last > 0) { flush(); daySnap(last); if (last % 100 === 0) save(); }
    last = day; rec.lastDay = day;
  }
  const r = _t.apply(this, arguments);
  try {
    const dp = v && v.dailyProductionBuf;
    if (dp) { if (prodDay !== day) { prodDay = day; rec.prod.days++; } const S = rec.prod.sum; for (const k in dp) { const q = dp[k]; if (q) S[k] = (S[k] || 0) + q; } }
  } catch (e) { H.err(e); }
  return r;
};
// ★수요 문 풀기(`T1539_CAP=lift` 만) — 관찰기 안에서만
if (LIFT) {
  const f0 = V1.forageDemandLeft; V1.forageDemandLeft = function () { return Infinity; };
  const f1 = V1.forageToGranary;
  V1.forageToGranary = function (v, item, units) {
    if (!v) return f1.apply(this, arguments);
    const o = v._forageOutLast; v._forageOutLast = 1e9;
    try { return f1.apply(this, arguments); } finally { v._forageOutLast = o; }
  };
}
process.on('exit', () => { try { if (last > 0) { flush(); daySnap(last); } } catch (e) { H.err(e); } save(); });
