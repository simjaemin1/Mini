// T2299 — ret 줄 = [날 · id · 떠난 마을 · 간 마을 · 낸 짐 · 떠날 때 고른 받을 짐 · 정산 때 받을 짐 · 간 마을 나무 · 떠난 마을 식량 잉여 EMA · 나무 값(떠난 · 간) · 낸 짐 값(떠난 · 간) · 낸 양 · 받을 짐 값(떠난 · 간) · 떠난 마을 나무]
// T2299 — 캐러밴이 집 곳간에 짐을 넣는 순간(_homeDepositV2) · 정산 때 받아 올 짐을 고른 순간(_settleRetResV2) 기록(값 무변 · 글자 덧 · NODE_OPTIONS 맨 앞).
//   T2299_DEP=<파일 머리> → <머리>.<pid>.json. 마을 거름 없음(모든 마을) · 짐 줄마다 출발 날 · 가는 곳 · 낸 짐 · 계획 받을 짐.
'use strict';
if (!require('worker_threads').isMainThread) return;
const OUT = process.env.T2299_DEP; if (!OUT) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const TARGET = path.join(__dirname, '..', '..', 'sim', 'economy-sim-v2.js');
const R = { ok: [], bad: [], dep: [], ret: [] };
let dayFn = null;
const r2 = (x) => Math.round((+x || 0) * 100) / 100;
function curDay() { try { if (!dayFn) { const k = path.join(__dirname, '..', '..', 'server', 'villages.js'); if (require.cache[k]) dayFn = require.cache[k].exports.econDay; } return dayFn ? dayFn() : null; } catch (e) { return null; } }
global.__T2299 = {
  dep(c, res, received, slot, unsold) { try { R.dep.push([curDay(), c.id, c.from && c.from.name, c.to && c.to.name, res, r2(received), slot || '', unsold ? 1 : 0, c._abandoned ? 1 : 0, c.basket ? 1 : 0, c.departDay, c.giveRes, r2(c.giveAmt), c.returnRes || null, c._returningRes || null, r2(c._returningAmt)]); } catch (e) {} },
  ret(c, day, pre, out, pF, pT) { try { pF = pF || {}; pT = pT || {}; R.ret.push([day, c.id, c.from && c.from.name, c.to && c.to.name, c.giveRes, pre || null, out || null, r2(c.to && c.to.storage && c.to.storage.wood), r2(c.from && c.from.surplusEMA && c.from.surplusEMA.food), r2(pF.wood), r2(pT.wood), r2(pF[c.giveRes]), r2(pT[c.giveRes]), r2(c.giveAmt), out ? r2(pF[out]) : null, out ? r2(pT[out]) : null, r2(c.from && c.from.storage && c.from.storage.wood)]); } catch (e) {} },
};
const orig = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename === TARGET) {
    let s = content, n = 0;
    const a = 'function _homeDepositV2(c, res, received, slot, unsold) {';
    if (s.includes(a)) { s = s.replace(a, a + ' if (global.__T2299) global.__T2299.dep(c, res, received, slot, unsold);'); n++; } else R.bad.push('dep');
    const b = 'function _settleRetResV2(world, c, day, pricesFrom, pricesTo, _quiet, _fbGet) {';
    if (s.includes(b)) { s = s.replace(b, b + ' const __pre = c.returnRes; const __o = __t2299Ret(world, c, day, pricesFrom, pricesTo, _quiet, _fbGet); if (!_quiet && global.__T2299) global.__T2299.ret(c, day, __pre, __o, pricesFrom, pricesTo); return __o; }\nfunction __t2299Ret(world, c, day, pricesFrom, pricesTo, _quiet, _fbGet) {'); n++; } else R.bad.push('ret');
    R.ok.push(filename + ' ' + n);
    content = s;
  }
  return orig.call(this, content, filename);
};
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify(R)); } catch (e) {} }
let lastD = -1;
setInterval(() => { const d = curDay(); if (d != null && d !== lastD && d % 20 === 0) dump(); lastD = d; }, 500).unref();
process.on('exit', dump);
