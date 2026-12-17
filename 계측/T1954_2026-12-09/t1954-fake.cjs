'use strict';
// T1954 띠 판 가짜 일 한 번(관찰기 꼴 · 제품 0): T1954_FAKE=<날 D>(기본 30) — world.day === D 첫 도적 조각(Bandits.dayTick) 바로 앞에서
//   사람 50 넘는 마을(없으면 사람 가운데 값 넘는 마을) 가운데 먹을 것 날치(totalFoodEquivalent ÷ 사람)가 가장 낮은 마을의 먹을 것 칸(그 칸을 0 으로 하면 날치가 주는 칸)을 다 절반으로 한 번.
//   넣은 것은 T1954_LOG 에 한 줄(json). 사람 0 · 그 뒤 아무것도 안 넣음.
const fs = require('fs');
const SPEC = process.env.T1954_FAKE;
if (!SPEC || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const day = +SPEC || 30;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let done = false, wrapped = false;
const t = setInterval(() => {
  if (wrapped) { clearInterval(t); return; }
  const B = find(/[\\/]server[\\/]bandits\.js$/), V = find(/[\\/]server[\\/]villages\.js$/), E = find(/[\\/]sim[\\/]economy-sim\.js$/);
  if (!B || !V || !E || typeof B.dayTick !== 'function' || !V.__t1551 || typeof E.totalFoodEquivalent !== 'function') return;
  const dt0 = B.dayTick;
  B.dayTick = function () {
    if (!done) {
      const st = V.__t1551.st(); const W = st && st.world; const E1 = (st && st.econ) || E;   // 존 econ 정본(state.econ)
      if (W && (W.day | 0) >= day) {
        done = true; let best = null, bd = Infinity;
        let n50 = 0, nan = 0; for (const v of W.villages) { const N = (v.npcs || []).length; if (N > 50) { n50++; if (!Number.isFinite(E1.totalFoodEquivalent(v))) nan++; } }
        const Ns = W.villages.map((v) => (v.npcs || []).length).filter((n) => n > 0).sort((a, b) => a - b); const cut = n50 > 0 ? 50 : (Ns[Ns.length >> 1] || 0);   // 날 30 에 50 넘는 마을이 없으면 사람 가운데 값 위 마을(보고에 적음)
        for (const v of W.villages) { const N = (v.npcs || []).length; if (N <= cut) continue; const d = E1.totalFoodEquivalent(v) / N; if (d < bd) { bd = d; best = v; } }
        const rec = { n50, nan, cut, worldDay: W.day, want: day, village: best && best.name, N: best && best.npcs.length, daysBefore: bd, halved: {} };
        if (best) { const S = best.storage, f0 = E1.totalFoodEquivalent(best);
          const keys = Object.keys(S).filter((k) => { const q = +S[k] || 0; if (!(q > 0)) return false; S[k] = 0; const f1 = E1.totalFoodEquivalent(best); S[k] = q; return f1 < f0 - 1e-9; });
          for (const k of keys) { rec.halved[k] = S[k]; S[k] = S[k] / 2; }
          rec.daysAfter = E1.totalFoodEquivalent(best) / best.npcs.length; }
        fs.appendFileSync(process.env.T1954_LOG || '/tmp/t1954-fake.log', JSON.stringify(rec) + '\n');
      }
    }
    return dt0.apply(this, arguments);
  };
  wrapped = true;
}, 5);
t.unref && t.unref();
