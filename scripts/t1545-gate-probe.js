// (@regress 없음 — 러너 밖 · T1545 재는 자 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1545-gate-probe.js — 직업 길의 문턱이 마을-날 몇 % 에 열리나 · 직업 몫이 날마다 얼마나 흔들리나 ==========
//   쓰는 법: `NODE_OPTIONS="--require $PWD/scripts/t1545-gate-probe.js" T1545_PROBE_OUT=<파일.json> node scripts/t17-metrics.js 800 1020`
//            (서버 판 자 t577 도 같은 꼴 — econ 은 같은 `sim/economy-sim.js` 를 싣는다)
//   잰 자리: 마을 하루 틱의 직업 전환 자리(마을마다 하루 한 번 — 끔 판 박자 줄 바로 앞)에 한 줄을 끼운다(값 읽기만 · 세계 무변).
//   센다(마을-날): 기근 블록(곳간 < 사람 × 기근 문 날) · 박자 둘(10일치 · 기근 문 날) · 보류 문의 "식량 30일치 위" · 주거 안전망(사람 ≥ 주거 × 0.95 ∧ 통나무 < 사람 × 2)
//     · 식량 일꾼 몫(그날 · 곳간 날 띠마다) · 나무꾼 0 · 직업 몫 바뀐 사람 수(전날 대비 직업 수 차 ÷ 2 — 전환 수) · h(켬 판의 배수).
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1545_PROBE_OUT) return;
const OUT = process.env.T1545_PROBE_OUT;
const FOOD = ['farmer', 'fisher', 'hunter', 'forager'];
const BANDS = [[0, 10], [10, 30], [30, 90], [90, Infinity]];
const rec = { vd: 0, famine: 0, beat10: 0, beat30: 0, foodsec: 0, housing: 0, lj0: 0, switches: 0, switchVD: 0, flip: 0,
  bands: BANDS.map((b) => ({ lo: b[0], hi: b[1] === Infinity ? null : b[1], vd: 0, food: 0, n: 0 })), hSum: 0, hMax: 0 };
const last = new Map(), lastJob = new Map();
globalThis.__t1545g = function (v, day, o) {
  const N = v.npcs.length || 1; if (!v.npcs.length) return;
  rec.vd++;
  const d = o.fe / N;
  if (o.fe < N * o.D) rec.famine++;
  if (o.fe < N * 10) rec.beat10++; else if (o.fe < N * o.Dsw) rec.beat30++;
  if (o.fe > N * o.Dfs) rec.foodsec++;
  if (o.hp !== undefined && N >= o.hp * 0.95 && (v.storage.wood || 0) < N * 2) rec.housing++;
  const c = o.counts; if (!(c.lumberjack > 0)) rec.lj0++;
  const fw = FOOD.reduce((s, j) => s + (c[j] || 0), 0);
  for (let i = 0; i < BANDS.length; i++) if (d >= BANDS[i][0] && d < BANDS[i][1]) { const B = rec.bands[i]; B.vd++; B.food += fw; B.n += N; }
  rec.hSum += o.h; if (o.h > rec.hMax) rec.hMax = o.h;
  //   전환 수 — 사람마다 직업이 전날과 다른 수(이름 열쇠) · 떨림 = 30일 안에 앞 직업으로 되돌아간 수
  let sw = 0;
  for (const p of v.npcs) { const k = v.name + '|' + (p.id != null ? p.id : p.name); const L = last.get(k); if (L && L.job !== p.currentJob) { sw++; const J = lastJob.get(k); if (J && J.job === p.currentJob && day - J.day <= 30) rec.flip++; lastJob.set(k, { job: L.job, day }); } last.set(k, { job: p.currentJob }); }
  rec.switches += sw; if (sw) rec.switchVD++;
  //   env T1545_PROBE_VIL=<마을 이름> — 그 마을 날마다 [날 · 사람 · 식량 등가 · h · 주거 · 직업 수 · 그날 죽음 누계]
  if (process.env.T1545_PROBE_VIL && v.name === process.env.T1545_PROBE_VIL) (rec.trace || (rec.trace = [])).push([day, N, +o.fe.toFixed(1), +o.h.toFixed(2), +(v.housing || 0).toFixed(1), JSON.stringify(c), v._deadTot || 0, v._dbgSwitch ? v._dbgSwitch.need + '>' + v._dbgSwitch.did : '']);
};
const SIM = path.join('sim', 'economy-sim.js');
const _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename.endsWith(SIM)) {
    const A = '  const N_pop = v.npcs.length;\n';
    if (content.split(A).length - 1 === 1) content = content.replace(A, "  { const __fe = totalFoodEquivalent(v); globalThis.__t1545g && globalThis.__t1545g(v, day, { fe: __fe, D: t1419Days(v, null, 30, 'famine'), Dsw: t1419Days(v, day, 30, 'switch'), Dfs: t1419Days(v, null, 30, 'foodsec'), "
      + "hp: T1046_WOOD_SHARE ? t1373Hcap(v) : ((T958_HOUSE_REAL && v._t958Plan !== undefined) ? v._t958Plan : v.housing), h: (typeof t1545Hunger === 'function' ? t1545Hunger(v, __fe) : 0), counts: jobCounts(v) }); }\n" + A);
    else rec.err = '끼울 자리 ' + (content.split(A).length - 1) + '곳';
  }
  return _c.call(this, content, filename);
};
process.on('exit', () => { if (!rec.vd) return; try { rec.end = true; fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} });   // 판 자 부모(마을 날 0)는 안 쓴다 — 아이가 쓴 것을 덮지 않게
