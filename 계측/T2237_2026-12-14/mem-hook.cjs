'use strict';
// T2237 재기(제품 0): T2213 stat-hook(못 박은 시각 · 추위 셈 · T2176 저장 줄) + 10초마다 힙 · `__t2237` 셈(글자 다시 쓰기 hit · miss · 쥔 글자 누계)을 /root/t2103/cur/t2237.jsonl 에
require('/home/user/dist/계측/T2213_2026-12-13/stat-hook.cjs');
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'), F = '/root/t2103/cur/t2237.jsonl';
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
setInterval(() => {
  try { const V = find(/[\\/]server[\\/]villages\.js$/); const m = process.memoryUsage();
    fs.appendFileSync(F, JSON.stringify({ at: Date.now(), heap: Math.round(m.heapUsed / 1048576), ext: Math.round(m.external / 1048576), rss: Math.round(m.rss / 1048576), t2237: V && V.__t2237 ? V.__t2237.stat() : null }) + '\n'); } catch (e) {}
}, 10000).unref();
