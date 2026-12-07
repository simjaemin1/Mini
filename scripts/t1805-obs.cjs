// @harness-only
// (@regress 없음 — 러너 밖 · T1805 못 모인 몸 표 관찰기 · 제품 무변 · 읽기만(감싼 `_muStepFollow` 는 값을 그대로 넘긴다))
// 전진 쪽 대형(풀리기 전)의 몸마다:
//   ① 걸음 기억의 내력 — `_muStepFollow` 부름마다 `_t821s`(찾는 중) · `_t804f`(길 없음 기억)가 언제 서고 · 얼마나 밀렸고(꺼냄 S.pops · 민 횟수 n) · 언제 바뀌었나.
//   ② 날 경계 표(첫 날 · 다음 날) — 슬롯(슬롯 + 흔들림) 칸 · 우회 표적(`g.detour.target` = 설 수 있는 가장 가까운 칸) 칸의 막힘과 막은 것(건물 · 지형(물/바위) · 나무) ·
//      같은 막힘 술어(전쟁 `_warBlockedCell` 의 복제 — 건물 칸 집합 · 지형 술어 · 나무 술어)로 칠한 4방 덩이 번호(몸 칸 · 표적 칸 · 슬롯 칸) ·
//      덩이가 같으면 상한 없는 걸음 탐색(path-core 걸음 프리셋 · 상한 4M 꺼냄)의 길 길이 · 꺼냄 · 몸 덩이 안에서 슬롯에 가장 가까운 열린 칸까지 거리.
//   → <T577_OUT>.t1805.json
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1805.json';
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const out = { tables: [], hist: null, notes: [], calls: 0 };
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) {} };
  const stOf = () => { try { return require(path.join(ROOT, 'server', 'villages')).__t1440.state(); } catch (e) { return null; } };
  let G = null, tick = 0, tables = 0;
  const H = new Map();   // unit → 내력
  function blkWhy(st, ix, iy) {   // 전쟁 막힘 술어 복제 — 무엇이 막았나
    const SZ = 32, w = [];
    if (st._warNoCollide) return w;
    if (st._warRectCells && st._warRectCells.has(ix * 65536 + iy)) w.push('bld');
    let terr = false; try { terr = !!st.deps.isTerrainBlockedLocal(ix * SZ + SZ / 2, iy * SZ + SZ / 2); } catch (e) {}
    if (terr) { let wat = false; try { wat = !!st.deps.isWaterTileLocal(ix * SZ + SZ / 2, iy * SZ + SZ / 2); } catch (e) {} w.push(wat ? 'water' : 'rock'); }
    let tr = false; try { tr = !!(st.deps.treeCellBlocked && st.deps.treeCellBlocked(ix, iy)); } catch (e) {} if (tr) w.push('tree');
    return w;
  }
  function track(g) {
    tick++;
    for (const u of g.units) { if (u.dead) continue;
      let h = H.get(u); if (!h) { h = { s821: 0, lastS: null, n: 0, pops: 0, it: 0, firstS: null, fSet: [], fCur: null, clr: 0, maxN: 0 }; H.set(u, h); }
      const J = u._t821s;
      if (J && J !== h.lastS) { h.s821++; if (h.firstS == null) h.firstS = tick; h.lastS = J; }
      if (J) { h.n = J.n; h.maxN = Math.max(h.maxN, J.n); h.pops = J.S ? J.S.pops : null; h.it = J.it != null ? J.it : null; h.ghost = !!J.G; }
      if (!J && h.lastS) { if (u._t804f == null && !u._t804p) h.clr++; h.lastS = null; }
      if (u._t804f !== h.fCur) { if (u._t804f != null) h.fSet.push([tick, u._t804f >> 16, u._t804f & 65535, h.pops, h.n]); h.fCur = u._t804f; }
    }
  }
  function install(st) {
    const WL = st && st.warLive; if (!WL || WL._muStepFollow.__t1805) return;
    const sf = WL._muStepFollow;
    const nsf = function (g2) { const r = sf.apply(this, arguments); try { if (G && g2 === G) track(g2); else if (!G) { /* 아직 대형을 안 골랐다 */ const pick = pickG(st); if (pick && g2 === pick) { G = pick; out.notes.push('track from call ' + out.calls); track(g2); } } out.calls++; } catch (e) { if (out.notes.length < 20) out.notes.push(String(e && e.stack || e).slice(0, 300)); } return r; };
    nsf.__t1805 = 1; WL._muStepFollow = nsf;
  }
  function pickG(st) {
    for (const b of st.warBodies.values()) { const f = b.fight; if (!f || !f.adv || f.adv.released) continue;
      const g = f.adv.side === 'A' ? b.atkGroup : b.defGroup; if (g && g.units) return g; }
    return null;
  }
  function table(st, d) {
    const WL = st.warLive, MU = WL.MU, g = G, Z = st._distCtx && st._distCtx.ZONE;
    const W = Math.ceil(Z.zoneWidth / 32), Hh = Math.ceil(Z.zoneHeight / 32);
    const memo = new Map();
    const blk = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= Hh) return true; const k = x * 65536 + y; let v = memo.get(k); if (v === undefined) { v = blkWhy(st, x, y).length > 0; memo.set(k, v); } return v; };
    const lab = new Int32Array(W * Hh), size = [0], edge = [false];
    const flood = (sx, sy) => { if (blk(sx, sy)) return -1; const i0 = sy * W + sx; if (lab[i0]) return lab[i0];
      const id = size.length; size.push(0); edge.push(false); const q = new Int32Array(W * Hh); let qh = 0, qt = 0; q[qt++] = i0; lab[i0] = id;
      while (qh < qt) { const i = q[qh++], x = i % W, y = (i / W) | 0; size[id]++; if (x === 0 || y === 0 || x === W - 1 || y === Hh - 1) edge[id] = true;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue; const j = ny * W + nx; if (lab[j] || blk(nx, ny)) continue; lab[j] = id; q[qt++] = j; } }
      return id; };
    const PC = require(path.join(ROOT, 'sim', 'path-core.js'));
    const rows = []; const t0 = Date.now();
    g.units.forEach((u, i) => { if (u.dead || (u.bu && u.bu.hp <= 0)) return;
      const s = u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u).map((v, k) => v + (k ? u.jy || 0 : u.jx || 0));
      const t = g.detour && g.detour.target ? (g.detour.target(s[0], s[1]) || { x: s[0], y: s[1] }) : { x: s[0], y: s[1] };
      const dist = Math.hypot(t.x - u.x, t.y - u.y), ready = dist <= (u.cmd ? MU.FOLLOW_SNAP : MU.FORM_R);
      const h = H.get(u) || {};
      const row = { i, cmd: !!u.cmd, type: u.type, ready, dist: r3(dist), at: [r3(u.x), r3(u.y)], slot: [r3(s[0]), r3(s[1])], tgt: [r3(t.x), r3(t.y)],
        slotBlk: blkWhy(st, Math.floor(s[0]), Math.floor(s[1])), tgtBlk: blkWhy(st, Math.floor(t.x), Math.floor(t.y)), atBlk: blkWhy(st, Math.floor(u.x), Math.floor(u.y)),
        f: u._t804f != null ? [u._t804f >> 16, u._t804f & 65535] : null, s821: u._t821s ? { n: u._t821s.n, pops: u._t821s.S ? u._t821s.S.pops : null, ghost: !!u._t821s.G, it: u._t821s.it, key: [u._t821s.key >> 16, u._t821s.key & 65535] } : null,
        p804: !!u._t804p, r804: !!u._t804r, hist: { s821: h.s821, firstS: h.firstS, maxN: h.maxN, lastPops: h.pops, fSet: (h.fSet || []).slice(0, 6), fN: (h.fSet || []).length, clr: h.clr } };
      if (!ready) {
        const ax = Math.floor(u.x), ay = Math.floor(u.y), tx = Math.floor(t.x), ty = Math.floor(t.y), sx = Math.floor(s[0]), sy = Math.floor(s[1]);
        let la = flood(ax, ay); if (la < 0) { const o = st.deps.standCellNear ? null : null; row.atInBlk = true; }
        const lt = flood(tx, ty), ls = flood(sx, sy);
        row.comp = { at: la, tgt: lt, slot: ls, atSize: la > 0 ? size[la] : null, tgtSize: lt > 0 ? size[lt] : null, atEdge: la > 0 ? edge[la] : null, tgtEdge: lt > 0 ? edge[lt] : null };
        if (la > 0) {   // 몸 덩이 안에서 슬롯에 가장 가까운 열린 칸(반경 40칸 안)
          let best = null; for (let r = 0; r <= 40 && !best; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = sx + dx, y = sy + dy; if (x < 0 || y < 0 || x >= W || y >= Hh) continue; if (lab[y * W + x] === la) { const dd = Math.hypot(x + 0.5 - s[0], y + 0.5 - s[1]); if (!best || dd < best[2]) best = [x, y, dd]; } }
          row.nearReach = best ? [best[0], best[1], r3(best[2])] : null;
        }
        if (la > 0 && la === lt && !(ax === tx && ay === ty)) {
          try { const B = (x, y) => blk(x, y); const S = PC.localPathBegin(ax, ay, tx, ty, { blocked: B, blockedStep: (fx, fy, x2, y2) => B(x2, y2), tile: true, maxNodes: 4000000 });
            if (S) { const r = PC.pathStep(S, 0); row.full = { len: r.path ? r.path.length : null, pops: S.pops }; } else row.full = { begin: null }; } catch (e) { row.full = { err: String(e).slice(0, 100) }; }
        }
      }
      rows.push(row); });
    out.tables.push({ d, tick, ms: Date.now() - t0, W, H: Hh, memo: memo.size, nUnits: rows.length, notReady: rows.filter((r) => !r.ready).length, rows });
  }
  try { const WLm = require(path.join(ROOT, 'server', 'war-live')), c0 = WLm.createWarLive;
    WLm.createWarLive = function () { const o = c0.apply(this, arguments); try { install({ warLive: o, get warBodies() { const s = stOf(); return s ? s.warBodies : new Map(); } }); } catch (e) {} return o; }; } catch (e) { out.notes.push('wl wrap ' + e); }
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    try { install(stOf()); } catch (e) {}
    L.scanDay = function (world, day) {
      try { const st = stOf(); install(st);
        if (st && st.warBodies) { const WL = st.warLive, rows = (out.days = out.days || []);   // 전쟁 날 줄 — 국면 · 시계 · 모임 · 죽음
          for (const b of st.warBodies.values()) { const f = b.fight, w = b.w || {}; const o = { d: day | 0, wid: w.id, atk: w.atk && w.atk.name, def: w.def && w.def.name, wphase: w.phase, bphase: b.phase };
            if (f) { o.fstate = f.state; o.t = r3(f.t); o.gapT = r3(f.gapT); o.contactT = r3(f.contactT); o.engaged = !!f.engagedOnce; o.adv = f.adv ? { side: f.adv.side, formed: !!f.adv.formed, released: !!f.adv.released } : null;
              const ctx = f.ctx || {}; o.sides = {}; for (const sd of ['A', 'B']) { const S = (ctx.sides || {})[sd] || {}; o.sides[sd] = { start: S.start, dead: S.dead, alive: (ctx.units || []).filter((u) => u.side === sd && u.hp > 0).length }; }
              if (f.adv && !f.adv.released && WL) { const g = f.adv.side === 'A' ? b.atkGroup : b.defGroup; if (g && g.units) { let nr = 0, n = 0; for (const u of g.units) { if (u.dead || (u.bu && u.bu.hp <= 0)) continue; n++; const s = u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u).map((v, k) => v + (k ? u.jy || 0 : u.jx || 0)); const t = g.detour && g.detour.target ? (g.detour.target(s[0], s[1]) || { x: s[0], y: s[1] }) : { x: s[0], y: s[1] }; if (Math.hypot(t.x - u.x, t.y - u.y) > (u.cmd ? WL.MU.FOLLOW_SNAP : WL.MU.FORM_R)) nr++; } o.notReady = nr; o.n = n; } } }
            rows.push(o); }
          if (!st.warBodies.size) rows.push({ d: day | 0, none: true }); }
        const TD = (process.env.T1805_TABLE_DAYS || '').split(',').filter(Boolean).map(Number);
        if (G && st && st.warBodies && (TD.length ? TD.includes(day | 0) : tables < 2)) { tables++; table(st, day | 0); save(); }
      } catch (e) { out.notes.push(String(e && e.stack || e).slice(0, 400)); save(); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', save);
}
