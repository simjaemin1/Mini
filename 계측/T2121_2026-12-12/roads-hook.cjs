// T2121 길 · 캐러밴 관찰(zone 만 · 읽기만 · onUnpaved 를 세는 겉싸개 — 같은 인자로 그대로 부름) → /root/t2103/cur/roads.jsonl
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), http = require('http'), path = require('path');
  const OUT = '/root/t2103/cur/roads.jsonl'; fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const ap = (o) => fs.appendFileSync(OUT, JSON.stringify(o) + '\n');
  const L = http.Server.prototype.listen; let on = false;
  http.Server.prototype.listen = function (...a) { this.once('listening', () => { if (on) return; on = true; go(); }); return L.apply(this, a); };
  const mod = (n) => { const M = require.cache[require.resolve(path.join(process.cwd(), 'server', n))]; return M && M.exports; };
  function go() {
    const T0 = Date.now(); const R = mod('roads'), V = mod('villages'); const S = R && R._S;
    const U = { n: 0, ms: 0, day: null };
    if (S && S.onUnpaved) { const f = S.onUnpaved; S.onUnpaved = function (cx, cy) { const t = Date.now(); try { return f(cx, cy); } finally { U.n++; U.ms += Date.now() - t; } }; }
    let last = null, lastDay = S ? S.lastDay : null, lastU = 0;
    const snap = (why) => { let cb = 0, ph = {}; try { const st = V.__t740(); const B = st.caravanBodies; if (B) { cb = B.size; for (const b of B.values()) ph[b.phase || '?'] = (ph[b.phase || '?'] | 0) + 1; } } catch (e) {}
      return { why, t: Date.now() - T0, abs: Date.now(), lastDay: S && S.lastDay, graded: S && S.stats.graded, paved: S && S.paved.size, cells: S && S.cells.size, unp: U.n, unpMs: U.ms, bootUnp: S && S.bootUnpaved ? S.bootUnpaved.length : null, carBodies: cb, phase: ph }; };
    ap(snap('listen'));
    setInterval(() => { const s = snap('tick'); const k = JSON.stringify([s.lastDay, s.graded, s.paved, s.carBodies, s.unp]); if (k !== last || Date.now() - T0 < 60000) { last = k; ap(s); } }, 1000);
  }
}
