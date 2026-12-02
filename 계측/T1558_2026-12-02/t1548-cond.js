'use strict';
// t1548-cond.js <덤프…> — 저장 날 마감 덤프에서 "그 순간 세계에 있던 조건"을 센다(읽기만): 캐러밴 몸 · 걷는 몸 줄(bodyExits) · 전쟁 몸 · 길 일 · 사냥꾼 짐 · 다리 …
const fs = require('fs');
const EMPTY = 'da39a3ee5e6b';
for (const f of process.argv.slice(2)) {
  const D = JSON.parse(fs.readFileSync(f, 'utf8'));
  const cnt = (re, grp) => { const s = new Set(); for (const k of Object.keys(D)) { const m = re.exec(k); if (m) s.add(m[grp || 1]); } return s.size; };
  const jobs = {}; for (const k of Object.keys(D)) { const m = /^P\[([^\]]+)\]\.simJob$/.exec(k); if (m) jobs[D[k]] = (jobs[D[k]] || 0) + 1; }
  const hunters = new Set(); for (const k of Object.keys(D)) { const m = /^P\[([^\]]+)\]\.simJob$/.exec(k); if (m && D[k] === 'shunter') hunters.add(m[1]); }
  let bag = 0, bud = 0; for (const h of hunters) { const b = D[`P[${h}]._bag`]; if (b !== undefined && b !== EMPTY && b !== 'n') bag++; const u = D[`P[${h}]._huntBud`]; if (u !== undefined && u !== 'n' && u !== 'd0') bud++; }
  let carry = 0; for (const k of Object.keys(D)) { if (/^P\[[^\]]+\]\._t1181Haul$/.test(k) && D[k] !== 'n') carry++; }
  const exitCat = {}; for (const k of Object.keys(D)) { const m = /^S\.bodyExits\[[^\]]+\]\.cat$/.exec(k); if (m) exitCat[D[k]] = (exitCat[D[k]] || 0) + 1; }
  const cph = {}; for (const k of Object.keys(D)) { const m = /^S\.caravanBodies\[[^\]]+\]\.phase$/.exec(k); if (m) cph[D[k]] = (cph[D[k]] || 0) + 1; }
  console.log(JSON.stringify({ f: f.split('/').pop(), 몸: cnt(/^P\[([^\]]+)\]\.pid$/), 직업: jobs, 사냥꾼짐있음: bag, 사냥꾼예산: bud, 운반짐몸: carry, 캐러밴몸: cnt(/^S\.caravanBodies\[([^\]]+)\]\.pid$/), 캐러밴단계: cph, 걷는몸줄: cnt(/^S\.bodyExits\[([^\]]+)\]\.pid$/), 걷는몸갈래: exitCat, 전쟁몸: cnt(/^S\.warBodies\[([^\]]+)\]\./), 길일: cnt(/^S\._walkJobs\[([^\]]+)\]/), 걸음캐시: cnt(/^S\.walkCache\[([^\]]+)\]\./), 경로캐시: cnt(/^S\.routeCache\[([^\]]+)\]\[/) }));
}
