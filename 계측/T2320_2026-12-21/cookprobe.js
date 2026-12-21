// T2320 판 밖 재기: 켠 겨울 세계(날 319)에서 판 손님(임업1)이 굽는 불을 찾아 걸은 자리마다 cook 칸 물음 —
//   답(쪽 · 걸음 · 고른 불 gx,gy) · 길 찾기 CPU ms · 조각 수(조각 = 틱마다 몫 · 몫 2 ms / 0.5 ms 로 벽시계 어림)
// 쓰는 법: node cookprobe.js <세계 db> <run.json> [손님 이름=임업1] [초 앞,뒤=390,745]
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const DB = process.argv[2], RUN = process.argv[3], WHO = process.argv[4] || '임업1', [S0, S1] = (process.argv[5] || '390,745').split(',').map(Number);
const C = require(ROOT + '/server/zone-config');
const D = +(process.env.DAYF || 319.45);
const tmp = path.join(process.env.TMPDIR || '/tmp', 'cookprobe-' + process.pid + '.db'); fs.copyFileSync(DB, tmp);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39992', DB_PATH: tmp, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: process.env.OFF ? '' : '1', T2316_WINTER_TWIG: process.env.OFF ? '' : '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
C.WORLD.worldEpoch = Date.now() - D * C.WORLD.dayLengthMs;
const G = JSON.parse(fs.readFileSync(RUN, 'utf8')).guests.find((g) => g.vname === WHO);
const pos = [];
for (const [sec, t] of G.notices) { const m = /텔레포트 → \((\d+),(\d+)\)/.exec(t); if (m && sec >= S0 && sec <= S1) pos.push([sec, +m[1], +m[2]]); }
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
  const H = Zone.__testBind();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  await sleep(3000);
  const got = [];
  const g = { playerId: 'probe', id: 'probe', name: 'probe', x: 0, y: 0, isNpc: false, hunger: 30, thirst: 100, hp: 100, maxHp: 100, inventory: { crucian: 1 }, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('sess-probe', g);
  const out = [];
  for (const [sec, x, y] of pos) {
    g.x = x; g.y = y; H._t2182Wake(x, y);
    const KIND = process.env.KIND || 'cook'; H._t2262Last.delete('probe|' + KIND);
    const n0 = got.length, c0 = process.cpuUsage(); let sl = 0, pops = 0;
    H._t2262Ask(g, { kind: KIND }); const q = H._t2262Q[0];
    for (let i = 0; i < 400000 && H._t2262Q.length; i++) { if (H._t2262Q[0] === q) pops = q.S.pops; H._t2262Tick(+(process.env.SLICE || 2)); sl++; }
    const cu = process.cpuUsage(c0), ms = (cu.user + cu.system) / 1000;
    const a = got.slice(n0).filter((m) => m.type === 'reach_hint').pop() || {};
    const r = { sec, x, y, ok: a.ok, dir: a.dir, steps: a.steps, around: a.around, gx: a.gx, gy: a.gy, bk: a.bk, cpuMs: +ms.toFixed(1), slices: sl, pops };
    out.push(r); console.log(JSON.stringify(r));
  }
  console.log(JSON.stringify({ stat: { asks: H._t2262Stat.asks, gated: H._t2262Stat.gated, sliceMax: H._t2262Stat.sliceMax } }));
  process.exit(0);
})();
