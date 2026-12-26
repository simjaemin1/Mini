// @harness-only
// [T1709 관찰기 — 읽기만 · 세계 0 · 주사위 0] 랩 t17(`scripts/t17-metrics.js`) 앞에 `node -r` 로 싣는다. `T1709_OUT=<파일>` 이 있을 때만 깬다.
//   econ `tickVillage`(내보낸 칸 — v2 가 `v1.tickVillage` 로 부른다 · `sim/economy-sim-v2.js` 3240)를 한 겹 감싸 틱 앞뒤를 읽는다.
//   마을 구조에 아무것도 쓰지 않는다(이 파일의 상태는 WeakMap · 바깥 배열뿐) · econ 이 그 틱에 이미 써 둔 칸과 내보낸 읽기 함수만.
//   마을-날 한 칸(틱 하나):
//     n0 · n1   = 틱 앞 · 뒤 명부 수
//     ds        = 식의 죽음(`_deadTot − _fdDeadTot − _natDeadTot` 의 틱 앞뒤 차 — `economy-sim.js` 6734 고리만 이 칸을 올린다)
//     df · dn   = 굶음(`_fdDeadTot` 차 — T1074 ④ 6764 · T1197 몸 길 1812) · 늙음(`_natDeadTot` 차 — t1206Day 1902)
//     dw        = 싸움(틱 앞 `_t1206Due` — 전쟁 `war-core _warRemoveNpc` · 행상 `killTrader` · `_t1431Fell` · 호위 `_killWarriors` 가 한 사람씩 적고 이 틱 6780 이 묻는다)
//     dww       = 그 가운데 전쟁(`_warDeadTot` 차 — 틱 밖에서 오르므로 지난 틱 뒤 ~ 이 틱 앞)
//     de · b    = 떠남(`_emigTot` 차) · 출생(틱 뒤 명부에 새로 선 사람 — 틱 안에서 명부에 들어오는 길은 6703 출생 하나)
//     fd        = 곳간 먹을 것 며칠치 = `totalFoodEquivalent(v)` ÷ (n1 × `DAILY_FOOD_CONSUMPTION`)(틱 뒤)
//     fc · cs   = 땔감 충당 `_fuelCov`(6507) · 추위 `_coldStress`
//     st        = 굶는 사람 수(`foodDebtOf(v).starving` — 빚 > 14)
//     K · ks · kp · kf = `_dpDebug.K` · `_kDbg.slot` · `.prod` · `.fuel`
//     lg · hl · hp · pr · ne · dp = `_dpDebug` 의 logi(T1074 켬 = 음수는 min(자리 · 땔감) K 로 다시 셈 6610) · health · happy · prestige · `_natExp` · dP(상한 앞)
//     ac        = 틱 뒤 빚 `_dPAccum` · gt · rr = 출생 문 `_t1297Gate` · `_t1306R`
//   끝에 `<T1709_OUT>`(JSON): { cols, names, days, v:[마을마다 {칸: []}] , knobs }
'use strict';
if (process.env.T1709_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = path.join(__dirname, '..', '..', '..');
  const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
  const F = ['day', 'n0', 'n1', 'ds', 'df', 'dn', 'dw', 'dww', 'de', 'b', 'fd', 'fc', 'cs', 'st', 'K', 'ks', 'kp', 'kf', 'lg', 'hl', 'hp', 'pr', 'ne', 'dp', 'ac', 'gt', 'rr'];
  const idx = new Map(); const rows = [];   // 마을 객체 → 번호
  const names = [];
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const sTot = (v) => (+v._deadTot || 0) - (+v._fdDeadTot || 0) - (+v._natDeadTot || 0);
  const tv = V1.tickVillage;
  V1.tickVillage = function (v, day) {
    let pre = null;
    try {
      pre = { n0: v.npcs ? v.npcs.length : 0, set: new Set(v.npcs || []), s: sTot(v), f: +v._fdDeadTot || 0, nt: +v._natDeadTot || 0,
        dw: +v._t1206Due || 0, ww: +v._warDeadTot || 0, e: +v._emigTot || 0 };
    } catch (e) { pre = null; }
    const out = tv.apply(this, arguments);
    try {
      if (pre) {
        let i = idx.get(v); if (i === undefined) { i = rows.length; idx.set(v, i); names.push(v.name); const o = {}; for (const f of F) o[f] = []; rows.push(o); }
        const o = rows[i], a = v.npcs || [], n1 = a.length;
        let b = 0; for (const p of a) if (!pre.set.has(p)) b++;
        const kd = v._kDbg || {}, dd = v._dpDebug || {};
        let fd = null, st = null;
        try { fd = n1 > 0 ? V1.totalFoodEquivalent(v) / (n1 * V1.DAILY_FOOD_CONSUMPTION) : null; } catch (e) {}
        try { st = V1.foodDebtOf ? V1.foodDebtOf(v).starving : null; } catch (e) {}
        const val = { day: day | 0, n0: pre.n0, n1, ds: sTot(v) - pre.s, df: (+v._fdDeadTot || 0) - pre.f, dn: (+v._natDeadTot || 0) - pre.nt,
          dw: pre.dw, dww: (+v._warDeadTot || 0) - pre.ww, de: (+v._emigTot || 0) - pre.e, b,
          fd: fd == null ? null : Math.round(fd * 10) / 10, fc: r3(+v._fuelCov), cs: r3(+v._coldStress || 0), st,
          K: r3(+dd.K), ks: r3(+kd.slot), kp: r3(+kd.prod), kf: r3(+kd.fuel), lg: r3(+dd.logi), hl: r3(+dd.health), hp: r3(+dd.happy), pr: r3(+dd.prestige),
          ne: r3(+v._natExp), dp: r3(+dd.dP), ac: r3(+v._dPAccum), gt: v._t1297Gate == null ? null : +v._t1297Gate, rr: v._t1306R == null ? null : r3(+v._t1306R) };
        for (const f of F) o[f].push(val[f]);
      }
    } catch (e) {}
    return out;
  };
  const KN = ['T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1457_NO_K_DEATH', 'T1074_FOOD_DEBT', 'T1206_NAT_DEATH', 'T924_DEBT_CAP', 'T1373_HOME_CAP', 'T1149_WINTER', 'T1555_BIRTH_SCALE'];
  process.on('exit', () => {
    const env = {}; for (const k of KN) env[k] = process.env[k] == null ? null : process.env[k];
    const mod = {}; for (const k of ['T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1074_FOOD_DEBT', 'T1373_HOME_CAP']) mod[k] = V1[k] === undefined ? null : V1[k];
    try { fs.writeFileSync(process.env.T1709_OUT, JSON.stringify({ cols: F, names, v: rows, knobs: { env, econ: mod } })); } catch (e) { console.error('[T1709] 쓰기 실패', e.message); }
  });
}
