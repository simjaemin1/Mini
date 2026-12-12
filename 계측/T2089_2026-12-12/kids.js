// node kids.js <prof> <key 부분 글자> [from] [to] — 그 함수의 바로 아래 부름들 포함 시간
const P = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')), K = process.argv[3], A = +process.argv[4] || 0, B = +process.argv[5] || 1e12;
const byId = new Map(); for (const n of P.nodes) byId.set(n.id, n);
const par = new Map(); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
const key = (n) => { const f = n.callFrame; return `${f.functionName || '(anon)'} ${f.url.replace(/.*\/(server|scripts|sim|node_modules)\//, '$1/')}:${f.lineNumber + 1}`; };
let t = 0; const m = new Map(); let tot = 0;
for (let i = 0; i < P.samples.length; i++) { t += P.timeDeltas[i] / 1000; if (t < A || t > B) continue; const dt = (P.timeDeltas[i + 1] || 0) / 1000;
  const chain = []; let id = P.samples[i]; while (id != null) { chain.push(byId.get(id)); id = par.get(id); }
  // 가장 바깥 K 를 찾음
  let j = -1; for (let q = chain.length - 1; q >= 0; q--) if (key(chain[q]).includes(K)) { j = q; break; }
  if (j < 0) continue; tot += dt; const c = j > 0 ? key(chain[j - 1]) : '(자기)'; m.set(c, (m.get(c) || 0) + dt); }
console.log(K, '합', tot.toFixed(0)); [...m].sort((a, b) => b[1] - a[1]).slice(0, +process.env.N || 30).forEach(([k, v]) => console.log(v.toFixed(0).padStart(6), k));
