// @harness-only
// (@regress 없음 — 러너 밖 · T1793 전쟁 관찰기 둘째 · 제품 무변 · 읽기만)
// 전진 쪽 대형이 "모였나"(`_warGroupReady` 그 술어: 몸마다 제 자리(`_t790Place` 그 식)에서 지휘 FOLLOW_SNAP · 병사 FORM_R 안)를 날마다 몸 하나하나로 적는다.
//   → <T577_OUT>.t1793war2.json  · f.adv · 모이지 못한 몸(자리 · 제 자리 · 거리 · 두 칸의 막힘 · 물)
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1793war2.json';
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const rows = []; let last = -1, n = 0;
  const r2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify({ rows })); } catch (e) {} };
  const stOf = () => { try { return require(path.join(ROOT, 'server', 'villages')).__t1440.state(); } catch (e) { return null; } };
  function snap(st, d, tag) {
    const WL = st.warLive, ta = st.ta, MU = WL.MU || {};
    const cellInfo = (x, y) => { const cx = Math.floor(x), cy = Math.floor(y); let b = null, w = null; try { b = !!ta.isBlocked(cx, cy); } catch (e) {} try { w = ta.isWater ? !!ta.isWater(cx, cy) : null; } catch (e) {} return [r2(x), r2(y), b, w]; };
    for (const b of st.warBodies.values()) {
      const f = b.fight; if (!f) continue; const A = f.adv || {};
      const o = { d, tag, wid: b.w && b.w.id, fstate: f.state, adv: { side: A.side, released: A.released, formed: A.formed, s: A.s, sT: A.sT }, FORM_R: MU.FORM_R, FOLLOW_SNAP: MU.FOLLOW_SNAP, groups: {} };
      for (const [k, g] of [['A', b.atkGroup], ['B', b.defGroup]]) {
        if (!g || !g.units) { o.groups[k] = null; continue; }
        if (!o.gKeys) o.gKeys = Object.keys(g); if (!o.uKeys && g.units[0]) o.uKeys = Object.keys(g.units[0]);
        const bad = []; let live = 0;
        for (const u of g.units) { if (u.dead || (u.bu && u.bu.hp <= 0)) continue; live++;
          let s = null; try { s = u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u).map((v, i) => v + (i ? u.jy || 0 : u.jx || 0)); } catch (e) { s = null; }
          let t = null; try { t = g.detour && g.detour.target ? g.detour.target(s[0], s[1]) : null; } catch (e) { t = 'err'; }
          const P = t && t !== 'err' ? [t.x, t.y] : s; if (!P) continue;
          const dd = Math.hypot(P[0] - u.x, P[1] - u.y), lim = u.cmd ? MU.FOLLOW_SNAP : MU.FORM_R;
          if (dd > lim) bad.push({ cmd: !!u.cmd, at: cellInfo(u.x, u.y), slot: cellInfo(P[0], P[1]), dist: r2(dd), lim, detour: !!t });
        }
        o.groups[k] = { live, notReady: bad.length, cmd: g.cmd ? cellInfo(g.cmd.cx, g.cmd.cy) : null, walk: g._t790Walk, detour: !!g.detour, bad: bad.slice(0, 12) };
      }
      rows.push(o);
    }
  }
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; const st = stOf(); if (d !== last && st && st.warBodies) { last = d; snap(st, d, 'day'); save(); } } catch (e) { rows.push({ err: String(e && e.stack || e).slice(0, 300) }); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', () => { try { const st = stOf(); if (st && st.warBodies) snap(st, last, 'exit'); } catch (e) {} save(); });
}
