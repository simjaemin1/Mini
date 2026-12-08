// T1851 덧붙임 — 존 로그의 캐러밴 줄(출발 · 도착 · 귀환 출발 · 귀환 완료)을 그 줄 앞 마지막 `econ day N` 에 붙여 원정 날 수를 센다(읽기만)
// 쓰기: node trip.js <이름=존 로그> ...
const fs = require('fs');
for (const a of process.argv.slice(2)) {
  const [name, f] = a.split('=');
  let day = 0; const C = new Map();
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
    let m = l.match(/마을 econ day (\d+)/); if (m) { day = +m[1]; continue; }
    m = l.match(/캐러밴#(\d+) (출발|도착|귀환 출발|귀환 완료)/); if (!m) continue;
    const c = C.get(m[1]) || {}; const k = { '출발': 'dep', '도착': 'arr', '귀환 출발': 'back', '귀환 완료': 'home' }[m[2]];
    if (c[k] == null) c[k] = day; C.set(m[1], c);
  }
  const full = [...C.values()].filter((c) => c.dep != null && c.home != null && c.dep >= 10 && c.dep <= 49);
  const avg = (f) => full.reduce((s, c) => s + f(c), 0) / Math.max(1, full.length);
  const hist = {}; for (const c of full) { const k = c.home - c.dep; hist[k] = (hist[k] || 0) + 1; }
  console.log(`${name}\t떠남 D10~49 가운데 집에 돈 캐러밴 ${full.length} · 떠남→도착 ${avg((c) => c.arr - c.dep).toFixed(3)}날 · 도착→귀환 출발 ${avg((c) => c.back - c.arr).toFixed(3)} · 귀환 출발→집 ${avg((c) => c.home - c.back).toFixed(3)} · 떠남→집 ${avg((c) => c.home - c.dep).toFixed(3)}날 · 날 수 나눔 ${JSON.stringify(hist)}`);
}
