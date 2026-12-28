#!/usr/bin/env node
// T2429 할 일 1 — 자리마다 「굽는 불」 칸 물음(cook) 답 표(진짜 존 함수).  node cookspot.js <세계 db> <날> "이름:x,y;이름:x,y"(존 로컬 px — 판 run.json 의 segs[].me)
//   자리마다: 선 칸이 막혔나 · 답 · 상한 없이 넓힌 길(걸음). 조각 = 2 ms 몫.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), [DB, DAYN, AT] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2429c-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + +(process.env.PH || 0.5)) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [];
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const end = () => { for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(() => { try {
  H.players.set('s1', g);
  log('| 선 자리 | 칸 | 막힌 칸 | 답 | 셈 ms |\n| --- | --- | --- | --- | --- |');
  for (const s of AT.split(';')) {
    const [n, xy] = s.split(':'), [x, y] = xy.split(',').map(Number); g.x = x; g.y = y; H._t2182Wake(x, y); H._t2262Last.clear();
    const m0 = got.length, h = process.hrtime(); H._t2262Ask(g, { kind: 'cook' }); let sl = 0; while (H._t2262Q.length && sl++ < 1e6) H._t2262Tick(2);
    const e = process.hrtime(h), a = got.slice(m0).filter((m) => m.type === 'reach_hint').pop();
    log(`| ${n} | ${Math.floor(x / 32)},${Math.floor(y / 32)} | ${H.isTerrainBlockedLocal(x, y)} | ${a ? (a.ok ? `${a.bk} ${a.steps}걸음 (${a.gx},${a.gy})` : a.out ? '둘레 밖' : '없음') : '답 없음'} | ${(e[0] * 1e3 + e[1] / 1e6).toFixed(0)} |`);
  }
} catch (e) { log(e.stack); } end(); }, 2500);
