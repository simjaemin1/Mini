// T2295 — 새로 난 사람 · 출생 식 항 관찰기(값 무변 · 읽기만). root-hook(T2279) 곁에 NODE_OPTIONS --require.
//   econ 날마다 마을마다: 새 사람(처음 보는 객체) 나이 · 직업 · _dpDebug 의 logi · prestige · 자연사 기대 _natExp · _dPAccum · 끌려온 표지.
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.T2295_OUT; if (!OUT) return;
const MROOT = process.env.T2295_ROOT || ROOT;
let V = null, last = -1, first = true; const D = {}; const SEEN = new WeakSet();
const r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
function step() {
  try {
    if (!V) { const k = path.join(MROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue;
      const nb = []; let draft = 0, ageSum = 0, child = 0;
      for (const p of (v.npcs || [])) { if (p._warDraft) draft++; ageSum += +p.age || 0; if ((+p.age || 0) < 16) child++;
        if (!SEEN.has(p)) { SEEN.add(p); if (!first) nb.push([r3(p.age), p.currentJob, p._captive ? 1 : 0, p._born == null ? null : p._born]); } }
      const dd = v._dpDebug || {};
      row[vil.name] = { nb, logi: dd.logi, pres: dd.prestige, nat: r3(v._natExp), acc: r3(v._dPAccum), draft, ageMean: r3(v.npcs && v.npcs.length ? ageSum / v.npcs.length : 0), child };
    }
    if (first) { row._seg0 = 1; first = false; }
    D[ed] = row; last = ed;
    if (ed % 25 === 0) dump();
  } catch (e) { D._err = String(e && e.stack || e).slice(0, 400); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify(D)); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', () => { step(); dump(); });
