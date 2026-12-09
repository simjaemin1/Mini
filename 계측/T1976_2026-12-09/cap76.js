// cap76.js <dir> <tag...> — 연장 천장 표(0.72 세계 · 여섯 마을): 돌 연장 쥔 몫 · 만든 ÷ 닳은 · 내준 몫(찾아온 캐러밴 되사 감 / 제 원정 짐) · 연장 값 ÷ 쓰는 값 · 농부 1인 지금 → 다 쥐면
const fs = require('fs'); const [dir, ...tags] = process.argv.slice(2);
const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20']; const TL = { tool: 1, bronze_tool: 1, iron_tool: 1 };
const pick = (pre) => fs.readdirSync(dir).find((x) => x.startsWith(pre) && !x.endsWith('err') && !x.endsWith('.gz'));
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((p, q) => p - q); return b.length ? b[b.length >> 1] : null; };
for (const t of tags) { const S = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.srv.'))), E = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.e.')));
  console.log(`\n### ${t}\n\n| 마을 | 돌 연장 쥔 몫 | 석기 품질 | 만든 ÷ 닳은 | 내준 ÷ 만든(찾아온 캐러밴) | 내준 ÷ 만든(제 원정 짐) | 사 온 ÷ 만든 | 연장 값 ÷ 쓰는 값(가운데) | 농부 1인 지금 | 다 쥐면 |`); console.log('|' + '---|'.repeat(10));
  let TF = 0, TE = 0, TU = 0, TS = 0, TN = 0;
  for (const v of SIX) { const i = S.names.indexOf(v); let a = 0, n = 0, qs = 0, qn = 0, fa = 0, ff = 0, fg = 0, wear = 0, made = 0, prev = null;
    for (const [dd, R] of S.D) { const x = R[i]; if (x[0]) { if (x[2]) { a += x[3] * x[2]; n += x[2]; } if (x[7] != null) { qs += x[7] * x[1]; qn += x[1]; } fa += x[1]; ff += x[8]; fg += x[9] || 0; }
      if (prev && prev[0]) { const w = Math.min(prev[4], 0.02 * prev[1] + 0.01 * (prev[2] - prev[1])); wear += w; made += Math.max(0, x[4] - prev[4] + w); } prev = x; }
    const vis = E.EV.filter((e) => TL[e[4]] && e[3] === v).reduce((q, e) => q + e[5], 0), inn = E.EV.filter((e) => TL[e[4]] && e[2] === v).reduce((q, e) => q + e[5], 0);
    const own = E.ARR.filter((x) => x[2] === v && x.length > 6).reduce((q, x) => q + x[6], 0);
    const mk = made + vis + own - inn; const s = a / n, q = qs / qn, fe = (ff + 0.72 * fg) / fa;
    const pu = med(E.EV.filter((e) => TL[e[4]] && e[3] === v && e[17] && e[18]).map((e) => { const [pt, pf] = e[17], [fert, tq] = e[18]; const use = 50 * fert * 0.4 * Math.max(0, 1 - 0.25 / (tq || 1.4)); return pf > 0 && use > 0 ? (pt / pf) / use : null; }));
    const full = fe / (s * q + (1 - s) * 0.25) * q; TF += fa; TE += fe * fa; TU += full * fa; TS += a; TN += n;
    console.log(`| ${v} | ${(100 * s).toFixed(0)} % | ${q.toFixed(2)} | ${wear ? (mk / wear).toFixed(2) : '—'} | ${mk ? (vis / mk).toFixed(2) : '—'} | ${mk ? (own / mk).toFixed(2) : '—'} | ${mk ? (inn / mk).toFixed(2) : '—'} | ${pu != null ? '1 / ' + (1 / pu).toFixed(0) : '—'} | ${fe.toFixed(2)} | ${full.toFixed(2)} |`); }
  console.log(`| 여섯(농부-날 무게) | ${(100 * TS / TN).toFixed(0)} % | | | | | | | ${(TE / TF).toFixed(2)} | ${(TU / TF).toFixed(2)} |`); }
