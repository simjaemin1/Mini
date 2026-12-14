// T2021 관찰기(제품 0 · env 로만 · SBC_HOOK 판에서): 마을마다 날마다 사람 · 곳간 먹을 것 등가 + 사람 번호로 출생 · 들어옴 · 떠남 · 사라짐 · 대상 마을(OBS21_V="농촌18,농촌10,농촌21") 깊은 칸
'use strict';
if (process.env.OBS28_OUT) require('/home/user/t2028/obs/obs28.cjs');   // T2028 덧 · 되사 오는 짐(값 무변)
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.OBS21_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = process.env.OBS25_ROOT || process.cwd(); const OUT = process.env.OBS21_OUT + '.' + process.pid;
  const TV = (process.env.OBS21_V || '농촌18,농촌10,농촌21').split(',');
  const KEYS = ['food', 'wheat', 'rice', 'barley', 'meat', 'fish', 'tool', 'bronze_tool', 'stone', 'wood', 'charcoal'];
  let names = null, coords = null, last = -1, EC = null, act = false; const D = []; let prevAt = new Map(); const everSeen = new Set();
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ names, coords, TV, KEYS, D })); } catch (e) {} };
  const Ev = require(path.join(ROOT, 'server', 'events')); const mk = Ev.createLedger;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; const V = world.villages || [];
        if (d !== last && V.length > 1) { last = d; act = true;
          if (!EC) EC = require(path.join(ROOT, 'sim', 'economy-sim.js'));
          if (!names) { names = V.map((v) => v.name); coords = V.map((v) => { const c = v.coord || v.pos || (v.x != null ? { x: v.x, y: v.y } : null); return c ? [+(+c.x).toFixed(0), +(+c.y).toFixed(0)] : null; }); }
          const at = new Map(); V.forEach((v, i) => { for (const p of (v.npcs || [])) if (p && p.id != null) at.set(p.id, i); });
          const born = new Array(V.length).fill(0), arr = new Array(V.length).fill(0), gone = new Array(V.length).fill(0), moved = new Array(V.length).fill(0);
          for (const [id, i] of at) { const j = prevAt.get(id); if (j == null) { if (everSeen.has(id)) arr[i]++; else born[i]++; } else if (j !== i) { arr[i]++; moved[j]++; } }
          for (const [id, j] of prevAt) if (!at.has(id)) gone[j]++;
          for (const id of at.keys()) everSeen.add(id); prevAt = at;
          const all = V.map((v, i) => [(v.npcs || []).length, +(+EC.totalFoodEquivalent(v) || 0).toFixed(1), born[i], arr[i], moved[i], gone[i], v._deadTot || 0, v._fdDeadTot || 0, v._emigTot || 0]);
          const deep = {}; for (const n of TV) { const i = names.indexOf(n); if (i < 0) continue; const v = V[i]; const s = v.storage || {}, pb = v.dailyProductionBuf || {};
            deep[n] = { c: Object.assign({}, v.counts || {}), s: KEYS.map((k) => +(+(s[k] || 0)).toFixed(1)), pb: KEYS.map((k) => +(+(pb[k] || 0)).toFixed(2)), fc: v._fieldCells != null ? (Array.isArray(v._fieldCells) ? v._fieldCells.length : +v._fieldCells) : null, nat: v._natDeadTot || 0, tq: v._toolQ != null ? +(+v._toolQ).toFixed(3) : null, fert: v.land ? v.land.fertility : null, hous: v.housing != null ? +(+v.housing).toFixed(1) : null }; }
          D.push([d, all, deep]);
          if (d % 25 === 0) dump(); } } catch (e) { if (!globalThis.__e21) { globalThis.__e21 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', () => { if (act) dump(); });
}
