// add1 농부 표 보강: node farmer2.js <관찰기 저장본> [최소 산 날=100] — 읽기만. table.js 의 농부-해 표가 섞는 것(산 날 차이)을 가른다.
const fs = require('fs'); const R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const MINA = +(process.argv[3] || 100);
const f = (x, d = 2) => (x == null || !isFinite(x)) ? '-' : (+x).toFixed(d);
const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN;
function ols(x, y) { const n = x.length; if (n < 3) return { n, a: NaN, b: NaN, r: NaN, se: NaN }; const mx = mean(x), my = mean(y); let sxx = 0, sxy = 0, syy = 0; for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); syy += (y[i] - my) ** 2; } const b = sxy / sxx, a = my - b * mx; let sse = 0; for (let i = 0; i < n; i++) sse += (y[i] - a - b * x[i]) ** 2; return { n, a, b, r: sxy / Math.sqrt(sxx * syy), se: Math.sqrt(sse / (n - 2) / sxx) }; }
const out = []; const P = (s) => out.push(s);
const ev = R.ev, last = R.lastDay, late = (e) => e[17] + e[18] + e[19];
const rows = [];
for (const pid in R.bodies) { const y = R.bodies[pid].y[0]; if (!y || y.alive < MINA) continue; const e = ev.filter((x) => x[0] == pid && x[4] <= last); if (e.length < 5) continue;
  const work = Object.keys(y.min).filter((k) => k !== 'other').reduce((s, k) => s + y.min[k], 0);
  rows.push({ pid, alive: y.alive, cw: y.cw.length, n: e.length, q: mean(e.map((x) => x[13])), lateN: mean(e.map(late)), ot: 100 * e.filter((x) => late(x) === 0).length / e.length, dry: 100 * e.filter((x) => x[14] === 1).length / e.length, kgc: mean(e.map((x) => x[7])), kg: e.reduce((s, x) => s + x[7], 0), hday: work / 60 / y.alive, seed: e.reduce((s, x) => s + x[15], 0) }); }
P(`# 농부 표 보강 — ${process.argv[2].split('/').pop()} · 1~${last}날 창 · 산 날 ≥ ${MINA} 인 농부 ${rows.length}명 (몸 수확 ${ev.length}건)`);
P(`| pid | 산 날 | 맡은(일한) 칸 | 거둔 건 | 제때 몫 % | 칸당 늦은 날 | q | 칸당 kg | 손에 든 kg | 하루 일 h | 연환산 kg(÷산 날×365) | 연환산 일 h |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|`);
rows.sort((a, b) => a.cw - b.cw);
for (const r of rows) P(`| ${r.pid} | ${r.alive} | ${r.cw} | ${r.n} | ${f(r.ot, 0)} | ${f(r.lateN, 1)} | ${f(r.q, 3)} | ${f(r.kgc)} | ${f(r.kg, 0)} | ${f(r.hday, 1)} | ${f(r.kg / r.alive * 365, 0)} | ${f(r.hday * 365, 0)} |`);
const xs = rows.map((r) => r.cw);
P(`\n맡은 칸 평균 ${f(mean(xs), 1)} (최소 ${Math.min(...xs)} · 최대 ${Math.max(...xs)}) · 하루 일 평균 ${f(mean(rows.map((r) => r.hday)), 2)} h`);
for (const [nm, ys] of [['칸당 kg', rows.map((r) => r.kgc)], ['q', rows.map((r) => r.q)], ['제때 몫 %', rows.map((r) => r.ot)], ['칸당 늦은 날', rows.map((r) => r.lateN)], ['하루 일 h', rows.map((r) => r.hday)], ['연환산 kg', rows.map((r) => r.kg / r.alive * 365)]]) { const o = ols(xs, ys); P(`- ${nm} ~ 맡은 칸: n=${o.n} · 기울기 ${f(o.b, 4)} (±${f(o.se, 4)}) · 절편 ${f(o.a, 3)} · r ${f(o.r, 3)}`); }
// 칸 수 칸막이 · 한 사람 한 해 거둠 합 = 칸 × 칸당 kg  (연환산)
const cuts = [0, 80, 100, 120, 140, 170, 1e9]; P(`\n| 맡은 칸 | 명 | 평균 칸 | 제때 몫 % | 칸당 늦은 날 | q | 칸당 kg | 연환산 합 kg | 하루 일 h |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|`);
const bins = [];
for (let i = 0; i < cuts.length - 1; i++) { const s = rows.filter((r) => r.cw >= cuts[i] && r.cw < cuts[i + 1]); if (!s.length) continue; const b = { n: s.length, x: mean(s.map((r) => r.cw)), ot: mean(s.map((r) => r.ot)), l: mean(s.map((r) => r.lateN)), q: mean(s.map((r) => r.q)), k: mean(s.map((r) => r.kgc)), tot: mean(s.map((r) => r.kg / r.alive * 365)), h: mean(s.map((r) => r.hday)) }; bins.push(b); P(`| ${cuts[i]}~${cuts[i + 1] > 1e8 ? '' : cuts[i + 1]} | ${b.n} | ${f(b.x, 1)} | ${f(b.ot, 0)} | ${f(b.l, 1)} | ${f(b.q, 3)} | ${f(b.k)} | ${f(b.tot, 0)} | ${f(b.h, 1)} |`); }
// 칸당 kg 선형(농부 단위) → 한 사람 합 = n(a+bn) → 합 변화 0 은 n = −a/(2b)
const o = ols(xs, rows.map((r) => r.kgc)); if (o.b < 0) P(`\n농부 단위 선형 칸당 kg = ${f(o.a, 3)} + ${f(o.b, 5)} × 칸 → 한 칸 더의 득(그 칸의 kg)과 실(다른 칸이 깎이는 kg)이 같아지는 칸 수 n* = −a/(2b) = **${f(-o.a / (2 * o.b), 0)}** (한 칸 더 = 그 칸 kg a+bn 와 나머지 n·b 의 합이 0)`); else P(`\n농부 단위 기울기가 음이 아니다(${f(o.b, 5)}) → MB=MC 칸 수를 못 잡음(칸 늘수록 합이 계속 늚)`);
// 늦은 날 수 ↔ q (칸 단위) 와 칸 수 ↔ 칸당 늦은 날
P(`\n칸당 늦은 날(김+병+물) 합 ↔ q (수확 건 단위)`); const B = [[0, 3], [4, 8], [9, 15], [16, 30], [31, 60], [61, 1e9]]; P('| 늦은 날 | 건 | q | 칸당 kg |\n|---|---:|---:|---:|'); for (const [lo, hi] of B) { const s = ev.filter((e) => late(e) >= lo && late(e) <= hi); if (s.length) P(`| ${lo}~${hi > 1e8 ? '' : hi} | ${s.length} | ${f(mean(s.map((e) => e[13])), 3)} | ${f(mean(s.map((e) => e[7])))} |`); }
// 24 h 로 묶음 (표본 날)
let nd = 0, field = 0, walk = 0, rest = 0, oth = 0, note = 0; for (const pid in R.bd) for (const d in R.bd[pid]) { const r = R.bd[pid][d]; if (r[4] < 1200) continue; nd++; field += r[0]; walk += r[1]; rest += r[2]; oth += r[3]; note += r[5]; }
const slp = rest / nd / 60, aw = 24 - slp;
P(`\n하루 24 h 묶음: 몸-날 ${nd} · 평균 밭 ${f(field / nd / 60)} h · 걷기 ${f(walk / nd / 60)} h · 쉼·잠 ${f(slp)} h · 그 밖 ${f(oth / nd / 60)} h · 일 분(코드가 낸) ${f(note / nd / 60)} h/날`);
P(`- 코드가 낸 일 분 그대로 한 해: ${f(note / nd / 60 * 365, 0)} h · 깨어 있는 시간(24−쉼잠 ${f(slp)}) ${f(aw)} h/날 = 한 해 ${f(aw * 365, 0)} h · 걷기 뺀 일 몫 ${f(aw - walk / nd / 60)} h/날 = 한 해 ${f((aw - walk / nd / 60) * 365, 0)} h (T1636 쉼잠 10.28 h 로 보면 한 해 ${f((24 - 10.28) * 365, 0)} h)`);
const over = []; for (const pid in R.bd) for (const d in R.bd[pid]) { const r = R.bd[pid][d]; if (r[4] < 1200) continue; over.push(r[5] / 60 > aw); }
P(`- 코드가 낸 일 분이 깨어 있는 시간을 넘은 몸-날: ${f(100 * over.filter(Boolean).length / over.length, 1)} %`);
fs.writeFileSync(process.argv[4] || '/dev/stdout', out.join('\n') + '\n');
