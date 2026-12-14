'use strict';
// 코너 판(멀리 한 번에 옮겨짐) 페이지 안 글 — t1582-page.js HOOK 위에 한 겹 더. 제품 코드 무변.
module.exports = {
  // buildings_spawn 도착 기록(목표 화면 상자 안 건물만) · 프레임 시각 · 위치 맞춤 시각
  CHOOK: `
    const C = window.__C = { on: false, mode: 'tp', gap: [], first: new Map(), cam: null, dest: null, tMove: 0, frames: [], sync: null, heldBefore: null, spawnMsgs: 0, spawnN: 0, spawnChars: 0 };
    const D2 = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
    function bAbs(b, off) { const gx = (b.cx != null ? b.cx : (b.gx != null ? b.gx : (b.x != null ? b.x / 32 : null))), gy = (b.cy != null ? b.cy : (b.gy != null ? b.gy : (b.y != null ? b.y / 32 : null))); if (gx == null || gy == null) return null; return { x: off.x + gx * 32 + 16, y: off.y + gy * 32 + 16 }; }
    function OFF() { const c = conns.get('hanbando'); const mt = c.meta || zonesMeta.hanbando; return { x: mt.worldOffsetX || 0, y: mt.worldOffsetY || 0 }; }
    function inRect(b, off, cam) { const p = bAbs(b, off); if (!p) return false; const i = w2i(p.x, p.y); return Math.abs(i.x - cam.x) < W / 2 + 64 && Math.abs(i.y - cam.y) < H / 2 + 64; }
    window.__inRect = (b) => { return inRect(b, OFF(), C.cam); };
    function arm(lx, ly) { const c = conns.get('hanbando'), off = OFF(); C.dest = { x: off.x + lx, y: off.y + ly }; C.cam = w2i(C.dest.x, C.dest.y); C.first = new Map(); const held = []; for (const b of c.buildings.values()) if (inRect(b, off, C.cam)) held.push(b.id); C.heldBefore = new Set(held); C.heldN = held.length; C.totalBefore = c.buildings.size; }
    Object.defineProperty(WebSocket.prototype, 'onmessage', { configurable: true, get() { return D2.get.call(this); }, set(fn) {
      const url = this.url || '';
      D2.set.call(this, typeof fn !== 'function' || url.indexOf(':3020') < 0 ? fn : function (ev) {
        const t = performance.now();
        try {
          const d = ev.data;
          if (typeof d === 'string' && d.charCodeAt(9) === 119 && d.slice(0, 24).indexOf('"welcome"') > 0) C.welcomes++;
          if (C.on && typeof d === 'string') { const mm = /^\{"type":"([a-z_0-9]+)"/.exec(d.slice(0, 48)); const ty = mm ? mm[1] : '?'; if (!C.firstMsg) C.firstMsg = [ty, t]; if (C.mode !== 'respawn' && ty === 'notice' && !C.tNotice && d.indexOf('텔레포트') > 0) C.tNotice = t; }
          if (C.on && C.mode === 'respawn' && typeof d === 'string' && d.length < 700) { const m2 = /^\{"type":"(down_wake|player_respawn|player_down_state)"/.exec(d.slice(0, 40)); if (m2) { const j = JSON.parse(d); if (j.pid === myPid) { if (m2[1] === 'player_down_state') { if (j.isDown && !C.tDown) C.tDown = t; } else if (m2[1] === 'down_wake') { if (!C.tWake) { C.tWake = t; C.wake = { x: j.x, y: j.y, wakeInMs: j.wakeInMs, name: j.name }; arm(j.x, j.y); } } else if (m2[1] === 'player_respawn') { if (C.tWake && !C.tNotice) C.tNotice = t; } } } }
          if (C.on && typeof d === 'string' && d.charCodeAt(2) === 116 && d.slice(0, 32).indexOf('"buildings_spawn"') > 0) {
            const m = JSON.parse(d); const off = OFF();
            C.spawnMsgs++; C.spawnChars += d.length; (C.spawnLog || (C.spawnLog = [])).push([t, d.length]); C.spawnN += (m.buildings || []).length;
            for (const b of (m.buildings || [])) { if (C.cam && inRect(b, off, C.cam) && !C.first.has(b.id)) C.first.set(b.id, t); }
          }
        } catch (e) { C.err = String(e && e.message || e); }
        return fn.call(this, ev);
      });
    } });
    C.welcomes = 0; C.keep = setInterval(() => { try { for (const [z, c] of conns) { if (c.lastPongAt) c.lastPongAt = performance.now(); } } catch (e) {} }, 1000);   // 시험 손: 느린 중계에서 pong 이 7초 늦으면 클라가 소켓을 끊고 새 welcome 을 받는 되풀이가 돈다 — 이 판은 그 끊김을 끈다(건물 도착만 잰다)
    const rAF2 = window.requestAnimationFrame;
    window.requestAnimationFrame = function (cb) {
      const w = function (ts) { cb(ts); if (C.on) { try { C.frames.push(ts); if (cb.name === 'loop' && _lastCamIso) { const cam = _lastCamIso, isoX0 = cam.x - W / 2, isoY0 = cam.y - H / 2; const t0x = Math.floor(isoX0 / GT_W), t1x = Math.floor((isoX0 + W) / GT_W), t0y = Math.floor(isoY0 / GT_H), t1y = Math.floor((isoY0 + H) / GT_H); let miss = 0; for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) if (!_groundTiles.has(tx + '_' + ty)) miss++; C.gap.push([ts, miss]); } if (C.sync == null && C.dest) { const p = window.__getMyAbs(); if (Math.hypot(p.x - C.dest.x, p.y - C.dest.y) < 300) C.sync = performance.now(); } } catch (e) {} } };
      try { Object.defineProperty(w, 'name', { value: cb.name }); } catch (e) {}
      return rAF2.call(window, w);
    };
    return true;`,
  // 옮김 한 번 — 인자 [lx, ly] 존 로컬. 옮기기 전에 목표 화면 상자 안 건물 가운데 클라가 이미 쥔 것을 적고, 서버에 teleport_debug.
  MOVE: `
    const C = window.__C, c = conns.get('hanbando'), off = (() => { const mt = c.meta || zonesMeta.hanbando; return { x: mt.worldOffsetX || 0, y: mt.worldOffsetY || 0 }; })();
    const lx = arguments[0], ly = arguments[1]; const dest = { x: off.x + lx, y: off.y + ly }; const cam = w2i(dest.x, dest.y);
    C.mode = 'tp'; C.spawnLog = []; C.gap = []; C.cam = cam; C.dest = dest; C.first = new Map(); C.frames = []; C.sync = null; C.spawnMsgs = 0; C.spawnN = 0; C.spawnChars = 0; C.firstMsg = null; C.tNotice = null;
    const held = []; for (const b of c.buildings.values()) if (window.__inRect(b)) held.push(b.id);
    C.heldBefore = new Set(held); C.heldN = held.length; C.totalBefore = c.buildings.size;
    const rx0 = window.__wkRx.length;
    C.rx0 = rx0; C.on = true; C.tMove = performance.now(); C.t0wall = Date.now();
    window.__sendPrimary({ type: 'teleport_debug', x: lx, y: ly });
    return { heldBefore: held.length, totalHeld: c.buildings.size, tMove: C.tMove };`,
  // 끝 — 목표 화면 상자 안 건물 id 줄 · 도착 시각 · 프레임 · 받은 바이트
  FIN: `
    const C = window.__C; C.on = false; const c = conns.get('hanbando');
    const fin = []; for (const b of c.buildings.values()) if (window.__inRect(b)) fin.push(b.id);
    const arr = {}; for (const id of fin) { if (C.heldBefore.has(id)) arr[id] = 0; else if (C.first.has(id)) arr[id] = Math.round(C.first.get(id) - C.tMove); else arr[id] = null; }
    const rx = window.__wkRx.slice(C.rx0).filter((m) => m[0] >= C.tMove); const bt = {}; let tot = 0; const tl = [];
    for (const m of rx) { const e = bt[m[1]] || (bt[m[1]] = [0, 0]); e[0]++; e[1] += m[2]; tot += m[2]; }
    const p = window.__getMyAbs();
    return { fin, arr, heldBeforeN: C.heldN, totalBefore: C.totalBefore, totalAfter: c.buildings.size, frames: C.frames.map((x) => Math.round(x - C.tMove)), syncMs: C.sync == null ? null : Math.round(C.sync - C.tMove), bytes: tot, byType: bt,
      spawnPre: (() => { const L = (C.spawnLog || []).filter((x) => C.tNotice != null && x[0] < C.tNotice); return { msgs: L.length, chars: L.reduce((a, x) => a + x[1], 0) }; })(), spawnPost: (() => { const L = (C.spawnLog || []).filter((x) => C.tNotice == null || x[0] >= C.tNotice); return { msgs: L.length, chars: L.reduce((a, x) => a + x[1], 0) }; })(),
      gap: C.gap.map((g) => [Math.round(g[0] - C.tMove), g[1]]), wake: C.wake || null, tWakeMs: C.tWake == null ? null : Math.round(C.tWake - C.tMove), tDownMs: C.tDown == null ? null : Math.round(C.tDown - C.tMove),
      tNoticeMs: C.tNotice == null ? null : Math.round(C.tNotice - C.tMove), firstMsg: C.firstMsg ? [C.firstMsg[0], Math.round(C.firstMsg[1] - C.tMove)] : null, welcomes: C.welcomes, spawn: { msgs: C.spawnMsgs, n: C.spawnN, chars: C.spawnChars }, me: [Math.round(p.x), Math.round(p.y)], dest: [Math.round(C.dest.x), Math.round(C.dest.y)], err: C.err || null };`,
  // 되살아남 — 쓰러뜨리기 시작(모드 켬 · 기록 비움). 쓰러짐은 C.tDown, 깨어날 자리(down_wake)가 오면 그 자리 화면 상자로 arm
  RSTART: `
    const C = window.__C; C.mode = 'respawn'; C.spawnLog = []; C.on = true; C.first = new Map(); C.frames = []; C.gap = []; C.sync = null; C.spawnMsgs = 0; C.spawnN = 0; C.spawnChars = 0; C.firstMsg = null; C.tNotice = null; C.tDown = null; C.tWake = null; C.wake = null; C.dest = null; C.cam = null; C.heldBefore = new Set(); C.heldN = 0;
    C.rx0 = window.__wkRx.length; C.tMove = performance.now(); C.welcomes = 0;
    window.__sendPrimary({ type: '__e2e_body', hunger: 0, thirst: 0, hp: 3, quiet: true }); return true;`,
  RSTATE: `const C = window.__C; return { down: C.tDown != null, wake: C.tWake != null, resp: C.tNotice != null };`,
  RGIVE: `const C = window.__C; C.tMove = performance.now(); window.__sendPrimary({ type: 'respawn_choice' }); return true;`,
};
