// T2177 — 마을 나무 장부 관찰기(읽기만 · 값 무변) + 덧 "겨울을 미리 읽는" 팔(T2177_AHEAD=1 일 때만 · 제품 글자 0).
//   NODE_OPTIONS 맨 앞 --require. 메모리 안 글자 덧붙임:
//   ① economy-sim.js  `_cons` 머리 — 나무 쓰임 모두(합) · 땔감 줄 뒤 — 바란 통나무 · 땐 통나무 · 집 줄 · 수리 줄
//   ② economy-sim-v2.js tickDecay 줄 — 나무 썩음
//   ③ 존 아이에서 econ 날이 바뀔 때마다 마을마다 한 줄(그날 몫 합 · 그날 끝 곳간) → `T2177_OUT`.<pid>.json
//   T2177_AHEAD=1 — 나무 생존 몫 항(`_t1725Subs` · 값 · 썩음 문턱이 같이 읽음)을 "다가오는 90날 땔감 바람"
//     = 그날 1인 땔감 바탕(_homeN × _firewoodPC()) × Σ_{t=1..90} (1 + 0.6 × 추위(날+t)) (0.6 = `FUEL_COLD_W` economy-sim.js:5106) 로(종전 subs × 30 과 큰 쪽).
//     추위(날+t) = v2 `coldStressAt(day+t, 고도)` — 그날 마을 추위와 같은 기온 식(평년값 손잡이 그대로 따름).
'use strict';
const OUT = process.env.T2177_OUT, AHEAD = process.env.T2177_AHEAD === '1';
if (!OUT && !AHEAD) return;
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs'), path = require('path');
const WM = new WeakMap();
const acc = (v) => { let a = WM.get(v); if (!a) { a = { want: 0, burn: 0, house: 0, rep: 0, cons: 0, dec: 0 }; WM.set(v, a); } return a; };
global.__t2177K = (v, amt) => { acc(v).cons += amt; };
global.__t2177F = (v, want, burn) => { const a = acc(v); a.want += want; a.burn += burn; };
global.__t2177H = (v, x) => { acc(v).house += x; };
global.__t2177R = (v, x) => { acc(v).rep += x; };
global.__t2177D = (v, x) => { acc(v).dec += x; };
const P1 = [
  ['function _cons(v, r, amt) { if (!(amt > 0)) return;', "function _cons(v, r, amt) { if (!(amt > 0)) return; if (r === 'wood' && global.__t2177K) global.__t2177K(v, amt);"],
  ['v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;', 'v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1; if (global.__t2177F) global.__t2177F(v, Math.max(0, fuelNeed - strawFuel - _lowFuel), fuelFromWood);' + (AHEAD ? ' v._t2177B = _homeN * _firewoodPC();' : '')],
  ['        v.storage.wood -= built * _HW;', '        v.storage.wood -= built * _HW; if (global.__t2177H) global.__t2177H(v, built * _HW);'],
  ['if (_rep > 0) { v.storage.wood = Math.max(0, (v.storage.wood || 0) - _rep * _HW);', 'if (_rep > 0) { if (global.__t2177R) global.__t2177R(v, Math.min(v.storage.wood || 0, _rep * _HW)); v.storage.wood = Math.max(0, (v.storage.wood || 0) - _rep * _HW);'],
];
const P2 = [
  ['    v.storage[r] = s * (1 - rate);', "    if (r === 'wood' && global.__t2177D) global.__t2177D(v, s * rate); v.storage[r] = s * (1 - rate);"],
];
if (AHEAD) {
  P2.push(['v._coldStress = coldStressOfNight(v._tempNight);', 'v._coldStress = coldStressOfNight(v._tempNight); { let _s = 0; for (let _t = 1; _t <= 90; _t++) _s += 1 + 0.6 * coldStressAt(world.day + _t, _elev); v._t2177Ah = _s; }']);
  P2.push(['function _t1725Subs(v, r, subs) {', "function _t1725Subs(v, r, subs) { if (r === 'wood' && v._t2177Ah > 0 && v._t2177B > 0) return Math.max(subs * _t1419Sub(v, r, 'ref'), v._t2177B * v._t2177Ah);"]);
}
const hits = {};
Module.prototype._compile = function (content, filename) {
  const P = /sim[\/\\]economy-sim\.js$/.test(filename) ? P1 : /sim[\/\\]economy-sim-v2\.js$/.test(filename) ? P2 : null;
  if (P) for (const [a, b] of P) { const n = content.split(a).length - 1; hits[path.basename(filename) + ':' + a.slice(0, 24)] = n; if (n === 1) content = content.replace(a, b); }
  return _c.call(this, content, filename);
};
if (!OUT || !require('worker_threads').isMainThread) return;
const ROOT = path.join(__dirname, '..', '..');
let V = null, last = -1; const D = {};
const r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
const COLS = ['N', 'wood', 'lj', 'farmer', 'prod', 'want', 'burn', 'house', 'rep', 'cons', 'dec', 'impCum', 'fuelCov', 'cold', 'tDay', 'ahead', 'treasWood'];
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; const s = v.storage || {}, c = v.counts || {}, a = acc(v);
      row[vil.name] = [v.npcs ? v.npcs.length : 0, r3(s.wood), c.lumberjack || 0, c.farmer || 0, r3(v.dailyProductionBuf && v.dailyProductionBuf.wood),
        r3(a.want), r3(a.burn), r3(a.house), r3(a.rep), r3(a.cons), r3(a.dec), r3(v.tradeStats && v.tradeStats.woodImported), r3(v._fuelCov == null ? 1 : v._fuelCov), r3(v._coldStress), r3(v._tempDay), r3(v._t2177Ah), r3(v.treasury && v.treasury.wood)];
      WM.set(v, { want: 0, burn: 0, house: 0, rep: 0, cons: 0, dec: 0 }); }
    D[ed] = row;
    if (ed % 25 === 0) dump();
  } catch (e) { D._err = String(e && e.stack || e).slice(0, 400); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: COLS, hits, days: D })); } catch (e) {} }
setInterval(step, 250).unref();
process.on('exit', dump);
