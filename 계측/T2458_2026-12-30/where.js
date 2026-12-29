// T2458 ③ — 손님 판의 던짐마다 선 자리에서 가장 가까운 마을까지 칸(150 밖 = 같은 규칙이 안 섬): node where.js <run.json|part.json> …
const fs = require('fs'), path = require('path'), V = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'T2403_2026-12-26/villages.json')));
for (const f of process.argv.slice(2)) { const J = JSON.parse(fs.readFileSync(f)), r = J.guests ? J.guests[0] : J, at = (s) => { let b = r.pos[0]; for (const p of r.pos) if (p[0] <= s) b = p; return b; };
  const rows = (r.casts || []).map(([s, res]) => { const p = at(s), n = V.map((v) => [Math.hypot(v.cx - p[1], v.cy - p[2]), v.name]).sort((a, b) => a[0] - b[0])[0]; return { s, res, d: Math.round(n[0]), v: n[1] }; });
  const o = rows.filter((x) => x.d > 150).length; console.log(path.basename(path.dirname(f)), '던짐', rows.length, '· 규칙 밖(150칸 넘음)', o, '·', rows.map((x) => `${(x.s / 60).toFixed(1)}분 ${x.v} ${x.d}칸 ${x.res}`).join(' / ')); }
