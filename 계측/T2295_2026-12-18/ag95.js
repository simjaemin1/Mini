// T2295 사건 모음: node ag95.js <판 폴더 접두> … — an95 가 쓴 <접두>-ev.json 의 사건마다 바닥 → 90 % 돌아온 날 사이 줄을 모은다.
'use strict';
const fs = require('fs'), path = require('path');
const all = { n: 0, terms: { logi: 0, nat: 0, health: 0, happy: 0, pres: 0, dP: 0 }, nb: [], jobs: {}, pw: [], cbr: [], hap: [], ev: [] };
for (const pre of process.argv.slice(2)) {
  const dir = path.dirname(pre), base = path.basename(pre);
  const fl = (k) => fs.readdirSync(dir).filter(f => f.startsWith(base + '-' + k + '.') && f.endsWith('.json')).map(f => [f, fs.statSync(path.join(dir, f)).mtimeMs]).sort((a, b) => a[1] - b[1]).map(x => path.join(dir, x[0]));
  let cols; const R = {}, B = {};
  for (const f of fl('root')) { const j = JSON.parse(fs.readFileSync(f)); cols = j.cols; for (const [d, r] of Object.entries(j.days)) if (d !== '_err') R[d] = r; }
  for (const f of fl('born')) { const j = JSON.parse(fs.readFileSync(f)); for (const [d, r] of Object.entries(j)) if (d !== '_err') B[d] = r; }
  const ci = Object.fromEntries(cols.map((c, i) => [c, i])); const g = (d, v, c) => R[d] && R[d][v] ? R[d][v][ci[c]] : null;
  const EV = JSON.parse(fs.readFileSync(pre + '-ev.json'));
  for (const e of EV) { if (e.rec == null) continue; const v = e.v; let fb = null;
    for (let d = e.lod; d <= e.rec; d++) { const x = B[d] && B[d][v]; if (!x || R[d]._seg0) continue; const N = g(d, v, 'N');
      all.n++; all.terms.logi += x.logi; all.terms.nat += x.nat || 0; all.terms.health += g(d, v, 'healthT'); all.terms.happy += g(d, v, 'happyT'); all.terms.pres += x.pres || 0; all.terms.dP += g(d, v, 'dP');
      for (const q of x.nb) { all.nb.push(q[0]); all.jobs[q[1]] = (all.jobs[q[1]] || 0) + 1; }
      const b = g(d, v, 'born'); all.pw.push(b / (N / 2) * 365); all.cbr.push(b / N * 365 * 1000); }
    const day5 = []; for (let d = e.lod + 1; d <= e.lod + 5; d++) if (R[d] && !R[d]._seg0) day5.push([g(d, v, 'born'), g(d, v, 'N')]);
    const b5 = day5.reduce((s, x) => s + x[0], 0) / Math.max(1, day5.length), n5 = day5.reduce((s, x) => s + x[1], 0) / Math.max(1, day5.length);
    const cA = g(e.preD, v, 'counts') || {}, cB = g(e.rec, v, 'counts') || {}; let diff = 0, tot = 0; for (const k of new Set([...Object.keys(cA), ...Object.keys(cB)])) { diff += Math.abs((cA[k] || 0) / e.pre - (cB[k] || 0) / Math.max(1, g(e.rec, v, 'N'))); }
    all.ev.push(`${base} ${v} 날 ${e.d}: 앞 ${e.pre} → ${e.lo} → 날 ${e.rec} ${g(e.rec, v, 'N')} · 바닥 뒤 닷새 하루 출생 ${b5.toFixed(1)}(N ${n5.toFixed(0)} · 여자 한 사람당 한 해 ${(b5 / (n5 / 2) * 365).toFixed(0)}명) · K ${g(e.preD, v, 'K')} → ${g(e.lod, v, 'K')} → ${g(e.rec, v, 'K')} · 행복 ${g(e.preD, v, 'happy')} → ${g(e.lod, v, 'happy')} → ${g(e.rec, v, 'happy')} · 곳간 날치 ${Math.round(g(e.preD, v, 'foodDays'))} → ${Math.round(g(e.lod, v, 'foodDays'))} → ${Math.round(g(e.rec, v, 'foodDays'))} · 직업 몫 차(절댓값 합 ÷ 2) ${(diff / 2 * 100).toFixed(1)} % · 나이 평균 ${B[e.preD] && B[e.preD][v] ? B[e.preD][v].ageMean : '—'} → ${B[e.rec] && B[e.rec][v] ? B[e.rec][v].ageMean : '—'}`);
  }
}
const t = all.terms, s = (k) => (t[k] / t.dP * 100).toFixed(0) + ' %';
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
console.log(`되찾는 날(바닥 → 90 %) 마을-날 ${all.n} · dP 평균 ${(t.dP / all.n).toFixed(2)}/날 = 로지스틱 ${s('logi')} · 행복 ${s('happy')} · 건강 ${s('health')} · 위신 ${s('pres')} · 자연사 기대 ${s('nat')}`);
console.log(`새 사람 ${all.nb.length} · 나이 최소 ${Math.min(...all.nb).toFixed(1)} · 가운데 ${med(all.nb).toFixed(1)} · 최대 ${Math.max(...all.nb).toFixed(1)} · 16 밑 ${all.nb.filter(a => a < 16).length}`);
console.log('새 사람 일: ' + Object.entries(all.jobs).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · '));
console.log(`되찾는 날 여자 한 사람당 한 해 출생(N ÷ 2 로 셈) 가운데 ${med(all.pw).toFixed(1)} · 조출생률 가운데 ${Math.round(med(all.cbr))} ‰/해`);
console.log(all.ev.join('\n'));
