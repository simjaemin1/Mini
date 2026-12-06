// @harness-only
// [T1685 덧 관찰기 — 읽기만 · 세계 0 · 주사위 0] t1644obs 뒤에 싣는다(NODE_OPTIONS --require · `T577_OUT` 이 있을 때만 깬다).
//   econ 장부 `scanDay` 뒤(t1644obs 와 같은 자리) 마을마다 하루 한 줄 — 마을 구조에 아무것도 쓰지 않고 econ 이 그날 이미 써 둔 칸만 읽는다.
//   · 출생 문: gate = `v._t1297Gate`(문턱 밑이면 1 · `economy-sim.js` 6663) · r = `v._t1306R`(그날 늘림에 곱한 몫 0 ~ 1 · `t1306GradeDP` 2677 —
//       늘림이 0 이하인 날은 함수가 1 로 둔다). 문 끔 판에서는 둘 다 안 선다(null).
//   · 땔감 칸의 뿌리(`economy-sim.js` 6579 ~ 6582 — woodCapFlow = min(나무꾼 자리 × 0.9 × 숲, 숲 재생) + 볏짚 + 수입 EMA + 곳간 목재 ÷ 90):
//       ws = 곳간 목재(`storage.wood` · 그날 끝) · wc = 그날 쓴 목재(`_consDay.wood` — 땔감 6505 + 집 · 보수 · 노 …) ·
//       wi = 그날 들어온 목재(순) = ws − 어제 ws + wc · wl = 숲(`land.wood` 0 ~ 1) · wsu = 숲 재생(`land.woodSustain`) ·
//       wie = 수입 EMA(`_woodImportEMA`) · lj = 나무꾼 수(`counts.lumberjack`) · fc = 땔감 충당(`_fuelCov` 0 ~ 1 · 6507) · fk = 땔감 K(`_fuelKema`).
//   · 문 자리(dP 부호와 무관 · 날마다): q = 곳간 ÷ 문턱 곳간(`totalFoodEquivalent(v)` ÷ ((`t1159HomeN(v)` + 1) × `DAILY_FOOD_CONSUMPTION` × `t1297NeedDays(day, v)`) —
//       `t1306GradeDP` 2677 이 dP > 0 인 날 곱하는 몫과 같은 식 · 1 로 자르지 않음) · nd = 문턱 날 수 · dp = 그날 문 뒤 dP(`_dpDebug.dP` · 상한 전) ·
//       acc = 그날 끝 빚 `_dPAccum` · hg = 집 문 `_dpDebug.gated`. econ 이 내보낸 함수를 읽기만 부른다(곳간 · 세계에 안 쓴다).
//       ※ r · gate 는 dP ≤ 0 인 날 1 · 0 으로 다시 선다(2677) — 식의 죽음 날(빚 ≤ −1)은 r 이 늘 1 이라 문 자리를 못 본다 → q 로 본다.
//   · 땔감 K 칸 나누기(뒤에 표 기계가): jc = `jobCapacity(v).lumberjack`(6579 가 곱하는 나무꾼 자리 · 내보낸 함수 읽기만) · cs = `_coldStress` · sm = 제련공 수(6471 smith+weaponsmith+armorsmith).
//   · `T1685X_OFF=1` 이면 이 관찰기는 아무것도 안 한다(세계 무접촉 맞대 판용).
//   · 판이 읽은 손잡이 값: 첫 scanDay 에 한 줄 `[T1685 손잡이] …` 를 판 로그에 찍는다(env + econ 모듈이 읽은 값).
//   끝 · 30날마다 `<T577_OUT>.t1685.json`: { cols, names, days[], v:[마을마다 {gate,r,ws,wc,wi,wl,wsu,wie,lj,fc,fk}], knobs }
'use strict';
if (process.env.T577_OUT && process.env.T1685X_OFF !== '1') {
  const path = require('path'), fs = require('fs');
  const ROOT = process.env.T1404_ROOT || process.cwd(), OUT = process.env.T577_OUT;
  const Ev = require(path.join(ROOT, 'server', 'events'));
  const F = ['gate', 'r', 'q', 'nd', 'dp', 'acc', 'hg', 'ws', 'wc', 'wi', 'wl', 'wsu', 'wie', 'lj', 'fc', 'fk', 'jc', 'cs', 'sm'];
  const KN = ['T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T400_BUILD_ACT', 'T315_MAPBEDS', 'T627_TRIP_DAY', 'VILLAGE_NPC_CAP', 'VILLAGE_CARAVAN_MAX', 'T745_VCLOCK',
    'T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1404_RAID_LURK', 'T1460_DEN_LAND', 'T1331_BEAST_BODY', 'T1641_LEAVE_MBMC', 'T1533_LOOT_TOOLS', 'T1373_HOME_CAP', 'T1135_FUEL_EQ'];
  const X = { names: null, days: [], v: null, knobs: null };
  let prevWs = null, lastDay = -1;
  const r2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
  const knobs = () => {
    const env = {}; for (const k of KN) env[k] = process.env[k] == null ? null : process.env[k];
    const mod = {}; try { const m = require.cache[path.join(ROOT, 'sim', 'economy-sim.js')]; const E = m && m.exports; if (E) for (const k of ['T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1373_HOME_CAP']) mod[k] = E[k] === undefined ? null : E[k]; } catch (e) {}
    return { env, econ: mod };
  };
  let E = null; const econ = () => { if (!E) { const m = require.cache[path.join(ROOT, 'sim', 'economy-sim.js')]; E = m && m.exports; } return E; };
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const row = (world, day) => {
    const V = world.villages; if (!V) return;
    if (!X.knobs) { X.knobs = knobs(); try { console.log('[T1685 손잡이] ' + JSON.stringify(X.knobs)); } catch (e) {} }
    const ws = V.map((v) => +((v.storage && v.storage.wood) || 0));
    if (!X.v) { X.names = V.map((v) => v.name); X.v = V.map(() => { const o = {}; for (const f of F) o[f] = []; return o; }); }
    X.days.push(day);
    for (let i = 0; i < V.length; i++) {
      const v = V[i], o = X.v[i]; if (!o) continue;
      const wc = +((v._consDay && v._consDay.wood) || 0);
      o.gate.push(v._t1297Gate == null ? null : +v._t1297Gate); o.r.push(v._t1306R == null ? null : r2(+v._t1306R));
      let q = null, nd = null; try { const M = econ(); if (M) { nd = M.t1297NeedDays(day, v); const need = (M.t1159HomeN(v) + 1) * M.DAILY_FOOD_CONSUMPTION * nd; q = need > 0 ? M.totalFoodEquivalent(v) / need : null; } } catch (e) {}
      const dd = v._dpDebug || {};
      o.q.push(r3(q)); o.nd.push(nd == null ? null : Math.round(nd)); o.dp.push(r3(+dd.dP)); o.acc.push(r3(+v._dPAccum)); o.hg.push(dd.gated ? 1 : 0);
      o.ws.push(r2(ws[i])); o.wc.push(r2(wc)); o.wi.push(prevWs ? r2(ws[i] - (prevWs[i] || 0) + wc) : null);
      const L = v.land || {};
      o.wl.push(r2(+L.wood)); o.wsu.push(L.woodSustain == null ? null : r2(+L.woodSustain)); o.wie.push(r2(+v._woodImportEMA));
      o.lj.push((v.counts && +v.counts.lumberjack) || 0); o.fc.push(r2(+v._fuelCov)); o.fk.push(r2(+v._fuelKema));
      let jc = null; try { const M = econ(); if (M && M.jobCapacity) jc = +M.jobCapacity(v).lumberjack; } catch (e) {}
      const c = v.counts || {}; o.jc.push(jc); o.cs.push(r3(+v._coldStress || 0)); o.sm.push((+c.smith || 0) + (+c.weaponsmith || 0) + (+c.armorsmith || 0));
    }
    prevWs = ws;
  };
  const dump = () => {
    try { fs.writeFileSync(OUT + '.t1685.json', JSON.stringify({ cols: { v: F }, names: X.names, days: X.days, v: X.v, knobs: X.knobs, lastDay })); } catch (e) {}
  };
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
    Lg.scanDay = function (world, day) {
      const r = sd.apply(this, arguments);
      try { if ((day | 0) !== lastDay) { lastDay = day | 0; row(world, lastDay); if (lastDay % 30 === 0) dump(); } } catch (e) {}
      return r;
    };
    return Lg;
  };
  process.on('exit', () => dump());
}
