(() => { const V = process.mainModule.require('/home/user/wt1966/server/villages.js'); const st = V.__t1440.state();
  let b7 = null; for (const b of st.warBodies.values()) if (b.w && b.w.id === 7) b7 = b; const f = b7.fight;
  const SZ = 32; const why = (ix, iy) => { const w = []; if (st._warRectCells && st._warRectCells.has(ix * 65536 + iy)) w.push('bld'); let t = false; try { t = !!st.deps.isTerrainBlockedLocal(ix * SZ + 16, iy * SZ + 16); } catch (e) { w.push('err'); } if (t) { let wa = false; try { wa = !!st.deps.isWaterTileLocal(ix * SZ + 16, iy * SZ + 16); } catch (e) {} w.push(wa ? 'water' : 'rock'); } let tr = false; try { tr = !!(st.deps.treeCellBlocked && st.deps.treeCellBlocked(ix, iy)); } catch (e) {} if (tr) w.push('tree'); return w; };
  const ents = f.byPid instanceof Map ? [...f.byPid.entries()] : Object.entries(f.byPid);
  const agg = {}; const routers = [];
  for (const [pid, u] of ents) { const k = `${u.side}:${u._dead ? 'dead' : u.st}${u.routing ? '/r' : ''}`; agg[k] = (agg[k] || 0) + 1; if (u.routing && !u._dead) routers.push([pid, +u.x.toFixed(1), +u.y.toFixed(1), u.hp > 0 ? Math.round(u.hp) : 0, u._wpBlk ? 1 : 0, u._clear ? 1 : 0, +(u._cpT || 0).toFixed(0)]); }
  const hA = f.home.A, ring = [];
  for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const w = why(Math.floor(hA.x) + dx, Math.floor(hA.y) + dy); if (w.length) ring.push([dx, dy, w.join('+')]); }
  // 라우터 무리와 집 사이 곧은 줄의 막힘
  const line = []; if (routers.length) { const sx = routers[0][1], sy = routers[0][2]; const n = Math.ceil(Math.hypot(hA.x - sx, hA.y - sy)); for (let i = 0; i <= n; i++) { const x = Math.floor(sx + (hA.x - sx) * i / n), y = Math.floor(sy + (hA.y - sy) * i / n); const w = why(x, y); if (w.length) line.push([x, y, w.join('+')]); } }
  const bKeys = Object.keys(b7.atkGroup || {}).slice(0, 40), ret = b7.retGroup ? Object.keys(b7.retGroup).slice(0, 40) : null;
  return { day: st.world.day, agg, routers, homeA: hA, homeRingBlocked: ring, lineBlocked: line.slice(0, 40), atkGroupKeys: bKeys, retGroup: ret, retRout: b7._retRout, detour: b7.atkGroup && b7.atkGroup.detour ? { t: b7.atkGroup.detour.target } : null, adv: f.adv, mode: b7.mode, phase: b7.phase, w: { phase: b7.w.phase, op: b7.w.op, atkN: b7.pids && b7.pids.length, defN: b7.defPids && b7.defPids.length } };
})()
