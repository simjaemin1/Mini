// @harness-only
// (@regress 없음 — 러너 밖 · T2027 덧 관찰기(T2018 꼴 + 막은 것) · 제품 무변 · 읽기만(감싼 함수는 값을 그대로 넘긴다))
// 벽 · 바위에 붙어 떠는 달아남 몸을 두 때로 갈라 센다(T2003 픽스처 잣대: 300 걸음 동안 0.3 칸 밑으로 움직임 · 목표에서 6 칸 넘게).
//   ⓐ 교전 중 — battle-core `_stepBattle` 뒤: 궤주(routing) · 산 몸 · 목표 = 제 편 집 점(`fight.home`).
//   ⓑ 귀환 — `warLive._muStepFollow(retGroup)` 뒤: 귀환 대형 몸 · 목표 = 대형 지휘 점(`retGroup.cmd`) · 그 300 걸음 동안 지휘 점이 3 칸 넘게 움직였을 때만.
//   몸마다 한 번만 센다(처음 걸린 때 · 자리 · 교전/전쟁 id). 벽 칸 여부는 `_warBlockedCell` 을 못 읽어 안 가른다(자리만 적음).
// env T2027_OBS=<머리> → <머리>.<pid>.json
'use strict';
if (process.env.T2027_OBS && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T2027_OBS + '.' + process.pid + '.json';
  const out = { fight: [], ret: [], fights: 0, retGroups: 0, notes: [] };
  const r2 = (x) => Math.round(x * 100) / 100;
  const stOf = () => { try { return require(path.join(ROOT, 'server', 'villages')).__t1440.state(); } catch (e) { return null; } };
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) {} };
  const W = 300, H = new WeakMap(), seen = new WeakSet(), ctxInfo = new WeakMap();
  const push = (u, x, y) => { let h = H.get(u); if (!h) { h = { xs: new Float64Array(W), ys: new Float64Array(W), n: 0, i: 0 }; H.set(u, h); } h.xs[h.i] = x; h.ys[h.i] = y; h.i = (h.i + 1) % W; h.n++; return h; };
  const still = (h) => { if (h.n < W) return false; const x0 = h.xs[h.i], y0 = h.ys[h.i]; let m = 0; for (let k = 0; k < W; k++) m = Math.max(m, Math.hypot(h.xs[k] - x0, h.ys[k] - y0)); return m < 0.3; };
  function info(ctx) { let I = ctxInfo.get(ctx); if (I) return I; const st = stOf(); I = { wid: null, home: null, day: null };
    if (st) { for (const [id, b] of st.warBodies) if (b.fight && b.fight.ctx === ctx) { I.wid = id; I.home = b.fight.home; break; } I.day = st.world && st.world.day; }
    ctxInfo.set(ctx, I); out.fights++; return I; }
  // 막은 것 — 전쟁 막힘 술어 복제(T1805 관찰기 꼴: 건물 상자 칸 · 지형(물/바위) · 나무). 몸 칸 · 집 쪽 1 · 2 · 3 m 앞 칸 · 둘레 8 칸.
  function blkWhy(st, ix, iy) { const SZ = 32, w = []; if (st._warNoCollide) return ['nocollide'];
    if (st._warRectCells && st._warRectCells.has(ix * 65536 + iy)) w.push('bld');
    let terr = false; try { terr = !!st.deps.isTerrainBlockedLocal(ix * SZ + SZ / 2, iy * SZ + SZ / 2); } catch (e) {}
    if (terr) { let wat = false; try { wat = !!st.deps.isWaterTileLocal(ix * SZ + SZ / 2, iy * SZ + SZ / 2); } catch (e) {} w.push(wat ? 'water' : 'rock'); }
    let tr = false; try { tr = !!(st.deps.treeCellBlocked && st.deps.treeCellBlocked(ix, iy)); } catch (e) {} if (tr) w.push('tree');
    return w; }
  function why(u, hm, ctx) { const st = stOf(); if (!st) return null; const dx = hm.x - u.x, dy = hm.y - u.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const c = (x, y) => [Math.floor(x), Math.floor(y)], o = { self: [], ahead: [], ring: [] };
    const s0 = c(u.x, u.y); o.self = [s0, blkWhy(st, s0[0], s0[1])];
    for (const k of [1, 2, 3]) { const p = c(u.x + ux * k, u.y + uy * k); o.ahead.push([k, p, blkWhy(st, p[0], p[1])]); }
    for (let ax = -1; ax <= 1; ax++) for (let ay = -1; ay <= 1; ay++) if (ax || ay) { const w = blkWhy(st, s0[0] + ax, s0[1] + ay); if (w.length) o.ring.push([ax, ay, w]); }
    let ne = Infinity; for (const e of ctx.units) if (e.side !== u.side && e.hp > 0) ne = Math.min(ne, Math.hypot(e.x - u.x, e.y - u.y)); o.nearEnemy = r2(ne);
    return o; }
  const BC = require(path.join(ROOT, 'sim', 'battle-core.js')), sb = BC._stepBattle;
  let steps = 0;
  BC._stepBattle = function (ctx) { const r = sb.apply(this, arguments); if (!installed) install(); if (++steps % 600 === 0) save();
    try { const I = info(ctx); for (const u of ctx.units) { if (!(u.hp > 0) || !u.routing) { H.delete(u); continue; }
      const h = push(u, u.x, u.y), hm = I.home && I.home[u.side]; if (seen.has(u) || !hm) continue;
      if (still(h) && Math.hypot(u.x - hm.x, u.y - hm.y) > 6) { seen.add(u); out.fight.push({ wid: I.wid, day: I.day, t: r2(ctx.tick), side: u.side, type: u.type, at: [r2(u.x), r2(u.y)], homeAt: [r2(hm.x), r2(hm.y)], home: r2(Math.hypot(u.x - hm.x, u.y - hm.y)), why: why(u, hm, ctx), memo: { cpT: u._cpT, clear: u._clear, wpBlk: u._wpBlk, ox: u._ox, oy: u._oy, st: u.st, mrl: u.mrl } }); } } }
    catch (e) { if (out.notes.length < 10) out.notes.push(String(e && e.stack || e).slice(0, 300)); }
    return r; };
  const gH = new WeakMap(); let installed = false;
  function install() { const st = stOf(); const WL = st && st.warLive; if (!WL || installed) return; installed = true;
    const sf = WL._muStepFollow;
    WL._muStepFollow = function (g) { const r = sf.apply(this, arguments);
      try { let ret = null; for (const [id, b] of stOf().warBodies) if (b.retGroup === g) { ret = [id, b]; break; }
        if (ret && g.cmd) { let gh = gH.get(g); if (!gh) { gh = { c: [], u: new Map() }; gH.set(g, gh); out.retGroups++; }
          gh.c.push([g.cmd.cx, g.cmd.cy]); if (gh.c.length > W) gh.c.shift(); const cm = gh.c.length >= W ? Math.hypot(gh.c[W - 1][0] - gh.c[0][0], gh.c[W - 1][1] - gh.c[0][1]) : 0;
          for (const u of g.units) { if (u.dead || u.x == null) continue; const h = push(u, u.x, u.y); if (seen.has(u)) continue;
            if (cm > 3 && still(h) && Math.hypot(u.x - g.cmd.cx, u.y - g.cmd.cy) > 6) { seen.add(u); out.ret.push({ wid: ret[0], day: stOf().world.day, rout: !!ret[1]._retRout, at: [r2(u.x), r2(u.y)], cmd: [r2(g.cmd.cx), r2(g.cmd.cy)] }); } } } }
      catch (e) { if (out.notes.length < 10) out.notes.push(String(e && e.stack || e).slice(0, 300)); }
      return r; };
  }
  // 덧붙임: 마을 이름별 굶어 죽음 누계(`_fdDeadTot`) · 처음 · 끝 날 — 날 장부 scanDay 뒤에 읽기만
  out.fd = {};
  try { const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
    Ev.createLedger = function () { const L = mk.apply(this, arguments), sd = L.scanDay;
      L.scanDay = function (world, day) { const r = sd.apply(this, arguments);
        try { for (const v of world.villages) { const n = v._fdDeadTot || 0; if (!n) continue; const o = out.fd[v.name] || (out.fd[v.name] = { n: 0, first: day | 0, last: day | 0 }); if (n !== o.n) { o.n = n; o.last = day | 0; } } } catch (e) {}
        return r; };
      return L; }; } catch (e) { out.notes.push('fd hook ' + e.message); }
  const iv = setInterval(() => { install(); save(); }, 5000); iv.unref && iv.unref();
  process.on('exit', save);
}
