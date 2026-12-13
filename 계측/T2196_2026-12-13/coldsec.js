// T2196: 초마다 `_t2128OutStep`(밖 추위 걸음) · `_t1861Sweep`(추위 쓸기 전체) 를 품은 CPU 표본 ms — 가운데 · p90 · 최대 · 합
// node coldsec.js <판 폴더>
const fs = require('fs'), D = process.argv[2];
const clock = JSON.parse(fs.readFileSync(D + '/clock.json')); const pf = fs.readdirSync(D + '/prof').find((f) => f.includes('.' + clock.pid + '.0.'));
const P = JSON.parse(fs.readFileSync(D + '/prof/' + pf)); const by = new Map(), par = new Map();
for (const n of P.nodes) by.set(n.id, n); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
const memo = new Map(); const has = (id, f) => { const k = id + '|' + f; if (memo.has(k)) return memo.get(k); let x = id, r = false; while (x != null) { if (by.get(x).callFrame.functionName === f) { r = true; break; } x = par.get(x); } memo.set(k, r); return r; };
const out = {};
for (const f of ['_t2128OutStep', '_t1861Sweep', '_bldNear']) { const sec = new Map(); let t = P.startTime;
  for (let i = 0; i < P.samples.length; i++) { const dt = P.timeDeltas[i]; t += dt; if (has(P.samples[i], f)) { const s = Math.floor(t / 1e6); sec.set(s, (sec.get(s) || 0) + dt / 1000); } }
  const a = [...sec.values()].sort((x, y) => x - y); const tot = a.reduce((x, y) => x + y, 0);
  out[f] = { secs: a.length, med: +(a[a.length >> 1] || 0).toFixed(1), p90: +(a[Math.floor(a.length * 0.9)] || 0).toFixed(1), max: +(a[a.length - 1] || 0).toFixed(1), totS: +(tot / 1000).toFixed(1) }; }
console.log(JSON.stringify(out));
