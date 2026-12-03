'use strict';
// T1571 판 계측기 — 집 노후 한 장부(끔 ↔ 이음줄 ↔ 이음줄 + 추상 노후 걷음)를 날마다 잰다(제품 무변 · 프리로드로만 · 읽기만).
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require <이 파일>" T1571_PROBE_OUT=<파일.json> node scripts/t577-server-run.js <날> <시드>
//   날마다(econ 하루가 바뀐 틱) 한 줄: 인구 · 집(채) · econ 주거(H) · 침상 문 칸(_mapBeds — 켬이면 집마다 침상 × 뼈대 × 지붕) ·
//   실제 집 침상 몫(B — 끔 판에서도 같은 셈으로 잰다: 집마다 6 × 뼈대 × 지붕) · 출생 문(min(H, _mapBeds)) · 곳간 통나무 · 나무꾼 ·
//   나무 값(마을 시세 식 그대로 — `computeDailyConsumption` · RESERVE_PC · BASE_VALUE · 가운데 · 평균) · 추상 노후 몫(H × 그날 한 값) ·
//   마을 쪽 낡음 셈(`t1438Stat` — 손질 통나무 · 잉여 없어 못 고친 부위-날 …) · 빈 마을 · 마을별 줄(인구 · H · 침상 · B · 나무꾼 · 통나무).
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1571_PROBE_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1571_PROBE_OUT;
const rec = { knobs: { DECAY: process.env.T1438_DECAY || '', SLOW: process.env.T1454_SLOW || '', REST: process.env.T1536_DECAY_REST || '', ABLATE: process.env.T1438_ABLATE || '' }, days: [], vil: null, err: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1536v') < 0) src += '\n;module.exports.__t1536v = function () { return state; };\n'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick; let lastDay = -1;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1536v(), d = (st.world && st.world.day) | 0;
        if (d !== lastDay) { lastDay = d; day(st, m.exports, d); }
      } catch (e) { rec.err = String(e && e.stack).slice(0, 600); save(); }
      return out;
    };
  }
  return r;
};
let E = null;
const Ez = () => E || (E = require(path.join(ROOT, 'sim', 'economy-sim.js')));
function woodPrice(v) {   // 마을 시세 식(`computeVillagePrices` 의 통나무 줄 — 통나무는 생존필수재라 세계 몫 없음) · 읽기만
  const e = Ez(), N = v.npcs.length || 1, cons = e.computeDailyConsumption(v);
  const R = Math.max((e.RESERVE_PC.wood || 1) * N * 0.3, (cons.wood || 0) * 30), S = v.storage.wood || 0;
  const ratio = Math.max(-0.85, Math.min(2.0, (R - S) / Math.max(1, R)));
  return (e.BASE_VALUE.wood || 1) * Math.max(0.3, 1 + ratio * 2);
}
const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
function day(st, SV, d) {
  const e = Ez(), step = e.T1536_STEP | 0;
  let pop = 0, houses = 0, H = 0, beds = 0, bedsN = 0, B = 0, gate = 0, wood = 0, lj = 0, vils = 0, empty = 0, abs = 0, prices = [], psum = 0;
  const V = { n: [], H: [], mb: [], B: [], lj: [], w: [], f: [], fa: [], ru: [], hc: [] };
  const T = SV.__t1536;
  for (const vil of (st.villages || [])) {
    const v = vil.econ; if (!v) continue; vils++;
    const n = (v.npcs && v.npcs.length) || 0; pop += n; if (!(n > 0)) empty++;
    houses += (vil._houseCells && vil._houseCells.length) || 0;
    const h = v.housing || 0; H += h;
    if (v._mapBeds !== undefined) { beds += v._mapBeds; bedsN++; }
    const b = T && T.beds ? T.beds(vil) : null; if (b != null) B += b;
    gate += Math.min(v.housing !== undefined ? v.housing : Infinity, v._mapBeds !== undefined ? v._mapBeds : Infinity);
    wood += (v.storage && v.storage.wood) || 0; lj += (v.counts && v.counts.lumberjack) || 0;
    const t1536 = step > 0 && v._t1536 === step, hd = (t1536 && step === 2) ? 0 : e.HOUSE_DECAY;
    abs += h * hd;   // 내일 econ 이 닳게 할 몫(오늘 끝 주거 × 그날 한 값 — 다시 채울 통나무 = × 1.5)
    if (n > 0) { const p = woodPrice(v); prices.push(p); psum += p; }
    V.n.push(n); V.H.push(+h.toFixed(2)); V.mb.push(v._mapBeds !== undefined ? +v._mapBeds.toFixed(2) : null); V.B.push(b != null ? +b.toFixed(2) : null); V.lj.push((v.counts && v.counts.lumberjack) || 0); V.w.push(+((v.storage && v.storage.wood) || 0).toFixed(1));
    V.f.push(+((v.storage && v.storage.food) || 0).toFixed(1)); V.fa.push((v.counts && v.counts.farmer) || 0); V.ru.push(+(((vil._t1438Carry || 0) + (vil._t1438Used || 0))).toFixed(2)); V.hc.push((vil._houseCells && vil._houseCells.length) || 0);
  }
  if (!rec.vil) rec.vil = (st.villages || []).filter((vil) => vil.econ).map((vil) => vil.name);
  let vs = null; try { vs = SV.t1438Stat ? SV.t1438Stat() : null; } catch (x) { vs = { err: x.message }; }
  rec.days.push({ d, vils, pop, empty, houses, H: +H.toFixed(2), beds: +beds.toFixed(2), bedsN, B: +B.toFixed(2), gate: isFinite(gate) ? +gate.toFixed(2) : null, wood: +wood.toFixed(1), lj,
    pMed: prices.length ? +med(prices).toFixed(4) : null, pAvg: prices.length ? +(psum / prices.length).toFixed(4) : null, abs: +abs.toFixed(4),
    v: vs ? { roofMed: vs.roofMed, frameMed: vs.frameMed, frameMin: vs.frameMin, repairs: vs.repairs, roofRep: vs.roofRep, frameRep: vs.frameRep, granRep: vs.granRep, fiber: vs.fiber, wood: vs.wood, stone: vs.stone, noWood: vs.noWood, collapse: vs.collapse, labor: vs.labor } : null,
    t1536: T && T.V ? T.V.days : null, V });
  if (rec.days.length % 10 === 0) save();
}
process.on('exit', save);
