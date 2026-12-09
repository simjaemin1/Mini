'use strict';
// T1894 서버 세 팔 표 — node srv94.js  (ⓐ · ⓒ = T1885 줄 · ⓓ · ⓒ' = T1894 줄(출생 항 칸))
const fs = require('fs');
const rd = (f) => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.r) : null;
const arms = [['ⓐ 그대로(T1885)', '/tmp/t1885/srv-a.jsonl'], ['ⓒ 둘 다(T1885)', '/tmp/t1885/srv-c.jsonl'], ["ⓒ' 둘 다 다시(출생 항 칸)", '/tmp/t1894/srv-c.jsonl'], ['ⓓ ⓒ + T1769_BIRTH_IN_K', '/tmp/t1894/srv-d.jsonl']];
console.log('| 팔 | 날 | 사람 처음 → 끝 | 출생 | 사람 > K 날 출생 몫 | 식 죽음 | 굶어 죽음 | 자연사 | 싸움 | 짐승 | 포로 | 떠남 | 빈 마을 끝 | 출생 항 몫(로지스틱 · +ne · 건강 · 행복 · 위신) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [n, f] of arms) { const L = rd(f); if (!L) continue;
  const S = { b: 0, bo: 0, f: 0, fd: 0, nat: 0, war: 0, wild: 0, cap: 0, em: 0, p: [0, 0, 0, 0, 0] };
  for (const x of L) for (const r of x.r) { const [k, N, b, fm, fd, nat, war, wild, cap, em] = r; S.b += b; S.f += fm; S.fd += fd; S.nat += nat; S.war += war; S.wild += wild; S.cap += cap; S.em += em;
    const K = r[14], over = r.length > 17 ? r[17] : ((K && (N - b + fm + fd + nat) > K) ? 1 : 0); if (over) S.bo += b; if (r.length > 17) for (let i = 0; i < 5; i++) S.p[i] += r[18 + i] || 0; }
  const pop = (x) => x.r.reduce((s, r) => s + r[1], 0), ps = S.p.reduce((a, b) => a + b, 0);
  console.log(`| ${n} | ${L[0].d} ~ ${L[L.length - 1].d} | ${pop(L[0])} → ${pop(L[L.length - 1])} | ${S.b} | ${S.b ? (100 * S.bo / S.b).toFixed(0) : '—'} % | ${S.f} | ${S.fd} | ${S.nat} | ${S.war} | ${S.wild} | ${S.cap} | ${S.em} | ${L[L.length - 1].r.filter((r) => r[1] === 0).length} | ${ps ? S.p.map((v) => (100 * v / ps).toFixed(0) + ' %').join(' · ') : '—'} |`); }
