#!/usr/bin/env node
// T2366 — 손님 판(가을 광산4)에서 갈대 ↔ 잔가지 글이 오가던 두 칸에서 서버 칸 물음 답을 차례로 본다.  node reedprobe.js <세계 db> <날> <x,y> [x,y …]  (절대 px · 켠 땅은 앞 자리부터 쌓인다)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, ...XY] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2366r-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2261_BERRY_SEASON: '1' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [];
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: { fiber: 1 }, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
setTimeout(() => {
  H.players.set('s1', g);
  for (const s of XY) { const [x, y] = s.split(',').map(Number); g.x = x; g.y = y; H._t2182Wake(x, y);
    for (const kind of ['twig', 'reed']) { H._t2262Last.delete('q|' + kind); const n = got.length; H._t2262Ask(g, { kind }); let k = 0; while (H._t2262Q.length && k++ < 5000) H._t2262Tick(Date.now()); log(s, kind, JSON.stringify(got.slice(n).filter((m) => m.type === 'reach_hint').pop())); } }
  for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0);
}, 2500);
