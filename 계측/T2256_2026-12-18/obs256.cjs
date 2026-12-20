// obs256.cjs — T2256 관찰기(값 무변 · 존만): 나무 곁일 몸 하루를 마을 · 날마다 — 부른 몸 · 고름 · 못 닿음 · 아직 · 현장 없음 · 닿음 · 걸은 ms · 다 참 · 빈 칸 · 벰 · kg
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), Module = require('module'); const OUT = process.env.T2256_OUT || '/tmp/t2256/obs.jsonl';
const H = [
  ['function _t2154Step(vil, npc, now, day, job) {', (a) => a + " if (job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'step', now);"],
  ['_t2154St.reachWait++;', (a) => a + " if (job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'wait', now);"],
  ['_t2154St.unreach++;', (a) => a + " if (job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'unreach', now);"],
  ['if (!best) { _t2154St.none++;', (a) => "if (!best) { if (job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'none', now); _t2154St.none++;"],
  ['    S.site = best; _t2154St.walk[job]++;', (a) => a + " if (job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'walk', now);"],
  ['  { const el = Math.min(3000, now - (npc._t1422At || now)); npc._t1422At = now; if (job === \'lumberjack\') {', (a) => "  if (job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'at', now);\n" + a],
  ['_t2154St.wood.full++;', (a) => a + " if (global.__o256) global.__o256(vil, npc, 'full', now);"],
  ['_t2154St.empty[job]++;', (a) => a + " if (job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'empty', now);"],
  ['  if (loot) _t2154St.take[job]++;', (a) => a + " if (loot && job === 'lumberjack' && global.__o256) global.__o256(vil, npc, 'take', now, _m0);"],
];
const oc = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/[\\/]server[\\/]villages\.js$/.test(fn)) { const n = H.map(([a]) => src.split(a).length - 1); for (const [a, f] of H) src = src.split(a).join(f(a)); fs.appendFileSync(OUT, JSON.stringify({ hook: fn, n }) + '\n'); }
  return oc.call(this, src, fn); };
let D = {}; const go = new WeakMap(), seen = new WeakMap();
global.__o256 = (vil, npc, k, now, kg) => { const v = D[vil.name] || (D[vil.name] = { bodies: 0, step: 0, walk: 0, unreach: 0, wait: 0, none: 0, at: 0, walkMs: 0, full: 0, empty: 0, take: 0, kg: 0 });
  if (k === 'step') { v.step++; if (seen.get(npc) !== D) { seen.set(npc, D); v.bodies++; } return; }
  v[k]++;
  if (k === 'walk') go.set(npc, now);
  else if (k === 'at') { const t = go.get(npc); if (t != null) { v.walkMs += now - t; go.delete(npc); } else v.at--; }
  else if (k === 'take') v.kg += kg || 0; };
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let VV = null, lastD = -1;
setInterval(() => { try {
  if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551) return; const st = VV.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const d = st.world.day | 0; if (d === lastD) return;
  if (lastD >= 0) { for (const k in D) D[k].kg = Math.round(D[k].kg * 10) / 10; fs.appendFileSync(OUT, JSON.stringify({ day: lastD, dayMs: st.dayMs || null, v: D }) + '\n'); }
  lastD = d; D = {};
} catch (er) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.stack).slice(0, 300) }) + '\n'); } catch (e) {} } }, 250);
