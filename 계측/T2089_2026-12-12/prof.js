// node prof.js <cpuprofile> <from ms> <to ms> [n] — 프로파일 시작 기준 창 안의 포함 시간(함수 · 줄) 큰 차례
const P = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')), A = +process.argv[3] || 0, B = +process.argv[4] || 1e12, N = +process.argv[5] || 40;
const byId = new Map(); for (const n of P.nodes) byId.set(n.id, n);
const par = new Map(); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
let t = 0; const incl = new Map(), self = new Map(); let tot = 0;
const key = (n) => { const f = n.callFrame; return `${f.functionName || '(anon)'} ${f.url.replace(/.*\/(server|scripts|sim|node_modules)\//, '$1/')}:${f.lineNumber + 1}`; };
for (let i = 0; i < P.samples.length; i++) {
  t += P.timeDeltas[i] / 1000; if (t < A || t > B) continue;
  const dt = (P.timeDeltas[i + 1] || 0) / 1000; tot += dt;
  let id = P.samples[i]; const seen = new Set(); const n0 = byId.get(id);
  if (n0.callFrame.functionName === '(idle)') { self.set('(idle)', (self.get('(idle)') || 0) + dt); continue; }
  self.set(key(n0), (self.get(key(n0)) || 0) + dt);
  while (id != null) { const n = byId.get(id); const k = key(n); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + dt); } id = par.get(id); }
}
console.log('창 ms', A, B, '표본 합', tot.toFixed(0), '· idle', (self.get('(idle)') || 0).toFixed(0));
const pr = (m, h) => { console.log('--', h); [...m].sort((a, b) => b[1] - a[1]).slice(0, N).forEach(([k, v]) => console.log(v.toFixed(0).padStart(7), k)); };
pr(incl, '포함'); if (process.env.SELF) pr(self, '자기');
