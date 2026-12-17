// T2111 관찰기(읽기만 · 커밋 안 함) — 실제 시계 60초마다: 날 · 사람 · 굶어 · 곳간 먹을 것 · 나무 · 마을 몸 수 · 밭 칸 · 남는 시간 문 셈(t1422Stat · T1451) · 루프 지연 p50/p99 · 마감 ms
const fs = require('fs'); const OUT = process.env.LIVE_OUT;
if (OUT && /zone\.js$/.test(String(process.argv[1] || ''))) {
  const { monitorEventLoopDelay } = require('perf_hooks'); const H = monitorEventLoopDelay({ resolution: 10 }); H.enable();
  const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
  let V = null, E = null, lastW = 0, first = true;
  const lab = {}; let errs = 0;
  const _ce = console.error; console.error = function (...a) { errs++; return _ce.apply(this, a); };
  setInterval(() => {
    if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
    if (!V || !E || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
    // 몸 라벨(행동) 표본
    for (const x of (st.villages || [])) for (const pid of (x.npcPids || [])) { const p = st.deps && st.deps.players && st.deps.players.get(pid); if (p && p._t1422D != null && p._t1422D === p._hd) { const k = (p._lifeTask && p._lifeTask.k) || (p._t1422J && p._t1422J.j) || p._lifeAct || '?'; lab[k] = (lab[k] | 0) + 1; } }
    const now = Date.now(); if (!first && now - lastW < 60000) return; first = false; lastW = now;
    let pop = 0, fd = 0, fe = 0, wood = 0; for (const v of st.world.villages) { pop += (v.npcs || []).length; fd += v._fdDeadTot | 0; fe += E.totalFoodEquivalent(v); wood += (v.storage && v.storage.wood) || 0; }
    const bodies = []; let farm = 0, sites = 0, psites = 0; for (const x of (st.villages || [])) { bodies.push((x.npcPids || []).length); farm += x._farmSet ? x._farmSet.size : 0; if (x._site) sites++; if (x._psite) psites++; }
    bodies.sort((a, b) => a - b);
    let T = null, F = null, tp = null; try { T = V.t1422Stat ? V.t1422Stat() : null; } catch (e) {} try { tp = V.tickPerf(); } catch (e) {}
    const o = { wall: new Date(now).toISOString(), d: st.world.day | 0, pop, fd, fe: Math.round(fe), wood: Math.round(wood), bodies: { sum: bodies.reduce((a, b) => a + b, 0), med: bodies[bodies.length >> 1], min: bodies[0], max: bodies[bodies.length - 1] }, farm, sites, psites,
      t1422: T, lab: Object.assign({}, lab), loop: { p50: +(H.percentile(50) / 1e6).toFixed(1), p99: +(H.percentile(99) / 1e6).toFixed(1), max: +(H.max / 1e6).toFixed(1) }, close: tp ? { last: tp.last, total: tp.total, maxChunk: tp.maxChunk } : null, errs };
    H.reset(); for (const k in lab) delete lab[k];
    fs.appendFileSync(OUT, JSON.stringify(o) + '\n');
  }, 2000);
}
