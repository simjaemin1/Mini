'use strict';
// === 계측/T1573_2026-12-03/t1573-obs.js — T1573 서버 판 곁 관찰기(읽기만 · 세계 무변 · 제품 코드 손 0 · 문턱 0) ===
//   쓰는 법: T1573_OBS=<폴더> T1573_ARM=<팔> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js --make … --vclock
//   존 아이(T577_SEED 가 선 존 프로세스)에서만 선다. env `T1573_OBS` 가 없으면 아무것도 안 건다.
//   마을마다 날마다 곳간(식량등가 FE)의 오르내림을 **쓴 곳별로** 직접 잰다(앞뒤 차 · 새 수 0):
//     body  = 몸이 곳간에 넣은 것(econ `*ToGranary` 앞뒤 FE 차 · 서버 `t1528Src()` 가 비었을 때 = 몸 · 'batch'/'clear' 는 따로)
//     bulk  = 마을 조각(`P.village`) 앞뒤 FE 차 + 먹은 것 + 썩은 것  (= 추상 생산 − 세 + 그 조각의 잡다)
//     eat   = `_foodEaten` 합(그날 끼니)            rot = econ `tickDecay` 앞뒤 FE 차(손실)
//     trI/trO = 장(`P.tradeSteps`) 조각 앞뒤 마을별 FE 차의 양 · 음 몫     cvI/cvO = 대상(`P.caravans`) 조각의 양 · 음 몫
//     tail  = `P.tail` 앞뒤 차 · oth = 하루 FE 변화 − (body+village조각+trade+caravan+tail) = 위에 안 잡힌 나머지(몸 개간 · 건설 등)
//   그 밖: 사람 수 · 직업별 사람 수(`counts`) · 곳간 품목별 생산(`dailyProductionBuf` 를 FE 로) · 굶어 죽음 누계 · 이웃에서 들어온 누계.
//   ★[T1573] 추가: 곳간(`v.storage`) 쓰기를 **낱낱이** 단계 이름표(조각 · 감싼 함수) 아래 적는다 — rec.step[마을][이름표][날] = FE 차 · rec.job = 조각 앞뒤 FE 차 ·
//     rec.ev = 곳간이 거의 빈 마을에 ≥20 FE 가 한 번에 쓰인 사건(스택 첫 몇 줄 · 앞뒤 FE · 바뀐 품목). 읽기만(접근자는 값을 그대로 저장 · 돌려준다).
//   쓰기: <폴더>/t1573-<팔>-<시드>.json(50날마다 · 끝에).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1573_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1573_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1573_ARM || 'x', SEED = process.env.T577_SEED;
const OUT = path.join(DIR, `t1573-${ARM}-${SEED}.json`);
const H = global.__T1573 = { err: (e) => { rec.errN++; if (!rec.err) rec.err = String(e && e.stack || e).slice(0, 500); } };
const Module = require('module');
const SRV_FN = ['_warRationCollect', '_warRationLoad', '_warRationEat', '_warRationLayDownBody', '_warLootAccept', '_warLootLoad', '_warLootPickup', '_t733LootIn',
  '_lifeLootWood', '_lifeLootForage', '_lifeHandsIn', '_lifeCompleteGranary', '_farmGranary', '_t435GranaryDay', 't1455Donate', 't1494Settle', 't1447ChiefRaid', '_t1520Provision',
  '_t1382PreSpawn', '_t1544Spawn', '_xzSpawnBody', '_t720Settle', 'villageFamine', 'noteRescue', 'syncVillagePop', 'syncVillageJobs', 'syncVillageClothes', '_xzDayIn', '_xzDayOut',
  '_t681Flush', '_t681Day', '_t851Sync', '_caravanSyncSweep', '_econDayWar', '_econDayAfter', '_econDayFixture', '_warAfterDaily', '_t476Decide', '_terrGrow', '_oreMineDaily', '_oreFeedback',
  '_t1243Seed', '_t1408SeedNext', '_applyWarFixture', 'refreshAllFishSustain', '_scanEventsDaily', '_t762SyncNewJob', '_lifeDayJobs', '_t1063DayBnd'];
const SNIP_V = `
;(function(){ var H = global.__T1573; if (!H) return; try { H.state = state; H.src = function(){ try { return _t1528Src; } catch (e) { return null; } }; H.hookState(state); } catch (e) { H.err(e); }
  var N = ${JSON.stringify(SRV_FN)}; for (var i = 0; i < N.length; i++) { try { var n = N[i]; var ok = eval('typeof ' + n + ' === "function" && ' + n + '.constructor.name !== "AsyncFunction" && ' + n + '.constructor.name !== "GeneratorFunction"'); if (ok) eval(n + ' = H.wrapFn(' + JSON.stringify(n) + ', ' + n + ')'); else H.skipped.push(n); } catch (e) { H.skipped.push(N[i] + '!' ); } }
})();
`;
const SNIP_D = `
;(function(){ var H = global.__T1573; if (!H) return; try { var f = tickDecay; tickDecay = function(v){ return H.decay(f, this, arguments, v); }; } catch (e) { H.err(e); } })();
`;
const SNIP_C = `
;(function(){ var H = global.__T1573; if (!H) return; try { var f = _caravanTrade; _caravanTrade = function(){ return H.ct(f, this, arguments); }; } catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (/server[\/\\]villages\.js$/.test(filename)) arguments[0] = content + '\n' + SNIP_V;
    else if (/sim[\/\\]economy-sim-v2\.js$/.test(filename)) arguments[0] = content + '\n' + SNIP_D + SNIP_C;
  }
  return _compile.apply(this, arguments);
};
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
const rec = { arm: ARM, seed: SEED, errN: 0, err: null, lastDay: 0, vil: {}, day: {} };
const r2 = (x) => Math.round(x * 100) / 100;
const feOf = (e) => { try { return +V1.totalFoodEquivalent(e) || 0; } catch (x) { return 0; } };
const KEYS = ['pop', 'fe', 'feA', 'eat', 'rot', 'body', 'bodyB', 'bulk', 'trI', 'trO', 'cvI', 'cvO', 'tail', 'oth', 'fd', 'imp', 'pF', 'pFish', 'pMeat', 'pFor'];
function rowOf(e) {
  const vil = H.state && H.state.byEcon && H.state.byEcon.get(e);
  const id = vil && vil.dbId != null ? String(vil.dbId) : null; if (id == null) return null;
  let r = rec.day[id];
  if (!r) { r = rec.day[id] = { name: vil.name, cnt: {} }; for (const k of KEYS) r[k] = []; rec.vil[id] = { name: vil.name }; }
  return r;
}
let DAY = 0, inW = 0, IN = 0;
const add = (r, k, d, x) => { r[k][d] = r2((r[k][d] || 0) + x); };
// ===================== [T1573] 곳간 쓰기 낱낱이 =====================
rec.step = {}; rec.job = {}; rec.ev = []; rec.hooked = 0; rec.evDropped = 0;
H.skipped = []; rec.skipped = H.skipped;
const LAB = [];                                  // 이름표 쌓기(가장 안쪽이 끝)
const labelNow = () => (LAB.length ? LAB[LAB.length - 1] : 'ambient');
const dayNow = () => { try { const d = H.state && H.state.world && H.state.world.day; return d != null ? (d | 0) : DAY; } catch (e) { return DAY; } };
const idOf = (e) => { const vil = H.state && H.state.byEcon && H.state.byEcon.get(e); return vil && vil.dbId != null ? String(vil.dbId) : null; };
function stepAdd(coll, e, lab, d, x) {
  const id = idOf(e); if (id == null || !x) return;
  const A = coll[id] || (coll[id] = {}); const B = A[lab] || (A[lab] = {}); B[d] = r2((B[d] || 0) + x);
}
function stackOf() {
  const o = new Error().stack.split('\n').slice(2); const out = [];
  for (const l of o) { if (l.indexOf('t1573-obs') >= 0) continue; const m = l.match(/\(?([^()\s]+?):(\d+):\d+\)?\s*$/); if (!m) continue; const fn = (l.match(/at (\S+) \(/) || [])[1] || '';
    out.push(fn + '@' + m[1].replace(ROOT, '').replace(/^[\/\\]/, '') + ':' + m[2]); if (out.length >= 7) break; }
  return out;
}
const FPER = new Map();
function foodPer(r) {   // 이 품목 1 단위 = 몇 FE (식량 아니면 0)
  let f = FPER.get(r); if (f !== undefined) return f;
  try { f = +V1.totalFoodEquivalent({ storage: { food: 0, fish: 0, meat: 0, cooked_food: 0, [r]: 1 }, npcs: [], counts: {} }) || 0; } catch (x) { f = 0; }
  FPER.set(r, f); return f;
}
function onWrite(e, key, o, n) {
  const f = foodPer(key); if (!f) return;
  const dFE = ((+n || 0) - (+o || 0)) * f; if (!dFE) return;
  const lab = labelNow(), d = dayNow();
  stepAdd(rec.step, e, lab, d, dFE);
  if (dFE >= 20) {   // 곳간이 거의 빈 마을에 한 번에 든 것 = 기록(읽기만 · 문턱은 기록 거름망일 뿐 세계 무변)
    let fe1 = 0; try { fe1 = feOf(e); } catch (x) {}
    if (fe1 - dFE < 5) {
      if (rec.ev.length >= 1500) { rec.evDropped++; return; }
      const vil = H.state && H.state.byEcon && H.state.byEcon.get(e);
      rec.ev.push({ day: d, vid: idOf(e), name: vil && vil.name, lab: LAB.slice(-3).join('>') || 'ambient', key, units: r2((+n || 0) - (+o || 0)), dFE: r2(dFE), fe0: r2(fe1 - dFE), fe1: r2(fe1), stack: stackOf(), kind: 'write' });
    }
  }
}
const HOOKED = new WeakMap();   // storage 객체 -> 이미 건 키 집합
function hookStorage(e, st) {
  if (!st || typeof st !== 'object') return;
  let set = HOOKED.get(st); if (!set) { set = new Set(); HOOKED.set(st, set); }
  for (const k of Object.keys(st)) {
    if (set.has(k)) continue;
    const ds = Object.getOwnPropertyDescriptor(st, k);
    if (!ds || !('value' in ds) || !ds.configurable) continue;
    set.add(k);
    if (!foodPer(k)) continue;   // 식량 아닌 품목은 안 건다
    let val = ds.value;
    try {
      Object.defineProperty(st, k, { enumerable: ds.enumerable, configurable: true,
        get() { return val; },
        set(nv) { const o = val; val = nv; try { onWrite(e, k, o, nv); } catch (x) { H.err(x); } } });
      rec.hooked++;
    } catch (x) { H.err(x); }
  }
}
const HV = new WeakSet();
function hookVillage(e) {
  if (!e || typeof e !== 'object') return;
  try {
    if (!HV.has(e)) {
      HV.add(e);
      const ds = Object.getOwnPropertyDescriptor(e, 'storage');
      if (ds && 'value' in ds && ds.configurable) {
        let cur = ds.value;
        Object.defineProperty(e, 'storage', { enumerable: ds.enumerable, configurable: true,
          get() { return cur; },
          set(nv) {
            const o = cur; cur = nv;
            try {
              let a = 0, b = 0; try { a = V1.totalFoodEquivalent({ storage: o, npcs: [], counts: {} }); b = V1.totalFoodEquivalent({ storage: nv, npcs: [], counts: {} }); } catch (x) {}
              stepAdd(rec.step, e, labelNow() + '#replaceStorage', dayNow(), b - a);
              if (b - a >= 20 && a < 5 && rec.ev.length < 1500) { const vil = H.state && H.state.byEcon && H.state.byEcon.get(e); rec.ev.push({ day: dayNow(), vid: idOf(e), name: vil && vil.name, lab: LAB.slice(-3).join('>') || 'ambient', key: '(storage replaced)', units: 0, dFE: r2(b - a), fe0: r2(a), fe1: r2(b), stack: stackOf(), kind: 'replace' }); }
              hookStorage(e, nv);
            } catch (x) { H.err(x); }
          } });
      }
    }
    hookStorage(e, e.storage);
  } catch (x) { H.err(x); }
}
H.hookVillage = hookVillage;
// 감싼 함수 · 조각 → 이름표 쌓기
H.wrapFn = function (name, f) {
  const w = function () { LAB.push(name); try { return f.apply(this, arguments); } finally { LAB.pop(); } };
  try { Object.defineProperty(w, 'name', { value: f.name }); } catch (x) {}
  return w;
};
const WRAPPED = new Set();
function wrapExports(M, tag, re) {
  for (const k of Object.keys(M)) {
    const f = M[k];
    if (typeof f !== 'function' || !re.test(k)) continue;
    if (/^(totalFoodEquivalent|storageFoodEquivalent)/.test(k)) continue;
    if (k === 'tickVillage' || k === 'tickWorldV2Parts' || k === 'tickDecay' || /ToGranary$/.test(k)) continue;   // 아래서 따로 감쌈
    try { M[k] = H.wrapFn(tag + '.' + k, f); WRAPPED.add(tag + '.' + k); } catch (x) { H.skipped.push(tag + '.' + k + '!'); }
  }
}
const RE_EXP = /Ration|Relief|Gift|Migrat|Found|Spawn|Aid|Famine|Donat|Immigr|Seed|Supply|Trade|Caravan|Birth|Recover|Evacu|Death|Heir|Inherit|Treasury|Granary|Provision|Charity|Hunger|Starv|Loot|Raid|Rescue|Settle|Preserve|Cook|Tax|Tribute|Vault|Sweep|Shock|Disaster/;
wrapExports(V1, 'V1', RE_EXP); wrapExports(V2, 'V2', RE_EXP);
rec.wrapped = [...WRAPPED];
// 하루 조각(job) — state.tickJobs 에 담기는 조각마다 이름표 + 앞뒤 FE 차(모든 마을)
H.wrapJobs = function (J) {
  if (!Array.isArray(J)) return J;
  for (const j of J) {
    if (!j || typeof j.f !== 'function' || j._w1573) continue;
    const f = j.f, nm = 'J:' + j.n + (j.s ? ':' + j.s : '');
    j._w1573 = 1;
    j.f = function () {
      const vs = worldVs(H.state && H.state.world).slice(); const s0 = new Array(vs.length);
      for (let i = 0; i < vs.length; i++) { try { hookVillage(vs[i]); } catch (x) {} s0[i] = feOf(vs[i]); }
      LAB.push(nm); let r;
      try { r = f.apply(this, arguments); } finally { LAB.pop(); }
      try {
        const d = dayNow();
        for (let i = 0; i < vs.length; i++) { const v = vs[i]; hookVillage(v); const dd = feOf(v) - s0[i];
          if (dd) { stepAdd(rec.job, v, nm, d, dd);
            if (dd >= 90 && s0[i] < 5 && rec.ev.length < 1500) { const vil = H.state.byEcon && H.state.byEcon.get(v); rec.ev.push({ day: d, vid: idOf(v), name: vil && vil.name, lab: nm, key: '(job FE delta)', units: 0, dFE: r2(dd), fe0: r2(s0[i]), fe1: r2(s0[i] + dd), stack: [], kind: 'job' }); } } }
      } catch (x) { H.err(x); }
      return r;
    };
  }
  return J;
};
// ---- 캐러밴 도착 정산(`_caravanTrade`) · 출발 장부 — +100 의 손 · 짐 찾기(읽기만) ----
rec.ct = []; rec.dep = {}; const SEEN = new WeakSet();
H.ct = function (f, self, args) {
  const c = args[1]; let to = null, from = null, a0 = 0, b0 = 0;
  try { to = c && c.to; from = c && c.from; a0 = feOf(to); b0 = feOf(from); } catch (x) {}
  LAB.push('V2._caravanTrade'); let r;
  try { r = f.apply(self, args); } finally { LAB.pop(); }
  try {
    const a1 = feOf(to), b1 = feOf(from);
    if (a1 - a0 >= 20 && a0 < 5 && rec.ct.length < 3000) {
      const ks = {}; for (const k of Object.keys(c)) { const v = c[k]; if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') ks[k] = v; }
      rec.ct.push({ day: dayNow(), vid: idOf(to), name: to && to.name, fromName: from && from.name, fromVid: idOf(from), toFE0: r2(a0), toFE1: r2(a1), fromFE0: r2(b0), fromFE1: r2(b1), delivered: r2(+args[3] || 0), loss: r2(+args[4] || 0), c: ks, dep: rec.dep[c.id] || null });
    }
  } catch (x) { H.err(x); }
  return r;
};
function scanDeparts(world) {
  try { for (const c of (world.caravans || [])) { if (!c || SEEN.has(c)) continue; SEEN.add(c);
    if (rec.dep[c.id] == null) rec.dep[c.id] = { day: dayNow(), from: c.from && c.from.name, to: c.to && c.to.name, res: c.giveRes, amt: r2(+c.giveAmt || 0), res2: c.giveRes2 || null, amt2: r2(+c.giveAmt2 || 0), fromFEafter: r2(feOf(c.from)), toFE: r2(feOf(c.to)), lab: labelNow() }; } } catch (x) { H.err(x); }
}
H.hookState = function (st) {
  let cur = st.tickJobs; const ds = Object.getOwnPropertyDescriptor(st, 'tickJobs');
  if (ds && !('value' in ds)) return;
  Object.defineProperty(st, 'tickJobs', { enumerable: true, configurable: true, get() { return cur; }, set(v) { cur = H.wrapJobs(v); } });
  if (cur) H.wrapJobs(cur);
};
// ---- 몸 곳간 입구(econ *ToGranary) ----
for (const fn of ['harvestToGranary', 'forageToGranary', 'woodToGranary', 'fishToGranary', 'huntToGranary', 'mineToGranary', 'actToGranary']) {
  const f = V1[fn]; if (typeof f !== 'function') continue;
  V1[fn] = function (e) {
    if (inW) return f.apply(this, arguments);
    LAB.push('V1.' + fn); inW++; let fe0 = 0; try { fe0 = feOf(e); } catch (x) {}
    let r; try { r = f.apply(this, arguments); } finally { inW--; LAB.pop(); }
    try { const row = rowOf(e); if (row && DAY > 0) { const s = H.src && H.src(); const dd = feOf(e) - fe0; add(row, s ? 'bodyB' : 'body', DAY, dd); if (IN) { row._bin = row._bin || []; row._bin[DAY] = (row._bin[DAY] || 0) + dd; } } } catch (x) { H.err(x); }
    return r;
  };
}
// ---- 썩음 ----
H.decay = function (f, self, args, v) {
  const fe0 = feOf(v); let r; LAB.push('V2.tickDecay');
  try { r = f.apply(self, args); } finally { LAB.pop(); try { const row = rowOf(v); if (row && DAY > 0) add(row, 'rot', DAY, fe0 - feOf(v)); } catch (x) { H.err(x); } }
  return r;
};
// ---- 마을 틱: 끼니 · 생산 ----
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  hookVillage(v); LAB.push('V1.tickVillage');
  DAY = day; if (day !== rec.lastDay) { if (rec.lastDay > 0 && rec.lastDay % 50 === 0) save(); rec.lastDay = day; }
  let r; try { r = _t.apply(this, arguments); } finally { LAB.pop(); }
  try {
    const row = rowOf(v);
    if (row) {
      let eat = 0; const fe = v._foodEaten; if (fe) for (const k in fe) eat += +fe[k] || 0;
      row.eat[day] = r2(eat); row.pop[day] = (v.npcs || []).length; row.fd[day] = v._fdDeadTot || 0;
      row.imp[day] = r2((v.tradeStats && v.tradeStats.foodImported) || 0);
      const pb = v.dailyProductionBuf || {}, F = (o) => { try { return +V1.totalFoodProductionEquivalent(o, v) || 0; } catch (x) { return 0; } };
      row.pF[day] = r2(F({ food: pb.food || 0 })); row.pFish[day] = r2(F({ fish: pb.fish || 0 })); row.pMeat[day] = r2(F({ meat: pb.meat || 0 }));
      const o = Object.assign({}, pb); delete o.food; delete o.fish; delete o.meat; row.pFor[day] = r2(F(o));
      if (day % 5 === 0 || (day >= 170 && day <= 280)) row.cnt[day] = Object.assign({}, v.counts || {});
    }
  } catch (e) { H.err(e); }
  return r;
};
// ---- 조각(마을 · 장 · 대상 · 꼬리) 앞뒤 마을별 FE ----
const worldVs = (w) => (w && w.villages) || [];
const snap = (w) => { const m = new Map(); for (const v of worldVs(w)) m.set(v, feOf(v)); return m; };
function diffInto(w, s0, kPos, kNeg) {
  for (const v of worldVs(w)) { const a = s0.get(v); if (a == null) continue; const d = feOf(v) - a; if (!d) continue; const row = rowOf(v); if (!row || DAY <= 0) continue; if (kNeg) add(row, d > 0 ? kPos : kNeg, DAY, d > 0 ? d : -d); else add(row, kPos, DAY, d); }
}
const lastFeA = new Map();
const _P = V2.tickWorldV2Parts;
V2.tickWorldV2Parts = function (world) {
  const P = _P.apply(this, arguments);
  const vil = P.village, trs = P.tradeSteps, trd = P.trade, car = P.caravans, tail = P.tail;
  P.village = function (v) {
    const row = rowOf(v), fe0 = feOf(v), d0 = world.day;
    // 어제 이 마을 조각 앞 FE(feA)에서 오늘 조각 앞 FE 까지 = 하루 변화 · oth 는 아래서 닫는다
    const prev = lastFeA.get(v);
    if (row && prev != null && d0 > 1) { row._chg = row._chg || []; row._chg[d0 - 1] = fe0 - prev; }
    if (row) row.feA[d0] = r2(fe0);
    lastFeA.set(v, fe0);
    let r; IN++; try { r = vil.apply(this, arguments); } finally { IN--;
      try { const row2 = rowOf(v); if (row2) { row2.fe[d0] = r2(feOf(v)); const e = row2.eat[d0] || 0, ro = row2.rot[d0] || 0; const bi = (row2._bin && row2._bin[d0]) || 0; row2.bulk[d0] = r2(feOf(v) - fe0 + e + ro - bi); row2._bi = row2._bi || []; row2._bi[d0] = bi; row2._vil = row2._vil || []; row2._vil[d0] = feOf(v) - fe0; } } catch (x) { H.err(x); }
    }
    return r;
  };
  if (typeof trs === 'function') P.tradeSteps = function () {
    const g = trs.apply(this, arguments); let s0 = null; const nx = g.next.bind(g);
    g.next = function () { if (!s0) s0 = snap(world); LAB.push('P.tradeSteps'); let r; try { r = nx.apply(null, arguments); } finally { LAB.pop(); } if (r && r.done) { try { scanDeparts(world); diffInto(world, s0, 'trI', 'trO'); } catch (x) { H.err(x); } } return r; };
    return g;
  };
  if (typeof trd === 'function') P.trade = function () { const s0 = snap(world); const r = trd.apply(this, arguments); diffInto(world, s0, 'trI', 'trO'); return r; };
  P.caravans = function () { const s0 = snap(world); const r = car.apply(this, arguments); try { diffInto(world, s0, 'cvI', 'cvO'); } catch (x) { H.err(x); } return r; };
  P.tail = function () { const s0 = snap(world); const r = tail.apply(this, arguments); try { diffInto(world, s0, 'tail'); } catch (x) { H.err(x); } return r; };
  for (const k of ['head', 'village', 'trade', 'caravans', 'tail']) { if (typeof P[k] === 'function') { const g = H.wrapFn('P.' + k, P[k]); P[k] = function () { const r = g.apply(this, arguments); scanDeparts(world); return r; }; } }
  return P;
};
function save() {
  try {
    // oth = 하루 변화(조각 앞 → 다음 날 조각 앞) − (몸 + 마을조각 + 장 + 대상 + 꼬리)
    for (const id in rec.day) { const r = rec.day[id]; if (!r._chg) continue; for (let d = 1; d < r._chg.length; d++) { if (r._chg[d] == null) continue; const g = (k) => r[k][d] || 0; r.oth[d] = r2(r._chg[d] - (g('body') + g('bodyB') - ((r._bi && r._bi[d]) || 0) + (r._vil[d] || 0) + g('trI') - g('trO') + g('cvI') - g('cvO') + g('tail'))); } }
    const o = JSON.parse(JSON.stringify(rec, (k, v) => (k === '_chg' || k === '_vil' || k === '_bin' || k === '_bi') ? undefined : v));
    fs.writeFileSync(OUT, JSON.stringify(o));
  } catch (e) {}
}
process.on('exit', () => { save(); });
