'use strict';
// T2439 계측(제품 무변) — 실제 시계 존에 얹어 15초마다 마을 51곳의 짓는 집(`vil._site`)이 지금 단계에 모자란 재료를 적는다(읽기만).
//   줄 = { t: 켠 뒤 초, d: econ 날, n: 마을 수, s: { 마을 id: [단계, { 재료: 모자란 양 }] } } — 짓는 것이 없으면 칸이 없다. T2439_SITE=<파일>
const F = process.env.T2439_SITE;
if (F) { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), t0 = Date.now();
  setInterval(() => { try { const V = require.cache[require.resolve(path.join(R, 'server', 'villages.js'))]; if (!V || !V.loaded || !V.exports.villageByDbId) return; const E = require(path.join(R, 'sim', 'economy-sim.js')), s = {}; let d = null, n = 0;
    for (let id = 1; id <= 80; id++) { const v = V.exports.villageByDbId(id); if (!v) continue; n++; const x = v._site; if (d == null) { const q = V.exports.villageViewSrc(id); d = q && q.day; } if (!x) continue;
      const need = E.hutEconStage(x.stage | 0) || {}, l = {}; for (const k in need) { const z = need[k] - (+((x.mat || {})[k]) || 0); if (z > 1e-6) l[k] = +z.toFixed(2); } s[id] = [x.stage | 0, l]; }
    if (n) fs.appendFileSync(F, JSON.stringify({ t: Math.round((Date.now() - t0) / 1000), d, n, s }) + '\n'); } catch (e) { fs.appendFileSync(F, JSON.stringify({ err: String(e && e.stack).slice(0, 300) }) + '\n'); } }, 15000).unref(); }
