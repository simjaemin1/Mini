// (@regress 없음 — 계측 훅 · 러너 밖 · T1719 · 판정 0 · 제품 무접촉)
// === scripts/t1719-observe.cjs — 출생을 줄이는 장치가 마을-날마다 얼마나 깎았나 · 먹일 수 없는 출생 · 1인 먹을 것 흐름 ===
//   `T1719_OBS_OUT=<파일> node -r ./scripts/t1719-observe.cjs scripts/t17-metrics.js 800 1020`
//   세계에 쓰지 않는다. econ 이 이미 남기는 칸(`_dpDebug` · `_kDbg` · `_natExp` · `_t1306R` · `_t1641B` · `_emigTot` · `_dPAccum`)과
//   마을 틱 앞뒤의 사람 · 들여옴 누적 · 그날 생산(`dailyProductionBuf`)만 읽는다. 내보냄은 그날 떠난 캐러밴의 먹을 것 짐.
//   랩엔 걷기 호스트(`world.t1075Emigrate`)가 없어 실제 떠남은 0 — 식이 원한 떠남(T1641 q* · T1134 압력 `_emigLost`)을 같이 적는다.
//   한 마을-날 = 한 줄(COLS). 끝에 JSON { meta, cols, rows, vill }.
'use strict';
const OUT = process.env.T1719_OBS_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V1F = path.join(ROOT, 'sim', 'economy-sim.js'), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
  const R4 = (x) => (Number.isFinite(+x) ? +(+x).toPrecision(5) : null);
  const COLS = ['d', 'vi', 'N0', 'N1', 'born', 'K', 'slot', 'prod', 'fuel', 'logi', 'nat', 'hunger', 'health', 'happy', 'prest', 'gated', 'dP', 't1306R', 't1641B',
    'housing', 'beds', 'FE', 'prodFE', 'impFE', 'expFE', 'acc0', 'acc1', 'emig', 'fdDead', 'q1641', 'emigLost', 'starveN', 'debtN', 'cntF', 'capF', 'H', 'hous2', 'jFarm', 'jFish', 'jLumb', 'jMine', 'fuelCov', 'slotRaw', 'prodRaw', 'fuelRaw', 'prodNow', 'fuelNow', 'jHunt', 'jForage', 'capFarm', 'capFish', 'capHunt', 'capForage', 'capLumb', 'prodMarg', 'freeF', 'd1', 'prodFull', 'pFarm', 'pFishRaw', 'pFish', 'pHunt', 'pForRaw', 'pFor', 'pShare', 'cfF', 'cfFi', 'cfH', 'cfFo', 'eaten', 'aGrain', 'aGrainBy', 'aFish', 'aSea', 'aMeat', 'aForage', 'aAcorn', 'aOther', 'kReal', 'dA', 'dCnt', 'dCap', 'dImp', 'dN', 'hAct', 'hCell', 'tImp', 'tFarm', 'tFish', 'tHunt', 'tFor', 'tNew', 'tK'];
  const rows = [], meta = { flags: {} }, vill = [], VI = new Map(), BD = new WeakMap(), DEATHS = [];
  for (const k of ['T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1641_LEAVE_MBMC', 'T1619_BIRTH_AHEAD', 'T1555', 'T1545_JOB_SCALE', 'T1152_MARKET', 'T1152_ONLY', 'T1152_POOL', 'T1745_R', 'T1745_SEED_DAYS', 'T577_CAND_SEEDPOP', 'T1725_WOOD_NEED', 'T1748_K_LAG', 'T1753_K_NOW', 'T1149_WINTER', 'T1759_K_FOOD_NOW', 'T1760_MOD_IN_K']) meta.flags[k] = process.env[k] || '';
  let V1 = null, E = null;
  const expToday = new Map();   // 마을 → 오늘 떠난 먹을 것 짐(식량 환산)
  const seenCar = new Set();
  const vIdx = (v) => { let i = VI.get(v); if (i == null) { i = vill.length; VI.set(v, i); vill.push(v.name); } return i; };
  const wrapV1 = (m) => {
    if (m.__t1719 || typeof m.tickVillage !== 'function') return; m.__t1719 = 1; V1 = m;
    const t0 = m.tickVillage;
    m.tickVillage = function (v, day) {
      const fd0 = (v && v._fdDeadTot) || 0, pre = (v && v.npcs) ? new Set(v.npcs) : null, n0 = pre ? pre.size : 0, imp0 = (v && v.tradeStats && v.tradeStats.foodImported) || 0, acc0 = (v && v._dPAccum) || 0;
      const x = t0.apply(this, arguments);
      try {
        if (!pre || !n0) return x;
        let born = 0; for (const p of v.npcs) if (!pre.has(p)) { born++; BD.set(p, day | 0); }
        {   // ★[T1730] 굶어 죽은 사람의 태어난 날 — 그날 명부에서 빠진 사람 가운데 빚이 가장 큰 k 명(k = 굶어 죽음 누계 차 · 처음부터 있던 사람은 −1)
          const k = ((v._fdDeadTot || 0) - fd0) | 0;
          if (k > 0) { const post = new Set(v.npcs), gone = []; for (const p of pre) if (!post.has(p)) gone.push(p); gone.sort((a, b) => (b._fd || 0) - (a._fd || 0));
            for (let i = 0; i < Math.min(k, gone.length); i++) { const p = gone[i]; DEATHS.push([day | 0, vIdx(v), BD.has(p) ? BD.get(p) : -1, R4(p.age), R4(p._fd || 0)]); }
            if (gone.length < k) meta.deathMiss = (meta.deathMiss || 0) + (k - gone.length); } }
        const D = v._dpDebug || {}, Kd = v._kDbg || {};
        let prodFE = 0; try { prodFE = V1.totalFoodProductionEquivalent(v.dailyProductionBuf || {}, v); } catch (e) { }
        const impFE = Math.max(0, ((v.tradeStats && v.tradeStats.foodImported) || 0) - imp0);
        rows.push([day | 0, vIdx(v), n0, v.npcs.length, born, R4(D.K), R4(Kd.slot), R4(Kd.prod), R4(Kd.fuel), R4(D.logi), R4(v._natExp || 0), R4(D.hunger), R4(D.health), R4(D.happy), R4(D.prestige), D.gated ? 1 : 0, R4(D.dP),
          R4(v._t1306R == null ? 1 : v._t1306R), R4(v._t1641B == null ? NaN : v._t1641B), R4(v.housing), R4(v._mapBeds == null ? NaN : v._mapBeds), R4(V1.totalFoodEquivalent(v)), R4(prodFE), R4(impFE), 0, R4(acc0), R4(v._dPAccum || 0), v._emigTot || 0, v._fdDeadTot || 0, R4(v._t1641Q == null ? NaN : v._t1641Q), R4(v._emigLost || 0), 0, 0, 0, 0, 0, 0]);
        { const row = rows[rows.length - 1];   // ★[T1724] 굶는 사람(foodDebtOf · 빚 > 14 또는 몸 허기 극단) · 빚 > 0 인 사람 · 식량 자리(T1641 셈 그대로) · 출생 문 지평
          try { const fd = V1.foodDebtOf(v); row[31] = fd.starving; } catch (e) { }
          let dn = 0; for (const p of v.npcs) if ((p._fd || 0) > 0) dn++; row[32] = dn;
          try { const cap = V1.jobCapacity(v), k = v.counts || {}, FJ = ['farmer', 'fisher', 'hunter'];
            row[34] = R4(FJ.reduce((a, j) => a + (cap[j] || 0), 0) + 0.5 * (cap.forager || 0)); row[33] = R4(FJ.reduce((a, j) => a + (k[j] || 0), 0) + 0.5 * (k.forager || 0)); } catch (e) { }
          try { row[35] = V1.t1297NeedDays(day, v); } catch (e) { }
          row[36] = R4(v.housing); const k = v.counts || {}; row.push(k.farmer || 0, k.fisher || 0, k.lumberjack || 0, k.miner || 0, R4(v._fuelCov == null ? NaN : v._fuelCov)); { const L = V1.t1748Last && V1.t1748Last(); if (L && L.v === v) row.push(R4(L.slotRaw), R4(L.prodRaw), R4(L.fuelRaw)); else row.push(null, null, null); } { const M = V1.t1753Last && V1.t1753Last(); if (M && M.v === v) row.push(R4(M.prodNow), R4(M.fuelNow)); else row.push(null, null); const k = v.counts || {}; let cap = {}; try { cap = V1.jobCapacity(v); } catch (e) { } row.push(k.hunter || 0, k.forager || 0, cap.farmer || 0, cap.fisher || 0, cap.hunter || 0, cap.forager || 0, cap.lumberjack || 0); if (M && M.v === v && M.prodMarg !== undefined) row.push(R4(M.prodMarg), R4(M.freeF), R4(M.d1), R4(M.prodFull)); else row.push(null, null, null, null);
            { const P = V1.t1765Last && V1.t1765Last(); if (P && P.v === v) row.push(R4(P.farm), R4(P.fishRaw), R4(P.fish), R4(P.hunt), R4(P.forRaw), R4(P.forCap), R4(P.share), P.cf.farmer || 0, P.cf.fisher || 0, P.cf.hunter || 0, P.cf.forager || 0); else row.push(null, null, null, null, null, null, null, null, null, null, null);
              let ea = 0; for (const r in (v._foodEaten || {})) ea += v._foodEaten[r] || 0; row.push(R4(ea));
              const SEA = ['salmon', 'shrimp', 'crab', 'oyster', 'seaweed'], FOR = ['fruit', 'vegetable', 'mushroom', 'chestnut', 'walnut', 'grape', 'mulberry_fruit'], GR = ['wheat', 'rice', 'barley'];
              const A = [0, 0, 0, 0, 0, 0, 0, 0], buf = v.dailyProductionBuf || {};
              for (const r in buf) { const q = buf[r]; if (!(q > 0)) continue; let fe = 0; try { fe = V1.totalFoodProductionEquivalent({ [r]: q }, v); } catch (e) { } if (!(fe > 0)) continue;
                const i = r === 'food' ? 0 : GR.includes(r) ? 1 : r === 'fish' ? 2 : SEA.includes(r) ? 3 : r === 'meat' ? 4 : FOR.includes(r) ? 5 : r === 'acorn' ? 6 : 7; A[i] += fe; if (i === 7) { meta.other = meta.other || {}; meta.other[r] = (meta.other[r] || 0) + fe; } }
              for (const x of A) row.push(R4(x)); row.push(v._t1766K == null ? null : R4(v._t1766K)); { const D = v._t1766D || [null, null, null, null, null]; for (const x of D) row.push(x == null ? null : R4(x)); } { const H = v._t1774D || [null, null]; for (const x of H) row.push(x == null ? null : R4(x)); v._t1774D = null; } { const T = v._t1780D || [null, null, null, null, null, null, null]; for (const x of T) row.push(x == null ? null : R4(x)); v._t1780D = null; } } } }   // ★[T1763] 한 사람 더 읽기 그림자 · ★[T1765] 식량 칸 항 · 먹은 양 · 실제 거둠 원천별   // ★[T1753] 지금 사람으로 셈한 K 날값 · 직업 수 · 자리 수   // ★[T1748] K 날값(관성 앞)   // ★[T1745] 땔감 충당(그날 · <1 = 땔감 모자란 마을-날)   // ★[T1733] 직업 몫
        v.__t1719Row = rows.length - 1; v._t1306R = undefined; v._t1641B = undefined;
      } catch (e) { meta.err = String(e && e.stack || e).slice(0, 400); }
      return x;
    };
  };
  const wrapV2 = (m) => {
    if (m.__t1719 || typeof m.tickWorldV2 !== 'function') return; m.__t1719 = 1; E = m;
    const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      const x = t0.apply(this, arguments);
      try {   // 그날 떠난 캐러밴의 먹을 것 짐 → 보낸 마을 그날 줄의 expFE
        for (const c of (w.caravans || [])) { if (!c || seenCar.has(c) || c.state !== 'outbound' || !c.from || c.from._xz) continue; seenCar.add(c);
          const v = c.from; let fe = 0; for (const [r, a] of [[c.giveRes, c.giveAmt], [c.giveRes2, c.giveAmt2]]) { if (!r || !(a > 0)) continue; try { fe += a * (V1.storageFoodPer(v, r) || 0); } catch (e) { } }
          if (fe > 0 && v.__t1719Row != null && rows[v.__t1719Row]) rows[v.__t1719Row][23] = R4((rows[v.__t1719Row][23] || 0) + fe); }
        if (seenCar.size > 50000) { const keep = new Set(w.caravans || []); for (const c of seenCar) if (!keep.has(c)) seenCar.delete(c); }
      } catch (e) { meta.err2 = String(e && e.stack || e).slice(0, 400); }
      return x;
    };
  };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    const r = _p(m, filename);
    if (filename === V1F) wrapV1(m.exports);
    if (filename === V2F) wrapV2(m.exports);
    return r;
  };
  process.on('exit', () => { try { if (V1 && V1._t1641Stat) meta.t1641 = V1._t1641Stat; fs.writeFileSync(OUT, JSON.stringify({ meta, cols: COLS, rows, vill, deaths: DEATHS })); } catch (e) { fs.writeFileSync(OUT + '.err', String(e && e.stack || e)); } });
}
