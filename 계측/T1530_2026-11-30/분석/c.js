// T1530 표 C 자료 — 출생 문이 닫힌 마을-날 몫(t1408 달 줄) · 태어남 · 문이 막은 몫
const fs = require('fs'), path = require('path');
const out = ['\n## 표 C 자료 둘 — 출생 문(t1408 달 줄 합 · 산 마을)', '| 판 | 마을-날 | T1374 ② 문 닫힌 날 몫 | T1297 문 | T1346 문 | 주거 문 | 태어남 | 문이 막은 dP 합 | 굶어 죽음 |', '|---|---|---|---|---|---|---|---|---|'];
for (const d of process.argv.slice(2)) { const tag = path.basename(d); const r = JSON.parse(fs.readFileSync(path.join(d, tag + '.t1408.json'))); const C = r.cols, I = (k) => C.indexOf(k);
  let days = 0, g74 = 0, g97 = 0, g46 = 0, gh = 0, born = 0, gb = 0, fd = 0;
  for (const x of r.rows) { if (!(x[I('pop')] > 0)) continue; days += x[I('days')]; g74 += x[I('g74')]; g97 += x[I('g97')]; g46 += x[I('g46')]; gh += x[I('gh')]; born += x[I('born')]; gb += x[I('gateBorn')]; fd += x[I('fd')]; }
  out.push(`| ${tag} | ${days} | ${(g74 / days).toFixed(3)} | ${(g97 / days).toFixed(3)} | ${(g46 / days).toFixed(3)} | ${(gh / days).toFixed(3)} | ${born} | ${gb.toFixed(1)} | ${fd} |`); }
fs.appendFileSync(process.env.OUT || '/tmp/t1530/an/diag.md', out.join('\n') + '\n'); console.log('ok');
