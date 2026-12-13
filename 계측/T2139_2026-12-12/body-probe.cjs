// T2139 덧 — 캐러밴 몸 국면 바뀜(머묾 → 귀로 등) 시각 · 60초마다 자리 · 짐 표(읽기만) → /root/t2103/cur/bodies.jsonl
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), path = require('path'); const OUT = '/root/t2103/cur/bodies.jsonl';
  const VF = path.join(process.cwd(), 'server', 'villages.js');
  let V = null; const ph = new Map(); let lastSnap = 0;
  const T0 = Date.now();
  const tick = () => {
    try {
      if (!V) { const m = require.cache[VF]; if (m && m.exports && m.exports.__t1440) V = m.exports; else return; }
      const st = V.__t1440.state(); const B = st && st.caravanBodies; if (!B) return;
      const now = Date.now(), lines = [];
      for (const [id, b] of B) { const p = b.phase, o = ph.get(id); if (o !== p) { lines.push({ k: 'ph', t: now - T0, abs: now, id, from: o || null, to: p, lu: b.lingerUntil || null }); ph.set(id, p); } }
      for (const id of [...ph.keys()]) if (!B.has(id)) { lines.push({ k: 'gone', t: now - T0, abs: now, id, from: ph.get(id) }); ph.delete(id); }
      const rs = V.t2132RetSt ? V.t2132RetSt() : null;
      if (now - lastSnap >= 60000) { lastSnap = now; const L = []; for (const [id, b] of B) { L.push([id, b.phase, Math.round(b.prog || 0), Math.round(b.len || 0), b.c ? JSON.stringify([b.c.giveRes, b.c.giveAmt, b.c.giveRes2, b.c.giveAmt2, b.c.retRes || b.c.backRes || null, b.c.retAmt || b.c.backAmt || null, b.c._returningRes || null]).slice(0, 300) : null]); } lines.push({ k: 'snap', t: now - T0, abs: now, day: st.world && st.world.day, ret: rs, L }); }
      if (lines.length) fs.appendFileSync(OUT, lines.map((x) => JSON.stringify(x)).join('\n') + '\n');
    } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.message) }) + '\n'); } catch (_) {} }
  };
  setInterval(tick, 100).unref();
}
