// 쪼갬 셈 판 표 — node split.js <hook.json> [이름] : 창마다 덩이 안 몫(ms/틱 · µs/사람) · 몸 갈래(표본 틱당) · 한 바퀴 그림자 견줌
const fs = require('fs'); const j = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), nm = process.argv[3] || '';
const f = (x, d = 3) => (+x).toFixed(d);
for (const W of ['day', 'night']) { const B = j.win[W]; if (!B) continue;
  const pop = B.popN / B.ticks, pl = (B.plN || 0) / B.ticks;
  console.log(`\n### ${nm} ${W === 'day' ? '낮' : '밤'} — 틱 ${B.ticks}(시계 ${B.tTicks} · 표본 ${B.sTicks}) · 사람(npcs) ${f(pop, 0)} · players ${f(pl, 0)}\n\n| 안 몫 | ms/틱 | µs/사람 |\n|---|---|---|`);
  for (const [k, v] of Object.entries(B.ms)) console.log(`| ${k} | ${f(v / B.tTicks)} | ${f(v / B.tTicks / pop * 1000)} |`);
  console.log(`\n| 커널 준비 몸 고리 갈래 | 표본 틱당 |\n|---|---|`); for (const [k, v] of Object.entries(B.pre).sort((a, b) => b[1] - a[1])) console.log(`| ${k} | ${f(v / B.sTicks, 1)} |`);
  console.log(`\n| 한 바퀴 갈래(못 건넌 까닭) | 표본 틱당 | 그 몸이 한 바퀴에서 달라진 수(표본 틱당) | 달라진 칸 |\n|---|---|---|---|`);
  for (const [k, v] of Object.entries(B.sw).sort((a, b) => b[1] - a[1])) console.log(`| ${k} | ${f(v / B.sTicks, 1)} | ${f((B.swChg[k] || 0) / B.sTicks, 2)} | ${Object.entries(B.swKeys[k] || {}).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, b]) => a + ' ' + b).join(' · ')} |`);
}
