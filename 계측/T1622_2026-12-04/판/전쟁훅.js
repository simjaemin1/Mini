'use strict';
// (계측 · 제품 0 · 읽기만 — 난수 0 · 세계 값 무변) T1622 전쟁 훅 — 서버 판 자 아이 존 프리로드(`NODE_OPTIONS=--require <이 파일>` · chain.js 가 kind 'war' 에 싣는다).
//   ⓐ war-live `createWarLive` 를 require 캐시의 모듈 객체에서 바꿔치기(T1031 관찰기와 같은 관례) → 돌려받은 문의 `settle(f, why, winner)` 를 감싼다.
//      정산 직전(= 정산이 사상 · 포로를 처리하기 전)의 `f.ctx.units` 로: 싸움마다 {날 · 까닭 · 이긴 편 · 두 편 시작/죽음/궤주 몸 · 진 마을 인구} +
//      진 편 **살아 있는 몸마다** {pid · 제 마을 · 정산 때 자리(셀) · 궤주 여부 · 집 중심}.
//   ⓑ 날마다(`Ev.createLedger().scanDay` 뒤 — T1404 훅과 같은 자리) 그 pid 들을 따라간다(`__p3Bind({}).state.deps.players` · `bodyExits`):
//      제 마을에 닿음(며칠) · 길에서 죽음 · 딴 마을로 감 · 포로 · 사라짐(몸이 players 에서 빠짐) · 판 끝까지 길 위. 하루 사이 옮김이 `TELE`(셀) 넘으면 순간이동 후보로 센다.
//   ⓒ 진 마을 인구: 전투 날 · +60 · +120 날(닿는 것까지) · 마지막 날 — `vil.econ.npcs.length`.
//   ⓓ 경계양보: 마을 econ `_terrSat` 이 바뀐 사건(`war-core.js:1269` — 영토 명분 공격 승) 수 + `_warStats.log` 의 `경계양보` 줄 수. 땅(셀) 이전 처리는 코드에 없다 → `landTransfer: '처리 없음'`.
//   출력: `<T577_OUT>.t1622.json`(T1622_OUT 로 바꿈) — 30날마다 · 끝(exit).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!process.env.T1622_FIX && !(process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const OUT = process.env.T1622_OUT || (process.env.T577_OUT ? process.env.T577_OUT + '.t1622.json' : '');
if (!OUT) return;
const ROOT = process.env.T1404_ROOT || path.join(__dirname, '..', '..', '..');
const SZ = 32, HOME_R = +(process.env.T1622_HOME_R || 20), TELE = +(process.env.T1622_TELE || 3000), AFTER = [60, 120];
const WLM = require(path.join(ROOT, 'server', 'war-live'));
const r2 = (x) => Math.round(x * 100) / 100;
const rec = { ver: 1, landTransfer: '처리 없음(war-core · war-live 에 땅 셀 이전 코드 없음)', params: { HOME_R, TELE, AFTER },
  hooked: { create: 0, settle: 0, settleDup: 0, scan: 0, err: 0, err0: null }, fights: [], fled: [], pops: [], terrSat: [], lastDay: 0, warLogTerr: null, maxJump: 0, jumps: 0 };
const err = (e) => { rec.hooked.err++; if (!rec.hooked.err0) rec.hooked.err0 = String(e && e.stack || e).slice(0, 400); };
let _vst = null;
function vstate() {
  if (_vst) return _vst;
  try { const k = require.resolve(path.join(ROOT, 'server', 'villages.js')); const m = require.cache[k]; if (m && m.exports && typeof m.exports.__p3Bind === 'function') _vst = m.exports.__p3Bind({}).state; } catch (e) { _vst = null; }
  return _vst;
}
let _byName = null, _nV = -1;
function vilByName(S) {
  const vs = (S && S.villages) || [];
  if (!_byName || _nV !== vs.length) { _byName = new Map(); for (const v of vs) if (v && v.name != null) _byName.set(v.name, v); _nV = vs.length; }
  return _byName;
}
const popOf = (v) => { try { return v && v.econ && v.econ.npcs ? v.econ.npcs.length : null; } catch (e) { return null; } };
const homeVil = (S, p) => { try { return (S && S.byDbId && p && p.simVillageId != null) ? S.byDbId.get(p.simVillageId) : null; } catch (e) { return null; } };
const FIX = process.env.T1622_FIX ? global.__t1622Fix = { rec } : null;

const cwl = WLM.createWarLive;
WLM.createWarLive = function (opts) {
  const WL = cwl.apply(this, arguments);
  rec.hooked.create++;
  const dayOf = (opts && typeof opts.dayOf === 'function') ? opts.dayOf : () => rec.lastDay;
  const se = WL.settle;
  WL.settle = function (f, why, winner) {
    const done = !!(f && f.settled);
    let snap = null;
    try {
      if (!done && f && f.ctx) {
        const S = vstate(), pl = S && S.deps && S.deps.players;
        const S2 = f.ctx.sides, W = f.w || {};
        const loserSide = winner === 'A' ? 'B' : winner === 'B' ? 'A' : null;
        const units = f.ctx.units || [];
        const cnt = { A: { alive: 0, rout: 0 }, B: { alive: 0, rout: 0 } };
        const lost = [];
        for (const u of units) {
          if (u.hp > 0) { cnt[u.side].alive++; if (u.routing) cnt[u.side].rout++; }
          if (loserSide && u.side === loserSide && u.hp > 0) lost.push(u);
        }
        const lvName = loserSide === 'A' ? (W.atk && W.atk.name) : loserSide === 'B' ? (W.def && W.def.name) : null;
        const lv = lvName != null ? vilByName(S).get(lvName) : null;
        snap = { day: dayOf() | 0, why, winner: winner || null, wid: W.id != null ? W.id : null, casus: W.casus || null, atk: W.atk && W.atk.name, def: W.def && W.def.name,
          start: { A: S2.A.start | 0, B: S2.B.start | 0 }, dead: { A: S2.A.dead | 0, B: S2.B.dead | 0 }, alive: { A: cnt.A.alive, B: cnt.B.alive }, rout: { A: cnt.A.rout, B: cnt.B.rout },
          loser: lvName, loserSide, loserPop: popOf(lv), fledN: lost.length, fledRout: lost.filter((u) => u.routing).length, engagedOnce: !!f.engagedOnce };
        snap.id = rec.fights.length;
        const day = snap.day;
        for (const u of lost) {
          if (u.agent == null) continue;
          const p = pl && pl.get(u.agent), hv = homeVil(S, p) || lv;
          rec.fled.push({ fight: snap.id, pid: u.agent, side: u.side, routing: !!u.routing, type: u.type, mrl: u.mrl != null ? r2(u.mrl) : null, home: hv ? hv.name : null, homeDb: hv ? hv.dbId : null,
            homeC: hv ? [hv.ccx, hv.ccy] : null, at: [r2(u.x), r2(u.y)], pxAt: p ? [r2(p.x / SZ), r2(p.y / SZ)] : null, d0: day, hp0: r2(u.hp), last: null, res: null });
        }
        if (lv) for (const a of AFTER) rec.pops.push({ fight: snap.id, vil: lvName, due: day + a, k: '+' + a, n: null });
        rec.pops.push({ fight: snap.id, vil: lvName, due: day, k: '0', n: snap.loserPop });
        rec.fights.push(snap);
      } else rec.hooked.settleDup++;
      rec.hooked.settle++;
    } catch (e) { err(e); }
    return se.apply(this, arguments);
  };
  return WL;
};

// ── 날마다 ──
let lastTrackDay = -1, lastDump = 0, prevTS = new Map(), prevPos = new Map();
function track(day) {
  const S = vstate(); rec.hooked.vst = !!S; rec.hooked.pl = !!(S && S.deps && S.deps.players && S.deps.players.size); rec.hooked.vil = S && S.villages ? S.villages.length : 0; if (!S || !S.deps) return;
  const pl = S.deps.players, bx = S.bodyExits, vs = S.villages || [], by = vilByName(S);
  rec.lastDay = day;
  // 인구 표본
  for (const q of rec.pops) if (q.n == null && q.due <= day) { q.n = popOf(by.get(q.vil)); q.at = day; }
  // 경계양보 — econ _terrSat 이 바뀐 사건
  for (const v of vs) { const e = v && v.econ; if (!e || e._terrSat == null) continue; const o = prevTS.get(v.name); if (o !== e._terrSat) { if (o !== undefined || e._terrSat) rec.terrSat.push({ day, vil: v.name, until: e._terrSat }); prevTS.set(v.name, e._terrSat); } }
  // 달아난 몸 따라가기
  for (const r of rec.fled) {
    if (r.res) continue;
    const p = pl && pl.get(r.pid), ex = bx && bx.get(r.pid);
    if (!p) { r.res = { k: '사라짐(players 에서 빠짐)', day, days: day - r.d0, cat: ex ? ex.cat : null }; continue; }
    const x = p.x / SZ, y = p.y / SZ; r.last = [r2(x), r2(y), day];
    const pp = prevPos.get(r.pid); if (pp && pp[2] < day) { const dd = Math.hypot(x - pp[0], y - pp[1]); if (dd > rec.maxJump) rec.maxJump = r2(dd); if (dd > TELE) { rec.jumps++; (r.jumps = r.jumps || []).push({ day, d: r2(dd), from: [pp[0], pp[1]], to: [r2(x), r2(y)] }); } }
    prevPos.set(r.pid, [r2(x), r2(y), day]);
    const hc = r.homeC, dHome = hc ? Math.hypot(x - hc[0], y - hc[1]) : null;
    const dead = (p.hp != null && p.hp <= 0) || (ex && ex.cat === 'died');
    const cur = homeVil(S, p);
    if (dead) { r.res = { k: (dHome != null && dHome <= HOME_R) ? '집 근처에서 죽음' : '길에서 죽음', day, days: day - r.d0, at: [r2(x), r2(y)], dHome: dHome != null ? r2(dHome) : null }; continue; }
    if (p.simCaptive || (cur && r.homeDb != null && cur.dbId !== r.homeDb)) { r.res = { k: '포로 · 딴 마을 소속', day, days: day - r.d0, to: cur ? cur.name : null }; continue; }
    if (dHome != null && dHome <= HOME_R) { r.res = { k: '제 마을에 닿음', day, days: day - r.d0, atSettleHome: r.d0 === day && Math.hypot(r.at[0] - hc[0], r.at[1] - hc[1]) <= HOME_R }; continue; }
    let near = null; for (const v of vs) { if (!v || v.dbId === r.homeDb || v.ccx == null) continue; if (Math.hypot(x - v.ccx, y - v.ccy) <= HOME_R) { near = v.name; break; } }
    if (near) r.res = { k: '딴 마을로 감', day, days: day - r.d0, to: near };
  }
  // 하루 걸러 쓰이는 war 로그의 경계양보 줄 수(500줄 상한 — 참고)
  try { const W = globalThis.__t1462W; const lg = W && W._warStats && W._warStats.log; if (lg) rec.warLogTerr = lg.filter((s) => /경계양보/.test(s)).length; rec.warLogLen = lg ? lg.length : null; } catch (e) { }
}
function dump() {
  try {
    const out = Object.assign({}, rec, { fledSummary: summary() });
    fs.writeFileSync(OUT, JSON.stringify(out));
  } catch (e) { err(e); }
}
function summary() {
  const by = {}; let open = 0;
  for (const r of rec.fled) { const k = r.res ? r.res.k : '판 끝까지 길 위(또는 아직)'; by[k] = (by[k] || 0) + 1; if (!r.res) open++; }
  return { n: rec.fled.length, by };
}
let Ev = null; try { Ev = require(path.join(ROOT, 'server', 'events')); } catch (e) { err(e); }
if (Ev && typeof Ev.createLedger === 'function') {
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
    Lg.scanDay = function (world, day) {
      const r = sd.apply(this, arguments);
      try { rec.hooked.scan++; const d = day | 0; if (d !== lastTrackDay) { lastTrackDay = d; track(d); if (d - lastDump >= 30) { lastDump = d; dump(); } } } catch (e) { err(e); }
      return r;
    };
    return Lg;
  };
}
process.on('exit', () => { try { if (rec.lastDay) track(rec.lastDay); } catch (e) { } dump(); });
if (FIX) FIX.track = track, FIX.dump = dump;
