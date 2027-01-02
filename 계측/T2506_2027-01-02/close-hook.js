// [T2506] 부탁이 걸리고 거둬지는 날 · 까닭을 줄로 적는다(읽기만) — T2506_OUT=<jsonl> T2506_DAYS=<마감 수 · 다 차면 존을 끝낸다>
//   마감마다 걸린 부탁을 다 적는다: 거둬진 비율 = 거둔 것 ÷ 그 자정을 맞은 것. `k` = 존이 뜬 뒤 몇째 마감(1 은 저장 세계를 다시 띄운 티가 섞인다).
'use strict';
const Module = require('module'), fs = require('fs'), OUT = process.env.T2506_OUT, DAYS = +process.env.T2506_DAYS || 30;
if (OUT) { const load = Module._load; let done = false; const W = (o) => fs.appendFileSync(OUT, JSON.stringify(o) + '\n');
  Module._load = function () { const x = load.apply(this, arguments);
    if (!done && x && typeof x.createLedger === 'function' && x.deliverToVillage) { done = true; const mk = x.createLedger; let k = 0;
      x.createLedger = function (o) { let L = null;
        const rd = (q, v, s) => { const S = v.storage || {}, d = s && s.det.get(q.item); return { st: +(+S[q.item] || 0).toFixed(2), ema: +(+(v._consEMA || {})[q.item] || 0).toFixed(3), rs: +(+S[q.rewItem] || 0).toFixed(1), n: (v.npcs || []).length, sh: d ? +!!d.short : null }; };
        const open = () => { const P = {}; for (const vid of (o.geo ? o.geo.vids() : [])) P[vid] = L.board(vid).map((q) => { const d = L.detOf(vid, q.item); return [q.item, q.qty, q.filled, q.rewItem, q.rewQty, q.day, d ? +!!d.short : null]; }); return P; };
        L = mk.call(this, Object.assign({}, o, { onReqClose: (q, why, c) => W({ t: 'c', k: k + 1, day: c.day, vid: q.vid, item: q.item, why, open: q.day, qty: q.qty, f: q.filled, rew: q.rewItem, rq: q.rewQty, ...rd(q, c.v, c.s) }) }));
        const sd = L.scanDay; L.scanDay = function (w, day) { const r = sd.apply(this, arguments); k++; W({ t: 'd', k, day: day | 0, open: open() }); if (k >= DAYS) setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); return r; };
        return L; }; }
    return x; }; }
