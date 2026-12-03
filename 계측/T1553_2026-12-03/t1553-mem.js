#!/usr/bin/env node
// (@regress 없음 — T1553 계측 · 러너 밖) 한 시간 걷는 봇의 클라 메모리 — t1529-mem.js 꼴 그대로(마을 52곳을 잇는 줄 · 순간 이동 32 px / 0.05초 · 걸음 64 px/s × 3,600초 = 230,400 px) · 느린 중계 없음.
//   크롬 = JS 힙(가득 청소 뒤 `Runtime.getHeapUsage`) · WebKit = WebKitWebProcess RSS(/proc · 가득 청소 수단 없음 — 그대로 잰다).
//   쓰는 법: node t1553-mem.js --engine webkit|chrome --arm off|on --seed <db> --out <json> [--dist 230400]
'use strict';
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const L = require('./t1553-lib'), P = require('./t1553-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
require(path.join(L.ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const ENG = arg('--engine', 'chrome'), ARM = arg('--arm', 'off'), SEED = arg('--seed'), OUT = arg('--out'), DIST = +arg('--dist', '230400');
const ENV = ARM === 'on' ? { T1529_WELCOME_BOX: '1' } : {};
const { sleep } = L;
const SY = require(path.join(L.ROOT, 'scripts', 't1446-synth'));
const V = (() => { const l = console.log; console.log = () => {}; try { return SY.villageCenters(); } finally { console.log = l; } })();
function route() {   // t1529-mem.js 와 같은 줄
  const { ZONES } = require(path.join(L.ROOT, 'server', 'zone-config')), SQ = ZONES.hanbando.mainSquare;
  const left = V.vils.map((v) => [v.cx * 32 + 16, v.cy * 32 + 16]); const pts = [[SQ.x, SQ.y]];
  while (left.length) { const [x, y] = pts[pts.length - 1]; let bi = 0, bd = Infinity; for (let i = 0; i < left.length; i++) { const d = Math.hypot(left[i][0] - x, left[i][1] - y); if (d < bd) { bd = d; bi = i; } } pts.push(left.splice(bi, 1)[0]); }
  const steps = []; let dist = 0;
  for (let i = 1; i < pts.length && dist < DIST; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 32));
    for (let j = 1; j <= n && dist < DIST; j++) { steps.push([Math.round(x0 + (x1 - x0) * j / n), Math.round(y0 + (y1 - y0) * j / n)]); dist += Math.hypot(x1 - x0, y1 - y0) / n; } }
  return { steps, dist: Math.round(dist), vils: pts.length };
}
function webkitRssMB() {   // 이 세션의 MiniBrowser 아래 WebKitWebProcess RSS 합(KB → MB) · 프로세스별도 돌려준다
  try {
    const rows = execSync('ps -eo pid=,ppid=,rss=,args=').toString().split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = /^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/.exec(l); return m && { pid: +m[1], ppid: +m[2], rss: +m[3], cmd: m[4] }; }).filter(Boolean);
    const mb = rows.filter((r) => /MiniBrowser/.test(r.cmd) && !/WebKit(Web|Network|GPU)Process/.test(r.cmd)).sort((a, b) => b.pid - a.pid)[0]; if (!mb) return null;
    const kids = rows.filter((r) => r.ppid === mb.pid && /WebKitWebProcess/.test(r.cmd));
    return { web: +(kids.reduce((a, r) => a + r.rss, 0) / 1024).toFixed(1), net: +(rows.filter((r) => r.ppid === mb.pid && /WebKitNetworkProcess/.test(r.cmd)).reduce((a, r) => a + r.rss, 0) / 1024).toFixed(1), ui: +(mb.rss / 1024).toFixed(1), n: kids.length };
  } catch (e) { return null; }
}
(async () => {
  const out = { engine: ENG, arm: ARM, env: ENV, dist: DIST, at: new Date().toISOString(), pts: [] };
  const t00 = Date.now(); let world = null, E = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: 0 }); await sleep(20000);
    E = await L.open(ENG); out.ua = E.ua;
    await E.goto('http://localhost:3010/');
    for (let k = 0; k < 480; k++) { let ok = false; try { ok = !!(await E.exA(P.READY)); } catch (e) {} if (ok) break; await sleep(250); }
    await E.exA(P.HOOK.replace(/window\.requestAnimationFrame = function[\s\S]*?\n    };\n    document/, 'document'));   // 메모리 판 — rAF 감쌈 없이(소켓 기록만)
    await E.exA(P.CLICK);
    for (let k = 0; k < 720; k++) { let ok = false; try { ok = !!(await E.exA(P.ENTERED)); } catch (e) {} if (ok) break; await sleep(250); }
    await sleep(6000);
    const meas = async (label, done) => {
      let heap = null;
      if (ENG === 'chrome') { await E.cdp.send('HeapProfiler.collectGarbage'); await sleep(300); await E.cdp.send('HeapProfiler.collectGarbage'); const h = await E.cdp.send('Runtime.getHeapUsage'); heap = { usedMB: +(h.usedSize / 1048576).toFixed(1), totalMB: +(h.totalSize / 1048576).toFixed(1) }; }
      const rss = ENG === 'webkit' ? webkitRssMB() : null;
      const s = await E.exA("const c = conns.get('hanbando'); const t = window.Terrain && Terrain.ZONE_TERRAIN && Terrain.ZONE_TERRAIN.hanbando; return { roads: c && c.roads ? c.roads.size : -1, blds: c && c.buildings ? c.buildings.size : -1, rivers: t ? (t.rivers || []).length : -1 };");
      out.pts.push(Object.assign({ label, done, atSec: Math.round((Date.now() - t00) / 1000), heap, rss }, s));
    };
    await meas('들어감', 0);
    const R = route(); out.route = { steps: R.steps.length, dist: R.dist, vils: R.vils };
    const tw = Date.now();
    await E.exA("const steps = arguments[0]; window.__mWalk = { i: 0 }; const W = window.__mWalk; W.iv = setInterval(() => { if (W.i >= steps.length) { clearInterval(W.iv); W.done = true; return; } const [x, y] = steps[W.i++]; window.__sendPrimary({ type: 'teleport_debug', x, y }); }, 50); return true;", [R.steps]);
    let next = 0.1;
    for (;;) {
      await sleep(2000);
      const w = await E.exA('return { i: window.__mWalk.i, done: !!window.__mWalk.done };');
      const frac = w.i / R.steps.length;
      if (frac >= next || w.done) { await meas(`${Math.round(Math.min(frac, 1) * 100)}%`, +frac.toFixed(3)); next += 0.1; }
      if (w.done) break;
      if (Date.now() - tw > 25 * 60 * 1000) { out.timeout = true; break; }
    }
    out.walkSec = Math.round((Date.now() - tw) / 1000);
    out.errs = await E.exA('return (window.__errs || []).length || 0;');
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 800); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ engine: ENG, arm: ARM, err: out.err, route: out.route, walkSec: out.walkSec, pts: out.pts.map((p) => [p.label, p.heap ? p.heap.usedMB : (p.rss ? p.rss.web : null), p.blds]) }).slice(0, 1500));
  process.exit(0);
})();
