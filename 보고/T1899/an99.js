// an91.js — T1891 서버 한 쌍 표(obs91 마을-날 줄 → 팔마다 합)
const fs = require('fs'), path = require('path');
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const out = {};
for (const a of ["OFF","ON","ONNG"]) {
  const D = path.join('/tmp/t1891', a); const fl = fs.readdirSync(D).filter((f) => f.startsWith('obs.json.'));
  const byD = new Map();
  const rrS = {}; let arr = 0, aband = 0, amt = 0;
  for (const f of fl) { const R = JSON.parse(fs.readFileSync(path.join(D, f))).rows; R.slice(1).forEach((r) => { arr += r.arr; aband += r.aband; amt += r.amt; }); const lr = R[R.length - 1] && R[R.length - 1].rr; if (lr) for (const k in lr) rrS[k] = +((rrS[k] || 0) + lr[k]).toFixed(1); }
  for (const f of fl) for (const r of JSON.parse(fs.readFileSync(path.join(D, f))).rows) { const o = byD.get(r.d) || { d: r.d, dc: 0, pop: 0, fd: 0, em: 0, dead: 0, arr: 0, aband: 0, amt: 0, car: 0, gv: 0, rr: [] }; for (const k of ['pop', 'fd', 'em', 'dead', 'arr', 'aband', 'amt', 'car', 'gv']) o[k] += r[k] || 0; o.dc = Math.max(o.dc, r.dc || 0); if (r.rr) o.rr.push(r.rr); byD.set(r.d, o); }
  const ds = [...byD.values()].sort((x, y) => x.d - y.d); const f = ds[0], l = ds[ds.length - 1];
  const firsts = new Set(); for (const f of fl) { const R = JSON.parse(fs.readFileSync(path.join(D, f))).rows; if (R[0]) firsts.add(R[0].d); } const dcs = ds.filter((x) => !firsts.has(x.d)).map((x) => x.dc).filter((x) => x > 0);
  const rrL = l.rr.reduce((s, r) => { for (const k in r) s[k] = +((s[k] || 0) + r[k]).toFixed(1); return s; }, {});
  out[a] = { files: fl.length, d0: f.d, d1: l.d, pop0: f.pop, pop1: l.pop, fd: l.fd - f.fd, em: l.em - f.em, dead: l.dead - f.dead, arr, aband, amt: +amt.toFixed(0), daySmed: med(dcs), daySmax: dcs.length ? Math.max(...dcs) : null, gv1: l.gv, rr: rrS };
}
console.log(JSON.stringify(out, null, 1));
