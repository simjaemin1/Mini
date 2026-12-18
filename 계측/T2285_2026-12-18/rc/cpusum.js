// node cpusum.js <dir> — 존 프로파일(가장 큰 .cpuprofile)에서 함수별 포함 CPU ms(표본 줄기에 그 함수가 있으면 한 번) · 자기 ms
const fs = require('fs'); const D = process.argv[2] + '/prof';
const f = fs.readdirSync(D).filter((x) => x.endsWith('.cpuprofile')).map((x) => [x, fs.statSync(D + '/' + x).size]).sort((a, b) => b[1] - a[1])[0][0];
const P = JSON.parse(fs.readFileSync(D + '/' + f, 'utf8'));
const byId = new Map(), par = new Map(); for (const n of P.nodes) { byId.set(n.id, n); for (const c of n.children || []) par.set(c, n.id); }
const RE = process.env.RE ? new RegExp(process.env.RE) : /^(_t1518NpcCold|_t2128OutStep|_t1861Sweep|_t398Cells|_t398CellsR|_t2154\w*|_t427Reach|_t427Set|_t1422Side)$/;
const inc = {}, self = {}; let tot = 0;
for (let i = 0; i < P.samples.length; i++) { const dt = (P.timeDeltas[i + 1] != null ? P.timeDeltas[i + 1] : 0) / 1000; tot += dt;
  let id = P.samples[i]; const seen = new Set(); const leaf = byId.get(id).callFrame.functionName; if (RE.test(leaf)) self[leaf] = (self[leaf] || 0) + dt;
  while (id != null) { const fn = byId.get(id).callFrame.functionName; if (RE.test(fn) && !seen.has(fn)) { seen.add(fn); inc[fn] = (inc[fn] || 0) + dt; } id = par.get(id); } }
const r = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v)]));
console.log(JSON.stringify({ file: f, totMs: Math.round(tot), inc: r(inc), self: r(self) }));
