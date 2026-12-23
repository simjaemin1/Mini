// cmp42.js <고친 켬 jsonl> <끔 jsonl> — T2342 ④(T2334 cmp34 + 곁일 먹을 것 사람-날) 끔 ↔ 켬 짝: 첫 갈림 날 · 하루 줄(10날마다 + 끝)
'use strict';
const fs = require('fs');
const rd = (f) => new Map(fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean).map((o) => [o.d, o]));
const on = rd(process.argv[2]), off = rd(process.argv[3]);
const days = [...on.keys()].filter((d) => off.has(d)).sort((a, b) => a - b);
// r: 이름 · 사람 · 굶어 누계 · 죽음 누계 · 떠남 누계 · 한랭 누계 · 땔감 채움 · 건강 · 먹을 것 · 곡물 · 열매 · 잔가지 · 나무 · 약초 · 채집꾼 · 곳간에 든 채집
const S = {}; const acc = { on: [0, 0, {}], off: [0, 0, {}] };
let first = null;
for (const d of days) {
  if (first === null && JSON.stringify(on.get(d).r) !== JSON.stringify(off.get(d).r)) first = d;
  for (const [k, m] of [['on', on], ['off', off]]) {
    for (const v of m.get(d).r) { if (v[6] < 0.999) acc[k][0]++; if (v[1] === 0) acc[k][1]++; const g = v[15] || {}; for (const i in g) acc[k][2][i] = (acc[k][2][i] || 0) + g[i]; }
    const r = m.get(d).r, s = (i) => r.reduce((n, v) => n + (+v[i] || 0), 0);
    (S[d] || (S[d] = {}))[k] = { 사람: s(1), 굶어: s(2), 죽음: s(3), 떠남: s(4), 한랭: s(5), 빈: r.filter((v) => !(v[1] > 0)).length, 먹을것: s(8), 곡물: s(9), 열매: s(10), 잔가지: s(11), 나무: s(12), 땔감모자란마을날: acc[k][0], pick: m.get(d).pick };
  }
}
console.log('같은 날', days.length, '· 첫 갈림', first);
let last = 0;
for (const d of days) if (d === days[0] || d === days[days.length - 1] || d - last >= 10) {
  last = d;
  for (const k of ['off', 'on']) { const o = S[d][k]; console.log(d, k === 'on' ? '켬' : '끔', Object.entries(o).filter(([n]) => n !== 'pick').map(([n, v]) => n + ' ' + (Number.isInteger(v) ? v : v.toFixed(1))).join(' · ')); }
}
const D = days[days.length - 1];
for (const k of ['off', 'on']) { let n = 0, nul = 0; const t = {}; for (const d of days) { const p = (k === 'on' ? on : off).get(d).pick; n += p.n; nul += p.nul; for (const i in p.took) t[i] = (t[i] || 0) + p.took[i]; } console.log(k === 'on' ? '켬' : '끔', '몸 따기 부름', n, '빈손', nul, JSON.stringify(t), '· 곳간에 든 채집', JSON.stringify(acc[k][2])); }
let mx = [0]; for (const v of on.get(D).r) { const o = off.get(D).r.find((x) => x[0] === v[0]); if (o && Math.abs(v[1] - o[1]) > Math.abs(mx[0])) mx = [v[1] - o[1], v[0], o[1], v[1]]; }
console.log('끝날 마을 사람 가장 큰 차', mx.join(' '));
// 곁일 먹을 것 — 현장에 선 몫(사람-날 · econ 이 받은 그 수) 합 · 하루 끝 누계(t2154Stat)
for (const [k, m] of [['끔', off], ['켬', on]]) { let sd = 0, half = 0; for (const d of days) for (const v of m.get(d).r) { sd += +v[16] || 0; if (d > days[days.length >> 1]) half += +v[16] || 0; }
  const s = m.get(D).side || {}; const f = (x) => (s[x] || {}).forager; console.log(k, '곁일 먹을 것 사람-날', sd.toFixed(1), '(뒤 절반', half.toFixed(1) + ') · 현장 칸 누계', f('cells'), '· 고른 현장', f('walk'), '· 딴 번', f('take'), '· 빈 칸', f('empty'), '· 다 돌아 쉼', s.none); }
