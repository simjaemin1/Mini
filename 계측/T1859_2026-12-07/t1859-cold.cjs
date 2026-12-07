'use strict';
// (@regress 없음 — T1859 계측 · 읽기만 · 제품 무변) 마을-날 추위 줄: T1518 집 안 몸 추위 한 걸음(villages.t1518NpcColdStep)을 감싸 마을별로 센다 + 나무꾼 · 식량 일꾼 · 통나무.
//   켜기: NODE_OPTIONS 에 --require 이 파일 · T1859_COBS=<폴더>. zone.js 아이에서만. 출력 <폴더>/cold-<팔>.jsonl 하루 한 줄
//   {d, g:t1518Stat, r:[[vid,N,n걸음,추위몸(고유 몸),hp잃음,cold합,froze,f(_fuelCov),나무꾼,식량일꾼,통나무재고,오늘벤통나무]]}
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1859_COBS && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T1859_COBS, 'cold-' + (process.env.T1539_ARM || 'x') + '.jsonl');
try { fs.mkdirSync(process.env.T1859_COBS, { recursive: true }); } catch (e) {}
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const FOODJ = new Set(['farmer', 'fisher', 'hunter', 'forager', 'gatherer', 'fisherman']);
let cur = -1, rows = [], per = new Map(), wrapped = false;
const r1 = (x) => (typeof x === 'number' && isFinite(x)) ? Math.round(x * 1000) / 1000 : null;
function wrap() {
  if (wrapped) return; wrapped = true;
  let SV; try { SV = require(path.join(ROOT, 'server', 'villages')); } catch (e) { return; }
  const f0 = SV.t1518NpcColdStep; if (typeof f0 !== 'function') return;
  SV.t1518NpcColdStep = function (p, dt, env) {
    const n = f0.apply(this, arguments);
    if (n >= 0 && p) { const k = p.simVillageId; let o = per.get(k); if (!o) per.set(k, o = { n: 0, bodies: new Set(), cold: new Set(), hp: 0, c: 0, froze: 0 });
      o.n++; o.bodies.add(p.pid); const c = (p.body && p.body.cold) || 0; o.c += c; if (c > 0.05) o.cold.add(p.pid);
      if (n > 0) { o.hp += n; if (!(p.hp - n > 0)) o.froze++; } }
    return n;
  };
}
function flush() {
  if (cur > 0 && rows.length) { let g = null; try { g = Object.assign({}, require(path.join(ROOT, 'server', 'villages')).t1518Stat); } catch (e) {}
    try { fs.appendFileSync(OUT, JSON.stringify({ d: cur, g, r: rows }) + '\n'); } catch (e) {} }
  rows = []; per = new Map();
}
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  wrap();
  if (day !== cur) { flush(); cur = day; }
  const r = _t.apply(this, arguments);
  try {
    const id = v._t55id != null ? v._t55id : v.id, o = per.get(v.dbId) || per.get(id) || null;
    let lj = 0, fj = 0; for (const q of v.npcs || []) { if (q.currentJob === 'lumberjack') lj++; else if (FOODJ.has(q.currentJob)) fj++; }
    rows.push([id, (v.npcs || []).length, o ? o.n : 0, o ? o.cold.size : 0, o ? o.hp : 0, o ? r1(o.c) : 0, o ? o.froze : 0, r1(v._fuelCov), lj, fj, r1((v.storage || {}).wood), r1((v.dailyProductionBuf || {}).wood), v._coldDeadTot || 0]);
  } catch (e) {}
  return r;
};
process.on('exit', flush);
