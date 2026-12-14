// T1952 덧 — 24분 하루(실제 시계) 부팅: 길잡이 표 16장 굽는 시간 + 가장 붐비는 큰길 칸 셋의 사유지 선포 판정 CPU(굽기 전 꼴 · 뒤)
// t1466-judge-probe.js(T1466_JP_OUT · __t1466v 주입) 뒤에 싣는다. 제품 글자 무변.
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
if (!/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const OUT = process.env.T1952_LAND_OUT || '/tmp/t1952/land.json';
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js'), ZF = path.join(ROOT, 'server', 'zone.js');
const T0 = Date.now();
const rec = { t0: T0, ev: [], lab: null, err: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const _p = Module._extensions['.js'];
let last = '', readyAt = 0, did = false, firstTick = 0;
Module._extensions['.js'] = function (m, filename) {
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const now = Date.now(); if (!firstTick) { firstTick = now; rec.firstTick = now - T0; }
        const L = m.exports._t1466L, V = m.exports.__t1466v && m.exports.__t1466v(), st = V && V.state;
        const sig = L ? L.st + '/' + L.k + '/' + L.ready : 'none';
        if (sig !== last) { last = sig; rec.ev.push({ s: (now - T0) / 1000, st: L && L.st, k: L && L.k, ready: L && L.ready, cpu: L && Math.round(L.cpu || 0), routes: st && st.routeCache ? st.routeCache.size : 0, day: st && st.world ? st.world.day : null }); save(); }
        if (L && L.ready && !readyAt) readyAt = now;
        if (!did && readyAt && now - readyAt > 5000 && st && st.routeCache && st.routeCache.size >= 500) { did = true; lab(V, m.exports, L); }
      } catch (e) { rec.err = String(e && e.stack).slice(0, 800); save(); }
      return out;
    };
  }
  return r;
};
function lab(V, SV, L) {
  const H = require.cache[ZF] && require.cache[ZF].exports && require.cache[ZF].exports.__testBind ? require.cache[ZF].exports.__testBind() : null;
  const st = V.state, C = new Map();
  for (const [, pts] of st.routeCache) { if (!pts || pts.length < 2) continue; const seen = new Set(); for (let i = 1; i < pts.length; i++) V.cells(pts[i - 1], pts[i], (x, y) => { const z = x * 65536 + y; if (!seen.has(z)) { seen.add(z); C.set(z, (C.get(z) || 0) + 1); } return false; }); }
  const all = [...C.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const busy = all.slice(0, 3), RR = H && H.RoadRule;
  rec.lab = { s: (Date.now() - T0) / 1000, routes: st.routeCache.size, cells: C.size, rows: [] }; save();
  const one = (arm, z, n) => {
    const x = Math.floor(z / 65536), y = z % 65536, lvl = H._t1440VilLand(x, y) ? 3 : 2;
    const job = SV.t1440Judge(RR.pieceCell(x, y), { cls: lvl, max: lvl, early: true });
    const c0 = cpuMs(), w0 = Date.now(); SV.t1440Step(job, 0);
    rec.lab.rows.push({ arm, x, y, n, lvl, v: job.verdict, cpu: +(job.cpu || 0).toFixed(1), cpuAll: +(cpuMs() - c0).toFixed(1), wall: Date.now() - w0, pairs: job.touch ? job.touch.length : 0 }); save();
  };
  for (let rep = 0; rep < 2; rep++) {
    for (const arm of ['before', 'after']) {
      L.ready = arm === 'after';   // 굽기 전 꼴 = 표가 없는 것처럼(ready 만 내림 · 판정 뒤 되돌림)
      try { for (const [z, n] of busy) one(arm + rep, z, n); } finally { L.ready = true; }
    }
  }
  rec.lab.done = true; save();
  if (process.env.T1952_LAND_EXIT === '1') setTimeout(() => process.exit(0), 10);
}
process.on('exit', save);
