'use strict';
// (@regress 없음 — T2074 ② · 계측 프리로드 · 제품 글자 0) 실제 시계 한 밤: 마을 몸 추위 걸음마다 그 몸의 가림 · 노출 · 체력을 적는다.
//   켜기: NODE_OPTIONS 에 --require 이 파일 · T2074_OUT=<json> · T2074_DSHIFT=<기온 날 더함>(econDayT 만 · 기온 시계 기점 박기) · T2070_DARK_VIL=<마을>(t2070-dark.cjs 를 함께 실음)
//   감쌈: villages exports `t1518NpcColdStep`(zone 이 SimVillages.t1518NpcColdStep 으로 부름) · `econDayT`(zone gameDayT 가 부름).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!/server[\/\\]zone\.js$/.test(A1)) return;
require(path.join(__dirname, '../T2070_2026-12-12/t2070-dark.cjs'));   // T2078: + 몸의 그림 옷(cl) · t2078Stat
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = process.env.T2074_OUT, SH = +(process.env.T2074_DSHIFT || 0);
let V = null, wrapped = false;   // 밤 = env.night(존 bodyNight) · 아침 = 밤 뒤 첫 낮 걸음의 체력
const B = new Map(), IDS = new WeakMap(); let NID = 0;   // 몸 → 칸
const cov = {};                 // 판 시작 뒤 실분 → 걸음 수(모든 몸)
const S0 = { at: Date.now() };
function wrap() {
  if (wrapped) return; V = require(path.join(ROOT, 'server', 'villages'));
  if (typeof V.t1518NpcColdStep !== 'function' || typeof V.econDayT !== 'function') return;
  wrapped = true;
  const step = V.t1518NpcColdStep, edt = V.econDayT;
  if (SH) V.econDayT = function (now) { const t = edt.apply(this, arguments); return Number.isFinite(t) ? t + SH : t; };
  const W = require(path.join(ROOT, 'server', 'weather'));
  V.t1518NpcColdStep = function (p, dt, env) {
    const hp0 = p.hp; const n = step.apply(this, arguments);
    try {
      let id = IDS.get(p); if (id == null) { id = ++NID; IDS.set(p, id); }
      const c = p.body && p.body.cold, C = W.tempAtT(env.dayT, 0, env.dayPh);
      let r = B.get(id); if (!r) { r = { v: p.simVillageId, job: p.simJob, cl: p._simCloth === undefined ? 'U' : p._simCloth, n: 0, dt: 0, dtMax: 0, hp0, hpMin: hp0, hp: hp0, cMax: 0, sh: env.villageShelter, wx: env.windExposure, x: Math.round(p.x), y: Math.round(p.y), lost: 0, nights: [] }; B.set(id, r); }
      r.n++; r.dt += dt; if (dt > r.dtMax) r.dtMax = +dt.toFixed(2); r.hp = p.hp; if (p.hp < r.hpMin) r.hpMin = p.hp; if (n > 0) r.lost += n; if (c > r.cMax) r.cMax = c;
      r.cl = p._simCloth === undefined ? 'U' : p._simCloth; r.sh = env.villageShelter; r.wx = env.windExposure; r.x = Math.round(p.x); r.y = Math.round(p.y);
      let nn = r.nights[r.nights.length - 1];
      if (env.night) {
        if (!nn || nn.done) { nn = { n: 0, dt: 0, hp0: hp0, hpMin: 999, morn: null, cMax: 0, minC: 99, wxMax: 0, t0: +env.dayT.toFixed(4), ph0: +env.dayPh.toFixed(4), done: false }; r.nights.push(nn); }
        nn.n++; nn.dt += dt; if (p.hp < nn.hpMin) nn.hpMin = p.hp; if (c > nn.cMax) nn.cMax = c; if (C < nn.minC) nn.minC = +C.toFixed(2); if (env.windExposure > nn.wxMax) nn.wxMax = env.windExposure; nn.ph1 = +env.dayPh.toFixed(4); nn.t1 = +env.dayT.toFixed(4);
        if (!(p.hp > 0)) { nn.morn = 0; nn.done = true; }
      } else if (nn && !nn.done) { nn.morn = p.hp; nn.done = true; }
      const m = Math.floor((Date.now() - S0.at) / 60000); cov[m] = (cov[m] || 0) + 1;
    } catch (e) {}
    return n;
  };
}
function dump() {
  if (!OUT) return;
  try {
    const st = V && V.t1518Stat ? Object.assign({}, V.t1518Stat) : null;
    const o = { at: Date.now(), up: Date.now() - S0.at, wrapped, shift: SH, stat: st, t2078: V && V.t2078Stat ? Object.assign({ on: V.T2078_NPC_CLOTH_WARM }, V.t2078Stat) : null, bodies: Object.fromEntries(B), cov };
    fs.writeFileSync(OUT + '.tmp', JSON.stringify(o)); fs.renameSync(OUT + '.tmp', OUT);
  } catch (e) {}
}
setInterval(() => { try { wrap(); } catch (e) {} }, 500).unref();
setInterval(dump, 20000).unref();
process.on('exit', dump);
