// T2109 덧 훅 팔(제품 0 · 프리로드 · 새 수 0): 대장장이 · 갑옷장이 수 식의 닳음 항이 실제 쓰는 닳음(v2 1346 · 전사 × 0.01 · 이미 제품에 있는 수)을 더해 읽게.
//   대장장이 local: wearDay = 검 몫 × DECAY_MELEE_MAINT + 전사 × 0.01 (사냥꾼 활 몫은 사냥꾼이 스스로 만듦 — 대장장이 식 밖 그대로)
//   갑옷장이: T2109_ARMOR=1 일 때만 wearDay = 갑옷 × 0.0004 + 전사 × 0.01 (표 1 에서 재료 탓이면 끔)
'use strict';
const Module = require('module'); const _c = Module.prototype._compile; const MISS = [];
const L = [
  ['  const local = (T1449_ARMORY_WORTH && hasBronze) ? 0 : craftLaborTarget(_swordStock, _armoryTarget, 0.5 * WEAPON_LABOR_MULT, { buffer: 1.0, catchup: 40, decay: DECAY_MELEE_MAINT, minStock: 2 });',
   '  const local = (T1449_ARMORY_WORTH && hasBronze) ? 0 : craftLaborTarget(_swordStock, _armoryTarget, 0.5 * WEAPON_LABOR_MULT, { buffer: 1.0, catchup: 40, decay: DECAY_MELEE_MAINT, minStock: 2, wearDay: _swordStock * DECAY_MELEE_MAINT + (v.counts.warrior || 0) * 0.01 });'],
];
if (process.env.T2109_ARMOR === '1') L.push(['  return craftLaborTarget(v.storage.armor || 0, v.counts.warrior || 0, 0.3, { buffer: 1.0, catchup: 60, decay: 0.0004 });',
  '  return craftLaborTarget(v.storage.armor || 0, v.counts.warrior || 0, 0.3, { buffer: 1.0, catchup: 60, decay: 0.0004, wearDay: (v.storage.armor || 0) * 0.0004 + (v.counts.warrior || 0) * 0.01 });']);
Module.prototype._compile = function (src, filename) {
  if (/[\\/]sim[\\/]economy-sim\.js$/.test(filename)) for (const [a, b] of L) { const n = src.split(a).length - 1; if (n !== 1) { MISS.push(n); throw new Error('T2109 훅 닻 ' + n); } src = src.replace(a, b); }
  return _c.call(this, src, filename); };
