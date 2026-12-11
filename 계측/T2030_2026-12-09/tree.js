// T2030 덧 — 프로파일에서 한 함수(이름) 아래 부르는 함수 나무(포함 ms) · 커버리지에서 불린 수(부른 함수 시작 줄로 맞춤)
const fs = require('fs');
const P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), ROOTN = process.argv[3] || 'seedVillages', DEPTH = +process.argv[4] || 2, MIN = +process.argv[5] || 50;
const cov = process.argv[6] ? JSON.parse(fs.readFileSync(process.argv[6], 'utf8')) : [];
const lineOf = new Map(); const cnt = new Map();
for (const u of cov) { let src; try { src = fs.readFileSync(u.url.replace(/^file:\/\//, ''), 'utf8'); } catch (e) { continue; }
  const nl = []; for (let i = 0; i < src.length; i++) if (src.charCodeAt(i) === 10) nl.push(i);
  const ln = (o) => { let lo = 0, hi = nl.length; while (lo < hi) { const m = (lo + hi) >> 1; if (nl[m] < o) lo = m + 1; else hi = m; } return lo + 1; };
  for (const [n, o, c] of u.f) { const k = u.url.replace(/^.*\/(server|sim)\//, '$1/') + ':' + ln(o) + ':' + n; cnt.set(k, (cnt.get(k) || 0) + c); } }
const byId = new Map(P.nodes.map((n) => [n.id, n])); const self = new Map();
for (let i = 0; i < P.samples.length; i++) self.set(P.samples[i], (self.get(P.samples[i]) || 0) + (P.timeDeltas[i] || 0) / 1000);
const inc = (n) => (self.get(n.id) || 0) + (n.children || []).reduce((s, c) => s + inc(byId.get(c)), 0);
const key = (n) => `${(n.callFrame.url || '').replace(/^.*\/(server|sim|scripts)\//, '$1/')}:${n.callFrame.lineNumber + 1}:${n.callFrame.functionName || '(anon)'}`;
function walk(nodes, d) {
  const g = new Map(); for (const n of nodes) { const k = key(n); const e = g.get(k) || { ms: 0, self: 0, kids: [] }; e.ms += inc(n); e.self += self.get(n.id) || 0; for (const c of n.children || []) e.kids.push(byId.get(c)); g.set(k, e); }
  for (const [k, e] of [...g].sort((a, b) => b[1].ms - a[1].ms)) { if (e.ms < MIN) continue; console.log('  '.repeat(d) + (e.ms / 1000).toFixed(2) + ' s · 자기 ' + (e.self / 1000).toFixed(2) + ' · 불림 ' + (cnt.get(k) ?? '?') + ' · ' + k); if (d < DEPTH) walk(e.kids, d + 1); }
}
const roots = P.nodes.filter((n) => n.callFrame.functionName === ROOTN); walk(roots, 0);
