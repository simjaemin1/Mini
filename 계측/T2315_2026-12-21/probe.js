// T2315 scratch probe: 켠 겨울 세계(날 319)에서 마을 쉼터마다 twig/reed/fish/food 답 + twig 먼 거리(cap 크게)
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = '/home/user/Mini';
const DB = process.argv[2], CAP = +(process.argv[3] || 800), ONLY = (process.argv[4] || '').split(',').filter(Boolean);
const C = require(ROOT + '/server/zone-config');
const D = 319.45;
const tmp = '/home/user/t2315w/probe-' + process.pid + '.db'; if (DB !== 'none') fs.copyFileSync(DB, tmp);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39991', DB_PATH: tmp, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: process.env.OFF ? '' : '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
C.WORLD.worldEpoch = Date.now() - D * C.WORLD.dayLengthMs;
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  await sleep(3000);
  let offB = 0, bush = 0; for (const r of H.resources.values()) if (r && r.type === 'berry_bush') { bush++; if (r.bsOff) offB++; }
  const mk = (id, x, y) => { const got = []; const p = { playerId: id, id, name: id, x, y, isNpc: false, hunger: 50, thirst: 100, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; p.got = got; return p; };
  const g = mk('probe', 0, 0); H.players.set('sess-probe', g);
  async function ask(kind) { H._t2262Last.delete(g.playerId + '|' + kind); const n0 = g.got.length; H._t2262Ask(g, { kind }); for (let i = 0; i < 200000 && H._t2262Q.length; i++) H._t2262Tick(5); const a = g.got.slice(n0).filter((m) => m.type === 'reach_hint'); return a.length ? a[a.length - 1] : null; }
  const rows = [];
  const all = (SV.clientVillages() || []).filter((v) => !ONLY.length || ONLY.includes(v.name));
  for (const v of all) {
    let sh = null; try { sh = SV.shelterOf(v.id); } catch (e) {}
    const x = sh ? sh.x : v.cx * 32 + 16, y = sh ? sh.y : v.cy * 32 + 16;
    H._t2182Wake(x, y); g.x = x; g.y = y;
    const row = { name: v.name };
    for (const k of ['food', 'twig', 'reed', 'fish', 'cook']) { const t0 = Date.now(); const A = await ask(k); if (k === 'twig') { row.twigMs = Date.now() - t0; row.twigFar = !!(A && A.far); } row[k] = A ? (A.ok ? A.steps + (A.around ? 'r' : '') : (A.out ? 'out' : 'no')) : '-'; }
    if (row.twig === 'no' || row.twig === 'out') {
      const t0 = Date.now(); const S = H._t2262Open(x, y, true, CAP, null); S.goal = H._t2304TwigGoal(g); H._t2262Run(S, Infinity);
      row.twigFar = S.res ? Math.round(S.res.d) : 'none<' + CAP; row.farMs = Date.now() - t0; row.pops = S.pops;
    }
    { const G = H._t2304CookGoal(g); const fs2 = new Set(); for (const v2 of G.values()) fs2.add(v2[2] + ',' + v2[3] + ',' + v2[4]); row.fires = [...fs2]; }
    rows.push(row); console.log(JSON.stringify(row));
  }
  console.log('bush', bush, 'off', offB, 'day', H.gameDayNow ? H.gameDayNow() : '?');
  process.exit(0);
})();
