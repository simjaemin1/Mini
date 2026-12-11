// ㉠ 속을 피커 줄 번호로 — node an2.js <시드>  (obs2: 마지막 피커 기록을 이어 씀 · ln = 돌려준 줄)
const s = process.argv[2]; const o = require('/tmp/t2025/obs-canon2.s' + s + '.json');
const F = {}; let n = 0, fresh = 0; const byRet = {}; let reach = 0, lose = 0, unc = 0;
for (const r of o.VD) { const [day, v, lj, cap, lw, wd, pk] = r; if (lj !== 0) continue; n++; if (!pk) { F['피커 기록 없음'] = (F['피커 기록 없음'] || 0) + 1; continue; }
  if (day - pk.d > 10) { F['피커 기록이 10날 넘게 묵음'] = (F['피커 기록이 10날 넘게 묵음'] || 0) + 1; continue; } fresh++;
  const k = (pk.ln || '?') + ' → ' + pk.ret; F[k] = (F[k] || 0) + 1;
  if (pk.r) { reach++; const c = pk.r.c, lc = c.find((x) => x[0] === 'lumberjack'); const best = c.filter((x) => x[0] !== 'lumberjack').reduce((m, x) => x[1] > m[1] ? x : m, ['-', -1]); if (lc && lc[1] < best[1]) { lose++; if (pk.r.pw != null && pk.r.wc > 0 && lc[1] * Math.max(0.05, pk.r.pw) / pk.r.wc > best[1]) unc++; } } }
console.log(`시드 ${s} · ㉠ 마을-날 ${n} · 마지막 피커가 10날 안 ${fresh} · 값 비교까지 간 것 ${reach} · 그중 나무꾼이 진 것 ${lose} · min(200) 없었으면 이김 ${unc}`);
console.log(Object.entries(F).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, x]) => `  ${k}: ${x}(${(100 * x / n).toFixed(1)} %)`).join('\n'));
const GR = (ln) => { ln = +ln; if (ln >= 9060 && ln <= 9111) return '기근 블록(:9060 ~ 9111)'; if (ln === 9019 || ln === 9031) return '도구 문(:9019 · 9031)'; if (ln >= 9128 && ln <= 9168) return '장인 · 돌 · 전사 문(:9128 ~ 9168 · 주거 안전망 :9165 앞)'; return '그 밖 ' + ln; };
const Gc = {}; for (const [k, x] of Object.entries(F)) { const g = /^\d+ →/.test(k) ? GR(k.split(' ')[0]) : k; Gc[g] = (Gc[g] || 0) + x; }
console.log('  묶음: ' + Object.entries(Gc).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${k} ${x}(${(100 * x / n).toFixed(1)} %)`).join(' · '));
