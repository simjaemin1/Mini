// an84.js <o84 파일> [표 마을 쉼표] — 연장 장부 표(구간 1 ~ 100 · 101 ~ 250 · 251 ~ 400). 옛 판(subs · rot 칸 없음)은 나머지를 생활 쓰임 + 썩음으로.
const fs = require('fs'); const [F, VS] = process.argv.slice(2); const j = JSON.parse(fs.readFileSync(F)); const c = j.cols; const ix = (n) => c.indexOf(n); const has = (n) => ix(n) >= 0;
const g = (r, n) => has(n) ? (r[ix(n)] || 0) : 0;
const W = [[1, 100], [101, 250], [251, 400]];
const sumW = (k, a, b, fn) => { let s = 0, n = 0; for (const [d, R] of j.D) if (d >= a && d <= b && d > 1) { const r = R[k]; if (r && r.length > 5) { s += fn(r, R, d); n++; } } return [s, n]; };
const vill = VS ? VS.split(',') : j.names.filter((n) => /^농촌/.test(n));
const fmt = (x) => (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1));
console.log('| 마을 | 구간 | 석공 만듦(곳간에 든 것 · 손수 포함) | 쓰임 닳음 + 삭음 | 생활 쓰임 + 썩음 | 남이 사 감(캐러밴 · 바구니) | 제 캐러밴 · 바구니 실어 나감 | 들어옴(남이 실어 옴 · 되사 옴 · 금고) | 끝 곳간 | 도구 쓰는 이(평균) | 석공(평균) | 도구 < 일꾼 날 | 밭 곱(석기 몫 × 품질 + 맨손) | 만듦 ÷ 닳음 | 사 감 ÷ 만듦 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const tot = {};
for (const n of vill) { const k = j.names.indexOf(n); if (k < 0) continue;
  for (const [a, b] of W) {
    let made = 0, wear = 0, sr = 0, sold = 0, out = 0, inn = 0, td = 0, ma = 0, short = 0, fm = 0, nd = 0, resid = 0;
    let prevTool = null;
    for (let i = 0; i < j.D.length; i++) { const [d, R] = j.D[i]; if (d < a || d > b) continue; const r = R[k]; if (!r || r.length < 5) continue;
      const mk = g(r, 'madeNet') + g(r, 'self'), we = g(r, 'wear') + g(r, 'decay'), so = g(r, 'cSold') + g(r, 'bSold'), ou = g(r, 'cOut') + g(r, 'bOut') + g(r, 'tax'), ii = g(r, 'cIn') + g(r, 'cIn1') + g(r, 'bIn') + g(r, 'cBack') + g(r, 'vault');
      let s2 = g(r, 'subs') + g(r, 'rot');
      if (!has('subs') && i > 0) { const p = j.D[i - 1][1][k]; if (p && p.length > 5) { const dl = r[ix('tool')] - p[ix('tool')]; s2 = -(dl - (mk - we - so - ou + ii)); } }
      if (d > 1) { made += mk; wear += we; sr += s2; sold += so; out += ou; inn += ii; }
      td += r[ix('toolDeps')]; ma += r[ix('mason')]; nd++; const sh = r[ix('toolShare')]; if (sh != null && sh < 1) short++; const q = r[ix('toolQ')] || 1.4; fm += sh == null ? 1 : (sh * q + (1 - sh) * 0.25); }
    const end = (() => { let e = null; for (const [d, R] of j.D) if (d <= b && R[k] && R[k].length > 5) e = R[k][ix('tool')]; return e; })();
    const t = tot[a] || (tot[a] = { made: 0, wear: 0, sr: 0, sold: 0, out: 0, inn: 0, short: 0, n: 0, ratio: [], sm: [] });
    Object.assign(t, { made: t.made + made, wear: t.wear + wear, sr: t.sr + sr, sold: t.sold + sold, out: t.out + out, inn: t.inn + inn, short: t.short + short, n: t.n + 1 }); t.ratio.push([made / Math.max(1e-9, wear + sr), n]); t.sm.push([made > 0 ? sold / made : null, n]);
    console.log(`| ${n} | ${a} ~ ${b} | ${fmt(made)} | ${fmt(wear)} | ${fmt(sr)} | ${fmt(sold)} | ${fmt(out)} | ${fmt(inn)} | ${end == null ? '–' : end.toFixed(1)} | ${(td / nd).toFixed(1)} | ${(ma / nd).toFixed(1)} | ${short} | ${(fm / nd).toFixed(2)} | ${(made / Math.max(1e-9, wear + sr)).toFixed(2)} | ${made > 0 ? (sold / made).toFixed(2) : '–'} |`); } }
console.log('\n| 구간 | 마을 | 만듦 합 | 닳음 합(쓰임 · 삭음 · 생활 · 썩음) | 남이 사 감 합 | 실어 나감 합 | 들어옴 합 | 도구 < 일꾼 마을 · 날 | 만듦 ÷ 닳음 가운데 | 사 감 ÷ 만듦 가운데 · 가장 큰 마을 |\n|---|---|---|---|---|---|---|---|---|---|');
const med = (a) => { const x = a.filter((q) => q[0] != null && isFinite(q[0])).sort((p, q) => p[0] - q[0]); return x.length ? x[Math.floor(x.length / 2)][0] : null; };
for (const [a, t] of Object.entries(tot)) { const mx = t.sm.filter((q) => q[0] != null).sort((p, q) => q[0] - p[0])[0];
  console.log(`| ${a} ~ | ${t.n} | ${fmt(t.made)} | ${fmt(t.wear + t.sr)} | ${fmt(t.sold)} | ${fmt(t.out)} | ${fmt(t.inn)} | ${t.short} | ${med(t.ratio).toFixed(2)} | ${med(t.sm) != null ? med(t.sm).toFixed(2) : '–'} · ${mx ? mx[1] + ' ' + mx[0].toFixed(2) : '–'} |`); }
