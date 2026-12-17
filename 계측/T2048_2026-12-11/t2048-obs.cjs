'use strict';
// (@regress 없음 — T2048 계측 · 읽기만 · 제품 무변) 불 꺼진 집 세 후보를 밭 세계 겨울에 켰을 때 마을 사람이 겪는 것.
//   켜기: NODE_OPTIONS 맨 끝에 --require 이 파일 · T2048_OBS=<폴더> · T2048_ARM=<팔>
//   ① 몸-밤(마을 몸 집 안 밤 걸음 · `t1518NpcColdStep` 을 감쌈): 밤 · 마을 · 화덕 세기 최저 fmin · 밤 앞 HP · 밤 최저 HP · 아침 HP · 옷 방한(env.warmth) — 팔 묶음 셈으로 쌓음
//   ② 추위 죽음: 피해 앞(n ≥ HP) — 날 · 마을 · 옷 · f · 밤 앞 HP
//   ③ 날마다 마을: 이름 · 사람 · 통나무 곳간 · 화덕 세기(_fuelCov) · 나무꾼 · 굶어 죽음 누계 · 떠남 누계 · 그날 거둔 먹을 것 · 통나무
//   ④ 날마다 마을: 본 몸 가운데 HP < 100 · < 60 · 하던 일 셈(요양 보기)
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T2048_OBS && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T2048_OBS, 'o48-' + (process.env.T2048_ARM || 'x') + '.json');
try { fs.mkdirSync(process.env.T2048_OBS, { recursive: true }); } catch (e) {}
let prev = {}; try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {}
const A = { nights: prev.nights || [], deaths: prev.deaths || [], vday: prev.vday || {}, bday: prev.bday || {}, firstDay: prev.firstDay || null, lastDay: null };
const cur = new Map(), econV = new Map(), seen = new Map();   // seen: 마을 id → Map(몸 → [hp, act])
let SV = null, wrapped = false, lastDay = -1;
const r1 = (x, k = 1) => Number.isFinite(x) ? Math.round(x * k) / k : null;
function vname(id) { const v = econV.get(id); return v ? (v.name || String(id)) : String(id); }
function fin(o, hpNow) { A.nights.push([o.key, o.vid, r1(o.fmin, 1000), r1(o.hp0), r1(o.hpMin), r1(hpNow), o.w]); }
function dump() { try { fs.writeFileSync(OUT, JSON.stringify(A)); } catch (e) {} }
function dayRows(d) {
  const V = {};
  for (const [id, v] of econV) {
    try {
      const npcs = v.npcs || [], dp = v.dailyProductionBuf || {};
      let lj = 0; for (const q of npcs) if ((q.currentJob || q.job) === 'lumberjack') lj++;
      let food = 0; for (const k of Object.keys(dp)) { if (/^(rice|grain|barley|millet|wheat|bean|fish|meat|vegetable|fruit|acorn|food)/.test(k)) food += +dp[k] || 0; }
      V[id] = [v.name || String(id), npcs.length, r1((v.storage && v.storage.wood) || 0, 10), r1(typeof v._fuelCov === 'number' ? v._fuelCov : null, 1000), lj, v._fdDeadTot || 0, v._emigTot || 0, r1(food, 10), r1(+dp.wood || 0, 10), v._natDeadTot || 0];
    } catch (e) {}
  }
  A.vday[d] = V;
  const Bd = {};
  for (const [id, m] of seen) { let h100 = 0, h60 = 0; const act = {}; for (const [, x] of m) { if (x[0] < 100) h100++; if (x[0] < 60) h60++; act[x[1] || '-'] = (act[x[1] || '-'] || 0) + 1; } Bd[id] = [m.size, h100, h60, act]; }
  A.bday[d] = Bd; seen.clear();
}
function wrap() {
  if (wrapped) return; wrapped = true;
  try { SV = require(path.join(ROOT, 'server', 'villages')); } catch (e) { return; }
  const f0 = SV.t1518NpcColdStep; if (typeof f0 !== 'function') return;
  SV.t1518NpcColdStep = function (p, dt, env) {
    const hpB = p && p.hp;
    const n = f0.apply(this, arguments);
    if (n < 0 || !p || !env) return n;
    const d = env.day | 0;
    if (d !== lastDay) { if (lastDay >= 0) dayRows(lastDay); if (A.firstDay == null) A.firstDay = d; lastDay = d; A.lastDay = d; dump(); }
    let sm = seen.get(p.simVillageId); if (!sm) { sm = new Map(); seen.set(p.simVillageId, sm); } sm.set(p, [hpB, p._lifeAct || null]);
    const t = Number(env.dayT), fl = Math.floor(t), key = Number.isFinite(t) ? ((t - fl) < 0.5 ? fl - 1 : fl) : d;
    const ph = Number.isFinite(t) ? t - fl : 0.5, isN = env.night === true || ph >= 0.75 || ph < 0.25;
    let o = cur.get(p);
    if (o && (o.key !== key || !isN)) { fin(o, hpB); cur.delete(p); o = null; }
    let f = null; try { f = SV.t1518HearthF(p); } catch (e) {}
    if (n > 0 && !(hpB - n > 0)) { A.deaths.push([d, r1(t, 1000), p.simVillageId, vname(p.simVillageId), env.warmth || 0, r1(f, 1000), o ? r1(o.hp0) : null, hpB, n, p._lifeAct || null]); dump(); }
    if (!isN) return n;
    if (!o) { o = { key, hp0: hpB, hpMin: hpB, vid: p.simVillageId, fmin: f == null ? 1 : f, w: env.warmth || 0 }; cur.set(p, o); }
    if (f != null && f < o.fmin) o.fmin = f;
    const hA = hpB - (n > 0 ? n : 0); if (hA < o.hpMin) o.hpMin = Math.max(0, hA);
    return n;
  };
}
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const _t = V1.tickVillage;
let fakeDone = !process.env.T2048_FAKE;   // 가짜 일 팔: 첫 tickVillage 에서 쌀 40 이 있는 첫 마을(id 순) 곳간에서 쌀 40 을 한 번 뺌
V1.tickVillage = function (v) { wrap();
  if (!fakeDone) { try { const s = v.storage; if (s && (+s.rice || 0) >= 40) { s.rice -= 40; fakeDone = true; A.fake = [v.name || null, v._t55id != null ? v._t55id : v.dbId, lastDay]; dump(); } } catch (e) {} } try { const id = v._t55id != null ? v._t55id : v.dbId; if (id != null) econV.set(id, v); } catch (e) {} return _t.apply(this, arguments); };
process.on('exit', () => { if (lastDay >= 0) dayRows(lastDay); dump(); });
