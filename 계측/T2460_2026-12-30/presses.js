#!/usr/bin/env node
// [T2460] 판의 [E] 를 한 번 누를 때마다 한 줄 — node presses.js <run.json | part-*.json> [시작 분] [끝 분]
//   기록은 `elog.patch` 를 판틀 guest95 에 덧댄 판에만 있다(타마다 지목한 id · 그때 화면에 그려진 칸 · 60 px 안 자연물의 hp). 베인 나무 = 누르는 사이 둘레에서 없어진 나무(다음 누름의 둘레는 몸이 옮겼을 수 있어 hp 가 준 것만 봄).
'use strict';
const g = ((j) => (j.guests ? j.guests[0] : j))(JSON.parse(require('fs').readFileSync(process.argv[2]))), a = +process.argv[3] || 0, b = +process.argv[4] || 1e9, P = [];
for (const x of g.eLog || []) {
  const [t, k] = x; if (k === '누름') { P.push({ t, aim: x[2], type: x[3] && x[3][1], cell: x[4] && x[4][0], near: [x[5]], ids: [] }); continue; }
  const p = P[P.length - 1]; if (!p || k !== '타') continue; p.ids.push(x[2]); p.near.push(x[6]); p.last = x[5] && x[5][0];
}
const T = { n: 0, aim: 0, wrong: 0 };
for (let i = 0; i < P.length; i++) {
  const p = P[i], nx = P[i + 1], seen = p.near.slice(), own = seen.length; if (nx && nx.t - p.t < 6000) seen.push(nx.near[0]);
  const hp = {}, hit = {}; for (const [li, L] of seen.entries()) { const now = {}; for (const [id, ty, , h] of L) { now[id] = 1; if (hp[id] && h < hp[id][1]) hit[id] = ty; hp[id] = [ty, h]; } if (li < own) for (const id in hp) if (!now[id] && hp[id][0]) hit[id] = hp[id][0]; }
  p.hit = [...new Set(Object.values(hit))]; T.n++; if (p.aim) T.aim++; if (p.type === 'berry_bush' && p.hit.includes('tree')) T.wrong++;
  const m = p.t / 60000; if (m >= a && m <= b) console.log(m.toFixed(1).padStart(5), (p.cell || '-').padEnd(16), '| 지목', p.aim ? p.type : '없음', '| 타', p.ids.map((q) => (q == null ? '쉼' : q === '지목없음' ? '옛' : '그것')).join(' '), '| 줄어든 것', p.hit.join(' · ') || '-');
}
console.log(`누름 ${T.n} · 지목 ${T.aim} · 덤불을 지목했는데 나무가 준 것 ${T.wrong}`);
