// (@regress 없음 — 계측 · T1919 §4) t1919-loaded.js <팔 JSON…> — 뜬 세계 다섯 해: 굶어 죽음 · 빈 마을(처음 산 마을 중 끝에 0) · 끝 사람 · 곳간 날치 가운데 · 기근 문 든 마을-날 %
const fs = require('fs'); const out = {};
for (const f of process.argv.slice(2)) { const R = JSON.parse(fs.readFileSync(f, 'utf8')), c = (k) => R.cols.indexOf(k);
  let fd = 0, vd = 0, fg = 0; const fds = []; const first = {}, last = {}; let d0 = Infinity, d1 = -1;
  for (const x of R.rows) { d0 = Math.min(d0, x[0]); d1 = Math.max(d1, x[0]); }
  for (const x of R.rows) { fd += x[c('fdDead')]; const N = x[c('N')], k = R.names[x[1]];
    if (x[0] === d0) first[k] = N; if (x[0] === d1) last[k] = N;
    if (N > 0) { vd++; fds.push(x[c('fd100')]); if (x[c('fd100')] < x[c('famD100')]) fg++; } }
  fds.sort((a, b) => a - b);
  const empty = Object.keys(first).filter((k) => first[k] > 0 && !(last[k] > 0));
  out[f.replace(/.*\//, '').replace('.json', '')] = { days: [d0, d1], starve: fd, empty: empty.length, emptyNames: empty, endN: Object.values(last).reduce((a, b) => a + b, 0), fdMed: fds[fds.length >> 1] / 100, famGatePct: +(fg / vd * 100).toFixed(1), fake: R.meta.fakeDone || null };
}
console.log(JSON.stringify(out, null, 1));
