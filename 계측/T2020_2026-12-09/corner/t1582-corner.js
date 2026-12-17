#!/usr/bin/env node
// (@regress 없음 — T1553 계측 · 러너 밖) 코너 판 — 멀리 한 번에 옮겨짐 셋. 쓰는 법: DISPLAY=:99 node t1582-corner.js --engine webkit|chrome --arm off|on --seed <db> --out <json> [--kbps 42.5] [--settle 45]
'use strict';
const path = require('path'), fs = require('fs');
const L = require('./t1582-lib'), P = require('./t1582-page'), CP = require('./t1582-corner-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
require(path.join(L.ROOT, 'scripts', 'lib-port')).hold(3010, 3020, 3021);
const ENG = arg('--engine', 'webkit'), ARM = arg('--arm', 'off'), SEED = arg('--seed'), OUT = arg('--out'), KBPS = +arg('--kbps', '42.5'), SETTLE = +arg('--settle', '45'), PRE = +arg('--pre', '60');
const BASE = { E2E_GIVE: '1', DOWN_WAKE_GAMEMIN: '20', T88_WAKE_DIST: '0', BODY_EXTREME_HP_HUNGER: '600', BODY_EXTREME_HP_THIRST: '600', DOWN_RESCUE_WINDOW_MS: '60000' };
const ENV = Object.assign({}, BASE, ARM === 'off' ? { T1529_WELCOME_BOX: '0' } : {}, arg('--env', null) ? JSON.parse(arg('--env')) : {});
const URL0 = 'http://localhost:3010/?lag=30';
const DESTS = [['농촌5', 44112, 66928], ['농촌17', 13712, 65040], ['임업3', 57392, 61136]];
const ENTRY = ['입장자리', 30864, 59888];   // 새 손님이 들어서는 자리(probe 로 잼) — 홀더 하나 더
const { sleep } = L; const SHOTDIR = arg('--shotdir', null), SHOTV = (arg('--shotv', '농촌5')).split(','); if (SHOTDIR) fs.mkdirSync(SHOTDIR, { recursive: true });
const QUIET = [[37500, 63300], [36000, 62500], [38500, 64500], [35000, 61000], [37000, 66000], [22000, 59000]];   // 조용한 자리 후보(마을 둘레 6 km 밖 — 짐승·사람 적은 들) — 접속 자리 · 목표 마을과 먼 곳
let quietAt = null;
const HOLD = arg('--holders', '1') === '1'; const holders = [];
const FEED = arg('--feed', '0') === '1';
async function goQuiet(E) {
  if (FEED) await E.exA("window.__sendPrimary({ type: '__e2e_body', hunger: 100, thirst: 100, quiet: true }); return 1;");   // 굶어 쓰러진 몸은 옮김을 안 받는다(webkit 켬 1판 임업3) — 옮김마다 배 채움   // 조용한 자리로 옮겨 가 밀린 중계 큐가 빌 때까지 기다린다(옮김 판 사이의 쉼 — 밀린 틱이 다음 판을 가리지 않게)
  const cand = quietAt ? [quietAt].concat(QUIET) : QUIET;
  for (const [qx, qy] of cand) {
    await E.exA("window.__sendPrimary({ type: 'teleport_debug', x: arguments[0], y: arguments[1] }); return 1;", [qx, qy]);
    let ok = false; for (let k = 0; k < 150 && !ok; k++) { await sleep(1000); const r = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); const mt = c.meta || zonesMeta.hanbando; return [p.x - (mt.worldOffsetX || 0), p.y - (mt.worldOffsetY || 0)];"); ok = Math.hypot(r[0] - qx, r[1] - qy) < 300; if (!ok && k > 20 && k % 20 === 0) await E.exA("window.__sendPrimary({ type: 'teleport_debug', x: arguments[0], y: arguments[1] }); return 1;", [qx, qy]); }
    if (ok) { quietAt = [qx, qy]; break; }
  }
  return drain();
}
async function lagWait(E) {   // 렉 보고(?lag=30) — 끝나면 글이 선다(최대 90초)
  for (let k = 0; k < 90; k++) { const t = await E.exA("const b = document.getElementById('t1193Lag'); const bt = b ? b.innerText : ''; return window.__lagReportText || (bt && !/재는 중/.test(bt) ? bt : null);"); if (t) return { appeared: true, atSec: k, text: String(t).slice(0, 300) }; await sleep(1000); }
  return { appeared: false, atSec: 90 };
}
async function drain() { for (let k = 0; k < 150; k++) { if (L.NET.down - L.NET.sent < 20000) return k; await sleep(1000); } return -1; }
(async () => {
  const out = { engine: ENG, arm: ARM, env: ENV, kbps: KBPS, settle: SETTLE, at: new Date().toISOString(), moves: [] };
  const t00 = Date.now(); let world = null, E = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: KBPS }); out.boot = world.boot; await sleep(20000);
    if (HOLD) {   // 다른 사람이 그 마을에 있는 라이브 꼴 — 관측 소켓 셋이 목표 마을 둘레 청크를 켜 둔다(내 접속 전 · 직결 포트)
      const WS = require(path.join(L.ROOT, 'node_modules', 'ws')); out.holders = [];
      for (const [name, x, y] of DESTS.concat([ENTRY])) {
        const w = new WS(`ws://localhost:3021/?observer=1&vx=${x}&vy=${y}`); let n = 0; w.on('message', () => { n++; }); w.on('error', () => {}); holders.push(w);
        await new Promise((r) => { w.on('open', r); setTimeout(r, 10000); }); out.holders.push(name);
      }
      setInterval(() => { for (const w of holders) { try { w.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} } }, 3000).unref();
      await sleep(5000);
    }
    E = await L.open(ENG); out.ua = E.ua;
    await E.goto(URL0);
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    out.lobbyHf = ready;
    out.console = []; if (E.page) E.page.on('console', (m) => { const t = m.text(); if (/recover|ghost|reconnect|close|welcome/i.test(t) && out.console.length < 60) out.console.push([Date.now() - t00, t.slice(0, 200)]); });
    await E.exA(P.HOOK); if (arg('--nochook', '0') !== '1') await E.exA(CP.CHOOK);
    const tClick = Date.now(); await E.exA(P.CLICK);
    let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!entered) await sleep(250); }
    out.entered = entered; if (!entered) throw new Error('입장 못 함');
    out.enterMs = Date.now() - tClick;
    out.wel = await E.exA("return window.__wel || null;");
    await sleep(6000);
    try { out.load = await E.exA(P.LOADREPORT); const at = (out.load && out.load.at) || {}; const sec = (k) => (at[k] != null && at.click != null ? +((at[k] - at.click) / 1000).toFixed(2) : null); out.sec = { welcome: sec('welcomeRx'), frame1: sec('frame1'), input: sec('input') }; } catch (e) { out.secErr = String(e.message).slice(0, 100); }
    out.lag1 = await lagWait(E);
    out.entry = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); const mt = c.meta || zonesMeta.hanbando; return [Math.round(p.x - (mt.worldOffsetX || 0)), Math.round(p.y - (mt.worldOffsetY || 0))];");
    const tp0 = Date.now(); out.prof = [];
    out.drain0 = await goQuiet(E); out.quiet = quietAt; out.drainAt = Math.round((Date.now() - tp0) / 1000);
    if (arg('--diag', '0') === '1') { out.start = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); return { abs: [Math.round(p.x), Math.round(p.y)], blds: c.buildings.size, byType: (() => { const o = {}; for (const m of window.__wkRx) { const e = o[m[1]] || (o[m[1]] = [0, 0]); e[0]++; e[1] += m[2]; } return o; })() };"); throw new Error('diag 끝'); }
    out.start = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); return { abs: [Math.round(p.x), Math.round(p.y)], blds: c.buildings.size };");
    for (const [name, x, y] of DESTS) {
      const m = { name, dest: [x, y] };
      out.quietLog = (out.quietLog || []); out.quietLog.push([m.name, await goQuiet(E)]); const w0 = await E.exA('return window.__C.welcomes;');
      const n0 = L.NET.down, s0 = L.NET.sent; m.mv = await E.exA(CP.MOVE, [x, y]); const tw0 = Date.now(); m.wire = [];
      if (SHOTDIR && SHOTV.includes(name)) { const tt = Date.now(); m.shots = []; while (Date.now() - tt < 3500 && m.shots.length < 16) { const el = Date.now() - tw0; await E.shot(path.join(SHOTDIR, `${ARM}_${name}_${String(el).padStart(5, '0')}ms.png`)); m.shots.push(el); } }   // [T2020] 옮긴 뒤 연속 그림(수치용 판이 아니다)
      while (Date.now() - tw0 < SETTLE * 1000) { await sleep(500); m.wire.push([Date.now() - tw0, L.NET.sent - s0, L.NET.down - n0]); }
      m.wireTotal = L.NET.sent - s0; m.queuedTotal = L.NET.down - n0; m.backlogEnd = L.NET.down - L.NET.sent;
      m.fin = await E.exA(CP.FIN); m.wel0 = w0;
      out.moves.push(m);
    }
    // ── 되살아남(진짜 길) — 조용한 들 → 새로고침 · 다시 입장(같은 손님이 거기서 이어진다) → 쓰러뜨림 → 포기
    {
      const R = out.respawn = { }; await goQuiet(E);
      await E.exA("window.__sendPrimary({ type: '__e2e_body', hunger: 100, thirst: 100, quiet: true }); return 1;"); await sleep(2500);
      await E.goto(URL0);
      let rd = false; for (let k = 0; k < 480 && !rd; k++) { try { rd = !!(await E.exA(P.READY)); } catch (e) {} if (!rd) await sleep(250); }
      await E.exA(P.HOOK); await E.exA(CP.CHOOK); const tc2 = Date.now(); await E.exA(P.CLICK);
      let en = false; for (let k = 0; k < 720 && !en; k++) { try { en = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!en) await sleep(250); }
      R.entered = en; R.enterMs = Date.now() - tc2; if (!en) throw new Error('재입장 못 함');
      R.wel = await E.exA("return window.__wel || null;");
      R.pos = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); const mt = c.meta || zonesMeta.hanbando; return [Math.round(p.x - (mt.worldOffsetX || 0)), Math.round(p.y - (mt.worldOffsetY || 0))];");
      R.resumeOk = !!quietAt && Math.hypot(R.pos[0] - quietAt[0], R.pos[1] - quietAt[1]) < 600; R.quietAt = quietAt;
      R.heldAtEntry = await E.exA("return conns.get('hanbando').buildings.size;");
      R.lag2 = await lagWait(E);
      R.drain = await drain();
      await E.exA(CP.RSTART);
      let st = null; for (let k = 0; k < 240; k++) { await sleep(500); st = await E.exA(CP.RSTATE); if (st.down) break; }
      R.down = !!(st && st.down); if (!R.down) throw new Error('안 쓰러짐');
      await sleep(500);
      const n0 = L.NET.down, s0 = L.NET.sent; await E.exA(CP.RGIVE); const tw0 = Date.now(); R.wire = [];
      let seenResp = null;
      while (Date.now() - tw0 < 150000) { await sleep(500); R.wire.push([Date.now() - tw0, L.NET.sent - s0, L.NET.down - n0]); st = await E.exA(CP.RSTATE); if (st.resp && !seenResp) seenResp = Date.now(); if (seenResp && Date.now() - seenResp > SETTLE * 1000) break; }
      R.gotWake = !!(st && st.wake); R.gotResp = !!(st && st.resp);
      R.wireTotal = L.NET.sent - s0; R.queuedTotal = L.NET.down - n0; R.backlogEnd = L.NET.down - L.NET.sent;
      R.fin = await E.exA(CP.FIN);
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 800); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(JSON.stringify({ engine: ENG, arm: ARM, err: out.err, totalSec: out.totalSec, respawn: out.respawn && { resume: out.respawn.resumeOk, down: out.respawn.down, wake: out.respawn.gotWake, resp: out.respawn.gotResp }, lag1: out.lag1 && out.lag1.appeared, moves: out.moves.map((m) => ({ n: m.name, held: m.fin.heldBeforeN, fin: m.fin.fin.length, sync: m.fin.syncMs, bytes: m.fin.bytes })) }));
  process.exit(0);
})();
