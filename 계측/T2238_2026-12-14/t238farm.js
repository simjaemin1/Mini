// T2238 덧 — 밭 세계 ㉣(T2233 판 obs) 농부 몸 한 해 거둠을 곱 둘로: 몸당 심은 칸 × 심은 칸당 거둔 fe(못 거둠 · 썩음이 여기 듦)
// node t238farm.js <obs 폴더> <팔 이름> · 고증 = 1,830 fe/농부 = 5명 × 사람당 16.4칸 × 칸당 22.3 fe(1,830 ÷ 82)
const fs = require('fs'), path = require('path'), [dir, A] = process.argv.slice(2);
const ln = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const T = new Map(); for (const l of ln(path.join(dir, `t1690-${A}-1020.days.jsonl`))) T.set(l.day, l.vil || []);
const F = new Map(); for (const l of ln(path.join(dir, `t1655-${A}-1020.days79.jsonl`))) F.set(l.day, l.f || {});
const fmt = (x, d = 0) => (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
for (const [a, b] of [[1, 365], [36, 400]]) {
  let sown = 0, bs = 0, bn = 0, hv = 0, sp = 0, dT = 0, dF = 0;
  for (let d = a; d <= b; d++) { const t = T.get(d); if (t) { dT++; let s = 0; for (const r of t) { sown += r[3] || 0; s += r[8] || 0; } bs += s; bn++; }
    const f = F.get(d); if (f) { dF++; for (const v in f) for (const k in f[v]) { if (k.startsWith('harvB')) hv += f[v][k][0] || 0; if (k === 'spoil:g') sp += f[v][k][1] || 0; } } }
  const bm = bs / Math.max(1, bn), per = hv / bm, cpb = sown / bm, fpc = hv / Math.max(1, sown);
  console.log(`날 ${a} ~ ${b}(t1690 날 ${dT} · days79 날 ${dF}): 몸 거둠 ${fmt(hv)} fe · 농부 몸 날 평균 ${fmt(bm, 1)} → 몸 하나 한 해 ${fmt(per)} fe(고증의 ${fmt(per / 1830 * 100, 1)} %)`);
  console.log(`  = 몸당 심은 칸 ${fmt(cpb, 1)}(고증 82 의 ${fmt(cpb / 82 * 100, 1)} %) × 심은 칸당 거둔 ${fmt(fpc, 1)} fe(고증 22.3 의 ${fmt(fpc / 22.3 * 100, 1)} %) · 곳간 곡식 썩음 ${fmt(sp)} fe(거둠의 ${fmt(sp / Math.max(1, hv) * 100, 1)} %)`);
}
