// (@regress 없음 — 계측 훅 · 러너 밖 · T1819 · 판정 0 — T1816 관찰기 + 한 사람 몫 탐침(버릴 트리의 `globalThis.__t1819Cap(v, day, _capOf)` 에서 ⓚ₂ 식량 칸 `_capOf` 를 일꾼 표 사본으로 다시 부름 · 세계에 안 씀 · cap 줄) · T1816: T1811 관찰기 + BP4 고리 칸(p4q 고리 합 · p4n 읽은 날 수 · p4len 고리 길이 — 읽기만 · 고리를 안 만짐) · T1811: T1808 관찰기 + 몫 식 항 칸(mFH · mImp · maW · mRf · mH · mA · aEMA) · 그날 실제 칸(P0 · 철 배수 셋) · 닿은 사람 줄 · 제품 무접촉) — T1783 관찰기 사본 + ① 랩 걷기 호스트(`T1798_WALK=1` · 아래) ② 직업 옮김 칸 ③ 떠난 사람 줄.
//   ★[T1798] 랩엔 걷기 호스트가 없어 T1641 의 q* 가 걸어 나가지 않는다 → 관찰기가 `world.t1075Emigrate` 를 단다(테스트 `test-t1652-leave-now.js --closed` 의 흉내 그대로):
//     떠난 몸은 명부에서 빠져(econ `t1641Leave` 가 뺌) 걸음 날 ceil(거리 ÷ 캐러밴 하루 속도) 뒤 받는 마을 명부에 든다 · 닿은 날 `t1652Arrived`.
//     길 위 날은 먹지 않고 빚도 그대로 · 제 짐(곳간에서 덜기)은 안 옮긴다 — 서버 `_t1080Arrive` 의 짐 붓기 · 길에서 죽음은 없다.
//   tr 칸(T1782)은 끈다(`T1798_TR=1` 이면 켬 · 판이 무겁다).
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
  // ★[T1782] 들여옴 길 칸(세계 무변 · 이미 있는 캐러밴 레코드 · 장 그림(`c._t707`) · 값 캐시(`v._priceCache`)만 읽는다). 값의 자 = 장이 선 마을의 도착 때 그림자가격(거래가 쓴 그 표).
  const TRC = ['trArrS', 'trArrF', 'trArrFE', 'trInFE', 'trInPayV', 'trSet', 'trSetFood', 'trPayV', 'trRecV', 'trRecVh', 'trRecFE', 'trBudV', 'trNoSel', 'trDep', 'trDepFood', 'trCash', 'trTresV', 'trExpV', 'trExpVF', 'trCrisis', 'trTrading', 'trIdle', 'trStockV', 'trProdV', 'trPayVh'];
  const TR0 = COLS.length; for (const c of TRC) COLS.push(c);
  const X0 = COLS.length; for (const c of ['jobMv', 'jobF2N', 'jobN2F', 'walkOut', 'walkIn', 'rP', 'rImp', 'cN', 'cN1', 'cFN1', 'cBN1', 'fdS', 'mFH', 'mImp', 'maW', 'mRf', 'mH', 'mA', 'aEMA', 'P0', 'smF', 'smW', 'smG', 'U', 'p4q', 'p4n', 'p4len']) COLS.push(c);   // ★[T1811] 몫 식 항(사람 몫 단위 · 오늘 줄의 t1641M) F÷H · Imp · a×W(N) · Rf(N) · H · a · v._t1694a(식량 단위 EMA) · 그날 실제 거둠 P0(t1641Day 에 든 값) · 그날 철 배수(밭 · 물 · 짐승) · 하루치   // ★[T1808] fdS = 그날 끼니에서 못 먹은 식량 Σ p._fdS(T1074 `_fdSettle` 이 사람마다 적는 칸 · 떠난 뒤 남은 사람)   // ★[T1803] 몫 줄이 읽은 P · Imp · c(N) · c(N+1) · 그 식량 · 침상 몫   // ★[T1798] 직업 바꾼 사람 · 식량 → 식량 밖 · 식량 밖 → 식량 · 걸어 나감 · 닿음
  const rows = [], meta = { flags: {} }, vill = [], VI = new Map(), BD = new WeakMap(), DEATHS = [];
  for (const k of ['T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1641_LEAVE_MBMC', 'T1619_BIRTH_AHEAD', 'T1555', 'T1545_JOB_SCALE', 'T1152_MARKET', 'T1152_ONLY', 'T1152_POOL', 'T1745_R', 'T1745_SEED_DAYS', 'T577_CAND_SEEDPOP', 'T1725_WOOD_NEED', 'T1748_K_LAG', 'T1753_K_NOW', 'T1149_WINTER', 'T1759_K_FOOD_NOW', 'T1760_MOD_IN_K']) meta.flags[k] = process.env[k] || '';
  let V1 = null, E = null, curDay = -1;
  const pend = new Map(), live = new Set();   // ★[T1782] 장 그림을 찍은 캐러밴 → 그때 값표 · 살아 있는 캐러밴
  const expToday = new Map();   // 마을 → 오늘 떠난 먹을 것 짐(식량 환산)
  const seenCar = new Set();
  const vIdx = (v) => { let i = VI.get(v); if (i == null) { i = vill.length; VI.set(v, i); vill.push(v.name); } return i; };
  const wrapV1 = (m) => {
    if (m.__t1719 || typeof m.tickVillage !== 'function') return; m.__t1719 = 1; V1 = m;
    const t0 = m.tickVillage;
    m.tickVillage = function (v, day) {
      const job0 = (v && v.npcs) ? new Map(v.npcs.map((p) => [p, p.currentJob])) : null; WALK_V = v; walkOutToday = 0;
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
        { const row = rows[rows.length - 1]; while (row.length < TR0) row.push(null); for (let i = 0; i < TRC.length; i++) row.push(0);
          { const FJ = (j) => j === 'farmer' || j === 'fisher' || j === 'hunter' || j === 'forager'; let mv = 0, f2n = 0, n2f = 0;
            for (const p of v.npcs) { if (!job0.has(p)) continue; const j0 = job0.get(p), j1 = p.currentJob; if (j0 !== j1) { mv++; if (FJ(j0) && !FJ(j1)) f2n++; else if (!FJ(j0) && FJ(j1)) n2f++; } }
            row.push(mv, f2n, n2f, walkOutToday, arrivedToday.get(v) || 0); }
          { const Rg = v._t1641Ring, r1 = Rg && Rg[Rg.length - 1]; const MF = V1.t1641M || V1.t1652Model;
            if (r1 && (r1.d | 0) === (day | 0) && MF) { try { const M = MF(Object.assign({ H: V1.t1297NeedDays(day, v) }, r1)); row.push(R4(r1.P), R4(r1.Imp), R4(M.c(M.N)), R4(M.c(M.N + 1)), R4(M.cF(M.N + 1)), R4(M.cB(M.N + 1))); } catch (e) { row.push(null, null, null, null, null, null); } }
            else row.push(null, null, null, null, null, null); }
          { let fs = 0; for (const p of v.npcs) fs += p._fdS || 0; row.push(R4(fs)); }
          { const Rg = v._t1641Ring, r1 = Rg && Rg[Rg.length - 1]; const MF = V1.t1641M || V1.t1652Model; let ok = 0;   // ★[T1811]
            if (r1 && (r1.d | 0) === (day | 0) && MF) { try { const M = MF(Object.assign({ H: V1.t1297NeedDays(day, v) }, r1)); row.push(R4(M.F / M.H), R4(M.Imp), R4(M.a * M.W(M.N)), R4(M.Rf(M.N)), R4(M.H), R4(M.a), R4(v._t1694a == null ? NaN : v._t1694a)); ok = 1; } catch (e) { } }
            if (!ok) row.push(null, null, null, null, null, null, null);
            row.push(null);   // P0 = 표에서 aEMA 의 날 차로 되셈(t1641Day 는 안쪽 부름이라 못 감쌈)
            let sm = {}; try { sm = (E && E._t1152Probe && E._t1152Probe.seasonMult[E.seasonOf(day)]) || {}; } catch (e) { }
            row.push(R4(sm.fertility || 1), R4(sm.water || 1), R4(sm.game || 1), R4(V1.DAILY_FOOD_CONSUMPTION || NaN));
            { const R = v._t1792Ring, h = row[COLS.indexOf('mH')]; if (R && h != null) { const n = Math.min(R.length, Math.ceil(Math.max(1, h))); let q = 0; for (let i = R.length - n; i < R.length; i++) q += R[i]; row.push(R4(q), n, R.length); } else row.push(null, null, R ? R.length : null); } }   // ★[T1816] BP4 고리(읽기만)
          { let pv = 0; const pc = v._priceCache || {}, buf = v.dailyProductionBuf || {}; for (const k in buf) { const q = buf[k]; if (q > 0 && !(FOODQ(v, k, 1) > 0)) pv += q * (pc[k] || 0); } row[TR0 + 23] = R4(pv); } }   // ★[T1782] tr 칸 자리
        v.__t1719Row = rows.length - 1; v.__t1719Day = day | 0; curDay = day | 0; v._t1306R = undefined; v._t1641B = undefined;
      } catch (e) { meta.err = String(e && e.stack || e).slice(0, 400); }
      return x;
    };
  };
  const FOODQ = (v, r, a) => { try { return a * (V1.storageFoodPer(v, r) || 0); } catch (e) { return 0; } };
  const STAPLE = { food: 1, cooked_food: 1, fish: 1, meat: 1 };
  const rowOf = (v) => (v && v.__t1719Row != null && v.__t1719Day === curDay && rows[v.__t1719Row]) ? rows[v.__t1719Row] : null;
  const add = (v, k, x) => { const r = rowOf(v); if (r) r[TR0 + k] = R4((r[TR0 + k] || 0) + x); };
  function settle(c, P) {   // 정산됨(오늘 머리 settleMarketsV2)
        
        const payV = (P.give || 0) * (P.pt[P.giveRes] || 0) + (P.g2 || 0) * (P.pt[P.giveRes2] || 0);
        const rr = c._returningRes, ra = c._returningAmt || 0;
        const recV = rr ? ra * (P.pt[rr] || 0) : 0, recVh = rr ? ra * (P.pf[rr] || 0) : 0, recFE = rr ? FOODQ(c.from, rr, ra) : 0;
        add(c.from, 5, 1); if (recFE > 0) add(c.from, 6, 1);
        add(c.from, 7, payV); add(c.from, 8, recV); add(c.from, 9, recVh); add(c.from, 10, recFE); add(c.from, 11, payV * (1 - 0.03) / 1.03); { const G = meta.gv || (meta.gv = {}); const kb = vIdx(c.from) + '|' + (Math.floor(curDay / 10) * 10); const o = G[kb] || (G[kb] = {}); for (const [gr, ga] of [[P.giveRes, P.give || 0], [P.giveRes2, P.g2 || 0]]) if (gr && ga > 0) o[gr] = R4((o[gr] || 0) + ga * (P.pf[gr] || 0)); if (rr && ra > 0) o['<' + rr] = R4((o['<' + rr] || 0) + ra); }   // ★[T1782] 마을 · 10날 · 치른 짐(제 값) · 받은 짐(양 · '<' 머리)
        add(c.from, 24, (P.give || 0) * (P.pf[P.giveRes] || 0) + (P.g2 || 0) * (P.pf[P.giveRes2] || 0));
        if (process.env.T1782_SAMPLE && (meta.smp = meta.smp || []).length < 40) meta.smp.push([curDay, c.giveRes, R4(P.give), R4(P.pt[P.giveRes]), R4(P.pf[P.giveRes]), rr, R4(ra), R4(P.pt[rr]), R4(P.pf[rr])]);
        const crisis = !!(c.from.surplusEMA && c.from.surplusEMA.food < 0); if (crisis && !(recFE > 0)) add(c.from, 12, 1);
        // 받는 쪽(c.to): 찾아온 짐(먹을 것이면 들여옴) · 치른 것 = 되실어 간 짐(그 마을 값)
        const inFE = FOODQ(c.to, P.giveRes, P.give || 0) + (P.g2 ? FOODQ(c.to, P.giveRes2, P.g2) : 0);
        if (inFE > 0) { add(c.to, 3, inFE); add(c.to, 4, recV); }
        }
  let W = null;
  // ★[T1798] 랩 걷기 호스트 — LEAVERS: [떠난 날, 마을, 받는 마을, 나이, 빚, 직업, 걸음 날]
  let WALK_V = null, walkOutToday = 0; const WPEND = [], LEAVERS = [], ARR = [], CAP = [], ARRP = new Map(), arrivedToday = new Map();
  let SP = 500;   // 걸음 하루 속도 — 훅을 단 뒤 v2 가 실리면 그 값(위에서 require 하면 훅 앞에 실려 감싸지 못한다)
  function walkHost(w) {
    if (process.env.T1798_WALK !== '1' || w.t1075Emigrate) return;
    if (E && E.CARAVAN_DAY_SPEED > 0) SP = E.CARAVAN_DAY_SPEED;
    w.t1075Emigrate = (v, p, day, dest) => {
      const M = w._distMatrix, dist = (M && v._distIdx != null && dest && dest._distIdx != null) ? M[v._distIdx][dest._distIdx] : Infinity;
      if (!(dist >= 0) || !isFinite(dist)) return false;
      const t = Math.max(1, Math.ceil(dist / SP));
      let hd = -1; { const Rg = dest._t1641Ring; if (Rg) for (let i = Rg.length - 1; i >= 0; i--) if ((Rg[i].d | 0) <= (day | 0) - Math.max(1, Math.ceil(dist / SP))) { hd = Rg[i].d | 0; break; } }   // ★[T1811] 들은 줄(랩 = 소문 늦음 없음 → 걸음 날)
      WPEND.push({ p, dest, at: (day | 0) + t, from: vIdx(v), d0: day | 0, hd });
      LEAVERS.push([day | 0, vIdx(v), vIdx(dest), R4(p.age), R4(p._fd || 0), p.currentJob || '', t]);
      if (v === WALK_V) walkOutToday++;
      return true;
    };
    meta.walkHost = { SP };
  }
  function walkArrive(day) {
    arrivedToday.clear(); ARRP.clear();
    for (let i = WPEND.length - 1; i >= 0; i--) { const e = WPEND[i]; if (e.at > day) continue;
      const u = e.dest; WPEND.splice(i, 1);
      if (!u || u._banditized || !u.npcs) { meta.walkLost = (meta.walkLost || 0) + 1; continue; }
      ARR.push([day | 0, vIdx(u), e.p._t1652Exp == null ? null : R4(e.p._t1652Exp), e.from == null ? -1 : e.from, e.d0 == null ? -1 : e.d0, e.hd == null ? -1 : e.hd]);   // ★[T1811] 닿음 · 받는 곳 · 떠날 때 들은 몫 · 보낸 마을 · 떠난 날 · 들은 줄의 날
      try { V1.t1652Arrived(e.p, u, day); } catch (er) { }
      u.npcs.push(e.p); u.counts[e.p.currentJob] = (u.counts[e.p.currentJob] || 0) + 1; arrivedToday.set(u, (arrivedToday.get(u) || 0) + 1);
      { const L = ARRP.get(u) || []; L.push(e.p); ARRP.set(u, L); }
    }
  }
  function trDay(w) {
    W = w; meta.trSeen707 = (meta.trSeen707 || 0) + (w.caravans || []).filter((c) => c && c._t707).length; meta.trInb = (meta.trInb || 0) + (w.caravans || []).filter((c) => c && c.state === 'inbound').length;
    const cur = new Set(w.caravans || []);
    for (const c of cur) {
      if (!c || !c.from) continue;
      if (!live.has(c) && c.state === 'outbound') { add(c.from, 13, 1); const f = FOODQ(c.from, c.returnRes, 1) > 0; if (f) add(c.from, 14, 1); }
      if (c._t707 && !pend.has(c)) pend.set(c, { pt: c._t707.pricesTo || {}, pf: c._t707.pricesFrom || {}, give: c._t707.give, giveRes: c.giveRes, g2: c.giveRes2 && c.giveAmt2 > 0 ? c.giveAmt2 * (1 - (c._t707.loss || 0)) : 0, giveRes2: c.giveRes2 });
      else if (!c._t707 && pend.has(c)) { const P = pend.get(c); pend.delete(c); settle(c, P); }
    }
    for (const c of live) if (!cur.has(c)) {   // 집에 닿음(목록에서 빠짐)
      if (pend.has(c)) { const P = pend.get(c); pend.delete(c); if (!c._t707) settle(c, P); }   // 정산한 그 틱에 집에 닿은 캐러밴
      if (c._abandoned || !c._returningRes || !(c._returningAmt > 0)) continue;
      const r = c._returningRes, a = c._returningAmt;
      if (STAPLE[r]) add(c.from, 0, a); else if (FOODQ(c.from, r, 1) > 0) add(c.from, 1, a);
      add(c.from, 2, FOODQ(c.from, r, a));
    }
    live.clear(); for (const c of cur) live.add(c);
    for (const v of (w.villages || [])) { const r = rowOf(v); if (!r) continue;
      const pc = v._priceCache || {}; const T = v.treasury || {};
      r[TR0 + 15] = R4(T._cash || 0); let tv = 0; for (const k in T) if (k !== '_cash' && T[k] > 0) tv += T[k] * (pc[k] || 0); r[TR0 + 16] = R4(tv);
      let ev = 0, evf = 0; try { const cs = E._t1188Probe.exportCandidates({ v, prices: pc }, v.npcs.length); for (const c of cs) { const x = c.surplus * (pc[c.res] || 0); if (FOODQ(v, c.res, 1) > 0) evf += x; else ev += x; } } catch (e) { meta.err3 = String(e && e.stack || e).slice(0, 300); }
      r[TR0 + 17] = R4(ev); r[TR0 + 18] = R4(evf);
      r[TR0 + 19] = (v.surplusEMA && v.surplusEMA.food < 0) ? 1 : 0; r[TR0 + 20] = v._tradingN || 0; r[TR0 + 21] = R4(v._idleFrac || 0);
      let sv = 0; for (const k in (v.storage || {})) if (v.storage[k] > 0 && !(FOODQ(v, k, 1) > 0)) sv += v.storage[k] * (pc[k] || 0); r[TR0 + 22] = R4(sv);
    }
  }
  const wrapV2 = (m) => {
    if (m.__t1719 || typeof m.tickWorldV2 !== 'function') return; m.__t1719 = 1; E = m;
    const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      try { walkHost(w); walkArrive((w.day != null ? w.day : curDay + 1) | 0); } catch (e) { meta.errW = String(e && e.stack || e).slice(0, 300); }
      const x = t0.apply(this, arguments);
      try {   // 그날 떠난 캐러밴의 먹을 것 짐 → 보낸 마을 그날 줄의 expFE
        for (const c of (w.caravans || [])) { if (!c || seenCar.has(c) || c.state !== 'outbound' || !c.from || c.from._xz) continue; seenCar.add(c);
          const v = c.from; let fe = 0; for (const [r, a] of [[c.giveRes, c.giveAmt], [c.giveRes2, c.giveAmt2]]) { if (!r || !(a > 0)) continue; try { fe += a * (V1.storageFoodPer(v, r) || 0); } catch (e) { } }
          if (fe > 0 && v.__t1719Row != null && rows[v.__t1719Row]) rows[v.__t1719Row][23] = R4((rows[v.__t1719Row][23] || 0) + fe); }
        if (process.env.T1798_TR === '1') trDay(w);
        if (seenCar.size > 50000) { const keep = new Set(w.caravans || []); for (const c of seenCar) if (!keep.has(c)) seenCar.delete(c); }
      } catch (e) { meta.err2 = String(e && e.stack || e).slice(0, 400); }
      return x;
    };
  };

  // ★[T1819] 한 사람 몫 탐침 — 식량 일꾼(농 · 어 · 사냥 · 채집) k 명을 지금 몫에 비례해 뺀/더한 일꾼 표로 같은 `_capOf` 를 다시 부른다.
  //   cap 줄 = [날, 마을, cntF(모형 단위 · 채집 0.5), 빈 식량 자리(모형 단위), cap0, k 셋(1 · N 의 10 % · 50 %)의 [모형 단위 k, 줄어든 칸] …, 더함 1 [k, 늘어난 칸], 닿은 수 그 [k, 줄어든 칸], 닿은 사람 식량 일 수, 닿은 사람 수]
  const FJ = ['farmer', 'fisher', 'hunter', 'forager'], WJ = (j) => (j === 'forager' ? 0.5 : 1);
  globalThis.__t1819Cap = (v, day, capOf) => {
    try {
      const k0 = Object.assign({}, v.counts || {}), cp = V1.jobCapacity(v);
      const tot = FJ.reduce((x, j) => x + (k0[j] || 0), 0), cntF = FJ.reduce((x, j) => x + WJ(j) * (k0[j] || 0), 0);
      const fr = FJ.map((j) => Math.max(0, (cp[j] || 0) - (k0[j] || 0))), Fr = fr.reduce((x, y) => x + y, 0), free = FJ.reduce((x, j, i) => x + WJ(j) * fr[i], 0);
      const c0 = capOf(k0), N = v.npcs.length;
      const minus = (k) => { k = Math.min(k, tot); if (!(k > 0)) return [0, 0]; const c = Object.assign({}, k0); let km = 0; for (const j of FJ) { const x = k * (k0[j] || 0) / tot; c[j] = (k0[j] || 0) - x; km += WJ(j) * x; } return [km, c0 - capOf(c)]; };
      const plus = (m) => { if (!(Fr > 0) || !(m > 0)) return [0, 0]; m = Math.min(m, Fr); const c = Object.assign({}, k0); let km = 0; FJ.forEach((j, i) => { const x = m * fr[i] / Fr; c[j] = (k0[j] || 0) + x; km += WJ(j) * x; }); return [km, capOf(c) - c0]; };
      const P = ARRP.get(v) || [], nA = P.length; let aF = 0; for (const p of P) if (FJ.includes(p.currentJob)) aF++;
      const r = (x) => (Number.isFinite(+x) ? +(+x).toPrecision(5) : null);
      CAP.push([day | 0, vIdx(v), r(cntF), r(free), r(c0), ...[1, 0.1 * N, 0.5 * N].map(minus).map((x) => [r(x[0]), r(x[1])]), (() => { const x = plus(1); return [r(x[0]), r(x[1])]; })(), (() => { const x = minus(nA); return [r(x[0]), r(x[1])]; })(), aF, nA]);
    } catch (e) { meta.errCap = String(e && e.stack || e).slice(0, 300); }
  };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    const r = _p(m, filename);
    if (filename === V1F) wrapV1(m.exports);
    if (filename === V2F) wrapV2(m.exports);
    return r;
  };
  process.on('exit', () => { try { if (V1 && V1._t1641Stat) meta.t1641 = V1._t1641Stat; if (W) { meta.fiTot = 0; for (const v of W.villages) meta.fiTot += (v.tradeStats && v.tradeStats.foodImported) || 0; meta.t707Stat = W._t707Stat || null; } meta.walkPend = WPEND.length; fs.writeFileSync(OUT, JSON.stringify({ meta, cols: COLS, rows, vill, deaths: DEATHS, leavers: LEAVERS, arr: ARR, cap: CAP })); } catch (e) { fs.writeFileSync(OUT + '.err', String(e && e.stack || e)); } });
}
