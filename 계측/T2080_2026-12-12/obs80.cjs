// T2080(obs76 + 떠남 사건 EV: [날, 마을, 길 a=T1641 · b=T1075/T1205 행복 압력, 사람, 집 상한, 집 문, 굶주림 항, 행복 항, 건강 항, 문 K] — 몸 칸 안 씀 · 값 무변) · T2076(obs72 + 온 마을 W 줄: [N, 집 상한(hcap??housing), 집 문, K, 출생, 떠남 누계 _emigTot, 늙어 죽음 누계 _natDeadTot, 굶어 죽음 누계 _fdDeadTot, 곳간 나무, 죽음 누계 _deadTot]) · T2067 — ⓚ₂ 출생 문 관찰기(값 무변 · 읽기만): 농촌 마을 날마다 사람 · 주거 · 곳간 먹을 것 · K 와 입력 · 문 · 출생 · 굶어 죽음 · 버틸 날(foodNeedDays — 마을 사본으로 셈)
// NODE_OPTIONS 맨 앞 · 존 안(SBC_HOOK · T577_OUT) · T2080_OUT 있을 때만.
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.T2080_OUT) {
  const Module = require('module'), _c = Module.prototype._compile, fs = require('fs'), path = require('path');
  const OUT = process.env.T2080_OUT + '.' + process.pid; const SUB = []; const KM = new WeakMap();
  const A = '    if (T1753_K_NOW === 4 || T1753_K_NOW === 7 || T1769_K_FOOD_MARG) _prodKraw = _t1763.K;';
  global.__o67k = (v, t, mul, imp, raw) => { try { KM.set(v, [t ? +t.K.toFixed(2) : null, t ? +t.now.toFixed(2) : null, t ? +t.free.toFixed(2) : null, +(+mul).toFixed(3), +(+imp).toFixed(2), +(+raw).toFixed(2)]); } catch (e) {} };
  Module.prototype._compile = function (content, filename) {
    if (/sim\/economy-sim\.js$/.test(filename)) { const i = content.indexOf(A); if (i < 0 || content.indexOf(A, i + 1) >= 0) SUB.push('MISS'); else { SUB.push('ok'); content = content.replace(A, A + ' if (global.__o67k) global.__o67k(v, _t1763, _t1777Mul, dailyImport, _prodKraw);'); const EA = 'v._emigTot = (v._emigTot || 0) + 1; _t1641Stat.out++;', EB = 'v._emigTot = (v._emigTot || 0) + 1;\n      v._emigAccum -= 1;'; for (const [x, t] of [[EA, 'a'], [EB, 'b']]) { const j = content.indexOf(x); if (j < 0 || content.indexOf(x, j + 1) >= 0) SUB.push('MISS-' + t); else { SUB.push('ok-' + t); content = content.replace(x, x + " if (global.__o80e) global.__o80e(v, '" + t + "', day);"); } } } }
    return _c.call(this, content, filename); };
  const ROOT = process.env.OBS25_ROOT || process.cwd(); let EC = null, last = -1; const D = []; const prevIds = {}, ever = new Set();
  const EV = []; global.__o80e = (v, t, day) => { try { let hc = null; try { hc = EC && EC.t1373Hcap ? EC.t1373Hcap(v) : null; } catch (e) {} const dd = v._dpDebug || {}; EV.push([day | 0, v.name, t, (v.npcs || []).length, hc == null || hc === Infinity ? +(+v.housing || 0).toFixed(1) : +(+hc).toFixed(1), dd.gated ? 1 : 0, dd.hunger != null ? +(+dd.hunger).toFixed(3) : null, dd.happy != null ? +(+dd.happy).toFixed(3) : null, dd.health != null ? +(+dd.health).toFixed(3) : null, dd.K != null ? +(+dd.K).toFixed(1) : null]); } catch (e) {} };
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ SUB, D, EV })); } catch (e) {} };
  const Ev = require(path.join(ROOT, 'server', 'events.js')); const mk = Ev.createLedger;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; const V = world.villages || [];
        if (d !== last && V.length > 1) { last = d; if (!EC) EC = require(path.join(ROOT, 'sim', 'economy-sim.js')); const DC = EC.DAILY_FOOD_CONSUMPTION || 1; const row = {}; const W = {};
          for (const v of V) { const N = (v.npcs || []).length; const ids = new Set((v.npcs || []).map((p) => p && p.id)); let born = 0; const P = prevIds[v.name]; for (const id of ids) if (!ever.has(id)) born++; prevIds[v.name] = ids;
            { let hc0 = null; try { hc0 = EC.t1373Hcap ? EC.t1373Hcap(v) : null; } catch (e) {} const dd0 = v._dpDebug || {}; W[v.name] = [N, +(hc0 != null && hc0 !== Infinity ? hc0 : (+v.housing || 0)).toFixed(1), dd0.gated ? 1 : 0, dd0.K != null ? +(+dd0.K).toFixed(1) : null, P ? born : 0, v._emigTot || 0, v._natDeadTot || 0, v._fdDeadTot || 0, +(+((v.storage || {}).wood || 0)).toFixed(1), v._deadTot || 0]; }
            if (!/^농촌/.test(v.name)) continue;
            let fe = 0, need = null, hc = null; try { fe = EC.totalFoodEquivalent(v); } catch (e) {} try { need = +EC.foodNeedDays(Object.create(v), d).toFixed(1); } catch (e) {} try { hc = EC.t1373Hcap ? EC.t1373Hcap(v) : null; } catch (e) {}
            const dd = v._dpDebug || {}, kd = v._kDbg || {}, k = KM.get(v) || null; const c = v.counts || {};
            row[v.name] = [N, +(+v.housing || 0).toFixed(1), hc == null || hc === Infinity ? null : +(+hc).toFixed(1), dd.gated ? 1 : 0, dd.K != null ? dd.K : null, dd.logi, dd.hunger, dd.health, dd.happy, dd.prestige, dd.dP,
              kd.slot, kd.prod, kd.fuel, +(+fe).toFixed(0), N > 0 ? +(fe / (N * DC)).toFixed(1) : null, need, P ? born : 0, v._fdDeadTot || 0, k, [c.farmer || 0, c.fisher || 0, c.hunter || 0, c.forager || 0], v._prodKema != null ? +(+v._prodKema).toFixed(2) : null, (function(){ const st=v.storage||{}; let dep=0; const J=EC.JOBS||{}; for (const j in c) if (J[j]&&J[j].toolDependent) dep+=c[j]||0; return [+(+(st.tool||0)).toFixed(1), +(+(st.bronze_tool||0)).toFixed(1), +(+(st.iron_tool||0)).toFixed(1), c.mason||0, v._toolQ!=null?+(+v._toolQ).toFixed(3):null, dep]; })()]; }
          for (const v of V) for (const p of (v.npcs || [])) if (p) ever.add(p.id);
          D.push([d, row, W]); if (d % 25 === 0) dump(); } } catch (e) { if (!globalThis.__e67) { globalThis.__e67 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', dump);
}
