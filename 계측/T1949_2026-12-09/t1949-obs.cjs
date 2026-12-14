// (@regress 없음 — 계측 관찰기 · 러너 밖 · T1949(T1944 관찰기 + 떠남 · 죽음 누계 · 센 가짜 일) · 제품 무접촉) — 서버 판(t1308 · t577 아이). NODE_OPTIONS 에 `--require`.
//   T1949_OUT = 줄 파일(jsonl · 날마다 한 줄). 서버 장부 `scanDay` 문 앞에서(t1331 탐침과 같은 문) 마을마다
//   [이름, 사람, 곳간 날치×100(totalFoodEquivalent ÷ (N × 하루치)), {일: 사람}, 떠남 누계, 죽음 누계, 굶어 죽음 누계] 을 적는다.
//   T1949_FAKE=half — 첫 줄 날 머리에 사람 50 넘는 마을 가운데 곳간 날치가 가장 낮은 곳의 먹을 것 절반을 한 번 뺀다(흔들림 띠 · PM 족보 1331).
'use strict';
const OUT = process.env.T1949_OUT;
if (OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = path.join(__dirname, '..', '..');
  const FAKE = process.env.T1949_FAKE || '';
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
    const U = E.DAILY_FOOD_CONSUMPTION || 1;
    if (!fakeDone) {   // ★[T1949] 센 가짜 일 = 사람 50 넘는 마을 가운데 곳간 날치가 가장 낮은 곳의 먹을 것(storageFoodPer > 0 인 칸) 절반을 한 번 뺀다
      fakeDone = true; let best = null, bd = Infinity;
      for (const v of vils) { const N = (v.econ.npcs || []).length; if (N <= 50) continue; const fd = E.totalFoodEquivalent(v.econ) / (N * U); if (fd < bd) { bd = fd; best = v; } }
      if (best) { const e = best.econ, f0 = E.totalFoodEquivalent(e), ks = [];
        for (const r of Object.keys(e.storage)) { if (!(e.storage[r] > 0) || !(E.storageFoodPer(e, r) > 0)) continue; e.storage[r] = e.storage[r] / 2; ks.push(r); }
        o.fake = { village: best.name, N: e.npcs.length, daysBefore: +bd.toFixed(1), feBefore: +f0.toFixed(1), feAfter: +E.totalFoodEquivalent(e).toFixed(1), keys: ks }; }
    }
    for (const v of vils) {
      const e = v.econ, N = (e.npcs || []).length, c = {};
      for (const n of (e.npcs || [])) { const j = n.currentJob || '?'; c[j] = (c[j] || 0) + 1; }
      o.vil.push([v.name, N, N > 0 ? Math.round(E.totalFoodEquivalent(e) / (N * U) * 100) : 0, c, e._emigTot || 0, e._deadTot || 0, e._fdDeadTot || 0]);   // + 떠남 · 죽음 · 굶어 죽음 누계
    }
    return o;
  }
}
