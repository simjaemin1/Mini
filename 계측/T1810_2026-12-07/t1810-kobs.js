'use strict';
// (@regress 없음 — T1810 계측 · 읽기만 · 제품 무변) 마을-날 K 줄: 인구 단계가 남긴 칸(_kDbg · _dpDebug · _fuelCov · lastStats.health)을 그날 끝에 적는다.
//   켜기: NODE_OPTIONS 에 --require 이 파일 · T1810_KOBS=<폴더>. zone.js 아이에서만 선다. 출력 <폴더>/k-<팔>.jsonl — 하루 한 줄 {d, r:[[vid,N,fc,wood,slot,prod,fuel,K,logi,health,happy,dP,dead,acc,fdTot,natTot,emigTot,warTot,capOutTot,healthTerm,prestigeTerm,natExp]]}
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1810_KOBS && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T1810_KOBS, 'k-' + (process.env.T1539_ARM || 'x') + '.jsonl');
try { fs.mkdirSync(process.env.T1810_KOBS, { recursive: true }); } catch (e) {}
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
let cur = -1, rows = [];
const r1 = (x) => (typeof x === 'number' && isFinite(x)) ? Math.round(x * 1000) / 1000 : null;
function flush() { if (cur > 0 && rows.length) { try { fs.appendFileSync(OUT, JSON.stringify({ d: cur, r: rows }) + '\n'); } catch (e) {} } rows = []; }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) { flush(); cur = day; }
  const r = _t.apply(this, arguments);
  try {
    const k = v._kDbg || {}, d = v._dpDebug || {}, st = v.lastStats || {};
    rows.push([v._t55id != null ? v._t55id : (v.id != null ? v.id : null), (v.npcs || []).length, r1(v._fuelCov), r1((v.storage || {}).wood), k.slot, k.prod, k.fuel, d.K, d.logi, r1(st.health), d.happy, d.dP, v._deathsToday || 0, r1(v._dPAccum), v._fdDeadTot || 0, v._natDeadTot || 0, v._emigTot || 0, v._warDeadTot || 0, v._capOutTot || 0, d.health, d.prestige, r1(v._natExp)]);
  } catch (e) {}
  return r;
};
process.on('exit', flush);
