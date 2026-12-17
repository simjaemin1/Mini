(() => { const V = process.mainModule.require('/home/user/wt1966/server/villages.js'); const st = V.__t1440.state();
  let b7 = null; for (const b of st.warBodies.values()) if (b.w && b.w.id === 7) b7 = b; const f = b7.fight;
  const ents = f.byPid instanceof Map ? [...f.byPid.entries()] : Object.entries(f.byPid); const o = [];
  for (const [pid, u] of ents) if (u.side === 'A' && !u._dead && !u.routing) o.push({ pid, x: +u.x.toFixed(1), y: +u.y.toFixed(1), hp: Math.round(u.hp), st: u.st, ctl: u.ctl, mrl: u.mrl, tgt: u.tgt ? 1 : 0, _cpT: u._cpT, _clear: u._clear, _wpBlk: u._wpBlk, gu: u.gu ? Object.keys(u.gu).slice(0, 20) : null });
  const g = b7.atkGroup; return { day: st.world.day, form: o, grp: g ? { form: g.form, cmd: g.cmd ? { cx: g.cmd.cx, cy: g.cmd.cy } : null, rally: g.rally, nUnits: g.units && g.units.length, detour: g.detour ? Object.keys(g.detour) : null, t1825: g._t1825 ? Object.keys(g._t1825) : null } : null, fstate: f.state, t: f.t, gapT: f.gapT }; })()
