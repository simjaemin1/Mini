// @harness-only
// (@regress 없음 — 러너 밖 · T1797 관찰기(T1793 세 마을 꼴 + 떠난 이 나이 · T1641 몫 칸 · 세계 떠남 날 줄) · 제품 무변 · 읽기만)
// T1793_V=임업2,농촌1,임업1 — 그 마을들의 날 줄(행복 항 · 떠남 문 · 출생 문 · 영역 · 집 · 일터 · 곳간)을 <T577_OUT>.t1793.json 에.
//   T1738 감싸개(t1738-obs-wrap.cjs) 뒤에 실린다(같은 createLedger.scanDay 를 한 겹 더 감싼다). 떠난 사람이 간 곳 = bandits.t765().rows(why 'unhappy').
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1797.json';
  const NAMES = (process.env.T1793_V || '임업2,농촌1,임업1').split(',');
  const E = require(path.join(ROOT, 'sim', 'economy-sim'));
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const rows = {}, seen = new WeakSet(), leaves = [], world_ = [], prevEm = new Map(); let last = -1, first = true, wrapped = false, curDay = -1;
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const save = () => { try { let walks = [];
      try { const B = require(path.join(ROOT, 'server', 'bandits')); walks = (B.t765().rows || []).filter((r) => NAMES.includes(r.from) || NAMES.includes(r.to)).map((r) => ({ d0: r.d0, from: r.from, to: r.to, n: r.n, why: r.why })); } catch (e) { walks = [{ err: String(e) }]; }
      fs.writeFileSync(OUT, JSON.stringify({ names: NAMES, rows, walks, leaves, world: world_ })); } catch (e) {} };
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; if (d !== last) { last = d; curDay = d;
        if (typeof world.t1075Emigrate === 'function' && world.t1075Emigrate !== wrapped) { const go = world.t1075Emigrate;   // 떠나는 몸 하나하나(나이 · 그날 처음 본 몸인가) — 값은 그대로 넘긴다
          world.t1075Emigrate = function (v, p, dd) { const r = go.apply(this, arguments); try { if (r) leaves.push([curDay, v && v.name, p && p.age, p && !seen.has(p) ? 1 : 0, arguments.length > 3 ? 1 : 0]); } catch (e) {} return r; }; wrapped = world.t1075Emigrate; }
        { let nV = 0, n10 = 0, mx = 0, tot = 0, mxV = null; for (const v of (world.villages || [])) { if (!v || v._xz) continue; const e = v._emigTot || 0, p0 = prevEm.get(v); if (p0) { const de = e - p0.e; if (de > 0) { nV++; tot += de; if (de > p0.n / 10) n10++; if (de > mx) { mx = de; mxV = v.name; } } } prevEm.set(v, { e, n: (v.npcs || []).length }); } world_.push([d, nV, n10, mx, mxV, tot]); }
        const P = E.t1205Par();
        for (const v of (world.villages || [])) {
          if (!v || v._xz) continue;
          for (const q of (v.npcs || [])) if (q && !seen.has(q)) { seen.add(q); if (!first && NAMES.includes(v.name)) v.__t1793B = (v.__t1793B || 0) + 1; }
          if (!NAMES.includes(v.name)) continue;
          const s = v.lastStats || {}, dp = v._dpDebug || {}, N = (v.npcs || []).length;
          let homeN = null, hcap = null, needD = null, fe = null, cap = null; try { homeN = E.t1159HomeN(v); } catch (e) {} try { hcap = E.t1373Hcap(v); } catch (e) {}
          try { needD = E.t1297NeedDays(d, v); } catch (e) {} try { fe = E.totalFoodEquivalent(v); } catch (e) {} try { cap = E.jobCapacity(v); } catch (e) {}
          const G = s.happinessGoods, lux = s.happinessLux || 0, div = Math.min(1, (s.foodGroups || 0) / 4) * 0.4, leis = 0.25 * (s.leisure || 0);
          const h = s.happiness, T = s.terrCells;
          const jobs = {}; for (const q of (v.npcs || [])) { const j = q && q.currentJob; if (j) jobs[j] = (jobs[j] || 0) + 1; }
          const slots = {}; if (cap) for (const [j, c] of Object.entries(cap)) if (typeof c === 'number') slots[j] = r3(c);
          const need = (homeN != null && needD != null) ? (homeN + 1) * E.DAILY_FOOD_CONSUMPTION * needD : null;
          const row = { d, N, homeN, born: first ? null : (v.__t1793B || 0), emigTot: v._emigTot || 0, deadTot: v._deadTot || 0, fdTot: v._fdDeadTot || 0,
            h: r3(h), G: r3(G), lux: r3(lux), div: r3(div), leis: r3(leis), goodsOther: r3(G != null ? G - lux - div - leis : null), foodGroups: s.foodGroups, E: r3(v._t1134E), S: r3(v._t1205S), target: r3(s.happinessEq), B: r3(s.happinessBurden), T,
            emigPush: r3(homeN != null && h != null ? homeN * P.k2 * Math.max(0, 0.25 - h) : null), emigAccum: r3(v._emigAccum), needOut: (() => { try { const x = E.t1205NeedOut(v, homeN, T); return isFinite(x) ? x : null; } catch (e) { return null; } })(), t1205Stop: v._t1205Stop || 0,
            dp, gate1297: v._t1297Gate, r1306: r3(v._t1306R), needDays: r3(needD), birthNeed: r3(need), fe: r3(fe), foodDays: r3(fe != null ? fe / Math.max(1, N) : null),
            housing: v.housing != null ? r3(+v.housing) : null, mapBeds: v._mapBeds != null ? v._mapBeds : null, hcap: hcap === Infinity ? 'Inf' : hcap, landSize: v.land && v.land.size, landBase: v.land && v.land.baseSize,
            t1641B: r3(v._t1641B), t1641Q: r3(v._t1641Q), t1641: (() => { const R = v._t1641Ring; const row = Array.isArray(R) && R.length ? R[R.length - 1] : null; if (!row || !E.T1641_LEAVE_MBMC) return null; try { const M = E.t1652Model(Object.assign({ H: needD }, row)); const n = M.N; return { rowD: row.d, F: r3(M.F), P: r3(M.P), Imp: r3(M.Imp), cntF: r3(M.cntF), capF: r3(M.capF), free: r3(M.free), a: r3(M.a), beds: r3(M.beds), bR: r3(M.bR), cStay: r3(M.c(n)), cFood: r3(M.cF(n)), cBed: r3(M.cB(n)), cNext: r3(M.c(n + 1)), RfNext: r3(M.Rf(n + 1)) }; } catch (e) { return { err: String(e).slice(0, 120) }; } })(),
            health: r3(s.health), prestige: r3(s.prestige), fuelCov: r3(s.fuelCov), clothCov: r3(s.clothCov), jobs, slots };
          v.__t1793B = 0;
          (rows[v.name] || (rows[v.name] = [])).push(row);
        }
        first = false;
        if (d % 10 === 0) save(); } } catch (e) { (rows.__err || (rows.__err = [])).push(String(e && e.stack || e).slice(0, 300)); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', save);
}
