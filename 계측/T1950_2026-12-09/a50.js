// a50.js <dir> <tag...> — 서버 판 한 줄씩: 사람 · 굶어 죽음 · 빈 · 여섯 마을 사람 · 여섯 석기 쥔 몫 · 여섯이 내준 연장 · 여섯 농부 1인 먹을 것 · (도적) 약탈 · 피살
const fs = require('fs'); const [dir, ...tags] = process.argv.slice(2); const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'];
const pick = (pre) => fs.readdirSync(dir).find((x) => x.startsWith(pre) && !x.endsWith('err'));
console.log('| 판 | 사람 | 굶어 죽음 | 빈 마을 | 여섯 마을 사람(9 · 10 · 14 · 15 · 18 · 20) | 여섯 석기 쥔 몫(1 ~ 400) | 여섯이 내준 연장 | 여섯 농부 1인 먹을 것 | 여섯에 실려 온 먹을 것 | 약탈 · 행상 피살 |'); console.log('|' + '---|'.repeat(10));
for (const t of tags) { const txt = fs.readFileSync(dir + '/' + t + '.txt', 'utf8'); const d = (txt.match(/\/tmp\/sbc-[A-Za-z0-9]+/) || [])[0]; const seed = (txt.match(/— (\d+):400일/) || [])[1];
  const s = JSON.parse(fs.readFileSync(`${d}/sbc-${seed}.json`)); const fd = JSON.parse(fs.readFileSync(`${d}/sbc-${seed}.fd-deaths.json`)).fdDeadTot; const last = s.rows[s.rows.length - 1];
  const emp = s.names.filter((n, k) => last[1][k] === 0).map((n) => { let z = null; for (const r of s.rows) if (r[1][s.names.indexOf(n)] === 0 && z == null) z = r[0]; return n + (z != null ? ' 날 ' + z : ''); });
  const sv = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.srv.'))); const ev = JSON.parse(fs.readFileSync(dir + '/' + pick(t + '.e.')));
  let a = 0, n = 0, fa = 0, ff = 0; for (const [dd, R] of sv.D) for (const nm of SIX) { const x = R[sv.names.indexOf(nm)]; if (x[0] && x[2]) { a += x[3] * x[2]; n += x[2]; } if (x[0]) { fa += x[1]; ff += x[8]; } }
  const tq = ev.EV.filter((e) => ({ tool: 1, bronze_tool: 1, iron_tool: 1 })[e[4]] && SIX.includes(e[3])).reduce((q, e) => q + e[5], 0);
  const af = ev.ARR.filter((x) => SIX.includes(x[3])).reduce((q, x) => q + x[4], 0);
  let raid = '—'; try { const L = fs.readFileSync(`${d}/sbc-${seed}.t1901.jsonl`, 'utf8').trim().split('\n'); const o = JSON.parse(L[L.length - 1]); raid = JSON.stringify(o).slice(0, 0) + (o.raids ?? o.raidTot ?? '?') + ' · ' + (o.tradersKilled ?? o.killed ?? '?'); } catch (e) {}
  console.log(`| ${t} | ${last[1].reduce((p, q) => p + q, 0).toLocaleString()} | ${fd} | ${emp.length}${emp.length ? '(' + emp.join(' · ') + ')' : ''} | ${SIX.map((nm) => last[1][s.names.indexOf(nm)]).join(' · ')} | ${(100 * a / n).toFixed(0)} % | ${tq.toFixed(0)} | ${(ff / fa).toFixed(2)} | ${af.toFixed(0)} | ${raid} |`); }
