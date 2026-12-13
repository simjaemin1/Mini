// (@regress 없음 — 표 기계 · T1703 · 판정 0 · 제품 무접촉)
// === scripts/t1703-table.js — t1703-observe 원자료(끔)로 T1703 할 일 1 · 2 · 4 표 ===
//   node scripts/t1703-table.js <원자료 폴더(a0-1020.json · a0-7.json)>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1703';
const TAU = 0.03, MARGIN = 0.95, TC1000 = 2.0, EPS = 1e-9;
const GROUPS = [['곡식', /rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/], ['나무', /wood|timber|log|plank|charcoal|bark/], ['돌', /stone|flint|granite|slate|clay|salt/]];
const grp = (r) => { for (const [n, re] of GROUPS) if (re.test(r)) return n; return '그 밖'; };
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f2 = (x) => (Number.isFinite(x) ? (Math.abs(x) < 0.01 && x !== 0 ? x.toExponential(1) : x.toFixed(2)) : '—'), pc = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + ' %' : '—');
const L = (a, b) => Math.log(Math.max(EPS, a) / Math.max(EPS, b));
const rows = [];
for (const s of ['1020', '7']) { const f = path.join(D, `a0-${s}.json`); if (!fs.existsSync(f)) continue; const j = JSON.parse(fs.readFileSync(f, 'utf8')); const C = Object.fromEntries(j.meta.cols.map((k, i) => [k, i]));
  for (const r of j.car) { const o = {}; for (const k in C) o[k] = r[C[k]]; o.seed = s; if (o.bel > 0 && o.kind >= 0) rows.push(o); } }
const out = [], P = (x) => out.push(x);
P('# T1703 표 — 끔(소식 나이 0)에서 믿은 값 → 닿은 값 차를 가른다(랩 t17 · 시드 1020 · 7 × 400날 · `T1625_KNOWN_WORLD` 끔)');
P('');
P(`짐 ${rows.length}대(팜 ${rows.filter((r) => r.kind === 0).length} · 빈손 귀환 ${rows.filter((r) => r.kind === 1).length} · 재경로 ${rows.filter((r) => r.kind === 2).length}). 값은 모두 제품 함수(\`_priceNowV2\` · \`_impactSellV2\`)를 받는 마을의 겉(곳간 그 칸만 바꾼 것)에 불러 쟀다 — 끈 판 출력 같음(관찰기 있음 ↔ 없음 60날 diff 0).`);
P('');
P('**차례(제품):** 떠나는 셈은 받는 마을 값표(`b.prices`) × 0.95 를 그대로 곱한다. 닿으면 그 자리에서 받는 마을 그림자 값을 **찍기만** 하고(T707 장 · `c._t707.pTo` = 닿은 값), 팔기(`_impactSellV2` 적분 · 곳간에 더함)는 **다음 날 머리**에 한꺼번에 한다(`settleMarketsV2`). 그래서 같은 날 닿은 남의 짐은 내 닿은 값을 못 누르고, **어제까지 닿아 정산된 짐**이 누른다. 제 짐의 누름은 닿은 값 뒤(판 값 평균)에만 든다.');
P('');
// 1. 가르기
P('## 1. 믿은 값 → 닿은 값(→ 판 값) 차의 몫 — 로그 차를 짐마다 더한 몫');
P('');
P('갈래(로그): ① 값표 늦음 = ln(떠날 때 그림자 값 S0 ÷ 믿은 값) ② 받는 마을 살림(맥락) = ln(닿은 날 맥락 · 떠날 때 곳간 값 ÷ S0) ③ 먼저 닿은 제 마을 짐 = 떠난 뒤 닿기 전 정산된 같은 마을발 짐을 곳간에 더한 값 비 ④ 먼저 닿은 다른 마을 짐 ⑤ 받는 마을 살림(곳간) = 남은 것(제 산출 · 먹음 · 그 밖 들고남) ⑥ 제 짐 = ln(판 값 평균 ÷ 닿은 값). "닿은 값 몫"은 ①~⑤ 합에 대한 몫 · "판 값 몫"은 ①~⑥ 합에 대한 몫. 음수 = 그 갈래가 값을 올렸다.');
P('');
const comp = (R) => { let t = [0, 0, 0, 0, 0, 0]; for (const r of R) { const a = [L(r.S0, r.bel), L(r.pA0, r.S0), L(r.pA1, r.pA0), L(r.pA2, r.pA1), L(r.pArr, r.pA2), r.kind === 0 ? L(r.pSale, r.pArr) : 0]; if (a.every(Number.isFinite)) for (let i = 0; i < 6; i++) t[i] += a[i]; } return t; };
P('| 갈래 | 짐 | 닿은 값 ÷ 믿은 값 가운데 | 판 값 ÷ 믿은 값 가운데(팜) | ① 값표 | ② 살림(맥락) | ③ 제 마을 짐 | ④ 다른 마을 짐 | ⑤ 살림(곳간) | → 닿은 값 몫 합 | ⑥ 제 짐(판 값 몫) | ①~⑤ (판 값 몫) |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|');
const sum = {};
for (const g of ['모두', '곡식', '나무', '돌', '그 밖']) {
  const R = rows.filter((r) => g === '모두' || grp(r.res) === g); if (!R.length) continue;
  const t = comp(R), a5 = t.slice(0, 5).reduce((x, y) => x + y, 0), a6 = a5 + t[5];
  sum[g] = { n: R.length, t, sh: t.slice(0, 5).map((x) => x / a5), own6: t[5] / a6, rest6: a5 / a6, medArr: q(R.map((r) => r.pArr / r.bel), 0.5), medSale: q(R.filter((r) => r.kind === 0).map((r) => r.pSale / r.bel), 0.5) };
  const S = sum[g];
  P(`| ${g} | ${R.length} | ${f2(S.medArr)} | ${f2(S.medSale)} | ${pc(S.sh[0])} | ${pc(S.sh[1])} | ${pc(S.sh[2])} | ${pc(S.sh[3])} | ${pc(S.sh[4])} | 100 % | ${pc(S.own6)} | ${pc(S.rest6)} |`);
}
P('');
P('### 1-ㄴ. 짐마다 무엇이 가장 컸나(닿은 값이 믿은 값의 80 % 미만인 짐만)');
P('');
const big = rows.filter((r) => r.pArr / r.bel < 0.8);
const top = [0, 0, 0, 0, 0]; for (const r of big) { const a = [L(r.S0, r.bel), L(r.pA0, r.S0), L(r.pA1, r.pA0), L(r.pA2, r.pA1), L(r.pArr, r.pA2)]; let m = 0; for (let i = 1; i < 5; i++) if (a[i] < a[m]) m = i; top[m]++; }
P(`80 % 미만 짐 ${big.length}(${pc(big.length / rows.length)}) 가운데 가장 크게 누른 갈래: ① 값표 ${top[0]} · ② 살림(맥락) ${top[1]} · ③ 제 마을 짐 ${top[2]} · ④ 다른 마을 짐 ${top[3]} · ⑤ 살림(곳간) ${top[4]}`);
P('');
P('### 1-ㄹ. ① 값표 늦음은 무엇인가 — 오늘 머리에 그 마을 · 그 품목으로 남의 짐이 정산됐나');
P('');
P('제품: 교역 고리 머리에서 마을마다 값표를 캐시(`pricesFor` — `_priceCache` 가 `TRADE_INTERVAL` 날 안이면 그대로)로 세우고, 마을이 제 차례에 새로 매긴 표를 그 칸에 덮는다. 그래서 고리에서 **받는 마을보다 먼저 도는 마을은 받는 마을의 어제 표**(어제 교역 때 매긴 것 — 오늘 머리 정산 · 오늘 마을 틱 전)를 읽는다. 관찰기는 떠난 틱 끝에 그림자 값(S0)을 잰다.');
P('');
P('| 오늘 머리 정산 | 짐 | ① 로그 합 몫(① 전체 대비) | S0 ÷ 믿은 값 가운데 |');
P('|---|---|---|---|');
{ const t1 = rows.reduce((a, r) => a + L(r.S0, r.bel), 0); for (const [nm2, g] of [['없음', (r) => !(r.inToday > 0)], ['있음', (r) => r.inToday > 0]]) { const R = rows.filter(g); if (!R.length) continue; const t = R.reduce((a, r) => a + L(r.S0, r.bel), 0); P(`| ${nm2} | ${R.length} | ${pc(t / t1)} | ${f2(q(R.map((r) => r.S0 / r.bel), 0.5))} |`); } }
P('');
P('### 1-ㄷ. 받는 마을 곳간이 비어 있던 짐(떠날 때 곳간 0) — 값 곡선 바닥');
P('');
const z = rows.filter((r) => r.st0 <= 0), nz = rows.filter((r) => r.st0 > 0);
P(`| 떠날 때 받는 곳간 | 짐 | 믿은 값 가운데 | 닿은 값 ÷ 믿은 값 가운데 | 제 짐만 부렸을 때 판 값 평균 ÷ 믿은 값 가운데(pOwn ÷ S0) |`);
P('|---|---|---|---|---|');
for (const [nm, R] of [['0(비었음)', z], ['> 0', nz]]) P(`| ${nm} | ${R.length} | ${f2(q(R.map((r) => r.bel), 0.5))} | ${f2(q(R.map((r) => r.pArr / r.bel), 0.5))} | ${f2(q(R.map((r) => r.pOwn / r.S0), 0.5))} |`);
P('');
// 2. 몰림
P('## 2. 몰림');
P('');
P('### 2-ㄱ. 떠난 뒤 닿기 전에 그 마을 · 그 품목에 먼저 정산된 남의 짐 수');
P('');
P('| 먼저 정산된 짐 | 내 짐 | 닿은 값 ÷ 믿은 값 가운데 | 80 % 미만 몫 | 손절 몫 |');
P('|---|---|---|---|---|');
const crowd = {};
for (const [lo, hi, nm] of [[0, 0, '0'], [1, 1, '1'], [2, 4, '2 ~ 4'], [5, 1e9, '5 넘음']]) { const R = rows.filter((r) => { const n = r.nInSame + r.nInOther; return n >= lo && n <= hi; }); const rt = R.map((r) => r.pArr / r.bel); crowd[nm] = { n: R.length, med: q(rt, 0.5) }; P(`| ${nm} | ${R.length} | ${f2(q(rt, 0.5))} | ${pc(rt.filter((x) => x < 0.8).length / R.length)} | ${pc(R.filter((r) => r.kind >= 1).length / R.length)} |`); }
P('');
P('### 2-ㄴ. 같은 날 같은 마을 · 같은 품목에 닿은 짐 수(받는 마을 × 날 × 품목)');
P('');
P('| 같은 날 닿은 짐 | 내 짐 | 닿은 값 ÷ 믿은 값 가운데 | 판 값 ÷ 믿은 값 가운데(팜) | 그날 판 뒤 값 ÷ 믿은 값 가운데 |');
P('|---|---|---|---|---|');
for (const [lo, hi, nm] of [[1, 1, '1(혼자)'], [2, 2, '2'], [3, 5, '3 ~ 5'], [6, 1e9, '6 넘음']]) { const R = rows.filter((r) => r.nSameDay >= lo && r.nSameDay <= hi); P(`| ${nm} | ${R.length} | ${f2(q(R.map((r) => r.pArr / r.bel), 0.5))} | ${f2(q(R.filter((r) => r.kind === 0).map((r) => r.pSale / r.bel), 0.5))} | ${f2(q(R.filter((r) => r.kind === 0).map((r) => r.pAfter / r.bel), 0.5))} |`); }
P('');
P('### 2-ㄷ. 한 번에 부린 양 ÷ 받는 마을 그 품목 하루 쓰는 양(지난 30날 평균 · 곳간 어제 + 생산 + 들어온 것 − 오늘)');
P('');
const ud = rows.filter((r) => r.use30 > 0).map((r) => ({ g: grp(r.res), x: r.amt / r.use30 }));
P(`| 갈래 | 짐(쓰는 양을 잰) | 가운데 날치 | 사분위(1 · 3) |`); P('|---|---|---|---|');
const days = {};
for (const g of ['모두', '곡식', '나무', '돌', '그 밖']) { const R = ud.filter((u) => g === '모두' || u.g === g).map((u) => u.x); if (!R.length) continue; days[g] = q(R, 0.5); P(`| ${g} | ${R.length} | ${f2(q(R, 0.5))} | ${f2(q(R, 0.25))} · ${f2(q(R, 0.75))} |`); }
P(`(쓰는 양을 못 잰 짐 ${rows.length - ud.length} — 받는 마을이 그 품목을 30날 안에 한 번도 안 줄였거나 첫 짐)`);
P('');
P('### 2-ㄹ. 떠날 때 이미 같은 마을 · 같은 품목으로 가던 짐(길 위 · 안 판 장 포함)');
P('');
P(`가운데 · 90 %: 모든 마을발 ${f2(q(rows.map((r) => r.rAllN), 0.5))} · ${f2(q(rows.map((r) => r.rAllN), 0.9))} 대 · 제 마을발 ${f2(q(rows.map((r) => r.rOwnN), 0.5))} · ${f2(q(rows.map((r) => r.rOwnN), 0.9))} 대 · 그날 같은 품목으로 함께 떠난 제 마을 짐(다른 목적지) 가운데 ${f2(q(rows.map((r) => r.sameDayOwn), 0.5))}`);
P('');
// 4. 셈
P('## 4. 셈만(원자료 위 · 세계 되먹임 없음)');
P('');
P('떠나는 셈 = 받는 값 × 0.95 × 0.97 − 제 마을 값 × 1.03 − 운반비(2.0 × 거리 ÷ 1000) · 도적 기대 손실 0(원자료에 없음). 믿은 값 자리에 넣은 것: **ⓐ** 믿은 값 × (떠날 때 받는 곳간에 제 짐만 부렸을 때 판 값 평균 ÷ 그때 값) · **ⓐ + 길 위(제 마을)** 같은 비를 이미 그 마을로 가는 제 마을 짐을 곳간에 더한 뒤로 · (참고) **ⓐ + 길 위(모든 마을)**. 손절은 닿은 값만 읽어 떠난 짐의 손절은 그대로 · 안 떠난 짐의 손절만 사라진다. 80 % 미만 = 닿은 값 ÷ 새 믿은 값.');
P('');
const profit = (b, r) => b * MARGIN * (1 - TAU) - (r.pFd || 0) * (1 + TAU) - TC1000 * r.dist / 1000;
P('| 셈 | 떠난 짐 | 안 떠남 | 손절 | 80 % 미만 | 교역량(떠난 짐 양) |');
P('|---|---|---|---|---|---|');
const cf = {};
const amtAll = rows.reduce((a, r) => a + r.amt, 0);
for (const [nm, fn] of [['지금(끔)', (r) => r.bel], ['ⓐ 제 짐 누름', (r) => r.bel * (r.pOwn / r.S0)], ['ⓐ + 길 위(제 마을)', (r) => r.bel * (r.pROwn / r.S0)], ['(참고) ⓐ + 길 위(모든 마을)', (r) => r.bel * (r.pRAll / r.S0)]]) {
  let go = 0, stay = 0, bail = 0, lt = 0, amt = 0;
  for (const r of rows) { const b = fn(r); if (!(b > 0) || (profit(b, r) <= 0 && profit(r.bel, r) > 0)) { stay++; continue; } go++; amt += r.amt; if (r.kind >= 1) bail++; if (r.pArr / b < 0.8) lt++; }
  cf[nm] = { go, stay, bail, lt, amtShare: amt / amtAll };
  P(`| ${nm} | ${go} | ${stay}(${pc(stay / rows.length)}) | ${bail} | ${lt} | ${pc(amt / amtAll)} |`);
}
P('');
fs.writeFileSync(path.join(D, 'sum.json'), JSON.stringify({ sum, crowd, days, cf, top, nBig: big.length, n: rows.length }, null, 1));
console.log(out.join('\n'));
