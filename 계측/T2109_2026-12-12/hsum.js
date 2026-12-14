// hsum.js 라벨=tag … — 훅 팔 줄: 사람 400 · 굶어 · 빈 · 대장장이 · 갑옷장이(101–400 평균) · 대장장이 낸 것 0 % · 검 든 몫 · 갑옷 든 몫 · 싸움 죽음
const fs = require('fs');
console.log('| 판 | 사람 날 400 | 굶어 죽음 | 빈 | 대장장이(101–400 평균) | 대장장이 낸 것 0 사람-날 | 갑옷장이(평균) | 전사(평균) · 검 든 몫 · 갑옷 든 몫 | 싸움 죽음(몸 · war) | 대장장이 목표(합 평균) |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [l, t] = a.split('=');
  const f = fs.readdirSync('out').find((x) => x.startsWith(t + '.o109.')); const j = JSON.parse(fs.readFileSync('out/' + f)); const c = j.cols, ix = (n) => c.indexOf(n), J = ix('j9');
  const d = 'out/sbc/' + t + '/'; const sf = fs.readdirSync(d).find((x) => /^sbc-\d+\.json$/.test(x)); const S = JSON.parse(fs.readFileSync(d + sf)); const fd = JSON.parse(fs.readFileSync(d + sf.replace('.json', '.fd-deaths.json'))).fdDeadTot;
  const pop = S.rows.find((x) => x[0] === 400)[1].reduce((s, x) => s + x, 0);
  let n = 0, sm = 0, smI = 0, ar = 0, w = 0, sa = 0, aa = 0, smT = 0;
  for (const [dd, R] of j.D) { if (dd < 101 || dd > 400) continue; n++; for (const v of R) { if (!v) continue; const x = v[J] || {}; sm += x.smN || 0; smI += x.smIdle || 0; ar += x.arN || 0; smT += x.smT || 0; const W = v[ix('warrior')] || 0; w += W; sa += Math.min(W, v[ix('swordStock')] || 0); aa += Math.min(W, v[ix('armor')] || 0); } }
  const p = (x, y) => y ? (100 * x / y).toFixed(0) + ' %' : '–';
  console.log(`| ${l} | ${pop} | ${fd} | ${S.empty} | ${(sm / n).toFixed(1)} | ${p(smI, sm)} | ${(ar / n).toFixed(1)} | ${(w / n).toFixed(0)} · ${p(sa, w)} · ${p(aa, w)} | ${S.bodyExit && S.bodyExit.died ? S.bodyExit.died.war : '–'} | ${(smT / n).toFixed(1)} |`); }
