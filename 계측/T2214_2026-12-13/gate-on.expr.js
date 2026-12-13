(() => {
  const req = process.getBuiltinModule('module').createRequire('/tmp/t2214/wt/x.js');
  const V = req('/tmp/t2214/wt/server/villages.js'); const P = V.__p3Bind({});
  const C = globalThis.__t2214 = { n: {}, d: {} };
  P._warSnapObserve((kind, f, detail) => { const id = f && f.w ? f.w.id : '?'; const k = id + ':' + kind; C.n[k] = (C.n[k] || 0) + 1; if (detail != null) C.d[k] = Math.round(detail * 10) / 10; });
  const st = P.state, out = [];
  for (const b of st.warBodies.values()) { const f = b.fight; if (!f || !f.adv) continue; const g = f.adv.side === 'A' ? b.atkGroup : b.defGroup; if (!g) continue;
    const far = []; for (const u of g.units) { if (u.dead || (u.bu && u.bu.hp <= 0)) continue; const t = P._t790Place(g, u); const d = Math.hypot(t[0] - u.x, t[1] - u.y); if (d > (u.cmd ? st.warLive.MU.FOLLOW_SNAP : st.warLive.MU.FORM_R)) far.push({ x: Math.round(u.x), y: Math.round(u.y), tx: Math.round(t[0]), ty: Math.round(t[1]), d: Math.round(d), rout: !!(u.bu && u.bu.routing), cmd: !!u.cmd, blkHere: P._warBlockedCell(u.x, u.y), blkSlot: P._warBlockedCell(t[0], t[1]) }); }
    out.push({ id: b.w.id, formed: !!f.adv.formed, released: !!f.adv.released, ready: P._warGroupReady(g), n: g.units.length, cmd: g.cmd, far: far.slice(0, 30), farN: far.length, walk: g._t790Walk });
  }
  return JSON.stringify(out);
})()
