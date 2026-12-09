// T1870 서버 판틀 관찰기 — 읽기만(OBS70_FAKE 있을 때만 날 50 에 한 번 곳간을 덜어냄 · 제품 0)
//   OBS70_OUT=<파일> · OBS70_FAKE=rice|wood
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.OBS70_OUT) {
  const path = require('path'), fs = require('fs'); const ROOT = path.join(__dirname, '..');
  const ROOTX = process.env.OBS70_ROOT; const OUT = process.env.OBS70_OUT + (process.env.OBS70_PID ? '.' + process.pid : ''), FAKE = process.env.OBS70_FAKE || '';
  const Ev = require(path.join(ROOTX, 'server', 'events')); const mk = Ev.createLedger;
  const G = { tailor: 0, farmer: 1, forager: 2, fisher: 3, hunter: 4, lumberjack: 5 };
  const rows = []; let last = -1, EC = null, fake = null, names = null;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0;
        if (d !== last && (world.villages || []).length > 1) { last = d;
          if (!EC) EC = require(path.join(ROOTX, 'sim', 'economy-sim.js'));
          if (!names) names = world.villages.map((v) => v.name);
          for (let i = 0; i < world.villages.length; i++) { const v = world.villages[i]; const n = (v.npcs || []).length; const j = [0, 0, 0, 0, 0, 0, 0];
            for (const p of v.npcs || []) { const k = G[p && p.currentJob]; j[k == null ? 6 : k]++; }
            let fe = null; try { fe = n ? +(EC.totalFoodEquivalent(v) / n).toFixed(2) : null; } catch (e) {}
            rows.push([d, i, n, j, fe, v._fdDeadTot || 0, v._clothCov == null ? null : +(+v._clothCov).toFixed(4)]); }
          if (FAKE && d === 50 && !fake) { const L2 = world.villages.filter((v) => (v.npcs || []).length > 0).slice().sort((a, b) => b.npcs.length - a.npcs.length);
            const v = FAKE === 'rice' ? L2[0] : L2[Math.floor(L2.length / 2)]; const key = FAKE === 'rice' ? 'rice' : 'wood', amt = FAKE === 'rice' ? 40 : 20;
            const have = (v.storage && v.storage[key]) || 0, take = Math.min(amt, have); v.storage[key] = have - take; fake = { d, v: v.name, pop: v.npcs.length, key, have, take }; }
        } } catch (e) { if (!globalThis.__e70) { globalThis.__e70 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ names, fake, rows })); } catch (e) {} });
}
