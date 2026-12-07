// @harness-only
// (@regress 없음 — 러너 밖 · T1813 도는 존에 CDP 로 한 번 부르는 표 — T1805 표 1 꼴 · 읽기만)
//   쓰는 법: node scripts/t1813-cdp-eval.js <pid> → 이 파일의 함수를 존 안에서 불러 JSON 을 받는다.
'use strict';
module.exports = function (ROOT) {
  const V = require(ROOT + '/server/villages'), st = V.__t1440.state(), WL = st.warLive, MU = WL.MU, PC = require(ROOT + '/sim/path-core.js');
  const Z = st._distCtx.ZONE, W = Math.ceil(Z.zoneWidth / 32), H = Math.ceil(Z.zoneHeight / 32), SZ = 32;
  const why = (ix, iy) => { const w = []; if (st._warRectCells && st._warRectCells.has(ix * 65536 + iy)) w.push('bld'); let t = false; try { t = !!st.deps.isTerrainBlockedLocal(ix * SZ + 16, iy * SZ + 16); } catch (e) {} if (t) { let wa = false; try { wa = !!st.deps.isWaterTileLocal(ix * SZ + 16, iy * SZ + 16); } catch (e) {} w.push(wa ? 'water' : 'rock'); } let tr = false; try { tr = !!(st.deps.treeCellBlocked && st.deps.treeCellBlocked(ix, iy)); } catch (e) {} if (tr) w.push('tree'); return w; };
  const memo = new Map(), blk = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return true; const k = x * 65536 + y; let v = memo.get(k); if (v === undefined) { v = why(x, y).length > 0; memo.set(k, v); } return v; };
  const lab = new Int32Array(W * H), size = [0];
  const flood = (sx, sy) => { if (blk(sx, sy)) return -1; const i0 = sy * W + sx; if (lab[i0]) return lab[i0]; const id = size.length; size.push(0); const q = new Int32Array(W * H); let qh = 0, qt = 0; q[qt++] = i0; lab[i0] = id;
    while (qh < qt) { const i = q[qh++], x = i % W, y = (i / W) | 0; size[id]++; for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (lab[j] || blk(nx, ny)) continue; lab[j] = id; q[qt++] = j; } } return id; };
  const r3 = (x) => Math.round(x * 1000) / 1000, out = [];
  for (const b of st.warBodies.values()) { const f = b.fight; if (!f || !f.adv || f.adv.released) continue;
    const g = f.adv.side === 'A' ? b.atkGroup : b.defGroup; if (!g) continue;
    const o = { wid: b.w.id, atk: b.w.atk.name, def: b.w.def.name, side: f.adv.side, formed: !!f.adv.formed, t: r3(f.t), contactT: f.contactT, gapT: r3(f.gapT), cmd: [r3(g.cmd.cx), r3(g.cmd.cy)], n: g.units.length, rows: [] };
    const T = g.units.filter((u) => !u.dead).map((u) => { const s = u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u).map((v, k) => v + (k ? u.jy || 0 : u.jx || 0)); const t = g.detour && g.detour.target ? (g.detour.target(s[0], s[1]) || { x: s[0], y: s[1] }) : { x: s[0], y: s[1] }; return [t.x, t.y, why(Math.floor(s[0]), Math.floor(s[1])).length > 0]; });
    o.blkSlots = T.filter((x) => x[2]).length;
    const pairs = new Map(); let asks = 0;
    for (const u of g.units) { if (u.dead || (u.bu && u.bu.hp <= 0)) continue;
      const s = u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u).map((v, k) => v + (k ? u.jy || 0 : u.jx || 0));
      const t = g.detour && g.detour.target ? (g.detour.target(s[0], s[1]) || { x: s[0], y: s[1] }) : { x: s[0], y: s[1] };
      const d = Math.hypot(t.x - u.x, t.y - u.y); if (d <= (u.cmd ? MU.FOLLOW_SNAP : MU.FORM_R)) continue;
      const ax = Math.floor(u.x), ay = Math.floor(u.y), tx = Math.floor(t.x), ty = Math.floor(t.y);
      const la = flood(ax, ay), lt = flood(tx, ty);
      const row = { cmd: !!u.cmd, at: [r3(u.x), r3(u.y)], d: r3(d), slot: [r3(s[0]), r3(s[1])], slotBlk: why(Math.floor(s[0]), Math.floor(s[1])), tgt: [r3(t.x), r3(t.y)], tgtBlk: why(tx, ty), atBlk: why(ax, ay), f: u._t804f != null ? [u._t804f >> 16, u._t804f & 65535] : null, s821: u._t821s ? { n: u._t821s.n, pops: u._t821s.S ? u._t821s.S.pops : null, ghost: !!u._t821s.G } : null, p: !!u._t804p, compAt: la, compT: lt, sizeAt: la > 0 ? size[la] : null, sizeT: lt > 0 ? size[lt] : null };
      const k = ax + ',' + ay + '>' + tx + ',' + ty;
      if (la > 0 && la === lt && !(ax === tx && ay === ty) && asks < 12) { if (!pairs.has(k)) { asks++; try { const B = (x, y) => blk(x, y); const S = PC.localPathBegin(ax, ay, tx, ty, { blocked: B, blockedStep: (fx, fy, x2, y2) => B(x2, y2), tile: true, maxNodes: 4000000 }); const r = S ? PC.pathStep(S, 0) : null; pairs.set(k, S ? { len: r.path ? r.path.length : null, pops: S.pops } : { begin: null }); } catch (e) { pairs.set(k, { err: String(e).slice(0, 80) }); } } row.full = pairs.get(k); }
      row.crowd1 = T.filter((x) => Math.hypot(x[0] - t.x, x[1] - t.y) <= 1).length; row.crowd2 = T.filter((x) => Math.hypot(x[0] - t.x, x[1] - t.y) <= 2).length; row.bodies2 = g.units.filter((v) => !v.dead && Math.hypot(v.x - t.x, v.y - t.y) <= 2).length;
      o.rows.push(row); }
    out.push(o); }
  return JSON.stringify(out);
};
