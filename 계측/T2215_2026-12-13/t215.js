// T2215 표 — node t215.js <obs-a.json> [<obs-b.json>] [<obs-c.json>] — 팔마다 첫 표본부터 게임 사흘(dT0 ~ dT0 + 3)
'use strict';
const fs = require('fs');
const NAME = (process.env.T215_NAMES || '㉮ 지금(밖 추위 켬),㉯ 밖 추위 끔,㉰ 60 % 에 일어남').split(',');
const pc = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const arms = process.argv.slice(2).map((f) => f && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
const out = [];
out.push('| 팔 | 몸(가운데) | 표본 날 | 요양 몸-날 | 온 몸-날 | 요양 % | 밖에 있던 몸 % | 요양에 든 번 | 까닭(밖 추위 · 집 안 추위 · 그 밖 · 없음) | 요양 한 번 길이 가운데(게임날 · 끝난 것) | 사흘 끝 아직 누운 몸 | 죽음(체력 0) | 밖 추위 깎인 체력 합 | 집 안 추위 합 |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const per = [];
arms.forEach((R, i) => {
  if (!R) return;
  const t0 = R.t[0][0], t1 = t0 + 3, T = R.t.filter((r) => r[0] <= t1);
  const dt = (T[T.length - 1][0] - t0) / (T.length - 1);   // 표본 하나 = 게임날
  let all = 0, rest = 0, out1 = 0; const ns = [];
  for (const r of T) { all += r[1] * dt; rest += r[2] * dt; out1 += r[3]; ns.push(r[1]); }
  ns.sort((a, b) => a - b);
  const eps = R.eps.map((e) => e[0]).sort((a, b) => a - b), med = eps.length ? eps[Math.floor(eps.length / 2)] : null;
  const en = R.enter || {}, nE = Object.values(en).reduce((a, b) => a + b, 0);
  per.push({ i, R, all, rest });
  out.push(`| ${NAME[i]} | ${f0(ns[Math.floor(ns.length / 2)])} | ${(T[T.length - 1][0] - t0).toFixed(2)} | ${f0(rest)} | ${f0(all)} | ${pc(rest / all)} | ${pc(out1 / T.reduce((a, r) => a + r[1], 0))} | ${nE} | ${en.outCold || 0} · ${en.inCold || 0} · ${en.other || 0} · ${en.none || 0} | ${med == null ? '—' : med.toFixed(2)} (${eps.length}) | ${(R.open || []).length} | ${R.death} | ${f0(R.ocTot)} | ${f0(R.icTot)} |`);
});
out.push('');
out.push('### 직업별 — 요양 표본 몫(요양 표본 ÷ 그 직업 표본) · 요양 표본 가운데 몫');
for (const { i, R } of per) {
  const tot = Object.values(R.jobRest).reduce((a, b) => a + b, 0) || 1;
  const rows = Object.keys(R.jobS).map((j) => [j, R.jobS[j], R.jobRest[j] || 0]).sort((a, b) => b[2] - a[2]).slice(0, 8);
  out.push(`- ${NAME[i]}: ` + rows.map(([j, s, r]) => `${j} ${pc(r / s)} (요양의 ${pc(r / tot)})`).join(' · '));
}
out.push('');
out.push('### 빈 일 — 직업별 깬 몸 표본(요양 아님) · ㉯ 대비');
const base = process.env.T215_NAMES ? null : per.find((p) => p.i === 1);
const awake = (R) => { const o = {}; for (const j of Object.keys(R.jobS)) o[j] = R.jobS[j] - (R.jobRest[j] || 0); return o; };
const B = base ? awake(base.R) : null;
for (const { i, R } of per) { const A = awake(R); const js = Object.keys(A).sort((a, b) => A[b] - A[a]).slice(0, 8); out.push(`- ${NAME[i]}: ` + js.map((j) => `${j} ${f0(A[j] * 5 / 3600)} 몸-시간${B && B[j] ? ` (${pc(A[j] / B[j] - 1)})` : ''}`).join(' · ')); }
out.push('');
out.push('### 곳간 · 그날 생산 — 나무 · 먹을 것(등가) 처음 ↔ 끝 · 날마다 생산 wood · grain');
for (const { i, R } of per) { const s0 = R.store[0], s1 = R.store[R.store.length - 1]; const pd = R.prodDay || {};
  out.push(`- ${NAME[i]}: 나무 ${f0(s0 && s0[1])} → ${f0(s1 && s1[1])} · 먹을 것 ${f0(s0 && s0[2])} → ${f0(s1 && s1[2])} · 생산 ` + Object.keys(pd).sort().map((d) => `날 ${d} 나무 ${f0(pd[d].wood)} 곡식 ${f0((pd[d].grain || 0) + (pd[d].food || 0))}`).join(' / ')); }
console.log(out.join('\n'));
