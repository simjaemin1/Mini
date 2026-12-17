// T2099 관찰기(읽기만 · 값 무변): server-baseline-check 존에 프리로드 — 장부 scanDay 를 감싸 날 100 마다 마을 단면(사람 · 집 · K · 허기 · 곡식 곳간 · 곡식 값 · 농부 · 떠남 누계)을,
//   날 401 ~ 800 엔 날마다 "사람을 붙드는 문" 셈(사람 ≥ 집 × 0.98 → 집 · 사람 ≥ K × 0.98 → K · 둘 다 아니면 열림)을 마을-날로 센다. 출력 T2099_OBS(JSON · 날 100 마다 덮어씀).
'use strict';
const OUT = process.env.T2099_OBS; if (!OUT) return;
const fs = require('fs'), path = require('path');
const Ev = require(path.join(__dirname, '../../server/events.js'));
const A = { snaps: {}, gate: { house: 0, K: 0, both: 0, open: 0 }, gateBy: {}, from: 401 };
const GR = ['food', 'wheat', 'rice', 'barley'];
const snap = (V) => V.map((v) => { const s = v.storage || {}; const d = v._dpDebug || {};
  return { name: v.name, n: (v.npcs || []).length, housing: +(+v.housing || 0).toFixed(1), K: d.K != null ? +(+d.K).toFixed(1) : null, hunger: d.hunger != null ? +(+d.hunger).toFixed(3) : null,
    grain: +GR.reduce((a, k) => a + (+s[k] || 0), 0).toFixed(1), food: +(+s.food || 0).toFixed(1), pFood: v._priceCache ? +(+v._priceCache.food || 0).toFixed(4) : null,
    farmer: (v.counts && v.counts.farmer) || 0, emig: +(v._emigTot || 0), dead: v._deadTot || 0, fd: v._fdDeadTot || 0, expand: v.expansions || 0 }; });
const mk = Ev.createLedger;
Ev.createLedger = function () {
  const L = mk.apply(this, arguments); const sd = L.scanDay;
  L.scanDay = function (world, day) {
    const r = sd.apply(this, arguments);
    try { const V = world.villages || []; const d = day | 0;
      if (d >= A.from) for (const v of V) { const n = (v.npcs || []).length, h = +v.housing || 0, K = v._dpDebug ? +v._dpDebug.K : NaN; const hb = h > 0 && n >= h * 0.98, kb = K > 0 && n >= K * 0.98;
        const g = hb && kb ? 'both' : hb ? 'house' : kb ? 'K' : 'open'; A.gate[g]++; const o = A.gateBy[v.name] || (A.gateBy[v.name] = { house: 0, K: 0, both: 0, open: 0 }); o[g]++; }
      if (d % 100 === 0 || d === 1) { A.snaps[d] = snap(V); fs.writeFileSync(OUT, JSON.stringify(A)); }
    } catch (e) { try { fs.appendFileSync(OUT + '.err', String(e.stack) + '\n'); } catch (x) {} }
    return r;
  };
  return L;
};
