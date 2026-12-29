#!/usr/bin/env node
// T2442 — 온 마을 51 의 빈터 문 길을 한 순간에 세는 자(제품 무변 · 세계 사본만 씀 · T2427 nbr.js 에 집터 재료를 더함)
//   pend = 저장된 집터 행은 있는데 아직 안 선 것 — 첫 하루 마감(24분 안)에 1단계 · 재료 0 으로 다시 선다(`_siteRise(vil, ps, 1)`)
//   node doors.js <세계 db | none> <날> <낼 json> [기다릴 초]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT, SEC] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2442d-${process.pid}.db`); if (DB !== 'none') fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.3) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
setTimeout(() => { const SV = H.SimVillages, cc = (t) => t * 32 + 16, vs = SV.clientVillages(), V = {}, dm = SV.playerVillageDepositMap();
  for (const v of vs) { const b = SV.villageBoard(v.id, cc(v.cx), cc(v.cy)), w = SV.villageByDbId(v.id), pend = !w._site && !!w._pendSite, x = w._site || (pend ? { stage: 1, mat: {} } : null), need = x ? E.hutEconStage(x.stage | 0) || {} : {}, lack = {};
    for (const k of Object.keys(need)) { const q = need[k] - (+((x.mat || {})[k]) || 0); if (q > 1e-6) lack[k] = { q: +q.toFixed(2), ids: Object.keys(dm).filter((i) => dm[i] === k) }; }
    V[v.id] = { name: v.name, cx: v.cx, cy: v.cy, rows: b.rows, nbr: b.nbr, site: x ? { stage: x.stage | 0, lack, pend } : null }; }
  const R = {}; for (const a of vs) for (const b of vs) if (a.id < b.id) { const r = SV.t2394Route(a.id, b.id); if (r) R[a.id + '_' + b.id] = Math.round(r.len); }
  fs.writeFileSync(OUT, JSON.stringify({ V, routes: R, cfg: H._t1120Cfg() })); log(`${path.basename(DB)} 마을 ${vs.length} · 집터 ${Object.values(V).filter((v) => v.site).length} · 재료 모자란 집터 ${Object.values(V).filter((v) => v.site && Object.keys(v.site.lack).length).length} · 길 난 쌍 ${Object.keys(R).length} · 이웃 줄 ${Object.values(V).reduce((a, v) => a + v.nbr.length, 0)}`);
  for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); }, (+SEC || 5) * 1000);
