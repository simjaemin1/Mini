// obs216.cjs — T2216 관찰기(값 무변 · 존만): ① 첫 틱에 51 마을 고리 16 ↔ 80 ↔ 275 m 칸 · 성목 · kg(읽기만) ② 나무 곁일 한 번 다녀옴(현장 고름 → 벰 · 게임 분 · 회관 거리) ③ 날마다 `_t566Stat` 차(다진 길이 걷은 나무 · 새 등급 2 칸)
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), Module = require('module'); const OUT = process.env.T2216_OUT || '/tmp/t2216/obs.jsonl';
const A = "    S.site = best; _t2154St.walk[job]++;", B = "  if (loot) _t2154St.take[job]++;";
const oc = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/[\\/]server[\\/]villages\.js$/.test(fn)) { const a = src.split(A).length - 1, b = src.split(B).length - 1;
    src = src.split(A).join(A + " if (job === 'lumberjack' && global.__t2216w) global.__t2216w(vil, npc, best, now, state.dayMs);");
    src = src.split(B).join(B + " if (loot && job === 'lumberjack' && global.__t2216c) global.__t2216c(vil, npc, s, now);");
    fs.appendFileSync(OUT, JSON.stringify({ hook: fn, a, b }) + '\n'); }
  return oc.call(this, src, fn); };
const go = new WeakMap(); let trips = [], dayMs = 0;
global.__t2216w = (vil, npc, best, now, dm) => { dayMs = dm; go.set(npc, { t: now, cx: best.cx, cy: best.cy }); };
global.__t2216c = (vil, npc, s, now) => { const g = go.get(npc); if (!g) return; go.delete(npc); trips.push({ v: vil.name, min: dayMs ? (now - g.t) / dayMs * 1440 : null, m: Math.round(Math.hypot(s.cx - vil.ccx, s.cy - vil.ccy)) }); };
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const FW = (() => { try { return require(require('path').join(process.cwd(), 'server/fell-work.js')); } catch (e) { return null; } })();
let VV = null, Z = null, tab = false, lastD = -1, t0 = null;
setInterval(() => { try {
  if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551 || !VV._t2216Probe) return; const st = VV.__t1551.st(); if (!st || !st.ready || !st.world || !st.deps || !st.deps.t325TreesAtCell) return;
  if (!Z) Z = find(/[\\/]server[\\/]zone\.js$/); const T = Z && Z.__testBind ? Z.__testBind()._t566Stat : null;
  if (!tab) { tab = true; const rows = {}; const t1 = Date.now();
    for (const x of (st.villages || [])) { if (!x.econ) continue; const o = { N: (x.econ.npcs || []).length };
      for (const R of [16, 80, 275]) { const xy = VV._t2216Probe.cells(x, R); let cells = 0, tr = 0, kg = 0, dsum = 0;
        for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; cells++; let a = null; try { a = st.deps.t325TreesAtCell(xy[i], xy[i + 1]); } catch (e) {} if (!a) continue;
          for (const t of a) { if (t.type !== 'tree') continue; tr++; const m = FW ? FW.massKg(t.r, t.type, 1) : 0; kg += m; dsum += m * Math.hypot(xy[i] - x.ccx, xy[i + 1] - x.ccy); } }
        o['r' + R] = { cells, tr, kg: Math.round(kg), dKg: kg ? Math.round(dsum / kg) : null }; }
      o.ringNow = VV._t2216Probe.ring(x).length / 2; rows[x.name] = o; }
    fs.appendFileSync(OUT, JSON.stringify({ table: rows, ms: Date.now() - t1, R: VV.T2216_RING_FAR }) + '\n'); }
  const d = st.world.day | 0; if (d === lastD) return; lastD = d;
  const cur = T ? { paved: T.paved, pavedCut: T.pavedCut } : null;
  const ms = trips.map((x) => x.min).filter((x) => x != null).sort((p, q) => p - q), mm = trips.map((x) => x.m).sort((p, q) => p - q);
  fs.appendFileSync(OUT, JSON.stringify({ day: d, t566: cur, d566: cur && t0 ? { paved: cur.paved - t0.paved, pavedCut: cur.pavedCut - t0.pavedCut } : null, trips: trips.length, tripMin: ms.length ? { med: ms[ms.length >> 1], p90: ms[Math.floor(ms.length * 0.9)], max: ms[ms.length - 1] } : null, distM: mm.length ? { med: mm[mm.length >> 1], max: mm[mm.length - 1] } : null }) + '\n');
  t0 = cur; trips = [];
} catch (er) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.stack).slice(0, 300) }) + '\n'); } catch (e) {} } }, 250);
