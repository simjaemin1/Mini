'use strict';
// === 계측/T1518_2026-12-03/t1518-observe.js (덧붙임 둘 · 12-03) — 서버 판 곁 관찰기(읽기만 · 세계 무변 · T1483 관찰기 꼴) ===
//   쓰는 법: T1518_OBS=<폴더> T1518_ARM=<팔> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js --make … --vclock
//   한 곳을 감싼다(인자 · 돌려주는 값 그대로): econ `tickVillage` — 날이 바뀌는 순간 앞 날을 마을마다 센다.
//   날 칸: 인구 · 마을 · 빈 마을 · 나무꾼 · 나무꾼 0 마을-날 · 땔감 모자란 마을-날(충당률 < 0.999 — T1483 자 그대로) · 충당률 합 · 행복 · 건강 · econ 죽음(누계 차)
//          + 서버 집 안 몸 셈(`villages.t1518Stat` — 켬 팔만 찬다 · 누계를 그대로 적는다).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1518_OBS; if (!DIR) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1518_ARM || 'x', SEED = process.env.T577_SEED;
const OUT = path.join(DIR, `obs-${ARM}-${SEED}.json`);
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const rec = { seed: +SEED, arm: ARM, env: { T1518_FUEL_COLD: process.env.T1518_FUEL_COLD || null, T325_WOOD_ACT: process.env.T325_WOOD_ACT || null, T1516_BODY_FIRST: process.env.T1516_BODY_FIRST || null, T1499_VCLOCK_WALK: process.env.T1499_VCLOCK_WALK || null },
  lastDay: 0, winEmpty: {}, err: null, days: [], vlast: null };
let last = -1, VIL = null;
const prevDead = new Map();
function vils() { if (!VIL) VIL = require(path.join(ROOT, 'server', 'villages')); return VIL.__labProbe._t569Probe.setup().villages || []; }
function daily(day) {
  const G = { day, pop: 0, vills: 0, empty: 0, lj: 0, noLJ: 0, fuelShort: 0, fuelCov: 0, nv: 0, happy: 0, health: 0, dead: 0 };
  const VL = [];
  for (const vil of vils()) {
    const e = vil.econ; if (!e) continue;
    const n = (e.npcs || []).length, c = e.counts || {};
    G.vills++;
    const dead = e._deadTot || 0, dp = prevDead.has(vil.name) ? prevDead.get(vil.name) : dead; prevDead.set(vil.name, dead);
    G.dead += Math.max(0, dead - dp);
    if (n <= 0) { G.empty++; if (day >= 275 && day <= 364) rec.winEmpty[vil.name] = 1; VL.push([vil.name, 0, 0, 1, 0]); continue; }   // ★[덧붙임 둘] 첫 겨울(12 · 1 · 2월 = 게임날 275~364 — crops.monthOf) 에 한 번이라도 빈 마을 이름
    const lj = c.lumberjack || 0, fc = (e._fuelCov === undefined ? 1 : e._fuelCov), ls = e.lastStats || {};
    G.nv++; G.pop += n; G.lj += lj; if (lj === 0) G.noLJ++; if (fc < 0.999) G.fuelShort++; G.fuelCov += fc;
    G.happy += +ls.happiness || 0; G.health += +ls.health || 0;
    VL.push([vil.name, n, lj, +fc.toFixed(3), +(+ls.happiness || 0).toFixed(3)]);
  }
  const S = VIL && VIL.t1518Stat; if (S) G.t1518 = Object.assign({}, S);
  rec.days.push(G); rec.vlast = VL;
}
function write() { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== last) {
    if (last > 0) { try { daily(last); } catch (e) { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); } if (last % 50 === 0) write(); }
    last = day; rec.lastDay = day;
  }
  return _t.apply(this, arguments);
};
process.on('exit', () => { if (last > 0) { try { daily(last); } catch (e) {} } write(); });
