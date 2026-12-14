'use strict';
// T2171 표 — node t71.js <dir=/home/user/t2171>
const fs = require('fs'), path = require('path'); const DIR = process.argv[2] || '/home/user/t2171';
const L = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const find = (pre) => { const c = fs.readdirSync(DIR).filter((f) => f.startsWith(pre + '.') && f.endsWith('.json')).map((f) => path.join(DIR, f)); if (!c.length) return null; c.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size); return c[0]; };
const arms = ['off', 'on', 'eoff', 'eon'], seeds = ['1020', '7', '42'];
const R = {};
for (const s of seeds) for (const a of arms) { const sb = path.join(DIR, `sbc-${a}-${s}.json`), fd = path.join(DIR, `fd-${a}-${s}.json`);
  const o = { sbc: fs.existsSync(sb) ? L(sb) : null, fd: fs.existsSync(fd) ? L(fd) : null, d: find(`d-${a}-${s}`), j: find(`j-${a}-${s}`), w: find(`w-${a}-${s}`) };
  if (o.d) o.d = L(o.d); if (o.j) o.j = L(o.j); if (o.w) o.w = L(o.w); R[a + s] = o; }
// T2157 · T2164 커밋 수(관찰기 기록이 지워진 팔)
const OLD = { off1020: { pop: 7402, dead: 715, popD: 632, war: 312, low: 107, tool0: 3, g5: 0 }, on1020: { pop: 6823, dead: 1309, popD: 1231, war: 384, low: 561, tool0: 13, g5: 0 },
  off7: { pop: 7380, dead: 899, war: 316, low: 189, tool0: 12, g5: 0 }, on7: { pop: 7025, dead: 1195, war: 320, low: 490, tool0: 1, g5: 0 },
  off42: { pop: 7316, dead: 1025, war: 274, low: 315, tool0: 12, g5: 0 }, on42: { pop: 6878, dead: 1219, war: 336, low: 672, tool0: 12, g5: 0 } };
const lastD = (X) => Math.max(...Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number));
function stat(k) { const o = R[k], S = Object.assign({}, OLD[k] || {});
  if (o.sbc) { S.pop = o.sbc.eight.pop; S.empty = o.sbc.empty; S.dead = o.sbc.deadTot; }
  if (o.fd) S.fd = o.fd.fdDeadTot;
  if (o.d) { const C = o.d.cols, ix = (c) => C.indexOf(c), r = o.d.days[lastD(o.d)]; let fd = 0, nat = 0, dead = 0, war = 0; for (const v in r) { fd += r[v][ix('fd')]; nat += r[v][ix('nat')]; dead += r[v][ix('dead')]; war += r[v][ix('war')]; } S.popD = dead - fd - nat; S.war = war; S.nat = nat; }
  if (o.j) { const C = o.j.cols, ix = (c) => C.indexOf(c), r = o.j.days[300] || {}; let lj = 0, fa = 0; for (const v in r) { lj += r[v][ix('lumberjack')]; fa += r[v][ix('farmer')]; } S.lj = lj; S.fa = fa; }
  if (o.w) { const C = o.w.cols, ix = (c) => C.indexOf(c); let g5 = 0, g10 = 0, t0 = 0, low = 0, n = 0, wn = 0;
    for (const d in o.w.days) { if (!/^\d+$/.test(d)) continue; const row = o.w.days[d]; const mo = row._mo; const win = mo === 12 || mo === 1 || mo === 2;
      for (const v in row) { if (v[0] === '_') continue; const q = row[v]; n++; const N = q[ix('N')]; if (N > 0) { const fdays = q[ix('food')] / N; if (fdays < 5) g5++; if (fdays < 10) g10++; } if ((q[ix('tool')] || 0) < 1) t0++; if (win) { wn++; if (q[ix('hearthF')] != null && q[ix('hearthF')] < 1) low++; } } }
    S.g5 = g5; S.g10 = g10; S.tool0 = t0; S.low = low; S.wn = wn; }
  return S; }
const f = (x) => x == null ? '—' : (typeof x === 'number' ? Math.round(x).toLocaleString('en-US') : x);
console.log('### 표 ㉮ 시드 × 네 팔 (날 400 판 JSON · 관찰기 날 399) — 끔 = 평년값 끔 · 저울 끔 · 켬 = 평년값 켬 · 저울켬 = `T1518_FUEL_ECON=1`');
console.log('| 시드 | 팔 | 사람 | 끔 대비 | 굶어 | 빈 | 인구식 죽음 | 싸움 죽음 | 겨울 화덕 1 밑 마을-날 | 나무꾼(날 300) | 농부(날 300) | 곳간 5날 밑 마을-날 | 10날 밑 | 도구 0 마을-날 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const NAME = { off: '끔', on: '평년값 켬', eoff: '저울 켬', eon: '평년값 켬 + 저울 켬' };
for (const s of seeds) { const base = stat('off' + s).pop; for (const a of arms) { const S = stat(a + s); R[a + s].S = S;
  console.log(`| ${a === 'off' ? s : ''} | ${NAME[a]} | ${f(S.pop)} | ${S.pop && base ? ((S.pop / base - 1) * 100).toFixed(1) + ' %' : '—'} | ${f(S.fd != null ? S.fd : 0)} | ${f(S.empty != null ? S.empty : 0)} | ${f(S.popD)} | ${f(S.war)} | ${f(S.low)}${S.wn ? ' / ' + S.wn : ''} | ${f(S.lj)} | ${f(S.fa)} | ${f(S.g5)} | ${f(S.g10)} | ${f(S.tool0)} |`); } }
// ㉯ 지는 다섯 마을
function lose(a0, a1, s, tag) { const X = R[a0 + s], Y = R[a1 + s]; if (!X.d || !Y.d) return console.log(`\n- ${s} ${tag}: 마을 줄 없음`);
  const C = X.d.cols, ix = (c) => C.indexOf(c), dx = X.d.days[lastD(X.d)], dy = Y.d.days[lastD(Y.d)];
  const jC = (X.j || Y.j).cols, jx = (c) => jC.indexOf(c), wC = (X.w || Y.w).cols, wx = (c) => wC.indexOf(c);
  const minFood = (W, v) => { let m = Infinity, md = null; for (const d in W.days) { if (!/^\d+$/.test(d)) continue; const q = W.days[d][v]; if (!q || !(q[wx('N')] > 0)) continue; const x = q[wx('food')] / q[wx('N')]; if (x < m) { m = x; md = d; } } return [m, md]; };
  const avg = (J, v, k, a, b) => { let s0 = 0, n = 0; for (let d = a; d <= b; d++) { const q = (J.days[d] || {})[v]; if (q) { s0 += q[jx(k)]; n++; } } return n ? s0 / n : 0; };
  const list = Object.keys(dx).filter((v) => dy[v]).map((v) => [v, dy[v][ix('N')] - dx[v][ix('N')]]).sort((p, q) => p[1] - q[1]);
  const pick = list.slice(0, 5).map((x) => x[0]); if (s === '42' && !pick.includes('임업6')) pick.push('임업6');
  console.log(`\n#### ${s} — ${tag} (날 399 사람 차가 가장 큰 다섯${s === '42' ? ' + 임업6' : ''})`);
  console.log('| 마을 | 사람 | 나무꾼(날 200 ~ 399 평균) | 농부 | 어부 | 가장 낮은 먹을 날치(날) | 인구식 죽음 | 화덕 1 밑 날 |'); console.log('|---|---|---|---|---|---|---|---|');
  for (const v of pick) { const m0 = minFood(X.w, v), m1 = minFood(Y.w, v); const low = (D) => { let n = 0; for (const d in D.days) { if (!/^\d+$/.test(d)) continue; const q = D.days[d][v]; if (q && q[ix('fuelCov')] < 1) n++; } return n; };
    const pd = (D) => { const q = D.days[lastD(D)][v]; return q[ix('dead')] - q[ix('fd')] - q[ix('nat')]; };
    console.log(`| ${v} | ${dx[v][ix('N')]} → ${dy[v][ix('N')]} | ${avg(X.j, v, 'lumberjack', 200, 399).toFixed(1)} → ${avg(Y.j, v, 'lumberjack', 200, 399).toFixed(1)} | ${avg(X.j, v, 'farmer', 200, 399).toFixed(1)} → ${avg(Y.j, v, 'farmer', 200, 399).toFixed(1)} | ${avg(X.j, v, 'fisher', 200, 399).toFixed(1)} → ${avg(Y.j, v, 'fisher', 200, 399).toFixed(1)} | ${m0[0].toFixed(1)}(${m0[1]}) → ${m1[0].toFixed(1)}(${m1[1]}) | ${pd(X.d)} → ${pd(Y.d)} | ${low(X.d)} → ${low(Y.d)} |`); } }
console.log('\n### 표 ㉯ 저울 켬에서 사람이 가장 준 마을');
lose('off', 'eoff', '7', '끔 → 저울 켬(평년값 끔)'); lose('off', 'eoff', '42', '끔 → 저울 켬(평년값 끔)'); lose('on', 'eon', '1020', '평년값 켬 → 평년값 켬 + 저울 켬(1020 은 끔 팔 마을 줄 없음)');
// 임업6(42) 가장 낮은 먹을 날 — 저울 켬 두 팔
for (const a of ['eoff', 'eon']) { const W = R[a + '42'].w; if (!W) continue; const wC = W.cols, wx = (c) => wC.indexOf(c); let m = Infinity, md = null; for (const d in W.days) { if (!/^\d+$/.test(d)) continue; const q = W.days[d]['임업6']; if (q && q[wx('N')] > 0) { const x = q[wx('food')] / q[wx('N')]; if (x < m) { m = x; md = d; } } } console.log(`- 42 임업6 ${NAME[a]}: 가장 낮은 먹을 날치 ${m.toFixed(1)}(날 ${md})`); }
// 덧 빈자리 되돌아오는 날 — 1020 평년값 켬: 저울 끔(on) ↔ 저울 켬(eon)
function refill(J) { const C = J.cols, ix = (c) => C.indexOf(c), out = []; const sw = new Map(); for (const s0 of J.sw) { const k = s0[1] + '|' + s0[0]; sw.set(k, (sw.get(k) || 0) + (s0[2] === 'lumberjack' ? 1 : 0)); }
  const vs = Object.keys(J.days[300] || {}); let open = 0;
  for (const v of vs) { let prev = null; for (let d = 1; d <= 399; d++) { const q = (J.days[d] || {})[v]; if (!q) continue; const lj = q[ix('lumberjack')];
      if (prev != null && lj < prev && !(sw.get(v + '|' + d) > 0)) { const want = prev; let e = null; for (let t = d + 1; t <= 399; t++) { const r = (J.days[t] || {})[v]; if (r && r[ix('lumberjack')] >= want) { e = t; break; } } if (e == null) open++; else out.push(e - d); }
      prev = lj; } }
  out.sort((a, b) => a - b); return { n: out.length + open, med: out.length ? out[Math.floor(out.length / 2)] : null, max: out.length ? out[out.length - 1] : null, open }; }
for (const a of ['on', 'eon']) { const J = R[a + '1020'].j; if (!J) continue; const x = refill(J); console.log(`- 덧 1020 ${NAME[a]}: 나무꾼이 전환 밖으로 준 날 ${x.n} · 되돌아오기까지 가운데 ${x.med}날 · 가장 긴 ${x.max}날 · 날 399 까지 안 돌아옴 ${x.open}`); }
