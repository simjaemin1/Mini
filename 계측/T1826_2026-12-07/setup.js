// node setup.js <ARM> <portbase> [k=v ...] — T1826 서버 겨울 줄(FR-d1000 → 1,125 · 마디 45날)
const fs = require('fs'); const [arm, port, ...ex] = process.argv.slice(2);
const D = '/tmp/t1826s/' + arm, f = D + '/progress.json', p = JSON.parse(fs.readFileSync(f));
p.dir = D; p.tag = arm.toLowerCase(); p.days = 1125; p.cuts = [250, 500, 730, 852, 926, 963, 1000, 1045, 1090]; p.ck = 1000; p.tries = 0; p.done = false; delete p.ended;
p.segs = p.segs.filter((s) => s.to <= 1000);
const e = p.env; e.NODE_OPTIONS = '--require /tmp/wt1826/scripts/server-baseline-check.js --require /home/user/Mini/계측/T1826_2026-12-07/t1826-srv-obs.cjs'; delete e.T1738_OBS; delete e.T1738_DAILY; e.T577_PORT_BASE = port;
const K2 = { T1769_K_FOOD_MARG: '1', T1769_BIRTH_IN_K: '1', T1783_K_FIELD_FULL: '1' }; Object.assign(e, K2);
for (const kv of ex) { const [k, v] = kv.split('='); e[k] = v; }
fs.writeFileSync(f, JSON.stringify(p, null, 1)); console.log(arm, JSON.stringify(e));
