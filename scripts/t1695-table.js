// (@regress 없음 — 표 기계 · T1695 · 판정 0 · 제품 무접촉)
// === scripts/t1695-table.js — t1695-observe 원자료로 T1695 할 일 1 ~ 4 표를 낸다 ===
//   node scripts/t1695-table.js <원자료 폴더(a0-1020.json …)> [T1626 긴 판 폴더(lab-a0-<시드>.json …)]
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1695', L = process.argv[3] || '/tmp/t1626long';
const TAU = 0.03, MARGIN = 0.95, TC1000 = 2.0, BAIL = 0.5;
const SEEDS = ['1020', '7'];
const BANDS = [[0, 1, '0 ~ 1'], [2, 3, '2 ~ 3'], [4, 7, '4 ~ 7'], [8, 1e9, '8 넘음']];
const GROUPS = [['곡식', /rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/], ['나무', /wood|timber|log|plank|charcoal|bark/], ['돌', /stone|flint|granite|slate|clay|salt/], ['쇠붙이', /copper|tin|bronze|ore_|silver|gold|iron|lead/]];
const grp = (r) => { for (const [n, re] of GROUPS) if (re.test(r)) return n; return '그 밖'; };
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f2 = (x) => (isFinite(x) ? x.toFixed(2) : '—'), pc = (x) => (isFinite(x) ? (100 * x).toFixed(1) + ' %' : '—');
const load = (a, s) => { const f = path.join(D, `a${a}-${s}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
// 한 줄 → 쓰기 좋은 꼴
const rows = (j) => j.car.filter((c) => c[13] >= 0 && c[4] > 0 && c[6] >= 0).map((c) => ({ id: c[0], dd: c[1], res: c[2], amt: c[3], pTd: c[4], pFd: c[5], age: c[6], tr: c[7], dist: c[8], from: c[9], to: c[10], ad: c[11], pa: (c[17] >= 1 ? c[17] : c[12]), pa2: c[17], paA: c[12], kind: c[13], lm: c[14], wm: c[15], b: c[4] / MARGIN, band: bandOf(c[6] + c[7]) }));
function bandOf(x) { const t = Math.floor(x + 1e-9); for (let i = 0; i < BANDS.length; i++) if (t >= BANDS[i][0] && t <= BANDS[i][1]) return i; return BANDS.length - 1; }
const out = [];
const P = (s) => out.push(s);
const all = {};
for (const a of ['0', '2']) { all[a] = []; for (const s of SEEDS) { const j = load(a, s); if (!j) continue; for (const r of rows(j)) { r.seed = s; all[a].push(r); } P(`<!-- a${a}-${s}: 캐러밴 ${j.car.length} · 짝 못 지음 ${j.meta.unm || 0} · 끝에 안 닿은 ${j.meta.pend} -->`); } }

P('# T1695 표 — 소식의 나이와 값 차(랩 · 시드 1020 · 7 × 400날 · 끔 ↔ 켬 ㉯ `T1625_KNOWN_WORLD=2`)');
P('');
P('자: 떠난 캐러밴 한 대 = 한 줄(바구니 길 · 이웃 존 제외). **믿은 값** = 떠날 때 받는 값표의 그 품목 값(`pTo_at_depart ÷ 0.95` — 0.95 는 제품의 앞날 깎기). **닿은 값** = 닿은 날 받는 마을 값(`sent.pAtTo` — 손절 · 재경로 줄에도 적힌다). **나이** = 떠날 때 떠난 마을이 아는 받는 마을 소식이 며칠 묵었나(끔 = 0). **띠** = 나이 + 길 날(내림). 손절 = 빈손 귀환 + 재경로.');
P('**닿은 값의 출처:** 교역 기록 `sent.pAtTo` 는 소수 둘째에서 반올림돼 값이 작은 품목(물고기 0.0125 …)을 0 으로 만든다. 그래서 그 값이 1 이상이면 그대로, 1 미만이면 제품 도착 감사 `_tradeAudit.rs`(닿은 값 ÷ pTo_at_depart · 소수 셋째)를 pTo_at_depart 에 곱한 값을 쓴다. 두 값이 다 있는(≥ 1) 줄에서 감사 쪽이 2 % 안으로 맞는 몫: ' + (() => { let n = 0, k = 0; for (const a of ['0', '2']) for (const r of all[a]) if (r.pa2 >= 1) { n++; if (Math.abs(r.paA - r.pa2) / r.pa2 < 0.02) k++; } return n ? (100 * k / n).toFixed(1) + ' % (' + n + '줄)' : '—'; })() + ' — 어긋남은 감사 비의 소수 셋째 반올림(비가 작을 때)과 차례 짝짓기 탓.');
P('');
// 1. 띠 표
P('## 1. 나이 + 길 날 띠마다 닿은 값 ÷ 믿은 값');
P('');
P('| 판 | 띠(날) | 짐 | 나이 가운데 | 가운데 | 사분위(1 · 3) | 80 % 미만 몫 | 손절 몫 |');
P('|---|---|---|---|---|---|---|---|');
const bandStat = {};
for (const a of ['0', '2']) for (let bi = 0; bi < BANDS.length; bi++) {
  const R = all[a].filter((r) => r.band === bi); const rt = R.map((r) => r.pa / r.b);
  const st = { n: R.length, med: q(rt, 0.5), q1: q(rt, 0.25), q3: q(rt, 0.75), lt80: R.length ? rt.filter((x) => x < 0.8).length / R.length : NaN, bail: R.length ? R.filter((r) => r.kind >= 1).length / R.length : NaN, age: q(R.map((r) => r.age), 0.5) };
  bandStat[a + ':' + bi] = st;
  P(`| ${a === '0' ? '끔' : '켬'} | ${BANDS[bi][2]} | ${st.n} | ${f2(st.age)} | ${f2(st.med)} | ${f2(st.q1)} · ${f2(st.q3)} | ${pc(st.lt80)} | ${pc(st.bail)} |`);
}
for (const a of ['0', '2']) { const R = all[a], rt = R.map((r) => r.pa / r.b); P(`| ${a === '0' ? '끔' : '켬'} | 모두 | ${R.length} | ${f2(q(R.map((r) => r.age), 0.5))} | ${f2(q(rt, 0.5))} | ${f2(q(rt, 0.25))} · ${f2(q(rt, 0.75))} | ${pc(rt.filter((x) => x < 0.8).length / R.length)} | ${pc(R.filter((r) => r.kind >= 1).length / R.length)} |`); }
P('');
P('### 1-ㄴ. 나이만으로 가른 띠(켬 · 길 날 빼고)');
P('');
P('| 나이(날) | 짐 | 가운데 | 80 % 미만 몫 | 손절 몫 |');
P('|---|---|---|---|---|');
for (const [lo, hi, nm] of [[0, 0, '0'], [1, 1, '1'], [2, 3, '2 ~ 3'], [4, 7, '4 ~ 7'], [8, 1e9, '8 넘음']]) { const R = all['2'].filter((r) => r.age >= lo && r.age <= hi), rt = R.map((r) => r.pa / r.b); P(`| ${nm} | ${R.length} | ${f2(q(rt, 0.5))} | ${pc(rt.filter((x) => x < 0.8).length / R.length)} | ${pc(R.filter((r) => r.kind >= 1).length / R.length)} |`); }
P('');
P('### 1-ㄷ. 품목 갈래 × 띠 — 가운데(80 % 미만 몫)');
P('');
P(`| 판 | 갈래 | ${BANDS.map((b) => b[2]).join(' | ')} | 짐 |`);
P(`|---|---|${BANDS.map(() => '---').join('|')}|---|`);
for (const a of ['0', '2']) for (const g of [...GROUPS.map((x) => x[0]), '그 밖']) {
  const G = all[a].filter((r) => grp(r.res) === g); if (!G.length) continue;
  P(`| ${a === '0' ? '끔' : '켬'} | ${g} | ${BANDS.map((_, bi) => { const R = G.filter((r) => r.band === bi), rt = R.map((r) => r.pa / r.b); return R.length ? `${f2(q(rt, 0.5))} (${pc(rt.filter((x) => x < 0.8).length / R.length)} · ${R.length})` : '—'; }).join(' | ')} | ${G.length} |`);
}
P('');
// 2. 가는 쪽
P('## 2. 닿은 값이 믿은 값에서 어느 쪽으로 가나');
P('');
P('그 마을 긴 평균 = 받는 마을 그 품목 값의 지난 60날 평균(닿은 날) · 세계 가운데 = 닿은 날 51곳 그 품목 값의 가운데. "쪽 맞음" = 닿은 값 − 믿은 값의 부호가 (기준 − 믿은 값)의 부호와 같은 몫(믿은 값이 기준과 1 % 안이면 뺀다). "줄어듦" = |닿은 값 − 기준| < |믿은 값 − 기준| 인 몫. 방향 없이 퍼지기만 하면 둘 다 50 % 언저리.');
P('');
P('| 판 | 띠 | 긴 평균 쪽 맞음 | 긴 평균에 다가감 | 세계 가운데 쪽 맞음 | 세계 가운데에 다가감 | 오름 몫(닿은 > 믿은) |');
P('|---|---|---|---|---|---|---|');
const dirStat = {};
for (const a of ['0', '2']) for (let bi = 0; bi <= BANDS.length; bi++) {
  const R = all[a].filter((r) => (bi === BANDS.length || r.band === bi) && r.lm > 0 && r.wm > 0);
  const f = (key) => { const S = R.filter((r) => Math.abs(r[key] - r.b) > 0.01 * r.b); if (!S.length) return [NaN, NaN]; const same = S.filter((r) => Math.sign(r.pa - r.b) === Math.sign(r[key] - r.b)).length / S.length; const closer = S.filter((r) => Math.abs(r.pa - r[key]) < Math.abs(r.b - r[key])).length / S.length; return [same, closer]; };
  const [ls, lc] = f('lm'), [ws, wc] = f('wm'); const up = R.length ? R.filter((r) => r.pa > r.b).length / R.length : NaN;
  dirStat[a + ':' + bi] = { ls, lc, ws, wc, up };
  P(`| ${a === '0' ? '끔' : '켬'} | ${bi === BANDS.length ? '모두' : BANDS[bi][2]} | ${pc(ls)} | ${pc(lc)} | ${pc(ws)} | ${pc(wc)} | ${pc(up)} |`);
}
P('');
// 3. 대 보기
P('## 3. 대 보기 — 믿은 값 자리를 바꿔 다시 고르면(원자료 위 · 세계 되먹임 없음)');
P('');
P('떠나는 셈 = 제품 `_legProfitPerUnit`: 받는 값 × 0.95 × (1 − 0.03) − 제 마을 값 × (1 + 0.03) − 운반비(2.0 × 거리 ÷ 1000). 기대 손실(도적)은 원자료에 없어 0 으로 둔다 — 그래서 "지금도 떠나는 셈이 0 이하"인 짐이 조금 있다(아래 수). 손절은 닿은 값만 읽는다(닿은 값 × 0.97 < 제 마을 값 × 0.5) — 믿은 값을 바꿔도 떠난 짐의 손절은 그대로이고, **안 떠나는 짐의 손절만 사라진다.** "다른 곳으로 가는 짐"은 다른 목적지의 그날 아는 값이 원자료에 없어 **못 셈**.');
P('- ㉮ 믿은 값 × (그 캐러밴 떠난 마을이 지금까지(떠난 날 전에 닿은 짐) 겪은 같은 띠 닿은 값 ÷ 믿은 값의 가운데) — 겪은 짐이 없으면 그대로.');
P('- ㉯ 믿은 값과 그 품목의 제 마을 값을 띠마다 섞는다: w × 제 마을 값 + (1 − w) × 믿은 값. w = 1 의 원자료에서 띠마다 닿은 값에 가장 맞는(제곱 오차 최소 · 0 ~ 1) 몫 — 새 수를 세우지 않는다.');
P('');
const profit = (pT, r) => pT * MARGIN * (1 - TAU) - r.pFd * (1 + TAU) - TC1000 * r.dist / 1000;
const W = {};
for (let bi = 0; bi < BANDS.length; bi++) { const R = all['2'].filter((r) => r.band === bi && r.pFd > 0); let num = 0, den = 0; for (const r of R) { const x = r.pFd - r.b, y = r.pa - r.b; num += x * y; den += x * x; } W[bi] = den > 0 ? Math.min(1, Math.max(0, num / den)) : 0; }
P(`㉯ 섞는 몫 w(띠 ${BANDS.map((b) => b[2]).join(' · ')}): ${BANDS.map((_, bi) => W[bi].toFixed(3)).join(' · ')}`);
P('');
P('| 판 · 시드 | 떠난 짐 | 지금 셈이 0 이하 | 손절 | 80 % 미만 | ㉮ 안 떠남 | ㉮ 손절 | ㉮ 80 % 미만 | ㉯ 안 떠남 | ㉯ 손절 | ㉯ 80 % 미만 | 끔 손절 | 되돌린 몫 ㉮ · ㉯ |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const cfAll = {};
for (const [arm, s] of [...[...SEEDS, '합'].map((x) => ['2', x]), ['0', '합']]) {
  const R = all[arm].filter((r) => s === '합' || r.seed === s).sort((x, y) => x.dd - y.dd || x.id - y.id);
  const off = all['0'].filter((r) => s === '합' || r.seed === s);
  const exp = new Map(); const arrivals = [...R].sort((x, y) => x.ad - y.ad); let ai = 0;
  let neg = 0, bail = 0, lt = 0, nA = 0, bA = 0, lA = 0, nB = 0, bB = 0, lB = 0;
  for (const r of R) {
    while (ai < arrivals.length && arrivals[ai].ad < r.dd) { const x = arrivals[ai++]; const k = x.from + '|' + x.band; let e = exp.get(k); if (!e) exp.set(k, e = []); e.push(x.pa / x.b); }
    const isBail = r.kind >= 1, isLt = r.pa / r.b < 0.8;
    if (profit(r.b, r) <= 0) neg++; if (isBail) bail++; if (isLt) lt++;
    const e = exp.get(r.from + '|' + r.band); const bA2 = e && e.length ? r.b * q(e, 0.5) : r.b;
    if (profit(bA2, r) <= 0 && profit(r.b, r) > 0) nA++; else { if (isBail) bA++; if (r.pa / bA2 < 0.8) lA++; }
    const bB2 = W[r.band] * r.pFd + (1 - W[r.band]) * r.b;
    if (profit(bB2, r) <= 0 && profit(r.b, r) > 0) nB++; else { if (isBail) bB++; if (r.pa / bB2 < 0.8) lB++; }
  }
  const offBail = off.filter((r) => r.kind >= 1).length;
  const back = (x) => (arm === '2' && bail - offBail > 0 ? (bail - x) / (bail - offBail) : NaN);
  cfAll[arm + ':' + s] = { n: R.length, neg, nA, nB, lt, lA, lB, bail, bA, bB, offBail, backA: back(bA), backB: back(bB) };
  P(`| ${arm === '0' ? '(참고) 끔에 같은 셈' : '켬 ' + s} | ${R.length} | ${neg} | ${bail} | ${lt} | ${nA} | ${bA} | ${lA} | ${nB} | ${bB} | ${lB} | ${offBail} | ${pc(back(bA))} · ${pc(back(bB))} |`);
}
P('');
P('"되돌린 몫" = (켬 손절 − 바꾼 뒤 손절) ÷ (켬 손절 − 끔 손절) — 100 % 면 끔 수준. ⚠ 안 떠난 짐이 세계에 남는 되먹임(값 · 곳간)은 안 셌다 · 끔 판은 켬과 다른 세계로 갈라져 짐 수도 다르다.');
P('');
// 4. 흩어짐 ↔ 손절
P('## 4. 흩어짐 ↔ 손절(T1626 랩 800날 × 10시드)');
P('');
const LS = ['1020', '7', '42', '102', '12', '13', '14', '15', '16', '17'];
const pts = [];
for (const s of LS) { const f0 = path.join(L, `lab-a0-${s}.json`), f2_ = path.join(L, `lab-a2-${s}.json`); if (!fs.existsSync(f0) || !fs.existsSync(f2_)) continue;
  const j0 = JSON.parse(fs.readFileSync(f0, 'utf8')), j2 = JSON.parse(fs.readFileSync(f2_, 'utf8')); const e0 = j0.days[j0.days.length - 1], e2 = j2.days[j2.days.length - 1];
  pts.push({ s, dBail: (e2.bail || 0) - (e0.bail || 0), dPop: e2.pop - e0.pop }); }
if (pts.length) {
  P('| 시드 | 손절 켬 − 끔 | 끝 인구 켬 − 끔 |'); P('|---|---|---|');
  for (const p of pts) P(`| ${p.s} | ${p.dBail} | ${p.dPop} |`);
  const corr = (xs, ys) => { const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; } return sxy / Math.sqrt(sxx * syy); };
  const cA = corr(pts.map((p) => p.dBail), pts.map((p) => Math.abs(p.dPop))), cS = corr(pts.map((p) => p.dBail), pts.map((p) => p.dPop));
  P(''); P(`- 손절 증가 ↔ |인구 차| 상관 ${cA.toFixed(2)} · 손절 증가 ↔ 인구 차(부호) 상관 ${cS.toFixed(2)} (시드 ${pts.length})`);
  module.exports = { cA, cS };
  fs.writeFileSync(path.join(D, 'sum.json'), JSON.stringify({ bandStat, dirStat, W, cfAll, cA, cS }, null, 1));
}
console.log(out.join('\n'));
