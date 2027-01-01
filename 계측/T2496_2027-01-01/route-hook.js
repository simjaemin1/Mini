// [T2496] 존에 덧붙이는 읽기 전용 훅 — 먼 이웃 길마다 그 길 둘레의 칸 지도(막힘 · 물 · 잔가지가 줍히는 숲 바닥) · 나무 · 바위 · 덤불을 뜬다. 제품 글자 0줄.
//   LONG=<long.json> LOTMAP_OUT=<파일> HOOK=../T2496_2027-01-01/route-hook.js bash 계측/T2461_2026-12-30/map.sh <세계 db> <나갈 json>
//   칸 글자: . 걸음 · t 걸음(맨손 [E] 로 잔가지) · # 막힘 · w 물(막힘) · b 얕은 물
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), T0 = Date.now(), T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; if (V.length < 40) return; clearInterval(T);
  setTimeout(() => { const S = 32, PAD = 130, L = JSON.parse(fs.readFileSync(process.env.LONG)), out = {}, by = new Map(V.map((v) => [v.id, v])), D = new (require('better-sqlite3'))(process.env.DB_PATH, { readonly: true });
  for (const q of L) { const a = Math.min(q.from, q.to), b = Math.max(q.from, q.to), k = a + '_' + b; if (out[k]) continue;
    const row = D.prepare('select pts from trade_routes where pair = ?').get(k), pts = (row ? JSON.parse(row.pts) : [a, b].map((i) => ({ x: by.get(i).cx * S, y: by.get(i).cy * S }))).map((p) => [Math.floor(p.x / S), Math.floor(p.y / S)]), P = pts.concat([[by.get(a).cx, by.get(a).cy], [by.get(b).cx, by.get(b).cy]]);
    const x0 = Math.min(...P.map((p) => p[0])) - PAD, x1 = Math.max(...P.map((p) => p[0])) + PAD, y0 = Math.min(...P.map((p) => p[1])) - PAD, y1 = Math.max(...P.map((p) => p[1])) + PAD, CH = chunkManager.chunkSize;
    const near = new Uint8Array((x1 - x0 + 1) * (y1 - y0 + 1)), W = x1 - x0 + 1; for (let i = 0; i < P.length; i++) { const p = P[i], n = P[i + 1] && i < pts.length - 1 ? P[i + 1] : p, d = Math.max(1, Math.ceil(Math.hypot(n[0] - p[0], n[1] - p[1]) / 20)); for (let s = 0; s <= d; s++) { const cx = Math.round(p[0] + (n[0] - p[0]) * s / d), cy = Math.round(p[1] + (n[1] - p[1]) * s / d); for (let y = Math.max(y0, cy - 120); y <= Math.min(y1, cy + 120); y++) near.fill(1, (y - y0) * W + Math.max(0, cx - 120 - x0), (y - y0) * W + Math.min(W - 1, cx + 120 - x0) + 1); } }
    const rows = [], cx0 = _forageCtx({ inventory: {} }); let tw = 0; for (let y = y0; y <= y1; y++) { let r = ''; for (let x = x0; x <= x1; x++) { if (!near[(y - y0) * W + x - x0]) { r += '#'; continue; } const X = x * S + 16, Y = y * S + 16; if (isWaterTileLocal(X, Y)) r += isTerrainBlockedLocal(X, Y) ? 'w' : 'b'; else if (isTerrainBlockedLocal(X, Y)) r += '#'; else { let t = false; try { const s = Forage.sourceAt(X, Y, cx0); t = !!(s && s.kind === 'twig'); } catch (e) {} if (t) tw++; r += t ? 't' : '.'; } } rows.push(r); }
    const res = [], done = new Set(); for (let y = y0; y <= y1; y += 8) for (let x = x0; x <= x1; x += 8) if (near[(y - y0) * W + x - x0]) { const cx = Math.floor(x * S / CH), cy = Math.floor(y * S / CH), ck = cx + ',' + cy; if (done.has(ck)) continue; done.add(ck); _t2182WakeChunk(cx, cy); }
    for (const r of resources.values()) if (/^(tree|rock|berry_bush)$/.test(r.type)) { const x = Math.floor(r.x / S), y = Math.floor(r.y / S); if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && near[(y - y0) * W + x - x0]) res.push([r.type, x - x0, y - y0]); }
    out[k] = { x0, y0, w: W, h: y1 - y0 + 1, rows, res, pts: pts.map((p) => [p[0] - x0, p[1] - y0]), a: { id: a, name: by.get(a).name, x: by.get(a).cx - x0, y: by.get(a).cy - y0 }, b: { id: b, name: by.get(b).name, x: by.get(b).cx - x0, y: by.get(b).cy - y0 } };
    console.log('@@ ' + k + ' ' + W + 'x' + (y1 - y0 + 1) + ' res ' + res.length + ' twig ' + tw + ' ' + (Date.now() - T0)); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
