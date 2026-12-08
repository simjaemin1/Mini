// T1905 ② 첫 해 귀속 — T1893 부팅 ⓑ(seen · 시드 1020) 관찰기 원자료에서(새 판 0).
//   node t1905-attr.js <bootb.json> [<boota.json>] → 표(마크다운) 표준 출력
'use strict';
const path = require('path');
const Cal = require(path.join(__dirname, '..', '..', 'server', 'calendar'));
const KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const j = require(path.resolve(process.argv[2]));
const c = j.cols, I = (k) => c.indexOf(k);
const iD = I('d'), iV = I('vi'), iN = I('N'), iF = I('fd100'), iNeed = I('need100'), iFD = I('fdDead');
const V = {};
for (const r of j.rows) { (V[r[iV]] = V[r[iV]] || []).push(r); }
const med = (a) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const f1 = (x) => Number.isFinite(x) ? x.toFixed(1) : '—';
const out = [], seasonTot = {}, monthTot = {};
let tot = 0, totW = 0;
for (const vi in V) {
  const R = V[vi].sort((a, b) => a[iD] - b[iD]);
  const deaths = [];
  for (const r of R) { const x = r[iFD]; if (x > 0 && r[iD] <= 360) deaths.push([r, x]); }   // fdDead = 그날 굶어 죽음(관찰기 칸은 날마다 차)
  const n = deaths.reduce((a, q) => a + q[1], 0);
  const nW = R.reduce((s, r) => s + (r[iD] > 360 && r[iD] <= 450 ? r[iFD] : 0), 0);
  if (!n && !nW) continue;
  tot += n; totW += nW;
  const bySeason = {};
  for (const [r, x] of deaths) { const s = Cal.seasonOf(r[iD]); bySeason[s] = (bySeason[s] || 0) + x; seasonTot[s] = (seasonTot[s] || 0) + x; const m = Cal.dateOf(r[iD]).month; monthTot[m] = (monthTot[m] || 0) + x; }
  const first = deaths.length ? deaths[0][0][iD] : null;
  // 굶기 시작 앞 30날: 쌓으려던 날 · 곳간 날치(가운데)
  const pre = first != null ? R.filter((r) => r[iD] >= first - 30 && r[iD] < first) : [];
  // 첫 해(날 1 ~ 360) 곳간 꼭대기 → 그 뒤 바닥(날치 · 곳간만 — 못 먹은 몫은 관찰기에 없다)
  let pk = -Infinity, dd = 0, pkD = 0, trD = 0, pkTmp = 0;
  for (const r of R) { if (r[iD] > 365) break; const f = r[iF] / 100; if (f > pk) { pk = f; pkTmp = r[iD]; } else if (pk - f > dd) { dd = pk - f; pkD = pkTmp; trD = r[iD]; } }
  // 링이 한 해를 채운 뒤 버틸 날(날 370 ~ 380 가운데) = (가) + 링이 적은 겪은 낙폭(곳간 + 못 먹은 몫)
  const early = med(R.filter((r) => r[iD] >= 2 && r[iD] <= 90 && r[iN] > 0).map((r) => r[iNeed] / 100));
  const after = R.filter((r) => r[iD] >= 370 && r[iD] <= 380 && r[iN] > 0).map((r) => r[iNeed] / 100);
  const emptyD = (() => { const z = R.find((r) => r[iN] === 0 && r[iD] > 1); return z ? z[iD] : null; })();
  out.push({ name: j.names[vi], n, nW, bySeason, first, firstDate: first != null ? Cal.dateOf(first) : null, N0: R[0][iN],
    needPre: med(pre.map((r) => r[iNeed] / 100)), fdPre: med(pre.map((r) => r[iF] / 100)), fd0: R[0][iF] / 100, dd, pkD, trD, learned: med(after), early, emptyD });
}
out.sort((a, b) => b.n - a.n);
console.log(`굶어 죽음 날 1 ~ 360 = ${tot} · 날 361 ~ 450 = ${totW} · 마을 ${out.filter((o) => o.n).length} · ${out.filter((o) => o.nW).length}`);
console.log('철(날 1 ~ 360): ' + ['spring', 'summer', 'autumn', 'winter'].map((s) => `${KO[s]} ${seasonTot[s] || 0}`).join(' · '));
console.log('달(날 1 ~ 360): ' + Object.keys(monthTot).sort((a, b) => a - b).map((m) => `${m}월 ${monthTot[m]}`).join(' · '));
console.log('\n| 마을 | 굶어 죽음 1 ~ 360 | 361 ~ 450 | 철(1 ~ 360) | 첫 굶음(날 · 달) | 시작 사람 · 곳간 날치 | 날 2 ~ 90 쌓으려던 날(가운데) | 굶기 앞 30날 쌓으려던 날 · 곳간 날치(가운데) | 첫 해 곳간 가장 깊은 파임(날치 · 꼭대기 날 → 바닥 날) | 한 해 찬 뒤 버틸 날(날 370 ~ 380) | 빈 날 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const o of out) console.log(`| ${o.name} | ${o.n} | ${o.nW} | ${Object.entries(o.bySeason).map(([s, x]) => KO[s] + ' ' + x).join(' · ') || '—'} | ${o.first != null ? o.first + ' · ' + o.firstDate.month + '월' : '—'} | ${o.N0} · ${f1(o.fd0)} | ${f1(o.early)} | ${f1(o.needPre)} · ${f1(o.fdPre)} | ${f1(o.dd)}(${o.pkD} → ${o.trD}) | ${f1(o.learned)} | ${o.emptyD == null ? '' : o.emptyD} |`);
