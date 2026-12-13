// T2191 표 — node t91.js [dir=/home/user/t2191]
//   팔: off 손잡이 다 끔 · on 평년값 켬 · woff `T1725_WOOD_NEED=1` · won 그것 + 평년값 켬 · pon 평년값 켬 + 당김만 끔(목표 · 값 종전) · wa won + `T2177_WOOD_AHEAD=1`
//   집: 날 200 까지 집에 든 나무 누계(k house) · 날 365 마을 주거 합(sbc diag365 housing) — 날 200 집 수 칸은 관찰기에 없어 이 둘로 갈음.
'use strict';
const fs = require('fs'), path = require('path');
const A = process.argv[2] || '/home/user/t2191';
const W0 = 275, W1 = 364;
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const ix = (X) => { const o = {}; X.cols.forEach((c, i) => (o[c] = i)); return o; };
const dk = (X) => Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const pc = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
function stat(arm, s) {
  const k = ld(`${A}/k-${arm}-${s}.json`), d = ld(`${A}/d-${arm}-${s}.json`), w = ld(`${A}/w-${arm}-${s}.json`), sbc = ld(`${A}/sbc-${arm}-${s}.json`), fd = ld(`${A}/fd-${arm}-${s}.json`);
  if (!sbc) return (arm === 'off' && FOUR[s]) ? { pop: FOUR[s], fd: 0, empty: 0, four: true } : null; const o = { pop: sbc.eight.pop, empty: sbc.empty, fd: fd ? fd.fdDeadTot : null };
  if (sbc.diag365) o.h365 = sbc.diag365.reduce((a, v) => a + (v.housing || 0), 0);
  if (d) { const I = ix(d), r = d.days[Math.max(...dk(d))]; let f = 0, nat = 0, dead = 0, war = 0; for (const v in r) { if (v[0] === '_') continue; f += r[v][I.fd]; nat += r[v][I.nat]; dead += r[v][I.dead]; war += r[v][I.war]; } o.dead = dead; o.popD = dead - f - nat; o.war = war; }
  if (k) { const I = ix(k); let low = 0, lj = 0, fa = 0, h200 = 0, resid = 0, prev = null; const want = {}, d1 = {}, dec1 = [];
    for (const dd of dk(k)) { const row = k.days[dd]; for (const v in row) { if (v[0] === '_') continue; const q = row[v], p = prev && prev[v];
      if (dd >= W0 && dd <= W1) { if (q[I.fuelCov] < 1) low++; want[v] = (want[v] || 0) + q[I.want]; }
      if (dd === W0 - 1) d1[v] = q[I.wood]; if (dd === 300) { lj += q[I.lj]; fa += q[I.farmer]; } if (dd <= 200) h200 += q[I.house];
      if (p) { const imp = Math.max(0, q[I.impCum] - p[I.impCum]); resid += (q[I.wood] - p[I.wood]) - (q[I.prod] * 0.97 - q[I.cons] - q[I.dec] + imp); } }
      prev = row; }
    for (const v in want) if (want[v] > 0 && d1[v] != null) dec1.push(d1[v] / want[v]); dec1.sort((a, b) => a - b);
    Object.assign(o, { low, lj, fa, h200, gone: -resid, d1: dec1.length ? dec1[Math.floor(dec1.length / 2)] : null, d1n: dec1.filter((x) => x < 0.1).length }); }
  if (w) { const I = ix(w); let g5 = 0, g10 = 0; for (const dd of dk(w)) { const row = w.days[dd]; for (const v in row) { if (v[0] === '_') continue; const q = row[v]; if (q[I.N] > 0) { const f = q[I.food] / q[I.N]; if (f < 5) g5++; if (f < 10) g10++; } } } o.g5 = g5; o.g10 = g10; }
  return o;
}
// 끔 대조가 없는 시드 = 넷 켬 정본 `계측/서버기준선_2026-12-12_four.json`(S2 가지 · 사람 · 굶어 0 · 빈 0 만 · 1020 · 7 은 이 판틀 끔 팔과 같음 확인)
const FOUR = { 1020: 7352, 7: 7179, 42: 7485 };
const NAME = { off: '끔', on: '평년값 켬', woff: '자급 나무 끔', won: '평년값 켬 + 자급 나무 끔', pon: '평년값 켬 + 당김만 끔(덧)', wa: '평년값 켬 + 자급 나무 끔 + 미리 쌓기(덧)' };
const arms = ['off', 'on', 'woff', 'won', 'pon', 'wa'];
console.log('| 시드 | 팔 | 사람 | 끔 대비 | 평년값 켬 대비 | 굶어 죽음 | 빈 | 모든 죽음 | 인구식 죽음 | 싸움 | 겨울 화덕 1 밑 마을-날 | 12월 첫날 곳간 ÷ 겨울 바람(가운데 · 10 % 밑) | 날 200 까지 집에 든 나무 | 날 365 주거 | 곳간 5날 밑 · 10날 밑 마을-날 | 나무꾼 · 농부(날 300) | 곳간 셈 밖 나무 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const R = {};
for (const s of ['1020', '7', '42']) { R[s] = {}; for (const a of arms) R[s][a] = stat(a, s);
  for (const a of arms) { const o = R[s][a]; if (!o) continue; const off = R[s].off, on = R[s].on;
    console.log(`| ${s} | ${NAME[a]} | ${f0(o.pop)} | ${off ? pc(o.pop / off.pop - 1) : '—'} | ${on && /on|wa/.test(a) && a !== 'on' ? pc(o.pop / on.pop - 1) : ''} | ${f0(o.fd)} | ${o.empty} | ${f0(o.dead)} | ${f0(o.popD)} | ${f0(o.war)} | ${f0(o.low)} | ${pc(o.d1)} · ${o.d1n ?? "—"} | ${f0(o.h200)} | ${f0(o.h365)} | ${f0(o.g5)} · ${f0(o.g10)} | ${f0(o.lj)} · ${f0(o.fa)} | ${f0(o.gone)} |`); } }
console.log('\n### 평년값으로 잃은 사람을 되찾은 몫');
for (const s in R) { const { off, on } = R[s]; if (!off || !on) continue; const lost = off.pop - on.pop; if (lost <= 0) console.log(`- ${s}: 평년값 켬이 사람을 잃지 않음(${f0(off.pop)} → ${f0(on.pop)}) — 되찾은 몫 대신 평년값 켬 대비만`);
  for (const a of ['won', 'pon', 'wa']) { const o = R[s][a]; if (o) if (lost > 0) console.log(`- ${s} ${NAME[a]}: 잃은 ${f0(lost)} 가운데 ${f0(o.pop - on.pop)} (${pc((o.pop - on.pop) / lost)}) · 화덕 1 밑 ${f0(on.low)} → ${f0(o.low)}(${pc(o.low / on.low)})`); else console.log(`- ${s} ${NAME[a]}: 평년값 켬 대비 ${pc(o.pop / on.pop - 1)} · 화덕 1 밑 ${f0(on.low)} → ${f0(o.low)}(${pc(o.low / on.low)})`); } }
