#!/usr/bin/env node
// [T2388] 마을에서 마을까지 땅 · 다리로만 걸어 닿나 — 서버 땅 자(물 · 바위 · 다리)로 칸 길을 퍼뜨린 걸음 수.  node wayprobe.js <세계 db> <날> <마을,…> [걸음 상한]
'use strict';
const { PerformanceObserver, performance } = require('perf_hooks'), GC = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) GC.push([e.startTime, e.duration]); }).observe({ entryTypes: ['gc'] });
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, NMS, CAPN] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2388o-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), cc = (t) => t * 32 + 16;
const done = (s) => { log(s); for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(() => {
  const all = H.SimVillages.clientVillages(), CAP = +CAPN || 900, out = ['| 마을 | 닿은 칸 | 끝난 까닭 | 땅으로 닿는 마을(걸음 · 곧은 걸음) | 곧은 600걸음 안인데 안 닿는 마을 |', '|---|---|---|---|---|'];
  for (const v of all.filter((q) => NMS.split(',').includes(q.name))) {
    const W = 2 * CAP + 1, x0 = v.cx - CAP, y0 = v.cy - CAP, S = new Uint8Array(W * W), hit = new Map(); let q = [[v.cx, v.cy]], d = 0, n = 0; S[(v.cy - y0) * W + v.cx - x0] = 1;
    while (q.length && d < CAP) { const nx = []; for (const [x, y] of q) { n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, i = (Y - y0) * W + X - x0; if (X < 0 || Y < 0 || S[i]) continue; S[i] = 1; if (!H.isTerrainBlockedLocal(cc(X), cc(Y))) nx.push([X, Y]); } } d++; q = nx;
      if (d % 5 === 0) for (const o of all) if (o.id !== v.id && !hit.has(o.id)) { for (const [x, y] of q) if (Math.abs(x - o.cx) + Math.abs(y - o.cy) <= 12) { hit.set(o.id, d); break; } } }
    const far = (o) => Math.round(Math.hypot(o.cx - v.cx, o.cy - v.cy));
    out.push(`| ${v.name} | ${n} | ${q.length ? `상한 ${CAP}걸음` : '사방이 물 · 바위'} | ${[...hit].sort((a, b) => a[1] - b[1]).slice(0, 8).map(([k, s]) => { const o = all.find((z) => z.id === k); return `${o.name} ${s} · ${far(o)}`; }).join(', ') || '없음'} | ${all.filter((o) => o.id !== v.id && far(o) <= 600 && !hit.has(o.id)).map((o) => `${o.name} ${far(o)}`).join(', ') || '없음'} |`);
  }
  done(out.join('\n'));
}, 2500);
