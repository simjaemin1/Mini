// T1902 표: node table.js <t1902.jsonl> [top=5] [--all] — 날마다 · 상태별(몸 · 걸음 문 ÷ 몸 · 결정 ÷ 몸 · 길 ÷ 몸 · 길 실패 % · CPU 초 몫)
const fs = require('fs');
const [, , f, topS, all] = process.argv; const top = +topS || 5;
const L = fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((o) => o.r && Object.keys(o.r).length);
const C = { stepN: 0, stepS: 1, decN: 2, decS: 3, same: 4, nw: 5, lifeN: 6, lifeS: 7, pfN: 8, pfS: 9, pfF: 10, ww: 11, mv: 12, b: 13 };
const pct = (a, b) => b ? (100 * a / b).toFixed(1) : '-';
for (const o of L) {
  let tot = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const rows = Object.entries(o.r).map(([k, a]) => { a.forEach((x, i) => tot[i] += x); return [k, a, a[C.stepS] + a[C.ww] + a[C.mv]]; }).sort((x, y) => y[2] - x[2]);
  const bodyS = tot[C.stepS] + tot[C.ww] + tot[C.mv];
  console.log(`\n날 ${o.d}: 존 CPU ${o.cpu}초 · 몸 바퀴(걸음 문+wwPre+move) ${bodyS.toFixed(1)}초(${pct(bodyS, o.cpu)} %) · 결정 ${tot[C.decS].toFixed(1)}초 · 생활 층 ${tot[C.lifeS].toFixed(1)}초 · 길 ${tot[C.pfS].toFixed(1)}초(${tot[C.pfN]}번 · 실패 ${pct(tot[C.pfF], tot[C.pfN])} %) · sep ${o.other.sep.toFixed(1)}초 · 몸 밖 길 ${o.other.pfN}번 ${o.other.pfS.toFixed(1)}초 · decOne ${o.other.decOne} · 서 있어 거른 ${o.other.skip22}/${o.other.skip22T} · 줄 주차 ${o.other.ssSkip} · 걸음 문 ${tot[C.stepN]} · 결정 ${tot[C.decN]}(같음 ${pct(tot[C.same], tot[C.decN])} %)`);
  if (o.other.byFn) console.log('  길 함수: ' + Object.entries(o.other.byFn).map(([k, e]) => `${k} ${e[0]}번 ${e[1].toFixed(1)}초 실패 ${pct(e[2], e[0])} %`).join(' · '));
  console.log('| 상태(직업 · 라벨 · 일감 · 크루 · 통나무0) | 몸 | 걸음 문 ÷ 몸 | 결정 ÷ 몸 | 결정 같음 % | 길 ÷ 몸 | 길 실패 % | 길 초 | CPU 초 | 몫 % |');
  console.log('|---|---|---|---|---|---|---|---|---|---|');
  for (const [k, a, s] of (all ? rows : rows.slice(0, top))) {
    const b = a[C.b] || 1;
    console.log(`| ${k} | ${a[C.b]} | ${(a[C.stepN] / b).toFixed(0)} | ${(a[C.decN] / b).toFixed(0)} | ${pct(a[C.same], a[C.decN])} | ${(a[C.pfN] / b).toFixed(1)} | ${pct(a[C.pfF], a[C.pfN])} | ${a[C.pfS].toFixed(1)} | ${s.toFixed(1)} | ${pct(s, o.cpu)} |`);
  }
}
