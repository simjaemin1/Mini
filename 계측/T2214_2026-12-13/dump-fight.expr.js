(() => {
  const req = process.getBuiltinModule('module').createRequire('/tmp/t2214/wt/x.js');
  const V = req('/tmp/t2214/wt/server/villages.js');
  const st = V.__t740(); const out = { day: st.world.day, fights: [] };
  const r1 = (x) => Math.round((+x || 0) * 10) / 10;
  for (const b of st.warBodies.values()) {
    const f = b.fight, w = b.w; if (!f || !f.ctx) continue;
    const W = f.ctx.world, us = [];
    for (const u of f.ctx.units) { if (u.hp <= 0) continue;
      const e = u.tgt && u.tgt.hp > 0 ? u.tgt : null; let dE = -1, blk = -1, los = -1, here = -1;
      if (W) { try { here = W.blocked(u.x, u.y) ? 1 : 0; } catch (_) { } }
      if (e) { dE = Math.hypot(e.x - u.x, e.y - u.y); if (W) { try { const k = dE > 0 ? 1 / dE : 0; blk = W.blocked(u.x + (e.x - u.x) * k, u.y + (e.y - u.y) * k) ? 1 : 0; los = W.losBlocked(u.x, u.y, e.x, e.y) ? 1 : 0; } catch (_) { } } }
      const adv = null;
      us.push({ s: u.side, x: r1(u.x), y: r1(u.y), t: u.type, st: u.st, form: u.form, rout: !!u.routing, dE: r1(dE), ex: e ? r1(e.x) : null, ey: e ? r1(e.y) : null, blk, los, here, hp: r1(u.hp), cd: r1(u.cd), adv });
    }
    out.fights.push({ id: w.id, atk: w.atk.name, def: w.def.name, op: w.op, phase: w.phase, t: f.t, eng: !!f.engagedOnce, keys: Object.keys(f).slice(0, 60), worldKeys: W ? Object.keys(W) : null, us });
  }
  return JSON.stringify(out);
})()
