// [T2508] T2445 map-hook.js 를 넓게(둘레 ±320칸) — 마을 반지름(r)도 적는다(서버가 칸 물음을 받는 둘레 = r + 155걸음)
//   LOTMAP_OUT=<파일> HOOK=../T2445_2026-12-29/map-hook.js PORT=<포트> bash 계측/T2422_2026-12-27/lotmap.sh <세계 db | /dev/null = 새 세계> <나갈 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), T0 = Date.now(), T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => { const S = 32, R = +(process.env.MAPR || 320), out = [];
  for (const v of V) { const z = Onboarding.vacantZoneOf(v.id); if (!z) continue; const a = Onboarding.arrivalOf(v.id), cx = Math.floor(z.x / S), cy = Math.floor(z.y / S), CH = chunkManager.chunkSize, x0 = Math.floor((cx - R) * S / CH), x1 = Math.floor((cx + R) * S / CH), y0 = Math.floor((cy - R) * S / CH), y1 = Math.floor((cy + R) * S / CH);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) _t2182WakeChunk(x, y);
    const rows = []; for (let dy = -R; dy <= R; dy++) { let r = ''; for (let dx = -R; dx <= R; dx++) { const x = (cx + dx) * S + 16, y = (cy + dy) * S + 16; r += isWaterTileLocal(x, y) ? (isTerrainBlockedLocal(x, y) ? 'w' : 'b') : isTerrainBlockedLocal(x, y) ? '#' : '.'; } rows.push(r); }
    const res = []; for (const r of resources.values()) if ((r.type === 'tree' || r.type === 'rock') && Math.abs(r.x - z.x) < R * S && Math.abs(r.y - z.y) < R * S) res.push([r.type, Math.round(r.x), Math.round(r.y), r.r || 0]);
    let q = null; try { q = Onboarding.greetLines(v.id, 't2445probe', null).quest; } catch (e) {}
    out.push({ id: v.id, name: v.name, lot: { x: z.x, y: z.y, r: z.rPx }, home: [v.cx, v.cy], arr: a && [a.x, a.y], cx, cy, R, rows, res, ask: q && (q.item || true) || null }); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify({ CH: chunkManager.chunkSize, act: CHUNK_ACTIVE_RADIUS, vil: V.map((v) => ({ id: v.id, name: v.name, cx: v.cx, cy: v.cy, r: +v.r || 0, b: v.b })), out })); console.log('@@map ' + out.length + ' ' + (Date.now() - T0)); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
