'use strict';
// T2416 할 일 1 계측(제품 무변 · 읽기만) — 존에 얹어(`--require`) 부탁이 서는 순간의 값 부품을 `T2416_LOG` 파일에 한 줄 JSON 으로 적는다.
const Module = require('module'), fs = require('fs'), OUT = process.env.T2416_LOG, load = Module._load; let E2 = null, last = null, px = null, done = false;
const n4 = (z) => (z == null ? null : +(+z).toPrecision(4));
if (OUT) Module._load = function (r) { const x = load.apply(this, arguments);
  if (!E2 && x && typeof x.computeShadowPrices === 'function' && x._targetV2) { E2 = x; const cs = x.computeShadowPrices; x.computeShadowPrices = (v) => { last = v; return (px = cs(v)); }; }
  if (!done && x && typeof x.createLedger === 'function' && x.deliverToVillage) { done = true; const mk = x.createLedger;
    x.createLedger = (o) => { if (!o || !o.onRequest) return mk(o); const on = o.onRequest;
      return mk(Object.assign({}, o, { onRequest: (q, k) => { if (k === 'open' && last && q.rewItem) { const v = last, c = E2._targetCtxV2(v), sto = v.storage;
        const part = (i) => { const T = E2._targetV2(v, i, c); return { base: T.base, target: n4(T.target), stock: n4(T.sEff), e: T.e, maxAdj: n4(T.maxAdj), raw: n4(Math.pow(T.target / T.sEff, T.e)), px: n4(px[i]), sto: n4(sto[i] || 0) }; };
        fs.appendFileSync(OUT, JSON.stringify({ day: q.day, vid: q.vid, name: v.name, pop: v.npcs.length, item: q.item, qty: q.qty, rewItem: q.rewItem, rewQty: q.rewQty, fit: q.fit, ema: n4((v._consEMA || {})[q.item]), want: part(q.item), pay: part(q.rewItem), sto: Object.fromEntries(Object.entries(sto).filter(([i, z]) => i[0] !== '_' && z >= 4).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([i, z]) => [i, [n4(z), n4(px[i])]])) }) + '\n'); }
        return on(q, k); } })); }; }
  return x; };
