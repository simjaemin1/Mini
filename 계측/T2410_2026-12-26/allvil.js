#!/usr/bin/env node
// T2410 할 일 1 — 모든 마을 — 가운데에서 닿는 광석이 40 · 80걸음 네 쪽에서 몇 곳이나 「없음」이었나.  node allvil.js <세계 db> <날>
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), [DB, DAYN, NM, WITH] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2410v-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [], cc = (t) => t * 32 + 16;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const end = () => { for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(() => { try {
  H.players.set('s1', g); const { DatabaseSync } = require('node:sqlite'), db = new DatabaseSync(TMP), st = db.prepare('select item from village_requests where vid=? and filled<qty');
  const free = (tx, ty) => { for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !H.isTerrainBlockedLocal(cc(tx + dx), cc(ty + dy))) return [tx + dx, ty + dy]; return null; };
  const N = { v: 0, n: 0, no: 0, now: 0, gold: 0 }, ms = [], bad = [];
  const ask = (item, vid) => { H._t2262Last.clear(); const m0 = got.length; H._t2262Ask(g, Object.assign({ kind: 'ores', item }, vid == null ? {} : { vid })); let t = 0; while (H._t2262Q.length) { const h = process.hrtime(); H._t2262Tick(2); const e = process.hrtime(h), q = e[0] * 1e3 + e[1] / 1e6; t += q; } ms.push(t); return (got.slice(m0).filter((m) => m.type === 'reach_hint').pop() || {}).list || {}; };
  const pick = (L) => Object.entries(L).filter(([, q]) => q).sort((a, b) => a[1].walk + a[1].first - b[1].walk - b[1].first).map((q) => q[0])[0] || null;
  for (const v of H.SimVillages.clientVillages()) {
    const it = [...new Set(st.all(v.id).map((r) => r.item).filter((k) => /^ore(_|$)|_ore$/.test(k)))].sort().join(','); if (!it) continue; N.v++; let nb = 0, wrong = 0, spots = 0;
    const c = free(v.cx, v.cy); g.x = cc(c[0]); g.y = cc(c[1]); const base = ask(it), best = pick(base);
    for (const d of [40, 80]) for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const f = free(v.cx + a * d, v.cy + b * d); if (!f) continue; g.x = cc(f[0]); g.y = cc(f[1]); const A = ask(it), B = ask(it, v.id); spots++;
      for (const k of it.split(',')) if (base[k]) { N.n++; if (!A[k]) { N.no++; nb++; } if (!B[k]) N.now++; }
      if (best && !A[best]) wrong++;
    }
    if (nb) bad.push([v.name, it, best, wrong + '/' + spots]);
  }
  log(`부탁 광석이 걸린 마을 ${N.v} · 마을 가운데에서 닿는 (마을 · 광석 · 자리) ${N.n} — 종전 없음 ${N.no} · 고친 뒤 없음 ${N.now}`); log('| 마을 | 걸린 광석 | 가운데에서 가장 빠른 것 | 그것이 종전 없음이던 자리(여덟 가운데) |\n| --- | --- | --- | --- |'); for (const b of bad) log('| ' + b.join(' | ') + ' |');
  ms.sort((a, b) => a - b); log(`물음 하나 셈 ms 중앙 ${ms[ms.length >> 1].toFixed(0)} · 최대 ${ms[ms.length - 1].toFixed(0)}`);
} catch (e) { log(e.stack); } end(); }, 2500);
