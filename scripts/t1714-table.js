// (@regress 없음 — 표 기계 · T1714 · 판정 0 · 제품 무접촉)
// === scripts/t1714-table.js — t1703-observe(`T1705_DIST=1 T1707_X=1 T1711_X=1 T1714_X=1`) 원자료로 팔마다 한 표 + 셈 지금 · ㉢ · ㉣ ===
//   node scripts/t1714-table.js <원자료 폴더> <팔 이름들(쉼표 · 예 off,t726)>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1714', ARMS = (process.argv[3] || 'off,t726').split(','), SEEDS = ['1020', '7'];
const GR = /rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/, FU = /^(wood|charcoal|straw|firewood)$/;
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f2 = (x) => (Number.isFinite(x) ? (Math.abs(x) < 0.01 && x !== 0 ? x.toExponential(1) : (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en') : x.toFixed(2))) : '—'), pc = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + ' %' : '—');
const A = {};
for (const a of ARMS) { const X = A[a] = { rows: [], pop: [], fd: [], emp: [], cold: 0 };
  for (const s of SEEDS) { const f = path.join(D, `${a}-${s}.json`); if (!fs.existsSync(f)) continue; const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.meta.err) console.error(a, s, j.meta.err);
    const C = Object.fromEntries(j.meta.cols.map((k, i) => [k, i])); for (const r of j.car) { const o = {}; for (const k in C) o[k] = r[C[k]]; o.seed = s; if (o.bel > 0 && o.kind >= 0) X.rows.push(o); }
    const last = j.daily[j.daily.length - 1]; X.pop.push(last[1]); X.fd.push(last[2]); X.emp.push(last[4]); X.cold += j.daily.reduce((t, d) => t + (d[3] || 0), 0); } }
const out = [], P = (x) => out.push(x);
const starvG = (r) => GR.test(r.res) && r.toFEd < 1, coldF = (r) => FU.test(r.res) && r.toCold < 1;
P(`# T1714 표 — 팔 ${ARMS.join(' · ')} (랩 t17 · 시드 1020 · 7 × 400날)`); P('');
P('| 칸 | ' + ARMS.join(' | ') + ' |'); P('|---|' + ARMS.map(() => '---').join('|') + '|');
const B = (r) => r.bel * r.amt;
const cols = [
  ['끝 인구(1020 · 7)', (X) => X.pop.join(' · ')], ['굶어 죽음(1020 · 7)', (X) => X.fd.join(' · ')], ['빈 마을(1020 · 7)', (X) => X.emp.join(' · ')], ['추운 마을-날(`_fuelCov` < 1 · 두 시드 합)', (X) => X.cold.toLocaleString('en')],
  ['교역(짐 · 양)', (X) => `${X.rows.length.toLocaleString('en')} · ${Math.round(X.rows.reduce((t, r) => t + r.amt, 0)).toLocaleString('en')}`],
  ['닿은 ÷ 믿은 가운데', (X) => f2(q(X.rows.map((r) => r.pArr / r.bel), 0.5))],
  ['받은 것(기준값) ÷ 믿은 벌이 가운데(정산된 짐)', (X) => f2(q(X.rows.filter((r) => r.kind === 0 && r.retAmt != null).map((r) => r.retBase / B(r)), 0.5))],
  ['판 값 ÷ 믿은 벌이 가운데', (X) => f2(q(X.rows.filter((r) => r.kind === 0).map((r) => r.credit / B(r)), 0.5))],
  ['손절', (X) => X.rows.filter((r) => r.kind >= 1).length], ['빈 곳간으로', (X) => pc(X.rows.filter((r) => r.st0 <= 0).length / X.rows.length)],
  ['굶는 마을로 가는 곡식 짐', (X) => X.rows.filter(starvG).length], ['추운 마을로 가는 땔감 짐', (X) => X.rows.filter(coldF).length]];
for (const [nm, fn] of cols) P(`| ${nm} | ${ARMS.map((a) => fn(A[a])).join(' | ')} |`);
P('');
// 셈
const TAU = 0.03, MARGIN = 0.95, TC = 2.0, profit = (b, pf, r) => b * MARGIN * (1 - TAU) - (pf || 0) * (1 + TAU) - TC * r.dist / 1000;
const profit4 = (d4, r) => d4 * MARGIN - (r.pFd || 0) * (1 + TAU) - TC * r.dist / 1000;
const cf = {};
for (const a of ARMS) { const rows = A[a].rows, amtAll = rows.reduce((t, r) => t + r.amt, 0);
  P(`## 셈 — 팔 ${a}(원자료 위 · 세계 되먹임 없음)`); P('');
  P('㉢ = T1711 ㉢(쓴 양 목표 + 치를 수 있는 값 + 제 짐 적분). ㉣ = 떠날 때 받는 마을 곳간(지금 아는 곳간)에 정산 함수 그대로: `_impactSellV2`(제 짐) → 대금 × 0.97 ÷ 1.03 으로 `_impactBuyV2`(되사 올 품목 = 떠날 때 정한 `returnRes`, 없거나 못 사면 값 비 가장 큰 품목 — 정산의 되찾기 줄과 같은 자) → 되산 양 × 제 마을 값 ÷ 실은 양. 떠나는 셈 ㉣ = ㉣ × 0.95 − 제 마을 값 × 1.03 − 운반비.'); P('');
  P('| 셈 | 떠난 짐 | 안 떠남 | 빈 곳간으로 | 손절 | 교역량(양) | 굶는 마을로 가는 곡식 짐 | 추운 마을로 가는 땔감 짐 |'); P('|---|---|---|---|---|---|---|---|');
  cf[a] = {};
  for (const [nm, ok] of [['지금', () => true], ['㉢', (r) => { const b = Math.min(r.own1, (r.offD || 0) / r.amt); return b > 0 && !(profit(b, r.pf1, r) <= 0 && profit(r.bel, r.pFd, r) > 0); }], ['㉣ 정산 함수', (r) => !(profit4(r.d4 || 0, r) <= 0 && profit(r.bel, r.pFd, r) > 0)]]) {
    let go = 0, amt = 0, emp = 0, bail = 0, sg = 0, cfu = 0, sg0 = 0, cf0 = 0; const lost = { g: [], f: [] };
    for (const r of rows) { if (starvG(r)) sg0++; if (coldF(r)) cf0++; if (!ok(r)) { if (starvG(r)) lost.g.push(r); if (coldF(r)) lost.f.push(r); continue; } go++; amt += r.amt; if (r.st0 <= 0) emp++; if (r.kind >= 1) bail++; if (starvG(r)) sg++; if (coldF(r)) cfu++; }
    cf[a][nm] = { go, emp: emp / go, bail, amt: amt / amtAll, sg, cfu, lost };
    P(`| ${nm} | ${go} | ${pc(1 - go / rows.length)} | ${pc(emp / go)} | ${bail} | ${pc(amt / amtAll)} | ${sg} | ${cfu} |`); }
  P('');
  const L = cf[a]['㉣ 정산 함수'].lost;
  for (const [k, nm] of [['g', '굶는 마을 곡식'], ['f', '추운 마을 땔감']]) { const X = L[k]; if (!X.length) continue;
    P(`㉣ 에서 빠진 ${nm} 짐 ${X.length}: 믿은 값 가운데 ${f2(q(X.map((r) => r.bel), 0.5))} · ㉣(제 마을 값으로 되산 것 ÷ 양) 가운데 ${f2(q(X.map((r) => r.d4), 0.5))} · 판 값 ÷ 믿은(제 짐 적분) 가운데 ${f2(q(X.map((r) => r.pOwn / r.S0), 0.5))} · 되산 양 0 몫 ${pc(X.filter((r) => !(r.d4qty > 0)).length / X.length)} · 되살 품목(많은 셋) ${Object.entries(X.reduce((o, r) => (o[r.d4res] = (o[r.d4res] || 0) + 1, o), {})).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([x, n]) => `${x} ${n}`).join(' · ')} · 제 마을 값 가운데 ${f2(q(X.map((r) => r.pFd), 0.5))}`); }
  P(''); }
fs.writeFileSync(path.join(D, 'sum.json'), JSON.stringify(Object.fromEntries(Object.entries(cf).map(([a, o]) => [a, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.assign({}, v, { lost: { g: v.lost.g.length, f: v.lost.f.length } })]))])), null, 1));
console.log(out.join('\n'));
