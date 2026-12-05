#!/usr/bin/env node
// @harness-only
// === scripts/t1642-forest-table.js — T1642 2′: 랩 마을별 숲 끝 거리 표를 지도에서 뽑는다(새 수 0) ===========
//   랩(판 자 · `sim/lab-hanbando.js`)엔 나무가 없다(`land.wood` 값뿐). 그래서 서버가 나무를 읽는 그 정본 —
//   `server/chunk.js` `generateChunkResources`(존 · biome · 청크 · 벤 장부 없음 = 교란 전) — 에게 마을 둘레 그루를 묻고,
//   마을 중심(곳간 자리 · `sim/lab-hanbando-pack.json` 의 ccx · ccy 셀)에서 서 있는 그루(`tree` · `sapling` — 서버 `_T325_TYPES` 와 같은 종류)까지
//   거리(m · 1셀 = 32 px = 1 m)를 가까운 순으로 늘어놓아 분위 표(0 · 5 · … · 100 % 21점)와 그루 수 S0 을 적는다.
//   반경 R = 200 m(셀) — 몸 하루 판(`scripts/t1642-body-day.js`)이 잰 숲 끝 8 ~ 1,000 m 가운데 걸어서 하루에 한 짐 넘게 지고 오는 띠(H(200 m) ≈ 하루 2 짐).
//   ⚠R 밖 그루는 표에 없다 — 표를 다 벤 마을은 sim 쪽에서 숲 끝 = Q(100 %)(R 언저리)에 머문다(보고에 적는다).
//   출력: `sim/t1642-forest.json` (sim `T1642_WOOD_SHARE` 켬이 읽는다 · 끔이면 안 읽는다).
//   실행: node scripts/t1642-forest-table.js [반경 m=200]   (약 3분)
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const R = +(process.argv[2] || 200);
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
const CH = require(path.join(ROOT, 'server', 'chunk'));
const pack = require(path.join(ROOT, 'sim', 'lab-hanbando-pack.json'));
const ZID = pack.zone || 'hanbando', BIOME = ZONES[ZID].biome, CS = CH.CHUNK_SIZE, SZ = 32;
const TYPES = { tree: 1, sapling: 1 };   // server/zone.js `_T325_TYPES`
const cache = new Map();
const chunk = (cx, cy) => { const k = cx + ',' + cy; let a = cache.get(k); if (!a) { try { a = CH.generateChunkResources(ZID, BIOME, cx, cy, CS, null) || []; } catch (e) { a = []; } cache.set(k, a); if (cache.size > 4000) cache.delete(cache.keys().next().value); } return a; };
const QS = []; for (let i = 0; i <= 20; i++) QS.push(i * 5);
const out = { card: 'T1642', src: 'server/chunk.js generateChunkResources · sim/lab-hanbando-pack.json ccx ccy', R, unit: 'm', q: QS, villages: {} };
for (const v of pack.villages) {
  const x0 = v.ccx * SZ + SZ / 2, y0 = v.ccy * SZ + SZ / 2, rad = R * SZ, d = [];
  for (let cy = Math.floor((y0 - rad) / CS); cy <= Math.floor((y0 + rad) / CS); cy++)
    for (let cx = Math.floor((x0 - rad) / CS); cx <= Math.floor((x0 + rad) / CS); cx++)
      for (const r of chunk(cx, cy)) {
        if (!TYPES[r.type]) continue;
        const m = Math.hypot(r.x - x0, r.y - y0) / SZ;
        if (m <= R) d.push(m);
      }
  d.sort((a, b) => a - b);
  const S0 = d.length;
  const Q = S0 ? QS.map((p) => { const x = p / 100 * (S0 - 1), i = Math.floor(x), f = x - i; return +((d[i] + (i + 1 < S0 ? f * (d[i + 1] - d[i]) : 0))).toFixed(2); }) : null;
  out.villages[v.name] = { S0, Q };
  process.stdout.write(`${v.name} S0 ${S0} Q50 ${Q ? Q[10] : '—'}\n`);
}
fs.writeFileSync(path.join(ROOT, 'sim', 't1642-forest.json'), JSON.stringify(out) + '\n');
console.log('→ sim/t1642-forest.json · 마을 ' + pack.villages.length + ' · 그루 0 마을 ' + Object.values(out.villages).filter((x) => !x.S0).length);
