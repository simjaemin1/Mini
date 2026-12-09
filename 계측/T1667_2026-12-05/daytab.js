'use strict';
// T1667 — 날마다 마을 합계 줄(jsonl)에서 30날 창 표. 사용: node daytab.js <days.jsonl>
// 줄 칸: [마을 id, 인구, econ 농부, 곳간 fe, 죽음 합, 굶음 죽음 합, 늙음 죽음 합, 떠남 합, 출생 합(누계), 밭 칸]
const fs = require('fs');
const L = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const byDay = new Map(L.map((o) => [o.day, o.rows]));
const days = [...byDay.keys()].sort((a, b) => a - b), last = days[days.length - 1];
const sum = (rows, i) => rows.reduce((s, r) => s + (r[i] || 0), 0);
const out = ['| 날(창 끝) | 인구 | 빈 마을 | 곳간 fe | 굶어 죽음(창) | 그 밖 죽음(창) | 떠남(창) | 출생(창) | econ 농부 / 100명 | 밭 칸 |', '|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|'];
let prev = byDay.get(days[0]);
for (let d = 30; d <= last + 29; d += 30) {
  const e = Math.min(d, last), rows = byDay.get(e); if (!rows) continue;
  const pop = sum(rows, 1), dead = sum(rows, 4) - sum(prev, 4), fd = sum(rows, 5) - sum(prev, 5);
  out.push(`| ${e} | ${pop} | ${rows.filter((r) => !(r[1] > 0)).length}/${rows.length} | ${Math.round(sum(rows, 3))} | ${fd} | ${dead - fd} | ${sum(rows, 7) - sum(prev, 7)} | ${sum(rows, 8) - sum(prev, 8)} | ${(100 * sum(rows, 2) / Math.max(1, pop)).toFixed(1)} | ${sum(rows, 9)} |`);
  prev = rows; if (e === last) break;
}
console.log(`날 ${days[0]} ~ ${last} · 마을 ${byDay.get(last).length}\n` + out.join('\n'));
