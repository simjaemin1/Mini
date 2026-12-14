// t28.js — T2028 표: ⓚ₂ 팔 × 시드(관찰기 o21) ↔ 끔(T2010 srv · T2021 o21)
const fs = require('fs'), path = require('path');
const pick = (dir, p) => { const f = fs.existsSync(dir) && fs.readdirSync(dir).find((x) => x.startsWith(p) && !x.endsWith('.err')); return f ? path.join(dir, f) : null; };
const J = (f) => f ? JSON.parse(fs.readFileSync(f)) : null;
const K = '/home/user/t2028', T10 = '/home/user/t2010', T21 = '/home/user/t2021';
const FIVE = ['농촌18', '농촌21', '농촌10', '농촌12', '어촌3'];
// 읽기: o21 → {names, day→[N, fe, born, fd]}
const o21 = (f) => { const O = J(f); if (!O) return null; const m = new Map(); for (const r of O.D) m.set(r[0], r[1].map((x) => [x[0], x[1], x[2] || 0, x[7] || 0])); return { names: O.names, m, last: O.D[O.D.length - 1][0], born: true }; };
const srv = (f) => { const O = J(f); if (!O) return null; const c = O.cols; const iN = c.indexOf('N'), iF = c.indexOf('fe'), iD = c.indexOf('fdDead'); const m = new Map(); for (const r of O.D) m.set(r[0], r[1].map((x) => [x[iN] || 0, x[iF] || 0, 0, x[iD] || 0])); return { names: O.names, m, last: O.D[O.D.length - 1][0], born: false }; };
const ARMS = [
  ['대조', '', (s) => srv(pick(T10, `c-${s}.srv.`)), (s) => o21(pick(K, `k-${s}.o21.`))],
  ['돌', '6:광산1:stone:10', (s) => srv(pick(T10, `s-${s}.srv.`)), (s) => o21(s === '42' ? pick(T21, 'k-42.o21.') : pick(K, `ks-${s}.o21.`))],
  ['쌀', '30:농촌3:rice:40', (s) => srv(pick(T10, `f-${s}.srv.`)), (s) => o21(pick(K, `kr-${s}.o21.`))],
  ['통나무', '6:광산6:wood:100000', (s) => srv(pick(T10, `w-${s}.srv.`)), (s) => o21(s === '42' ? pick(K, 'kw-42.o21.') : null)],
];
const ctl = {}; for (const s of ['1020', '7', '42']) ctl[s] = srv(pick(T10, `c-${s}.srv.`));
const sumN = (R, d) => { const a = R.m.get(d); return a ? a.reduce((q, x) => q + x[0], 0) : null; };
const stat = (R, s) => {
  if (!R) return null; const L = R.m.get(R.last);
  const fdV = R.names.map((n, j) => [n, L[j][3]]).filter((x) => x[1] > 0);
  const empty = R.names.filter((n, j) => L[j][0] === 0);
  let born = 0, bLow = 0, bLow10 = 0, bFd = 0, prev = null; const fdRecent = {};
  if (R.born) for (let d = 1; d <= R.last; d++) { const a = R.m.get(d); if (!a) continue; if (prev) a.forEach((x, j) => { born += x[2]; if (prev && x[2] > 0) { const p = prev[j]; if (p[0] > 0 && p[1] / p[0] < 30) bLow += x[2]; if (p[0] > 0 && p[1] / p[0] < 10) bLow10 += x[2]; if (x[3] > p[3] || (fdRecent[j] && d - fdRecent[j] <= 30)) bFd += x[2]; } if (prev && x[3] > prev[j][3]) fdRecent[j] = d; }); prev = a; }
  const C = ctl[s] && ctl[s].m.get(400); const low = C ? R.names.filter((n, j) => C[j][0] > 0 && L[j][0] < C[j][0] * 0.8).map((n) => { const j = R.names.indexOf(n); return `${n} ${L[j][0]}/${C[j][0]}`; }) : [];
  return { pop: [100, 200, 300, 400].map((d) => sumN(R, d)), fd: fdV.reduce((q, x) => q + x[1], 0), fdV, empty, born: R.born ? born : null, bLow: R.born ? bLow + ' · 10날 밑 ' + bLow10 + ' · 굶어 죽음 30날 안 ' + bFd : null, low, last: R.last };
};
console.log('팔 | 시드 | 끔/ⓚ₂ | 사람 날 100 · 200 · 300 · 400 | 굶어 죽음(마을) | 빈 | 출생 누계 | 곳간 30날 밑 출생 | 날 400 대조의 80 % 밑 마을');
const RES = {};
for (const [arm, , off, on] of ARMS) for (const s of ['1020', '7', '42']) {
  for (const [lab, fn] of [['끔', off], ['ⓚ₂', on]]) {
    let R = fn(s); if (lab === '끔' && s === '42' && arm === '대조') R = o21(pick(T21, 'c-42.o21.')); if (lab === '끔' && s === '42' && arm === '돌') R = o21(pick(T21, 's-42.o21.'));
    const t = stat(R, s); RES[`${arm}|${s}|${lab}`] = t;
    if (!t) { console.log(`${arm} | ${s} | ${lab} | (판 없음)`); continue; }
    console.log(`${arm} | ${s} | ${lab} | ${t.pop.join(' · ')}${t.last < 400 ? ' (날 ' + t.last + ')' : ''} | ${t.fd}${t.fdV.length ? ' (' + t.fdV.map((x) => x[0] + ' ' + x[1]).join(' · ') + ')' : ''} | ${t.empty.join(' · ') || 0} | ${t.born ?? '—'} | ${t.bLow ?? '—'} | ${t.low.join(' · ') || '없음'}`);
  }
}
// 다섯 마을 열흘 줄(시드 42 · 끔 ↔ ⓚ₂ · 대조 · 돌)
for (const [arm, offF, onF] of [['대조', 'c-42.o21.', ['k-42.o21.', K]], ['돌', 's-42.o21.', ['k-42.o21.', T21]]]) {
  const A = o21(pick(T21, offF)), B = o21(pick(onF[1], onF[0])); if (!A || !B) continue;
  console.log(`\n== 시드 42 ${arm} · 열흘 줄 (사람/날치/열흘 출생/굶어 누계) 끔 → ⓚ₂`);
  for (const v of FIVE) { const ja = A.names.indexOf(v), jb = B.names.indexOf(v); const row = [];
    for (let d = 10; d <= 400; d += 10) { const f = (R, j) => { const a = R.m.get(d); if (!a) return '-'; let b = 0; for (let k = d - 9; k <= d; k++) { const x = R.m.get(k); if (x) b += x[j][2]; } const x = a[j]; return `${x[0]}/${x[0] ? (x[1] / x[0]).toFixed(0) : '-'}/${b}/${x[3]}`; }; row.push(`${d}: ${f(A, ja)} → ${f(B, jb)}`); }
    console.log(v + '\n  ' + row.join('\n  ')); }
}
fs.writeFileSync(path.join(K, 't28.json'), JSON.stringify(RES));
