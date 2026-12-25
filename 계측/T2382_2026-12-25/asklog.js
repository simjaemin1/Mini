'use strict';
// T2382 계측(제품 무변) — 존에 얹어(`NODE_OPTIONS=--require`) 부탁이 서고 거두어지는 일을 한 줄씩 파일에 적는다: 갈래\t날\t마을\t품목\t개수\t삯\t장부 삯\t꼴
//   쓰는 법: T2382_LOG=<폴더> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js … → <폴더>/asks-<시드>-<pid>.tsv
const Module = require('module'), fs = require('fs'), path = require('path'), DIR = process.env.T2382_LOG;
if (DIR) { const load = Module._load; let done = false;
  Module._load = function (r, p, m) { const x = load.apply(this, arguments);
    if (!done && x && typeof x.createLedger === 'function' && x.deliverToVillage) { done = true; const mk = x.createLedger, f = path.join(DIR, `asks-${process.env.BASELINE_SEED || process.env.WORLD_SEED || process.env.VILLAGE_SEED || 'x'}-${process.pid}.tsv`);
      x.createLedger = (o) => { const on = o && o.onRequest; if (!on) return mk(o); let day = -1, L = null;
        const w = Object.assign({}, o, { onRequest: (q, k) => { fs.appendFileSync(f, [k, L && L.today != null ? L.today : '', q.day, q.vid, q.item, q.qty, q.rewItem, q.rewQty, q.fit || ''].join('\t') + '\n'); return on(q, k); } });
        return (L = mk(w)); }; }
    return x; }; }
