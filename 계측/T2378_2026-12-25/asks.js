'use strict';
// T2378 계측(제품 무변) — 세 산 세계의 열린 부탁 전부: 부탁 재화 · 수 · 삯 · 받는 품목 · 플레이어 낱개 삯
//   쓰는 법: node asks.js <세계 db> <날>      (T2378_HUNT_PAY=0 이면 옛 문)
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), [WORLD, DAYN] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2378-${process.pid}.db`); fs.copyFileSync(WORLD, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = _l;
  await new Promise((r) => setTimeout(r, 2500));
  const SV = H.SimVillages, cc = (t) => t * 32 + 16, K = require(path.join(ROOT, 'server/kcal.js')), IC = require(path.join(ROOT, 'server/item-counts.js')), T = {};
  for (const v of SV.clientVillages()) for (const r of (SV.villageBoard(v.id, cc(v.cx), cc(v.cy)).rows || [])) {
    const t = T[r.item] || (T[r.item] = { n: 0, give: r.give, rows: [] }); t.n++;
    t.rows.push(`${v.name} ${r.qty}개→${r.rewItem} ${r.rewQty}${r.take ? `(가방 ${IC.got(r.rewQty, r.take, K)})` : ''}`);
  }
  _l('| 부탁 | 걸린 수 | 받는 품목 | 줄 |\n|---|---|---|---|');
  for (const k of Object.keys(T).sort()) _l(`| ${k} | ${T[k].n} | ${T[k].give.join(', ')} | ${T[k].rows.slice(0, /^(meat|hide)$/.test(k) ? 99 : 3).join(' · ')} |`);
  fs.rmSync(TMP, { force: true }); process.exit(0);
})();
