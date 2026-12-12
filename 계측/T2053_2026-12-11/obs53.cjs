// T2053 관찰기(T2049 obs49 + OBS49_V='*' 온 마을 · 죽음 칸 넷 · 세계 나무 짐 줄 WW) — 옛 머리말: T2049 관찰기(제품 0 · 읽기만): 갇힌 마을(OBS49_V) 날마다 사람 · 집 칸 · 집 상한 · 집 문 닫힘 · 넓힘 · 자리 K · 곳간 나무 · 들어온 나무 · 나무꾼 · 기근 블록 조건 · 출생
//   + 온 마을 집 덫 수(S1 T2035 an35 `isTrap` 그대로: N − (hcap ?? housing) ≥ 3 ∧ 곳간 나무 < 1) 날마다. SBC_HOOK 존 안에서만.
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.OBS49_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = process.env.OBS25_ROOT || process.cwd(); const OUT = process.env.OBS49_OUT + '.' + process.pid;
  const ALL = process.env.OBS49_V === '*'; const TV = ALL ? [] : (process.env.OBS49_V || '농촌1,어촌5,어촌13').split(','); const isT = (n) => ALL || TV.includes(n); const WW = [];
  let EC = null, last = -1, act = false; const D = [], TRAP = []; const seenTL = new WeakSet(); const IN = {}; const prevIds = {}; const ever = new Set();
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ TV, D, TRAP, WW })); } catch (e) {} };
  const Ev = require(path.join(ROOT, 'server', 'events')); const mk = Ev.createLedger;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; const V = world.villages || [];
        if (d !== last && V.length > 1) { last = d; act = true; if (!EC) EC = require(path.join(ROOT, 'sim', 'economy-sim.js'));
          // 들어온 나무: tradeLog 새 줄(실어 옴 sent → to · 되사 옴 retBasket/bought → from) · 털린 것 따로
          const TL = world.tradeLog || []; let wN = 0, wA = 0, wR = 0, wRA = 0, allN = 0, allR = 0; for (let i = TL.length - 1; i >= 0; i--) { const r = TL[i]; if (!r || seenTL.has(r)) break; seenTL.add(r); allN++; if (r.raided) allR++;
            const add = (n, k, a) => { if (!isT(n)) return; const X = IN[n] || (IN[n] = { in: 0, raided: 0, own: 0 }); X[k] += +a || 0; };
            if (r.sent && r.sent.res === 'wood' && r.to) { add(r.to, r.raided ? 'raided' : 'in', r.sent.amt); wN++; wA += +r.sent.amt || 0; if (r.raided) { wR++; wRA += +r.sent.amt || 0; } }
            if (r.retBasket) for (const x of r.retBasket) if (x.res === 'wood') add(r.from, r.raided ? 'raided' : 'own', x.amt);
            if (r.bought && r.bought.res === 'wood') add(r.from, r.raided ? 'raided' : 'own', r.bought.amt); }
          const row = {}; let trapN = 0; const trapNames = [];
          for (const v of V) { const N = (v.npcs || []).length; let hc = null; try { hc = EC.t1373Hcap(v); } catch (e) {} const h = hc != null && hc !== Infinity ? hc : +v.housing || 0; const wd = +((v.storage || {}).wood || 0);
            if (N > 0 && N - h >= 3 && wd < 1) { trapN++; trapNames.push(v.name); }
            if (!isT(v.name)) continue;
            const ids = new Set((v.npcs || []).map((p) => p && p.id)); let born = 0; const P = prevIds[v.name]; for (const id of ids) if (!ever.has(id)) { born++; } prevIds[v.name] = ids;
            let fe = 0, slotK = null; try { fe = EC.totalFoodEquivalent(v); } catch (e) {} try { slotK = EC.totalFoodSlots(v); } catch (e) {}
            const dd = v._dpDebug || {}; const T = v.treasury || {}; const X = IN[v.name] || { in: 0, raided: 0, own: 0 };
            row[v.name] = [N, +(+v.housing || 0).toFixed(2), hc === Infinity ? null : (hc != null ? +(+hc).toFixed(1) : null), dd.gated ? 1 : 0, dd.K != null ? dd.K : null, v.expansions || 0, slotK != null ? +slotK.toFixed(1) : null,
              +wd.toFixed(2), +X.in.toFixed(1), +X.own.toFixed(1), +X.raided.toFixed(1), ((v.counts || {}).lumberjack) || 0, +fe.toFixed(0), fe < N * 30 ? 1 : 0, P ? born : 0,
              v._expandMBMC ? [v._expandMBMC.mb, v._expandMBMC.mc] : null, [+(+T.food || 0).toFixed(0), +(+T.wood || 0).toFixed(1), +(+T.stone || 0).toFixed(1)], v._mapBeds != null ? +(+v._mapBeds).toFixed(1) : null, dd.dP != null ? dd.dP : null, v._deadTot || 0, v._fdDeadTot || 0, v._warDeadTot || 0, v._emigTot || 0, v._natDeadTot || 0]; }
          for (const v of V) for (const p of (v.npcs || [])) if (p) ever.add(p.id);
          for (const n in IN) IN[n] = { in: 0, raided: 0, own: 0 };
          D.push([d, row]); WW.push([d, wN, +wA.toFixed(0), wR, +wRA.toFixed(0), allN, allR]); TRAP.push([d, trapN, d % 50 === 0 ? trapNames : null]);
          if (d % 25 === 0) dump(); } } catch (e) { if (!globalThis.__e49) { globalThis.__e49 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', () => { if (act) dump(); });
}
