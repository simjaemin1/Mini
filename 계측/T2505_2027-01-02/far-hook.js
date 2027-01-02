// [T2505] T2496 route-hook.js + 손님 마을의 빈터 · 자연물 자리(px) · 마을 땅 테두리 — 먼 이웃에서 부탁을 낸 손님이 제 빈터까지 오는 셈(far105.js)에 쓴다. 제품 글자 0줄.
//   LONG=<쌍 [{from,to,name,len}]> LOTMAP_OUT=<파일> HOOK=../T2505_2027-01-02/far-hook.js bash 계측/T2461_2026-12-30/map.sh <세계 db> <나갈 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), T0 = Date.now(), T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; if (V.length < 40) return; clearInterval(T);
  setTimeout(() => { const S = 32, PAD = 130, L = JSON.parse(fs.readFileSync(process.env.LONG)), out = {}, by = new Map(V.map((v) => [v.id, v])), D = new (require('better-sqlite3'))(process.env.DB_PATH, { readonly: true });
  for (const q of L) { const a = Math.min(q.from, q.to), b = Math.max(q.from, q.to), k = a + '_' + b, K = q.from + '>' + q.to, Z = Onboarding.vacantZoneOf(q.from); if (out[K] || !Z || !by.get(a) || !by.get(b)) continue; const lc = [Math.floor(Z.x / S), Math.floor(Z.y / S)];
    const row = D.prepare('select pts from trade_routes where pair = ?').get(k), pts = (row ? JSON.parse(row.pts) : [a, b].map((i) => ({ x: by.get(i).cx * S, y: by.get(i).cy * S }))).map((p) => [Math.floor(p.x / S), Math.floor(p.y / S)]), P = pts.concat([[by.get(a).cx, by.get(a).cy], [by.get(b).cx, by.get(b).cy], lc]);
    const x0 = Math.min(...P.map((p) => p[0])) - PAD, x1 = Math.max(...P.map((p) => p[0])) + PAD, y0 = Math.min(...P.map((p) => p[1])) - PAD, y1 = Math.max(...P.map((p) => p[1])) + PAD, CH = chunkManager.chunkSize;
    const near = new Uint8Array((x1 - x0 + 1) * (y1 - y0 + 1)), W = x1 - x0 + 1; for (let i = 0; i < P.length; i++) { const p = P[i], n = i === P.length - 1 ? [by.get(q.from).cx, by.get(q.from).cy] : P[i + 1] && i < pts.length - 1 ? P[i + 1] : p, d = Math.max(1, Math.ceil(Math.hypot(n[0] - p[0], n[1] - p[1]) / 20)); for (let s = 0; s <= d; s++) { const cx = Math.round(p[0] + (n[0] - p[0]) * s / d), cy = Math.round(p[1] + (n[1] - p[1]) * s / d); for (let y = Math.max(y0, cy - 120); y <= Math.min(y1, cy + 120); y++) near.fill(1, (y - y0) * W + Math.max(0, cx - 120 - x0), (y - y0) * W + Math.min(W - 1, cx + 120 - x0) + 1); } }
    const rows = [], tw = 0; for (let y = y0; y <= y1; y++) { let r = ''; for (let x = x0; x <= x1; x++) { if (!near[(y - y0) * W + x - x0]) { r += '#'; continue; } const X = x * S + 16, Y = y * S + 16; if (isWaterTileLocal(X, Y)) r += isTerrainBlockedLocal(X, Y) ? 'w' : 'b'; else if (isTerrainBlockedLocal(X, Y)) r += '#'; else r += '.'; } rows.push(r); }
    const res = [], done = new Set(); for (let y = y0; y <= y1; y += 8) for (let x = x0; x <= x1; x += 8) if (near[(y - y0) * W + x - x0]) { const cx = Math.floor(x * S / CH), cy = Math.floor(y * S / CH), ck = cx + ',' + cy; if (done.has(ck)) continue; done.add(ck); _t2182WakeChunk(cx, cy); }
    for (const r of resources.values()) if (/^(tree|rock)$/.test(r.type)) { const x = Math.floor(r.x / S), y = Math.floor(r.y / S); if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && near[(y - y0) * W + x - x0]) res.push([r.type, Math.round(r.x), Math.round(r.y), r.r || 0]); }
    out[K] = { from: q.from, to: q.to, name: q.name, len: q.len, lot: { x: Z.x, y: Z.y, r: Z.rPx }, x0, y0, w: W, h: y1 - y0 + 1, rows, res, pts: pts.map((p) => [p[0] - x0, p[1] - y0]), a: { id: a, name: by.get(a).name, x: by.get(a).cx - x0, y: by.get(a).cy - y0 }, b: { id: b, name: by.get(b).name, x: by.get(b).cx - x0, y: by.get(b).cy - y0 } };
    console.log('@@ ' + k + ' ' + W + 'x' + (y1 - y0 + 1) + ' res ' + res.length + ' twig ' + tw + ' ' + (Date.now() - T0)); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify({ CH: chunkManager.chunkSize, act: CHUNK_ACTIVE_RADIUS, vil: V.map((v) => ({ id: v.id, name: v.name, cx: v.cx, cy: v.cy, b: v.b })), out: Object.values(out) })); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
