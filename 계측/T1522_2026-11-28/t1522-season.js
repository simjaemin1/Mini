'use strict';
// === 계측/T1522_2026-11-28/t1522-season.js — 서버 판 곁 관찰기(읽기만 · 세계 무변 · t1472-observe 꼴) ===
//   쓰는 법: T1522_SEA=<폴더> T1522_ARM=<팔> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js --make … --vclock
//   날마다(econ `tickVillage` 가 날을 바꾸는 순간 앞 날을 적는다): 마을마다 사람 수 · 식량 하루치(식량등가 ÷ 사람) · 굶어 죽음 누계 ·
//     직업별 사람 수(전체) · 곳간 곡물 등가 합. 겨울 = server/calendar seasonOf(275 ~ 364날).
//   쓰기: <폴더>/sea-<팔>-<시드>.json(50날마다 · 끝에). 인자 · 돌려주는 값 그대로 — 세계를 바꾸지 않는다.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1522_SEA; if (!DIR) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(DIR, `sea-${process.env.T1522_ARM || 'x'}-${process.env.T577_SEED}.json`);
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
let CAL = null; try { CAL = require(path.join(ROOT, 'server', 'calendar')); } catch (e) {}
const rec = { seed: +process.env.T577_SEED, arm: process.env.T1522_ARM || '?', names: null, days: [], lastDay: 0, err: null };
let last = -1;
function snap(day) {
  try {
    const VIL = require(path.join(ROOT, 'server', 'villages'));
    const P = VIL.__labProbe._t569Probe.setup();
    const vs = P.villages || [];
    if (!rec.names) rec.names = vs.map((v) => v.name);
    const pop = [], food = [], fd = [];
    const jobs = { farmer: 0, fisher: 0, lumberjack: 0, forager: 0, hunter: 0 };
    for (const vil of vs) {
      const e = vil.econ; if (!e) { pop.push(null); food.push(null); fd.push(null); continue; }
      const n = (e.npcs || []).length; pop.push(n);
      let fe = 0; try { fe = +V1.totalFoodEquivalent(e) || 0; } catch (err) {}
      food.push(n ? +(fe / n).toFixed(2) : 0); fd.push(e._fdDeadTot || 0);
      const c = e.counts; if (c) { for (const k in jobs) jobs[k] += c[k] || 0; } else for (const p of (e.npcs || [])) if (p && p.job in jobs) jobs[p.job]++;
    }
    rec.days.push({ day, season: CAL && CAL.seasonOf ? CAL.seasonOf(day) : null, pop, food, fd, jobs });
  } catch (e) { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); }
}
function save() { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== last) { if (last > 0) { snap(last); if (last % 50 === 0) save(); } last = day; rec.lastDay = day; }
  return _t.apply(this, arguments);
};
process.on('exit', () => { try { if (last > 0 && !rec.days.some((d) => d.day === last)) snap(last); } catch (e) {} save(); });
