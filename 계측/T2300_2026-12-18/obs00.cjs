// T2300 관찰기 — 값 무변(읽기만). NODE_OPTIONS --require 로 존까지 실린다 · T577_OUT 있는 존 안에서만 켠다.
// 날마다(scanDay · econ 하루 끝): 세계 합 t1422Stat().ask(누계) · t1444Stat() · econ._t1444Rest 가 null 아닌 마을 수 · 여가 lastStats.leisure 합/평균.
'use strict';
if (process.env.T577_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = path.resolve(__dirname, '..', '..');
  const OUT = process.env.OBS00_OUT || (process.env.T577_OUT + '.obs00.json');
  const rows = []; let last = -1, V = null;
  const Ev = require(path.join(ROOT, 'server', 'events'));
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try {
        const d = day | 0;
        if (d !== last) {
          last = d;
          if (!V) V = require.cache[require.resolve(path.join(ROOT, 'server', 'villages'))];
          const X = V && V.exports;
          const s22 = X && X.t1422Stat ? X.t1422Stat() : null, s44 = X && X.t1444Stat ? X.t1444Stat() : null;
          let rest = 0, rsite = 0, rwalk = 0, lsum = 0, ln = 0; const names = [];
          for (const v of (world.villages || [])) {
            const R = v._t1444Rest; if (R) { rest++; rsite += R.site || 0; rwalk += R.walk || 0; names.push(v.name); }
            const l = v.lastStats && v.lastStats.leisure; if (typeof l === 'number') { lsum += l; ln++; }
          }
          rows.push({ d, ask: s22 ? s22.ask : null, rest22: s22 ? s22.rest : null, food: s22 && s22.food, wood: s22 && s22.wood, s44, restV: rest, rsite, rwalk, restNames: names.slice(0, 8), leisSum: lsum, leisN: ln });
          fs.writeFileSync(OUT, JSON.stringify({ env: { T1422_LEISURE: process.env.T1422_LEISURE || '', VILLAGE_DAY_MS: process.env.VILLAGE_DAY_MS || '' }, rows }));
        }
      } catch (e) { try { fs.appendFileSync(OUT + '.err', String(e && e.stack) + '\n'); } catch (_) {} }
      return sd.apply(this, arguments);
    };
    return L;
  };
}
