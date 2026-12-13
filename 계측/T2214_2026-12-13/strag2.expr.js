(() => {
  const req = process.getBuiltinModule('module').createRequire('/tmp/t2214/wt/x.js');
  const V = req('/tmp/t2214/wt/server/villages.js'); const P = V.__p3Bind({});
  const st = P.state, MPC = st.warLive.M_PER_CELL, out = {};
  const cl = P._warClearLine || null;
  for (const b of st.warBodies.values()) { const f = b.fight; if (!f || !f.adv || b.w.id !== 12) continue; const g = b.atkGroup;
    for (const u of g.units) { if (u.dead) continue; const t = P._t790Place(g, u); if (Math.hypot(t[0] - u.x, t[1] - u.y) <= 2) continue;
      const pts = u._t804p.pts; out.n = pts.length; out.i = u._t804p.i; out.u = [u.x, u.y]; out.first = pts[0]; out.last = pts[pts.length - 1]; out.clFn = !!cl;
      out.pts = pts.slice(Math.max(0, out.i - 3)).map((q, k) => ({ k: k + Math.max(0, out.i - 3), x: q.x, y: q.y, blk: P._warBlockedCell(q.x, q.y), clr: cl ? cl(u.x * MPC, u.y * MPC, (q.x + .5) * MPC, (q.y + .5) * MPC) : null }));
      // neighbours of other units near this one
      out.near = g.units.filter(v => v !== u && !v.dead && Math.hypot(v.x - u.x, v.y - u.y) < 1.5).map(v => [Math.round(v.x*100)/100, Math.round(v.y*100)/100]);
      out.p3keys = Object.keys(P).join(',');
    } }
  return JSON.stringify(out);
})()
