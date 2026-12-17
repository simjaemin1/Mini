// (@regress 없음 — 표 낳는 자 · T1625 할 일 7 · 8 · 판정 0) 사용: node scripts/t1625-pan-table.js <판 폴더 /tmp/t1625pan> <출력 폴더>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1625pan', O = process.argv[3] || '.';
const J = (f) => { try { return JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); } catch (e) { return null; } };
const f1 = (x) => (Math.round(x * 10) / 10).toString(), f2 = (x) => (Math.round(x * 100) / 100).toString();
const sum = (a) => a.reduce((s, x) => s + x, 0), mean = (a) => (a.length ? sum(a) / a.length : 0);
const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : 0; };
const runs = { 'lab-끔': J('lab-off-base.json'), 'lab-켬': J('lab-on-base.json'), 'srv-끔': J('srv-off.json'), 'srv-켬': J('srv-on.json') };
const out = [];
const P = (s) => out.push(s);
function prodSum(r, key) { return sum(r.days.map((x) => x.prod[key] || 0)); }
function summ(r) {
  const D2 = r.days, L = D2[D2.length - 1], late = D2.filter((x) => x.d >= 101);
  const cpu = D2.filter((x) => x.d >= 2).map((x) => x.cpu);
  return {
    day: L.d, pop: L.pop, empty: L.empty, emptyMax: Math.max(...D2.map((x) => x.empty)), miner: L.miner, minerMean: mean(late.map((x) => x.miner)), smith: L.smith, smithMean: mean(late.map((x) => x.smith)),
    tinProd: prodSum(r, 'ore_tin'), cuProd: prodSum(r, 'ore_copper'), bronzeMade: L.bm, bronzeTool: L.bt, tinStock: L.st.tin, cuStock: L.st.copper,
    holdEnd: L.hold, holdAnyEnd: L.holdAny, reroute: L.reroute, bail: L.bail, sent: L.sent, cargo: L.cargo, tradeLog: L.tl, learnN: sum(D2.map((x) => x.learn)),
    cpuMean: mean(cpu), cpuP50: q(cpu, 0.5), cpuP95: q(cpu, 0.95), cpuMax: Math.max(...cpu), tickMean: mean(D2.filter((x) => x.d >= 2).map((x) => x.tick)), heapEnd: L.heap, rssEnd: L.rss, rssMax: Math.max(...D2.map((x) => x.rss)), heapMax: Math.max(...D2.map((x) => x.heap)),
  };
}
const S = {}; for (const k in runs) if (runs[k]) S[k] = summ(runs[k]);
P('# T1625 할 일 7 — 짧은 판 (시드 1020 × 200날 · 랩 t17 · 서버 t577 가상 시계) 끔 ↔ 켬\n');
P('관찰기 `scripts/t1625-pan-observe.cjs` (세계에 아무것도 안 씀) · 표 자 `scripts/t1625-pan-table.js` · 판틀 `계측/T1625_2026-12-05/판틀/` · 날마다 한 줄 = `world.day` 가 바뀐 뒤 상태(랩 = `tickWorldV2` 끝 · 서버 = 장부 `scanDay`).\n');
function row(label, key, fmt) { const c = ['lab-끔', 'lab-켬', 'srv-끔', 'srv-켬'].map((k) => (S[k] ? (fmt || f1)(S[k][key]) : '—')); P(`| ${label} | ${c.join(' | ')} |`); }
P('## (a) 끝 값 · 합\n');
P('| 칸 | 랩 끔 | 랩 켬 | 서버 끔 | 서버 켬 |\n|---|---|---|---|---|');
row('끝 날', 'day', String); row('끝 인구', 'pop', String); row('빈 마을(끝)', 'empty', String); row('빈 마을(최대)', 'emptyMax', String);
row('광부(끝)', 'miner', String); row('광부(101~200날 평균)', 'minerMean'); row('대장장이(끝)', 'smith', String); row('대장장이(101~200날 평균)', 'smithMean');
row('주석 광석 생산 합(날 생산 버퍼 `ore_tin`)', 'tinProd', f2); row('구리 광석 생산 합(`ore_copper`)', 'cuProd', f2); row('청동 병기 만든 합(`_bronzeWeaponMade`)', 'bronzeMade', f2); row('청동 도구 곳간(끝)', 'bronzeTool', f2);
row('주석 곳간 합(끝)', 'tinStock', f2); row('구리 곳간 합(끝)', 'cuStock', f2);
row('위신재 든 마을(끝 · 합 ≥ 1)', 'holdEnd', String); row('위신재 조금이라도 든 마을(끝)', 'holdAnyEnd', String);
row('캐러밴 재경로(목적지 바꿈) 합', 'reroute', String); row('도착 손절(빈손 귀환) 합', 'bail', String); row('캐러밴 보냄(누계)', 'sent', String); row('교역량(보낸 짐 수량 누계 `cargoSent`)', 'cargo', String); row('교역 장부 줄(`tradeLog` 길이 · 5000 에서 잘림)', 'tradeLog', String);
row('캐러밴 닿은 틱 앎(장부 칸이 새 소식으로 바뀐 횟수)', 'learnN', String);
P('\n인구 켬/끔: ' + ['lab', 'srv'].map((m) => (S[m + '-끔'] && S[m + '-켬'] ? `${m} ${S[m + '-켬'].pop}/${S[m + '-끔'].pop} = ${f2(S[m + '-켬'].pop / S[m + '-끔'].pop)}` : `${m} —`)).join(' · ') + '\n');
P('## (b) 하루 마감 ms · 메모리\n');
P('CPU ms = 날 사이 `process.cpuUsage()` 차(user+system · 진짜 cpu 시계 · 가상 시계 아님 · 그 존 아이 프로세스 전체가 그 하루에 쓴 것 · 날 1 은 시동 제외). 랩 `tick` = `tickWorldV2` 호출 한 번의 hrtime(랩만).\n');
P('| 칸 | 랩 끔 | 랩 켬 | 서버 끔 | 서버 켬 |\n|---|---|---|---|---|');
row('CPU ms 평균', 'cpuMean'); row('CPU ms 중앙', 'cpuP50', f1); row('CPU ms p95', 'cpuP95', f1); row('CPU ms 최대', 'cpuMax', f1); row('`tickWorldV2` ms 평균(랩)', 'tickMean');
row('힙 MB(끝)', 'heapEnd', String); row('힙 MB(최대)', 'heapMax', String); row('rss MB(끝)', 'rssEnd', String); row('rss MB(최대)', 'rssMax', String);
for (const m of ['lab', 'srv']) if (S[m + '-끔'] && S[m + '-켬']) { const a = S[m + '-끔'], b = S[m + '-켬']; P(`\n${m}: 마감 CPU 평균 +${f2(b.cpuMean - a.cpuMean)} ms (${f2(b.cpuMean / a.cpuMean)}배) · 힙 끝 ${b.heapEnd - a.heapEnd >= 0 ? '+' : ''}${b.heapEnd - a.heapEnd} MB · 힙 최대 ${b.heapMax - a.heapMax >= 0 ? '+' : ''}${b.heapMax - a.heapMax} MB · rss 최대 ${b.rssMax - a.rssMax >= 0 ? '+' : ''}${b.rssMax - a.rssMax} MB (힙은 gc 시점에 흔들린다 — 같은 날 둘 사이 ±수십 MB 는 잡음)`); }
P('\n## (c) 위신재 든 마을 수 날 곡선 (합 ≥ 1 / 조금이라도 > 0)\n');
const marks = []; for (let d = 20; d <= 200; d += 20) marks.push(d);
P('| 날 | ' + Object.keys(runs).join(' | ') + ' |\n|---|' + Object.keys(runs).map(() => '---').join('|') + '|');
for (const d of marks) P(`| ${d} | ` + Object.keys(runs).map((k) => { const r = runs[k]; if (!r) return '—'; const x = r.days.find((y) => y.d === d); return x ? `${x.hold} / ${x.holdAny}` : '—'; }).join(' | ') + ' |');
P('\n## (d) 날 곡선(20날 간격) — 인구 · 광부 · 대장장이 · 재경로 누계\n');
P('| 날 | ' + Object.keys(runs).join(' | ') + ' |\n|---|' + Object.keys(runs).map(() => '---').join('|') + '|');
for (const d of marks) P(`| ${d} | ` + Object.keys(runs).map((k) => { const r = runs[k]; if (!r) return '—'; const x = r.days.find((y) => y.d === d); return x ? `${x.pop} · ${x.miner} · ${x.smith} · ${x.reroute}` : '—'; }).join(' | ') + ' |');
// 소문 지연 · 막힌 쌍
const ref = runs['lab-켬'] || runs['lab-끔'] || runs['srv-켬'];
if (ref) {
  const sp = ref.meta.speed, ds = []; let blocked = 0, np = 0;
  ref.dist.forEach((r, i) => r.forEach((x, j) => { if (j <= i) return; np++; if (x < 0) blocked++; else ds.push(x); }));
  P(`\n## (e) 소문 지연 (거리 ÷ ${sp} econ/일 — \`rumorDaySpeed()\`)\n\n- 닿는 쌍 ${ds.length} / 전체 ${np} · **막힌 쌍(거리 Infinity) ${blocked}**\n- 가장 가까운 쌍 ${Math.min(...ds)} → **${f2(Math.min(...ds) / sp)}날** · 가장 먼 쌍 ${Math.max(...ds)} → **${f2(Math.max(...ds) / sp)}날** · 중앙 ${f2(q(ds, 0.5) / sp)}날 · 정수 날로 올림 ${Math.ceil(Math.min(...ds) / sp)} ~ ${Math.ceil(Math.max(...ds) / sp)}날`);
}
P('\n## (f) 읽는 법 · 한계\n\n- 판마다 시드 1020 한 판씩 — **짝 판이 아니라 한 줄 비교**다(켬이 세계를 갈라 놓으면 그 뒤는 운과 섞인다 · 위 광부 · 대장장이 · 인구 차이를 "켬의 효과"로 못 읽는다. 지금 판의 일은 켬이 돌아가는가 · 얼마나 드는가 · 터지는 데가 없는가).\n- 서버 CPU ms = **존 아이 프로세스 전체**가 그 게임 하루 사이 쓴 CPU(하루 마감 조각만 따로 못 뗐다 — 마감 조각은 `scanDay` 앞뒤가 아니라 프레임에 흩어져 있다). 서버 끔 · 켬 두 판은 같은 때 같은 기계(4코어)에서 나란히 돌았다 → 평균 ±수백 ms 는 기계 잡음. 랩 ms 는 `tickWorldV2` 호출 hrtime(랩 두 판은 차례로 돌았다).\n- 서버 판 주석 · 구리 \"광석 생산\" 칸 0 = 서버 생활층은 `dailyProductionBuf` 칸 이름이 달라 이 관찰기가 못 잡는다(랩만 의미) — 서버의 청동 · 주석 · 구리는 곳간 합 · 청동 병기 만든 합으로 본다.\n- 힙 MB 는 gc 시점에 따라 ±수백 MB 흔들린다(서버 끝 힙 켬이 오히려 작다) — 메모리 증가는 rss 최대가 낫다.\n- 캐러밴 닿은 틱 앎 = `world._t1625.car` 칸이 새 스냅으로 바뀐 (A,B)-날 수(하루에 같은 칸을 여러 번 갈면 한 번) — 하한이다.\n');
fs.writeFileSync(path.join(O, '표-판.md'), out.join('\n') + '\n');
fs.writeFileSync(path.join(O, '요약-판.json'), JSON.stringify(S, null, 1));
console.log(out.slice(-3).join('\n'));
