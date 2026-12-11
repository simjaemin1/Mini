// (@regress 없음 — 표 기계 · T1707 · 판정 0 · 제품 무접촉)
// === scripts/t1707-table.js — t1703-observe(`T1707_X=1`) 원자료로 ① 바닥 재고 마을-날 가름 ② 빈 곳간 짐의 받은 것 · 내놓을 수 있던 것 ④ 셈 ===
//   node scripts/t1707-table.js <원자료 폴더(off-1020.json · off-7.json)>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1707', SEEDS = ['1020', '7'];
const GR = /rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/;
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f2 = (x) => (Number.isFinite(x) ? (Math.abs(x) < 0.01 && x !== 0 ? x.toExponential(1) : (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en') : x.toFixed(2))) : '—'), pc = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + ' %' : '—');
const rows = [], H = {}, F = { vd: 0, fl: 0, tvd: 0, tfl: 0 };
for (const s of SEEDS) { const f = path.join(D, `off-${s}.json`); if (!fs.existsSync(f)) continue; const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.meta.err) console.error(s, j.meta.err);
  const C = Object.fromEntries(j.meta.cols.map((k, i) => [k, i]));
  for (const r of j.car) { const o = {}; for (const k in C) o[k] = r[C[k]]; o.seed = s; if (o.bel > 0 && o.kind >= 0) rows.push(o); }
  for (const k in F) F[k] += (j.f7 && j.f7[k]) || 0;
  for (const [k, h] of Object.entries(j.h7 || {})) { const t = H[k] || (H[k] = { bins: {}, n: 0 }); for (const [b, c] of Object.entries(h.bins)) t.bins[b] = (t.bins[b] || 0) + c; t.n += h.n; } }
const hq = (h, p) => { if (!h || !h.n) return NaN; const ks = Object.keys(h.bins).map(Number).sort((x, y) => x - y); let c = 0; for (const k of ks) { c += h.bins[k]; if (c >= p * h.n) return Math.pow(10, k * 0.02); } return NaN; };
const out = [], P = (x) => out.push(x), n = (k) => (H[k] ? H[k].n : 0);
P('# T1707 표 — 값 곡선 꼭대기: 아쉬움인가 · 치를 수 있나(랩 t17 끔 · 시드 1020 · 7 × 400날)');
P('');
P('계측기 `scripts/t1703-observe.cjs`(`T1707_X=1` — 끄면 T1703 출력 같음 · 60날 칸 diff 0). 두 시드 합.');
P('');
P('## 1. 바닥 재고 마을-날 — 아쉬움인가');
P('');
P(`마을-날 × 품목: 모든 값표 품목 ${F.vd.toLocaleString('en')} 가운데 바닥(유효 재고 ≤ 0.1) ${F.fl.toLocaleString('en')}(${pc(F.fl / F.vd)}) · 짐으로 오간 품목만 ${F.tvd.toLocaleString('en')} 가운데 ${F.tfl.toLocaleString('en')}(${pc(F.tfl / F.tvd)}). ⓑ · ⓒ 는 그 날 뒤 30날이 판 안에 있는 날만(마지막 30날은 ⓐ 만 셈).`);
P('');
P('ⓐ 안 쓰는 품목 = 그날 `_consEMA[r]`(30날 쓰임 흐름 · 값의 흐름 수요 칸) 0 · ⓑ 쓰는데 뒤 30날에 그 품목에 걸린 해 없음 · ⓒ 해 있음 · ⓤ 쓰는데 없을 때의 해를 세는 칸이 없는 품목(돌 · 원석 · 약재 · 장식 …). 품목에 걸린 해: 먹을 것 → 굶어 죽음 · 먹을 것 빚 · 땔감(나무 · 숯 · 짚) → `_fuelCov` < 1 · 옷감 → 추운 날 옷 덮음 < 1 · 도구 → 도구 바닥(`t1363ToolCrit`).');
P('');
for (const [pre, nm] of [['', '모든 값표 품목'], ['T', '짐으로 오간 품목만']]) {
  const tot = ['a', 'b', 'c', 'u'].reduce((s, c) => s + n(pre + c + '|모두'), 0);
  P(`### ${nm}(가른 바닥 마을-날 ${tot.toLocaleString('en')})`); P('');
  P('| 갈래 | ⓐ 안 씀 | ⓑ 써도 해 없음 | ⓒ 해 있음 | ⓤ 해 칸 없음 | 값 ÷ 기준값 가운데 ⓐ · ⓑ · ⓒ · ⓤ |'); P('|---|---|---|---|---|---|');
  for (const cl of ['모두', 'food', 'fuel', 'cloth', 'tool', 'other']) { const t = ['a', 'b', 'c', 'u'].reduce((s, c) => s + n(pre + c + '|' + cl), 0); if (!t) continue;
    P(`| ${{ 모두: '모두', food: '먹을 것', fuel: '땔감', cloth: '옷감', tool: '도구', other: '그 밖' }[cl]} (${t.toLocaleString('en')}) | ${pc(n(pre + 'a|' + cl) / t)} | ${pc(n(pre + 'b|' + cl) / t)} | ${pc(n(pre + 'c|' + cl) / t)} | ${pc(n(pre + 'u|' + cl) / t)} | ${['a', 'b', 'c', 'u'].map((c) => f2(hq(H[pre + c + '|' + cl], 0.5))).join(' · ')} |`); }
  P('');
}
P('ⓒ 의 해 갈래(모든 품목 · 한 마을-날이 여럿에 들 수 있음): ' + ['굶어 죽음', '먹을 것 빚', '땔감 모자람', '옷 없이 추움', '도구 바닥'].map((k) => `${k} ${n('k|' + k).toLocaleString('en')}(가운데 ${f2(hq(H['k|' + k], 0.5))})`).join(' · '));
P('');
P(`(참고) ⓑ · ⓤ 가운데 마을에 어떤 해든 뒤 30날에 있던 몫: ⓑ ${pc(n('x|b') / Math.max(1, n('b|모두')))} · ⓤ ${pc(n('x|u') / Math.max(1, n('u|모두')))}.`);
P('');
// 2
P('## 2. 빈 곳간에 닿은 짐 — 받은 것 · 내놓을 수 있던 것');
P('');
P('믿은 벌이 = 믿은 값 × 실은 양. 판 값 = 정산 적분(`_impactSellV2` · 닿은 곳간) × 양. 받은 것 = 정산이 되사 준 짐(`_returningAmt`) × ⓐ 기준값 · ⓑ 제 마을 값(찍어 둔 `pricesFrom`). 내놓을 수 있던 것 = 닿을 때 받는 마을 곳간(비축 뺀 것 · 1 넘는 칸)을 모두 기준값으로 · 잉여만 = 목표 넘는 몫만.');
P('');
const set = rows.filter((r) => r.kind === 0 && r.retAmt != null && r.offA != null);
P('| 갈래 | 짐 | 판 값 ÷ 믿은 벌이 10 · 50 · 90 % | 받은 것(기준값) ÷ 믿은 | 받은 것(제 마을 값) ÷ 믿은 | 내놓을 수 있던 것 ÷ 믿은 | 잉여만 ÷ 믿은 | 내놓을 것 < 믿은 벌이 |'); P('|---|---|---|---|---|---|---|---|');
const D3 = (a) => [0.1, 0.5, 0.9].map((p) => f2(q(a, p))).join(' · ');
const sum2 = {};
for (const [nm, f] of [['빈 곳간', (r) => r.st0 <= 0], ['찬 곳간', (r) => r.st0 > 0], ['빈 곳간 · 곡식', (r) => r.st0 <= 0 && GR.test(r.res)]]) { const X = set.filter(f), B = (r) => r.bel * r.amt;
  const a = { n: X.length, cr: q(X.map((r) => r.credit / B(r)), 0.5), rb: q(X.map((r) => r.retBase / B(r)), 0.5), rh: q(X.map((r) => r.retHome / B(r)), 0.5), of: q(X.map((r) => r.offA / B(r)), 0.5), os: q(X.map((r) => r.offAS / B(r)), 0.5), lt: X.filter((r) => r.offA < B(r)).length / X.length };
  sum2[nm] = a;
  P(`| ${nm} | ${X.length} | ${D3(X.map((r) => r.credit / B(r)))} | ${D3(X.map((r) => r.retBase / B(r)))} | ${D3(X.map((r) => r.retHome / B(r)))} | ${D3(X.map((r) => r.offA / B(r)))} | ${D3(X.map((r) => r.offAS / B(r)))} | ${pc(a.lt)} |`); }
P('');
const emp = set.filter((r) => r.st0 <= 0);
P(`빈 곳간 짐 가운데 되사 온 짐 없음(받은 것 0) ${pc(emp.filter((r) => !(r.retAmt > 0)).length / emp.length)} · 믿은 벌이 가운데 ${f2(q(emp.map((r) => r.bel * r.amt), 0.5))} ↔ 받는 마을 내놓을 수 있던 것 가운데 ${f2(q(emp.map((r) => r.offA), 0.5))}.`);
P('');
// 4
P('## 4. 셈만 — 믿은 값을 받는 마을이 치를 수 있는 값으로 눌러 읽으면(원자료 위 · 세계 되먹임 없음)');
P('');
P('새 믿은 값 = min(믿은 값, 떠날 때 받는 마을이 내놓을 수 있던 것 ÷ 실은 양). 떠나는 셈은 T1703 §4 와 같다(받는 값 × 0.95 × 0.97 − 제 마을 값 × 1.03 − 2.0 × 거리 ÷ 1000). 굶는 마을 = 떠날 때 받는 마을 먹을 것(식량 환산)이 한 사람 하루치 아래.');
P('');
const TAU = 0.03, MARGIN = 0.95, TC = 2.0;
const profit = (b, r) => b * MARGIN * (1 - TAU) - (r.pFd || 0) * (1 + TAU) - TC * r.dist / 1000;
P('| 셈 | 떠난 짐 | 안 떠남 | 빈 곳간으로 | 손절 | 80 % 미만 | 교역량(양) | 굶는 마을로 가는 곡식 짐 | 먹을 것 빚 마을로 가는 곡식 짐 |'); P('|---|---|---|---|---|---|---|---|---|');
const cf = {}, amtAll = rows.reduce((a, r) => a + r.amt, 0);
for (const [nm, fn] of [['지금(끔)', (r) => r.bel], ['내놓을 수 있던 것 전부로 누름', (r) => Math.min(r.bel, (r.offD || 0) / r.amt)], ['(참고) 잉여만으로 누름', (r) => Math.min(r.bel, (r.offDS || 0) / r.amt)]]) {
  let go = 0, stay = 0, bail = 0, lt = 0, amt = 0, emp = 0, gs = 0, gd = 0;
  for (const r of rows) { const b = fn(r); if (!(b > 0) || (profit(b, r) <= 0 && profit(r.bel, r) > 0)) { stay++; continue; } go++; amt += r.amt; if (r.kind >= 1) bail++; if (r.pArr / b < 0.8) lt++; if (r.st0 <= 0) emp++; if (GR.test(r.res) && r.toFEd < 1) gs++; if (GR.test(r.res) && r.toDebt > 0) gd++; }
  cf[nm] = { go, stay, bail, lt, emp: emp / go, amt: amt / amtAll, gs, gd };
  P(`| ${nm} | ${go} | ${stay}(${pc(stay / rows.length)}) | ${pc(emp / go)} | ${bail} | ${pc(lt / go)} | ${pc(amt / amtAll)} | ${gs} | ${gd} |`); }
P('');
P(`(맥락) 굶는 마을로 간 짐 모두 ${rows.filter((r) => r.toFEd < 1).length} · 그 가운데 곡식 ${rows.filter((r) => r.toFEd < 1 && GR.test(r.res)).length} · 먹을 것 빚 마을로 간 짐 ${rows.filter((r) => r.toDebt > 0).length}.`);
fs.writeFileSync(path.join(D, 'sum.json'), JSON.stringify({ F, sum2, cf, n: rows.length }, null, 1));
console.log(out.join('\n'));
