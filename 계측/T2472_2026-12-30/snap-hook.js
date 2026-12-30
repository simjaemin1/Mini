// [T2472] 하루 마감이 끝나고 가상 2분 뒤의 세계를 그대로 떠 둔다(읽기만 · 제품 0줄) — T2472_SNAP=<폴더> T2472_DAYS=1,2,45 (존이 뜬 뒤 몇째 마감인가)
'use strict';
const Module = require('module'), path = require('path'), fs = require('fs'), DIR = process.env.T2472_SNAP, WANT = new Set((process.env.T2472_DAYS || '').split(',').map(Number));
if (DIR) { const load = Module._load; let done = false;
  Module._load = function () { const x = load.apply(this, arguments);
    if (!done && x && typeof x.createLedger === 'function' && x.deliverToVillage) { done = true; const mk = x.createLedger; let n = 0;
      x.createLedger = function () { const L = mk.apply(this, arguments), sd = L.scanDay;
        L.scanDay = function (w, day) { const r = sd.apply(this, arguments), k = ++n;
          fs.appendFileSync(path.join(DIR, 'days.jsonl'), JSON.stringify({ k, day: day | 0, v: (w.villages || []).length }) + '\n');
          if (WANT.has(k)) setTimeout(() => { const D = require(path.join(__dirname, '../../node_modules/better-sqlite3')), f = path.join(DIR, `k${k}.db`); fs.rmSync(f, { force: true }); const d = new D(process.env.DB_PATH); d.exec(`VACUUM INTO '${f}'`); d.close(); fs.appendFileSync(path.join(DIR, 'days.jsonl'), JSON.stringify({ snap: k }) + '\n'); if (k === Math.max(...WANT)) process.kill(process.pid, 'SIGKILL'); }, 120000);
          return r; };
        return L; }; }
    return x; }; }
