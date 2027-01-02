// [T2507] 마감마다 걸린 부탁 · 거둔 까닭 · 표시(모자람 · 남아돎 · 값 오름 · 내림)를 줄로 적는다(읽기만) — T2507_OUT=<jsonl> T2507_DAYS=<마감 수> T2507_STOP=1 이면 마지막 마감 뒤 0.4일에 SIGTERM(곱게 끔), 아니면 바로 끝
//   t='p' = 다시 뜬 뒤 첫 마감 바로 앞의 표시(되살린 것) · 'c' = 거둠 · 'd' = 마감 뒤
'use strict';
const Module = require('module'), fs = require('fs'), OUT = process.env.T2507_OUT, DAYS = +process.env.T2507_DAYS || 2;
if (OUT) { const load = Module._load; let done = false; const W = (o) => fs.appendFileSync(OUT, JSON.stringify(o) + '\n');
  Module._load = function () { const x = load.apply(this, arguments);
    if (!done && x && typeof x.createLedger === 'function' && x.deliverToVillage) { done = true; const mk = x.createLedger; let k = 0, first = true;
      x.createLedger = function (o) { let L = null;
        const snap = (w) => { const A = {}; w.villages.forEach((v, i) => { const vid = o.vidOf(v, i); if (vid == null) return; const f = {}; for (const r of new Set([...Object.keys(v._consEMA || {}), ...Object.keys(v.storage || {})])) { const d = L.detOf(vid, r); if (d) { const t = (d.short ? 's' : '') + (d.glut ? 'g' : '') + (d.up ? 'u' : '') + (d.down ? 'd' : ''); if (t) f[r] = t; } }
          A[vid] = { f, q: L.board(vid).map((q) => [q.item, q.qty, q.filled, q.day]) }; }); return A; };
        const pre = (w, day) => { if (first) { first = false; W({ t: 'p', day: day | 0, v: snap(w) }); } };
        L = mk.call(this, Object.assign({}, o, { onReqClose: (q, why, c) => { const e = +(c.v._consEMA || {})[q.item] || 0, st = +(c.v.storage || {})[q.item] || 0; W({ t: 'c', k: k + 1, day: c.day, vid: q.vid, name: c.v.name, item: q.item, why, open: q.day, qty: q.qty, left: e > 0 ? +(st / e).toFixed(2) : null }); } }));
        const ss = L.scanSteps; L.scanSteps = function (w, day) { pre(w, day); return ss.apply(this, arguments); };
        const sd = L.scanDay; L.scanDay = function (w, day) { pre(w, day); const r = sd.apply(this, arguments); k++; W({ t: 'd', k, day: day | 0, v: snap(w) });
          if (k === DAYS) { if (process.env.T2507_STOP) setTimeout(() => process.kill(process.pid, 'SIGTERM'), 0.4 * 1440000); else setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); } return r; };
        return L; }; }
    return x; }; }
