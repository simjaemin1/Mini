// a64.js <dir> <tag...> — T1964 한 판 한 줄: 세계 사람 · 굶어 죽음 · 빈 · 여섯 날 400 사람 · 여섯 농부 1인 먹을 것(먹을 것 + 0.72 × 곡식 = 랩 T1937 자 · 괄호 = 먹을 것만) · 물가 농촌(여섯 밖 농촌 열여섯) 날 400 사람 · 세계 쌀 값(날 1 ~ 400 가운데의 평균) · 여섯 내준 ÷ 만든 연장
const fs = require('fs'); const [dir, ...tags] = process.argv.slice(2);
const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'];
const TL = { tool: 1, bronze_tool: 1, iron_tool: 1 };
const pick = (pre) => fs.readdirSync(dir).find((x) => x.startsWith(pre) && !x.endsWith('err') && !x.endsWith('.gz'));
const rows = [];
for (const t of tags) { const txt = fs.readFileSync(dir + '/' + t + '.txt', 'utf8'); const d = (txt.match(/\/tmp\/sbc-[A-Za-z0-9]+/) || [])[0]; const seed = (txt.match(/— (\d+):400일/) || [])[1];
  const dd = fs.existsSync(dir + "/sbc/" + t) ? dir + "/sbc/" + t : d; const s = JSON.parse(fs.readFileSync(`${dd}/sbc-${seed}.json`)); const fd = JSON.parse(fs.readFileSync(`${dd}/sbc-${seed}.fd-deaths.json`)).fdDeadTot; const last = s.rows[s.rows.length - 1];
  const emp = s.names.filter((n, k) => last[1][k] === 0).map((n) => { let z = null; for (const r of s.rows) if (r[1][s.names.indexOf(n)] === 0 && z == null) z = r[0]; return n + ' 날 ' + z; });
  const S = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.srv.'))), E = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.e.')));
  const WAT = s.names.filter((n) => /^농촌/.test(n) && !SIX.includes(n));
  const pop = (vs) => vs.reduce((q, v) => q + last[1][s.names.indexOf(v)], 0);
  let fa = 0, ff = 0, fg = 0, made = 0; for (const v of SIX) { const i = S.names.indexOf(v); let prev = null;
    for (const [dd, R] of S.D) { const x = R[i]; if (x[0]) { fa += x[1]; ff += x[8]; fg += x[9] || 0; }
      if (prev && prev[0]) { const wear = Math.min(prev[4], 0.02 * prev[1] + 0.01 * (prev[2] - prev[1])); made += Math.max(0, x[4] - prev[4] + wear); } prev = x; } }
  const out = E.EV.filter((e) => TL[e[4]] && SIX.includes(e[3])).reduce((q, e) => q + e[5], 0), inn = E.EV.filter((e) => TL[e[4]] && SIX.includes(e[2])).reduce((q, e) => q + e[5], 0);
  const madeAdj = made + out - inn; const rp = S.D.map((r) => r[2]).filter((x) => x != null); const rice = rp.length ? rp.reduce((p, q) => p + q, 0) / rp.length : null;
  const fake = fs.existsSync(dir + '/' + t + '.fake') ? fs.readFileSync(dir + '/' + t + '.fake', 'utf8').trim() : '';
  rows.push({ t, seed, pop: last[1].reduce((p, q) => p + q, 0), fd, empty: emp.length, emp: emp.join(' · '), six: pop(SIX), fe: fa ? (ff + 0.72 * fg) / fa : null, feF: fa ? ff / fa : null, wat: pop(WAT), rice, pm: madeAdj > 0 ? out / madeAdj : null, fake, grainCol: S.cols.includes('farmerGrain') });
}
console.log(JSON.stringify(rows));
