// [T2444] 읽기 전용 훅 — 온 마을 빈터: 터를 잡을 수 있는 자리 수 · 막힌 까닭 · 자리 0 이면 도착 자리에서 걸어서 가장 가까운 마을 밖 자리(제품 함수 그대로 · 상한 97걸음)
//   T2444_LOT_MOVE=0 HOOK=../T2444_2026-12-29/move-hook.js bash 계측/T2422_2026-12-27/lotmap.sh <세계 db | none> <낼 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, F0 = Math.floor, T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => {
  const out = [], road = new Set(); for (const a of V) for (const b of V) if (a.id < b.id) { const r = SimVillages.t2394Route(a.id, b.id); if (r) for (const c of r.cells) road.add(c[0] * 131072 + c[1]); }
  //   꺼진 청크의 밭 · 마당 · 집채는 메모리에 없다(손님이 다가가야 선다) — 마을 타일 표와 건물 표에서 같이 읽는다
  const heldOf = (cx, cy, R) => { const M = new Map(), x0 = (cx - R) * 32, y0 = (cy - R) * 32, x1 = (cx + R + 1) * 32, y1 = (cy + R + 1) * 32; for (const t of SimVillages.farmTilesInRect(x0, y0, x1, y1)) M.set(F0(t.x / 32) * 131072 + F0(t.y / 32), t.type === 'farmland' ? '밭' : '마당 · 텃밭'); for (const r of db.getBuildingsInRect(x0, y0, x1, y1)) { let d = null; try { d = JSON.parse(r.data || '{}'); } catch (e) {} if (!(d && (d.floor | 0))) M.set(F0(r.x / 32) * 131072 + F0(r.y / 32), '집'); } return M; };
  const nine = (x, y, q) => { for (let i = 0; i < 9; i++) if (q(x + (i % 3) - 1, y + F0(i / 3) - 1)) return true; return false; };
  for (const v of V) { const z = Onboarding.vacantZoneOf(v.id); if (!z) { out.push({ id: v.id, name: v.name, nolot: 1 }); continue; }
    const H9 = heldOf(F0(z.x / 32), F0(z.y / 32), (+process.env.CAP || 97) + 3), held = (x, y) => H9.get(x * 131072 + y), drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; }, t0 = process.hrtime(), srv = drain(_t2424Sites(z)), sites = srv.filter(([x, y]) => !nine(x, y, held)), h = process.hrtime(t0), zx = F0(z.x / 32), zy = F0(z.y / 32), R = F0(z.rPx / 32), why = {}, terr = [0, 0]; let cells = 0;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { if (Math.hypot(x, y) * 32 > z.rPx) continue; cells++; let w = _t1392Cells('t2444', zx + x, zy + y).find((c) => !c.dx && !c.dy).why; const h9 = held(zx + x, zy + y), o = SimVillages.villageOfCell(zx + x, zy + y); if (o) terr[(o.dbId | 0) === (v.id | 0) ? 0 : 1]++; if (h9) w = h9; else if (w === 'water' || w === 'rock' || w === 'ditch') w = '물·바위'; if (!w) continue;
      why[w] = (why[w] || 0) + 1; }
    const e = { id: v.id, name: v.name, lot: [zx, zy], n: sites.length, srv: srv.length, terr, cells, why, ms: +(h[0] * 1e3 + h[1] / 1e6).toFixed(1) };
    if (!sites.length) { const M = new Map(), ok = (x, y) => { const k = x * 131072 + y; if (!M.has(k)) for (const c of _t1392Cells('t2444', x, y)) M.set(c.x * 131072 + c.y, !c.why && !held(c.x, c.y) && (process.env.INSIDE || !SimVillages.villageOfCell(c.x, c.y))); return M.get(k); };
      const go = (roadless) => { const S = _t2262Open(z.x, z.y, true, +process.env.CAP || 97, null); S.goal = (x, y) => !nine(x, y, (a, b) => !ok(a, b) || (roadless && road.has(a * 131072 + b))) && !_t2438Shut(x, y) ? [x, y] : null; const t1 = process.hrtime(); _t2262Run(S, Infinity); const q = process.hrtime(t1); if (!S.res) return null;
        const w = S.res.w, nz = { x: C(w[0]), y: C(w[1]), rPx: z.rPx }, s2 = drain(_t2424Sites(nz)).filter(([x, y]) => !nine(x, y, held)), out2 = s2.filter(([x, y]) => !nine(x, y, (a, b) => SimVillages.villageOfCell(a, b))); let nb = 0; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const o = SimVillages.villageOfCell(w[0] + x, w[1] + y); if (o && (o.dbId | 0) !== (v.id | 0) && Math.hypot(x, y) <= R) nb++; }
        return { at: w, steps: Math.round(S.res.d), n: s2.length, nOut: out2.length, hut: !_t2438HutNo(w[0], w[1]), road: nine(w[0], w[1], (a, b) => road.has(a * 131072 + b)), nbCells: nb, ms: +(q[0] * 1e3 + q[1] / 1e6).toFixed(1) }; };
      e.mv = go(false); e.mv2 = e.mv && e.mv.road ? go(true) : null; }
    out.push(e); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@move ' + out.length + ' 길 칸 ' + road.size); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
