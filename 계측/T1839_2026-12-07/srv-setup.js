// T1839 덧붙임: FR-d1000 → 1,030 · ㉯ 묶음 줄 + 서버 env(T1826 ARM env 그대로) · 걷은 뒤 코드(/tmp/wt1839b)
const fs = require('fs');
const D = '/tmp/t1839s/ARM', f = D + '/progress.json', p = JSON.parse(fs.readFileSync(f));
const ref = JSON.parse(fs.readFileSync('/tmp/t1826s/ARM/progress.json')).env;
p.dir = D; p.tag = 'arm'; p.days = 1030; p.cuts = [250, 500, 730, 852, 926, 963, 1000]; p.ck = 1000; p.tries = 0; p.done = false; delete p.ended;
p.segs = p.segs.filter((s) => s.to <= 1000);
const e = Object.assign({}, ref); e.NODE_OPTIONS = '--require /tmp/wt1839b/scripts/server-baseline-check.js --require /home/user/Mini/계측/T1826_2026-12-07/t1826-srv-obs.cjs';
p.env = e; fs.writeFileSync(f, JSON.stringify(p, null, 1)); console.log(JSON.stringify(e));
