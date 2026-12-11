// 프로파일 요약 — 함수(이름 · 파일:줄)별 자기 시간 · 포함 시간(ms) · 위 N
const P = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')), N = +process.argv[3] || 30;
const byId = new Map(P.nodes.map((n) => [n.id, n])); const self = new Map();
const dt = P.timeDeltas; for (let i = 0; i < P.samples.length; i++) self.set(P.samples[i], (self.get(P.samples[i]) || 0) + (dt[i] || 0) / 1000);
const parent = new Map(); for (const n of P.nodes) for (const c of n.children || []) parent.set(c, n.id);
const key = (n) => `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').replace(/^.*\/(server|sim|scripts)\//, '$1/')}:${n.callFrame.lineNumber + 1}`;
const selfK = new Map(), incK = new Map();
for (const n of P.nodes) { const s = self.get(n.id) || 0; if (!s) continue; const k = key(n); selfK.set(k, (selfK.get(k) || 0) + s);
  const seen = new Set(); let id = n.id; while (id != null) { const m = byId.get(id), kk = key(m); if (!seen.has(kk)) { seen.add(kk); incK.set(kk, (incK.get(kk) || 0) + s); } id = parent.get(id); } }
const tot = [...self.values()].reduce((a, b) => a + b, 0);
console.log('합', tot.toFixed(0), 'ms');
console.log('== 포함 시간 위'); for (const [k, v] of [...incK].sort((a, b) => b[1] - a[1]).slice(0, N)) console.log(v.toFixed(0).padStart(6), (selfK.get(k) || 0).toFixed(0).padStart(6), k);
