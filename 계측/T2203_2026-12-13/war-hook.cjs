// T2203 덧 — 싸움 죽음이 느는 까닭: econ 날마다 세계 전사 · 사냥꾼 · 사람 합(값 무변 · 읽기만) → `T2203_WAR`.<pid>.json
//   선포 · 전투 · 사상은 존 로그 `⚔️ 전쟁 day` 줄에서(run.sh 가 판 폴더를 지우기 전에 뽑아 둔다).
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.T2203_WAR; if (!OUT) return;
let V = null, last = -1; const D = {};
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    let war = 0, hunt = 0, N = 0, warDead = 0;
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; const c = v.counts || {}; war += c.warrior || 0; hunt += c.hunter || 0; N += v.npcs ? v.npcs.length : 0; warDead += v._warDeadTot || 0; }
    let w = {}; try { const S = V.__t1440 && V.__t1440.state(); if (S && S.war) w = S.war.stats() || {}; } catch (e) {}
    D[ed] = [N, war, hunt, warDead, w.decl, w.battle, w.cas];   // 뒤 셋 = 존 로그 ⚔️ 줄과 같은 전쟁 누계(로그가 잘려도 남게)
    if (ed % 25 === 0 || ed >= 395) dump();
  } catch (e) { D.err = String(e && e.message); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: ['N', 'warrior', 'hunter', 'warDeadTot', 'decl', 'battle', 'cas'], days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
