// chain80.js 라벨=o76파일 마을,… — 굶어 죽은 마을 사슬(꼭대기 · 문 K(EMA) ↔ 그날 marg · marg 가 EMA 밑으로 처음 꺾인 날(꼭대기 앞 60날부터) · 그 뒤 출생 · 곳간 0 · 첫 굶어 죽음 · 도구 < 일꾼 처음 · 집 문 닫힌 날 · 들여온 먹을 것)
// 농촌 줄 칸: 0 N · 3 집 문 · 4 K · 14 곳간 먹을 것 · 15 날치 · 16 버틸 날 · 17 출생 · 18 굶어 누계 · 19 [margK, now, free, 밭 곱, 들여옴, raw] · 21 EMA · 22 [석기, 청동, 철, 석공, toolQ, 도구 일꾼]
const fs = require('fs'), zlib = require('zlib');
const [, , ...args] = process.argv; const VS = args.pop().split(',');
console.log('| 판 | 마을 | 꼭대기(날) | 꼭대기 날 문 K · EMA ↔ 그날 값(후보 = marg) | 그날 값 < 사람 처음(뒤 30날 중 20날+) · 그날 K(EMA) | 꺾인 뒤 출생 | 꺾인 날 → 꼭대기 출생 | 곳간 0 처음 | 첫 굶어 죽음 · 굶어 누계 | 도구 < 일꾼 처음 | 집 문 닫힌 날(꼭대기까지) | 들여온 먹을 것(꺾인 날 → 첫 굶어 · 하루 평균) | 끝 사람 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const a of args) { const [l, f] = a.split('='); const raw = fs.readFileSync(f); const J = JSON.parse(f.endsWith('.gz') ? zlib.gunzipSync(raw) : raw); const D = J.D;
  for (const n of VS) { const R = D.map(([d, row]) => [d, row[n]]).filter((x) => x[1]); if (!R.length) continue;
    let pk = -1, pd = 0; for (const [d, r] of R) if (r[0] > pk) { pk = r[0]; pd = d; }
    const P = R.find((x) => x[0] === pd)[1];
    // 꺾인 날: marg(19[0]) < EMA(21) 가 30날 넘게 이어지는 첫 날
    let brk = null, brkK = null, brkN = null, brkV = null; for (let i = 0; i < R.length; i++) { const r0 = R[i][1]; if (!(r0[19] && r0[19][5] < r0[0])) continue; let c = 0; for (let k = i; k < Math.min(R.length, i + 30); k++) { const r = R[k][1]; if (r[19] && r[19][5] < r[0]) c++; } if (c >= 20) { brk = R[i][0]; brkK = r0[4]; brkN = r0[0]; brkV = r0[19][5]; break; } }
    let bornAfter = 0, bornBrkPk = 0; for (const [d, r] of R) { if (brk != null && d > brk) bornAfter += r[17]; if (brk != null && d > brk && d <= pd) bornBrkPk += r[17]; }
    const z = R.find(([d, r]) => d > 20 && r[0] > 0 && r[14] <= 0); const fd1 = R.find(([d, r]) => r[18] > 0); const tl = R.find(([d, r]) => r[22] && r[22][0] + r[22][1] + r[22][2] < r[22][5]);
    let gated = 0; for (const [d, r] of R) if (d <= pd && r[3]) gated++;
    let imp = 0, ni = 0; for (const [d, r] of R) if (brk != null && d >= brk && d <= (fd1 ? fd1[0] : 400) && r[19]) { imp += r[19][4]; ni++; }
    const L = R[R.length - 1][1];
    console.log(`| ${l} | ${n} | ${pk}(${pd}) | ${P[4]} · ${P[21]} ↔ ${P[19] ? (+P[19][5]).toFixed(1) : '–'} | ${brk != null ? brk + '(값 ' + (+brkV).toFixed(1) + ' < 사람 ' + brkN + ' · K ' + brkK + ')' : '없음'} | ${brk != null ? bornAfter : '–'} | ${brk != null ? bornBrkPk : '–'} | ${z ? z[0] : '없음'} | ${fd1 ? fd1[0] : '없음'} · ${L[18]} | ${tl ? tl[0] : '없음'} | ${gated} | ${ni ? (imp / ni).toFixed(1) : '–'} | ${L[0]} |`); } }
