// [T2355] 손님 판 배탈 표 — node tab.js <이름=run.json> … : 배탈이 체력을 깎기 시작한 분 · 앓은 분(5초 표본) · 가장 큰 P · 먹은 번 · 허기 0 첫 분(0 인 채 분) · 낮은 체력 · 쓰러짐
const fs = require('fs'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1);
console.log('| 판 | 마을 | 배탈 시작 분 | 앓은 분 | 가장 큰 P · B | 첫 먹기 분 | 먹은 번 | 첫 허기 0 분(0 인 채 분) | 낮은 허기 | 낮은 체력 | 쓰러짐 | 돈 분 |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [n, p] = a.split('='); const o = JSON.parse(fs.readFileSync(p));
  for (const r of o.guests || [o]) { if (r.err) { console.log(`| ${n} | ${r.vname} | 오류 ${r.err.slice(0, 80)} |`); continue; }
    const S = (r.sick || []).filter((x) => x[1] && typeof x[1] === 'object'), ill = S.filter((x) => x[1].s && x[1].s.hpPerH > 0), z = S.filter((x) => typeof x[1].hu === 'number' && x[1].hu <= 0);
    const mx = (k) => Math.max(0, ...S.map((x) => (x[1].s && x[1].s[k]) || 0)).toFixed(2), mn = (k) => Math.min(...S.map((x) => x[1][k]).filter((v) => typeof v === 'number'));
    console.log(`| ${n} | ${r.vname} | ${M(ill.length ? ill[0][0] : null)} | ${(ill.length * 5 / 60).toFixed(1)} | ${mx('P')} · ${mx('B')} | ${M(r.ms['먹기'])} | ${r.notices.filter((x) => /먹었습니다/.test(x[1])).length} | ${M(z.length ? z[0][0] : null)} (${(z.length * 5 / 60).toFixed(1)}) | ${mn('hu')} | ${mn('hp')} | ${r.downs} | ${S.length ? M(S[S.length - 1][0]) : '—'} |`); } }
