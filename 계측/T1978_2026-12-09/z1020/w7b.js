(() => { const V = process.mainModule.require('/home/user/wt1966/server/villages.js'); const st = V.__t1440.state();
  let b7 = null; for (const b of st.warBodies.values()) if (b.w && b.w.id === 7) b7 = b;
  const f = b7.fight; const out = { day: st.world.day, t: f.t, contactT: f.contactT, gapT: f.gapT, bestGap: f.bestGap, engagedOnce: f.engagedOnce, contacts: f.contacts, settled: f.settled, objective: f.objective, holder: f.holder, adv: f.adv, standoffs: f.standoffs, home: f.home, nBy: 0, sample: [], bkeys: Object.keys(b7).slice(0,60) };
  const by = f.byPid; const ents = by instanceof Map ? [...by.entries()] : Object.entries(by || {});
  out.nBy = ents.length;
  for (const [pid, u] of ents.slice(0, 200)) { const o = {}; for (const k of Object.keys(u)) { const v = u[k]; if (v == null || typeof v !== 'object') o[k] = typeof v === 'number' ? +v.toFixed(2) : v; else if (Array.isArray(v) && v.length < 6) o[k] = v; } out.sample.push([pid, o]); }
  return out; })()
