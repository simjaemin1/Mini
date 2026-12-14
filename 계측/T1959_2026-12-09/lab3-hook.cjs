// T1959 ③ — protected 가 아닌 칸 가운데 지나는 쌍이 가장 많은 셋: 사유지 선포 판정(급 = 마을 땅 3 · 아니면 2)을 틱 몫으로 끊어 돌려 몫 수 · CPU · 다시 구한 쌍
// t1466-judge-probe.js(T1466_JP_OUT · __t1466v) 뒤에 싣는다. 세계 무변(놓지 않는다).
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
if (!/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const OUT = process.env.T1959_LAB_OUT || '/tmp/t1959/lab3.json';
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js'), ZF = path.join(ROOT, 'server', 'zone.js');
const rec = { rows: [], scan: [], err: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const _p = Module._extensions['.js'];
let readyAt = 0, did = false;
Module._extensions['.js'] = function (m, filename) {
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const now = Date.now(), L = m.exports._t1466L, V = m.exports.__t1466v && m.exports.__t1466v(), st = V && V.state;
        if (L && L.ready && !readyAt) readyAt = now;
        if (!did && readyAt && now - readyAt > 5000 && st && st.routeCache && st.routeCache.size >= 500) { did = true; lab(V, m.exports, L); }
      } catch (e) { rec.err = String(e && e.stack).slice(0, 800); save(); }
      return out;
    };
  }
  return r;
};
function lab(V, SV, L) {
  const H = require.cache[ZF].exports.__testBind(), RR = H.RoadRule, st = V.state, C = new Map();
  for (const [, pts] of st.routeCache) { if (!pts || pts.length < 2) continue; const seen = new Set(); for (let i = 1; i < pts.length; i++) V.cells(pts[i - 1], pts[i], (x, y) => { const z = x * 65536 + y; if (!seen.has(z)) { seen.add(z); C.set(z, (C.get(z) || 0) + 1); } return false; }); }
  const all = [...C.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  rec.day = st.world && st.world.day; rec.routes = st.routeCache.size; rec.budget = SV.t1440Budget ? SV.t1440Budget() : null;
  const mk = (z) => { const x = Math.floor(z / 65536), y = z % 65536, lvl = H._t1440VilLand(x, y) ? 3 : 2; return { x, y, lvl, job: SV.t1440Judge(RR.pieceCell(x, y), { cls: lvl, max: lvl, early: true }) }; };
  const pick = [];
  for (let i = 0; i < all.length && i < 400; i++) {
    const [z, n] = all[i], o = mk(z), c0 = cpuMs(); SV.t1440Step(o.job, 0);
    rec.scan.push({ i, z, x: o.x, y: o.y, n, v: o.job.verdict, cpu: +(cpuMs() - c0).toFixed(1), touch: o.job.touch ? o.job.touch.length : 0, res: o.job.res ? o.job.res.size : 0, fail: o.job.fail ? o.job.fail.length : 0, s5: o.job.n ? o.job.n.s5 | 0 : 0 });
    if (o.job.verdict !== 'protected') pick.push([z, n]);
  }
  if (pick.length < 3) { const top = rec.scan.slice().sort((a, b) => b.cpu - a.cpu); for (const t of top) { if (pick.length >= 3) break; if (!pick.some((q) => q[0] === t.z)) pick.push([t.z, t.n]); } rec.pickBy = 'cpu'; }
  save();
  const B = rec.budget || 16;
  const one = (arm, z, n) => {
    const o = mk(z); let slices = 0, mx = 0; const c0 = cpuMs();
    for (;;) { const s0 = cpuMs(); slices++; const done = SV.t1440Step(o.job, B); const d = cpuMs() - s0; if (d > mx) mx = d; if (done || o.job.phase === 'done' || slices > 100000) break; }
    const j = o.job;
    rec.rows.push({ arm, x: o.x, y: o.y, n, lvl: o.lvl, v: j.verdict, cpu: +(cpuMs() - c0).toFixed(1), jcpu: +(j.cpu || 0).toFixed(1), slices, sliceMax: +mx.toFixed(1), wallEst: +(slices * 1000 / 30 / 1000).toFixed(2), touch: j.touch ? j.touch.length : 0, res: j.res ? j.res.size : 0 }); save();
  };
  for (let rep = 0; rep < 2; rep++) for (const arm of ['before', 'after']) { L.ready = arm === 'after'; try { for (const [z, n] of pick) one(arm + rep, z, n); } finally { L.ready = true; } }
  rec.done = true; save();
  setTimeout(() => process.exit(0), 10);
}
process.on('exit', save);
