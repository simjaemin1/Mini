// T2168 덧 — 판 DB 의 마을 econ_state._palisade(목책 몫) 0 인 마을 수 · node pal.js <w.db>
const D = require('better-sqlite3'); const db = new D(process.argv[2], { readonly: true });
const rows = db.prepare('select name,econ_state,day from villages').all(); let z = 0, n = 0; const v = [];
for (const r of rows) { let e; try { e = JSON.parse(r.econ_state); } catch (x) { continue; } n++; const p = e._palisade || 0; v.push(+p.toFixed(2)); if (!(p > 0)) z++; }
console.log(JSON.stringify({ day: rows[0] && rows[0].day, villages: n, palisade0: z, vals: v.sort((a, b) => a - b) }));
