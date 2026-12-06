// T1751 ③ 마을 칸 맞대기 — node vildiff.js <a.json> <b.json> <econ|sv|world> : 마을(또는 세계)의 칸마다 값이 다른 것 · 한쪽에만 있는 것
const fs = require('fs');
const [FA, FB, W] = process.argv.slice(2), A = JSON.parse(fs.readFileSync(FA)), B = JSON.parse(fs.readFileSync(FB));
const one = (a, b, tag) => { const r = []; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) { const p = JSON.stringify((a || {})[k]), q = JSON.stringify((b || {})[k]); if (p === q) continue;
  r.push(`${tag}.${k}: ${!(k in (b || {})) ? '뒤에서 빔' : !(k in (a || {})) ? '뒤에만' : ''} ${String(p).slice(0, 110)} ↔ ${String(q).slice(0, 110)}`); } return r; };
let out = [];
if (W === 'world') out = one(A.world, B.world, 'world'); else for (const v in A.vils) out = out.concat(one(A.vils[v][W], B.vils[v][W], 'v' + v));
console.log(`# ${FA} ↔ ${FB} · ${W} · 다른 칸 ${out.length}`); console.log(out.join('\n'));
