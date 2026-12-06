// @harness-only
// (@regress 없음 — 계측 훅 · 판정 0 · 제품 무접촉 · 세계에 아무것도 안 쓴다)
// === scripts/t1696-miner-probe.cjs — 주석 · 구리 땅 마을의 광부가 왜 원석을 안 내나: 25날마다 land.ore · 광부 · 캔 양 · 몸 문 · 수식 끔 ==========
//   값 ÷ 기준값(p_) · 그 값이 주는 원석 포만 배수(sat_ = clamp((p − 0.04) ÷ 0.21) — `satMul` 의 SAT_ALWAYS 갈래 · 원석은 늘 이 배수)
//   T1696_PROBE=<파일> node -r ./scripts/t1696-miner-probe.cjs scripts/t17-metrics.js 800 1020
'use strict';
const OUT = process.env.T1696_PROBE;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module'), ROOT = process.cwd();
  const WANT = (process.env.T1696_VIL || '광산4,어촌1,광산5,광산6,임업2,광산3').split(',');
  const R = (x) => Math.round((+x || 0) * 1000) / 1000;
  let E = null; const rows = []; let last = -1; const acc = new Map();
  const post = (w) => {
    const d = w.day | 0; if (d === last) return; last = d;
    for (const v of (w.villages || [])) {
      if (!v || !WANT.includes(v.name)) continue;
      const a = acc.get(v) || { tin: 0, cu: 0, out: 0, miD: 0 }; const dp = v.dailyProductionBuf || {};
      a.tin += +dp.ore_tin || 0; a.cu += +dp.ore_copper || 0; a.miD += (v.npcs || []).filter((p) => p.currentJob === 'miner').length; acc.set(v, a);
      if (d % 25) continue;
      const mi = (v.npcs || []).filter((p) => p.currentJob === 'miner');
      rows.push({ d, n: v.name, N: (v.npcs || []).length, landOre: R(v.land && v.land.ore), oreP: R(v.land && v.land.oreP), miners: mi.length,
        minerDays25: a.miD, minedTin25: R(a.tin), minedCu25: R(a.cu), t724Acc: R(v._t724OutAcc), act: !!E.mineActOn(v), off: !!E.productionFormulaOff(v, 'miner'),
        glut: R(v._metalGlut), cu: R(v.storage.copper), tin: R(v.storage.tin), oreCu: R(v.storage.ore_copper), oreTin: R(v.storage.ore_tin), idle: R(v._idleFrac), secF: R(E._foodSecF(v)),
        ...(() => { const P = (typeof w.priceFn === 'function') ? w.priceFn(v) : null, B = w.priceBase || {}; const o = {}; for (const k of ['ore_tin', 'ore_copper', 'copper', 'tin']) { const r = P && B[k] ? P[k] / B[k] : null; o['p_' + k] = r == null ? null : R(r); o['sat_' + k] = r == null ? null : R(Math.max(0, Math.min(1, (r - 0.04) / 0.21))); } return o; })() });
      acc.set(v, { tin: 0, cu: 0, out: 0, miD: 0 });
    }
  };
  const V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js'), _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, f) { const r = _p(m, f);
    if (f === V2F && typeof m.exports.tickWorldV2 === 'function' && !m.exports.__t1696p) { E = require(path.join(ROOT, 'sim', 'economy-sim')); const t0 = m.exports.tickWorldV2; m.exports.__t1696p = 1;
      m.exports.tickWorldV2 = function (w) { const x = t0.apply(this, arguments); try { post(w); } catch (e) { rows.push({ err: String(e).slice(0, 200) }); } return x; }; }
    return r; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(rows)); } catch (e) {} });
}
