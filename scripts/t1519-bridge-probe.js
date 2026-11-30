// (@regress 없음 — 러너 밖 · T1519 판 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1519-bridge-probe.js — 쓰는 마을이 다 같이 고치는 다리(T1519_BRIDGE_SHARE)를 날마다 잰다 ======================================
//   쓰는 법: `t1455-bridge-probe.js` **뒤에** 싣는다(그것이 판 첫날 다리 세우기 · 다리 시계 배 · 마을 상태 손잡이 `__t1455v` 를 맡는다):
//     NODE_OPTIONS="--require <t745-vclock> --require $PWD/scripts/t1455-bridge-probe.js --require $PWD/scripts/t1519-bridge-probe.js" T1455_PROBE_OUT=… T1519_PROBE_OUT=<파일.json> node scripts/t577-server-run.js <날> <시드>
//   날마다 한 줄: 땔감 모자란 마을(`_fuelCov` < 1 · 사람 있는 마을) · T1519 셈 수(풀이 · 더미로 뗀 것 · 돌려놓은 것 · 짐 · 닿음 · 쓴 것 · 되살림) ·
//   10날마다 다리마다(값 · 끊김 · 쓰는 마을 · 보탠 마을 · 보탠 몫 · 더미 · 머무는 자리 둘). 끝 = 다리마다 마을별 편익 · 비용 · 빈도(맞대 보는 실제 상단 수).
//   ⚠읽기만(`T1519_PROBE_AGE` 판 빼고) — 끔 판에서도 같은 줄(T1519 칸 null).
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1519_PROBE_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1519_PROBE_OUT, AGE = process.env.T1519_PROBE_AGE != null && process.env.T1519_PROBE_AGE !== '' ? +process.env.T1519_PROBE_AGE : null;
let aged = false;
const rec = { knobs: { T1519: process.env.T1519_BRIDGE_SHARE || '', T1455: process.env.T1455_BRIDGE_DECAY || '', K: process.env.T1455_PROBE_CLOCK || '' }, days: [], sites10: [] };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick; let lastDay = -1;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1455v ? m.exports.__t1455v() : null, d = st && st.world ? (st.world.day | 0) : -1;
        //   `T1519_PROBE_AGE=<0..1>` — 판 자 전용: 판 첫날 선 마을 다리를 다 그 값에서 시작(실제 빠르기 짧은 판이 고치는 날까지 가도록 · 제품은 안 쓴다)
        if (AGE != null && !aged && m.exports.__t1455) { const S = m.exports.__t1455.sites() || []; const done = S.filter((x) => x.done); if (done.length) { const now = m.exports.__t1455.now(); for (const x of done) { x.dk = { t: now, v: AGE }; x._x = AGE; } aged = true; rec.aged = { n: done.length, v: AGE, d }; } }
        if (st && d !== lastDay) { lastDay = d; day(st, m.exports, d); }
      } catch (e) { rec.err = String(e && e.stack).slice(0, 600); save(); }
      return out;
    };
  }
  return r;
};
function day(st, SV, d) {
  let vils = 0, fuelShort = 0, pop = 0, woodSum = 0;
  for (const vil of (st.villages || [])) { const v = vil.econ; if (!v || !(v.npcs && v.npcs.length)) continue; vils++; pop += v.npcs.length; woodSum += (v.storage && v.storage.wood) || 0; if (v._fuelCov != null && v._fuelCov < 1) fuelShort++; }
  let T = null; try { T = SV.t1519Stat ? SV.t1519Stat() : null; } catch (e) { T = { err: e.message }; }
  const row = { d, vils, pop, fuelShort, wood: +woodSum.toFixed(1) };
  if (T && !T.err) {
    row.t = { solves: T.solves, users: T.users, took: +T.took.toFixed(2), back: +T.back.toFixed(2), trips: T.trips, arrive: T.arrive, used: +T.used.toFixed(2), carryBack: +T.carryBack.toFixed(2), revives: T.revives, rowsMs: T.rowsMs, bfs: T.bfs, xPos: T.xPos, xNeg: T.xNeg, xZero: T.xZero };
    const xs = T.sites.map((s) => s.x).sort((a, b) => a - b);
    row.cut = T.sites.filter((s) => s.cut).length; row.xMed = xs.length ? xs[xs.length >> 1] : null; row.givers = T.sites.map((s) => s.givers);
    if (d % 10 === 0) rec.sites10.push({ d, s: T.sites.map((s) => ({ i: s.i, x: s.x, cut: s.cut, users: s.users, givers: s.givers, given: Object.assign({}, s.given), pile: s.pile, transit: s.transit, dPriv: s.dPriv, dSoc: s.dSoc })) });
    rec.last = T.sites;
  } else if (T && T.err) row.err = T.err;
  rec.days.push(row);
  if (rec.days.length % 10 === 0) save();
}
process.on('exit', save);
