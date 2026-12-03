#!/usr/bin/env node
// (@regress 없음 — T1553 계측 · 러너 밖) 실클라 판 — 엔진(webkit | chrome) × 팔(끔 | 켬 = T1529_WELCOME_BOX=1) 한 칸
//   한 번 띄운 세계(새 DB 사본) 로 ① 첫 그림(느린 중계 42.5 KB/s · ?lag=30 · 두 판) ② 큰 지도 · 미니맵 · 미리 보기 층별 수 · 스크린샷(첫 판) ③ 걷는 중 지형 틈 5분(첫 판)
//   쓰는 법: DISPLAY=:99 (webkit) · node t1553-live.js --engine webkit --arm off --seed <db> --out <json> --shots <dir> [--runs 2] [--walk 300] [--noprobe] [--nowalk]
'use strict';
const path = require('path'), fs = require('fs');
const L = require('./t1553-lib'), P = require('./t1553-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, has = (k) => A.includes(k);
require(path.join(L.ROOT, 'scripts', 'lib-port')).hold(3010, 3020, 3021);
const ENG = arg('--engine', 'webkit'), ARM = arg('--arm', 'off'), SEED = arg('--seed'), OUT = arg('--out'), SHOTS = arg('--shots', '/tmp/t1553-shots'), RUNS = +arg('--runs', '2'), WALKSEC = +arg('--walk', '300'), KBPS = +arg('--kbps', '42.5');
const ENV = ARM === 'on' ? { T1529_WELCOME_BOX: '1' } : {};
const { sleep } = L;
fs.mkdirSync(SHOTS, { recursive: true });
const SY = require(path.join(L.ROOT, 'scripts', 't1446-synth'));
const V = (() => { const l = console.log; console.log = () => {}; try { return SY.villageCenters(); } finally { console.log = l; } })();
function route(offX, offY) {   // 광장에서 가까운 마을부터 차례로(가운데) — 마을 안 · 사이 들판을 다 지난다
  const { ZONES } = require(path.join(L.ROOT, 'server', 'zone-config')), SQ = ZONES.hanbando.mainSquare;
  const left = V.vils.map((v) => [v.cx * 32 + 16, v.cy * 32 + 16]); const pts = [];
  let cur = [SQ.x, SQ.y]; while (left.length && pts.length < 14) { let bi = 0, bd = Infinity; for (let i = 0; i < left.length; i++) { const d = Math.hypot(left[i][0] - cur[0], left[i][1] - cur[1]); if (d < bd) { bd = d; bi = i; } } cur = left.splice(bi, 1)[0]; if (Math.hypot(cur[0] - SQ.x, cur[1] - SQ.y) > 600) pts.push([cur[0] + offX, cur[1] + offY]); }   // 출발 마을 가운데는 건너뛴다(들어간 자리가 그 마을 광장)
  return pts;
}
(async () => {
  const out = { engine: ENG, arm: ARM, env: ENV, kbps: KBPS, at: new Date().toISOString(), runs: [] };
  const t00 = Date.now(); let world = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: KBPS });
    out.boot = world.boot; out.bootMs = world.bootMs;
    await sleep(20000);
    for (let run = 0; run < RUNS; run++) {
      const R = { run }; const tr0 = Date.now(); let E = null;
      try {
        E = await L.open(ENG); R.ua = E.ua;
        await E.goto('http://localhost:3010/?lag=30');
        let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
        R.lobbyHf = ready;
        await E.exA(P.HOOK);
        const down0 = L.NET.down, tClick = Date.now();
        await E.exA(P.CLICK);
        let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!entered) await sleep(250); }
        R.entered = entered; R.enterMs = Date.now() - tClick; if (!entered) throw new Error('입장 못 함');
        await sleep(6000);
        R.load = await E.exA(P.LOADREPORT);
        const rx0 = await E.exA(P.RX); const wel = rx0.find((m) => m[1] === 'welcome');
        R.welcome = { chars: wel ? wel[2] : null, wireDownKB: +((L.NET.down - down0) / 1024).toFixed(1) };
        const at = (R.load && R.load.at) || {};
        const sec = (k) => (at[k] != null && at.click != null ? +((at[k] - at.click) / 1000).toFixed(2) : null);
        R.sec = { welcome: sec('welcomeRx'), frame1: sec('frame1'), input: sec('input') };
        R.held = await E.exA(P.HELD);
        // 렉 보고(?lag=30) — 첫 그림 3초 뒤부터 30초 · 끝나면 글을 받는다
        for (let k = 0; k < (has('--nolag') ? 0 : 80); k++) { const t = await E.exA("const b = document.getElementById('t1193Lag'); const bt = b ? b.innerText : ''; return window.__lagReportText || (bt && !/재는 중/.test(bt) ? bt : null);"); if (t) { R.lagText = String(t).slice(0, 3500); R.lagAtSec = k; break; } await sleep(1000); }
        if (run === 0) {
          R.bldInfo = await E.exA(P.BLDKEYS);
          const c = R.bldInfo;
          if (!has('--noprobe')) {
            const pr = {}; R.probe = pr;
            // 큰 지도
            pr.bigOpen = await E.exA(P.BIGMAP_OPEN);
            pr.bigFit = await E.exA(P.BIGMAP_COUNT);
            await E.shot(path.join(SHOTS, `${ENG}-${ARM}-bigmap-fit.png`));
            fs.writeFileSync(path.join(SHOTS, `${ENG}-${ARM}-bigmap-fit.canvas.dataurl`), await E.exA(P.BIGMAP_PNG));
            pr.bigZoomTiles = await E.exA(P.BIGMAP_ZOOM_ME);
            pr.bigIn = await E.exA(P.BIGMAP_COUNT);
            await E.shot(path.join(SHOTS, `${ENG}-${ARM}-bigmap-in.png`));
            fs.writeFileSync(path.join(SHOTS, `${ENG}-${ARM}-bigmap-in.canvas.dataurl`), await E.exA(P.BIGMAP_PNG));
            pr.bigClosed = await E.exA(P.BIGMAP_CLOSE);
            // 미니맵
            pr.mini = await E.exA(P.MINIMAP);
            await E.shot(path.join(SHOTS, `${ENG}-${ARM}-minimap.png`));
            // 미리 보기
            try { pr.peek = await E.exA(P.PEEK); } catch (e) { pr.peek = { err: String(e.message).slice(0, 200) }; }
          }
          if (!has('--nowalk')) {
            const off = [c.off[0], c.off[1]];
            const rt = route(off[0], off[1]); R.routeN = rt.length;
            const w0 = await E.exA(P.WALK, [rt, WALKSEC]); R.calib = w0;
            const tw = Date.now(); let st = null;
            for (;;) { await sleep(10000); try { st = await E.exA(P.WALKSTATE); } catch (e) { st = { err: String(e.message) }; } if (!st || st.done || st.err || Date.now() - tw > (WALKSEC + 90) * 1000) break; }
            R.walkState = st; R.walkSecReal = Math.round((Date.now() - tw) / 1000);
            R.walk = await E.exA(P.WALKFIN);
          }
        }
      } catch (e) { R.err = String(e && e.message || e).slice(0, 400); }
      R.runSec = Math.round((Date.now() - tr0) / 1000);
      if (E) await E.close();
      out.runs.push(R); await sleep(1500);
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ engine: ENG, arm: ARM, err: out.err, totalSec: out.totalSec, runs: out.runs.map((r) => ({ sec: r.sec, wel: r.welcome, err: r.err, walk: r.walkState })) }).slice(0, 1200));
  process.exit(0);
})();
