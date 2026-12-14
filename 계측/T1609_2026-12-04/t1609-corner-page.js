'use strict';
// (@regress 없음 — T1609 계측 · 러너 밖) 코너 공용 페이지 글 — t1609-page.js(HOOK · READY · CLICK · ENTERED · LOADREPORT · RX) 위에 한 겹. 제품 코드 무변.
//   REC = 존 소켓(:3020) 메시지 · 프레임 기록기. welcome 마다 [시각 · 그때 쥔 건물 id · 카메라 상자] · buildings_spawn 마다 [시각 · id] · 프레임 시각 · 에러.
//   ANALYZE(k) = k 번째 welcome 이후: 화면 안 건물(그 welcome 때 카메라 상자 안 · 끝에 쥔 것) 이 들어온 시각 · 빠진 채 그린 프레임 · 같은 id 두 번.
module.exports = {
  REC: `
    const R = window.__R = { welcomes: [], spawns: [], frames: [], errs: [], closes: [], keep: null };
    R.onbIn = []; R.onbOut = [];   // [T1609 ③ 진단] 온보딩 오감 — 나간 onboarding_* (때 · 소켓 상태) · 들어온 onboarding_* (때 · 종류 · 줄 수)
    { const S0 = WebSocket.prototype.send; WebSocket.prototype.send = function (x) { try { if (typeof x === 'string' && x.indexOf('"onboarding_') > 0 && R.onbOut.length < 40) { const m = JSON.parse(x); R.onbOut.push({ t: Math.round(performance.now()), type: m.type, vid: m.vid, rs: this.readyState, u: String(this.url || '').slice(-28) }); } } catch (e) {} return S0.call(this, x); }; }
    const D3 = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
    function OFF() { const c = conns.get('hanbando'); const mt = (c && c.meta) || zonesMeta.hanbando; return { x: mt.worldOffsetX || 0, y: mt.worldOffsetY || 0 }; }
    function bAbs(b, off) { const gx = (b.cx != null ? b.cx : (b.gx != null ? b.gx : (b.x != null ? b.x / 32 : null))), gy = (b.cy != null ? b.cy : (b.gy != null ? b.gy : (b.y != null ? b.y / 32 : null))); if (gx == null || gy == null) return null; return { x: off.x + gx * 32 + 16, y: off.y + gy * 32 + 16 }; }
    function inCam(b, off, cam) { const p = bAbs(b, off); if (!p) return false; const i = w2i(p.x, p.y); return Math.abs(i.x - cam.x) < W / 2 + 64 && Math.abs(i.y - cam.y) < H / 2 + 64; }
    window.__inCam = inCam; window.__OFF = OFF;
    Object.defineProperty(WebSocket.prototype, 'onmessage', { configurable: true, get() { return D3.get.call(this); }, set(fn) {
      const url = this.url || '';
      D3.set.call(this, typeof fn !== 'function' || url.indexOf(':3020') < 0 ? fn : function (ev) {
        const t = performance.now(); let isW = false, sp = null; const d = ev.data;
        try {
          if (typeof d === 'string') {
            if (d.charCodeAt(9) === 119 && d.slice(0, 24).indexOf('"welcome"') > 0) isW = true;
            else if (d.charCodeAt(2) === 116 && d.slice(0, 32).indexOf('"buildings_spawn"') > 0) { const m = JSON.parse(d); sp = (m.buildings || []).map((b) => b.id); }
          }
        } catch (e) { R.errs.push('rec ' + String(e && e.message || e)); }
        try { if (typeof d === 'string' && d.slice(0, 40).indexOf('"onboarding_') > 0 && R.onbIn.length < 40) { const m = JSON.parse(d); R.onbIn.push({ t: Math.round(t), type: m.type, kind: m.kind || '', lines: (m.lines || []).length, quest: !!m.quest, by: m.by != null }); } } catch (e) {}
        const r = fn.call(this, ev);
        try {
          if (isW) { const c = conns.get('hanbando'); const my = window.__getMyAbs(); const off = OFF(); const WR = { t, tAfter: performance.now(), chars: d.length, hfHit: /"hfHit":1/.test(d), ht: d.indexOf('"hardcodedTerrain"') >= 0, observer: d.slice(0, 80).indexOf('"observer":true') > 0, ids: c ? [...c.buildings.keys()] : [], my: { x: Math.round(my.x), y: Math.round(my.y) }, local: [Math.round(my.x - off.x), Math.round(my.y - off.y)], cam: w2i(my.x, my.y) }; R.welcomes.push(WR); const raw = d; setTimeout(() => { try { const j = JSON.parse(raw); WR.bids = (j.buildings || []).map((b) => b.id); } catch (e) { R.errs.push('wparse ' + String(e && e.message || e)); } }, 4000); }
          if (sp) R.spawns.push({ t, n: sp.length, chars: d.length, ids: sp });
        } catch (e) { R.errs.push('rec2 ' + String(e && e.message || e)); }
        return r;
      });
    } });
    window.addEventListener('error', (e) => { if (R.errs.length < 40) R.errs.push('error ' + String(e.message || e)); });
    window.addEventListener('unhandledrejection', (e) => { if (R.errs.length < 40) R.errs.push('rejection ' + String(e.reason && e.reason.message || e.reason)); });
    const ce = console.error; console.error = function () { try { if (R.errs.length < 40) R.errs.push('console.error ' + Array.prototype.map.call(arguments, (x) => String(x && x.message || x)).join(' ').slice(0, 200)); } catch (e) {} return ce.apply(console, arguments); };
    const rAF3 = window.requestAnimationFrame;
    window.requestAnimationFrame = function (cb) {
      const w = function (ts) { cb(ts); if (cb.name === 'loop') { try { let miss = 0; const cam = _lastCamIso; if (cam) { const isoX0 = cam.x - W / 2, isoY0 = cam.y - H / 2; const t0x = Math.floor(isoX0 / GT_W), t1x = Math.floor((isoX0 + W) / GT_W), t0y = Math.floor(isoY0 / GT_H), t1y = Math.floor((isoY0 + H) / GT_H); for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) if (!_groundTiles.has(tx + '_' + ty)) miss++; } if (R.frames.length < 400000) R.frames.push([ts, miss]); } catch (e) {} } };
      try { Object.defineProperty(w, 'name', { value: cb.name }); } catch (e) {}
      return rAF3.call(window, w);
    };
    R.keep = setInterval(() => { try { for (const [z, c] of conns) { if (c.lastPongAt) c.lastPongAt = performance.now(); } } catch (e) {} }, 1000);
    return true;`,
  // 이 세션의 시험 손 — 느린 중계(42.5 KB/s)에서 pong 이 7초 늦으면 클라가 소켓을 스스로 끊는 되풀이(T1582 가 적은 것)를 끈다 — 우리가 일부러 끊는 것만 끊김이다.
  ANALYZE: `
    const k = arguments[0], LIGHT = arguments[1] || [];
    const R = window.__R, c = conns.get('hanbando'); const W0 = R.welcomes[k]; if (!W0) return { err: 'welcome ' + k + ' 없음', n: R.welcomes.length };
    const off = window.__OFF(), t0 = W0.tAfter;
    const ref = []; for (const b of c.buildings.values()) if (window.__inCam(b, off, W0.cam)) ref.push(b);
    const wset = new Set(W0.ids), arr = new Map(); const dupCount = new Map(); for (const id of (W0.bids || W0.ids)) dupCount.set(id, 1); const connStart = k > 0 && R.closes[k - 1] ? R.closes[k - 1].t : 0;
    let spN = 0, spChars = 0, spMsgs = 0;
    for (const s of R.spawns) { if (s.t < connStart) continue; for (const id of s.ids) dupCount.set(id, (dupCount.get(id) || 0) + 1); if (s.t < W0.t) continue; spMsgs++; spN += s.n; spChars += s.chars; for (const id of s.ids) { if (!arr.has(id)) arr.set(id, s.t); } }
    let tall = 0, never = 0, late = 0; const byType = {}; const lightIds = [];
    for (const b of ref) { byType[b.type] = (byType[b.type] || 0) + 1; if (LIGHT.indexOf(b.type) >= 0) lightIds.push(b.id); }
    const arrOf = (id) => (wset.has(id) ? t0 : (arr.has(id) ? arr.get(id) : null));
    const times = []; for (const b of ref) { const a = arrOf(b.id); if (a == null) { never++; continue; } times.push(a); if (a > t0 + 1) late++; if (a - t0 > tall) tall = a - t0; }
    const fr = R.frames.filter((f) => f[0] >= t0 && f[0] < t0 + tall).length;
    const tallL = Math.max(0, ...lightIds.map((id) => { const a = arrOf(id); return a == null ? 0 : a - t0; })); const frL = R.frames.filter((f) => f[0] >= t0 && f[0] < t0 + tallL).length;
    let dups = 0, dupsRef = 0; for (const [id, n] of dupCount) if (n > 1) dups++; const refIds = new Set(ref.map((b) => b.id)); for (const [id, n] of dupCount) if (n > 1 && refIds.has(id)) dupsRef++;
    const after = R.frames.filter((f) => f[0] >= t0); const gap10 = after.filter((f) => f[0] < t0 + 10000).reduce((a, f) => a + f[1], 0);
    return { k, welcomeChars: W0.chars, hfHit: W0.hfHit, terrainInWelcome: W0.ht, welcomeBuildings: W0.ids.length, local: W0.local, my: W0.my, viewN: ref.length, viewInWelcome: ref.length - late - never, late, never, allMs: Math.round(tall), missFrames: fr, framesAfter3s: after.filter((f) => f[0] < t0 + 3000).length,
      lightN: lightIds.length, lightAllMs: Math.round(tallL), lightMissFrames: frL, byType, dups, dupsRef, bidsN: W0.bids ? W0.bids.length : -1, spawnMsgs: spMsgs, spawnN: spN, spawnChars: spChars, totalHeld: c.buildings.size, gap10, errs: R.errs.slice(0, 10), nWelcomes: R.welcomes.length, rafFrames: R.frames.length };`,
  POS: `const p = window.__getMyAbs(); const off = window.__OFF(); return { abs: [Math.round(p.x), Math.round(p.y)], local: [Math.round(p.x - off.x), Math.round(p.y - off.y)], blds: conns.get('hanbando') ? conns.get('hanbando').buildings.size : -1, nWelcomes: window.__R.welcomes.length };`,
  TELE: `window.__sendPrimary({ type: 'teleport_debug', x: arguments[0], y: arguments[1] }); return 1;`,
  // 걷기 시작 — 한 방향 키 누른 채(keyup 은 STOP) · 끊김 · 다시 붙음 동안 키는 계속 눌려 있다
  KEYDOWN: `window.dispatchEvent(new KeyboardEvent('keydown', { key: arguments[0], code: arguments[1], bubbles: true, cancelable: true })); return 1;`,
  KEYUP: `window.dispatchEvent(new KeyboardEvent('keyup', { key: arguments[0], code: arguments[1], bubbles: true, cancelable: true })); return 1;`,
  // 소켓을 클라 쪽에서 강제로 닫는다 — 주 소켓
  CLOSE: `const c = conns.get('hanbando'); const my = window.__getMyAbs(); window.__R.closes.push({ t: performance.now(), my: { x: Math.round(my.x), y: Math.round(my.y) }, wsState: c && c.ws ? c.ws.readyState : -1 }); try { c.ws.close(); } catch (e) { return String(e); } return 'closed';`,
  CONNSTATE: `const c = conns.get('hanbando'); return { has: !!c, ws: c && c.ws ? c.ws.readyState : -1, meta: !!(c && c.meta), nW: window.__R.welcomes.length };`,
  NIGHT: `const o = {}; try { o.dk = typeof darknessLevel === 'function' ? darknessLevel() : null; } catch (e) { o.dkErr = String(e.message); } try { o.isNight = typeof isNight === 'function' ? !!isNight() : null; o.phase = typeof worldPhase === 'function' ? +worldPhase().toFixed(3) : null; } catch (e) { o.nErr = String(e.message); } o.shadowMask = !!window._shadowMask; try { const m = window._shadowMask; o.maskSize = m && m.width ? [m.width, m.height] : null; } catch (e) {} try { o.hudTime = (document.getElementById('timeBadge') || {}).innerText || null; } catch (e) {} return o;`,
  ONB: `return { state: !!window.__onbState, quest: !!window.__onbQuest, greet: !!window.__onbGreet, greetLines: window.__onbGreet ? window.__onbGreet.lines.length : 0, stateKeys: window.__onbState ? Object.keys(window.__onbState).slice(0, 8) : null, hudText: (document.body.innerText || '').slice(0, 0), ev: window.__evDbg || null, near: window.__evNearVid == null ? null : window.__evNearVid, onbIn: (window.__R && window.__R.onbIn) || null, onbOut: (window.__R && window.__R.onbOut) || null, now: Math.round(performance.now()) };`,
};
