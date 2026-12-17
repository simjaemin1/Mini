// sum84.js 라벨=out/<tag> ... — ㉵ 표: 사람 날 100/365/400 · 굶어 · 빈 · 떠남 · 농촌 석기 몫 · 밭 곱 · 농부 1인 거둠(구간 1 ~ 100 · 101 ~ 400)
const fs = require('fs'); const DC = require('/home/user/t2062/sim/economy-sim.js').DAILY_FOOD_CONSUMPTION || 1;
console.log('| 판 | 사람 날 100 / 365 / 400 | 굶어 죽음 | 빈 | 떠남 | 농촌 석기 몫(1 ~ 100 · 101 ~ 400) | 밭 곱 | 농부 1인 거둠(하루 · 먹을 것) | 농촌 도구 < 일꾼 마을 · 날 |\n|---|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [l, p] = a.split('='); const dir = p.slice(0, p.lastIndexOf('/')), t = p.slice(p.lastIndexOf('/') + 1);
  const f = fs.readdirSync(dir).find((x) => x.startsWith(t + '.o84.')); const j = JSON.parse(fs.readFileSync(dir + '/' + f)); const c = j.cols; const ix = (n) => c.indexOf(n);
  const sd = dir + '/sbc/' + t; const sf = fs.readdirSync(sd).find((x) => /^sbc-\d+\.json$/.test(x)); const S = JSON.parse(fs.readFileSync(sd + '/' + sf)); const fd = JSON.parse(fs.readFileSync(sd + '/' + sf.replace('.json', '.fd-deaths.json'))).fdDeadTot;
  const pop = (d) => { const r = S.rows.find((x) => x[0] === d); return r ? r[1].reduce((s, x) => s + x, 0) : null; };
  const K = j.names.map((n, i) => /^농촌/.test(n) ? i : -1).filter((i) => i >= 0);
  const agg = (a0, b0) => { let sh = 0, dp = 0, fm = 0, ff = 0, fa = 0, short = 0; for (const [d, R] of j.D) { if (d < a0 || d > b0) continue; for (const k of K) { const r = R[k]; if (!r || r.length < 5) continue; const td = r[ix('toolDeps')], s = r[ix('toolShare')]; if (td > 0 && s != null) { sh += s * td; dp += td; fm += (s * (r[ix('toolQ')] || 1.4) + (1 - s) * 0.25) * td; if (s < 1) short++; } ff += r[ix('ffood')]; fa += r[ix('farmer')]; } } return [dp ? sh / dp : null, dp ? fm / dp : null, fa ? ff / fa : null, short]; };
  const A = agg(1, 100), B = agg(101, 400);
  let emig = null; if (ix('emigTot') >= 0) { const L = j.D[j.D.length - 1][1]; emig = L.reduce((s, r) => s + ((r && r[ix('emigTot')]) || 0), 0); }
  console.log(`| ${l} | ${pop(100)} / ${pop(365)} / ${pop(400)} | ${fd} | ${S.empty}${S.firstEmpty ? '(' + JSON.stringify(S.firstEmpty) + ')' : ''} | ${emig ?? '–'} | ${(100 * A[0]).toFixed(0)} % · ${(100 * B[0]).toFixed(0)} % | ${A[1].toFixed(2)} · ${B[1].toFixed(2)} | ${A[2].toFixed(2)} · ${B[2].toFixed(2)} | ${A[3]} · ${B[3]} |`); }
