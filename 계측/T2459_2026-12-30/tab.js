// node tab.js <json…> — 갈래 × 꼴
const L = process.argv.slice(2).flatMap((f) => JSON.parse(require('fs').readFileSync(f))), M = new Map(), q = (a, p) => { a = a.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
const base = new Map(); for (const r of L) if (r.rule === 'off') base.set(r.kind + r.v, r);
for (const r of L) { const k = r.kind + ' ' + r.rule; if (!M.has(k)) M.set(k, []); M.get(k).push(r); }
console.log('갈래 꼴 | 길 | 닿음 | 멈춤 | 100걸음마다 바뀜 | 되뒤집힘 | 걸음 합(둘 다 닿은 길) ÷ 앞 | 가장 큰 어긋남 | 평균 | 45도 넘은 답');
for (const [k, R] of [...M].sort()) { const w = R.reduce((a, r) => a + r.walk, 0) || 1, ok = R.filter((r) => r.end === 'ok'), two = ok.filter((r) => (base.get(r.kind + r.v) || {}).end === 'ok'), s = (f) => R.reduce((a, r) => a + f(r), 0);
  console.log(k, '|', R.length, '|', ok.length, '|', R.filter((r) => r.end === 'stuck' || r.end === 'cap').length, '|', (s((r) => r.turns) / w * 100).toFixed(1), '|', (s((r) => r.back) / w * 100).toFixed(1), '|', (two.reduce((a, r) => a + r.walk, 0) / two.reduce((a, r) => a + base.get(r.kind + r.v).walk, 0)).toFixed(3), '|', Math.max(...R.map((r) => r.dev)), '|', (s((r) => r.devSum) / s((r) => r.devN)).toFixed(1), '|', (s((r) => r.d45) / s((r) => r.devN) * 100).toFixed(1) + '%'); }
