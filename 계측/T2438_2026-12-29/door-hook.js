// [T2438] 읽기 전용 훅 — 빈터마다 터를 잡을 수 있는 자리(아홉 칸)와 그 가운데 움집 문이 거절할 자리 · 까닭 · 손님이 이끌리는 자리 · 이미 잡았다면 옮기는 길. 제품 함수 그대로.
//   T2438_SITE_DOOR=0 HOOK=../T2438_2026-12-29/door-hook.js bash 계측/T2422_2026-12-27/lotmap.sh <세계 db | none> <낼 json>
//   이끌리는 자리 = 서버 걷는 길 지도(`lot`)를 따라 처음 닿는 자리. home = 제 마을 한복판에서 · nbr = 게시판에 부탁이 실린 이웃 한복판에서 · rim = 빈터 둘레 마른 칸(반지름 + 2 ~ 4칸)마다
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, F0 = Math.floor, T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => {
  const open = (x, y) => { for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !isTerrainBlockedLocal(C(x + dx), C(y + dy))) return [x + dx, y + dy]; return null; };
  const out = [], pid = 't2438probe', st = Onboarding.stateOf(pid); st.lot_ok = 1;
  for (const v of V) { const z = Onboarding.vacantZoneOf(v.id); if (!z) { out.push({ id: v.id, name: v.name, nolot: 1 }); continue; }
    st.start_vid = v.id;
    const F = _t2424Field(v.id); while (F.mk) _t2426Step(F, 1e9);
    const sites = [...F.site].map((k) => { const x = F0(k / 131072); return [x, k - x * 131072]; }), zx = F0(z.x / 32), zy = F0(z.y / 32), no = new Map(), why = {}, way = { grow: {}, move: 0 };
    for (const [x, y] of sites) { const q = _t2438HutNo(x, y); if (!q) continue; let w = q.why; if (w === 'door') { const a = C(x), b = C(y + 2); w = 'door-' + (isWaterTileLocal(a, b) ? 'water' : isRockTileLocal(a, b) ? 'rock' : 'ditch'); } why[w] = (why[w] || 0) + 1; no.set(x * 131072 + y, w);
      const ids = []; for (let i = 0; i < 9; i++) { const id = 't2438_' + i; ids.push(id); claims.set(id, { id, ownerPid: pid, ownerName: 'p', x: (x - 1 + i % 3) * 32, y: (y - 1 + F0(i / 3)) * 32, w: 32, h: 32, kind: 'personal' }); }
      const W = _t2438Way({ playerId: pid, x: C(x), y: C(y) }, x, y); for (const id of ids) claims.delete(id);
      if (W) way.grow[W.add.length] = (way.grow[W.add.length] || 0) + 1; else way.move++; }
    const S = F.S; S.goal = () => null; S.done = false; _t2262Run(S, Infinity); F.reach = Infinity;
    const end = (x, y) => { let d = _t2424At(F, x, y); if (!(d < Infinity)) return null; while (d > 0) { let m = null; for (const [u, w, c] of _T2262_STEP) { const e = _t2424At(F, x + u, y + w); if (e < d && (!m || e + c < m[0]) && (!u || !w || (_t2424At(F, x + u, y) < Infinity && _t2424At(F, x, y + w) < Infinity))) m = [e + c, x + u, y + w, e]; } if (!m) return null; x = m[1]; y = m[2]; d = m[3]; } return { at: [x, y], no: no.get(x * 131072 + y) || null }; };
    const from = (id) => { const w = V.find((q) => q.id === id), s = w && open(w.cx, w.cy); return s ? end(s[0], s[1]) : null; };
    const b = SimVillages.villageBoard(v.id, C(v.cx), C(v.cy)) || {}, nb = [...new Set((b.nbr || []).map((r) => r.vid))].map((id) => Object.assign({ vid: id }, from(id)));
    const R = Math.round(z.rPx / 32), rim = [0, 0]; for (let y = -R - 4; y <= R + 4; y++) for (let x = -R - 4; x <= R + 4; x++) { const h = Math.hypot(x, y); if (h < R + 2 || h > R + 4 || isTerrainBlockedLocal(C(zx + x), C(zy + y))) continue; const e = end(zx + x, zy + y); if (!e) continue; rim[0]++; if (e.no) rim[1]++; }
    out.push({ id: v.id, name: v.name, lot: [zx, zy], n: sites.length, bad: no.size, why, way, home: from(v.id), nbr: nb, rim }); _t2424Fields.clear(); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@door ' + out.length); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
