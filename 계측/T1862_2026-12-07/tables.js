// T1862 표 1 · 2: node tables.js <끔 people> <가짜 people> <넣은 날>
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
const [fo, fn, inj] = process.argv.slice(2);
const O = rd(fo), N = rd(fn); const C = O[0].cols, ix = (k) => C.indexOf(k);
const om = new Map(O.slice(1).map((r) => [r.d, r.r])), nm = new Map(N.slice(1).map((r) => [r.d, r.r]));
const days = [...om.keys()].filter((d) => nm.has(d)).sort((a, b) => a - b);
const tier = (s) => s == null ? null : (s >= 1 ? 1 : (s >= 0.5 ? 0.5 : 0.15));
const CH = [['곳간', 'food'], ['fe/N', 'feN'], ['slack', 'slack'], ['built', 'built'], ['housing', 'housing'], ['집 칸', 'cells'], ['침대', 'beds'], ['hcap', 'hcap'], ['gated', 'gated'], ['출생', 'born'], ['사람', 'n']];
const firstOf = (v, k) => { for (const d of days) { const a = om.get(d)[v], b = nm.get(d)[v]; if (!a || !b) continue; if (a[ix(k)] !== b[ix(k)]) return d; } return null; };
const vills = Object.keys(om.get(days[0]));
const bornFirst = vills.map((v) => ({ v, d: firstOf(v, 'born') })).filter((x) => x.d != null).sort((a, b) => a.d - b.d);
const pick = ['어촌1', ...bornFirst.filter((x) => x.v !== '어촌1').slice(0, 5).map((x) => x.v)];
console.log(`## 표 1 — 첫 갈림 사슬(끔 ↔ 가짜 일 · 넣은 날 ${inj})\n`);
console.log('| 마을 | ' + CH.map((c) => c[0]).join(' | ') + ' | 갈래 |'); console.log('|---|' + CH.map(() => '---|').join('') + '---|');
for (const v of pick) {
  const f = {}; for (const [, k] of CH) f[k] = firstOf(v, k);
  // 갈래: 출생(또는 gated) 갈림 날 앞 · 같은 날까지 침대(집 칸)가 먼저 갈렸고 slack 단은 그때까지 같으면 ㉠ · slack 단이 먼저 갈렸으면 ㉡
  const gd = Math.min(f.gated ?? 1e9, f.born ?? 1e9);
  let tierD = null; for (const d of days) { const a = om.get(d)[v], b = nm.get(d)[v]; if (!a || !b) continue; if (tier(a[ix('slack')]) !== tier(b[ix('slack')])) { tierD = d; break; } }
  // 갈래(hcap 이 처음 갈린 날 hD 에서): 그날 어느 팔이든 hcap = 침대(침대에 막힘)이면 ㉠ · 아니면(hcap = housing) 그날까지 slack 단이 갈렸으면 ㉡ · 그 밖(단은 같고 built 만 — 사람 수 · 목표 틈 · 노후) = 다른 것
  const hD = f.hcap; let lab = '다른 것';
  if (hD != null) { const a = om.get(hD)[v], b = nm.get(hD)[v]; const bedLim = (x) => x[ix('beds')] != null && x[ix('hcap')] >= x[ix('beds')] - 1e-9;
    if (bedLim(a) || bedLim(b)) lab = '㉠ 침대 계단'; else if (tierD != null && tierD <= hD) lab = '㉡ slack 단'; else lab = '다른 것(단 같고 built 차 — 사람 수 · 목표 틈)'; }
  console.log(`| ${v} | ` + CH.map(([, k]) => f[k] ?? '-').join(' | ') + ` | ${lab}(단 차 ${tierD ?? '-'}) |`);
}
// 어촌1 날 55 ~ 62 상세
console.log('\n어촌1 날 54 ~ 62(끔 / 가짜 일): 사람 · feN · slack · built · housing · 집 칸 · 침대 · hcap · gated · 출생');
for (const d of days.filter((d) => d >= 54 && d <= 62)) { const a = om.get(d)['어촌1'], b = nm.get(d)['어촌1']; const f = (k) => a[ix(k)] === b[ix(k)] ? a[ix(k)] : a[ix(k)] + '/' + b[ix(k)]; console.log(`  ${d}: ${['n', 'feN', 'slack', 'built', 'housing', 'cells', 'beds', 'hcap', 'gated', 'born'].map(f).join(' · ')}`); }
// 표 2 — 끔 판
let tot = 0, gated = 0, t = { 0.15: 0, 0.5: 0, 1: 0, none: 0 }, tchg = 0, near = 0, rise = 0, riseBed = 0, riseHouse = 0, gated50 = 0, tot50 = 0;
const prev = {};
for (const d of days) { const R = om.get(d); for (const v in R) { const x = R[v]; tot++; if (x[ix('gated')]) gated++; if (d >= 50) { tot50++; if (x[ix('gated')]) gated50++; }
  const s = tier(x[ix('slack')]); if (s == null) t.none++; else t[s]++;
  const fe = x[ix('feN')]; if (fe != null && (Math.abs(fe - 25) <= 2.5 || Math.abs(fe - 40) <= 4)) near++;
  const p = prev[v]; if (p) { if (s != null && tier(p[ix('slack')]) != null && s !== tier(p[ix('slack')])) tchg++;
    if (x[ix('hcap')] > p[ix('hcap')] + 1e-9) { rise++; if (x[ix('beds')] > p[ix('beds')] && p[ix('hcap')] >= p[ix('beds')] - 1e-9) riseBed++; else riseHouse++; } }
  prev[v] = x; } }
const P = (a) => (a / tot * 100).toFixed(1) + ' %';
console.log(`\n## 표 2 — 끔 판이 계단에 붙은 몫(${fo.split('/').pop()} · ${vills.length}마을 × ${days.length}날 = ${tot} 마을-날)\n`);
console.log(`| 칸 | 값 |\n|---|---|`);
console.log(`| gated 마을-날 | ${P(gated)} (날 50 뒤 ${(gated50 / tot50 * 100).toFixed(1)} %) |`);
console.log(`| slack 단 0.15 · 0.5 · 1.0 · 안 지음(집 다 참) | ${P(t[0.15])} · ${P(t[0.5])} · ${P(t[1])} · ${P(t.none)} |`);
console.log(`| 앞날과 slack 단이 바뀐 마을-날 | ${tchg} |`);
console.log(`| fe/N 이 25 · 40 의 ± 10 % 안 | ${P(near)} |`);
console.log(`| hcap 이 오른 마을-날 | ${rise} — 침대 계단(어제 hcap = 어제 침대 · 오늘 침대 오름) ${riseBed} (${(riseBed / rise * 100).toFixed(1)} %) · housing 자람 ${riseHouse} |`);
