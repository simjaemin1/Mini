#!/usr/bin/env node
// T1593 표 — node 계측/T1593_2026-12-04/도구/table.js  (쓰기: 계측/T1593_2026-12-04/표.md · 화면 tail -n 3)
// 730날 다 찬 시드만. days[] 는 날마다 한 줄(d = 0..729). tickMax 는 가상 시계 틱(날 ≈ 8틱) — 체감 틱 아님.
const fs = require('fs'), path = require('path');
const HERE = __dirname, RUNS = path.join(HERE, 'runs'), OUT = path.join(HERE, '..', '표.md');
const BASE = path.join(HERE, '..', '..', '서버기준선_후보_T1593_2026-12-04.json');
const SEEDS = [1020, 7, 42], NEED = 730, THR = 0.05;
const load = (a, s) => { try { return JSON.parse(fs.readFileSync(path.join(RUNS, a + '_' + s, 'pop.json'), 'utf8')); } catch (e) { return null; } };
const sum = (a) => a.reduce((s, x) => s + x, 0), mean = (a) => (a.length ? sum(a) / a.length : 0);
const f = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : '—');
const pc = (a, b) => (a ? ((b / a - 1) * 100).toFixed(1) + ' %' : '—');
const R = [];
const done = [], seedRes = {};
for (const s of SEEDS) {
  const O = load('OFF', s), N = load('ON', s);
  if (!O || !N || !O.days || !N.days || O.days.length < NEED || N.days.length < NEED) { R.push(`<!-- 시드 ${s}: 730날 아직 아님 — 건너뜀 -->`); continue; }
  const st = (j) => {
    const D = j.days.slice(0, NEED), last = D.slice(-100), act = D.slice(1);
    const iso = D.map((x) => x.iso | 0);
    return { D, last, popEnd: D.at(-1).pop, empEnd: D.at(-1).empty, empMax: Math.max(...D.map((x) => x.empty | 0)),
      isoDays: iso.filter((x) => x > 0).length, isoTot: sum(iso), tAmt: sum(D.map((x) => x.tradeAmt)), tOk: sum(D.map((x) => x.tradesOk)), tAll: sum(D.map((x) => x.trades)),
      cpu: mean(D.map((x) => x.tickCpuMs)) / 1000, cpuL: mean(last.map((x) => x.tickCpuMs)) / 1000, tickMax: Math.max(...act.map((x) => x.tickMax || 0)),
      dead: D.at(-1).dead, vpEnd: D.at(-1).vp, vpL: j.names.map((_, i) => mean(last.map((x) => x.vp[i]))) };
  };
  const o = st(O), n = st(N); done.push(s);
  const low = [];
  O.names.forEach((nm, i) => {
    const a = o.vpEnd[i], b = n.vpEnd[i], la = o.vpL[i], lb = n.vpL[i];
    const f1 = a > 0 && b < a * (1 - THR), f2 = la > 0 && lb < la * (1 - THR);
    if (f1 || f2) low.push({ seed: s, i, nm, a, b, la, lb, f1, f2 });
  });
  seedRes[s] = { o, n, low, O, N };
}
R.unshift('', '## 1. 시드별 끔(OFF) ↔ 켬(ON)', '');
let base = null; try { const b = JSON.parse(fs.readFileSync(BASE, 'utf8')); base = b.byseed['1020'].eight.pop; } catch (e) {}
if (!done.length) R.push('(730날 끝난 시드 없음)');
for (const s of done) {
  const { o, n } = seedRes[s];
  R.push(`### 시드 ${s}`, '', '| 항목 | 끔 | 켬 | 변화 |', '|---|---|---|---|',
    `| 끝 인구 | ${o.popEnd} | ${n.popEnd} | 켬÷끔 ${f(n.popEnd / o.popEnd, 3)} |`,
    `| 빈 마을 끝 | ${o.empEnd} | ${n.empEnd} | |`, `| 빈 마을 최대 | ${o.empMax} | ${n.empMax} | |`,
    `| 캐러밴 못 닿은 날 (iso>0) | ${o.isoDays} | ${n.isoDays} | |`, `| iso 합 | ${o.isoTot} | ${n.isoTot} | |`,
    `| 교역량 tradeAmt 합 | ${f(o.tAmt, 1)} | ${f(n.tAmt, 1)} | ${pc(o.tAmt, n.tAmt)} |`,
    `| 교역 성사 tradesOk 합 (시도 trades) | ${o.tOk} (${o.tAll}) | ${n.tOk} (${n.tAll}) | ${pc(o.tOk, n.tOk)} |`,
    `| 틱 CPU 하루 평균 (초) | ${f(o.cpu)} | ${f(n.cpu)} | ${pc(o.cpu, n.cpu)} |`,
    `| 틱 CPU 하루 평균, 끝 100날 (초) | ${f(o.cpuL)} | ${f(n.cpuL)} | ${pc(o.cpuL, n.cpuL)} |`,
    `| 가장 긴 틱 (가상 시계 틱 ms · 0날 부팅 뺌 · 체감 틱 아님) | ${f(o.tickMax, 0)} | ${f(n.tickMax, 0)} | ${pc(o.tickMax, n.tickMax)} |`,
    `| 죽은 수 (누계 끝) | ${o.dead} | ${n.dead} | ${n.dead - o.dead} |`, '');
}
R.push('## 2. 마을별 — 켬이 끔보다 5 % 넘게 낮은 마을', '',
  '조건: 끝날(729) 인구 또는 끝 100날 평균 인구가 켬 < 끔×0.95. 마을별 캐러밴/길 정보: pop.json 에는 **없음** (iso 는 날마다 전체 합 하나뿐 · road/t1492 는 런 전체 합계) — 아래 iso 는 직전 50날 합(전체 마을).', '');
const allLow = [];
for (const s of done) {
  const { o, n, low, O, N } = seedRes[s];
  R.push(`### 시드 ${s} — ${low.length} 마을 / ${O.names.length}`, '');
  if (!low.length) { R.push('없음', ''); continue; }
  R.push('| 마을 | 끝 끔 | 끝 켬 | 끝 비 | 끝100 평균 끔 | 켬 | 비 | 걸린 쪽 |', '|---|---|---|---|---|---|---|---|');
  for (const l of low) { allLow.push(l); R.push(`| ${l.nm} | ${l.a} | ${l.b} | ${f(l.b / l.a, 3)} | ${f(l.la, 1)} | ${f(l.lb, 1)} | ${f(l.lb / l.la, 3)} | ${[l.f1 ? '끝날' : '', l.f2 ? '100평균' : ''].filter(Boolean).join('+')} |`); }
  R.push('');
  for (const l of low) {
    R.push(`#### 시드 ${s} · ${l.nm}`, '', '| 날 | 끔 인구 | 켬 인구 | iso 끔/켬 (직전 50날 합) |', '|---|---|---|---|');
    const days = []; for (let d = 0; d < NEED; d += 50) days.push(d); days.push(NEED - 1);
    for (const d of days) {
      const isoSum = (j) => sum(j.days.slice(Math.max(1, d - 49), d + 1).map((x) => x.iso | 0));
      R.push(`| ${d} | ${O.days[d].vp[l.i]} | ${N.days[d].vp[l.i]} | ${isoSum(O)}/${isoSum(N)} |`);
    }
    R.push('');
  }
}
R.push('## 3. 시드 섞음', '');
const ratios = SEEDS.map((s) => (done.includes(s) ? f(seedRes[s].n.popEnd / seedRes[s].o.popEnd, 3) : '—'));
R.push(`- 끔비(켬÷끔 끝 인구): ${ratios.join(' · ')}`);
let worst = null;
for (const s of done) { const { o, n, O } = seedRes[s]; O.names.forEach((nm, i) => { if (o.vpEnd[i] > 0) { const r = n.vpEnd[i] / o.vpEnd[i]; if (!worst || r < worst.r) worst = { s, nm, a: o.vpEnd[i], b: n.vpEnd[i], r }; } }); }
R.push(worst ? `- 가장 나쁜 마을(끝날 비): 시드 ${worst.s} ${worst.nm} ${worst.a} → ${worst.b} (${f(worst.r, 3)})` : '- 가장 나쁜 마을: —');
let worstL = null;
for (const s of done) { const { o, n, O } = seedRes[s]; O.names.forEach((nm, i) => { if (o.vpL[i] > 0) { const r = n.vpL[i] / o.vpL[i]; if (!worstL || r < worstL.r) worstL = { s, nm, a: o.vpL[i], b: n.vpL[i], r }; } }); }
R.push(worstL ? `- 가장 나쁜 마을(끝 100날 평균 비): 시드 ${worstL.s} ${worstL.nm} ${f(worstL.a, 1)} → ${f(worstL.b, 1)} (${f(worstL.r, 3)})` : '');
const names = {}; for (const l of allLow) (names[l.nm] = names[l.nm] || []).push(l.seed);
R.push(`- 두 시드 이상에서 걸린 마을: ${Object.entries(names).filter(([, v]) => v.length > 1).map(([k, v]) => k + '(' + v.join(',') + ')').join(' · ') || '없음'}`);
R.push(`- 기준선 후보(시드 1020 · 400날 · 켬 · 집 끔 · VILLAGE_CARAVAN_MAX=0 · 계측/서버기준선_후보_T1593_2026-12-04.json byseed.1020.eight.pop): ${base == null ? '—' : base} — 판 조건이 달라 730날 표와 직접 비교 안 됨`);
const per = (fn) => SEEDS.map((s) => (done.includes(s) ? fn(seedRes[s]) : '—')).join(' · ');
const nLow = SEEDS.map((s) => (done.includes(s) ? seedRes[s].low.length : '—')).join(' · ');
const first = `730날 인구 끔비 ${ratios.join(' · ')} · 빈 마을 ${per((r) => r.o.empEnd)} → ${per((r) => r.n.empEnd)} · 못 닿은 날 ${per((r) => r.o.isoDays)} → ${per((r) => r.n.isoDays)} · 하루 CPU ${per((r) => f(r.o.cpu))} → ${per((r) => f(r.n.cpu))}초 · 5 % 넘게 낮은 마을 ${nLow} · 기준선 후보 인구 ${base == null ? '—' : base}`;
const head = ['# T1593 표 — 길 규칙 끔 ↔ 켬 · 730날 (자동 생성 · table.js)', '', first, '',
  '주: days[] 는 날마다 한 줄(730줄). 틱 = 가상 시계 틱(날 ≈ 8틱). 빈 마을·못 닿은 날·CPU 는 시드 차례 1020 · 7 · 42 (— = 아직). 5 % 마을 수는 끝날 또는 끝100평균 기준 합집합.'];
fs.writeFileSync(OUT, head.concat(R).join('\n') + '\n');
console.log(first);
