// exit114.js tag … — 갑옷장이 · 대장장이가 어디로 갔나(바꿈 문 줄 · 새 일) · 어디서 들어왔나(출생 · 바꿈 · 옮겨 옴)
const fs = require('fs');
for (const t of process.argv.slice(2)) {
  const f = fs.readdirSync('out').find((x) => x.startsWith(t + '.o109.')); const j = JSON.parse(fs.readFileSync('out/' + f)); const J = j.cols.indexOf('j9');
  const O = {}, I = {};
  for (const [dd, R] of j.D) for (const v of R) { if (!v) continue; const x = v[J] || {}; for (const k in (x.outArm || {})) O[k] = (O[k] || 0) + x.outArm[k]; for (const k in (x.inArm || {})) I[k] = (I[k] || 0) + x.inArm[k]; }
  for (const job of ['armorsmith', 'smith']) {
    const o = Object.entries(O).filter(([k]) => k.startsWith(job + '|')).sort((a, b) => b[1] - a[1]);
    const i = Object.entries(I).filter(([k]) => k.startsWith(job + '|')).sort((a, b) => b[1] - a[1]);
    const so = o.reduce((s, x) => s + x[1], 0), si = i.reduce((s, x) => s + x[1], 0);
    // 문 줄별 · 새 일별
    const byNew = {}, byDoor = {}; for (const [k, q] of o) { const [, d, nj] = k.split('|'); byNew[nj] = (byNew[nj] || 0) + q; byDoor[d] = (byDoor[d] || 0) + q; }
    const inDoor = {}; for (const [k, q] of i) { const [, d] = k.split('|'); inDoor[d] = (inDoor[d] || 0) + q; }
    const top = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, q]) => `${k} ${q}`).join(' · ');
    console.log(`${t} ${job}: 들어옴 ${si} (${top(inDoor)}) · 나감 ${so} (문 ${top(byDoor)}) → 새 일 ${top(byNew)}`);
  }
}
