// @harness-only
// (@regress 없음 — 러너 밖 · T1840 선포가 읽은 승산 관찰기 · 디스크 파일 무변 · 메모리 안 글자 덧붙임만)
// sim/war-core.js 를 컴파일할 때 두 자리에 부르는 줄만 넣는다(값 · rng 차례 무변):
//   ① `_warNpcMobPlan` 을 감싸 매 부름(V · U · casus · 답)을 넘긴다 — 관찰기가 같은 식으로 양쪽 수(dWar · dHun · dEng · dEff · attEff)를 다시 센다.
//   ② 개전 평가 끝 줄: 최선 상대 · EU · 그날 rng 값(원래 부르는 그 조건에서만 부름) · 철 배수 · 선포했으면 그 전쟁.
// NODE_OPTIONS 맨 앞에 둔다(war-core 가 먼저 실리면 안 걸림). → <T577_OUT>.t1840.json(존만 씀)
'use strict';
const Module = require('module'), path = require('path'), fs = require('fs');
const WF = path.join(process.cwd(), 'sim', 'war-core.js');
const comp = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === WF && !src.includes('__t1840')) {
    const a = 'function _warNpcMobPlan(V, U, casus, dist, day) {';
    const b = "if (best && bestU > WAR_UTIL_TH && rng() < 0.05 * seasonMul) warMobilize(V, best.U, best.casus, best.d, day);";
    if (src.split(a).length === 2 && src.split(b).length === 2) {
      src = src.replace(a, 'function _warNpcMobPlan(V, U, casus, dist, day) { const _r = _warNpcMobPlan0(V, U, casus, dist, day); try { globalThis.__t1840 && globalThis.__t1840.plan(V, U, casus, dist, day, _r, { WAR_AUX_MULT, WAR_CASUS_MOB, WAR_MOB_ODDS_MIN }); } catch (_) {} return _r; }\n  function _warNpcMobPlan0(V, U, casus, dist, day) {');
      src = src.replace(b, "{ const _rv = (best && bestU > WAR_UTIL_TH) ? rng() : null; const _go = _rv != null && _rv < 0.05 * seasonMul; let _ok = false; if (_go) _ok = warMobilize(V, best.U, best.casus, best.d, day); try { globalThis.__t1840 && globalThis.__t1840.cons(V, best, bestU, _rv, seasonMul, day, _go, _ok, _ok ? WARS[WARS.length - 1] : null, mo); } catch (_) {} }");
      globalThis.__t1840hooked = (globalThis.__t1840hooked || 0) + 1;
    } else globalThis.__t1840miss = 1;
  }
  return comp.call(this, src, file);
};
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const OUT = process.env.T577_OUT + '.t1840.json';
  const out = { hooked: 0, plans: 0, cons: [], decl: [], dayCons: {}, notes: [] }, last = new Map();
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const save = () => { out.hooked = globalThis.__t1840hooked || 0; out.miss = globalThis.__t1840miss || 0; try { fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) {} };
  function sides(V, U, casus, K) {   // war-core `_warNpcMobPlan` 머리와 같은 식(읽기만)
    const e = V.econ, eu = U.econ, c = e.counts || {}, duc = eu.counts || {};
    const NV = e.npcs.length, NU = eu.npcs.length, warriors = Math.round(c.warrior || 0), hunters = Math.round(c.hunter || 0), dWar = Math.round(duc.warrior || 0), dHun = Math.round(duc.hunter || 0);
    const dEng = casus === 'existential' ? Math.max(1, NU - 1) : Math.min(Math.max(1, NU - 1), dWar + dHun + Math.round((NU - dWar) * 0.25));
    const dAux = Math.max(0, dEng - dWar), dWep = Math.min(1, (eu.storage.weapon || 0) / Math.max(1, dEng)), dArm = Math.min(1, (eu.storage.armor || 0) / Math.max(1, dEng));
    const dEff = Math.max(1, (dWar + dAux * K.WAR_AUX_MULT)) * (0.6 + 0.5 * dWep + 0.3 * dArm) * (1 + (eu._palisade || 0)) * 1.25;
    return { NV, NU, warriors, hunters, dWar, dHun, dEng, dAux, dWep: r3(dWep), dArm: r3(dArm), pal: r3(eu._palisade || 0), dEff: r3(dEff), wepA: r3(e.storage.weapon || 0), armA: r3(e.storage.armor || 0) };
  }
  globalThis.__t1840 = {
    plan(V, U, casus, dist, day, r, K) { out.plans++; last.set(V.name + '>' + U.name, { casus, dist: r3(dist), r: r ? { viable: r.viable, force: r.forceCount, pWin: r3(r.pWin), capReason: r.capReason, mode: r.mode } : null, s: sides(V, U, casus, K) }); },
    cons(V, best, bestU, rv, seasonMul, day, go, ok, war, mo) {
      const k = String(day); out.dayCons[k] = (out.dayCons[k] || 0) + (best ? 1 : 0);
      if (!best || !(rv != null)) return;
      const p = last.get(V.name + '>' + best.U.name) || null;
      const row = { day, mo, atk: V.name, def: best.U.name, casus: best.casus, EU: r3(bestU), rv: r3(rv), seasonMul, go, ok, plan: p, fdV: null, wid: war ? war.id : null, force: war ? war.force : null, comp: war ? war.composition : null };
      try { const e = V.econ; row.fdV = r3((require(path.join(process.cwd(), 'sim', 'war-core')).warFE || (() => null))(e) / e.npcs.length); } catch (_) {}
      out.cons.push(row); if (ok) out.decl.push(row); if (out.cons.length % 20 === 0) save();
    },
  };
  try { const Ev = require(path.join(process.cwd(), 'server', 'events')), mk = Ev.createLedger; Ev.createLedger = function () { const L = mk.apply(this, arguments), sd = L.scanDay; L.scanDay = function () { save(); return sd.apply(this, arguments); }; return L; }; } catch (e) { out.notes.push('ev ' + e); }
  process.on('exit', save);
}
