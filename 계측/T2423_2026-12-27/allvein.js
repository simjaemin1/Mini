#!/usr/bin/env node
// T2423 — 온 마을 자리표(T2412 fastvil.js 의 자리 · 물음 그대로) + 가장 빠른 칸까지의 갈래 · 마을 가운데 둘레까지 넓힌 가장 빠른 분.
//   node --experimental-sqlite allvein.js <세계 db> <날> <낼 json> [몫/몫수]   (앞 = T2423_ALL_VEIN=0 · 표 = cmp23.py 앞 뒤)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), M = require('module'), ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), [DB, DAYN, OUT, SH] = process.argv.slice(2), [SI, SK] = (SH || '0/1').split('/').map(Number), NEED = +process.env.NEED || 1;
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2423v-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const ZF = path.join(ROOT, 'server/zone.js'), c0 = M.prototype._compile; M.prototype._compile = function (s, f) { return c0.call(this, f === ZF ? s + '\nglobalThis.__T = { ans: _t2412Ans, goal: _t2358VeinGoal, tot: _t2412Total };' : s, f); };
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(ZF).__testBind(), TR = require(path.join(ROOT, 'server/terrain')), got = [], cc = (t) => t * 32 + 16, T = globalThis.__T;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const end = () => { for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(() => { try {
  H.players.set('s1', g); const { DatabaseSync } = require('node:sqlite'), db = new DatabaseSync(TMP), st = db.prepare('select item from village_requests where vid=? and filled<qty');
  const free = (tx, ty) => { for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !H.isTerrainBlockedLocal(cc(tx + dx), cc(ty + dy))) return [tx + dx, ty + dy]; return null; };
  const ask = (kind, item, vid) => { H._t2262Last.clear(); H._t2262Stat.sliceMax = 0; const m0 = got.length, n = kind === 'ores' ? Object.fromEntries(item.split(',').map((k) => [k, NEED])) : NEED; H._t2262Ask(g, { kind, item, vid, n }); let t = 0, sl = 0; while (H._t2262Q.length) { sl++; const h = process.hrtime(); H._t2262Tick(2); const e = process.hrtime(h); t += e[0] * 1e3 + e[1] / 1e6; } return { a: got.slice(m0).filter((m) => m.type === 'reach_hint').pop() || {}, sl, ms: +t.toFixed(1), top: +H._t2262Stat.sliceMax.toFixed(1) }; };
  const vein = (tx, ty) => { let b = null; for (const e of TR.oreCandidatesAt('hanbando', cc(tx), cc(ty))) if (!b || e.p > b.p) b = e; return b ? b.o.name || b.o.center.join() : ''; };
  const back = (v, x, y) => Math.hypot(x - v.cx, y - v.cy) / 120;   // 덤: 캐고 마을 가운데로 돌아오는 분(곧은 줄 · 1분 120걸음)
  const all = (c, items, R, v) => { const S = H._t2262Open(cc(c[0]), cc(c[1]), true, R, null), G = items.map((k) => [k, T.goal(k)]), best = {}; S.goal = (x, y) => { const d = S.dist[(y - S.oy) * S.N + (x - S.ox)]; for (const [k, q] of G) if (q(x, y)) { const a = T.ans(g, k, x, y, d, 0); if (a) { const t = T.tot(a, NEED), o = best[k]; if (!o || t < o.min) best[k] = { min: +t.toFixed(2), steps: a.steps, one: a.one, x, y, rt: o ? o.rt : Infinity }; const z = t + back(v, x, y); if (z < best[k].rt) best[k].rt = z; } } return null; }; H._t2262Run(S, Infinity); return best; };
  const rows = [], V = H.SimVillages.clientVillages().map((v) => [v, [...new Set(st.all(v.id).map((r) => r.item).filter((k) => /^ore(_|$)|_ore$/.test(k)))].sort()]).filter((q) => q[1].length);
  for (const [v, it] of V.filter((_, i) => i % SK === SI)) {
    const spots = [['가운데', 0, 0]]; for (const d of [40, 80]) for (const [n, a, b] of [['동', 1, 0], ['남', 0, 1], ['서', -1, 0], ['북', 0, -1]]) spots.push([n + d, a * d, b * d]);
    for (const [n, dx, dy] of spots) {
      const f = free(v.cx + dx, v.cy + dy); if (!f) continue; g.x = cc(f[0]); g.y = cc(f[1]);
      const Q = ask('ores', it.join(','), v.id), best = process.env.BEST === '0' ? {} : all(f, it, 155, v);
      for (const k of it) { const q = (Q.a.list || {})[k], W = ask('vein', k, v.id), b = best[k], ex = W.a.ex == null ? null : [Math.floor(W.a.ex / 32), Math.floor(W.a.ey / 32)];
        rows.push({ v: v.name, at: n, k, steps: q && q.steps, one: q && q.one, min: q ? +T.tot(q, NEED).toFixed(2) : null, best: b ? b.min : null, bsteps: b && b.steps, bone: b && b.one, rt: b ? +b.rt.toFixed(2) : null, art: q && ex ? +(T.tot(q, NEED) + back(v, ex[0], ex[1])).toFixed(2) : null, same: !!(b && ex && vein(b.x, b.y) === vein(ex[0], ex[1])), air: ex ? Math.round(Math.hypot(ex[0] - f[0], ex[1] - f[1])) : null, osl: Q.sl, oms: Q.ms, vsteps: W.a.ok ? W.a.steps : null, back: W.a.back, sl: W.sl, ms: W.ms, top: Math.max(W.top, Q.top) }); }
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(rows)); log(rows.length + ' 물음');
} catch (e) { log(e.stack); } end(); }, 2500);
