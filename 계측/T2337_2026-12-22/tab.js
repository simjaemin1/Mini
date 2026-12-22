// [T2337] 판 표 — node tab.js <run.json> … : 손님마다 쓰러짐 · 첫 먹기 분 · 끝/가장 큰 짐 · 돌 · 배탈 분 · 먹은 때의 몸
const fs = require('fs');
for (const f of process.argv.slice(2)) { console.log('== ' + f); for (const g of JSON.parse(fs.readFileSync(f)).guests) { if (g.err) { console.log(g.vname, g.err); continue; }
  const S = (g.sick || []).filter((x) => x[1] && typeof x[1] === 'object'), L = S[S.length - 1] || [0, {}], ill = S.filter((x) => x[1].s && x[1].s.hpPerH > 0);
  const fake = ill.filter((x) => /hunger|thirst/.test(x[1].dr) && !/hunger3|thirst3/.test(x[1].m));
  console.log(g.vname, JSON.stringify({ 쓰러짐: g.downs, 첫먹기분: g.ms['먹기'] ? +(g.ms['먹기'] / 60).toFixed(1) : null, 끝짐kg: L[1].kg, 큰짐kg: g.carryMax && g.carryMax.kg, 걸음: g.carryMax && g.carryMax.mv, 캔돌: (g.gain || {}).stone || 0, 끝체력: g.end && g.end.hp, 가장낮은체력: Math.min(...S.map((x) => x[1].hp)), 끝허기: g.end && g.end.hunger,
    배탈첫분: ill.length ? +(ill[0][0] / 60).toFixed(1) : null, 배탈가장셈: +Math.max(0, ...ill.map((x) => x[1].s.hpPerH)).toFixed(2), '배탈을 배고픔·목마름으로 읽은 표본': fake.length + '/' + ill.length, 먹기누름: g.acts.filter((a) => /먹기"|가방 /.test(JSON.stringify(a.acts))).length }));
  let p = null; const row = []; for (const x of S) { const P = x[1].s ? x[1].s.P : 0; if (p && P > p[1].P0 + 0.01) row.push(`${(x[0] / 60).toFixed(1)}분 허기${Math.round(p[1].hu)}→${Math.round(x[1].hu)} P+${(P - p[1].P0).toFixed(2)} 깎는축[${p[1].dr}] 묶음${JSON.stringify(p[1].berry)}`); x[1].P0 = P; p = x; } console.log('   ' + row.join('\n   ')); } }
