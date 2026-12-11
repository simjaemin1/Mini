'use strict';
// (@regress 없음 — T1991 계측 · 읽기만 · 제품 무변) T1958 밤 관찰기 + ① 추위 죽음을 피해 앞에 찍음 ② 곱 그림자 셈 ③ 밤 바깥 기온.
//   켜기: NODE_OPTIONS 맨 끝에 --require 이 파일 · T1991_NOBS=<폴더> · T1991_ARM=<팔> · T1991_RUNM=<이 판의 T1958_COLD_HOUSE>
//   ① `t1518NpcColdStep` 반환 n 이 지금 HP 를 넘기면(존이 곧 damagePlayer 로 0 에 닿게 함) 그 자리에서 죽음 줄을 적는다:
//      날 · 마을 · 몸 HP(피해 앞) · n · 그 밤 앞 HP · 몸 추위 · 허기 · econ 사람(나이 · 건강 · 허기 칸) · 그 밤 f.
//   ② `body.coldStep` 을 감싸 그 걸음의 목표(tgt)를 받고, 곱 m ∈ {0.75 … 0.95} 일 때의 목표 = tgt × inM(m,f) ÷ inM(runM,f) 로
//      몸마다 그림자 추위 · HP 빚을 같은 식(τ · 극단 문턱 · EXTREME_HP_COLD)으로 굴린다(집 안 · 마을 몸 걸음만 · 방향만).
//   ③ 밤 걸음마다 바깥 ℃(`weather.tempAtT`) 최저를 날별로.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1991_NOBS && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T1991_NOBS, 'n91-' + (process.env.T1991_ARM || 'x') + '.json');
try { fs.mkdirSync(process.env.T1991_NOBS, { recursive: true }); } catch (e) {}
let prev = {}; try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {}
const RUNM = parseFloat(process.env.T1991_RUNM || '0.30');
const MS = [0.75, 0.8, 0.85, 0.9, 0.95, RUNM];
const mk = (o) => ({ nights: (o && o.nights) || 0, st: (o && o.st) || [0, 0, 0, 0], lost: (o && o.lost) || [], morn: (o && o.morn) || [] });
const A = { bin: [0, 1, 2].map((i) => mk(prev.bin && prev.bin[i])), deaths: prev.deaths || [], byDay: prev.byDay || {}, minC: prev.minC || {},
  sh: prev.sh || {}, shNight: prev.shNight || {}, shPer: prev.shPer || {}, firstDay: prev.firstDay || null, lastDay: null, steps: prev.steps || 0 };
for (const m of MS) { const k = String(m); A.sh[k] = A.sh[k] || 0; A.shNight[k] = A.shNight[k] || []; A.shPer[k] = A.shPer[k] || {}; }
const cur = new Map(), run = new WeakMap(), shadow = new WeakMap(), pidOf = new WeakMap();
let AT = null, B = null, SV = null, wrapped = false, lastDay = -1, W = null, curStep = null;
const econV = new Map(), ring = new WeakMap();   // ★덧: f<0.01 마을 몸의 걸음 내력(죽음 줄에 붙임 · 마지막 300 걸음)
function inM(m, f) { return m + (0.30 - m) * Math.max(0, Math.min(1, f)); }
function fin(p, o, hpNow) {
  const bi = o.fmin < 0.01 ? 0 : o.fmin < 0.5 ? 1 : 2, Z = A.bin[bi];
  Z.nights++; const s = !AT ? 0 : (o.cmax >= AT[2] ? 3 : o.cmax >= AT[1] ? 2 : o.cmax >= AT[0] ? 1 : 0); Z.st[s]++;
  Z.lost.push(o.lost); Z.morn.push(Math.round(hpNow));
  const r = run.get(p); run.set(p, [o.key, r && r[0] === o.key - 1 ? r[1] + 1 : 1]);
  const b = A.byDay[o.key] || (A.byDay[o.key] = [0, 0, 0, 0]); b[bi]++; if (o.lost > 0) b[3]++;
  const sw = shadow.get(p);
  if (sw && sw.key === o.key) { for (const m of MS) { const k = String(m), L = sw.lost[k] || 0; if (L > 0) { A.shNight[k].push(Math.round(L * 100) / 100); const id = String(o.vid) + ':' + (pidOf.get(p) || ''); A.shPer[k][id] = Math.round(((A.shPer[k][id] || 0) + L) * 100) / 100; } } }
}
function dump() { try { fs.writeFileSync(OUT, JSON.stringify(A)); } catch (e) {} }
let pidN = 0;
function person(p) {
  try { const v = econV.get(p.simVillageId); if (!v || p._econId == null) return null; const q = (v.npcs || []).find((x) => x.id === p._econId); if (!q) return null;
    return { age: q.age != null ? Math.round(q.age * 10) / 10 : null, health: q.health != null ? Math.round(q.health * 1000) / 1000 : null, mh: q._mh != null ? Math.round(q._mh * 1000) / 1000 : null, job: q.currentJob || q.job || null }; } catch (e) { return null; }
}
function wrap() {
  if (wrapped) return; wrapped = true;
  try { SV = require(path.join(ROOT, 'server', 'villages')); B = require(path.join(ROOT, 'server', 'body')); W = require(path.join(ROOT, 'server', 'weather')); } catch (e) { return; }
  AT = B.STAGE_AT && B.STAGE_AT.cold;
  const cs0 = B.coldStep;
  B.coldStep = function (p, dt, ctx) { const tgt = cs0.apply(this, arguments); if (curStep && curStep.p === p) { curStep.tgt = tgt; curStep.dt = dt; curStep.f = ctx && ctx.fireF; } return tgt; };
  const f0 = SV.t1518NpcColdStep; if (typeof f0 !== 'function') return;
  SV.t1518NpcColdStep = function (p, dt, env) {
    const hpB = p && p.hp;
    curStep = { p };
    const n = f0.apply(this, arguments);
    const cs = curStep; curStep = null;
    if (n < 0 || !p || !env) return n;
    A.steps++;
    if (cs && Number.isFinite(cs.f) && cs.f < 0.01) { let R = ring.get(p); if (!R) { R = []; ring.set(p, R); }
      let oc = null; try { oc = W && W.tempAtT ? Math.round(W.tempAtT(Number(env.dayT), env.elevKm || 0, env.dayPh) * 10) / 10 : null; } catch (e) {}
      R.push([Math.round(Number(env.dayT) * 1000) / 1000, Math.round(cs.dt * 10) / 10, Math.round(cs.tgt * 1000) / 1000, p.body ? Math.round(p.body.cold * 1000) / 1000 : null, n, hpB, oc,
        Math.round((env.villageShelter || 0) * 100) / 100, Math.round((env.windExposure || 0) * 100) / 100, env.indoorF != null ? Math.round(env.indoorF * 100) / 100 : null, p.hunger != null ? Math.round(p.hunger) : null, Math.round(p.x), Math.round(p.y), p.floor || 0, p._lifeAct || null]);
      if (R.length > 300) R.splice(0, R.length - 300); }
    if (!pidOf.has(p)) pidOf.set(p, p.pid || ('b' + (++pidN)));
    const d = env.day | 0;
    if (d !== lastDay) { if (A.firstDay == null) A.firstDay = d; lastDay = d; A.lastDay = d; dump(); }
    const t = Number(env.dayT), fl = Math.floor(t), key = Number.isFinite(t) ? ((t - fl) < 0.5 ? fl - 1 : fl) : d;
    const ph = Number.isFinite(t) ? t - fl : 0.5, isN = env.night === true || ph >= 0.75 || ph < 0.25;
    // ② 그림자 — 모든 집 안 걸음(밤 · 낮)에서 굴린다(빚은 몸에 쌓임)
    if (cs && Number.isFinite(cs.tgt) && cs.dt > 0 && AT) {
      let sw = shadow.get(p); if (!sw) { sw = { c: {}, debt: {}, key: null, lost: {} }; for (const m of MS) { sw.c[m] = (p.body && p.body.cold) || 0; sw.debt[m] = 0; } shadow.set(p, sw); }
      if (sw.key !== key) { sw.key = key; sw.lost = {}; }
      const f = Number.isFinite(cs.f) ? cs.f : 1, base = inM(RUNM, f), k = 1 - Math.exp(-cs.dt / Math.max(1, B.CFG.COLD_TAU_SEC)), at = AT[2];
      for (const m of MS) { const tg = base > 0 ? cs.tgt * inM(m, f) / base : cs.tgt; const c = Math.max(0, Math.min(1, sw.c[m] + (tg - sw.c[m]) * k)); sw.c[m] = c;
        const e = c > at ? Math.min(1, (c - at) / Math.max(1e-9, 1 - at)) : 0;
        if (e > 0) { const dl = B.CFG.EXTREME_HP_COLD * e * cs.dt; sw.lost[m] = (sw.lost[m] || 0) + dl; A.sh[String(m)] += dl; } }
    }
    if (isN && W && W.tempAtT) { try { const c = W.tempAtT(t, env.elevKm || 0, env.dayPh); if (Number.isFinite(c) && (A.minC[key] == null || c < A.minC[key])) A.minC[key] = Math.round(c * 10) / 10; } catch (e) {} }
    let o = cur.get(p);
    if (o && (o.key !== key || !isN)) { fin(p, o, hpB); cur.delete(p); o = null; }
    // ① 죽음 — 피해 앞(존이 곧 n 을 깎는다)
    if (n > 0 && !(hpB - n > 0)) {
      let f = null; try { f = SV.t1518HearthF(p); } catch (e) {}
      A.deaths.push({ day: d, dayT: Math.round(t * 1000) / 1000, vid: p.simVillageId, pid: pidOf.get(p), hpBefore: hpB, n, nightHp0: o ? o.hp0 : null, nightLost: o ? o.lost : null,
        cold: p.body ? Math.round(p.body.cold * 1000) / 1000 : null, hunger: p.hunger != null ? Math.round(p.hunger * 1000) / 1000 : null, f, person: person(p), run: (run.get(p) || null), dt: cs ? cs.dt : null, tgt: cs ? cs.tgt : null,
        ringCols: ['dayT', 'dt', 'tgt', 'cold', 'n', 'hpB', 'outC', 'sh', 'wind', 'roof', 'hunger', 'x', 'y', 'floor', 'act'], ring: (ring.get(p) || []).slice() });
      dump();
    }
    if (!isN) return n;
    let f = null; try { f = SV.t1518HearthF(p); } catch (e) {}
    if (!(f != null && f < 0.999)) return n;
    if (!o) { o = { key, hp0: hpB, lost: 0, cmax: 0, vid: p.simVillageId, fmin: f }; cur.set(p, o); }
    if (f < o.fmin) o.fmin = f;
    o.lost += n > 0 ? n : 0; const c = (p.body && p.body.cold) || 0; if (c > o.cmax) o.cmax = c;
    return n;
  };
}
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));   // ★NODE_OPTIONS 에서 t1859-cold 뒤에 둔다
const _t = V1.tickVillage;
V1.tickVillage = function (v) { wrap(); try { const id = v._t55id != null ? v._t55id : v.dbId; if (id != null) econV.set(id, v); } catch (e) {} return _t.apply(this, arguments); };
process.on('exit', dump);
