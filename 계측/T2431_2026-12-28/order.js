'use strict';
// T2431 — 캐기 앞 내려놓기마다: 덜어야 할 kg 을 곡괭이 재료(나무 · 돌) 아닌 것만으로 덜 수 있었나
// 쓰는 법: node order.js 이름=run.json …
const fs = require('fs'), path = require('path'), W = require(path.join(__dirname, '..', '..', 'server/weights.js')).kgOf, KEEP = { twig: 3, fiber: 3, pebble: 3 }, MAT = { wood: 1, stone: 1 };
const FOOD = /minnow|crucian|barbel|mandarin|carp|fish|berry|acorn|grain|rice|barley|millet|grilled|mushroom|herb|food|meat|chestnut|catfish|trout|eel|loach|perch|bean|nut/;
console.log('| 판 · 손님 | 분 | 놓은 것 | 넘은 kg | 재료 아닌 것으로 덜 수 있는 kg(그것) | 먹을 것 kg(빼고 셈) | 덜 수 있었나 | 서까래(집에 쓸 것 · 집터로 걸어감) 빼면 |\n|---|---|---|---|---|---|---|---|'); let n = 0, y = 0, z = 0, q1 = 0;
for (const a of process.argv.slice(2)) { const [nm, f] = a.split(/=(.*)/), R = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const g of R.guests) for (const s of g.segs || []) { const m = /캘 수 없습니다\(지금 ([\d.]+) kg · ([\d.]+) kg까지\)\. (\S+ \d+개)를 내려/.exec(s.guide || ''); if (!m || !s.inv) continue;
    if (!g.acts.some((q) => q.sec >= s.start - 1 && q.sec <= s.end + 1 && q.acts.some((x) => /내려놓기/.test(x)))) continue;
    const over = m[1] - m[2], o = []; let kg = 0, fd = 0, one = 0, sm = 0; for (const k of Object.keys(s.inv)) { if (MAT[k] || k === 'ore_chunk' || /^ore_|^raw_/.test(k)) continue; const w = W(k) || 0; if (FOOD.test(k)) { fd += w * s.inv[k]; continue; } const c = Math.floor(s.inv[k]) - (KEEP[k] || 0); if (c > 0 && w > 0) { kg += c * w; if (!/^(rafter|pillar|thatch)$/.test(k)) { sm += c * w; one = Math.max(one, c * w); } o.push(`${k} ${c}`); } }
    n++; if (kg >= over) y++; if (sm >= over) z++; if (one >= over) q1++; console.log(`| ${nm} ${g.vname} | ${(s.start / 60).toFixed(1)} | ${m[3]} | ${over.toFixed(1)} | ${kg.toFixed(1)}(${o.join(' · ') || '없음'}) | ${fd.toFixed(1)} | ${kg >= over ? '예' : '아니오'} | ${sm.toFixed(1)} kg ${sm >= over ? '예' : '아니오'} |`); } }
console.log(`\n${n}번 가운데 ${y}번 · 서까래를 빼면 ${z}번 · 단추 하나로 ${q1}번`);
