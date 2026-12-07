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
  function pub(x) { const o = Object.assign({}, x); delete o._f; delete o._b; o.loopBodies = x._loopU ? x._loopU.size : 0; delete o._loopU; o.blkSlotBodies = x._blkU ? x._blkU.size : 0; delete o._blkU; return o; }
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
      if (r.calls % 300 === 1) snapRet(st, b, g, r);
      return;
    }
    const f = b.fight; if (!f) return;
    let x = F.get(f);
    if (!x) { x = { wid: b.w && b.w.id, atk: b.w && b.w.atk && b.w.atk.name, def: b.w && b.w.def && b.w.def.name, d0: dayNow, t0: T, ft0: f.t, nA: b.atkGroup ? b.atkGroup.units.length : 0, nB: b.defGroup ? b.defGroup.units.length : 0, calls: 0, notReadyMax: 0, noContactMaxT: 0 }; F.set(f, x); x._f = f; x._b = b; }
    x.calls++; x.t1 = T; x.d1 = dayNow;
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
