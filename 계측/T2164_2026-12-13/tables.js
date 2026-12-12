'use strict';
// T2164 표 ㉮ ㉯ ㉰ — node tables.js <obs 끔> <obs 켬>   (death-hook.cjs 줄 · 마을 날)
const [, , fOff, fOn] = process.argv;
const L = (f) => JSON.parse(require('fs').readFileSync(f, 'utf8'));
const A = { off: L(fOff), on: L(fOn) }; const C = A.off.cols; const ix = (k) => C.indexOf(k);
const days = (X) => Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
const lastDay = Math.min(days(A.off).pop(), days(A.on).pop());
const vils = (X, d) => Object.keys(X.days[d] || {});
const at = (X, d) => { while (d > 0 && !X.days[d]) d--; return X.days[d] || {}; };
function world(X, d) { const r = at(X, d), o = { N: 0, fd: 0, nat: 0, dead: 0, war: 0, emig: 0 }; for (const v in r) for (const k in o) o[k] += r[v][ix(k)] || 0; return o; }
const f0 = (x) => Math.round(x).toLocaleString('en-US');
const p = console.log;
p(`### 표 ㉮ 1020 죽음 장부 (끔 ↔ 켬 · 마디 안 증분 · 관찰기 날 끝 ${lastDay})`);
p('| 마디 | 굶어 | 늙어 | 인구식 | 모든 죽음 | 싸움 | 떠남 | 출생(ΔN+죽음+싸움) | 마디 끝 사람 |');
p('|---|---|---|---|---|---|---|---|---|');
const cuts = [0, 100, 200, 300, 320, 340, 360, 380, lastDay];
for (let i = 1; i < cuts.length; i++) {
  const a = cuts[i - 1], b = cuts[i]; const row = {};
  for (const arm of ['off', 'on']) { const s = world(A[arm], a), e = world(A[arm], b); const d = {}; for (const k in s) d[k] = e[k] - s[k]; d.pop = d.dead - d.fd - d.nat; d.birth = (e.N - s.N) + d.dead + d.war; d.N = e.N; row[arm] = d; }
  const c = (k) => `${f0(row.off[k])} ↔ ${f0(row.on[k])}`;
  p(`| ${a} ~ ${b} | ${c('fd')} | ${c('nat')} | ${c('pop')} | ${c('dead')} | ${c('war')} | ${c('emig')} | ${c('birth')} | ${c('N')} |`);
}
{ const t = {}; for (const arm of ['off', 'on']) { const s = world(A[arm], 0), e = world(A[arm], lastDay); t[arm] = { dead: e.dead - s.dead, pop: (e.dead - e.fd - e.nat) - (s.dead - s.fd - s.nat), nat: e.nat - s.nat, fd: e.fd - s.fd, war: e.war - s.war };
    const s3 = world(A[arm], 300); t[arm].pop3 = (e.dead - e.fd - e.nat) - (s3.dead - s3.fd - s3.nat); }
  const extra = t.on.dead - t.off.dead, extraPop3 = t.on.pop3 - t.off.pop3;
  p(`\n- 0 ~ ${lastDay} 모든 죽음(싸움 밖) 끔 ${f0(t.off.dead)} ↔ 켬 ${f0(t.on.dead)} = 더 죽음 ${f0(extra)} · 그 가운데 날 300 ~ ${lastDay} 인구식 더 죽음 ${f0(extraPop3)} = **${(100 * extraPop3 / extra).toFixed(0)} %** · 늙어 ${f0(t.off.nat)} ↔ ${f0(t.on.nat)} · 굶어 ${f0(t.off.fd)} ↔ ${f0(t.on.fd)} · 싸움 ${f0(t.off.war)} ↔ ${f0(t.on.war)}`);
}
// ㉯ 열 마을
const W0 = 300, W1 = lastDay;
const eO = at(A.off, lastDay), eN = at(A.on, lastDay);
const top = Object.keys(eO).filter((v) => eN[v]).map((v) => [v, eO[v][ix('N')] - eN[v][ix('N')]]).sort((x, y) => y[1] - x[1]).slice(0, 10).map((x) => x[0]);
function vstat(X, v) {
  const o = { low: 0, lowWood: 0, wood: 0, lj: 0, need: 0, got: 0, woodIn: 0, clothes: 0, cc: 0, h: 0, cs: 0, n: 0, dead: 0 };
  for (let d = W0; d <= W1; d++) { const r = (X.days[d] || {})[v]; if (!r) continue; o.n++;
    const fc = r[ix('fuelCov')]; if (fc < 1) { o.low++; if (r[ix('wood')] > 0) o.lowWood++; o.wood += r[ix('wood')]; }
    o.lj += r[ix('lumberjack')]; o.need += r[ix('fNeed')]; o.got += r[ix('fStraw')] + r[ix('fLow')] + r[ix('fWood')]; o.woodIn += r[ix('woodIn')]; o.clothes += r[ix('clothes')]; o.cc += Math.min(1, r[ix('clothCov')]); o.h += r[ix('health')]; o.cs += r[ix('coldS')]; }
  const s = at(X, W0)[v], e = at(X, W1)[v]; o.dead = (e && s) ? (e[ix('dead')] - s[ix('dead')]) : 0;
  return o;
}
const r1 = (x) => (Math.round(x * 10) / 10).toString(), r2 = (x) => x.toFixed(2);
p(`\n### 표 ㉯ 켬에서 날 ${lastDay} 사람이 가장 많이 준 열 마을 (날 ${W0} ~ ${W1} · 끔 ↔ 켬)`);
p('| 마을 | 사람 날 끝 | 그 마디 죽음 | 화덕 1 밑 날 | 그날 나무 곳간 > 0 | 그날 나무 곳간 평균 | 나무꾼 | 땔감 바람/날 | 땐 몫/날 | 든 나무/날 | 옷 곳간 | 옷 입은 몫 | 건강 | 한랭 |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const lowT = { off: [0, 0], on: [0, 0] };
for (const v of top) { const a = vstat(A.off, v), b = vstat(A.on, v); const m = (k, f) => `${f(a[k] / (a.n || 1))} ↔ ${f(b[k] / (b.n || 1))}`;
  lowT.off[0] += a.low; lowT.off[1] += a.lowWood; lowT.on[0] += b.low; lowT.on[1] += b.lowWood;
  p(`| ${v} | ${eO[v][ix('N')]} ↔ ${eN[v][ix('N')]} | ${a.dead} ↔ ${b.dead} | ${a.low} ↔ ${b.low} | ${a.lowWood} ↔ ${b.lowWood} | ${a.low ? r1(a.wood / a.low) : '-'} ↔ ${b.low ? r1(b.wood / b.low) : '-'} | ${m('lj', r1)} | ${m('need', r1)} | ${m('got', r1)} | ${m('woodIn', r1)} | ${m('clothes', r1)} | ${m('cc', r2)} | ${m('h', r2)} | ${m('cs', r2)} |`); }
// 세계 화덕 1 밑 날의 나무 곳간 > 0 몫 + 화덕 1 밑 열 마을 겹침
function lowAll(X) { let low = 0, lw = 0; const per = {}; for (let d = W0; d <= W1; d++) { const r = X.days[d] || {}; for (const v in r) { if (r[v][ix('fuelCov')] < 1) { low++; per[v] = (per[v] || 0) + 1; if (r[v][ix('wood')] > 0) lw++; } } } return { low, lw, per }; }
const LO = lowAll(A.off), LN = lowAll(A.on);
const topLow = Object.entries(LN.per).sort((x, y) => y[1] - x[1]).slice(0, 10).map((x) => x[0]);
const ov = top.filter((v) => topLow.includes(v));
p(`\n- 세계 화덕 1 밑 마을-날(날 ${W0} ~ ${W1}) 끔 ${LO.low} ↔ 켬 ${LN.low} · 그날 나무 곳간 > 0 몫 끔 ${LO.low ? (100 * LO.lw / LO.low).toFixed(0) : '-'} % ↔ 켬 ${(100 * LN.lw / LN.low).toFixed(0)} %`);
p(`- 열 마을 안 화덕 1 밑 날의 나무 곳간 > 0 몫: 끔 ${lowT.off[0] ? (100 * lowT.off[1] / lowT.off[0]).toFixed(0) : '-'} % ↔ 켬 ${lowT.on[0] ? (100 * lowT.on[1] / lowT.on[0]).toFixed(0) : '-'} %`);
p(`- 켬 화덕 1 밑 날 많은 열 마을: ${topLow.map((v) => v + ' ' + LN.per[v]).join(' · ')}`);
p(`- 더 죽은(사람 준) 열 마을 ↔ 화덕 1 밑 열 마을 겹침 **${ov.length}/10** (${ov.join(' · ') || '없음'})`);
// ㉰ 한랭 건강 항 쪼갬(Shapley · 날 맞춤)
const g = (cs, fc, cc, cq, N) => { const c = Math.min(1, cc); let h = -0.35 * cs * (1 - c) + Math.min(0, fc - 1) * 0.4; if (N >= 40) h += 0.08 * cs * c * cq; return h; };
const perms = [['T', 'F', 'K'], ['T', 'K', 'F'], ['F', 'T', 'K'], ['F', 'K', 'T'], ['K', 'T', 'F'], ['K', 'F', 'T']];
p(`\n### 표 ㉰ 겨울 건강 깎임(한랭 · 땔감 · 옷 항 · economy-sim.js:133 · :137 ~ 146)을 기온 · 화덕 · 옷 몫으로 (날 ${W0} ~ ${W1} 날 맞춤 · 셋 차례 여섯의 평균 = Shapley)`);
p('| 마을 | 깎임 끔 | 깎임 켬 | 차 | 기온 몫 | 화덕 몫 | 옷 몫 |');
p('|---|---|---|---|---|---|---|');
const Tot = { T: 0, F: 0, K: 0, d: 0 };
function decomp(vs) { const S = { T: 0, F: 0, K: 0, off: 0, on: 0, n: 0 };
  for (const v of vs) for (let d = W0; d <= W1; d++) { const a = (A.off.days[d] || {})[v], b = (A.on.days[d] || {})[v]; if (!a || !b) continue;
    const q = (r) => ({ T: r[ix('coldS')], F: r[ix('fuelCov')], K: [r[ix('clothCov')], r[ix('clothQ')] || 0.6], N: r[ix('N')] });
    const x = q(a), y = q(b); const ev = (set) => { const pick = (k) => set.has(k) ? y[k] : x[k]; const K = pick('K'); return g(pick('T'), pick('F'), K[0], K[1], set.has('K') ? y.N : x.N); };
    S.off += ev(new Set()); S.on += ev(new Set(['T', 'F', 'K'])); S.n++;
    for (const P of perms) { const s = new Set(); let prev = ev(s); for (const k of P) { s.add(k); const cur = ev(s); S[k] += (cur - prev) / 6; prev = cur; } } }
  return S; }
for (const v of top) { const S = decomp([v]); const n = S.n || 1, dd = (S.on - S.off) / n; const pc = (k) => dd ? (100 * (S[k] / n) / dd).toFixed(0) + ' %' : '-';
  p(`| ${v} | ${(S.off / n).toFixed(3)} | ${(S.on / n).toFixed(3)} | ${dd.toFixed(3)} | ${pc('T')} | ${pc('F')} | ${pc('K')} |`); }
{ const S = decomp(top), n = S.n || 1, dd = (S.on - S.off) / n; p(`| **열 마을 합** | ${(S.off / n).toFixed(3)} | ${(S.on / n).toFixed(3)} | ${dd.toFixed(3)} | ${(100 * S.T / n / dd).toFixed(0)} % | ${(100 * S.F / n / dd).toFixed(0)} % | ${(100 * S.K / n / dd).toFixed(0)} % |`);
  const all = Object.keys(eO).filter((v) => eN[v]); const Sa = decomp(all), na = Sa.n || 1, da = (Sa.on - Sa.off) / na; p(`| 세계 51 | ${(Sa.off / na).toFixed(3)} | ${(Sa.on / na).toFixed(3)} | ${da.toFixed(3)} | ${(100 * Sa.T / na / da).toFixed(0)} % | ${(100 * Sa.F / na / da).toFixed(0)} % | ${(100 * Sa.K / na / da).toFixed(0)} % |`); }
p(`\n- 관찰기: 끔 patched ${A.off.patched} · 부름 ${A.off.hit} · 켬 patched ${A.on.patched} · 부름 ${A.on.hit}`);
{ // 건강 차 가운데 겨울 항이 설명하는 몫(열 마을 · 날 맞춤)
  let dh = 0, n = 0; for (const v of top) for (let d = W0; d <= W1; d++) { const a = (A.off.days[d] || {})[v], b = (A.on.days[d] || {})[v]; if (!a || !b) continue; dh += b[ix('health')] - a[ix('health')]; n++; }
  const S = decomp(top); p(`- 열 마을 건강 차(켬 − 끔 · 날 ${W0} ~ ${W1} 평균) ${(dh / n).toFixed(3)} 가운데 겨울 항(한랭 · 땔감 · 옷) 차 ${((S.on - S.off) / S.n).toFixed(3)} = ${(100 * ((S.on - S.off) / S.n) / (dh / n)).toFixed(0)} %`);
  const cs = (X) => { let s = 0, k = 0; for (let d = W0; d <= W1; d++) { const r = X.days[d] || {}; for (const v in r) { s += r[v][ix('coldS')]; k++; } } return (s / k).toFixed(3); };
  p(`- 한랭 값 자체(economy-sim-v2.js:685 \`coldStressOfNight\` = (coldRef − 밤 기온) ÷ 15)는 기온만의 함수 — 세계 평균 끔 ${cs(A.off)} ↔ 켬 ${cs(A.on)}(마을마다 같음 · 화덕 · 옷은 한랭 값이 아니라 건강 항에서 만난다)`);
}
{ // 화덕 몫 안의 기온 몫: 땔감 바람이 (1 + 0.6 × 한랭)(economy-sim.js:7499)이라, 켬 판 바람을 끔 한랭으로 되돌려 본 화덕 세기
  let pen = 0, pen2 = 0, n = 0;
  for (const v of top) for (let d = W0; d <= W1; d++) { const a = (A.off.days[d] || {})[v], b = (A.on.days[d] || {})[v]; if (!a || !b) continue; n++;
    const need = b[ix('fNeed')], got = b[ix('fStraw')] + b[ix('fLow')] + b[ix('fWood')]; const need2 = need * (1 + 0.6 * a[ix('coldS')]) / (1 + 0.6 * b[ix('coldS')]);
    pen += Math.min(0, Math.min(1, b[ix('fuelCov')]) - 1) * 0.4; pen2 += Math.min(0, Math.min(1, need2 > 0 ? got / need2 : 1) - 1) * 0.4; }
  p(`- 화덕(땔감) 깎임 켬 ${(pen / n).toFixed(4)} → 바람만 끔 추위로 되돌리면 ${(pen2 / n).toFixed(4)}(나무를 그대로 둔 셈) = 화덕 깎임의 ${(100 * (pen - pen2) / pen).toFixed(0)} % 가 "추워서 더 땐 몫", 나머지는 땐 나무가 적은 몫`);
}
