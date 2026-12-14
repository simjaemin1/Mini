// 여덟 시간 판 관찰기(읽기만 · 커밋 안 함) — 실제 시계 60초마다: 벽시계 · econ 날 · 사람 · 굶어 죽음 누계 · 곳간 식량(fe) · 길 위 캐러밴 · 마을 밭 작물 나이
const fs = require('fs'); const OUT = process.env.LIVE_OUT;
if (OUT && /zone\.js$/.test(String(process.argv[1] || ''))) {
  const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
  let V = null, E = null, lastD = null, lastW = 0;
  setInterval(() => {
    if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
    if (!V || !E || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
    const d = st.world.day | 0, now = Date.now(); if (d === lastD && now - lastW < 60000) return; lastD = d; lastW = now;
    let pop = 0, fd = 0, fe = 0; for (const v of st.world.villages) { pop += (v.npcs || []).length; fd += v._fdDeadTot | 0; fe += E.totalFoodEquivalent(v); }
    const cars = {}; for (const c of (st.world.caravans || [])) cars[c.state] = (cars[c.state] | 0) + 1;
    const crop = {}; for (const x of (st.villages || [])) { const C = x._crop; if (!C || !C.size) continue; let n = 0, s = 0, mn = 1e12, mx = -1e12; for (const [, e] of C) { if (!e || !Number.isFinite(e.p)) continue; n++; s += e.p; mn = Math.min(mn, e.p); mx = Math.max(mx, e.p); } if (n) crop[x.name] = [n, +(s / n).toFixed(1), mn, mx, x._t1212Cal != null ? x._t1212Cal : null]; }
    let R = null; try { R = st._t728Stat ? null : null; } catch (e) {}
    fs.appendFileSync(OUT, JSON.stringify({ wall: new Date(now).toISOString(), d, gd: st.lastGameDay, pop, fd, fe: Math.round(fe), cars, crop: Object.fromEntries(Object.entries(crop).slice(0, 6)), nCrop: Object.keys(crop).length }) + '\n');
  }, 2000);
}
