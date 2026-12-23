'use strict';
// T2364 계측(제품 무변) — ① 광물마다 이름 셋(광부 몸이 곳간에 넣는 것 · 사람이 캐고 가려내 얻는 것 · 부탁이 받는 것) ② 광석 부탁 × 캐는 분 ③ 거래소가 그 꼴을 파는가
//   쓰는 법: node sorted.js <세계 db> <날>      (T2364_SORTED_ORE=0 이면 옛 문)
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), [WORLD, DAYN] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2364-${process.pid}.db`); fs.copyFileSync(WORLD, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = _l;
  await new Promise((r) => setTimeout(r, 2500));
  const T = require(path.join(ROOT, 'server/terrain.js')), S = require(path.join(ROOT, 'server/specialty.js')), O = require(path.join(ROOT, 'server/ore-goods.js')), E = require(path.join(ROOT, 'server/events.js'));
  const SV = H.SimVillages, L = SV.eventLedger, V = SV.clientVillages(), cc = (t) => t * 32 + 16, M = SV.playerVillageDepositMap();
  const near = V.find((q) => q.name === '어촌1'), D = L.deliverable, req = {};
  for (const v of V) for (const r of L.board(v.id)) if (O.isOre(r.item)) (req[r.item] || (req[r.item] = [])).push([v, r]);
  _l('| 광물 | 광부가 곳간에 | 사람이 가려내면 | 곳간 넣기 표 | 부탁이 받는 것 | 걸린 부탁 | 부탁 수 | 거래소에 내놓은 마을(1개 넘게) |\n|---|---|---|---|---|---|---|---|');
  for (const m of Object.keys(O.POOL)) {
    const id = O.idOf(m), p = { playerId: 'q', id: 'q', name: 'q', x: cc(near.cx), y: cc(near.cy), inventory: { ore_chunk: 3.5 }, oreLedger: { [m]: 3.5 }, toolItems: [], craftSkill: {}, ws: { readyState: 1, send: () => {} } };
    try { H.trySortOre(p); } catch (e) {}
    const got = Object.keys(p.inventory).filter((k) => p.inventory[k] > 0), acc = E.requestItems ? E.requestItems(D, id) : (D.items.get(id) || []);
    let sell = 0; for (const v of V) { const q = SV.villageTradeQuote(v.id, cc(v.cx), cc(v.cy), 'food', id, 200, null, { want: 1 }); if (q && !q.err && !q.wantCapped && q.take >= 1) sell++; }
    const R = req[id] || [], qs = R.map((x) => x[1].qty);
    _l(`| ${m} | ${id} | ${got.join(',')} | ${got.map((g) => M[g] || '없음').join(',')} | ${acc.join(',')} | ${R.length} | ${qs.length ? Math.min(...qs) + '~' + Math.max(...qs) : '-'} | ${sell} |`);
  }
  _l('\n| 마을 · 부탁 | 수 | 삯 | 걸음 | 하나에 기대 분 | 부탁 채우는 기대 분 |\n|---|---|---|---|---|---|');
  for (const nm of ['임업1', '어촌1', '광산4']) {
    const v = V.find((q) => q.name === nm), x = cc(v.cx), y = cc(v.cy); H._t2182Wake(x, y);
    for (const r of L.board(v.id)) {
      const m = O.mineralOf(r.item); if (!m) continue;
      const s = H._t2262Open(x, y, true, 155, H._t2358VeinGoal(r.item)); H._t2262Run(s, Infinity);
      if (!s.res) { _l(`| ${nm} · ${r.item} | ${r.qty} | ${r.rewItem} ${r.rewQty} | 닿는 광맥 없음 | | |`); continue; }
      const [gx, gy] = s.res.w, p = T.oreProbAt('hanbando', cc(gx), cc(gy)), mix = T.oreMixAt('hanbando', cc(gx), cc(gy)) || {}, one = S.CHUNK_KG / (S.mineChunkKg(0) * p * mix[m]);
      _l(`| ${nm} · ${r.item} | ${r.qty} | ${r.rewItem} ${r.rewQty} | ${Math.round(s.res.d)} | ${Math.round(one)} | ${Math.round(one * (r.qty - r.filled))} |`);
    }
  }
  fs.rmSync(TMP, { force: true }); process.exit(0);
})();
