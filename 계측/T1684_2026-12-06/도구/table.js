// @harness-only — T1684 표: runs/{OFF_42,ON_42}/pop.json → stdout(Markdown)
// 쓰기: node table.js > ../표.md
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, 'runs');
const BASE = path.join(__dirname, '../../T1593_2026-12-04/도구/runs');
const ld = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const A = { OFF: ld(path.join(R, 'OFF_42/pop.json')), ON: ld(path.join(R, 'ON_42/pop.json')) };
const out = [];
const P = (s = '') => out.push(s);
const f1 = (x) => (x == null ? '—' : (Math.round(x * 10) / 10).toString());

// ── 표지 → 갈래
function cls(sig) {
  const h = sig.split(' < ')[0];
  if (/^addProduce@|economy-sim\.js:6017/.test(h)) return ['in', '나무꾼(econ 산출)'];
  if (/_t561Ladder|_t717PackPut|_t1196|t1196Unhide/.test(h)) return ['both', '몸 · 숨김 장부(t1196)'];
  if (/_homeDepositV2@economy-sim-v2\.js:2833/.test(h)) return ['out', '길드 세 3%(귀환 짐에서)'];
  if (/_homeDepositV2/.test(h)) return ['in', '내 대상 귀환(되사 온 짐)'];
  if (/_caravanTrade@economy-sim-v2\.js:2669/.test(h)) return ['in', '남 대상이 와서 팖'];
  if (/_caravanTrade@economy-sim-v2\.js:2771/.test(h)) return ['out', '남 대상이 되사 감'];
  if (/_caravanTrade/.test(h)) return ['both', '대상(마을에서 사고팖)'];
  if (/tickTradeV2Steps@economy-sim-v2\.js:2167/.test(h)) return ['out', '내 대상 출발(싣고 나감)'];
  if (/tickTradeV2Steps/.test(h)) return ['both', '교역(v2 그 밖)'];
  if (/economy-sim\.js:6505|smeltFuelTake|kilnDay/.test(h)) return ['out', '땔감'];
  if (/actFromGranary/.test(h)) return ['out', '집터 자재'];
  if (/economy-sim\.js:6171|artisanTake/.test(h)) return ['out', '도구(활 · 장인)'];
  if (/tickSubsistence/.test(h)) return ['out', '그 밖(자급 소비)'];
  if (/tickDecay/.test(h)) return ['out', '그 밖(썩음)'];
  return ['both', '그 밖'];
}
function sigName(sigs, k) { return sigs[k] ? sigs[k].split(' < ')[0] : '#' + k; }

// ── ① 0 diff
P('## ① T1593 과 날마다 마을 인구(vp) 대조');
P('');
P('| 판 | 견준 날 | 다른 날 | 첫 다른 날 |');
P('|---|---|---|---|');
for (const [arm, t] of [['OFF', 'OFF_42'], ['ON', 'ON_42']]) {
  let b; try { b = ld(path.join(BASE, t, 'pop.json')); } catch (e) { P(`| ${arm} | 기준 없음 | — | — |`); continue; }
  const bd = new Map(b.days.map((d) => [d.d, d]));
  let n = 0, bad = 0, first = null;
  for (const d of A[arm].days) {
    const x = bd.get(d.d); if (!x) continue; n++;
    if (JSON.stringify(x.vp) !== JSON.stringify(d.vp)) { bad++; if (first == null) first = d.d; }
  }
  P(`| ${arm} | ${n} (날 ${A[arm].days[0].d}~${A[arm].days[A[arm].days.length - 1].d}) | ${bad} | ${first ?? '—'} |`);
}
P('');
P('표지(스택 맨 위 함수@줄) → 갈래:');
P('');
P('| # | 표지 | 갈래 |');
P('|---|---|---|');
const sigU = A.OFF.sigs.length >= A.ON.sigs.length ? A.OFF.sigs : A.ON.sigs;
sigU.forEach((s, k) => P(`| ${k} | \`${s.split(' < ').slice(0, 2).join(' < ')}\` | ${cls(s)[1]} |`));
P('');

// ── 마을별 날 줄 모음
function series(arm, name) {
  const J = A[arm], j = J.names.indexOf(name);
  return J.days.map((d) => ({ d: d.d, pop: d.vp[j], hs: d.hs ? d.hs[j] : null, ...(d.W ? d.W[j] : {}) }));
}
function sumFlows(arm, rows, lo, hi) {
  const sigs = A[arm].sigs, inn = {}, outg = {}, byRouteIn = {}, byUseOut = {};
  for (const r of rows) {
    if (r.d < lo || r.d > hi) continue;
    for (const [k, a] of Object.entries(r.i || {})) { inn[k] = (inn[k] || 0) + a; const c = cls(sigs[k])[1]; byRouteIn[c] = (byRouteIn[c] || 0) + a; }
    for (const [k, a] of Object.entries(r.o || {})) { outg[k] = (outg[k] || 0) + a; const c = cls(sigs[k])[1]; byUseOut[c] = (byUseOut[c] || 0) + a; }
  }
  return { inn, outg, byRouteIn, byUseOut };
}
const stTxt = (st) => (st ? `층 ${st[0]} · 놓인 목재 ${f1(st[1])} · 돌 ${f1(st[2])}` : '집터 없음');
// 집터가 한 단계에 붙어 있던 구간: 집터가 있고 · 단계가 그대로 · 크루가 막힌(sl) 날이 이어진 가장 긴 구간
//   (카드의 "층 0" = 그 구간 동안 오른 층 0 — 탐침 st[0] 은 집터 단계 번호라 1 로 찍힌다)
function stuck(rows) {
  let best = null, cur = null;
  for (const r of rows) {
    const z = r.st && r.sl && (!cur || r.st[0] === cur.stg);
    if (z) { if (!cur) cur = { a: r.d, b: r.d, stg: r.st[0] }; else cur.b = r.d; }
    else { if (cur && (!best || cur.b - cur.a > best.b - best.a)) best = cur; cur = (r.st && r.sl) ? { a: r.d, b: r.d, stg: r.st[0] } : null; }
  }
  if (cur && (!best || cur.b - cur.a > best.b - best.a)) best = cur;
  return best;
}
function reserveWood(pop) { return 5 * (pop || 0); }   // RESERVE_PC.wood × N (economy-sim.js:348)
function priceAdj(pop, w) { const res = reserveWood(pop); const ratio = Math.max(-0.85, Math.min(2, (res - w) / Math.max(1, res))); return Math.max(0.3, 1 + ratio * 2); }   // _villagePriceAt 배수(:8977)

for (const name of ['농촌10', '농촌20']) {
  P(`## ② ${name}`);
  P('');
  const S = { OFF: series('OFF', name), ON: series('ON', name) };
  const st = { OFF: stuck(S.OFF), ON: stuck(S.ON) };
  P('| 판 | 집터가 막힌 채 단계가 안 오른 가장 긴 구간 | 단계 | 날 수 | 그 뒤 첫 날 |');
  P('|---|---|---|---|---|');
  for (const arm of ['OFF', 'ON']) { const s = st[arm]; P(`| ${arm} | ${s ? s.a + ' ~ ' + s.b : '—'} | ${s ? s.stg : '—'} | ${s ? s.b - s.a + 1 : '—'} | ${s ? s.b + 1 : '—'} |`); }
  P('');
  for (const arm of ['OFF', 'ON']) {
    const s = st[arm]; if (!s) continue;
    const rows = S[arm];
    const F = sumFlows(arm, rows, s.a, s.b);
    const tot = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    P(`### ${arm} · 날 ${s.a} ~ ${s.b}`);
    P('');
    P(`들어온 목재 ${f1(tot(F.byRouteIn))} — ` + (Object.entries(F.byRouteIn).map(([k, v]) => `${k} ${f1(v)}`).join(' · ') || '없음'));
    P('');
    P(`나간 목재 ${f1(tot(F.byUseOut))} — ` + (Object.entries(F.byUseOut).map(([k, v]) => `${k} ${f1(v)}`).join(' · ') || '없음'));
    P('');
    const inDays = rows.filter((r) => r.d >= s.a && r.d <= s.b && Object.keys(r.i || {}).length);
    P(`목재가 들어온 날 ${inDays.length} — ` + inDays.slice(0, 40).map((r) => `${r.d}:` + Object.entries(r.i).map(([k, a]) => `${f1(a)}(${cls(A[arm].sigs[k])[1]})`).join('+')).join(' · '));
    P('');
    const lj = rows.filter((r) => r.d >= s.a && r.d <= s.b);
    const maxLj = Math.max(...lj.map((r) => r.lj || 0)), maxLb = Math.max(...lj.map((r) => r.lb || 0));
    const slDays = lj.filter((r) => r.sl).length, w0 = lj.filter((r) => !(r.w > 0.5)).length;
    const cnts = {}; for (const r of lj) for (const [k, v] of Object.entries(r.cnt || {})) cnts[k] = Math.max(cnts[k] || 0, v);
    const adj = lj.map((r) => priceAdj(r.pop, r.w || 0));
    P(`나무꾼 econ 최대 ${maxLj} · 몸 최대 ${maxLb} · 크루 막힌 날 ${slDays} · 곳간 목재 ≤ 0.5 인 날 ${w0}/${lj.length} · 직업 최대 ${JSON.stringify(cnts)} · land.wood ${lj[0].lw} · land.size ${lj[0].ls} · 목재 값 배수(시세 식 · 어림) 중앙 ${f1(adj.sort((a, b) => a - b)[adj.length >> 1])} · 교역 기록에 이름 ${lj.reduce((a, r) => a + (r.tv || 0), 0)} · 그 가운데 목재 ${lj.reduce((a, r) => a + (r.tw || 0), 0)}`);
    P('');
    // 구간이 끝난 날 앞뒤 날 줄
    P(`구간 끝 앞뒤(날 ${s.b - 3} ~ ${s.b + 4}):`);
    P('');
    P('| 날 | 인구 | 곳간 목재 | 들어옴 | 나감 | 집터 | 막힘 | 꺼냄 | 나무꾼 econ/몸 |');
    P('|---|---|---|---|---|---|---|---|---|');
    for (const r of rows.filter((r) => r.d >= s.b - 3 && r.d <= s.b + 4)) {
      const io = (o) => Object.entries(o || {}).map(([k, a]) => `${f1(a)} ${sigName(A[arm].sigs, k)}`).join(' + ') || '—';
      P(`| ${r.d} | ${r.pop} | ${f1(r.w)} | ${io(r.i)} | ${io(r.o)} | ${stTxt(r.st)} | ${r.sl || 0} | ${f1(r.tk)} | ${r.lj}/${r.lb} |`);
    }
    P('');
  }
  // 첫 52날(곳간이 비는 길)
  const F0 = sumFlows('OFF', S.OFF, 0, (st.OFF ? st.OFF.a : 52) - 1);
  P(`OFF 날 0 ~ ${(st.OFF ? st.OFF.a : 52) - 1}: 들어옴 ` + (Object.entries(F0.byRouteIn).map(([k, v]) => `${k} ${f1(v)}`).join(' · ') || '없음') + ' · 나감 ' + (Object.entries(F0.byUseOut).map(([k, v]) => `${k} ${f1(v)}`).join(' · ') || '없음'));
  P('');
}

// ── ③ 목재 넉넉한 농촌
P('## ③ 목재 넉넉한 농촌 둘 견줌(OFF · 날 52 ~ 506)');
P('');
const J = A.OFF;
const farm = J.names.map((n, j) => [n, j]).filter(([n]) => /^농촌/.test(n));
const stat = farm.map(([n, j]) => {
  const rows = series('OFF', n).filter((r) => r.d >= 52 && r.d <= 506);
  const F = sumFlows('OFF', rows, 52, 506);
  const tot = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const wMean = rows.reduce((a, r) => a + (r.w || 0), 0) / rows.length;
  return { n, lw: rows[0] && rows[0].lw, ls: rows[0] && rows[0].ls, ljMean: rows.reduce((a, r) => a + (r.lj || 0), 0) / rows.length, lbMean: rows.reduce((a, r) => a + (r.lb || 0), 0) / rows.length,
    wMean, inn: tot(F.byRouteIn), F, tv: rows.reduce((a, r) => a + (r.tv || 0), 0), tw: rows.reduce((a, r) => a + (r.tw || 0), 0),
    car: (F.byRouteIn['대상(귀환 부림)'] || 0) + (F.byRouteIn['대상(마을에서 사고팖)'] || 0), st0: rows.filter((r) => r.st && r.sl).length, pop: rows.length ? rows[rows.length - 1].pop : null };
});
stat.sort((a, b) => b.wMean - a.wMean);
P('| 마을 | land.wood | land.size | 나무꾼 econ 평균 | 몸 평균 | 곳간 목재 평균 | 들어온 목재 | 나무꾼 산출 | 대상 | 교역 기록(목재) | 집터 막힌 날 | 인구(506) |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of stat) {
  if (!(stat.indexOf(s) < 4 || s.n === '농촌10' || s.n === '농촌20')) continue;
  P(`| ${s.n} | ${s.lw} | ${s.ls} | ${f1(s.ljMean)} | ${f1(s.lbMean)} | ${f1(s.wMean)} | ${f1(s.inn)} | ${f1(s.F.byRouteIn['나무꾼(econ 산출)'] || 0)} | ${f1(s.car)} | ${s.tv}(${s.tw}) | ${s.st0} | ${s.pop} |`);
}
P('');
P('농촌 전체(곳간 목재 평균 차례): ' + stat.map((s) => `${s.n} ${f1(s.wMean)}/lj ${f1(s.ljMean)}/lw ${s.lw}`).join(' · '));
process.stdout.write(out.join('\n') + '\n');
