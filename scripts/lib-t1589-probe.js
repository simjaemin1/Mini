'use strict';
// (@regress 없음 — 러너 밖 · T1589 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1589-probe.js — 사냥꾼 몸날 깔때기 · 몸 시간 쓰임 · 짐승 공급 · 장부 대 몸(T1589 · 사냥 켬 판에서 마을이 굶는 이유) ===
//   쓰는 법: T1589_PROBE=<폴더> NODE_OPTIONS="--require scripts/lib-t1589-probe.js" node scripts/t1331-run.js <outdir> <표지> hanbando <씨> <날> --env "<켬 목록>"
//   ⚠env `T1589_PROBE` 가 없거나 존 아이(`server/zone.js` = argv[1])가 아니면 아무것도 안 건다. 세계 0 — 읽기만(주사위 0 · 게임 객체에 쓰기 0 · 함수 감싸기는 같은 값을 그대로 돌려준다).
//   감싸는 곳(컴파일 때 모듈 끝에 한 조각 덧붙임 · lib-t1567 와 같은 길): villages `_t1195HuntIn`(하루 경계 · 어제 몸날 마감) · wildlife `_hunterBrain`(몸 하나가 한 걸음) ·
//     `_t1393Wake`(짐승 깨움) · `_t1393Tick`(1초 표본) · econ `huntToGranary`(곳간에 든 고기) · beast-body `breedWeek` · `diedAt`.
//   몸날 = 그 마을의 하루 경계(`_t1195HuntIn`) 둘 사이 · 사냥꾼(`simJob==='hunter'`) 몸 하나.
//   깔때기(가장 멀리 간 단계 · 앞 단계를 다 품는다):
//     나섬  = 그날 경계 때 서 있던 자리(자정 = 집)에서 300px 넘게 간 적 있다, 또는 닿음(아래) — 일터가 집 300px 안인 몸도 '나선' 것으로 센다(그 수는 `atWithin300pxOfHome` 에 따로)
//     닿음  = 사냥판 대리가 몸을 쥔 적 있다(`pr._own` · 일터 900px 안) 또는 생활층 표식 `p._t1195At`
//     봄    = 대리 두뇌가 먹잇감 표적을 쥔 적 있다(`a._bm` | `a._tgt`)
//     쫓음  = 대리 행동이 접근 · 잠행 · 추적 중 하나(`a.action` — 엄밀한 '추적'은 따로 센다)
//     잡음  = 그날 쓰러뜨린 마리 > 0(`_huntKil` 늘어남 · 경계에서 읽은 값 중 큰 쪽)
//     넣음  = 잡은 마리가 있고 그날 몫이 열려 있었다(`_t1195Open`) → 경계 정산 ① 이 그 마리를 곳간에 넣는다(마을 합은 `_t1195Got` 차로 맞춰 본다)
//   시간 쓰임: 1초(가상 시계) 표본 · 틱 사이 간격을 무게로 · 몸날마다 쓰임 몫 × 24 = 게임 시간. 대리가 쥔 몸은 그 행동(수색 · 접근/잠행 · 추적 · 회수 · 수확 · 귀환),
//     안 쥔 몸은 집 근처(300px 안) = home · 밖 + 아직 안 닿음 = to_ground · 밖 + 닿은 뒤 = walk_home · 요양 = rest.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1589_PROBE && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1589_PROBE;
const ROOT = path.resolve(path.dirname(A1), '..');
try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
const JL = path.join(DIR, 'days.jsonl'), SUM = path.join(DIR, 'summary.json');
try { fs.writeFileSync(JL, ''); } catch (e) {}
const Module = require('module');
const SNIP_V = `\n;(function(){ var H = global.__T1589P; if (!H) return; try { H.V = { state: state }; H.vhit = 1;
  var o1 = _t1195HuntIn; _t1195HuntIn = function(vil){ var tok; try { tok = H.preIn(vil); } catch (e) { H.err(e); } var r = o1.apply(this, arguments); try { H.postIn(vil, tok); } catch (e) { H.err(e); } return r; };
  var lt = module.exports.npcLifeTick;
  if (lt) module.exports.npcLifeTick = function(npc, now){ var t0; try { t0 = H.preLife(npc, now); } catch (e) { H.err(e); } var r = lt.apply(this, arguments); try { H.postLife(npc, now, t0); } catch (e) { H.err(e); } return r; };
} catch (e) { H.err(e); } })();\n`;
const SNIP_W = `\n;(function(){ var H = global.__T1589P; if (!H) return; try { H.W = { Px: _t1393Px, F: _t1393F, St: _t1393St, on: !!T1393 }; H.whit = 1;
  if (T1393) {
    var hb = _hunterBrain; _hunterBrain = function(a, s, dt){ var p0; try { p0 = H.preBrain(a, s, dt); } catch (e) { H.err(e); } var r = hb.apply(this, arguments); try { H.postBrain(a, s, dt, p0); } catch (e) { H.err(e); } return r; };
    var wk = _t1393Wake; _t1393Wake = function(B, F, b, em){ var r = wk.apply(this, arguments); try { H.onWake(F, b); } catch (e) { H.err(e); } return r; };
    var tk = _t1393Tick; _t1393Tick = function(now){ var r = tk.apply(this, arguments); try { H.onTick(now); } catch (e) { H.err(e); } return r; };
  }
} catch (e) { H.err(e); } })();\n`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + SNIP_V;
    else if (filename === path.join(ROOT, 'server', 'wildlife.js')) arguments[0] = content + SNIP_W;
  }
  return _compile.apply(this, arguments);
};

const CATS = ['home', 'to_ground', 'search', 'stalk', 'chase', 'retrieve', 'butcher', 'field_return', 'ground_other', 'walk_home', 'rest', 'away_other'];
const CI = {}; CATS.forEach((c, i) => { CI[c] = i; });
const ACT_CAT = { '수색': 'search', '접근': 'stalk', '잠행': 'stalk', '추적': 'chase', '회수': 'retrieve', '수확': 'butcher', '귀환': 'field_return' };
const FUN = ['n', 'out', 'at', 'see', 'chase', 'kill', 'put'];
const OUT_PX = 300;
const err = { n: 0, first: [] };
const H = global.__T1589P = { V: null, W: null, vhit: 0, whit: 0, err: (e) => { err.n++; if (err.first.length < 5) err.first.push(String(e && e.stack || e).slice(0, 300)); } };

// ── 몸날 기록(몸 pid 마다 · 우리 쪽 Map 만) ─────────────────────────────────────────────
const recs = new Map();
function rec(p) {
  let R = recs.get(p.pid);
  if (!R) recs.set(p.pid, R = { p0x: null, p0y: null, maxD: 0, at: 0, own: 0, see: 0, chase: 0, hard: 0, kil: 0, rest: 0, mob: 0, got: 0, w: 0, lastNow: null, lastCat: -1, wsD: 0, huntOn: 0, t: new Float64Array(CATS.length) });
  return R;
}
const G = {
  fun: Array(FUN.length).fill(0), reasons: {}, tu: new Float64Array(CATS.length), anom: 0, nonMono: {}, labHist: {}, brainMin: {}, bodyDays: 0,
  anomSample: [], nearSite: 0, killOpenMismatch: 0, covRaw: 0, covN: 0, killSum: 0, putSum: 0,
};
const VF = new Map();   // 마을 이름 → { fun[], reasons{}, tu[] }  (판 내내 누계)
const vfOf = (nm) => { let o = VF.get(nm); if (!o) VF.set(nm, o = { fun: Array(FUN.length).fill(0), reasons: {}, tu: new Float64Array(CATS.length) }); return o; };
const econName = new WeakMap();
const nameOf = (ev) => econName.get(ev) || ev.name || ev.id || '?';

// ── 짐승 쪽 누계(무리터 vid 마다) ────────────────────────────────────────────────────────
const BS = new Map();
const bs = (v) => { let o = BS.get(v); if (!o) BS.set(v, o = { born: 0, starve: 0, hunted: 0, seen: 0, died_other: 0, wakes: 0, kills: 0, awakeSum: 0, awakeN: 0, agSum: 0 }); return o; };

// ── 곳간 쪽(econ huntToGranary) ───────────────────────────────────────────────────────
const E = require(path.join(ROOT, 'sim', 'economy-sim'));
const PUT = new Map();       // 마을 이름 → { winReq, winG, winOther, extReq, extG, extOther }(창 = 경계 정산 안)
const putOf = (nm) => { let o = PUT.get(nm); if (!o) PUT.set(nm, o = { winReq: 0, winG: 0, winOther: 0, extReq: 0, extG: 0, extOther: 0 }); return o; };
let WIN = null;
if (E && typeof E.huntToGranary === 'function') {
  const o = E.huntToGranary;
  E.huntToGranary = function (v, item, units) {
    const g = o.apply(this, arguments);
    try {
      const nm = v ? nameOf(v) : '?', P = putOf(nm), win = WIN === nm;
      if (item === 'meat') { if (win) { P.winReq += units; P.winG += g || 0; } else { P.extReq += units; P.extG += g || 0; } }
      else if (win) P.winOther += units; else P.extOther += units;
    } catch (e) { H.err(e); }
    return g;
  };
}

// ── 날 줄 · 쓰기 ──────────────────────────────────────────────────────────────────────
const out = [];
function wr(o) { out.push(JSON.stringify(o)); if (out.length >= 200) flush(); }
function flush() { if (!out.length) return; try { fs.appendFileSync(JL, out.join('\n') + '\n'); } catch (e) {} out.length = 0; }
let lastDay = null, wallT0 = process.hrtime.bigint(), lastCpu = 0;
const dayOfVil = (vil) => { const w = vil && vil.econ && vil.econ._world; return w && typeof w.day === 'number' ? w.day : (vil && vil.econ && typeof vil.econ.day === 'number' ? vil.econ.day : null); };
let B_ = null;
function beastHook() {
  let B = null; try { B = require(path.join(ROOT, 'server', 'beast-body')).current; } catch (e) {}
  if (!B || B === B_) return B;
  B_ = B;
  if (B.breedWeek && !B.breedWeek.__p) { const o = B.breedWeek; B.breedWeek = function (v, day) { const r = o.apply(this, arguments); try { if (r) { const s = bs(v); s.born += r.born | 0; s.starve += r.died | 0; } } catch (e) { H.err(e); } return r; }; B.breedWeek.__p = 1; }
  if (B.diedAt && !B.diedAt.__p) { const o = B.diedAt; B.diedAt = function (id, cause) { let h = null; try { const b = B.W.bodies.get(id); h = b ? b.home : null; } catch (e) {} const r = o.apply(this, arguments); try { if (h != null) { const s = bs(h); if (cause === 'hunt') s.hunted++; else if (cause === 'seen') s.seen++; else s.died_other++; } } catch (e) { H.err(e); } return r; }; B.diedAt.__p = 1; }
  return B;
}
function habTable() {
  const B = beastHook(); if (!B) return null;
  const st = H.V && H.V.state, nm = new Map();
  if (st && st.villages) for (const v of st.villages) nm.set(v.dbId != null ? v.dbId : v.name, v.name);
  const rows = [];
  const agOf = new Map();
  if (H.W) for (const pr of H.W.Px.values()) if (pr._own && pr._fk != null) agOf.set(pr._fk, (agOf.get(pr._fk) || 0) + 1);
  for (const [v, h] of B.W.hab) {
    const s = bs(v), n = B.nOf(v), K = B.Kof(v);
    rows.push([nm.get(v) || v, n, +K.toFixed(1), h.set.size, s.born, s.starve, s.hunted, s.seen, s.wakes, s.kills, agOf.get(v) || 0, s.awakeN ? +(s.awakeSum / s.awakeN).toFixed(2) : 0]);
  }
  return rows;
}
const HAB_COLS = ['village', 'bodies', 'K', 'cells', 'bornCum', 'starveCum', 'huntedCum', 'seenCum', 'wakesCum', 'killsCum', 'ownedHunters', 'awakeMean'];
let dayLines = 0;
function dayLine(day) {
  const W = H.W, S = W && W.St, B = beastHook();
  const cpu = (() => { const u = process.cpuUsage(); return u.user + u.system; })();
  const o = { t: 'd', d: day, wall: +(Number(process.hrtime.bigint() - wallT0) / 1e9).toFixed(1), cpu, bodies: B ? B.alive() : null, hab: habTable() };
  if (S) o.st = { wake: S.wake, sleep: S.sleep, hunt: S.hunt, seen: S.seen, cap: S.cap, cut: S.cut, butch: S.butch, steps: S.steps, huntMin: +S.huntMin.toFixed(1), awakePeak: S.awakePeak, own: S.own };
  wr(o); dayLines++;
}

// ── villages: 하루 경계 ────────────────────────────────────────────────────────────────
H.preIn = function (vil) {
  if (!vil || !vil.econ) return null;
  const ev = vil.econ, nm = vil.name; econName.set(ev, nm);
  const day = dayOfVil(vil);
  if (day !== lastDay) { lastDay = day; try { dayLine(day); } catch (e) { H.err(e); } if (day % 10 === 0) save(); }
  const pl = H.V && H.V.state && H.V.state.deps && H.V.state.deps.players;
  const tok = { nm, day, D: ev._huntOutLast, bal0: ev._t1195Bal, got0: vil._t1195Got || 0, fun: Array(FUN.length).fill(0), reasons: {}, tu: new Float64Array(CATS.length), kilOpen: 0, kilAll: 0, nb: 0 };
  if (pl) for (const pid of (vil.npcPids || [])) {
    const p = pl.get(pid); if (!p || p.simJob !== 'hunter') continue;
    const R = recs.get(pid);
    tok.nb++;
    const kil = Math.max(R ? R.kil : 0, p._huntKil || 0);
    const w = R && R.w > 0 ? R.w : 0;
    const at = !!(R && R.own) || !!p._t1195At || !!(R && R.at), far = !!(R && R.maxD > OUT_PX), out = far || at, see = !!(R && R.see), chase = !!(R && R.chase), killed = kil > 0, put = killed && !!p._t1195Open;
    const fl = [true, out, at, see, chase, killed, put];
    let top = 0; for (let i = 0; i < fl.length; i++) if (fl[i]) top = i;
    if (at && !far) G.nearSite++;
    if (false && G.anomSample.length < 12) G.anomSample.push({ v: nm, d: day, maxD: R ? +R.maxD.toFixed(0) : null, wsD: R ? +R.wsD.toFixed(0) : null, own: R ? R.own : null, atR: R ? R.at : null, atP: p._t1195At || 0, p0: R && R.p0x != null ? [R.p0x | 0, R.p0y | 0] : null, pos: [p.x | 0, p.y | 0], ws: p._workSite ? [p._workSite.x | 0, p._workSite.y | 0] : null });
    for (let i = 1; i < fl.length; i++) if (fl[i] && !fl[i - 1]) { G.anom++; G.nonMono[FUN[i]] = (G.nonMono[FUN[i]] || 0) + 1; }
    for (let i = 0; i <= top; i++) tok.fun[i]++;   // 앞 단계를 다 품는다
    // 떨어진 까닭(그 단계에서 멈춘 몸)
    let why = null;
    if (top === 0) why = (R && R.rest) ? 'rest' : (!p._workSite ? 'no_site' : (R && R.wsD > 0 && R.wsD <= OUT_PX ? 'site_near_home' : (R && R.huntOn ? 'huntOn_not_walked' : 'not_dispatched')));
    else if (top === 1) why = (R && R.rest) ? 'rest' : 'left_not_reached';
    else if (top === 2) why = (R && R.mob > 0) ? 'reached_beasts_awake_no_target' : 'reached_no_beast_awake';
    else if (top === 3) why = 'saw_not_pursued';
    else if (top === 4) why = 'pursued_no_kill';
    else if (top === 5) why = 'kill_but_not_open';
    else why = 'put';
    tok.reasons[why] = (tok.reasons[why] || 0) + 1;
    tok.kilAll += kil; if (p._t1195Open) tok.kilOpen += kil;
    {   // 시간 쓰임 — 생활층이 안 부른 틈(쉬는 몸은 건너뛴다)은 마지막으로 본 상태가 이어진 것으로 채운다(대리가 쥔 채 끝난 몸은 채우지 않는다)
      const t = R ? R.t : new Float64Array(CATS.length); let w = R ? R.w : 0;
      G.covRaw += Math.min(1, w / 1440); G.covN++;
      const rem = 1440 - w;
      if (rem > 0) { const c = R ? (R.lastCat >= 0 ? R.lastCat : (R.lastNow == null ? CI.home : -1)) : CI.home; if (c >= 0) { t[c] += rem; w += rem; } }
      if (w > 0) { const den = Math.max(w, 1440); for (let i = 0; i < CATS.length; i++) tok.tu[i] += t[i] / den * 24; }
    }
    // 다음 몸날을 연다
    if (R) { R.p0x = p.x; R.p0y = p.y; R.maxD = 0; R.at = 0; R.own = 0; R.see = 0; R.chase = 0; R.hard = 0; R.kil = 0; R.rest = 0; R.mob = 0; R.w = 0; R.wsD = 0; R.huntOn = 0; R.t.fill(0); }
  }
  WIN = nm; return tok;
};
H.postIn = function (vil, tok) {
  WIN = null;
  if (!tok) return;
  const nm = tok.nm, ev = vil.econ, P = putOf(nm), VFo = vfOf(nm);
  const gotD = (vil._t1195Got || 0) - tok.got0;
  G.killSum += tok.kilOpen; G.putSum += gotD; if (gotD !== tok.kilOpen) G.killOpenMismatch++;
  for (let i = 0; i < FUN.length; i++) { G.fun[i] += tok.fun[i]; VFo.fun[i] += tok.fun[i]; }
  G.bodyDays += tok.nb;
  for (const k in tok.reasons) { G.reasons[k] = (G.reasons[k] || 0) + tok.reasons[k]; VFo.reasons[k] = (VFo.reasons[k] || 0) + tok.reasons[k]; }
  for (let i = 0; i < CATS.length; i++) { G.tu[i] += tok.tu[i]; VFo.tu[i] += tok.tu[i]; }
  const npcs = (ev.npcs || []).length, hunE = (ev.counts && ev.counts.hunter) || 0;
  const r = (x) => +(+x).toFixed(3);
  wr({ t: 'v', d: tok.day, v: nm, pop: npcs, hunE, hunB: tok.nb, D: r(tok.D || 0), bal0: r(tok.bal0 || 0), bal1: r(ev._t1195Bal || 0),
    putReq: r(P.winReq), putG: r(P.winG), putOth: r(P.winOther), ext: r(P.extG), animals: gotD, kil: tok.kilAll, kilOpen: tok.kilOpen,
    dead: ev._fdDeadTot || vil._fdDeadTot || 0, fun: tok.fun, why: tok.reasons, tu: Array.from(tok.tu, (x) => +x.toFixed(2)) });
  P.winReq = P.winG = P.winOther = P.extReq = P.extG = P.extOther = 0;
};

// ── wildlife: 걸음 · 깨움 · 표본 ─────────────────────────────────────────────────────────
H.preBrain = function (a, s, dt) { const rp = a._real; return { k: rp ? (rp._huntKil || 0) : 0, act: a.action || '' }; };
H.postBrain = function (a, s, dt, p0) {
  const rp = a._real; if (!rp || !p0) return;
  const R = rec(rp);
  R.own = 1;
  if (R.p0x == null) { R.p0x = rp.x; R.p0y = rp.y; }
  { const d = Math.hypot(rp.x - R.p0x, rp.y - R.p0y); if (d > R.maxD) R.maxD = d; }
  const dk = (rp._huntKil || 0) - p0.k; if (dk > 0) { R.kil += dk; if (a._fk != null) bs(a._fk).kills += dk; }
  if (a._bm || a._tgt) R.see = 1;
  const ac = a.action || '';
  if (ac === '접근' || ac === '잠행' || ac === '추적' || p0.act === '접근' || p0.act === '잠행' || p0.act === '추적') R.chase = 1;
  if (ac === '추적' || p0.act === '추적') R.hard = 1;
  if (s && s.mobs && s.mobs.length > R.mob) R.mob = s.mobs.length;
  const c = ACT_CAT[p0.act] || (p0.act ? 'ground_other' : 'ground_other');
  G.brainMin[c] = (G.brainMin[c] || 0) + dt;
  R.t[CI[c]] += dt; R.w += dt;
};
H.onWake = function (F, b) { if (F && F.key != null) bs(F.key).wakes++; };
// 생활층 몸 한 걸음(`npcLifeTick` — 판 시계 토막마다 불린다): 지난 호출 이후 간격을 "지난 호출이 끝났을 때의 상태"에 얹는다. 대리가 쥔 몸은 두뇌 걸음(`postBrain`)이 센다.
const isOwned = (p) => { const pr = H.W && H.W.Px.get(p.pid); return !!(pr && pr._own && pr.state === 'work'); };
H.preLife = function (npc, now) {
  if (npc.simJob !== 'hunter') return null;
  const R = rec(npc), st = H.V && H.V.state, dm = st && st.dayMs;
  if (R.lastNow != null && dm > 0 && R.lastCat >= 0) { const dg = Math.max(0, (now - R.lastNow) * 1440 / dm); R.t[R.lastCat] += dg; R.w += dg; }
  return R;
};
H.postLife = function (npc, now, R) {
  if (!R) return;
  if (R.p0x == null) { R.p0x = npc.x; R.p0y = npc.y; }
  const d = Math.hypot(npc.x - R.p0x, npc.y - R.p0y); if (d > R.maxD) R.maxD = d;
  if (npc._t1195At) R.at = 1;
  if (npc._rest) R.rest = 1;
  if (npc._huntOn) R.huntOn = 1;
  { const ws = npc._workSite; if (ws && R.p0x != null) { const wd = Math.hypot(ws.x - R.p0x, ws.y - R.p0y); if (wd > R.wsD) R.wsD = wd; } }
  R.lastNow = now;
  let cat;
  if (isOwned(npc)) { R.own = 1; cat = -1; }
  else if (npc._rest) cat = CI.rest;
  else if (d <= OUT_PX) cat = CI.home;
  else if (R.at || R.own) cat = CI.walk_home;
  else cat = CI.to_ground;
  R.lastCat = cat;
  if (cat === CI.home || cat === CI.to_ground || cat === CI.walk_home || cat === CI.rest) { const l = npc._lifeAct || '(없음)'; G.labHist[l] = (G.labHist[l] || 0) + 1; }
};
H.onTick = function (now) {
  if (H.W) for (const [k, F] of H.W.F) { const s = bs(k); s.awakeSum += F.nAw || (F.s && F.s.mobs ? F.s.mobs.length : 0); s.awakeN++; }
};

function save() {
  flush();
  try {
    const S = H.W && H.W.St;
    const sum = {
      probe: 'T1589', lastDay, timeCoverageRaw: G.covN ? +(G.covRaw / G.covN).toFixed(3) : null, cats: CATS, funnelCols: FUN, bodyDays: G.bodyDays, funnel: G.fun, reasons: G.reasons, timeUseHoursPerBodyDay: Array.from(G.tu, (x) => G.bodyDays ? +(x / G.bodyDays).toFixed(3) : 0),
      nonMonotone: { total: G.anom, by: G.nonMono, sample: G.anomSample }, atWithin300pxOfHome: G.nearSite, killVsPutMismatchDays: G.killOpenMismatch, killOpenSum: G.killSum, putAnimalsSum: G.putSum,
      brainMinutes: G.brainMin, labelCalls: G.labHist,
      perVillage: Object.fromEntries([...VF].map(([k, o]) => [k, { fun: o.fun, reasons: o.reasons, tuH: Array.from(o.tu, (x) => o.fun[0] ? +(x / o.fun[0]).toFixed(2) : 0) }])),
      habCols: HAB_COLS, hab: habTable(), t1393St: S ? JSON.parse(JSON.stringify(S)) : null, hits: { v: H.vhit, w: H.whit }, dayLines,
      wallSec: +(Number(process.hrtime.bigint() - wallT0) / 1e9).toFixed(1), err,
    };
    fs.writeFileSync(SUM, JSON.stringify(sum));
  } catch (e) { try { fs.writeFileSync(SUM + '.err', String(e && e.stack || e)); } catch (x) {} }
}
process.on('exit', () => { try { save(); } catch (e) {} });
