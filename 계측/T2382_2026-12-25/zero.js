'use strict';
// T2382 계측(제품 무변) — 산 세계 하나에 걸린 부탁 가운데 가방 삯이 0개인 줄 + 그 마을이 삯으로 줄 수 있는 다른 물건
//   쓰는 법: node zero.js <세계 db> <날> [--post]     --post = 걸린 부탁을 다 거두고 지금 코드로 다시 세운 뒤 잰다
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), [WORLD, DAYN] = process.argv.slice(2), POST = process.argv.includes('--post');
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2382-${process.pid}.db`); fs.copyFileSync(WORLD, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); await new Promise((r) => setTimeout(r, 2500));
  const SV = H.SimVillages, L = SV.eventLedger, D = L.deliverable, cc = (t) => t * 32 + 16, K = require(path.join(ROOT, 'server/kcal.js')), IC = require(path.join(ROOT, 'server/item-counts.js')), E = require(path.join(ROOT, 'server/events.js'));
  const src = SV.villageViewSrc(SV.clientVillages()[0].id), world = src.world, day = src.day; let n = 0, zero = 0; const out = [], raised = {}, all = [];
  if (POST) { for (const v of SV.clientVillages()) for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); L.scanDay(world, day + 1); for (let k = 5; k < 8; k++) L.scanDay(world, day + k); }
  for (const v of SV.clientVillages()) { const vil = SV.villageByDbId(v.id), sto = vil.econ.storage;
    for (const r of (SV.villageBoard(v.id, cc(v.cx), cc(v.cy)).rows || [])) { n++; const g = IC.got(r.rewQty, r.take, K); all.push(`${v.name} ${r.item} ${r.qty}개 → ${r.rewItem} ${g}개`);
      const ema = +((vil.econ._consEMA || {})[r.item]) || 0, want = Math.max(1, Math.round(ema));
      if (r.qty > want) { const k = `${r.item} ${want}→${r.qty}개 · ${r.rewItem} ${g}개`; raised[k] = (raised[k] || 0) + 1; }
      if (g >= 1) continue; zero++;
      const alt = Object.keys(sto).filter((k) => k !== r.item && k[0] !== '_' && D.toEcon.has(k) && E.payableQty(sto[k], 0.25) > 0 && !(K.kcalOf(D.toEcon.get(k)) > 0)).sort((a, b) => sto[b] - sto[a]).slice(0, 5);
      out.push(`${v.name} ${r.item} ${r.qty}개 → ${r.rewItem} ${(+r.rewQty).toFixed(4)} · 하루 쓰는 양 ${ema.toFixed(2)} · 곳간 ${(sto[r.item] || 0).toFixed(1)} · 열량 없는 삯감 ${alt.map((k) => `${k} ${Math.round(sto[k])}`).join(' ') || '없음'}`); } }
  _l(`${path.basename(WORLD)} 날 ${DAYN}${POST ? ' 다시 세움' : ''}: 부탁 ${n} · 삯 0개 ${zero}`); for (const x of out) _l('  ' + x);
  if (POST) for (const k of Object.keys(raised)) _l(`  올려 세움 ${k} × ${raised[k]}`);
  if (process.argv.includes('--all')) for (const x of all) _l('=' + x);
  for (const s of ['', '-wal', '-shm']) fs.rmSync(TMP + s, { force: true }); process.exit(0);
})().catch((e) => { process.stdout.write(String(e && e.stack) + '\n'); process.exit(1); });
