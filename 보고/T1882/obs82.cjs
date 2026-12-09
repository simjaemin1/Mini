// T1882 서버 관찰기(T1872 obs72 + 죽음 · 떠남 · K 칸)(읽기만 · 제품 0) — NODE_OPTIONS 맨 앞.
//  ① _compile 글자 훅: economy-sim.js 의 나무 손잡이 갈래에 부름 셈(__c72 · 늘 true 를 돌려 값 무변) · villages.js 에 state 읽기 문(module.exports.__s72)
//  ② 장부 scanDay: 마을-날 줄(사람 · 굶음 · 땔감 덮임 · 곳간 통나무 · 바람 · 둘레 서 있는 그루 · 나무 일 · 견디는 양)
//  ③ OBS72_FAKE=1 이면 OBS72_FAKE_DAY 에 사람이 가운데인 마을 곳간 wood 20(모자라면 있는 만큼) 한 번
const Module = require('module'), fs = require('fs'), path = require('path');
if (process.env.OBS72_OUT && process.env.SBC_HOOK === '1' && process.env.T577_OUT) {
  const OUT = process.env.OBS72_OUT + '.' + process.pid;
  const C = globalThis.__C72 = {}; globalThis.__c72 = (k) => { C[k] = (C[k] || 0) + 1; return true; };
  const FN = ['t1617DayUnits', 't1642Plan', 't1642Labor', 't1642Dist', 't1642CutDay', 't1650Plan', 't1650Labor', 't1650Unjob', 't1665CutH', 't1665Regrow', 't1672Cut', 't1672Advance', 't1672Ledger', 't1710FuelWood', 't1710ForestDay', 't1746SapCap', 't1828Mem', 't1642Table', 't1650StandUnits'];
  const INL = [
    ['if (T1741_CUT_MATURE) {', "if (T1741_CUT_MATURE && __c72('T1741')) {"],
    ['T1734_CUT_CAP ? ((T1746_SAPLING_VALUE && T1741_CUT_MATURE)', "(T1734_CUT_CAP && __c72('T1734')) ? ((T1746_SAPLING_VALUE && T1741_CUT_MATURE && __c72('T1746'))"],
    ['if (T1725_WOOD_NEED) v._t1725Want', "if (T1725_WOOD_NEED && __c72('T1725')) v._t1725Want"],
    ['T1828_SAP_FUTURE ? t1828Mem', "(T1828_SAP_FUTURE && __c72('T1828')) ? t1828Mem"],
    ["const _t1710W = T1710_FUEL_FOREST ? t1710FuelWood(v) : null;", "const _t1710W = (T1710_FUEL_FOREST && __c72('T1710')) ? t1710FuelWood(v) : null;"],
  ];
  const oc = Module.prototype._compile; const seen = [];
  Module.prototype._compile = function (src, file) {
    try {
      if (/sim[\/\\]economy-sim\.js$/.test(file)) { let s = src, hit = [];
        for (const n of FN) { const re = new RegExp('function ' + n + '\\(([^)]*)\\) \\{'); if (re.test(s)) { s = s.replace(re, (m) => m + " __c72('" + n + "');"); hit.push(n); } }
        for (const [a, b] of INL) { if (s.split(a).length === 2) { s = s.replace(a, b); hit.push(a.slice(0, 20)); } else hit.push('MISS:' + a.slice(0, 30)); }
        // PF(값 곡선) 있나 — 4140 · 4356 두 자리
        s = s.split("const PF = v._world && typeof v._world.t1650PriceFn === 'function' ? v._world.t1650PriceFn(v, 'wood') : null;").join("const PF = v._world && typeof v._world.t1650PriceFn === 'function' ? v._world.t1650PriceFn(v, 'wood') : null; __c72(PF ? 'PF+' : 'PF0');");
        seen.push([file, hit]); src = s; }
      if (/server[\/\\]villages\.js$/.test(file)) { src = src + '\n;module.exports.__s72 = () => state;\n'; seen.push([file, ['__s72']]); }
    } catch (e) { seen.push(['ERR', String(e)]); }
    return oc.call(this, src, file);
  };
  const rows = []; let last = -1, EC = null, V = null, CH = null, base = null, fake = null;
  const ROOT = process.env.OBS72_ROOT; const Ev = require(path.join(ROOT, 'server', 'events')); const mk = Ev.createLedger;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0;
        if (d !== last && (world.villages || []).length > 1) { last = d;
          if (!EC) { EC = require(path.join(ROOT, 'sim', 'economy-sim.js')); V = require(path.join(ROOT, 'server', 'villages.js')); CH = require(path.join(ROOT, 'server', 'chunk.js')); }
          const st = V.__s72 ? V.__s72() : null; const lv = st ? st.villages : [];
          const ring = {}; if (st && st.deps && st.deps.t325TreesAtCell) for (const vil of lv) { if (!vil || !vil.econ) continue; let n = 0; try { const xy = V._t398Cells(vil).xy; for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; const a = st.deps.t325TreesAtCell(xy[i], xy[i + 1]); if (a) n += a.length; } } catch (e) { n = null; } ring[vil.econ.name] = n; }
          if (!base) base = Object.assign({}, ring);
          for (let i = 0; i < world.villages.length; i++) { const v = world.villages[i]; const n = (v.npcs || []).length; let lj = 0; for (const p of v.npcs || []) if (p.currentJob === 'lumberjack') lj++;
            let fd = null; try { fd = EC.t1710ForestDay ? EC.t1710ForestDay(v) : null; } catch (e) { fd = null; }
            const b = v.dailyProductionBuf || {};
            rows.push([d, i, n, v._fdDeadTot || 0, v._fuelCov == null ? null : +(+v._fuelCov).toFixed(4), +((v.storage && v.storage.wood) || 0).toFixed(2), v._t1725Want == null ? null : +(+v._t1725Want).toFixed(3), ring[v.name] == null ? null : ring[v.name], base[v.name] == null ? null : base[v.name], lj, +(+(v._t1642L || 0)).toFixed(3), +(+(b.wood || 0)).toFixed(3), fd == null ? null : +(+fd).toFixed(3), v._t1672 ? [+(+v._t1672.stump).toFixed(1), +(+v._t1672.sap).toFixed(1)] : null, v._deadTot || 0, v._natDeadTot || 0, v._emigTot || 0, v._kDbg ? [v._kDbg.slot, v._kDbg.prod, v._kDbg.fuel] : null, v._dPAccum == null ? null : +(+v._dPAccum).toFixed(3)]); }
          if (process.env.OBS72_FAKE === '1' && !fake && d >= (+process.env.OBS72_FAKE_DAY || 0)) { const L2 = world.villages.filter((v) => (v.npcs || []).length > 0).slice().sort((a, b) => b.npcs.length - a.npcs.length); const v = L2[Math.floor(L2.length / 2)];
            const have = (v.storage && v.storage.wood) || 0, take = Math.min(20, have); v.storage.wood = have - take; fake = { d, v: v.name, pop: v.npcs.length, have, take }; }
        } } catch (e) { if (!globalThis.__e72) { globalThis.__e72 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', () => { try { let k = null; try { k = CH ? CH.REGROW.REGROW_K() : null; } catch (e) {} if (k == null) try { const c = require(path.join(ROOT, 'server', 'chunk.js')); for (const x in c) if (c[x] && typeof c[x].REGROW_K === 'function') k = c[x].REGROW_K(); } catch (e) {}
    fs.writeFileSync(OUT, JSON.stringify({ seen, C, regrowK: k, fake, names: null, rows })); } catch (e) {} });
}
