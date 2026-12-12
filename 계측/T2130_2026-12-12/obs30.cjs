// T2119 관찰기(읽기만 · 커밋 안 함) — 날이 바뀔 때마다 한 줄: 날 · 사람 · 굶어 누계 · 곡식 · 나무 · 밭 칸(심긴 · 빈 · 영토 밖) · 곁일 셈(t1422Stat 누계) · 곁일 표지 몸 일 표본 · 벽시계 초(process.uptime)
const fs = require('fs'); const OUT = process.env.LIVE_OUT;
if (OUT && /zone\.js$/.test(String(process.argv[1] || ''))) {
  const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
  let V = null, E = null, lastD = -1; const lab = {}; let errs = 0;
  const _ce = console.error; console.error = function (...a) { errs++; return _ce.apply(this, a); };
  setInterval(() => {
    if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
    if (!V || !E || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
    for (const x of (st.villages || [])) for (const pid of (x.npcPids || [])) { const p = st.deps && st.deps.players && st.deps.players.get(pid); if (p && p._t1422D != null && p._t1422D === p._hd) { const k = (p._lifeTask && p._lifeTask.k) || (p._t1422J && p._t1422J.j) || p._lifeAct || '?'; lab[k] = (lab[k] | 0) + 1; } }
    const d = st.world.day | 0; if (d === lastD) return; lastD = d;
    let pop = 0, fd = 0, fe = 0, wood = 0, empty = 0; const vrow = {};
    for (const v of st.world.villages) { const n = (v.npcs || []).length; pop += n; if (!n) empty++; fd += v._fdDeadTot | 0; fe += E.totalFoodEquivalent(v); wood += (v.storage && v.storage.wood) || 0; }
    let farm = 0, planted = 0, outT = 0, bodies = 0;
    for (const x of (st.villages || [])) { bodies += (x.npcPids || []).length; let f = 0, pl = 0, ot = 0; if (x._farmSet) for (const k of x._farmSet) { f++; if (x._crop && x._crop.has(k)) pl++; if (x._terrSet && !x._terrSet.has(k)) ot++; } farm += f; planted += pl; outT += ot;
      const e = x.econ; vrow[x.name || x.id] = [e ? (e.npcs || []).length : 0, e ? (e._fdDeadTot | 0) : 0, f, pl, e ? Math.round(E.totalFoodEquivalent(e)) : 0]; }
    let T = null, tp = null, F2 = null; try { T = V.t1422Stat ? V.t1422Stat() : null; } catch (e) {} try { F2 = V.t2130Stat ? V.t2130Stat() : null; } catch (e) {} try { tp = V.tickPerf(); } catch (e) {}
    const o = { up: Math.round(process.uptime()), d, pop, fd, empty, fe: Math.round(fe), wood: Math.round(wood), bodies, farm, planted, unplanted: farm - planted, outTerr: outT,
      t1422: T ? { ask: T.ask, rest: T.rest, build: T.build, clear: T.clear, terr: T.terr, food: T.food, wood: T.wood } : null, lab: Object.assign({}, lab), close: tp ? { last: tp.last, maxChunk: tp.maxChunk } : null, errs, t2130: F2, vrow };
    for (const k in lab) delete lab[k];
    fs.appendFileSync(OUT, JSON.stringify(o) + '\n');
  }, 2000);
}
