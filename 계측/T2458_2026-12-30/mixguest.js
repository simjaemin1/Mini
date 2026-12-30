// T2458 ④ — 손님 판(지금 규칙)에 섞는 길을 대면 한 시간에 더 기다리는 분: 낚은 것마다 그때 찬 몫 s 만큼 어부 기다림의 평균을 얹는다(셈 · 늦어져서 뒤 행동이 바뀌는 것은 안 봄).
//   node mixguest.js <run.json>=<하루 몫 단위> …    봄 어촌1 2.47 · 겨울 어촌1 = 물 부존 1.47 × 1.2 × 도구 1.31 = 2.31
const fs = require('fs'), path = require('path'), K = require(path.join(__dirname, '../../server/kcal.js'));
for (const a of process.argv.slice(2)) { const [f, d] = a.split('='), day = +d, J = JSON.parse(fs.readFileSync(f)), r = J.guests ? J.guests[0] : J, DAY = 1440, ev = r.catches.map(([s, id, kg]) => [s, id, kg, 1]);
  for (const b of (r.fish.bites || []).filter((b) => b.res === '놓침' && b.win < 200)) ev.push([(b.at - r.fish.bites[0].at) / 1000 + r.catches[0][0], 'carp', 2.5, 0]); ev.sort((x, y) => x[0] - y[0]);
  let fill = 0, t = 0, add = 0, same = 0, top = 0, got = 0; for (const [s, id, kg, ok] of ev) { fill = Math.max(0, fill - (s - t) / DAY * day); t = s; const u = K.econUnitsOf(id, 1, kg), w = u / day * DAY; add += Math.max(0, w - 8) * Math.min(1, fill / day); same += Math.max(0, w - 8); if (ok) { fill += u; got += u; } top = Math.max(top, fill / day); }
  console.log(path.basename(path.dirname(f)), `낚음 ${r.catches.length} · 하루 몫의 ${(got / day).toFixed(2)}배 · 가장 찬 때 ${(top * 100).toFixed(0)} % · 섞으면 더 기다리는 분 ${(add / 60).toFixed(1)} · 같은 규칙이면 ${(same / 60).toFixed(1)}`); }
