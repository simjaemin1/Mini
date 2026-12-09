'use strict';
// (@regress 없음 — 러너 밖 · T1607 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1607-probe.js — 두 시계 나란히: 쫓기 한 번의 길이 · 놓친 까닭 · 몸 시간 쓰임(라벨별 · 잠) · 맞음 · 요양 (T1607) ===
//   쓰는 법: T1607_PROBE=<폴더> NODE_OPTIONS="--require scripts/lib-t1607-probe.js --require scripts/lib-t1589-probe.js" node scripts/t1331-run.js …
//   ⚠env `T1607_PROBE` 가 없거나 존 아이(`server/zone.js` = argv[1])가 아니면 아무것도 안 건다. 세계 0 — 읽기만(주사위 0 · 게임 객체에 쓰기 0 ·
//   감싼 함수는 같은 값을 그대로 돌려준다 · 객체에 얹는 표식은 `_t1607*` 한 줄뿐 — 읽기 전용 아님을 인정하되 세계 값에는 안 쓰인다).
//   쫓기 한 번 = 사냥꾼 대리(`a._real`)의 두뇌 걸음에서 행동이 접근 · 잠행 · 추적 인 동안 이어진 구간(게임분 = 두뇌 걸음 dt 의 합 · 두 시계 같은 단위).
//   끝난 까닭 = 구간이 끝난 걸음 직전의 표적(`a._bm`) 상태로 가른다:
//     kill(사체가 새로 앉음 · 회수 · 수확) · rest(맞아 요양) · flee(표적이 도주 중 · fcd) · out_of_sight(표적이 살아 있고 216m 밖) · removed(표적이 판 명부에서 빠짐 = 잠듦 · 깨움 판정)
//     · target_dead(다른 까닭으로 죽음) · no_target(표적 없이 수색으로 바뀜) · budget(하루 몫 소진 귀환) · released(몇 분 넘게 두뇌 걸음이 끊김 = 대리가 판에서 풀림) · retarget(그 밖 — 가까운 표적 · 다른 표적)
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1607_PROBE && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1607_PROBE;
const ROOT = path.resolve(path.dirname(A1), '..');
try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
const OUTF = path.join(DIR, 't1607.json');
const Module = require('module');
const SNIP_V = `\n;(function(){ var H = global.__T1607P; if (!H) return; try { H.V = { state: state }; H.vhit = 1;
  var lt = module.exports.npcLifeTick;
  if (lt) module.exports.npcLifeTick = function(npc, now){ var t0; try { t0 = H.preLife(npc, now); } catch (e) { H.err(e); } var r = lt.apply(this, arguments); try { H.postLife(npc, now, t0); } catch (e) { H.err(e); } return r; };
} catch (e) { H.err(e); } })();\n`;
const SNIP_W = `\n;(function(){ var P = global.__T1607P; if (!P) return; try { P.W = { Px: _t1393Px, F: _t1393F, on: !!T1393 }; P.whit = 1;
  if (T1393) {
    var hw = H;
    var hb = _hunterBrain; _hunterBrain = function(a, s, dt){ var p0; try { p0 = P.pre(a, s, dt, lifeGM); } catch (e) { P.err(e); } var r = hb.apply(this, arguments); try { P.post(a, s, dt, p0, lifeGM); } catch (e) { P.err(e); } return r; };
    var sl = _t1393Sleep; _t1393Sleep = function(B, F, lm){ try { P.onSleep(F, lm); } catch (e) { P.err(e); } return sl.apply(this, arguments); };
    var wk = _t1393Wake; _t1393Wake = function(B, F, b, em){ var r = wk.apply(this, arguments); try { P.onWake(); } catch (e) { P.err(e); } return r; };
    var tk = _t1393Tick; _t1393Tick = function(now){ try { P.tickPre(now, hw, _t1393Px, lifeGM); } catch (e) { P.err(e); } return tk.apply(this, arguments); };
  }
} catch (e) { P.err(e); } })();\n`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + SNIP_V;
    else if (filename === path.join(ROOT, 'server', 'wildlife.js')) arguments[0] = content + SNIP_W;
  }
  return _compile.apply(this, arguments);
};

const err = { n: 0, first: [] };
const H = global.__T1607P = { V: null, W: null, vhit: 0, whit: 0, err: (e) => { err.n++; if (err.first.length < 5) err.first.push(String(e && e.stack || e).slice(0, 300)); } };
const CH = new Set(['접근', '잠행', '추적']);
const SEE_R = 216;

// ── 쫓기 구간 ─────────────────────────────────────────────────────────────────────────────
const EP = new Map();       // pid → 열린 구간
const EPS = [];             // 닫힌 구간 [시작 gm, 길이(분), 까닭, 종, 표적 거리 시작, 표적 거리 끝]
const CAUSE = {};
const S = { brainCalls: 0, brainMin: 0, wakes: 0, sleeps: 0, sleepWhileTargeted: 0, hits: 0, hitDmg: 0, rest: 0, dead: 0, hitBodies: new Set(), restBodies: new Set(), multiHit: 0, hitCnt: new Map(), delRest: 0, delDead: 0, delOther: 0 };
const spOf = (m) => (m && m.type) || '?';
function closeEp(pid, E, why, endGm) {
  EPS.push([+E.g0.toFixed(2), +E.len.toFixed(2), why, E.sp, E.d0 == null ? null : Math.round(E.d0), E.d1 == null ? null : Math.round(E.d1)]);
  CAUSE[why] = (CAUSE[why] || 0) + 1; EP.delete(pid);
}
H.pre = function (a, s, dt, gm) {
  const rp = a._real; if (!rp) return null;
  const pid = rp.pid; S.brainCalls++; S.brainMin += dt;
  const E = EP.get(pid);
  if (E && gm - E.last > 6) closeEp(pid, E, 'released', gm);   // 몇 분 넘게 두뇌 걸음이 끊김 = 대리가 풀렸다 다시 들었다
  return { act: a.action || '', bm: a._bm || null, tg: a._tgt || null, carc: a._carc || null, rest: !!a.rest, bmSt: a._bm ? a._bm.st : null, bmFcd: a._bm ? (a._bm.fcd || 0) : 0, bmHp: a._bm ? a._bm.hp : null,
    d: a._bm ? Math.hypot(a._bm.px - a.px, a._bm.py - a.py) : null, mobsHas: (a._bm && s && s.mobs) ? s.mobs.indexOf(a._bm) >= 0 : false, pid };
};
H.post = function (a, s, dt, p0, gm) {
  const rp = a._real; if (!rp || !p0) return;
  const pid = p0.pid, ac = a.action || '';
  let E = EP.get(pid);
  const held0 = !!p0.bm, held1 = !!a._bm;
  if (!E) {
    if (held0 || held1) EP.set(pid, E = { g0: gm - (held0 ? dt : 0), len: 0, last: gm, sp: spOf(p0.bm || a._bm), d0: p0.d, d1: p0.d });
    else return;
  }
  if (held0) { E.len += dt; E.last = gm; if (p0.d != null) E.d1 = p0.d; if (E.sp === '?' && p0.bm) E.sp = spOf(p0.bm); }
  if (a._bm !== p0.bm) {   // 표적을 놓았거나 바꿨다 — 구간 끝 · 까닭
    let why;
    if ((a._carc && a._carc !== p0.carc) || ac === '회수' || ac === '수확') why = 'kill';
    else if (a.rest) why = 'rest';
    else if (ac === '귀환') why = 'budget';
    else if (!p0.bm) why = 'no_target';
    else if (p0.bmHp != null && p0.bmHp <= 0 || p0.bmSt === 'dead') why = 'target_dead';
    else if (p0.bmSt === 'flee' || p0.bmFcd > 0) why = 'flee';
    else if (!p0.mobsHas) why = 'removed';
    else if (p0.d != null && p0.d > SEE_R) why = 'out_of_sight';
    else why = a._bm ? 'switch' : 'dropped_in_range';
    closeEp(pid, E, why, gm);
    if (a._bm) EP.set(pid, { g0: gm, len: 0, last: gm, sp: spOf(a._bm), d0: Math.hypot(a._bm.px - a.px, a._bm.py - a.py), d1: null });
  }
};
H.onSleep = function (F, lm) {
  S.sleeps++;
  for (const pr of F.ag) if (pr._bm === lm || pr._tgt === lm) { S.sleepWhileTargeted++; break; }
};
H.onWake = function () { S.wakes++; };

// ── 맞음 · 요양 · 죽음(몸 쪽 — damagePlayer 문) ───────────────────────────────────────────
let dpWrapped = false;
H.tickPre = function (now, hw, Px, gm) {
  if (!dpWrapped && hw && typeof hw.damagePlayer === 'function') {
    dpWrapped = true; const o = hw.damagePlayer;
    hw.damagePlayer = function (p, d, cause) {
      let h0 = null, hunter = false;
      try { hunter = !!(p && p.isNpc && p.simJob === 'hunter' && typeof cause === 'string' && cause.indexOf('wild:') === 0); if (hunter) h0 = p.hp; } catch (e) {}
      const r = o.apply(this, arguments);
      try { if (hunter) { S.hits++; S.hitDmg += d || 0; const c = (S.hitCnt.get(p.pid) || 0) + 1; S.hitCnt.set(p.pid, c); if (c === 2) S.multiHit++; S.hitBodies.add(p.pid); } } catch (e) { H.err(e); }
      return r;
    };
  }
  if (Px && !Px.__t1607) {
    Px.__t1607 = 1; const od = Px.delete;
    Px.delete = function (k) { try { const pr = this.get(k); if (pr) { if (pr._dead) { S.delDead++; S.dead++; } else if (pr.rest) { S.delRest++; S.rest++; S.restBodies.add(k); } else S.delOther++; } } catch (e) { H.err(e); } return od.apply(this, arguments); };
  }
};

// ── 몸 시간 쓰임(라벨별) ──────────────────────────────────────────────────────────────────
const LAB = {};          // 라벨 → 게임분(사냥꾼 몸 · 두뇌가 안 쥔 구간 · 마지막 상태가 이어진 것으로 채움)
const OWN = {};          // 두뇌가 쥔 구간 행동 → 게임분
const NR = new Map();    // pid → { lastNow, lastLab }
let tracked = 0, ownTracked = 0;
function nr(p) { let R = NR.get(p.pid); if (!R) NR.set(p.pid, R = { lastNow: null, lastLab: null }); return R; }
const isOwned = (p) => { const pr = H.W && H.W.Px.get(p.pid); return !!(pr && pr._own && pr.state === 'work'); };
const bodies = new Set();
H.preLife = function (npc, now) {
  if (npc.simJob !== 'hunter') return null;
  const R = nr(npc), st = H.V && H.V.state, dm = st && st.dayMs;
  bodies.add(npc.pid);
  if (R.lastNow != null && dm > 0 && R.lastLab != null) { const dg = Math.min(1440, Math.max(0, (now - R.lastNow) * 1440 / dm)); LAB[R.lastLab] = (LAB[R.lastLab] || 0) + dg; tracked += dg; }
  return R;
};
H.postLife = function (npc, now, R) {
  if (!R) return;
  R.lastNow = now;
  if (isOwned(npc)) { R.lastLab = null; return; }   // 두뇌가 쥔 몸은 아래 두뇌 걸음이 센다
  R.lastLab = npc._rest ? '요양' : (npc._lifeAct || '(없음)');
};
const _post0 = H.post;
H.post = function (a, s, dt, p0, gm) {
  _post0(a, s, dt, p0, gm);
  const rp = a._real; if (!rp || !p0) return;
  const k = p0.act || '(없음)'; OWN[k] = (OWN[k] || 0) + dt; ownTracked += dt;
};

function pct(arr, q) { if (!arr.length) return null; const i = Math.min(arr.length - 1, Math.floor(q * arr.length)); return arr[i]; }
function save() {
  try {
    for (const [pid, E] of [...EP]) closeEp(pid, E, 'open_at_end', 0);
    const lens = EPS.map((e) => e[1]).sort((x, y) => x - y);
    const sum = lens.reduce((x, y) => x + y, 0);
    const byCause = {}; for (const e of EPS) { const o = byCause[e[2]] || (byCause[e[2]] = { n: 0, min: 0 }); o.n++; o.min += e[1]; }
    const bySp = {}; for (const e of EPS) { const o = bySp[e[3]] || (bySp[e[3]] = { n: 0, min: 0, kill: 0 }); o.n++; o.min += e[1]; if (e[2] === 'kill') o.kill++; }
    const out = {
      probe: 'T1607', epN: EPS.length, epMeanMin: EPS.length ? sum / EPS.length : null, epMedMin: pct(lens, 0.5), epP90Min: pct(lens, 0.9), epMaxMin: lens[lens.length - 1] || null, epTotMin: sum,
      byCause, bySp, brain: { calls: S.brainCalls, min: S.brainMin }, wakes: S.wakes, sleeps: S.sleeps, sleepWhileTargeted: S.sleepWhileTargeted,
      hits: S.hits, hitDmg: S.hitDmg, hitBodies: S.hitBodies.size, multiHit: S.multiHit, rest: S.rest, restBodies: S.restBodies.size, dead: S.dead, delOther: S.delOther,
      lab: LAB, own: OWN, tracked, ownTracked, hunterBodies: bodies.size, eps: EPS.length > 4000 ? EPS.slice(0, 4000) : EPS, hits_: { v: H.vhit, w: H.whit }, err,
    };
    fs.writeFileSync(OUTF, JSON.stringify(out));
  } catch (e) { try { fs.writeFileSync(OUTF + '.err', String(e && e.stack || e)); } catch (x) {} }
}
process.on('exit', () => { try { save(); } catch (e) {} });
