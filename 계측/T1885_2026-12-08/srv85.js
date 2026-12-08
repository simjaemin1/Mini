'use strict';
// T1885 서버 한 쌍 표 — node srv85.js <a.jsonl> <c.jsonl>
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.r);
const A = rd(process.argv[2]), C = rd(process.argv[3]);
const sum = (L) => { const S = { birth: 0, form: 0, fd: 0, nat: 0, war: 0, wild: 0, cap: 0, emig: 0, out: 0, nL: 0, nO: 0, nH: 0 }; for (const x of L) for (const r of x.r) { const [k, N, b, f, fd, nat, war, wild, cap, em, out, nL, nO, nH] = r; S.birth += b; S.form += f; S.fd += fd; S.nat += nat; S.war += war; S.wild += wild; S.cap += cap; S.emig += em; S.out += out; S.nL += nL; S.nO += nO; S.nH += nH; } return S; };
const pop = (x) => x.r.reduce((s, r) => s + r[1], 0), empty = (x) => x.r.filter((r) => r[1] === 0).length;
let div = null; for (let i = 0; i < Math.min(A.length, C.length); i++) if (JSON.stringify(A[i].r) !== JSON.stringify(C[i].r)) { div = A[i].d; break; }
console.log(`날 ${A[0].d} ~ ${A[A.length - 1].d}(ⓐ ${A.length}날 · ⓒ ${C.length}날) · 처음 갈린 날 ${div}`);
console.log('| 팔 | 사람 처음 → 끝 | 출생 | 식 죽음 | ㄴ 부양력 · 굶주림 항 · 건강 항 | 굶음 | 자연사 | 싸움 | 짐승 | 포로 | 떠남 | 틱 밖 순 줄어듦 | 빈 마을 끝 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [n, L] of [['ⓐ 그대로', A], ['ⓒ 둘 다', C]]) { const S = sum(L), g = S.nL + S.nO + S.nH || 1; console.log(`| ${n} | ${pop(L[0])} → ${pop(L[L.length - 1])} | ${S.birth} | ${S.form} | ${Math.round(S.form * S.nL / g)} · ${Math.round(S.form * S.nO / g)} · ${Math.round(S.form * S.nH / g)} | ${S.fd} | ${S.nat} | ${S.war} | ${S.wild} | ${S.cap} | ${S.emig} | ${S.out} | ${empty(L[L.length - 1])} |`); }
