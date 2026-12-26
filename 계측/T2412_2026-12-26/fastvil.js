#!/usr/bin/env node
// T2412 할 일 1 — 온 마을 자리표: 광석 부탁이 걸린 마을마다 가운데 · 40 · 80걸음 네 쪽에서 광석을 하나씩 물은 답(걸음 + 캐는 분) · 조각 수 · ms.
//   node --experimental-sqlite fastvil.js <세계 db> <날> <낼 json>   (앞 = T2412_FAST_VEIN=0 으로 한 번 더 → `cmp.py 앞 뒤`)
//   덤: 155걸음 안 온 광맥 칸을 다 훑은 가장 빠른 분(best) — 두 후보 밖에 더 빠른 광맥이 남나.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), M = require('module'), ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), [DB, DAYN, OUT] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2412v-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const ZF = path.join(ROOT, 'server/zone.js'), c0 = M.prototype._compile; M.prototype._compile = function (s, f) { return c0.call(this, f === ZF ? s + '\nglobalThis.__T = { ans: _t2412Ans, goal: _t2358VeinGoal, tot: _t2412Total };' : s, f); };
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(ZF).__testBind(), got = [], cc = (t) => t * 32 + 16, T = globalThis.__T;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const end = () => { for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(() => { try {
  H.players.set('s1', g); const { DatabaseSync } = require('node:sqlite'), db = new DatabaseSync(TMP), st = db.prepare('select item from village_requests where vid=? and filled<qty');
  const free = (tx, ty) => { for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !H.isTerrainBlockedLocal(cc(tx + dx), cc(ty + dy))) return [tx + dx, ty + dy]; return null; };
  const ask = (kind, item, vid) => { H._t2262Last.clear(); H._t2262Stat.sliceMax = 0; const m0 = got.length; H._t2262Ask(g, { kind, item, vid }); let t = 0, sl = 0; while (H._t2262Q.length) { sl++; const h = process.hrtime(); H._t2262Tick(2); const e = process.hrtime(h); t += e[0] * 1e3 + e[1] / 1e6; } return { a: got.slice(m0).filter((m) => m.type === 'reach_hint').pop() || {}, sl, ms: +t.toFixed(1), top: +H._t2262Stat.sliceMax.toFixed(1) }; };
  const rows = [];
  for (const v of H.SimVillages.clientVillages()) {
    const it = [...new Set(st.all(v.id).map((r) => r.item).filter((k) => /^ore(_|$)|_ore$/.test(k)))].sort(); if (!it.length) continue;
    const spots = [['가운데', 0, 0]]; for (const d of [40, 80]) for (const [n, a, b] of [['동', 1, 0], ['남', 0, 1], ['서', -1, 0], ['북', 0, -1]]) spots.push([n + d, a * d, b * d]);
    for (const [n, dx, dy] of spots) {
      const f = free(v.cx + dx, v.cy + dy); if (!f) continue; g.x = cc(f[0]); g.y = cc(f[1]);
      const all = ask('ores', it.join(','), v.id), best = {};
      if (process.env.BEST !== '0') { const G = it.map((k) => [k, T.goal(k)]), S = H._t2262Open(g.x, g.y, true, 155, (x, y) => { const d = S.dist[(y - S.oy) * S.N + (x - S.ox)]; for (const [k, q] of G) if (q(x, y)) { const a = T.ans(g, k, x, y, d, 0); if (a) { const t = T.tot(a, 1); if (!(best[k] <= t)) best[k] = +t.toFixed(2); } } return null; }); H._t2262Run(S); }
      for (const k of it) { const q = (all.a.list || {})[k], V = ask('vein', k, v.id); rows.push({ v: v.name, at: n, k, steps: q && q.steps, one: q && q.one, min: q ? +T.tot(q, 1).toFixed(2) : null, best: best[k] == null ? null : best[k], osl: all.sl, oms: all.ms, vsteps: V.a.ok ? V.a.steps : null, back: V.a.back, sl: V.sl, ms: V.ms, top: Math.max(V.top, all.top) }); }
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(rows)); log(rows.length + ' 물음');
} catch (e) { log(e.stack); } end(); }, 2500);
