const f = process.argv[2], W = process.argv[3] ? process.argv[3].split(',') : ['농촌7', '농촌6', '임업4'];
const o = require(f); const RK = o.rk; const ri = (k) => RK.indexOf(k);
const cell = (row, i) => row[i + 1];
const K = (c) => Math.min(c[6], c[7], c[8]);
console.log('flags', JSON.stringify(o.flags));
for (const nm of W) {
  const i = o.names.indexOf(nm); console.log('\n##', nm);
  console.log('day n born born+ foodD K(s/p/f) N/K hous beds wood stone | base happyT healthT mod hcap gated house fin acc0 acc1 brk | h hs hb hg hl');
  let pb = 0;
  for (const row of o.days) { const c = cell(row, i), R = c[14], d = row[0]; const b = c[1]; if (d % 10 === 0 || (b !== pb && d < 120)) {
    console.log(d, c[0], b, b - pb, (c[5] / Math.max(1, c[0])).toFixed(1), `${c[6]}/${c[7]}/${c[8]}`, (c[0] / K(c)).toFixed(2), c[9], c[10], c[11], c[12], '|', ...['base','happyT','healthT','mod','hcap','gated','house','fin','hb0','acc0','acc1','brk'].map((k) => R[ri(k)]), '|', ...['h','hs','hb','hg','hl'].map((k) => R[ri(k)])); }
    if (d % 10 === 0) pb = b; }
}
