'use strict';
// (@regress 없음 — 러너 밖 · T1627 표 도구 · 제품 무변) t1611-probe 실제 시계 판 원자료(한 팔)를 줄인 표로: 100 ms 넘는 틱 · 가장 긴 틱 · 33 ms 넘는 틱 · 큰 조각별 틱 수 · 하루 CPU · 남은 긴 틱 목록.
//   쓰는 법: RAW=/var/tmp/t1627/A node scripts/t1627-table.js <시드=1020> <출력 앞머리>   → <앞머리>.json · <앞머리>.md
//   t1611-table.js 와 같은 고르기: 게임 틱(`L` 줄 tick=1) · 날 0 뺌 · 한 틱의 큰 조각 = `job.jsonl` 그 틱 조각 합 가장 큰 이름(caravan_sync* 는 한 이름).
//   CPU: `dayagg.sum`(게임 틱 벽시계 합 ms · 귀 포함) 합 ÷ 날 · 있으면 `cpu.times.txt`(bash times — 판 전체 자식 user+sys 초 · 존 + 봇 자식 + 귀)도.
const fs = require('fs');
const RAW = process.env.RAW; const seed = process.argv[2] || '1020'; const out = process.argv[3] || `${RAW}/t1627-table`;
const rd = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const P = `${RAW}/raw/s${seed}`;
const L = rd(`${P}.long.jsonl`).filter((o) => o.k === 'L' && o.tick === 1 && o.d > 0);
const J = rd(`${P}.job.jsonl`).filter((o) => o.d > 0);
const AGG = rd(`${P}.dayagg.jsonl`).filter((o) => o.d > 0);
const by = new Map(); for (const j of J) { if (!by.has(j.tick)) by.set(j.tick, []); by.get(j.tick).push(j); }
const isCar = (n) => /^caravan_sync/.test(String(n));
const r1 = (v) => Math.round(v * 10) / 10;
const big = L.filter((t) => t.ms > 100);
const rowsBig = []; const topCount = new Map(); const topMx = new Map();
for (const t of big) {
  const js = by.get(t.s) || []; const m = new Map();
  for (const j of js) { const k = isCar(j.nm) ? 'caravan_sync' : j.nm; m.set(k, (m.get(k) || 0) + j.ms); }
  let top = '(조각 밖)', tm = -1; for (const [k, v] of m) if (v > tm) { top = k; tm = v; }
  let fx = null; for (const j of js) for (const f of (j.fx || [])) if (!fx || f.self > fx.self) fx = { n: f.n, loc: f.loc, self: f.self, job: j.nm };
  topCount.set(top, (topCount.get(top) || 0) + 1); topMx.set(top, Math.max(topMx.get(top) || 0, t.ms));
  rowsBig.push({ d: t.d, ms: r1(t.ms), top, topMs: r1(Math.max(tm, 0)), fx: fx && `${fx.n} (${fx.loc}) ${r1(fx.self)} ms · 조각 ${fx.job}` });
}
rowsBig.sort((a, b) => b.ms - a.ms);
const maxT = L.reduce((a, t) => (t.ms > a.ms ? t : a), { ms: 0 });
const cpu = AGG.reduce((a, o) => a + (o.sum || 0), 0);
let times = null; try { times = fs.readFileSync(`${RAW}/cpu.times.txt`, 'utf8').trim().split('\n'); } catch (e) {}
const timesSec = (() => { if (!times || times.length < 2) return null; const m = times[1].match(/(\d+)m([\d.]+)s\s+(\d+)m([\d.]+)s/); return m ? +m[1] * 60 + +m[2] + +m[3] * 60 + +m[4] : null; })();
const days = new Set(AGG.map((o) => o.d)).size;
const res = { seed, days, over33: L.filter((t) => t.ms > 33).length, over100: big.length, maxMs: r1(maxT.ms), maxDay: maxT.d, eventsTop: topCount.get('events') || 0,
  tops: Object.fromEntries([...topCount].sort((a, b) => b[1] - a[1])), topMx: Object.fromEntries([...topMx].map(([k, v]) => [k, r1(v)])),
  gameTickSumMs: Math.round(cpu), gameTickSumMsPerDay: days ? Math.round(cpu / days) : null, childCpuSecTotal: timesSec && r1(timesSec), childCpuSecPerDay: timesSec && days ? r1(timesSec / days) : null, longest: rowsBig.slice(0, 25) };
fs.writeFileSync(out + '.json', JSON.stringify(res, null, 1));
const md = [`# T1627 실제 시계 표 — 시드 ${seed} · ${days}날(날 0 뺌)`, '',
  `- 33 ms 넘는 게임 틱 ${res.over33} · 100 ms 넘는 ${res.over100} · 가장 긴 ${res.maxMs} ms(날 ${res.maxDay}) · events 가 큰 조각인 100 ms 넘는 틱 ${res.eventsTop}`,
  `- 게임 틱 시간 합 ${res.gameTickSumMs} ms(하루 ${res.gameTickSumMsPerDay} ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) ${res.childCpuSecTotal == null ? '못 잼' : res.childCpuSecTotal + ' 초(하루 ' + res.childCpuSecPerDay + ' 초 · 존 + 봇 + 귀 + 판 자)'}`, '',
  '## 100 ms 넘는 틱의 큰 조각', '', '| 조각 | 틱 수 | 그 틱 최대 ms |', '|---|---|---|'];
for (const [k, v] of Object.entries(res.tops)) md.push(`| ${k} | ${v} | ${res.topMx[k]} |`);
md.push('', '## 가장 긴 틱 25', '', '| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |', '|---|---|---|---|---|');
for (const r of res.longest) md.push(`| ${r.d} | ${r.ms} | ${r.top} | ${r.topMs} | ${r.fx || ''} |`);
fs.writeFileSync(out + '.md', md.join('\n') + '\n');
console.log(`T1627 표 — 33ms↑ ${res.over33} · 100ms↑ ${res.over100} · 최대 ${res.maxMs} · events ${res.eventsTop} · tick합/날 ${res.gameTickSumMsPerDay} → ${out}.md`);
