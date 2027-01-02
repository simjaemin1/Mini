// [T2505] `far105.js` 결과(한 줄에 손님 하나)를 견줌 표로. node sum105.js <결과.jsonl> … [LIST=1]   이름 둘 이상이면 첫 이름이 바탕.
const fs = require('fs'), med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; }, avg = (a) => a.reduce((p, c) => p + c, 0) / (a.length || 1), m = (s) => (s / 60).toFixed(1);
for (const f of process.argv.slice(2)) {
  const R = fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse), N = Object.keys(R[0]).filter((k) => R[0][k] && R[0][k].why), B = N[0];
  console.log('\n' + f.split('/').pop(), '손님', R.length);
  for (const n of N) {
    const ok = R.filter((r) => N.every((k) => r[k].why === '지음')), cl = R.filter((r) => N.every((k) => r[k].claim > 0)), d = (k) => ok.map((r) => r[n][k] - r[B][k]), dc = cl.map((r) => r[n].claim - r[B].claim), w = {}; for (const r of R) w[r[n].why] = (w[r[n].why] || 0) + 1;
    console.log(n.padEnd(5), `집터 ${m(avg(cl.map((r) => r[n].claim)))}분 · 움집 ${m(avg(ok.map((r) => r[n].sec)))}분 · 짐에 잃은 ${m(avg(cl.map((r) => r[n].loss0)))}분 · 급한 단계 ${R.reduce((a, r) => a + r[n].st2, 0)}/${R.reduce((a, r) => a + r[n].st3, 0)} · 뒤집힘 ${R.reduce((a, r) => a + r[n].flip, 0)} · 되풀이 ${R.reduce((a, r) => a + (r[n].turn || 0) + (r[n].loss || 0), 0)}`,
      n === B ? '' : `| 집터 30초 넘게 빨라짐 ${dc.filter((x) => x < -30).length} 느려짐 ${dc.filter((x) => x > 30).length} (가장 크게 ${m(Math.min(0, ...dc))} / +${m(Math.max(0, ...dc))}) · 움집 빨라짐 ${d('sec').filter((x) => x < -30).length} 느려짐 ${d('sec').filter((x) => x > 30).length} (${m(Math.min(0, ...d('sec')))} / +${m(Math.max(0, ...d('sec')))})`, JSON.stringify(w));
    if (n !== B && process.env.LIST) for (const r of R.slice().sort((a, b) => (a[n].sec - a[B].sec) - (b[n].sec - b[B].sec))) if (Math.abs(r[n].sec - r[B].sec) > 30 || r[n].why !== r[B].why || r[n].st2 !== r[B].st2) console.log('   ', r.v, '→', r.to, 'k' + r.k, `집터 ${m(r[B].claim)}→${m(r[n].claim)} 움집 ${m(r[B].sec)}→${m(r[n].sec)} 짐 ${m(r[B].loss0)}→${m(r[n].loss0)} 첫재료 ${r[B].far0}→${r[n].far0} 급한 ${r[B].st2}→${r[n].st2}`, r[B].why, r[n].why);
  }
}
