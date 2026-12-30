// T2458 ① 덧 — 같은 규칙이 안 닿는 물: 낚을 물가 가운데 어느 마을에서도 150칸(노동권) 밖인 몫 + 마을에서 가장 가까운 그런 물가까지 칸. T2455 waters.js 의 자(존 아이 · 물가 자리 = 제품 `_castTargetFor`).
'use strict'; const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts/lib-port')).noCentral(); const TMP = path.join(require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2458f'), 'w.db');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(path.join(ROOT, 'scripts/lib-port')).port(39359)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const L = console.log; console.log = console.warn = console.error = () => {}; const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = L;
const V = JSON.parse(fs.readFileSync(path.join(ROOT, '계측/T2403_2026-12-26/villages.json'))), C = (t) => t * 32 + 16, S = 12, W = 4240, inn = [], out = [];
for (let cy = 0; cy < W; cy += S) for (let cx = 0; cx < W; cx += S) { const x = C(cx), y = C(cy); let w; try { w = H.isWaterTileLocal(x, y); } catch (e) { continue; } if (w) continue;
  if (![[3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, c]) => H.isWaterTileLocal(x + a * 32, y + c * 32))) continue; const g = H._castTargetFor({ x, y }); if (!g || !H._t593Pool(g.sp, 240, g.x, g.y).length) continue;
  const d = Math.min(...V.map((v) => Math.hypot(v.cx - g.x / 32, v.cy - g.y / 32))); (d > 150 ? out : inn).push([cx, cy, d]); }
const near = V.map((v) => Math.round(Math.min(...out.map((o) => Math.hypot(o[0] - v.cx, o[1] - v.cy))))).sort((a, b) => a - b);
console.log(`낚을 물가 표본 ${inn.length + out.length} · 마을 150칸 안 ${inn.length} · 밖 ${out.length} (${(out.length / (inn.length + out.length) * 100).toFixed(0)} %) · 마을마다 가장 가까운 규칙 밖 물가 칸: 가장 가까운 ${near[0]} · 가운데 ${near[25]} · 가장 먼 ${near[50]} · 200칸 안인 마을 ${near.filter((x) => x <= 200).length} ÷ 51`);
process.exit(0);
