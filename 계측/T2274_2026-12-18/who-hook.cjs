// T2274(T2128 관찰기 + 마을 곳간 · 화덕 · 60 밑 몸 수 분마다) — 뜬 세계(live-d100b) 실제 시계에서 **누가 추위로 깎이나**(값 무변 관찰기 + 몸 날만 겨울로 미는 줄 하나).
//   ① 몸 날: villages exports `econDay` · `econDayT` 를 +`T2128_DAY_ADD`(기본 239 = 날 100 → 339) 해서 존이 읽게 한다 — econ 안쪽(곳간 · 철 · 작물)은 제 날 그대로(내부 부름은 exports 를 안 지남).
//      존 쪽 달력 · 날씨 · 몸 기온이 다 겨울 날을 본다(끔 · 켬 두 판 같은 꼴).
//   ② 깎인 마을 몸 줄: `Body.takeHpDamage` 를 감싸 마을 몸(isNpc)에서 n > 0 이면 그 몸 한 줄(마을 · 직업(econ 사람 `job`) · 하던 일 `_lifeAct` · 옷 방한 ·
//      집 안 술어(`_t1867Indoor` = 추위 갈래) · 마을 완충 · 바람 · 현지 위상 · 깎인 뒤 체력) — 몸마다 첫 줄 · 가장 낮은 체력 · 걸음 수 · 갈래(안/밖)별 깎인 HP.
//   ③ 60초마다 깎인 몸의 지금 체력 · 현지 위상(아침 체력 읽기) + `_t2128Stat`(밖 걸음 · 밤 걸음 · 깎인 HP · 얼어 쓰러짐) → `T2128_OUT_FILE`.<pid>.json.
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), ADD = +(process.env.T2128_DAY_ADD || 239);
const R = { hooked: 0, dayHooked: 0, err: null, rows: {}, series: {}, t0: Date.now(), stat: null };
let V = null;
function hookDay() {
  const vk = path.join(ROOT, 'server', 'villages.js'); if (!require.cache[vk]) return false; V = require.cache[vk].exports;
  if (!V || typeof V.econDayT !== 'function' || V.__t2128Day) return !!(V && V.__t2128Day);
  const d0 = V.econDay, t0 = V.econDayT;
  V.econDay = function () { const d = d0.apply(this, arguments); return d == null ? d : d + ADD; };
  V.econDayT = function () { const t = t0.apply(this, arguments); return Number.isFinite(t) ? t + ADD : t; };
  V.__t2128Day = 1; R.dayHooked = 1; return true;
}
const TR = new Map();
let Z = null, N = null, T = null, CFG = null, Wind = null;
function install() {
  try {
    hookDay();
    for (const k of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(k) && require.cache[k].exports && typeof require.cache[k].exports.__t1861Bind === 'function') Z = require.cache[k].exports;
    if (!Z) return false;
    N = Z.__t1861Bind(); T = Z.__testBind(); CFG = require(path.join(ROOT, 'server', 'zone-config')); Wind = require(path.join(ROOT, 'server', 'wind'));
    const B = require(path.join(ROOT, 'server', 'body')), orig = B.takeHpDamage, ZX = ((CFG.ZONES || {})[process.env.ZONE_ID || 'hanbando'] || {}).worldOffsetX || 0;
    const job = (p) => { try { const st = V.__t1551.st(), vil = st.byDbId && st.byDbId.get(p.simVillageId); const q = vil && vil.econ && vil.econ.npcs && vil.econ.npcs.find((x) => x.id === p._econId); return { v: vil ? vil.name : null, job: q ? (q.currentJob || q.job || null) : null, age: q ? q.age : null }; } catch (e) { return { v: null, job: null }; } };
    if (process.env.T2128_TRACE === '1') {   // ★ 걸음마다 몸 칸(봇 맞대기 · 다시 굴리기 원자료) — 몸마다 Float32Array: dt · dayT(소수만) · dayPh · 안 · 완충 · 바람 · 방한 · fireF · 불 곁 · 걸음 뒤 추위 · 체력
      const oc = B.coldStep;
      B.coldStep = function (p, dt, c) { const r = oc.apply(this, arguments);
        try { if (p && p.isNpc && p.simVillageId != null && c) { let a = TR.get(p.pid); if (!a) { a = { n: 0, b: new Float32Array(11 * 4096), d0: Math.floor(c.dayT || 0) }; TR.set(p.pid, a); }
          if ((a.n + 1) * 11 > a.b.length) { const nb = new Float32Array(a.b.length * 2); nb.set(a.b); a.b = nb; }
          const o = a.n * 11; a.b[o] = dt; a.b[o + 1] = (c.dayT || 0) - a.d0; a.b[o + 2] = c.dayPh || 0; a.b[o + 3] = c.indoor ? 1 : 0; a.b[o + 4] = c.villageShelter || 0; a.b[o + 5] = c.windExposure || 0; a.b[o + 6] = c.warmth || 0;
          a.b[o + 7] = c.fireF != null ? c.fireF : -1; a.b[o + 8] = c.nearFire ? 1 : 0; a.b[o + 9] = (p.body && p.body.cold) || 0; a.b[o + 10] = p.hp; a.n++; } } catch (e) { R.err = 'tr: ' + String(e && e.message); }
        return r; };
    }
    B.takeHpDamage = function (p) {
      const n = orig.apply(this, arguments);
      try {
        if (n > 0 && p && p.isNpc && p.simVillageId != null) {
          const k = p.pid, now = Date.now();
          let r = R.rows[k];
          const inn = !!N._t1867Indoor(p), sh = V.shelterAt ? V.shelterAt(p.x, p.y) : null, ph = CFG.localPhase ? CFG.localPhase(ZX + p.x, now) : null;
          if (!r) { const J = job(p), cl = p.equipSlots && p.equipSlots.clothes, it = cl && (p.equipment || []).find((e) => e && e.id === cl);
            r = R.rows[k] = { pid: k, simJob: p.simJob || null, eid: p._econId, vid: p.simVillageId, vil: J.v, job: J.job, age: J.age, act0: p._lifeAct || null, warm: (it && it.attrs && it.attrs.warmth) || 0, simCloth: p._simCloth || null,
              in0: inn, sh0: sh != null ? +sh.toFixed(2) : null, wx0: Wind.exposureAt ? +(Wind.exposureAt(p.x, p.y, Math.floor(V.econDayT(now) || 0), sh || 0) || 0).toFixed(3) : null, ph0: ph != null ? +ph.toFixed(3) : null,
              minAt: (now - R.t0) / 60000, hp0: p.hp, minHp: p.hp, nIn: 0, nOut: 0, hpIn: 0, hpOut: 0, acts: {} }; }
          if (inn) { r.nIn++; r.hpIn += n; } else { r.nOut++; r.hpOut += n; }
          const a = p._lifeAct || '?'; r.acts[a] = (r.acts[a] || 0) + n;
          const after = p.hp - n; if (after < r.minHp) { r.minHp = after; r.minPh = ph != null ? +ph.toFixed(3) : null; r.minIn = inn; r.minAct = a; r.minSh = sh != null ? +sh.toFixed(2) : null; r.minWx = Wind.exposureAt ? +(Wind.exposureAt(p.x, p.y, Math.floor(V.econDayT(now) || 0), sh || 0) || 0).toFixed(3) : null; }
        }
      } catch (e) { R.err = 'row: ' + String(e && e.message); }
      return n;
    };
    R.hooked = 1; return true;
  } catch (e) { R.err = 'install: ' + String(e && e.message); return true; }
}
const iv = setInterval(() => { if (install()) clearInterval(iv); }, 2000); iv.unref();
function dump() {
  try {
    const now = Date.now(), wm = +((now - R.t0) / 60000).toFixed(1);
    if (N && N.players) for (const k of Object.keys(R.rows)) { const p = N.players.get(k); const ZX = ((CFG.ZONES || {})[process.env.ZONE_ID || 'hanbando'] || {}).worldOffsetX || 0;
      (R.series[k] = R.series[k] || []).push([wm, p ? p.hp : null, p && CFG.localPhase ? +CFG.localPhase(ZX + p.x, now).toFixed(3) : null]); }
    const S = T && T._t2128Stat; R.stat = S ? { on: !!T.T2128_NPC_OUT_COLD, n: S.n, nightN: S.nightN, hpLost: S.hpLost, froze: S.froze, hurt: S.hurt.size } : null;
    const st = V && V.econDayT ? V.econDayT(now) : null, s1518 = V && V.t1518Stat ? Object.assign({}, V.t1518Stat) : null;
    let npcs = 0; if (N && N.players) for (const p of N.players.values()) if (p.isNpc && p.simVillageId != null) npcs++;
    const vil = {}; try { const st0 = V.__t1551.st(); for (const vv of st0.byDbId.values()) { const e = vv.econ; if (!e) continue; const s = e.storage || {}; vil[vv.name] = [+(s.wood || 0).toFixed(2), +(s.firewood || 0).toFixed(2), V.t1518HearthF ? +(V.t1518HearthF({ simVillageId: vv.dbId }) || 0).toFixed(3) : null, e.npcs ? e.npcs.length : 0, +(e._fuelCov == null ? 1 : e._fuelCov).toFixed(3)]; } } catch (e) { R.err = 'vil: ' + String(e && e.message); }
    (R.vilS = R.vilS || []).push([wm, st, vil]);   // ★[T2274] 마을 곳간 나무 · 땔감 · 화덕 F · 사람 · 땔감 몫 — 분마다
    let lowN = 0; if (N && N.players) for (const p of N.players.values()) if (p.isNpc && p.simVillageId != null && p.hp < 60) lowN++;
    (R.low60 = R.low60 || []).push([wm, st, lowN]);   // ★[T2274] 체력 60 밑 마을 몸 수 — 분마다
    const o = { vilS: R.vilS, low60: R.low60, hooked: R.hooked, dayHooked: R.dayHooked, err: R.err, wallMin: wm, bodyDayT: st, npcs, stat: R.stat, t1518: s1518, nRows: Object.keys(R.rows).length, rows: R.rows, series: R.series };
    if (process.env.T2128_OUT_FILE) fs.writeFileSync(process.env.T2128_OUT_FILE + '.' + process.pid + '.json', JSON.stringify(o));
  } catch (e) { R.err = 'dump: ' + String(e && e.message); }
}
function dumpTr() { if (process.env.T2128_TRACE !== '1' || !process.env.T2128_OUT_FILE) return; try { const o = {}; for (const k of Object.keys(R.rows)) { const a = TR.get(k); if (a) o[k] = { d0: a.d0, n: a.n, b: Array.from(a.b.subarray(0, a.n * 11), (x) => +x.toFixed(4)) }; } fs.writeFileSync(process.env.T2128_OUT_FILE + '.tr.' + process.pid + '.json', JSON.stringify(o)); } catch (e) { R.err = 'trdump: ' + String(e && e.message); } }
setInterval(dump, 60000).unref(); process.on('exit', () => { dumpTr(); dump(); }); if (process.env.T2128_TRACE === '1') setInterval(dumpTr, 600000).unref();
