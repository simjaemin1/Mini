// T2025 관찰기 — 곳간 나무가 바뀌는 줄마다 장부(Proxy · 값 무변) + 피커가 나무꾼을 어디서 안 답했나 + 마을-날 표
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const OUT = process.env.T2025_OUT || '/tmp/t2056/obs';
const ME = '/tmp/t2025/';
const LED = {};          // LED[vname][site] = [in, out]  (날 36 ~ 400)
const DAYR = {};          // 그날 마을별 site → 합
const VD = [];            // 숲 > 0.3 · 곳간 나무 < 1 인 마을-날: [day, v, lj, cap, landWood, wood, pick, sites]
const PK = {};            // 그날 마지막 피커 기록
const WOOD_BY_DAY = {};   // 날 100 · 250 · 400 곳간 나무
const LJ = {};            // LJ[vname] = [나무꾼 명-날, 자리 합]
let curDay = -1; const EX = { births: 0, starveVD: 0, fuelShortVD: 0, starveV: {}, fuelV: {} }; const FD0 = {}; const TL = []; const TLS = new WeakSet();
const site = () => { const L = new Error().stack.split('\n'); for (let i = 2; i < L.length; i++) { const s = L[i]; if (s.includes(ME) || s.includes('node:internal')) continue; const m = s.match(/([^/\s(]+\.js):(\d+):\d+/); if (m) return m[1] + ':' + m[2]; } return '?'; };
const PX = new WeakSet();
const wrap = (v) => { const S = v.storage; if (!S || PX.has(S)) return; const H = { set(t, p, val) { if (p === 'wood') { const old = +t.wood || 0, nw = +val || 0, d = nw - old; if (d !== 0) { const w = v._world; const day = w ? w.day | 0 : -1; if (day >= 36) { const st = site(); const R = DAYR[v.name] || (DAYR[v.name] = {}); R[st] = (R[st] || 0) + d; const X = LED[v.name] || (LED[v.name] = {}); const e = X[st] || (X[st] = [0, 0]); if (d > 0) e[0] += d; else e[1] -= d; } } } return Reflect.set(t, p, val); },
    deleteProperty(t, p) { if (p === 'wood' && (+t.wood || 0) !== 0) { const st = site() + '(del)'; const w = v._world; if (w && w.day >= 36) { const X = LED[v.name] || (LED[v.name] = {}); const e = X[st] || (X[st] = [0, 0]); e[1] += +t.wood; } } return Reflect.deleteProperty(t, p); } };
  const P = new Proxy(S, H); PX.add(P); v.storage = P; };
global.__t32Birth = () => { if (new Error().stack.includes('economy-sim.js:7605:')) { if (curDay >= 36) EX.births++; const B = EX.bDay || (EX.bDay = {}); const k = Math.floor(curDay / 10) * 10; B[k] = (B[k] || 0) + 1; } };
global.__t25Pick = (v, rec) => { rec.d = v._world ? v._world.day : null; PK[v.name] = rec; if (curDay <= 100) { const P = EX.pick100 || (EX.pick100 = {}); const k = Math.floor(Math.max(0, curDay) / 10) * 10; const r = P[k] || (P[k] = {}); const key = rec.ret + ':' + rec.ln; r[key] = (r[key] || 0) + 1; } };
global.__t25Day = (V, d, W) => { try { const L = W && W.tradeLog; if (L) for (let i = L.length - 1; i >= 0; i--) { const r = L[i]; if (!r || TLS.has(r)) break; TLS.add(r); if (r.from && /^광산/.test(r.from)) { const b = r.retBasket ? r.retBasket.map((x) => [x.res, +(+x.amt).toFixed(1)]) : (r.bought ? [[r.bought.res, +(+r.bought.amt).toFixed(1)]] : null); TL.push([r.day, r.from, r.to, b, r.raided ? 1 : 0]); } } } catch (e) {}
  for (const v of V) {
    if (curDay >= 36) { const G1 = global.__t25V1; const cnt = (v.counts || {}).lumberjack || 0; let cap = null; try { cap = G1.jobCapacity(v).lumberjack; } catch (e) {}
      const L = LJ[v.name] || (LJ[v.name] = [0, 0]); L[0] += cnt; L[1] += cap || 0;
      const lw = (v.land && v.land.wood) || 0, wd = +(v.storage && v.storage.wood) || 0;
      if (lw > 0.3 && wd < 1) VD.push([curDay, v.name, cnt, cap, +lw.toFixed(2), +wd.toFixed(2), PK[v.name] || null, DAYR[v.name] || {}, v._dbgSwitch && v._dbgSwitch.day === curDay ? [v._dbgSwitch.need, v._dbgSwitch.did] : null]); }
    if (curDay >= 36) { const fd = v._fdDeadTot || 0; if (FD0[v.name] != null && fd > FD0[v.name]) { EX.starveVD++; EX.starveV[v.name] = (EX.starveV[v.name] || 0) + (fd - FD0[v.name]); } if (typeof v._fuelCov === 'number' && v._fuelCov < 1) { EX.fuelShortVD++; EX.fuelV[v.name] = (EX.fuelV[v.name] || 0) + 1; } }
    if (curDay >= 36) { let fe = null; try { fe = global.__t25V1.totalFoodEquivalent(v); } catch (e) {} if (curDay % 10 === 0) { const M = EX.feMin || (EX.feMin = {}); M[curDay] = Math.min(M[curDay] == null ? Infinity : M[curDay], fe == null ? -1 : +fe.toFixed(1)); } if (fe != null && fe < 1 && (v.npcs || []).length > 0) { EX.zeroVD = (EX.zeroVD || 0) + 1; (EX.zeroV || (EX.zeroV = {}))[v.name] = ((EX.zeroV || {})[v.name] || 0) + 1; (EX.zeroDay || (EX.zeroDay = {}))[curDay] = ((EX.zeroDay || {})[curDay] || 0) + 1; } const fdd = (v._fdDeadTot || 0) - (FD0[v.name] != null ? FD0[v.name] : (v._fdDeadTot || 0)); if (fdd > 0) (EX.starveDay || (EX.starveDay = {}))[curDay] = ((EX.starveDay || {})[curDay] || 0) + fdd; if (curDay % 10 === 0 || curDay === 365) { (EX.popDay || (EX.popDay = {}))[curDay] = ((EX.popDay || {})[curDay] || 0) + (v.npcs || []).length; } }
    if (curDay >= 0 && curDay <= 100) { const J = EX.jobPD || (EX.jobPD = {}); const k = Math.floor(curDay / 10) * 10; const row = J[k] || (J[k] = {}); for (const [jb, c] of Object.entries(v.counts || {})) row[jb] = (row[jb] || 0) + (c || 0); const G = EX.gate100 || (EX.gate100 = {}); const g = G[k] || (G[k] = { vd: 0, gated: 0, dpPos: 0, dpNonPos: 0, K: 0, N: 0, picks: {} }); const dd = v._dpDebug || {}; g.vd++; if (dd.gated) g.gated++; else if (dd.dP > 0) g.dpPos++; else g.dpNonPos++; g.K += +dd.K || 0; g.N += (v.npcs || []).length;
      if (curDay % 10 === 0) { const H = EX.h100 || (EX.h100 = {}); const r = H[curDay] || (H[curDay] = { N: 0, housing: 0, full: 0, fd: [] }); const N = (v.npcs || []).length, h = +v.housing || 0; r.N += N; r.housing += h; if (N >= Math.floor(h)) r.full++; let fe = null; try { fe = global.__t25V1.totalFoodEquivalent(v); } catch (e) {} if (fe != null && N > 0) r.fd.push(+(fe / N).toFixed(1)); } }
    FD0[v.name] = v._fdDeadTot || 0;
    wrap(v); }
  if ([100, 250, 400].includes(curDay)) WOOD_BY_DAY[curDay] = V.map((v) => [v.name, +((+v.storage.wood || 0).toFixed(1)), v.npcs.length]);
  for (const k in DAYR) delete DAYR[k];
  curDay = d; };
global.__t25W = () => { try { fs.writeFileSync(OUT + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify({ LED, VD, WOOD_BY_DAY, LJ, TL, EX })); } catch (e) { try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } };
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) { const L = content.split('\n'); const a = L.findIndex((x) => x.startsWith('function pickDeficitJob_rational(')); let b = a + 1; while (b < L.length && !L[b].startsWith('}')) b++; let k = 0;
    for (let i = a + 1; i < b; i++) { const n = i + 1; L[i] = L[i].replace(/return ([^;]+);/, (m, e) => { k++; return 'return (global.__t25L = ' + n + ', (' + e + '));'; }); }
    content = L.join('\n'); global.__t25Lk = k; }
  if (/sim\/economy-sim\.js$/.test(filename)) content += `
;createNPC = (function (o) { return function () { const r = o.apply(this, arguments); try { if (global.__t32Birth) global.__t32Birth(); } catch (e) {} return r; }; })(createNPC);
;global.__t25V1 = { jobCapacity, totalFoodEquivalent };
{ let __in = 0, __r = null;
  _ratCandsOf = (function (o) { return function (v, world) { const R = o.apply(this, arguments); if (__in > 0 && R && R.candidates) { let p = null; try { const T = world && typeof world.priceFn === 'function' ? world.priceFn(v) : null; p = T ? (T.wood || 1) : null; } catch (e) {} __r = { c: R.candidates.map((x) => [x[0], +(+x[1]).toFixed(3)]), pw: p == null ? null : +p.toFixed(2), wc: +R.w('wood').toFixed(3) }; } return R; }; })(_ratCandsOf);
  pickDeficitJob_rational = (function (o) { return function (v, world) { __in++; __r = null; let ret; global.__t25L = null; try { ret = o.apply(this, arguments); } finally { __in--; } try { if (global.__t25Pick) global.__t25Pick(v, { ret: ret == null ? null : String(ret), ln: global.__t25L, r: __r, lj: (v.counts || {}).lumberjack || 0 }); } catch (e) {} return ret; }; })(pickDeficitJob_rational);
}
`;
  if (/server\/villages\.js$/.test(filename)) content += `
;{ let __ld = -1; const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; global.__t25Day(state.world.villages, d, state.world); if (d % 50 === 0) global.__t25W(); } } catch (e) { try { require('fs').writeFileSync(${JSON.stringify(OUT)} + '.err', String(e && e.stack)); } catch (e2) {} } return r; };
  process.on('exit', () => { global.__t25W(); }); }
`;
  return _c.call(this, content, filename);
};
