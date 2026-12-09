'use strict';
// T1906 서버 부팅 표 — node srv06.js <off.jsonl> <d.jsonl>
const fs = require('fs');
const rd = (f) => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.r) : null;
const out = ['| 팔 | 날 400 사람 | 출생 | 식 죽음 | 굶어 죽음 | 자연사 | 싸움 | 짐승 | 떠남 | 빈 마을(끝) | 사람 > K 날 출생 몫 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
const win = ['| 팔 | 사람 날 300 → 400 | 출생 | 식 죽음 | 굶어 죽음 | 자연사 | 싸움 | 짐승 | 떠남 |', '|---|---|---|---|---|---|---|---|---|'];
for (const [n, f] of [['끔', process.argv[2]], ['ⓓ', process.argv[3]]]) { const L = rd(f); if (!L) continue;
  const S = { b: 0, f: 0, fd: 0, nat: 0, war: 0, wild: 0, em: 0, bo: 0 }, W = { b: 0, f: 0, fd: 0, nat: 0, war: 0, wild: 0, em: 0 };
  for (const x of L) for (const r of x.r) { const [k, N, b, fm, fd, nat, war, wild, cap, em] = r; S.b += b; S.f += fm; S.fd += fd; S.nat += nat; S.war += war; S.wild += wild; S.em += em; if (r[17]) S.bo += b;
    if (x.d > 300 && x.d <= 400) { W.b += b; W.f += fm; W.fd += fd; W.nat += nat; W.war += war; W.wild += wild; W.em += em; } }
  const pop = (d) => { const x = L.find((y) => y.d === d) || L[L.length - 1]; return x.r.reduce((s, r) => s + r[1], 0); };
  const last = L[L.length - 1];
  out.push(`| ${n} | ${pop(400)} | ${S.b} | ${S.f} | ${S.fd} | ${S.nat} | ${S.war} | ${S.wild} | ${S.em} | ${last.r.filter((r) => r[1] === 0).length} | ${S.b ? (100 * S.bo / S.b).toFixed(0) : '—'} % |`);
  win.push(`| ${n} | ${pop(300)} → ${pop(400)} | ${W.b} | ${W.f} | ${W.fd} | ${W.nat} | ${W.war} | ${W.wild} | ${W.em} |`); }
console.log(out.join('\n') + '\n\n첫 겨울(날 301 ~ 400):\n' + win.join('\n'));
