// T1764 replay hook — logs hunt crediting calls (read-only wrappers)
const fs = require('fs'), path = require('path');
const OUT = process.env.T1764_HH || '/tmp/hh.jsonl';
const R = '/home/user/Mini';
const log = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
let n = 0;
const E = require(path.join(R, 'sim/economy-sim.js'));
for (const k of ['huntActOn', 'huntToGranary', 'huntDemandLeft']) { const f = E[k]; if (typeof f !== 'function') { log({ miss: k }); continue; }
  E[k] = function (...a) { const r = f.apply(this, a); if (n++ < 4000) log({ k, vid: a[0] && (a[0].id ?? a[0].name), w: !!(a[0] && a[0]._world), item: a[1], u: a[2], r, day: a[0] && a[0].day }); return r; }; }
const A = require(path.join(R, 'server/animals.js'));
const d0 = A.dropsOf; A.dropsOf = function (...a) { const r = d0.apply(this, a); if (n++ < 4000) log({ k: 'dropsOf', a, r }); return r; };
log({ start: Date.now() });
