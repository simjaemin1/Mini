// T2017 관찰기 — "먹을 것 끌기" 깃발(surplusEMA.food < 0)이 선 원정 · 앞날 곳간 · 깃발이 없었으면 고른 짐(값 무변 · 읽기만 · 대조 짐은 사본 위에서)
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const OUT = process.env.T2017_OUT || '/tmp/t2017/obs2';
const DEP = [], RET = [], SET = []; const DAY = {};   // DAY[type] = [마을-날, 깃발, 깃발 & 곳간 30날 위, 깃발 & 앞날 곳간 > 0]
const ctx = (v) => { const G = global.__t17V2, G1 = global.__t99V1; if (!G || !v || !v.npcs) return null; const N = v.npcs.length || 1;
  const fe = +G1.totalFoodEquivalent(v) || 0, per = (G.SUBS.food || 0) * N, ema = (v.surplusEMA && v.surplusEMA.food) || 0, H = G.H(v), st = G.stock(v);
  const hc = G1.t1373Hcap(v); const h = hc === Infinity ? +v.housing : hc; const trap = (N - h >= 3) && ((v.storage.wood || 0) < 1);
  return { N, days: per > 0 ? fe / per : null, ema, H, st, fwd: st + ema * H, trap }; };
const r2 = (x) => x == null ? null : Math.round(x * 100) / 100;
global.__t17D = (v, day, crisis, best, bestF, TOL) => { try { const k = ctx(v); if (!k) return; const sw = !!(crisis && bestF && bestF !== best && bestF.profit >= best.profit * TOL);
  DEP.push([day, v.name, crisis ? 1 : 0, r2(k.days), r2(k.fwd), r2(k.ema), k.H, k.trap ? 1 : 0, best && best.b && best.b.v.name, bestF && bestF.b && bestF.b.v.name, sw ? 1 : 0, best && best.cand && best.cand.res]); } catch (e) {} };
global.__t17R = (a, b, day, give, crisis, ret, alt, W) => { try { const k = ctx(a.v); RET.push([a.v._world ? a.v._world.day : null, a.v.name, b.v.name, crisis ? 1 : 0, give, ret, alt, r2((b.v.storage || {}).wood || 0), k ? (k.trap ? 1 : 0) : null, k ? r2(k.fwd) : null, W]); } catch (e) {} };
global.__t17S = (c, day, crisis, ret, alt, altDep) => { try { const k = ctx(c.from); SET.push([day, c.from.name, c.to.name, crisis ? 1 : 0, c.giveRes, c.returnRes, ret, alt, altDep, r2((c.to.storage || {}).wood || 0), k ? (k.trap ? 1 : 0) : null, k ? r2(k.days) : null, k ? r2(k.fwd) : null]); } catch (e) {} };
global.__t17Day = (V, day) => { if (day < 36) return; for (const v of V) { const k = ctx(v); if (!k) continue; const t = (v.name || '').replace(/[0-9]+$/, ''); const X = DAY[t] || (DAY[t] = [0, 0, 0, 0]); X[0]++; if (k.ema < 0) { X[1]++; if (k.days > 30) X[2]++; if (k.fwd > 0) X[3]++; } } };
global.__t17W = () => { try { fs.writeFileSync(OUT + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify({ DEP, RET, SET, DAY })); } catch (e) {} };
const ALT = new Map();
global.__t17Alt = ALT;
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) content += '\n;global.__t99V1 = { t1373Hcap, totalFoodEquivalent };\n';
  if (/sim\/economy-sim-v2\.js$/.test(filename)) {
    const L = 'if (_crisisA && bestF && bestF !== best && bestF.profit >= best.profit * FOOD_PULL_TOL) best = bestF;';
    if (content.split(L).length !== 2) throw new Error('T2017 obs: P2 줄을 못 찾음');
    content = content.replace(L, 'if (global.__t17D) global.__t17D(a.v, day, _crisisA, best, bestF, FOOD_PULL_TOL); ' + L);
    content += `
;global.__t17V2 = { SUBS: SUBSISTENCE_PER_NPC, H: (v) => _t1419Sub(v, 'food', 'ref'), stock: (v) => Math.max(0.1, (T859_FOOD_HUNGER || v1.T1243_FARM_ON) ? _t859Stock(v, 'food') : (v.storage.food || 0)) };
_departRetResV2 = (function (o) { return function (a, b, N, giveRes, crisis, _scan) { const r = o(a, b, N, giveRes, crisis, _scan); if (!_scan && global.__t17R) { let alt = r; if (crisis) { try { alt = o(a, b, N, giveRes, false); } catch (e) { alt = '?'; } } global.__t17Alt.set(a.v.name + '|' + b.v.name + '|' + giveRes, alt); let W = null; try { const qa = _departRetSideAV2(a, N, 'wood'), qb = _departRetSideBV2(b, 'wood'); const bS = v1.seedReserveAvail(b.v, 'wood'), bT = Math.max((SUBSISTENCE_PER_NPC.wood || 0) * b.v.npcs.length * _t1419Sub(b.v, 'wood', 'depart'), b.v.npcs.length * 0.3 * _orePart('wood')); const arr = _departRetArrV2(a, b, N); const i = TRADABLE.indexOf('wood'); const t = _top2V2(arr, false); W = [qa === null ? null : +qa.toFixed(2), qb === null ? null : +qb.toFixed(2), +bS.toFixed(1), +bT.toFixed(1), (b.v.storage.wood || 0) | 0, arr[i] == null ? null : +arr[i].toFixed(2), t[0], t[0] ? +arr[TRADABLE.indexOf(t[0])].toFixed(2) : null, b.v.npcs.length]; } catch (e) { W = ['err', String(e && e.message)]; } global.__t17R(a, b, null, giveRes, crisis, r, alt, W); } return r; }; })(_departRetResV2);
_settleRetResV2 = (function (o) { return function (world, c, day, pF, pT, _quiet, _fbGet) { const r = o(world, c, day, pF, pT, _quiet, _fbGet);
  if (!_quiet && global.__t17S) { const crisis = !!(c.from.surplusEMA && c.from.surplusEMA.food < 0); let alt = r, altDep = r;
    if (crisis) { try { const f2 = Object.assign(Object.create(c.from), { surplusEMA: Object.assign({}, c.from.surplusEMA, { food: 0 }) });
      alt = o(world, Object.assign({}, c, { from: f2 }), day, pF, pT, true, _fbGet);
      const ad = global.__t17Alt.get(c.from.name + '|' + c.to.name + '|' + c.giveRes);
      altDep = ad === undefined ? '?' : o(world, Object.assign({}, c, { from: f2, returnRes: ad }), day, pF, pT, true, _fbGet); } catch (e) { alt = '?'; altDep = '?'; } }
    global.__t17S(c, day, crisis, r, alt, altDep); }
  return r; }; })(_settleRetResV2);
`;
  }
  if (/server\/villages\.js$/.test(filename)) content += `
;{ let __ld = -1; const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; global.__t17Day(state.world.villages, d); if (d % 50 === 0) global.__t17W(); } } catch (e) {} return r; };
  process.on('exit', () => { global.__t17W(); }); }
`;
  return _c.call(this, content, filename);
};
