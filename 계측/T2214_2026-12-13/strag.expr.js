(() => {
  const req = process.getBuiltinModule('module').createRequire('/tmp/t2214/wt/x.js');
  const V = req('/tmp/t2214/wt/server/villages.js'); const P = V.__p3Bind({});
  const st = P.state, out = [];
  const safe = (o, depth) => { if (o == null || typeof o !== 'object') return typeof o === 'function' ? 'fn' : o; if (depth <= 0) return Array.isArray(o) ? 'arr' + o.length : 'obj'; const r = {}; for (const k of Object.keys(o).slice(0, 40)) { const v = o[k]; r[k] = (typeof v === 'number') ? Math.round(v * 1000) / 1000 : safe(v, depth - 1); } return r; };
  for (const b of st.warBodies.values()) { const f = b.fight; if (!f || !f.adv || b.w.id !== 12) continue; const g = f.adv.side === 'A' ? b.atkGroup : b.defGroup;
    for (const u of g.units) { if (u.dead) continue; const t = P._t790Place(g, u); const d = Math.hypot(t[0] - u.x, t[1] - u.y); if (d <= 2) continue;
      const s = st.warLive._muSlotXY(g, u);
      out.push({ u: safe(Object.fromEntries(Object.entries(u).filter(([k]) => k !== 'bu')), 2), bu: safe(u.bu, 1), slot: s, place: t, detourKeys: Object.keys(g.detour || {}), gKeys: Object.keys(g), heading: g.heading, cmd: g.cmd, ft: f.t }); }
  }
  return JSON.stringify(out);
})()
