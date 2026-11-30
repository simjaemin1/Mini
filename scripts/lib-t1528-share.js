'use strict';
// (@regress 없음 — 러너 밖 · T1528 탐침 · 제품 무변)
// === scripts/lib-t1528-share.js — 직업마다 "곳간에 든 몫 중 몸이 넣은 몫"(T1528) =====================================================
//
//   쓰는 법(서버 판 곁 · 읽기만):
//     T1528_SHARE=<폴더> T1528_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1528-share.js" node scripts/server-baseline-check.js --make … --vclock
//     → <폴더>/share-<팔>-<시드>.json
//   ⚠env `T1528_SHARE` 가 없거나 아이 존(`T577_SEED` · argv[1] = server/zone.js)이 아니면 아무것도 안 건다(끔 = 무변).
//   ⚠econ 곳간 입구 다섯(`harvest/fish/wood/forage/huntToGranary`)을 "부른 뒤 읽기만" 감싼다 — 인자 · 돌려주는 값 그대로.
//     누가 넣었나는 제품이 세우는 문맥 `t1528Src()`(villages.js `_t1528As` — 일괄 · 개간 자리만 'batch' · 'clear' 로 선다 · 나머지 = 몸)로 가른다.
//
//   마을-날 = econ 하나 × 그 직업의 "오늘치" 칸 한 구간(칸이 비워질 때 새 구간 — T731 마을마다 제 경도 하루라 `world.day` 로 자르면 두 날이 한 칸에 든다):
//     어부 `_t312InflowToday` · 나무꾼 `_t325InflowToday` · 채집 `_t347InflowToday` — 부르기 전 값이 앞 부름 뒤 값보다 작으면 새 구간
//     사냥꾼 `_t1195Bal`(남은 몫 · 틱이 min(잔액,0) + D 로 다시 연다) — 부르기 전 값이 앞 부름 뒤 값보다 크면 새 구간 · 농부 = `world.day`
//     body / batch / clear 든 양 · 몸이 내밀었는데 입구가 깎은 양(`bodyCut`) · 그날 D
//     두 번 센 양 = min(일괄, 몸, max(0, 몸 + 일괄 + 개간 − D))(D 가 선 직업만 · 농부는 D 문이 없다) · 넘침 = max(0, 합 − D)
//     몸 없는 마을-날(몸 0 · 무엇이든 든 날) 수와 그날 일괄 합
const path = require('path'), fs = require('fs');
const JOBS = ['farmer', 'fisher', 'lumberjack', 'forager', 'hunter'];
const FN = { harvestToGranary: 'farmer', fishToGranary: 'fisher', woodToGranary: 'lumberjack', forageToGranary: 'forager', huntToGranary: 'hunter' };
const KEY = { fisher: '_t312InflowToday', lumberjack: '_t325InflowToday', forager: '_t347InflowToday', hunter: '_t1195Bal' };

// 순수 — 마을-날 한 칸을 누계에 접는다(하네스가 부른다)
function newAcc() { const a = {}; for (const j of JOBS) a[j] = { body: 0, batch: 0, clear: 0, bodyOff: 0, bodyCut: 0, batchOff: 0, dbl: 0, vd: 0, vdNoBody: 0, noBodyBatch: 0, over: 0 }; return a; }
function dOf(job, v, woodD) {
  if (!v) return null;
  if (job === 'fisher') return +v._fishOutLast || 0;
  if (job === 'lumberjack') return woodD ? woodD(v) : (+v._woodOutLast || 0) + (+v._t1207Need || 0);
  if (job === 'forager') { const sh = (typeof v._t347MixShare === 'number' && v._t347MixShare > 0) ? v._t347MixShare : 0; return (+v._forageOutLast || 0) * sh; }
  if (job === 'hunter') return +v._huntOutLast || 0;
  return null;   // 농부 = D 문 없음
}
function fold(acc, job, c) {
  const A = acc[job]; if (!A) return;
  const tot = c.body + c.batch + c.clear;
  if (!(tot > 0) && !(c.bodyOff > 0) && !(c.batchOff > 0)) return;
  A.vd++; A.body += c.body; A.batch += c.batch; A.clear += c.clear; A.bodyOff += c.bodyOff; A.bodyCut += Math.max(0, c.bodyOff - c.body); A.batchOff += c.batchOff;
  if (!(c.bodyOff > 0)) { A.vdNoBody++; A.noBodyBatch += c.batch; }
  if (c.D != null && c.D > 0) { const ov = Math.max(0, tot - c.D); A.over += ov; A.dbl += Math.min(c.batch, c.body, ov); }   // 두 번 = 몸이 넣은 몫을 일괄이 또 넣은 양(몸 몫 이하) · 넘침(over) = 일괄 혼자 D 를 넘은 양(사냥 온마리 · 다음 날 min(잔액,0) 으로 갚는다)
}
function shareOf(A) { const g = A.body + A.batch; return g > 0 ? A.body / g : null; }
module.exports = { JOBS, newAcc, fold, shareOf, dOf };

const A1 = process.argv[1] || '';
if (!(process.env.T1528_SHARE && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T1528_SHARE, `share-${process.env.T1528_ARM || 'x'}-${process.env.T577_SEED}.json`);
const E = require(path.join(ROOT, 'sim', 'economy-sim'));
let VIL = null;
const acc = newAcc(), cur = new Map();   // econ → { job: { mark, cell } }
const rec = { seed: +process.env.T577_SEED, arm: process.env.T1528_ARM || 'x', lastDay: 0, err: null, acc, snaps: [] };
const newCell = () => ({ body: 0, batch: 0, clear: 0, bodyOff: 0, batchOff: 0, D: null });
function srcNow() { try { if (!VIL) VIL = require(path.join(ROOT, 'server', 'villages')); return (VIL.t1528Src && VIL.t1528Src()) || 'body'; } catch (e) { return 'body'; } }
//   새 구간인가 — 부르기 전 칸 값(pre)과 앞 부름 뒤 값(last)
function fresh(job, pre, last, day, lastDay) {
  if (last === undefined) return true;
  if (job === 'farmer') return day !== lastDay;
  if (job === 'hunter') return pre > last + 1e-9;
  return pre < last - 1e-9;
}
for (const fn of Object.keys(FN)) {
  const f = E[fn], job = FN[fn]; if (typeof f !== 'function') continue;
  E[fn] = function (v) {
    let pre; try { pre = (v && KEY[job]) ? (typeof v[KEY[job]] === 'number' ? v[KEY[job]] : 0) : 0; } catch (e) { pre = 0; }
    const r = f.apply(this, arguments);
    try {
      let off = null;
      if (fn === 'huntToGranary') { if (arguments[1] !== 'meat') return r; off = +arguments[2] || 0; }
      else if (fn === 'forageToGranary') off = +arguments[2] || 0;
      else off = +arguments[1] || 0;
      const day = v && v._world ? v._world.day : -1;
      let m = cur.get(v); if (!m) { m = {}; cur.set(v, m); }
      let b = m[job];
      if (!b || fresh(job, pre, b.last, day, b.day)) { if (b) fold(acc, job, b.cell); b = m[job] = { cell: newCell(), last: undefined, day }; }
      const c = b.cell;
      const s = srcNow(), g = +r || 0;
      if (s === 'batch') { c.batch += g; c.batchOff += off; } else if (s === 'clear') c.clear += g; else { c.body += g; c.bodyOff += off; }
      c.D = dOf(job, v, E.woodShareD);
      b.last = (v && KEY[job]) ? (typeof v[KEY[job]] === 'number' ? v[KEY[job]] : 0) : 0; b.day = day;
      if (day > rec.lastDay) rec.lastDay = day;
    } catch (e) { rec.err = rec.err || String(e && e.stack || e).slice(0, 300); }
    return r;
  };
}
function snap() {
  try {
    if (!VIL) VIL = require(path.join(ROOT, 'server', 'villages'));
    const P = VIL.__labProbe._t569Probe.setup();
    let pop = 0, vills = 0, empty = 0, fd = 0;
    for (const vil of (P.villages || [])) { const e = vil.econ; if (!e) continue; vills++; const n = (e.npcs || []).length; pop += n; if (n === 0) empty++; fd += e._fdDeadTot || 0; }
    rec.snaps.push({ day: rec.lastDay, pop, vills, empty, fd });
  } catch (e) { rec.err = rec.err || ('snap ' + String(e && e.stack || e).slice(0, 300)); }
}
process.on('exit', () => { try { for (const m of cur.values()) for (const j in m) fold(acc, j, m[j].cell); snap(); fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} });
