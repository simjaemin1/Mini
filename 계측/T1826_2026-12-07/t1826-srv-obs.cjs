// @harness-only
// (@regress 없음 — 계측 훅 · 러너 밖 · T1826 서버 뜬 세계 겨울 줄 · 읽기만 · 세계에 안 씀)
// t1308 마디 아이(zone.js)에서 장부 scanDay 를 감싸 날마다 마을 한 줄 · t1641Leave 탐침(globalThis.__t1823 · 버릴 트리 /tmp/wt1826) · 닿음(econ t1652Arrived 감쌈) · 떠남(world.t1075Emigrate 감쌈).
//   OUT = T577_OUT + '.t1826.json'(마디마다 · 15날마다 · exit 에 저장)
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1826.json';
  const E = require(path.join(ROOT, 'sim', 'economy-sim'));
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const R = (x) => (Number.isFinite(+x) ? +(+x).toPrecision(5) : null);
  const rows = [], pr = [], arr = [], lv = [], wd = [], seen = new WeakSet(); let last = -1, first = true, curDay = -1, cpu0 = process.cpuUsage(), wall0 = Date.now();
  const arrToday = new Map();
  const COLS = ['d', 'v', 'N', 'Fd', 'fdDead', 'natDead', 'dead', 'emig', 'newB', 'arrIn', 'starve', 'overD', 'fdMax', 'q', 'gap', 'beds', 'draft'];
  const PCOLS = ['d', 'v', 'N', 'H', 'Fd', 'cN', 'cF', 'cB', 'beds', 'nc', 'q', 'g0', 'nGo', 'mouth', 'shareM', 'dmed', 'dmax', 'D', 'pack', 'bestC', 'bestT', 'tmin', 'g', 'gapU'];
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify({ cols: COLS, rows, pcols: PCOLS, pr, arr, lv, wd, stat: E._t1641Stat, first: first })); } catch (e) {} };
  // 닿음 — econ export 를 감싼다(bandits 가 부를 때마다 export 에서 읽음)
  const a0 = E.t1652Arrived;
  if (typeof a0 === 'function') E.t1652Arrived = function (p, u, day) { try { if (u) { arrToday.set(u, (arrToday.get(u) || 0) + 1); arr.push([day | 0, u.name, p && p._t1641From || null, R(p && p.age)]); } } catch (e) {} return a0.apply(this, arguments); };
  globalThis.__t1823 = function (v, day, M, cands, ds, Q, nGo, D, pack, U, mouths) {
    try {
      const cN = M.c(M.N), q = Q ? Q.q : 0, gapU = Math.max(0, v._t1808Gap || 0) / (U || 1);
      if (!(cN < 1 - 1e-9 || q > 0 || !cands.length || gapU > 0)) return;
      let bc = -1, bt = null, tmin = Infinity;
      for (const u of cands) { const n = u.M.N + (u.add || 0) + 1; const cc = Math.min(u.M.cF(n), u.M.cB(n)); if (cc > bc) { bc = cc; bt = u.t; } if (u.t < tmin) tmin = u.t; }
      let dmed = null, dmax = null, gmin = null;
      if (ds && ds.length) {
        const s = ds.map((x) => Math.max(0, x || 0)).sort((a, b) => a - b); dmed = s[s.length >> 1]; dmax = s[s.length - 1];
        const d0 = s[0], mc = E.t1641Fed(M.H, d0, D, cN); let bb = -Infinity;
        for (const u of cands) { const n = u.M.N + (u.add || 0) + 1; const b = E.t1641MB(M.H, d0, D, u.t, pack, u.M.cF(n, -E.t1666Left(M.H, u.t, pack)), u.M.cB(n), true); if (b > bb) bb = b; }
        gmin = bb - mc;
      }
      pr.push([day | 0, v.name, M.N, R(M.H), R(M.F / M.N), R(cN), R(M.cF(M.N)), R(M.cB(M.N)), M.beds === Infinity ? -1 : R(M.beds), cands.length, R(q), Q ? R(Q.g0) : null, nGo,
        mouths == null ? null : R(mouths), R(M.N * Math.max(0, 1 - cN)), R(dmed), R(dmax), R(D), R(pack), R(bc), R(bt), tmin === Infinity ? null : R(tmin), R(gmin), R(gapU)]);
    } catch (e) { pr.push(['err', String(e && e.message)]); }
  };
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; if (d !== last) { last = d;
        if (world && typeof world.t1075Emigrate === 'function' && !world.t1075Emigrate.__t1826) {
          const g0 = world.t1075Emigrate; const g = function (v, p, dd, dest) { const r = g0.apply(this, arguments); try { if (r) { lv.push([dd | 0, v && v.name, dest && dest.name, R(p && p._fd || 0), p && p.currentJob || '', p && p._t1652Arr != null ? (dd | 0) - p._t1652Arr : null]); if (p) p._t1641From = v && v.name; } } catch (e) {} return r; };
          g.__t1826 = 1; world.t1075Emigrate = g;
        }
        const Dd = E.t1197DieDays ? E.t1197DieDays() : 14;
        const V = (world.villages || []).filter((v) => v && !v._xz);
        for (const v of V) {
          const ns = v.npcs || []; let nb = 0, st = 0, od = 0, fm = 0, dr = 0;
          for (const q of ns) { if (!q) continue; if (!seen.has(q)) { seen.add(q); nb++; } const f = q._fd || 0; if (f > 0) st++; if (f >= Dd) od++; if (f > fm) fm = f; if (q._warDraft) dr++; }
          let fe = 0; try { fe = E.totalFoodEquivalent(v) || 0; } catch (e) {}
          let bd = null; try { bd = E.t1641Beds(v); } catch (e) {}
          rows.push([d, v.name, ns.length, R(fe / Math.max(1, ns.length) / (E.DAILY_FOOD_CONSUMPTION || 1)), v._fdDeadTot || 0, v._natDeadTot || 0, v._deadTot || 0, v._emigTot || 0, first ? null : nb, arrToday.get(v) || 0, st, od, R(fm), R(v._t1641Q), R((v._t1808Gap || 0) / (E.DAILY_FOOD_CONSUMPTION || 1)), bd === Infinity ? -1 : R(bd), dr]);
        }
        arrToday.clear();
        const cu = process.cpuUsage(cpu0); wd.push([d, R((cu.user + cu.system) / 1e6), Date.now() - wall0, world._warSeq || 0]); cpu0 = process.cpuUsage(); wall0 = Date.now();
        first = false;
        if (d % 15 === 0) save(); } } catch (e) { rows.push(['err', String(e && e.stack)]); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', save);
}
