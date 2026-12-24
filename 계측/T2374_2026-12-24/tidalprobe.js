#!/usr/bin/env node
// T2374 — 갯벌 칸 물음(소금 부탁)의 답과 가장 긴 조각 ms(GC 뺌).  node tidalprobe.js <세계 db> <날> <마을,마을…>   (farprobe.js 를 줄인 것)
// 원래: T2366 할 일 3 — 바위 · 먹을 것 칸 물음: 손님 둘레 5×5 청크만 켠 답 ↔ 넓게 켠 답.  node farprobe.js <세계 db> <날> <마을> <dx,dy 걸음>
'use strict';
const { PerformanceObserver, performance } = require('perf_hooks'), GC = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) GC.push([e.startTime, e.duration]); }).observe({ entryTypes: ['gc'] });
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, NMS] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2374t-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [], cc = (t) => t * 32 + 16;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const done = (s) => { log(s); for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(async () => {
  H.players.set('s1', g);
  const all = H.SimVillages.clientVillages(), V = NMS === 'all' ? all : all.filter((q) => NMS.split(',').includes(q.name)), out = [];
  for (const v of V) {
    g.x = cc(v.cx); g.y = cc(v.cy); H._t2182Wake(g.x, g.y); H._t2262Last.clear();
    const n = got.length, SL = []; H._t2262Ask(g, { kind: 'tidal' });
    while (H._t2262Q.length && SL.length < 1e5) { const t = performance.now(); H._t2262Tick(2); SL.push([t, performance.now() - t]); if (SL.length % 50 === 0) await new Promise((r) => setImmediate(r)); }
    await new Promise((r) => setTimeout(r, 5));
    const a = got.slice(n).filter((m) => m.type === 'reach_hint').pop(), net = SL.map(([t, d]) => d - GC.filter((q) => q[0] >= t && q[0] < t + d).reduce((x, q) => x + q[1], 0));
    out.push(`| ${v.name} | ${a ? (a.ok ? `${a.dir} ${a.steps}걸음` : a.out ? '밖' : '없음') : '답 없음'} | ${SL.length} | ${Math.max(0, ...SL.map((q) => q[1])).toFixed(1)} | ${Math.max(0, ...net).toFixed(1)} |`);
  }
  done(['| 마을 | 갯벌 | 조각 | 가장 긴 조각 ms | GC 뺌 |', '|---|---|---|---|---|'].concat(out).join('\n'));
}, 2500);
