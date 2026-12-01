// (@regress 없음 — 러너 밖 · T1520 판 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1520-flow-probe.js — 해치는 봇의 땅 몫(마을 곁 사유지)을 놓고: 땅 원한이 잃은 값으로 쌓이는 날 · 선을 넘은 뒤 토벌 흐름(떼어 둠 · 떠남 · 한 일 · 푼 칸) · 값 표 ==========
//   쓰는 법: `NODE_OPTIONS="--require <t745-vclock> --require $PWD/scripts/t1520-flow-probe.js" T1447_PERSON_GRUDGE=1 T1520_PUNISH_FLOW=1 T1520_PROBE_OUT=<파일.json> T1520_PROBE_CFG=<설정.json>
//            node scripts/t577-server-run.js <날> <시드>`(판 자가 아이 존에 env 를 그대로 준다 · 존 아이에서만 돈다)
//   설정 { d0: 놓는 날, classes: [[이름, 'top' | 인구, 마을 수]…], slots: [[한 변, 'touch'|'gap', 'grow'|'away', 'bare'|'walls'|'present']…], gap,
//          all3: true(마을마다 3×3 붙음 · 자랄 쪽 하나 — 덧붙임 넷 "현실 하루 안에 서는 마을"), seedV: 수(판 꾸밈 — 처음 막힌 날 땅 원한을 그 값으로: 선을 넘은 뒤의 흐름을 잰다),
//          values: [날…](값 표 — 덧붙임 하나 · 둘 · 셋 · 다섯), curves: 수(값 곡선을 그릴 마을 수 · 넷) }
//   ① 놓기(d0) — 마을을 그날 인구로 나눠 칸마다 자리 하나(T1447 계측기 `t1447-claim-probe.js` 의 자리 찾기 그대로: 자랄 쪽 = 그날 넓힘 후보 위 60칸의 평균 방향).
//      사유지는 존 사유지 표(`claims`)에 · 'walls' 면 그 사유지 칸마다 벽(선 자리 칸 하나만 빼고 — 존 `_liveBuildRow` 제품 문) · 'present' 면 판 꾸밈(주인이 늘 그 곁에 있다 — 존 `t1520Present` 답을 1 로).
//   ② 날마다: 사유지마다 땅 원한(v) · 그날 들어온 몫(`Grudge.landIn` 을 엿듣는다) · 막힌 칸 수 · 남은 사유지 칸 · 더미(몸-날 · 먹을 것) · 그날 셈(x · MB · n* · T · π) · 마을 인구 · 곳간 식량 · 영토.
//   ③ 토벌(일감 `_t1447Jobs` 의 T1520 칸)과 길 막기 원한(`t1447Harm` 중 block · blockFree — 종류 clear / break / detour)을 적는다.
//   ④ 값 표(values 날): 마을마다 원한 1 의 값 · 나무 한 그루(통나무 5)를 한가운데 · 가장자리 · 경계 바로 안에서 벤 값(앞 = 자리 무관 · VD 100 / 뒤 = 걸음 뺌 · VD 300) ·
//      값이 0 이 되는 걸음 · 밀 한 칸 · 상자 · 벽 · 울 · 움집 벽(재료 + 다시 짓는 품) · 칸 하나의 하루 값(m) · 곡선(마을 넷 — 큰 · 작은 · 숲 넉넉 · 나무 귀함).
//   ⚠읽기만 — 사유지 · 벽을 놓는 것과 판 꾸밈 둘(seedV · present) 말고는 마을 · 존 상태를 한 칸도 안 바꾼다.
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1520_PROBE_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
require('./lib-port').noCentral();
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js'), GF = path.join(ROOT, 'server', 'grudge.js');
const OUT = process.env.T1520_PROBE_OUT;
const CFG = Object.assign({ d0: 100, classes: [['L', 'top', 6], ['M', 100, 6], ['S', 30, 6]],
  slots: [[3, 'touch', 'grow', 'bare'], [6, 'touch', 'grow', 'walls'], [12, 'touch', 'grow', 'bare'], [3, 'touch', 'grow', 'present'], [6, 'gap', 'grow', 'bare'], [12, 'touch', 'away', 'walls']],
  gap: 3, all3: false, seedV: null, values: [], curves: 4, noClaims: false },
  process.env.T1520_PROBE_CFG ? JSON.parse(fs.readFileSync(process.env.T1520_PROBE_CFG, 'utf8')) : {});
const rec = { cfg: CFG, knob: { G: process.env.T1447_PERSON_GRUDGE || '', F: process.env.T1520_PUNISH_FLOW || '', ND: process.env.T1520_LAND_NODECAY || '', NR: process.env.T1447_NO_RAID || '' },
  placed: [], days: [], blocks: [], pays: [], values: [], jobs: [], prel: [], err: null, last: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const _p = Module._extensions['.js'];
let G = null;
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1520v') < 0) src += '\n;module.exports.__t1520v = function () { return state; };\n'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === GF) { G = m.exports; hookG(G); }
  if (filename === VF) {
    const g = m.exports.onGameTick; let lastDay = -1;
    hookV(m.exports);
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1520v(), d = (st.world && st.world.day) | 0;
        if (d !== lastDay) { lastDay = d; day(st, m.exports, d); }
      } catch (e) { rec.err = String(e && e.stack).slice(0, 800); save(); }
      return out;
    };
  }
  return r;
};
// ── 엿듣기 — 그날 들어온 땅 몫 · 셈 줄 · 토벌이 갚은 몫 ─────────────────────────────
const inDay = new Map();   // pid → [몫 합, 칸 수]
let ctx = null; const lastX = new Map(), prelSeen = new Set();   // pid → 그날 셈
function hookG(Gm) {
  const li = Gm.landIn, cv = Gm.casusV, tx = Gm.t1520X, lp = Gm.landPayV;
  Gm.landIn = function (econ, pid, add, d) { const q = inDay.get(String(pid)) || [0, 0]; q[0] += add > 0 ? add : 0; q[1]++; inDay.set(String(pid), q); return li.apply(this, arguments); };
  Gm.casusV = function (econ, pid) { ctx = String(pid); return cv.apply(this, arguments); };
  Gm.t1520X = function (o) {
    const X = tx.apply(this, arguments);
    if (ctx != null) {
      lastX.set(ctx, { eps: X.eps, F: X.F, n: X.n, T: X.T, MB: X.MB, x: X.x, go: X.go, W: o.W, w: o.w, pi: o.pi, N: o.N, nMax: o.nMax, gL: o.gL, gH: o.gH, fund: o.fund, kap: X.kap, cbar: X.cbar, j0: (o.bodies && X.order && X.order.length) ? (o.bodies[X.order[0]].job || null) : null });   // ★[T1520 덧붙임 여섯] κ · 간 몸 하루 값 · 맨 앞 몸 직업
      //   곳간 값 곡선 표본(그림 — MC 의 먹을 것 몫) · 사람마다 처음 한 번 + 열흘에 한 번
      const k = ctx + '|' + Math.floor(curDay / 10);
      if (o.pRel && !prelSeen.has(k) && rec.prel.length < 3000) { prelSeen.add(k); const N = o.N > 0 ? o.N : 0, xs = [0, 0.01, 0.1, 0.5, 1, 2, 4, 8, 16, 32].filter((x) => x < N);
        rec.prel.push({ d: curDay, pid: ctx, N, r: o.r, W: o.W, w: o.w, H: o.H, nMax: o.nMax, gL: o.gL, gH: o.gH, vd: o.vd, dk: o.dk, s: xs.map((x) => [x, +o.pRel(o.r * x).toFixed(6)]) }); }
    }
    return X;
  };
  Gm.landPayV = function (econ, pid, gv) { const r = lp.apply(this, arguments); rec.pays.push([curDay, String(pid), gv, r]); return r; };
}
function hookV(SV) {
  const h = SV.t1447Harm;
  if (typeof h !== 'function') return;
  SV.t1447Harm = function (vil, pid, g, why) {
    const r = h.apply(this, arguments);
    const w = String(why || ''), m = /^(block|blockFree) 품 ([0-9.e-]+)사람-날\((\w+)\)/.exec(w);
    if (m && rec.blocks.length < 20000) rec.blocks.push([curDay, vil ? vil.dbId : null, String(pid), m[3], m[1] === 'block' ? 1 : 0, +m[2], g, r]);
    return r;
  };
}
let H = null;
const Hz = () => H || (H = require.cache[ZF] && require.cache[ZF].exports && require.cache[ZF].exports.__testBind ? require.cache[ZF].exports.__testBind() : null);
const VL = () => require(path.join(ROOT, 'server', 'village-layout'));
const E1 = () => require(path.join(ROOT, 'sim', 'economy-sim'));
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const K = (x, y) => x + ',' + y;
const popOf = (v) => (v.econ && v.econ.npcs && v.econ.npcs.length) || 0;
// ── 자리 찾기(T1447 계측기 `t1447-claim-probe.js` 그대로 — 계측기끼리의 같은 자리) ──────────────
function growDir(st, v) {
  const ta = st.ta, own = v._terrSet, cand = new Map(), fert = (x, y) => (ta.fert ? ta.fert(x, y) : 0.5);
  const others = (st.villages || []).filter((w) => w !== v && w._terrSet);
  for (const k of own) {
    const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1);
    for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (own.has(nk) || cand.has(nk) || ta.isBlocked(nx, ny)) continue;
      if (others.some((w) => w._terrSet.has(nk))) continue;
      cand.set(nk, 3.5 * fert(nx, ny) - 0.1 * Math.hypot(nx - v.ccx, ny - v.ccy)); }
  }
  const top = [...cand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60);
  let sx = 0, sy = 0;
  for (const [k] of top) { const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1), dx = x - v.ccx, dy = y - v.ccy, L = Math.hypot(dx, dy) || 1; sx += dx / L; sy += dy / L; }
  if (Math.hypot(sx, sy) < 1e-6 && top.length) { const k = top[0][0], i = k.indexOf(','); sx = +k.slice(0, i) - v.ccx; sy = +k.slice(i + 1) - v.ccy; }
  return { th: Math.atan2(sy, sx), cand: cand.size, top: top.length };
}
function findSpot(st, v, th, s, mode, gap, taken) {
  const ta = st.ta, own = v._terrSet, others = (st.villages || []).filter((w) => w !== v && w._terrSet);
  const free = (x, y) => !own.has(K(x, y)) && !ta.isBlocked(x, y) && !taken.has(K(x, y)) && !others.some((w) => w._terrSet.has(K(x, y)));
  const minD = (x0, y0) => {
    for (let r = 1; r <= gap + 2; r++) for (let y = y0 - r; y < y0 + s + r; y++) for (let x = x0 - r; x < x0 + s + r; x++) {
      if (x >= x0 && x < x0 + s && y >= y0 && y < y0 + s) continue;
      if (Math.max(x < x0 ? x0 - x : (x >= x0 + s ? x - x0 - s + 1 : 0), y < y0 ? y0 - y : (y >= y0 + s ? y - y0 - s + 1 : 0)) !== r) continue;
      if (own.has(K(x, y))) return r;
    }
    return gap + 3;
  };
  for (const dth of [0, 0.26, -0.26, 0.52, -0.52, 0.79, -0.79, 1.05, -1.05]) {
    const a = th + dth;
    for (let t = 0; t <= 260; t += 0.5) {
      const cx = v.ccx + t * Math.cos(a), cy = v.ccy + t * Math.sin(a), x0 = Math.round(cx - s / 2), y0 = Math.round(cy - s / 2);
      let ok = true;
      for (let y = y0; y < y0 + s && ok; y++) for (let x = x0; x < x0 + s && ok; x++) if (!free(x, y)) ok = false;
      if (!ok) continue;
      if (mode === 'touch') {
        let adj = false;
        for (let y = y0; y < y0 + s && !adj; y++) for (let x = x0; x < x0 + s && !adj; x++) for (const [dx, dy] of N4) if (own.has(K(x + dx, y + dy))) { adj = true; break; }
        if (adj) return { x0, y0, t, dth };
        continue;
      }
      if (minD(x0, y0) >= gap + 1) return { x0, y0, t, dth, d: minD(x0, y0) };
    }
  }
  return null;
}
// ── ① 놓기 ─────────────────────────────────────────────────────────────────────────
let placed = false;
const T = [];
const presentSet = new Set();
function place(st, SV, d) {
  const Hb = Hz(); if (!Hb || !Hb.claims) { rec.err = 'zone __testBind 없음'; return; }
  const vs = (st.villages || []).filter((v) => v.econ && v._terrSet && v._terrSet.size && !v.econ.founder && popOf(v) > 0);
  const used = new Set(), pick = (n, fn) => { const out = []; for (const v of vs.slice().sort(fn)) { if (used.has(v)) continue; out.push(v); used.add(v); if (out.length >= n) break; } return out; };
  const plan = [];
  if (CFG.all3) { for (const v of vs.slice().sort((a, b) => a.dbId - b.dbId)) plan.push(['A', v, [3, 'touch', 'grow', 'bare']]); }
  else for (const [cls, tgt, n] of CFG.classes) {
    const list = tgt === 'top' ? pick(n, (a, b) => popOf(b) - popOf(a)) : pick(n, (a, b) => Math.abs(popOf(a) - tgt) - Math.abs(popOf(b) - tgt));
    list.forEach((v, i) => plan.push([cls, v, CFG.slots[i % CFG.slots.length]]));
  }
  const taken = new Set();
  for (const c of Hb.claims.values()) for (const [x, y] of (c.cells && c.cells.length ? c.cells : [[Math.floor(c.x / 32), Math.floor(c.y / 32)]])) taken.add(K(x, y));
  let n = 0;
  const ta = st.ta, fertOf = (x, y) => (ta.fert ? ta.fert(x, y) : 0.5);
  for (const [cls, v, [S, mode, side, opp]] of plan) {
    const gd = growDir(st, v), th = side === 'grow' ? gd.th : gd.th + Math.PI;
    const sp = findSpot(st, v, th, S, mode, CFG.gap, taken);
    const ent = { cls, vid: v.dbId, vname: v.name, pop0: popOf(v), terr0: v._terrSet.size, food0: +((v.econ.storage && v.econ.storage.food) || 0).toFixed(1), ccx: v.ccx, ccy: v.ccy, size: S, mode, side, opp, spot: sp };
    if (!sp) { ent.fail = true; rec.placed.push(ent); continue; }
    n++;
    const pid = 'T1520P' + n, cells = [];
    for (let y = sp.y0; y < sp.y0 + S; y++) for (let x = sp.x0; x < sp.x0 + S; x++) {
      const id = `t1520c_${n}_${x}_${y}`;
      Hb.claims.set(id, { id, ownerPid: pid, ownerName: '시험' + n, x: x * 32, y: y * 32, w: 32, h: 32, kind: 'personal', guildTribeId: null, guildTribeName: null, state: 'active', createdAt: 0 });
      cells.push([x, y]); taken.add(K(x, y));
    }
    const fOf = (SV.__t1520 && SV.__t1520.fertOf) ? SV.__t1520.fertOf(v) : fertOf;   // 넓힘이 칸을 고르는 그 비옥(`_terrFertOf` — T1497 켬이면 제 장)
    let fs0 = 0; for (const [x, y] of cells) fs0 += fOf(x, y);
    Object.assign(ent, { pid, cells, n: cells.length, fert: +(fs0 / cells.length).toFixed(4), dist: +Math.hypot(sp.x0 + S / 2 - v.ccx, sp.y0 + S / 2 - v.ccy).toFixed(1) });
    if (opp === 'walls' && Hb._liveBuildRow) {   // 선 자리(마을 중심에 가장 가까운 칸) 하나만 빼고 칸마다 벽 — 몸이 그 칸에 선다
      let best = null, bd = Infinity; for (const [x, y] of cells) { const dd = Math.hypot(x - v.ccx, y - v.ccy); if (dd < bd) { bd = dd; best = K(x, y); } }
      let w = 0; for (const [x, y] of cells) { if (K(x, y) === best) continue; try { Hb._liveBuildRow('wall', x * 32, y * 32, { floor: 0, side: 'N' }, pid, '시험' + n); w++; } catch (e) { ent.wallErr = String(e.message).slice(0, 120); break; } }
      ent.walls = w;
    }
    if (opp === 'present') presentSet.add(pid);
    rec.placed.push(ent);
    T.push({ ent, v, hit: {}, seeded: false, d0: d });
  }
  if (Hb._t1447ClaimIdx) Hb._t1447ClaimIdx();
  if (presentSet.size && st.deps && typeof st.deps.t1520Present === 'function') {   // 판 꾸밈 — 그 주인은 늘 제 사유지 곁에 있다(맞설 사람)
    const orig = st.deps.t1520Present;
    st.deps.t1520Present = function (pid, cells) { return presentSet.has(String(pid)) ? true : orig.apply(this, arguments); };
  }
  placed = true; save();
}
let curDay = -1;
const liveOf = () => { const Hb = Hz(), m = new Map(); if (Hb && Hb.claims) for (const c of Hb.claims.values()) if (c.state !== 'released' && /^T1520P/.test(String(c.ownerPid))) m.set(c.ownerPid, (m.get(c.ownerPid) || 0) + 1); return m; };
// ── ④ 값 표 ────────────────────────────────────────────────────────────────────────
//   나설 수 있는 몸(토벌 뽑기 `_t1104Draft` 의 거름 그대로 읽기 — 전사 · 사냥꾼 · 살아 있고 · 모임 · 나가 있음 아님) · 몸 수 · 전사 · 사냥꾼 수
function fightersOf(st, v) {
  const P = st.deps && st.deps.players; if (!P || !v.npcPids) return null;
  let bodies = 0, war = 0, hunt = 0, free = 0, out = 0;
  for (const pid of v.npcPids) { const p = P.get(pid); if (!p) continue; bodies++;
    const f = p.simJob === 'warrior' || p.simJob === 'hunter'; if (p.simJob === 'warrior') war++; if (p.simJob === 'hunter') hunt++;
    if (!f) continue; if (p._muster || p._bxExit || p.isDown || !(p.hp > 0)) { out++; continue; } free++; }
  return { pop: popOf(v), bodies, war, hunt, free, out };
}
function values(st, SV, d) {
  const Hb = Hz(), X = SV.__t1520; if (!X || !X.gatherVal) return;
  const E = E1(), Gm = G, VD = Gm.VALUE_DAYS, D = X.dayMin(), sp = (st.deps && st.deps.moveSpeed) || 0, SZ = 32;
  const rows = [], RAW = (it, n) => (Hb && Hb._t1447Raw ? Hb._t1447Raw(it, n) : {});
  const bld = (v, item, type, pf) => { const M = SV.t1447Value(v, RAW(item, 1)), B = SV.t1520Rebuild ? SV.t1520Rebuild(type) : 0; return { M, B, val: Gm.bldValue(M, B, pf, 1) }; };
  for (const v of st.villages || []) {
    if (!v.econ || !v._terrSet || !v._terrSet.size) continue;
    const pf = X.price(v, 'food'), U = SV.t1447Unit(v); if (!(U > 0) || !(pf > 0)) continue;
    const pw = X.price(v, 'wood'), k = E.crewPerLoad ? E.crewPerLoad('wood') : 1, from = X.from(v);
    //   경계 칸(영토 칸 가운데 영토 밖과 맞닿은 칸) — 중심에서 가장 먼 것 쪽으로 줄(가운데 · 반 · 끝)
    let far = null, fd = -1;
    for (const kk of v._terrSet) { const i = kk.indexOf(','), x = +kk.slice(0, i), y = +kk.slice(i + 1);
      let edge = false; for (const [dx, dy] of N4) if (!v._terrSet.has(K(x + dx, y + dy))) { edge = true; break; }
      if (!edge) continue; const dd = Math.hypot(x - v.ccx, y - v.ccy); if (dd > fd) { fd = dd; far = [x, y]; } }
    const at = (t) => { const x = Math.round(v.ccx + (far[0] - v.ccx) * t), y = Math.round(v.ccy + (far[1] - v.ccy) * t); return [x, y]; };
    const spot = (t) => { let [x, y] = at(t); if (!v._terrSet.has(K(x, y))) { for (let s = t; s > 0; s -= 0.02) { [x, y] = at(s); if (v._terrSet.has(K(x, y))) break; } } const q = X.gatherVal(v, { wood: 5 }, (x + 0.5) * SZ, (y + 0.5) * SZ); return { x, y, L: +q.L.toFixed(1), val: +q.val.toFixed(4), val0: +q.val0.toFixed(4) }; };
    const pts = far ? { c: spot(0), m: spot(0.5), e: spot(1) } : null;
    const tau0 = Gm.gatherZeroTau(pw, pf, k), L0 = tau0 * sp * D;   // 값이 0 이 되는 걸음(px)
    const fert = X.fertOf(v), m = X.cellM(v, fert(v.ccx, v.ccy));
    const crop = SV.t1447Value(v, RAW('wheat', 7));
    const r = { vid: v.dbId, name: v.name, pop: popOf(v), terr: v._terrSet.size, U: +U.toFixed(3), pf: +pf.toFixed(4), pw: +pw.toFixed(4), k, VD, L0: +L0.toFixed(1), Lfar: fd * SZ, pts,
      crop: +crop.toFixed(3), chest: bld(v, 'item_chest', 'chest', pf), wall: bld(v, 'item_wall', 'wall', pf), fence: bld(v, 'item_fence', 'fence', pf), hut: (() => { const M = SV.t1447Value(v, require(path.join(ROOT, 'server', 'hut-stages')).hutRaw()), B = SV.t1520Rebuild ? SV.t1520Rebuild('hut') : 0; return { M, B, val: Gm.bldValue(M, B, pf, 1) }; })(),
      m: +m.toFixed(6), mH: +(m * E.EXPAND_PAYBACK_DAYS).toFixed(4), food: +((v.econ.storage && v.econ.storage.food) || 0).toFixed(1), fighters: fightersOf(st, v) };
    rows.push(r);
  }
  //   곡선 — 큰 · 작은 · 숲 넉넉(통나무 값 가장 낮음) · 나무 귀함(가장 높음): 그 줄 위 걸음(가로) × 한 그루 원한(세로) · 경계 너머까지(경계 밖은 0 — 선)
  const usedV = new Set(), pickV = (fn, ok) => { const r = rows.filter((x) => !usedV.has(x.vid) && (!ok || ok(x)) && x.pts).sort(fn)[0]; if (r) usedV.add(r.vid); return r; };   // 넷이 다 다른 마을(살아 있는 마을 — 인구 10 넘게)
  const live = (x) => x.pop >= 10;
  const four = [['큰', pickV((a, b) => b.pop - a.pop, live)], ['작은', pickV((a, b) => a.pop - b.pop || a.vid - b.vid, live)], ['숲넉넉', pickV((a, b) => a.pw - b.pw || b.pop - a.pop, live)], ['나무귀함', pickV((a, b) => b.pw - a.pw || b.pop - a.pop, live)]];
  const curves = [];
  for (const [tag, r] of four.slice(0, CFG.curves)) {
    if (!r) continue; const v = (st.villages || []).find((w) => w.dbId === r.vid); if (!v || !r.pts) continue;
    const far = [r.pts.e.x, r.pts.e.y], pts = [];
    const span = Math.max(1, Math.hypot(far[0] - v.ccx, far[1] - v.ccy));
    for (let t = 0; t <= 1.6001; t += 0.05) {
      const x = Math.round(v.ccx + (far[0] - v.ccx) * t), y = Math.round(v.ccy + (far[1] - v.ccy) * t), inT = v._terrSet.has(K(x, y));
      const q = X.gatherVal(v, { wood: 5 }, (x + 0.5) * SZ, (y + 0.5) * SZ);
      pts.push([+t.toFixed(2), x, y, inT ? 1 : 0, +q.L.toFixed(1), +q.val.toFixed(4), +q.val0.toFixed(4)]);
    }
    curves.push({ tag, vid: r.vid, name: r.name, pop: r.pop, U: r.U, pw: r.pw, pf: r.pf, L0: r.L0, span: +(span * SZ).toFixed(1), pts });
  }
  rec.values.push({ d, D, sp, VD, H: E.EXPAND_PAYBACK_DAYS, rows, curves });
  save();
}
// ── ② 날마다 ───────────────────────────────────────────────────────────────────────
function day(st, SV, d) {
  curDay = d;
  if (CFG.values && CFG.values.includes(d)) { try { values(st, SV, d); } catch (e) { rec.err = 'values ' + String(e && e.stack).slice(0, 600); save(); } }
  if (CFG.noClaims) { inDay.clear(); lastX.clear(); return; }
  if (!placed && d >= CFG.d0) place(st, SV, d);
  if (!placed) { inDay.clear(); lastX.clear(); return; }
  const live = liveOf(), TH = G.TH, row = { d, t: [] };
  for (const t of T) {
    const e = t.v.econ, pid = t.ent.pid, g = G.landOf(e, pid);
    if (CFG.seedV != null && !t.seeded && g && g.c && g.c.length) { g.v = Math.max(g.v || 0, +CFG.seedV); t.seeded = d; t.ent.seeded = d; }   // 판 꾸밈 — 처음 막힌 날 선 위로
    const q = inDay.get(pid) || [0, 0], X = lastX.get(pid), F = e._t1520Fund && e._t1520Fund[pid], lv = live.get(pid) || 0;
    const v = g ? (g.v || 0) : 0;
    if (g && g.off != null && t.hit.off == null) t.hit.off = g.off;
    if (g && g.c && g.c.length && t.hit.blk == null) t.hit.blk = d;
    if (v >= TH && t.hit.line == null) t.hit.line = d;
    if (lv === 0 && t.hit.free == null) t.hit.free = d;
    row.t.push([+v.toFixed(5), +q[0].toExponential(3), q[1], g && g.c ? g.c.length : 0, lv, F ? +F.bd.toFixed(5) : 0, F ? +F.food.toFixed(4) : 0,
      X ? +X.x.toFixed(5) : null, X ? +X.MB.toFixed(4) : null, X ? +X.n.toFixed(3) : null, X ? +X.T.toFixed(5) : null, X ? X.pi : null, X ? +X.F.toExponential(3) : null,
      popOf(t.v), +((e.storage && e.storage.food) || 0).toFixed(1), t.v._terrSet.size, X ? +X.W.toFixed(5) : null, X ? +X.w.toFixed(6) : null, X ? X.nMax : null,
      X && X.kap != null ? +X.kap.toFixed(4) : null, X && X.cbar != null ? +X.cbar.toFixed(4) : null, X ? X.j0 : null]);   // ★[덧붙임 여섯] 19 κ · 20 c̄ · 21 맨 앞 몸 직업
  }
  rec.days.push(row);
  inDay.clear(); lastX.clear();
  rec.last = { d, hits: T.map((t) => t.hit) };
  if (rec.days.length % 20 === 0) save();
}
process.on('exit', () => {
  try {
    const SV = require.cache[VF] && require.cache[VF].exports;
    if (SV && SV.__t1447 && SV.__t1447.jobs) rec.jobs = SV.__t1447.jobs.map((j) => ({ id: j.id, vid: j.vid, vname: j.vname, pid: j.pid, by: j.by, st: j.st, pids: (j.pids || []).length, goDay: j.d0, arriveDay: j.arriveDay, breakDay: j.breakDay, homeDay: j.homeDay,
      cells: (j.cells || []).length, razed: j.razed, unclaimed: j.unclaimed, split: j.split, t1520: j.t1520 ? Object.assign({}, j.t1520, { per: undefined }) : null }));
    if (SV && SV.t1520Stat) { const s = SV.t1520Stat(); rec.stat = Object.assign({}, s, { rows: undefined, log: s.log, rowsN: s.rows.length }); rec.rows = s.rows; }
    if (SV && SV.t1447Stat) { const s = SV.t1447Stat(); rec.stat47 = { raid: Object.assign({}, s.raid, { rows: undefined, log: s.raid.log }), harm: s.harm, harmG: s.harmG }; }
    const Hb = Hz(); if (Hb && Hb._t1520Z) rec.zone = Hb._t1520Z;
    rec.hits = T.map((t) => Object.assign({ pid: t.ent.pid }, t.hit));
  } catch (e) { rec.err = String(e && e.stack).slice(0, 800); }
  save();
});
