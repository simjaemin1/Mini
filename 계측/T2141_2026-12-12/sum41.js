// sum41.js <live.jsonl> [첫날] [끝날] — T2141 표 ㉮ ㉯ ㉰
const fs = require('fs'); const f = process.argv[2], d0 = +(process.argv[3] || -1), d1 = +(process.argv[4] || 1e9);
const rows = fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((o) => o.closedDay != null && o.closedDay >= 0 && o.closedDay >= d0 && o.closedDay < d1);
const add = (a, b) => { for (const k in b) { if (typeof b[k] === 'object') { a[k] = a[k] || {}; add(a[k], b[k]); } else a[k] = (a[k] || 0) + b[k]; } return a; };
const tot = { idle: 0, ask: 0, pop: 0, why: {}, out: {}, firstAsk: {}, firstBody: {} };
for (const o of rows) { tot.idle += o.idleBodies; tot.ask += o.ask; tot.pop += o.pop; add(tot.why, o.why); add(tot.out, o.out); add(tot.firstAsk, o.firstAsk); add(tot.firstBody, o.firstBody); }
const n = rows.length; const pct = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '-';
console.log(`## 날 ${rows[0] && rows[0].closedDay} ~ ${rows[n - 1] && rows[n - 1].closedDay} (${n}날)`);
console.log(`쉬는 몸-날 ${tot.idle} · 하루 평균 ${(tot.idle / n).toFixed(0)} / 사람 ${(tot.pop / n).toFixed(0)}(${pct(tot.idle, tot.pop)}) · 물음 ${tot.ask}(몸-날당 ${(tot.ask / tot.idle).toFixed(0)}) · 고름 ${JSON.stringify(tot.out)}`);
console.log(`부른 자리 ${JSON.stringify(tot.why)}`);
console.log(`\n| 갈래 | 몸-날 첫 물음에서 처음 막은 문 | 물음마다 |\n|---|---|---|`);
for (const k of ['clear', 'build', 'terr2', 'food', 'wood']) {
  const fb = tot.firstBody[k] || {}, fa = tot.firstAsk[k] || {};
  const s = (m, t) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([x, c]) => `${x} ${c}(${pct(c, t)})`).join(' · ');
  console.log(`| ${k} | ${s(fb, tot.idle)} | ${s(fa, tot.ask)} |`);
}
// 날별
console.log(`\n| 날 | 사람 | 쉬는 몸 | 물음 | 고름 | 개간 막은 문(몸) |\n|---|---|---|---|---|---|`);
for (const o of rows) { const g = Object.entries(o.out).filter(([k]) => k !== 'rest').map(([k, c]) => k + ' ' + c).join(' · ') || '0'; const c = Object.entries(o.firstBody.clear || {}).sort((a, b) => b[1] - a[1]).map(([x, c]) => x + ' ' + c).join(' · ');
  console.log(`| ${o.closedDay} | ${o.pop} | ${o.idleBodies} | ${o.ask} | ${g} | ${c} |`); }
// ㉯ 모자람 마을-날 (vrow 는 날 머리 = 닫힌 날 끝 · vil 은 닫힌 날의 물음)
const sh = { house: 0, food: 0, tool: 0, fuel: 0, any: 0 }, can = { house: 0, food: 0, tool: 0, fuel: 0 }, why = { house: {}, food: {}, tool: {}, fuel: {} }, idleIn = { house: 0, food: 0, tool: 0, fuel: 0 }, byV = {};
for (const o of rows) for (const vn in o.vrow) {
  const r = o.vrow[vn], V = o.vil[vn] || null; if (!r.N) continue;
  const S = { house: r.housing < r.N, food: r.fdays < 30, tool: r.tools <= 0, fuel: r.fuelCov != null && r.fuelCov < 1 };
  let any = false;
  for (const k in S) if (S[k]) { any = true; sh[k]++; idleIn[k] += V ? V.idle : 0; (byV[vn] = byV[vn] || {})[k] = ((byV[vn] || {})[k] || 0) + 1;
    const fl = V && V.f; let w;
    if (!V) w = '그날 쉬는 몸 없음';
    else if (k === 'house') w = '집 곁일: ' + fl.build;
    else if (k === 'food') w = '먹을 것 곁일: ' + fl.food + ' / 개간: ' + fl.clear;
    else if (k === 'fuel') w = '나무 곁일: ' + fl.wood;
    else w = '연장 곁일 갈래 없음';
    if (V && ((k === 'house' && fl.build === '열림') || (k === 'food' && (fl.food === '열림' || fl.clear === '열림')) || (k === 'fuel' && fl.wood === '열림'))) can[k]++;
    why[k][w] = (why[k][w] || 0) + 1; }
  if (any) sh.any++;
}
console.log(`\n## ㉯ 모자람 마을-날(사람 > 0) — 집 자리 < 사람 · 곳간 먹을 날 < 30 · 연장 0 · 땔감 덮음 < 1`);
console.log(`모자람 있는 마을-날 ${sh.any} · 갈래별 ${JSON.stringify(sh)} · 그 마을-날의 쉬는 몸 ${JSON.stringify(idleIn)} · 곁일 문이 열렸던 마을-날 ${JSON.stringify(can)}`);
for (const k in why) { const e = Object.entries(why[k]).sort((a, b) => b[1] - a[1]); if (e.length) console.log(`- ${k}: ` + e.map(([x, c]) => `${x} ${c}`).join(' · ')); }
console.log('마을별(모자람 날 수): ' + Object.entries(byV).map(([v, m]) => v + ' ' + JSON.stringify(m)).join(' · '));
// 먹을 것 · 나무 — 현장이 있었다면 열렸을까(마을-날 첫 몸의 문 값)
let vd = 0, fS = 0, wS = 0, both = 0;
for (const o of rows) for (const vn in o.vil) { const g = o.vil[vn].g; if (!g) continue; vd++; if (g.fShort) fS++; if (g.ws <= 0) wS++; }
console.log(`\n현장 문을 빼고 보면(쉬는 몸이 있던 마을-날 ${vd}): 곳간 < 사람×필요날 ${fS} · 나무 잉여 ≤ 0 ${wS}`);
