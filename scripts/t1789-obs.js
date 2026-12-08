'use strict';
// (@regress 없음 — 러너 밖 · T1789 판 관찰기 · 제품 무변 · 읽기만)
// scripts/t1789-obs.js — env `T1789_OBS=<파일>` 일 때 zone.js 프로세스에서 econ 날이 바뀔 때마다 한 줄:
//   { d, pop, fd(굶어 죽음 누계), fdV(그날 굶어 죽은 마을 수), car(캐러밴 번호 계수기 = 떠난 원정 누계), tl(교역 기록 누계), tr{food,wood,tool …}(교역 기록 판 짐 누계), s(T1789 셈 · 켬만) }
//   끝 날의 `s` 에 머묾(닿음 → 정산 · 날) · 문 한 번 ms 가 다 실린다(가운데 · 끝값은 읽는 쪽이 낸다).
const OUT = process.env.T1789_OBS || '';
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs');
let V = null, last = -1, fd0 = null, tlN = 0;
const tr = {}, SV = [];
const vill = () => { if (V) return V; for (const k of Object.keys(require.cache)) if (/[\\/]server[\\/]villages\.js$/.test(k)) return (V = require.cache[k].exports); return null; };
const FOOD = new Set(['food', 'cooked_food', 'fish', 'meat', 'grain', 'crop']);
setInterval(() => {
  const M = vill(); if (!M || !M.__t1551) return; const st = M.__t1551.st(); const W = st.world; if (!W || !st.villages) return;
  if (st.db && st.db.saveVillagesAndMeta && !st.db._t1806W) {   // ★[T1806] 한 덩이 저장 기록 — 언제(econ 날 · 가상 시계 Date.now) · 행 수(마을 전부 = 원자 · 종료) · ms · 부른 자리
    const real = st.db.saveVillagesAndMeta, KN = /^(_t1775Flush|_vilRowSave|_t728SaveMeta|_warSnapRequest|t728Shutdown|fin|onGameTick|_t1806Close)$/;
    st.db.saveVillagesAndMeta = function (rows) { const t0 = process.uptime(); const r = real.apply(this, arguments); const ms = (process.uptime() - t0) * 1000;
      if (SV.length < 20000) { const fr = String(new Error().stack).split('\n').slice(2, 12).map((l) => (l.match(/at (?:Object\.)?([\w$]+)/) || [])[1]).filter(Boolean); const who = fr.filter((x) => x !== '_warSnapAtomicSave' && x !== '_warSnapRequest')[0] || '?';
        SV.push([+(Date.now() / (st.dayMs || 60000)).toFixed(4), rows.length, +ms.toFixed(1), who]); }
      return r; };
    st.db._t1806W = true;
  }
  const d = W.day | 0; if (d === last) return; last = d;
  const E = W.villages || [];
  const fdNow = E.map((v) => v._fdDeadTot || 0); let fdV = 0; if (fd0) for (let i = 0; i < fdNow.length; i++) if (fdNow[i] > (fd0[i] || 0)) fdV++; fd0 = fdNow;
  const L = W.tradeLog || []; for (let i = tlN; i < L.length; i++) { const r = L[i]; if (!r || !r.sent || r.abandoned) continue; const k = FOOD.has(r.sent.res) ? 'food' : r.sent.res; tr[k] = (tr[k] || 0) + (+r.sent.amt || 0);
    if (r.bought && r.bought.res) { const k2 = FOOD.has(r.bought.res) ? 'food' : r.bought.res; tr['b:' + k2] = (tr['b:' + k2] || 0) + (+r.bought.amt || 0); } } tlN = L.length;
  const S = M.__t1789 && M.__t1789.on ? M.__t1789.stat() : null;
  const o = { d, pop: E.reduce((a, v) => a + (v.npcs || []).length, 0), fd: fdNow.reduce((a, b) => a + b, 0), fdV, car: W._caravanIdCounter | 0, tl: L.length, tr: Object.assign({}, tr),
    st7: W._t707Stat ? Object.assign({}, W._t707Stat) : null };
  const S2 = M.__t1801 ? M.__t1801.stat() : null; if (S2) { o.t1801 = { delta: S2.delta, seq: S2.seq }; o.ms1801 = S2.ms; o.probe = S2.probe; }   // ★[T1801] 문 몫 ms · 계측 판의 옛 꼴 덩이
  const S6 = M.__t1806 ? M.__t1806.stat() : null; if (S6) { o.t1806 = { held: S6.held, by: S6.by, pend: S6.pend, atom: S6.atom, nA: S6.msA.length, nP: S6.msP.length, cond: S6.cond }; o.gap6 = S6.gap; o.msA = S6.msA; o.msP = S6.msP; }   // ★[T1806] 표만 · 표 → 저장 간격 · 문 ms(원자 · 평시)
  o.sv = SV;
  if (S) { o.s = { arr: S.arr, set: S.set, door: S.door, retry: S.retry, tickMax: S.tickMax, t983: S.t983 }; o.stay = S.stay; o.ms = S.doorMs; }
  try { fs.writeFileSync(OUT + '.tmp', JSON.stringify(o)); fs.appendFileSync(OUT, JSON.stringify(Object.assign({}, o, { stay: undefined, ms: undefined, ms1801: undefined, probe: undefined, gap6: undefined, msA: undefined, msP: undefined, sv: undefined })) + '\n'); fs.renameSync(OUT + '.tmp', OUT + '.last.json'); } catch (e) { /* */ }
}, 1000);
