(() => {
  const req = process.getBuiltinModule('module').createRequire('/tmp/t2214/wt/x.js');
  const V = req('/tmp/t2214/wt/server/villages.js'); const P = V.__p3Bind({});
  const C = globalThis.__t2214t = { last: null, iv: [], n: 0, t0: process.uptime() };
  C.fn = (kind, f) => { if (!f || !f.w || f.w.id !== 12 || kind !== 'form-wait') return; const now = process.uptime(); if (C.last != null && C.iv.length < 200000) C.iv.push(now - C.last); C.last = now; C.n++; };
  P._warSnapObserve(C.fn);
  return JSON.stringify({ ok: true });
})()
