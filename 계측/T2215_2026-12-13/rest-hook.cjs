// T2215 — 겨울 실제 시계 판에서 마을 몸 요양(`_rest`) 관찰기(값 무변 · 읽기만 · 팔 ㉰ 만 글자 덧).
//   NODE_OPTIONS 맨 앞 `--require <이 파일>` · 결과 `T2215_OUT`.<pid>.json(60초마다 · 끝에).
//   5초 표본: 마을 몸마다 체력 · 요양 · 직업(simJob) · 안/밖(`_t1867Indoor`) · 일 라벨(`_lifeAct`).
//   깎임 임자: `Body.takeHpDamage`(마을 몸 = 밖 추위 `_t2128OutStep` 만 부름) · `t1518NpcColdStep`(집 안 추위) 감쌈 → 몸별 누계. 체력 줄어든 몫 − 둘 = 그 밖(싸움 · 짐승 · 다른).
//   요양에 든 순간 그 앞 한 게임 시간(실제 60초 = 표본 12)의 임자 합으로 까닭을 정한다.
//   팔 ㉰(`T2215_EXIT60=1`): villages.js `_restGate` 나오는 문을 가득 → 60 %(`SCH_REST_IN`)로 바꾼 글자(메모리 안 · 제품 파일 무변).
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T2215_OUT; if (!OUT) return;
const R = { compiled: [], exit60: process.env.T2215_EXIT60 === '1', patched: 0, samples: 0, t: [], err: null, eps: [], enter: {}, jobS: {}, jobRest: {}, jobAct: {}, death: 0, stat: null, store: [] };
{
  const oc = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (/server[\\/]villages\.js$/.test(filename)) {
      // 모든 팔: 몸 상한 1 로 자란 세계(마을당 저장 몸 1)를 부팅에서 econ 사람 수만큼 한 번에 세운다(로컬 꼴 = 처음부터 몸 무제한으로 자란 세계 흉내 · 틀로 건너뛴 걸음)
      const k0 = 'syncVillagePop(vil, _t1587Kept.has(vil) ? 0 : Infinity);';
      if (process.env.T2215_FILL !== '0' && content.includes(k0)) { content = content.replace(k0, 'syncVillagePop(vil, Infinity);'); R.fill = 1; }
      if (!R.exit60) { R.compiled.push(path.basename(filename)); return oc.call(this, content, filename); }
      const a = 'if (npc._rest) { if ((npc.hp || 0) >= (npc.maxHp || 100)) { npc._rest = 0; return false; } return true; }';
      const b = 'if (npc._rest) { if ((npc.hp || 0) >= (npc.maxHp || 100) * SCH_REST_IN) { npc._rest = 0; return false; } return true; }';
      if (content.includes(a)) { content = content.replace(a, b); R.patched++; }
      R.compiled.push(path.basename(filename));
    }
    return oc.call(this, content, filename);
  };
}
let Z = null, N = null, V = null, B = null, wrapped = false;
const oc = new Map(), ic = new Map();   // pid → 누계(밖 추위 · 집 안 추위)
const S = new Map();   // pid → { hp, rest, ring: [[dLost, dOut, dIn]], start, job, vil }
function find() {
  if (!Z) for (const k of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(k) && require.cache[k].exports && typeof require.cache[k].exports.__t1861Bind === 'function') { Z = require.cache[k].exports; N = Z.__t1861Bind(); }
  if (!V) for (const k of Object.keys(require.cache)) if (/server[\\/]villages\.js$/.test(k)) V = require.cache[k].exports;
  if (!B) for (const k of Object.keys(require.cache)) if (/server[\\/]body\.js$/.test(k)) B = require.cache[k].exports;
  if (N && V && B && !wrapped) {
    const t = B.takeHpDamage; B.takeHpDamage = function (p) { const n = t.apply(this, arguments); if (n > 0 && p && p.isNpc && p.pid != null) oc.set(p.pid, (oc.get(p.pid) || 0) + n); return n; };
    const c = V.t1518NpcColdStep; if (typeof c === 'function') V.t1518NpcColdStep = function (p) { const n = c.apply(this, arguments); if (n > 0 && p && p.pid != null) ic.set(p.pid, (ic.get(p.pid) || 0) + n); return n; };
    wrapped = true;
  }
  return !!(N && V && B && wrapped);
}
const inc = (o, k, n) => { o[k] = (o[k] || 0) + (n == null ? 1 : n); };
let lastDay = null;
setInterval(() => {
  try {
    if (!find() || !N.players) return;
    const dT = V.econDayT ? V.econDayT(Date.now()) : null; if (!Number.isFinite(dT)) return;
    R.samples++; let n = 0, nr = 0, out = 0;
    for (const p of N.players.values()) {
      if (!p.isNpc || p.simVillageId == null) continue;
      const id = p.pid; n++;
      const job = p.simJob || '?', rest = p._rest ? 1 : 0, hp = p.hp || 0;
      let indoor = 0; try { indoor = N._t1867Indoor(p) ? 1 : 0; } catch (e) {}
      if (!indoor) out++; if (rest) nr++;
      inc(R.jobS, job); if (rest) inc(R.jobRest, job);
      if (!rest) { const a = job + '|' + (p._lifeAct || '-'); if (Object.keys(R.jobAct).length < 4000 || R.jobAct[a]) inc(R.jobAct, a); }
      let s = S.get(id);
      const o = oc.get(id) || 0, i = ic.get(id) || 0;
      if (!s) { s = { hp, rest, ring: [], o, i, start: rest ? dT : null, job, vil: p.simVillageId }; S.set(id, s); continue; }
      const lost = Math.max(0, s.hp - hp), dO = o - s.o, dI = i - s.i;
      s.ring.push([lost, dO, dI, indoor]); if (s.ring.length > 12) s.ring.shift();
      if (rest && !s.rest) {
        let L = 0, O = 0, I = 0, out1 = 0; for (const r of s.ring) { L += r[0]; O += r[1]; I += r[2]; if (!r[3]) out1++; }
        const other = Math.max(0, L - O - I), why = (O >= I && O >= other && O > 0) ? 'outCold' : (I >= other && I > 0) ? 'inCold' : other > 0 ? 'other' : 'none';
        inc(R.enter, why); s.start = dT; s.why = why; s.ejob = job;
      }
      if (!rest && s.rest && s.start != null) { R.eps.push([+(dT - s.start).toFixed(3), s.ejob || job, s.why || '?', 1]); s.start = null; }
      if (!(hp > 0) && s.hp > 0) R.death++;
      s.hp = hp; s.rest = rest; s.o = o; s.i = i; s.job = job;
    }
    R.t.push([+dT.toFixed(4), n, nr, out]);
    // 곳간(나무 · 먹을 것 등가) — 60초마다 · 그날 생산(dailyProductionBuf · 날 안 최대값)
    const day = Math.floor(dT);
    if (R.samples % 12 === 1) {
      let E1 = null; for (const k of Object.keys(require.cache)) if (/sim[\\/]economy-sim\.js$/.test(k)) E1 = require.cache[k].exports;
      const st = V.__t1551 && V.__t1551.st(); let w = 0, f = 0; const acc = {};
      if (st && st.byDbId) for (const vil of st.byDbId.values()) { const e = vil.econ; if (!e || !e.storage) continue; w += e.storage.wood || 0; try { f += E1 ? E1.totalFoodEquivalent(e) : 0; } catch (x) {}
        const pb = e.dailyProductionBuf || {}; for (const k of Object.keys(pb)) acc[k] = (acc[k] || 0) + (+pb[k] || 0); }
      R.store.push([+dT.toFixed(3), +w.toFixed(1), +f.toFixed(1)]);
      R.prodDay = R.prodDay || {}; const D = R.prodDay[day] = R.prodDay[day] || {}; for (const k of Object.keys(acc)) D[k] = Math.max(D[k] || 0, +acc[k].toFixed(1));
    }
    lastDay = day;
  } catch (e) { R.err = String(e && e.stack || e).slice(0, 400); }
}, 5000).unref();
function dump() {
  try {
    if (V && V.t1518Stat) R.stat = { t1518: JSON.parse(JSON.stringify(V.t1518Stat)) };
    try { const b = Z && Z.__t2196Bind && Z.__t2196Bind(); } catch (e) {}
    const open = []; for (const [id, s] of S) if (s.rest && s.start != null) open.push([id, s.ejob || s.job, s.why || 'start', +s.start.toFixed(3)]);
    fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify(Object.assign({}, R, { open, bodies: S.size, ocTot: [...oc.values()].reduce((a, b) => a + b, 0), icTot: [...ic.values()].reduce((a, b) => a + b, 0) })));
  } catch (e) {}
}
setInterval(dump, 60000).unref(); process.on('exit', dump);
