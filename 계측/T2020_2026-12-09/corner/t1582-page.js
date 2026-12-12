'use strict';
// 페이지 안에서 도는 글(async 함수 몸통 문자열) — 두 엔진 공용. 제품 코드는 안 고친다: 소켓 onmessage · requestAnimationFrame 을 감싸 세기만 한다.
module.exports = {
  // 로비가 서명을 다 센 뒤(들어가기 전) 한 번 — 존 소켓(:3020) 메시지 기록 · 걷는 중 건물 늦게 들어옴 · 프레임마다 지형 틈 계수기
  HOOK: `
    try { window.AudioContext = undefined; window.webkitAudioContext = undefined; } catch (e) {}
    window.__wkRx = [];
    window.__T = { on: false, frames: 0, sumMiss: 0, framesMiss: 0, curRun: 0, maxRunMs: 0, runs: 0, sumMt: 0, sumNat: 0, maxMiss: 0, noTerr: 0, tilesSeen: 0, lastTs: 0, lateBld: 0, bldMsgs: 0, bldAdded: 0, log: [] };
    const D = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
    function bAbs(b, off) { // 건물 → 절대 px 가운데 (필드 이름은 실측으로 정한다)
      const gx = (b.cx != null ? b.cx : (b.gx != null ? b.gx : (b.x != null ? b.x / 32 : null))), gy = (b.cy != null ? b.cy : (b.gy != null ? b.gy : (b.y != null ? b.y / 32 : null)));
      if (gx == null || gy == null) return null; return { x: off.x + gx * 32 + 16, y: off.y + gy * 32 + 16 };
    }
    function viewCount() {
      const c = conns.get('hanbando'); if (!c || !c.buildings || !c.meta || !_lastCamIso) return 0;
      const off = { x: c.meta.worldOffsetX || 0, y: c.meta.worldOffsetY || 0 }; let n = 0;
      for (const b of c.buildings.values()) { const p = bAbs(b, off); if (!p) continue; const i = w2i(p.x, p.y); if (Math.abs(i.x - _lastCamIso.x) < W / 2 + 64 && Math.abs(i.y - _lastCamIso.y) < H / 2 + 64) n++; }
      return n;
    }
    window.__viewBldCount = viewCount;
    Object.defineProperty(WebSocket.prototype, 'onmessage', { configurable: true, get() { return D.get.call(this); }, set(fn) {
      const url = this.url || '';
      D.set.call(this, typeof fn !== 'function' || url.indexOf(':3020') < 0 ? fn : function (ev) {
        let isB = false, n0 = 0;
        try { const d = ev.data; if (typeof d === 'string') { const m = /^\\{"type":"([a-z_0-9]+)"/.exec(d.slice(0, 48)); if (window.__wkRx.length < 300000) window.__wkRx.push([performance.now(), m ? m[1] : '?', d.length]); if (m && m[1] === 'welcome' && !window.__wel) window.__wel = { chars: d.length, hfHit: /"hfHit":1/.test(d), ht: d.indexOf('"hardcodedTerrain"') >= 0 };
          if (m && m[1] === 'buildings_spawn' && window.__T.on) { isB = true; n0 = viewCount(); } } } catch (e) {}
        const r = fn.call(this, ev);
        if (isB) { try { const n1 = viewCount(); window.__T.bldMsgs++; if (n1 > n0) { window.__T.lateBld += n1 - n0; window.__T.log.push(['bld', Math.round(performance.now()), n1 - n0]); } } catch (e) {} }
        return r;
      } );
    } });
    const rAF = window.requestAnimationFrame;
    window.requestAnimationFrame = function (cb) {
      return rAF.call(window, function (ts) {
        cb(ts);
        if (cb.name === 'loop' && window.__T.on) {
          try {
            const T = window.__T, dt = T.lastTs ? ts - T.lastTs : 16.7; T.lastTs = ts; T.frames++;
            const cam = _lastCamIso; if (!cam) return;
            const isoX0 = cam.x - W / 2, isoY0 = cam.y - H / 2;
            const t0x = Math.floor(isoX0 / GT_W), t1x = Math.floor((isoX0 + W) / GT_W), t0y = Math.floor(isoY0 / GT_H), t1y = Math.floor((isoY0 + H) / GT_H);
            let tot = 0, miss = 0;
            for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) { tot++; if (!_groundTiles.has(tx + '_' + ty)) miss++; }
            const mt = (typeof _mt3Jobs !== 'undefined' && _mt3Jobs) ? _mt3Jobs.size : 0, nat = (typeof _natPending !== 'undefined') ? _natPending : 0;
            const zt = window.Terrain && Terrain.ZONE_TERRAIN && Terrain.ZONE_TERRAIN.hanbando; if (!zt) T.noTerr++;
            T.tilesSeen += tot; T.sumMiss += miss; T.sumMt += mt; T.sumNat += nat; if (miss > T.maxMiss) T.maxMiss = miss;
            if (miss > 0) { T.framesMiss++; T.curRun += dt; if (T.curRun > T.maxRunMs) T.maxRunMs = T.curRun; if (T.curRun === dt) T.runs++; } else T.curRun = 0;
            if (T.frames % 600 === 0) T.log.push(['f', T.frames, Math.round(ts), T.sumMiss]);
          } catch (e) { window.__T.err = String(e && e.message || e); }
        }
      });
    };
    document.getElementById('startZone').value = 'hanbando';
    return true;`,
  READY: `const b = document.getElementById('enter'); const s = document.getElementById('startZone'); return !!(b && b.onclick && !b.disabled && s && [...s.options].some((x) => x.value === 'hanbando' && !x.disabled) && typeof _t1163Hf !== 'undefined' && _t1163Hf.hanbando);`,
  CLICK: `document.getElementById('enter').click(); return true;`,
  ENTERED: `return !!(window._shadowMask && window.__getPrimaryZoneId && window.__getPrimaryZoneId() === 'hanbando');`,
  LOADREPORT: `const x = await window.__loadReport(); return x ? { welcome: x.welcome, total: x.total, at: x.at } : null;`,
  RX: `return window.__wkRx.slice();`,
  // 이 판의 welcome 뒤 클라가 쥔 자료 개수
  HELD: `const c = conns.get('hanbando'); const t = window.Terrain && Terrain.ZONE_TERRAIN && Terrain.ZONE_TERRAIN.hanbando; let pts = 0; if (t) for (const r of (t.rivers || [])) pts += (r.path || []).length;
    return { rivers: t ? (t.rivers || []).length : -1, riverPts: pts, lakes: t ? (t.lakes || []).length : -1, buildings: c.buildings.size, roads: c.roads ? c.roads.size : -1, simVillages: c.simVillages ? c.simVillages.length : -1, mobs: c.mobs ? c.mobs.size : -1, resources: c.resources ? c.resources.size : -1,
      wel: window.__wel || null, byType: (() => { const o = {}; for (const m of window.__wkRx) { const e = o[m[1]] || (o[m[1]] = [0, 0]); e[0]++; e[1] += m[2]; } return o; })() };`,
  BLDKEYS: `const c = conns.get('hanbando'); const b = c.buildings.values().next().value; return { n: c.buildings.size, sample: b ? Object.keys(b).concat([JSON.stringify(b).slice(0, 200)]) : null, camIso: _lastCamIso, W, H, GT_W, GT_H, vb: window.__viewBldCount ? window.__viewBldCount() : null, my: window.__getMyAbs(), off: [(c.meta || zonesMeta.hanbando).worldOffsetX, (c.meta || zonesMeta.hanbando).worldOffsetY || 0], metaNull: !c.meta, hasMt3: typeof _mt3Jobs, nat: typeof _natPending, gdbg: window.__groundDbg ? { tiles: window.__groundDbg.tiles, cached: window.__groundDbg.cached } : null };`,
  // 큰 지도 — 사람이 여는 길 = M 키(99-main) · 층마다 읽는 클라 자료 개수
  BIGMAP_OPEN: `window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', code: 'KeyM', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'm', code: 'KeyM', bubbles: true })); await new Promise((r) => setTimeout(r, 6000)); const d = window.__bigMapDbg(); return { visible: d.visible, zoom: d.zoom, w: d.w, h: d.h };`,
  BIGMAP_COUNT: `
    const cv = document.getElementById('bigMapCanvas'), g = cv.getContext('2d'), im = g.getImageData(0, 0, cv.width, cv.height).data;
    let nonBg = 0; for (let i = 0; i < im.length; i += 4) { if (!(im[i] === 10 && im[i + 1] === 14 && im[i + 2] === 20)) nonBg++; }
    const d = window.__bigMapDbg(); const zm = zonesMeta || {}; const hz = zm.hanbando || {};
    const t = window.Terrain && Terrain.ZONE_TERRAIN && Terrain.ZONE_TERRAIN.hanbando; let pts = 0; if (t) for (const r of (t.rivers || [])) pts += (r.path || []).length;
    let far = 0, farChunks = 0; try { const c2 = document.createElement('canvas').getContext('2d'); far = _farBigmapDots(c2, 0.01, 0, 0, '#000'); farChunks = _farStore.size; } catch (e) {}
    const c = conns.get('hanbando');
    let zOk = 0; for (const k of Object.keys(d.zones)) if (d.zones[k].st === 'ok') zOk++;
    return { canvas: [cv.width, cv.height], nonBgPx: nonBg, zoom: d.zoom, tilesOk: d.tilesOk, tiles: d.tiles,
      ground: { zonesOk: zOk, zonesAsked: Object.keys(d.zones).length, hanbando: d.zones.hanbando || null, readsClient: '서버 /bigmap.png 한 장(클라 자료 0)' },
      rivers: { lines: t ? (t.rivers || []).length : -1, pts, readsClient: 'Terrain.ZONE_TERRAIN.hanbando.rivers' },
      forestDots: { dots: far, chunks: farChunks, readsClient: '_farStore(서버 원경 청크)' },
      villages: { hanbandoPts: (hz.villages || []).length, allZonesPts: Object.values(zm).reduce((a, z) => a + ((z.villages || []).length), 0), readsClient: 'zonesMeta.*.villages(central)' },
      territory: { drawn: 0, heldSimVillages: c.simVillages ? c.simVillages.length : -1, readsClient: '안 읽음' },
      roads: { drawn: 0, held: c.roads ? c.roads.size : -1, readsClient: '안 읽음' },
      buildings: { drawn: 0, held: c.buildings.size, readsClient: '안 읽음(줌인 벽선 __getAllWalls 만)' },
      live: { pts: d.pts, live: d.live },
      walls: (() => { const w = window.__getAllWalls(); let inView = 0; const me = window.__getMyAbs(); for (const q of w) if (Math.hypot(q.wx - me.x, q.wy - me.y) < 1300) inView++; const c0 = conns.get('hanbando'); return { n: w.length, within1300ofMe: inView, first: w[0] || null, metaNull: !c0.meta, me: { x: Math.round(me.x), y: Math.round(me.y) }, connIds: [...conns.keys()] }; })() };`,
  BIGMAP_ZOOM_ME: `const me = window.__getMyAbs(); window.__bigMapView(0.5, me.x, me.y); await new Promise((r) => setTimeout(r, 7000)); return window.__bigMapDbg().tilesOk;`,
  BIGMAP_FIT: `document.getElementById('bigMapFitBtn').click(); await new Promise((r) => setTimeout(r, 5000)); return window.__bigMapDbg().zoom;`,
  BIGMAP_PNG: `return document.getElementById('bigMapCanvas').toDataURL('image/png');`,
  BIGMAP_CLOSE: `window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); await new Promise((r) => setTimeout(r, 500)); return window.__bigMapDbg().visible;`,
  // 미니맵 — #miniRow(DOM: 존 칸 + 점) · 캔버스 아님
  MINIMAP: `const row = document.getElementById('miniRow'); if (!row) return null; const cells = [...row.querySelectorAll('.mini-cell')]; const r = row.getBoundingClientRect(); const dot = document.getElementById('miniDot');
    return { isCanvas: row.tagName === 'CANVAS', rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], zoneCells: cells.length, labeled: cells.filter((c) => c.textContent.trim()).length, withColor: cells.filter((c) => c.style.background && c.style.background !== 'transparent').length, active: cells.filter((c) => c.classList.contains('active')).length, dot: dot ? [dot.style.left, dot.style.top] : null, canvases: row.querySelectorAll('canvas').length };`,
  // 길 찾기 미리 보기 — 클라에 길 찾기 미리 보기는 없다(T1529 §1). 가장 가까운 것 = 짓기 미리보기 서버 질의(t1440_peek · 벽 변). 목표 셋에 묻고 답 · 걸린 ms.
  PEEK: `
    const me = window.__getMyAbs(); const c = conns.get('hanbando'); const out = { on: !!_t1440P.on, probes: [] };
    const zm = zonesMeta.hanbando; const vs = (zm.villages || []).map((v) => ({ n: v.name, ax: (zm.worldOffsetX || 0) + v.x, ay: (zm.worldOffsetY || 0) + v.y, d: Math.hypot((zm.worldOffsetX || 0) + v.x - me.x, (zm.worldOffsetY || 0) + v.y - me.y) })).sort((a, b) => a.d - b.d);
    const picks = [['가까운(둘레 안)', { ax: me.x + 160, ay: me.y + 96, d: 190 }], ['중간', vs[Math.min(3, vs.length - 1)]], ['먼(다른 마을)', vs[vs.length - 1]]];
    for (const [lab, p] of picks) {
      if (!p) { out.probes.push({ lab, none: true }); continue; }
      const cx = Math.floor(p.ax / 32), cy = Math.floor(p.ay / 32); const t0 = performance.now(); let st = null;
      for (let k = 0; k < 40 && st == null; k++) { st = _t1440Ask({ what: 'edge', cx, cy, side: 'N' }); if (st == null) await new Promise((r) => setTimeout(r, 100)); }
      out.probes.push({ lab, village: p.n || null, dist: Math.round(p.d), cell: [cx, cy], answer: st, ms: Math.round(performance.now() - t0) });
    }
    return out;`,
};

// 걷기 — 키 입력(keydown/keyup 을 window 에 보내 게임의 키 처리기를 그대로 탄다) · 걸음 = 게임 속도(달리기 0) · 실제 막힘(건물 · 물)은 비켜 간다
module.exports.WALK = `
  const route = arguments[0], dur = arguments[1] * 1000;
  const KC = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD' };
  const down = new Set();
  const fire = (t, k) => window.dispatchEvent(new KeyboardEvent(t, { key: k, code: KC[k], bubbles: true, cancelable: true }));
  const hold = (want) => { for (const k of [...down]) if (!want.has(k)) { fire('keyup', k); down.delete(k); } for (const k of want) if (!down.has(k)) { fire('keydown', k); down.add(k); } };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // 눌러 본 방향(세계 좌표) 쟤기 — 키 넷 각 0.6초
  const dirs = {};
  { const R2 = Math.SQRT1_2; dirs.w = [-R2, -R2, 0]; dirs.s = [R2, R2, 0]; dirs.a = [-R2, R2, 0]; dirs.d = [R2, -R2, 0]; }   // 아이소 — 실측(스모크): w=(-.71,-.71) · a=(-.71,+.71)
  const combos = []; const ks = ['w', 'a', 's', 'd'];
  for (let m = 1; m < 16; m++) { const s = ks.filter((_, i) => m & (1 << i)); if ((s.includes('w') && s.includes('s')) || (s.includes('a') && s.includes('d'))) continue; let vx = 0, vy = 0; for (const k of s) { vx += dirs[k][0]; vy += dirs[k][1]; } const L = Math.hypot(vx, vy); if (L < 0.3) continue; combos.push({ s, v: [vx / L, vy / L] }); }
  const W0 = { t0: performance.now(), wp: 0, bumps: 0, skipped: 0, dirs, dist: 0, done: false, last: { ...window.__getMyAbs() }, lastT: performance.now(), prog: { ...window.__getMyAbs() }, progT: performance.now(), bumpUntil: 0, bumpSet: null, posLog: [] };
  window.__walk = W0; window.__T.on = true;
  W0.iv = setInterval(() => {
    const now = performance.now(); const p = window.__getMyAbs();
    W0.dist += Math.hypot(p.x - W0.last.x, p.y - W0.last.y); W0.last = { x: p.x, y: p.y };
    if (now - W0.t0 >= dur || W0.wp >= route.length) { hold(new Set()); clearInterval(W0.iv); W0.done = true; window.__T.on = false; return; }
    if (W0.posLog.length < 4000 && Math.round((now - W0.t0) / 1000) !== W0.posLog._s) { W0.posLog._s = Math.round((now - W0.t0) / 1000); W0.posLog.push([W0.posLog._s, Math.round(p.x), Math.round(p.y)]); }
    const tg = route[W0.wp]; const dx = tg[0] - p.x, dy = tg[1] - p.y, d = Math.hypot(dx, dy);
    if (d < 120) { W0.wp++; W0.prog = { x: p.x, y: p.y }; W0.progT = now; return; }
    if (now < W0.bumpUntil) { hold(W0.bumpSet); return; }
    if (now - W0.progT > 3000) { // 3초 동안 40 px 도 못 나아가면 막힌 것 — 비켜 서기(같은 차례 · 같은 씨앗)
      if (Math.hypot(p.x - W0.prog.x, p.y - W0.prog.y) < 40) { W0.bumps++; W0.seed = ((W0.seed || 12345) * 1103515245 + 12345) & 0x7fffffff; const c = combos[W0.seed % combos.length]; W0.bumpSet = new Set(c.s); W0.bumpUntil = now + 2000; if (W0.bumps % 8 === 0) { W0.wp++; W0.skipped++; } }
      W0.prog = { x: p.x, y: p.y }; W0.progT = now; return;
    }
    // 눈앞 96 px 를 게임이 쓰는 막힘 술어(벽 변 · 지형)로 훑어 막히지 않는 쪽을 고른다 — 점수 = 목표 쪽 내적 × 트인 거리
    let best = null, bs = -9; const ux = dx / d, uy = dy / d;
    for (const c of combos) {
      let free = 0, px = p.x, py = p.y;
      for (let s = 12; s <= 96; s += 12) { const nx = p.x + c.v[0] * s, ny = p.y + c.v[1] * s; let bl = false; try { bl = isTerrainBlockedAtAbs(nx, ny) || clientIsBlockedByWall(nx, ny, px, py, 0); } catch (e) {} if (bl) break; free = s; px = nx; py = ny; }
      const dot = c.v[0] * ux + c.v[1] * uy; const sc = (dot > 0 ? dot : dot * 0.3) * (free / 96) + (free >= 96 ? 0.05 : 0) - (free < 48 ? 0.6 : 0);
      if (sc > bs) { bs = sc; best = c; }
    }
    hold(new Set(best.s));
  }, 100);
  return { dirs };
`;
module.exports.WALKSTATE = `const w = window.__walk, T = window.__T; if (!w) return null; const p = window.__getMyAbs(); return { done: w.done, wp: w.wp, bumps: w.bumps, skipped: w.skipped, dist: Math.round(w.dist), sec: Math.round((performance.now() - w.t0) / 1000), x: Math.round(p.x), y: Math.round(p.y), frames: T.frames, miss: T.sumMiss };`;
module.exports.WALKFIN = `const w = window.__walk, T = window.__T; const out = Object.assign({}, T); delete out.log; out.logTail = T.log.slice(-12); out.posLog = w.posLog.filter((_, i) => i % 15 === 0); out.walk = { dist: Math.round(w.dist), bumps: w.bumps, skipped: w.skipped, wp: w.wp, dirs: w.dirs }; return out;`;
