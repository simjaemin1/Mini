// T2229 관찰기 — 정본 판 아이 존에 얹어 땅 물건 쓸기(5초)를 감싼다: 쓸기 한 판 ms(process.uptime — 가상 시계는 hrtime 도 가짜) ·
//   econ 날마다 꼬리표 짐 수(T2224 stat.kept) · 표 행 수 · 바닥 짐 전체 수 · 꼬리표 짐의 품목 · 터 임자. 값 무변(읽기만) · env T2229_OUT 에 날 줄(JSONL).
'use strict';
const fs = require('fs'), path = require('path');
const OUT = process.env.T2229_OUT;
if (OUT) {
  const si = global.setInterval;
  let maxMs = 0, n = 0, lastDay = -1, zone = null, vil = null;
  const ROOT = path.join(__dirname, '..', '..');
  global.setInterval = function (fn, ms, ...a) {
    if (typeof fn === 'function' && /for \(const \[gid, gi\] of groundItems\)/.test(fn.toString())) {
      const orig = fn;
      fn = function () {
        const u0 = process.uptime();
        const r = orig.apply(this, arguments);
        const dt = (process.uptime() - u0) * 1000; n++; if (dt > maxMs) maxMs = dt;
        try {
          if (!zone) { const k = Object.keys(require.cache).find((p) => p.endsWith(path.join('server', 'zone.js'))); zone = k && require.cache[k].exports.__testBind ? require.cache[k].exports.__testBind() : null; }
          if (!vil) { const k = Object.keys(require.cache).find((p) => p.endsWith(path.join('server', 'villages.js'))); vil = k ? require.cache[k].exports : null; }
          const st = vil && vil.__t740 ? vil.__t740() : null, day = st && st.world ? st.world.day : null;
          if (zone && day != null && day !== lastDay) {
            lastDay = day;
            const T = zone.t2224 ? zone.t2224() : null, G = zone.groundItems, C = zone.claims;
            let all = 0, tagged = 0; const items = {}, owners = {};
            for (const gi of G.values()) { all++; if (gi._t2224C) { tagged++; items[gi.item] = (items[gi.item] || 0) + (gi.count || 0); const c = C.get(gi._t2224C); const o = c ? String(c.ownerPid).slice(0, 10) : '?'; owners[o] = (owners[o] || 0) + 1; } }
            let rows = null; try { const db = require(path.join(ROOT, 'server', 'zone-local-db.js')).db; rows = db.prepare('SELECT COUNT(*) n FROM lot_floor_items').get().n; } catch (e) { rows = -1; }
            let personal = 0; for (const c of C.values()) if (c.kind === 'personal' && c.ownerPid) personal++;
            fs.appendFileSync(OUT, JSON.stringify({ day, all, tagged, rows, personal, items, owners, sweeps: n, maxMs: +maxMs.toFixed(3), stat: T ? Object.assign({}, T.stat) : null }) + '\n');
          }
        } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.message || e).slice(0, 200) }) + '\n'); } catch (e2) {} }
        return r;
      };
    }
    return si.call(this, fn, ms, ...a);
  };
}
