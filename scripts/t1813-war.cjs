// @harness-only
// (@regress 없음 — 러너 밖 · T1813 교전마다 한 줄 관찰기 · 제품 무변 · 읽기만(감싼 `_muStepFollow` 는 값을 그대로 넘긴다))
// 실체 전쟁 몸(state.warBodies)마다:
//   교전(fight) — 처음 본 날 · 두 마을 · 편성 수 · 모이는 데 걸린 틱(전진 쪽 form-wait 첫 부름 → adv.formed) · 못 모인 몸 최대 · 접촉 0 인 채 흐른 틱 최대 ·
//     마지막 국면 · 양편 죽음 · 막힌 슬롯 몸 수(전쟁 막힘 술어 복제 — 켬이면 옮겨 세운 몸) · 걸음 기억 되풀이(`_t821s` 가 길 · 길 없음 기억 없이 사라진 횟수)를 겪은 몸 수 · 합.
//   귀환(retGroup) — 귀환 첫 틱 · 마지막 본 틱 · 몸마다 마지막 자리와 제 자리(표적)까지 거리 · 집 점(`_t1089.end`)까지 거리 · 표적 칸 막힘 · 걸음 기억.
//   틱 = 가상 시계 ms ÷ (1000/30).
//   → <T577_OUT>.t1813.json
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1813.json';
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const out = { fights: [], rets: [], days: [], notes: [], keysF: null };
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const save = () => { try { out.fights = [...F.values()].map(pub); out.rets = [...R.values()].map((x) => Object.assign({}, x, { _g: undefined, _b: undefined })); fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) { out.notes.push(String(e).slice(0, 200)); } };
  const stOf = () => { try { return require(path.join(ROOT, 'server', 'villages')).__t1440.state(); } catch (e) { return null; } };
  const tick = () => Math.round(Date.now() / (1000 / 30));
  const F = new Map(), R = new Map(), U = new WeakMap(); let ST = null, dayNow = 0;
  function blk(st, x, y) {   // 전쟁 막힘 술어 복제(건물 칸 · 지형 · 나무) — 무엇이 막았나
    const ix = Math.floor(x), iy = Math.floor(y), SZ = 32, w = [];
    if (st._warNoCollide) return w;
    if (st._warRectCells && st._warRectCells.has(ix * 65536 + iy)) w.push('bld');
    let t = false; try { t = !!st.deps.isTerrainBlockedLocal(ix * SZ + SZ / 2, iy * SZ + SZ / 2); } catch (e) {}
    if (t) { let wa = false; try { wa = !!st.deps.isWaterTileLocal(ix * SZ + SZ / 2, iy * SZ + SZ / 2); } catch (e) {} w.push(wa ? 'water' : 'rock'); }
    let tr = false; try { tr = !!(st.deps.treeCellBlocked && st.deps.treeCellBlocked(ix, iy)); } catch (e) {} if (tr) w.push('tree');
    return w;
  }
  function wblk(st, ix, iy) {   // [T1825] 전쟁 술어 그대로(`_warBlockedCell` — 건물 칸 · 지형 메모 · 나무 메모 · 메모 없으면 살아 있는 술어)
    if (st._warNoCollide) return false; const k = ix * 65536 + iy, SZ = 32;
    if (st._warRectCells && st._warRectCells.has(k)) return true;
    let v = st._warTerrMemo && st._warTerrMemo.get(k); if (v === undefined) { try { v = st.deps.isTerrainBlockedLocal(ix * SZ + SZ / 2, iy * SZ + SZ / 2) ? 1 : 0; } catch (e) { v = 0; } } if (v === 1 || v === true) return true;
    let w = st._warTreeMemo && st._warTreeMemo.get(k); if (w === undefined) { try { w = st.deps.treeCellBlocked && st.deps.treeCellBlocked(ix, iy) ? 1 : 0; } catch (e) { w = 0; } } return w === 1 || w === true;
  }
  function pub(x) { const o = Object.assign({}, x); delete o._f; delete o._b; delete o._r5A; delete o._r5B; o.loopBodies = x._loopU ? x._loopU.size : 0; delete o._loopU; o.blkSlotBodies = x._blkU ? x._blkU.size : 0; delete o._blkU; return o; }
  function bodyOf(st, g) { for (const b of st.warBodies.values()) { if (b.atkGroup === g || b.defGroup === g || b.retGroup === g) return b; } return null; }
  function place(WL, g, u) { const s = u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u).map((v, k) => v + (k ? u.jy || 0 : u.jx || 0)); const t = g.detour && g.detour.target ? (g.detour.target(s[0], s[1]) || { x: s[0], y: s[1] }) : { x: s[0], y: s[1] }; return { s, t }; }
  function memo(u, rec) {   // 걸음 기억 되풀이 셈(몸마다)
    let h = U.get(u); if (!h) { h = { lastS: null }; U.set(u, h); }
    const J = u._t821s;
    if (J && J !== h.lastS) h.lastS = J;
    if (!J && h.lastS) { if (u._t804f == null && !u._t804p) { rec.loops = (rec.loops || 0) + 1; (rec._loopU || (rec._loopU = new Set())).add(u); } h.lastS = null; }
  }
  function onCall(st, g) {
    const b = bodyOf(st, g); if (!b) return;
    const WL = st.warLive, T = tick();
    if (b.retGroup === g) {   // 귀환
      let r = R.get(b); if (!r) { r = { wid: b.w && b.w.id, atk: b.w && b.w.atk && b.w.atk.name, def: b.w && b.w.def && b.w.def.name, d0: dayNow, t0: T, n: g.units.length, calls: 0 }; R.set(b, r); }
      r.d1 = dayNow; r.calls++; r._g = g; r._b = b; for (const u of g.units) if (!u.dead) memo(u, r);
      if (r.calls % 30 === 1) { const T9 = b._t1089, c = g.commander; (r.tl || (r.tl = [])).push([r.calls, dayNow, r3(g.cmd.cx), r3(g.cmd.cy), c ? r3(c.x) : null, c ? r3(c.y) : null, T9 ? r3(T9.p) : null, r3(b.len), r3(b.prog), T9 ? T9.done || 0 : null, T9 ? r3(T9.prevD) : null, T9 && c ? r3(Math.hypot(T9.end.x / 32 - c.x, T9.end.y / 32 - c.y)) : null, r3(g._t790Walk)]); if (r.tl.length > 400) r.tl.shift(); }   // [T1825] 지휘 자리 줄
      if (r.calls % 300 === 1 && b._t1089) { const E = b._t1089.end; (r.ul || (r.ul = [])).push([r.calls, g.units.map((u) => u.dead ? null : r3(Math.hypot(E.x / 32 - u.x, E.y / 32 - u.y)))]); if (r.ul.length > 40) r.ul.shift(); }   // [T1825] 몸마다 집 점 거리
      if (r.calls % 300 === 1) snapRet(st, b, g, r);
      return;
    }
    const f = b.fight; if (!f) return;
    let x = F.get(f);
    if (!x) { x = { wid: b.w && b.w.id, atk: b.w && b.w.atk && b.w.atk.name, def: b.w && b.w.def && b.w.def.name, d0: dayNow, t0: T, ft0: f.t, nA: b.atkGroup ? b.atkGroup.units.length : 0, nB: b.defGroup ? b.defGroup.units.length : 0, calls: 0, notReadyMax: 0, noContactMaxT: 0 }; F.set(f, x); x._f = f; x._b = b; }
    x.calls++; x.t1 = T; x.d1 = dayNow;
    for (const gg of [b.atkGroup, b.defGroup]) { const R5 = gg && gg._t1825; if (R5 && R5 !== (gg === b.atkGroup ? x._r5A : x._r5B)) { if (gg === b.atkGroup) x._r5A = R5; else x._r5B = R5; t1825Rec(st, gg, R5, x); } }   // [T1825] 옮긴 표적
    const A = f.adv;
    if (A && !A.released && ((A.side === 'A' ? b.atkGroup : b.defGroup) === g)) {
      if (!A.formed && x.formT0 == null) { x.formT0 = Math.round(f.t * 30); x.advSide = A.side; x._blkU = new Set(); for (const u of g.units) { if (u.dead || u.cmd) continue; const s = WL._muSlotXY(g, u).map((v, k) => v + (k ? u.jy || 0 : u.jx || 0)); if (blk(st, s[0], s[1]).length) x._blkU.add(u); } }
      if (!A.formed && (x.calls % 30 === 1)) { let nr = 0; for (const u of g.units) { if (u.dead || (u.bu && u.bu.hp <= 0)) continue; const p = place(WL, g, u); if (Math.hypot(p.t.x - u.x, p.t.y - u.y) > (u.cmd ? WL.MU.FOLLOW_SNAP : WL.MU.FORM_R)) nr++; } if (nr > x.notReadyMax) x.notReadyMax = nr; }
    }
    if ((!A || A.formed || A.released) && x.formT0 != null && x.formT1 == null) { x.formT1 = Math.round(f.t * 30); x.formTicks = x.formT1 - x.formT0; }
    const c0 = (f.contactT != null && f.contactT >= 0) ? f.contactT : x.ft0, nc = (f.t - Math.max(c0, f.gapT != null && f.contactT >= 0 ? -Infinity : -Infinity)) * 30;
    if (!(f.contactT >= 0)) { const v = (f.t - x.ft0) * 30; if (v > x.noContactMaxT) x.noContactMaxT = Math.round(v); }
    for (const u of g.units) if (!u.dead) memo(u, x);
  }
  function t1825Rec(st, g, R5, x) {   // [T1825] 대형이 나눈 표적 한 벌 — 옮긴 수 · 못 얻음 · 옮긴 표적끼리 · 다른 표적과 쌍(SEP_R · SLOT_GAP · FORM_R) · 원점 덩이와 안 이어짐(같은 술어 BFS) · 옮긴 거리
    const MU = st.warLive.MU, mv = R5.moved || [], o = x.t1825 || (x.t1825 = { assigns: 0, blkMax: 0, movedMax: 0, miss: 0, originBlk: 0, pSep: 0, pGap: 0, pForm: 0, rSep: 0, rGap: 0, unconn: 0, ds: [] });
    o.assigns++; if (R5.blk > o.blkMax) o.blkMax = R5.blk; if (mv.length > o.movedMax) o.movedMax = mv.length; o.miss = Math.max(o.miss, R5.miss || 0); if (R5.seed) o.seedMoved = (o.seedMoved || 0) + 1; if (R5.originBlk) { o.originBlk++; o.missOrigin = Math.max(o.missOrigin || 0, R5.miss || 0); } else o.missSpot = Math.max(o.missSpot || 0, R5.miss || 0);
    if (!mv.length) return;
    const cs = Math.cos(g.heading), sn = Math.sin(g.heading), rest = [[g.cmd.cx, g.cmd.cy]];
    for (const u of g.units) { if (u.dead || u.cmd) continue; const tx = g.cmd.cx + u.slx * cs - u.sly * sn + (u.jx || 0), ty = g.cmd.cy + u.slx * sn + u.sly * cs + (u.jy || 0); if (!blk(st, tx, ty).length) rest.push([tx, ty]); }
    let pS = 0, pG = 0, pF = 0, rS = 0, rG = 0;
    for (let i = 0; i < mv.length; i++) { for (let j = i + 1; j < mv.length; j++) { const d = Math.hypot(mv[i][2] - mv[j][2], mv[i][3] - mv[j][3]); if (d < MU.SEP_R) pS++; if (d < MU.SLOT_GAP) pG++; if (d < MU.FORM_R) pF++; }
      for (const q of rest) { const d = Math.hypot(mv[i][2] - q[0], mv[i][3] - q[1]); if (d < MU.SEP_R) rS++; if (d < MU.SLOT_GAP) rG++; } }
    o.pSep = Math.max(o.pSep, pS); o.pGap = Math.max(o.pGap, pG); o.pForm = Math.max(o.pForm, pF); o.rSep = Math.max(o.rSep, rS); o.rGap = Math.max(o.rGap, rG);
    if (o.assigns <= 20) {   // 원점 덩이(4방 · 같은 술어) — 앞 20 벌만(값 셈 비용)
      const ox = Math.floor(R5.seed ? R5.seed[0] : g.cmd.cx), oy = Math.floor(R5.seed ? R5.seed[1] : g.cmd.cy), seen = new Set([ox * 65536 + oy]), q = [[ox, oy]], want = new Set(mv.map((m) => Math.floor(m[2]) * 65536 + Math.floor(m[3])));
      let hit = 0; for (let qi = 0; qi < q.length && seen.size < 60000 && hit < want.size; qi++) { const [a, c] = q[qi]; if (want.has(a * 65536 + c)) hit++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + dx) * 65536 + c + dy; if (seen.has(k) || wblk(st, a + dx, c + dy)) continue; seen.add(k); q.push([a + dx, c + dy]); } }   // 너비 우선(앞 판의 깊이 우선 + 상한은 가까운 칸을 못 닿아 거짓 "안 이어짐")
      let un = 0; for (const k of want) if (!seen.has(k)) un++; o.unconn = Math.max(o.unconn, un); }
    for (const m of mv) if (o.ds.length < 5000) o.ds.push(r3(Math.hypot(m[2] - m[0], m[3] - m[1])));
  }
  function install(WL) {
    if (!WL || WL._muStepFollow.__t1813) return;
    const sf = WL._muStepFollow;
    const nsf = function (g2) { const r = sf.apply(this, arguments); try { if (!ST) ST = stOf(); if (ST && ST.warBodies) onCall(ST, g2); } catch (e) { if (out.notes.length < 20) out.notes.push(String(e && e.stack || e).slice(0, 300)); } return r; };
    nsf.__t1813 = 1; WL._muStepFollow = nsf;
  }
  try { const WLm = require(path.join(ROOT, 'server', 'war-live')), c0 = WLm.createWarLive;
    WLm.createWarLive = function () { const o = c0.apply(this, arguments); try { install(o); } catch (e) {} return o; }; } catch (e) { out.notes.push('wl wrap ' + e); }
  function snapRet(st, b, g, r) {   // 귀환 몸 마지막 자리(300 부름마다 · 날 경계엔 이미 풀렸을 수 있다)
    const WL = st.warLive; r.phase = b.phase; r.prog = r3(b.prog); r.len = r3(b.len); r.home = b._t1089 && b._t1089.end ? [r3(b._t1089.end.x / 32), r3(b._t1089.end.y / 32)] : null; r.snapCall = r.calls;
    r.units = g.units.filter((u) => !u.dead).map((u) => { const p = place(WL, g, u); return { at: [r3(u.x), r3(u.y)], dT: r3(Math.hypot(p.t.x - u.x, p.t.y - u.y)), dHome: r.home ? r3(Math.hypot(r.home[0] - u.x, r.home[1] - u.y)) : null, tgtBlk: blk(st, p.t.x, p.t.y), slotBlk: blk(st, p.s[0], p.s[1]), f: u._t804f != null, s: !!u._t821s, p: !!u._t804p }; });
  }
  function closeOut(st) {   // 날 경계 — 교전 마지막 꼴 · 귀환 마지막 자리
    const WL = st.warLive;
    for (const [f, x] of F) { const b = x._b;
      x.state = f.state; x.contactT = r3(f.contactT); x.engaged = !!f.engagedOnce; x.t = r3(f.t);
      const S = (f.ctx && f.ctx.sides) || {}; x.deadA = S.A ? S.A.dead : null; x.deadB = S.B ? S.B.dead : null; x.startA = S.A ? S.A.start : null; x.startB = S.B ? S.B.start : null;
      x.live = [...st.warBodies.values()].includes(b) && b.fight === f;
      if (!out.keysF) out.keysF = Object.keys(f);
      if (f.res || f.result) x.res = JSON.stringify(f.res || f.result).slice(0, 200);
    }
    for (const [b, r] of R) { r.alive = [...st.warBodies.values()].includes(b); if (r.alive && r._g) snapRet(st, b, r._g, r); }
  }
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const st = stOf(); ST = st; dayNow = day | 0; if (st) install(st.warLive);
        if (st && st.warBodies) { closeOut(st); out.days.push({ d: day | 0, bodies: st.warBodies.size, fights: [...st.warBodies.values()].filter((b) => b.fight).length, ret: [...st.warBodies.values()].filter((b) => b.phase === 'return').length }); save(); }
      } catch (e) { out.notes.push(String(e && e.stack || e).slice(0, 400)); save(); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', save);
}
