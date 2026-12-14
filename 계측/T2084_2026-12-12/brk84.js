// brk84.js 라벨=o84 ... 마을, — 꺾임 표(덧): 도구 < 일꾼 처음 날 · 그날 밭 거둠이 먹일 사람(농부 거둠 ÷ 하루 먹는 양) < 사람인 날(처음 · 수) · 그때 석기 몫 · 석공
const fs = require('fs'); const DC = require('/home/user/t2062/sim/economy-sim.js').DAILY_FOOD_CONSUMPTION || 1; const args = process.argv.slice(2); const VS = args.pop().split(',');
console.log('| 판 | 마을 | 도구 < 일꾼 처음 날(그날 사람 · 도구 쓰는 이 · 석기) | 밭 거둠이 먹일 사람 < 사람 처음 날(뒤 30날 중 20날+) | 그런 날 수(400날) | 날 100 · 200 · 400 석기 몫 | 석공(평균) | 끝 사람 |\n|---|---|---|---|---|---|---|---|');
for (const a of args) { const [l, f] = a.split('='); const j = JSON.parse(fs.readFileSync(f)); const c = j.cols; const ix = (n) => c.indexOf(n);
  for (const n of VS) { const k = j.names.indexOf(n); const R = j.D.map(([d, X]) => [d, X[k]]).filter((x) => x[1] && x[1].length > 5);
    const t = R.find(([d, r]) => r[ix('toolShare')] != null && r[ix('toolShare')] < 1);
    const fed = (r) => r[ix('ffood')] / DC; let first = null, cnt = 0;
    for (let i = 0; i < R.length; i++) { if (fed(R[i][1]) < R[i][1][0]) cnt++; if (first == null && fed(R[i][1]) < R[i][1][0]) { let q = 0; for (let m = i; m < Math.min(R.length, i + 30); m++) if (fed(R[m][1]) < R[m][1][0]) q++; if (q >= 20) first = R[i][0]; } }
    const sh = (d) => { const x = R.find((q) => q[0] === d); return x && x[1][ix('toolShare')] != null ? Math.round(100 * x[1][ix('toolShare')]) + ' %' : '–'; };
    let ma = 0; for (const [, r] of R) ma += r[ix('mason')];
    console.log(`| ${l} | ${n} | ${t ? t[0] + '(' + t[1][0] + ' · ' + t[1][ix('toolDeps')] + ' · ' + t[1][ix('tool')] + ')' : '없음'} | ${first ?? '없음'} | ${cnt} | ${sh(100)} · ${sh(200)} · ${sh(400)} | ${(ma / R.length).toFixed(1)} | ${R[R.length - 1][1][0]} |`); } }
