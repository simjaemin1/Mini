// a41.js — T1941 표: node a41.js arms | ledger <json> | floor36 <json> <log>
const fs = require('fs'); const [mode, f, lg] = process.argv.slice(2);
const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'], WAT = ['농촌7', '농촌11', '농촌8'], OTH = ['농촌16', '농촌3', '임업6'];
const C = { N: 0, farmer: 1, toolDeps: 2, toolShare: 3, tool: 4, stone: 5, mason: 6, forager: 7, toolQ: 8, toolMade: 9, pr: 10, ff: 11, fp: 12, gp: 13, fd: 14 };
const L = (p) => JSON.parse(fs.readFileSync(p));
const pf = (j, vs, d0, d1) => { let fa = 0, fe = 0; for (const [d, R] of j.D) { if (d < d0 || d > d1) continue; for (const nm of vs) { const x = R[j.names.indexOf(nm)]; fa += x[C.farmer]; fe += x[C.ff] + 0.72 * x[C.gp]; } } return fa ? fe / fa : null; };
const sh = (j, vs, d0, d1) => { let a = 0, n = 0; for (const [d, R] of j.D) { if (d < d0 || d > d1) continue; for (const nm of vs) { const x = R[j.names.indexOf(nm)]; if (x[C.toolDeps]) { a += x[C.toolShare] * x[C.toolDeps]; n += x[C.toolDeps]; } } } return n ? a / n : null; };
if (mode === 'arms') {
  const rows = []; for (const a of ['off', 'f72', 'tb', 'tbf']) for (const s of [1020, 7, 42]) { const p = `/home/user/t1941/${a}-${s}.json`; if (!fs.existsSync(p)) continue; const j = L(p); const last = j.D[j.D.length - 1][1];
    const N = last.reduce((t, x) => t + x[C.N], 0), fd = last.reduce((t, x) => t + x[C.fd], 0), emp = last.filter((x) => !x[C.N]).length; const six = SIX.reduce((t, nm) => t + last[j.names.indexOf(nm)][C.N], 0);
    const perV = SIX.map((nm) => pf(j, [nm], 1, 800).toFixed(2)).join(' · ');
    rows.push(`| ${a} | ${s} | ${N.toLocaleString()} | ${fd} | ${emp} | ${six} | ${pf(j, SIX, 1, 800).toFixed(2)} | ${pf(j, SIX, 366, 800).toFixed(2)} | ${perV} | ${pf(j, WAT, 1, 800).toFixed(2)} | ${(sh(j, SIX, 1, 800) * 100).toFixed(0)} % |`); }
  console.log('| 팔 | 시드 | 사람(날 800) | 굶어 죽음 | 빈 마을 | 여섯 마을 사람 | 여섯 농부 1인 FE(1~800) | (366~800) | 마을별(9 · 10 · 14 · 15 · 18 · 20) | 물가 셋 농부 1인 FE | 여섯 석기 쥔 몫(장부) |'); console.log('|---|---|---|---|---|---|---|---|---|---|---|'); rows.forEach((r) => console.log(r));
}
if (mode === 'ledger') { const j = L(f); const B = [['첫해', 1, 365], ['둘째 해 앞', 366, 547], ['둘째 해 뒤', 548, 730], ['731~800', 731, 800]];
  console.log('| 마을 | 때 | 사람 | 농부 | 석기 쥔 몫 | 도구 재고 | 제 석공이 만든 도구 | 사 온 도구(쇠 · 청동 포함) | 사 온 돌 | 돌 재고 | 석공 | 채집꾼 | 석기 품질 | 도구 값 ÷ 가운데 | 판 것 → 사 온 것(위 셋) |'); console.log('|' + '---|'.repeat(15));
  for (const nm of SIX.concat(WAT, OTH)) { const i = j.names.indexOf(nm); for (const [bn, d0, d1] of B) { let n = 0; const s = new Array(15).fill(0); let pn = 0, ps = 0, tsN = 0, ts = 0; const io = {}, oo = {};
      for (const [d, R, fl] of j.D) { if (d < d0 || d > d1) continue; const x = R[i]; n++; for (const k of [0, 1, 4, 5, 6, 7, 8]) s[k] += x[k] || 0; s[9] += x[9]; if (x[C.toolShare] != null) { ts += x[C.toolShare]; tsN++; } if (x[C.pr] != null) { ps += x[C.pr]; pn++; }
        const o = fl[nm] || {}; for (const k in o) { const [w, r] = k.split(':'); (w === 'in' ? io : oo)[r] = (w === 'in' ? io : oo)[r] || 0; (w === 'in' ? io : oo)[r] += o[k]; } }
      const tin = (io.tool || 0) + (io.iron_tool || 0) + (io.bronze_tool || 0); const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r, a]) => `${r} ${a.toFixed(0)}`).join(', ');
      console.log(`| ${nm} | ${bn} | ${(s[0] / n).toFixed(0)} | ${(s[1] / n).toFixed(0)} | ${tsN ? (ts / tsN * 100).toFixed(0) + ' %' : '—'} | ${(s[4] / n).toFixed(1)} | ${s[9].toFixed(1)} | ${tin.toFixed(1)} | ${(io.stone || 0).toFixed(1)} | ${(s[5] / n).toFixed(1)} | ${(s[6] / n).toFixed(1)} | ${(s[7] / n).toFixed(1)} | ${(s[8] / n).toFixed(2)} | ${pn ? (ps / pn).toFixed(2) : '—'} | ${top(oo) || '—'} → ${top(io) || '—'} |`); } } }
if (mode === 'floor36') { const j = L(f); const fl = fs.readFileSync(lg, 'utf8').split('\n').filter((l) => /^\s{2}\S+\s+0\.25\s/.test(l)).map((l) => l.trim().split(/\s+/)[0]);
  const rows = []; for (const nm of fl) { const i = j.names.indexOf(nm); let ts = 0, tn = 0, ma = 0, fo = 0, td = 0, made = 0, n = 0, pr = 0, pn = 0, tin = 0, sin = 0, tst = 0, fa = 0; const oo = {};
    for (const [d, R, F] of j.D) { const x = R[i]; n++; if (x[3] != null) { ts += x[3] * x[2]; tn += x[2]; } ma += x[6]; fo += x[7]; fa += x[1]; made += x[9]; tst += x[4]; if (x[10] != null) { pr += x[10]; pn++; } const o = F[nm] || {}; tin += (o['in:tool'] || 0) + (o['in:iron_tool'] || 0) + (o['in:bronze_tool'] || 0); sin += o['in:stone'] || 0; for (const k in o) if (k.startsWith('out:')) oo[k.slice(4)] = (oo[k.slice(4)] || 0) + o[k]; }
    const outTot = Object.values(oo).reduce((a, b) => a + b, 0); const sh = ts / tn; const madePer = made / (fa / n) ; const cause = sh >= 0.6 ? '—' : (made / n < 0.05 * fa / n ? '만들 사람' : (tin < made * 0.1 && outTot < 50 * 8 ? '살 것' : '?'));
    rows.push([nm, sh, fa / n, ma / n, fo / n, made / 800, tin / 800, sin / 800, tst / n, pn ? pr / pn : null, outTot / 800]); }
  rows.sort((a, b) => a[1] - b[1]); console.log(`석기 쥔 몫 60 % 아래: ${rows.filter((r) => r[1] < 0.6).length} / ${rows.length}`);
  console.log('| 마을 | 석기 쥔 몫(날 1~800) | 농부 | 석공 | 채집꾼 | 하루 만든 도구 | 하루 사 온 도구 | 하루 사 온 돌 | 도구 재고 | 도구 값 ÷ 가운데 | 하루 판 낱(모든 품목) |'); console.log('|' + '---|'.repeat(11));
  for (const r of rows) console.log(`| ${r[0]} | ${(r[1] * 100).toFixed(0)} % | ${r[2].toFixed(0)} | ${r[3].toFixed(1)} | ${r[4].toFixed(1)} | ${r[5].toFixed(2)} | ${r[6].toFixed(3)} | ${r[7].toFixed(2)} | ${r[8].toFixed(1)} | ${r[9] == null ? '—' : r[9].toFixed(2)} | ${r[10].toFixed(1)} |`); }
