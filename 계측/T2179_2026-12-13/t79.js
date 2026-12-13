// T2179 표 — node t79.js [t2179=/home/user/t2179] [t2171=/home/user/t2171] [t2177=/home/user/t2177]
//   팔: 끔(평년값 끔 · 미리 읽기 끔) · 평년값 켬 · 미리 읽기 켬(평년값 끔) · 평년값 켬 + 미리 읽기 켬 × 1020 · 7 · 42
//   끔 · 평년값 켬 팔 기록: 1020 = T2177 판(k · d · sbc · fd) + T2171 w(평년값 켬) · 7 · 42 끔 = T2171 다시 돌린 판(d · w · sbc · fd) · 7 · 42 평년값 켬 = T2157 수(관찰기 없음 · 옛)
'use strict';
const fs = require('fs'), path = require('path');
const A = process.argv[2] || '/home/user/t2179', B = process.argv[3] || '/home/user/t2171', C = process.argv[4] || '/home/user/t2177';
const MO = require('../T2177_2026-12-13/daymonth.json'); const W0 = 275, W1 = 364;
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const big = (dir, head) => { try { const fs0 = fs.readdirSync(dir).filter((f) => f.startsWith(head + '.') || f === head + '.json'); if (!fs0.length) return null; fs0.sort((x, y) => fs.statSync(path.join(dir, y)).size - fs.statSync(path.join(dir, x)).size); return ld(path.join(dir, fs0[0])); } catch (e) { return null; } };
const OLD = { on7: { pop: 7025, war: 320 }, on42: { pop: 6878, war: 336 } };
function src(arm, s) {
  if (arm === 'aoff' || arm === 'aon') return { k: big(A, `k-${arm}-${s}`), d: big(A, `d-${arm}-${s}`), w: big(A, `w-${arm}-${s}`), sbc: ld(`${A}/sbc-${arm}-${s}.json`), fd: ld(`${A}/fd-${arm}-${s}.json`) };
  if (s === '1020') return { k: ld(`${C}/k-${arm}.json`), d: ld(`${C}/d-${arm}.json`), w: arm === 'on' ? big(B, 'w-on-1020') : null, sbc: ld(`${C}/sbc-${arm}.json`), fd: ld(`${C}/fd-${arm}.json`) };
  if (arm === 'off') return { k: null, j: big(B, `j-off-${s}`), d: big(B, `d-off-${s}`), w: big(B, `w-off-${s}`), sbc: ld(`${B}/sbc-off-${s}.json`), fd: ld(`${B}/fd-off-${s}.json`) };
  return { old: OLD['on' + s] };
}
const ix = (X) => { const o = {}; X.cols.forEach((c, i) => (o[c] = i)); return o; };
const dkeys = (X) => Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
function stat(S) {
  const o = {}; if (S.old) return Object.assign({}, S.old);
  if (S.sbc) { o.pop = S.sbc.eight.pop; o.empty = S.sbc.empty; }
  if (S.fd) o.fd = S.fd.fdDeadTot;
  if (S.d) { const I = ix(S.d), r = S.d.days[Math.max(...dkeys(S.d))]; let fd = 0, nat = 0, dead = 0, war = 0; for (const v in r) { if (v[0] === '_') continue; fd += r[v][I.fd]; nat += r[v][I.nat]; dead += r[v][I.dead]; war += r[v][I.war]; } o.popD = dead - fd - nat; o.war = war; }
  if (S.k) { const I = ix(S.k); let low = 0, lj = 0, fa = 0, prod = 0, dec = 0; const dec1 = [];
    const want = {}, d1 = {};
    for (const d of dkeys(S.k)) { const row = S.k.days[d]; for (const v in row) { if (v[0] === '_') continue; const q = row[v];
      if (d >= W0 && d <= W1) { if (q[I.fuelCov] < 1) low++; want[v] = (want[v] || 0) + q[I.want]; }
      if (d === W0 - 1) d1[v] = q[I.wood]; if (d === 300) { lj += q[I.lj]; fa += q[I.farmer]; } prod += q[I.prod]; dec += q[I.dec]; } }
    for (const v in want) if (want[v] > 0 && d1[v] != null) dec1.push(d1[v] / want[v]);
    dec1.sort((a, b) => a - b); o.low = low; o.lj = lj; o.fa = fa; o.decPct = prod > 0 ? dec / prod : null;
    o.d1 = dec1.length ? (dec1.length % 2 ? dec1[(dec1.length - 1) / 2] : (dec1[dec1.length / 2 - 1] + dec1[dec1.length / 2]) / 2) : null; o.d1n = dec1.filter((x) => x < 0.1).length; o.d1N = dec1.length; }
  if (S.j && o.lj == null) { const I = ix(S.j), r = S.j.days[300] || {}; let lj = 0, fa = 0; for (const v in r) { lj += r[v][I.lumberjack]; fa += r[v][I.farmer]; } o.lj = lj; o.fa = fa; }
  if (S.w) { const I = ix(S.w); let g5 = 0, g10 = 0, low = 0, fa = null;
    for (const d of dkeys(S.w)) { const row = S.w.days[d]; const mo = row._mo, win = mo === 12 || mo === 1 || mo === 2;
      for (const v in row) { if (v[0] === '_') continue; const q = row[v]; const N = q[I.N]; if (N > 0) { const f = q[I.food] / N; if (f < 5) g5++; if (f < 10) g10++; } if (win && q[I.hearthF] != null && q[I.hearthF] < 1) low++; } }
    o.g5 = g5; o.g10 = g10; if (o.low == null) o.low = low; }
  return o;
}
const seeds = ['1020', '7', '42'], arms = ['off', 'on', 'aoff', 'aon'];
const NAME = { off: '끔', on: '평년값 켬', aoff: '미리 읽기 켬', aon: '평년값 켬 + 미리 읽기 켬' };
const R = {}; for (const s of seeds) for (const a of arms) { R[a + s] = src(a, s); R[a + s].S = stat(R[a + s]); }
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const pc = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
console.log('### 표 시드 × 네 팔 (넷 켬 · 400날 · 판 JSON 날 400 · 관찰기 날 399)');
console.log('| 시드 | 팔 | 사람 | 끔 대비 | 평년값 켬 대비 | 굶어 | 빈 | 인구식 죽음 | 싸움 죽음 | 겨울 화덕 1 밑 마을-날 | 12월 첫날 곳간 ÷ 겨울 바람(가운데 · 10 % 밑) | 나무꾼(날 300) | 농부(날 300) | 곳간 5날 밑 | 10날 밑 | 나무 썩음 ÷ 벤 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of seeds) { const b = R['off' + s].S.pop, bo = R['on' + s].S.pop;
  for (const a of arms) { const S = R[a + s].S;
    console.log(`| ${a === 'off' ? s : ''} | ${NAME[a]} | ${f0(S.pop)} | ${S.pop && b ? ((S.pop / b - 1) * 100).toFixed(1) + ' %' : '—'} | ${(a === 'aon' && S.pop && bo) ? ((S.pop / bo - 1) * 100).toFixed(1) + ' %' : ''} | ${S.fd != null ? S.fd : '—'} | ${S.empty != null ? S.empty : '—'} | ${f0(S.popD)} | ${f0(S.war)} | ${f0(S.low)} | ${S.d1 != null ? pc(S.d1) + ' · ' + S.d1n + '/' + S.d1N : '—'} | ${f0(S.lj)} | ${f0(S.fa)} | ${f0(S.g5)} | ${f0(S.g10)} | ${pc(S.decPct)} |`); } }
console.log('\n### 평년값으로 잃은 사람을 되찾은 몫(평년값 켬 + 미리 읽기 켬)');
for (const s of seeds) { const b = R['off' + s].S.pop, o = R['on' + s].S.pop, x = R['aon' + s].S.pop; if (b && o && x) console.log(`- ${s}: 잃은 ${f0(b - o)} 가운데 ${f0(x - o)} (${Math.round((x - o) / (b - o) * 100)} %)`); }
// 사람이 가장 준 다섯(미리 읽기 켬 ↔ 같은 평년값의 끔 팔 · 마을 줄 = death-hook N)
function vill(S) { if (!S.d) return null; const I = ix(S.d), r = S.d.days[Math.max(...dkeys(S.d))], o = {}; for (const v in r) if (v[0] !== '_') o[v] = { N: r[v][I.N], popD: r[v][I.dead] - r[v][I.fd] - r[v][I.nat] }; return o; }
function vk(S, v) { if (!S.k) { if (!S.j) return null; const I = ix(S.j); let lj = 0, fa = 0, n = 0; for (const d of dkeys(S.j)) { const q = S.j.days[d][v]; if (q && d >= 200) { lj += q[I.lumberjack]; fa += q[I.farmer]; n++; } } return { low: '—', lj: n ? lj / n : 0, fa: n ? fa / n : 0 }; } const I = ix(S.k); let low = 0, lj = 0, fa = 0, n = 0; const ds = dkeys(S.k); for (const d of ds) { const q = S.k.days[d][v]; if (!q) continue; if (d >= W0 && d <= W1 && q[I.fuelCov] < 1) low++; if (d >= 200) { lj += q[I.lj]; fa += q[I.farmer]; n++; } } return { low, lj: n ? lj / n : 0, fa: n ? fa / n : 0 }; }
function vf(S, v) { if (!S.w) return null; const I = ix(S.w); let m = Infinity; for (const d of dkeys(S.w)) { const q = S.w.days[d][v]; if (q && q[I.N] > 0) m = Math.min(m, q[I.food] / q[I.N]); } return m; }
console.log('\n### 미리 읽기 켬에서 사람이 가장 준 다섯 마을(같은 평년값의 손잡이 끔 팔과 견줌)');
for (const s of seeds) for (const [a0, a1] of [['off', 'aoff'], ['on', 'aon']]) {
  const X = R[a0 + s], Y = R[a1 + s]; const vx = vill(X), vy = vill(Y);
  if (!vx || !vy) { console.log(`\n- ${s} ${NAME[a0]} → ${NAME[a1]}: 마을 줄 없음(${!vx ? '끔 팔 관찰기 없음' : '판 아직'})`); continue; }
  const L = Object.keys(vx).filter((v) => vy[v]).map((v) => [v, vy[v].N - vx[v].N]).sort((p, q) => p[1] - q[1]).slice(0, 5);
  console.log(`\n#### ${s} — ${NAME[a0]} → ${NAME[a1]}`);
  console.log('| 마을 | 사람 | 인구식 죽음 | 나무꾼(날 200 ~ 399 평균) | 농부 | 겨울 화덕 1 밑 날 | 가장 낮은 먹을 날치 |');
  console.log('|---|---|---|---|---|---|---|');
  for (const [v] of L) { const kx = vk(X.S ? X : X, v), ky = vk(Y, v);
    console.log(`| ${v} | ${vx[v].N} → ${vy[v].N} | ${vx[v].popD} → ${vy[v].popD} | ${kx ? kx.lj.toFixed(1) : '—'} → ${ky ? ky.lj.toFixed(1) : '—'} | ${kx ? kx.fa.toFixed(1) : '—'} → ${ky ? ky.fa.toFixed(1) : '—'} | ${kx ? kx.low : '—'} → ${ky ? ky.low : '—'} | ${vf(X, v) != null && isFinite(vf(X, v)) ? vf(X, v).toFixed(1) : '—'} → ${vf(Y, v) != null && isFinite(vf(Y, v)) ? vf(Y, v).toFixed(1) : '—'} |`); } }
