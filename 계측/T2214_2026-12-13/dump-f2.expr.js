(() => {
  const req = process.getBuiltinModule('module').createRequire('/tmp/t2214/wt/x.js');
  const V = req('/tmp/t2214/wt/server/villages.js');
  const st = V.__t740(); const out = { day: st.world.day, fights: [] };
  const sc = (o) => { const r = {}; if (!o) return o; for (const k of Object.keys(o)) { const v = o[k]; if (v == null || typeof v !== 'object') r[k] = v; else if (Array.isArray(v)) r[k] = 'arr' + v.length; else r[k] = 'obj:' + Object.keys(v).slice(0, 12).join('|'); } return r; };
  for (const b of st.warBodies.values()) {
    const f = b.fight, w = b.w;
    out.fights.push({ id: w.id, f: f ? Object.assign(sc(f), { ctx: undefined, objective: sc(f.objective), adv: sc(f.adv), home: sc(f.home), holder: sc(f.holder) }) : null, body: sc(b), w: sc(w) });
  }
  return JSON.stringify(out);
})()
