'use strict';
// T2170 표 — node tables.js <job obs 끔> <job obs 켬> [<job obs 저울 켬>]
const L = (f) => JSON.parse(require('fs').readFileSync(f, 'utf8'));
const [, , fOff, fOn, fEc] = process.argv; const A = { off: L(fOff), on: L(fOn) }; if (fEc) A.econ = L(fEc);
const C = A.off.cols, ix = (k) => C.indexOf(k);
const TEN = ['어촌11', '어촌8', '광산6', '농촌22', '농촌4', '어촌13', '광산4', '농촌19', '어촌6', '농촌7'];
const EIGHT = ['어촌11', '광산6', '농촌22', '어촌13', '광산4', '농촌19', '어촌6', '농촌7'];
const p = console.log, r1 = (x) => (Math.round(x * 10) / 10).toString();
const CAT = (k) => /:7522$/.test(k) ? 'fuel' : /:756\d$/.test(k) ? 'house' : /:757\d$/.test(k) ? 'repair' : 'other';
function blk(X, v, a, b) {
  const o = { n: 0, lj: 0, in: 0, fuel: 0, house: 0, repair: 0, other: 0, wood: null, land: null, pw: 0, low: 0 };
  for (let d = a; d <= b; d++) { const r = (X.days[d] || {})[v]; if (!r) continue; o.n++; o.lj += r[ix('lumberjack')]; o.in += r[ix('woodIn')]; o.pw += r[ix('pWood')]; if (r[ix('fuelCov')] < 1) o.low++; o.wood = r[ix('wood')]; o.land = r[ix('landWood')];
    const c = ((X.cons || {})[v] || {})[d] || {}; for (const k in c) o[CAT(k)] += c[k]; }
  return o;
}
p('### 표 ㉮ 나무 장부 — 열 마을 · 날 240 ~ 399 · 20날 마디 (끔 ↔ 켬 · 하루 평균 · 곳간은 마디 끝)');
p('| 마을 | 날 | 나무꾼 | 든 나무 | 한 사람-날 | 땔감 씀 | 집 씀 | 집 고침 | 그 밖 씀 | 곳간 끝 | 나무 값 | 화덕 1 밑 날 | land.wood |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const v of TEN) for (let a = 240; a < 400; a += 20) { const b = Math.min(399, a + 19); const x = blk(A.off, v, a, b), y = blk(A.on, v, a, b); const m = (o, k) => r1(o[k] / (o.n || 1));
  p(`| ${a === 240 ? v : ''} | ${a} ~ ${b} | ${m(x, 'lj')} ↔ ${m(y, 'lj')} | ${m(x, 'in')} ↔ ${m(y, 'in')} | ${x.lj ? (x.in / x.lj).toFixed(2) : '-'} ↔ ${y.lj ? (y.in / y.lj).toFixed(2) : '-'} | ${m(x, 'fuel')} ↔ ${m(y, 'fuel')} | ${m(x, 'house')} ↔ ${m(y, 'house')} | ${m(x, 'repair')} ↔ ${m(y, 'repair')} | ${m(x, 'other')} ↔ ${m(y, 'other')} | ${r1(x.wood)} ↔ ${r1(y.wood)} | ${m(x, 'pw')} ↔ ${m(y, 'pw')} | ${x.low} ↔ ${y.low} | ${x.land} |`); }
// 쓴 나무 부른 줄(그 밖) 목록
{ const K = {}; for (const arm of ['off', 'on']) for (const v of TEN) for (const d in (A[arm].cons[v] || {})) for (const k in A[arm].cons[v][d]) K[k] = 1; p(`\n- 나무 쓴 부른 줄: ${Object.keys(K).join(' · ')}`); }
// ㉯ 직업 장부
function ledger(X, v, a, b) {
  const o = { start: null, end: null, inSw: 0, outSw: 0, lost: 0, gates: {}, dest: {}, from: {}, rows: [] };
  let prev = null;
  for (let d = a - 1; d <= b; d++) { const r = (X.days[d] || {})[v]; if (!r) continue; const lj = r[ix('lumberjack')]; if (prev == null) { prev = lj; o.start = lj; continue; }
    const sw = X.sw.filter((s) => s[1] === v && s[0] === d);   // 날 열쇠: sw 의 day = 관찰기 d 줄과 같은 날(맞춤 셋 가운데 어긋남 가장 적음)
    let i = 0, out = 0; for (const s of sw) { if (s[3] === 'lumberjack') { i++; o.from[s[2]] = (o.from[s[2]] || 0) + 1; } if (s[2] === 'lumberjack') { out++; const g = s[4].split('<')[1] || '?'; o.gates[g] = (o.gates[g] || 0) + 1; o.dest[s[3]] = (o.dest[s[3]] || 0) + 1; o.rows.push(s); } }
    o.inSw += i; o.outSw += out; o.lost += prev + i - out - lj; prev = lj; }
  o.end = prev; return o;
}
p('\n### 표 ㉯ 직업 장부 — 나무꾼이 준 여덟 마을 · 날 240 ~ 399 (끔 ↔ 켬)');
p('| 마을 | 나무꾼 처음 → 끝 | 들어옴(전환) | 나감(전환) | 그 밖 순 빠짐(죽음 · 떠남 − 새로 남) | 나간 문 | 간 일 | 들어온 일 |');
p('|---|---|---|---|---|---|---|---|');
const T = { off: { in: 0, out: 0, lost: 0, g: {} }, on: { in: 0, out: 0, lost: 0, g: {} } }; const outRows = { off: [], on: [] };
for (const v of EIGHT) { const x = ledger(A.off, v, 240, 399), y = ledger(A.on, v, 240, 399); const j = (o) => Object.entries(o).map(([k, n]) => k + ' ' + n).join(', ') || '-';
  for (const [arm, o] of [['off', x], ['on', y]]) { T[arm].in += o.inSw; T[arm].out += o.outSw; T[arm].lost += o.lost; for (const k in o.gates) T[arm].g[k] = (T[arm].g[k] || 0) + o.gates[k]; outRows[arm].push(...o.rows); }
  p(`| ${v} | ${x.start} → ${x.end} ↔ ${y.start} → ${y.end} | ${x.inSw} ↔ ${y.inSw} | ${x.outSw} ↔ ${y.outSw} | ${x.lost} ↔ ${y.lost} | ${j(x.gates)} ↔ ${j(y.gates)} | ${j(x.dest)} ↔ ${j(y.dest)} | ${j(x.from)} ↔ ${j(y.from)} |`); }
p(`| **합** | | ${T.off.in} ↔ ${T.on.in} | ${T.off.out} ↔ ${T.on.out} | ${T.off.lost} ↔ ${T.on.lost} | ${JSON.stringify(T.off.g)} ↔ ${JSON.stringify(T.on.g)} | | |`);
// 나간 사람마다 저울
p('\n#### 켬 판 나무꾼이 나간 날마다 — autoSwitchJob: need · 옮긴 사람의 지금 일 값(bestCost) · need 값(표 OUT1 × w) · w(wood) · 나무 값(_priceCache) · 곳간 나무');
p('| 날 | 마을 | 간 일 | 문 | bestCost(나무꾼) | need 값 | w(wood) | 나무 값 | 곳간 나무 |');
p('|---|---|---|---|---|---|---|---|---|');
for (const s of outRows.on.sort((a, b) => a[0] - b[0])) { const au = (s.find((x) => x && x.au) || {}).au, fx = (s.find((x) => x && x.fx) || {}).fx;
  p(`| ${s[0]} | ${s[1]} | ${s[3]} | ${s[4].split('<')[1]} | ${au ? au[1] : (fx ? 'flex ' + fx[4] : '-')} | ${au ? au[2] : (fx ? fx[5] : '-')} | ${au ? au[3] : '-'} | ${s[5]} | ${s[6]} |`); }
// 들어오려던 전환(나무꾼이 need 였던 날) — 켬 판 hold 는 못 봄 · 전환 들어옴만
const inRows = (X) => X.sw.filter((s) => EIGHT.includes(s[1]) && s[3] === 'lumberjack' && s[0] >= 240);
p(`\n- 날 240 ~ 399 여덟 마을 나무꾼으로 들어온 전환 끔 ${inRows(A.off).length} ↔ 켬 ${inRows(A.on).length}`);
if (A.econ) { const z = { in: 0, out: 0 }; for (const v of EIGHT) { const o = ledger(A.econ, v, 240, 399); z.in += o.inSw; z.out += o.outSw; } p(`- 저울 켬 팔 같은 여덟 마을: 들어옴 ${z.in} · 나감 ${z.out}`); }
p(`\n- 관찰기 끼운 자리: ${JSON.stringify(A.off.inj)} · 나무꾼 전환 줄 끔 ${A.off.sw.length} ↔ 켬 ${A.on.sw.length}`);
