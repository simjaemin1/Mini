// T1862 표 3: node table3.js <이름>=<끔 머리>,<가짜 머리> ...   (머리 = .jsonl · .people.jsonl 앞)
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
console.log('| 판 | 날 100 | 날 150 | 날 199 (가짜 − 끔) | 200날 출생 끔 · 가짜 | 굶어 죽음 끔 · 가짜 | gated % 끔 · 가짜 |');
console.log('|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) {
  const [nm, hs] = a.split('='); const [ho, hn] = hs.split(',');
  const Wo = rd(ho + '.jsonl'), Wn = rd(hn + '.jsonl'), Po = rd(ho + '.people.jsonl'), Pn = rd(hn + '.people.jsonl');
  const pop = (L, d) => { const r = L.find((x) => x.d === d); return r ? r.pop : null; };
  const pc = (d) => { const o = pop(Wo, d), n = pop(Wn, d); return o && n ? `${n - o >= 0 ? '+' : ''}${n - o} (${((n / o - 1) * 100).toFixed(1)} %)` : '-'; };
  const st = (P) => { const C = P[0].cols, ib = C.indexOf('born'), ig = C.indexOf('gated'); let b = 0, g = 0, m = 0; for (const r of P.slice(1)) for (const v in r.r) { b += r.r[v][ib]; g += r.r[v][ig]; m++; } return { b, g: (g / m * 100).toFixed(1) }; };
  const so = st(Po), sn = st(Pn);
  console.log(`| ${nm} | ${pc(100)} | ${pc(150)} | ${pc(199)} | ${so.b} · ${sn.b} | ${Wo[Wo.length - 1].fd} · ${Wn[Wn.length - 1].fd} | ${so.g} · ${sn.g} |`);
}
