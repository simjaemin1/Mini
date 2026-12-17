// sum114.js 라벨=tag … — 사람 400 · 굶어 · 빈 · 갑옷장이 · 대장장이 수(1–400 평균)와 낸 것 0 % · 전사 · 검 · 갑옷 든 몫 · 싸움 죽음
const fs = require('fs');
console.log('| 판 | 사람 날 400 | 굶어 죽음 | 빈 | 갑옷장이 평균 · 낸 것 0 | 대장장이 평균 · 낸 것 0 | 전사 평균 · 검 든 몫 · 갑옷 든 몫 | 싸움 죽음 | 갑옷 만든 것 · 대장장이가 부은 무기 |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [l, t] = a.split('=');
  const f = fs.readdirSync('out').find((x) => x.startsWith(t + '.o109.')); const j = JSON.parse(fs.readFileSync('out/' + f)); const c = j.cols, ix = (n) => c.indexOf(n), J = ix('j9');
  const d = 'out/sbc/' + t + '/'; const sf = fs.readdirSync(d).find((x) => /^sbc-\d+\.json$/.test(x)); const S = JSON.parse(fs.readFileSync(d + sf)); const fd = JSON.parse(fs.readFileSync(d + sf.replace('.json', '.fd-deaths.json'))).fdDeadTot;
  const last = S.rows[S.rows.length - 1]; const pop = last[1].reduce((s, x) => s + x, 0);
  let n = 0, sm = 0, smI = 0, ar = 0, arI = 0, w = 0, sa = 0, aa = 0, arM = 0, smO = 0;
  for (const [dd, R] of j.D) { n++; for (const v of R) { if (!v) continue; const x = v[J] || {}; sm += x.smN || 0; smI += x.smIdle || 0; ar += x.arN || 0; arI += x.arIdle || 0; arM += x.arMade || 0; for (const k in (x.smOut || {})) smO += x.smOut[k]; const W = v[ix('warrior')] || 0; w += W; sa += Math.min(W, v[ix('swordStock')] || 0); aa += Math.min(W, v[ix('armor')] || 0); } }
  const p = (x, y) => y ? (100 * x / y).toFixed(0) + ' %' : '–';
  console.log(`| ${l} (날 ${last[0]}) | ${pop.toLocaleString('en')} | ${fd} | ${S.empty} | ${(ar / n).toFixed(1)} · ${p(arI, ar)} | ${(sm / n).toFixed(1)} · ${p(smI, sm)} | ${(w / n).toFixed(0)} · ${p(sa, w)} · ${p(aa, w)} | ${S.bodyExit && S.bodyExit.died ? S.bodyExit.died.war : '–'} | ${arM.toFixed(0)} · ${smO.toFixed(0)} |`); }
