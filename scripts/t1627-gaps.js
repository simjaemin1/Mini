'use strict';
// (@regress 없음 — 러너 밖 · T1627 표 도구 · 제품 무변) 봇이 받은 방송 사이 틈(`t1627-bots.cjs` 의 `gap` 줄)을 같은 시계의 긴 틱(`long.jsonl` 의 w · ms)과 겹쳐 본다.
//   쓰는 법: RAW=/var/tmp/t1627/<판> [T1627_LOG=<봇 로그 폴더>] node scripts/t1627-gaps.js <시드=1020> <출력 앞머리>
//   틈 [끝 − 틈, 끝] 이 틱 [w, w + ms] 와 겹치면 "그 틱 안에 걸친 틈". 봇이 다 들어온 뒤 30초부터만 센다(들어올 때 큰 welcome 몫 뺌).
//   내는 것: 봇 한 명당 틈 > 100 ms 수 · 가장 긴 틈(전체 · 100 ms 넘는 틱에 걸친 것 · 어느 틱에도 안 걸린 것) · 틱 ms 별 가장 긴 틈(틱 ms 와 틈의 관계).
const fs = require('fs');
const RAW = process.env.RAW; const seed = process.argv[2] || '1020'; const out = process.argv[3] || `${RAW}/t1627-gaps`;
const LOG = process.env.T1627_LOG || `${RAW}/bots`;
const rd = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean); } catch (e) { return []; } };
const ticks = rd(`${RAW}/raw/s${seed}.long.jsonl`).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter((o) => o && o.k === 'L' && o.d > 0).map((o) => ({ a: o.w, b: o.w + o.ms, ms: o.ms, d: o.d, tick: o.tick === 1, o: o.o }));
const gaps = [], reqs = []; let lost = 0;
for (const f of fs.existsSync(LOG) ? fs.readdirSync(LOG).filter((x) => /^bots-.*\.log$/.test(x)) : []) {
  const lines = rd(`${LOG}/${f}`); let lo = 0; for (const l of lines) { const p = l.split(' '); if (p[0] === 'open') lo = Math.max(lo, +p[2]); }
  for (const l of lines) { const p = l.split(' '); if (p[0] === 'req' && p[3] === 'lost') lost++; else if (p[0] === 'req' && +p[2] > lo + 30000) reqs.push({ bot: +p[1], b: +p[2], g: +p[3], a: +p[2] - +p[3] }); }
  for (const l of lines) { const p = l.split(' '); if (p[0] === 'gap' && +p[2] > lo + 30000) gaps.push({ bot: +p[1], b: +p[2], g: +p[3], a: +p[2] - +p[3], f }); }
}
const hit = (g, minMs, tickOnly = true) => ticks.filter((t) => (!tickOnly || t.tick) && t.ms > minMs && t.a < g.b && t.b > g.a);
const mx = (xs) => xs.reduce((m, x) => Math.max(m, x.g), 0);
const gBig = gaps.filter((g) => g.g > 100), over100 = gaps.filter((g) => hit(g, 100).length), none33 = gaps.filter((g) => !hit(g, 33, false).length);   // 33 ms 넘는 일(게임 틱 아니어도 · 저장 · ws 처리 · GC 따위) 어디에도 안 걸린 틈
// 틱마다: 그 틱에 걸친 틈 가운데 가장 긴 것 → 긴 틱 목록(틱 ms 큰 차례)
const perTick = ticks.filter((t) => t.tick && t.ms > 100).map((t) => { const gs = gaps.filter((g) => t.a < g.b && t.b > g.a); return { d: t.d, ms: Math.round(t.ms), maxGap: mx(gs), bots: new Set(gs.map((g) => g.bot)).size }; }).sort((x, y) => y.ms - x.ms);
const reqOver = reqs.filter((g) => hit(g, 100).length);
const res = { reqSlow: reqs.length, reqSlowMax: mx(reqs), reqSlowOnOver100Tick: reqOver.length, reqLost: lost, gaps: gaps.length, gaps100: gBig.length, maxAll: mx(gaps), maxOnOver100Tick: mx(over100), nOnOver100Tick: over100.length, maxOnNoLongTick: mx(none33), nNoLongTick: none33.length, nNoLongTickGt200Events: new Set(none33.filter((g) => g.g > 200).map((g) => g.b)).size, bots: new Set(gaps.map((g) => g.bot)).size, ticksOver100: perTick.length, ticksOver100WithGap: perTick.filter((x) => x.maxGap > 0).length, perTick: perTick.slice(0, 20) };
fs.writeFileSync(out + '.json', JSON.stringify(res, null, 1));
const md = [`# T1627 봇 방송 틈 — 시드 ${seed}`, '', `- 봇이 받은 틈 > 40 ms: ${res.gaps} 개(봇 ${res.bots} 명이 겪음) · > 100 ms: ${res.gaps100}`, `- 가장 긴 틈: 전체 ${res.maxAll} ms · 100 ms 넘는 틱에 걸친 것 ${res.maxOnOver100Tick} ms(${res.nOnOver100Tick} 개) · 33 ms 넘는 일(틱 아닌 것도) 어디에도 안 걸린 것 ${res.maxOnNoLongTick} ms(${res.nNoLongTick} 개 · 그중 200 ms 넘는 틈이 난 서로 다른 순간 ${res.nNoLongTickGt200Events})`, `- 100 ms 넘는 틱 ${res.ticksOver100} 개 가운데 틈이 걸린 것 ${res.ticksOver100WithGap}`, `- 사람 요청(거래소 시세표 4초마다 · 봇 20) 답이 100 ms 넘게 걸린 것 ${res.reqSlow} 개 · 가장 긴 ${res.reqSlowMax} ms · 그중 100 ms 넘는 틱에 걸친 것 ${res.reqSlowOnOver100Tick} · 답 못 받음(15초) ${res.reqLost}`, '', '| 날 | 틱 ms | 그 틱에 걸친 가장 긴 틈 ms | 틈 겪은 봇 수 |', '|---|---|---|---|'];
for (const r of res.perTick) md.push(`| ${r.d} | ${r.ms} | ${r.maxGap} | ${r.bots} |`);
fs.writeFileSync(out + '.md', md.join('\n') + '\n');
console.log(`T1627 틈 — 틈 ${res.gaps} · 최대 ${res.maxAll} · 100ms↑ 틱에 걸친 최대 ${res.maxOnOver100Tick} · 긴 틱에 안 걸린 최대 ${res.maxOnNoLongTick}`);
