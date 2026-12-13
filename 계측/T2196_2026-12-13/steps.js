// T2196 덧: 실제 시계 판 CPU 표본(1 ms)에서 게임 틱 뿌리(zone.js 틱 고리) 아래 두 단 함수마다 "이어진 표본 덩이"(틈 ≤ 2 ms) = 한 번 부름의 ms 로 보고
// 가운데 20 ms 넘는 것 위를 센다(부름 수 · 가운데 · p90 · 최대). 추위 걸음(_t1518NpcCold)은 따로 초마다 ms.
// node steps.js <판 폴더>
const fs = require('fs'), path = require('path'), D = process.argv[2];
const clock = JSON.parse(fs.readFileSync(D + '/clock.json')); const pf = fs.readdirSync(D + '/prof').find((f) => f.includes('.' + clock.pid + '.0.'));
const P = JSON.parse(fs.readFileSync(D + '/prof/' + pf)); const by = new Map(), par = new Map();
for (const n of P.nodes) by.set(n.id, n); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
const N = P.samples.length, ts = new Float64Array(N); { let t = P.startTime; for (let i = 0; i < N; i++) { t += P.timeDeltas[i]; ts[i] = t / 1000; } }
const nm = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url ? path.basename(n.callFrame.url) + ':' + (n.callFrame.lineNumber + 1) : ''}`.trim();
const chainOf = (id) => { const a = []; let x = id; while (x != null) { a.push(by.get(x)); x = par.get(x); } return a.reverse(); };
const runs = new Map(); const cur = new Map();
for (let i = 0; i < N; i++) { const ch = chainOf(P.samples[i]); const keys = new Set();
  for (let k = 0; k < ch.length; k++) { const s = nm(ch[k]); if (/^(listOnTimeout|processImmediate) /.test(s) && ch[k + 1] && /zone\.js:/.test(nm(ch[k + 1]))) { for (let j = k + 2; j < Math.min(ch.length, k + 4); j++) keys.add(nm(ch[j])); break; } }
  for (const kname of keys) { const c = cur.get(kname); if (c && ts[i] - c.e <= 2) c.e = ts[i]; else { if (c) (runs.get(kname) || runs.set(kname, []).get(kname)).push(c.e - c.s + 1); cur.set(kname, { s: ts[i], e: ts[i] }); } } }
for (const [k, c] of cur) (runs.get(k) || runs.set(k, []).get(k)).push(c.e - c.s + 1);
const rows = []; for (const [k, a] of runs) { a.sort((x, y) => x - y); const med = a[a.length >> 1]; rows.push({ k, n: a.length, med: +med.toFixed(0), p90: +a[Math.floor(a.length * 0.9)].toFixed(0), max: +a[a.length - 1].toFixed(0), sum: +a.reduce((x, y) => x + y, 0).toFixed(0) }); }
rows.sort((a, b) => b.med - a.med);
console.log(JSON.stringify(rows.filter((r) => r.med > 20 && r.n >= 3 && !/^\(anon\)|^\(garbage/.test(r.k)).slice(0, 12), null, 0).replace(/\},/g, '},\n'));
const cold = runs.get([...runs.keys()].find((k) => /^_t1861Sweep /.test(k)) || '') || [];
console.log('cold runs', cold.length, 'med', cold[cold.length >> 1], 'p90', cold[Math.floor(cold.length * 0.9)], 'max', cold[cold.length - 1]);
