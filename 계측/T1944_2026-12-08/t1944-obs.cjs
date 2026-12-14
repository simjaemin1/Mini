// (@regress 없음 — 계측 관찰기 · 러너 밖 · T1944 · 제품 무접촉) — 서버 판(t1308 · t577 아이). NODE_OPTIONS 에 `--require`.
//   T1944_OUT = 줄 파일(jsonl · 날마다 한 줄). 서버 장부 `scanDay` 문 앞에서(t1331 탐침과 같은 문) 마을마다
//   [이름, 사람, 곳간 날치×100(totalFoodEquivalent ÷ (N × 하루치)), {일: 사람}] 을 적는다.
//   T1944_FAKE=rice — 첫 줄 날 머리에 쌀이 가장 많은 곳간 하나에서 쌀 −40 한 번(흔들림 띠 · T1884 가짜 일 그대로).
'use strict';
const OUT = process.env.T1944_OUT;
if (OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = path.join(__dirname, '..', '..');
  const FAKE = process.env.T1944_FAKE || '';
  let last = -1, fakeDone = !FAKE;
  const Ev = require(path.join(ROOT, 'server', 'events'));
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments);
    const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try {
        const d = day | 0;
        if (d !== last) { last = d; fs.appendFileSync(OUT, JSON.stringify(snap(d)) + '\n'); }
      } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ d: day, err: String(e && e.message) }) + '\n'); } catch (x) {} }
      return sd.apply(this, arguments);
    };
    return L;
  };
  function snap(d) {
    const V = require(path.join(ROOT, 'server', 'villages'));
    const E = require(path.join(ROOT, 'sim', 'economy-sim'));
    const vils = (V.__t740().villages || []).filter((v) => v.econ);
    const o = { d, t: process.uptime(), cpu: process.cpuUsage(), vil: [] };
    if (!fakeDone) {
      fakeDone = true; let best = null;
      for (const v of vils) if ((v.econ.npcs || []).length && (!best || (v.econ.storage.rice || 0) > (best.econ.storage.rice || 0))) best = v;
      if (best) { const b0 = best.econ.storage.rice || 0; best.econ.storage.rice = Math.max(0, b0 - 40); o.fake = { village: best.name, before: b0, after: best.econ.storage.rice }; }
    }
    const U = E.DAILY_FOOD_CONSUMPTION || 1;
    for (const v of vils) {
      const e = v.econ, N = (e.npcs || []).length, c = {};
      for (const n of (e.npcs || [])) { const j = n.currentJob || '?'; c[j] = (c[j] || 0) + 1; }
      o.vil.push([v.name, N, N > 0 ? Math.round(E.totalFoodEquivalent(e) / (N * U) * 100) : 0, c]);
    }
    return o;
  }
}
