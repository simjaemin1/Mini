'use strict';
// T1927 메모리 안 글자 훅(제품 0 · NODE_OPTIONS 맨 앞 · 존 아이만):
//   ① 털 것 순위 — `_t1469Move` 가 자리를 고른 뒤 `_t1404Rich`(빼기 없음) 차례를 `globalThis.__t1927Rank` 로 넘김(언제나 · 읽기만)
//   ② `T1927_SPARE=1` 일 때만(㉱ᵈ): 약탈에서 진 캐러밴의 행상을 마을 사람 줄에서 빼는 줄 셋을 건너뜀(짐 전손 · 캐러밴 끝 그대로 · 행상은 집 줄에 남음)
//      economy-sim-v2.js `_raidOut` `_xzKillT(c, c.from);` · `_raidIn` `killTrader(c, c.from);` · 도착 존 `if (r.traderDead) { killTrader(c, c.from); return; }`
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'), Module = require('module');
const LOG = (process.env.T577_OUT || '/tmp/t1927') + '.t1927.json';
const R = { compiled: [], spared: [], ranks: [] };
const save = () => { try { fs.writeFileSync(LOG, JSON.stringify(R)); } catch (_) {} };
process.on('exit', save);
setInterval(save, 60000).unref();
globalThis.__t1927Rank = (g, camp, L, day) => {
  try {
    const d = (v) => Math.round(Math.hypot(v.ccx - camp.cx, v.ccy - camp.cy));
    let best = null; for (let i = 0; i < L.length; i++) { const x = d(L[i].v); if (!best || x < best.dist) best = { i, dist: x }; }
    R.ranks.push({ day, gid: g.id, from: [g.camp.cx, g.camp.cy], camp: [camp.cx, camp.cy], n: L.length,
      top: L.slice(0, 6).map((o) => [o.v.name, Math.round(o.a), d(o.v)]), near: best ? { rank: best.i + 1, name: L[best.i].v.name, loot: Math.round(L[best.i].a), dist: best.dist } : null });
  } catch (e) { R.ranks.push({ err: String(e).slice(0, 200) }); }
};
globalThis.__t1927Spare = (c, where) => { c._done = true; c._abandoned = true; R.spared.push([c.id, c.from && c.from.name, c.escort | 0, where]); };
const SPARE = process.env.T1927_SPARE === '1';
const _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  const rep = (a, b) => { const n = content.split(a).length - 1; R.compiled.push([filename.split('/').slice(-2).join('/'), a.slice(0, 40), n]); if (n === 1) content = content.replace(a, b); };
  if (/[\\/]server[\\/]bandits\.js$/.test(filename)) {
    rep('  if (!camp) { st.none++; return false; }\n  const from = { cx: g.camp.cx, cy: g.camp.cy };',
        '  if (!camp) { st.none++; return false; }\n  if (globalThis.__t1927Rank) globalThis.__t1927Rank(g, camp, _t1404Rich(g.camp.cx, g.camp.cy, null), day);\n  const from = { cx: g.camp.cx, cy: g.camp.cy };');
  }
  if (SPARE && /[\\/]sim[\\/]economy-sim-v2\.js$/.test(filename)) {
    rep('          _xzKillT(c, c.from);', '          globalThis.__t1927Spare(c, "out");');
    rep('            killTrader(c, c.from);', '            globalThis.__t1927Spare(c, "in");');
    rep('  if (r.traderDead) { killTrader(c, c.from); return; }', '  if (r.traderDead) { globalThis.__t1927Spare(c, "xz"); return; }');
  }
  return _c.call(this, content, filename);
};
