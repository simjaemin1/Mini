// 저장 장부: save-<n>.jsonl(첫 줄 머리 · 둘째 줄 메타 · 그 뒤 id\tecon) → 맨 위 칸마다 바이트 · 직렬화 ms(JSON.stringify 세 번 중 가장 짧은 것)
const fs = require('fs');
function load(f) { const L = fs.readFileSync(f, 'utf8').split('\n'); const h = JSON.parse(L[0]); const meta = L[1]; const rows = []; for (const l of L.slice(2)) { if (!l) continue; const i = l.indexOf('\t'); rows.push([+l.slice(0, i), l.slice(i + 1)]); } return { h, meta, rows }; }
function tms(x) { let best = Infinity; for (let k = 0; k < 3; k++) { const t = process.hrtime.bigint(); JSON.stringify(x); const d = Number(process.hrtime.bigint() - t) / 1e6; if (d < best) best = d; } return best; }
function ledger(S) {
  const out = {};
  const add = (k, v, msOn) => { const s = JSON.stringify(v); const o = out[k] || (out[k] = { b: 0, ms: 0, n: 0, h: require('crypto').createHash('sha1') }); o.b += Buffer.byteLength(s === undefined ? '' : s) + k.length + 4; o.n++; if (msOn) o.ms += tms(v); o.h.update(String(s)); };
  for (const [id, e] of S.rows) { const v = JSON.parse(e); for (const k of Object.keys(v)) add('row.' + k, v[k], true); }
  const m = JSON.parse(S.meta);
  for (const k of Object.keys(m)) {
    const v = m[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && JSON.stringify(v).length > 1e6) { for (const k2 of Object.keys(v)) add('meta.' + k + '.' + k2, v[k2], true); }
    else add('meta.' + k, v, true);
  }
  for (const k in out) out[k].h = out[k].h.digest('hex').slice(0, 12);
  return out;
}
const A = load(process.argv[2]), B = process.argv[3] ? load(process.argv[3]) : null;
const LA = ledger(A), LB = B ? ledger(B) : null;
const tot = { row: 0, meta: 0 }; for (const k in LA) tot[k.startsWith('row.') ? 'row' : 'meta'] += LA[k].b;
const keys = Object.keys(LA).sort((x, y) => LA[y].b - LA[x].b);
console.log(JSON.stringify({ hA: A.h, hB: B && B.h, rowMB: +(tot.row / 1e6).toFixed(2), metaMB: +(tot.meta / 1e6).toFixed(2), metaLen: A.meta.length, rowLen: A.rows.reduce((s, r) => s + r[1].length, 0) }));
for (const k of keys.slice(0, +(process.argv[4] || 30))) console.log([k, (LA[k].b / 1e6).toFixed(2) + ' MB', LA[k].ms.toFixed(1) + ' ms', 'n' + LA[k].n, LB ? (LB[k] ? (LB[k].h === LA[k].h ? '같음' : '바뀜') : '없음') : ''].join('\t'));
