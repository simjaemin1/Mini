// T1920 서버 판틀 관찰기 — 읽기만(세계 무변 · 제품 0) · obs92 꼴(server/events createLedger().scanDay 를 감싼다)
//   OBS25_OUT=<파일> · OBS25_ROOT=<트리>
//   v 줄(날마다 마을마다) = [날, 마을, 사람, 농부, 곳간 식량 환산(FE), 오늘 든 먹을 것 FE(dailyProductionBuf), 오늘 먹은 FE(_foodEaten), 쌀 값 ÷ 세계 가운데, surplusEMA.food, 굶어 죽음 누계, 떠남 누계, {품목: 오늘 든 낱}, {품목: 오늘 먹은 낱}]
//   c 줄(새 캐러밴) = [날, id, 보낸 마을, 받는 마을, 첫 화물, 낱, FE, 둘째, 낱, FE, 받아 올 품목, 보낸 마을 곳간 FE(그날 끝), 사람]
//   t 줄(tradeLog 새 줄 그대로)
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.OBS25_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOTX = process.env.OBS25_ROOT; const OUT = process.env.OBS25_OUT + (process.env.OBS25_PID ? '.' + process.pid : '');
  const Ev = require(path.join(ROOTX, 'server', 'events')); const mk = Ev.createLedger;
  const V = [], C = [], T = []; const ids = new Map(); let SV = null; let last = -1, EC = null, names = null; const seen = new Set(); let tlN = 0;
  const feOf = (v, r) => { const st = v.storage; const a = EC.totalFoodEquivalent(v); const o = st[r]; st[r] = (o || 0) + 1; const b = EC.totalFoodEquivalent(v); if (o === undefined) delete st[r]; else st[r] = o; return b - a; };
  const med = (a) => { const s = a.filter((x) => x > 0).sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0;
        if (d !== last && (world.villages || []).length > 1) { last = d;
          if (!EC) EC = require(path.join(ROOTX, 'sim', 'economy-sim.js'));
          if (!names) names = world.villages.map((v) => v.name);
          const idx = new Map(world.villages.map((v, i) => [v, i]));
          const riceMed = med(world.villages.map((v) => (v._priceCache && v._priceCache.rice) || 0));
          for (let i = 0; i < world.villages.length; i++) { const v = world.villages[i]; const n = (v.npcs || []).length; if (!n) { V.push([d, i, 0]); continue; }
            let fa = 0; for (const p of v.npcs) if (p && p.currentJob === 'farmer') fa++;
            const tfe = EC.totalFoodEquivalent(v); const fc = new Map(); const fe = (r) => { if (!fc.has(r)) fc.set(r, feOf(v, r)); return fc.get(r); };
            let prod = 0, eat = 0; const P = {}, E = {};
            for (const r in (v.dailyProductionBuf || {})) { const q = v.dailyProductionBuf[r]; if (q > 0) { const f = fe(r); if (f > 0) { prod += q * f; P[r] = +q.toFixed(2); } } }
            for (const r in (v._foodEaten || {})) { const q = v._foodEaten[r]; if (q > 0) { const f = fe(r); eat += q * f; E[r] = +q.toFixed(2); } }
            const pr = (v._priceCache && v._priceCache.rice) || 0;
            let br = 0, ar = 0; for (const p of v.npcs) { if (!p || p.id == null) continue; const o = ids.get(p.id); if (o === undefined) { if (d > 1) br++; ids.set(p.id, i); } else if (o !== i) { ar++; ids.set(p.id, i); } }
            let cc = null; try { if (!SV) { const k = Object.keys(require.cache).find((f) => f.endsWith(path.join('server', 'villages.js'))); if (k) { const st = require.cache[k].exports.__t1461.st(); SV = new Map((st.villages || []).map((x) => [x.name, x])); } } const sv = SV && SV.get(v.name); if (sv && sv._crop) cc = sv._crop.size; } catch (e) {}
            const X = [v._deadTot || 0, v._natDeadTot || 0, br, ar, cc, v._t1808Gap != null ? +(+v._t1808Gap).toFixed(2) : null];
            V.push([d, i, n, fa, +tfe.toFixed(1), +prod.toFixed(2), +eat.toFixed(2), riceMed ? +(pr / riceMed).toFixed(3) : null, v.surplusEMA ? +(+v.surplusEMA.food || 0).toFixed(2) : null, v._fdDeadTot || 0, v._emigTot || 0, P, E, X]); }
          for (const c of world.caravans || []) { if (c == null || c.id == null || seen.has(c.id)) continue; seen.add(c.id); const a = c.from, b = c.to; if (!a || !a.storage) continue;
            let f1 = 0, f2 = 0; try { f1 = c.giveRes ? feOf(a, c.giveRes) * (c.giveAmt || 0) : 0; f2 = c.giveRes2 ? feOf(a, c.giveRes2) * (c.giveAmt2 || 0) : 0; } catch (e) {}
            C.push([c.departDay != null ? c.departDay : d, c.id, idx.has(a) ? idx.get(a) : a.name, idx.has(b) ? idx.get(b) : (b && b.name), c.giveRes || null, +(+c.giveAmt || 0).toFixed(2), +f1.toFixed(2), c.giveRes2 || null, +(+c.giveAmt2 || 0).toFixed(2), +f2.toFixed(2), c.returnRes || null, +EC.totalFoodEquivalent(a).toFixed(1), (a.npcs || []).length, d]); }
          const TL = world.tradeLog || []; if (TL.length < tlN) tlN = 0; for (let k = tlN; k < TL.length; k++) T.push(TL[k]); tlN = TL.length;
        } } catch (e) { if (!globalThis.__e25) { globalThis.__e20 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ names, V, C, T })); } catch (e) {} });
}
