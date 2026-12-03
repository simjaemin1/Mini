#!/usr/bin/env node
// (@regress 없음 — T1553 계측 · 러너 밖) 0-가 같은 길 걷기 지형 틈 한 판 · 0-나 짓기 고스트 판정 한 판
//   쓰는 법: DISPLAY=:99 node t1553-gate.js --mode walk|ghost --engine webkit|chrome --arm off|on --seed <db> --out <json> [--run N] [--route route-300s.json] [--rule 1](존 env T1440_ROAD_RULE=1 + T1423_NO_BUILD=1 + T1441_NO_OUTSIDER_BUILD=1)
'use strict';
const path = require('path'), fs = require('fs');
const L = require('./t1553-lib'), P = require('./t1553-page'), G = require('./t1553-gate-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
require(path.join(L.ROOT, 'scripts', 'lib-port')).hold(3010, 3020, 3021);
const MODE = arg('--mode', 'walk'), ENG = arg('--engine', 'webkit'), ARM = arg('--arm', 'off'), SEED = arg('--seed'), OUT = arg('--out'), RUN = +arg('--run', '1'), KBPS = +arg('--kbps', '42.5'), RULE = arg('--rule', '0') === '1', WALK = +arg('--walk', '300');
const ROUTE = JSON.parse(fs.readFileSync(path.resolve(arg('--route', path.join(__dirname, 'route-300s.json'))), 'utf8'));
const ENV = Object.assign(ARM === 'on' ? { T1529_WELCOME_BOX: '1' } : {}, RULE ? { T1440_ROAD_RULE: '1', T1423_NO_BUILD: '1', T1441_NO_OUTSIDER_BUILD: '1' } : {});   // 규칙 판 = 고스트가 읽는 서버 답 셋(길 규칙 · 못 짓는 칸 · 남의 마을 땅)을 다 켠다
const { sleep } = L;
(async () => {
  const out = { mode: MODE, engine: ENG, arm: ARM, run: RUN, env: ENV, kbps: KBPS, at: new Date().toISOString() };
  const t00 = Date.now(); let world = null, E = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: MODE === 'walk' ? KBPS : 0 }); out.boot = world.boot; await sleep(20000);
    E = await L.open(ENG); out.ua = E.ua;
    await E.goto(MODE === 'walk' ? 'http://localhost:3010/?lag=30' : 'http://localhost:3010/');
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    out.lobbyHf = ready;
    await E.exA(P.HOOK);
    const tClick = Date.now(); await E.exA(P.CLICK);
    let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!entered) await sleep(250); }
    out.entered = entered; out.enterMs = Date.now() - tClick; if (!entered) throw new Error('입장 못 함');
    out.hf = await E.exA("return window.__wel || null;");
    if (MODE === 'walk') {
      // 렉 보고 — 첫 그림 3초 뒤부터 30초 · 끝날 때까지 우리 캡처 · 걷기를 안 시작한다(__loadReport 도 안 부른다)
      const tl = Date.now(); out.lagText = null;
      for (let k = 0; k < 150; k++) { let t = null; try { t = await E.exA(G.LAGTEXT); } catch (e) {} if (t) { out.lagText = String(t).slice(0, 3000); break; } await sleep(1000); }
      out.lagWaitSec = Math.round((Date.now() - tl) / 1000);
      await sleep(1500);
      out.walkStartHeld = await E.exA(P.HELD);
      const w0 = await E.exA(G.WALKTP, [ROUTE, WALK, ROUTE.speedPxPerSec]); out.walkTotPx = w0.tot;
      const tw = Date.now(); let st = null;
      for (;;) { await sleep(10000); try { st = await E.exA(G.TWSTATE); } catch (e) { st = { err: String(e.message) }; } if (!st || st.done || st.err || Date.now() - tw > (WALK + 120) * 1000) break; }
      out.walkState = st; out.walkRealSec = Math.round((Date.now() - tw) / 1000);
      out.T = await E.exA(G.TWFIN);
    } else {
      await sleep(8000);
      out.rule = RULE; out.flags = await E.exA("return { t1440: !!_t1440P.on, t1441: !!_t1441P.on, noAbs: !!_t1423NoAbs.on, noAbsN: _t1423NoAbs.size };");
      const spots = await E.exA(G.GHOST_SPOTS, [ROUTE]); out.spots = spots;
      out.ghost = await E.exA(G.GHOST, [spots]);
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 800); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  const T = out.T; console.log(JSON.stringify({ mode: MODE, engine: ENG, arm: ARM, run: RUN, err: out.err, totalSec: out.totalSec, lag: out.lagText ? out.lagText.slice(0, 80) : null, T: T && { frames: T.frames, noTerr: T.noTerr, sumMiss: T.sumMiss, framesMiss: T.framesMiss, maxRunMs: Math.round(T.maxRunMs), late: T.lateBld }, ghostN: out.ghost && out.ghost.map((g) => g.targets.length) }));
  process.exit(0);
})();
