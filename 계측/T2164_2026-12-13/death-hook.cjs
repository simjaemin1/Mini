// T2164 — 죽음 갈래 · 땔감 · 옷 · 건강 마을 날 관찰기(읽기만 · 값 무변). NODE_OPTIONS 맨 앞 --require.
//   ① economy-sim.js 땔감 줄(`v._fuelCov = …`) 뒤에 전역 함수 부름 한 줄을 글자로 덧붙임 → 그날 땔감 바람 · 짚 · 하급 · 통나무 · 든 나무를 WeakMap 에(마을 칸 0 · 저장 밖).
//   ② 존 아이에서 econ 날이 바뀔 때마다 마을마다 한 줄 → `T2164_OBS`.<pid>.json
'use strict';
const OUT = process.env.T2164_OBS; if (!OUT) return;
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs'), path = require('path');
const WM = new WeakMap(); let hit = 0;
global.__t2164F = (v, need, straw, low, wood) => { hit++; WM.set(v, [need, straw, low, wood, (v.dailyProductionBuf && v.dailyProductionBuf.wood) || 0]); };
const ANC = 'v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;';
let patched = 0;
Module.prototype._compile = function (content, filename) {
  if (/sim[\/\\]economy-sim\.js$/.test(filename) && content.includes(ANC)) { content = content.replace(ANC, ANC + ' if (global.__t2164F) global.__t2164F(v, fuelNeed, strawFuel, _lowFuel, fuelFromWood);'); patched++; }
  return _c.call(this, content, filename);
};
if (!require('worker_threads').isMainThread) return;
const ROOT = path.join(__dirname, '..', '..');
let V = null, ES = null, last = -1; const D = {};
const r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; const s = v.storage || {}, c = v.counts || {}, F = WM.get(v) || [0, 0, 0, 0, 0];
      row[vil.name] = [v.npcs ? v.npcs.length : 0, v._fdDeadTot || 0, v._natDeadTot || 0, v._deadTot || 0, +v._warDeadTot || 0, v._emigTot || 0,
        r3(v.lastStats && v.lastStats.health), r3(v._coldStress), r3(v._fuelCov == null ? 1 : v._fuelCov), r3(v._clothCov), r3(v._clothQ), r3(s.clothes), r3(s.wood), c.lumberjack || 0,
        r3(F[0]), r3(F[1]), r3(F[2]), r3(F[3]), r3(F[4]), r3(v._tempDay), c.tailor || 0]; }
    D[ed] = row;
    if (ed % 25 === 0) dump();
  } catch (e) { D.err = String(e && e.stack); }
}
const COLS = ['N', 'fd', 'nat', 'dead', 'war', 'emig', 'health', 'coldS', 'fuelCov', 'clothCov', 'clothQ', 'clothes', 'wood', 'lumberjack', 'fNeed', 'fStraw', 'fLow', 'fWood', 'woodIn', 'tDay', 'tailor'];
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: COLS, patched, hit, days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
