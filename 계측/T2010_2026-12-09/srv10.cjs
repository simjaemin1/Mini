// T2010: srv95 + 날마다 세계 곳간 합(통나무 wood · 숯 · 청동 · 원석 · 구리 · 주석) = D[i][4]
// T1995: srv64 + 곳간 먹을 것 등가(fe) · 마을 굶어 죽음 누계(fdDead) · 날마다 T1995 셈(t1995Stat)
// T1941 서버 훅(제품 0 · 메모리 안 글자 덧붙임 · env 로만) — NODE_OPTIONS 맨 앞에 실을 것
//   T1964: + 농부가 낸 곡식(밀 · 쌀 · 보리) 칸 · 날마다 세계 쌀 값 가운데(_priceCache.rice)
//   SRV41_OUT=<json> 마을마다 날마다 [사람, 농부, 도구 쓰는 사람, 석기 쥔 몫, 도구, 돌, 석공, 석기 품질, 농부 먹을 것]
//   T1941_TB=<몫> 여섯 마을 농부만 도구 배수 = 몫 × 석기 품질 + (1 − 몫) × 0.25 (랩 lab41 과 같은 줄)
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.SRV41_OUT) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.env.OBS25_ROOT || process.cwd(); const OUT = process.env.SRV41_OUT + '.' + process.pid;
  const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'];
  const TB = process.env.T1941_TB ? +process.env.T1941_TB : null;
  const A1 = 'const toolBoost = jdef.toolDependent ? toolBoostShared : 1.0;';
  const ANCH = 'amt *= _hpm * _hwm * _prodMul * sm * (v._laborMul || 1) * _capM;';
  const hit = [0, 0, []];
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (src, filename) {
    if (/[\\/]sim[\\/]economy-sim\.js$/.test(filename)) { hit[2].push(filename);
      if (TB != null && src.indexOf(A1) >= 0) { hit[0]++; src = src.replace(A1, "const toolBoost = (globalThis.__t41tb && npc.currentJob === 'farmer') ? globalThis.__t41tb(v, jdef.toolDependent ? toolBoostShared : 1.0) : (jdef.toolDependent ? toolBoostShared : 1.0);"); }
      if (src.indexOf(ANCH) >= 0) { hit[1]++; src = src.replace(ANCH, ANCH + " if (globalThis.__t41f && npc.currentJob === 'farmer' && (r === 'food' || r === 'wheat' || r === 'rice' || r === 'barley')) globalThis.__t41f(v, amt, r);"); } }
    return _c.call(this, src, filename); };
  if (TB != null) globalThis.__t41tb = (v, x) => SIX.includes(v.name) ? TB * ((v._toolQ != null) ? v._toolQ : 1.4) + (1 - TB) * 0.25 : x;
  const food = new Map(), grain = new Map(); globalThis.__t41f = (v, a, r) => { const m = r === 'food' ? food : grain; m.set(v.name, (m.get(v.name) || 0) + a); };
  const D = []; let names = null, last = -1, EC = null, act = false;
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ hit, TB, names, cols: ['N', 'farmer', 'toolDeps', 'toolShare', 'tool', 'stone', 'mason', 'toolQ', 'farmerFood', 'farmerGrain', 'fe', 'fdDead'], D })); } catch (e) {} };
  const Ev = require(path.join(ROOT, 'server', 'events')); const mk = Ev.createLedger;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0;
        if (d !== last && (world.villages || []).length > 1) { last = d; act = true;
          if (!EC) EC = require(path.join(ROOT, 'sim', 'economy-sim.js'));
          if (!names) names = world.villages.map((v) => v.name);
          D.push([d, world.villages.map((v) => { const np = v.npcs || []; if (!np.length) return [0];
            let td = 0, fa = 0, ma = 0; for (const p of np) { const j = p && p.currentJob; if (EC.JOBS[j] && EC.JOBS[j].toolDependent) td++; if (j === 'farmer') fa++; if (j === 'mason') ma++; }
            const s = v.storage || {}; const ni = Math.min(td, s.iron_tool || 0), nb = Math.min(td - ni, s.bronze_tool || 0), ns = Math.min(td - ni - nb, s.tool || 0);
            const ff = food.get(v.name) || 0;
            return [np.length, fa, td, td ? +((ni + nb + ns) / td).toFixed(3) : null, +(s.tool || 0).toFixed(2), +(s.stone || 0).toFixed(2), ma, v._toolQ != null ? +(+v._toolQ).toFixed(3) : null, +ff.toFixed(3), +(grain.get(v.name) || 0).toFixed(3), +(+EC.totalFoodEquivalent(v) || 0).toFixed(1), v._fdDeadTot || 0]; }), (() => { const ps = world.villages.map((v) => (v._priceCache && v._priceCache.rice) || 0).filter((p) => p > 0).sort((a, b) => a - b); return ps.length ? +ps[ps.length >> 1].toFixed(4) : null; })(), (() => { try { const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2.js')); return V2.t1995Stat ? V2.t1995Stat() : null; } catch (e) { return null; } })(), (() => { const W = { wood: 0, charcoal: 0, bronze: 0, ore: 0, copper: 0, tin: 0 }; for (const v of world.villages) { const s = v.storage || {}; W.wood += s.wood || 0; W.charcoal += s.charcoal || 0; W.bronze += s.bronze || 0; W.ore += (s.ore || 0) + (s.ore_copper || 0) + (s.ore_tin || 0); W.copper += s.copper || 0; W.tin += s.tin || 0; } for (const k in W) W[k] = +W[k].toFixed(1); return W; })()]);
          food.clear(); grain.clear(); if (d % 25 === 0) dump(); } } catch (e) { if (!globalThis.__e41) { globalThis.__e41 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', () => { if (act || hit[2].length) dump(); });
}
