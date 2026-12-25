'use strict';
// T2389 계측(제품 무변) — 산 세계 하나에 걸린 부탁마다 "한 번에" ↔ "하나씩" 삯(가방 낱개) 합
//   쓰는 법: node split.js <세계 db> <날> [--post]     --post = 걸린 부탁을 다 거두고 지금 코드로 다시 세운 뒤 잰다
//   판마다 새 장부 · 곳간 사본에 같은 부탁을 걸고 진짜 정산(`events.deliverToVillage` · 곳간 넣기 정본)을 부른다. 새것(묵지 않은 것)만 낸다. 0개로 거절된 납품은 "거절"로 센다.
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), [WORLD, DAYN] = process.argv.slice(2), POST = process.argv.includes('--post');
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2389-${process.pid}.db`); fs.copyFileSync(WORLD, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); await new Promise((r) => setTimeout(r, 2500));
  const SV = H.SimVillages, L = SV.eventLedger, E = require(path.join(ROOT, 'server/events.js')), M = SV.playerVillageDepositMap(), D = L.deliverable;
  if (POST) { const s = SV.villageViewSrc(SV.clientVillages()[0].id); for (const v of SV.clientVillages()) for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); L.scanDay(s.world, s.day + 1); for (let k = 5; k < 8; k++) L.scanDay(s.world, s.day + k); }
  const run = (r, sto, it, one) => {
    const led = E.createLedger({ depositMap: M }), vil = { econ: { storage: Object.assign({}, sto) } }, rq = r.rewQty0 != null ? r.rewQty0 : r.rewQty;
    led.loadRequest(1, { item: r.item, qty: r.qty, filled: 0, rewItem: r.rewItem, rewQty: rq, day: 0 });
    const inv = {}, part = (D.hunt.get(r.item) || {})[it] || 1, n = Math.floor((r.qty - 1) / part + 1e-9) + 1, ri = D.toEcon.get(r.rewItem); let rew = 0, no = 0, given = 0;
    for (let i = 0; i < (one ? n : 1); i++) { inv[it] = one ? 1 : n; const x = E.deliverToVillage({ ledger: led, vil, vid: 1, inventory: inv, item: r.item, deposit: SV.playerVillageDeposit, t2276: { per: SV.t2081Per } }); if (x.ok) { rew += x.rewN; given += one ? 1 : n; } else no++; }
    return { n, rew, no, given, ri };
  };
  const by = {}; let n = 0, more = 0, less = 0, noN = 0; const out = [];
  for (const v of SV.clientVillages()) { const sto = SV.villageByDbId(v.id).econ.storage;
    for (const r of L.board(v.id)) { if (!(r.qty - r.filled > 0)) continue; n++;
      const it = E.requestItems(D, r.item)[0], a = run(r, sto, it, false), b = run(r, sto, it, true);
      if (b.no) noN++; else if (b.rew > a.rew) more++; else if (b.rew < a.rew) less++;
      out.push([v.name, r.item, r.qty, it, a.n, r.rewItem, a.rew, b.rew, b.no, a.rew ? b.rew / a.rew : (b.rew ? Infinity : 1)]); } }
  out.sort((x, y) => Math.abs(Math.log((y[9] || 0.01))) - Math.abs(Math.log((x[9] || 0.01))));
  _l(`${path.basename(WORLD)} 날 ${DAYN}${POST ? ' 다시 세움' : ''}: 부탁 ${n} · 하나씩이 더 받음 ${more} · 덜 받음 ${less} · 하나씩은 거절된 것이 있음 ${noN} · 같음 ${n - more - less - noN}`);
  for (const x of out) _l(`${x[9] === 1 && !x[8] ? '=' : '  '}${x[0]} ${x[1]} ${x[2]}개(${x[3]} ${x[4]}) → ${x[5]} 한 번에 ${x[6]} · 하나씩 ${x[7]}${x[8] ? ` · 거절 ${x[8]}` : ''} · ${(+x[9]).toFixed(2)}배`);
  for (const s of ['', '-wal', '-shm']) fs.rmSync(TMP + s, { force: true }); process.exit(0);
})().catch((e) => { process.stdout.write(String(e && e.stack) + '\n'); process.exit(1); });
