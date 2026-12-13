// 날마다 100 ms 넘는 조각 — blocks-attr.json(T2103 판 프로파일 붙인 막힘)에서 뿌리 이름별로 모음
const fs = require('fs');
const G = /^\(anon\)|^onGameTick|^tick |^step |^g |^_drainTickJobs|^deferLate|^_t731Tick|^_dayEdge|garbage|^processTicksAndRejections|^listOnTimeout/;
const agg = new Map();
for (const f of process.argv.slice(2)) {
  const A = JSON.parse(fs.readFileSync(f, 'utf8')); const tag = f.split('/').slice(-2)[0];
  for (const x of A.blocks) { if (x.ms <= 100) continue;
    const top = x.incl.filter(([n]) => !G.test(n)); if (!top.length) continue;
    let k = top[0][0].split(' ')[0];
    if (/_warSnapRequest|_warSnapAtomicSave/.test(k)) k = '원자 저장(_warSnapAtomicSave)';
    if (/gracefulShutdown|t728Shutdown/.test(k)) k = '종료 저장';
    const boot = x.t < 3000;
    const o = agg.get(k) || { n: 0, boot: 0, ms: [], runs: new Set(), sub: top.slice(1, 3).map(([n]) => n.split(' ')[0]).join(' > ') };
    o.n++; if (boot) o.boot++; o.ms.push(x.ms); o.runs.add(tag); agg.set(k, o);
  } }
const rows = [...agg].sort((a, b) => b[1].n - a[1].n);
for (const [k, o] of rows) { o.ms.sort((a, b) => a - b); console.log([k, o.n, o.boot, o.ms[0] + ' ~ ' + o.ms[o.ms.length - 1], [...o.runs].join(','), o.sub].join(' | ')); }
