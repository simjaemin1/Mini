'use strict';
// (@regress 없음 — 러너 밖 · T1659 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1659-eat.js — 마을마다 먹은 것(군별 · `_foodEaten` 누계) · 어부 수(날마다) ===
//   쓰는 법: T1659_PROBE=<폴더> T1659_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1659-eat.js …" node scripts/server-baseline-check.js --make … --vclock
//   → <폴더>/eat-<팔>-<시드>.json  { arm, seed, lastDay, vil: { 이름: { eat: { 군: 열량 단위 누계 }, fisher: [날마다 어부 수], pop: [날마다] } } }
//   ⚠env `T1659_PROBE` 가 없거나 아이 존(`T577_SEED` · argv[1] = server/zone.js)이 아니면 아무것도 안 건다.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1659_PROBE && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1659_PROBE, ARM = process.env.T1659_ARM || 'x', SEED = process.env.T577_SEED;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(DIR, `eat-${ARM}-${SEED}.json`);
const E = require(path.join(ROOT, 'sim', 'economy-sim'));
const vil = {}; let lastDay = 0, err = null;
function save() {
  let reach = null; try { const V = global.__T1610P && global.__T1610P.V; if (V && V.t1659Stat) reach = V.t1659Stat(); } catch (e) {}   // 팔 reach 의 마을별 쓴 물(거리 · 왕복) — lib-t1610-probe 가 잡아 둔 villages 모듈에서
  let t1217 = null; try { const V = global.__T1610P && global.__T1610P.V; if (V && V.t1217Stat) t1217 = V.t1217Stat(); } catch (e) {}   // T1676: 멈춤 문의 h* 표본(samples · t1676)
  try { fs.writeFileSync(OUT, JSON.stringify({ arm: ARM, seed: +SEED, lastDay, err, vil, reach, t1217 })); } catch (e) {}
}
const _t = E.tickVillage;
E.tickVillage = function (v, day) {
  const r = _t.apply(this, arguments);
  try {
    const k = v.name || String(v.id), V = vil[k] || (vil[k] = { eat: {}, fisher: [], pop: [] });
    const fe = v._foodEaten || {}; for (const g in fe) if (fe[g] > 0) V.eat[g] = +((V.eat[g] || 0) + fe[g]).toFixed(4);
    const ns = v.npcs || []; let f = 0; for (const n of ns) if (n && n.currentJob === 'fisher') f++;
    V.fisher[day] = f; V.pop[day] = ns.length;
    if (day !== lastDay) { lastDay = day; if (day % 20 === 0) save(); }
  } catch (e) { err = err || String(e && e.stack || e).slice(0, 300); }
  return r;
};
process.on('exit', save);
