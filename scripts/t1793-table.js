#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1793 표 기계 · 제품 무변)
// node scripts/t1793-table.js <seg-*.json.t1793.json> [<seg-*.json.t1696.json>]
//   ① 세 마을 × 30날 평균(관찰기 칸 전부) ② 임업2 가 견줄 두 마을 평균과 가장 크게 다른 항 셋(상대 차 순) ③ 임업2 떠남 있던 날 ↔ 없던 날 ④ 받은 마을(장부 moveIn)
'use strict';
const fs = require('fs');
const [F, F96] = process.argv.slice(2);
const J = JSON.parse(fs.readFileSync(F, 'utf8'));
const f = (x, n = 2) => (x == null || !isFinite(x)) ? '없음' : Number(x).toLocaleString('en-US', { maximumFractionDigits: n, minimumFractionDigits: n });
const JOBS = ['farmer', 'hunter', 'fisher', 'forager', 'lumberjack'];
const COLS = [   // [이름, 날 줄 → 값, 소수 자리, 항인가(차 순위에 넣나)]
  ['사람 N', (r) => r.N, 0], ['집 인구 homeN', (r) => r.homeN, 0],
  ['행복 h', (r) => r.h, 3, 1], ['좋은 것 G(사치 포함)', (r) => r.G, 3, 1], ['· 사치 lux', (r) => r.lux, 3, 1], ['· 다양성 div', (r) => r.div, 3, 1], ['· 여가 leis', (r) => r.leis, 3, 1], ['· 품목 · 옷 등 나머지', (r) => r.goodsOther, 3, 1],
  ['겪은 일 E', (r) => r.E, 3, 1], ['천천히 S', (r) => r.S, 3, 1], ['붐빔 부담 B', (r) => r.B, 3, 1], ['영역 칸 T', (r) => r.T, 0], ['영역 칸 ÷ 사람', (r) => r.T / r.N, 1, 1],
  ['떠남 압력 homeN·k₂·(0.25−h)', (r) => r.emigPush, 2, 1], ['0.25 까지 내보낼 수 needOut', (r) => r.needOut, 1, 1], ['쌓인 몫 _emigAccum', (r) => r.emigAccum, 2],
  ['출생 K', (r) => r.dp.K, 1, 1], ['N ÷ K', (r) => r.N / r.dp.K, 3, 1], ['로지스틱 항', (r) => r.dp.logi, 2, 1], ['행복 항', (r) => r.dp.happy, 2, 1], ['건강 항', (r) => r.dp.health, 2, 1], ['위신 항', (r) => r.dp.prestige, 2, 1], ['늘림 dP(문 뒤)', (r) => r.dp.dP, 2, 1],
  ['ⓕ 문 막힌 날(_t1297Gate)', (r) => r.gate1297, 2], ['ⓕ 단계 몫 _t1306R', (r) => r.r1306, 3], ['ⓕ 앞날 칸(날)', (r) => r.needDays, 1], ['ⓕ 문턱 곳간', (r) => r.birthNeed, 0], ['곳간 식량등가', (r) => r.fe, 0], ['곳간 날치', (r) => r.foodDays, 1, 1],
  ['주거 housing(잘 자리)', (r) => r.housing, 1], ['잘 자리 ÷ 사람', (r) => r.housing / r.N, 3, 1], ['땅 land.size', (r) => r.landSize, 1], ['땔감 덮임 fuelCov', (r) => r.fuelCov, 3, 1], ['건강', (r) => r.health, 3, 1], ['위신', (r) => r.prestige, 3, 1],
  ...JOBS.map((j) => [`일터 ${j} 일꾼 ÷ 자리`, (r) => (r.jobs[j] || 0) / Math.max(1e-9, r.slots[j] || 0), 2, 1]),
];
const avg = (R, g) => { let s = 0, n = 0; for (const r of R) { let x; try { x = g(r); } catch (e) { x = null; } if (x != null && isFinite(x)) { s += x; n++; } } return n ? s / n : null; };
const out = [];
const names = J.names, M = {};
for (const n of names) { const R = J.rows[n] || []; const d0 = R[0], d1 = R[R.length - 1];
  M[n] = { R, days: `${d0.d} ~ ${d1.d}`, born: R.slice(1).reduce((a, r) => a + (r.born || 0), 0), bal: (d1.N - d0.N) + (d1.emigTot - d0.emigTot) + (d1.deadTot - d0.deadTot), emig: d1.emigTot - d0.emigTot, dead: d1.deadTot - d0.deadTot, fd: d1.fdTot - d0.fdTot }; }
out.push(`세 마을 × 날 ${M[names[0]].days} 평균(합은 첫 날 → 끝 날 차):`, '', `| 칸 | ${names.join(' | ')} |`, `|---|${names.map(() => '---').join('|')}|`);
out.push(`| 출생(합 · 사람 차 + 떠남 + 죽음 · 들어온 몸 0) | ${names.map((n) => M[n].bal).join(' | ')} |`, `| 출생 중 관찰기가 본 몸(그날 안 떠난 아이) | ${names.map((n) => M[n].born).join(' | ')} |`, `| 떠남(합) | ${names.map((n) => M[n].emig).join(' | ')} |`, `| 죽음(합) · 굶어 죽음 | ${names.map((n) => M[n].dead + ' · ' + M[n].fd).join(' | ')} |`);
for (const [nm, g, k] of COLS) out.push(`| ${nm} | ${names.map((n) => f(avg(M[n].R, g), k)).join(' | ')} |`);
// ② 차 순
const [X, ...C] = names; const diffs = [];
for (const [nm, g, k, term] of COLS) { if (!term) continue; const a = avg(M[X].R, g), b = avg([].concat(...C.map((n) => M[n].R)), g); if (a == null || b == null) continue; const rel = Math.abs(a - b) / Math.max(1e-9, (Math.abs(a) + Math.abs(b)) / 2); diffs.push([nm, a, b, rel, k]); }
diffs.sort((p, q) => q[3] - p[3]);
out.push('', `${X} ↔ 견줄 두 마을(${C.join(' · ')}) 평균 — 상대 차(|a − b| ÷ 두 값 평균)가 큰 차례 열:`, '', '| 항 | ' + X + ' | 견줄 마을 | 상대 차 |', '|---|---|---|---|');
for (const [nm, a, b, rel, k] of diffs.slice(0, 10)) out.push(`| ${nm} | ${f(a, k)} | ${f(b, k)} | ${f(rel * 100, 0)} % |`);
// ③ 떠남 날
const R = M[X].R, on = [], off = []; for (let i = 1; i < R.length; i++) ((R[i].emigTot - R[i - 1].emigTot) > 0 ? on : off).push(R[i]);
out.push('', `${X} 떠남이 있던 날(${on.length}) ↔ 없던 날(${off.length}):`, '', '| 칸 | 있던 날 | 없던 날 |', '|---|---|---|');
for (const [nm, g, k] of COLS.filter((c) => c[3])) out.push(`| ${nm} | ${f(avg(on, g), k)} | ${f(avg(off, g), k)} |`);
// ④ 받은 마을
if (F96) { const L = JSON.parse(fs.readFileSync(F96, 'utf8')).ledger || {}; const rec = [];
  for (const [nm, V] of Object.entries(L)) { let mi = 0, fds = 0, nd = 0; (V.blk || []).forEach((B, b) => { if (!B) return; mi += B.moveIn || 0; }); for (let b = 0; b < (V.blk || []).length; b++) { const B = V.blk[b]; if (B && B.moveIn) { fds += B.foodDaySum; nd += B.pd ? (B.pd / Math.max(1, V.pop.filter((x) => x != null).slice(-1)[0] || 1)) : 0; } } if (mi > 0) rec.push([nm, mi, V.pop.filter((x) => x != null).slice(-1)[0]]); }
  rec.sort((a, b) => b[1] - a[1]);
  out.push('', '들어온 몸(장부 moveIn · 이 마디 · 모든 떠남의 받은 쪽 — 누가 보냈는지는 이 기록에 없음):', '', '| 마을 | 들어온 몸 | 사람(끝) |', '|---|---|---|', ...rec.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} |`)); }
console.log(out.join('\n'));
