'use strict';
// T1624 1단계 — "한 사람 더"를 판에서 잰다(require-hook · 디스크 무변 · 제품 코드 고침 0).
//   FK_DAY(기본 150)날 아침 대상 마을마다 FK_JOB(fisher|hunter) 사람 수를 FK_D(-1 · 0 · +1)만큼 바꾸고
//   (−1 = 그 일 사람 하나 → 채집꾼 · +1 = 채집꾼(없으면 농부) 하나 → 그 일 · 0 = 손대지 않음)
//   FK_DAY ~ FK_DAY+FK_LEN 동안 대상 마을의 직업 전환을 얼린다(autoSwitchJob 첫 줄 return — 세 갈래가 다 같이).
//   그동안 날마다 그 마을의 직업별 곳간에 든 먹을 것(세금 뗀 뒤 · `_t86Factor` 식량 환산)과 사람 수 · 어장 칸을 적는다.
// 환경: FK_JOB · FK_D · FK_DAY · FK_LEN(기본 60) · FK_V(쉼표 · 마을 이름) · FK_OUT
const path = require('path'), fs = require('fs'), Module = require('module');
const OUT = process.env.FK_OUT || '/tmp/t1624fk.json';
const JOB = process.env.FK_JOB || 'fisher', D = +(process.env.FK_D || 0);
const DAY0 = +(process.env.FK_DAY || 150), LEN = +(process.env.FK_LEN || 60);
const VS = new Set((process.env.FK_V || '농촌13,농촌4,농촌18,광산7,어촌6,어촌2').split(','));
const R = (x) => +(+x).toFixed(5);
const rows = [], moved = [];
let X = null;
globalThis.__fz = function (v, day) { return VS.has(v.name) && day >= DAY0 && day < DAY0 + LEN; };
globalThis.__pb = function (v, tb) {
  const day = (v._world && v._world.day) | 0;
  if (VS.has(v.name) && day === DAY0 && D !== 0 && !v.__fk) {
    v.__fk = 1; X = X || globalThis.__X;
    const N = v.npcs;
    if (D < 0) { for (let i = N.length - 1; i >= 0; i--) if (N[i].currentJob === JOB && !N[i]._warDraft) { X.sw(N[i], 'forager', day, v); moved.push([v.name, i, JOB, 'forager']); break; } }
    else { let k = -1; for (let i = N.length - 1; i >= 0; i--) if (N[i].currentJob === 'forager' && !N[i]._warDraft) { k = i; break; }
      if (k < 0) for (let i = N.length - 1; i >= 0; i--) if (N[i].currentJob === 'farmer' && !N[i]._warDraft) { k = i; break; }
      if (k >= 0) { moved.push([v.name, k, N[k].currentJob, JOB]); X.sw(N[k], JOB, day, v); } }
  }
  v.__pr = (VS.has(v.name) && day >= DAY0 - 10 && day < DAY0 + LEN) ? { prod: {}, tb: R(tb) } : null;
};
globalThis.__pr = function (v, job, r, net, unit) { const p = v.__pr; if (!p || !(unit > 0)) return; p.prod[job] = (p.prod[job] || 0) + net * unit; };
globalThis.__tick = function (v, day, fe) {
  const p = v.__pr; v.__pr = null; if (!p) return;
  const c = {}; for (const j of ['farmer', 'forager', 'fisher', 'hunter']) c[j] = v.counts[j] || 0;
  const prod = {}; for (const j in p.prod) prod[j] = R(p.prod[j]);
  const L = v.land;
  rows.push({ v: v.name, day, N: v.npcs.length, c, prod, fe: R(fe), tb: p.tb,
    water: R(L.water || 0), game: R(L.game || 0), fsus: L.fishSustain == null ? null : R(L.fishSustain),
    fraw: v._fishRawLast == null ? null : R(v._fishRawLast), dead: v._deadTot || 0 });
};
const SIM = path.join('sim', 'economy-sim.js'); const _c = Module.prototype._compile;
function rep(c, a, b, tag) { const n = c.split(a).length - 1; if (n !== 1) { console.error('FORK 자리 ' + n + '개: ' + tag); process.exit(3); } return c.replace(a, () => b); }
Module.prototype._compile = function (c, f) {
  if (f.endsWith(SIM)) {
    c = rep(c, '  // 봉쇄 = 교역만 차단. 산출 자체는 영향 없음', '  globalThis.__pb&&globalThis.__pb(v,toolBoostShared);\n  // 봉쇄 = 교역만 차단. 산출 자체는 영향 없음', 'pb');
    c = rep(c, '      const tax = amt * TAX_RATE;\n      if (T1179_CROP_SEASON', '      globalThis.__pr&&globalThis.__pr(v,npc.currentJob,r,amt-amt*TAX_RATE,_t86Factor(r));\n      const tax = amt * TAX_RATE;\n      if (T1179_CROP_SEASON', 'pr');
    c = rep(c, "if(T1192_FISH_SPECIES&&exactPreserve){if(!(amt>0))return;v.storage[r]=", "if(T1192_FISH_SPECIES&&exactPreserve){if(!(amt>0))return;globalThis.__pr&&globalThis.__pr(v,npc.currentJob,r,amt,_t86Factor(r));v.storage[r]=", 'pr2');
    c = rep(c, '  const N_pop = v.npcs.length;\n', '  globalThis.__tick&&globalThis.__tick(v,day,totalFoodEquivalent(v));\n  const N_pop = v.npcs.length;\n', 'tick');
    c = rep(c, 'function autoSwitchJob(v, day, world) {\n', 'function autoSwitchJob(v, day, world) {\n  if (globalThis.__fz && globalThis.__fz(v, day)) return;\n', 'fz');
    c += '\nglobalThis.__X={sw:switchNPCJob};\n';
  }
  return _c.call(this, c, f);
};
process.on('exit', () => { fs.writeFileSync(OUT, JSON.stringify({ JOB, D, DAY0, LEN, moved, rows })); });
