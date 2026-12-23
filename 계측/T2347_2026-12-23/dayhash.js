'use strict';
// 읽기만: 날마다(scanDay) 마을 econ 칸마다 해시 + 작은 값
if (process.env.T577_OUT && require('worker_threads').isMainThread) {
  const fs = require('fs'), path = require('path'), c = require('crypto');
  const F = process.env.T577_OUT + '.days.jsonl'; const Ev = require('/home/user/Mini/server/events'), mk = Ev.createLedger;
  const RD = Date.now;
  const seen0 = () => { const s = new WeakSet(); return (k, v) => { if (typeof v === 'function') return undefined; if (v instanceof Map) v = ['M', ...v]; else if (v instanceof Set) v = ['S', ...v]; if (v && typeof v === 'object') { if (s.has(v)) return '~'; s.add(v); } return v; }; };
  Ev.createLedger = function () { const L = mk.apply(this, arguments), sd = L.scanDay; let last = -1;
    L.scanDay = function (w, day) { try { if (day !== last) { last = day; const vs = {}; for (const v of w.villages) { const o = {}; for (const k of Object.keys(v)) { if (k === '_world' || k === '_near20') continue; let s; try { s = JSON.stringify(v[k], seen0()); } catch (e) { continue; } if (s === undefined) continue; o[k] = s.length < 60 ? s : '#' + c.createHash('md5').update(s).digest('hex').slice(0, 10); } vs[v.name] = o; }
        fs.appendFileSync(F, JSON.stringify({ day, t: RD(), hr: +(((RD() / 1440000) % 1) * 24).toFixed(2), vs }) + '\n'); } } catch (e) { fs.appendFileSync(F + '.err', e.stack + '\n'); } return sd.apply(this, arguments); }; return L; };
}
