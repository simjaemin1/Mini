// T2255 관찰기 — 정본 판 아이 존의 5초 쓸기를 감싸 econ 날마다 죽음 꾸러미 수(keep) · 표 행(꾸러미 행 · 전체) · 바닥 짐 수를 적는다. 값 무변(읽기만) · env T2255_OUT(JSONL).
'use strict';
const fs = require('fs'), path = require('path');
const OUT = process.env.T2255_OUT;
if (OUT) {
  const si = global.setInterval;
  let lastDay = -1, zone = null, vil = null, zdb = null;
  const find = (tail) => { const k = Object.keys(require.cache).find((p) => p.endsWith(path.join('server', tail))); return k ? require.cache[k].exports : null; };
  global.setInterval = function (fn, ms, ...a) {
    if (typeof fn === 'function' && /for \(const \[gid, gi\] of groundItems\)/.test(fn.toString())) {
      const orig = fn;
      fn = function () {
        const r = orig.apply(this, arguments);
        try {
          if (!zone) { const z = find('zone.js'); zone = z && z.__testBind ? z.__testBind() : null; }
          if (!vil) vil = find('villages.js');
          if (!zdb) zdb = find('zone-local-db.js');
          const st = vil && vil.__t740 ? vil.__t740() : null, day = st && st.world ? st.world.day : null;
          if (zone && day != null && day !== lastDay) {
            lastDay = day;
            let all = 0, keep = 0; for (const gi of zone.groundItems.values()) { all++; if (gi.keep) keep++; }
            let rows = -1, keepRows = -1;
            try { const L = zdb.db.prepare('SELECT j FROM lot_floor_items').all(); rows = L.length; keepRows = L.filter((x) => /"keep":1/.test(x.j)).length; } catch (e) {}
            const T = zone.t2224 ? zone.t2224() : null;
            fs.appendFileSync(OUT, JSON.stringify({ day, all, keep, rows, keepRows, on: T && T.death, stat: T ? T.stat : null }) + '\n');
          }
        } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.message || e).slice(0, 200) }) + '\n'); } catch (e2) {} }
        return r;
      };
    }
    return si.call(this, fn, ms, ...a);
  };
}
