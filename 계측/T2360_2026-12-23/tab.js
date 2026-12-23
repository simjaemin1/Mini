// T2360 — 판마다 첫 밥 분 · 가장 낮은 허기 표.  node tab.js <판 폴더 …>  (폴더 안 <철>/run.json)
const fs = require('fs'), path = require('path');
for (const d of process.argv.slice(2)) for (const s of ['spring', 'summer', 'autumn', 'winter', 'autumn-bait']) {
  const f = path.join(d, s, 'run.json'); if (!fs.existsSync(f)) continue;
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  console.log(JSON.stringify({ 판: path.basename(d), 철: s, 산세계: r.lived, 분: +(r.sec / 60).toFixed(1), 첫밥: r.meal, 낮은허기: r.low, 허기0: r.zero, 쓰러짐: r.downs.length, 낚음: `${r.bites.filter((b) => b.res === '낚음').length}/${r.casts.length}`, 막힘: r.stuck }));
}
