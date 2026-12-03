'use strict';
// 0-가 · 0-나 페이지 안 글(async 함수 몸통) — t1553-page.js 의 HOOK(소켓 기록 · rAF 틈 계수기)과 같이 쓴다. 제품 코드 무변.
module.exports = {
  // 시간 기준 순간 이동 걸음 — 경로 = route-300s.json(고정) · 64 px/s · 0.05초마다 한 번 보낸다(타이머가 늦으면 한 번에 더 멀리 — 속도는 시계 기준으로 고정)
  WALKTP: `
    const R = arguments[0], dur = arguments[1] * 1000, sp = arguments[2] / 1000;   // sp = px / ms
    const wp = R.waypoints; const seg = []; let tot = 0; for (let i = 1; i < wp.length; i++) { const d = Math.hypot(wp[i][0] - wp[i - 1][0], wp[i][1] - wp[i - 1][1]); seg.push(d); tot += d; }
    const at = (px) => { let s = Math.min(px, tot); for (let i = 0; i < seg.length; i++) { if (s <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, s / seg[i]) : 1; return [wp[i][0] + (wp[i + 1][0] - wp[i][0]) * f, wp[i][1] + (wp[i + 1][1] - wp[i][1]) * f]; } s -= seg[i]; } return wp[wp.length - 1]; };
    const W = window.__tw = { sent: 0, t0: performance.now(), done: false, vilsPassed: 0 };
    window.__T.on = true;
    W.iv = setInterval(() => {
      const el = performance.now() - W.t0; const px = Math.min(el * sp, tot);
      const [x, y] = at(px); window.__sendPrimary({ type: 'teleport_debug', x: Math.round(x), y: Math.round(y) }); W.sent++; W.px = Math.round(px);
      if (el >= dur) { clearInterval(W.iv); W.done = true; window.__T.on = false; }
    }, 50);
    return { tot: Math.round(tot) };`,
  TWSTATE: `const w = window.__tw, T = window.__T; if (!w) return null; const p = window.__getMyAbs(); return { done: w.done, sent: w.sent, px: w.px, sec: Math.round((performance.now() - w.t0) / 1000), x: Math.round(p.x), y: Math.round(p.y), frames: T.frames, miss: T.sumMiss };`,
  TWFIN: `const T = window.__T, w = window.__tw; const o = Object.assign({}, T); delete o.log; o.logTail = T.log.slice(-6); o.walkMs = Math.round(performance.now() - w.t0); o.sent = w.sent; o.px = w.px; o.errsT = T.err || null;
    const c = conns.get('hanbando'); o.held = { blds: c.buildings.size, roads: c.roads ? c.roads.size : -1 }; return o;`,
  LAGTEXT: `const b = document.getElementById('t1193Lag'); const bt = b ? b.innerText : ''; return window.__lagReportText || (bt && !/재는 중/.test(bt) ? bt : null);`,
  // 0-나 — 짓기 고스트 판정(클라 판정 함수 · 서버 질의 답 · 까닭 글) · 크롬 한 엔진
  GHOST_SPOTS: `
    // 판정이 지형(물 · 다리)을 읽으니 물 곁 자리도 넣는다 — 고정 경로 웨이포인트 둘레에서 160 px 안에 물 칸이 있는 첫 둘(지형 자료가 두 팔에서 같으면 같은 자리가 나온다)
    const R = arguments[0]; const out = []; const c0 = conns.get('hanbando'), mt = c0.meta || zonesMeta.hanbando, ox = mt.worldOffsetX || 0, oy = mt.worldOffsetY || 0;   // 경로 · teleport_debug 는 존 로컬 · 클라 판정은 절대
    const me0 = window.__getMyAbs(); out.push({ lab: '광장(들어간 자리)', lx: Math.round(me0.x - ox), ly: Math.round(me0.y - oy) });
    const wp = R.waypoints; const cand = []; for (let i = 0; i < wp.length; i++) for (let a = 0; a < 6.28; a += 0.5) for (const r of [300, 700, 1200]) cand.push([wp[i][0] + Math.cos(a) * r, wp[i][1] + Math.sin(a) * r]);
    for (const [x, y] of cand) { let w = 0, n = 0; for (let dx = -160; dx <= 160; dx += 32) for (let dy = -160; dy <= 160; dy += 32) { n++; try { if (isWaterAtAbs(ox + x + dx, oy + y + dy)) w++; } catch (e) {} } if (w >= 3 && w <= n - 3 && !isWaterAtAbs(ox + x, oy + y)) { out.push({ lab: '물 곁 ' + out.length, lx: Math.round(x), ly: Math.round(y), water: w }); if (out.length >= 3) break; } }
    return out;`,
  GHOST: `
    const spots = arguments[0]; const res = [];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const sayText = (st) => (_T1440_SAY[st] ? _T1440_SAY[st][1] : null);
    for (const sp of spots) {
      window.__sendPrimary({ type: 'teleport_debug', x: sp.lx, y: sp.ly }); await sleep(5000);
      const me = window.__getMyAbs(); const P = { spot: sp.lab, at: [Math.round(me.x), Math.round(me.y)], targets: [] };
      // 목표 셋 — 가까운 64 px · 중간 112 px · 짓기 손이 닿는 가장 먼 곳 160 px(서버 \`_tryBuildAt\` 의 \`d <= 160\`) — 네 방향 각각
      for (const [lab, dist] of [['가까운', 64], ['중간', 112], ['먼(160)', 160]]) {
        for (const [dn, ddx, ddy] of [['동', 1, 0], ['서', -1, 0], ['남', 0, 1], ['북', 0, -1]]) {
          const wx = me.x + ddx * dist, wy = me.y + ddy * dist, cx = Math.floor(wx / 32), cy = Math.floor(wy / 32);
          for (const it of ['item_wall', 'item_fence', 'item_floor']) {
            const dir = 'N'; let cellCx = cx, cellCy = cy, side = 'N';
            let st1440 = null, vil = null;
            for (let k = 0; k < 30; k++) {   // 서버 답이 올 때까지(켬인 존만 · 150 ms 간격 열쇠)
              if (it === 'item_wall') { st1440 = _t1440Ask({ what: 'edge', cx: cellCx, cy: cellCy, side }); vil = _t1441Ask({ cx: cellCx, cy: cellCy, side }); }
              else { st1440 = it === 'item_fence' ? _t1440Ask({ what: 'cell', cx, cy }) : null; vil = _t1441Ask({ cx, cy }); }
              const need1440 = _t1440P.on && it !== 'item_floor', need1441 = _t1441P.on;
              if ((!need1440 || st1440 != null) && (!need1441 || vil != null)) break; await sleep(100);
            }
            const blocked = isPlacementBlocked(it, cx, cy, dir) || st1440 === 'closing' || !!vil;
            P.targets.push({ lab: lab + dn, it, cell: [cx, cy], noAt: _t1423NoAt(cx, cy), pre: isPlacementBlocked(it, cx, cy, dir), st1440, vil, blocked, text: (sayText(st1440) || '') + (vil ? ' | ' + vil + ' 땅입니다' : ''), on: [!!_t1440P.on, !!_t1441P.on, !!_t1423NoAbs.on] });
          }
        }
      }
      res.push(P);
    }
    return res;`,
};
