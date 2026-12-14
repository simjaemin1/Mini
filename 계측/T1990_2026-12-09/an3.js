const o = require(process.argv[2]); const nm = process.argv[3] || '농촌7'; const i = o.names.indexOf(nm);
console.log(nm, 'day n hous wood | rbWood rbStone inWood inStone lumberjack');
let p = null;
for (const row of o.days) { const d = row[0]; if (d % 20 !== 0) continue; const c = row[i + 1]; const w = c[16]; console.log(d, c[0], c[9], c[11], '|', w[0], w[1], w[2], w[3], w[6]); }
