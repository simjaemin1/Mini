// [T2428] 읽기 전용 훅(T2426 home-hook 꼴) — 목표 = 손님이 터를 잡을 수 있는 빈터 자리(마을마다 LOTS 곳 — 빈터 가운데에서 가장 가까운 자리 + 서로 가장 먼 자리들)와 쉼터 문 앞. 목표 둘레 10 ~ 180칸 마른 칸마다 곧은 줄이 막히나 · 걷는 길.
//   HOOK=../T2428_2026-12-28/spot-hook.js bash ../T2422_2026-12-27/lotmap.sh <세계 db> <낼 json>   · PART=i/n · DUMP=<폴더>(spot-sim 이 읽음) · NBR=1 이면 이웃 마을 짝만 셈
//   row.B[거리 띠 10~60 · 60~120 · 120~180] = [칸, 곧은 줄 막힘, 1.5배 넘음, 650걸음 안에 길 없음, 155걸음 넘음, 320걸음 넘음]
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, FAR = 180, NL = +process.env.LOTS || 3, [pi, pn] = (process.env.PART || '0/1').split('/').map(Number), F = Math.floor;
 const T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const NW = F(ZONE.zoneWidth / 32), NH = F(ZONE.zoneHeight / 32), dry = (x, y) => x >= 0 && y >= 0 && x < NW && y < NH && !isTerrainBlockedLocal(C(x), C(y)), out = [];
  const field = (cx, cy, cap, sites) => { const S = _t2262Open(C(cx), C(cy), true, cap, () => null); S.hd.length = S.hx.length = S.hy.length = 0; S.dist.fill(Infinity);
    for (const [x, y] of sites) { S.dist[(y - S.oy) * S.N + (x - S.ox)] = 0; S.hd.push(0); S.hx.push(x); S.hy.push(y); }
    for (let b = 0; b < S.N; b++) for (let a = 0; a < S.N; a++) if (S.ox + a < 0 || S.oy + b < 0 || S.ox + a >= NW || S.oy + b >= NH) S.blk[b * S.N + a] = 2;
    _t2262Run(S, Infinity); return (x, y) => { const a = x - S.ox, b = y - S.oy; return a < 0 || b < 0 || a >= S.N || b >= S.N ? Infinity : S.dist[b * S.N + a]; }; };
  if (process.env.NBR) {   // 이웃 마을 짝 — 게시판에 실린 이웃(소문으로 닿음 · 15분 안) × 손님 자리(제 마을 둘레 12 ~ 180칸)
    V.forEach((v, vi) => { if (vi % pn !== pi) return; const B = SimVillages.villageBoard(v.id, C(v.cx), C(v.cy)), by = new Map(); for (const r of (B && B.nbr) || []) by.set(r.vid, r);
      for (const r of by.values()) { const R = SimVillages.t2394Route(v.id, r.vid), u = V.find((q) => q.id === r.vid), q = { from: v.name, to: r.name, way: !!r.way, min: r.min, route: !!R, home: +Math.hypot(u.cx - v.cx, u.cy - v.cy).toFixed(0), n: 0, off: 0, off650: 0, offClr: 0 };
        if (R) { const at = field(v.cx, v.cy, 340, R.cells.filter(([x, y]) => Math.max(Math.abs(x - v.cx), Math.abs(y - v.cy)) < 340 && dry(x, y)));
          for (let dy = -180; dy <= 180; dy += 6) for (let dx = -180; dx <= 180; dx += 6) { const h = Math.hypot(dx, dy), x = v.cx + dx, y = v.cy + dy; if (h < 12 || h > 180 || !dry(x, y)) continue; q.n++; if (at(x, y) > 155) { q.off++; if (Math.hypot(u.cx - x, u.cy - y) <= 650) q.off650++; } } }
        out.push(q); } });
    fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@nbr ' + out.length); process.exit(0); }
  V.forEach((v, vi) => { if (vi % pn !== pi) return; const z = Onboarding.vacantZoneOf(v.id), TG = [];
    if (z) { const it = _t2424Sites(z); let r; do r = it.next(); while (!r.done); const L = r.value, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), z0 = [z.x / 32, z.y / 32];
      if (L.length) { const P = [L.reduce((a, b) => (d(b, z0) < d(a, z0) ? b : a))]; while (P.length < Math.min(NL, L.length)) P.push(L.reduce((a, b) => { const m = (q) => Math.min(...P.map((p) => d(p, q))); return m(b) > m(a) ? b : a; })); P.forEach((p, i) => TG.push(['lot' + i, p])); } }
    const sh = SimVillages.shelterOf(v.id); if (sh) TG.push(['shelter', [F(sh.x / 32), F(sh.y / 32)]]);
    for (const [kind, [cx, cy]] of TG) { const si = _t2428Sites({ x: C(cx), y: C(cy) }).next(), sites = si.value;   // 제품의 목표 칸(두 칸 안의 이어진 칸)
      const at = field(cx, cy, 650, sites), row = { id: v.id, name: v.name, kind, cx, cy, sites: sites.length, B: [0, 1, 2].map(() => [0, 0, 0, 0, 0, 0]) };
      for (let dy = -FAR; dy <= FAR; dy += 3) for (let dx = -FAR; dx <= FAR; dx += 3) { const h = Math.hypot(dx, dy), x = cx + dx, y = cy + dy; if (h < 10 || h > FAR || !dry(x, y)) continue;
        const b = row.B[h <= 60 ? 0 : h <= 120 ? 1 : 2], q = at(x, y); b[0]++; if (!_t2262Clear(C(x), C(y), C(cx), C(cy))) b[1]++; if (!(q < Infinity)) b[3]++; else { if (q > h * 1.5) b[2]++; if (q > 155) b[4]++; if (q > 320) b[5]++; } }
      if (process.env.DUMP) { const R = FAR + 60, rows = [], D = []; for (let dy = -R; dy <= R; dy++) { let r = ''; for (let dx = -R; dx <= R; dx++) { r += dry(cx + dx, cy + dy) ? '.' : '#'; const q = at(cx + dx, cy + dy); D.push(q < Infinity ? Math.round(q * 10) : 65535); } rows.push(r); }
        const nm = process.env.DUMP + '/' + v.name + '-' + kind; fs.writeFileSync(nm + '.json', JSON.stringify({ id: v.id, name: v.name, kind, cx, cy, x: C(cx), y: C(cy), R, sites, rows })); fs.writeFileSync(nm + '.bin', Buffer.from(Uint16Array.from(D).buffer)); }
      out.push(row); } });
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@spot ' + out.length); process.exit(0); }, 3000); })();
`;
  return c0.call(this, src, f);
};
