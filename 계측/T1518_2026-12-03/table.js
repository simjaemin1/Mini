'use strict';
// === 계측/T1518_2026-12-03/table.js (덧붙임 둘 · 12-03) — 관찰기 자료(runs/obs-<팔>-<시드>.json) → 표(table.txt · table.json) ===
//   쓰는 법: node table.js <OUT 폴더>   · 팔 = A/B/C × 0(끔)/1(켬) · 시드 1020 · 7 · 42
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || __dirname;
const RUNS = path.join(OUT, 'runs');
const ARMS = ['A0', 'A1', 'B0', 'B1', 'C0', 'C1'], SEEDS = [1020, 7, 42];
const NAME = { A: '벌목 그대로', B: '몸 먼저(T325 + T1516)', C: '판 자 걸음 위(B + T1499)' };
const res = {};
const pct = (a, b) => (b > 0 ? (100 * a / b) : NaN);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '—'), f3 = (x) => (Number.isFinite(x) ? x.toFixed(3) : '—');
for (const a of ARMS) for (const s of SEEDS) {
  const fn = path.join(RUNS, `obs-${a}-${s}.json`); if (!fs.existsSync(fn)) continue;
  const r = JSON.parse(fs.readFileSync(fn, 'utf8')); const D = r.days || []; if (!D.length) continue;
  let nv = 0, noLJ = 0, fs_ = 0, lj = 0, dead = 0, fc = 0, win = { nv: 0, fs: 0 };
  for (const g of D) { nv += g.nv; noLJ += g.noLJ; fs_ += g.fuelShort; lj += g.lj; dead += g.dead; fc += g.fuelCov; }
  const L = D[D.length - 1], T = L.t1518 || {};
  // ★[덧붙임 둘] 첫 겨울 빈 마을 = 게임날 275~364(12 · 1 · 2월 — crops.monthOf 정본) 동안 인구 0 이었던 마을 수.
  //   winEmptyEnd = 364 날(첫 겨울 끝) 의 빈 마을 수(날 칸 `empty`) · winEmptyMax = 그 날들의 `empty` 최댓값 · winEmptyAny = 한 번이라도 빈 마을 이름 수(관찰기가 이름을 적은 판만 · 없으면 winEmptyMax).
  const W = D.filter((g) => g.day >= 275 && g.day <= 364), WL = W[W.length - 1];
  res[a + '-' + s] = { lastDay: L.day, err: r.err, pop: L.pop, empty: L.empty, ljEnd: L.lj, ljMean: lj / D.length, noLJpct: pct(noLJ, nv), fuelShortPct: pct(fs_, nv), fuelCovMean: fc / Math.max(1, nv),
    happy: L.nv ? L.happy / L.nv : NaN, health: L.nv ? L.health / L.nv : NaN, econDead: dead,
    winEmptyEnd: WL ? WL.empty : NaN, winEmptyMax: W.length ? Math.max(...W.map((g) => g.empty)) : NaN, winEmptyAny: r.winEmpty ? Object.keys(r.winEmpty).length : (W.length ? Math.max(...W.map((g) => g.empty)) : NaN),
    hpBodyDays: T.hpBodyDays || 0, hpLost: T.hpLost || T.hp || 0, froze: T.froze || 0, steps: T.n || 0, winSteps: T.winN || 0,
    winCold: T.winN ? T.winCold / T.winN : NaN, winColdMax: T.winColdMax || 0, winF: T.winN ? T.winF / T.winN : NaN, cold: T.n ? T.cold / T.n : NaN };
}
const L = [];
L.push('# T1518 판 표 — 서버 기준선 판 조건 · 가상 시계 · 400날 · 팔 셋 × 끔/켬 × 3시드 (관찰기 t1518-observe.js · 스크립트가 낸 표)');
L.push('| 팔 | 시드 | 끝 날 | 인구 | 빈 마을(끝) | 첫 겨울 빈 마을(끝 · 한 번이라도) | 나무꾼(끝 · 날 평균) | 나무꾼 없는 마을-날 % | 땔감 모자란 마을-날 % | 충당률 평균 | 행복(끝) | 건강(끝) | econ 죽음 | 집 안 몸 걸음 | 겨울 집 안 추위 평균 · 최대 | 겨울 화덕 세기 평균 | 추위로 HP 깎인 몸-날 | 얼어 죽음 |');
L.push('|---|---|---:|---:|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|');
for (const a of ARMS) for (const s of SEEDS) { const x = res[a + '-' + s]; if (!x) { L.push(`| ${a} | ${s} | (없음) |`); continue; }
  L.push(`| ${a} | ${s} | ${x.lastDay} | ${x.pop} | ${x.empty} | ${x.winEmptyEnd} · ${x.winEmptyAny} | ${x.ljEnd} · ${f1(x.ljMean)} | ${f1(x.noLJpct)} | ${f1(x.fuelShortPct)} | ${f3(x.fuelCovMean)} | ${f3(x.happy)} | ${f3(x.health)} | ${x.econDead} | ${x.steps} | ${f3(x.winCold)} · ${f3(x.winColdMax)} | ${f3(x.winF)} | ${x.hpBodyDays} | ${x.froze} |`); }
L.push('');
L.push('## 켬 ÷ 끔(짝) — 인구비 · 나무꾼 없는 마을-날 · 땔감 모자란 마을-날 · 빈 마을');
L.push('| 팔 | 시드 | 인구 끔 → 켬 (비) | 나무꾼 없는 % 끔 → 켬 | 땔감 모자란 % 끔 → 켬 | 빈 마을(끝) 끔 → 켬 | 첫 겨울 빈 마을 끔 → 켬 | 행복 끔 → 켬 |');
L.push('|---|---|---|---|---|---|---|---|');
const agg = {};
for (const g of ['A', 'B', 'C']) for (const s of SEEDS) { const o = res[g + '0-' + s], n = res[g + '1-' + s]; if (!o || !n) { L.push(`| ${g} ${NAME[g]} | ${s} | (짝 없음) |`); continue; }
  const ratio = n.pop / o.pop; (agg[g] = agg[g] || []).push({ ratio, o, n });
  L.push(`| ${g} ${NAME[g]} | ${s} | ${o.pop} → ${n.pop} (${ratio.toFixed(3)}) | ${f1(o.noLJpct)} → ${f1(n.noLJpct)} | ${f1(o.fuelShortPct)} → ${f1(n.fuelShortPct)} | ${o.empty} → ${n.empty} | ${o.winEmptyAny} → ${n.winEmptyAny} | ${f3(o.happy)} → ${f3(n.happy)} |`); }
L.push('');
L.push('## 팔마다 세 시드 평균');
for (const g of Object.keys(agg)) { const A = agg[g], m = (f) => A.reduce((t, x) => t + f(x), 0) / A.length;
  L.push(`- ${g} ${NAME[g]}(${A.length}시드): 인구비 ${m((x) => x.ratio).toFixed(3)}(${A.map((x) => x.ratio.toFixed(3)).join(' · ')}) · 나무꾼 없는 마을-날 ${f1(m((x) => x.o.noLJpct))} → ${f1(m((x) => x.n.noLJpct))} % · 땔감 모자란 마을-날 ${f1(m((x) => x.o.fuelShortPct))} → ${f1(m((x) => x.n.fuelShortPct))} % · 빈 마을 합 ${A.reduce((t, x) => t + x.o.empty, 0)} → ${A.reduce((t, x) => t + x.n.empty, 0)} · 첫 겨울 빈 마을 합(끝 364날 · 한 번이라도) ${A.reduce((t, x) => t + x.o.winEmptyEnd, 0)} · ${A.reduce((t, x) => t + x.o.winEmptyAny, 0)} → ${A.reduce((t, x) => t + x.n.winEmptyEnd, 0)} · ${A.reduce((t, x) => t + x.n.winEmptyAny, 0)} · 행복 ${f3(m((x) => x.o.happy))} → ${f3(m((x) => x.n.happy))} · 추위로 HP 깎인 몸-날 ${A.reduce((t, x) => t + x.n.hpBodyDays, 0)} · 얼어 죽음 ${A.reduce((t, x) => t + x.n.froze, 0)} · 겨울 집 안 추위 ${f3(m((x) => x.n.winCold))}(최대 ${f3(Math.max(...A.map((x) => x.n.winColdMax)))})`); }
fs.writeFileSync(path.join(OUT, 'table.txt'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'table.json'), JSON.stringify(res, null, 1));
console.log(L.slice(-4).join('\n'));
