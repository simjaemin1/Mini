(() => { const V = process.mainModule.require('/home/user/wt1966/server/villages.js'); const st = V.__t1440.state();
  const out = { day: st.world && st.world.day, bodies: [] };
  for (const b of st.warBodies.values()) { if (!b.w || b.w.id !== 7) continue;
    const f = b.fight; const units = f && f.units ? f.units : null;
    out.w = { phase: b.w.phase, op: b.w.op, atk: b.w.atk.name, def: b.w.def.name, bphase: b.phase, mode: b.mode, fstate: f && f.state, keys: f ? Object.keys(f).slice(0, 60) : null };
    if (units) for (const u of units) out.bodies.push({ side: u.side, st: u.state, x: +(u.x || 0).toFixed(1), y: +(u.y || 0).toFixed(1), hp: u.hp, rout: !!u.rout, tgt: u.target ? [u.target.x, u.target.y] : (u.tx != null ? [u.tx, u.ty] : null), k: Object.keys(u).slice(0, 40) });
  }
  return out; })()
