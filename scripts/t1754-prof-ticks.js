// (@regress 없음 — 러너 밖 · T1754 판 도구 · 제품 무변)
// 사용: node prof-ticks.js <ear.ret.jsonl> <prof dir> [문턱 ms=30]  → 몸 틱 > 문턱마다 자기 시간 위 다섯 · GC
const fs = require('fs'), path = require('path');
const [ear, dir, thr0, ZPID] = process.argv.slice(2); const thr = +(thr0 || 30);
const ticks = fs.readFileSync(ear, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(o => o && o.t > thr && o.h0 != null);
const profs = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.cpuprofile'))) {
  const st = fs.statSync(path.join(dir, f)); const P = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  profs.push({ f, P, s: P.startTime, e: P.endTime });
}
const out = [];
for (const T of ticks) {
  const a = T.h0, b = T.h0 + T.t * 1000;
  const pr = profs.find(p => p.s <= a && b <= p.e + 2000 && /\.0\.\d+\.cpuprofile$/.test(p.f) && p.f.includes('.' + ZPID + '.'));
  if (!pr) { out.push({ wd: T.wd, t: T.t, n: T.n, gr: T.gr, err: 'no prof' }); continue; }
  const P = pr.P; if (!P._id) { P._id = new Map(P.nodes.map(n => [n.id, n])); P._ts = []; let t = P.startTime; for (const d of P.timeDeltas) { t += d; P._ts.push(t); } }
  const self = new Map(); let tot = 0;
  for (let i = 0; i < P.samples.length; i++) { const t = P._ts[i]; if (t < a || t > b) continue; const n = P._id.get(P.samples[i]); const cf = n.callFrame; const k = `${cf.functionName || '(anon)'} ${path.basename(cf.url || '')}:${cf.lineNumber + 1}`; const dt = (P.timeDeltas[i + 1] || 1000) / 1000; self.set(k, (self.get(k) || 0) + dt); tot += dt; }
  const top = [...self.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(1)}`);
  const gc = [...self.entries()].filter(([k]) => /garbage collector/.test(k)).reduce((s, [, v]) => s + v, 0);
  out.push({ wd: T.wd, t: T.t, n: T.n, gr: T.gr, grOff: T.grOff, capd: T.capd, rb: T.rb, sampMs: +tot.toFixed(1), gc: +gc.toFixed(1), top, prof: pr.f });
}
out.sort((x, y) => y.t - x.t);
for (const o of out) console.log(JSON.stringify(o));
