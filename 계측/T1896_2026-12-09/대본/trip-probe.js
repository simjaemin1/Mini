// (제품 무변 · 읽기만) T1896 원정 탐침 — T1699 ledger-probe 뒤에 --require 로 싣는다(존 아이에서만).
//   캐러밴 하나(id)마다 떠남 · 닿음(되사 온 짐) · 빈손 돌아섬 · 다시 길 잡음 · 집에 부림 · 상인 죽음을 줄로 적는다(세계 51마을 전부).
//   떠남 줄에는 그날 보내는 마을 곳간 먹을 것(식량 환산 · 실은 뒤와 싣기 앞) · 사람 수 · surplusEMA.food · 위기 · 먹을 것 후보(품목 · 내보낼 몫 · 곳간 · 갈래)를 단다.
//   쓰는 파일: <OUT>.trip.jsonl · <OUT>.err
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1896_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.join(__dirname, '..', '..', '..');
const SIM2 = path.join('sim', 'economy-sim-v2.js');
const OUT = process.env.T1896_OUT, TJ = OUT + '.trip.jsonl', ERR = OUT + '.err';
for (const f of [TJ, ERR]) { try { fs.unlinkSync(f); } catch (e) {} }
const err = (e) => { try { fs.appendFileSync(ERR, String(e && e.stack || e) + '\n'); } catch (e2) {} };
const G = globalThis;
let BUF = [];
const put = (o) => { BUF.push(JSON.stringify(o)); if (BUF.length >= 400) flush(); };
function flush() { if (!BUF.length) return; try { fs.appendFileSync(TJ, BUF.join('\n') + '\n'); } catch (e) { err(e); } BUF = []; }
process.on('exit', flush);
function rep(c, a, b, tag) { const n = c.split(a).length - 1; if (n !== 1) { console.error('T1896 자리 ' + n + '개: ' + tag); process.exit(3); } return c.replace(a, () => b); }
const _c = Module.prototype._compile;
Module.prototype._compile = function (c, f) {
  if (f.endsWith(SIM2)) {
    c = rep(c, '      if (_LOTH) { const _c = world.caravans[world.caravans.length - 1]; if (_lotG)', '      globalThis.__t96dep && globalThis.__t96dep(world, a, day, N, candidates, best, _crisisA, bestF, lp.mv * tripDays * (1 - 0.5 * slack), _res2, _n2);\n      if (_LOTH) { const _c = world.caravans[world.caravans.length - 1]; if (_lotG)', 'dep');
    c = rep(c, "    c.state = 'inbound';\n\n    world.tradeLog.push({", "    c.state = 'inbound'; globalThis.__t96arr && globalThis.__t96arr(c, day, deliveredGive, _delivered2, outboundLoss);\n\n    world.tradeLog.push({", 'arr');
    c = rep(c, "      c._abandoned = true;\n      c.state = 'inbound';\n      if (c.from && c.from._xz) c.distance", "      globalThis.__t96bail && globalThis.__t96bail(c, day, deliveredGive, outboundLoss);\n      c._abandoned = true;\n      c.state = 'inbound';\n      if (c.from && c.from._xz) c.distance", 'bail');
    c = rep(c, '        c._rerouted = rerouted + 1;', '        c._rerouted = rerouted + 1; globalThis.__t96rer && globalThis.__t96rer(c, day, deliveredGive, outboundLoss);', 'rer');
    c = rep(c, 'function _homeDepositV2(c, res, received, slot, unsold) {', 'function _homeDepositV2(c, res, received, slot, unsold) { globalThis.__t96home && globalThis.__t96home(c, res, received, slot, !!(c._abandoned || unsold));', 'home');
    c = rep(c, '        c.from.storage[c._returningRes2] = (c.from.storage[c._returningRes2] || 0) + received2;', "        globalThis.__t96home && globalThis.__t96home(c, c._returningRes2, received2, 'ret2', true);\n        c.from.storage[c._returningRes2] = (c.from.storage[c._returningRes2] || 0) + received2;", 'ret2');
    c = rep(c, 'function _caravanStepV2(world,c,day) {', 'function _caravanStepV2(world,c,day) { globalThis.__t96d = day;', 'day');
    c = rep(c, 'function killTrader(c, v) {', 'function killTrader(c, v) { globalThis.__t96k && globalThis.__t96k(c);', 'kill');
    c += '\n;globalThis.__T96b = { v1, phi: _t825FoodPer, FOODR: EXPORT_FOODR, wd: _t1149Wd, T825: T825_FOOD_KEEP, T1384: T1384_FOOD_KEEP };\n';
  }
  return _c.call(this, c, f);
};
const B = () => G.__T96b;
function per(v, r) { try { const x = B().v1.storageFoodPer(v, r); return x > 0 ? x : 0; } catch (e) { return 0; } }
function tfe(v) { try { return +B().v1.totalFoodEquivalent(v) || 0; } catch (e) { return 0; } }
const r3 = (x) => +(+x || 0).toFixed(3);
G.__t96dep = function (world, a, day, N, cands, best, crisis, bestF, thr, res2, n2) {
  try {
    const v = a.v, c = world.caravans[world.caravans.length - 1];
    const g = [c.giveRes, r3(c.giveAmt), r3(c.giveAmt * per(v, c.giveRes))];
    const g2 = res2 && n2 > 0 ? [res2, r3(n2), r3(n2 * per(v, res2))] : null;
    const after = tfe(v), loaded = g[2] + (g2 ? g2[2] : 0);
    const fc = [];
    for (const k of cands) { const p = per(v, k.res); if (p > 0) fc.push([k.res, r3(k.surplus), r3(v.storage[k.res] || 0), r3(p), B().FOODR[k.res] ? (B().wd(v) > 0 ? 'W' : 'R') : (B().T1384 && v.surplusEMA && v.surplusEMA.food < 0 ? 'K' : (B().T825 ? 'T' : 'P'))]); }
    put({ e: 'dep', id: c.id, d: day, from: v.name, to: c.to.name, N, g, g2, feA: r3(after), feB: r3(after + loaded), ema: r3(v.surplusEMA ? v.surplusEMA.food : 0), cr: crisis ? 1 : 0, bf: bestF && bestF === best ? 1 : 0, ret: c.returnRes || null, pr: r3(best.profit), thr: r3(thr), td: c.travelDays, ra: c.returnArriveDay, fc, wd: r3(B().wd(v)) });
  } catch (e) { err(e); }
};
G.__t96arr = function (c, day, dg, d2, loss) {
  try { const rr = c._returningRes; put({ e: 'arr', id: c.id, d: day, from: c.from.name, to: c.to.name, dg: r3(dg), d2: r3(d2), loss: r3(loss), r: rr ? [rr, r3(c._returningAmt), r3(c._returningAmt * per(c.from, rr))] : null, toN: (c.to.npcs || []).length, toFe: r3(tfe(c.to)), cr: c.from.surplusEMA && c.from.surplusEMA.food < 0 ? 1 : 0 }); } catch (e) { err(e); }
};
G.__t96bail = function (c, day, dg, loss) { try { put({ e: 'bail', id: c.id, d: day, from: c.from.name, to: c.to.name, dg: r3(dg), loss: r3(loss) }); } catch (e) { err(e); } };
G.__t96rer = function (c, day, dg, loss) { try { put({ e: 'rer', id: c.id, d: day, from: c.from.name, to: c.to.name, dg: r3(dg), loss: r3(loss) }); } catch (e) { err(e); } };
G.__t96home = function (c, res, rec, slot, notax) {
  try { const tax = (!notax && c.from.treasury && rec > 0) ? rec * 0.03 : 0; const net = rec - tax; put({ e: 'home', id: c.id, d: G.__t96d, from: c.from.name, to: c.to.name, res, rec: r3(rec), net: r3(net), fe: r3(net * per(c.from, res)), slot, ab: c._abandoned ? 1 : 0 }); } catch (e) { err(e); }
};
G.__t96k = function (c) { try { put({ e: 'kill', id: c.id, d: G.__t96d, from: c.from && c.from.name, st: c.state }); } catch (e) { err(e); } };
