'use strict';
// t1548-cells.js <안 끊은 덤프(저장 날 마감)> <껐다 켠 덤프(-first)> — 되살린 순간의 다른 칸을 열둘 칸(T1540 §1 표 #1~#12) 몫으로 갈라 센다.
//   각 칸: 한쪽에만 있는 경로 수(안끊음만 / 켠 판만) · 값이 다른 경로 수 · 그 가운데 `^ref` 가 낀 것(공유 참조 때문에 관찰기가 접은 것 = 값 차 아님).
const fs = require('fs');
const [A, B] = process.argv.slice(2, 4).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const NOISE = /\.(playerId|packId)$/;
const CELLS = [
  [1, '도적 몸(simJob=bandit)', /^P\[[^\]]*\]\.simJob/ ],
  [2, '은거지 건물', /_camp1079/],
  [4, '마당·밭 가상 건물 vb', /^CM\.chunks\[[^\]]*\]\.buildings\[vb/],
  [5, '청크 적재 표', /^CM\.chunks(\[[^\]]*\])?$|^CM\.chunks\[[^\]]*\]\.(mobs|buildings|[a-zA-Z_]+)$/],
  [3, '건물 번호', /^B(\[|$)/],
  [6, '집터 번호 _site', /^V\[[^\]]*\]\._(site|psite|pendSite)/],
  [7, '채집 장부', /^Z\.harvestedSeeds/],
  [8, '날씨 곱', /_weather/],
  [9, '빈 일 줄 _bxQ', /^V\[[^\]]*\]\._bxQ/],
  [10, '나무 목록 _t325Trees', /_t325Trees/],
  [11, '사건 장부 · 통계', /^S\.(ledger|stats|rumorStats)|t932Stat/],
  [12, '길 · 경로 캐시 · 몸 줄 · 저장 줄', /^S\.(walkCache|routeCache|_route|caravanBodies|saveQueue|clientPayload|bodyExits|_walkJobs|WEATHER_KINDS|_t1340)|^V\[[^\]]*\]\._t1340/],
];
const res = new Map(); const cell = (id, name) => { if (!res.has(id)) res.set(id, { id, name, onlyA: 0, onlyB: 0, val: 0, ref: 0, ex: null }); return res.get(id); };
for (const [id, name] of CELLS) cell(id, name);
const other = { id: '그밖', name: '위에 안 든 칸', onlyA: 0, onlyB: 0, val: 0, ref: 0, ex: null, shapes: new Map() }; res.set('그밖', other);
const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
// 무작위 꼬리 이름(playerId · packId) 잎이 다르면 그 부모 해시도 다르다 — 부모들은 잡음으로 거른다(t1548-diff.js 와 같은 규칙)
const explained = new Set();
for (const k of keys) if (A[k] !== B[k] && NOISE.test(k)) { let i = k.length; while ((i = Math.max(k.lastIndexOf('.', i - 1), k.lastIndexOf('[', i - 1))) > 0) explained.add(k.slice(0, i)); }
for (const k of keys) {
  if (A[k] === B[k] || NOISE.test(k) || (explained.has(k) && !/^(CM|B|Z|S|V)\b.*(\.buildings|_near20|_weather)/.test(k) && /^P\[/.test(k))) continue;
  let hit = null;
  for (const [id, name, re] of CELLS) if (re.test(k)) { hit = cell(id, name); break; }
  if (!hit) { hit = other; const s = k.replace(/\[[^\]]*\]/g, '[*]'); hit.shapes.set(s, (hit.shapes.get(s) || 0) + 1); }
  if (!(k in B)) hit.onlyA++; else if (!(k in A)) hit.onlyB++; else if (A[k] === '^ref' || B[k] === '^ref') hit.ref++; else hit.val++;
  if (!hit.ex) hit.ex = k + ' ' + A[k] + ' ↔ ' + B[k];
}
console.log('| 칸 | 이름 | 안끊음만 | 켠 판만 | 값 다름 | ^ref 낀 것 | 예 |\n|---|---|---|---|---|---|---|');
for (const r of [...res.values()].sort((a, b) => (typeof a.id === 'number' ? a.id : 99) - (typeof b.id === 'number' ? b.id : 99))) console.log(`| ${r.id} | ${r.name} | ${r.onlyA} | ${r.onlyB} | ${r.val} | ${r.ref} | ${r.ex ? r.ex.slice(0, 90) : ''} |`);
if (other.shapes.size) { console.log('\n그밖 모양(위 12): '); for (const [s, n] of [...other.shapes].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${n}\t${s}`); }
