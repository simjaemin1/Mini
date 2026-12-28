'use strict';
// T2439 후보 셈 — doorlog 줄만으로 "무엇을 모자람으로 치면 몇 마을에 서나"를 셈(삯을 갚을 수 있는지는 안 봄 → 위쪽 셈). node cand.js 1020=<door.jsonl> 7=… 
//   바로잡은 쓰임 = EMA ÷ (1 − (29/30)^(날 − 1)) — 새 세계는 EMA 가 0 에서 떠서 첫 달 내내 실제 쓰임보다 작다. 부족 문턱 K = 며칠치.
const fs = require('fs'), ORE = (r) => /^ore/.test(r), DAYS = [1, 2, 3, 4, 5, 7, 10, 14, 21, 30], med = (a) => a.slice().sort((x, y) => x - y)[(a.length - 1) >> 1];
for (const a of process.argv.slice(2)) { const [s, f] = a.split('='), L = fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => { try { return JSON.parse(x); } catch (e) { return {}; } }).filter((r) => r.v && r.k === 'day');
  console.log(`\n### 시드 ${s} — 칸 = 부탁이 설 마을 ÷ 51 (괄호 = 광석 아닌 것)\n| 셈 | ${DAYS.map((d) => '날 ' + d).join(' | ')} | 첫날 가운데 |\n|---|${DAYS.map(() => '---|').join('')}---|`);
  const row = (name, hit) => { const first = {}, cell = {}; for (const r of L) { let c = 0, e = 0; for (const v of r.v) { const h = Object.entries(v.i).filter(([k, x]) => hit(k, x, r.d, v)); if (h.length) { c++; if (first[v.id] == null) first[v.id] = r.d; } if (h.some((x) => !ORE(x[0]))) e++; } cell[r.d] = `${c}(${e})`; }
    const m = med(L[0].v.map((v) => first[v.id] == null ? 999 : first[v.id])); console.log(`| ${name} | ${DAYS.map((d) => cell[d] || '–').join(' | ')} | ${m === 999 ? '없음' : m} |`); };
  row('지금 걸린 부탁(잰 것)', (k, x, d, v) => v.q.some((q) => q[0] === k));
  for (const K of [5, 10, 20, 30]) row(`지금 EMA · ${K}날치`, (k, x) => x[0] > 0 && x[1] < K * x[0]);
  for (const K of [5, 10, 20, 30]) row(`바로잡은 쓰임 · ${K}날치`, (k, x, d) => x[0] > 0 && d > 1 && x[1] < K * x[0] / (1 - Math.pow(29 / 30, d - 1)));
  for (const d of [2, 3, 5]) { const r = L.find((q) => q.d === d), o = {}; if (!r) continue; for (const v of r.v) for (const [k, x] of Object.entries(v.i)) if (x[0] > 0) (o[k] = o[k] || []).push(x[1] / (x[0] / (1 - Math.pow(29 / 30, d - 1)))); console.log(`날 ${d} 바로잡은 쓰임으로 며칠치 있나(마을 수 · 가장 얇은 · 가운데): ` + Object.entries(o).map(([k, z]) => `${k} ${z.length} · ${Math.min(...z).toFixed(1)} · ${med(z).toFixed(0)}`).join(' / ')); } }
