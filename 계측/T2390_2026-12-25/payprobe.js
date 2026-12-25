// [T2390 덧 표] 부탁 삯이 어느 셈에서 나오나 — 뜬 세계를 존에 실어 부탁마다 두 품목의 그림자 값 · 재고 · 다시 세울 때의 삯을 적는다(읽기만). node payprobe.js <세계 db 사본>
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39971', DB_PATH: process.argv[2], ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
(async () => {
  const log = console.log; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages, E2 = require(path.join(ROOT, 'sim/economy-sim-v2'));
  for (let i = 0; i < 200 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  const L = SV.eventLedger, f = (x) => (x == null ? '-' : +(+x).toFixed(3)), out = [];
  for (const v of SV.clientVillages()) {
    const e = SV.villageByDbId(v.id).econ, px = E2.computeShadowPrices(e), sto = e.storage;
    for (const r of L.board(v.id)) if (/^(wood|stone|herb)$/.test(r.item)) out.push([r.item, v.name, r.qty, r.rewItem, r.rewQty, r.rewN != null ? r.rewN : '-', r.day, f(px[r.item]), f(px[r.rewItem]), f(r.qty * px[r.item] / px[r.rewItem] * 1.2), Math.round(sto[r.item] || 0), Math.round(sto[r.rewItem] || 0), f((e._consEMA || {})[r.item])].join('\t'));
  }
  process.stdout.write('부탁\t마을\t개수\t삯\t약속\t가방낱개\t선날\t값(부탁)\t값(삯)\t지금 셈\t재고(부탁)\t재고(삯)\t하루 쓰는 양\n' + out.sort().join('\n') + '\n');
  process.exit(0);
})().catch((e) => { process.stdout.write(String(e && e.stack)); process.exit(1); });
