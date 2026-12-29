// [T2456] 존에 덧붙이는 읽기 전용 훅 — 온 마을 이웃 부탁 줄 · 교역로 칸 · 마을과 길에서 45걸음 안의 나무 · 바위(잠든 청크까지). 제품 글자 0줄.
//   LOTMAP_OUT=<파일> HOOK=../T2456_2026-12-30/route-hook.js bash 계측/T2422_2026-12-27/lotmap.sh <세계 db> <나갈 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const go = setInterval(() => { const VV = SimVillages.clientVillages(), B = new Map(); let miss = 0, rows = 0;
    for (const v of VV) { const b = SimVillages.villageBoard(v.id, C(v.cx), C(v.cy)) || {}; B.set(v.id, b); for (const r of b.nbr || []) { rows++; if (!r.way) miss++; } }
    globalThis.__t2456n = (globalThis.__t2456n || 0) + 1; if (miss > rows * 0.1 && globalThis.__t2456n < 60) return; clearInterval(go);
  const out = { V: {}, R: {}, res: { tree: [], rock: [], berry_bush: [] } }, cs = chunkManager.chunkSize, near = new Set(), W = 45;
  const mark = (x, y) => { for (let dx = -W; dx <= W; dx += 8) for (let dy = -W; dy <= W; dy += 8) near.add(chunkManager.keyOf(Math.floor(C(x + dx) / cs), Math.floor(C(y + dy) / cs)) + '|' + Math.floor(C(x + dx) / cs) + '|' + Math.floor(C(y + dy) / cs)); };
  for (const v of VV) { const b = B.get(v.id); out.V[v.id] = { name: v.name, cx: v.cx, cy: v.cy, rows: b.rows || [], nbr: b.nbr || [] }; mark(v.cx, v.cy); }
  for (const v of VV) for (const r of out.V[v.id].nbr) { if (!r.way || r.min > 15) continue; const R = SimVillages.t2394Route(v.id, r.vid); if (!R) continue; const k = v.id + '_' + r.vid; if (out.R[k]) continue; out.R[k] = { len: Math.round(R.len), cells: R.cells.filter((_, i) => i % 4 === 0 || i === R.cells.length - 1) }; for (const q of out.R[k].cells) mark(q[0], q[1]); }
  const land = (x, y) => { try { return !!SimVillages.villageOfCell(x, y); } catch (e) { return false; } };
  for (const s of near) { const [k, cx, cy] = s.split('|');
    if (activeChunkKeys.has(k)) continue;
    const P = _farPtsOfChunk(+cx, +cy); for (let i = 0; i + 4 < P.length; i += 5) { const x = Math.floor(P[i] / 32), y = Math.floor(P[i + 1] / 32); if (!land(x, y) && !_t2304WetAdj(C(x), C(y))) out.res.tree.push([x, y]); }
    if (+cx >= 0 && +cy >= 0 && +cx < chunkManager.colsX && +cy < chunkManager.colsY) for (const [px, py, sk, cut] of _farOfChunk(+cx, +cy).rk) { if (harvestedSeeds.get(sk) !== cut) continue; const x = Math.floor(px / 32), y = Math.floor(py / 32); if (!land(x, y) && !_t2304WetAdj(C(x), C(y))) out.res.rock.push([x, y]); } }
  for (const r of resources.values()) { const L = out.res[r.type]; if (!L || !(r.hp > 0)) continue; const x = Math.floor(r.x / 32), y = Math.floor(r.y / 32); if (!land(x, y) && !_t2304WetAdj(C(x), C(y))) L.push([x, y]); }
  out.near = near.size; out.activeN = activeChunkKeys.size;
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@route ' + Object.keys(out.R).length + ' rows ' + rows + ' miss ' + miss + ' tree ' + out.res.tree.length + ' rock ' + out.res.rock.length + ' near ' + near.size + ' act ' + activeChunkKeys.size); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
