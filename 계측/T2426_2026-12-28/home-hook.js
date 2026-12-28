// [T2426] 읽기 전용 훅(T2424 ring-hook 사본) — 목표만 마을 한복판(목소리가 닿는 260 px 안 칸들). 마을에서 9 ~ FAR 칸 밖 마른 칸마다 곧은 줄이 막히나 · 걷는 길 ÷ 곧은 걸음. B = 거리 띠(9~90 · 90~180 · 180~300)마다 [칸, 곧은 줄 막힘, 1.5배 넘음, 길 없음]
//   HOOK=../T2426_2026-12-28/home-hook.js bash ../T2422_2026-12-27/lotmap.sh <세계 db> <낼 json>   · PART=i/n · PROBE="마을:칸x:칸y;…" · DUMP=<폴더>(far-sim 이 읽음)
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, CAP = +process.env.CAP || 650, FAR = +process.env.FAR || 300, [pi, pn] = (process.env.PART || '0/1').split('/').map(Number);
 const T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const out = [], PR = (process.env.PROBE || '').split(';').filter(Boolean).map((q) => q.split(':'));
  V.forEach((v, vi) => { if (vi % pn !== pi) return; const z = { x: C(v.cx), y: C(v.cy), rPx: 260 };
    const cx = v.cx, cy = v.cy, sites = [], NW = Math.floor(236 / 32);
    for (let y = cy - NW; y <= cy + NW; y++) for (let x = cx - NW; x <= cx + NW; x++) if (Math.hypot(x - cx, y - cy) * 32 <= 236 && !isTerrainBlockedLocal(C(x), C(y))) sites.push([x, y]);
    const S = _t2262Open(C(cx), C(cy), true, CAP, () => null); S.hd.length = S.hx.length = S.hy.length = 0; S.dist.fill(Infinity);
    for (const [x, y] of sites) { S.dist[(y - S.oy) * S.N + (x - S.ox)] = 0; S.hd.push(0); S.hx.push(x); S.hy.push(y); }
    const NAv = Math.floor(ZONE.zoneWidth / 32), NAh = Math.floor(ZONE.zoneHeight / 32); for (let b = 0; b < S.N; b++) for (let a = 0; a < S.N; a++) if (S.ox + a < 0 || S.oy + b < 0 || S.ox + a >= NAv || S.oy + b >= NAh) S.blk[b * S.N + a] = 2;   // 존 밖은 막힘(제품 _t2424Field 와 같음)
    const t0 = process.hrtime(); _t2262Run(S, Infinity); const h = process.hrtime(t0), at = (x, y) => S.dist[(y - S.oy) * S.N + (x - S.ox)];
    const row = { id: v.id, name: v.name, sites: sites.length, ms: Math.round(h[0] * 1e3 + h[1] / 1e6), pops: S.pops, n: 0, far15: 0, none: 0, nc: 0, max: 0, B: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], probe: [] };
    
    for (let dy = -FAR; dy <= FAR; dy += 3) for (let dx = -FAR; dx <= FAR; dx += 3) { const r = Math.hypot(dx, dy); if (r < 9 || r > FAR) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= NAv || y >= NAh || isTerrainBlockedLocal(C(x), C(y))) continue;
      row.n++; const bb = row.B[r <= 90 ? 0 : r <= 180 ? 1 : 2], clr = _t2262Clear(C(x), C(y), C(cx), C(cy)); bb[0]++; const d = at(x, y); if (!clr) bb[1]++; if (!(d < Infinity)) bb[3]++; else if (d > r * 1.5) bb[2]++; if (!(d < Infinity)) { row.none++; continue; } if (d > r * 1.5) { row.far15++; row.max = Math.max(row.max, d / r); } if (!clr) row.nc++; }
    for (const [nm, a, b] of PR) if (nm === v.name) row.probe.push([+a, +b, +Math.hypot(a - cx, b - cy).toFixed(1), +at(+a, +b).toFixed(1)]);
    if (process.env.DUMP) { const F2 = FAR + 60, rows = [], D = []; for (let dy = -F2; dy <= F2; dy++) { let r = ''; for (let dx = -F2; dx <= F2; dx++) { const x = cx + dx, y = cy + dy, bad = x < 0 || y < 0 || x >= NAv || y >= NAh || isTerrainBlockedLocal(C(x), C(y)); r += bad ? '#' : '.'; const d = at(x, y); D.push(d < Infinity ? Math.round(d * 10) : 65535); } rows.push(r); }
      fs.writeFileSync(process.env.DUMP + '/' + v.name + '.json', JSON.stringify({ id: v.id, name: v.name, cx, cy, x: z.x, y: z.y, r: z.rPx, R: F2, sites, rows })); fs.writeFileSync(process.env.DUMP + '/' + v.name + '.bin', Buffer.from(Uint16Array.from(D).buffer)); }
    out.push(row); });
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@ring ' + out.length); process.exit(0); }, 3000); })();
`;
  return c0.call(this, src, f);
};
