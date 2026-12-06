'use strict';
// (@regress 없음 — 러너 밖 · T1655 탐침 · 읽기만 · 제품 무변) === scripts/lib-t1655-obs.js =====================================
//   T1606 의 「밭 칸 수 × 칸당 수확 × 수확당 낱개 × 도착률」 곱이 표본을 섞었는지(칸 수 = 마을 `_farmSet` ÷ econ 농부 · 수확 = 몸 ~26 의 hold) 가린다.
//   **같은 표본(= 몸 농부 전부)** 에서 칸 · 수확 · 낱개 · 도착 · 시간을 다 센다. `T1655_OBS=<폴더>` 일 때만 선다(읽기만).
//   `lib-t1606-obs.js`(→ t1547 → t1539)를 그대로 불러 곁에 둔다 ⇒ T1606 숫자도 같은 판에서 다시 나온다.
//   훅(villages.js): `_lifeDoTask0`(칸 전후 차) · `_t368Hold` · `_farmGranary`(몸 없는 수확) · `_t368Deliver` · `_t1212Note`(일 분) · `_t1560Clear`(개간 고름 때 문 값)
//   훅(zone.js): `npcStep` 전후 — 몸 하루 · 라벨 분 · 걸음. 출력 `T1655_OBS/t1655-<팔>-<시드>.json`
//   분(分) 단위 = 게임 분. 해 = 달력 365일 마디(첫 관찰일부터). 농부 몸 = `npc.simJob==='farmer'` ∧ 몸(npc != null) 전부.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1655_OBS && process.env.T1539_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1655_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1539_ARM || 'x', SEED = process.env.T577_SEED;
const OUT = path.join(DIR, `t1655-${ARM}-${SEED}.json`);
try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
const Module = require('module');
const SNIP_V = `
;(function(){ var H = global.__T1655; if (!H) return; try {
  var o0 = _lifeDoTask0; _lifeDoTask0 = function(vil, npc, k, day){ var P = null; try { P = H.pre(vil, npc, k, day); } catch (e) { H.err(e); } var r; try { r = o0.apply(this, arguments); } finally { H.cap = null; } try { H.post(vil, npc, k, day, P, r); } catch (e) { H.err(e); } return r; };
  var h0 = _t368Hold; _t368Hold = function(npc, it){ try { if (H.cap && it) H.cap.hold = { c: it.c, u: +it.u || 0 }; } catch (e) {} return h0.apply(this, arguments); };
  var f0 = _farmGranary; _farmGranary = function(vil, npc, it, ev){ try { if (H.cap && !npc && it) H.cap.gran = { c: it.c, u: +it.u || 0 }; } catch (e) {} return f0.apply(this, arguments); };
  var d0 = _t368Deliver; _t368Deliver = function(vil, npc, why){ var u = 0, hs = null; try { var Hh = npc && npc._t368H; if (Hh) { hs = {}; for (var c in Hh) { var m = Math.min(Hh[c] || 0, (npc.inventory && npc.inventory[c]) || 0); u += m; hs[c] = m; } } } catch (e) {} var g = d0.apply(this, arguments); try { H.deliver(vil, npc, u, +g || 0, hs); } catch (e) { H.err(e); } return g; };
  var sk0 = null; H.sk = function(){ return (typeof _t1243PStat !== 'undefined' && _t1243PStat.seedKg) || 0; };
  H.pen = new WeakMap(); H.dry = function(vil, k){ try { return vil._drySet.has(k) ? 1 : 0; } catch (e) { return -1; } };
  var t0 = cropDayTick; cropDayTick = function(e, nong, day, ck){ try { if (e && !_cropRipe(e, day)) { _cropSky(e, day); if (!_cropDormant(e, day)) { var wd = e.wd || 0, gf = _cropGrowFrac(e, day); var wl = (!e.ps && wd < L_WEEDS.length && gf >= L_WEEDS[wd] + 0.06) ? 1 : 0, pl = e.ps ? 1 : 0, wt = (nong && day - (e.w || e.p) >= L_WATERGAP + 8) ? 1 : 0; var o = H.pen.get(e); if (!o) { o = [0, 0, 0, 0]; H.pen.set(e, o); } o[0]++; if (wl) o[1]++; if (pl) o[2]++; if (wt) o[3]++; } } } catch (er) { H.err(er); } return t0.apply(this, arguments); };
  var n0 = _t1212Note; _t1212Note = function(npc, w){ try { H.note(npc, w); } catch (e) { H.err(e); } return n0.apply(this, arguments); };
  var c0 = _t1560Clear; _t1560Clear = function(){ var r = c0.apply(this, arguments); try { H.clearDec(r); } catch (e) { H.err(e); } return r; };
  var _vm = null; H.vil = function(id){ if (!_vm || _vm.n !== state.villages.length) { _vm = { n: state.villages.length, m: new Map() }; for (var i = 0; i < state.villages.length; i++) _vm.m.set(state.villages[i].dbId, state.villages[i]); } return _vm.m.get(id); };
  H.inField = function(npc, x, y){ var v = H.vil(npc.simVillageId); return !!(v && v._farmSet && v._farmSet.has(Math.floor(x / SZ) + ',' + Math.floor(y / SZ))); };
  H.capInfo = function(){ return { tpd: _lifeTasksPerFarmerDay(), taskSec: LIFE_TASK_SEC, per: _t1221On() ? _t1221DayS() : _lifeTasksPerFarmerDay(), L: _t1221On() ? 1 : 0, dayMs: state.dayMs, dayR: (state.deps && state.deps.dayPhaseRatio) || 0.7, farmWR: SCH_FARMW_R }; };
  H.capVal = function(){ return NPC_CAP_PER_VILLAGE; }; H.allVil = function(){ return state.villages; };
  H.vint = { dayMs: function(){ return state.dayMs; }, fert: function(v){ try { return _t1221On() ? _t1221Fert(v) : undefined; } catch (e) { return undefined; } }, ripe: _cropRipe };
} catch (e) { H.err(e); } })();
`;
const SNIP_Z = `
;(function(){ var H = global.__T1655; if (!H) return; try {
  var z1 = npcStep; npcStep = function(npc, dt, now){ var J = npc && npc.simVillageId && npc.simJob === 'farmer' && (!H.light || H.sday()); var fl = null;
    if (J) { try { H.zpre(npc, now, _xyX(npc), _xyY(npc)); } catch (e) { H.err(e); } }
    if (npc && npc.behavior === 'harvest' && npc.harvestTarget) { try { var fb = buildings.get(npc.harvestTarget); if (fb && fb.type === 'farmland' && fb.data && fb.data.crop) fl = { b: fb, d: fb.data, crop: fb.data.crop, pd: fb.data.plantedDay }; } catch (e) { H.err(e); } }
    var r = z1.apply(this, arguments);
    if (J) { try { var mv1 = (typeof _t1499Mv !== 'undefined' && _t1499Mv.get(npc)) || 0; H.zstep(npc, now, mv1, _desSpeed(_xyX(npc), _xyY(npc)), _xyX(npc), _xyY(npc)); } catch (e) { H.err(e); } }
    if (fl) { try { if (fl.b.data !== fl.d) H.zhv(npc, fl.b, fl.crop, fl.pd, zoneGameDay()); } catch (e) { H.err(e); } }
    return r; };
  H.zcensus = function(){ var o = { npcFarm: 0, ownerNpc: 0, ownerOther: 0, cropped: 0, owners: {} }; try { for (var b of buildings.values()) { if (b.type !== 'farmland') continue; var ow = String(b.ownerId || ''); if (ow.indexOf('npc_farm_') === 0) o.npcFarm++; else if (/^npc/.test(ow) || (players.get(ow) && players.get(ow).simVillageId != null)) { o.ownerNpc++; o.owners[ow] = (o.owners[ow] || 0) + 1; } else o.ownerOther++; if (b.data && b.data.crop) o.cropped++; } } catch (e) { H.err(e); } o.nOwners = Object.keys(o.owners).length; delete o.owners; return o; };
  H.players = players;
} catch (e) { H.err(e); } })();
`;

const SNIP_E = `
;(function(){ var G = global; try {
  G.__T1655E = { fper: function(v, r){ return storageFoodPer(v, r); }, fe: storageFoodEquivalent };
  var sj = switchNPCJob; switchNPCJob = function(npc, nj, day, v){ var o = npc && npc.currentJob; var r = sj.apply(this, arguments); try { var h = G.__T1655; if (h && h.sw) h.sw(v, o, nj, day, npc); } catch (e) {} return r; };
  var cn = createNPC; createNPC = function(){ var r = cn.apply(this, arguments); try { var h = G.__T1655; if (h && h.born) h.born(); } catch (e) {} return r; };
} catch (e) { global.__T1655E_err = String(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP_V;
    else if (filename === path.join(ROOT, 'sim', 'economy-sim.js')) arguments[0] = content + '\n' + SNIP_E;
    else if (filename === path.resolve(A1)) arguments[0] = content + '\n' + SNIP_Z;
  }
  return _compile.apply(this, arguments);
};
require('./lib-t1606-obs.js');   // (T1655 · 훅을 먼저 걸고 불러야 economy-sim 에 SNIP_E 가 붙는다)
const Crops = require(path.join(ROOT, 'server', 'crops'));
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const YL = 365;
const rec = {
  seed: +SEED, arm: ARM, err: null, day0: null, lastDay: 0, yearLen: YL, FIELD_CELL_M2: Crops.FIELD_CELL_M2, hooked: {},
  bodies: {},        // pid -> { vil, y: { yr: {alive, cw:[], ch:[], harvN, units, kg, food, delRaw, delGot, delFood, hcw, min:{}, lab:{}, ... } } }
  ev: [],            // 수확 한 번(몸): [pid, vilId, cell, crop, day, yr, units, kg, cellKg, cleared, plantedP, preP, seedLeft]
  cells: {},         // `${vil}:${k}` -> { b: 몸 수확, h: 헤드리스 수확, pl: {yr:n}, hv: {yr:n}, rp: {yr:n}, seq: [[day,crop,byBody]], rpTot, lastB, lastAll }
  vsnap: {},         // day -> [{v, farmSet, econF, bodyF, cellsB365, cellsAll365, ripeWait, food, fe}]
  stor: {},          // day -> 저장 칸별 합(곳간 필드 — 상위)
  clearDec: {},      // 달 -> {n, g0, gMid, gSum, cleared}
  clearEv: [],       // 몸 개간: [pid, vil, cx, cy, day, minutes]
  labels: {}, noteLab: {}, // 라벨 → 건수 / 분 (맵핑 근거)
  tot: { harvB: 0, harvH: 0, sowB: 0, sowH: 0, headlessUnits: 0, seedLeft: 0 },
  dayMsSeen: 0, walkSpeed: null,
};
const H = global.__T1655 = { cap: null, players: null, vint: null, err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); } };
let cur = -1;
// ★[T1667 가벼운 판] T1655_LIGHT=1: 농부 몸 걸음 · 곳간 장부 라벨(호출 스택)은 열흘에 하루(날 % 10 === 0)만 · 날마다 마을 합계 줄을 jsonl 에 덧붙인다(판이 죽어도 남게).
H.light = process.env.T1655_LIGHT === '1'; H.sday = () => cur > 0 && cur % 10 === 0;
const yrOf = (d) => Math.floor(((d == null ? cur : d) - (rec.day0 == null ? cur : rec.day0)) / YL);
const MO = () => { let m = 0; try { m = Crops.monthOf(cur) || 0; } catch (e) {} return m; };
function body(npc) {
  const b = rec.bodies[npc.pid] || (rec.bodies[npc.pid] = { vil: npc.simVillageId, y: {} });
  const yr = yrOf();
  return b.y[yr] || (b.y[yr] = { alive: 0, cw: new Set(), ch: new Set(), harvN: 0, units: 0, kg: 0, food: 0, delRaw: 0, delGot: 0, delFood: 0, delN: 0,
    sow: 0, weed: 0, pest: 0, water: 0, clearN: 0, min: {}, lab: {}, walkPx: 0, steps: 0 });
}
function cellRec(vil, k) {
  const id = vil.dbId + ':' + k;
  return rec.cells[id] || (rec.cells[id] = { b: 0, h: 0, pl: {}, hv: {}, rp: {}, seq: [], rpTot: 0, lastB: -1, lastAll: -1, lastP: null, perr: 0 });
}
const inc = (o, k, n) => { o[k] = (o[k] || 0) + (n == null ? 1 : n); };
const isFarmer = (npc) => !!npc && npc.simJob === 'farmer';
// ── 칸 전후 차 ──────────────────────────────────────────────────────────
H.pre = (vil, npc, k, day) => {
  const e = vil._crop.get(k), cap = { hold: null, gran: null };
  H.cap = cap;
  const pn = e && H.pen ? H.pen.get(e) : null;
  return { e: e ? { c: e.c, p: e.p, w: e.w, wd: e.wd, ps: e.ps, q: e.q } : null, cap, dry: H.dry ? H.dry(vil, k) : -1, sk0: H.sk ? H.sk() : 0, pen: pn ? pn.slice() : [0, 0, 0, 0] };
};
H.post = (vil, npc, k, day, P, r) => {
  rec.hooked.post = 1;
  if (!r || !P) return;
  const e1 = vil._crop.get(k), e0 = P.e, cap = P.cap;
  let act = 'other';
  if (!e0 && e1) act = 'sow';
  else if (e0 && (cap.hold || cap.gran || !e1 || (e1 && e1.p !== e0.p))) act = 'harvest';
  else if (e0 && e1) { if (e0.ps && !e1.ps) act = 'pest'; else if (e1.w !== e0.w) act = 'water'; else if (e1.wd > e0.wd) act = 'weed'; }
  const b = isFarmer(npc) ? body(npc) : null;
  const C = rec.cells, cr = cellRec(vil, k), yr = yrOf();
  cr.lastAll = cur; if (b) cr.lastB = cur;
  if (b) b.cw.add(vil.dbId + ':' + k);
  if (act === 'sow') {
    inc(cr.pl, yr); if (b) { rec.tot.sowB++; b.sow++; } else rec.tot.sowH++;
    try { H.cwAdd(vil.dbId, cur, 0, 1); } catch (er) {}
    cr.seq.length < 60 && cr.seq.push([cur, e1.c, b ? 1 : 0, 's']);   // [T1655] 심을 때 lastP 를 덮지 않는다(rp 0 고정 버그)
  } else if (act === 'harvest') {
    const it = cap.hold || cap.gran;
    const units = it ? it.u : 0, crop = e0.c;
    const kgU = +Crops.kgOf(crop) || 0;
    let cellKg = null; try { cellKg = Crops.cellKgAt(crop, H.vint ? H.vint.fert(vil) : undefined); } catch (er) {}
    const cleared = e1 ? 0 : 1;   // 1 = 칸이 비었다(한해살이 · 통째 거둠) · 0 = 다년생 — 칸이 남고 `p` 가 다시 선다(부분 거둠 · 다음 익음을 기다림)
    try { const W0 = vil.econ && vil.econ._world, T0 = W0 && W0.cropFoodEq; H.cwAdd(vil.dbId, cur, 1, 1); if (b) H.cwAdd(vil.dbId, cur, 2, 1); H.cwAdd(vil.dbId, cur, 3, (T0 && typeof T0[crop] === 'number') ? T0[crop] * units : 0); H.cwAdd(vil.dbId, cur, 4, units * kgU); } catch (er) {}
    inc(cr.hv, yr); if (cr.lastHP !== e0.p) { cr.rpTot++; inc(cr.rp, yr); cr.lastHP = e0.p; }   // [T1655] rp = 거둔 서로 다른 심음 수(칸 · 해)
    if (b) { cr.b++; rec.tot.harvB++; } else { cr.h++; rec.tot.harvH++; rec.tot.headlessUnits += units; const hq = rec.hq || (rec.hq = { n: 0, q: 0, q25: 0 }); hq.n++; hq.q += (e0.q == null ? 1 : e0.q); if (e0.q != null && e0.q <= 0.2501) hq.q25++; }
    cr.seq.length < 60 && cr.seq.push([cur, crop, b ? 1 : 0, 'h']);
    if (b) {
      const W = vil.econ && vil.econ._world, T = W && W.cropFoodEq, fe = (T && typeof T[crop] === 'number') ? T[crop] * units : 0;
      b.ch.add(vil.dbId + ':' + k); b.harvN++; b.units += units; b.kg += units * kgU; b.food += fe;
      rec.ev.push([npc.pid, vil.dbId, k, crop, cur, yr, units, +(units * kgU).toFixed(3), cellKg == null ? null : +cellKg.toFixed(3), cleared, e0.p, e0.p, 0, e0.q == null ? 1 : +(+e0.q).toFixed(4), P.dry, +((H.sk ? H.sk() : 0) - P.sk0).toFixed(4), P.pen[0], P.pen[1], P.pen[2], P.pen[3]]);   // [13]=q [14]=_drySet(1=밭·물 안 댐) [15]=이 수확 씨 kg [16..19]=그 칸 이번 심음의 (돌봄 날 · 김 늦은 날 · 병 날 · 물 늦은 날)
    }
  } else if (act === 'weed' && b) b.weed++;
  else if (act === 'pest' && b) b.pest++;
  else if (act === 'water' && b) b.water++;
  if (npc) { const l = npc._lifeAct || '-'; inc(rec.labels, l + '→' + act); }
};
// ── 귀환 · 곳간 ─────────────────────────────────────────────────────────
H.deliver = (vil, npc, u, g, hs) => {
  rec.hooked.del = 1; if (!isFarmer(npc)) return;
  if (u > 1e-9 || g > 1e-9) { const b = body(npc); b.delN++; b.delRaw += u; b.delGot += g; }
};
// ── 일 분(정본: 코드가 내는 `_t1212Note` 분) ───────────────────────────────
const TILL_SHARE = 300 / 380;   // `_T1221_HA_H`: prep 300 : sow 80 (T1221 · 시간/ha) — 「파종」 한 건의 분을 갈이 : 뿌림으로 가른다
H.note = (npc, w) => {
  if (!isFarmer(npc)) return; rec.hooked.note = 1;
  const m = (w == null ? 1 : +w) || 0, l = npc._lifeAct || '-', t = npc._lifeTask;
  const b = body(npc);
  { const r = bd(npc); r[5] += m; r[6]++; if (l === '개간') r[7] += m; }
  let cat;
  if (l === '개간' && t && t.k === 'clear') { cat = 'clear'; b.clearN++; rec.clearEv.push([npc.pid, npc.simVillageId, t.cx, t.cy, cur, +m.toFixed(2)]); }
  else if (l === '모내기' || l === '파종') { b.min.till = (b.min.till || 0) + m * TILL_SHARE; b.min.sow = (b.min.sow || 0) + m * (1 - TILL_SHARE); cat = 'till+sow'; }
  else if (l === '수확') cat = 'harvest';
  else if (l === '논매기' || l === '김매기') cat = 'weed';
  else if (l === '방제') cat = 'pest';
  else if (l === '물대기') cat = 'water';
  else cat = 'other';
  if (cat !== 'till+sow') b.min[cat] = (b.min[cat] || 0) + m;
  const o = rec.noteLab[l] || (rec.noteLab[l] = { n: 0, min: 0, cat }); o.n++; o.min += m;
};
// ── 개간 고름(문 값) ─────────────────────────────────────────────────────
H.clearDec = (r) => {
  rec.hooked.cd = 1; const g = global.__T1606 && global.__T1606.last, m = MO(), o = rec.clearDec[m] || (rec.clearDec[m] = { n: 0, g0: 0, gMid: 0, gSum: 0, cleared: 0, nGate: 0 });
  o.n++; if (r) o.cleared++;
  if (g && typeof g.food === 'number') { o.nGate++; o.gSum += g.food; if (g.food <= 0) o.g0++; else if (g.food < 1) o.gMid++; }
};
// ── 몸 걸음 · 라벨 분(표본) ───────────────────────────────────────────────
const last = new Map();   // pid -> { now, x, y }
H.zpre = (npc, now, x, y) => { let s = last.get(npc.pid); if (!s) { s = { now, mv: 0 }; last.set(npc.pid, s); } s.px = x; s.py = y; };
const REST = new Set(['취침', '휴식']), WORKL = new Set(['파종', '모내기', '김매기', '논매기', '수확', '방제', '물대기', '개간']);
const bdays = rec.bd = {};   // pid -> { 날: [밭 분, 걸은 분(px÷빠르기), 쉼·잠 분, 그 밖 분, 표본 분 합, 일 분(_t1212Note), 일 건수, 개간 분, 걸은 px, 위치가 바뀐 표본 분] }
rec.labTot = {}; rec.fieldTot = 0;
function bd(npc) { const o = bdays[npc.pid] || (bdays[npc.pid] = {}); return o[cur] || (o[cur] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); }
H.zstep = (npc, now, mvCum, spd, x, y) => {
  const s = last.get(npc.pid); if (!s) return;
  const dt = now - s.now; s.now = now;
  const d = Math.hypot(x - (s.lx != null ? s.lx : x), y - (s.ly != null ? s.ly : y)); s.lx = x; s.ly = y;   // 걸음 사이 이동(실제 시계 판은 이동이 npcStep 밖 일괄 문에서 일어난다 — 걸음 안 전후 차로는 0)
  const mv = Math.max(0, mvCum - (s.mv || 0)); s.mv = mvCum;   // 이 걸음의 이동(px) [T1655: 한 줄 주석에 먹혀 mv 가 없던 것 고침]
  if (!(dt > 0) || dt > 120000) return;
  const dayMs = (H.vint && H.vint.dayMs && H.vint.dayMs()) || 600000; rec.dayMsSeen = dayMs;
  const min = dt / (dayMs / 1440); if (cur < 1) return;
  const b = body(npc), l = npc._lifeAct || '-';
  b.steps++; if (d > 0 && d < 4000) b.walkPx += d;
  const moved = d > 0.2 || mv > 0;
  const key = l + (moved ? '|go' : '|st');
  b.lab[key] = (b.lab[key] || 0) + min;
  const r = bd(npc), px = (mv > 0 ? mv : (d > 0 && d < 4000 ? d : 0)), sp = spd > 0 ? spd : 60;
  const wmin = Math.min(min, px / sp);   // 게임 1분 = 운영 1초(날 24분)라 px ÷ (px/초) = 게임 분
  r[8] += px; if (moved || mv > 0) r[9] += min; r[1] += wmin; r[4] += min;
  const rest = min - wmin;
  if (REST.has(l)) r[2] += rest; else if (H.inField && H.inField(npc, x, y)) { r[0] += rest; rec.fieldTot += rest; } else r[3] += rest;
  rec.labTot[l] = (rec.labTot[l] || 0) + min;
  if (WORKL.has(l)) r[10] += rest;
};
// 존 NPC 밭 수확(몸이 아닌 개인 밭 포함) — 건물 id · 주인 · 날 · 봄 해
const EV = require(path.join(ROOT, 'server', 'events'));
rec.zf = { ev: [], census: {}, bad: 0 };
H.zhv = (npc, b, crop, pd, day) => { let sy = null; try { sy = EV.springYearOf(day); } catch (e) { sy = null; } rec.zf.ev.push([b.id, String(b.ownerId), day, crop, pd, sy, b.x, b.y]); };
// ── 하루 경계 · 스냅 ────────────────────────────────────────────────────
function flushDay(day) {
  const pl = H.players; if (!pl || day < 1) return;
  for (const p of pl.values()) { if (!p || !p.simVillageId || !(p.hp > 0) || p.simJob !== 'farmer') continue; const b = body(p); b.alive++; }
}
function snap(day) {
  try {
    const VIL = require(path.join(ROOT, 'server', 'villages'));
    const P = VIL.__labProbe._t569Probe.setup();
    const rows = [], stor = {};
    const bodyF = {};
    if (H.players) for (const p of H.players.values()) if (p && p.simVillageId && p.hp > 0 && p.simJob === 'farmer') bodyF[p.simVillageId] = (bodyF[p.simVillageId] || 0) + 1;
    for (const vil of (P.villages || [])) {
      const e = vil.econ; if (!e) continue;
      let cB = 0, cA = 0, ripe = 0;
      const pre = vil.dbId + ':';
      for (const k of (vil._farmSet || [])) { const c = rec.cells[pre + k]; if (c) { if (c.lastB > day - YL) cB++; if (c.lastAll > day - YL) cA++; } try { const ce = vil._crop.get(k); if (ce && H.vint.ripe(ce, day)) ripe++; } catch (er) {} }
      let fe = 0; try { fe = +V1.totalFoodEquivalent(e) || 0; } catch (er) {}
      rows.push([vil.dbId, vil._farmSet ? vil._farmSet.size : 0, (e.counts && e.counts.farmer) || 0, bodyF[vil.dbId] || 0, cB, cA, ripe, +((e.storage && e.storage.food) || 0).toFixed(2), +fe.toFixed(2), (e.npcs || []).length]);
      if (e.storage) for (const f in e.storage) { const v = e.storage[f]; if (typeof v === 'number') stor[f] = (stor[f] || 0) + v; }
    }
    rec.vsnap[day] = rows; if (H.zcensus) rec.zf.census[day] = H.zcensus(); if (H.capInfo) rec.capInfo = H.capInfo();
    const top = Object.entries(stor).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([f, v]) => [f, +v.toFixed(1)]);
    rec.stor[day] = { top, total: +Object.values(stor).reduce((a, b) => a + b, 0).toFixed(1) };
  } catch (e) { H.err(e); }
}
function ser() {
  const out = Object.assign({}, rec, { bodies: {} });
  for (const pid in rec.bodies) { const b = rec.bodies[pid], o = { vil: b.vil, y: {} }; for (const yr in b.y) { const q = b.y[yr]; o.y[yr] = Object.assign({}, q, { cw: [...q.cw], ch: [...q.ch] }); } out.bodies[pid] = o; }
  return out;
}
function save() { try { fs.writeFileSync(OUT, JSON.stringify(ser())); } catch (e) { H.err(e); } }

// ══ [T1655 덧붙임] 곳간 장부 · 하루 줄 · 직업 옮김 · 칸 창 · 겨울 센서스 ═════════════════════════════════════════════════
//   곳간(storage) · 마을 금고(treasury)를 Proxy 로 감싸 식량 품목 값이 바뀔 때마다 호출 스택 두 칸(라벨)과 품목으로 식량 환산 차를 모은다(읽기만 · 값 무변).
//   라벨 → 들어옴/나감 갈래는 판 뒤 표 스크립트가 맵핑한다(코드 줄이 정본). 창 = 30날(날 1~30 = 0).
const WIN = 30, winOf = (d) => Math.floor((Math.max(1, d) - 1) / WIN);
rec.led = {};     // vilId -> win -> `${곳간|금고}|${라벨}|${품목}` -> [늘어난 fe, 줄어든 fe, 건수]
rec.ser = {};     // vilId -> [[날, 인구, econ 농부, 곳간 fe, 죽음 합, 굶음(빚) 죽음, 늙음 죽음, 떠남 합, 출생 합]]
rec.sw = {};      // vilId -> win -> `${from}>${to}` -> n
rec.cw = {};      // vilId -> win -> [심음, 거둠(전체), 거둠(몸), 거둔 fe, 거둔 kg]
rec.winC = {};    // vilId -> 해 -> {ripe, unripe, tot, farmSet}  (12월 첫날 밭에 선 한해살이 · 겨울작물 뺀 것)
rec.jobs = {};    // vilId -> 날 -> counts (30날마다)
rec.keyF = {};    // 품목 -> 식량 환산 계수(곳간 장부에 든 것)
rec.cap = { env: process.env.VILLAGE_NPC_CAP == null ? null : process.env.VILLAGE_NPC_CAP, samples: [] };
rec.ledStat = { n: 0, ms: 0, stackFail: 0, proxyAt: 0 };
const PX = new WeakSet(), FC = new Map();
const E = () => global.__T1655E;
function fperOf(v, k) { let f = FC.get(k); if (f === undefined) { f = 0; try { f = +E().fper(v, k) || 0; } catch (e) { f = 0; } FC.set(k, f); if (f > 0) rec.keyF[k] = +f.toFixed(4); } return f; }
function lab() {
  const o = Error.stackTraceLimit; Error.stackTraceLimit = 9; const st = new Error().stack; Error.stackTraceLimit = o;
  const L = String(st).split('\n'); const out = [];
  for (let i = 1; i < L.length && out.length < 2; i++) {
    const l = L[i]; if (l.indexOf('lib-t1655-obs') >= 0) continue;
    const m = /at (?:(.+?) \()?(?:.*[\/\\])?([\w.\-]+):(\d+):\d+\)?\s*$/.exec(l); if (!m) continue;
    out.push((m[1] || '~') + '@' + m[2].replace(/\.js$/, '') + ':' + m[3]);
  }
  if (!out.length) rec.ledStat.stackFail++;
  return out.join('<');
}
function ledAdd(vid, st, k, d) {
  if (!(cur > 0) || typeof k !== 'string' || !(d === d) || d === 0) return;
  const v = ledAdd.v; const f = fperOf(v, k); if (!(f > 0)) return;
  const t0 = process.hrtime.bigint();
  const fe = d * f, w = winOf(cur), a = rec.led[vid] || (rec.led[vid] = {}), b = a[w] || (a[w] = {});
  const key = st + '|' + ((H.light && !H.sday()) ? '-' : lab()) + '|' + k, r = b[key] || (b[key] = [0, 0, 0]);
  if (fe > 0) r[0] += fe; else r[1] -= fe; r[2]++;
  rec.ledStat.n++; rec.ledStat.ms += Number(process.hrtime.bigint() - t0) / 1e6;
}
function wrapBag(v, vid, st, name) {
  const t = v[name]; if (!t || PX.has(t) || typeof t !== 'object') return;
  const h = {
    set(tt, k, val) { const old = tt[k]; tt[k] = val; try { ledAdd.v = v; ledAdd(vid, st, k, (+val || 0) - (+old || 0)); } catch (e) { H.err(e); } return true; },
    deleteProperty(tt, k) { const old = tt[k]; delete tt[k]; try { ledAdd.v = v; ledAdd(vid, st, k, -(+old || 0)); } catch (e) { H.err(e); } return true; },
  };
  const p = new Proxy(t, h); PX.add(p); v[name] = p; rec.ledStat.proxyAt++;
}
let curVil = null; const bornN = new Map();
H.born = () => { if (curVil) bornN.set(curVil, (bornN.get(curVil) || 0) + 1); };
H.sw = (v, from, to, day) => { try { const vid = vidOf(v); if (vid == null) return; const a = rec.sw[vid] || (rec.sw[vid] = {}), b = a[winOf(day)] || (a[winOf(day)] = {}), k = from + '>' + to; b[k] = (b[k] || 0) + 1; } catch (e) { H.err(e); } };
let econMap = null, econN = -1;
function vilOf(v) { try { const L = H.allVil && H.allVil(); if (!L) return null; if (!econMap || econN !== L.length) { econMap = new Map(); econN = L.length; for (const x of L) if (x && x.econ) econMap.set(x.econ, x); } return econMap.get(v) || null; } catch (e) { return null; } }
function vidOf(v) { if (v._t55id != null) return v._t55id; const x = vilOf(v); if (x) { v._t55id = x.dbId; return x.dbId; } return null; }
H.cwAdd = (vid, day, i, n) => { const a = rec.cw[vid] || (rec.cw[vid] = {}), b = a[winOf(day)] || (a[winOf(day)] = [0, 0, 0, 0, 0]); b[i] += n; };
function capSample(day) {
  try { const L = H.allVil() || []; let mx = 0, tot = 0, mxE = 0; for (const x of L) { const n = (x.npcPids && x.npcPids.length) || 0; tot += n; if (n > mx) mx = n; const e = (x.econ && x.econ.npcs && x.econ.npcs.length) || 0; if (e > mxE) mxE = e; }
    rec.cap.samples.push({ day, mod: String(H.capVal()), maxBodiesPerVil: mx, bodiesTotal: tot, maxEconNpcs: mxE, villages: L.length }); } catch (e) { H.err(e); }
}
function winterCensus(day) {
  try { const L = H.allVil() || [], yr = yrOf(day);
    for (const x of L) { if (!x || !x._crop) continue; let ripe = 0, unripe = 0, tot = 0;
      for (const [k, e] of x._crop) { if (!e) continue; try { if (Crops.isPerennial(e.c) || Crops.isWinterCrop(e.c)) continue; } catch (er) {} tot++; let r = false; try { r = !!H.vint.ripe(e, day); } catch (er) {} if (r) ripe++; else unripe++; }
      (rec.winC[x.dbId] || (rec.winC[x.dbId] = {}))[day] = { mo: Crops.monthOf(day), ripe, unripe, tot, farmSet: x._farmSet ? x._farmSet.size : 0 }; } } catch (e) { H.err(e); }
}
function dayLine(day) {   // ★[T1667] 하루 마을 합계 줄 — 마을마다 [id, 인구, econ 농부, 곳간 fe, 죽음 합, 굶음 죽음, 늙음 죽음, 떠남 합, 출생 합, 밭 칸] (rec.ser 의 그날 줄 + 밭 칸)
  try { const rows = []; const L = (H.allVil && H.allVil()) || []; const fs0 = {}; for (const x of L) if (x) fs0[x.dbId] = x._farmSet ? x._farmSet.size : 0;
    for (const vid in rec.ser) { const a = rec.ser[vid]; const r = a[a.length - 1]; if (r && r[0] === day) rows.push([+vid].concat(r.slice(1), [fs0[vid] || 0])); }
    fs.appendFileSync(DIR + '/t1655-' + ARM + '-' + SEED + '.days.jsonl', JSON.stringify({ day, rows }) + '\n'); } catch (e) { H.err(e); }
}
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) {
    if (cur > 0) { flushDay(cur); if (H.light) dayLine(cur); if (cur % (+process.env.T1655_SAVE_EVERY || 100) === 0) { snap(cur); save(); } }
    cur = day; rec.lastDay = day; if (rec.day0 == null) { rec.day0 = day; try { const C = require(path.join(ROOT, 'server', 'calendar')); rec.date0 = { day, label: C.labelOf ? C.labelOf(day) : null, date: C.dateOf ? C.dateOf(day) : null, month: Crops.monthOf(day), cal: require(path.join(ROOT, 'server', 'events')).calendarOf(day) }; } catch (e) { rec.date0 = { err: String(e) }; } }
    if (day === 2 || day === 10 || day === 50 || day % 100 === 0) capSample(day);
    try { if (Crops.monthOf(day) !== Crops.monthOf(day - 1)) winterCensus(day); } catch (e) { H.err(e); }
  }
  let vid = null;
  try { vid = vidOf(v); if (vid != null) { wrapBag(v, vid, 'S', 'storage'); wrapBag(v, vid, 'T', 'treasury'); } } catch (e) { H.err(e); }
  curVil = v;
  let r; try { r = _t.apply(this, arguments); } finally { curVil = null; }
  try { if (vid != null) {
    let fe = 0; try { fe = +E().fe(v) || 0; } catch (er) {}
    const c = v.counts || {};
    (rec.ser[vid] || (rec.ser[vid] = [])).push([day, (v.npcs || []).length, c.farmer || 0, +fe.toFixed(2), v._deadTot || 0, v._fdDeadTot || 0, v._natDeadTot || 0, v._emigTot || 0, bornN.get(v) || 0]);
    if ((day - 1) % WIN === 0) (rec.jobs[vid] || (rec.jobs[vid] = {}))[day] = Object.assign({}, c);
  } } catch (e) { H.err(e); }
  return r;
};
process.on('exit', () => { try { flushDay(cur); snap(cur); } catch (e) {} save(); });
