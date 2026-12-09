'use strict';
// T1619 랩 계측기 — t17-metrics 의 econV2.tickWorldV2 를 감싸 날마다 마을별 n · 곳간 fe · 굶어 죽음 누계 fd · 문턱 곳간 q · 문 몫 r 을 적는다(읽기만 · 제품 무변).
//   쓰는 법: NODE_OPTIONS="--require <이 파일>" T1619_LAB_OUT=<파일.json> node scripts/t17-metrics.js 800 1020
const path = require('path'), fs = require('fs');
const OUT = process.env.T1619_LAB_OUT; if (!OUT) return;
const ROOT = process.cwd();
const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2.js')), E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
const rec = { vil: null, days: [] }; const r1 = (x) => Math.round(x * 10) / 10;
const g = V2.tickWorldV2;
V2.tickWorldV2 = function (world) {
  const o = g.apply(this, arguments);
  try {
    const vs = world.villages; if (!rec.vil) rec.vil = vs.map((v) => v.name);
    const V = { n: [], fe: [], fd: [], q: [], r: [] };
    for (const v of vs) { V.n.push((v.npcs || []).length); V.fe.push(r1(E.totalFoodEquivalent(v))); V.fd.push(v._fdDeadTot || 0); V.q.push(v._t1452 && v._t1452.t19 ? r1(v._t1452.t19.q) : null); V.r.push(typeof v._t1306R === 'number' ? Math.round(v._t1306R * 1000) / 1000 : null); }
    rec.days.push({ d: world.day, V });
  } catch (e) { rec.err = String(e && e.stack).slice(0, 400); }
  return o;
};
process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} });
