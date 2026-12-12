// T2143 관찰기(값 무변) — sim/war-core.js 를 메모리 안 글자 덧으로 감싸 선포 때 읽은 것 ↔ 실제 싸움을 JSONL 로 적는다.
//   NODE_OPTIONS 맨 앞에 둘 것 · 결과 = $T2143_OUT/w-<pid>.jsonl(존 아이마다 한 파일)
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T2143_OUT; if (!OUT) return;
fs.mkdirSync(OUT, { recursive: true });
const F = path.join(OUT, 'w-' + process.pid + '.jsonl');
const put = (o) => { try { fs.appendFileSync(F, JSON.stringify(o) + '\n'); } catch (_) { } };
const r3 = (x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x);
const H = globalThis.__T2143 = {
  log(day, m) { put({ k: 'log', day, m: String(m) }); },
  plan(o) { H._last = o; },
  eu(V, U, casus, pWin, EU, raw, force, day) { (H._eu || (H._eu = {}))[V + '>' + U] = { casus, pWin: r3(pWin), EU: r3(EU), raw: r3(raw), force, day, plan: H._last && H._last.V === V && H._last.U === U ? H._last : null }; },
  decl(w, day, plan) {
    const e = (H._eu || {})[w.atk.name + '>' + w.def.name];
    put({ k: 'decl', day, id: w.id, atk: w.atk.name, def: w.def.name, casus: w.casus, force: w.force, warriors: w.warriors, wep: r3(w.wep), arm: r3(w.arm), comp: w.composition, weapQ: w.weapQ, marchDays: w.marchDays, packDays: r3(w._packDays),
      planPWin: r3(plan.pWin), mode: plan.mode, capReason: plan.capReason, planForce: plan.forceCount, read: H._last && H._last.V === w.atk.name && H._last.U === w.def.name ? H._last : null,
      eu: e && e.day === day ? { pWin: e.pWin, EU: e.EU, raw: e.raw } : null });
  },
  battle(w, day, res, atkCas, defCas, atkWin, live, spec) {
    const dc = spec && spec._defComp; const pick = (o) => { if (!o) return null; const r = {}; for (const k of Object.keys(o)) if (typeof o[k] !== 'object' && typeof o[k] !== 'function') r[k] = r3(o[k]); return r; };
    put({ k: 'battle', day, id: w.id, atk: w.atk.name, def: w.def.name, casus: w.casus, live, atkWin, atkCas, defCas, force: w.force, res: pick(res), defComp: pick(dc), defCompC: dc && dc.composition ? dc.composition : null, mrl: w._mrl != null ? r3(w._mrl) : null, op: w.op });
  },
  engage(w, day, why) { put({ k: 'engage', day, id: w.id, atk: w.atk.name, def: w.def.name, why: String(why || ''), op: w.op, phase: w.phase }); },
};
const REP = [
  ['function log(day, m) {', 'function log(day, m) { try { globalThis.__T2143 && globalThis.__T2143.log(day, m); } catch (_) { }'],
  ['    const rations = forceCount * marchDays * 2 * WAR_RATION;\n', '    try { globalThis.__T2143 && globalThis.__T2143.plan({ V: V.name, U: U.name, casus, day, NV, NU, warriors, hunters, dWar, dHun, dEng, dAux, dWep, dArm, dEff, targetEff, attF: attEff(forceCount), forceCount, pWin, mode, capReason, cap, maxByHome, maxByFood, maxBySupplyDist, dPal: eu._palisade || 0, myWep: myWepAll, myArm: myArmAll }); } catch (_) { }\n    const rations = forceCount * marchDays * 2 * WAR_RATION;\n'],
  ['        const EU = pWin * raw - (1 - pWin) * force * WAR_CAS_W;\n', '        const EU = pWin * raw - (1 - pWin) * force * WAR_CAS_W;\n        try { globalThis.__T2143 && globalThis.__T2143.eu(V.name, U.name, casus, pWin, EU, raw, force, day); } catch (_) { }\n'],
  ['    WARS.push(_war);\n', '    WARS.push(_war);\n    try { globalThis.__T2143 && globalThis.__T2143.decl(_war, day, plan); } catch (_) { }\n'],
  ["    log(day, '전투 ' + w.atk.name", "    try { globalThis.__T2143 && globalThis.__T2143.battle(w, day, _res, atkCas, defCas, atkWin, !!(precomputedRes && precomputedRes.res), _spec); } catch (_) { }\n    log(day, '전투 ' + w.atk.name"],
  ['  function _opResolveEngage(w, day, why) {\n', '  function _opResolveEngage(w, day, why) {\n    try { globalThis.__T2143 && globalThis.__T2143.engage(w, day, why); } catch (_) { }\n'],
];
const orig = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename && filename.replace(/\\/g, '/').endsWith('sim/war-core.js')) {
    let n = 0; for (const [a, b] of REP) { const i = content.indexOf(a); if (i >= 0 && content.indexOf(a, i + 1) < 0) { content = content.slice(0, i) + b + content.slice(i + a.length); n++; } }
    put({ k: 'hooked', file: filename, n, of: REP.length });
  }
  return orig.call(this, content, filename);
};
