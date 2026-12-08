// (@regress 없음 — 계측 · T1938 §3) t1938-loaded.js <판 JSON…> — 뜬 세계 다섯 해(날 801 ~ 2,625): 해 1 · 3 · 5 끝 사람 · 굶어 죽음 · 빈 마을 · 곳간 날치 가운데 · 교역 값(다섯 해 합 · 관찰기 world 칸)
const fs = require('fs'); const out = {};
for (const f of process.argv.slice(2)) { const R = JSON.parse(fs.readFileSync(f, 'utf8')), c = (k) => R.cols.indexOf(k);
  const at = { 1165: 0, 1895: 0, 2625: 0 }; let fd = 0; const fds = [], first = {}, last = {}; let D1 = 0;
  for (const x of R.rows) { D1 = Math.max(D1, x[0]); const k = R.names[x[1]]; if (!(k in first)) first[k] = x[2]; last[k] = x[2];
    if (x[0] in at) at[x[0]] += x[2]; fd += x[c('fdDead')]; if (x[2] > 0) fds.push(x[c('fd100')]); }
  fds.sort((a, b) => a - b); const tr = (R.world || []).reduce((s, w) => s + w[1], 0);
  out[f.replace(/.*\//, '').replace('.json', '')] = { D1, y1: at[1165], y3: at[1895], y5: at[2625], starve: fd, empty: Object.keys(last).filter((k) => first[k] > 0 && !(last[k] > 0)), fdMed: fds[fds.length >> 1] / 100, trade: Math.round(tr), fake: R.meta.fakeDone ? R.meta.fakeDone.village : null };
}
console.log(JSON.stringify(out));
