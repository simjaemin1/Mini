// 켬 팔: 덫 마을(그날)의 집 항 ÷ 나무 목표 · 그 항이 값에 주는 곱 (1 + b/(T-b))^e
const fs = require('fs'); const isTrap = (r) => { const h = r.hcap != null ? r.hcap : r.housing; return r.N - h >= 3 && r.wood < 1; };
for (const s of [1020, 7, 42]) { let o; try { o = JSON.parse(fs.readFileSync('/tmp/t2004/obs-on.s' + s + '.json')); } catch (e) { continue; }
  for (const d of ['100', '250', '400']) { const X = o.snaps[d]; if (!X) continue; const R = Object.values(X); const tr = R.filter(isTrap); const all = R.filter((r) => r.buildT > 0);
    const sh = tr.map((r) => r.buildT / r.target), mul = tr.map((r) => Math.pow(r.target / (r.target - r.buildT), r.e || 0.9));
    const avg = (a) => a.length ? (a.reduce((t, x) => t + x, 0) / a.length) : 0, mx = (a) => a.length ? Math.max(...a) : 0;
    console.log(`시드 ${s} 날 ${d}: 덫 ${tr.length} · 집 항 ÷ 목표 평균 ${(avg(sh) * 100).toFixed(1)} % 최대 ${(mx(sh) * 100).toFixed(1)} % · 값 곱 평균 ${avg(mul).toFixed(3)} 최대 ${mx(mul).toFixed(3)} · 집 항 > 0 마을 ${all.length}/${R.length} · 덫 값 가운데 ${tr.map((r) => r.price).sort((a, b) => a - b)[tr.length >> 1] | 0}`); } }
