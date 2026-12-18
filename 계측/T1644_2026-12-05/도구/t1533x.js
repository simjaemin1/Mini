// [T1533 관찰기 — 읽기만 · 세계 0] t1460hook.js · t1496x.js 뒤에 싣는다(NODE_OPTIONS --require · `T577_OUT` 이 있을 때만 깬다).
//   날마다(econ 장부 `scanDay` 뒤 — T1460 관찰기와 같은 자리):
//     d 줄 = [날, 인구, 산 마을, 빈 마을, 단 수, 단원, 단원 가운데, 단원 최대, 단의 도구 합, 도구 쥔 단, 먹이는 수 > 0 인 단, 숲 은거지(땅 wood > 0.45) 단,
//             은거지에 있던 단원-날 누계, 나가 있던 단원-날 누계, 굶어 죽음 누계, 약탈 누계, 옮김(T1469 move) 누계, 마을 사냥 누계(장부 · 몸), 도적 사냥 누계(장부 · 몸)]
//     단 줄(단마다) = 처음 · 마지막 본 날 · 가장 큰 n · 도구 가장 많을 때 · 도구 > 0 날 · 먹이는 수 가장 큼 · 숲 은거지 · 남은 사람 k 합 · q 합
//   끝에 `<T577_OUT>.t1533.json` — T1533 셈(`B.t1533()`) · 땅 꾸러미 셈(`B.t1459()`) · 몸 세계 셈(`V.t1331Stat()`).
'use strict';
if (process.env.T577_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = process.env.T1404_ROOT || process.cwd(), OUT = process.env.T577_OUT;
  const Ev = require(path.join(ROOT, 'server', 'events'));
  const VS = () => { const m = require.cache[path.join(ROOT, 'server', 'villages.js')]; return m && m.exports; };
  const BS = () => { const m = require.cache[path.join(ROOT, 'server', 'bandits.js')]; return m && m.exports; };
  const sv = () => { const V = VS(); return V && V.__labProbe && V.__labProbe._t569Probe ? (V.__labProbe._t569Probe.setup().villages || []) : []; };
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const X = { d: [], gangs: {}, vil0: null }; let lastDay = -1, vilHunt0 = null;
  const med = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  const row = (day) => {
    const B = BS(), V = VS(); if (!B) return;
    const vils = sv(); let pop = 0, alive = 0, empty = 0, vHunt = 0, gHunt = 0;
    for (const v of vils) { const n = v.econ && v.econ.npcs ? v.econ.npcs.length : 0; pop += n; if (n > 0) alive++; else empty++; vHunt += +v._gameTook || 0; gHunt += +v._t1533Took || 0; }
    if (X.vil0 == null) X.vil0 = vils.length;
    const P4 = B._t1404Probe, gs = (B.gangs && B.gangs()) || [];
    let tools = 0, withT = 0, feed = 0, forest = 0; const ns = [];
    for (const g of gs) {
      const n = g.n | 0; ns.push(n);
      const a = g.arms || {}, t = (+a.tool || 0) + (+a.bronze_tool || 0) + (+a.iron_tool || 0); tools += t; if (t > 1e-9) withT++;
      let cap = null, wood = null; try { const L = P4.land(g); cap = L ? P4.cap(g, L) : null; wood = L ? +L.wood : null; } catch (e) {}
      if (cap > 0) feed++; if (wood > 0.45) forest++;
      const T = g.t1533 || {};
      const r = X.gangs[g.id] || (X.gangs[g.id] = { id: g.id, home: g.home, why: g.why, first: day, last: day, nMax: 0, toolMax: 0, toolDays: 0, capMax: 0, forest: 0, kSum: 0, qSum: 0, days: 0, camp0: [g.camp.cx, g.camp.cy] });
      r.last = day; r.days++; if (n > r.nMax) r.nMax = n; if (t > r.toolMax) r.toolMax = r3(t); if (t > 1e-9) r.toolDays++; if (cap > r.capMax) r.capMax = cap; if (wood > 0.45) r.forest++;
      r.kSum += T.k | 0; r.qSum += +T.q || 0; r.camp = [g.camp.cx, g.camp.cy];
    }
    const st = B.stats ? B.stats() : {}, s6 = B._t1460Probe ? B._t1460Probe.stat() : null, s9 = B._t1469Probe ? B._t1469Probe.stat() : null;
    const t31 = V && V.t1331Stat ? V.t1331Stat() : null;
    X.d.push([day, pop, alive, empty, gs.length, ns.reduce((a, b) => a + b, 0), med(ns), ns.length ? Math.max(...ns) : 0, r3(tools), withT, feed, forest,
      s6 ? s6.here : null, s6 ? s6.away : null, st.starve | 0, st.loot | 0, s9 ? (s9.move | 0) : 0, r3(vHunt), r3(gHunt), t31 ? (t31.huntKill | 0) : null, t31 ? (t31.gangKill | 0) : null]);
  };
  const dump = () => {
    try {
      const B = BS(), V = VS();
      fs.writeFileSync(OUT + '.t1533.json', JSON.stringify({ env: Object.keys(process.env).filter((k) => /^T1404_|^T1460_|^T1469_|^T1533_|^T1331_|^T1393_/.test(k)).reduce((a, k) => (a[k] = process.env[k], a), {}),
        cols: ['day', 'pop', 'alive', 'empty', 'gangs', 'members', 'nMed', 'nMax', 'tools', 'withTool', 'feed', 'forest', 'here', 'away', 'starve', 'loot', 'move', 'vHunt', 'gHunt', 'vKill', 'gKill'],
        d: X.d, vil0: X.vil0, gangs: Object.values(X.gangs), t1533: B && B.t1533 ? B.t1533() : null, t1459: B && B.t1459 ? B.t1459() : null, t1469: B && B._t1469Probe ? B._t1469Probe.stat() : null,
        t1331: V && V.t1331Stat ? V.t1331Stat() : null, stats: B && B.stats ? Object.assign({}, B.stats(), { log: undefined }) : null }));
    } catch (e) {}
  };
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
    Lg.scanDay = function (world, day) {
      const r = sd.apply(this, arguments);
      try { if ((day | 0) !== lastDay) { lastDay = day | 0; row(lastDay); if (lastDay % 30 === 0) dump(); } } catch (e) {}
      return r;
    };
    return Lg;
  };
  process.on('exit', () => dump());
}
