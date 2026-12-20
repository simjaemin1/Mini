// T2247 — lag-hook 결과 요약: 두 창(벽시계 ms [a0,a1] · [b0,b1])마다 50 ms 넘는 막힘 수 · 가장 긴 것 · 막힘 안 CPU 표본의 임자 함수 셋
//   node lag-sum.js <lag 폴더> <창 이름=시작ms:끝ms> …
'use strict';
const fs = require('fs'), path = require('path');
const [DIR, ...WIN] = process.argv.slice(2);
const B = fs.readFileSync(path.join(DIR, 'blocks.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const profs = fs.readdirSync(DIR).filter((f) => f.endsWith('.cpuprofile')).sort().map((f) => {
  const p = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const ts = []; let t = p.startTime; for (const d of p.timeDeltas) { t += d; ts.push(t); }
  const par = new Map(); for (const n of p.nodes) for (const c of (n.children || [])) par.set(c, n.id);
  return { f, p, byId, ts, par };
});
const name = (n) => { const c = n.callFrame; const u = (c.url || '').replace(/^.*\/(server|sim|scripts|node_modules)\//, '$1/'); return (c.functionName || '(anon)') + ' ' + u + ':' + (c.lineNumber + 1); };
for (const w of WIN) {
  const [lab, rng] = w.split('='); const [a, b] = rng.split(':').map(Number);
  const R = B.filter((x) => x.wall >= a && x.wall <= b);
  const own = new Map(); const projOwn = new Map(); let samp = 0;
  for (const x of R) {
    const s0 = x.endUs - x.ms * 1000, s1 = x.endUs;
    for (const P of profs) {
      if (P.p.endTime < s0 || P.p.startTime > s1) continue;
      for (let i = 0; i < P.ts.length; i++) {
        if (P.ts[i] < s0 || P.ts[i] > s1) continue;
        const n = P.byId.get(P.p.samples[i]); if (!n) continue; const k = name(n);
        if (/^\((idle|program|garbage collector)\)/.test(k)) { own.set(k, (own.get(k) || 0) + 1); samp++; continue; }
        own.set(k, (own.get(k) || 0) + 1); samp++;
        let m = n; while (m && !/\/(server|sim)\//.test(m.callFrame.url || '')) m = P.byId.get(P.par.get(m.id));
        const pk = m ? name(m) : '(제품 밖)'; projOwn.set(pk, (projOwn.get(pk) || 0) + 1);
      }
    }
  }
  const top = [...own.entries()].sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, v]) => `${k} ${(100 * v / Math.max(1, samp)).toFixed(0)}%`);
  const ptop = [...projOwn.entries()].sort((p, q) => q[1] - p[1]).slice(0, 5).map(([k, v]) => `${k} ${(100 * v / Math.max(1, samp)).toFixed(0)}%`);
  const mins = (b - a) / 60000;
  console.log(JSON.stringify({ win: lab, min: +mins.toFixed(1), n50: R.length, per10min: +(R.length / mins * 10).toFixed(1), max: R.length ? Math.max(...R.map((x) => x.ms)) : 0, sumMs: R.reduce((s, x) => s + x.ms, 0), samples: samp, top, ptop }));
}
