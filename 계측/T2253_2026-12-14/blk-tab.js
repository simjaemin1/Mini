// T2253 — 막힘마다 표: ms · 그 막힘 안 CPU 표본의 함수 위 다섯(포함 표본 · 제품 프레임만) · 싸우는 몸 수(guest.jsonl war 가장 가까운 줄)
//   node blk-tab.js <판 폴더> <시작ms:끝ms> [--chain 함수이름]
'use strict';
const fs = require('fs'), path = require('path');
const [RUN, RNG, ...rest] = process.argv.slice(2);
const DIR = path.join(RUN, 'lag');
const [a, b] = RNG.split(':').map(Number);
const chainOf = rest[0] === '--chain' ? rest[1] : null;
const B = fs.readFileSync(path.join(DIR, 'blocks.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.wall >= a && x.wall <= b);
const G = fs.existsSync(path.join(RUN, 'guest.jsonl')) ? fs.readFileSync(path.join(RUN, 'guest.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
const warAt = (w) => { let best = null; for (const r of G) if (!best || Math.abs(r.t - w) < Math.abs(best.t - w)) best = r; return best ? best.war : null; };
const profs = fs.readdirSync(DIR).filter((f) => f.endsWith('.cpuprofile')).sort().map((f) => {
  const p = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const ts = []; let t = p.startTime; for (const d of p.timeDeltas) { t += d; ts.push(t); }
  const par = new Map(); for (const n of p.nodes) for (const c of (n.children || [])) par.set(c, n.id);
  return { p, byId, ts, par };
});
const nm = (n) => { const c = n.callFrame; const u = (c.url || '').replace(/^.*\/(server|sim|scripts)\//, '$1/'); return (c.functionName || '(anon)') + ' ' + u + ':' + (c.lineNumber + 1); };
const tot = new Map(); const callers = new Map(); let allS = 0;
for (const x of B) {
  const s0 = x.endUs - x.ms * 1000, s1 = x.endUs; const inc = new Map(); let S = 0;
  for (const P of profs) {
    if (P.p.endTime < s0 || P.p.startTime > s1) continue;
    for (let i = 0; i < P.ts.length; i++) {
      if (P.ts[i] < s0 || P.ts[i] > s1) continue;
      let n = P.byId.get(P.p.samples[i]); if (!n) continue; S++;
      const seen = new Set(); const stack = [];
      for (let m = n; m; m = P.byId.get(P.par.get(m.id))) { const k = nm(m); stack.push(k); if (!/\/(server|sim)\//.test(m.callFrame.url || '') || seen.has(k)) continue; seen.add(k); inc.set(k, (inc.get(k) || 0) + 1); }
      if (chainOf && stack.some((k) => k.startsWith(chainOf + ' '))) { const i0 = stack.findIndex((k) => k.startsWith(chainOf + ' ')); const ck = stack.slice(i0, i0 + 8).map((k) => k.split(' ')[0]).join(' ← '); callers.set(ck, (callers.get(ck) || 0) + 1); }
    }
  }
  allS += S;
  for (const [k, v] of inc) tot.set(k, (tot.get(k) || 0) + v);
  const top = [...inc.entries()].sort((p, q) => q[1] - p[1]).slice(0, 5).map(([k, v]) => `${k.replace(/ (server|sim)\//, ' ')} ${(v * 2)}`);
  console.log([x.ms, warAt(x.wall), S, top.join(' | ')].join('\t'));
}
console.log('# 합 표본', allS, '· 포함 위 열다섯:');
for (const [k, v] of [...tot.entries()].sort((p, q) => q[1] - p[1]).slice(0, 15)) console.log('#', (100 * v / allS).toFixed(0) + '%', k);
if (chainOf) { console.log('# 사슬', chainOf); for (const [k, v] of [...callers.entries()].sort((p, q) => q[1] - p[1]).slice(0, 12)) console.log('#', v, k); }
