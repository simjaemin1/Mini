// T2449 — 존에만: 새 손님이 낚싯대를 만든 순간(물가 · 배고픔 1단계) 가방에 붕어 [상함 3 · 성함 3] 을 넣는다(판틀 전용 · 제품 0줄 · 한 번).
//   그 뒤 1초마다 붕어 · 구운 붕어의 단계별 수가 바뀔 때 PLANT_LOG 에 한 줄.
'use strict';
if (process.env.PLANT_LOG && /zone\.js$/.test(process.argv[1] || '')) {
  const fs = require('fs'), log = (o) => fs.appendFileSync(process.env.PLANT_LOG, JSON.stringify(Object.assign({ t: Date.now() }, o)) + '\n'), F = 'crucian', D = 'grilled_crucian';
  let H = null, last = ''; const done = new Set();
  setInterval(() => { try {
    if (!H) { const m = process.mainModule; if (!m || !m.exports || !m.exports.__testBind) return; H = m.exports.__testBind(); }
    for (const p of H.players.values()) { if (!p || p.isNpc || !p.ws) continue; const id = p.playerId || p.id, today = H.zoneGameDay();
      if (!done.has(id) && (p.toolItems || []).some((t) => /rod/.test(t.type || t.id || ''))) { done.add(id);
        for (const [f, back] of [[0, 2], [0.95, 0]]) { p.inventory[F] = (p.inventory[F] || 0) + 3; H.Lots.moveIn(p, F, [{ d: today - back, n: 3, e: H.Spoil.shelfOf(F) * (1 - f), t: today }], today, 0, 'carry'); }
        log({ plant: 1, hunger: p.hunger }); }
      if (!done.has(id)) continue;
      const v = H.Lots.viewAll(p, p.inventory, today), c = {}; for (const k of [F, D]) for (const l of (v[k] || [])) { const q = k + ':' + l.stage; c[q] = (c[q] || 0) + l.n; }
      const s = JSON.stringify(c); if (s !== last) { last = s; log({ bag: c, first: ((v[F] || [])[0] || {}).stage, hunger: +(+p.hunger).toFixed(1), hp: p.hp }); } }
  } catch (e) { log({ err: String(e && e.stack).slice(0, 300) }); H = null; } }, 1000).unref();
}
