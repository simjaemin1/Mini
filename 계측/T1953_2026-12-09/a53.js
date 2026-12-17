// a53.js <dir> <tag...> — 새 세계 마을 줄(여섯 · 물가 셋 · 농촌6 · 11) + 세계 합
const fs = require('fs'); const [dir, ...tags] = process.argv.slice(2);
const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'], WAT = ['농촌7', '농촌11', '농촌8'], V = SIX.concat(WAT, ['농촌6']);
const TL = { tool: 1, bronze_tool: 1, iron_tool: 1 };
const pick = (pre) => fs.readdirSync(dir).find((x) => x.startsWith(pre) && !x.endsWith('err'));
for (const t of tags) { const txt = fs.readFileSync(dir + '/' + t + '.txt', 'utf8'); const d = (txt.match(/\/tmp\/sbc-[A-Za-z0-9]+/) || [])[0]; const seed = (txt.match(/— (\d+):400일/) || [])[1];
  const s = JSON.parse(fs.readFileSync(`${d}/sbc-${seed}.json`)); const fd = JSON.parse(fs.readFileSync(`${d}/sbc-${seed}.fd-deaths.json`)).fdDeadTot; const last = s.rows[s.rows.length - 1];
  const emp = s.names.filter((n, k) => last[1][k] === 0).map((n) => { let z = null; for (const r of s.rows) if (r[1][s.names.indexOf(n)] === 0 && z == null) z = r[0]; return n + ' 날 ' + z; });
  const S = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.srv.'))), E = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.e.')));
  console.log(`\n### ${t}: 사람 ${last[1].reduce((p, q) => p + q, 0).toLocaleString()} · 굶어 죽음 ${fd} · 빈 ${emp.length}${emp.length ? '(' + emp.join(' · ') + ')' : ''}\n`);
  console.log('| 마을 | 날 400 사람 | 석기 쥔 몫(1 ~ 400) | 농부 1인 먹을 것 | 내준 연장 | 만든 연장(어림) | 내준 ÷ 만든 | 실려 온 먹을 것 | 석공(1-100 · 101-200 · 201-300 · 301-400) |'); console.log('|' + '---|'.repeat(9));
  const tot = (vs) => vs; for (const nm of V.concat([['여섯 합', SIX]])) { const vs = Array.isArray(nm) ? nm[1] : [nm], lab = Array.isArray(nm) ? nm[0] : nm;
    let a = 0, n = 0, fa = 0, ff = 0, made = 0; const ma = [0, 0, 0, 0], mn = [0, 0, 0, 0];
    for (const v of vs) { const i = S.names.indexOf(v); let prev = null;
      for (const [dd, R] of S.D) { const x = R[i]; const b = Math.min(3, ((dd - 1) / 100) | 0); if (x[0]) { ma[b] += x[6]; mn[b]++; if (x[2]) { a += x[3] * x[2]; n += x[2]; } fa += x[1]; ff += x[8]; }
        if (prev && prev[0]) { const wear = Math.min(prev[4], 0.02 * prev[1] + 0.01 * (prev[2] - prev[1])); made += Math.max(0, x[4] - prev[4] + wear); } prev = x; } }
    const out = E.EV.filter((e) => TL[e[4]] && vs.includes(e[3])).reduce((q, e) => q + e[5], 0), inn = E.EV.filter((e) => TL[e[4]] && vs.includes(e[2])).reduce((q, e) => q + e[5], 0);
    const af = E.ARR.filter((x) => vs.includes(x[3])).reduce((q, x) => q + x[4], 0);
    const madeAdj = made + out - inn;   // 곳간 늘어남 + 닳음(곳간 안) + 내준 − 사 온
    console.log(`| ${lab} | ${vs.reduce((q, v) => q + last[1][s.names.indexOf(v)], 0)} | ${n ? (100 * a / n).toFixed(0) + ' %' : '—'} | ${fa ? (ff / fa).toFixed(2) : '—'} | ${out.toFixed(0)} | ${madeAdj.toFixed(0)} | ${madeAdj > 0 ? (out / madeAdj).toFixed(2) : '—'} | ${af.toFixed(0)} | ${ma.map((m, k) => mn[k] ? (m / mn[k] * (vs.length)).toFixed(1) : '—').join(' · ')} |`); } }
