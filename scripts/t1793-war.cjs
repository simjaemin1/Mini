// @harness-only
// (@regress 없음 — 러너 밖 · T1793 전쟁 관찰기 · 제품 무변 · 읽기만)
// 실체 전쟁 몸(state.warBodies)마다 날 줄: 두 마을 · 국면 · 교전 상태 · 편마다 산 몸 · hp · 사기(mrl) · 무너짐(routing) · 중심 · 상자 ·
//   두 편 가장 가까운 거리 · 그 몸들의 칸과 땅(막힘 · 물) · 그날 틱 수 · 몸이 다친 횟수(틱마다 hp 가 준 몸 수의 합).
//   틱 셈은 state.warLive.stepFight 를 한 겹 감싸 앞뒤 hp 만 본다(값을 안 바꾼다). → <T577_OUT>.t1793war.json
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1793war.json';
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const rows = [], tick = new Map(); let last = -1, wrapped = false, keysU = null, keysF = null, keysCtx = null;
  const r2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify({ rows, keysU, keysF, keysCtx })); } catch (e) {} };
  const stOf = () => { try { const V = require(path.join(ROOT, 'server', 'villages')); return V.__t1440.state(); } catch (e) { return null; } };
  function snap(st, d, tag) {
    for (const b of st.warBodies.values()) {
      const f = b.fight, w = b.w || {};
      const o = { d, tag, wid: w.id, atk: w.atk && w.atk.name, def: w.def && w.def.name, wphase: w.phase, op: w.op, bphase: b.phase, mode: b.mode || null };
      if (f) {
        o.fstate = f.state; o.t = r2(f.t); o.contactT = r2(f.contactT); o.bestGap = r2(f.bestGap); o.physical = !!f.physical;
        if (!keysF) keysF = Object.keys(f);
        const ctx = f.ctx || {}; if (!keysCtx) keysCtx = Object.keys(ctx);
        const U = ctx.units || []; if (!keysU && U[0]) keysU = Object.keys(U[0]);
        o.sides = {}; for (const s of ['A', 'B']) { const S = (ctx.sides || {})[s] || {}; const us = U.filter((u) => u.side === s && u.hp > 0);
          let cx = 0, cy = 0, hp = 0, mrl = 0, rout = 0, ctl = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const st_ = {};
          for (const u of us) { cx += u.x; cy += u.y; hp += u.hp; mrl += (u.mrl || 0); if (u.routing) rout++; if (u.ctl) ctl++; st_[u.st] = (st_[u.st] || 0) + 1; x0 = Math.min(x0, u.x); y0 = Math.min(y0, u.y); x1 = Math.max(x1, u.x); y1 = Math.max(y1, u.y); }
          const n = us.length; o.sides[s] = { n, start: S.start, dead: S.dead, hp: r2(hp), mrl: r2(n ? mrl / n : null), rout, ctl, st: st_, cx: r2(n ? cx / n : null), cy: r2(n ? cy / n : null), box: n ? [r2(x0), r2(y0), r2(x1), r2(y1)] : null, arrows: S.arrows, types: [...new Set(us.map((u) => u.type))] }; }
        let best = null, bd = Infinity; for (const a of U) { if (a.side !== 'A' || !(a.hp > 0)) continue; for (const e of U) { if (e.side === 'A' || !(e.hp > 0)) continue; const dd = Math.hypot(a.x - e.x, a.y - e.y); if (dd < bd) { bd = dd; best = [a, e]; } } }
        o.minGap = r2(bd);
        if (best) { const ta = st.ta; const MPC = (st.warLive && st.warLive.M_PER_CELL) || 1; const cell = (u) => { const cx = Math.floor(u.x / MPC), cy = Math.floor(u.y / MPC); let blk = null, wat = null; try { blk = ta ? !!ta.isBlocked(cx, cy) : null; } catch (e) {} try { wat = ta && ta.isWater ? !!ta.isWater(cx, cy) : null; } catch (e) {} return { x: r2(u.x), y: r2(u.y), cell: [cx, cy], blk, wat, type: u.type, st: u.st, mrl: r2(u.mrl), routing: !!u.routing, ctl: !!u.ctl }; };
          o.pair = [cell(best[0]), cell(best[1])]; o.mpc = MPC;
          try { o.los = ctx.world && ctx.world.losBlocked ? !!ctx.world.losBlocked(best[0].x, best[0].y, best[1].x, best[1].y) : null; } catch (e) { o.los = 'err'; }
          // 두 편 중심 사이 곧은 줄 위 막힌 칸 · 물 칸 수(칸 = m ÷ WL.M_PER_CELL)
          try { const A = o.sides.A, Bq = o.sides.B; if (A.cx != null && Bq.cx != null && st.ta) { const L = Math.ceil(Math.hypot(A.cx - Bq.cx, A.cy - Bq.cy) / MPC); let nb = 0, nw = 0; for (let i = 0; i <= L; i++) { const x = Math.floor((A.cx + (Bq.cx - A.cx) * i / Math.max(1, L)) / MPC), y = Math.floor((A.cy + (Bq.cy - A.cy) * i / Math.max(1, L)) / MPC); if (st.ta.isBlocked(x, y)) nb++; if (st.ta.isWater && st.ta.isWater(x, y)) nw++; } o.line = { len: L, blocked: nb, water: nw }; } } catch (e) { o.line = 'err'; }
        }
        if (f.objective) o.objective = { x: r2(f.objective.x), y: r2(f.objective.y) };
      }
      const k = w.id, T = tick.get(k); if (T) { o.ticks = T.ticks; o.hurt = T.hurt; o.died = T.died; o.ev = T.ev; tick.set(k, { ticks: 0, hurt: 0, died: 0, ev: {} }); }
      rows.push(o);
    }
  }
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; const st = stOf();
        if (st && st.warLive && !wrapped && typeof st.warLive.stepFight === 'function') { wrapped = true; const sf = st.warLive.stepFight;
          st.warLive.stepFight = function (f) { const U = (f && f.ctx && f.ctx.units) || []; const hp0 = U.map((u) => u.hp); const r = sf.apply(this, arguments);
            try { const k = f.w && f.w.id; const T = tick.get(k) || { ticks: 0, hurt: 0, died: 0, ev: {} }; T.ticks++; for (let i = 0; i < hp0.length; i++) { const u = U[i]; if (u && u.hp < hp0[i]) { T.hurt++; if (u.hp <= 0 && hp0[i] > 0) T.died++; } }
              if (r) for (const [kk, vv] of Object.entries(r)) if (vv) T.ev[kk + ':' + vv] = (T.ev[kk + ':' + vv] || 0) + 1; tick.set(k, T); } catch (e) {}
            return r; }; }
        if (d !== last && st && st.warBodies) { last = d; snap(st, d, 'day'); save(); } } catch (e) { rows.push({ err: String(e && e.stack || e).slice(0, 300) }); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', () => { try { const st = stOf(); if (st && st.warBodies) snap(st, last, 'exit'); } catch (e) {} save(); });
}
