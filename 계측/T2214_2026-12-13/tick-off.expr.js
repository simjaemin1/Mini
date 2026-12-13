(() => {
  const req = process.getBuiltinModule('module').createRequire('/tmp/t2214/wt/x.js');
  const V = req('/tmp/t2214/wt/server/villages.js'); const P = V.__p3Bind({});
  const C = globalThis.__t2214t; P._warSnapObserve(null);
  const a = C.iv.slice().sort((x, y) => x - y), n = a.length, q = p => a[Math.min(n - 1, Math.floor(p * n))] * 1000;
  const over = t => a.filter(x => x * 1000 > t).length;
  return JSON.stringify({ n, span: process.uptime() - C.t0, med: q(0.5), p90: q(0.9), p99: q(0.99), max: a[n - 1] * 1000, sum: a.reduce((s, x) => s + x, 0), over16: over(16), over33: over(33), over50: over(50), over100: over(100) });
})()
