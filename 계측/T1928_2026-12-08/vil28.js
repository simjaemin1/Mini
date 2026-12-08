// T1928 표 ② 어촌9(ⓓ ↔ ⓓˢ · 시드 42 · 날 150 ~ 319 열흘 덩이) + 곳간 0 날 + 덧 도구 몫 — node vil28.js <ⓓ X 장부> <ⓓ 장부(800)> <ⓓˢ 장부>
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.d != null && !r.fake);
const [DX, D8, S] = process.argv.slice(2).map(rd);
const M = (R) => new Map(R.filter((r) => r.st).map((r) => [r.d, r]));
const A = M(DX), B = M(S);
const zero = (R) => { let n = 0, f = null; for (const r of R) { const g = r.slim ? r.g : r.st && r.st[8]; if (g != null && g < 1) { n++; if (f == null) f = r.d; } } return [n, f]; };
const out = ['| 덩이 | 팔 | 사람 | 농부 | 어부 | 채집 | 어획 FE | 곡식 생산 FE | 곳간 FE(날치) | 곡식 값 ÷ 중앙 | 도구 ÷ 도구 쓰는 사람 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
for (let a = 150; a < 320; a += 10) for (const [n, R] of [['ⓓ', A], ['ⓓˢ', B]]) {
  const L = R.get(a + 9); if (!L) continue; let fish = 0, gr = 0, pf = 0, pm = 0, k = 0;
  for (let d = a; d < a + 10; d++) { const r = R.get(d); if (!r) continue; k++; fish += r.prod.fish; gr += r.prod.grain; pf += r.pF || 0; pm += r.pMed || 0; }
  const x = L.x || {}, tool = x.sto ? (x.sto.tool || 0) : null;
  out.push(`| ${a}–${a + 9} | ${n} | ${L.N} | ${L.jobs.farmer} | ${L.jobs.fisher} | ${L.jobs.forager} | ${Math.round(fish)} | ${Math.round(gr)} | ${Math.round(L.st[8])} (${L.fdays}) | ${(pf / k).toFixed(2)} ÷ ${(pm / k).toFixed(2)} | ${tool != null ? tool.toFixed(1) + ' ÷ ' + x.toolDeps + ' = ' + (tool / Math.max(1, x.toolDeps)).toFixed(2) : '—'} |`);
}
console.log(out.join('\n'));
console.log('\n곳간 0(<1) 날 · 첫 날(800날): ⓓ', JSON.stringify(zero(D8)), ' ⓓˢ', JSON.stringify(zero(S)));
console.log('\n덧 도구 몫(어촌9 · 도구 ÷ 도구 쓰는 사람 · 어부):');
for (const d of [200, 250, 300]) for (const [n, R] of [['ⓓ', A], ['ⓓˢ', B]]) { const r = R.get(d); if (!r || !r.x) continue; console.log(`  날 ${d} ${n}: 도구 ${(r.x.sto.tool || 0).toFixed(1)} ÷ ${r.x.toolDeps} = ${((r.x.sto.tool || 0) / Math.max(1, r.x.toolDeps)).toFixed(2)} · 어부 ${r.jobs.fisher} · 농부 ${r.jobs.farmer} · 건강 ${r.x.health != null ? r.x.health.toFixed(2) : '—'}`); }
