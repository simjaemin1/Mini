#!/usr/bin/env node
// [T2432] 문이 실제로 열릴 자리 — 제 마을에 나무 · 돌 부탁이 걸렸으면 제 마을, 아니면 가까운 이웃부터 셋을 채운 끝 마을(T2427 의 이어 가기) → 그 자리에서 견줌
//   node door.js 이름=near.json,nbr.json …   (nbr.json = 계측/T2427_2026-12-28/nbr.js 가 뜬 것)
'use strict';
const fs = require('fs'), path = require('path'), { tour, both, min } = require('./table.js');
for (const a of process.argv.slice(2)) { const [nm, fs2] = a.split('='), [f, g] = fs2.split(','), N = JSON.parse(fs.readFileSync(f)), { V, routes } = JSON.parse(fs.readFileSync(g)), R = (x, y) => routes[x < y ? x + '_' + y : y + '_' + x], near = {}, by = {};
  for (const v of N) { by[v.id] = v; near[v.id] = v.home && v.home.near; }
  const ok = (r) => r.way && r.min <= 15 && ['wood', 'stone'].includes(r.item) && (r.rewN == null ? r.rewQty : r.rewN) >= 1, out = []; let home = 0, none = 0;
  for (const h of Object.keys(V)) { if (V[h].rows.some((r) => ['wood', 'stone'].includes(r.item) && r.remain > 0 && r.rewQty >= 1)) { home++; continue; }
    const done = new Set(); let cur = h, st = 0, food = 0;
    while (done.size < 3) { const q = V[cur].nbr.filter((r) => ok(r) && String(r.vid) !== h && !done.has(r.vid + r.item)).sort((x, y) => x.steps - y.steps)[0]; if (!q) break; st += q.steps; cur = String(q.vid); done.add(cur + q.item); for (const r of V[cur].rows) if (done.size < 3 && ['wood', 'stone'].includes(r.item) && r.remain > 0) done.add(cur + r.item); }
    if (done.size < 3) { none++; continue; }
    const v = by[h], n = (v.nbr || []).find((x) => String(x.vid) === cur), D = n && n.D != null ? n.D : (R(+h, +cur) || null); if (D == null || !both(near[cur]) || !both(v.lotNear)) { out.push({ h: V[h].name, at: V[cur].name, D, st, g: null }); continue; }
    const G = [0, 50].map((kg) => [tour(near[cur], kg, D), min(D, kg) + tour(v.lotNear, kg)]); out.push({ h: V[h].name, at: V[cur].name, D, st, g: G[0][0] - G[0][1], G }); }
  out.sort((x, y) => (y.g || 0) - (x.g || 0)); const S = out.filter((o) => o.g != null);
  console.log(`== ${nm}: 문이 제 마을 ${home} · 이웃에서 셋 ${out.length} · 셋이 안 됨 ${none} · 이웃에서 열리는 곳 가운데 빈터 둘레가 빠름 ${S.filter((o) => o.g > 0).length}`);
  for (const o of out) console.log(`  ${o.h} ← ${o.at} ${o.D}걸음(가는 길 모두 ${o.st}) · ` + (o.G ? `여기서 ${o.G[0][0].toFixed(1)} ↔ 빈터 ${o.G[0][1].toFixed(1)} = ${o.g.toFixed(1)}분 · 50 kg 짐 ${(o.G[1][0] - o.G[1][1]).toFixed(1)}분` : '셈 못 함')); }
