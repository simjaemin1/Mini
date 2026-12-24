#!/usr/bin/env node
// T2366 할 일 3 — 바위 · 먹을 것 칸 물음: 손님 둘레 5×5 청크만 켠 답 ↔ 넓게 켠 답.  node farprobe.js <세계 db> <날> <마을> <dx,dy 걸음>
//   한 프로세스에 자리 하나(켠 청크가 쌓이면 좁은 답이 넓은 답이 된다). 조각 = 2 ms 몫 · 가장 긴 조각도 적는다.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, NM, OFF] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2366f-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [], cc = (t) => t * 32 + 16;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const done = (s) => { log(s); for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(() => {
  H.players.set('s1', g); const v = H.SimVillages.clientVillages().find((q) => q.name === NM), [dx, dy] = OFF.split(',').map(Number);
  let x = cc(v.cx + dx), y = cc(v.cy + dy);
  for (let r = 0; r < 20 && H.isTerrainBlockedLocal(x, y); r++) x += 32;
  if (H.isTerrainBlockedLocal(x, y)) return done(`| ${DAYN} | ${NM} | ${OFF} | 못 섬 |||`);
  g.x = x; g.y = y; H._t2182Wake(x, y);
  const ask = (kind) => { H._t2262Last.delete('q|' + kind); H._t2262Stat.sliceMax = 0; const n = got.length; let h0 = process.hrtime(); H._t2262Ask(g, { kind }); let h = process.hrtime(h0); const pre = h[0] * 1e3 + h[1] / 1e6; let sl = 0; while (H._t2262Q.length && sl++ < 1e6) H._t2262Tick(2);
    const a = got.slice(n).filter((m) => m.type === 'reach_hint').pop(); return [a && (a.ok ? `${a.dir} ${a.steps}걸음 ${a.res || ''}` : a.out ? '밖' : '없음'), sl, H._t2262Stat.sliceMax.toFixed(1), pre.toFixed(1)]; };
  const K = ['rock', 'food'], a = K.map(ask);
  for (let ax = -6144; ax <= 6144; ax += 1024) for (let ay = -6144; ay <= 6144; ay += 1024) H._t2182Wake(x + ax, y + ay);
  const b = K.map(ask);
  done(K.map((k, i) => `| ${DAYN} | ${NM} | ${OFF} | ${k} | ${a[i][0]} (${a[i].slice(1).join('/')}) | ${b[i][0]} (${b[i].slice(1).join('/')}) | ${a[i][0] === b[i][0] ? '같음' : '갈림'} |`).join('\n'));
}, 2500);
