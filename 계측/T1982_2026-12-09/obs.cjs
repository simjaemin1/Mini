// T1982 관찰기 — 마을마다 날마다: 사람 · 굶어 죽음 누계 · 출생 · 떠남 · 자연사 · 전사 · 곳간 먹을 것(FOOD_CLASSES) · 들여온 먹을 것 누계 · 떠난 캐러밴 누계 · K 분해
//   + 걸어 떠남(어디서 → 어디로) · 날 100 · 150 · 190 · 200 · 300 · 400 교역로 길이. 값 무변(읽기 · WeakMap · 감싼 호스트 문은 그대로 부름)
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1982_OBS_OUT || '/tmp/t1982/obs';
global.__t82B = new WeakMap();
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) {
    const a = "const npc = createNPC({ job: newJob, inheritSkill: apprenticeInherit(v, newJob) });";
    if (content.indexOf(a) < 0) throw new Error('obs a');
    content = content.replace(a, "global.__t82B.set(v, (global.__t82B.get(v) | 0) + 1); " + a);
  }
  if (/server\/villages\.js$/.test(filename)) {
    content += `
;{ const fs = require('fs'); const V1 = require('../sim/economy-sim'); const DFC = V1.DAILY_FOOD_CONSUMPTION || 1;
  const __seen = new WeakSet(); let __ld = -1; const __imp = {}, __trip = {}; const __days = [], __walk = [], __routes = {}; let __names = null, __wrapped = false;
  const fsum = (v) => { try { return V1.storageFoodEquivalent(v.econ || v); } catch (e) { return -1; } }; const fper = (v, r) => { try { return V1.storageFoodPer(v.econ || v, String(r)); } catch (e) { return 0; } }; const __vOf = (n) => ((state.world && state.world.villages) || []).find((x) => x.name === n);
  const __scan = () => { const L = state.world && state.world.tradeLog; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const r = L[i]; if (__seen.has(r)) break; __seen.add(r); if (!r || !r.to) continue; const f = r.from, fv = __vOf(f); __trip[f] = (__trip[f] | 0) + 1; let a = 0; if (fv) { for (const x of (r.retBasket || [])) a += (+x.amt || 0) * fper(fv, x.res); if (!r.retBasket && r.bought) a += (+r.bought.amt || 0) * fper(fv, r.bought.res); } __imp[f] = (__imp[f] || 0) + a; } };
  const plen = (p) => { if (!p || !p.length) return 0; let s = 0; if (typeof p[0] === 'number') { for (let i = 2; i + 1 < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); } else { for (let i = 1; i < p.length; i++) { const A = p[i - 1], B = p[i]; const ax = A.x != null ? A.x : A[0], ay = A.y != null ? A.y : A[1], bx = B.x != null ? B.x : B[0], by = B.y != null ? B.y : B[1]; s += Math.hypot(bx - ax, by - ay); } } return Math.round(s); };
  const __snap = (d) => { const V = (state.world && state.world.villages) || []; if (!__names) __names = V.map((v) => v.name);
    if (state.world && typeof state.world.t1075Emigrate === 'function' && !state.world.t1075Emigrate.__t82) { const W = state.world, g = W.t1075Emigrate; const f = function (v, p, day, dest) { const r = g.apply(this, arguments); if (r) __walk.push([day | 0, v && v.name, dest ? dest.name : null]); return r; }; f.__t82 = 1; W.t1075Emigrate = f; __wrapped = true; }
    const row = [d]; for (const v of V) { const k = v._kDbg || {}; row.push([(v.npcs || []).length, v._fdDeadTot | 0, global.__t82B.get(v) | 0, v._emigTot | 0, v._natDeadTot | 0, v._warDeadTot | 0, +fsum(v).toFixed(1), +(__imp[v.name] || 0).toFixed(1), __trip[v.name] | 0, k.slot, k.prod, k.fuel]); }
    __days.push(row);
    if ([100, 150, 190, 200, 300, 400].includes(d) && state.routeCache) { const m = {}; for (const [key, p] of state.routeCache) m[key] = plen(p); __routes[d] = m; } };
  const __w = () => { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify({ names: __names, dfc: DFC, cols: ['n', 'fdTot', 'born', 'emigTot', 'natTot', 'warTot', 'food', 'impTot', 'tripTot', 'kSlot', 'kProd', 'kFuel'], days: __days, walk: __walk, routes: __routes })); } catch (e) {} };
  const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { __scan(); const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; __snap(d); if (d % 50 === 0) __w(); } } catch (e) {} return r; };
  process.on('exit', () => { try { __scan(); __snap(state.world ? state.world.day | 0 : -1); } catch (e) {} __w(); }); }
`;
  }
  return _c.call(this, content, filename);
};
