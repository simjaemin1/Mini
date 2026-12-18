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
const T79 = process.env.T1679_OBS === '1';   // ★[T1679] 켬 = 칸 생애 · 마을-날 일손 시간 · 곳간 흐름(태그) · 출생 문 줄 — 호출 스택 라벨 없이(가벼움)
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1539_ARM || 'x', SEED = process.env.T577_SEED;
const _segM = process.env.T1747_SEGOUT === '1' ? String(process.env.T1308_KEEP_IN || '').match(/keep-(\d+)\.json$/) : null;   // ★[T1747] t1308 이어 돈 판의 마디마다 관찰기 JSON 을 따로(`.s<시작 날>.json`) — 켬 = T1747_SEGOUT=1 · 끔 = 종전 이름(뒤 마디가 앞 마디 JSON 을 덮음)
const OUT = path.join(DIR, _segM ? `t1655-${ARM}-${SEED}.s${_segM[1]}.json` : `t1655-${ARM}-${SEED}.json`);
try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
const Module = require('module');
const SNIP_V = `
;(function(){ var H = global.__T1655; if (!H) return; try {
  var o0 = _lifeDoTask0; _lifeDoTask0 = function(vil, npc, k, day){ var P = null; try { P = H.pre(vil, npc, k, day); } catch (e) { H.err(e); } var r; try { r = o0.apply(this, arguments); } finally { H.cap = null; } try { H.post(vil, npc, k, day, P, r); } catch (e) { H.err(e); } return r; };
  if (typeof _lifeHandsIn === 'function') { var lh0 = _lifeHandsIn; _lifeHandsIn = function(vil){ try { if (H.wrapEcon && vil && vil.econ) H.wrapEcon(vil.econ); } catch (e) { H.err(e); } return lh0.apply(this, arguments); }; }   // ★[T1776 ①] 곳간 그물을 econ 틱 앞 손 넣기(사냥 · 남는 시간)보다 먼저 — 다시 뜬 첫 날 사냥 고기가 그물 밖에서 들던 것(T1764)
  var h0 = _t368Hold; _t368Hold = function(npc, it){ try { if (H.cap && it) H.cap.hold = { c: it.c, u: +it.u || 0 }; } catch (e) {} return h0.apply(this, arguments); };
  var f0 = _farmGranary; _farmGranary = function(vil, npc, it, ev){ try { if (H.cap && !npc && it) H.cap.gran = { c: it.c, u: +it.u || 0 }; } catch (e) {} return f0.apply(this, arguments); };
  var d0 = _t368Deliver; _t368Deliver = function(vil, npc, why){ var u = 0, hs = null; try { var Hh = npc && npc._t368H; if (Hh) { hs = {}; for (var c in Hh) { var m = Math.min(Hh[c] || 0, (npc.inventory && npc.inventory[c]) || 0); u += m; hs[c] = m; } } } catch (e) {} var g = d0.apply(this, arguments); try { H.deliver(vil, npc, u, +g || 0, hs); } catch (e) { H.err(e); } return g; };
  var sk0 = null; H.sk = function(){ return (typeof _t1243PStat !== 'undefined' && _t1243PStat.seedKg) || 0; };
  H.pen = new WeakMap(); H.dry = function(vil, k){ try { return vil._drySet.has(k) ? 1 : 0; } catch (e) { return -1; } };
  var t0 = cropDayTick; cropDayTick = function(e, nong, day, ck){ try { if (e && !_cropRipe(e, day)) { _cropSky(e, day); if (!_cropDormant(e, day)) { var wd = e.wd || 0, gf = _cropGrowFrac(e, day); var wl = (!e.ps && wd < L_WEEDS.length && gf >= L_WEEDS[wd] + 0.06) ? 1 : 0, pl = e.ps ? 1 : 0, wt = (nong && day - (e.w || e.p) >= L_WATERGAP + 8) ? 1 : 0; var o = H.pen.get(e); if (!o) { o = [0, 0, 0, 0]; H.pen.set(e, o); } o[0]++; if (wl) o[1]++; if (pl) o[2]++; if (wt) o[3]++; } } } catch (er) { H.err(er); } return t0.apply(this, arguments); };
  var n0 = _t1212Note; _t1212Note = function(npc, w){ try { H.note(npc, w); } catch (e) { H.err(e); } return n0.apply(this, arguments); };
  var c0 = _t1560Clear; _t1560Clear = function(){ var r = c0.apply(this, arguments); try { H.clearDec(r); } catch (e) { H.err(e); } return r; };
  if (H.t82) { var c82 = _t1560Clear; _t1560Clear = function(vil, now, day){ var r = c82.apply(this, arguments); try { H.t82(vil, r, _t1560Vals(vil, now, day), day); } catch (e) { H.err(e); } return r; }; }   // ★[T1682 ④] 개간 고름의 두 값(같은 틱 캐시 — 다시 불러도 같은 답 · 값 무변)
  H.knobsV = function(){ return { T1560_CLEAR_WHEN: T1560_CLEAR_WHEN, T1606_CLEAR_SMOOTH: T1606_CLEAR_SMOOTH, T1683_HAND_HOURS: (typeof T1683_HAND_HOURS !== 'undefined') ? T1683_HAND_HOURS : null, NPC_CAP_PER_VILLAGE: String(NPC_CAP_PER_VILLAGE), T1238_TERR_V2: T1238_TERR_V2, T1144_LIFE_EVENT: T1144_LIFE_EVENT, t1243On: _t1243On(), t1284On: _t1284On(), t1682: (typeof _t1682Stat !== 'undefined') ? _t1682Stat : null }; };
  var _vm = null; H.vil = function(id){ if (!_vm || _vm.n !== state.villages.length) { _vm = { n: state.villages.length, m: new Map() }; for (var i = 0; i < state.villages.length; i++) _vm.m.set(state.villages[i].dbId, state.villages[i]); } return _vm.m.get(id); };
  H.inField = function(npc, x, y){ var v = H.vil(npc.simVillageId); return !!(v && v._farmSet && v._farmSet.has(Math.floor(x / SZ) + ',' + Math.floor(y / SZ))); };
  H.capInfo = function(){ return { tpd: _lifeTasksPerFarmerDay(), taskSec: LIFE_TASK_SEC, per: _t1221On() ? _t1221DayS() : _lifeTasksPerFarmerDay(), L: _t1221On() ? 1 : 0, dayMs: state.dayMs, dayR: (state.deps && state.deps.dayPhaseRatio) || 0.7, farmWR: SCH_FARMW_R }; };
  H.capVal = function(){ return NPC_CAP_PER_VILLAGE; }; H.allVil = function(){ return state.villages; };
  H.vint = { dayMs: function(){ return state.dayMs; }, fert: function(v){ try { return _t1221On() ? _t1221Fert(v) : undefined; } catch (e) { return undefined; } }, ripe: _cropRipe };
  if (H.t90) {   // ★[T1690] 켬 = T1690_OBS=1 — 빈 칸 문 · 몸 일감 · 개간 고름 값(읽기만 · 값 무변 · 제품 함수 안 부름: 아래 고르기 문은 _t1243Pick 의 순수 사본)
    var nx90 = _lifeNextFarmCell; _lifeNextFarmCell = function(vil, npc, day){ var r = nx90.apply(this, arguments); try { H.t90nx(vil, npc, day, r); } catch (e) { H.err(e); } return r; };
    var vv90 = _t1560Vals; _t1560Vals = function(){ var r = vv90.apply(this, arguments); H.t90last = r; return r; };
    var cc90 = _t1560Clear; _t1560Clear = function(vil, now, day){ H.t90last = null; var r = cc90.apply(this, arguments); try { H.t90clr(vil, r, H.t90last, day); } catch (e) { H.err(e); } return r; };
    H.t90fd = function(vil){ if (!state.dayMs) return null; var day = T731_ON ? _ledgerDay(vil, _dayNow()) : gameDayOf(_dayNow()); return (T1212_LIFE_CAL && vil._t1212Cal == null) ? null : _farmDay(vil, day); };   // 몸 문(npcLifeTick)과 같은 날 → 밭 날
    // 빈 칸(작물 줄 없음)마다 _cellTask → _t1243Pick 의 문 차례: [빈 칸, 창 닫힘, 씨 없음(곳간), 그중 몸 손에 씨 있음, 한 해 한 번, 고를 수 있음(일 2), T1243 끔, 맡김(다른 몸이 가는 중)]
    H.t90cls = function(vil, fd){
      var o = [0, 0, 0, 0, 0, 0, 0, 0]; if (!vil || !vil._farmSet) return o;
      var C = _Crops(), Cal = require('./calendar'), mo = C.monthOf(fd), st = (vil.econ && vil.econ.storage) || {}, on = _t1243On(), y84 = _t1284On();
      var cand = {}, hand = {}, sok = {};
      ['논', '밭'].forEach(function(f){ cand[f] = C.sowableMonth(f, mo).filter(function(id){ return C.T1201_BRONZE_SET.has(id) && !(T1295_GOURD && id === 'gourd'); }); });
      var pl = state.deps && state.deps.players, pids = vil.npcPids || [];
      function handHas(id){ if (hand[id] !== undefined) return hand[id]; var sd = C.seedOf(id), n = 0; if (pl) for (var i = 0; i < pids.length; i++) { var q = pl.get(pids[i]); if (q && q.inventory) n += q.inventory[sd] || 0; } return (hand[id] = n >= C.seedUnitsPerCell(id)); }
      for (var k of vil._farmSet) {
        if (vil._crop.get(k)) continue; o[0]++;
        if (vil._cropClaim && vil._cropClaim.has(k)) o[7]++;
        if (!on) { o[6]++; continue; }
        var fld = vil._drySet.has(k) ? '밭' : '논', L = cand[fld];
        if (!L.length) { o[1]++; continue; }
        var S = L.filter(function(c){ if (sok[c] === undefined) sok[c] = (typeof _t1243SeedOk === "function") ? _t1243SeedOk(vil, c, fd) : (st[C.seedOf(c)] || 0) >= C.seedUnitsPerCell(c); return sok[c]; });
        if (!S.length) { o[2]++; if (L.some(handHas)) o[3]++; continue; }
        var P = vil._t1243Prev && vil._t1243Prev.get(k);
        var ok = (!P || P.hd == null) ? S : S.filter(function(id){ if (y84) return Cal.springYearOf(fd) > Cal.springYearOf(P.hd); var r = C.readyDay(id, fd); return r != null && r - P.hd >= Cal.yearLen(Cal.dateOf(P.hd).year); });
        if (!ok.length) { o[4]++; continue; }
        o[5]++;
      }
      return o;
    };
    // ★[T1697] 씨 문 · 한 해 문을 칸마다 따로(차례로 거르지 않음) · 칸 내력(H.t90org: 0 판 시작 때 · 1 첫 해에 일굼 · 2 둘째 해)별
    //   칸마다 [빈 칸, 창 닫힘, 씨만, 한 해만, 둘 다(씨 되는 작물과 한 해 되는 작물이 안 겹침 포함), 고를 수 있음, 씨 걸린 칸 가운데 손에 씨] × 내력 3
    H.t90cls2 = function(vil, fd){
      var o = new Array(21).fill(0); if (!vil || !vil._farmSet || !_t1243On()) return o;
      var C = _Crops(), Cal = require('./calendar'), mo = C.monthOf(fd), st = (vil.econ && vil.econ.storage) || {}, y84 = _t1284On();
      var cand = {}, hand = {}, sok = {};
      ['논', '밭'].forEach(function(f){ cand[f] = C.sowableMonth(f, mo).filter(function(id){ return C.T1201_BRONZE_SET.has(id) && !(T1295_GOURD && id === 'gourd'); }); });
      var pl = state.deps && state.deps.players, pids = vil.npcPids || [];
      function handHas(id){ if (hand[id] !== undefined) return hand[id]; var sd = C.seedOf(id), n = 0; if (pl) for (var i = 0; i < pids.length; i++) { var q = pl.get(pids[i]); if (q && q.inventory) n += q.inventory[sd] || 0; } return (hand[id] = n >= C.seedUnitsPerCell(id)); }
      var seedOk = {}; ['논', '밭'].forEach(function(f){ seedOk[f] = cand[f].map(function(c){ if (sok[c] === undefined) sok[c] = (typeof _t1243SeedOk === "function") ? _t1243SeedOk(vil, c, fd) : (st[C.seedOf(c)] || 0) >= C.seedUnitsPerCell(c); return sok[c]; }); });
      for (var k of vil._farmSet) {
        if (vil._crop.get(k)) continue;
        var b = 7 * H.t90org(vil.dbId, k); o[b]++;
        var fld = vil._drySet.has(k) ? '밭' : '논', L = cand[fld];
        if (!L.length) { o[b + 1]++; continue; }
        var P = vil._t1243Prev && vil._t1243Prev.get(k), sOk = seedOk[fld], anyS = false, anyY = false, pick = false;
        for (var i = 0; i < L.length; i++) { var id = L[i], y = (!P || P.hd == null) ? true : (y84 ? Cal.springYearOf(fd) > Cal.springYearOf(P.hd) : (function(){ var r = C.readyDay(id, fd); return r != null && r - P.hd >= Cal.yearLen(Cal.dateOf(P.hd).year); })()); if (sOk[i]) anyS = true; if (y) anyY = true; if (sOk[i] && y) pick = true; }
        if (pick) { o[b + 5]++; continue; }
        if (!anyS && anyY) o[b + 2]++; else if (anyS && !anyY) o[b + 3]++; else o[b + 4]++;
        if (!anyS && L.some(handHas)) o[b + 6]++;
      }
      return o;
    };
    // ★[T1697] 씨 장부 — 작물마다 [곳간 씨, 몸 손 씨, 그 철(fd ~ fd+span)에 그 작물을 심을 수 있는 자리의 칸, 그 가운데 빈 칸, 씨 단위/칸]
    H.t90seed = function(vil, fd, span){
      var C = _Crops(), out = {}, ms = new Set(); for (var d = 0; d <= span; d += 5) ms.add(C.monthOf(fd + d));
      var pl = state.deps && state.deps.players, pids = vil.npcPids || [], st = (vil.econ && vil.econ.storage) || {};
      var nF = { 논: 0, 밭: 0 }, nE = { 논: 0, 밭: 0 }; for (var k of vil._farmSet) { var f = vil._drySet.has(k) ? '밭' : '논'; nF[f]++; if (!vil._crop.get(k)) nE[f]++; }
      C.T1201_BRONZE_SET.forEach(function(id){ if (T1295_GOURD && id === 'gourd') return; var fl = ['논', '밭'].filter(function(f){ for (var m of ms) if (C.sowableMonth(f, m).indexOf(id) >= 0) return true; return false; }); if (!fl.length) return;
        var sd = C.seedOf(id), h = 0; if (pl) for (var i = 0; i < pids.length; i++) { var q = pl.get(pids[i]); if (q && q.inventory) h += q.inventory[sd] || 0; }
        out[id] = [+(st[sd] || 0).toFixed(2), +h.toFixed(2), fl.reduce(function(a, f){ return a + nF[f]; }, 0), fl.reduce(function(a, f){ return a + nE[f]; }, 0), C.seedUnitsPerCell(id), fl.join('')]; });
      return out;
    };
    H.t90ps = function(){ var s = (typeof _t1243PStat !== 'undefined') ? _t1243PStat : {}; return { seedKg: s.seedKg || 0, seedBack: s.seedBack || 0, seedUse: s.seedUse || 0, reaped: s.reaped || 0, pick: s.pick || 0 }; };
  }
} catch (e) { H.err(e); } })();
`;
const SNIP_Z = `
;(function(){ var H = global.__T1655; if (!H) return; try {
  var z1 = npcStep; npcStep = function(npc, dt, now){ var J = npc && npc.simVillageId && npc.simJob === 'farmer' && (!H.light || H.sday()); var fl = null;
    if (J) { try { H.zpre(npc, now, npc.x, npc.y); } catch (e) { H.err(e); } }
    if (npc && npc.behavior === 'harvest' && npc.harvestTarget) { try { var fb = buildings.get(npc.harvestTarget); if (fb && fb.type === 'farmland' && fb.data && fb.data.crop) fl = { b: fb, d: fb.data, crop: fb.data.crop, pd: fb.data.plantedDay }; } catch (e) { H.err(e); } }
    var r = z1.apply(this, arguments);
    if (J) { try { var mv1 = (typeof _t1499Mv !== 'undefined' && _t1499Mv.get(npc)) || 0; H.zstep(npc, now, mv1, _desSpeed(npc.x, npc.y), npc.x, npc.y); } catch (e) { H.err(e); } }
    if (H.t90z && npc && npc.simVillageId && npc.simJob === 'farmer') { try { H.t90z(npc, now); } catch (e) { H.err(e); } }
    if (H.t79 && npc && npc.simVillageId && npc.simJob === 'farmer') { try { H.t79step(npc, now, npc.x, npc.y); } catch (e) { H.err(e); } }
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

const SNIP_E79 = `
;(function(){ var G = global; try {
  function wt(fn, tag){ return function(){ var h = G.__T1655; if (!h) return fn.apply(this, arguments); var o = h.tag; h.tag = tag; try { return fn.apply(this, arguments); } finally { h.tag = o; } }; }
  try { consumeFood = wt(consumeFood, 'eat'); } catch (e) {}
  try { _t368Credit = wt(_t368Credit, 'harvB'); } catch (e) {}
  try { var X = module.exports; var M = { harvestToGranary: 'harvB', huntToGranary: 'hunt', forageToGranary: 'forage', fishToGranary: 'fish' };
    for (var n in M) if (typeof X[n] === 'function') X[n] = wt(X[n], M[n]); } catch (e) {}
  var E = G.__T1655E || (G.__T1655E = {});
  var fl = {}; var tn = function (nm, f) { try { fl[nm] = f(); } catch (e) { fl[nm] = 'n/a'; } };
  tn('T1297_BIRTH_FOOD', function(){ return T1297_BIRTH_FOOD; }); tn('T1306_BIRTH_GRADE', function(){ return T1306_BIRTH_GRADE; }); tn('T1374_BIRTH_HARV', function(){ return T1374_BIRTH_HARV; });
  tn('T1421_BIRTH_YEAR', function(){ return T1421_BIRTH_YEAR; }); tn('T1346_BIRTH_FLOW', function(){ return T1346_BIRTH_FLOW; }); tn('T1619_BIRTH_AHEAD', function(){ return T1619_BIRTH_AHEAD; });
  tn('T1555_BIRTH_SCALE', function(){ return T1555_BIRTH_SCALE; }); tn('T1149', function(){ return JSON.stringify(T1149); }); tn('T1198_BIRTH_BODY', function(){ return T1198_BIRTH_BODY; });
  tn('T1419_FOOD_NEED', function(){ return T1419_FOOD_NEED; }); tn('T1405_BIRTH', function(){ return T1405_BIRTH; }); tn('T1075_HAPPY_EQ', function(){ return T1075_HAPPY_EQ; }); tn('T1134_HAPPY_TARGET', function(){ return T1134_HAPPY_TARGET; });
  E.flags = fl;
  E.gate = function(v, day){ var o = [];
    try { if (T1297_BIRTH_FOOD) o.push(['1297', +t1297NeedDays(day, v) || 0, v._t1297Gate | 0]); } catch (e) {}
    try { if (T1374_BIRTH_HARV) o.push(['1374', +t1374NeedDays(v, day) || 0, v._t1374Gate | 0]); } catch (e) {}
    try { if (T1149 && T1149.birth) o.push(['1149', +t1149WinterDays(day) || 0, v._t1149Gate | 0]); } catch (e) {}
    try { if (T1421_BIRTH_YEAR) o.push(['1421', 0, v._t1421Gate | 0]); } catch (e) {}
    try { if (T1346_BIRTH_FLOW) o.push(['1346', 0, v._t1346Gate | 0]); } catch (e) {}
    return o; };
} catch (e) { global.__T1679E_err = String(e); } })();
`;
const SNIP_V2 = `
;(function(){ var G = global; try {
  function wt(fn, tag){ return function(){ var h = G.__T1655; if (!h) return fn.apply(this, arguments); var o = h.tag; h.tag = tag; try { return fn.apply(this, arguments); } finally { h.tag = o; } }; }
  try { tickSubsistence = wt(tickSubsistence, 'eat'); } catch (e) {}
  try { tickDecay = wt(tickDecay, 'spoil'); } catch (e) {}
  try { tickTradeV2 = wt(tickTradeV2, 'trade'); } catch (e) {}
  try { settleMarketsV2 = wt(settleMarketsV2, 'trade'); } catch (e) {}
  try { _caravanStepV2 = wt(_caravanStepV2, 'trade'); } catch (e) {}
} catch (e) { global.__T1679V2_err = String(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP_V;
    else if (filename === path.join(ROOT, 'sim', 'economy-sim.js')) arguments[0] = content + '\n' + SNIP_E + (T79 ? SNIP_E79 : '');
    else if (T79 && filename === path.join(ROOT, 'sim', 'economy-sim-v2.js')) arguments[0] = content + '\n' + SNIP_V2;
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
H.t79 = T79; rec.t79 = { on: T79, h: [], stand0: null, standEnd: null, flags: null, check: { n: 0, bad: 0 }, noBody: 0 };
H.light = process.env.T1655_LIGHT === '1'; H.sday = () => cur > 0 && cur % 10 === 0;
// ★[T1682 ④] 켬 = `T1682_OBS=1` — 마을-날 개간 고름(수 · 개간 수 · 두 값 합 · 끝 값)을 `t1682-<팔>-<시드>.clear.jsonl` 에(읽기만 · 값 무변)
const T82 = process.env.T1682_OBS === '1', t82d = new Map();
// ★[T1690] 켬 = `T1690_OBS=1` — 날마다 마을 줄(빈 칸 문 · 심음 · 몸 · 고름)과 농부 몸-날 줄(일감 받음 · 못 받음 · 개간 고름 · 일 분 · 라벨 분)을 `t1690-<팔>-<시드>.days.jsonl` 에
const T90 = process.env.T1690_OBS === '1';
if (T90) H.t90 = true;
const t90V = new Map(), t90B = new Map(), t90L = {}, t90Clr = [];
let t90tm = { old: 0, mono: 0, n: 0, big: 0 };
const T90LAB = ['경작:감', '경작:순찰', '출근', '개간', '휴식', '취침', '파종', '모내기', '김매기', '논매기', '수확', '방제', '물대기', '운반', '저장'];
function t90v(vid) { let o = t90V.get(vid); if (!o) { o = { cls: null, clsIdle: null, sown: 0, clrT: 0, clrF: 0, nxHit: 0, nxNull: 0, bodies: new Set() }; t90V.set(vid, o); } return o; }
function t90b(npc) { let q = t90B.get(npc.pid); if (!q) { q = [npc.simVillageId, 0, 0, 0, 0, 0, 0, 0, new Array(T90LAB.length + 1).fill(0)]; t90B.set(npc.pid, q); } return q; }   // [마을, 일감 받음, 못 받음(null), 개간 고름 참, 밭일 분(_t1212Note), 개간 분, 표본 분, 거짓 고름, 라벨 분]
H.t90nx = (vil, npc, fd, r) => {
  if (!npc || npc.simJob !== 'farmer') return;
  const q = t90b(npc), o = t90v(vil.dbId);
  if (r) { q[1]++; o.nxHit++; } else { q[2]++; o.nxNull++; if (!o.clsIdle) o.clsIdle = H.t90cls(vil, fd); }   // 그날 처음 못 받은 때의 빈 칸 문(맡김 칸 포함)
};
H.t90clr = (vil, r, v, day) => {
  const o = t90v(vil.dbId); if (r) o.clrT++; else o.clrF++;
  if (r && v && t90Clr.length < 400000) t90Clr.push([cur, vil.dbId, +(+v.vC).toExponential(4), +(+v.vF).toExponential(4), v.gHand == null ? null : +(+v.gHand).toFixed(4), v.gFood == null ? null : +(+v.gFood).toFixed(4), v.call, v.F]);
};
const t90last = new Map();
H.t90z = (npc, now) => {
  const s = t90last.get(npc.pid);
  if (!s) { t90last.set(npc.pid, { p: now, mx: now }); return; }
  const dayMs = (H.vint && H.vint.dayMs && H.vint.dayMs()) || 600000, k = dayMs / 1440;
  const dOld = now - s.p; s.p = now; if (dOld > 0 && dOld <= 120000) t90tm.old += dOld / k;   // 종전 자(관찰기 zstep 의 옛 줄)
  const d = now - s.mx; if (!(d > 0)) return; s.mx = now;
  if (d > dayMs) { t90tm.big += d / k; return; }   // 하루 넘는 틈(몸이 안 걸은 사이) — 빼고 센다
  const min = d / k; t90tm.mono += min; t90tm.n++;
  if (cur < 1) return;
  const q = t90b(npc); q[6] += min;
  let l = npc._lifeAct || '-'; if (l === '경작') l = npc._farmK ? '경작:감' : '경작:순찰';
  const i = T90LAB.indexOf(l); q[8][i < 0 ? T90LAB.length : i] += min;
  t90L[l] = (t90L[l] || 0) + min;
};
const t90O = new Map();   // ★[T1697] vid -> Map(칸 -> 처음 본 날) — 칸 내력
H.t90org = (vid, k) => { const d = t90O.get(vid) && t90O.get(vid).get(k); return d == null || d <= 1 ? 0 : d <= 365 ? 1 : 2; };
function t90seen(vil) { let m = t90O.get(vil.dbId); if (!m) { m = new Map(); t90O.set(vil.dbId, m); } if (m.size !== vil._farmSet.size) for (const k of vil._farmSet) if (!m.has(k)) m.set(k, cur); }
const t90SeedDays = new Set([30, 213, 395, +(process.env.T1697_SEED_DAY || 0)]);
let t90hk = 0;   // 몸 거둠 kg 누계
const t90Sown = [];   // 그날 몸이 심은 칸 "vid|k"
function t90cls(vid, day) {   // 그날 아침(econ 마을 틱 앞) 빈 칸 문
  try { const vil = H.vil(vid); if (!vil || !H.t90cls) return; t90seen(vil); const fd = H.t90fd(vil); if (fd == null) return; const o = t90v(vid); if (!o.cls) { o.cls = H.t90cls(vil, fd); o.cls2 = H.t90cls2(vil, fd); o.fd = fd; if (t90SeedDays.has(day)) o.seed = H.t90seed(vil, fd, 90); } } catch (e) { H.err(e); }
}
function t90flush(day) {
  if (!T90 || day < 1) return;
  const bodyF = {}; if (H.players) for (const p of H.players.values()) if (p && p.simVillageId && p.hp > 0 && p.simJob === 'farmer') bodyF[p.simVillageId] = (bodyF[p.simVillageId] || 0) + 1;
  const vil = [], body = [];
  for (const [vid, o] of t90V) { const x = H.vil(vid), e = x && x.econ; vil.push([vid, o.cls, o.clsIdle, o.sown, o.clrT, o.clrF, o.nxHit, o.nxNull, bodyF[vid] || 0, (e && e.counts && e.counts.farmer) || 0, x && x._farmSet ? x._farmSet.size : 0, (e && e.npcs || []).length, o.fd == null ? null : o.fd, o.cls2 || null, o.seed || null]); }
  let dump = null;
  if (day === 364 || day === 399 || day % 50 === 0) { dump = {}; for (const [vid, m] of t90O) { const x = H.vil(vid); if (!x) continue; const a = []; for (const k of x._farmSet) a.push([k, m.get(k) == null ? cur : m.get(k)]); dump[vid] = a; } }
  for (const [pid, q] of t90B) body.push([pid, q[0], q[1], q[2], q[3], +q[4].toFixed(1), +q[5].toFixed(1), +q[6].toFixed(1), q[8].map((m) => +m.toFixed(1))]);
  const line = { day, vil, body, lab: t90L, tm: t90tm, clr: t90Clr.splice(0), sown: t90Sown.splice(0), hk: +t90hk.toFixed(2), ps: H.t90ps ? H.t90ps() : null, dump };
  try { fs.appendFileSync(DIR + '/t1690-' + ARM + '-' + SEED + '.days.jsonl', JSON.stringify(line) + '\n'); } catch (e) { H.err(e); }
  t90V.clear(); t90B.clear(); for (const k in t90L) delete t90L[k]; t90tm = { old: 0, mono: 0, n: 0, big: 0 };
}
if (T82) H.t82 = (vil, r, v, day) => { const id = vil.dbId; let o = t82d.get(id); if (!o) { o = { n: 0, c: 0, vF: 0, vC: 0, last: null }; t82d.set(id, o); } o.n++; if (r) o.c++; o.vF += v.vF; o.vC += v.vC;
  o.last = { vF: v.vF, vC: v.vC, call: v.call, F: v.F, gF: v.gFood, gH: v.gHand, S: vil._farmSet ? vil._farmSet.size : 0, pop: (vil.econ && vil.econ.npcs) ? vil.econ.npcs.length : 0 }; };
function t82flush(day) { if (!T82) return; const rows = []; for (const [id, o] of t82d) rows.push([id, o.n, o.c, o.vF / o.n, o.vC / o.n, o.last]); t82d.clear(); try { fs.appendFileSync(DIR + '/t1682-' + ARM + '-' + SEED + '.clear.jsonl', JSON.stringify({ day, rows }) + '\n'); } catch (e) { H.err(e); } }
function t82knobs(day) {   // ★[T1682 ②] 판 로그 머리 — 판이 읽은 손잡이 값(env 글자 + 모듈 상수)
  const K = ['VILLAGE_NPC_CAP', 'VILLAGE_CARAVAN_MAX', 'T1243_FARM_ON', 'T1560_CLEAR_WHEN', 'T1606_CLEAR_SMOOTH', 'T1683_HAND_HOURS', 'T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1374_NO_BYGRAIN', 'T1316_BODY_CLOCK', 'T1316_SUBSTEP', 'T1432_NPC_DEATH', 'T1331_BEAST_SCALE', 'T400_BUILD_ACT', 'T745_VCLOCK', 'T1284_FARM_YIELD', 'T1221_FARM_LABOR', 'T368_FARM_ACT'];
  const env = {}; for (const k of K) env[k] = process.env[k] == null ? null : process.env[k];
  let vil = null; try { vil = H.knobsV ? H.knobsV() : null; } catch (e) { vil = { err: String(e) }; }
  const econ = { T1243_FARM_ON: V1.T1243_FARM_ON, T1297_BIRTH_FOOD: V1.T1297_BIRTH_FOOD, T1306_BIRTH_GRADE: V1.T1306_BIRTH_GRADE, T1374_NO_BYGRAIN: V1.T1374_NO_BYGRAIN, T1284_FARM_YIELD: V1.T1284_FARM_YIELD, T1221_FARM_LABOR: V1.T1221_FARM_LABOR, T368_FARM_ACT: V1.T368_FARM_ACT };
  rec.knobs = { day, env, econ, vil }; console.log('[T1682 판틀] ' + JSON.stringify(rec.knobs));
  try { fs.writeFileSync(DIR + '/t1682-' + ARM + '-' + SEED + '.knobs.json', JSON.stringify(rec.knobs, null, 1) + '\n'); } catch (e) { H.err(e); }
}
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
    if (T90 && b) { try { t90v(vil.dbId).sown++; t90Sown.push(vil.dbId + '|' + k); } catch (er) {} }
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
      if (T90) t90hk += units * kgU;
      b.ch.add(vil.dbId + ':' + k); b.harvN++; b.units += units; b.kg += units * kgU; b.food += fe;
      rec.ev.push([npc.pid, vil.dbId, k, crop, cur, yr, units, +(units * kgU).toFixed(3), cellKg == null ? null : +cellKg.toFixed(3), cleared, e0.p, e0.p, 0, e0.q == null ? 1 : +(+e0.q).toFixed(4), P.dry, +((H.sk ? H.sk() : 0) - P.sk0).toFixed(4), P.pen[0], P.pen[1], P.pen[2], P.pen[3]]);   // [13]=q [14]=_drySet(1=밭·물 안 댐) [15]=이 수확 씨 kg [16..19]=그 칸 이번 심음의 (돌봄 날 · 김 늦은 날 · 병 날 · 물 늦은 날)
    }
  } else if (act === 'weed' && b) b.weed++;
  else if (act === 'pest' && b) b.pest++;
  else if (act === 'water' && b) b.water++;
  if (npc) { const l = npc._lifeAct || '-'; inc(rec.labels, l + '→' + act); }
  if (T79) { try { t79post(vil, npc, k, act, P, cap, b); } catch (er) { H.err(er); } }
};
// ── 귀환 · 곳간 ─────────────────────────────────────────────────────────
H.deliver = (vil, npc, u, g, hs) => {
  rec.hooked.del = 1; if (!isFarmer(npc)) return;
  if (u > 1e-9 || g > 1e-9) { const b = body(npc); b.delN++; b.delRaw += u; b.delGot += g; }
};
// ── 일 분(정본: 코드가 내는 `_t1212Note` 분) ───────────────────────────────
const TILL_SHARE = 300 / 380;   // `_T1221_HA_H`: prep 300 : sow 80 (T1221 · 시간/ha) — 「파종」 한 건의 분을 갈이 : 뿌림으로 가른다
H.note = (npc, w) => {
  if (T90 && isFarmer(npc)) { try { const q = t90b(npc), m0 = (w == null ? 1 : +w) || 0; if (npc._lifeAct === '개간') q[5] += m0; else q[4] += m0; } catch (er) { H.err(er); } }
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
  const dayMs = (H.vint && H.vint.dayMs && H.vint.dayMs()) || 600000; rec.dayMsSeen = dayMs;
  if (!(dt > 0) || dt > dayMs / 24) return;   // ★[T1690 ⑤] 틈 문 = 게임 한 시간(종전 120,000 ms = 운영 시계 600,000 ms 하루의 1/5 — 판 시계 하루 250 ms 에선 480날이라 안 걸렸다). 가벼운 판(T1655_LIGHT)은 열흘에 하루만 이 자리를 부르므로 그날 첫 걸음의 dt 가 앞 표본 날부터의 9 ~ 10날이었다 = 몸-날 12,646분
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
let pend79 = null;   // ★[T1776 ①] 이 프로세스의 첫 econ 틱 앞(cur 없음)에 그물이 본 몫 — 첫 날이 서면 그날로 넣는다
function ledAdd(vid, st, k, d) {
  if (typeof k !== 'string' || !(d === d) || d === 0) return;
  if (!(cur > 0)) { if (pend79) pend79.push([ledAdd.v, vid, st, k, d, H.tag || null]); return; }
  const v = ledAdd.v; const f = fperOf(v, k); if (!(f > 0)) return;
  const t0 = process.hrtime.bigint();
  const fe = d * f, w = winOf(cur), a = rec.led[vid] || (rec.led[vid] = {}), b = a[w] || (a[w] = {});
  if (T79 && st === 'S') { try { t79flow(vid, fe, k); } catch (er) { H.err(er); } }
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
H.wrapEcon = function (v) { const vid = vidOf(v); if (vid == null) return; if (!(cur > 0) && !pend79) pend79 = []; wrapBag(v, vid, 'S', 'storage'); wrapBag(v, vid, 'T', 'treasury'); };   // ★[T1776 ①]
function pend79Flush() { const P = pend79; pend79 = null; if (!P || !P.length) return; const o = H.tag; try { for (const [v, vid, st, k, d, tg] of P) { H.tag = tg; ledAdd.v = v; ledAdd(vid, st, k, d); } } finally { H.tag = o; } }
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
    for (const vid in rec.ser) { const a = rec.ser[vid]; const r = a[a.length - 1]; if (r && r[0] === day) rows.push([+vid].concat(r.slice(1, 9), [fs0[vid] || 0], r.slice(9))); /* ★[T1838] 밭 칸은 10째 자리 그대로 · 그 뒤에 전사 · 짐승 · 포로 나감 */ }
    fs.appendFileSync(DIR + '/t1655-' + ARM + '-' + SEED + '.days.jsonl', JSON.stringify({ day, rows }) + '\n'); } catch (e) { H.err(e); }
}

// ══ [T1679] 칸 생애 · 마을-날 일손 시간 · 곳간 흐름(태그) · 출생 문 줄 ═══════════════════════════════════════════════════
//   켬 = `T1679_OBS=1`(읽기만 · 값 무변 · 호출 스택 라벨 없음). 날마다 줄 하나를 `t1679-<팔>-<시드>.days79.jsonl` 에 덧붙인다:
//   {day, v:[[vid, 선 작물 칸N, 익은 채 남은 칸R, R 의 kg, 몸 농부 수, 몸수확, 몸심음, 김, 물, 방제, 그 밖 일, 인구, 곳간 fe, dP, hunger, gated, 문들, 라벨분(R>0 만), 밭 칸 수(_farmSet)]], f:{vid:{태그:클래스:[들어옴, 나감]}}}
const T79_CLS = (k) => /^(adlay|azuki|foxtail_millet|barnyard_millet|wheat|rice|barley|millet|soybean|sorghum|oat|rye|corn|maize|potato|sweet_potato|buckwheat|bean|pea|raw_grain|food|cooked_food|bread|flour)/.test(k) ? 'g' : /^(fish|salmon|shrimp|crab|oyster|seaweed|squid|clam|eel|dry_|pickle_fish|smoked_fish|trout|carp)/.test(k) ? 'f' : /^(meat|venison|game|smoke_meat|jerky|rabbit|boar|deer)/.test(k) ? 'm' : /^(vegetable|mulberry|herb|nut|acorn|berry|mushroom|fruit|honey|root|chestnut|walnut|forage|wild)/.test(k) ? 'w' : 'x';
const fl79 = {}, vl79 = {}, tk79 = {}, l79 = new Map(), rdm79 = new WeakMap(), kgm79 = new Map();
let dm79 = 0;
function t79flow(vid, fe, k) {
  const tag = H.tag || (curVil ? 'prod' : 'untag');
  const a = fl79[vid] || (fl79[vid] = {}), key = tag + ':' + T79_CLS(k), r = a[key] || (a[key] = [0, 0]);
  if (fe > 0) r[0] += fe; else r[1] -= fe;
  const it = rec.t79.items || (rec.t79.items = {}), ik = tag + '|' + k, q = it[ik] || (it[ik] = [0, 0]); if (fe > 0) q[0] += fe; else q[1] -= fe;
}
H.t79step = (npc, now, x, y) => {
  let s = l79.get(npc.pid); if (!s) { l79.set(npc.pid, { now, x, y }); return; }
  const dt = now - s.now, mv = Math.hypot(x - s.x, y - s.y); s.now = now; s.x = x; s.y = y;
  if (!(dt > 0) || dt > 120000 || cur < 1) return;
  if (!dm79) dm79 = (H.vint && H.vint.dayMs && H.vint.dayMs()) || 600000;
  const l = (npc._lifeAct || '-') + (mv > 0.2 ? '>' : '='), vid = npc.simVillageId, o = vl79[vid] || (vl79[vid] = {});
  o[l] = (o[l] || 0) + dt / (dm79 / 1440);
};
function t79rd(e) { let m = rdm79.get(e); if (!m || m.p !== e.p || m.c !== e.c) { let rd = null; try { rd = Crops.readyDay(e.c, e.p); } catch (er) {} m = { p: e.p, c: e.c, rd: rd == null ? Infinity : rd }; rdm79.set(e, m); } return m; }
function t79kg(c, ft) { const key = c + '|' + ft; let v = kgm79.get(key); if (v === undefined) { v = 0; try { v = +Crops.cellKgAt(c, ft) || 0; } catch (er) {} kgm79.set(key, v); } return v; }
function t79post(vil, npc, k, act, P, cap, b) {
  const vid = vil.dbId, t = tk79[vid] || (tk79[vid] = [0, 0, 0, 0, 0, 0]);   // [몸수확, 몸심음, 김, 물, 방제, 그 밖]
  if (b) { if (act === 'harvest') t[0]++; else if (act === 'sow') t[1]++; else if (act === 'weed') t[2]++; else if (act === 'water') t[3]++; else if (act === 'pest') t[4]++; else t[5]++; }
  if (act === 'harvest' && P && P.e) {
    const e0 = P.e, it = cap && (cap.hold || cap.gran), units = it ? it.u : 0, kgU = +Crops.kgOf(e0.c) || 0;
    let rd = null; try { rd = Crops.readyDay(e0.c, e0.p); } catch (er) {}
    let ck = null; try { ck = Crops.cellKgAt(e0.c, H.vint ? H.vint.fert(vil) : undefined); } catch (er) {}
    rec.t79.h.push([vid, k, e0.c, e0.p, rd, cur, b ? npc.pid : 0, +(units * kgU).toFixed(3), ck == null ? null : +ck.toFixed(3)]);
  }
}
function t79flush(day) {
  if (day < 1) return;
  if (!dm79) dm79 = (H.vint && H.vint.dayMs && H.vint.dayMs()) || 600000;
  const L = (H.allVil && H.allVil()) || [], nB = {};
  if (H.players) for (const p of H.players.values()) if (p && p.simVillageId && p.hp > 0 && p.simJob === 'farmer') nB[p.simVillageId] = (nB[p.simVillageId] || 0) + 1;
  const rows = [], first = rec.day0 === day;
  const stand0 = first ? [] : null;
  for (const x of L) {
    if (!x || !x._crop) continue; const vid = x.dbId;
    let N = 0, R = 0, Rkg = 0, ft; try { ft = H.vint.fert(x); } catch (er) { ft = undefined; }
    for (const [k, e] of x._crop) {
      if (!e) continue; N++; const m = t79rd(e), rp = day >= m.rd;
      if (rp) { R++; Rkg += t79kg(e.c, ft); }
      if (process.env.T1679_CHECK === '1') { rec.t79.check.n++; let r2 = false; try { r2 = !!H.vint.ripe(e, day); } catch (er) {} if (r2 !== rp) rec.t79.check.bad++; }
      if (stand0) stand0.push([vid, k, e.c, e.p, m.rd === Infinity ? null : m.rd]);
    }
    const t = tk79[vid] || [0, 0, 0, 0, 0, 0], ec = x.econ;
    let gate = []; try { gate = global.__T1655E.gate(ec, day); } catch (er) {}
    const dd = (ec && ec._dpDebug) || {};
    let fe = 0; try { fe = +E().fe(ec) || 0; } catch (er) {}
    const lab = (R > 0 && vl79[vid]) ? Object.fromEntries(Object.entries(vl79[vid]).map(([a, b]) => [a, +b.toFixed(1)])) : null;
    rows.push([vid, N, R, +Rkg.toFixed(1), nB[vid] || 0].concat(t, [((ec && ec.npcs) || []).length, +fe.toFixed(1), dd.dP == null ? null : dd.dP, dd.hunger == null ? null : dd.hunger, dd.gated ? 1 : 0, gate, lab, x._farmSet ? x._farmSet.size : 0]));
  }
  if (stand0) rec.t79.stand0 = stand0;
  const f = {}; for (const vid in fl79) { const o = {}; for (const k in fl79[vid]) o[k] = [+fl79[vid][k][0].toFixed(2), +fl79[vid][k][1].toFixed(2)]; f[vid] = o; }
  try { fs.appendFileSync(DIR + '/t1655-' + ARM + '-' + SEED + '.days79.jsonl', JSON.stringify({ day, v: rows, f }) + '\n'); } catch (er) { H.err(er); }
  for (const k in fl79) delete fl79[k]; for (const k in vl79) delete vl79[k]; for (const k in tk79) delete tk79[k];
  if (!rec.t79.flags) { try { rec.t79.flags = global.__T1655E.flags || null; } catch (er) {} }
}
function t79end() {
  const L = (H.allVil && H.allVil()) || [], out = [], day = cur;
  for (const x of L) { if (!x || !x._crop) continue; let ft; try { ft = H.vint.fert(x); } catch (er) { ft = undefined; }
    for (const [k, e] of x._crop) { if (!e) continue; const m = t79rd(e); out.push([x.dbId, k, e.c, e.p, m.rd === Infinity ? null : m.rd, day >= m.rd ? 1 : 0, +t79kg(e.c, ft).toFixed(2)]); } }
  rec.t79.standEnd = out; rec.t79.endDay = day;
}
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) {
    if (cur > 0) { flushDay(cur); if (T79) { try { t79flush(cur); } catch (er) { H.err(er); } } if (H.light) dayLine(cur); t82flush(cur); t90flush(cur); if (cur === 1 || cur === rec.day0) t82knobs(cur); if (cur % (+process.env.T1655_SAVE_EVERY || 100) === 0) { snap(cur); save(); } }
    cur = day; rec.lastDay = day; if (pend79) { try { pend79Flush(); } catch (er) { H.err(er); } } if (rec.day0 == null) { rec.day0 = day; try { const C = require(path.join(ROOT, 'server', 'calendar')); rec.date0 = { day, label: C.labelOf ? C.labelOf(day) : null, date: C.dateOf ? C.dateOf(day) : null, month: Crops.monthOf(day), cal: require(path.join(ROOT, 'server', 'events')).calendarOf(day) }; } catch (e) { rec.date0 = { err: String(e) }; } }
    if (day === 2 || day === 10 || day === 50 || day % 100 === 0) capSample(day);
    if (T90) { try { for (const x of (H.allVil && H.allVil()) || []) if (x && x.econ) t90cls(x.dbId, day); } catch (e) { H.err(e); } }   // ★[T1690] 그날 아침 — 마을 전부
    try { if (Crops.monthOf(day) !== Crops.monthOf(day - 1)) winterCensus(day); } catch (e) { H.err(e); }
  }
  let vid = null;
  try { vid = vidOf(v); if (vid != null) { wrapBag(v, vid, 'S', 'storage'); wrapBag(v, vid, 'T', 'treasury'); } } catch (e) { H.err(e); }
  curVil = v;
  let r; try { r = _t.apply(this, arguments); } finally { curVil = null; }
  try { if (vid != null) {
    let fe = 0; try { fe = +E().fe(v) || 0; } catch (er) {}
    const c = v.counts || {};
    (rec.ser[vid] || (rec.ser[vid] = [])).push([day, (v.npcs || []).length, c.farmer || 0, +fe.toFixed(2), v._deadTot || 0, v._fdDeadTot || 0, v._natDeadTot || 0, v._emigTot || 0, bornN.get(v) || 0, v._warDeadTot || 0, v._wildDeadTot || 0, v._capOutTot || 0]);   // ★[T1838 덧붙임] 끝 셋 = 전사 · 짐승 · 포로 나감 누계(econ 밖 문 · `_deadTot` 에 안 듦 — T1810)
    if ((day - 1) % WIN === 0) (rec.jobs[vid] || (rec.jobs[vid] = {}))[day] = Object.assign({}, c);
  } } catch (e) { H.err(e); }
  return r;
};
process.on('exit', () => { try { flushDay(cur); snap(cur); } catch (e) {} if (T79) { try { t79end(); } catch (e) { H.err(e); } } save(); });
