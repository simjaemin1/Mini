(() => { const V = process.mainModule.require('/home/user/wt1966/server/villages.js'); const st = V.__t1440.state();
  const SZ = 32; const why = (ix, iy) => { const w = []; if (st._warRectCells && st._warRectCells.has(ix * 65536 + iy)) w.push('bld'); let t = false; try { t = !!st.deps.isTerrainBlockedLocal(ix * SZ + 16, iy * SZ + 16); } catch (e) {} if (t) { let wa = false; try { wa = !!st.deps.isWaterTileLocal(ix * SZ + 16, iy * SZ + 16); } catch (e) {} w.push(wa ? 'water' : 'rock'); } let tr = false; try { tr = !!(st.deps.treeCellBlocked && st.deps.treeCellBlocked(ix, iy)); } catch (e) {} if (tr) w.push('tree'); return w; };
  const out = {}; const box = (x0, y0, r) => { const rows = []; for (let y = y0 - r; y <= y0 + r; y++) { let s = ''; for (let x = x0 - r; x <= x0 + r; x++) { const w = why(x, y); s += w.length ? (w[0] === 'bld' ? '#' : w[0] === 'water' ? '~' : w[0] === 'tree' ? 'T' : '^') : '.'; } rows.push(s); } return rows; };
  out.c2 = box(1167, 2983, 6); out.c1 = box(1183, 3071, 6); out.home = box(1188, 3098, 6);
  // 마을 회관 · 영역 중심
  for (const v of st.villages) if (v.econ && (v.econ.name === '임업2' || v.econ.name === '광산5')) out[v.econ.name] = { cc: [v.ccx, v.ccy] };
  return out; })()
