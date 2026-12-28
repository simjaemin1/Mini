'use strict';
// T2439 계측(제품 무변) — 세계 하나를 존 안에 띄워 ① 고를 수 있는 시작 마을 ② 모자란데 부탁이 안 선 품목의 까닭(삯을 못 갚음 · 쉬는 중) ③ 하루 장부를 한 번 더 넘긴 뒤 선 부탁.
//   쓰는 법: node scan.js <세계.db | none> <날> <out.json>
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), [WORLD, DAYN, OUT, FORCE] = process.argv.slice(2);   // FORCE = 부족 문턱 날 수(없으면 제품 값 5 — 후보 셈용 · 되돌리지 않는 사본 위)
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2439-${process.pid}.db`); if (WORLD !== 'none') fs.copyFileSync(WORLD, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
(async () => {
  const log = console.log; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); await new Promise((r) => setTimeout(r, 2500));
  const SV = H.SimVillages, L = SV.eventLedger, D = L.deliverable, E = require(path.join(ROOT, 'server/events.js')), V2 = require(path.join(ROOT, 'sim/economy-sim-v2')), Onb = require(path.join(ROOT, 'server/onboarding.js'));
  const vs = SV.clientVillages(), src = SV.villageViewSrc(vs[0].id), world = src.world, day = src.day, boards = () => { const o = {}; for (const v of vs) o[v.id] = L.board(v.id).map((r) => [r.item, r.qty, r.rewItem, r.rewQty, r.day, r.fit || '']); return o; };
  const before = boards(), why = [];
  if (FORCE) L.cfg.SHORT_DAYS = +FORCE;
  L.scanDay(world, day + 1); const after = boards();
  for (const v of vs) { const e = SV.villageByDbId(v.id).econ, P = E.pricesFresh(V2, e);
    for (const r of D.fromEcon) { const d = L.detOf(v.id, r); if (!d || !d.short || after[v.id].some((q) => q[0] === r)) continue;
      const c = Object.keys(e.storage).filter((k) => k !== r && k[0] !== '_' && D.toEcon.has(k) && e.storage[k] > 0 && P[k] > 0)
        .map((k) => { const pay = E.payableQty(e.storage[k], L.cfg.REW_STOCK_FRAC); return { k, stock: +(+e.storage[k]).toFixed(1), pay, p: +P[k].toPrecision(3), max: +(pay * P[k] / (P[r] * (1 + L.cfg.REQ_PREMIUM))).toFixed(3) }; }).sort((a, b) => b.max - a.max);
      why.push({ vid: v.id, n: v.name, item: r, ema: +(+e._consEMA[r]).toPrecision(3), stock: +(+e.storage[r] || 0).toFixed(2), price: +P[r].toPrecision(3), closed: d.reqClosedDay == null ? null : d.reqClosedDay, best: c.slice(0, 3) }); } }
  let si = null; const t0 = Date.now(); while (!FORCE && Date.now() - t0 < 90000) { si = Onb.startInfo(); if (si.ok && !si.warming) break; await new Promise((r) => setTimeout(r, 1000)); }
  fs.writeFileSync(OUT, JSON.stringify({ day, before, after, why, start: !si ? null : si.ok ? { warming: si.warming, recommend: si.recommend, rows: si.villages.map((r) => ({ vid: r.vid, n: r.name, pop: r.pop, ch: r.chKo, arrive: !!r.arrive, ok: r.welcome.ok, why: r.welcome.why })) } : si }));
  const n = (b) => Object.values(b).filter((x) => x.length).length; log(`${WORLD} 날 ${day}: 부탁 있는 마을 ${n(before)} → ${n(after)} · 모자란데 안 선 것 ${why.length} · 시작지 ${!si ? '안 봄' : si.ok ? si.villages.filter((r) => r.arrive).length + '/' + si.villages.length + ' 환영 ' + si.recommendN + (si.warming ? ' (덜 구움)' : '') : JSON.stringify(si)}`);
  for (const s of ['', '-wal', '-shm']) fs.rmSync(TMP + s, { force: true }); process.exit(0);
})().catch((e) => { process.stdout.write(String(e && e.stack) + '\n'); process.exit(1); });
