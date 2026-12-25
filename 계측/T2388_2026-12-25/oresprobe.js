#!/usr/bin/env node
// [T2388] 걸린 광석 부탁마다 빈손 새 손님이 마을 한복판에서 드는 분(서버 칸 물음 ores 의 답 · 걸음 + 캐는 분).  node oresprobe.js <세계 db> <날> <all | 마을,…>   (T2374 tidalprobe.js 를 줄인 것)
'use strict';
const { PerformanceObserver, performance } = require('perf_hooks'), GC = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) GC.push([e.startTime, e.duration]); }).observe({ entryTypes: ['gc'] });
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, NMS] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2388o-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1' });
const log = console.log; console.log = console.warn = console.error = () => {};
const RQ = {}; { const D = new (require('better-sqlite3'))(TMP, { readonly: true }); for (const r of D.prepare("select vid, item, qty - filled n, rew_item ri, rew_qty rq from village_requests where item like 'ore%' and qty - filled >= 1 order by vid, item").all()) (RQ[r.vid] = RQ[r.vid] || []).push(r); D.close(); }
const ITEMS = {}; for (const k in RQ) ITEMS[k] = RQ[k].map((r) => r.item).join(',');
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [], cc = (t) => t * 32 + 16;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const done = (s) => { log(s); for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(async () => {
  H.players.set('s1', g);
  const all = H.SimVillages.clientVillages(), V = NMS === 'all' ? all.filter((q) => RQ[q.id]) : all.filter((q) => NMS.split(',').includes(q.name)).filter((q) => RQ[q.id]), out = [];
  for (const v of V) {
    g.x = cc(v.cx); g.y = cc(v.cy); H._t2182Wake(g.x, g.y); H._t2262Last.clear();
    const n = got.length, SL = []; H._t2262Ask(g, { kind: 'ores', item: ITEMS[v.id] });
    while (H._t2262Q.length && SL.length < 1e5) { const t = performance.now(); H._t2262Tick(2); SL.push([t, performance.now() - t]); if (SL.length % 50 === 0) await new Promise((r) => setImmediate(r)); }
    await new Promise((r) => setTimeout(r, 5));
    const a = got.slice(n).filter((m) => m.type === 'reach_hint').pop(), net = SL.map(([t, d]) => d - GC.filter((q) => q[0] >= t && q[0] < t + d).reduce((x, q) => x + q[1], 0));
for (const r of RQ[v.id]) { const q = a && a.list ? a.list[r.item] : undefined; out.push(`| ${v.name} | ${r.item} ${r.n} | ${r.ri} ${(+r.rq).toFixed(1)} | ${q ? (+q.walk).toFixed(1) : '-'} | ${q ? (+q.one).toFixed(1) : '-'} | ${q ? (+q.walk + q.one * r.n).toFixed(1) : q === null ? '닿는 광맥 없음' : '답 없음 ' + JSON.stringify(a)} |`); }
  }
  done(['| 마을 | 부탁 | 삯 | 걸음 분 | 하나 캐는 분 | 합 분 |', '|---|---|---|---|---|---|'].concat(out).join('\n'));
}, 2500);
