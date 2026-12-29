#!/usr/bin/env node
// T2455 ⑤ — 온 마을(51): 마을 한복판에서 낚을 물가까지 곧은 걸음(칸) — 물 종류마다(호수 lake · 강 mid · 강어귀 lower · 바다 sea) + 그 종류의 한 번 던짐 열량(철 · 창 0.2초 밑은 다 놓친다고 침 ↔ 안 a)
'use strict'; const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts/lib-port')).noCentral(); const TMP = path.join(require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2455w'), 'w.db');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(path.join(ROOT, 'scripts/lib-port')).port(39356)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const L = console.log; console.log = console.warn = console.error = () => {}; const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = L;
const F = H.Fishing, Fr = require(path.join(ROOT, 'server/freshfish.js')), FG = require(path.join(ROOT, 'server/fish-goods.js')), K = H.Kcal;
const val = (w, day, lost) => { const P = Fr.poolOf(w, day, 'hanbando'); return P.reduce((a, s) => a + (lost && F.windowMsFor(FG.bodyKg(s.id, s.kg)) < 200 ? 0 : K.kcalOf(s.id)), 0) / P.length; };
for (const [n, d] of [['봄', 15], ['여름', 120], ['가을', 240], ['겨울', 319]]) console.log(n, ['lake', 'mid', 'lower'].map((w) => `${w} ${val(w, d, 1).toFixed(0)} → a ${val(w, d, 0).toFixed(0)} [${Fr.poolOf(w, d, 'hanbando').map((s) => s.ko)}]`).join(' | '));
const V = JSON.parse(fs.readFileSync(path.join(ROOT, '계측/T2403_2026-12-26/villages.json'))), R = 160, C = (t) => t * 32 + 16;
const near = (cx, cy) => { const b = {}; for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const d = Math.hypot(dx, dy); if (d > R) continue; const x = C(cx + dx), y = C(cy + dy); if (H.isWaterTileLocal(x, y)) continue; if (![[3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, c]) => H.isWaterTileLocal(x + a * 32, y + c * 32))) continue;
  const g = H._castTargetFor({ x, y }); if (!g) continue; const k = g.sp.kind === 'sea' ? 'sea' : H._t593Pool(g.sp, 240, g.x, g.y).length ? ((g.sp.kind === 'lake' || g.sp.kind === 'mouth') ? 'lake' : g.sp.estuary ? 'lower' : 'mid') : null; if (k && (!b[k] || d < b[k])) b[k] = Math.round(d); } return b; };
const rows = V.map((v) => [v.name, near(v.cx, v.cy)]); const first = {}; let sw = 0, lake = 0; const extra = [];
for (const [n, b] of rows) { const e = Object.entries(b).sort((x, y) => x[1] - y[1]); const k = e.length ? e[0][0] : '없음'; first[k] = (first[k] || 0) + 1; if (k === 'lake') { lake++; if (b.mid) { sw++; extra.push(b.mid - b.lake); } } }
console.log('가장 가까운 물', JSON.stringify(first), '· 호수가 가장 가까운', lake, '가운데 160칸 안에 강 있음', sw, '더 걷는 칸', extra.sort((a, b) => a - b).join(' '));
console.log(rows.map(([n, b]) => n + JSON.stringify(b)).join(' ')); console.log('가을 임업1 손님이 선 물가', JSON.stringify(near(529, 3452)));
process.exit(0);
