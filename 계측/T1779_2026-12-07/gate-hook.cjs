// T1779 덧붙임 — 마을마다 날마다 출생 문 칸(있는 계측 칸만 읽음 · 판 자 · 제품 무접촉)
//   [날, 사람, 곳간 날치(totalFoodEquivalent ÷ 사람), 원석 칸 합, 구리, 주석, 청동, T1297 문(_t1297Gate), T1306 몫(_t1306R), _dPAccum, _dpDebug, 식량 일꾼, 광부, 굶는 사람(_fd>0), _fdDeadTot]
const fs = require('fs'), path = require('path');
const OUT = process.env.T1779_GATE_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const R = process.env.T1757_ROOT || '/home/user/wt-farm';
  const E = require(path.join(R, 'sim', 'economy-sim'));
  const Ev = require(path.join(R, 'server', 'events')), mk = Ev.createLedger;
  const G = {}; const r3 = (x) => (x == null || isNaN(x) ? null : Math.round(x * 1000) / 1000);
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try {
        const d = world.day | 0;
        for (const v of (world.villages || [])) {
          const s = v.storage || {}, N = (v.npcs || []).length; let fe = 0; try { fe = E.totalFoodEquivalent(v) / (N || 1); } catch (e) {}
          let ore = 0; for (const k in s) if (/^ore/.test(k)) ore += +s[k] || 0;
          let fw = 0, mi = 0, sp = 0; for (const q of (v.npcs || [])) { if (!q) continue; const j = q.currentJob; if (j === 'farmer' || j === 'fisher' || j === 'forager' || j === 'hunter') fw++; else if (j === 'miner') mi++; if ((q._fd || 0) > 0) sp++; }
          (G[v.name] || (G[v.name] = [])).push([d, N, r3(fe), r3(ore), r3(s.copper), r3(s.tin), r3(s.bronze), v._t1297Gate == null ? null : v._t1297Gate, r3(v._t1306R), r3(v._dPAccum), v._dpDebug || null, fw, mi, sp, v._fdDeadTot || 0]);
        }
        if (d % 50 === 0) fs.writeFileSync(OUT, JSON.stringify(G));
      } catch (e) { G.__err = String(e && e.stack || e).slice(0, 300); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(G)); } catch (e) {} });
}
