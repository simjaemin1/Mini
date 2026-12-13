require('/root/t2103/shift-hook.cjs');
require('/root/t2103/warm-hook.cjs');
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'); const M = require('module'), L = M._load;
  M._load = function (req) { const r = L.apply(this, arguments);
    try { if (/villages(\.js)?$/.test(req) && r && typeof r.t2159Stat === 'function' && !r.__w7) { r.__w7 = true; let last = null;
      setInterval(() => { const s = r.t2159Stat(); const k = JSON.stringify(s); if (k !== last) { last = k; fs.appendFileSync('/root/t2103/cur/t2159stat.jsonl', JSON.stringify(Object.assign({ t: Date.now() }, s)) + '\n'); } }, 1000).unref(); } } catch (e) {}
    return r; };
}
