// T2067 분석: node an67.js <out> <tag> <마을,...> [끝날]
const fs = require('fs'); const [DIR, TAG, VS, END] = process.argv.slice(2); const end = +(END || 260);
const f = fs.readdirSync(DIR).find((x) => x.startsWith(TAG + '.o72.')); const J = JSON.parse(fs.readFileSync(DIR + '/' + f));
const TH = 4, x1 = (v) => v == null ? '–' : (+v).toFixed(1), x0 = (v) => v == null ? '–' : Math.round(v), x2 = (v) => v == null ? '–' : (+v).toFixed(2);
for (const n of VS.split(',')) {
  const R = J.D.filter(([d, r]) => r[n]).map(([d, r]) => [d, r[n]]);
  console.log(`\n### ${n} (${TAG})\n`);
  console.log('| 날 | 사람 | 주거 | 집 문 | K(=min) | 자리 · 먹을 것 EMA · 땔감 | ⓚ₂ marg K(그날) | 지금 흐름이 먹일 사람 | 빈 식량 자리 | 밭 채움 곱(T1783) | 들여옴 | 사람÷K | ⓚ₂ 곱(1−(N/K)^4) | 로지스틱 | 굶주림 항 | dP | 10날 출생 | 곳간 먹을 것 | 곳간 날치 | 버틸 날(foodNeedDays) | 굶어 죽음 누계 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let b10 = 0;
  for (const [d, r] of R) { b10 += r[17] || 0; if (d % 10 || d > end) continue; const k = r[19] || []; const nk = r[4] ? r[0] / r[4] : null;
    console.log(`| ${d} | ${r[0]} | ${x1(r[1])} | ${r[3] ? '닫힘' : '열림'} | ${x1(r[4])} | ${x0(r[11])} · ${x1(r[12])} · ${x0(r[13])} | ${x1(k[0])} | ${x1(k[1])} | ${x0(k[2])} | ${x2(k[3])} | ${x1(k[4])} | ${x2(nk)} | ${nk == null ? '–' : x2(Math.max(0, 1 - Math.pow(nk, TH)))} | ${x2(r[5])} | ${x2(r[6])} | ${x2(r[10])} | ${b10} | ${x0(r[14])} | ${x1(r[15])} | ${x1(r[16])} | ${r[18]} |`); b10 = 0; }
  // 요약
  let pk = 0, pkd = 0; for (const [d, r] of R) if (r[0] > pk) { pk = r[0]; pkd = d; }
  const upto = R.filter(([d]) => d <= pkd); const gC = upto.filter(([, r]) => r[3]).length, lo = upto.filter(([, r]) => r[5] > 0).length, fo = upto.filter(([, r]) => r[4] && r[0] / r[4] < 1).length;
  const born = upto.reduce((t, [, r]) => t + (r[17] || 0), 0), bornG = upto.filter(([, r]) => r[3]).reduce((t, [, r]) => t + (r[17] || 0), 0);
  const pkR = R.find(([d]) => d === pkd)[1]; const kk = pkR[19] || [];
  let feMax = 0, feMaxD = 0; for (const [d, r] of R) if (d <= pkd + 40 && r[14] > feMax) { feMax = r[14]; feMaxD = d; }
  const z = R.find(([d, r]) => d > feMaxD && r[14] < 1); const s1 = R.find(([d, r]) => r[18] > 0); const lt = R.find(([d, r]) => d > 5 && r[15] != null && r[16] != null && r[15] < r[16]);
  const nowAt = (d) => { const q = R.find(([x]) => x === d); return q && q[1][19] ? q[1][19][1] : null; };
  const zd = z ? z[0] : null; const gap = zd ? zd - feMaxD : null; const nowM = nowAt(feMaxD);
  console.log(`\n- 꼭대기: 날 ${pkd} 사람 ${pk} · 그날 K ${x1(pkR[4])}(자리 ${x0(pkR[11])} · 먹을 것 EMA ${x1(pkR[12])} · ⓚ₂ marg ${x1(kk[0])} · 지금 흐름 ${x1(kk[1])} · 빈 자리 ${x0(kk[2])} · 밭 곱 ${x2(kk[3])}) · 사람÷K ${x2(pk / pkR[4])}`);
  console.log(`- 날 1 ~ ${pkd}: 로지스틱 열림 ${lo}/${upto.length} 날 · 사람 < K ${fo}/${upto.length} 날 · 집 문 닫힘 ${gC} 날 · 출생 ${born}(집 문 닫힌 날 ${bornG})`);
  console.log(`- 곳간 날치가 처음 버틸 날 밑: 날 ${lt ? lt[0] + `(날치 ${x1(lt[1][15])} < ${x1(lt[1][16])} · 사람 ${lt[1][0]})` : '없음'} · 곳간 꼭대기 날 ${feMaxD}(${x0(feMax)} · 사람 ${(R.find(([d]) => d === feMaxD) || [0, []])[1][0]} · 지금 흐름이 먹일 사람 ${x1(nowM)}) · 곳간 0 날 ${zd == null ? '없음' : zd} · 첫 굶어 죽음 날 ${s1 ? s1[0] : '없음'} · 굶어 죽음 ${R[R.length - 1][1][18]}`);
  if (zd != null && nowM != null) console.log(`- 곳간 꼭대기 → 0 까지 ${gap} 날: 그 날들을 곳간 + 지금 흐름으로 버틸 사람 = ${x0(feMax)} ÷ ${gap} + ${x1(nowM)} = **${x1(feMax / gap + nowM)}**`);
}
