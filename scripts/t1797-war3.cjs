// @harness-only
// (@regress 없음 — 러너 밖 · T1797 전쟁 걸음 관찰기 · 제품 무변 · 읽기만(감싼 함수는 값을 그대로 넘긴다))
// 전진 쪽 대형에서 제 자리 밖에 선 몸 다섯(가장 먼 · 가장 가까운 · 그 사이 셋)을 골라, `WL._muStepFollow(g)` 부름마다:
//   걸음 앞 자리 · 제 자리(슬롯 + 흔들림) · 우회 표적(`g.detour.target` 이 돌려준 것) · 걸음 훅(`g.detour.walk`)이 돌려준 점 · 걸음 뒤 자리 ·
//   훅 점으로 곧게 간 한 걸음 자리와 그 칸의 막힘(state.ta) — 처음 600 부름 · 다음 날 600 부름. 견줄 모인 몸 하나도 같이.
//   → <T577_OUT>.t1797war3.json
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1797war3.json';
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const out = { pick: null, ticks: [], days: [], notes: [] }; let last = -1, G = null, W = null, budget = 0, phase = 0, firstDay = -1;
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) {} };
  const stOf = () => { try { return require(path.join(ROOT, 'server', 'villages')).__t1440.state(); } catch (e) { return null; } };
  const fields = (u) => { const o = {}; for (const k of Object.keys(u)) { const v = u[k]; if (v == null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') o[k] = typeof v === 'number' ? r3(v) : v; else o[k] = Array.isArray(v) ? `arr${v.length}` : (typeof v === 'object' ? `obj{${Object.keys(v).slice(0, 8).join(',')}}` : typeof v); } return o; };
  function slotOf(WL, g, u) { const s = u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u); return u.cmd ? s : [s[0] + (u.jx || 0), s[1] + (u.jy || 0)]; }
  function pick(st) {
    const WL = st.warLive, MU = WL.MU;
    for (const b of st.warBodies.values()) { const f = b.fight; if (!f || !f.adv || f.adv.released) continue;
      const g = f.adv.side === 'A' ? b.atkGroup : b.defGroup; if (!g || !g.units) continue;
      const bad = [], good = [];
      g.units.forEach((u, i) => { if (u.dead || (u.bu && u.bu.hp <= 0)) return; const s = slotOf(WL, g, u); const dd = Math.hypot(s[0] - u.x, s[1] - u.y); (dd > (u.cmd ? MU.FOLLOW_SNAP : MU.FORM_R) ? bad : good).push([i, dd]); });
      bad.sort((p, q) => q[1] - p[1]);
      const k = bad.length, idx = k <= 5 ? bad.map((x) => x[0]) : [0, Math.floor(k / 4), Math.floor(k / 2), Math.floor(3 * k / 4), k - 1].map((j) => bad[j][0]);
      W = new Map(idx.map((i) => [g.units[i], 'stuck' + i])); if (good.length) W.set(g.units[good[0][0]], 'ready' + good[0][0]);
      G = g;
      out.pick = { wid: b.w.id, side: f.adv.side, notReady: k, ready: good.length, stuck: idx.map((i) => ({ i, dist: r3((bad.find((x) => x[0] === i) || [])[1]), f: fields(g.units[i]) })), readyOne: good.length ? { i: good[0][0], f: fields(g.units[good[0][0]]) } : null,
        gKeys: Object.keys(g), detourKeys: g.detour ? Object.keys(g.detour).concat(typeof g.detour === 'function' ? ['(fn)'] : []) : null, walk: g._t790Walk, physical: g._t790Physical, heading: r3(g.heading), cmd: [r3(g.cmd.cx), r3(g.cmd.cy)] };
      // 모인 몸 ↔ 못 모인 몸: 칸 이름별로 값이 있는 몸 수
      const cnt = (L) => { const c = {}; for (const [i] of L) for (const [kk, v] of Object.entries(g.units[i])) if (v != null && v !== false && v !== 0) c[kk] = (c[kk] || 0) + 1; return c; };
      out.pick.fieldCount = { stuck: cnt(bad), ready: cnt(good) };
      // 우회 · 걸음 훅을 한 겹 감싼다(값 그대로)
      if (g.detour) { const D = g.detour;
        if (typeof D.target === 'function' && !D.target.__t1797) { const t0 = D.target; const nt = function () { const r = t0.apply(this, arguments); D.__lastT = r ? [r3(r.x), r3(r.y)] : null; return r; }; Object.assign(nt, t0); nt.__t1797 = 1; if (t0._t1531Body) nt._t1531Body = t0._t1531Body; D.target = nt; }
        if (typeof D.walk === 'function' && !D.walk.__t1797) { const w0 = D.walk; const nw = function (u) { const r = w0.apply(this, arguments); if (W && W.has(u)) { const rec = D.__rec || (D.__rec = new Map()); rec.set(u, { w: r ? [r3(r.x), r3(r.y)] : null, t: D.__lastT, at: [r3(u.x), r3(u.y)], st: r3(arguments[3]) }); } return r; }; Object.assign(nw, w0); nw.__t1797 = 1; D.walk = nw; } }
      const sf = WL._muStepFollow;
      if (!sf.__t1797) { const nsf = function (g2, cap) {
          const on = g2 === G && budget > 0; let pre = null;
          if (on) { pre = []; for (const [u, tag] of W) pre.push([u, tag, u.x, u.y]); if (G.detour) G.detour.__rec = new Map(); }
          const r = sf.apply(this, arguments);
          if (on) { budget--; const ta = st.ta; const row = { phase, n: 600 - budget, cap: r3(cap), u: [] };
            for (const [u, tag, x0, y0] of pre) { const s = slotOf(WL, G, u); const rec = G.detour && G.detour.__rec ? G.detour.__rec.get(u) : null;
              let blkW = null; if (rec && rec.w && rec.st != null) { const ex = rec.w[0] - x0, ey = rec.w[1] - y0, ed = Math.hypot(ex, ey); if (ed > 0) { const s2 = Math.min(rec.st, ed); const mx = x0 + ex / ed * s2, my = y0 + ey / ed * s2; try { blkW = [!!ta.isBlocked(Math.floor(mx), Math.floor(my)), !!ta.isBlocked(Math.floor(mx), Math.floor(y0)), !!ta.isBlocked(Math.floor(x0), Math.floor(my))]; } catch (e) {} } }
              row.u.push({ tag, at0: [r3(x0), r3(y0)], at1: [r3(u.x), r3(u.y)], moved: r3(Math.hypot(u.x - x0, u.y - y0)), slot: [r3(s[0]), r3(s[1])], dSlot: r3(Math.hypot(s[0] - u.x, s[1] - u.y)), walkCalled: !!rec, tgt: rec ? rec.t : null, w: rec ? rec.w : null, st: rec ? rec.st : null, blkStep: blkW, blk0: (() => { try { return !!ta.isBlocked(Math.floor(x0), Math.floor(y0)); } catch (e) { return null; } })() }); }
            out.ticks.push(row); if (budget === 0) save(); }
          return r; }; nsf.__t1797 = 1; WL._muStepFollow = nsf; }
      return true; }
    return false;
  }
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; const st = stOf();
        if (d !== last && st && st.warBodies && st.warLive) { last = d;
          if (!G) { if (pick(st)) { firstDay = d; phase = 1; budget = 600; out.notes.push('pick day ' + d); } }
          else if (d === firstDay + 1) { phase = 2; budget = 600; out.notes.push('second window day ' + d); }
          if (G) out.days.push({ d, units: [...W].map(([u, tag]) => ({ tag, at: [r3(u.x), r3(u.y)], slot: slotOf(st.warLive, G, u).map(r3) })) });
          save(); } } catch (e) { out.notes.push(String(e && e.stack || e).slice(0, 300)); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', save);
}
