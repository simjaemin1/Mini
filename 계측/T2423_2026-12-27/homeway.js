#!/usr/bin/env node
// T2423 — 광맥에서 마을 가운데까지: 곧은 줄이 막히는 첫 칸 · 걸어서 돌아가는 진짜 걸음.  node --experimental-sqlite homeway.js <세계 db> <날> <마을> <칸x:칸y;…>
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, NAME, AT] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2423h-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), cc = (t) => t * 32 + 16;
setTimeout(() => { try {
  const v = H.SimVillages.clientVillages().find((q) => q.name === NAME); log(NAME, v.cx, v.cy);
  for (const s of AT.split(';')) {
    const [x, y] = s.split(':').map(Number), D = Math.hypot(v.cx - x, v.cy - y); let hit = null;
    for (let t = 0; t <= D && !hit; t += 0.5) { const a = Math.floor(x + (v.cx - x) * t / D), b = Math.floor(y + (v.cy - y) * t / D); if (H.isTerrainBlockedLocal(cc(a), cc(b))) hit = [a, b, Math.round(D - t)]; }
    const S = H._t2262Open(cc(x), cc(y), true, 600, (a, b) => (Math.hypot(a - v.cx, b - v.cy) <= 6 ? [a, b] : null)); H._t2262Run(S, Infinity);
    log(`${s} 곧게 ${Math.round(D)} · 막히는 첫 칸 ${hit ? hit.slice(0, 2) + '(마을까지 ' + hit[2] + ')' : '없음'} · 진짜 걸음 ${S.res ? Math.round(S.res.d) : '못 감'}`);
  }
} catch (e) { log(e.stack); } for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); }, 2500);
