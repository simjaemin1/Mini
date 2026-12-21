// T2317 판 밖 재기: 켠 겨울 세계(날 319)에서 마을 쉼터마다 reed(풀 · 갈대 물가) 답 — 155걸음 안 / 먼 찾기(T2315_FAR_STEPS) 안 / 없음 · twig 도 곁에
// 쓰는 법: node probe.js <세계 db> [마을,…]  (T2261_BERRY_SEASON=1 · OFF=1 이면 끔 세계)
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const DB = process.argv[2], ONLY = (process.argv[3] || '').split(',').filter(Boolean);
const C = require(ROOT + '/server/zone-config');
const D = 319.45;
const tmp = path.join(process.env.TMPDIR || '/tmp', 'probe17-' + process.pid + '.db'); if (DB !== 'none') fs.copyFileSync(DB, tmp);   // none = 새 세계
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39991', DB_PATH: tmp, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: process.env.OFF ? '' : '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
C.WORLD.worldEpoch = Date.now() - D * C.WORLD.dayLengthMs;
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  await sleep(3000);
  const mk = (id, x, y) => { const got = []; const p = { playerId: id, id, name: id, x, y, isNpc: false, hunger: 50, thirst: 100, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; p.got = got; return p; };
  const g = mk('probe', 0, 0); H.players.set('sess-probe', g);
  async function ask(kind) { H._t2262Last.delete(g.playerId + '|' + kind); H._t2315Hold.delete(g.playerId + '|' + kind); const n0 = g.got.length; const t0 = Date.now(); H._t2262Ask(g, { kind }); for (let i = 0; i < 400000 && H._t2262Q.length; i++) H._t2262Tick(5); const a = g.got.slice(n0).filter((m) => m.type === 'reach_hint'); return Object.assign({ ms: Date.now() - t0 }, a.length ? a[a.length - 1] : {}); }
  const cell = (A) => A.ok ? (A.far ? 'far ' : '') + A.steps + (A.around ? 'r' : '') : (A.out ? 'out' : 'no');
  const all = (SV.clientVillages() || []).filter((v) => !ONLY.length || ONLY.includes(v.name));
  for (const v of all) {
    let sh = null; try { sh = SV.shelterOf(v.id); } catch (e) {}
    const x = sh ? sh.x : v.cx * 32 + 16, y = sh ? sh.y : v.cy * 32 + 16;
    H._t2182Wake(x, y); g.x = x; g.y = y;
    const R = await ask('reed'), T = await ask('twig');
    console.log(JSON.stringify({ name: v.name, reed: cell(R), reedMs: R.ms, twig: cell(T), twigMs: T.ms }));
  }
  console.log(JSON.stringify({ stat: H._t2315Stat, day: H.gameDayNow ? H.gameDayNow() : null }));
  process.exit(0);
})();
