// @harness-only
// (@regress 없음 — 러너 밖 · T2003 궤주 · 죽음 표 관찰기 · 제품 무변 · 읽기만(감싼 `_stepBattle` 은 값을 그대로 넘긴다))
// 교전 스텝마다 몸별로: 궤주로 바뀐 때(ctx.tick 초) · 죽은 때 · 죽은 자리 · 그때 가장 가까운 산 적까지 거리(궤주 적 포함 · 안 포함) ·
//   궤주 뒤 걸은 길(곧은 줄 = `_t2003C` 참 · 걸음 길 = 거짓 · 손잡이 끔이면 늘 곧은 줄) · 궤주 뒤 가장 가까운 적과의 최소 거리 ·
//   궤주 뒤 적 손(근접 사거리 가장 긴 장창 2.5 m) 안에 있던 초 · 15 m 안 초 · 집 점까지 거리.
// env T2003_OBS=<머리> → <머리>.<pid>.json (교전 끝날 때 · 600 스텝마다)
'use strict';
if (process.env.T2003_OBS && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T2003_OBS + '.' + process.pid + '.json';
  const fights = [], byCtx = new WeakMap();
  const r2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
  let steps = 0;
  const battles = new Set();   // war-core 교전 줄(`world._warStats.log` 500줄 순환에서 '전투 ' 줄을 모음 — 공 · 방 사상 · 승패)
  const grab = () => { try { const st = stOf(), L = st && st.world && st.world._warStats && st.world._warStats.log; if (L) for (const l of L) if (/ 전투 .* 사상 공/.test(l)) battles.add(l); } catch (e) {} };
  const save = () => { grab(); try { fs.writeFileSync(OUT, JSON.stringify({ fights, battles: [...battles] })); } catch (e) {} };
  const stOf = () => { try { return require(path.join(ROOT, 'server', 'villages')).__t1440.state(); } catch (e) { return null; } };
  const near = (ctx, u, withRout) => { let bd = Infinity, bt = null; for (const e of ctx.units) { if (e.side === u.side || !(e.hp > 0) || (!withRout && e.routing)) continue; const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < bd) { bd = d; bt = e.type; } } return [bd, bt]; };
  function rec(ctx) {
    let F = byCtx.get(ctx);
    if (!F) {
      const st = stOf(); let wid = null, home = null, day = null;
      if (st) { for (const [id, b] of st.warBodies) if (b.fight && b.fight.ctx === ctx) { wid = id; home = b.fight.home; break; } day = st.day != null ? st.day : null; }
      F = { i: fights.length, wid, day, home: home && { A: home.A && [r2(home.A.x), r2(home.A.y)], B: home.B && [r2(home.B.x), r2(home.B.y)] },
        start: { A: ctx.units.filter((u) => u.side === 'A').length, B: ctx.units.filter((u) => u.side === 'B').length }, t0: ctx.tick, last: ctx.tick, U: {} };
      byCtx.set(ctx, F); fights.push(F); F._ctx = ctx;
      Object.defineProperty(F, '_ctx', { enumerable: false });
    }
    return F;
  }
  function after(ctx, dt) {
    const F = rec(ctx); F.last = ctx.tick;
    for (const u of ctx.units) {
      let R = F.U[u.id];
      if (u.routing && !R) { R = F.U[u.id] = { side: u.side, type: u.type, routT: r2(ctx.tick), routAt: [r2(u.x), r2(u.y)], routHp: r2(u.hp), walk: 0, straight: 0, pathed: 0, inReach: 0, in15: 0, minE: Infinity, px: u.x, py: u.y }; }
      if (!(u.hp > 0)) { if (R && R.deadT == null && R.routT != null) { /* 궤주 뒤 죽음 — 아래 */ }
        if (!R) R = F.U[u.id] = { side: u.side, type: u.type };
        if (R.deadT == null) { R.deadT = r2(ctx.tick); R.deadAt = [r2(u.x), r2(u.y)]; const a = near(ctx, u, true), b = near(ctx, u, false); R.deadNear = [r2(a[0]), a[1]]; R.deadNearFight = r2(b[0]); R.deadRouting = !!u.routing;
          const h = F.home && F.home[u.side]; if (h) R.deadHome = r2(Math.hypot(u.x - h[0], u.y - h[1])); }
        continue; }
      if (R && u.routing && R.deadT == null) {
        R.walk += Math.hypot(u.x - R.px, u.y - R.py); R.px = u.x; R.py = u.y;
        if (u._t2003C === false) R.pathed += dt; else R.straight += dt;
        const e = near(ctx, u, false)[0]; if (e < R.minE) R.minE = e; if (e < 2.5) R.inReach += dt; if (e < 15) R.in15 += dt;
      }
      if (R && !u.routing && R.routT != null && R.unroutT == null) R.unroutT = r2(ctx.tick);
    }
    if (++steps % 600 === 0) save();
  }
  const BC = require(path.join(ROOT, 'sim', 'battle-core.js'));
  const sb = BC._stepBattle;
  BC._stepBattle = function (ctx, dt) { const r = sb.apply(this, arguments); try { after(ctx, dt); } catch (e) { if (!fights.err) fights.err = String(e && e.stack || e).slice(0, 400); } return r; };
  process.on('exit', save);
  setInterval(save, 30000).unref();
}
