// (@regress 없음 — 표 기계 · T1714 덧붙임 · 판정 0 · 제품 무접촉)
// === scripts/t1714b-table.js — t1703-observe(`… T1714_X=1 T1714B_X=1`) 원자료로 ㉤ ⓧ ⓨ · 굶는 · 추운 마을 짐의 실제 받은 ÷ 보낸 · 맞바꿀 것 ===
//   node scripts/t1714b-table.js <원자료 폴더(off-1020.json · off-7.json)>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1714b', SEEDS = ['1020', '7'];
const GR = /rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/, FU = /^(wood|charcoal|straw|firewood)$/;
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f2 = (x) => (Number.isFinite(x) ? (Math.abs(x) < 0.01 && x !== 0 ? x.toExponential(1) : (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en') : x.toFixed(2))) : '—'), pc = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + ' %' : '—');
const rows = [];
for (const s of SEEDS) { const j = JSON.parse(fs.readFileSync(path.join(D, `off-${s}.json`), 'utf8')); const C = Object.fromEntries(j.meta.cols.map((k, i) => [k, i])); for (const r of j.car) { const o = {}; for (const k in C) o[k] = r[C[k]]; o.seed = s; if (o.bel > 0 && o.kind >= 0) rows.push(o); } }
const starvG = (r) => GR.test(r.res) && r.toFEd < 1, coldF = (r) => FU.test(r.res) && r.toCold < 1;
const TAU = 0.03, MARGIN = 0.95, TC = 2.0;
const p0 = (r) => r.bel * MARGIN * (1 - TAU) - (r.pFd || 0) * (1 + TAU) - TC * r.dist / 1000;
const pv = (b, own, r) => b * MARGIN - (own || 0) * (1 + TAU) - TC * r.dist / 1000;
const out = [], P = (x) => out.push(x), amtAll = rows.reduce((t, r) => t + r.amt, 0);
P('# T1714 덧붙임 표 — ㉤(정산 함수 꼴을 T1711 ㉠ 목표 곡선 위에서) · 실제 받은 ÷ 보낸 · 맞바꿀 것(랩 t17 끔 · 시드 1020 · 7 × 400날)'); P('');
P('㉤: 팔기 = 받는 마을 ㉠ 곡선으로 제 짐 적분 · 대금 × 0.97 ÷ 1.03 → 받는 곳간의 모든 품목(1 넘는 칸 · 제 품목 뺌)을 "보내는 마을 값 ÷ 받는 마을 ㉠ 값"이 큰 것부터 ㉠ 곡선 적분으로 되사기(대금이 다할 때까지 · 한 낱개만 남김) → 되산 것을 보내는 마을 값으로(ⓧ = 보내는 마을 ㉠ 값 · ⓨ = max(ⓧ, 순수출가 `netExportFn`)) ÷ 실은 양. 떠나는 셈 = ㉤ × 0.95 − 보내는 마을 ㉠ 제 품목 값 × 1.03 − 운반비. 곡선 둘(받는 · 보내는)은 떠난 날 끝 곳간 · ㉠ 목표(먹을 것 = 합친 열량 · 먹지 않는 생존 몫 품목 = `_consEMA` × 30 · 그 밖 그대로).'); P('');
P('| 셈 | 떠난 짐 | 안 떠남 | 빈 곳간으로 | 손절 | 교역량 | 굶는 마을 곡식 짐 | 추운 마을 땔감 짐 |'); P('|---|---|---|---|---|---|---|---|');
const cf = {};
for (const [nm, ok] of [['지금', () => true], ['㉣ 지금 곡선 · 정산 함수(T1714)', (r) => !(pv(r.d4 || 0, r.pFd, r) <= 0 && p0(r) > 0)], ['㉤ ⓧ 제 마을 값', (r) => !(pv(r.e5x || 0, r.e5own, r) <= 0 && p0(r) > 0)], ['㉤ ⓨ max(제 마을 값 · 순수출가)', (r) => !(pv(r.e5y || 0, r.e5own, r) <= 0 && p0(r) > 0)]]) {
  let go = 0, amt = 0, emp = 0, bail = 0, sg = 0, cfu = 0;
  for (const r of rows) { if (!ok(r)) continue; go++; amt += r.amt; if (r.st0 <= 0) emp++; if (r.kind >= 1) bail++; if (starvG(r)) sg++; if (coldF(r)) cfu++; }
  cf[nm] = { go, emp: emp / go, bail, amt: amt / amtAll, sg, cfu };
  P(`| ${nm} | ${go} | ${pc(1 - go / rows.length)} | ${pc(emp / go)} | ${bail} | ${pc(amt / amtAll)} | ${sg} | ${cfu} |`); }
P('');
const SG = rows.filter(starvG), CF = rows.filter(coldF);
for (const [nm, X] of [['굶는 마을 곡식', SG], ['추운 마을 땔감', CF]]) {
  P(`${nm} 짐 ${X.length}: ㉤ ⓧ ÷ 보내는 ㉠ 값 가운데 ${f2(q(X.map((r) => r.e5x / r.e5own), 0.5))} · ⓨ ${f2(q(X.map((r) => r.e5y / r.e5own), 0.5))} · 받는 마을 ㉠ 곡선 판 값(제 짐 적분 · 낱개) ÷ 보내는 ㉠ 값 가운데 ${f2(q(X.map((r) => r.own1 / r.bel * r.bel / (r.e5own || NaN)), 0.5))}`); }
P('');
// 2
P('## 실제 정산에서 받은 것 ÷ 보낸 것(둘 다 보내는 마을 값 · 정산된 짐)'); P('');
P('받은 것 = 되사 온 양 × 찍어 둔 보내는 마을 값(`pricesFrom`) · 보낸 것 = 실은 양 × 떠날 때 보내는 마을 값(`pFrom_at_depart`).'); P('');
P('| 짐 | 정산된 짐 | 받은 ÷ 보낸 10 · 50 · 90 % | 손해(< 1) 몫 | 되사 온 품목(많은 셋) |'); P('|---|---|---|---|---|');
const sum2 = {};
for (const [nm, X] of [['굶는 마을 곡식', SG], ['추운 마을 땔감', CF], ['모든 짐', rows]]) { const Y = X.filter((r) => r.kind === 0 && r.retAmt != null), R = Y.map((r) => r.retHome / (r.amt * r.pFd));
  sum2[nm] = { n: Y.length, med: q(R, 0.5), loss: R.filter((x) => x < 1).length / R.length };
  const top = Object.entries(Y.reduce((o, r) => (o[r.ret || '없음'] = (o[r.ret || '없음'] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${n}`).join(' · ');
  P(`| ${nm} | ${Y.length} | ${[0.1, 0.5, 0.9].map((p) => f2(q(R, p))).join(' · ')} | ${pc(sum2[nm].loss)} | ${top} |`); }
P('');
// 3
P('## 맞바꿀 것이 있었나(떠날 때 받는 곳간 · 보내는 마을 값표가 기준값보다 높게 치는 품목)'); P('');
P('| 짐 | 짐 수 | 맞바꿀 품목이 하나라도 있던 몫 | 그 품목 수 가운데 | 그것만으로 짐 값(양 × 보내는 마을 값)을 치를 수 있던 몫 | 가장 큰 품목(많은 다섯) |'); P('|---|---|---|---|---|---|');
const sum3 = {};
for (const [nm, X] of [['굶는 마을 곡식', SG], ['추운 마을 땔감', CF], ['모든 짐', rows]]) { const has = X.filter((r) => r.mbN > 0), pay = X.filter((r) => r.mbVal >= r.amt * r.pFd);
  sum3[nm] = { has: has.length / X.length, pay: pay.length / X.length };
  const top = Object.entries(has.reduce((o, r) => (o[r.mbTop] = (o[r.mbTop] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k} ${n}`).join(' · ');
  P(`| ${nm} | ${X.length} | ${pc(sum3[nm].has)} | ${f2(q(X.map((r) => r.mbN), 0.5))} | ${pc(sum3[nm].pay)} | ${top} |`); }
P('');
fs.writeFileSync(path.join(D, 'sum.json'), JSON.stringify({ cf, sum2, sum3 }, null, 1));
console.log(out.join('\n'));
