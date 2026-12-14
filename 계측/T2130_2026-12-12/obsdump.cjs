// T2130 한 번 덤프(읽기만) — 마을마다 사람 · 농부 · 밭 · 심긴(_crop 열쇠) · 묵은 · 논/밭 · 작물 갈래 · _crop 열쇠 중 _farmSet 밖 · 오늘 달
const fs = require('fs'); const OUT = process.env.DUMP_OUT;
if (OUT && /zone\.js$/.test(String(process.argv[1] || ''))) {
  const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
  let n = 0; const iv = setInterval(() => {
    const V = find(/[\\/]server[\\/]villages\.js$/); if (!V || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
    if (++n < 30) return; clearInterval(iv);
    let C = null; try { C = require(require('path').resolve('server/crops.js')); } catch (e) {}
    const rows = []; for (const x of st.villages) { const e = x.econ || {}; let pl = 0, un = 0, out = 0, dry = 0; const kinds = {};
      for (const k of (x._farmSet || [])) { if (x._crop && x._crop.has(k)) { pl++; const c = x._crop.get(k).c; kinds[c] = (kinds[c] | 0) + 1; } else un++; if (x._drySet && x._drySet.has(k)) dry++; }
      if (x._crop) for (const k of x._crop.keys()) if (!x._farmSet.has(k)) out++;
      rows.push({ name: x.name, pop: (e.npcs || []).length, farmers: (e.counts && e.counts.farmer) || 0, bodies: (x.npcPids || []).length, farm: x._farmSet ? x._farmSet.size : 0, crop: x._crop ? x._crop.size : 0, planted: pl, unplanted: un, cropOutside: out, dry, kinds }); }
    fs.writeFileSync(OUT, JSON.stringify({ day: st.world.day, month: C && C.monthOf ? C.monthOf(st.world.day) : null, rows }, null, 0)); console.log('[T2130 덤프] 씀');
  }, 2000);
}
