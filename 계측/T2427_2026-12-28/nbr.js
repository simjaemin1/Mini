#!/usr/bin/env node
// T2427 — 저장 세계의 온 마을 게시판 이웃 부탁(`nbr`)과 마을 쌍 교역로(제품 무변 · 세계 사본만 씀) → json
//   node nbr.js <세계 db> <날> <낼 json> [기다릴 초]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT, SEC] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2427n-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind();
setTimeout(() => { const SV = H.SimVillages, cc = (t) => t * 32 + 16, vs = SV.clientVillages(), V = {}, routes = {};
  for (const v of vs) { const b = SV.villageBoard(v.id, cc(v.cx), cc(v.cy)); V[v.id] = { name: v.name, cx: v.cx, cy: v.cy, rows: b.rows, nbr: b.nbr }; }
  for (const a of vs) for (const b of vs) if (a.id < b.id) { const R = SV.t2394Route(a.id, b.id); if (R) routes[a.id + '_' + b.id] = Math.round(R.len); }
  fs.writeFileSync(OUT, JSON.stringify({ V, routes })); log(`${path.basename(DB)} 마을 ${vs.length} · 길 난 쌍 ${Object.keys(routes).length} · 이웃 줄 ${Object.values(V).reduce((a, v) => a + v.nbr.length, 0)} · 길 없는 줄 ${Object.values(V).reduce((a, v) => a + v.nbr.filter((r) => !r.way).length, 0)}`);
  for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); }, (+SEC || 3) * 1000);
