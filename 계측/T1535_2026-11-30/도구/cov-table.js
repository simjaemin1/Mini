// (러너 밖 · T1535 진단 표 — `scripts/t1535-sight-probe.js` 판 JSON → 표) 쓰는 법: node 계측/T1535_2026-11-30/도구/cov-table.js <out.json> [표.md]
'use strict';
const fs = require('fs');
const r = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const L = [];
const pc = (x) => (x * 100).toFixed(1) + ' %';
//   날마다(51마을 합 · 가장 낮은 마을 · 아래 10 %)
const byDay = new Map();
for (const x of r.days) { const [d, vid, nm, pop, bodies, n, sA, sS, sOnly, rim, rimA, far, farA] = x; const o = byDay.get(d) || { d, pop: 0, n: 0, sA: 0, sS: 0, sOnly: 0, rim: 0, rimA: 0, far: 0, farA: 0, cov: [], v: 0 }; o.pop += pop; o.n += n; o.sA += sA; o.sS += sS; o.sOnly += sOnly; o.rim += rim; o.rimA += rimA; o.far += far; o.farA += farA; o.cov.push(sA / n); o.v++; byDay.set(d, o); }
const D = [...byDay.values()].sort((a, b) => a.d - b.d);
L.push(`# T1535 진단 — 마을 몸이 하루에 보는 영토 칸(시드 ${r.cfg && r.cfg.seed || 1020} · 판 날 ${D[0].d} ~ ${D[D.length - 1].d} · 마을 ${D[0].v})`);
L.push('');
L.push('| 날 | 인구 | 영토 칸 | 깬 몸이 본 칸 | 가장 낮은 마을 | 아래 10 % 마을 | 가장자리 칸 | 먼 칸(위 10 %) | 자는 몸이 덮는 칸(종전 술어) |');
L.push('|---|---|---|---|---|---|---|---|---|');
for (const o of D) { o.cov.sort((a, b) => a - b); L.push(`| ${o.d} | ${o.pop} | ${o.n} | ${pc(o.sA / o.n)} | ${pc(o.cov[0])} | ${pc(o.cov[Math.floor(o.cov.length * 0.1)])} | ${pc(o.rimA / o.rim)} | ${pc(o.farA / o.far)} | ${pc(o.sS / o.n)} |`); }
const rng = (f) => { const a = D.map(f); return `${pc(Math.min(...a))} ~ ${pc(Math.max(...a))}`; };
L.push('');
L.push(`* 날마다 깬 몸이 본 칸 ${rng((o) => o.sA / o.n)} · 가장 낮은 마을 ${rng((o) => o.cov[0])} · 가장자리 ${rng((o) => o.rimA / o.rim)} · 먼 칸 ${rng((o) => o.farA / o.far)} · 자는 몸이 덮는 칸(종전 목격 술어라면 밤에도 '본 것') ${rng((o) => o.sS / o.n)}`);
for (const k of ['all', 'rim', 'far']) { const g = r.gaps[k]; if (!g) continue; const h = g.hist || {}; const tot = g.n; const ge = (t) => Object.entries(h).filter(([a]) => +a >= t).reduce((s, [, c]) => s + c, 0); L.push(`* 칸마다 본 날 사이(쉰 날) ${k === 'all' ? '모든 칸' : k === 'rim' ? '가장자리 칸' : '먼 칸'}: 가운데 ${g.p50}날 · 90 % ${g.p90}날 · 99 % ${g.p99}날 · 가장 긴 ${g.max}날 · 사흘 넘게 쉰 몫 ${(ge(4) / tot * 100).toFixed(3)} % · 열흘 넘게 ${(ge(11) / tot * 100).toFixed(4)} %(표본 ${tot})`); }
if (r.never) { let t = 0, n = 0, nr = 0, nf = 0; for (const x of r.never.rows) { t += x[1]; n += x[2]; nr += x[3]; nf += x[4]; } L.push(`* 판 끝(날 ${r.never.day})까지 한 번도 안 본 칸 ${n} / ${t}(${(n / t * 100).toFixed(2)} %) — 가장자리 ${nr} · 먼 칸 ${nf}`); }
L.push(`* 계측기 CPU ${Math.round(r.ms / 1000)}초(칠하기 ${r.marks}번)`);
//   헤아리기
for (const c of r.census || []) {
  const tot = {}, bld = {}; let terr = 0; for (const x of c.rows) { terr += x.terr; for (const k in x.seed) tot[k] = (tot[k] || 0) + x.seed[k]; for (const k in x.db) tot[k] = (tot[k] || 0) + x.db[k]; for (const k in x.bld) bld[k] = (bld[k] || 0) + x.bld[k]; }
  L.push(`* 헤아리기 날 ${c.day}: 마을 ${c.rows.length} · 영토 ${terr}칸 · 서 있는 것 ${Object.entries(tot).map(([k, v]) => `${k} ${v}`).join(' · ')} · 마을 건물 ${Object.entries(bld).map(([k, v]) => `${k} ${v}`).join(' · ') || '0'} · 벤 장부 ${c.ledger}`);
}
const out = L.join('\n') + '\n';
if (process.argv[3]) fs.writeFileSync(process.argv[3], out); else process.stdout.write(out);
