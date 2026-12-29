// T2446 — 갓 낚은 붕어(가방)의 신선도가 0.6 · 0 이 되는 실제 분을 철마다(진짜 존 · 존이 꽂은 시계 · 철 옮김 그대로 · 판 없음)
//   node 계측/T2446_2026-12-29/fresh.js   (날 = 화면 달력 날: 0 = 봄 새 세계 · 100 = 6월 · 240 = 10월 · 319 = 1월)
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '../..'), DB = `/tmp/t2446-${process.pid}.db`;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39446', DB_PATH: DB, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2', CENTRAL_URL: 'http://localhost:1' });
const L = console.log; console.log = console.warn = console.error = () => {};
(async () => {
  const H = require(ROOT + '/server/zone.js').__testBind(), Sp = require(ROOT + '/server/spoil.js'), F = require(ROOT + '/server/fishing.js').FISH_ITEMS;
  for (let i = 0; i < 100 && !(H.SimVillages.clientVillages() || []).length; i++) await new Promise((r) => setTimeout(r, 100));
  const C = require(ROOT + '/server/zone-config.js').WORLD, dayMin = C.dayLengthMs / 60000, today = H.zoneGameDay();
  const p = { pid: 'q', playerId: 'q', inventory: { crucian: 1, carp: 1 }, lots: {} };
  const rec = (it) => { H.Lots.reconcile(p, it, p.inventory, today); return H.Lots.of(p, it)[0]; };
  const r0 = rec('crucian'), c0 = rec('carp'), off = Math.round(H._SEASON_DAY_MS ? today - (H.SimVillages.econDayT ? H.SimVillages.econDayT(Date.now()) : 0) : 0);
  L(`하루 ${dayMin}분 · 보관일 붕어 ${Sp.shelfOf('crucian')} 잉어 ${Sp.shelfOf('carp')} · 존 날 ${today} · 달력까지 ${off} · 레코드 ${JSON.stringify(r0)}`);
  const at = (it, r, d0, f) => { const g = (x) => Sp.freshnessOf(it, Sp.exposureAt(Object.assign({}, r, { d: Math.floor(d0), k: d0 * H._SEASON_DAY_MS, t: d0, e: 0 }), x)); let a = d0, b = d0 + 200; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (g(m) > f) a = m; else b = m; } return (a - d0) * dayMin; };
  L('철\t날\t낚은 때\t붕어 0.6 분\t잉어 0.6 분\t붕어 상함 분\t잉어 상함 분');
  let same = true;
  for (const [n, d] of [['봄(새 세계 첫날)', 0], ['봄 한가운데', 45], ['늦봄', 80], ['여름(손님 판 날)', 100], ['여름 가장 더운 때', 155], ['가을(손님 판 날)', 240], ['겨울(손님 판 날)', 319]])
    for (const h of [6, 12, 18]) { const d0 = off + d + h / 24, v = [0.6, 0].map((f) => ['crucian', 'carp'].map((k) => at(k, k === 'carp' ? c0 : r0, d0, f))); if (v.some((x) => Math.abs(x[0] - x[1]) > 1e-6)) same = false; L([n, d, h + '시', ...v.flat().map((x) => x.toFixed(1))].join('\t')); }
  L('붕어 = 잉어', same, '· 어종', F.length, '· 보관일이 잉어와 다른 종', JSON.stringify(F.filter((k) => Sp.shelfOf(k) !== Sp.shelfOf('carp'))));
  for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(DB + s); } catch (e) {}
  process.exit(0);
})().catch((e) => { process.stdout.write(String(e.stack)); process.exit(1); });
