// sum54.js <off.jsonl> <on.jsonl> — T2154 켬 ↔ 끔 견줌(로컬 꼴 날 100 → 129)
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((o) => o.closedDay != null && o.closedDay >= 100 && o.closedDay < 130);
const S = (rows) => { const o = { n: rows.length, idle: 0, pop: 0, out: {}, fuel0: 0, fd30: 0, vd: 0 };
  for (const r of rows) { o.idle += r.idleBodies; o.pop += r.pop; for (const k in r.out) o.out[k] = (o.out[k] || 0) + r.out[k];
    for (const v in r.vrow) { const x = r.vrow[v]; if (!x.N) continue; o.vd++; if (x.fuelCov != null && x.fuelCov < 1) o.fuel0++; if (x.fdays < 30) o.fd30++; } }
  const f = rows[0], l = rows[rows.length - 1]; const tot = (r) => { let fe = 0, w = 0; for (const v in r.vrow) { fe += r.vrow[v].fdays * r.vrow[v].N; w += r.vrow[v].wood; } return { fe: Math.round(fe), w }; };
  o.first = { d: f.d, pop: f.pop, fd: f.fd, ...tot(f), trees: f.trees, groves: f.groves }; o.last = { d: l.d, pop: l.pop, fd: l.fd, ...tot(l), trees: l.trees, groves: l.groves };
  return o; };
const A = S(rd(process.argv[2])), B = S(rd(process.argv[3]));
const p = (a, b) => (100 * a / b).toFixed(1) + ' %';
console.log(`| | 끔(T2141) | 켬(T2154) |\n|---|---|---|`);
console.log(`| 날 | ${A.n} | ${B.n} |`);
console.log(`| 고른 곁일(갈래별 · 서른 날) | ${JSON.stringify(A.out)} | ${JSON.stringify(B.out)} |`);
console.log(`| 쉬는 몸-날(사람-날 몫) | ${A.idle}(${p(A.idle, A.pop)}) | ${B.idle}(${p(B.idle, B.pop)}) |`);
console.log(`| 땔감 덮음 < 1 마을-날 | ${A.fuel0} / ${A.vd} | ${B.fuel0} / ${B.vd} |`);
console.log(`| 먹을 날 < 30 마을-날 | ${A.fd30} | ${B.fd30} |`);
console.log(`| 사람 날 ${A.last.d} | ${A.last.pop}(굶어 누계 ${A.last.fd}) | ${B.last.pop}(굶어 누계 ${B.last.fd}) |`);
console.log(`| 곳간 식량 등가 날 ${A.last.d} | ${A.last.fe} | ${B.last.fe} |`);
console.log(`| 곳간 나무 날 ${A.last.d} | ${A.last.w} | ${B.last.w} |`);
console.log(`| 영토 안 나무 · 채집물(날 ${B.first.d} → ${B.last.d} · 켬 판) | — | ${B.first.trees} → ${B.last.trees} · ${B.first.groves} → ${B.last.groves} |`);
