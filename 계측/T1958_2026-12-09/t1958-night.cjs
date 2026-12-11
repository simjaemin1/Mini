'use strict';
// (@regress 없음 — T1958 계측 · 읽기만 · 제품 무변) 불 꺼진 집에서 잔 몸-밤 관찰기.
//   켜기: NODE_OPTIONS 에 --require 이 파일 · T1958_NOBS=<폴더> · T1958_ARM=<팔>. zone.js 아이에서만.
//   villages.t1518NpcColdStep(집 안 마을 몸 추위 한 걸음)을 감싸, 밤(env.night)에 화덕 세기 f < 0.01 인 집 안에 있던 몸-밤마다
//   (f < 1 인 밤은 다 세고 f 칸 셋으로 나눔) {밤 앞 HP · 잃은 HP · 아침 HP · 그 밤 몸 추위 최대 · 닿은 단계(STAGE_AT.cold 1 · 2 · 극단)} 를 모아 날마다 <폴더>/night-<팔>.json 을 다시 쓴다.
//   추위 죽음(그 걸음 뒤 HP ≤ 0) = 날 · 마을 · 몇째 밤(불 꺼진 집에서 이어 잔 밤 수).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1958_NOBS && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T1958_NOBS, 'night-' + (process.env.T1958_ARM || 'x') + '.json');
try { fs.mkdirSync(process.env.T1958_NOBS, { recursive: true }); } catch (e) {}
let prev = {}; try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {}   // 마디 이음 — 앞 마디 모음에 더한다
// 몸-밤은 그 밤 화덕 세기 최소 f 로 칸을 나눈다: 0 = f < 0.01(불 꺼진 집) · 1 = f < 0.5 · 2 = f < 1(땔감이 모자란 집) — f = 1 은 안 센다
const mk = (o) => ({ nights: (o && o.nights) || 0, st: (o && o.st) || [0, 0, 0, 0], lost: (o && o.lost) || [], morn: (o && o.morn) || [] });
const A = { bin: [0, 1, 2].map((i) => mk(prev.bin && prev.bin[i])), deaths: prev.deaths || [], byDay: prev.byDay || {}, firstDay: prev.firstDay || null, lastDay: null, steps: prev.steps || 0 };
const cur = new Map();   // 몸 → {key, hp0, lost, cmax, vid}  (열쇠 = 몸 객체 — 마을 몸 pid 가 없을 수 있다)
const run = new WeakMap();   // pid → [마지막 불 꺼진 밤 key, 이어 잔 밤 수]
let AT = null, wrapped = false, lastDay = -1;
function fin(pid, o, hpNow) {
  const bi = o.fmin < 0.01 ? 0 : o.fmin < 0.5 ? 1 : 2, Z = A.bin[bi];
  Z.nights++; const s = !AT ? 0 : (o.cmax >= AT[2] ? 3 : o.cmax >= AT[1] ? 2 : o.cmax >= AT[0] ? 1 : 0); Z.st[s]++;
  Z.lost.push(o.lost); Z.morn.push(Math.round(hpNow));
  const r = run.get(pid); run.set(pid, [o.key, r && r[0] === o.key - 1 ? r[1] + 1 : 1]);
  const b = A.byDay[o.key] || (A.byDay[o.key] = [0, 0, 0, 0]); b[bi]++; if (o.lost > 0) b[3]++;
}
function dump() { try { fs.writeFileSync(OUT, JSON.stringify(A)); } catch (e) {} }
function wrap() {
  if (wrapped) return; wrapped = true;
  let SV, B; try { SV = require(path.join(ROOT, 'server', 'villages')); B = require(path.join(ROOT, 'server', 'body')); } catch (e) { return; }
  AT = B.STAGE_AT && B.STAGE_AT.cold;
  const f0 = SV.t1518NpcColdStep; if (typeof f0 !== 'function') return;
  SV.t1518NpcColdStep = function (p, dt, env) {
    const hpB = p && p.hp;
    const n = f0.apply(this, arguments);
    if (n < 0 || !p || !env) return n;
    A.steps++;
    const d = env.day | 0;
    if (d !== lastDay) { if (A.firstDay == null) A.firstDay = d; lastDay = d; A.lastDay = d; dump(); }
    const t = Number(env.dayT), fl = Math.floor(t), key = Number.isFinite(t) ? ((t - fl) < 0.5 ? fl - 1 : fl) : d;   // 밤 이름 = 그 밤이 시작한 날(dayT = 날 + 몫)
    const ph = Number.isFinite(t) ? t - fl : 0.5, isN = env.night === true || ph >= 0.75 || ph < 0.25;   // 밤 = 존 밤 또는 econ 날 몫 18시 ~ 6시(존 밤이 안 서는 판 시계 대비)
    const D = A.dbg || (A.dbg = { zn: 0, pn: 0, fl: 0, fnull: 0 }); if (env.night === true) D.zn++; if (ph >= 0.75 || ph < 0.25) D.pn++;
    let o = cur.get(p);
    if (o && (o.key !== key || !isN)) { fin(p, o, hpB); cur.delete(p); o = null; }
    if (!isN) return n;
    let f = null; try { f = SV.t1518HearthF(p); } catch (e) {}
    if (f == null) D.fnull++; else if (f < 0.999) D.fl++;
    if (!(f != null && f < 0.999)) return n;
    if (!o) { o = { key, hp0: hpB, lost: 0, cmax: 0, vid: p.simVillageId, fmin: f }; cur.set(p, o); }
    if (f < o.fmin) o.fmin = f;
    o.lost += n > 0 ? n : 0; const c = (p.body && p.body.cold) || 0; if (c > o.cmax) o.cmax = c;
    if (n > 0 && !(p.hp > 0)) { const r = run.get(p); const k = r && r[0] === key - 1 ? r[1] + 1 : 1; A.deaths.push([d, p.simVillageId, k, Math.round(o.hp0), Math.round(o.fmin * 100) / 100]); fin(p, o, 0); cur.delete(p); dump(); }
    return n;
  };
}
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));   // ★NODE_OPTIONS 에서 t1859-cold 뒤에 둔다(economy-sim 먼저 싣기 함정)
const _t = V1.tickVillage;
V1.tickVillage = function () { wrap(); return _t.apply(this, arguments); };
process.on('exit', dump);
