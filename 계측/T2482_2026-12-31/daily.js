#!/usr/bin/env node
// T2482 ① — 온 마을(51) 둘레 160칸의 낚을 물가(4칸 걸러 하나)를 다 던져 보고, 그 물의 하루 몫(가장 가까운 물 마을 어부 · 재고 가득)과 뜸해지기까지의 마리 수를 철마다 센다.
//   쓰는 법: node daily.js <여름 db> <가을 db> <겨울 db>   (봄 새 세계는 도구 품질 칸이 없어 제품 폴백 1.4 · 물 부존은 네 세계가 같다)
//   마리 수 = 그 철 그 물에서 고르게 무는 종의 한 마리 평균 단위로 나눈 어림(붕어 0.3 kg = 0.061) — 9할 · 다 참. 그 사이 빠지는 몫(하루에 하나)은 안 셈.
'use strict'; const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..'), DB = require('better-sqlite3');
const L = require(path.join(ROOT, 'scripts/lib-t2457.js')), W = L.server('t2482'), { H, Fresh, FG, K } = W, E = require(path.join(ROOT, 'sim/economy-sim.js')), S = 32, C = (t) => t * S + 16;
const econ = (f) => { const d = new DB(f, { readonly: true }), o = {}; for (const r of d.prepare('select name, cx, cy, econ_state from villages').all()) { const e = JSON.parse(r.econ_state), n = e.econ || e; o[r.name] = { cx: r.cx, cy: r.cy, w: +((n.land || {}).water) || 0, q: n._toolQ != null ? n._toolQ : 1.4 }; } d.close(); return o; };
const A = process.argv.slice(2), G = { 여름: econ(A[0]), 가을: econ(A[1]), 겨울: econ(A[2]) }; G.봄 = Object.fromEntries(Object.entries(G.여름).map(([n, v]) => [n, Object.assign({}, v, { q: 1.4 })]));
const DAY = { 봄: 15, 여름: 120, 가을: 240, 겨울: 319 }, vs = Object.entries(G.여름), seen = new Map();
for (const [, v] of vs) for (let dy = -160; dy <= 160; dy += 4) for (let dx = -160; dx <= 160; dx += 4) { if (dx * dx + dy * dy > 25600) continue; const cx = v.cx + dx, cy = v.cy + dy, k = (cx >> 2) + '_' + (cy >> 2); if (seen.has(k)) continue; seen.set(k, null); const x = C(cx), y = C(cy); if (H.isWaterTileLocal(x, y) || H.isTerrainBlockedLocal(x, y)) continue; const g = H._castTargetFor({ x, y }); if (!g) continue;
  const kd = W.kindAt(x, y); if (kd === 'sea') continue; let b = null, bd = Infinity; for (const [n, q] of vs) { if (!(q.w > 0)) continue; const d = Math.hypot(q.cx - Math.floor(g.x / S), q.cy - Math.floor(g.y / S)); if (d < bd) { bd = d; b = n; } } seen.set(k, { kd, v: b }); }
const pts = [...seen.values()].filter(Boolean), unit = (id) => K.econUnitsOf(id, 1, FG.bodyKg(id, 0) || undefined), med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
console.log(`낚을 물가 ${pts.length}자리(민물 · 온 마을 160칸 안) · 물 마을 ${new Set(pts.map((p) => p.v)).size}`);
console.log('| 철 | 하루 몫 가운데(먹을 날치) | kcal | 붕어 kg | 한 사람 하루 밑인 자리 | 그 마을 수 | 그 자리의 몫(가장 작은 ~ 큰) | 9할까지 마리(고르게 물 때) 종전 → 뒤 | 붕어로만 종전 → 뒤 |'); console.log('|' + '---|'.repeat(9));
const by = {}; for (const s of ['봄', '여름', '가을', '겨울']) {
  const day = (p) => E.JOBS.fisher.base * G[s][p.v].w * G[s][p.v].q, D = pts.map(day), low = pts.filter((p) => day(p) < 1), lo = low.map(day);
  const mean = (p) => { const P = Fresh.poolOf(p.kd, DAY[s], 'hanbando').map((o) => unit(o.id || o)); return P.reduce((a, b) => a + b, 0) / P.length; }, n = (p, d) => Math.ceil(0.9 * d / mean(p)), cu = unit('crucian');
  const r = (f) => med(low.map(f)); console.log(`| ${s} | ${med(D).toFixed(2)} | ${Math.round(med(D) * K.DAY_KCAL)} | ${(med(D) / cu * FG.bodyKg('crucian', 0)).toFixed(1)} | ${low.length} (${Math.round(100 * low.length / pts.length)} %) | ${new Set(low.map((p) => p.v)).size} | ${Math.min(...lo).toFixed(2)} ~ ${Math.max(...lo).toFixed(2)} | ${r((p) => n(p, day(p)))} → ${r((p) => n(p, 1))} | ${r((p) => Math.ceil(0.9 * day(p) / cu))} → ${Math.ceil(0.9 / cu)} |`);
  if (s === '겨울') for (const p of low) { const o = by[p.v] || (by[p.v] = { n: 0, d: day(p), cu: Math.ceil(0.9 * day(p) / cu) }); o.n++; } }
console.log('\n겨울 · 하루 몫이 한 사람 하루보다 작은 마을(물가 수 · 몫 · kcal · 붕어로 9할까지)'); for (const [n, o] of Object.entries(by).sort((a, b) => a[1].d - b[1].d)) console.log(`${n} ${o.n}자리 · ${o.d.toFixed(2)} · ${Math.round(o.d * K.DAY_KCAL)} kcal · ${o.cu}마리`);
process.exit(0);
