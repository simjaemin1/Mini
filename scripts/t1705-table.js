// (@regress 없음 — 표 기계 · T1705 · 판정 0 · 제품 무접촉)
// === scripts/t1705-table.js — t1703-observe(`T1705_DIST=1`) 원자료로 팔 셋(끔 · cal · 시장 전부) 한 표 + 값 ÷ 기준값 분포 ===
//   node scripts/t1705-table.js <원자료 폴더(off-1020.json · cal-1020.json · mkt-1020.json …)>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1705';
const ARMS = [['off', '끔'], ['cal', '`T1152_MARKET=1 T1152_ONLY=cal`'], ['mkt', '`T1152_MARKET=1`']], SEEDS = ['1020', '7'];
const GROUPS = [['곡식', /rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/], ['나무', /wood|timber|log|plank|charcoal|bark/], ['돌', /stone|flint|granite|slate|clay|salt/]];
const grp = (r) => { for (const [n, re] of GROUPS) if (re.test(r)) return n; return '그 밖'; };
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f2 = (x) => (Number.isFinite(x) ? (Math.abs(x) < 0.01 && x !== 0 ? x.toExponential(1) : (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en') : x.toFixed(2))) : '—'), pc = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + ' %' : '—');
const A = {};
for (const [a] of ARMS) { A[a] = { rows: [], daily: {}, hist: {} };
  for (const s of SEEDS) { const f = path.join(D, `${a}-${s}.json`); if (!fs.existsSync(f)) continue; const j = JSON.parse(fs.readFileSync(f, 'utf8')); const C = Object.fromEntries(j.meta.cols.map((k, i) => [k, i]));
    for (const r of j.car) { const o = {}; for (const k in C) o[k] = r[C[k]]; o.seed = s; if (o.bel > 0 && o.kind >= 0) A[a].rows.push(o); }
    A[a].daily[s] = j.daily || []; for (const [g, h] of Object.entries(j.hist || {})) { const t = A[a].hist[g] || (A[a].hist[g] = { bins: {}, n: 0, floor: 0, max: 0 }); for (const [b, c] of Object.entries(h.bins)) t.bins[b] = (t.bins[b] || 0) + c; t.n += h.n; t.floor += h.floor; t.max = Math.max(t.max, h.max); } } }
const hq = (h, p) => { const ks = Object.keys(h.bins).map(Number).sort((x, y) => x - y); let c = 0; const want = p * h.n; for (const k of ks) { c += h.bins[k]; if (c >= want) return Math.pow(10, k * 0.02); } return NaN; };
const out = [], P = (x) => out.push(x);
P('# T1705 표 — 깊이 곡선(T1152)을 켜면 빈 곳간 값 꼭대기와 몰림이 사라지나(랩 t17 · 시드 1020 · 7 × 400날 · 팔 셋)');
P('');
P('팔: ' + ARMS.map(([a, n]) => `${a} = ${n}`).join(' · ') + '. 계측기 `scripts/t1703-observe.cjs`(T1703 그대로 + `T1705_DIST=1` 날마다 칸 — 끈 판 출력 같음). 두 시드를 합친 수(인구 · 굶음은 시드마다).');
P('');
P('## 1. 한 표');
P('');
P(`| 칸 | ${ARMS.map(([a]) => a).join(' | ')} |`);
P(`|---|${ARMS.map(() => '---').join('|')}|`);
const row = (name, fn) => P(`| ${name} | ${ARMS.map(([a]) => fn(A[a])).join(' | ')} |`);
const S = {};
for (const g of ['모두', '곡식', '돌', '나무', '그 밖']) row(`닿은 ÷ 믿은 가운데 — ${g}`, (X) => { const R = X.rows.filter((r) => g === '모두' || grp(r.res) === g); return `${f2(q(R.map((r) => r.pArr / r.bel), 0.5))} (${R.length})`; });
row('80 % 미만 몫', (X) => pc(X.rows.filter((r) => r.pArr / r.bel < 0.8).length / X.rows.length));
row('손절(빈손 귀환 + 재경로)', (X) => X.rows.filter((r) => r.kind >= 1).length);
row('곳간이 빈 마을로 간 짐 몫', (X) => pc(X.rows.filter((r) => r.st0 <= 0).length / X.rows.length));
row('빈 곳간 믿은 값 가운데 · 찬 곳간', (X) => `${f2(q(X.rows.filter((r) => r.st0 <= 0).map((r) => r.bel), 0.5))} · ${f2(q(X.rows.filter((r) => r.st0 > 0).map((r) => r.bel), 0.5))}`);
row('제 짐만 부렸을 때 판 값 ÷ 믿은 값(빈 / 찬 곳간)', (X) => `${f2(q(X.rows.filter((r) => r.st0 <= 0).map((r) => r.pOwn / r.S0), 0.5))} / ${f2(q(X.rows.filter((r) => r.st0 > 0).map((r) => r.pOwn / r.S0), 0.5))}`);
for (const [lo, hi, nm] of [[0, 0, '0'], [1, 1, '1'], [2, 4, '2 ~ 4'], [5, 1e9, '5+']]) row(`먼저 정산된 남의 짐 ${nm} 대일 때 비 가운데(짐)`, (X) => { const R = X.rows.filter((r) => { const n = r.nInSame + r.nInOther; return n >= lo && n <= hi; }); return `${f2(q(R.map((r) => r.pArr / r.bel), 0.5))} (${R.length})`; });
row('한 번에 부린 양(받는 마을 며칠치 · 가운데)', (X) => f2(q(X.rows.filter((r) => r.use30 > 0).map((r) => r.amt / r.use30), 0.5)));
row('교역량(짐 수 · 양)', (X) => `${X.rows.length.toLocaleString('en')} · ${Math.round(X.rows.reduce((s, r) => s + r.amt, 0)).toLocaleString('en')}`);
row('끝 인구(1020 · 7)', (X) => SEEDS.map((s) => { const d = X.daily[s]; return d && d.length ? d[d.length - 1][1] : '—'; }).join(' · '));
row('굶어 죽음 누적(1020 · 7)', (X) => SEEDS.map((s) => { const d = X.daily[s]; return d && d.length ? d[d.length - 1][2] : '—'; }).join(' · '));
P('');
P('## 2. 값 ÷ 기준값의 마을-날 분포(짐으로 한 번이라도 오간 품목 · 사람 있는 마을 · 날마다)');
P('');
P('값 = `_priceNowV2` · 기준값 = `_targetV2(v, r).base`(그 품목의 `BASE_VALUE_V2`) — 그래서 비는 곡선의 곱(`(목표 ÷ 유효 재고)^탄력` 을 0.01 ~ 상한 maxAdj 로 자른 것 · 원석은 금속 상한 뒤). 바닥 재고 = 유효 재고 `sEff` ≤ 0.1(곳간 0 → 바닥 0.1).');
P('');
P('| 팔 | 갈래 | 마을-날 | 10 % | 50 % | 90 % | 99 % | 가장 큰 | 바닥 재고 몫 |');
P('|---|---|---|---|---|---|---|---|---|');
for (const [a] of ARMS) for (const g of ['모두', '곡식', '돌', '나무', '그 밖']) { const h = A[a].hist[g]; if (!h || !h.n) continue; P(`| ${a} | ${g} | ${h.n.toLocaleString('en')} | ${f2(hq(h, 0.1))} | ${f2(hq(h, 0.5))} | ${f2(hq(h, 0.9))} | ${f2(hq(h, 0.99))} | ${f2(h.max)} | ${pc(h.floor / h.n)} |`); }
P('');
fs.writeFileSync(path.join(D, 'sum.json'), JSON.stringify(Object.fromEntries(ARMS.map(([a]) => [a, { n: A[a].rows.length, med: q(A[a].rows.map((r) => r.pArr / r.bel), 0.5), hist: Object.fromEntries(Object.entries(A[a].hist).map(([g, h]) => [g, { n: h.n, floor: h.floor, max: h.max, p99: hq(h, 0.99) }])) }])), null, 1));
console.log(out.join('\n'));
