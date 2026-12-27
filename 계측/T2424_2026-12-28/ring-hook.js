// [T2424] 읽기 전용 훅 — 마을마다 터 자리에서 거꾸로 퍼진 걸음 지도(서버 길 찾기 그대로 · 상한 CAP)로, 빈터에서 90(T2422 안내가 끝나는 둘레) ~ FAR 칸 밖 마른 칸마다 걷는 길 ÷ 곧은 걸음.
//   LOTMAP_OUT=<파일> · CAP=650 · FAR=300 · PROBE="마을:칸x:칸y;…" 자리 답 · PART=i/n 마을 나눠 돌기 · DUMP=<폴더> 마을 지도(걸음 + 땅)를 셈(`far-sim.js`)이 읽게 떨굼
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, CAP = +process.env.CAP || 650, FAR = +process.env.FAR || 300, [pi, pn] = (process.env.PART || '0/1').split('/').map(Number);
 const T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const out = [], PR = (process.env.PROBE || '').split(';').filter(Boolean).map((q) => q.split(':'));
  V.forEach((v, vi) => { if (vi % pn !== pi) return; const z = Onboarding.vacantZoneOf(v.id); if (!z) return;
    const cx = Math.floor(z.x / 32), cy = Math.floor(z.y / 32), R = Math.ceil(z.rPx / 32) + 1, sites = [], why = new Map();
    const free = (x, y) => { const k = x + ',' + y; if (!why.has(k)) why.set(k, Math.hypot(C(x) - z.x, C(y) - z.y) <= z.rPx && !_t1392Cells('t2424probe', x, y).find((c) => !c.dx && !c.dy).why); return why.get(k); };
    for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) { let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1 && ok; dx++) ok = free(x + dx, y + dy); if (ok) sites.push([x, y]); }
    const S = _t2262Open(C(cx), C(cy), true, CAP, () => null); S.hd.length = S.hx.length = S.hy.length = 0; S.dist.fill(Infinity);
    for (const [x, y] of sites) { S.dist[(y - S.oy) * S.N + (x - S.ox)] = 0; S.hd.push(0); S.hx.push(x); S.hy.push(y); }
    const NAv = Math.floor(ZONE.zoneWidth / 32), NAh = Math.floor(ZONE.zoneHeight / 32); for (let b = 0; b < S.N; b++) for (let a = 0; a < S.N; a++) if (S.ox + a < 0 || S.oy + b < 0 || S.ox + a >= NAv || S.oy + b >= NAh) S.blk[b * S.N + a] = 2;   // 존 밖은 막힘(제품 _t2424Field 와 같음)
    const t0 = process.hrtime(); _t2262Run(S, Infinity); const h = process.hrtime(t0), at = (x, y) => S.dist[(y - S.oy) * S.N + (x - S.ox)];
    const row = { id: v.id, name: v.name, sites: sites.length, ms: Math.round(h[0] * 1e3 + h[1] / 1e6), pops: S.pops, n: 0, far15: 0, none: 0, nc: 0, max: 0, probe: [] };
    
    for (let dy = -FAR; dy <= FAR; dy += 3) for (let dx = -FAR; dx <= FAR; dx += 3) { const r = Math.hypot(dx, dy); if (r < 90 || r > FAR) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= NAv || y >= NAh || isTerrainBlockedLocal(C(x), C(y))) continue;
      row.n++; const d = at(x, y); if (!(d < Infinity)) { row.none++; continue; } if (d > r * 1.5) { row.far15++; row.max = Math.max(row.max, d / r); } if (!_t2262Clear(C(x), C(y), C(cx), C(cy))) row.nc++; }
    for (const [nm, a, b] of PR) if (nm === v.name) row.probe.push([+a, +b, +Math.hypot(a - cx, b - cy).toFixed(1), +at(+a, +b).toFixed(1)]);
    if (process.env.DUMP) { const F2 = FAR + 60, rows = [], D = []; for (let dy = -F2; dy <= F2; dy++) { let r = ''; for (let dx = -F2; dx <= F2; dx++) { const x = cx + dx, y = cy + dy, bad = x < 0 || y < 0 || x >= NAv || y >= NAh || isTerrainBlockedLocal(C(x), C(y)); r += bad ? '#' : '.'; const d = at(x, y); D.push(d < Infinity ? Math.round(d * 10) : 65535); } rows.push(r); }
      fs.writeFileSync(process.env.DUMP + '/' + v.name + '.json', JSON.stringify({ id: v.id, name: v.name, cx, cy, x: z.x, y: z.y, r: z.rPx, R: F2, sites, rows })); fs.writeFileSync(process.env.DUMP + '/' + v.name + '.bin', Buffer.from(Uint16Array.from(D).buffer)); }
    out.push(row); });
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@ring ' + out.length); process.exit(0); }, 3000); })();
`;
  return c0.call(this, src, f);
};
