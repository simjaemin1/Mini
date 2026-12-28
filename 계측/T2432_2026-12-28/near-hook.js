// [T2432] 존에 덧붙이는 읽기 전용 훅 — 문이 열리는 자리(제 마을 한복판 · 게시판에 이웃 부탁이 실린 이웃 마을 한복판)에서 빈터까지 걷는 걸음(T2424 `lot` 지도) ·
//   그 자리 둘레와 빈터 둘레에서 걸어서 닿는 나무 · 바위(칸 물음 `tree` · `rock` 의 그 함수 · 잠든 청크까지). 제품 글자 0줄.
//   LOTMAP_OUT=<파일> HOOK=../T2432_2026-12-28/near-hook.js bash 계측/T2422_2026-12-27/lotmap.sh <세계 db> <나갈 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => {
  const open = (x, y) => { for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !isTerrainBlockedLocal(C(x + dx), C(y + dy))) return [x + dx, y + dy]; return null; };
  const near = (s) => { if (!s) return null; const p = { x: C(s[0]), y: C(s[1]), playerId: 't2432probe', inventory: {}, equipped: {} }, o = {};
    for (const [k, mk] of [['tree', _t2365TreeGoal], ['rock', _t2262RockGoal]]) { const g = mk(p), get = typeof g === 'function' ? g : (x, y) => g.get(x * 131072 + y) || null;
      const S = _t2262Open(p.x, p.y, true, T2190_FAR_STEPS, get); _t2262Run(S, Infinity); o[k] = S.res ? { d: +S.res.d.toFixed(1), at: [S.res.w[0], S.res.w[1]] } : null; }
    return o; };
  const out = [], here = new Map();
  for (const v of V) here.set(v.id, null);
  const hereOf = (id) => { if (!here.get(id)) { const v = V.find((q) => q.id === id), s = open(v.cx, v.cy); here.set(id, { s, near: near(s) }); } return here.get(id); };
  for (const v of V) { const z = Onboarding.vacantZoneOf(v.id); if (!z) { out.push({ id: v.id, name: v.name, nolot: 1 }); continue; }
    const F = _t2424Field(v.id); while (F.mk) _t2426Step(F, 1e9);
    const sites = [...F.site].map((k) => { const x = Math.floor(k / 131072); return [x, k - x * 131072]; });
    if (!sites.length) { out.push({ id: v.id, name: v.name, nosite: 1 }); continue; }
    const zx = Math.floor(z.x / 32), zy = Math.floor(z.y / 32); sites.sort((a, b) => Math.hypot(a[0] - zx, a[1] - zy) - Math.hypot(b[0] - zx, b[1] - zy));
    F.S.goal = () => null; F.S.done = false; _t2262Run(F.S, Infinity); F.reach = Infinity;
    const D = (id) => { const h = hereOf(id), d = h.s ? _t2424At(F, h.s[0], h.s[1]) : undefined; return d < Infinity ? +d.toFixed(1) : null; };
    const b = SimVillages.villageBoard(v.id, C(v.cx), C(v.cy)) || {}, nb = {};
    for (const r of b.nbr || []) (nb[r.vid] = nb[r.vid] || { vid: r.vid, items: [], way: r.way || null }).items.push(r.item);
    const L = Object.values(nb).map((q) => { const w = V.find((u) => u.id === q.vid), rt = SimVillages.t2394Route ? SimVillages.t2394Route(v.id, q.vid) : null; return Object.assign(q, { name: w && w.name, D: D(q.vid), route: rt ? Math.round(rt.len) : null, near: hereOf(q.vid).near }); });
    out.push({ id: v.id, name: v.name, lot: [zx, zy], r: Math.round(z.rPx / 32), site: sites[0], lotNear: near(sites[0]), home: { D: D(v.id), near: hereOf(v.id).near }, nbr: L }); _t2424Fields.clear(); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@near ' + out.length); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
