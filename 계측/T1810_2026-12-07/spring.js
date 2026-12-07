// T1838 봄 바닥 — node spring.js a b <obs 폴더>... : 날마다 곳간 날치(곳간 fe ÷ 사람 · days79) 가운데 · 아래 사분위가 가장 낮은 날과 값
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const [a, b] = [+process.argv[2], +process.argv[3]], dirs = process.argv.slice(4);
const rdL = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : fs.existsSync(p + '.gz') ? zlib.gunzipSync(fs.readFileSync(p + '.gz')).toString() : '';
const V = new Map(); for (const d of dirs) for (const l of rdL(path.join(d, 't1655-k-1020.days79.jsonl')).split('\n')) if (l) { const j = JSON.parse(l); V.set(j.day, j.v); }
const q = (x, f) => { x = x.filter(Number.isFinite).sort((p, r) => p - r); return x[Math.floor((x.length - 1) * f)]; };
let m50 = [Infinity, 0], m25 = [Infinity, 0];
for (let d = a; d <= b; d++) { const v = V.get(d); if (!v) continue; const g = v.filter((r) => r[11] > 0).map((r) => r[12] / r[11]); const x = q(g, 0.5), y = q(g, 0.25); if (x < m50[0]) m50 = [x, d]; if (y < m25[0]) m25 = [y, d]; }
console.log(JSON.stringify({ medMin: +m50[0].toFixed(1), medDay: m50[1], q25Min: +m25[0].toFixed(1), q25Day: m25[1] }));
