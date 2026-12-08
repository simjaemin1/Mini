#!/usr/bin/env node
// === scripts/t1642-forest-table.js — T1642 2′: 랩 마을별 숲 끝 거리 표를 지도에서 뽑는다(새 수 0) ===========
//   랩(판 자 · `sim/lab-hanbando.js`)엔 나무가 없다(`land.wood` 값뿐). 그래서 서버가 나무를 읽는 그 정본 —
//   `server/chunk.js` `generateChunkResources`(존 · biome · 청크 · 벤 장부 없음 = 교란 전) — 에게 마을 둘레 그루를 묻고,
//   마을 중심(곳간 자리 · `sim/lab-hanbando-pack.json` 의 ccx · ccy 셀)에서 서 있는 그루(`tree` · `sapling` — 서버 `_T325_TYPES` 와 같은 종류)까지
//   거리(m · 1셀 = 32 px = 1 m)를 가까운 순으로 늘어놓아 분위 표(0 · 5 · … · 100 % 21점)와 그루 수 S0 을 적는다.
//   ★[T1650 ㉰] 반경 200 m 원 대신 **그 마을이 이웃 마을보다 가까운 그루 전부**(가장 가까운 마을 몫 = 보로노이 · 지도 끝까지)를 센다 —
//     그 밖 그루는 이웃 마을 숲이다(그 마을이 벨 수 있는 끝 = 이웃 숲과 만나는 자리). 표 끝 Q(100 %) = 실제 가장 먼 제 그루 · 다 벤 뒤는
//     sim 의 남은 그루 상한(`t1650StandUnits`)이 몫 일을 이어지게 0 으로(사 와야 한다). 분위는 1 % 걸음 101점(칸이 커져 가까운 끝 5 % 한 칸이 너무 넓다).
//     (옛 판: 반경 R = 200 m · 21점 — `node scripts/t1642-forest-table.js 200` 이 그대로 낸다.)
//   출력: 보로노이 = `sim/t1650-forest.json`(sim `T1650_WOOD_VALUE` 켬이 읽는다) · 원 판 = `sim/t1642-forest.json`(`T1642_WOOD_SHARE` 켬 · T1650 끔이 읽는다 · 둘 다 끔이면 안 읽는다).
//   실행: node scripts/t1642-forest-table.js [반경 m — 주면 옛 원 판]   (약 3 ~ 5분)
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const R = +(process.argv[2] || 0);   // 0 = 보로노이(T1650) · 수 = 옛 원 판(m)
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
const CH = require(path.join(ROOT, 'server', 'chunk'));
const pack = require(path.join(ROOT, 'sim', 'lab-hanbando-pack.json'));
const ZID = pack.zone || 'hanbando', BIOME = ZONES[ZID].biome, CS = CH.CHUNK_SIZE, SZ = 32;
const TYPES = { tree: 1, sapling: 1 };   // server/zone.js `_T325_TYPES`
const cache = new Map();
const chunk = (cx, cy) => { const k = cx + ',' + cy; let a = cache.get(k); if (!a) { try { a = CH.generateChunkResources(ZID, BIOME, cx, cy, CS, null) || []; } catch (e) { a = []; } cache.set(k, a); if (cache.size > 4000) cache.delete(cache.keys().next().value); } return a; };
const QS = []; if (R > 0) for (let i = 0; i <= 20; i++) QS.push(i * 5); else for (let i = 0; i <= 100; i++) QS.push(i);
const out = { card: 'T1642', src: 'server/chunk.js generateChunkResources · sim/lab-hanbando-pack.json ccx ccy', R, unit: 'm', q: QS, villages: {} };
let SP = null;
const VOR = R > 0 ? null : (() => {   // ★[T1650 ㉰] 지도 전체 그루 → 가장 가까운 마을(같은 거리는 pack 차례 앞)
  const Z = ZONES[ZID], nx = Math.ceil(Z.zoneWidth / CS), ny = Math.ceil(Z.zoneHeight / CS), C = pack.villages.map((v) => [v.ccx * SZ + SZ / 2, v.ccy * SZ + SZ / 2]);
  const D = pack.villages.map(() => []); let n = 0; SP = pack.villages.map(() => ({}));   // ★[T1672] 종별 그루 수(그 그루의 `sp` — 서버 `regrowStageOf(…, sp)` 가 종별 햇수를 읽는다)
  for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) for (const r of chunk(cx, cy)) {
    if (!TYPES[r.type]) continue;
    let bi = -1, bd = Infinity; for (let i = 0; i < C.length; i++) { const dd = Math.hypot(r.x - C[i][0], r.y - C[i][1]); if (dd < bd) { bd = dd; bi = i; } }
    D[bi].push(bd / SZ); n++; const sk = r.sp || '_'; SP[bi][sk] = (SP[bi][sk] || 0) + 1;
  }
  process.stdout.write(`지도 ${nx}×${ny} 청크 · 그루 ${n}\n`);
  return D;
})();
for (const v of pack.villages) {
  const x0 = v.ccx * SZ + SZ / 2, y0 = v.ccy * SZ + SZ / 2, rad = R * SZ, d = VOR ? VOR[pack.villages.indexOf(v)] : [];
  if (!VOR) for (let cy = Math.floor((y0 - rad) / CS); cy <= Math.floor((y0 + rad) / CS); cy++)
    for (let cx = Math.floor((x0 - rad) / CS); cx <= Math.floor((x0 + rad) / CS); cx++)
      for (const r of chunk(cx, cy)) {
        if (!TYPES[r.type]) continue;
        const m = Math.hypot(r.x - x0, r.y - y0) / SZ;
        if (m <= R) d.push(m);
      }
  d.sort((a, b) => a - b);
  const S0 = d.length;
  const Q = S0 ? QS.map((p) => { const x = p / 100 * (S0 - 1), i = Math.floor(x), f = x - i; return +((d[i] + (i + 1 < S0 ? f * (d[i + 1] - d[i]) : 0))).toFixed(2); }) : null;
  out.villages[v.name] = SP ? { S0, Q, sp: SP[pack.villages.indexOf(v)] } : { S0, Q };   // ★[T1672] 보로노이 표만 종별 수(`sp` · 키 = 종 id · 종 없는 그루 '_')
  process.stdout.write(`${v.name} S0 ${S0} Q50 ${Q ? Q[(Q.length - 1) / 2] : '—'}\n`);
}
if (VOR) { out.card = 'T1642 · T1650 보로노이'; out.R = Math.max(...Object.values(out.villages).map((x) => (x.Q ? x.Q[x.Q.length - 1] : 0))); }   // R = 표에 없는 마을의 숲 끝(가장 먼 칸 끝 — 랩 51곳은 다 있다)
const OUTF = VOR ? 't1650-forest.json' : 't1642-forest.json';   // ★[T1650 손잡이 가름] 두 표를 다 둔다
fs.writeFileSync(path.join(ROOT, 'sim', OUTF), JSON.stringify(out) + '\n');
console.log('→ sim/' + OUTF + ' · 마을 ' + pack.villages.length + ' · 그루 0 마을 ' + Object.values(out.villages).filter((x) => !x.S0).length);
