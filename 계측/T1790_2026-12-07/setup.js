// node setup.js <ARM> <days> <cuts csv> <portbase> [extra env k=v ...]
const fs = require('fs'); const [arm, days, cuts, port, ...ex] = process.argv.slice(2);
const D = '/tmp/t1790/' + arm, f = D + '/progress.json', p = JSON.parse(fs.readFileSync(f));
p.dir = D; p.tag = arm.toLowerCase(); p.days = +days; p.cuts = cuts.split(',').map(Number); p.ck = 1000; p.tries = 0; p.done = false; delete p.ended;
p.segs = p.segs.filter((s) => s.to <= 1000);
const e = p.env; e.NODE_OPTIONS = '--require /home/user/Mini/scripts/server-baseline-check.js --require /tmp/t1790/obs/t1738-obs-wrap.cjs'; e.T1738_OBS = '/tmp/t1790/obs/t1696-bronze-observe.cjs'; e.T1738_DAILY = '1'; e.T577_PORT_BASE = port; delete e.T1708_ORE_DEMAND;
for (const kv of ex) { const [k, v] = kv.split('='); e[k] = v; }
fs.writeFileSync(f, JSON.stringify(p, null, 1)); console.log(arm, JSON.stringify(e));
