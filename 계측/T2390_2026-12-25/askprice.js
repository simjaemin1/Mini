'use strict';
// T2390 덧 표 ㉠ 계측(제품 무변 · 읽기만) — 존에 얹어(`--require`) 부탁이 서는 순간의 두 값(그림자 값) · 목표 · 재고 · 하루 쓰는 양을 적는다
//   날\t마을번호\t품목\t개수\t삯\t약속\t값(부탁)\t값(삯)\t목표(부탁)\t재고(부탁)\t목표(삯)\t재고(삯)\t하루 쓰는 양\t사람
//   쓰는 법: T2390_LOG=<폴더> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js …
const Module = require('module'), fs = require('fs'), path = require('path'), DIR = process.env.T2390_LOG;
if (DIR) { const load = Module._load; let done = false, E2 = null, last = null, lastPx = null;
  Module._load = function (r, p, m) { const x = load.apply(this, arguments);
    if (!E2 && x && typeof x.computeShadowPrices === 'function' && x._targetV2) { E2 = x; const cs = x.computeShadowPrices; x.computeShadowPrices = (v) => { last = v; return (lastPx = cs(v)); }; }   // 게시(`events.js priceView`)는 바로 앞에 그 마을 값을 매긴다
    if (!done && x && typeof x.createLedger === 'function' && x.deliverToVillage) { done = true;
      const mk = x.createLedger, f = path.join(DIR, `price-${process.env.BASELINE_SEED || process.env.WORLD_SEED || 'x'}-${process.pid}.tsv`);
      x.createLedger = (o) => { if (!o || !o.onRequest) return mk(o);
        const on = o.onRequest;
        return mk(Object.assign({}, o, { onRequest: (q, k) => {
          if (k === 'open' && last) { const v = last, c = E2._targetCtxV2(v), n = (z) => (z == null ? '' : +(+z).toPrecision(4)), T = [q.item, q.rewItem].map((i) => E2._targetV2(v, i, c));
            fs.appendFileSync(f, [q.day, q.vid, q.item, q.qty, q.rewItem, q.rewQty, n(lastPx[q.item]), n(lastPx[q.rewItem]), n(T[0].target), n(T[0].sEff), n(T[1].target), n(T[1].sEff), n((v._consEMA || {})[q.item]), v.npcs ? v.npcs.length : ''].join('\t') + '\n'); }
          return on(q, k); } })); }; }
    return x; }; }
