#!/usr/bin/env node
// (@regress 없음 — T1553 계측 · 러너 밖) 코너 판 — 멀리 한 번에 옮겨짐 셋. 쓰는 법: DISPLAY=:99 node t1553-corner.js --engine webkit|chrome --arm off|on --seed <db> --out <json> [--kbps 42.5] [--settle 45]
'use strict';
const path = require('path'), fs = require('fs');
const L = require('./t1553-lib'), P = require('./t1553-page'), CP = require('./t1553-corner-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
require(path.join(L.ROOT, 'scripts', 'lib-port')).hold(3010, 3020, 3021);
const ENG = arg('--engine', 'webkit'), ARM = arg('--arm', 'off'), SEED = arg('--seed'), OUT = arg('--out'), KBPS = +arg('--kbps', '42.5'), SETTLE = +arg('--settle', '45'), PRE = +arg('--pre', '60');
const ENV = ARM === 'off' ? { T1529_WELCOME_BOX: '0' } : {};
const DESTS = [['농촌5', 44112, 66928], ['농촌17', 13712, 65040], ['임업3', 57392, 61136]];
const { sleep } = L;
const QUIET = [[37500, 63300], [36000, 62500], [38500, 64500], [35000, 61000], [37000, 66000], [22000, 59000]];   // 조용한 자리 후보(마을 둘레 6 km 밖 — 짐승·사람 적은 들) — 접속 자리 · 목표 마을과 먼 곳
let quietAt = null;
const HOLD = arg('--holders', '1') === '1'; const holders = [];
async function goQuiet(E) {   // 조용한 자리로 옮겨 가 밀린 중계 큐가 빌 때까지 기다린다(옮김 판 사이의 쉼 — 밀린 틱이 다음 판을 가리지 않게)
  const cand = quietAt ? [quietAt].concat(QUIET) : QUIET;
  for (const [qx, qy] of cand) {
    await E.exA("window.__sendPrimary({ type: 'teleport_debug', x: arguments[0], y: arguments[1] }); return 1;", [qx, qy]);
    let ok = false; for (let k = 0; k < 150 && !ok; k++) { await sleep(1000); const r = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); const mt = c.meta || zonesMeta.hanbando; return [p.x - (mt.worldOffsetX || 0), p.y - (mt.worldOffsetY || 0)];"); ok = Math.hypot(r[0] - qx, r[1] - qy) < 300; if (!ok && k > 20 && k % 20 === 0) await E.exA("window.__sendPrimary({ type: 'teleport_debug', x: arguments[0], y: arguments[1] }); return 1;", [qx, qy]); }
    if (ok) { quietAt = [qx, qy]; break; }
  }
  return drain();
}
async function drain() { for (let k = 0; k < 150; k++) { if (L.NET.down - L.NET.sent < 20000) return k; await sleep(1000); } return -1; }
(async () => {
  const out = { engine: ENG, arm: ARM, env: ENV, kbps: KBPS, settle: SETTLE, at: new Date().toISOString(), moves: [] };
  const t00 = Date.now(); let world = null, E = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: KBPS }); out.boot = world.boot; await sleep(20000);
    if (HOLD) {   // 다른 사람이 그 마을에 있는 라이브 꼴 — 관측 소켓 셋이 목표 마을 둘레 청크를 켜 둔다(내 접속 전 · 직결 포트)
      const WS = require(path.join(L.ROOT, 'node_modules', 'ws')); out.holders = [];
      for (const [name, x, y] of DESTS) {
        const w = new WS(`ws://localhost:3021/?observer=1&vx=${x}&vy=${y}`); let n = 0; w.on('message', () => { n++; }); w.on('error', () => {}); holders.push(w);
        await new Promise((r) => { w.on('open', r); setTimeout(r, 10000); }); out.holders.push(name);
      }
      setInterval(() => { for (const w of holders) { try { w.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} } }, 3000).unref();
      await sleep(5000);
    }
    E = await L.open(ENG); out.ua = E.ua;
    await E.goto('http://localhost:3010/?lag=30');
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    out.lobbyHf = ready;
    out.console = []; if (E.page) E.page.on('console', (m) => { const t = m.text(); if (/recover|ghost|reconnect|close|welcome/i.test(t) && out.console.length < 60) out.console.push([Date.now() - t00, t.slice(0, 200)]); });
    await E.exA(P.HOOK); if (arg('--nochook', '0') !== '1') await E.exA(CP.CHOOK);
    await E.exA(P.CLICK);
    let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!entered) await sleep(250); }
    out.entered = entered; if (!entered) throw new Error('입장 못 함');
    out.wel = await E.exA("return window.__wel || null;");
    out.prof = []; const tp0 = Date.now();
    while (Date.now() - tp0 < PRE * 1000) { await sleep(5000); out.prof.push([Math.round((Date.now() - tp0) / 1000), L.NET.sent, L.NET.down]); }
    out.drain0 = await goQuiet(E); out.quiet = quietAt; out.drainAt = Math.round((Date.now() - tp0) / 1000);
    if (arg('--diag', '0') === '1') { out.start = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); return { abs: [Math.round(p.x), Math.round(p.y)], blds: c.buildings.size, byType: (() => { const o = {}; for (const m of window.__wkRx) { const e = o[m[1]] || (o[m[1]] = [0, 0]); e[0]++; e[1] += m[2]; } return o; })() };"); throw new Error('diag 끝'); }
    out.start = await E.exA("const p = window.__getMyAbs(); const c = conns.get('hanbando'); return { abs: [Math.round(p.x), Math.round(p.y)], blds: c.buildings.size };");
    for (const [name, x, y] of DESTS) {
      const m = { name, dest: [x, y] };
      out.quietLog = (out.quietLog || []); out.quietLog.push([m.name, await goQuiet(E)]); const w0 = await E.exA('return window.__C.welcomes;');
      const n0 = L.NET.down, s0 = L.NET.sent; m.mv = await E.exA(CP.MOVE, [x, y]); const tw0 = Date.now(); m.wire = [];
      while (Date.now() - tw0 < SETTLE * 1000) { await sleep(500); m.wire.push([Date.now() - tw0, L.NET.sent - s0, L.NET.down - n0]); }
      m.wireTotal = L.NET.sent - s0; m.queuedTotal = L.NET.down - n0; m.backlogEnd = L.NET.down - L.NET.sent;
      m.fin = await E.exA(CP.FIN); m.wel0 = w0;
      out.moves.push(m);
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 800); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(JSON.stringify({ engine: ENG, arm: ARM, err: out.err, totalSec: out.totalSec, moves: out.moves.map((m) => ({ n: m.name, held: m.fin.heldBeforeN, fin: m.fin.fin.length, sync: m.fin.syncMs, bytes: m.fin.bytes })) }));
  process.exit(0);
})();
