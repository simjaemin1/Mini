'use strict';
// (@regress 없음 — T1906 계측 · 읽기만 · 제품 무변) 랩 마을 K 칸 표본: 날 (d − T1906_K0) % 365 == 0 인 날 마을마다 [이름, N, K, 자리 slot, 식량 흐름 prod, 땔감 fuel, 땅 크기 합]
//   켜기: node -r <이 파일> … · T1906_KOBS=<jsonl> · T1906_K0=<뜬 날>
const path = require('path'), fs = require('fs');
const OUT = process.env.T1906_KOBS; if (!OUT) return;
const K0 = +(process.env.T1906_K0 || 0);
const V1 = require(path.join(__dirname, '..', '..', 'sim', 'economy-sim'));
let cur = -1, rows = [];
const flush = () => { if (rows.length) fs.appendFileSync(OUT, JSON.stringify({ d: cur, r: rows }) + '\n'); rows = []; };
const _t = V1.tickVillage;
V1.tickVillage = function (v, d) {
  if (d !== cur) { flush(); cur = d; }
  const r = _t.apply(this, arguments);
  if ((d - K0) % 365 === 0 || (d - K0) % 365 === 364) { try { const k = v._kDbg || {}, p = v._dpDebug || {}, L = v._origLand || v.land || {};
    let land = 0; for (const x of Object.values(L)) if (typeof x === 'number') land += x;
    rows.push([v.name, (v.npcs || []).length, p.K, k.slot, k.prod, k.fuel, +land.toFixed(1)]); } catch (e) {} }
  return r;
};
process.on('exit', flush);
