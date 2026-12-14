// T1990 관찰기 — 출생 식 칸(sim/economy-sim.js 인구 덩이) 날마다 · 마을마다 + 원한 장부(사람 열쇠 · 땅 · 소식) · 값 무변(읽기 · 표지 칸만 씀)
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1990_OBS_OUT || '/tmp/t1990/obs';
global.__t90B = new WeakMap(); global.__t90S = new WeakMap(); global.__t90F = null; global.__t90H = new WeakMap();
const FL = ['T1297_BIRTH_FOOD','T1306_BIRTH_GRADE','T1374_BIRTH_HARV','T1421_BIRTH_YEAR','T1346_BIRTH_FLOW','T1641_LEAVE_MBMC','T1198_BIRTH_BODY','T1555_BIRTH_SCALE','T1405_BIRTH','T1769_BIRTH_IN_K','T1760_MOD_IN_K','T1838_HEALTH_NO_DEL','T1205_HAPPY','T1134_HAPPY_TARGET','T1075_HAPPY_EQ','T1074_FOOD_DEBT','T1457_NO_K_DEATH','T1206_NAT_DEATH','T1159_HOME_N','T1373_HOME_CAP','POP_MAX','POP_MAX_DELTA_PCT','POP_GROWTH_RATE','LOGISTIC_THETA'];
const INJ = [
  ['const _t1641Base = dP;', 'A', "; const __R = { d: day, N: _homeN, n0: N, logi: _logiTerm, base: dP }; global.__t90S.set(v, __R); if (!global.__t90F) { global.__t90F = { T1149birth: !!(T1149 && T1149.birth) }; " + FL.map((f) => `try { global.__t90F.${f} = ${f}; } catch (e) {}`).join(' ') + " }"],
  ['    if (built > 0) {\n      // ★석재 준-필수', 'B', "    global.__t90H.set(v, built);\n"],
  ['  // ★주거 성장 게이트', 'B', "  __R.hungerT = _hungerTerm; __R.happyT = _happyTerm; __R.healthT = _healthTerm; __R.prestT = _prestigeTerm; __R.mod = dP; __R.hb0 = global.__t90H.get(v); global.__t90H.delete(v); if (stats) { __R.h = stats.happiness; __R.hs = stats.happinessSlow; __R.hb = stats.happinessBurden; __R.heq = stats.happinessEq; __R.hg = stats.happinessGoods; __R.hl = stats.health; __R.pr = stats.prestige; }\n"],
  ['  if (_gated) dP = 0;', 'A', " __R.hcap = _hcap; __R.gated = _gated ? 1 : 0; __R.house = dP;"],
  ['  if (T1641_LEAVE_MBMC) dP = t1641Day(', 'B', "  __R.pre1641 = dP;\n"],
  ['  // ΔP 상한', 'B', "  __R.fin = dP; __R.g1149 = v._t1149Gate; __R.g1297 = v._t1297Gate; __R.g1374 = v._t1374Gate; __R.g1421 = v._t1421Gate; __R.g1346 = v._t1346Gate; __R.mdl = _homeN * POP_MAX_DELTA_PCT;\n"],
  ['if (_t98 && v._dPAccum > _t98.length) v._dPAccum = _t98.length;', 'A', " __R.acc0 = v._dPAccum; __R.t98 = _t98 ? _t98.length : -1;"],
  ['if (v.npcs.length >= POP_MAX) {', 'A', " __R.brk = 'popmax';"],
  ['if (_hcapB !== Infinity && _homeN + (v.npcs.length - N) >= _hcapB) {', 'A', " __R.brk = 'beds';"],
  ['try { newJob = picker(v, v._world); } finally { _t663Birth = false; }', 'A', " if (!newJob) __R.brk = 'job';"],
  ['if (_t98 && _t98k >= _t98.length) {', 'A', " __R.brk = 't98';"],
  ['const npc = createNPC({ job: newJob, inheritSkill: apprenticeInherit(v, newJob) });', 'B', "global.__t90B.set(v, (global.__t90B.get(v) | 0) + 1); "],
  ['  v._shieldAte = 0; v._deathsToday = 0;', 'B', "  __R.acc1 = v._dPAccum; __R.hcapB = (T1641_LEAVE_MBMC ? -2 : (_hcap === Infinity ? -1 : _hcap));\n"],
];
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) {
    for (const [a, w, t] of INJ) { const i = content.indexOf(a); if (i < 0 || content.indexOf(a, i + 1) >= 0) throw new Error('t1990 obs anchor ' + a); content = w === 'A' ? content.replace(a, a + t) : content.replace(a, t + a); }
  }
  if (/server\/villages\.js$/.test(filename)) {
    content += `
;{ const fs = require('fs'); const V1 = require('../sim/economy-sim');
  let __ld = -1; const __days = []; let __names = null; const __seen = new WeakSet(); const __rb = {}; const __sold = {};
  const __scan = () => { const L = state.world && state.world.tradeLog; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const r = L[i]; if (__seen.has(r)) break; __seen.add(r); if (!r || !r.from) continue; const M = __rb[r.from] || (__rb[r.from] = {}); const add = (res, a) => { if (!res) return; M[res] = (M[res] || 0) + (+a || 0); }; if (r.retBasket) for (const x of r.retBasket) add(x.res, x.amt); else if (r.bought) add(r.bought.res, r.bought.amt); if (r.sent && r.to && !r.raided) { const S2 = __sold[r.to] || (__sold[r.to] = {}); S2[r.sent.res] = (S2[r.sent.res] || 0) + (+r.sent.amt || 0); } } };
  const fsum = (v) => { try { return V1.storageFoodEquivalent(v.econ || v); } catch (e) { return -1; } };
  const r3 = (x) => (typeof x === 'number' && isFinite(x)) ? Math.round(x * 1000) / 1000 : (x === Infinity ? 'inf' : (x == null ? null : x));
  const RK = ['N','n0','logi','base','hungerT','happyT','healthT','prestT','mod','h','hs','hb','heq','hg','hl','pr','hcap','gated','house','pre1641','fin','g1149','g1297','g1374','g1421','g1346','mdl','hb0','acc0','t98','acc1','hcapB','brk'];
  const __gr = (v) => { const G = v._grudge || {}; let pn = 0, ps = 0, vn = 0, vs = 0; for (const k in G) { if (k.charCodeAt(0) === 1) { pn++; ps += +G[k] || 0; } else { vn++; vs += +G[k] || 0; } } const L = v._grudgeLand ? Object.keys(v._grudgeLand).length : 0, Nn = v._grudgeNote ? Object.keys(v._grudgeNote).length : 0; return [pn, r3(ps), vn, r3(vs), L, Nn, r3(v._grudgeMax || 0)]; };
  const __snap = (d) => { const V = (state.world && state.world.villages) || []; if (!__names) __names = V.map((v) => v.name);
    const row = [d]; for (const v of V) { const k = v._kDbg || {}; const R = global.__t90S.get(v) || {}; row.push([(v.npcs || []).length, global.__t90B.get(v) | 0, v._fdDeadTot | 0, v._emigTot | 0, v._deadTot | 0, +fsum(v).toFixed(1), k.slot, k.prod, k.fuel, v.housing != null ? +(+v.housing).toFixed(1) : null, v._mapBeds != null ? v._mapBeds : null, +((v.storage && v.storage.wood) || 0).toFixed(1), +((v.storage && v.storage.stone) || 0).toFixed(1), R.d == null ? -1 : R.d, RK.map((x) => r3(R[x])), __gr(v), [+(((__rb[v.name] || {}).wood) || 0).toFixed(1), +(((__rb[v.name] || {}).stone) || 0).toFixed(1), +(((__sold[v.name] || {}).wood) || 0).toFixed(1), +(((__sold[v.name] || {}).stone) || 0).toFixed(1), +(((v.tradeStats || {}).woodImported) || 0).toFixed(1), ((v.counts || {}).lumberjack) || 0, +(((v.tradeStats || {}).woodExported) || 0).toFixed(1), +(((v.dailyProductionBuf || {}).wood) || 0).toFixed(1), Object.keys(v.tradeStats || {}).join('|').slice(0, 300)]]); }
    __days.push(row); };
  const __w = () => { try { const xk = {}; for (const v of ((state.world && state.world.villages) || [])) { const ks = Object.keys(v).filter((k) => /grudge|1520|1447|punish|raid/i.test(k)); if (ks.length) xk[v.name] = ks; } fs.writeFileSync(${JSON.stringify(OUT)} + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify({ names: __names, flags: global.__t90F, cols: ['n','born','fdTot','emigTot','deadTot','food','kSlot','kProd','kFuel','housing','mapBeds','wood','stone','rd','R','gr','wx'], rk: RK, gk: ['pN','pSum','vN','vSum','land','note','gMax'], days: __days, xkeys: xk, rb: __rb, sold: __sold, tl0: (state.world && state.world.tradeLog && state.world.tradeLog.length) ? state.world.tradeLog[state.world.tradeLog.length - 1] : null })); } catch (e) { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.err', String(e && e.stack)); } catch (e2) {} } };
  const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { __scan(); const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; __snap(d); if (d % 50 === 0) __w(); } } catch (e) {} return r; };
  process.on('exit', () => { try { __scan(); __snap(state.world ? state.world.day | 0 : -1); } catch (e) {} __w(); }); }
`;
  }
  return _c.call(this, content, filename);
};
