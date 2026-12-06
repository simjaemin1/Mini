// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1666 덧붙임 하나 할 일 3) 켬 판 한 개의 넘침 표 · 주고받는 쌍 몫 · 마을 하루 떠남
// 쓰는 법: node scripts/t1666-over-table.js <켬 판 폴더> <내보낼 JSON> [마을 이름 날,…(기본 농촌4:277)]
//   arr.json.gz(t1666-over 탐침 — 닿음마다 [날 · 보낸 마을 · 받는 마을 · 넘침 · 사람 표]) · stat.json(셈 칸) · probe.json.gz(마을-날 떠남)
//   넘침 표: 넘친 닿음 · 넘친 사람의 30날 안 다시 떠남(셈 칸 overRe30) · 넘친 닿음이 있는 (받는 곳 · 날)마다 그날 그곳에 같이 닿은 마을 수 · 사람 수 ·
//     넘친 닿음 하나하나를 "그날 그곳에 닿은 사람이 모두 같은 마을에서 왔다(같은 마을끼리)" ↔ "다른 마을에서 온 사람도 같이 닿았다(다른 마을끼리)"로 가른다.
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTF, PICK] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const A = gz(path.join(DIR, 'arr.json.gz')).rows.map(([d, from, to, over, id]) => ({ d, from, to, over, id }));
const st = JSON.parse(fs.readFileSync(path.join(DIR, 'stat.json'), 'utf8'));
const P = gz(path.join(DIR, 'probe.json.gz')), ci = (c) => P.cols.indexOf(c);
// 같은 (받는 곳 · 날) 무리
const grp = new Map();
for (const a of A) { const k = a.to + '|' + a.d; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(a); }
const overGroups = [...grp.values()].filter((g) => g.some((a) => a.over));
const hist = (xs) => { const h = {}; for (const x of xs) h[x] = (h[x] || 0) + 1; return h; };
let sameV = 0, diffV = 0, alone = 0;
for (const g of overGroups) {
  const vs = new Set(g.map((a) => a.from));
  for (const a of g) if (a.over) { if (g.length === 1) alone++; else if (vs.size === 1) sameV++; else diffV++; }
}
const nOver = A.filter((a) => a.over).length;
const ppl = overGroups.map((g) => g.length), vil = overGroups.map((g) => new Set(g.map((a) => a.from)).size);
const q = (xs, p) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
// 넘친 날 같이 닿은 무리 · 같은 날 넘침 없이 닿은 무리(비교)
const plainGroups = [...grp.values()].filter((g) => !g.some((a) => a.over));
// 주고받는 쌍 — 보낸 마을 ↔ 받는 마을 양쪽으로 사람이 간 쌍
const flow = new Map(); for (const a of A) { const k = a.from + '→' + a.to; flow.set(k, (flow.get(k) || 0) + 1); }
let pairs = 0, pairPpl = 0; const seen = new Set();
for (const [k, n] of flow) { const [f, t] = k.split('→'), r = flow.get(t + '→' + f); if (r && !seen.has(t + '→' + f)) { seen.add(k); pairs++; pairPpl += n + r; } }
// 마을-날 떠남
const out = {};
for (const s of (PICK || '농촌4:277').split(',')) { const [v, d] = s.split(':'); const vi = P.names.indexOf(v); const r = P.rows.find((x) => x[ci('v')] === vi && x[ci('d')] === +d); out[s] = r ? { N: r[ci('N')], out: r[ci('out')], born: r[ci('born')] } : null; }
const R = {
  arrived: A.length, stat: st,
  over: { arrivals: nOver, overRe30: st.overRe30, overOut: st.overOut, groups: overGroups.length,
    peopleTogether: { hist: hist(ppl), median: q(ppl, 0.5), p90: q(ppl, 0.9), max: Math.max(0, ...ppl) },
    villagesTogether: { hist: hist(vil), median: q(vil, 0.5), max: Math.max(0, ...vil) },
    plainGroups: { n: plainGroups.length, peopleMedian: q(plainGroups.map((g) => g.length), 0.5), p90: q(plainGroups.map((g) => g.length), 0.9) },
    split: { alone, sameVillage: sameV, diffVillage: diffV } },
  pairs: { pairs, people: pairPpl, share: A.length ? +(pairPpl / A.length).toFixed(4) : null },
  pick: out,
};
fs.writeFileSync(OUTF, JSON.stringify(R, null, 1));
console.log(JSON.stringify({ arrived: R.arrived, over: { arrivals: nOver, overRe30: st.overRe30, groups: overGroups.length, split: R.over.split, ppl: R.over.peopleTogether.median, vil: R.over.villagesTogether.median }, pairs: R.pairs, pick: out }));
